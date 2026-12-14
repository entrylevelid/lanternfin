// Surface ripples, splash droplets, rising underwater bubbles, fireflies/motes and floating
// status callouts. Pure visual juice driven by fixed-step updates so staged screenshots also
// capture lively water rings and spray.

import { VIEW, WATER_Y } from './config.js';

export function createEffects(random) {
  const ripples = [];
  const droplets = [];
  const bubbles = [];
  const popups = [];
  const motes = [];

  for (let i = 0; i < 28; i += 1) {
    motes.push({
      x: random.range(40, VIEW.width - 40),
      y: random.range(70, WATER_Y + 260),
      vx: random.range(-10, 10),
      vy: random.range(-6, 6),
      phase: random.range(0, Math.PI * 2),
      size: random.range(1.4, 3.2),
    });
  }

  function spawnRipple(x, strength = 1, count = 2) {
    for (let i = 0; i < count; i += 1) {
      ripples.push({
        x,
        y: WATER_Y,
        radius: 3 + i * 5,
        maxRadius: (26 + 34 * strength) * (1 + i * 0.35),
        age: -i * 0.11,
        life: 0.9 + 0.45 * strength + i * 0.15,
        alpha: Math.min(0.85, 0.4 + 0.25 * strength),
      });
    }
  }

  function spawnSplash(x, strength = 1, color = '#e9f6ff') {
    const count = Math.min(28, Math.round(7 + strength * 12));
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * random.range(0.16, 0.84);
      const speed = random.range(75, 220) * (0.55 + 0.55 * strength);
      droplets.push({
        x: x + random.range(-8, 8),
        y: WATER_Y - 1,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: random.range(1.8, 3.8) * Math.min(1.4, 0.75 + strength * 0.35),
        life: random.range(0.45, 0.85),
        age: 0,
        color,
      });
    }
    spawnRipple(x, strength, strength > 0.9 ? 3 : 2);
  }

  function spawnBubble(x, y, count = 1) {
    for (let i = 0; i < count; i += 1) {
      if (y <= WATER_Y + 6) continue;
      bubbles.push({
        x: x + random.range(-6, 6),
        y: y + random.range(-4, 4),
        vy: random.range(24, 48),
        wobble: random.range(0, Math.PI * 2),
        size: random.range(1.5, 3.6),
      });
    }
  }

  function spawnPopup(x, y, text, color = '#fff5d6', scale = 1) {
    popups.push({
      x,
      y,
      text,
      color,
      scale,
      age: 0,
      life: 1.45,
    });
  }

  function update(dt) {
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const r = ripples[i];
      r.age += dt;
      if (r.age >= r.life) {
        ripples.splice(i, 1);
      } else if (r.age > 0) {
        const t = r.age / r.life;
        r.radius = 4 + (r.maxRadius - 4) * (1 - (1 - t) * (1 - t));
      }
    }

    for (let i = droplets.length - 1; i >= 0; i -= 1) {
      const d = droplets[i];
      d.age += dt;
      d.vy += 430 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.age >= d.life || (d.vy > 0 && d.y > WATER_Y + 4)) {
        if (d.y >= WATER_Y && d.size > 2.8 && ripples.length < 24) {
          spawnRipple(d.x, 0.25, 1);
        }
        droplets.splice(i, 1);
      }
    }

    for (let i = bubbles.length - 1; i >= 0; i -= 1) {
      const b = bubbles[i];
      b.wobble += dt * 4.5;
      b.x += Math.sin(b.wobble) * 10 * dt;
      b.y -= b.vy * dt;
      if (b.y <= WATER_Y + 2) {
        if (ripples.length < 26 && random.chance(0.35)) spawnRipple(b.x, 0.18, 1);
        bubbles.splice(i, 1);
      }
    }

    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const p = popups[i];
      p.age += dt;
      p.y -= 26 * dt;
      if (p.age >= p.life) popups.splice(i, 1);
    }

    for (const m of motes) {
      m.phase += dt * 1.8;
      m.x += (m.vx + Math.sin(m.phase) * 6) * dt;
      m.y += (m.vy + Math.cos(m.phase * 0.8) * 4) * dt;
      if (m.x < 10) m.x = VIEW.width - 12;
      if (m.x > VIEW.width - 10) m.x = 12;
      if (m.y < 50) m.y = WATER_Y + 220;
      if (m.y > WATER_Y + 240) m.y = 60;
    }
  }

  function clear() {
    ripples.length = 0;
    droplets.length = 0;
    bubbles.length = 0;
    popups.length = 0;
  }

  return {
    ripples,
    droplets,
    bubbles,
    popups,
    motes,
    spawnRipple,
    spawnSplash,
    spawnBubble,
    spawnPopup,
    update,
    clear,
  };
}
