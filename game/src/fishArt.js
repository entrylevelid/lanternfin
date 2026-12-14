// Procedural 2D canvas illustration for all nine Hollow Lake fish species.
// Each species has its own anatomical silhouette (perch, slim dace, disc bream, salmonid trout,
// ambush pike, heavy carp, whiskered catfish, bioluminescent lanternfin, scute-armoured sturgeon),
// fin layout, markings and animated tail beat.
//
// Drawn centred at (0, 0) facing +X (nose at +0.5 * L, tail tip near -0.55 * L) before transform.

function bodyProfile(shape) {
  switch (shape) {
    case 'disc':
      return { noseX: 0.48, tailX: -0.38, topPeakX: 0.04, topH: 0.54, botH: 0.5, peduncle: 0.13 };
    case 'perch':
      return { noseX: 0.48, tailX: -0.38, topPeakX: 0.08, topH: 0.36, botH: 0.28, peduncle: 0.09 };
    case 'slim':
      return { noseX: 0.49, tailX: -0.39, topPeakX: 0.05, topH: 0.21, botH: 0.2, peduncle: 0.065 };
    case 'trout':
      return { noseX: 0.49, tailX: -0.38, topPeakX: 0.05, topH: 0.26, botH: 0.25, peduncle: 0.09 };
    case 'pike':
      return { noseX: 0.52, tailX: -0.4, topPeakX: -0.04, topH: 0.17, botH: 0.16, peduncle: 0.07 };
    case 'carp':
      return { noseX: 0.47, tailX: -0.37, topPeakX: 0.06, topH: 0.39, botH: 0.32, peduncle: 0.11 };
    case 'catfish':
      return { noseX: 0.48, tailX: -0.4, topPeakX: 0.16, topH: 0.21, botH: 0.19, peduncle: 0.085 };
    case 'lantern':
      return { noseX: 0.45, tailX: -0.36, topPeakX: 0.08, topH: 0.42, botH: 0.38, peduncle: 0.11 };
    case 'sturgeon':
      return { noseX: 0.54, tailX: -0.41, topPeakX: 0.1, topH: 0.17, botH: 0.12, peduncle: 0.055 };
    default:
      return { noseX: 0.48, tailX: -0.38, topPeakX: 0.05, topH: 0.28, botH: 0.26, peduncle: 0.09 };
  }
}

function traceBody(ctx, L, p, wag) {
  const noseX = p.noseX * L;
  const tailX = p.tailX * L;
  const peakX = p.topPeakX * L;
  const topY = -p.topH * L * 0.58;
  const botY = p.botH * L * 0.58;
  const ped = p.peduncle * L * 0.55;
  const tailWag = wag * L * 0.045;

  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(noseX * 0.72, topY * 0.82, peakX + L * 0.12, topY, peakX, topY);
  ctx.bezierCurveTo(peakX - L * 0.18, topY * 0.96, tailX + L * 0.1, -ped + tailWag * 0.6, tailX, -ped + tailWag);
  ctx.lineTo(tailX, ped + tailWag);
  ctx.bezierCurveTo(tailX + L * 0.1, ped + tailWag * 0.6, peakX - L * 0.16, botY * 0.95, peakX, botY);
  ctx.bezierCurveTo(peakX + L * 0.14, botY, noseX * 0.75, botY * 0.72, noseX, 0);
  ctx.closePath();
}

