// How a car drives itself: pure pursuit of a point up the racing line, at
// a pace of its own, braking where the road ahead bends. The rivals use it
// every step; the screenshot scenes and the simulation steer the player's
// car with it too, as an autopilot.
import { CAR } from './config.js';
import { pointAt } from './track.js';

/** Smallest signed turn from heading `from` to heading `to`, in radians. */
function angleDifference(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * Drive input for a car: throttle 1 (accelerate), -1 (brake), 0 (coast) and
 * steer -1 (left) to 1 (right). `pace` is the share of top speed the driver
 * aims for; `lane` is a sideways offset from the centreline in pixels.
 */
export function driveCar(track, car, pace, lane) {
  const speed = Math.abs(car.speed);
  const lookAhead = Math.round(16 + speed * 0.045);
  const target = pointAt(track, car.sample + lookAhead);
  // Aim at the racing line, shifted sideways into this driver's lane.
  const aimX = target.x + target.nx * lane;
  const aimY = target.y + target.ny * lane;
  const desired = Math.atan2(aimY - car.y, aimX - car.x);
  const steer = Math.max(-1, Math.min(1, angleDifference(car.angle, desired) * 2.4));

  // How sharply the road bends ahead: brake for it, flat out where it is straight.
  const near = pointAt(track, car.sample + 12);
  const far = pointAt(track, car.sample + 46);
  const bend = Math.abs(angleDifference(near.angle, far.angle));
  const bendFactor = Math.max(0.42, 1 - bend * 1.15);
  const targetSpeed = CAR.maxSpeed * pace * bendFactor;
  let throttle = 0;
  if (car.speed < targetSpeed) throttle = 1;
  else if (car.speed > targetSpeed + 40) throttle = -0.7;
  return { throttle, steer };
}
