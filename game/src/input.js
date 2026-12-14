// Keyboard and mouse, read as one frame's worth of presses, releases, clicks and held state.
// The "action" (left mouse or Space) charges and releases casts, strikes and reels.

const BLOCKED = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(canvas, toLogical) {
  const pointer = { x: 640, y: 360 };
  let mouseHeld = false;
  let spaceHeld = false;
  let actionPressed = false;
  let actionReleased = false;
  let actionPressAt = null;
  let rightPressed = false;
  let wheel = 0;
  const keys = new Set();

  function movePointer(event) {
    const point = toLogical(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
  }

  canvas.addEventListener('mousemove', movePointer);
  canvas.addEventListener('mousedown', (event) => {
    movePointer(event);
    if (event.button === 0) {
      if (!mouseHeld && !spaceHeld) {
        actionPressed = true;
        actionPressAt = { x: pointer.x, y: pointer.y, mouse: true };
      }
      mouseHeld = true;
    } else if (event.button === 2) {
      rightPressed = true;
    }
    event.preventDefault();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0 && mouseHeld) {
      mouseHeld = false;
      if (!spaceHeld) actionReleased = true;
    }
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    wheel += Math.sign(event.deltaY);
    event.preventDefault();
  }, { passive: false });
  window.addEventListener('keydown', (event) => {
    if (BLOCKED.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      if (!mouseHeld && !spaceHeld) {
        actionPressed = true;
        actionPressAt = null;
      }
      spaceHeld = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' && spaceHeld) {
      spaceHeld = false;
      if (!mouseHeld) actionReleased = true;
    }
  });
  window.addEventListener('blur', () => {
    if (mouseHeld || spaceHeld) actionReleased = true;
    mouseHeld = false;
    spaceHeld = false;
  });

  return {
    pointer,
    /** Everything that happened since the last call, plus what is held now. */
    takeFrame() {
      const frame = {
        held: mouseHeld || spaceHeld,
        pressed: actionPressed,
        released: actionReleased,
        /** Where the mouse went down for this press (null for Space). */
        pressAt: actionPressAt,
        right: rightPressed,
        wheel,
        keys: new Set(keys),
        pointer: { x: pointer.x, y: pointer.y },
      };
      actionPressed = false;
      actionReleased = false;
      actionPressAt = null;
      rightPressed = false;
      wheel = 0;
      keys.clear();
      return frame;
    },
  };
}
