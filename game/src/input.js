// Keyboard and mouse (and touch) input, read once a frame. Keys are edge-triggered
// actions (jump, confirm, pause, mute); held keys are a live direction for ducking.
// Space / ArrowUp / W jump, ArrowDown / S duck, Enter or Space confirms on menus,
// P or Escape pauses, M mutes. A click or tap jumps during play and confirms on menus.

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'Space', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let queued = 0;
  const held = new Set();
  let pointerDown = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      held.add('jump');
      press(ACTION_JUMP | ACTION_CONFIRM);
    } else if (DUCK_KEYS.has(event.code)) {
      held.add('duck');
    } else if (CONFIRM_KEYS.has(event.code)) {
      press(ACTION_CONFIRM);
    } else if (PAUSE_KEYS.has(event.code)) {
      press(ACTION_PAUSE);
    } else if (MUTE_KEYS.has(event.code)) {
      press(ACTION_MUTE);
    } else {
      return;
    }
    event.preventDefault();
  }

  function onKeyUp(event) {
    if (JUMP_KEYS.has(event.code)) held.delete('jump');
    if (DUCK_KEYS.has(event.code)) held.delete('duck');
  }

  function onPointerDown(event) {
    event.preventDefault();
    pointerDown = true;
    press(ACTION_JUMP | ACTION_CONFIRM);
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Take this frame's queued actions, then clear them. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** True while the duck key is held or the pointer is down on the lower half. */
    ducking() {
      return held.has('duck');
    },
    isPointerDown() {
      return pointerDown;
    },
  };
}
