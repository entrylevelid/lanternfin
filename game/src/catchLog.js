// The catch log: turning a landed fish into a record, keeping the basket and the field journal,
// and adding up what the day was worth.

import { speciesById, valueFor } from './species.js';

/** Record a landed fish in today's log, the basket and the journal; returns the record. */
export function recordCatch(session, fish) {
  const species = fish.species;
  const record = {
    id: session.nextCatchId,
    speciesId: species.id,
    lengthCm: Math.round(fish.lengthCm * 10) / 10,
    weightKg: Math.round(fish.weightKg * 100) / 100,
    value: valueFor(species, fish.weightKg),
    minutes: Math.floor(session.minutes),
    spot: session.spot,
    sold: false,
    record: false,
  };
  session.nextCatchId += 1;
  const entry = session.journal[species.id] ?? { count: 0, bestKg: 0, bestCm: 0 };
  record.record = record.weightKg > entry.bestKg;
  record.firstOfKind = entry.count === 0;
  entry.count += 1;
  if (record.weightKg > entry.bestKg) {
    entry.bestKg = record.weightKg;
    entry.bestCm = record.lengthCm;
  }
  session.journal[species.id] = entry;
  session.log.push(record);
  session.basket.push(record.id);
  session.lifetime.fish += 1;
  return record;
}

/** Records still waiting in the basket. */
export function basketRecords(session) {
  return session.log.filter((record) => !record.sold);
}

export function basketValue(session) {
  return basketRecords(session).reduce((sum, record) => sum + record.value, 0);
}

/** Sell every fish in the basket; returns the coins earned. */
export function sellBasket(session) {
  let earned = 0;
  for (const record of session.log) {
    if (record.sold) continue;
    record.sold = true;
    earned += record.value;
  }
  session.basket = [];
  session.money += earned;
  session.lifetime.earned += earned;
  return earned;
}

/** What the day was worth: counts, weight, value, the best fish and a tally by species. */
export function summarizeDay(session) {
  let totalKg = 0;
  let totalValue = 0;
  let best = null;
  const bySpecies = new Map();
  for (const record of session.log) {
    totalKg += record.weightKg;
    totalValue += record.value;
    if (best === null || record.value > best.value) best = record;
    const tally = bySpecies.get(record.speciesId) ?? { species: speciesById(record.speciesId), count: 0, kg: 0, value: 0 };
    tally.count += 1;
    tally.kg += record.weightKg;
    tally.value += record.value;
    bySpecies.set(record.speciesId, tally);
  }
  return {
    count: session.log.length,
    totalKg,
    totalValue,
    best,
    bySpecies: [...bySpecies.values()].sort((a, b) => b.value - a.value),
    records: session.log.filter((record) => record.record).length,
  };
}
