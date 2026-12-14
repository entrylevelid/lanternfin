// The bite: a fish at the bait nibbles (the float twitches) a few times, then takes it (the
// float is pulled under) for a short window. Strike in that window to hook it; strike on a
// nibble and it spooks; wait too long and it spits the hook, often with the bait.

export function createBite(fish, random) {
  const species = fish.species;
  let nibblesLeft = random.int(species.bite.nibbles[0], species.bite.nibbles[1]);
  let timer = random.range(0.7, 1.5);
  const bite = {
    fish,
    stage: 'nibble',
    /** How far the float is pulled down, 0 (riding) to 1 (under); the renderer reads it. */
    dip: 0,
    /** Seconds left in the bite window while stage is 'bite'. */
    windowLeft: 0,
    window: species.bite.window,

    /** Advance dt seconds; returns 'nibble', 'bite', 'expired' or null. */
    update(dt) {
      timer -= dt;
      if (bite.stage === 'nibble') {
        bite.dip = Math.max(0, bite.dip - dt * 3.2);
        if (timer <= 0) {
          if (nibblesLeft > 0) {
            nibblesLeft -= 1;
            bite.dip = random.range(0.25, 0.42);
            timer = random.range(0.6, 1.4);
            return 'nibble';
          }
          bite.stage = 'bite';
          bite.windowLeft = bite.window;
          bite.dip = 1;
          return 'bite';
        }
      } else if (bite.stage === 'bite') {
        bite.windowLeft -= dt;
        bite.dip = 1;
        if (bite.windowLeft <= 0) {
          bite.stage = 'done';
          bite.dip = 0;
          return 'expired';
        }
      }
      return null;
    },

    /** The player strikes: 'hooked', 'early' (only a nibble) or 'late'. */
    strike() {
      if (bite.stage === 'bite') {
        bite.stage = 'done';
        return 'hooked';
      }
      if (bite.stage === 'nibble') {
        bite.stage = 'done';
        return 'early';
      }
      return 'late';
    },
  };
  return bite;
}
