// Drawing the swimming school, hooked & landing fish, curved fishing rod, high-visibility line,
// quill bobber float, baited hook, shimmering surface wave, ripples, bubbles, splashes and popups.

import { FONT_UI, PX_PER_M, VIEW, WATER_Y } from './config.js';
import { fightMouth } from './fight.js';
import { drawFish } from './fishArt.js';
import { rodGrip, rodTip } from './spots.js';
import { surfaceWaveY } from './waterArt.js';

export function drawSchoolFish(ctx, state) {
  for (const fish of state.school.fish) {
    const depthRatio = Math.min(1, Math.max(0, (fish.y - WATER_Y) / 300));
    const silhouette = 0.08 + depthRatio * 0.26;
    const tilt = fish.mood === 'approach' && state.phase === 'waiting'
      ? Math.atan2(state.hookY - fish.y, (state.hookX - fish.x) * fish.dir) * 0.35 * fish.dir
      : 0;
    drawFish(ctx, fish.species, fish.x, fish.y, fish.sizePx, {
      dir: fish.dir,
      angle: tilt,
      phase: fish.phase,
      alpha: fish.fade,
      silhouette,
    });
  }
}

export function drawHookedAndLandingFish(ctx, state) {
  // Hooked fighting fish (drawn after the line so the line terminates cleanly at its jaw).
  if (state.phase === 'fighting' && state.fight) {
    const fight = state.fight;
    const drawY = fight.y - fight.jumpHeight;
    const pitch = fight.state === 'jump'
      ? (fight.stateTime / fight.stateLength - 0.5) * 1.1 * fight.facing
      : (fight.state === 'run' ? 0.16 * fight.facing : -0.1 * fight.facing);
    drawFish(ctx, fight.species, fight.x, drawY, fight.fish.sizePx, {
      dir: fight.facing,
      angle: pitch,
      phase: fight.wiggle,
      alpha: 1,
      silhouette: drawY < WATER_Y ? 0 : 0.06,
    });
  }

  // Airborne fish during the physical landing haul-out arc.
  if (state.phase === 'landing' && state.landing) {
    const arc = state.landing;
    const t = Math.min(1, arc.elapsed / arc.duration);
    const fx = arc.fromX + (arc.toX - arc.fromX) * t;
    const fy = arc.fromY + (arc.toY - arc.fromY) * t - arc.apex * 4 * t * (1 - t);
    const spin = -0.3 + t * 1.5;
    drawFish(ctx, arc.fish.species, fx, fy, arc.fish.sizePx, {
      dir: -1,
      angle: spin,
      phase: state.time * 18,
      alpha: 1,
      silhouette: 0,
    });
  }
}

