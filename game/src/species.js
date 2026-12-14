// The nine species of Hollow Lake: where and when each one swims, what it bites on, how it
// fights on the line, what it is worth, and the colours and shape its portrait is drawn with.
//
// length: cm range; mass: grams = mass * length^3; depth: metres it cruises at;
// times / spots / baits: relative weights (0 = never); fight.pattern names its style on the line.

export const SPECIES = [
  {
    id: 'reedPerch',
    name: 'Reed Perch',
    note: 'Barred and bold. Loves the reeds by the dock at dawn.',
    length: [14, 34], mass: 0.013, depth: [0.3, 2.2], rarity: 1,
    times: { dawn: 1.3, day: 1, dusk: 0.8, night: 0.15 },
    spots: { dock: 1.3, point: 0.8, hollow: 0.2 },
    baits: { worm: 1, cricket: 1.25, dough: 0.3, minnow: 0.6, glow: 0.2 },
    price: { base: 2, perKg: 10 },
    bite: { nibbles: [1, 3], window: 0.85 },
    fight: { power: 0.35, stamina: 0.7, pattern: 'darter', runChance: 0.45, runTime: 0.55, runPower: 1.4, jumpChance: 0 },
    art: {
      shape: 'perch', height: 0.32, tail: 'fork',
      back: '#45612a', side: '#c4b247', belly: '#f1e7bf', fin: '#d9542b', finSoft: '#b9a24a',
      pattern: 'bars', mark: '#2a3612', dorsal: 'spiny',
    },
  },
  {
    id: 'silverDace',
    name: 'Silver Dace',
    note: 'A quick flash near the surface. Strike fast or miss it.',
    length: [10, 24], mass: 0.009, depth: [0, 1.4], rarity: 1.1,
    times: { dawn: 1, day: 1.3, dusk: 1, night: 0.1 },
    spots: { dock: 1, point: 1, hollow: 0.6 },
    baits: { worm: 0.8, cricket: 1.1, dough: 0.9, minnow: 0.2, glow: 0.2 },
    price: { base: 1, perKg: 14 },
    bite: { nibbles: [2, 4], window: 0.5 },
    fight: { power: 0.25, stamina: 0.5, pattern: 'zigzag', runChance: 0.7, runTime: 0.35, runPower: 1.3, jumpChance: 0 },
    art: {
      shape: 'slim', height: 0.22, tail: 'deepfork',
      back: '#35597f', side: '#cdd8e2', belly: '#f6f8fb', fin: '#9fb0bf', finSoft: '#b9c6d2',
      pattern: 'stripe', mark: '#7f98b4', dorsal: 'soft',
    },
  },
  {
    id: 'skyBream',
    name: 'Sky Bream',
    note: 'A blue plate with an orange belly. Circles when hooked.',
    length: [12, 30], mass: 0.021, depth: [0.6, 2.6], rarity: 0.9,
    times: { dawn: 0.6, day: 1.1, dusk: 1.2, night: 0.3 },
    spots: { dock: 1.3, point: 0.6, hollow: 0.3 },
    baits: { worm: 0.7, cricket: 0.5, dough: 1.3, minnow: 0.1, glow: 0.3 },
    price: { base: 3, perKg: 16 },
    bite: { nibbles: [1, 2], window: 0.75 },
    fight: { power: 0.45, stamina: 0.8, pattern: 'circler', runChance: 0.3, runTime: 0.8, runPower: 1.3, jumpChance: 0 },
    art: {
      shape: 'disc', height: 0.56, tail: 'fork',
      back: '#244f8c', side: '#4f97cc', belly: '#f2a04a', fin: '#2d5f9c', finSoft: '#6aa6d6',
      pattern: 'earspot', mark: '#122a55', dorsal: 'long',
    },
  },
  {
    id: 'emberTrout',
    name: 'Ember Trout',
    note: 'Red-speckled leaper of dawn and dusk. Ease off when it jumps.',
    length: [28, 66], mass: 0.0115, depth: [0.8, 3.4], rarity: 0.7,
    times: { dawn: 1.6, day: 0.5, dusk: 1.4, night: 0.2 },
    spots: { dock: 0.3, point: 1.4, hollow: 0.7 },
    baits: { worm: 0.5, cricket: 1.3, dough: 0.2, minnow: 1.1, glow: 0.3 },
    price: { base: 6, perKg: 14 },
    bite: { nibbles: [0, 2], window: 0.6 },
    fight: { power: 0.8, stamina: 1, pattern: 'leaper', runChance: 0.3, runTime: 0.7, runPower: 1.5, jumpChance: 0.24 },
    art: {
      shape: 'trout', height: 0.26, tail: 'square',
      back: '#566536', side: '#c9b58c', belly: '#f2e6d2', fin: '#a7865a', finSoft: '#c8a77a',
      pattern: 'ember', mark: '#d8402c', band: '#e2767a', dorsal: 'soft', adipose: true,
    },
  },
  {
    id: 'glassPike',
    name: 'Glass Pike',
    note: 'Long, pale and toothy. Explodes in bursts, then sulks.',
    length: [48, 112], mass: 0.0062, depth: [0.8, 4], rarity: 0.55,
    times: { dawn: 0.9, day: 1.3, dusk: 0.8, night: 0.2 },
    spots: { dock: 0.4, point: 1.2, hollow: 1 },
    baits: { worm: 0.2, cricket: 0.3, dough: 0, minnow: 1.7, glow: 0.4 },
    price: { base: 10, perKg: 9 },
    bite: { nibbles: [0, 1], window: 0.5 },
    fight: { power: 1.15, stamina: 1.2, pattern: 'burster', runChance: 0.2, runTime: 1.3, runPower: 1.9, jumpChance: 0.05 },
    art: {
      shape: 'pike', height: 0.17, tail: 'fork',
      back: '#3f6a3a', side: '#9cc38a', belly: '#e8f1dd', fin: '#7aa46a', finSoft: '#a9cc96',
      pattern: 'glass', mark: '#e6f5c8', dorsal: 'rear', translucent: true,
    },
  },
  {
    id: 'moonCarp',
    name: 'Moon Carp',
    note: 'Big golden scales. Plods off on long, heavy runs.',
    length: [38, 92], mass: 0.017, depth: [1.4, 4.5], rarity: 0.5,
    times: { dawn: 0.5, day: 0.4, dusk: 1.4, night: 1.1 },
    spots: { dock: 1, point: 0.5, hollow: 0.8 },
    baits: { worm: 0.4, cricket: 0.1, dough: 1.7, minnow: 0, glow: 0.5 },
    price: { base: 8, perKg: 7 },
    bite: { nibbles: [2, 4], window: 0.9 },
    fight: { power: 1.2, stamina: 1.6, pattern: 'plodder', runChance: 0.15, runTime: 2.4, runPower: 1.4, jumpChance: 0 },
    art: {
      shape: 'carp', height: 0.36, tail: 'fork',
      back: '#6e4f18', side: '#d8a943', belly: '#f4dd9e', fin: '#b0702c', finSoft: '#cf9548',
      pattern: 'scales', mark: '#8a6220', dorsal: 'long', barbels: 'short',
    },
  },
  {
    id: 'mudCatfish',
    name: 'Mud Catfish',
    note: 'Whiskered bottom-dweller. Dives for the mud at night.',
    length: [40, 120], mass: 0.0095, depth: [2.2, 8], rarity: 0.5,
    times: { dawn: 0.4, day: 0.15, dusk: 0.9, night: 1.6 },
    spots: { dock: 0.3, point: 0.7, hollow: 1.4 },
    baits: { worm: 1, cricket: 0.2, dough: 0.5, minnow: 0.9, glow: 1.2 },
    price: { base: 8, perKg: 6 },
    bite: { nibbles: [1, 3], window: 0.8 },
    fight: { power: 1.35, stamina: 1.7, pattern: 'diver', runChance: 0.2, runTime: 1.6, runPower: 1.5, jumpChance: 0 },
    art: {
      shape: 'catfish', height: 0.2, tail: 'round',
      back: '#34342c', side: '#6b6550', belly: '#d9d3b9', fin: '#4a4738', finSoft: '#5f5a47',
      pattern: 'mottle', mark: '#25251f', dorsal: 'small', barbels: 'long', adipose: true,
    },
  },
  {
    id: 'lanternfin',
    name: 'Lanternfin',
    note: 'Glows in the deep, only at night. Flickers side to side.',
    length: [18, 44], mass: 0.019, depth: [3, 8], rarity: 0.32,
    times: { dawn: 0, day: 0, dusk: 0.2, night: 1.4 },
    spots: { dock: 0, point: 0.3, hollow: 1.3 },
    baits: { worm: 0.2, cricket: 0.2, dough: 0.1, minnow: 0.4, glow: 2.2 },
    price: { base: 45, perKg: 70 },
    bite: { nibbles: [1, 2], window: 0.45 },
    fight: { power: 0.9, stamina: 1, pattern: 'flicker', runChance: 0.8, runTime: 0.3, runPower: 1.7, jumpChance: 0 },
    art: {
      shape: 'lantern', height: 0.42, tail: 'fan',
      back: '#24183f', side: '#46307a', belly: '#8d62c4', fin: '#3a2766', finSoft: '#6a4aa8',
      pattern: 'glow', mark: '#7ff3ff', dorsal: 'long', lure: true,
    },
  },
  {
    id: 'ghostSturgeon',
    name: 'Ghost Sturgeon',
    note: 'The lake\'s armoured elder. Strong line, long patience.',
    length: [80, 180], mass: 0.0058, depth: [4, 8], rarity: 0.12,
    times: { dawn: 0.8, day: 0.1, dusk: 0.3, night: 0.9 },
    spots: { dock: 0, point: 0.1, hollow: 1 },
    baits: { worm: 0.3, cricket: 0, dough: 0.3, minnow: 1, glow: 1 },
    price: { base: 40, perKg: 9 },
    bite: { nibbles: [2, 4], window: 0.7 },
    fight: { power: 2, stamina: 3, pattern: 'titan', runChance: 0.12, runTime: 3, runPower: 1.5, jumpChance: 0 },
    art: {
      shape: 'sturgeon', height: 0.15, tail: 'shark',
      back: '#80868e', side: '#b6bcc3', belly: '#ecebe4', fin: '#8f959c', finSoft: '#a5abb2',
      pattern: 'scutes', mark: '#5d636b', dorsal: 'rear', barbels: 'under',
    },
  },
];

const BY_ID = new Map(SPECIES.map((species) => [species.id, species]));

export function speciesById(id) {
  return BY_ID.get(id);
}

/** Grams to kilograms for a fish of this species and length. */
export function weightKgFor(species, lengthCm) {
  return (species.mass * lengthCm ** 3) / 1000;
}

/** Market value in whole coins of one fish. */
export function valueFor(species, weightKg) {
  return Math.max(1, Math.round(species.price.base + species.price.perKg * weightKg));
}

/** How big a species is drawn, in logical pixels, for a body length in cm. */
export function drawLengthPx(lengthCm) {
  return 26 + lengthCm * 1.15;
}

/** 0 for the smallest of its kind, 1 for the largest. */
export function sizeFraction(species, lengthCm) {
  const [min, max] = species.length;
  return Math.min(1, Math.max(0, (lengthCm - min) / (max - min)));
}

/** Roll a body length, skewed so big fish are rarer. */
export function rollLength(species, random) {
  const [min, max] = species.length;
  const skew = random.next() ** 1.8;
  return min + (max - min) * skew;
}
