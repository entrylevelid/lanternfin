// Sky, sun and moon, stars, drifting clouds, distant mountain ridges, pine treeline, morning/dusk
// mist and far-water reflection band, smoothly interpolated across the 05:00 -> 24:00 day clock.

import { HORIZON_Y, VIEW, WATER_Y } from './config.js';

const KEYFRAMES = [
  { min: 5 * 60, top: [22, 31, 62], mid: [82, 74, 114], low: [232, 152, 112], mtn1: [58, 56, 86], mtn2: [38, 44, 68], trees: [24, 34, 46], mist: 0.36, stars: 0.45 },
  { min: 7 * 60, top: [46, 98, 162], mid: [122, 168, 206], low: [248, 206, 152], mtn1: [84, 108, 138], mtn2: [54, 78, 98], trees: [28, 52, 52], mist: 0.24, stars: 0 },
  { min: 12 * 60, top: [38, 116, 196], mid: [108, 180, 232], low: [204, 234, 246], mtn1: [98, 134, 166], mtn2: [62, 98, 116], trees: [30, 66, 56], mist: 0.06, stars: 0 },
  { min: 16.5 * 60, top: [44, 106, 182], mid: [128, 174, 212], low: [238, 214, 172], mtn1: [90, 114, 144], mtn2: [56, 80, 96], trees: [28, 56, 50], mist: 0.1, stars: 0 },
  { min: 18.5 * 60, top: [38, 36, 82], mid: [144, 72, 104], low: [244, 134, 78], mtn1: [76, 52, 84], mtn2: [48, 36, 62], trees: [24, 24, 38], mist: 0.28, stars: 0.2 },
  { min: 20.5 * 60, top: [11, 16, 38], mid: [22, 34, 68], low: [42, 62, 102], mtn1: [25, 36, 62], mtn2: [17, 26, 46], trees: [10, 17, 30], mist: 0.18, stars: 0.95 },
  { min: 24 * 60, top: [8, 12, 30], mid: [16, 26, 56], low: [30, 48, 84], mtn1: [20, 30, 52], mtn2: [14, 21, 38], trees: [8, 14, 24], mist: 0.22, stars: 1 },
];

const STARS = Array.from({ length: 68 }, (_, i) => ({
  x: ((i * 197 + 53) % 1240) + 20,
  y: ((i * 89 + 19) % 245) + 12,
  r: 0.7 + ((i * 37) % 10) * 0.14,
  phase: i * 1.3,
}));

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}

