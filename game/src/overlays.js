// Full-screen overlays drawn over the live lake:
//   1. Title screen (Continue saved run or Start fresh)
//   2. Tackle Shed (Today's Basket + Day's Worth side-by-side with Rods, Lines, Baits & Boat Pass)
//   3. Field Journal & Catch Log (All 9 Hollow Lake species + today's timestamped ledger)
//   4. End-of-Day Ledger (Midnight summary, trophy catch portrait, Next Morning or Restart)

import { FONT_TITLE, FONT_UI, VIEW } from './config.js';
import { basketRecords, basketValue, summarizeDay } from './catchLog.js';
import { formatClock } from './clock.js';
import { drawFish } from './fishArt.js';
import { drawPillButton, panelBox } from './hudArt.js';
import { shopShelves } from './shop.js';
import { SPECIES, speciesById } from './species.js';
import { spotById } from './spots.js';

function dimBackdrop(ctx, alpha = 0.46) {
  ctx.fillStyle = `rgba(6, 12, 22, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawTitleOverlay(ctx, world, ui, pointer, hasSave) {
  dimBackdrop(ctx, 0.26);

  const w = 620;
  const h = hasSave ? 364 : 334;
  const x = (VIEW.width - w) * 0.5;
  const y = 128;
  panelBox(ctx, x, y, w, h, 16, 'rgba(12, 21, 34, 0.88)', 'rgba(245, 214, 146, 0.62)');

  // Glowing lanternfin crest emblem above title.
  const lanternSpecies = speciesById('lanternfin');
  drawFish(ctx, lanternSpecies, x + w * 0.5, y + 48, 86, {
    dir: 1,
    phase: world.state.time * 3.2,
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3d1';
  ctx.font = `700 42px ${FONT_TITLE}`;
  ctx.fillText('LANTERNFIN', x + w * 0.5, y + 104);

  ctx.fillStyle = '#9fd4f0';
  ctx.font = `italic 17px ${FONT_TITLE}`;
  ctx.fillText('A Day on Hollow Lake', x + w * 0.5, y + 134);

  // Three compact gameplay pillars, neatly split into two short lines each.
  const steps = [
    ['1. Cast & Depth', 'Hold to charge cast', 'W / S sets float depth'],
    ['2. Read the Bite', 'Wait out light nibbles', 'Strike on the plunge!'],
    ['3. Play the Line', 'Hold to reel fish in', 'Ease off on surges!'],
  ];
  steps.forEach(([head, line1, line2], idx) => {
    const bx = x + 22 + idx * 194;
    const by = y + 160;
    panelBox(ctx, bx, by, 188, 74, 9, 'rgba(20, 34, 52, 0.85)', 'rgba(185, 215, 240, 0.22)');
    ctx.fillStyle = '#ffe08a';
    ctx.font = `800 12.5px ${FONT_UI}`;
    ctx.fillText(head, bx + 94, by + 20);
    ctx.fillStyle = '#cfe1f0';
    ctx.font = `600 11px ${FONT_UI}`;
    ctx.fillText(line1, bx + 94, by + 42);
    ctx.fillText(line2, bx + 94, by + 58);
  });

  if (hasSave) {
    const s = world.state.session;
    drawPillButton(ctx, ui, pointer, {
      id: 'title:continue',
      x: x + 120,
      y: y + 252,
      w: 380,
      h: 40,
      label: `Continue Day ${s.day} (${formatClock(s.minutes)} • $${s.money}) [Space]`,
      active: true,
    });
    drawPillButton(ctx, ui, pointer, {
      id: 'title:new',
      x: x + 190,
      y: y + 302,
      w: 240,
      h: 34,
      label: 'Start Fresh Run [N]',
    });
  } else {
    drawPillButton(ctx, ui, pointer, {
      id: 'title:start',
      x: x + 150,
      y: y + 258,
      w: 320,
      h: 44,
      label: 'Cast Off at Dawn [Space / Click]',
      active: true,
    });
  }
}

export function drawShopOverlay(ctx, world, ui, pointer, shopNote) {
  dimBackdrop(ctx, 0.52);
  const { session } = world.state;
  const summary = summarizeDay(session);
  const inBasket = basketRecords(session);
  const unsoldWorth = basketValue(session);

  const x = 54;
  const y = 56;
  const w = VIEW.width - 108;
  const h = VIEW.height - 96;
  panelBox(ctx, x, y, w, h, 16, 'rgba(12, 20, 32, 0.94)', 'rgba(240, 212, 152, 0.58)');

  // Header bar.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff2ce';
  ctx.font = `700 25px ${FONT_TITLE}`;
  ctx.fillText('Hollow Lake Tackle Shed & Catch Scale', x + 26, y + 32);

  // Wallet badge & Close button.
  panelBox(ctx, x + w - 310, y + 14, 156, 36, 9, 'rgba(30, 64, 46, 0.92)', '#90eeaa');
  ctx.fillStyle = '#c4ffd4';
  ctx.font = `800 16px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Wallet: $${session.money}`, x + w - 232, y + 32.5);

  drawPillButton(ctx, ui, pointer, {
    id: 'close:overlay',
    x: x + w - 142,
    y: y + 14,
    w: 118,
    h: 36,
    label: 'Back to Lake [Esc]',
  });

  // LEFT COLUMN: Today's Catch Ledger & Basket Sale (shows clearly what the day was worth!).
  const lx = x + 24;
  const ly = y + 64;
  const lw = 456;
  const lh = h - 86;
  panelBox(ctx, lx, ly, lw, lh, 12, 'rgba(18, 30, 46, 0.88)', 'rgba(175, 212, 240, 0.25)');

  // Bold Day Worth banner at top of left column.
  panelBox(ctx, lx + 14, ly + 14, lw - 28, 66, 10, 'rgba(26, 52, 48, 0.9)', 'rgba(144, 236, 178, 0.45)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a9e8c2';
  ctx.font = `700 11.5px ${FONT_UI}`;
  ctx.fillText(`DAY ${session.day} CATCH SUMMARY`, lx + 28, ly + 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 19px ${FONT_UI}`;
  ctx.fillText(
    `${summary.count} Caught  •  ${summary.totalKg.toFixed(2)} kg  •  Worth $${summary.totalValue}`,
    lx + 28,
    ly + 57,
  );

  // Sell Basket CTA button.
  drawPillButton(ctx, ui, pointer, {
    id: 'shop:sell',
    x: lx + 14,
    y: ly + 90,
    w: lw - 28,
    h: 38,
    label: inBasket.length > 0
      ? `Sell Basket (${inBasket.length} fish) for +$${unsoldWorth} [S]`
      : 'Basket Empty — Every Catch Sold',
    active: inBasket.length > 0,
    locked: inBasket.length === 0,
    accent: 'rgba(72, 182, 112, 0.95)',
  });

  // Recent catches list (up to 7 rows with fish illustrations, weight & price).
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9ec2de';
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.fillText('TODAY\'S LANDED FISH (LATEST FIRST)', lx + 18, ly + 146);

  const recent = [...session.log].reverse().slice(0, 7);
  if (recent.length === 0) {
    ctx.fillStyle = 'rgba(195, 214, 232, 0.6)';
    ctx.font = `italic 14px ${FONT_TITLE}`;
    ctx.textAlign = 'center';
    ctx.fillText('No fish landed yet today — cast out and bring back a basket!', lx + lw * 0.5, ly + 240);
  } else {
    recent.forEach((rec, idx) => {
      const ry = ly + 162 + idx * 50;
      const sp = speciesById(rec.speciesId);
      const spot = spotById(rec.spot);
      panelBox(ctx, lx + 14, ry, lw - 28, 44, 8, 'rgba(13, 23, 36, 0.86)', 'rgba(185, 212, 236, 0.16)');
      drawFish(ctx, sp, lx + 54, ry + 22, 54, { dir: 1, phase: idx * 1.1 });

      ctx.textAlign = 'left';
      ctx.fillStyle = '#f2f7fc';
      ctx.font = `700 13.5px ${FONT_UI}`;
      ctx.fillText(`${sp.name}${rec.record ? ' ★' : ''}`, lx + 96, ry + 15);

      ctx.fillStyle = '#9bbad4';
      ctx.font = `600 11.5px ${FONT_UI}`;
      ctx.fillText(`${rec.weightKg.toFixed(2)} kg • ${rec.lengthCm.toFixed(1)} cm • ${formatClock(rec.minutes)} ${spot.name}`, lx + 96, ry + 32);

      ctx.textAlign = 'right';
      ctx.fillStyle = rec.sold ? 'rgba(165, 214, 182, 0.7)' : '#9ef7b8';
      ctx.font = `800 14px ${FONT_UI}`;
      ctx.fillText(rec.sold ? `$${rec.value} ✓` : `+$${rec.value}`, lx + lw - 26, ry + 23);
    });
  }

  // RIGHT COLUMN: Rods, Lines, Baits & Rowboat Hire shelves.
  const rx = lx + lw + 18;
  const ry = ly;
  const rw = w - lw - 66;
  const rh = lh;
  panelBox(ctx, rx, ry, rw, rh, 12, 'rgba(18, 30, 46, 0.88)', 'rgba(235, 208, 152, 0.25)');

  const shelves = shopShelves(session);
  const rodsAndLines = shelves.filter((s) => s.kind === 'rod' || s.kind === 'line');
  const baitsAndBoat = shelves.filter((s) => s.kind === 'bait' || s.kind === 'pass');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe094';
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.fillText('RODS & FISHING LINES (CHANGE CAST REACH, FLEX, STRENGTH & DEPTH)', rx + 16, ry + 22);

  // 2-column grid for the 3 rods + 3 lines.
  rodsAndLines.forEach((row, idx) => {
    const col = idx < 3 ? 0 : 1;
    const rIdx = idx % 3;
    const cw = Math.floor((rw - 42) * 0.5);
    const cx = rx + 14 + col * (cw + 14);
    const cy = ry + 36 + rIdx * 66;
    const isEq = row.state === 'equipped';
    panelBox(
      ctx,
      cx,
      cy,
      cw,
      58,
      9,
      isEq ? 'rgba(42, 58, 42, 0.9)' : 'rgba(12, 21, 34, 0.88)',
      isEq ? '#a5eca8' : 'rgba(190, 212, 235, 0.2)',
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13.5px ${FONT_UI}`;
    ctx.fillText(row.item.name, cx + 12, cy + 17);

    ctx.fillStyle = '#a8c5de';
    ctx.font = `600 10.5px ${FONT_UI}`;
    const stat = row.kind === 'rod'
      ? `Cast ${Math.round(row.item.maxCast / 42)}m • Reel ${row.item.reel}x • Flex ${row.item.flex}x`
      : `Strength ${row.item.strength}x • Float ${row.item.maxDepth}m`;
    ctx.fillText(stat, cx + 12, cy + 41);

    const btnLabel = isEq ? 'EQUIPPED' : row.state === 'owned' ? 'EQUIP' : `BUY $${row.price}`;
    drawPillButton(ctx, ui, pointer, {
      id: `shelf:${row.kind}:${row.item.id}`,
      x: cx + cw - 94,
      y: cy + 8,
      w: 84,
      h: 24,
      label: btnLabel,
      active: isEq || (row.state === 'buy' && row.affordable),
      locked: row.state === 'buy' && !row.affordable,
      accent: isEq ? 'rgba(92, 178, 112, 0.92)' : 'rgba(218, 158, 58, 0.92)',
    });
  });

  // Baits & Rowboat Pass section below.
  const by0 = ry + 244;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe094';
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.fillText('LIVE & SPECIALTY BAITS + ROWBOAT HIRE', rx + 16, by0);

  baitsAndBoat.forEach((row, idx) => {
    const col = idx % 2;
    const rIdx = Math.floor(idx / 2);
    const cw = Math.floor((rw - 42) * 0.5);
    const cx = rx + 14 + col * (cw + 14);
    const cy = by0 + 14 + rIdx * 76;
    const highlight = row.selected || (row.kind === 'pass' && row.state === 'owned');

    panelBox(
      ctx,
      cx,
      cy,
      cw,
      68,
      9,
      'rgba(12, 21, 34, 0.88)',
      highlight ? 'rgba(255, 222, 132, 0.65)' : 'rgba(190, 212, 235, 0.2)',
    );

    if (row.kind === 'bait') {
      ctx.fillStyle = row.item.color;
      ctx.beginPath();
      ctx.arc(cx + 16, cy + 20, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const tx = row.kind === 'bait' ? cx + 28 : cx + 12;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13.5px ${FONT_UI}`;
    const title = row.kind === 'bait'
      ? `${row.item.name} (+${row.item.pack})`
      : row.item.name;
    ctx.fillText(title, tx, cy + 19);

    ctx.fillStyle = '#9ec3e0';
    ctx.font = `600 10.5px ${FONT_UI}`;
    const sub = row.kind === 'bait'
      ? `Box: ${row.count} • ${row.item.blurb}`
      : row.item.blurb;
    ctx.fillText(sub, cx + 12, cy + 48);

    const btnLabel = row.kind === 'pass' && row.state === 'owned'
      ? 'HIRED ✓'
      : `BUY $${row.price}`;
    drawPillButton(ctx, ui, pointer, {
      id: `shelf:${row.kind}:${row.item.id}`,
      x: cx + cw - 94,
      y: cy + 10,
      w: 84,
      h: 25,
      label: btnLabel,
      active: row.state === 'buy' && row.affordable,
      locked: (row.state === 'buy' && !row.affordable) || (row.kind === 'pass' && row.state === 'owned'),
      accent: row.kind === 'pass' && row.state === 'owned' ? 'rgba(92, 178, 112, 0.88)' : null,
    });
  });

  if (shopNote) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe599';
    ctx.font = `700 12.5px ${FONT_UI}`;
    ctx.fillText(shopNote, rx + 16, ry + rh - 18);
  }
}

