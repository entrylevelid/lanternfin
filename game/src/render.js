// Master canvas renderer: fits the 1280 x 720 logical viewport cleanly inside any desktop window
// with devicePixelRatio sharpness, maps client mouse coordinates back into logical pixels, and
// composites sky, underwater cross-section, swimming school, angler, rod & line, surface waves,
// HUD and active modal overlays.

import { VIEW } from './config.js';
import { drawCastMeter, drawCatchCard, drawHud, drawTensionMeter } from './hudArt.js';
import { drawDayEndOverlay, drawLogOverlay, drawShopOverlay, drawTitleOverlay } from './overlays.js';
import { drawSkyAndShore } from './skyArt.js';
import {
  drawHookedAndLandingFish,
  drawRodAndLine,
  drawSchoolFish,
  drawSurfaceAndEffects,
} from './tackleArt.js';
import {
  drawSpotAndAngler,
  drawUnderwaterBackdrop,
} from './waterArt.js';

export const OVERLAY_NONE = 'none';
export const OVERLAY_TITLE = 'title';
export const OVERLAY_SHOP = 'shop';
export const OVERLAY_LOG = 'log';
export const OVERLAY_DAY_END = 'dayEnd';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let lastW = 0;
  let lastH = 0;
  let lastDpr = 0;

  function resizeIfNeeded() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = window.innerWidth || VIEW.width;
    const ch = window.innerHeight || VIEW.height;
    if (cw === lastW && ch === lastH && dpr === lastDpr) return;
    lastW = cw;
    lastH = ch;
    lastDpr = dpr;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    scale = Math.min(cw / VIEW.width, ch / VIEW.height);
    offsetX = (cw - VIEW.width * scale) * 0.5;
    offsetY = (ch - VIEW.height * scale) * 0.5;
  }

  function toLogical(clientX, clientY) {
    resizeIfNeeded();
    return {
      x: Math.max(0, Math.min(VIEW.width, (clientX - offsetX) / scale)),
      y: Math.max(0, Math.min(VIEW.height, (clientY - offsetY) / scale)),
    };
  }

  function draw(world, viewState) {
    resizeIfNeeded();
    const { overlay, pointer, muted, hasSave, shopNote } = viewState;
    const { state } = world;
    const spot = world.currentSpot();
    const ui = [];

    const dpr = lastDpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#070d17';
    ctx.fillRect(0, 0, lastW, lastH);

    ctx.save();
    // Apply letterbox viewport + subtle camera impact shake when a heavy fish lands or snaps.
    const shakeX = state.shake > 0 ? Math.sin(state.time * 67) * state.shake : 0;
    const shakeY = state.shake > 0 ? Math.cos(state.time * 53) * state.shake * 0.7 : 0;
    ctx.translate(offsetX + shakeX * scale, offsetY + shakeY * scale);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();

    // 1. Sky, stars, sun/moon, mountain ridges, far shore & mist.
    const skyInfo = drawSkyAndShore(ctx, state.session.minutes, state.time);

    // 2. Underwater cross-section, beams, weeds/rocks, sculpted lakebed & depth ticks.
    drawUnderwaterBackdrop(ctx, spot, skyInfo, state.time, state.session.floatDepth);

    // 3. Swimming fish school in the water column.
    drawSchoolFish(ctx, state);

    // 4. Spot architecture (dock / granite cliff / rowboat) & strictly faceless angler.
    drawSpotAndAngler(ctx, spot, skyInfo, state.time, state.rodBend, state.rodPull);

    // 5. Bending rod, fishing line, bobber float, baited hook, and hooked/landing fish at line's end.
    drawRodAndLine(ctx, world);
    drawHookedAndLandingFish(ctx, state);

    // 6. Water surface wave ribbon, ripples, bubbles, splash droplets & callout popups.
    drawSurfaceAndEffects(ctx, state.effects, skyInfo, state.time);

    // 7. Clean sky-only HUD or full modal overlay.
    if (overlay === OVERLAY_TITLE) {
      drawTitleOverlay(ctx, world, ui, pointer, hasSave);
    } else {
      const overlayOpen = overlay !== OVERLAY_NONE;
      drawHud(ctx, world, overlayOpen ? null : ui, overlayOpen ? null : pointer, muted);
      if (!overlayOpen) {
        drawCastMeter(ctx, world);
        drawTensionMeter(ctx, world);
        drawCatchCard(ctx, world, ui, pointer);
      } else if (overlay === OVERLAY_SHOP) {
        drawShopOverlay(ctx, world, ui, pointer, shopNote);
      } else if (overlay === OVERLAY_LOG) {
        drawLogOverlay(ctx, world, ui, pointer);
      } else if (overlay === OVERLAY_DAY_END) {
        drawDayEndOverlay(ctx, world, ui, pointer);
      }
    }

    ctx.restore();

    // Update mouse cursor when hovering any interactive button.
    const hoveringButton = pointer && ui.some(
      (b) => pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y && pointer.y <= b.y + b.h,
    );
    canvas.style.cursor = hoveringButton ? 'pointer' : 'default';

    return ui;
  }

  return { draw, toLogical };
}
