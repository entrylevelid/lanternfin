// The fight: a hooked fish pulls in its own pattern, you reel (hold) or give line (let go).
// Tension rises with the fish's pull and your reeling against the line's strength; the rod's
// flex smooths the surges. Too much tension for too long snaps the line, too little lets the
// fish shake free, and a fish that runs to the far side strips the reel. Tire it, bring it in.

import { PX_PER_M, VIEW, WATER_Y } from './config.js';
import { sizeFraction } from './species.js';
import { bedY, landingX } from './spots.js';

/** The part of its power a fish pulls with in each state. */
const SWIM_PULL = { plodder: 0.72, diver: 0.75, titan: 0.72 };
const REST_TIME = { burster: [1.8, 2.8], titan: [1.2, 2.2] };

export function createFight(fish, rod, line, spot, random) {
  const species = fish.species;
  const style = species.fight;
  return {
    fish,
    species,
    rod,
    line,
    spot,
    random,
    x: fish.x,
    y: fish.y,
    /** Which way the fish's head points (+1 right, -1 left). */
    facing: 1,
    state: 'swim',
    stateTime: 0,
    stateLength: random.range(0.8, 1.6),
    power: style.power * (0.7 + 0.6 * sizeFraction(species, fish.lengthCm)),
    stamina: 1,
    /** Line tension as a share of what the line survives (1 = at its limit). */
    tension: 0.25,
    /** 0..1 build-up toward a snap, and toward slipping off the hook. */
    overload: 0,
    slack: 0,
    spool: 0,
    jumpHeight: 0,
    wiggle: 0,
    reeling: false,
    elapsed: 0,
    outcome: null,
  };
}

function enter(fight, state, length) {
  fight.state = state;
  fight.stateTime = 0;
  fight.stateLength = length;
}

/** The share of power the fish pulls with right now. */
function pullFactor(fight) {
  const style = fight.species.fight;
  if (fight.state === 'run') return style.runPower;
  if (fight.state === 'rest') return 0.12;
  if (fight.state === 'jump') return 0.3;
  return SWIM_PULL[style.pattern] ?? 0.55;
}

/** Choose what the fish does next when its current move ends. */
function nextMove(fight, events) {
  const style = fight.species.fight;
  const random = fight.random;
  const tired = fight.stamina < 0.18;
  if (fight.state === 'jump') {
    events.push('splash');
    fight.jumpHeight = 0;
    if (fight.tension < 0.12 && random.chance(0.45)) {
      fight.outcome = 'thrown';
      events.push('thrown');
      return;
    }
    enter(fight, 'swim', random.range(0.5, 1.2));
    return;
  }
  if (fight.state === 'run') {
    const [min, max] = REST_TIME[style.pattern] ?? [0.6, 1.5];
    enter(fight, 'rest', random.range(min, max) * (tired ? 1.5 : 1));
    return;
  }
  if (!tired && random.chance(style.jumpChance * 3)) {
    enter(fight, 'jump', 0.95);
    fight.jumpHeight = 0;
    events.push('jump');
    return;
  }
  const runChance = tired ? style.runChance * 0.25 : style.runChance;
  if (random.chance(Math.min(0.9, runChance * 1.6))) {
    enter(fight, 'run', style.runTime * random.range(0.7, 1.3));
    events.push('run');
    return;
  }
  enter(fight, 'swim', random.range(0.6, 1.6));
}

/**
 * Advance the fight by dt with the reel held or not. Returns a list of events:
 * 'run', 'jump', 'splash', 'snap', 'slack', 'spool', 'thrown', 'landed'.
 */
