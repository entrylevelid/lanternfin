// The in-play HUD, cast power gauge, fight & line-tension gauge, and brass spring-scale catch
// weigh-in card. Every widget lives in the upper sky band (above HORIZON_Y = 304) so the interface
// stays completely out of the water while registering clickable buttons for mouse + keyboard play.

import { FONT_TITLE, FONT_UI, PX_PER_M, VIEW } from './config.js';
import { basketValue } from './catchLog.js';
import { formatClock, periodAt } from './clock.js';
import { drawFish } from './fishArt.js';
import { hasUnlock } from './session.js';
import { landingX, SPOTS } from './spots.js';

export function panelBox(ctx, x, y, w, h, radius = 10, fill = 'rgba(14, 22, 34, 0.82)', stroke = 'rgba(235, 214, 165, 0.34)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function hitHovered(pointer, x, y, w, h) {
  return pointer && pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
}

export function drawPillButton(ctx, ui, pointer, spec) {
  const { id, x, y, w, h, label, active = false, locked = false, accent = null } = spec;
  const hover = hitHovered(pointer, x, y, w, h);
  let fill = 'rgba(20, 31, 46, 0.84)';
  let border = 'rgba(210, 226, 242, 0.26)';
  let text = '#e8f1f8';

  if (active) {
    fill = accent ?? 'rgba(219, 156, 58, 0.92)';
    border = '#ffe7a8';
    text = '#141920';
  } else if (locked) {
    fill = 'rgba(20, 26, 36, 0.58)';
    border = 'rgba(170, 184, 200, 0.16)';
    text = 'rgba(188, 198, 212, 0.55)';
  } else if (hover) {
    fill = 'rgba(42, 64, 90, 0.92)';
    border = 'rgba(255, 226, 158, 0.72)';
    text = '#ffffff';
  }

  panelBox(ctx, x, y, w, h, 8, fill, border);
  ctx.fillStyle = text;
  ctx.font = `700 12.5px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);

  if (ui) ui.push({ id, x, y, w, h });
}

export function drawHud(ctx, world, ui, pointer, muted) {
  const { state } = world;
  const { session } = state;
  const rod = world.currentRod();
  const line = world.currentLine();
  const bait = world.currentBait();
  const baitLeft = session.loadout.baitCounts[bait.id] ?? 0;
  const period = periodAt(session.minutes);
  const worth = basketValue(session);

  // Top bar container (y = 8..46, strictly in the sky).
  panelBox(ctx, 10, 8, VIEW.width - 20, 38, 10, 'rgba(12, 20, 32, 0.82)', 'rgba(232, 214, 172, 0.28)');

  // 1) Three spot buttons on the left (compact so the bar never crowds).
  let cx = 16;
  SPOTS.forEach((spot, idx) => {
    const locked = Boolean(spot.unlock && !hasUnlock(session, spot.unlock));
    const shortName = spot.id === 'dock' ? 'Dock' : spot.id === 'point' ? 'Point' : 'Hollow';
    const label = `${idx + 1} ${shortName}${locked ? ' 🔒' : ''}`;
    const w = locked ? 82 : 66;
    drawPillButton(ctx, ui, pointer, {
      id: `spot:${spot.id}`,
      x: cx,
      y: 13,
      w,
      h: 28,
      label,
      active: session.spot === spot.id,
      locked,
    });
    cx += w + 4;
  });

  // 2) Day & Clock + Rest (+1.5h) button.
  cx += 4;
  panelBox(ctx, cx, 13, 142, 28, 8, 'rgba(24, 38, 56, 0.85)', 'rgba(195, 220, 245, 0.22)');
  ctx.fillStyle = '#ffe29a';
  ctx.font = `700 12px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${session.day} • ${formatClock(session.minutes)} ${period.name}`, cx + 8, 27.5);
  cx += 146;

  drawPillButton(ctx, ui, pointer, {
    id: 'wait',
    x: cx,
    y: 13,
    w: 58,
    h: 28,
    label: '+1.5h [T]',
  });
  cx += 64;

  // 3) Active Tackle: Rod/Line badge, clickable Bait selector, clickable Float Depth control.
  panelBox(ctx, cx, 13, 144, 28, 8, 'rgba(22, 34, 50, 0.8)', 'rgba(195, 220, 245, 0.18)');
  ctx.fillStyle = '#d7e8f7';
  ctx.font = `600 11.5px ${FONT_UI}`;
  ctx.textAlign = 'center';
  const shortRod = rod.id === 'twig' ? 'Willow' : rod.id === 'ash' ? 'Ash Rod' : 'Carbon';
  const shortLine = line.id === 'cotton' ? 'Cotton' : line.id === 'hemp' ? 'Hemp' : 'Silk';
  ctx.fillText(`${shortRod} • ${shortLine}`, cx + 72, 27.5);
  cx += 148;

  const shortBait = bait.id === 'worm' ? 'Worm' : bait.id === 'dough' ? 'Dough' : bait.id === 'minnow' ? 'Minnow' : bait.id === 'glow' ? 'Glow Grub' : 'Cricket';
  drawPillButton(ctx, ui, pointer, {
    id: 'bait:next',
    x: cx,
    y: 13,
    w: 118,
    h: 28,
    label: `${shortBait} ×${baitLeft} [E]`,
  });
  cx += 122;

  drawPillButton(ctx, ui, pointer, {
    id: 'depth:cycle',
    x: cx,
    y: 13,
    w: 82,
    h: 28,
    label: `Float ${session.floatDepth.toFixed(1)}m`,
  });

  // 4) Right cluster: Counted Catches + Basket Worth + Wallet + Shop [B] + Log [L] + Mute [M].
  let rx = VIEW.width - 16;
  drawPillButton(ctx, ui, pointer, {
    id: 'mute',
    x: rx - 30,
    y: 13,
    w: 30,
    h: 28,
    label: muted ? '✕' : '♪',
  });
  rx -= 34;

  drawPillButton(ctx, ui, pointer, {
    id: 'open:log',
    x: rx - 64,
    y: 13,
    w: 64,
    h: 28,
    label: 'Log [L]',
  });
  rx -= 68;

  drawPillButton(ctx, ui, pointer, {
    id: 'open:shop',
    x: rx - 72,
    y: 13,
    w: 72,
    h: 28,
    label: 'Shop [B]',
    accent: 'rgba(104, 198, 134, 0.92)',
  });
  rx -= 78;

  const tallyText = `Caught ${session.log.length} • Basket $${worth} • $${session.money}`;
  ctx.font = `700 12px ${FONT_UI}`;
  const tallyW = Math.min(242, Math.max(176, Math.ceil(ctx.measureText(tallyText).width) + 18));
  panelBox(ctx, rx - tallyW, 13, tallyW, 28, 8, 'rgba(26, 42, 46, 0.9)', 'rgba(154, 232, 184, 0.36)');
  ctx.fillStyle = '#b9f6ca';
  ctx.textAlign = 'center';
  ctx.fillText(tallyText, rx - tallyW * 0.5, 27.5);

  // Clean status whisper pill just under the top bar (also in the sky, y = 51..73).
  if (state.banner) {
    ctx.font = `600 12.5px ${FONT_UI}`;
    const bw = Math.min(760, Math.ceil(ctx.measureText(state.banner).width) + 28);
    const bx = (VIEW.width - bw) * 0.5;
    const toneStroke = state.bannerTone === 'good'
      ? 'rgba(136, 238, 168, 0.55)'
      : state.bannerTone === 'bad'
        ? 'rgba(255, 118, 118, 0.65)'
        : state.bannerTone === 'warn'
          ? 'rgba(255, 204, 118, 0.55)'
          : 'rgba(205, 224, 245, 0.25)';
    panelBox(ctx, bx, 51, bw, 23, 11, 'rgba(12, 20, 32, 0.72)', toneStroke);
    ctx.fillStyle = state.bannerTone === 'good'
      ? '#c8ffd8'
      : state.bannerTone === 'bad'
        ? '#ffb3b3'
        : state.bannerTone === 'warn'
          ? '#ffe2a4'
          : '#e4eef8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, VIEW.width * 0.5, 62.5);
  }
}

export function drawCastMeter(ctx, world) {
  const { state } = world;
  if (state.phase !== 'charging') return;

  const power = state.cast.power;
  const spot = world.currentSpot();
  const distM = ((world.castPreviewX() - spot.feet.x) / PX_PER_M).toFixed(1);

  const x = 350;
  const y = 92;
  const w = 360;
  const h = 62;
  panelBox(ctx, x, y, w, h, 11, 'rgba(12, 20, 32, 0.88)', 'rgba(255, 222, 138, 0.55)');

  ctx.fillStyle = '#fff3d1';
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAST POWER — Release to Throw', x + 14, y + 18);

  ctx.fillStyle = '#ffe082';
  ctx.textAlign = 'right';
  ctx.fillText(`${distM} m`, x + w - 14, y + 18);

  // Meter track.
  const bx = x + 14;
  const by = y + 33;
  const bw = w - 28;
  const bh = 16;
  panelBox(ctx, bx, by, bw, bh, 7, 'rgba(8, 13, 22, 0.9)', 'rgba(255, 255, 255, 0.16)');

  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#4fc3f7');
  grad.addColorStop(0.6, '#81c784');
  grad.addColorStop(0.88, '#ffd54f');
  grad.addColorStop(1, '#ff8a65');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bx + 2, by + 2, Math.max(8, (bw - 4) * power), bh - 4, 5);
  ctx.fill();
}

export function drawTensionMeter(ctx, world) {
  const { state } = world;
  if (state.phase !== 'fighting' || !state.fight) return;
  const fight = state.fight;
  const spot = world.currentSpot();

  const x = 330;
  const y = 84;
  const w = 620;
  const h = 88;
  const danger = fight.tension > 0.82;
  const border = danger
    ? `rgba(255, 96, 88, ${(0.7 + 0.3 * Math.sin(state.time * 16)).toFixed(2)})`
    : 'rgba(240, 218, 165, 0.52)';
  panelBox(ctx, x, y, w, h, 12, 'rgba(11, 19, 31, 0.9)', border);

  const distM = Math.max(0.2, (fight.x - landingX(spot)) / PX_PER_M);
  const stateLabel = fight.state === 'jump'
    ? 'LEAPING! EASE OFF!'
    : fight.state === 'run'
      ? 'SURGING RUN!'
      : fight.state === 'rest'
        ? 'RESTING — REEL NOW!'
        : 'SWIMMING';
  const badgeColor = fight.state === 'jump' || fight.state === 'run'
    ? '#ffb74d'
    : fight.state === 'rest'
      ? '#81c784'
      : '#90caf9';

  // Top header row: Species + distance + fight behavior + fish stamina mini-bar.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff5dc';
  ctx.font = `800 13.5px ${FONT_UI}`;
  const known = fight.state === 'jump' || distM < 13.5 || Boolean(state.session.journal[fight.species.id]);
  const fishTitle = known ? `${fight.species.name} on Line` : `Deep ${fight.species.fight.pattern.toUpperCase()} on Line`;
  const titleLine = `${fishTitle} • ${distM.toFixed(1)} m`;
  ctx.fillText(titleLine, x + 16, y + 21);
  const pillX = Math.min(x + 332, x + 26 + Math.ceil(ctx.measureText(titleLine).width));

  // Behavior pill positioned dynamically right after the title text.
  ctx.font = `800 11px ${FONT_UI}`;
  const sw = Math.ceil(ctx.measureText(stateLabel).width) + 16;
  panelBox(ctx, pillX, y + 10, sw, 22, 6, 'rgba(26, 38, 54, 0.95)', badgeColor);
  ctx.fillStyle = badgeColor;
  ctx.textAlign = 'center';
  ctx.fillText(stateLabel, pillX + sw * 0.5, y + 21.5);

  // Fish Stamina mini-gauge on top-right.
  ctx.fillStyle = '#b9cde0';
  ctx.font = `700 11px ${FONT_UI}`;
  ctx.textAlign = 'right';
  ctx.fillText('STAMINA', x + w - 92, y + 21);
  panelBox(ctx, x + w - 86, y + 14, 70, 13, 5, 'rgba(6, 10, 18, 0.9)', 'rgba(255,255,255,0.18)');
  ctx.fillStyle = '#64b5f6';
  ctx.beginPath();
  ctx.roundRect(x + w - 84, y + 16, Math.max(3, 66 * fight.stamina), 9, 4);
  ctx.fill();

  // Main LINE TENSION bar.
  const bx = x + 16;
  const by = y + 42;
  const bw = w - 164;
  const bh = 24;
  panelBox(ctx, bx, by, bw, bh, 8, 'rgba(6, 11, 18, 0.95)', 'rgba(255, 255, 255, 0.22)');

  // Zone guide markers (Slack <10% | Sweet 12..80% | Red >80%).
  const slackW = bw * 0.1;
  const dangerX = bx + bw * 0.8;
  ctx.fillStyle = 'rgba(120, 160, 195, 0.16)';
  ctx.fillRect(bx + 2, by + 2, slackW, bh - 4);
  ctx.fillStyle = 'rgba(255, 82, 82, 0.22)';
  ctx.fillRect(dangerX, by + 2, bx + bw - 2 - dangerX, bh - 4);

  const clamped = Math.min(1.18, Math.max(0, fight.tension)) / 1.18;
  const fillW = Math.max(6, (bw - 4) * clamped);
  const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  barGrad.addColorStop(0, '#4dd0e1');
  barGrad.addColorStop(0.45, '#66bb6a');
  barGrad.addColorStop(0.74, '#ffca28');
  barGrad.addColorStop(0.92, '#ff5252');
  barGrad.addColorStop(1, '#ff1744');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(bx + 2, by + 2, fillW, bh - 4, 6);
  ctx.fill();

  // Crisp percentage text overlaid inside the tension bar.
  const pct = Math.round(fight.tension * 100);
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(8, 12, 18, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(`LINE TENSION ${pct}%`, bx + 10, by + bh * 0.5 + 0.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`LINE TENSION ${pct}%`, bx + 10, by + bh * 0.5 + 0.5);

  // Action prompt pill to the right of the tension bar.
  const promptText = danger
    ? 'LET GO!'
    : fight.tension < 0.11
      ? 'REEL TIGHT!'
      : fight.reeling
        ? 'REELING...'
        : 'HOLD REEL';
  const promptBg = danger
    ? 'rgba(224, 58, 58, 0.95)'
    : fight.reeling
      ? 'rgba(76, 175, 106, 0.92)'
      : 'rgba(218, 162, 58, 0.92)';
  panelBox(ctx, bx + bw + 10, by, 122, bh, 8, promptBg, '#fff2cc');
  ctx.fillStyle = danger || fight.reeling ? '#ffffff' : '#14181f';
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(promptText, bx + bw + 71, by + bh * 0.5 + 0.5);

  // Subtle overload warning bar at very bottom if close to snapping.
  if (fight.overload > 0.05) {
    ctx.fillStyle = '#ff4040';
    ctx.fillRect(bx, by + bh + 6, bw * Math.min(1, fight.overload), 4);
  } else {
    ctx.fillStyle = 'rgba(205, 224, 242, 0.72)';
    ctx.font = `600 11px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText('Hold Space / Left Mouse to reel in  •  Release to give line during surges & leaps', bx + 2, y + h - 10);
  }
}

