// The angler's run: money, the day and its clock, where they stand, their tackle, what is in
// the basket, today's log and the field journal of every species' best. One plain object, so
// it saves and loads as JSON.

import { DAY_START_MIN, START_MONEY } from './config.js';
import { createLoadout } from './gear.js';

export function createSession() {
  return {
    day: 1,
    minutes: DAY_START_MIN,
    money: START_MONEY,
    spot: 'dock',
    floatDepth: 1.2,
    loadout: createLoadout(),
    unlocks: [],
    /** Today's catches, sold or not, in the order they were landed. */
    log: [],
    /** Ids of today's catches still in the basket (not yet sold). */
    basket: [],
    /** speciesId -> { count, bestKg, bestCm } across every day. */
    journal: {},
    /** Totals across every day. */
    lifetime: { fish: 0, earned: 0, days: 0 },
    /** Today's events that are not catches: lines snapped, fish lost, bait stolen. */
    mishaps: { snapped: 0, lost: 0, stolen: 0 },
    nextCatchId: 1,
  };
}

/** Start the next morning: the clock resets, the day's log and mishaps clear, tackle and money stay. */
export function beginNextDay(session) {
  session.day += 1;
  session.minutes = DAY_START_MIN;
  session.log = [];
  session.basket = [];
  session.mishaps = { snapped: 0, lost: 0, stolen: 0 };
}

export function hasUnlock(session, id) {
  return session.unlocks.includes(id);
}

/** Make sure a loaded save has every field a fresh session has (older saves miss newer ones). */
export function reviveSession(data) {
  const fresh = createSession();
  if (!data || typeof data !== 'object') return fresh;
  const merged = { ...fresh, ...data };
  merged.loadout = { ...fresh.loadout, ...(data.loadout ?? {}) };
  merged.loadout.baitCounts = { ...fresh.loadout.baitCounts, ...(data.loadout?.baitCounts ?? {}) };
  merged.lifetime = { ...fresh.lifetime, ...(data.lifetime ?? {}) };
  merged.mishaps = { ...fresh.mishaps, ...(data.mishaps ?? {}) };
  return merged;
}
