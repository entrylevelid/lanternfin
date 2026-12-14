// The lake cross-section, spot architecture (Willow Dock, Stone Point, Deep Hollow's rowboat),
// the strictly faceless angler (hat, scarf, vest — zero eyes, zero mouth), bending rod, taut or
// slack fishing line, bobber float, baited hook, surface waves and water effects.

import { FONT_UI, PX_PER_M, VIEW, WATER_Y } from './config.js';
import { bedY } from './spots.js';

function waterColors(spotId, stars) {
  const night = stars;
  if (spotId === 'dock') {
    return {
      top: night > 0.5 ? '#163a4a' : '#2a7e84',
      mid: night > 0.5 ? '#0d2636' : '#195460',
      deep: night > 0.5 ? '#071522' : '#0d2f3b',
      bedTop: night > 0.5 ? '#2b2a22' : '#5b5239',
      bedBot: night > 0.5 ? '#151512' : '#2b2519',
    };
  }
  if (spotId === 'point') {
    return {
      top: night > 0.5 ? '#153750' : '#237596',
      mid: night > 0.5 ? '#0c2338' : '#154d6b',
      deep: night > 0.5 ? '#061322' : '#0b2a40',
      bedTop: night > 0.5 ? '#2a313b' : '#535e6b',
      bedBot: night > 0.5 ? '#141920' : '#28303a',
    };
  }
  return {
    top: night > 0.5 ? '#112e4a' : '#1d688a',
    mid: night > 0.5 ? '#091b33' : '#103f5e',
    deep: night > 0.5 ? '#040c1a' : '#071e33',
    bedTop: night > 0.5 ? '#222836' : '#404a59',
    bedBot: night > 0.5 ? '#0e121b' : '#1d232e',
  };
}

export function surfaceWaveY(x, time) {
  return WATER_Y + Math.sin(x * 0.024 + time * 2.4) * 2.2 + Math.cos(x * 0.055 - time * 1.7) * 1.1;
}

