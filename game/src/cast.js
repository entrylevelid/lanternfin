// The cast: hold to charge, the power meter swings up and down at the rod's pace, release to
// throw. The rod's reach turns power into distance; the float flies an arc and lands.

import { VIEW, WATER_Y } from './config.js';

export function createCast() {
  return {
    phase: 'idle',
    power: 0,
    rising: true,
    /** Flight: from the rod tip to the landing x over `duration` seconds. */
    fromX: 0, fromY: 0, toX: 0, duration: 0, elapsed: 0,
    x: 0, y: 0,
  };
}

export function startCharging(cast) {
  cast.phase = 'charging';
  cast.power = 0;
  cast.rising = true;
}

/** Swing the power meter; a stiffer rod swings it faster. */
export function updateCharge(cast, rod, dt) {
  const speed = 0.85 * rod.meterSpeed;
  cast.power += (cast.rising ? 1 : -1) * speed * dt;
  if (cast.power >= 1) {
    cast.power = 1;
    cast.rising = false;
  } else if (cast.power <= 0) {
    cast.power = 0;
    cast.rising = true;
  }
}

/** Where a cast at `power` lands with this rod, from the rod tip. */
export function castDistanceX(tip, rod, power) {
  return Math.min(VIEW.width - 30, tip.x + 70 + power * rod.maxCast);
}

export function releaseCast(cast, tip, rod) {
  cast.phase = 'flying';
  cast.fromX = tip.x;
  cast.fromY = tip.y;
  cast.toX = castDistanceX(tip, rod, cast.power);
  cast.duration = 0.55 + cast.power * 0.55;
  cast.elapsed = 0;
  cast.x = cast.fromX;
  cast.y = cast.fromY;
}

/** Fly the float; returns true on the frame it lands. */
export function updateFlight(cast, dt) {
  cast.elapsed += dt;
  const t = Math.min(1, cast.elapsed / cast.duration);
  const apex = 90 + (cast.toX - cast.fromX) * 0.22;
  cast.x = cast.fromX + (cast.toX - cast.fromX) * t;
  cast.y = cast.fromY + (WATER_Y - cast.fromY) * t - apex * 4 * t * (1 - t);
  if (t >= 1) {
    cast.phase = 'landed';
    cast.y = WATER_Y;
    return true;
  }
  return false;
}
