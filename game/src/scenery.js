// The circuit's scenery, painted once onto an offscreen canvas: mown grass,
// gravel runoff, the asphalt with white edge lines, red-and-white kerbs, the
// chequered start line, trees, tyre stacks guarding the chicane and a
// grandstand beside the start straight. The renderer draws this layer every
// frame and paints only the moving things over it.
import { FIELD, FONT, PALETTE, TRACK } from './config.js';
import { nearestSample } from './track.js';

/** Paint the whole circuit onto a fresh 1280x720 canvas and return it. */
export function paintTrackLayer(track, random) {
  const layer = document.createElement('canvas');
  layer.width = FIELD.width;
  layer.height = FIELD.height;
  const c = layer.getContext('2d');
  // Mown grass: alternating bands.
  c.fillStyle = PALETTE.grassA;
  c.fillRect(0, 0, FIELD.width, FIELD.height);
  c.fillStyle = PALETTE.grassB;
  for (let y = 0; y < FIELD.height; y += 120) c.fillRect(0, y, FIELD.width, 60);
  // Gravel runoff ringing the road, then the asphalt with white edge lines.
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const trace = () => {
    c.beginPath();
    const pts = track.points;
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) c.lineTo(pts[i].x, pts[i].y);
    c.closePath();
  };
  trace();
  c.strokeStyle = PALETTE.gravel;
  c.lineWidth = TRACK.halfWidth * 2 + 34;
  c.stroke();
  trace();
  c.strokeStyle = PALETTE.edgeLine;
  c.lineWidth = TRACK.halfWidth * 2 + 4;
  c.stroke();
  trace();
  c.strokeStyle = PALETTE.asphalt;
  c.lineWidth = TRACK.halfWidth * 2;
  c.stroke();
  trace();
  c.strokeStyle = PALETTE.asphaltInner;
  c.lineWidth = TRACK.halfWidth * 2 - 14;
  c.stroke();
  // Dashed centre line.
  trace();
  c.strokeStyle = PALETTE.centreDash;
  c.lineWidth = 3;
  c.setLineDash([20, 30]);
  c.globalAlpha = 0.75;
  c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 1;
  // Red-and-white kerbs along both edges, a block every few samples.
  for (let i = 0; i < track.count; i += 7) {
    const p = track.points[i];
    const red = Math.floor(i / 7) % 2 === 0;
    c.fillStyle = red ? PALETTE.kerbRed : PALETTE.kerbWhite;
    for (const side of [-1, 1]) {
      const ex = p.x + p.nx * side * (TRACK.halfWidth - 1);
      const ey = p.y + p.ny * side * (TRACK.halfWidth - 1);
      c.save();
      c.translate(ex, ey);
      c.rotate(p.angle);
      c.fillRect(-7, -5, 14, 10);
      c.restore();
    }
  }
  // The chequered start/finish line across the road at sample 0.
  const start = track.points[0];
  c.save();
  c.translate(start.x, start.y);
  c.rotate(start.angle);
  const cols = 8;
  const rows = 2;
  const cell = (TRACK.halfWidth * 2) / cols;
  for (let r = 0; r < rows; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      c.fillStyle = (r + col) % 2 === 0 ? PALETTE.startWhite : PALETTE.startBlack;
      c.fillRect(-7 + r * 7, -TRACK.halfWidth + col * cell, 7, cell);
    }
  }
  c.restore();
  // Trees outside the road, and tyre stacks guarding the chicane.
  for (let i = 0; i < 46; i += 1) {
    const x = 30 + random() * (FIELD.width - 60);
    const y = 30 + random() * (FIELD.height - 60);
    if (nearestSample(track, x, y).dist < 118) continue;
    c.fillStyle = PALETTE.tree;
    c.beginPath();
    c.arc(x, y, 13 + random() * 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = PALETTE.treeLight;
    c.beginPath();
    c.arc(x - 4, y - 4, 7 + random() * 4, 0, Math.PI * 2);
    c.fill();
  }
  for (const [tx, ty] of [[700, 470], [716, 492], [600, 612], [616, 612]]) {
    c.fillStyle = PALETTE.tyre;
    c.beginPath();
    c.arc(tx, ty, 9, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#555';
    c.lineWidth = 2;
    c.stroke();
  }
  // The grandstand beside the start straight, between the HUD panels.
  c.fillStyle = PALETTE.grandstand;
  c.fillRect(296, 52, 200, 26);
  c.fillStyle = PALETTE.grandstandRoof;
  c.fillRect(296, 46, 200, 8);
  c.fillStyle = PALETTE.text;
  c.font = `bold 13px ${FONT}`;
  c.textAlign = 'center';
  c.fillText('CINDER CIRCUIT', 396, 70);
  return layer;
}