function rgb(c, alpha = 1) {
  return alpha >= 1 ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)})`;
}

export function skyPaletteAt(minutes) {
  const m = Math.max(KEYFRAMES[0].min, Math.min(KEYFRAMES[KEYFRAMES.length - 1].min, minutes));
  let idx = 0;
  while (idx < KEYFRAMES.length - 2 && m >= KEYFRAMES[idx + 1].min) idx += 1;
  const a = KEYFRAMES[idx];
  const b = KEYFRAMES[idx + 1];
  const t = (m - a.min) / Math.max(1, b.min - a.min);
  return {
    top: lerpRgb(a.top, b.top, t),
    mid: lerpRgb(a.mid, b.mid, t),
    low: lerpRgb(a.low, b.low, t),
    mtn1: lerpRgb(a.mtn1, b.mtn1, t),
    mtn2: lerpRgb(a.mtn2, b.mtn2, t),
    trees: lerpRgb(a.trees, b.trees, t),
    mist: lerp(a.mist, b.mist, t),
    stars: lerp(a.stars, b.stars, t),
  };
}

function drawRidge(ctx, baseY, amp, freqA, freqB, phase, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 4);
  for (let x = 0; x <= VIEW.width; x += 16) {
    const h = Math.sin(x * freqA + phase) * amp
      + Math.sin(x * freqB + phase * 1.7) * (amp * 0.45)
      + Math.cos(x * freqA * 2.3) * (amp * 0.2);
    ctx.lineTo(x, baseY - Math.abs(h));
  }
  ctx.lineTo(VIEW.width, HORIZON_Y + 4);
  ctx.closePath();
  ctx.fill();
}

function drawTreeline(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 2);
  for (let x = 0; x <= VIEW.width; x += 14) {
    const crown = 12 + ((x * 29) % 17) + Math.sin(x * 0.015) * 7;
    ctx.lineTo(x, HORIZON_Y - crown * 0.35);
    ctx.lineTo(x + 7, HORIZON_Y - crown);
  }
  ctx.lineTo(VIEW.width, HORIZON_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawClouds(ctx, palette, time) {
  const puffs = [
    { x: 210, y: 112, w: 150, h: 28, speed: 4.5 },
    { x: 560, y: 88, w: 190, h: 34, speed: 3.6 },
    { x: 930, y: 126, w: 165, h: 26, speed: 5.1 },
    { x: 1150, y: 96, w: 130, h: 22, speed: 3.2 },
  ];
  const alpha = 0.16 + (1 - palette.stars) * 0.22;
  ctx.fillStyle = rgb(palette.low, alpha);
  for (const c of puffs) {
    const cx = ((c.x + time * c.speed) % (VIEW.width + 260)) - 130;
    const lobes = [
      [cx, c.y, c.w * 0.44, c.h * 0.48],
      [cx - c.w * 0.25, c.y + 5, c.w * 0.28, c.h * 0.36],
      [cx + c.w * 0.26, c.y + 4, c.w * 0.3, c.h * 0.38],
    ];
    for (const [lx, ly, rx, ry] of lobes) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSkyAndShore(ctx, minutes, time) {
  const pal = skyPaletteAt(minutes);

  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  sky.addColorStop(0, rgb(pal.top));
  sky.addColorStop(0.55, rgb(pal.mid));
  sky.addColorStop(1, rgb(pal.low));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, HORIZON_Y + 2);

  // Starfield at dusk / night / early dawn.
  if (pal.stars > 0.02) {
    for (const s of STARS) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 2.1 + s.phase);
      ctx.fillStyle = `rgba(235, 244, 255, ${(pal.stars * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun (05:30..19:30) or Crescent Moon (19:15..24:00).
  let lightX = 860;
  let lightColor = [255, 224, 158];
  if (minutes < 19.6 * 60) {
    const sunT = Math.max(0, Math.min(1, (minutes - 5.2 * 60) / (14.2 * 60)));
    const sx = 290 + sunT * 760;
    const sy = 258 - Math.sin(sunT * Math.PI) * 176;
    lightX = sx;
    lightColor = sunT < 0.18 || sunT > 0.82 ? [255, 176, 108] : [255, 242, 198];
    const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 110);
    halo.addColorStop(0, rgb(lightColor, 0.85));
    halo.addColorStop(0.35, rgb(lightColor, 0.25));
    halo.addColorStop(1, rgb(lightColor, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rgb(lightColor, 0.96);
    ctx.beginPath();
    ctx.arc(sx, sy, 21, 0, Math.PI * 2);
    ctx.fill();
  }
  if (minutes > 19.1 * 60) {
    const moonT = Math.min(1, (minutes - 19.1 * 60) / (4.9 * 60));
    const mx = 960 - moonT * 150;
    const my = 152 - Math.sin(moonT * 0.7 * Math.PI) * 58;
    lightX = mx;
    lightColor = [205, 228, 255];
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 76);
    glow.addColorStop(0, 'rgba(210, 232, 255, 0.48)');
    glow.addColorStop(1, 'rgba(210, 232, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath();
    ctx.arc(mx, my, 17, -Math.PI * 0.42, Math.PI * 0.68, false);
    ctx.quadraticCurveTo(mx + 6, my + 2, mx + 4.3, my - 16.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawClouds(ctx, pal, time);

  // Far & near mountain ridges + pine treeline across Hollow Lake.
  drawRidge(ctx, HORIZON_Y - 26, 74, 0.0042, 0.011, 0.6, rgb(pal.mtn1));
  drawRidge(ctx, HORIZON_Y - 12, 46, 0.0068, 0.017, 2.1, rgb(pal.mtn2));
  drawTreeline(ctx, rgb(pal.trees));

  // Far-water reflective band between HORIZON_Y and WATER_Y.
  const farWater = ctx.createLinearGradient(0, HORIZON_Y, 0, WATER_Y);
  farWater.addColorStop(0, rgb(lerpRgb(pal.trees, pal.low, 0.45)));
  farWater.addColorStop(0.45, rgb(lerpRgb(pal.mid, [28, 86, 112], 0.52)));
  farWater.addColorStop(1, rgb(lerpRgb(pal.top, [20, 72, 98], 0.62)));
  ctx.fillStyle = farWater;
  ctx.fillRect(0, HORIZON_Y, VIEW.width, WATER_Y - HORIZON_Y + 2);

  // Sunpath / moonpath shimmer bars on the far water.
  for (let i = 0; i < 11; i += 1) {
    const fy = HORIZON_Y + 3 + i * 3;
    const spread = (18 + i * 7) * (1 + 0.12 * Math.sin(time * 2 + i));
    const dx = Math.sin(time * 1.7 + i * 1.3) * 8;
    ctx.fillStyle = rgb(lightColor, 0.28 - i * 0.018);
    ctx.fillRect(lightX + dx - spread * 0.5, fy, spread, 1.6);
  }

  // Drifting lake mist ribbons over the far shore.
  if (pal.mist > 0.03) {
    for (let i = 0; i < 3; i += 1) {
      const mx = ((i * 460 + time * (6 + i * 2)) % (VIEW.width + 420)) - 210;
      const my = HORIZON_Y - 4 + i * 8;
      const mistGrad = ctx.createRadialGradient(mx, my, 10, mx, my, 240);
      mistGrad.addColorStop(0, rgb(pal.low, pal.mist * 0.65));
      mistGrad.addColorStop(1, rgb(pal.low, 0));
      ctx.fillStyle = mistGrad;
      ctx.fillRect(mx - 240, my - 26, 480, 52);
    }
  }

  return { palette: pal, lightX, lightColor };
}