export function drawCatchCard(ctx, world, ui, pointer) {
  const { state } = world;
  if (state.phase !== 'landed' || !state.lastCatch) return;
  const { record, fish, scaleStretch } = state.lastCatch;
  const species = fish.species;

  // Card stays in the sky zone (y = 80..292, above HORIZON_Y = 304) and clears the left angler/boat.
  const x = 376;
  const y = 80;
  const w = 600;
  const h = 212;
  panelBox(ctx, x, y, w, h, 14, 'rgba(14, 22, 34, 0.93)', 'rgba(244, 212, 138, 0.68)');

  // Left compartment: Brass Spring-Scale stretching visibly under the fish's physical weight!
  const sx = x + 68;
  const sy = y + 22;
  panelBox(ctx, x + 16, y + 14, 104, h - 28, 10, 'rgba(22, 34, 48, 0.85)', 'rgba(218, 185, 115, 0.35)');

  // Top brass ring & scale cylinder.
  ctx.strokeStyle = '#e0b861';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy + 6, 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#c89d46';
  ctx.beginPath();
  ctx.roundRect(sx - 13, sy + 13, 26, 44, 5);
  ctx.fill();
  ctx.strokeStyle = '#4a3614';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Graduated weigh slot & sliding red weight pointer driven by scaleStretch!
  ctx.fillStyle = '#1e242c';
  ctx.fillRect(sx - 3, sy + 19, 6, 32);
  const pointerOffset = Math.min(28, scaleStretch * 0.65);
  ctx.fillStyle = '#ff5252';
  ctx.fillRect(sx - 7, sy + 20 + pointerOffset, 14, 3.5);

  // Coiled steel spring stretching downward with the fish's heft.
  const springTop = sy + 57;
  const springLen = 14 + Math.min(34, scaleStretch * 0.72);
  ctx.strokeStyle = '#cfd8dc';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(sx, springTop);
  const coils = 5;
  for (let i = 0; i < coils; i += 1) {
    const cy = springTop + ((i + 0.5) / coils) * springLen;
    ctx.lineTo(sx + (i % 2 === 0 ? 6 : -6), cy);
  }
  ctx.lineTo(sx, springTop + springLen + 5);
  ctx.stroke();

  // Vertical mini-fish hanging by its nose from the scale hook + digital weight readout.
  const hookY = springTop + springLen + 7;
  const hangLen = Math.min(54, Math.max(30, fish.sizePx * 0.45));
  drawFish(ctx, species, sx, hookY + hangLen * 0.48, hangLen, {
    dir: 1,
    angle: -Math.PI * 0.5,
    phase: state.time * 4,
  });

  ctx.fillStyle = '#ffe599';
  ctx.font = `800 12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${record.weightKg.toFixed(2)} kg`, sx, y + h - 24);

  // Right compartment: Full horizontal species illustration, dimensions, value & badges.
  const rx = x + 138;
  ctx.fillStyle = '#ffe294';
  ctx.font = `700 11.5px ${FONT_UI}`;
  ctx.textAlign = 'left';
  const headerTag = record.firstOfKind
    ? '★ NEW SPECIES RECORDED IN JOURNAL!'
    : record.record
      ? '★ NEW PERSONAL RECORD WEIGHT!'
      : 'LANDED & WEIGHED';
  ctx.fillText(headerTag, rx, y + 25);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${FONT_TITLE}`;
  ctx.fillText(species.name, rx, y + 52);

  // Value pill on top-right.
  panelBox(ctx, x + w - 122, y + 18, 104, 36, 9, 'rgba(42, 92, 62, 0.92)', '#98f5b4');
  ctx.fillStyle = '#c8ffd8';
  ctx.font = `800 18px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(`+$${record.value}`, x + w - 70, y + 36.5);

  // Species illustration box.
  panelBox(ctx, rx, y + 68, 220, 74, 10, 'rgba(18, 42, 58, 0.82)', 'rgba(160, 212, 240, 0.25)');
  const portraitLen = Math.min(176, Math.max(76, fish.sizePx * 1.05));
  drawFish(ctx, species, rx + 112, y + 105, portraitLen, {
    dir: 1,
    phase: state.time * 3.2,
  });

  // Stats next to illustration.
  const sx2 = rx + 236;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9ec3e0';
  ctx.font = `600 12px ${FONT_UI}`;
  ctx.fillText('LENGTH', sx2, y + 83);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 17px ${FONT_UI}`;
  ctx.fillText(`${record.lengthCm.toFixed(1)} cm`, sx2, y + 102);

  ctx.fillStyle = '#9ec3e0';
  ctx.font = `600 12px ${FONT_UI}`;
  ctx.fillText('WEIGHT', sx2 + 108, y + 83);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 17px ${FONT_UI}`;
  ctx.fillText(`${record.weightKg.toFixed(2)} kg`, sx2 + 108, y + 102);

  ctx.fillStyle = '#c8d9e8';
  ctx.font = `italic 12.5px ${FONT_TITLE}`;
  ctx.fillText(species.note, rx, y + 157);

  drawPillButton(ctx, ui, pointer, {
    id: 'catch:keep',
    x: rx,
    y: y + 170,
    w: 268,
    h: 28,
    label: 'Keep in Basket & Cast Again [Space]',
    active: true,
  });

  drawPillButton(ctx, ui, pointer, {
    id: 'open:shop',
    x: rx + 278,
    y: y + 170,
    w: 162,
    h: 28,
    label: 'Tackle Shed [B]',
  });
}
