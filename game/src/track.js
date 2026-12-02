// The circuit: a closed loop drawn from control points through a
// Catmull-Rom spline, sampled into a dense centreline with a tangent at
// every sample. Gates sit across the track at fixed fractions of its length;
// a lap only counts when every gate is crossed in order, so cutting the
// infield gains nothing.
import { TRACK } from './config.js';

/** One point of a Catmull-Rom segment between p1 and p2. */
function catmullRomPoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

/** Sample the closed spline into a dense centreline, then measure it. */
export function buildTrack() {
  const pts = TRACK.controlPoints;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < TRACK.samplesPerSegment; j += 1) {
      raw.push(catmullRomPoint(p0, p1, p2, p3, j / TRACK.samplesPerSegment));
    }
  }
  const count = raw.length;
  const points = raw.map((p, i) => {
    const next = raw[(i + 1) % count];
    const prev = raw[(i - 1 + count) % count];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x, y: p.y, angle: Math.atan2(dy, dx), nx: -dy / len, ny: dx / len };
  });
  let length = 0;
  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % count];
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const gates = [];
  for (let k = 0; k < TRACK.gateCount; k += 1) {
    gates.push({ index: Math.round((k * count) / TRACK.gateCount) % count, fraction: k / TRACK.gateCount });
  }
  return { points, length, gates, count };
}

/** The centreline sample at an index, wrapping round the loop. */
export function pointAt(track, index) {
  const n = track.count;
  return track.points[((index % n) + n) % n];
}

/** How many samples forward from `from` to `to`, going the racing direction. */
export function forwardDistance(track, from, to) {
  const n = track.count;
  return (((to - from) % n) + n) % n;
}

/** The nearest centreline sample to a point, with its distance from the line. */
export function nearestSample(track, x, y) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < track.count; i += 1) {
    const p = track.points[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, point: track.points[best], dist: Math.sqrt(bestD) };
}

/** The sample index nearest to a control point (used to find the chicane for a staged shot). */
export function sampleNear(track, x, y) {
  return nearestSample(track, x, y).index;
}
