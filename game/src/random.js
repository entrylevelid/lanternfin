// A small seeded random source (mulberry32) so a seed always replays the same lake.

export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
    /** Pick one item, each weighted by weightOf(item); null when every weight is zero. */
    weighted(list, weightOf) {
      let total = 0;
      for (const item of list) total += Math.max(0, weightOf(item));
      if (total <= 0) return null;
      let roll = next() * total;
      for (const item of list) {
        roll -= Math.max(0, weightOf(item));
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
  };
}