export function drawLogOverlay(ctx, world, ui, pointer) {
  dimBackdrop(ctx, 0.52);
  const { session } = world.state;
  const summary = summarizeDay(session);

  const x = 54;
  const y = 56;
  const w = VIEW.width - 108;
  const h = VIEW.height - 96;
  panelBox(ctx, x, y, w, h, 16, 'rgba(12, 20, 32, 0.94)', 'rgba(205, 224, 245, 0.48)');

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff2ce';
  ctx.font = `700 25px ${FONT_TITLE}`;
  ctx.fillText(`Hollow Lake Field Journal & Day ${session.day} Catch Log`, x + 26, y + 32);

  drawPillButton(ctx, ui, pointer, {
    id: 'day:finish',
    x: x + w - 294,
    y: y + 14,
    w: 142,
    h: 36,
    label: 'Wrap Up Day',
  });

  drawPillButton(ctx, ui, pointer, {
    id: 'close:overlay',
    x: x + w - 142,
    y: y + 14,
    w: 118,
    h: 36,
    label: 'Back to Lake [Esc]',
  });

  // Left 3x3 Species Field Journal Grid (all 9 species!).
  const gx = x + 24;
  const gy = y + 66;
  const gw = 660;
  const cw = 212;
  const ch = 152;

  SPECIES.forEach((sp, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = gx + col * (cw + 12);
    const cy = gy + row * (ch + 12);
    const entry = session.journal[sp.id];
    const discovered = Boolean(entry && entry.count > 0);

    panelBox(
      ctx,
      cx,
      cy,
      cw,
      ch,
      11,
      discovered ? 'rgba(19, 34, 52, 0.9)' : 'rgba(13, 21, 33, 0.78)',
      discovered ? 'rgba(165, 216, 248, 0.35)' : 'rgba(155, 175, 198, 0.14)',
    );

    drawFish(ctx, sp, cx + cw * 0.5, cy + 52, 92, {
      dir: 1,
      phase: idx * 0.9 + world.state.time * (discovered ? 2.2 : 0),
      silhouette: discovered ? 0 : 0.92,
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = discovered ? '#ffffff' : 'rgba(182, 200, 218, 0.65)';
    ctx.font = `700 13.5px ${FONT_UI}`;
    ctx.fillText(discovered ? sp.name : `??? (${sp.fight.pattern})`, cx + cw * 0.5, cy + 104);

    ctx.font = `600 11px ${FONT_UI}`;
    if (discovered) {
      ctx.fillStyle = '#a8e6bf';
      ctx.fillText(`Caught: ${entry.count}  •  Best: ${entry.bestKg.toFixed(2)} kg`, cx + cw * 0.5, cy + 125);
      ctx.fillStyle = '#9bbad4';
      ctx.fillText(`Record length: ${entry.bestCm.toFixed(1)} cm`, cx + cw * 0.5, cy + 140);
    } else {
      ctx.fillStyle = 'rgba(165, 188, 210, 0.62)';
      const bestTime = Object.entries(sp.times).sort((a, b) => b[1] - a[1])[0][0];
      const bestSpot = Object.entries(sp.spots).sort((a, b) => b[1] - a[1])[0][0];
      ctx.fillText(`Hint: ${spotById(bestSpot).name} • ${bestTime.toUpperCase()}`, cx + cw * 0.5, cy + 128);
    }
  });

  // Right column: Day's Totals & Species Tally.
  const rx = gx + gw + 20;
  const rw = w - gw - 68;
  const rh = h - 90;
  panelBox(ctx, rx, gy, rw, rh, 12, 'rgba(18, 30, 46, 0.9)', 'rgba(235, 212, 152, 0.3)');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe094';
  ctx.font = `800 13px ${FONT_UI}`;
  ctx.fillText(`DAY ${session.day} LEDGER`, rx + 18, gy + 24);

  const metrics = [
    ['Fish Landed Today', `${summary.count}`],
    ['Total Weight', `${summary.totalKg.toFixed(2)} kg`],
    ['Day\'s Catch Worth', `$${summary.totalValue}`],
    ['Species Discovered', `${Object.keys(session.journal).length} / ${SPECIES.length}`],
    ['Lines Snapped / Lost', `${session.mishaps.snapped} / ${session.mishaps.lost}`],
  ];
  metrics.forEach(([label, val], idx) => {
    const my = gy + 52 + idx * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b4cde2';
    ctx.font = `600 13px ${FONT_UI}`;
    ctx.fillText(label, rx + 18, my);
    ctx.textAlign = 'right';
    ctx.fillStyle = idx === 2 ? '#a2f5bc' : '#ffffff';
    ctx.font = `800 14px ${FONT_UI}`;
    ctx.fillText(val, rx + rw - 18, my);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe094';
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.fillText('BY SPECIES TODAY', rx + 18, gy + 216);

  if (summary.bySpecies.length === 0) {
    ctx.fillStyle = 'rgba(185, 206, 226, 0.6)';
    ctx.font = `italic 13.5px ${FONT_TITLE}`;
    ctx.fillText('Cast out to start today\'s tally.', rx + 18, gy + 246);
  } else {
    summary.bySpecies.slice(0, 6).forEach((row, idx) => {
      const ty = gy + 240 + idx * 38;
      panelBox(ctx, rx + 14, ty, rw - 28, 32, 7, 'rgba(12, 20, 32, 0.85)', 'rgba(185, 212, 236, 0.14)');
      drawFish(ctx, row.species, rx + 40, ty + 16, 36, { dir: 1 });
      ctx.textAlign = 'left';
      ctx.fillStyle = '#eef6fc';
      ctx.font = `700 12.5px ${FONT_UI}`;
      ctx.fillText(`${row.species.name} ×${row.count}`, rx + 66, ty + 16.5);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#a2f5bc';
      ctx.fillText(`${row.kg.toFixed(2)} kg • $${row.value}`, rx + rw - 24, ty + 16.5);
    });
  }
}

export function drawDayEndOverlay(ctx, world, ui, pointer) {
  dimBackdrop(ctx, 0.58);
  const { session } = world.state;
  const summary = summarizeDay(session);

  const w = 680;
  const h = 470;
  const x = (VIEW.width - w) * 0.5;
  const y = (VIEW.height - h) * 0.5;
  panelBox(ctx, x, y, w, h, 18, 'rgba(12, 20, 33, 0.95)', 'rgba(244, 212, 146, 0.68)');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe194';
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.fillText(`MIDNIGHT ON HOLLOW LAKE  •  END OF DAY ${session.day}`, x + w * 0.5, y + 32);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 30px ${FONT_TITLE}`;
  ctx.fillText('The Day\'s Ledger', x + w * 0.5, y + 66);

  // Three big headline stat tiles.
  const tiles = [
    ['FISH LANDED', `${summary.count}`, '#90caf9'],
    ['TOTAL WEIGHT', `${summary.totalKg.toFixed(2)} kg`, '#ffe082'],
    ['DAY WAS WORTH', `$${summary.totalValue}`, '#9ef7b8'],
  ];
  tiles.forEach(([head, val, color], idx) => {
    const tx = x + 32 + idx * 208;
    const ty = y + 98;
    panelBox(ctx, tx, ty, 198, 76, 11, 'rgba(20, 34, 52, 0.9)', 'rgba(195, 220, 245, 0.22)');
    ctx.fillStyle = '#a8c5de';
    ctx.font = `700 11.5px ${FONT_UI}`;
    ctx.fillText(head, tx + 99, ty + 23);
    ctx.fillStyle = color;
    ctx.font = `800 24px ${FONT_UI}`;
    ctx.fillText(val, tx + 99, ty + 52);
  });

  // Trophy Catch of the Day box.
  const bx = x + 32;
  const by = y + 190;
  const bw = w - 64;
  panelBox(ctx, bx, by, bw, 136, 12, 'rgba(18, 34, 48, 0.88)', 'rgba(240, 210, 142, 0.35)');
  if (summary.best) {
    const bestSp = speciesById(summary.best.speciesId);
    drawFish(ctx, bestSp, bx + 126, by + 72, 134, {
      dir: 1,
      phase: world.state.time * 2.8,
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe08a';
    ctx.font = `800 12px ${FONT_UI}`;
    ctx.fillText('★ TROPHY CATCH OF THE DAY', bx + 238, by + 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 23px ${FONT_TITLE}`;
    ctx.fillText(bestSp.name, bx + 238, by + 65);
    ctx.fillStyle = '#b9f6ca';
    ctx.font = `700 15px ${FONT_UI}`;
    ctx.fillText(
      `${summary.best.weightKg.toFixed(2)} kg  •  ${summary.best.lengthCm.toFixed(1)} cm  •  Sold for $${summary.best.value}`,
      bx + 238,
      by + 96,
    );
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b8cde0';
    ctx.font = `italic 16px ${FONT_TITLE}`;
    ctx.fillText('A quiet day on the water — tomorrow\'s dawn brings hungry fish.', bx + bw * 0.5, by + 68);
  }

  // Wallet & Lifetime footer line.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe2f2';
  ctx.font = `600 13.5px ${FONT_UI}`;
  ctx.fillText(
    `Wallet Now: $${session.money}   •   Species in Journal: ${Object.keys(session.journal).length}/${SPECIES.length}   •   Career Catches: ${session.lifetime.fish}`,
    x + w * 0.5,
    y + 354,
  );

  drawPillButton(ctx, ui, pointer, {
    id: 'day:next',
    x: x + 76,
    y: y + 388,
    w: 320,
    h: 44,
    label: `Fish Day ${session.day + 1} at Dawn [Space / Enter]`,
    active: true,
  });

  drawPillButton(ctx, ui, pointer, {
    id: 'day:restart',
    x: x + 412,
    y: y + 388,
    w: 192,
    h: 44,
    label: 'Restart Day 1 [R]',
  });
}
