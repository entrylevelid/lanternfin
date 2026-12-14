// Rods, lines, bait and the boat pass the tackle shop sells, and what each one changes.
//
// A rod sets how far a cast flies, how fast the power meter swings (a calmer meter is easier
// to stop where you want), how fast it reels and how much its flex soaks up a fish's surges.
// A line sets the tension it survives and how deep the float can be set.

export const RODS = [
  { id: 'twig', name: 'Willow Twig', price: 0, maxCast: 520, meterSpeed: 1.3, reel: 1, flex: 1,
    blurb: 'Short casts, quick meter.' },
  { id: 'ash', name: 'Ashwood Caster', price: 90, maxCast: 760, meterSpeed: 1, reel: 1.2, flex: 1.3,
    blurb: 'Reaches the drop-off. Softer flex.' },
  { id: 'carbon', name: 'Heron Carbon', price: 280, maxCast: 960, meterSpeed: 0.8, reel: 1.45, flex: 1.6,
    blurb: 'Casts across the lake. Calm meter.' },
];

export const LINES = [
  { id: 'cotton', name: 'Cotton Twine', price: 0, strength: 1, maxDepth: 3, width: 1.1, color: '#f4efe0',
    blurb: 'Snaps under big fish. Float to 3 m.' },
  { id: 'hemp', name: 'Braided Hemp', price: 70, strength: 1.6, maxDepth: 5.5, width: 1.5, color: '#e9c98a',
    blurb: '60% stronger. Float to 5.5 m.' },
  { id: 'silk', name: 'Spider Silk', price: 220, strength: 2.4, maxDepth: 8, width: 1.3, color: '#dff6ff',
    blurb: '2.4x strength. Reaches the bottom.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', pack: 10, price: 4, start: 25, color: '#d77a86',
    blurb: 'Takes anything small. Catfish too.' },
  { id: 'cricket', name: 'Cricket', pack: 8, price: 8, start: 0, color: '#7a5a2e',
    blurb: 'Perch, dace and trout.' },
  { id: 'dough', name: 'Honey Dough', pack: 8, price: 7, start: 0, color: '#e9cf8f',
    blurb: 'Bream and carp love it.' },
  { id: 'minnow', name: 'Live Minnow', pack: 6, price: 14, start: 0, color: '#c3cfd8',
    blurb: 'For pike, trout, the big ones.' },
  { id: 'glow', name: 'Glow Grub', pack: 5, price: 22, start: 0, color: '#7ff3ff',
    blurb: 'Shines at night. Lanternfin bait.' },
];

export const BOAT_PASS = { id: 'boat', name: 'Rowboat Hire', price: 150,
  blurb: 'Row out to Deep Hollow, 8 m deep.' };

const ROD_BY_ID = new Map(RODS.map((rod) => [rod.id, rod]));
const LINE_BY_ID = new Map(LINES.map((line) => [line.id, line]));
const BAIT_BY_ID = new Map(BAITS.map((bait) => [bait.id, bait]));

export const rodById = (id) => ROD_BY_ID.get(id);
export const lineById = (id) => LINE_BY_ID.get(id);
export const baitById = (id) => BAIT_BY_ID.get(id);

/** The tackle a new angler owns. */
export function createLoadout() {
  const baitCounts = {};
  for (const bait of BAITS) baitCounts[bait.id] = bait.start;
  return {
    rod: 'twig',
    line: 'cotton',
    bait: 'worm',
    ownedRods: ['twig'],
    ownedLines: ['cotton'],
    baitCounts,
  };
}

/** Next bait in the box (direction +1 / -1) that has any left; stays put when none do. */
export function cycleBait(loadout, direction) {
  const index = BAITS.findIndex((bait) => bait.id === loadout.bait);
  for (let offset = 1; offset <= BAITS.length; offset += 1) {
    const candidate = BAITS[(index + direction * offset + BAITS.length * 2) % BAITS.length];
    if (loadout.baitCounts[candidate.id] > 0) {
      loadout.bait = candidate.id;
      return candidate;
    }
  }
  return baitById(loadout.bait);
}