function drawTail(ctx, L, p, art, wag, mystery = false) {
  const tx = p.tailX * L;
  const ped = p.peduncle * L * 0.52;
  const sway = wag * L * 0.08;
  const span = (p.topH + p.botH) * L * 0.34;
  ctx.fillStyle = mystery ? '#172b3d' : art.fin;
  ctx.beginPath();
  ctx.moveTo(tx + 2, -ped + sway * 0.55);

  if (art.tail === 'shark') {
    // Heterocercal sturgeon tail: long swept upper lobe, shorter lower lobe.
    ctx.quadraticCurveTo(tx - L * 0.12, -span * 1.15 + sway, tx - L * 0.22, -span * 1.35 + sway * 1.2);
    ctx.quadraticCurveTo(tx - L * 0.13, -span * 0.2 + sway, tx - L * 0.08, sway * 0.9);
    ctx.quadraticCurveTo(tx - L * 0.12, span * 0.55 + sway, tx - L * 0.15, span * 0.85 + sway * 1.1);
    ctx.quadraticCurveTo(tx - L * 0.06, span * 0.5 + sway * 0.7, tx + 2, ped + sway * 0.55);
  } else if (art.tail === 'round' || art.tail === 'fan') {
    const reach = art.tail === 'fan' ? 0.22 : 0.16;
    const flare = art.tail === 'fan' ? 1.25 : 0.95;
    ctx.bezierCurveTo(
      tx - L * reach, -span * flare + sway,
      tx - L * reach, span * flare + sway,
      tx + 2, ped + sway * 0.55,
    );
  } else if (art.tail === 'square') {
    ctx.lineTo(tx - L * 0.16, -span * 0.92 + sway);
    ctx.quadraticCurveTo(tx - L * 0.14, sway, tx - L * 0.16, span * 0.92 + sway);
    ctx.lineTo(tx + 2, ped + sway * 0.55);
  } else {
    const notch = art.tail === 'deepfork' ? -0.065 : -0.095;
    ctx.lineTo(tx - L * 0.18, -span * 1.05 + sway);
    ctx.quadraticCurveTo(tx + L * notch, sway * 0.85, tx - L * 0.18, span * 1.05 + sway);
    ctx.lineTo(tx + 2, ped + sway * 0.55);
  }
  ctx.closePath();
  ctx.fill();

  if (art.pattern === 'glow') {
    ctx.strokeStyle = 'rgba(127, 243, 255, 0.55)';
    ctx.lineWidth = Math.max(1, L * 0.012);
    ctx.stroke();
  }
}

