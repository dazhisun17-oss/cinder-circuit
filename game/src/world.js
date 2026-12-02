// The race itself: car physics, the grid, checkpoint gates, lap timing and
// positions. A car is one speed along its heading; steering bites less the
// faster it goes, the grass drags it down, and the wall at the track's edge
// pushes it back. A lap counts only after every gate is crossed in order,
// so cutting across the infield can never skip one.
import { CAR, PLAYER, RIVALS, TOTAL_LAPS, TRACK } from './config.js';
import { buildTrack, forwardDistance, nearestSample, pointAt } from './track.js';
import { driveCar } from './ai.js';

export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_SCRAPE = 4;

/** Grid slots: the player on pole, the rivals behind, staggered across the road. */
const GRID = [
  { back: 18, side: -14 },
  { back: 38, side: 14 },
  { back: 58, side: -14 },
  { back: 78, side: 14 },
];

export function createWorld(random) {
  const track = buildTrack();
  const state = {
    track,
    phase: 'grid',
    raceTime: 0,
    cars: [],
    skidMarks: [],
    playerBestLap: null,
  };

  /** Put every car on the grid, facing up the start straight. */
  function reset() {
    state.phase = 'grid';
    state.raceTime = 0;
    state.skidMarks = [];
    state.playerBestLap = null;
    const drivers = [{ ...PLAYER, pace: 1, lane: 0, isPlayer: true },
      ...RIVALS.map((r) => ({ ...r, isPlayer: false }))];
    state.cars = drivers.map((driver, i) => {
      const slot = GRID[i];
      const anchor = pointAt(track, track.count - slot.back);
      const x = anchor.x + anchor.nx * slot.side;
      const y = anchor.y + anchor.ny * slot.side;
      return {
        name: driver.name,
        color: driver.color,
        pace: driver.pace,
        lane: driver.lane,
        isPlayer: driver.isPlayer,
        x, y,
        angle: anchor.angle,
        speed: 0,
        sample: track.count - slot.back,
        progress: -slot.back * (track.length / track.count),
        lap: 1,
        nextGate: 1,
        lapStart: 0,
        lapTimes: [],
        finished: false,
        finishTime: null,
        offTrack: false,
        scraping: false,
        skidding: false,
      };
    });
  }

  /** The lights go out: the clock starts and lap 1 timing begins. */
  function startRace() {
    state.phase = 'racing';
    state.raceTime = 0;
    for (const car of state.cars) {
      car.lapStart = 0;
      car.lapTimes = [];
    }
  }

  /** Move one car a step: throttle, steering, drag, grass and the wall. */
  function integrateCar(car, drive, dt) {
    const near = nearestSample(track, car.x, car.y);
    car.offTrack = near.dist > TRACK.halfWidth;
    if (drive.throttle > 0) {
      car.speed += CAR.accel * drive.throttle * dt * (car.offTrack ? 0.45 : 1);
    } else if (drive.throttle < 0) {
      if (car.speed > 5) car.speed += CAR.brake * drive.throttle * dt;
      else car.speed += CAR.reverseAccel * drive.throttle * dt;
    }
    car.speed *= Math.exp(-(CAR.drag + (car.offTrack ? CAR.offTrackDrag : 0)) * dt);
    if (car.offTrack) car.speed = Math.min(car.speed, CAR.offTrackMax);
    car.speed = Math.max(-CAR.maxReverse, Math.min(CAR.maxSpeed, car.speed));

    // Steering: full bite at a crawl, about half at top speed, none standing still.
    const speedShare = Math.min(1, Math.abs(car.speed) / CAR.maxSpeed);
    const turnRate = drive.steer * (CAR.turnLow + (CAR.turnHigh - CAR.turnLow) * speedShare);
    if (Math.abs(car.speed) > 5) car.angle += turnRate * dt * Math.sign(car.speed);
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;

    // Hard steering at speed leaves a skid mark and a slide.
    car.skidding = Math.abs(drive.steer) > 0.75 && Math.abs(car.speed) > 300;
    if (car.skidding && state.skidMarks.length < 400) {
      state.skidMarks.push({ x: car.x, y: car.y, angle: car.angle, age: 0 });
    }
  }

  /** Keep a car inside the wall; a scrape costs speed. Returns true on a scrape. Only cars just outside the
   *  white line are pushed back: a car deep in the infield has a nearest sample on the far side of the loop,
   *  and clamping it there would teleport it across the grass. */
  function holdInside(car) {
    const near = nearestSample(track, car.x, car.y);
    const limit = TRACK.halfWidth + CAR.edgeSlack;
    if (near.dist <= limit || near.dist > limit + 30) return false;
    const nx = (car.x - near.point.x) / near.dist;
    const ny = (car.y - near.point.y) / near.dist;
    car.x = near.point.x + nx * limit;
    car.y = near.point.y + ny * limit;
    car.speed *= 0.6;
    return true;
  }

  /** A car crossed the finish line after every gate: close its lap. */
  function completeLap(car) {
    const lapTime = state.raceTime - car.lapStart;
    car.lapTimes.push(lapTime);
    car.lapStart = state.raceTime;
    car.lap += 1;
    car.nextGate = 1;
    if (car.isPlayer && (state.playerBestLap === null || lapTime < state.playerBestLap)) {
      state.playerBestLap = lapTime;
    }
    if (car.lap > TOTAL_LAPS) {
      car.finished = true;
      car.finishTime = state.raceTime;
    }
  }

  /** Follow one car's sample along the line: gates, then lap progress. Returns an event flag. */
  function followGates(car) {
    const prev = car.sample;
    const near = nearestSample(track, car.x, car.y);
    car.sample = near.index;
    const stepFwd = forwardDistance(track, prev, car.sample);
    let event = 0;
    if (stepFwd > 0 && stepFwd < 40) {
      car.progress += stepFwd * (track.length / track.count);
      const gateIndex = track.gates[car.nextGate].index;
      const toGate = forwardDistance(track, prev, gateIndex);
      if (toGate > 0 && toGate <= stepFwd) {
        if (car.nextGate === 0) {
          completeLap(car);
          if (car.isPlayer) event |= car.finished ? EVENT_FINISH : EVENT_LAP;
        } else {
          car.nextGate = (car.nextGate + 1) % TRACK.gateCount;
        }
      }
    } else if (stepFwd > track.count - 40) {
      // Drove backwards over the line: progress goes back, no gate counts.
      car.progress -= (track.count - stepFwd) * (track.length / track.count);
    }
    // A bigger jump means the nearest sample leapt across the infield:
    // progress and gates stand still, so the cut gains nothing.
    return event;
  }

  /** Live running order: finished cars by their finish time, the rest by progress. */
  function runningOrder() {
    return [...state.cars].sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      return b.progress - a.progress;
    });
  }

  function player() {
    return state.cars[0];
  }

  function positionOf(car) {
    return runningOrder().indexOf(car) + 1;
  }

  function step(dt, playerDrive) {
    if (state.phase !== 'racing') return 0;
    state.raceTime += dt;
    let events = 0;
    for (const car of state.cars) {
      if (car.finished) continue;
      const drive = car.isPlayer ? playerDrive : driveCar(track, car, car.pace, car.lane);
      integrateCar(car, drive, dt);
      if (holdInside(car) && car.isPlayer) events |= EVENT_SCRAPE;
      events |= followGates(car);
    }
    for (const mark of state.skidMarks) mark.age += dt;
    state.skidMarks = state.skidMarks.filter((m) => m.age < 4);
    if (player().finished) state.phase = 'finished';
    return events;
  }

  reset();
  return { state, reset, startRace, step, player, positionOf, runningOrder };
}
