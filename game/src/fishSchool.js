// The fish swimming under the current spot: who turns up (by spot, time of day and rarity),
// how they cruise at their own depths, and which one notices the bait and swims over to it.

import { PX_PER_M, VIEW, WATER_Y } from './config.js';
import { SPECIES, drawLengthPx, rollLength, weightKgFor } from './species.js';
import { bedY } from './spots.js';

const CRUISE_SPEED = {
  darter: 34, zigzag: 52, circler: 24, leaper: 44, burster: 30, plodder: 20, diver: 18, flicker: 24, titan: 15,
};
/** How far, in pixels, a fish can notice a bait. */
const NOTICE_RANGE = 230;
const NOTICE_DEPTH = 1.7 * PX_PER_M;

let nextFishId = 1;

/** How likely a species is to be here now: spot x time x rarity. */
export function presenceWeight(species, spotId, periodId) {
  return (species.spots[spotId] ?? 0) * (species.times[periodId] ?? 0) * species.rarity;
}

/** A new fish of this species, at x, cruising at a depth it likes that the bed allows. */
export function spawnFish(species, spot, x, random) {
  const lengthCm = rollLength(species, random);
  const bed = bedY(spot, x);
  const fish = {
    id: nextFishId,
    species,
    lengthCm,
    weightKg: weightKgFor(species, lengthCm),
    sizePx: drawLengthPx(lengthCm),
    x,
    y: 0,
    homeY: 0,
    dir: random.chance(0.5) ? 1 : -1,
    speed: CRUISE_SPEED[species.fight.pattern] * random.range(0.8, 1.2),
    phase: random.range(0, Math.PI * 2),
    mood: 'cruise',
    moodTime: 0,
    turnIn: random.range(3, 9),
    fade: 0,
  };
  nextFishId += 1;
  fish.homeY = pickHomeY(species, bed, random);
  fish.y = fish.homeY;
  return fish;
}

function pickHomeY(species, bed, random) {
  const top = WATER_Y + Math.max(0.35, species.depth[0]) * PX_PER_M;
  const bottom = Math.min(bed - 14, WATER_Y + species.depth[1] * PX_PER_M);
  if (bottom <= top) return Math.max(WATER_Y + 16, bed - 16);
  return random.range(top, bottom);
}

