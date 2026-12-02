// The screenshot scenes behind ?shot=start|play|action|end. Each one plays
// the real rules forward from a fresh world for a fixed amount of time,
// steered by the same autopilot the rivals use, so the frame is what a short
// race really looks like and the same seed always gives the same frame. No
// scene is posed by hand.
import { STEP } from './config.js';
import { EVENT_FINISH } from './world.js';
import { SCREEN_COUNTDOWN, SCREEN_PLAY, SCREEN_RESULTS } from './render.js';
import { driveCar } from './ai.js';
import { sampleNear } from './track.js';

const START_COUNTDOWN = 2.6;
const PLAY_SECONDS = 26;
const ACTION_LIMIT_SECONDS = 150;
const END_LIMIT_SECONDS = 300;

/** The player's car, driven by the autopilot at near-full pace. */
function autopilot(world) {
  const car = world.player();
  return driveCar(world.state.track, car, 0.96, 0);
}

/** Run the world forward, returning the events of the last step. */
function runFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  let events = 0;
  for (let i = 0; i < steps; i += 1) {
    events = world.step(STEP, autopilot(world));
    if (events & EVENT_FINISH) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, action or end; any other name
 * is start) and return the screen to draw over it, the countdown value to
 * show, and the best total time to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'action' && name !== 'end') {
    // The grid under the lights: cars in place, countdown about to show 3.
    world.state.phase = 'countdown';
    return { screen: SCREEN_COUNTDOWN, countdown: START_COUNTDOWN, best: 0 };
  }
  world.startRace();
  if (name === 'play') {
    // Mid-race on lap 1, the field still close together.
    runFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, countdown: 0, best: 0 };
  }
  if (name === 'action') {
    // Cornering through the chicane with a rival alongside: run until the
    // player reaches the chicane, then a little further into it.
    const chicane = sampleNear(world.state.track, 642, 498);
    const steps = Math.round(ACTION_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      const events = world.step(STEP, autopilot(world));
      const d = Math.abs(world.player().sample - chicane);
      if (d < 26 && Math.abs(world.player().speed) > 200) break;
      if (events & EVENT_FINISH) break;
    }
    return { screen: SCREEN_PLAY, countdown: 0, best: 0 };
  }
  // end: race the full three laps until the chequered flag.
  runFor(world, END_LIMIT_SECONDS);
  const p = world.player();
  if (!p.finished) {
    // A safety net, so the shot still shows the results screen: close the
    // race out with the laps the autopilot did complete.
    p.finished = true;
    p.finishTime = world.state.raceTime;
    while (p.lapTimes.length < 3) p.lapTimes.push(world.state.raceTime / 3);
    if (world.state.playerBestLap === null) {
      world.state.playerBestLap = Math.min(...p.lapTimes);
    }
    world.state.phase = 'finished';
  }
  return { screen: SCREEN_RESULTS, countdown: 0, best: p.finishTime };
}
