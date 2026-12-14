// The three places to fish on Hollow Lake: the shape of the lake bed under each, where the
// angler stands, and which fish favour it (see species.spots).

import { PX_PER_M, WATER_Y } from './config.js';

function smooth(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export const SPOTS = [
  {
    id: 'dock',
    name: 'Willow Dock',
    blurb: 'Shallow reeds and lily pads. Perch, bream, carp at dusk.',
    unlock: null,
    maxDepth: 3.8,
    feet: { x: 224, y: 324 },
    population: 8,
    /** Depth of the lake bed in metres at logical x. */
    bedDepth(x) {
      const t = (x - 120) / 1060;
      return 0.15 + 3.6 * smooth(t) + 0.22 * Math.sin(x * 0.013) + 0.12 * Math.sin(x * 0.041);
    },
  },
  {
    id: 'point',
    name: 'Stone Point',
    blurb: 'Rocky drop-off in cold water. Trout and pike hunt here.',
    unlock: null,
    maxDepth: 5.4,
    feet: { x: 196, y: 288 },
    population: 8,
    bedDepth(x) {
      const shelf = 1.4 + 3.8 * smooth((x - 300) / 420);
      const rock = x < 270 ? 0.4 + (x / 270) * 1.4 : shelf;
      return rock + 0.3 * Math.sin(x * 0.02 + 1) + 0.18 * Math.sin(x * 0.057);
    },
  },
  {
    id: 'hollow',
    name: 'Deep Hollow',
    blurb: 'Open deep water from a rowboat. Night brings strange lights.',
    unlock: 'boat',
    maxDepth: 8,
    feet: { x: 222, y: 330 },
    population: 9,
    bedDepth(x) {
      return 3.2 + 4.6 * smooth((x - 60) / 640) + 0.35 * Math.sin(x * 0.011 + 2) + 0.2 * Math.sin(x * 0.047);
    },
  },
];

const BY_ID = new Map(SPOTS.map((spot) => [spot.id, spot]));

export function spotById(id) {
  return BY_ID.get(id);
}

/** The y of the lake bed at logical x. */
export function bedY(spot, x) {
  return WATER_Y + Math.max(0.1, spot.bedDepth(x)) * PX_PER_M;
}

/** Where the angler's hands grip the rod butt. */
export function rodGrip(spot) {
  return { x: spot.feet.x + 18, y: spot.feet.y - 48 };
}

/**
 * The rod tip in logical pixels, given how the rod is loaded right now:
 * `pullBack` (0..1 while charging a cast), `bend` (0..1.3 under line tension),
 * and `whip` (-1..1 strike / cast follow-through).
 */
export function rodTip(spot, bend = 0, pullBack = 0, whip = 0) {
  const grip = rodGrip(spot);
  const baseAngle = -0.64 - pullBack * 1.15 + whip * 0.38 + bend * 0.46;
  const reach = 122 - bend * 14;
  return {
    x: grip.x + Math.cos(baseAngle) * reach,
    y: grip.y + Math.sin(baseAngle) * reach + bend * 18,
  };
}

/** The x a hooked fish must be reeled in to before it is lifted out. */
export function landingX(spot) {
  return spot.feet.x + 104;
}