export function drawRodAndLine(ctx, world) {
  const { state } = world;
  const spot = world.currentSpot();
  const line = world.currentLine();
  const bait = world.currentBait();

  const boatBob = spot.id === 'hollow' ? Math.sin(state.time * 2.1) * 2.4 : 0;
  const grip = rodGrip(spot);
  grip.y += boatBob;
  const tip = rodTip(spot, state.rodBend, state.rodPull, state.rodWhip);
  tip.y += boatBob;

  if (state.phase === 'fighting' && state.fight && state.fight.tension > 0.75) {
    const jitter = (state.fight.tension - 0.75) * 6;
    tip.x += Math.sin(state.time * 58) * jitter;
    tip.y += Math.cos(state.time * 51) * jitter;
  }

  const ctrlX = grip.x + (tip.x - grip.x) * 0.54 - state.rodBend * 8;
  const ctrlY = grip.y + (tip.y - grip.y) * 0.68 - 18 - state.rodBend * 22;

  // Cork handle & brass reel.
  ctx.strokeStyle = '#c59258';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 8, grip.y + 7);
  ctx.lineTo(grip.x + 8, grip.y - 6);
  ctx.stroke();

  ctx.fillStyle = '#d4af63';
  ctx.beginPath();
  ctx.arc(grip.x + 5, grip.y + 4, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d2620';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Tapered rod blank.
  const rodColor = world.currentRod().id === 'carbon' ? '#2c3d4f' : world.currentRod().id === 'ash' ? '#8c5a32' : '#6d5333';
  ctx.strokeStyle = '#181410';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(grip.x + 6, grip.y - 5);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
  ctx.stroke();

  ctx.strokeStyle = rodColor;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(grip.x + 6, grip.y - 5);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
  ctx.stroke();

  function strokeLine(pathFn, color, width) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10, 18, 28, 0.52)';
    ctx.lineWidth = width + 1.8;
    ctx.beginPath();
    pathFn();
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pathFn();
    ctx.stroke();
    ctx.restore();
  }

  if (state.phase === 'idle' || state.phase === 'charging') {
    const hangX = tip.x + (state.phase === 'charging' ? -10 : 2);
    const hangY = tip.y + 30;
    strokeLine(() => {
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(hangX, hangY);
    }, line.color, line.width);
    drawBobber(ctx, hangX, hangY, 0, false, 0);

    if (state.phase === 'charging') {
      const targetX = world.castPreviewX();
      const wy = surfaceWaveY(targetX, state.time);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 132, 0.88)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(targetX, wy, 20, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      const maxAtTarget = Math.max(0.35, spot.bedDepth(targetX) - 0.18);
      const previewDepthY = WATER_Y + Math.min(state.session.floatDepth, maxAtTarget) * PX_PER_M;
      ctx.strokeStyle = 'rgba(255, 232, 132, 0.42)';
      ctx.beginPath();
      ctx.moveTo(targetX, wy + 4);
      ctx.lineTo(targetX, previewDepthY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 232, 132, 0.78)';
      ctx.beginPath();
      ctx.arc(targetX, previewDepthY, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (state.phase === 'flying') {
    const fx = state.cast.x;
    const fy = state.cast.y;
    strokeLine(() => {
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + fx) * 0.5, Math.min(tip.y, fy) - 18, fx, fy);
    }, line.color, line.width);
    drawBobber(ctx, fx, fy, 0, false, 0);
  } else if (state.phase === 'waiting') {
    const fx = state.floatX;
    const fy = state.floatY;
    const sag = state.bite && state.bite.stage === 'bite' ? 2 : 18;
    strokeLine(() => {
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + fx) * 0.5, (tip.y + fy) * 0.5 + sag, fx, fy - 6);
    }, line.color, line.width);

    strokeLine(() => {
      ctx.moveTo(fx, fy + 6);
      ctx.lineTo(state.hookX, state.hookY);
    }, 'rgba(225, 244, 255, 0.72)', Math.max(1, line.width * 0.85));

    if (bait.id === 'glow') {
      const glow = ctx.createRadialGradient(state.hookX, state.hookY, 1, state.hookX, state.hookY, 34);
      glow.addColorStop(0, 'rgba(135, 250, 255, 0.85)');
      glow.addColorStop(1, 'rgba(135, 250, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(state.hookX, state.hookY, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#d7e2ec';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(state.hookX, state.hookY - 4);
    ctx.lineTo(state.hookX, state.hookY + 3);
    ctx.arc(state.hookX - 2.5, state.hookY + 3, 2.5, 0, Math.PI * 1.15);
    ctx.stroke();

    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.arc(state.hookX - 2, state.hookY + 4, 3.6, 0, Math.PI * 2);
    ctx.fill();

    const isBite = Boolean(state.bite && state.bite.stage === 'bite');
    const windowShare = isBite ? Math.max(0, state.bite.windowLeft / state.bite.window) : 0;
    drawBobber(ctx, fx, fy, state.bite ? state.bite.dip : 0, isBite, windowShare);
  } else if (state.phase === 'fighting' && state.fight) {
    const fight = state.fight;
    const mouth = fightMouth(fight);
    const hot = Math.max(0, (fight.tension - 0.72) / 0.35);
    const lineColor = hot > 0.05
      ? `rgb(255, ${Math.round(235 - hot * 135)}, ${Math.round(215 - hot * 140)})`
      : line.color;
    const slackSag = Math.max(0, (0.28 - fight.tension) * 55);

    strokeLine(() => {
      ctx.moveTo(tip.x, tip.y);
      if (slackSag > 1) {
        ctx.quadraticCurveTo((tip.x + mouth.x) * 0.5, (tip.y + mouth.y) * 0.5 + slackSag, mouth.x, mouth.y);
      } else {
        ctx.lineTo(mouth.x, mouth.y);
      }
    }, lineColor, line.width + 0.35);

    const bx = mouth.x + (tip.x - mouth.x) * 0.28;
    const by = mouth.y + (tip.y - mouth.y) * 0.28 + slackSag * 0.4;
    drawBobber(ctx, bx, by, 0, false, 0);
  } else if (state.phase === 'landing' && state.landing) {
    const arc = state.landing;
    const t = Math.min(1, arc.elapsed / arc.duration);
    const fx = arc.fromX + (arc.toX - arc.fromX) * t;
    const fy = arc.fromY + (arc.toY - arc.fromY) * t - arc.apex * 4 * t * (1 - t);
    strokeLine(() => {
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(fx, fy);
    }, line.color, line.width);
  }
}

