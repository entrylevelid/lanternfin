// The lake world and its fishing state machine: idle on the bank or rowboat, charging a cast,
// flying the float, watching the bobber for nibbles and the real plunge, playing a hooked fish
// against line tension, hauling it onto the spring scale with visible weight, travelling between
// spots, and advancing the clock from 05:00 dawn to midnight.

import {
  DAY_END_MIN,
  FLOAT_MIN_M,
  FLOAT_STEP_M,
  GAME_MINUTES_PER_SECOND,
  PX_PER_M,
  TRAVEL_MINUTES,
  WATER_Y,
} from './config.js';
import { createBite } from './bite.js';
import { castDistanceX, createCast, releaseCast, startCharging, updateCharge, updateFlight } from './cast.js';
import { recordCatch, sellBasket } from './catchLog.js';
import { formatClock, isDayOver, periodAt } from './clock.js';
import { createEffects } from './effects.js';
import { createFight, fightMouth, updateFight } from './fight.js';
import { createSchool } from './fishSchool.js';
import { baitById, cycleBait, lineById, rodById } from './gear.js';
import { beginNextDay, createSession, hasUnlock } from './session.js';
import { bedY, rodTip, spotById } from './spots.js';

export function createWorld(random, initialSession = null) {
  let session = initialSession ?? createSession();
  const school = createSchool(random);
  const effects = createEffects(random);
  const cast = createCast();

  const state = {
    session,
    school,
    effects,
    cast,
    phase: 'idle', // 'idle' | 'charging' | 'flying' | 'waiting' | 'fighting' | 'landing' | 'landed'
    time: 0,
    periodId: periodAt(session.minutes).id,
    floatX: 0,
    floatY: WATER_Y,
    hookX: 0,
    hookY: WATER_Y + 40,
    bite: null,
    fight: null,
    landing: null, // { fish, fromX, fromY, toX, toY, elapsed, duration }
    lastCatch: null, // { record, fish, age, scaleStretch, scaleVel }
    rodBend: 0,
    rodPull: 0,
    rodWhip: 0,
    shake: 0,
    banner: 'Hold Space or Left Mouse on the water to cast.',
    bannerTone: 'info',
    bannerAge: 0,
    dayEnded: false,
  };

  /** Events produced in the latest step so main.js can trigger WebAudio cues & save. */
  const events = [];

  function emit(type, detail = null) {
    events.push({ type, detail });
  }

  function say(text, tone = 'info') {
    state.banner = text;
    state.bannerTone = tone;
    state.bannerAge = 0;
  }

  function currentSpot() {
    return spotById(session.spot);
  }

  function currentRod() {
    return rodById(session.loadout.rod);
  }

  function currentLine() {
    return lineById(session.loadout.line);
  }

  function currentBait() {
    return baitById(session.loadout.bait);
  }

  function clampFloatDepth() {
    const spot = currentSpot();
    const line = currentLine();
    const maxM = Math.max(FLOAT_MIN_M, Math.min(line.maxDepth, spot.maxDepth - 0.2));
    session.floatDepth = Math.round(Math.min(maxM, Math.max(FLOAT_MIN_M, session.floatDepth)) * 10) / 10;
  }

  function ensureBaitAvailable() {
    const counts = session.loadout.baitCounts;
    if ((counts[session.loadout.bait] ?? 0) > 0) return;
    const switched = cycleBait(session.loadout, 1);
    if ((counts[switched.id] ?? 0) > 0) {
      say(`Switched bait to ${switched.name}.`, 'info');
      return;
    }
    counts.worm = 5;
    session.loadout.bait = 'worm';
    say('Out of bait — dug up 5 Garden Worms along the bank!', 'good');
  }

  function consumeOneBait() {
    const id = session.loadout.bait;
    session.loadout.baitCounts[id] = Math.max(0, (session.loadout.baitCounts[id] ?? 0) - 1);
  }

  function populateSpot() {
    clampFloatDepth();
    state.periodId = periodAt(session.minutes).id;
    school.populate(currentSpot(), state.periodId);
  }

  function resetLineToIdle(message = null, tone = 'info') {
    state.phase = 'idle';
    cast.phase = 'idle';
    state.bite = null;
    state.fight = null;
    state.landing = null;
    if (message) say(message, tone);
  }

  function adjustFloatDepth(steps) {
    if (state.phase === 'fighting' || state.phase === 'landing') return;
    session.floatDepth += steps * FLOAT_STEP_M;
    clampFloatDepth();
    if (state.phase === 'waiting') {
      const spot = currentSpot();
      const maxAtFloat = Math.max(0.35, spot.bedDepth(state.floatX) - 0.18);
      const depthM = Math.min(session.floatDepth, maxAtFloat);
      state.hookY = WATER_Y + depthM * PX_PER_M;
    }
    say(`Float depth set to ${session.floatDepth.toFixed(1)} m.`, 'info');
    emit('click');
  }

  function switchBait(direction = 1) {
    if (state.phase !== 'idle' && state.phase !== 'landed') {
      say('Reel in before changing bait.', 'warn');
      return;
    }
    ensureBaitAvailable();
    const next = cycleBait(session.loadout, direction);
    say(`Hooked ${next.name} (${session.loadout.baitCounts[next.id]} left).`, 'info');
    emit('click');
  }

  function selectBait(baitId) {
    if (state.phase !== 'idle' && state.phase !== 'landed') return false;
    if ((session.loadout.baitCounts[baitId] ?? 0) <= 0) return false;
    session.loadout.bait = baitId;
    const bait = baitById(baitId);
    say(`Hooked ${bait.name} (${session.loadout.baitCounts[baitId]} left).`, 'info');
    emit('click');
    return true;
  }

  function travelTo(spotId) {
    if (state.phase !== 'idle' && state.phase !== 'landed') {
      say('Reel your line in before moving spots.', 'warn');
      emit('deny');
      return false;
    }
    if (spotId === session.spot) return false;
    const target = spotById(spotId);
    if (!target) return false;
    if (target.unlock && !hasUnlock(session, target.unlock)) {
      say('Hire the Rowboat ($150) at the Tackle Shed [B] to row out to Deep Hollow.', 'warn');
      emit('deny');
      return false;
    }
    state.lastCatch = null;
    resetLineToIdle();
    session.spot = spotId;
    session.minutes = Math.min(DAY_END_MIN, session.minutes + TRAVEL_MINUTES);
    effects.clear();
    populateSpot();
    say(`Moved to ${target.name} (${formatClock(session.minutes)}).`, 'info');
    emit('click');
    emit('save');
    return true;
  }

  function waitHours(minutesToWait = 90) {
    if (state.phase !== 'idle' && state.phase !== 'landed') {
      say('Reel in first before resting on the bank.', 'warn');
      emit('deny');
      return false;
    }
    state.lastCatch = null;
    resetLineToIdle();
    session.minutes = Math.min(DAY_END_MIN, session.minutes + minutesToWait);
    populateSpot();
    const p = periodAt(session.minutes);
    say(`Rested until ${formatClock(session.minutes)} (${p.name}). New fish are moving.`, 'info');
    emit('click');
    return true;
  }

  function beginCast() {
    if (state.dayEnded) return;
    if (state.phase === 'landed') state.lastCatch = null;
    if (state.phase !== 'idle' && state.phase !== 'landed') return;
    ensureBaitAvailable();
    startCharging(cast);
    state.phase = 'charging';
    say('Hold for distance, release to cast! (Right-click to cancel)', 'info');
  }

  function cancelCast() {
    if (state.phase === 'charging') {
      resetLineToIdle('Cast cancelled.', 'info');
      emit('click');
    } else if (state.phase === 'waiting') {
      effects.spawnRipple(state.floatX, 0.4, 2);
      resetLineToIdle('Reeled float back in.', 'info');
      emit('plop');
    }
  }

  function launchCast() {
    if (state.phase !== 'charging') return;
    const spot = currentSpot();
    const rod = currentRod();
    const tip = rodTip(spot, state.rodBend, state.rodPull, state.rodWhip);
    releaseCast(cast, tip, rod);
    state.phase = 'flying';
    state.rodWhip = 0.85;
    emit('whoosh', cast.power);
  }

  function strikeOrReelEmpty() {
    if (state.phase !== 'waiting') return;
    if (!state.bite) {
      effects.spawnRipple(state.floatX, 0.45, 2);
      resetLineToIdle('Reeled in cleanly — ready to cast again.', 'info');
      emit('plop');
      return;
    }
    const verdict = state.bite.strike();
    const fish = state.bite.fish;
    if (verdict === 'hooked') {
      consumeOneBait();
      school.remove(fish);
      state.bite = null;
      state.fight = createFight(fish, currentRod(), currentLine(), currentSpot(), random);
      state.phase = 'fighting';
      state.rodWhip = -0.65;
      state.shake = 3.5;
      effects.spawnSplash(state.floatX, 0.9);
      effects.spawnBubble(fish.x, fish.y, 6);
      effects.spawnPopup(state.floatX, WATER_Y - 26, 'HOOKED!', '#ffe47a', 1.25);
      say(`Hooked something lively! Hold to reel, ease off when it surges!`, 'good');
      emit('hook');
    } else if (verdict === 'early') {
      school.scare(fish);
      effects.spawnSplash(state.floatX, 0.45);
      effects.spawnPopup(state.floatX, WATER_Y - 22, 'Too early!', '#ffd0a6', 1);
      resetLineToIdle('Struck on a nibble! Wait for the bobber to plunge under.', 'warn');
      emit('plop');
    } else {
      school.scare(fish);
      resetLineToIdle('Too late — it let go.', 'warn');
      emit('fail');
    }
  }

  function startLandingArc(fish, fromX, fromY) {
    const spot = currentSpot();
    state.phase = 'landing';
    state.fight = null;
    const heft = Math.min(1, fish.weightKg / 8);
    state.landing = {
      fish,
      fromX,
      fromY: Math.min(WATER_Y + 8, fromY),
      toX: spot.feet.x + 76,
      toY: spot.feet.y - 44,
      apex: 108 - heft * 38,
      elapsed: 0,
      duration: 0.56 + heft * 0.16,
    };
    effects.spawnSplash(fromX, 0.85 + heft * 0.55);
    emit('splash', 0.85 + heft * 0.4);
  }

  function finishLanding(fish) {
    const record = recordCatch(session, fish);
    const heft = Math.min(1.4, 0.25 + fish.weightKg / 6);
    state.phase = 'landed';
    state.landing = null;
    state.shake = Math.min(10, 2 + fish.weightKg * 1.15);
    state.lastCatch = {
      record,
      fish,
      age: 0,
      scaleStretch: 0,
      scaleTarget: Math.min(44, 10 + Math.sqrt(fish.weightKg) * 14),
      scaleVel: 140 * heft,
    };
    const spot = currentSpot();
    effects.spawnPopup(
      spot.feet.x + 12,
      spot.feet.y - 114,
      `LANDED! +$${record.value}`,
      record.record ? '#ffe875' : '#b8ffcf',
      1.15,
    );
    const tag = record.firstOfKind ? 'First of its species!' : record.record ? 'New personal record!' : 'Added to basket.';
    say(`Landed ${fish.species.name} (${record.lengthCm.toFixed(1)} cm, ${record.weightKg.toFixed(2)} kg, $${record.value}) — ${tag}`, 'good');
    emit('land', { weightKg: fish.weightKg, record: record.record || record.firstOfKind });
    emit('save');
  }

  function dismissCatchCard() {
    if (state.phase === 'landed' && state.lastCatch && state.lastCatch.age > 0.25) {
      state.lastCatch = null;
      state.phase = 'idle';
      say('Ready to cast. Press [B] for Tackle Shed or [L] for Catch Log.', 'info');
      emit('click');
      return true;
    }
    return false;
  }

  function step(dt, action, advanceClock = true) {
    events.length = 0;
    state.time += dt;
    state.bannerAge += dt;
    state.shake = Math.max(0, state.shake - dt * 18);

    const spot = currentSpot();
    const rod = currentRod();

    // Advance the fishing day clock unless paused or already at midnight.
    if (advanceClock && !state.dayEnded) {
      const rate = state.phase === 'fighting' ? GAME_MINUTES_PER_SECOND * 0.6 : GAME_MINUTES_PER_SECOND;
      session.minutes = Math.min(DAY_END_MIN, session.minutes + rate * dt);
      const nowPeriod = periodAt(session.minutes).id;
      if (nowPeriod !== state.periodId) {
        state.periodId = nowPeriod;
        say(`${periodAt(session.minutes).name} settles over ${spot.name}.`, 'info');
      }
      if (isDayOver(session.minutes) && state.phase !== 'fighting' && state.phase !== 'landing' && state.phase !== 'landed') {
        resetLineToIdle();
        if (session.basket.length > 0) {
          const autoEarned = sellBasket(session);
          emit('coin', autoEarned);
        }
        session.lifetime.days += 1;
        state.dayEnded = true;
        emit('dayEnd');
        emit('save');
      }
    }

    // Rod flex & follow-through smoothing.
    let targetBend = 0;
    let targetPull = 0;
    if (state.phase === 'charging') targetPull = cast.power * 0.9;
    else if (state.phase === 'waiting') targetBend = state.bite ? 0.08 + state.bite.dip * 0.22 : 0.05;
    else if (state.phase === 'fighting' && state.fight) targetBend = Math.min(1.28, 0.22 + state.fight.tension * 0.95);
    else if (state.phase === 'landing') targetBend = 0.45;

    state.rodBend += (targetBend - state.rodBend) * Math.min(1, dt * 11);
    state.rodPull += (targetPull - state.rodPull) * Math.min(1, dt * 14);
    state.rodWhip *= Math.max(0, 1 - dt * 7);

    // Input transitions per phase.
    if (action.right) cancelCast();

    if (state.phase === 'idle') {
      if (action.pressed) beginCast();
    } else if (state.phase === 'landed') {
      if (state.lastCatch) {
        const card = state.lastCatch;
        card.age += dt;
        const force = (card.scaleTarget - card.scaleStretch) * 95;
        card.scaleVel = (card.scaleVel + force * dt) * Math.max(0, 1 - dt * 6.5);
        card.scaleStretch += card.scaleVel * dt;
      }
      if (action.pressed) dismissCatchCard();
    } else if (state.phase === 'charging') {
      if (action.held) {
        updateCharge(cast, rod, dt);
      }
      if (action.released || !action.held) {
        launchCast();
      }
    } else if (state.phase === 'flying') {
      if (updateFlight(cast, dt)) {
        state.phase = 'waiting';
        state.floatX = cast.x;
        state.floatY = WATER_Y;
        const maxAtFloat = Math.max(0.35, spot.bedDepth(state.floatX) - 0.18);
        const depthM = Math.min(session.floatDepth, maxAtFloat);
        state.hookX = state.floatX;
        state.hookY = WATER_Y + depthM * PX_PER_M;
        effects.spawnSplash(state.floatX, 0.55);
        say(`Float settled at ${depthM.toFixed(1)} m. Watch for the plunge!`, 'info');
        emit('plop');
      }
    } else if (state.phase === 'waiting') {
      if (action.pressed) {
        strikeOrReelEmpty();
      } else {
        const wave = Math.sin(state.time * 2.8 + state.floatX * 0.03) * 2.2;
        const dipPx = state.bite ? state.bite.dip * 17 : 0;
        state.floatY = WATER_Y + wave + dipPx;
        state.hookX = state.floatX + Math.sin(state.time * 1.4) * 3;
        if (state.bite) {
          const biteEvent = state.bite.update(dt);
          if (biteEvent === 'nibble') {
            effects.spawnRipple(state.floatX, 0.35, 2);
            effects.spawnBubble(state.hookX, state.hookY, 2);
            say('Nibble... hold steady, wait for the float to plunge under!', 'info');
            emit('nibble');
          } else if (biteEvent === 'bite') {
            state.bite.fish.mood = 'bite';
            effects.spawnSplash(state.floatX, 0.65);
            effects.spawnPopup(state.floatX, WATER_Y - 26, 'BITE! STRIKE!', '#ffdf5e', 1.2);
            say('BITE! Press Space or Left-Click NOW to set the hook!', 'good');
            emit('bite');
          } else if (biteEvent === 'expired') {
            const fish = state.bite.fish;
            school.scare(fish);
            if (random.chance(0.65)) {
              consumeOneBait();
              session.mishaps.stolen += 1;
              effects.spawnPopup(state.floatX, WATER_Y - 20, 'Bait stolen!', '#ff9d8a', 1);
              resetLineToIdle('Missed the strike — the fish made off with your bait!', 'warn');
            } else {
              effects.spawnPopup(state.floatX, WATER_Y - 20, 'Got away!', '#ffd0a6', 1);
              resetLineToIdle('Too slow on the strike — fish spat the hook.', 'warn');
            }
            emit('fail');
          }
        }
      }
    } else if (state.phase === 'fighting' && state.fight) {
      const fight = state.fight;
      const fightEvents = updateFight(fight, dt, action.held);
      const mouth = fightMouth(fight);
      if (random.chance(dt * (fight.state === 'run' ? 12 : 5))) {
        effects.spawnBubble(fight.x, fight.y, 1);
      }
      if (fight.y < WATER_Y + 26 && random.chance(dt * 8)) {
        effects.spawnRipple(fight.x, 0.45, 1);
      }
      for (const ev of fightEvents) {
        if (ev === 'run') {
          effects.spawnBubble(fight.x, fight.y, 4);
          effects.spawnPopup(fight.x, Math.max(WATER_Y - 18, fight.y - 26), 'SURGING!', '#ffb36b', 1.05);
        } else if (ev === 'jump') {
          effects.spawnSplash(fight.x, 1.15);
          effects.spawnPopup(fight.x, WATER_Y - 34, 'LEAPING! Ease off!', '#ffe27a', 1.1);
          emit('splash', 1.1);
        } else if (ev === 'splash') {
          effects.spawnSplash(fight.x, 0.9);
          emit('splash', 0.85);
        } else if (ev === 'snap') {
          session.mishaps.snapped += 1;
          state.rodWhip = -0.95;
          state.shake = 6;
          effects.spawnPopup(mouth.x, Math.min(WATER_Y - 14, mouth.y), 'LINE SNAPPED!', '#ff6b6b', 1.25);
          resetLineToIdle('Line snapped! Let go when tension hits the red zone, or buy stronger line.', 'bad');
          emit('snap');
          emit('save');
        } else if (ev === 'slack') {
          session.mishaps.lost += 1;
          effects.spawnPopup(mouth.x, Math.min(WATER_Y - 14, mouth.y), 'HOOK SLIPPED!', '#ffb088', 1.1);
          resetLineToIdle('Too much slack — the fish shook the hook free.', 'warn');
          emit('fail');
        } else if (ev === 'thrown') {
          session.mishaps.lost += 1;
          effects.spawnPopup(fight.x, WATER_Y - 28, 'THROWN HOOK!', '#ffb088', 1.15);
          resetLineToIdle('It threw the hook mid-leap! Keep light tension before a jump.', 'warn');
          emit('fail');
        } else if (ev === 'spool') {
          session.mishaps.lost += 1;
          state.shake = 4.5;
          effects.spawnPopup(fight.x - 40, WATER_Y - 20, 'SPOOL STRIPPED!', '#ff6b6b', 1.15);
          resetLineToIdle('Outrun to the far reeds — stronger rod and line will turn big fish.', 'bad');
          emit('snap');
        } else if (ev === 'landed') {
          startLandingArc(fight.fish, fight.x, fight.y);
        }
      }
    } else if (state.phase === 'landing' && state.landing) {
      const arc = state.landing;
      arc.elapsed += dt;
      if (arc.elapsed >= arc.duration) {
        finishLanding(arc.fish);
      }
    }

    // Swim the school; only offer the hook while waiting with no fish yet biting.
    const hook = state.phase === 'waiting'
      ? { x: state.hookX, y: state.hookY, baitId: currentBait().id, ready: !state.bite }
      : null;
    const arrived = school.update(dt, spot, state.periodId, hook, state.time);
    if (arrived && state.phase === 'waiting' && !state.bite) {
      state.bite = createBite(arrived, random);
    }

    // Subtle ambient bubbles from the lakebed.
    if (random.chance(dt * 1.6)) {
      const bx = random.range(330, 1230);
      effects.spawnBubble(bx, bedY(spot, bx) - 6, 1);
    }

    effects.update(dt);
    return events;
  }

  function startNewDay() {
    beginNextDay(session);
    state.dayEnded = false;
    state.lastCatch = null;
    effects.clear();
    resetLineToIdle(`Day ${session.day} dawns at ${currentSpot().name}. Tight lines!`, 'good');
    populateSpot();
    emit('save');
  }

  function replaceSession(newSession) {
    session = newSession;
    state.session = session;
    state.dayEnded = false;
    state.lastCatch = null;
    effects.clear();
    resetLineToIdle('Morning mist on Hollow Lake. Hold Space or Left-Click on the water to cast.', 'info');
    populateSpot();
  }

  populateSpot();

  return {
    state,
    step,
    adjustFloatDepth,
    switchBait,
    selectBait,
    travelTo,
    waitHours,
    cancelCast,
    dismissCatchCard,
    startNewDay,
    replaceSession,
    populateSpot,
    currentSpot,
    currentRod,
    currentLine,
    currentBait,
    castPreviewX() {
      const tip = rodTip(currentSpot(), state.rodBend, state.rodPull, state.rodWhip);
      return castDistanceX(tip, currentRod(), cast.power);
    },
  };
}
