// Deterministic gameplay scenes behind ?shot=cover|fight|shop|night (with &seed=N).
// Every scene plays the real simulation rules forward through world.step(STEP, ...) steered by an
// autopilot angler (charge cast, release, wait through nibbles, strike on the real bite, play line
// tension with steadyHand, sell and upgrade tackle at the shop) so every frame is an authentic
// state produced by the game's own mechanics.

import { STEP } from './config.js';
import { sellBasket } from './catchLog.js';
import { steadyHand } from './fight.js';
import { OVERLAY_NONE, OVERLAY_SHOP } from './render.js';
import { useShelfItem } from './shop.js';

const NO_INPUT = { pressed: false, released: false, held: false, right: false };

function stepAutopilot(world, targetPower = 0.72, reelCap = null) {
  const { state } = world;
  let action = NO_INPUT;

  if (state.phase === 'idle') {
    action = { pressed: true, released: false, held: true, right: false };
  } else if (state.phase === 'landed' && state.lastCatch && state.lastCatch.age > 0.65) {
    action = { pressed: true, released: false, held: false, right: false };
  } else if (state.phase === 'charging') {
    const reached = state.cast.power >= targetPower;
    action = { pressed: false, released: reached, held: !reached, right: false };
  } else if (state.phase === 'waiting') {
    const shouldStrike = Boolean(state.bite && state.bite.stage === 'bite' && state.bite.windowLeft < state.bite.window * 0.8);
    action = { pressed: shouldStrike, released: false, held: false, right: false };
  } else if (state.phase === 'fighting' && state.fight) {
    const reel = reelCap === null ? steadyHand(state.fight) : state.fight.tension < reelCap;
    action = { pressed: false, released: false, held: reel, right: false };
  }

  world.step(STEP, action, true);
}

/** Play forward until `predicate(world.state)` holds or `maxSeconds` elapses. */
function playUntil(world, maxSeconds, targetPower, predicate, reelCap = null) {
  const maxSteps = Math.ceil(maxSeconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    stepAutopilot(world, targetPower, reelCap);
    if (predicate(world.state)) return true;
  }
  return false;
}

function ensureIdle(world) {
  const { state } = world;
  if (state.phase === 'charging' || state.phase === 'waiting') world.cancelCast();
  if (state.phase === 'landed') world.dismissCatchCard();
  if (state.phase !== 'idle') {
    playUntil(world, 30, 0.6, (s) => s.phase === 'idle');
    if (world.state.phase === 'landed') world.dismissCatchCard();
    if (world.state.phase === 'waiting' || world.state.phase === 'charging') world.cancelCast();
  }
}

function advanceClockTo(world, targetMinutes) {
  ensureIdle(world);
  for (let guard = 0; guard < 24 && world.state.session.minutes < targetMinutes; guard += 1) {
    const step = Math.min(90, targetMinutes - world.state.session.minutes);
    if (!world.waitHours(Math.max(10, step))) break;
  }
}

