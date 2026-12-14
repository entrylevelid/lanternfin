// Boot, UI hit-testing, keyboard shortcuts, WebAudio dispatch, localStorage persistence and the
// fixed 1/60 s simulation loop.
//
// Query flags:
//   ?seed=N                      fixes the lake's random stream
//   ?shot=cover|fight|shop|night stages that deterministic gameplay scene and sets window.__shotReady

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { sellBasket } from './catchLog.js';
import { createSession } from './session.js';
import { useShelfItem } from './shop.js';
import { clearSave, loadSession, saveSession } from './save.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer,
  OVERLAY_DAY_END,
  OVERLAY_LOG,
  OVERLAY_NONE,
  OVERLAY_SHOP,
  OVERLAY_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const random = createRandom(seed);

function announce(message) {
  if (statusEl && statusEl.textContent !== message) {
    statusEl.textContent = message;
  }
}

function runShot(name) {
  const world = createWorld(random, createSession());
  const staged = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, {
      overlay: staged.overlay ?? OVERLAY_NONE,
      pointer: null,
      muted: false,
      hasSave: false,
      shopNote: staged.shopNote ?? '',
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const saved = loadSession();
  let hasSave = Boolean(saved);
  const world = createWorld(random, saved ?? createSession());
  const input = createInput(canvas, renderer.toLogical);
  const audio = createAudio();

  let overlay = OVERLAY_TITLE;
  let muted = false;
  let shopNote = '';
  let lastUi = [];
  let uiConsumedHold = false;
  let accumulator = 0;
  let lastNow = performance.now();

  function buttonAt(point) {
    if (!point) return null;
    for (let i = lastUi.length - 1; i >= 0; i -= 1) {
      const b = lastUi[i];
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  function openShop() {
    const phase = world.state.phase;
    if (phase === 'fighting' || phase === 'landing') {
      audio.deny();
      return;
    }
    if (phase === 'charging' || phase === 'waiting') world.cancelCast();
    if (phase === 'landed') world.dismissCatchCard();
    shopNote = 'Sell your basket or upgrade rods, lines, baits and the rowboat.';
    overlay = OVERLAY_SHOP;
    audio.click();
  }

  function openLog() {
    const phase = world.state.phase;
    if (phase === 'fighting' || phase === 'landing') {
      audio.deny();
      return;
    }
    if (phase === 'charging') world.cancelCast();
    overlay = OVERLAY_LOG;
    audio.click();
  }

  function finishDayNow() {
    const { session } = world.state;
    if (session.basket.length > 0) {
      sellBasket(session);
      audio.coin();
    }
    session.lifetime.days += 1;
    world.state.dayEnded = true;
    saveSession(session);
    hasSave = true;
    overlay = OVERLAY_DAY_END;
    audio.fanfare(false);
    announce(`Day ${session.day} complete.`);
  }

  function handleUiCommand(id) {
    const { session } = world.state;
    if (id === 'title:start' || id === 'title:continue') {
      overlay = OVERLAY_NONE;
      audio.click();
      announce(`Fishing at ${world.currentSpot().name}.`);
      return;
    }
    if (id === 'title:new' || id === 'day:restart') {
      clearSave();
      hasSave = false;
      world.replaceSession(createSession());
      overlay = OVERLAY_NONE;
      audio.click();
      announce('Started a fresh Day 1 on Hollow Lake.');
      return;
    }
    if (id === 'mute') {
      muted = audio.toggleMute();
      return;
    }
    if (id === 'open:shop') {
      openShop();
      return;
    }
    if (id === 'open:log') {
      openLog();
      return;
    }
    if (id === 'close:overlay') {
      world.adjustFloatDepth(0);
      overlay = OVERLAY_NONE;
      audio.click();
      return;
    }
    if (id === 'wait') {
      world.waitHours(90);
      return;
    }
    if (id === 'bait:next') {
      world.switchBait(1);
      return;
    }
    if (id === 'depth:cycle') {
      const spot = world.currentSpot();
      const line = world.currentLine();
      const maxM = Math.min(line.maxDepth, spot.maxDepth - 0.2);
      if (session.floatDepth + 0.35 > maxM) {
        session.floatDepth = 0.2;
      }
      world.adjustFloatDepth(2);
      return;
    }
    if (id === 'catch:keep') {
      world.dismissCatchCard();
      return;
    }
    if (id.startsWith('spot:')) {
      world.travelTo(id.slice(5));
      return;
    }
    if (id === 'shop:sell') {
      const earned = sellBasket(session);
      if (earned > 0) {
        shopNote = `Sold basket for +$${earned}! Wallet is now $${session.money}.`;
        saveSession(session);
        hasSave = true;
        audio.coin();
      } else {
        shopNote = 'Your basket is already empty.';
        audio.deny();
      }
      return;
    }
    if (id.startsWith('shelf:')) {
      const [, kind, itemId] = id.split(':');
      const res = useShelfItem(session, kind, itemId);
      shopNote = res.message;
      if (res.ok) {
        world.adjustFloatDepth(0);
        saveSession(session);
        hasSave = true;
        if (res.spent > 0) audio.coin();
        else audio.click();
      } else {
        audio.deny();
      }
      return;
    }
    if (id === 'day:finish') {
      finishDayNow();
      return;
    }
    if (id === 'day:next') {
      world.startNewDay();
      saveSession(world.state.session);
      hasSave = true;
      overlay = OVERLAY_NONE;
      audio.click();
      announce(`Day ${world.state.session.day} begins at dawn.`);
    }
  }

  function handleWorldEvents(worldEvents) {
    for (const ev of worldEvents) {
      if (ev.type === 'whoosh') audio.whoosh(ev.detail);
      else if (ev.type === 'plop') audio.plop();
      else if (ev.type === 'splash') audio.splash(ev.detail);
      else if (ev.type === 'nibble') audio.nibble();
      else if (ev.type === 'bite') audio.bite();
      else if (ev.type === 'hook') audio.hook();
      else if (ev.type === 'snap') audio.snap();
      else if (ev.type === 'fail') audio.fail();
      else if (ev.type === 'land') {
        audio.land(ev.detail.weightKg);
        audio.fanfare(ev.detail.record);
        announce(world.state.banner);
      } else if (ev.type === 'coin') audio.coin();
      else if (ev.type === 'click') audio.click();
      else if (ev.type === 'deny') audio.deny();
      else if (ev.type === 'dayEnd') {
        overlay = OVERLAY_DAY_END;
        audio.fanfare(false);
        announce('Midnight on Hollow Lake. Viewing the day ledger.');
      } else if (ev.type === 'save') {
        saveSession(world.state.session);
        hasSave = true;
      }
    }
  }

  function processKeyboard(keys) {
    if (keys.has('KeyM')) muted = audio.toggleMute();

    if (overlay === OVERLAY_TITLE) {
      if (hasSave && keys.has('KeyN')) handleUiCommand('title:new');
      else if (keys.has('Space') || keys.has('Enter')) {
        handleUiCommand(hasSave ? 'title:continue' : 'title:start');
        uiConsumedHold = true;
      }
      return;
    }

    if (overlay === OVERLAY_SHOP) {
      if (keys.has('Escape') || keys.has('KeyB')) handleUiCommand('close:overlay');
      else if (keys.has('KeyS')) handleUiCommand('shop:sell');
      return;
    }

    if (overlay === OVERLAY_LOG) {
      if (keys.has('Escape') || keys.has('KeyL') || keys.has('KeyJ') || keys.has('Tab')) {
        handleUiCommand('close:overlay');
      }
      return;
    }

    if (overlay === OVERLAY_DAY_END) {
      if (keys.has('KeyR')) handleUiCommand('day:restart');
      else if (keys.has('Space') || keys.has('Enter')) {
        handleUiCommand('day:next');
        uiConsumedHold = true;
      }
      return;
    }

    // OVERLAY_NONE (live fishing on the lake):
    if (keys.has('KeyB')) {
      openShop();
      return;
    }
    if (keys.has('KeyL') || keys.has('KeyJ') || keys.has('Tab')) {
      openLog();
      return;
    }
    if (keys.has('Digit1')) world.travelTo('dock');
    if (keys.has('Digit2')) world.travelTo('point');
    if (keys.has('Digit3')) world.travelTo('hollow');
    if (keys.has('KeyT')) world.waitHours(90);
    if (keys.has('KeyW') || keys.has('ArrowUp')) world.adjustFloatDepth(-1);
    if (keys.has('KeyS') || keys.has('ArrowDown')) world.adjustFloatDepth(1);
    if (keys.has('KeyQ') || keys.has('BracketLeft')) world.switchBait(-1);
    if (keys.has('KeyE') || keys.has('BracketRight')) world.switchBait(1);
    if (keys.has('Escape')) {
      if (world.state.phase === 'charging' || world.state.phase === 'waiting') {
        world.cancelCast();
      } else if (world.state.phase === 'landed') {
        world.dismissCatchCard();
      } else if (world.state.phase === 'idle') {
        openLog();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameDt = Math.min((now - lastNow) / 1000, MAX_FRAME);
    lastNow = now;
    accumulator += frameDt;

    const inp = input.takeFrame();
    if (inp.pressed || inp.keys.size > 0 || inp.right) {
      audio.unlock();
    }

    // 1. Hit-test mouse clicks against rendered buttons before passing input to the rod.
    if (inp.pressed && inp.pressAt && inp.pressAt.mouse) {
      const hit = buttonAt(inp.pressAt);
      if (hit) {
        handleUiCommand(hit.id);
        inp.pressed = false;
        uiConsumedHold = true;
      } else if (overlay === OVERLAY_TITLE) {
        handleUiCommand(hasSave ? 'title:continue' : 'title:start');
        inp.pressed = false;
        uiConsumedHold = true;
      }
    }

    processKeyboard(inp.keys);

    if (overlay === OVERLAY_NONE && inp.wheel !== 0) {
      world.adjustFloatDepth(inp.wheel > 0 ? 1 : -1);
    }

    if (uiConsumedHold) {
      if (!inp.held || inp.released) uiConsumedHold = false;
      inp.pressed = false;
      inp.held = false;
      inp.released = false;
    }

    // 2. Advance fixed-timestep world simulation.
    let pendingPressed = inp.pressed;
    let pendingReleased = inp.released;
    let pendingRight = inp.right;

    while (accumulator >= STEP) {
      if (overlay === OVERLAY_NONE) {
        const worldEvents = world.step(
          STEP,
          {
            pressed: pendingPressed,
            released: pendingReleased,
            held: inp.held,
            right: pendingRight,
          },
          true,
        );
        handleWorldEvents(worldEvents);
      } else if (overlay === OVERLAY_TITLE) {
        world.step(STEP, { pressed: false, released: false, held: false, right: false }, false);
      }
      pendingPressed = false;
      pendingReleased = false;
      pendingRight = false;
      accumulator -= STEP;
    }

    // 3. Continuous WebAudio ambience, reel ratchet & line strain hum.
    const fight = world.state.fight;
    audio.update(frameDt, {
      reeling: Boolean(overlay === OVERLAY_NONE && fight && fight.reeling),
      reelSpeed: world.currentRod().reel,
      drag: Boolean(overlay === OVERLAY_NONE && fight && !fight.reeling && fight.state === 'run'),
      tension: overlay === OVERLAY_NONE && fight ? fight.tension : 0,
      ambience: overlay === OVERLAY_NONE || overlay === OVERLAY_TITLE,
      period: world.state.periodId,
    });

    // 4. Draw frame & capture interactive hitboxes for the next frame.
    lastUi = renderer.draw(world, {
      overlay,
      pointer: inp.pointer,
      muted,
      hasSave,
      shopNote,
    });
  }

  announce('Lanternfin: A Day on Hollow Lake. Press Space or click to cast off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
