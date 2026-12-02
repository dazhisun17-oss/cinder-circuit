// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The race moves between five screens: title,
// countdown, play, paused and results. Keyboard drives the car; the mouse
// starts and restarts from the menus.
//
// ?seed=N fixes the trackside decoration. ?shot=start|play|action|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, CAR, KMH_PER_PX_S, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { EVENT_FINISH, EVENT_LAP, EVENT_SCRAPE, createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_COUNTDOWN, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE, formatTime } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** The countdown from lights to GO, in seconds. */
const COUNTDOWN_SECONDS = 3.0;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed + 1));
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.countdown);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let countdown = COUNTDOWN_SECONDS;
  let lastBeep = COUNTDOWN_SECONDS;
  let accumulator = 0;
  let last = performance.now();
  let statusAt = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and the lap calls.
  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    audio.unlock();
    world.reset();
    countdown = COUNTDOWN_SECONDS;
    lastBeep = COUNTDOWN_SECONDS;
    accumulator = 0;
    screen = SCREEN_COUNTDOWN;
    world.state.phase = 'countdown';
    announce('Cinder Circuit. Lights out in three, two, one.');
  }

  function endRace() {
    screen = SCREEN_RESULTS;
    audio.fanfare();
    audio.setEngine(0, false);
    const p = world.player();
    const pos = world.positionOf(p);
    if (p.finishTime && (best === 0 || p.finishTime * 1000 < best)) {
      best = Math.round(p.finishTime * 1000);
      saveBest(best);
    }
    announce(`Race complete. You finished position ${pos} of ${world.state.cars.length}. Total time ${formatTime(p.finishTime)}. Best lap ${formatTime(world.state.playerBestLap)}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startRace();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_RESULTS)) startRace();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_COUNTDOWN) {
      countdown -= STEP;
      const whole = Math.ceil(countdown);
      if (whole < lastBeep && whole > 0) {
        lastBeep = whole;
        audio.countdownBeep(false);
      }
      if (countdown <= 0) {
        audio.countdownBeep(true);
        world.startRace();
        screen = SCREEN_PLAY;
        announce('Go! Lap 1 of 3.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP, input.drive());
    const p = world.player();
    audio.setEngine(Math.min(1, Math.abs(p.speed) / CAR.maxSpeed), p.skidding || p.scraping);
    if (events & EVENT_LAP) {
      audio.countdownBeep(true);
      announce(`Lap ${p.lap} of 3. Last lap ${formatTime(p.lapTimes[p.lapTimes.length - 1])}.`);
    }
    if (events & EVENT_SCRAPE) announce('Scraped the wall.');
    if (events & EVENT_FINISH) endRace();
    const now = performance.now();
    if (now - statusAt > 1000) {
      statusAt = now;
      announce(`Lap ${Math.min(p.lap, 3)} of 3. Speed ${Math.round(Math.abs(p.speed) * KMH_PER_PX_S)} km/h. Position ${world.positionOf(p)} of ${world.state.cars.length}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_COUNTDOWN || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_COUNTDOWN || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, countdown);
  }

  // Leaving the tab pauses a running race rather than letting rivals pull away unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  // M toggles the sound.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') audio.toggleMute();
  });

  announce('Cinder Circuit. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
