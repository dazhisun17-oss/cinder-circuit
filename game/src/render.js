// Everything the player sees: the circuit pre-painted once onto an offscreen
// canvas (grass, gravel runoff, kerbs, the chequered start line, trees and a
// grandstand), the cars and skid marks over it, and the HUD and screens.
// The whole track is always in view, so one screenshot shows the circuit,
// the cars, the lap counter and the speed at a glance.
import { CAR, FIELD, FONT, KMH_PER_PX_S, PALETTE, TOTAL_LAPS } from './config.js';
import { paintTrackLayer } from './scenery.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_RESULTS = 'results';

/** Lap and race times as m:ss.mmm. */
export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

/** The speed readout: pixels per second shown as km/h. */
export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * KMH_PER_PX_S);
}

/** Live running order position of the player's car: finished cars first by finish time, the rest by progress. */
function playerPosition(state) {
  const ordered = [...state.cars].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    return b.progress - a.progress;
  });
  return ordered.indexOf(state.cars[0]) + 1;
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  let trackLayer = null;
  let dpr = 1;

  function fitCanvas() {
    dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth * dpr;
    const h = canvas.clientHeight * dpr;
    if (canvas.width !== Math.round(w) || canvas.height !== Math.round(h)) {
      canvas.width = Math.round(w);
      canvas.height = Math.round(h);
    }
  }

  function drawCar(car, index) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(-CAR.length / 2 + 2, -CAR.width / 2 + 3, CAR.length, CAR.width, 6);
    ctx.fill();
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(CAR.length / 2 - 6, -CAR.width / 2 + 2, 3, 3);
    ctx.fillRect(CAR.length / 2 - 6, CAR.width / 2 - 5, 3, 3);
    ctx.fillStyle = '#16181d';
    ctx.beginPath();
    ctx.roundRect(-4, -CAR.width / 2 + 3, 10, CAR.width - 6, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16181d';
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), 2, 0.5);
    ctx.restore();
    if (car.isPlayer) {
      // A marker over the player's car, so it is easy to find at a glance.
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.moveTo(car.x, car.y - 30);
      ctx.lineTo(car.x - 6, car.y - 40);
      ctx.lineTo(car.x + 6, car.y - 40);
      ctx.closePath();
      ctx.fill();
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawHud(state, screen) {
    const p = state.cars[0];
    const lap = Math.min(p.lap, TOTAL_LAPS);
    panel(12, 10, 250, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`LAP ${lap}/${TOTAL_LAPS}`, 28, 40);
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(state.cars.length > 1 ? `${p.name} · ${state.cars.length} cars` : '', 28, 62);

    panel(515, 10, 250, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${speedKmh(p)}`, 640, 46);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('km/h', 640, 66);
    ctx.textAlign = 'left';

    panel(1018, 10, 250, 64);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`P${playerPosition(state)} / ${state.cars.length}`, 1252, 40);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`RACE ${formatTime(state.raceTime)}`, 1252, 62);
    ctx.textAlign = 'left';

    // Lap times along the bottom.
    const currentLap = state.raceTime - p.lapStart;
    panel(12, 646, 300, 62);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText('LAP TIME', 28, 668);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(formatTime(state.phase === 'grid' ? 0 : currentLap), 28, 694);
    panel(968, 646, 300, 62);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText('BEST LAP', 984, 668);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(formatTime(state.playerBestLap), 984, 694);

    if (p.offTrack && screen === SCREEN_PLAY) {
      ctx.fillStyle = '#ffb020';
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('OFF TRACK — SLOWING DOWN', FIELD.width / 2, 108);
      ctx.textAlign = 'left';
    }
  }

  function centreText(text, y, size, color, bold = true) {
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(text, FIELD.width / 2, y);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, countdown) {
    fitCanvas();
    if (!trackLayer) trackLayer = paintTrackLayer(state.track, random);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.drawImage(trackLayer, 0, 0);
    for (const mark of state.skidMarks) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.angle);
      ctx.fillStyle = PALETTE.skid;
      ctx.fillRect(-CAR.length / 2, -CAR.width / 2 - 2, CAR.length, 4);
      ctx.fillRect(-CAR.length / 2, CAR.width / 2 - 2, CAR.length, 4);
      ctx.restore();
    }
    const order = [...state.cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const car of order) drawCar(car, state.cars.indexOf(car));

    if (screen === SCREEN_TITLE || screen === SCREEN_COUNTDOWN || screen === SCREEN_PLAY
      || screen === SCREEN_PAUSED) {
      drawHud(state, screen);
    }

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(6, 10, 18, 0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      centreText('CINDER CIRCUIT', 250, 64, PALETTE.text);
      centreText('Three laps. Three rivals. One chequered line.', 292, 22, PALETTE.muted, false);
      panel(440, 330, 400, 150);
      centreText('Drive: Arrow keys or WASD', 372, 19, PALETTE.text, false);
      centreText('Start / restart: Space or click  ·  R: restart', 400, 19, PALETTE.text, false);
      centreText('Pause: P  ·  Mute: M', 428, 19, PALETTE.text, false);
      centreText(`Best total time: ${formatTime(best)}`, 458, 19, PALETTE.accent, false);
      centreText('Press SPACE or click to start', 540, 26, PALETTE.accent);
    } else if (screen === SCREEN_COUNTDOWN) {
      const n = Math.ceil(countdown);
      centreText(n > 0 ? String(n) : 'GO!', 380, 120, n > 0 ? PALETTE.text : PALETTE.accent);
      centreText('Lights out in a moment — hold UP to launch', 430, 20, PALETTE.muted, false);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(6, 10, 18, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      centreText('PAUSED', 350, 56, PALETTE.text);
      centreText('Press P or Space to keep racing', 398, 20, PALETTE.muted, false);
    } else if (screen === SCREEN_RESULTS) {
      const p = state.cars[0];
      const pos = playerPosition(state);
      const total = p.finishTime ?? state.raceTime;
      ctx.fillStyle = 'rgba(6, 10, 18, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      panel(340, 150, 600, 400);
      centreText('RACE COMPLETE', 215, 44, PALETTE.accent);
      centreText(`You finished P${pos} of ${state.cars.length}`, 262, 26, PALETTE.text);
      centreText(`Total time  ${formatTime(total)}`, 318, 24, PALETTE.text, false);
      centreText(`Best lap  ${formatTime(state.playerBestLap)}`, 352, 24, PALETTE.text, false);
      p.lapTimes.forEach((t, i) => {
        centreText(`Lap ${i + 1}   ${formatTime(t)}`, 392 + i * 30, 20, PALETTE.muted, false);
      });
      centreText('Press R or Space to race again', 508, 22, PALETTE.accent);
    }
  }

  return {
    draw,
    /** Convert a canvas pixel to playfield coordinates (menus use clicks only, so this is a spare). */
    toField(x, y) {
      const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
      const ox = (canvas.width - FIELD.width * scale) / 2;
      const oy = (canvas.height - FIELD.height * scale) / 2;
      return { x: (x * dpr - ox) / scale, y: (y * dpr - oy) / scale };
    },
  };
}
