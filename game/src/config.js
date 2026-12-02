// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A race is this many laps of the circuit. */
export const TOTAL_LAPS = 3;

export const TRACK = {
  /** Half the drivable width, in pixels. */
  halfWidth: 46,
  /** Samples per control-point segment of the centreline spline. */
  samplesPerSegment: 40,
  /** Checkpoint gates around the lap, gate 0 being the start/finish line. */
  gateCount: 8,
  /**
   * The circuit's control points, in order. A fast top straight, a tight
   * right-hander, a long bottom straight with an S-shaped chicane, and a
   * sweeping left back to the start. The loop runs clockwise on screen.
   */
  controlPoints: [
    { x: 240, y: 178 },
    { x: 520, y: 128 },
    { x: 820, y: 138 },
    { x: 1062, y: 202 },
    { x: 1122, y: 362 },
    { x: 1018, y: 542 },
    { x: 762, y: 582 },
    { x: 642, y: 498 },
    { x: 558, y: 582 },
    { x: 338, y: 580 },
    { x: 178, y: 458 },
    { x: 158, y: 298 },
  ],
};

/** The player's car: a single speed along its heading, with steering that bites less the faster it goes. */
export const CAR = {
  length: 32,
  width: 17,
  accel: 430,
  brake: 780,
  reverseAccel: 280,
  /** Top speed on tarmac, pixels per second (about 195 km/h on the HUD scale). */
  maxSpeed: 545,
  maxReverse: 130,
  /** Gentle drag on tarmac. */
  drag: 0.32,
  /** Extra drag on the grass, plus a hard cap, so the grass is never the fast way round. */
  offTrackDrag: 2.4,
  offTrackMax: 155,
  /** How far past the white line the car may run before the wall pushes it back. */
  edgeSlack: 13,
  /** Steering rate at crawling speed, radians per second. */
  turnLow: 2.5,
  /** Steering rate at top speed, radians per second. */
  turnHigh: 1.05,
};

/** How fast each rival drives, as a share of the player's top speed. */
export const RIVALS = [
  { name: 'Mara', color: '#e5484d', pace: 0.87, lane: -16 },
  { name: 'Juno', color: '#3e7bfa', pace: 0.92, lane: 14 },
  { name: 'Pip', color: '#2fbf71', pace: 0.97, lane: -6 },
];

export const PLAYER = { name: 'You', color: '#f5a623' };

/** Pixels per second shown as one km/h on the speed readout. */
export const KMH_PER_PX_S = 0.36;

export const PALETTE = {
  grassA: '#4c8a3f',
  grassB: '#45803a',
  grassDark: '#3d7334',
  gravel: '#8a7f6a',
  asphalt: '#3c4048',
  asphaltInner: '#43474f',
  edgeLine: '#e8e8e8',
  kerbRed: '#d43a2f',
  kerbWhite: '#f2f2f2',
  centreDash: '#e8c33a',
  startWhite: '#f5f5f5',
  startBlack: '#141414',
  tree: '#2e6b2a',
  treeLight: '#3a7d33',
  tyre: '#1c1e22',
  grandstand: '#5a6270',
  grandstandRoof: '#c94f43',
  text: '#f2f5ff',
  muted: '#b9c0d4',
  panel: 'rgba(8, 12, 24, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  accent: '#f5a623',
  skid: 'rgba(20, 20, 24, 0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best total race time is kept between visits (this browser only). */
export const BEST_KEY = 'cinder-circuit.best.total.ms';