function drawFins(ctx, L, p, art, wag, mystery = false) {
  const topY = -p.topH * L * 0.55;
  const botY = p.botH * L * 0.55;
  const softColor = mystery ? '#1b3145' : art.finSoft;
  const finColor = mystery ? '#172b3d' : art.fin;

  // Dorsal fin(s).
  ctx.fillStyle = softColor;
  if (art.dorsal === 'spiny') {
    // Two-part perch dorsal: spiny front crest + soft rear fin.
    ctx.beginPath();
    ctx.moveTo(L * 0.17, topY * 0.86);
    for (let i = 0; i < 5; i += 1) {
      const sx = L * (0.14 - i * 0.045);
      ctx.lineTo(sx + L * 0.015, topY - L * (0.11 - i * 0.01));
      ctx.lineTo(sx - L * 0.012, topY * 0.94);
    }
    ctx.closePath();
    ctx.fill();
    // Dark perch spine blotch.
    ctx.fillStyle = 'rgba(22, 30, 14, 0.55)';
    ctx.beginPath();
    ctx.arc(L * 0.01, topY - L * 0.045, L * 0.025, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = softColor;
    ctx.beginPath();
    ctx.moveTo(-L * 0.06, topY * 0.9);
    ctx.quadraticCurveTo(-L * 0.14, topY - L * 0.09, -L * 0.24, topY * 0.55);
    ctx.closePath();
    ctx.fill();
  } else if (art.dorsal === 'long') {
    ctx.beginPath();
    ctx.moveTo(L * 0.16, topY * 0.88);
    ctx.bezierCurveTo(L * 0.08, topY - L * 0.13, -L * 0.14, topY - L * 0.11, -L * 0.26, topY * 0.52);
    ctx.closePath();
    ctx.fill();
  } else if (art.dorsal === 'rear') {
    // Pike & sturgeon: dorsal set well back toward the tail.
    ctx.beginPath();
    ctx.moveTo(-L * 0.1, topY * 0.72);
    ctx.quadraticCurveTo(-L * 0.2, topY - L * 0.1, -L * 0.29, topY * 0.42);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(L * 0.1, topY * 0.94);
    ctx.quadraticCurveTo(0, topY - L * 0.12, -L * 0.13, topY * 0.82);
    ctx.closePath();
    ctx.fill();
  }

  // Adipose fin (trout & catfish).
  if (art.adipose) {
    ctx.fillStyle = softColor;
    ctx.beginPath();
    ctx.moveTo(-L * 0.22, topY * 0.62);
    ctx.quadraticCurveTo(-L * 0.26, topY * 0.62 - L * 0.045, -L * 0.3, topY * 0.45);
    ctx.closePath();
    ctx.fill();
  }

  // Anal & pelvic fins.
  ctx.fillStyle = finColor;
  ctx.beginPath();
  ctx.moveTo(-L * 0.1, botY * 0.82);
  ctx.quadraticCurveTo(-L * 0.18, botY + L * 0.09, -L * 0.27, botY * 0.48);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(L * 0.06, botY * 0.92);
  ctx.quadraticCurveTo(0, botY + L * 0.1, -L * 0.06, botY * 0.86);
  ctx.closePath();
  ctx.fill();
}

function drawMarkings(ctx, L, p, art) {
  const topY = -p.topH * L * 0.58;
  const botY = p.botH * L * 0.58;

  if (art.band) {
    // Rainbow / ember crimson lateral band.
    ctx.strokeStyle = art.band;
    ctx.lineWidth = L * 0.055;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(L * 0.26, 0);
    ctx.quadraticCurveTo(0, -L * 0.012, -L * 0.33, 0);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (art.pattern === 'bars') {
    // Reed Perch vertical olive bars.
    ctx.fillStyle = art.mark;
    ctx.globalAlpha = 0.55;
    const xs = [0.2, 0.11, 0.02, -0.07, -0.16, -0.25];
    xs.forEach((fx, idx) => {
      const x = fx * L;
      const w = L * (idx % 2 === 0 ? 0.036 : 0.026);
      const h = (botY - topY) * (0.68 - idx * 0.05);
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, topY * 0.95);
      ctx.lineTo(x + w * 0.5, topY * 0.95);
      ctx.lineTo(x, topY * 0.95 + h);
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  } else if (art.pattern === 'stripe') {
    ctx.strokeStyle = art.mark;
    ctx.lineWidth = Math.max(1.2, L * 0.028);
    ctx.beginPath();
    ctx.moveTo(L * 0.3, -L * 0.01);
    ctx.lineTo(-L * 0.35, 0);
    ctx.stroke();
  } else if (art.pattern === 'earspot') {
    // Sky Bream opercular dark ear-spot with bright rim.
    ctx.fillStyle = '#cbe7ff';
    ctx.beginPath();
    ctx.ellipse(L * 0.22, -L * 0.01, L * 0.038, L * 0.048, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = art.mark;
    ctx.beginPath();
    ctx.ellipse(L * 0.215, -L * 0.01, L * 0.028, L * 0.038, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (art.pattern === 'ember') {
    const spots = [
      [0.2, -0.05], [0.13, -0.08], [0.06, -0.04], [-0.02, -0.09], [-0.1, -0.05],
      [-0.18, -0.07], [-0.25, -0.03], [0.16, 0.02], [0.03, 0.03], [-0.08, 0.02], [-0.2, 0.02],
    ];
    for (let i = 0; i < spots.length; i += 1) {
      const [fx, fy] = spots[i];
      ctx.fillStyle = i % 2 === 0 ? art.mark : '#2b2e1d';
      ctx.beginPath();
      ctx.arc(fx * L, fy * L, Math.max(1.1, L * 0.015), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art.pattern === 'glass') {
    // Glass Pike pale oval chain spots & subtle ribs.
    ctx.fillStyle = art.mark;
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 8; i += 1) {
      const fx = 0.24 - i * 0.075;
      const fy = (i % 2 === 0 ? -0.025 : 0.02);
      ctx.beginPath();
      ctx.ellipse(fx * L, fy * L, L * 0.022, L * 0.01, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (art.pattern === 'scales') {
    // Moon Carp large crescent scales.
    ctx.strokeStyle = art.mark;
    ctx.lineWidth = Math.max(0.9, L * 0.012);
    ctx.globalAlpha = 0.55;
    for (let row = -1; row <= 1; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        const cx = (0.2 - col * 0.08 + (row === 0 ? -0.03 : 0)) * L;
        const cy = row * L * 0.065;
        ctx.beginPath();
        ctx.arc(cx, cy, L * 0.036, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (art.pattern === 'mottle') {
    ctx.fillStyle = art.mark;
    ctx.globalAlpha = 0.35;
    const blobs = [[0.16, -0.04, 0.05], [0.02, -0.05, 0.06], [-0.13, -0.03, 0.055], [-0.26, -0.02, 0.04]];
    for (const [fx, fy, fr] of blobs) {
      ctx.beginPath();
      ctx.ellipse(fx * L, fy * L, fr * L, fr * L * 0.55, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (art.pattern === 'glow') {
    // Lanternfin glowing cyan photophore row.
    ctx.fillStyle = art.mark;
    for (let i = 0; i < 6; i += 1) {
      const px = (0.2 - i * 0.082) * L;
      const py = (0.08 - Math.abs(i - 2.5) * 0.01) * L;
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.arc(px, py, L * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.2, L * 0.013), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (art.pattern === 'scutes') {
    // Ghost Sturgeon diamond bony scutes along flank & dorsal ridge.
    ctx.fillStyle = '#f2f1ea';
    ctx.strokeStyle = art.mark;
    ctx.lineWidth = Math.max(0.8, L * 0.008);
    for (let i = 0; i < 7; i += 1) {
      const sx = (0.22 - i * 0.082) * L;
      const r = L * (0.026 - i * 0.0015);
      ctx.beginPath();
      ctx.moveTo(sx + r, 0);
      ctx.lineTo(sx, -r * 0.65);
      ctx.lineTo(sx - r, 0);
      ctx.lineTo(sx, r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawHeadDetails(ctx, L, p, art, wag) {
  const noseX = p.noseX * L;

  // Gill cover (operculum) arc.
  ctx.strokeStyle = 'rgba(15, 22, 32, 0.36)';
  ctx.lineWidth = Math.max(1, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.24, 0, L * (p.topH * 0.42), -0.85, 0.85);
  ctx.stroke();

  // Pectoral fin behind gill.
  ctx.fillStyle = art.fin;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.moveTo(L * 0.21, L * 0.04);
  ctx.quadraticCurveTo(L * 0.1, L * (0.14 + wag * 0.02), L * 0.08, L * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Mouth line.
  ctx.strokeStyle = 'rgba(18, 22, 28, 0.55)';
  ctx.lineWidth = Math.max(1, L * 0.013);
  ctx.beginPath();
  if (art.shape === 'sturgeon') {
    ctx.moveTo(noseX - L * 0.09, L * 0.032);
    ctx.lineTo(noseX - L * 0.14, L * 0.036);
  } else {
    ctx.moveTo(noseX - L * 0.005, L * 0.01);
    ctx.lineTo(noseX - L * (art.shape === 'pike' ? 0.11 : 0.055), L * 0.022);
  }
  ctx.stroke();

  // Fish eye (animal anatomy: bright iris ring + dark pupil + tiny specular catchlight).
  const eyeX = noseX - L * (art.shape === 'pike' || art.shape === 'sturgeon' ? 0.15 : 0.11);
  const eyeY = -L * (p.topH * 0.18);
  const eyeR = Math.max(1.8, L * (art.pattern === 'glow' ? 0.036 : 0.026));
  ctx.fillStyle = art.pattern === 'glow' ? '#9ef8ff' : '#e8d59a';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#11161f';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.12, eyeY, eyeR * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.28, eyeY - eyeR * 0.26, eyeR * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Barbels / whiskers (carp, catfish, sturgeon).
  if (art.barbels) {
    ctx.strokeStyle = art.back;
    ctx.lineWidth = Math.max(1, L * 0.013);
    ctx.lineCap = 'round';
    if (art.barbels === 'long') {
      ctx.beginPath();
      ctx.moveTo(noseX - L * 0.02, L * 0.01);
      ctx.quadraticCurveTo(noseX + L * 0.05, L * 0.09, noseX - L * 0.06, L * (0.15 + wag * 0.02));
      ctx.moveTo(noseX - L * 0.03, -L * 0.01);
      ctx.quadraticCurveTo(noseX + L * 0.07, -L * 0.06, noseX - L * 0.02, -L * 0.11);
      ctx.stroke();
    } else if (art.barbels === 'short') {
      ctx.beginPath();
      ctx.moveTo(noseX - L * 0.02, L * 0.02);
      ctx.lineTo(noseX - L * 0.045, L * 0.065);
      ctx.stroke();
    } else if (art.barbels === 'under') {
      ctx.beginPath();
      ctx.moveTo(noseX - L * 0.06, L * 0.02);
      ctx.lineTo(noseX - L * 0.07, L * 0.065);
      ctx.moveTo(noseX - L * 0.085, L * 0.024);
      ctx.lineTo(noseX - L * 0.095, L * 0.068);
      ctx.stroke();
    }
  }

  // Lanternfin glowing head esca lure.
  if (art.lure) {
    const tipX = noseX + L * 0.06;
    const tipY = -L * (0.2 + wag * 0.02);
    ctx.strokeStyle = '#6fe7ff';
    ctx.lineWidth = Math.max(1.1, L * 0.014);
    ctx.beginPath();
    ctx.moveTo(L * 0.24, -p.topH * L * 0.45);
    ctx.quadraticCurveTo(noseX + L * 0.02, -L * 0.3, tipX, tipY);
    ctx.stroke();

    const glow = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, L * 0.16);
    glow.addColorStop(0, 'rgba(190, 255, 255, 0.95)');
    glow.addColorStop(0.35, 'rgba(100, 240, 255, 0.55)');
    glow.addColorStop(1, 'rgba(100, 240, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tipX, tipY, L * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eaffff';
    ctx.beginPath();
    ctx.arc(tipX, tipY, Math.max(2, L * 0.028), 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw one fish of `species` at `(x, y)` with body length `lengthPx`.
 * `options`: { dir (+1 right / -1 left), angle (radians), phase (tail cycle), alpha, silhouette }.
 */
export function drawFish(ctx, species, x, y, lengthPx, options = {}) {
  const {
    dir = 1,
    angle = 0,
    phase = 0,
    alpha = 1,
    silhouette = 0,
  } = options;

  const art = species.art;
  const p = bodyProfile(art.shape);
  const L = lengthPx;
  const wag = Math.sin(phase);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha * (art.translucent ? 0.9 : 1);

  // Ambient glow behind Lanternfin in dark water.
  if (art.lure && silhouette < 0.7) {
    const aura = ctx.createRadialGradient(0, 0, L * 0.06, 0, 0, L * 0.62);
    aura.addColorStop(0, 'rgba(115, 232, 255, 0.25)');
    aura.addColorStop(1, 'rgba(115, 232, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }

  const mystery = silhouette >= 0.85;
  drawTail(ctx, L, p, art, wag, mystery);
  drawFins(ctx, L, p, art, wag, mystery);

  // Shaded body gradient from dorsal back -> lateral side -> bright belly.
  const topY = -p.topH * L * 0.58;
  const botY = p.botH * L * 0.58;
  const grad = ctx.createLinearGradient(0, topY, 0, botY);
  grad.addColorStop(0, art.back);
  grad.addColorStop(0.48, art.side);
  grad.addColorStop(1, art.belly);

  traceBody(ctx, L, p, wag);
  ctx.fillStyle = grad;
  ctx.fill();

  if (silhouette < 0.85) {
    ctx.save();
    traceBody(ctx, L, p, wag);
    ctx.clip();
    drawMarkings(ctx, L, p, art);
    ctx.restore();
    drawHeadDetails(ctx, L, p, art, wag);
  }

  // Crisp subtle outline + underwater depth tint when deep/distant.
  traceBody(ctx, L, p, wag);
  ctx.strokeStyle = 'rgba(12, 20, 30, 0.35)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.stroke();

  if (silhouette > 0) {
    traceBody(ctx, L, p, wag);
    ctx.fillStyle = `rgba(11, 32, 48, ${silhouette.toFixed(3)})`;
    ctx.fill();
  }

  ctx.restore();
}