export function createSchool(random) {
  const fish = [];
  let spawnTimer = 0;

  function chooseSpecies(spotId, periodId) {
    return random.weighted(SPECIES, (species) => presenceWeight(species, spotId, periodId));
  }

  /** Can this species live at x here (the water is deep enough for its shallowest depth)? */
  function fits(species, spot, x) {
    return spot.bedDepth(x) >= Math.min(species.depth[0] + 0.3, spot.maxDepth - 0.3);
  }

  function spawnOne(spot, periodId, anywhere) {
    const species = chooseSpecies(spot.id, periodId);
    if (!species) return null;
    for (let tries = 0; tries < 6; tries += 1) {
      const x = anywhere ? random.range(360, VIEW.width - 40) : VIEW.width + 40;
      if (!fits(species, spot, x)) continue;
      const one = spawnFish(species, spot, x, random);
      if (!anywhere) one.dir = -1;
      fish.push(one);
      return one;
    }
    return null;
  }

  return {
    fish,

    /** Fill the water for a fresh arrival at a spot. */
    populate(spot, periodId) {
      fish.length = 0;
      for (let index = 0; index < spot.population; index += 1) {
        const one = spawnOne(spot, periodId, true);
        if (one) one.fade = 1;
      }
    },

    /** Take a fish out of the school (it was hooked). */
    remove(target) {
      const index = fish.indexOf(target);
      if (index >= 0) fish.splice(index, 1);
    },

    /** The fish now committed to the bait, if any. */
    engaged() {
      return fish.find((one) => one.mood === 'approach' || one.mood === 'nibble' || one.mood === 'bite') ?? null;
    },

    /**
     * Swim everyone for dt seconds. `hook` is { x, y, baitId, ready } while a bait is in the
     * water (else null). Returns the fish that has just reached the bait, or null.
     */
    update(dt, spot, periodId, hook, time) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = random.range(1.5, 4);
        if (fish.length < spot.population) spawnOne(spot, periodId, false);
      }
      const engaged = this.engaged();
      let arrived = null;
      for (let index = fish.length - 1; index >= 0; index -= 1) {
        const one = fish[index];
        one.moodTime += dt;
        one.phase += dt * (one.mood === 'flee' ? 16 : 6 + one.speed * 0.05);
        one.fade = Math.min(1, one.fade + dt * 0.8);
        const bed = bedY(spot, one.x);
        if (one.mood === 'cruise') {
          one.turnIn -= dt;
          const ahead = one.x + one.dir * 40;
          const tooShallow = ahead < VIEW.width && spot.bedDepth(ahead) < one.species.depth[0] + 0.2 && one.dir < 0;
          if (one.turnIn <= 0 || tooShallow || one.x < 300 && one.dir < 0) {
            one.dir = tooShallow || one.x < 300 ? 1 : -one.dir;
            one.turnIn = random.range(4, 10);
            one.homeY = pickHomeY(one.species, bedY(spot, one.x), random);
          }
          one.x += one.dir * one.speed * dt;
          const bob = Math.sin(time * 0.9 + one.phase * 0.1) * 6;
          one.y += (one.homeY + bob - one.y) * Math.min(1, dt * 0.8);
          if (hook && hook.ready && !engaged && !arrived) this.considerBait(one, hook, dt, periodId);
        } else if (one.mood === 'approach') {
          const mouthX = hook ? hook.x - one.dir * one.sizePx * 0.5 : one.x;
          const dx = mouthX - one.x;
          const dy = (hook ? hook.y : one.y) - one.y;
          const dist = Math.hypot(dx, dy);
          if (!hook) {
            one.mood = 'cruise';
          } else if (dist < 4) {
            one.mood = 'nibble';
            one.moodTime = 0;
            arrived = one;
          } else {
            const step = Math.min(dist, one.speed * 1.4 * dt + 4 * dt);
            one.x += (dx / dist) * step;
            one.y += (dy / dist) * step;
          }
        } else if (one.mood === 'nibble' || one.mood === 'bite') {
          if (hook) {
            const lunge = one.mood === 'bite' ? 6 : Math.sin(one.moodTime * 9) * 2;
            one.x = hook.x - one.dir * (one.sizePx * 0.5 - lunge);
            one.y += (hook.y - one.y) * Math.min(1, dt * 10);
          }
        } else if (one.mood === 'flee') {
          one.x += one.dir * one.speed * 4 * dt;
          one.y += (Math.min(bed - 12, one.homeY + 30) - one.y) * Math.min(1, dt * 1.5);
          if (one.moodTime > 2.5) one.mood = 'cruise';
        }
        one.y = Math.max(WATER_Y + 10, Math.min(bed - 8, one.y));
        if (one.x > VIEW.width + 80 || one.x < -80) fish.splice(index, 1);
      }
      return arrived;
    },

    /** A cruising fish near the bait may take an interest and swim over. */
    considerBait(one, hook, dt, periodId) {
      const dx = Math.abs(hook.x - one.x);
      const dy = Math.abs(hook.y - one.y);
      const glowBoost = hook.baitId === 'glow' && periodId === 'night' ? 1.6 : 1;
      const range = NOTICE_RANGE * glowBoost;
      if (dx > range || dy > NOTICE_DEPTH * glowBoost) return;
      const liking = one.species.baits[hook.baitId] ?? 0;
      const closeness = 1 - dx / range;
      const chance = liking * (0.25 + 0.55 * closeness) * glowBoost * dt;
      if (random.next() < chance) {
        one.mood = 'approach';
        one.moodTime = 0;
        one.dir = hook.x >= one.x ? 1 : -1;
      }
    },

    /** Send a fish away from the bait (missed, spooked or done). */
    scare(one) {
      one.mood = 'flee';
      one.moodTime = 0;
      one.dir = one.x > 640 ? 1 : (random.chance(0.5) ? 1 : -1);
    },
  };
}