function drawBobber(ctx, x, y, dip, isBite, windowShare) {
  ctx.save();
  ctx.translate(x, y);

  if (isBite) {
    ctx.strokeStyle = '#ffe15c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -10, 20, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * windowShare);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 225, 92, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -10, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff4f38';
    ctx.beginPath();
    ctx.arc(0, -34, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 15px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, -33.5);
  } else if (dip > 0.1) {
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 13, -0.7, 0.7);
    ctx.arc(0, 0, 13, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();
  }

  ctx.strokeStyle = '#f8f1dc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 10);
  ctx.stroke();

  ctx.fillStyle = '#e84535';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f7eed7';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(18, 22, 28, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawSurfaceAndEffects(ctx, effects, skyInfo, time) {
  const stars = skyInfo.palette.stars;

  ctx.save();
  ctx.strokeStyle = stars > 0.5 ? 'rgba(165, 215, 255, 0.55)' : 'rgba(235, 252, 255, 0.74)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 12) {
    const wy = surfaceWaveY(x, time);
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  const meniscus = ctx.createLinearGradient(0, WATER_Y - 2, 0, WATER_Y + 14);
  meniscus.addColorStop(0, stars > 0.5 ? 'rgba(155, 210, 255, 0.22)' : 'rgba(240, 255, 255, 0.32)');
  meniscus.addColorStop(1, 'rgba(240, 255, 255, 0)');
  ctx.fillStyle = meniscus;
  ctx.fillRect(0, WATER_Y - 2, VIEW.width, 16);

  for (const r of effects.ripples) {
    if (r.age <= 0) continue;
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(232, 248, 255, ${(r.alpha * (1 - t)).toFixed(3)})`;
    ctx.lineWidth = 1.8 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.ellipse(r.x, surfaceWaveY(r.x, time), r.radius, r.radius * 0.23, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const b of effects.bubbles) {
    ctx.fillStyle = 'rgba(215, 246, 255, 0.35)';
    ctx.strokeStyle = 'rgba(240, 252, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const d of effects.droplets) {
    const fade = 1 - d.age / d.life;
    ctx.fillStyle = d.color;
    ctx.globalAlpha = Math.max(0, fade * 0.9);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (stars > 0.15) {
    for (let i = 0; i < 14; i += 1) {
      const m = effects.motes[i];
      if (m.y > WATER_Y - 6 || m.y < 80) continue;
      const pulse = 0.4 + 0.6 * Math.max(0, Math.sin(m.phase * 2.2));
      ctx.fillStyle = `rgba(255, 236, 132, ${(stars * pulse * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of effects.popups) {
    const t = p.age / p.life;
    const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
    const size = Math.round(15 * p.scale);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${size}px ${FONT_UI}`;
    ctx.strokeStyle = 'rgba(10, 16, 26, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }

  ctx.restore();
}
