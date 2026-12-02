// Keyboard and mouse input. Arrows / WASD steer the lantern, the mouse steers it toward
// the pointer when no key is held. Enter starts, R restarts, P pauses, M mutes.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_RESTART = 'restart';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  ' ': ACTION_CONFIRM,
  r: ACTION_RESTART,
  R: ACTION_RESTART,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: null, y: null, activeAt: -Infinity, down: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      keys.add(event.key);
      pressed.add(event.key);
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.activeAt = performance.now();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.activeAt = performance.now();
    pointer.down = true;
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  function steer() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
    if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y += 1;
    return { x, y };
  }

  return {
    /** -1/0/1 per axis from the keys; the caller adds the mouse when this is (0, 0). */
    steer,
    pointer,
    /** Actions pressed since the last poll, each reported once. */
    pollActions() {
      const found = new Set();
      for (const key of pressed) {
        const action = KEY_ACTIONS[key];
        if (action) found.add(action);
      }
      if (pointer.down) {
        found.add(ACTION_CONFIRM);
        pointer.down = false;
      }
      pressed.clear();
      return found;
    },
  };
}