export function drawUnderwaterBackdrop(ctx, spot, skyInfo, time, floatDepthM) {
  const colors = waterColors(spot.id, skyInfo.palette.stars);

  // Main water column gradient.
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
  grad.addColorStop(0, colors.top);
  grad.addColorStop(0.48, colors.mid);
  grad.addColorStop(1, colors.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW.width, VIEW.height - WATER_Y);

  // Slanted caustic sunbeams / moonbeams piercing into the water.
  const beamAlpha = 0.045 + (1 - skyInfo.palette.stars) * 0.065;
  const lc = skyInfo.lightColor;
  for (let i = 0; i < 7; i += 1) {
    const bx = 260 + i * 155 + Math.sin(time * 0.45 + i * 1.4) * 24;
    const width = 34 + (i % 3) * 18;
    const beam = ctx.createLinearGradient(bx, WATER_Y, bx + 90, WATER_Y + 290);
    beam.addColorStop(0, `rgba(${lc[0]}, ${lc[1]}, ${lc[2]}, ${beamAlpha.toFixed(3)})`);
    beam.addColorStop(1, `rgba(${lc[0]}, ${lc[1]}, ${lc[2]}, 0)`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx - width * 0.5, WATER_Y);
    ctx.lineTo(bx + width * 0.5, WATER_Y);
    ctx.lineTo(bx + 115 + width * 0.8, WATER_Y + 310);
    ctx.lineTo(bx + 75 - width * 0.6, WATER_Y + 310);
    ctx.closePath();
    ctx.fill();
  }

  // Underwater plants & sunken props BEFORE the bed crust clips over their roots.
  drawUnderwaterProps(ctx, spot, skyInfo.palette.stars, time);

  // Lakebed silhouette & sunlit sediment crust.
  const bedGrad = ctx.createLinearGradient(0, WATER_Y + 80, 0, VIEW.height);
  bedGrad.addColorStop(0, colors.bedTop);
  bedGrad.addColorStop(1, colors.bedBot);
  ctx.fillStyle = bedGrad;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 16) {
    ctx.lineTo(x, bedY(spot, x));
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = skyInfo.palette.stars > 0.5 ? 'rgba(130, 165, 195, 0.25)' : 'rgba(215, 205, 165, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const y = bedY(spot, x);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Subtle depth gauge ticks on the right edge (stays quiet, lets angler read depth in metres).
  ctx.save();
  ctx.font = `600 11px ${FONT_UI}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const maxM = Math.floor(spot.maxDepth);
  for (let m = 1; m <= maxM; m += 1) {
    const y = WATER_Y + m * PX_PER_M;
    if (y > VIEW.height - 14) break;
    ctx.strokeStyle = 'rgba(210, 238, 250, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(VIEW.width - 42, y);
    ctx.lineTo(VIEW.width - 10, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(215, 240, 252, 0.48)';
    ctx.fillText(`${m}m`, VIEW.width - 46, y);
  }
  // Marker tick for the player's set float depth.
  const targetY = WATER_Y + floatDepthM * PX_PER_M;
  if (targetY < VIEW.height - 8) {
    ctx.fillStyle = 'rgba(255, 214, 102, 0.78)';
    ctx.beginPath();
    ctx.moveTo(VIEW.width - 8, targetY - 4);
    ctx.lineTo(VIEW.width - 17, targetY);
    ctx.lineTo(VIEW.width - 8, targetY + 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawUnderwaterProps(ctx, spot, stars, time) {
  if (spot.id === 'dock') {
    // Sunken mossy cedar log & swaying pondweed clusters.
    ctx.save();
    ctx.strokeStyle = stars > 0.5 ? '#1f2b22' : '#3d4a2d';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(540, bedY(spot, 540) + 2);
    ctx.lineTo(655, bedY(spot, 655) - 8);
    ctx.stroke();
    ctx.restore();

    const weedXs = [330, 346, 440, 458, 720, 738, 920, 1085];
    ctx.strokeStyle = stars > 0.5 ? 'rgba(34, 84, 68, 0.7)' : 'rgba(58, 138, 86, 0.72)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < weedXs.length; i += 1) {
      const wx = weedXs[i];
      const by = bedY(spot, wx) + 4;
      const h = 34 + (i % 3) * 18;
      const sway = Math.sin(time * 1.5 + i * 0.9) * 8;
      ctx.beginPath();
      ctx.moveTo(wx, by);
      ctx.quadraticCurveTo(wx + sway * 0.5, by - h * 0.55, wx + sway, by - h);
      ctx.stroke();
    }
  } else if (spot.id === 'point') {
    // Sunken granite boulders & tall kelp ribbons along the drop-off.
    const rocks = [[395, 26], [620, 34], [890, 28], [1120, 38]];
    ctx.fillStyle = stars > 0.5 ? '#1d2733' : '#3a4958';
    for (const [rx, rr] of rocks) {
      const ry = bedY(spot, rx) + 4;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, Math.PI, 0);
      ctx.fill();
    }
    const kelpXs = [450, 466, 760, 776, 1015];
    ctx.strokeStyle = stars > 0.5 ? 'rgba(42, 78, 72, 0.68)' : 'rgba(84, 128, 72, 0.7)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < kelpXs.length; i += 1) {
      const kx = kelpXs[i];
      const by = bedY(spot, kx) + 4;
      const h = 58 + (i % 2) * 28;
      const sway = Math.sin(time * 1.3 + i) * 11;
      ctx.beginPath();
      ctx.moveTo(kx, by);
      ctx.bezierCurveTo(kx - sway * 0.4, by - h * 0.35, kx + sway, by - h * 0.7, kx + sway * 0.7, by - h);
      ctx.stroke();
    }
  } else {
    // Deep Hollow: abyssal spires & faint bioluminescent plankton motes at dusk/night.
    const spires = [[380, 44], [690, 56], [980, 48]];
    ctx.fillStyle = stars > 0.5 ? '#111928' : '#263345';
    for (const [sx, sh] of spires) {
      const by = bedY(spot, sx) + 8;
      ctx.beginPath();
      ctx.moveTo(sx - 28, by);
      ctx.lineTo(sx - 4, by - sh);
      ctx.lineTo(sx + 26, by);
      ctx.closePath();
      ctx.fill();
    }
    if (stars > 0.25) {
      for (let i = 0; i < 18; i += 1) {
        const px = 140 + ((i * 173) % 1080) + Math.sin(time * 0.8 + i) * 12;
        const py = WATER_Y + 95 + ((i * 97) % 230) + Math.cos(time * 0.9 + i) * 8;
        if (py < bedY(spot, px) - 10) {
          ctx.fillStyle = `rgba(115, 240, 255, ${(stars * (0.28 + 0.2 * Math.sin(time * 2 + i))).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function drawLanternGlow(ctx, lx, ly, stars, time) {
  const flicker = 0.92 + 0.08 * Math.sin(time * 9.5);
  const strength = Math.max(0, (stars - 0.08) * 1.15);
  // Metal lantern cage.
  ctx.fillStyle = '#262322';
  ctx.fillRect(lx - 6, ly - 10, 12, 3);
  ctx.fillRect(lx - 5, ly + 5, 10, 3);
  ctx.strokeStyle = '#262322';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(lx - 5, ly - 7, 10, 12);

  ctx.fillStyle = strength > 0.05 ? '#ffd984' : 'rgba(215, 228, 236, 0.5)';
  ctx.fillRect(lx - 3.5, ly - 6, 7, 10);

  if (strength <= 0.05) return;
  const radius = (95 + strength * 75) * flicker;
  const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, radius);
  glow.addColorStop(0, `rgba(255, 222, 138, ${(0.58 * strength).toFixed(3)})`);
  glow.addColorStop(0.4, `rgba(255, 174, 78, ${(0.22 * strength).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, radius, 0, Math.PI * 2);
  ctx.fill();

  // Warm shimmer under the lantern on the water surface.
  if (WATER_Y - ly < 140) {
    const pool = ctx.createRadialGradient(lx, WATER_Y + 6, 2, lx, WATER_Y + 6, 72);
    pool.addColorStop(0, `rgba(255, 196, 98, ${(0.34 * strength).toFixed(3)})`);
    pool.addColorStop(1, 'rgba(255, 196, 98, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(lx - 72, WATER_Y - 4, 144, 38);
  }
}

/**
 * Draw the human angler: strictly faceless (no eyes, no mouth, no facial features), styled as a
 * warm handcrafted silhouette under a wide-brimmed canvas angler's hat, scarf and fishing vest.
 */
function drawFacelessAngler(ctx, feetX, feetY, bend, pull) {
  const lean = -pull * 0.1 + Math.min(0.16, bend * 0.12);
  ctx.save();
  ctx.translate(feetX, feetY);
  ctx.rotate(lean);

  // Boots & legs.
  ctx.fillStyle = '#25282c';
  ctx.fillRect(-13, -14, 10, 14);
  ctx.fillRect(2, -14, 10, 14);
  ctx.fillRect(-13, -5, 14, 5);
  ctx.fillRect(2, -5, 14, 5);

  ctx.fillStyle = '#3b4a56';
  ctx.beginPath();
  ctx.moveTo(-12, -36);
  ctx.lineTo(12, -36);
  ctx.lineTo(11, -13);
  ctx.lineTo(2, -13);
  ctx.lineTo(0, -26);
  ctx.lineTo(-3, -13);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fill();

  // Flannel shirt & waxed olive fishing vest.
  ctx.fillStyle = '#9c513b';
  ctx.beginPath();
  ctx.roundRect(-14, -68, 28, 34, 7);
  ctx.fill();

  ctx.fillStyle = '#4e5d43';
  ctx.beginPath();
  ctx.roundRect(-13, -67, 25, 31, 5);
  ctx.fill();
  // Vest pocket flap (no text, clean craft detail).
  ctx.fillStyle = '#3c4833';
  ctx.fillRect(-5, -54, 11, 9);

  // Cozy rolled scarf / collar around neck.
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.roundRect(-10, -73, 20, 8, 4);
  ctx.fill();

  // Smooth faceless head silhouette (strictly blank — zero eyes, zero mouth, zero nose).
  ctx.fillStyle = '#b98b68';
  ctx.beginPath();
  ctx.ellipse(0, -80, 8.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft hat-brim shadow across upper head, still completely faceless.
  ctx.fillStyle = 'rgba(32, 24, 20, 0.28)';
  ctx.beginPath();
  ctx.arc(0, -81, 8.5, Math.PI, 0);
  ctx.fill();

  // Wide-brimmed weathered angler hat.
  ctx.fillStyle = '#6b583d';
  ctx.beginPath();
  ctx.moveTo(-10, -84);
  ctx.quadraticCurveTo(-8, -98, 1, -97);
  ctx.quadraticCurveTo(10, -97, 11, -84);
  ctx.closePath();
  ctx.fill();
  // Hat band.
  ctx.fillStyle = '#3b2e20';
  ctx.fillRect(-10, -87, 21, 3);
  // Hat brim sloping slightly forward.
  ctx.strokeStyle = '#594830';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -83);
  ctx.quadraticCurveTo(2, -86, 21, -81);
  ctx.stroke();

  // Forearm & gloved/mitt hands reaching forward to grip the rod butt.
  ctx.strokeStyle = '#9c513b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -60);
  ctx.lineTo(13, -49);
  ctx.lineTo(19, -48);
  ctx.stroke();

  ctx.fillStyle = '#b98b68';
  ctx.beginPath();
  ctx.arc(19, -48, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawSpotAndAngler(ctx, spot, skyInfo, time, rodBend, rodPull) {
  const stars = skyInfo.palette.stars;

  if (spot.id === 'dock') {
    // Grassy earth bank on far left + cattails.
    ctx.fillStyle = stars > 0.5 ? '#1c2c24' : '#3d5e3a';
    ctx.beginPath();
    ctx.moveTo(0, 294);
    ctx.quadraticCurveTo(72, 296, 118, WATER_Y + 24);
    ctx.lineTo(0, WATER_Y + 40);
    ctx.closePath();
    ctx.fill();

    // Cattail reeds behind the dock.
    const reeds = [24, 42, 62, 82, 98];
    for (let i = 0; i < reeds.length; i += 1) {
      const rx = reeds[i];
      const sway = Math.sin(time * 1.4 + i) * 4;
      ctx.strokeStyle = stars > 0.5 ? '#2b4736' : '#537a44';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rx, 326);
      ctx.quadraticCurveTo(rx + sway * 0.5, 286, rx + sway, 250 + (i % 2) * 14);
      ctx.stroke();
      if (i % 2 === 0) {
        ctx.strokeStyle = '#4e301d';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(rx + sway * 0.82, 270);
        ctx.lineTo(rx + sway * 0.95, 256);
        ctx.stroke();
      }
    }

    // Cedar pilings going down into the waterbed.
    const pilings = [56, 148, 244];
    for (const px of pilings) {
      const bottom = bedY(spot, px) + 8;
      ctx.fillStyle = stars > 0.5 ? '#261d17' : '#4f3a28';
      ctx.fillRect(px - 7, 322, 14, bottom - 322);
      // Mossy waterline band.
      ctx.fillStyle = 'rgba(54, 98, 56, 0.55)';
      ctx.fillRect(px - 7, WATER_Y - 3, 14, 12);
    }

    // Timber pier stringer & deck planks.
    ctx.fillStyle = stars > 0.5 ? '#36281e' : '#6d4f35';
    ctx.fillRect(0, 324, 264, 10);
    ctx.fillStyle = stars > 0.5 ? '#483629' : '#8a6646';
    for (let px = 2; px < 262; px += 18) {
      ctx.fillRect(px, 319, 15, 6);
    }

    // Wooden tackle crate & lantern post on the pier.
    ctx.fillStyle = stars > 0.5 ? '#3b2c20' : '#735338';
    ctx.fillRect(156, 303, 28, 16);
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(156, 303, 28, 16);

    ctx.fillStyle = stars > 0.5 ? '#2e2219' : '#5c422c';
    ctx.fillRect(122, 266, 6, 54);
    ctx.fillRect(122, 266, 18, 5);
    drawLanternGlow(ctx, 137, 279, stars, time);

    // Floating lily pads near the dock pilings.
    const pads = [[286, 15], [318, 12], [344, 10]];
    for (let i = 0; i < pads.length; i += 1) {
      const [lx, lr] = pads[i];
      const ly = surfaceWaveY(lx, time) + 1;
      ctx.fillStyle = stars > 0.5 ? '#214c3a' : '#3f8a4f';
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.34, 0, 0.25, Math.PI * 1.9);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
      if (i === 0) {
        ctx.fillStyle = '#f6c8d8';
        ctx.beginPath();
        ctx.arc(lx + 2, ly - 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Overhanging willow bough & drooping leafy fronds curving in from the left bank.
    ctx.strokeStyle = stars > 0.5 ? '#261d17' : '#4f3a29';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 128);
    ctx.quadraticCurveTo(44, 108, 108, 120);
    ctx.stroke();

    const fronds = [18, 42, 68, 92, 112];
    for (let i = 0; i < fronds.length; i += 1) {
      const bx = fronds[i];
      const topY = 115 + (i % 2) * 5;
      const len = 54 + (i % 3) * 18;
      const sway = Math.sin(time * 1.2 + i * 0.8) * 6;
      ctx.strokeStyle = stars > 0.5 ? 'rgba(34, 68, 52, 0.8)' : 'rgba(68, 122, 62, 0.82)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx, topY);
      ctx.quadraticCurveTo(bx + sway * 0.5, topY + len * 0.5, bx + sway, topY + len);
      ctx.stroke();

      ctx.fillStyle = stars > 0.5 ? 'rgba(42, 86, 64, 0.85)' : 'rgba(92, 156, 76, 0.88)';
      for (let k = 1; k <= 4; k += 1) {
        const t = k / 4.4;
        const lx = bx + sway * t + (k % 2 === 0 ? 4 : -4);
        const ly = topY + len * t;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 5.5, 2.2, k % 2 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawFacelessAngler(ctx, spot.feet.x, spot.feet.y, rodBend, rodPull);
  } else if (spot.id === 'point') {
    // Wind-bent mountain pine with layered evergreen boughs.
    ctx.strokeStyle = stars > 0.5 ? '#261e1a' : '#4e392b';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(44, 282);
    ctx.quadraticCurveTo(52, 224, 72, 182);
    ctx.stroke();

    const pineLayers = [
      [72, 168, 34, 24],
      [68, 186, 48, 26],
      [62, 206, 58, 28],
      [56, 228, 66, 28],
    ];
    for (let i = 0; i < pineLayers.length; i += 1) {
      const [cx, cy, hw, hh] = pineLayers[i];
      ctx.fillStyle = stars > 0.5
        ? (i % 2 === 0 ? '#18322e' : '#132826')
        : (i % 2 === 0 ? '#2f644d' : '#25523f');
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh * 0.55);
      ctx.quadraticCurveTo(cx + hw * 0.55, cy + hh * 0.15, cx + hw, cy + hh * 0.45);
      ctx.quadraticCurveTo(cx, cy + hh * 0.65, cx - hw * 0.9, cy + hh * 0.48);
      ctx.quadraticCurveTo(cx - hw * 0.45, cy + hh * 0.1, cx, cy - hh * 0.55);
      ctx.closePath();
      ctx.fill();
    }

    // Granite outcrop & submerged cliff shelf.
    const rockGrad = ctx.createLinearGradient(0, 278, 250, 430);
    rockGrad.addColorStop(0, stars > 0.5 ? '#353e4a' : '#6f7b88');
    rockGrad.addColorStop(0.5, stars > 0.5 ? '#242c36' : '#4f5a66');
    rockGrad.addColorStop(1, stars > 0.5 ? '#151b24' : '#313a45');
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.moveTo(0, 276);
    ctx.lineTo(132, 278);
    ctx.lineTo(222, 288);
    ctx.lineTo(240, 314);
    ctx.lineTo(258, WATER_Y + 34);
    ctx.lineTo(228, bedY(spot, 228) + 12);
    ctx.lineTo(0, bedY(spot, 0) + 40);
    ctx.closePath();
    ctx.fill();

    // Moss cap & stone lantern cairn.
    ctx.fillStyle = stars > 0.5 ? '#20382c' : '#48704a';
    ctx.beginPath();
    ctx.moveTo(0, 276);
    ctx.lineTo(136, 278);
    ctx.lineTo(192, 285);
    ctx.lineTo(0, 285);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = stars > 0.5 ? '#2c3440' : '#5b6572';
    ctx.beginPath();
    ctx.arc(134, 274, 12, Math.PI, 0);
    ctx.fill();
    drawLanternGlow(ctx, 134, 259, stars, time);

    drawFacelessAngler(ctx, spot.feet.x, spot.feet.y, rodBend, rodPull);
  } else {
    // Deep Hollow: Clinker-built wooden rowboat gently rocking on the open water!
    const boatX = spot.feet.x - 14;
    const bob = Math.sin(time * 2.1) * 2.4;
    const rock = Math.sin(time * 1.6) * 0.018;

    ctx.save();
    ctx.translate(boatX, WATER_Y + bob);
    ctx.rotate(rock);

    // Angler standing/braced inside the rowboat (drawn before hull gunwale so hull wraps feet!).
    drawFacelessAngler(ctx, 14, -10, rodBend, rodPull);

    // Boat hull with clinker plank lines.
    const hullGrad = ctx.createLinearGradient(0, -18, 0, 18);
    hullGrad.addColorStop(0, stars > 0.5 ? '#4c3626' : '#8d6240');
    hullGrad.addColorStop(1, stars > 0.5 ? '#281b12' : '#533722');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-94, -18);
    ctx.lineTo(96, -20);
    ctx.quadraticCurveTo(84, 14, 52, 16);
    ctx.lineTo(-56, 16);
    ctx.quadraticCurveTo(-82, 13, -94, -18);
    ctx.closePath();
    ctx.fill();

    // Gunwale trim & plank strakes.
    ctx.strokeStyle = stars > 0.5 ? '#694c36' : '#b5845a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-95, -18);
    ctx.lineTo(97, -20);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20, 12, 8, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-82, -6);
    ctx.lineTo(84, -7);
    ctx.moveTo(-70, 5);
    ctx.lineTo(72, 5);
    ctx.stroke();

    // Stowed wooden oar resting along the oarlock.
    ctx.strokeStyle = stars > 0.5 ? '#5c4430' : '#a97d52';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-58, -17);
    ctx.lineTo(36, -11);
    ctx.stroke();

    // Wrought-iron bow lantern post at the prow of the rowboat.
    ctx.strokeStyle = '#262322';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(88, -19);
    ctx.lineTo(96, -44);
    ctx.lineTo(106, -42);
    ctx.stroke();

    drawLanternGlow(ctx, 106, -33, Math.max(stars, 0.22), time);
    ctx.restore();
  }
}