export function stageShot(name, world) {
  const { state } = world;
  const { session } = state;

  if (name === 'cover') {
    // Golden sunset at Willow Dock: land 4 fish first, then at fiery 18:45 Dusk hook a big fish
    // on Honey Dough and freeze mid-fight with bent rod, taut line, water ripples & tension gauge!
    session.money = 190;
    useShelfItem(session, 'rod', 'ash');
    useShelfItem(session, 'line', 'hemp');
    useShelfItem(session, 'bait', 'cricket');
    useShelfItem(session, 'bait', 'dough');
    session.floatDepth = 1.6;
    playUntil(world, 95, 0.65, (s) => s.session.log.length >= 4 && s.phase === 'idle');

    advanceClockTo(world, 17 * 60 + 45);
    session.loadout.bait = 'dough';
    session.floatDepth = 2.1;
    playUntil(
      world,
      85,
      0.64,
      (s) => (
        s.phase === 'fighting'
        && s.fight
        && s.fight.fish.sizePx >= 62
        && s.fight.x > 460
        && s.fight.x < 770
        && s.fight.tension >= 0.6
      ),
      0.78,
    );
    return { overlay: OVERLAY_NONE };
  }

  if (name === 'fight') {
    // Stone Point in bright daylight: Ashwood Caster + Cotton Twine + Live Minnow so a surging
    // Glass Pike or leaping Ember Trout pushes line tension right into the red 83%+ danger zone!
    session.money = 160;
    useShelfItem(session, 'rod', 'ash');
    useShelfItem(session, 'bait', 'minnow');
    useShelfItem(session, 'bait', 'minnow');
    useShelfItem(session, 'bait', 'minnow');
    ensureIdle(world);
    world.travelTo('point');
    advanceClockTo(world, 10 * 60 + 40);
    session.floatDepth = 2.2;

    playUntil(world, 65, 0.72, (s) => s.session.log.length >= 2 && s.phase === 'idle');
    playUntil(
      world,
      115,
      0.76,
      (s) => (
        s.phase === 'fighting'
        && s.fight
        && s.fight.fish.sizePx >= 64
        && (s.fight.state === 'jump' || s.fight.state === 'run')
        && s.fight.x > 460
        && s.fight.x < 840
        && s.fight.tension >= 0.83
      ),
      0.96,
    );
    return { overlay: OVERLAY_NONE };
  }

  if (name === 'shop') {
    // Productive multi-spot fishing day: upgrade to Ashwood Caster & Braided Hemp, land diverse
    // species across Willow Dock and Stone Point, keep fresh catches in basket, open Tackle Shed!
    session.money = 210;
    useShelfItem(session, 'rod', 'ash');
    useShelfItem(session, 'line', 'hemp');
    useShelfItem(session, 'bait', 'dough');
    useShelfItem(session, 'bait', 'minnow');
    useShelfItem(session, 'bait', 'minnow');
    session.loadout.bait = 'dough';
    session.floatDepth = 1.8;
    playUntil(world, 95, 0.65, (s) => s.session.log.length >= 3 && s.phase === 'idle');
    ensureIdle(world);
    sellBasket(session);

    world.travelTo('point');
    session.loadout.bait = 'minnow';
    session.floatDepth = 2.4;
    playUntil(world, 115, 0.74, (s) => s.session.log.length >= 6 && s.phase === 'idle');
    ensureIdle(world);
    return {
      overlay: OVERLAY_SHOP,
      shopNote: 'Equipped Ashwood Caster & Braided Hemp — sell your basket to hire the Rowboat!',
    };
  }

  if (name === 'night') {
    // Starry night on Deep Hollow from the lit wooden rowboat: Spider Silk & Glow Grub at 5.2 m,
    // landing a bioluminescent Lanternfin on the brass spring-scale weigh-in card!
    session.money = 820;
    useShelfItem(session, 'rod', 'carbon');
    useShelfItem(session, 'line', 'silk');
    useShelfItem(session, 'pass', 'boat');
    useShelfItem(session, 'bait', 'glow');
    useShelfItem(session, 'bait', 'glow');
    useShelfItem(session, 'bait', 'glow');
    ensureIdle(world);
    world.travelTo('hollow');
    advanceClockTo(world, 20 * 60 + 20);
    session.floatDepth = 5.2;
    playUntil(world, 98, 0.66, (s) => (
      s.phase === 'landed'
      && s.lastCatch
      && s.lastCatch.fish.species.id === 'lanternfin'
      && s.lastCatch.record.weightKg >= 0.16
      && s.lastCatch.age >= 0.45
    ));
    if (state.phase !== 'landed') {
      playUntil(world, 35, 0.65, (s) => s.phase === 'landed' && s.lastCatch && s.lastCatch.age >= 0.4);
    }
    return { overlay: OVERLAY_NONE };
  }

  // Default: peaceful live dawn scene under the Title plaque.
  for (let i = 0; i < Math.round(4 / STEP); i += 1) {
    world.step(STEP, NO_INPUT, false);
  }
  return { overlay: 'title' };
}