export function updateFight(fight, dt, reeling) {
  const events = [];
  if (fight.outcome) return events;
  const style = fight.species.fight;
  const { rod, line, spot } = fight;
  fight.reeling = reeling;
  fight.elapsed += dt;
  fight.stateTime += dt;
  if (fight.stateTime >= fight.stateLength) nextMove(fight, events);
  if (fight.outcome) return events;

  const fatigue = 0.3 + 0.7 * fight.stamina;
  const pull = fight.power * pullFactor(fight) * fatigue;
  const reelForce = reeling ? 0.42 * rod.reel : 0;
  let force = reeling ? pull + reelForce : pull * 0.45;
  if (fight.state === 'jump' && reeling) force += 0.7;
  const target = force / (line.strength * 1.8);
  fight.tension += (target - fight.tension) * Math.min(1, (dt * 7) / rod.flex);

  // Line in or out.
  let speed;
  if (reeling) {
    const net = rod.reel - pull;
    speed = net > 0 ? net * 125 : net * 70;
  } else {
    speed = fight.state === 'run' ? -pull * 60 : fight.state === 'rest' ? 0 : -pull * 18;
  }
  fight.x = Math.min(VIEW.width - 20, fight.x - speed * dt);
  fight.facing = speed > 4 ? -1 : 1;

  // Depth: each pattern moves differently; it all comes up near the end.
  const bed = bedY(spot, fight.x);
  const t = fight.elapsed;
  let targetY = WATER_Y + 1.6 * PX_PER_M;
  if (style.pattern === 'diver' || style.pattern === 'titan') targetY = bed - 18;
  else if (style.pattern === 'zigzag') targetY = WATER_Y + 40 + Math.sin(t * 5) * 26;
  else if (style.pattern === 'circler') targetY = WATER_Y + 60 + Math.sin(t * 2.2) * 34;
  else if (style.pattern === 'flicker') targetY = WATER_Y + 3.2 * PX_PER_M + Math.sin(t * 7) * 30;
  else if (style.pattern === 'plodder') targetY = bed - 30;
  const nearness = Math.min(1, Math.max(0, (fight.x - landingX(spot)) / 260));
  targetY = WATER_Y + 18 + (targetY - WATER_Y - 18) * nearness;
  if (fight.state === 'run' && style.pattern !== 'leaper') targetY += 26;
  if (style.pattern === 'flicker' && fight.state === 'run') fight.facing = Math.sin(t * 11) > 0 ? 1 : -1;
  fight.y += (Math.min(bed - 10, targetY) - fight.y) * Math.min(1, dt * 2.2);

  // The leap: up out of the water and back with a splash.
  if (fight.state === 'jump') {
    const p = Math.min(1, fight.stateTime / fight.stateLength);
    fight.jumpHeight = Math.sin(p * Math.PI) * (70 + 30 * fight.power);
    if (fight.y > WATER_Y + 12) fight.y += (WATER_Y + 4 - fight.y) * Math.min(1, dt * 8);
  } else {
    fight.jumpHeight = 0;
  }

  // The fish tires under pressure and while running.
  const drain = (0.03 + fight.tension * 0.17 + (fight.state === 'run' ? 0.05 : 0)) / style.stamina;
  fight.stamina = Math.max(0, fight.stamina - drain * dt);
  if (fight.state === 'rest' && fight.tension < 0.15) fight.stamina = Math.min(1, fight.stamina + (0.03 / style.stamina) * dt);
  fight.wiggle += dt * (fight.state === 'run' ? 22 : 10);

  // Failure build-ups.
  if (fight.tension > 1) fight.overload += (dt * (0.8 + (fight.tension - 1) * 6)) / (0.5 * rod.flex);
  else fight.overload = Math.max(0, fight.overload - dt * 1.2);
  if (fight.tension < 0.07 && fight.stamina > 0.12) fight.slack += dt / 2.4;
  else fight.slack = Math.max(0, fight.slack - dt * 0.8);
  if (fight.x >= VIEW.width - 24 && speed < 0) fight.spool += dt / 2.2;
  else fight.spool = Math.max(0, fight.spool - dt * 0.6);

  if (fight.overload >= 1) {
    fight.outcome = 'snap';
    events.push('snap');
  } else if (fight.slack >= 1) {
    fight.outcome = 'slack';
    events.push('slack');
  } else if (fight.spool >= 1) {
    fight.outcome = 'spool';
    events.push('spool');
  } else if (fight.x <= landingX(spot)) {
    fight.outcome = 'landed';
    events.push('landed');
  }
  return events;
}

/** Where the fish's mouth is (the line's end), including a leap. */
export function fightMouth(fight) {
  const half = fight.fish.sizePx * 0.5;
  return { x: fight.x + fight.facing * half * 0.92, y: fight.y - fight.jumpHeight };
}

/** A steady hand for staged scenes: reel while the line is safe and the fish is not leaping. */
export function steadyHand(fight) {
  if (fight.state === 'jump') return false;
  if (fight.state === 'run') return fight.tension < 0.55;
  return fight.tension < 0.82;
}
