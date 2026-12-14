// The tackle shed: what is on its shelves for this angler, and buying or equipping it.

import { BAITS, BOAT_PASS, LINES, RODS } from './gear.js';
import { hasUnlock } from './session.js';

/** Every shelf row with its state for this session: 'equipped', 'owned' or 'buy'. */
export function shopShelves(session) {
  const loadout = session.loadout;
  const rows = [];
  for (const rod of RODS) {
    const owned = loadout.ownedRods.includes(rod.id);
    rows.push({ kind: 'rod', item: rod, price: rod.price, state: loadout.rod === rod.id ? 'equipped' : owned ? 'owned' : 'buy' });
  }
  for (const line of LINES) {
    const owned = loadout.ownedLines.includes(line.id);
    rows.push({ kind: 'line', item: line, price: line.price, state: loadout.line === line.id ? 'equipped' : owned ? 'owned' : 'buy' });
  }
  for (const bait of BAITS) {
    rows.push({ kind: 'bait', item: bait, price: bait.price, state: 'buy', count: loadout.baitCounts[bait.id] ?? 0, selected: loadout.bait === bait.id });
  }
  rows.push({ kind: 'pass', item: BOAT_PASS, price: BOAT_PASS.price, state: hasUnlock(session, BOAT_PASS.id) ? 'owned' : 'buy' });
  for (const row of rows) row.affordable = session.money >= row.price;
  return rows;
}

/**
 * Buy or equip one shelf item. Returns { ok, message, spent } and changes the session on success.
 * Rods and lines are bought once and then equipped for free; bait comes in packs.
 */
export function useShelfItem(session, kind, id) {
  const loadout = session.loadout;
  const row = shopShelves(session).find((entry) => entry.kind === kind && entry.item.id === id);
  if (!row) return { ok: false, message: 'Not on the shelf.' };
  if (row.state === 'equipped') return { ok: false, message: `${row.item.name} is already in hand.` };
  if (row.state === 'owned' && kind === 'pass') return { ok: false, message: 'You already hired the rowboat.' };
  if (row.state === 'owned') {
    if (kind === 'rod') loadout.rod = id;
    if (kind === 'line') loadout.line = id;
    return { ok: true, message: `Equipped ${row.item.name}.`, spent: 0 };
  }
  if (session.money < row.price) return { ok: false, message: `Need $${row.price - session.money} more.` };
  session.money -= row.price;
  if (kind === 'rod') {
    loadout.ownedRods.push(id);
    loadout.rod = id;
  } else if (kind === 'line') {
    loadout.ownedLines.push(id);
    loadout.line = id;
  } else if (kind === 'bait') {
    loadout.baitCounts[id] = (loadout.baitCounts[id] ?? 0) + row.item.pack;
    loadout.bait = id;
  } else if (kind === 'pass') {
    session.unlocks.push(id);
  }
  const what = kind === 'bait' ? `${row.item.pack} x ${row.item.name}` : row.item.name;
  return { ok: true, message: `Bought ${what} for $${row.price}.`, spent: row.price };
}
