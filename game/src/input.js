// Keyboard and pointer input. Clicks land on hotspots, inventory slots or the
// mute button; the keyboard does the same work (Tab / arrows to peek around,
// Enter to use, 1 / 2 to pick an item, Esc to put it away). One-shot presses are
// queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice.
import { BAR, FIELD, HOTSPOTS, INVENTORY } from './config.js';
import { EVENT_CLICK, EVENT_SUCCESS, EVENT_WIN } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

const HOTSPOT_IDS = Object.keys(HOTSPOTS);

/** Convert a client point to scene coordinates. */
export function toScene(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

function hotspotAt(x, y) {
  for (const id of HOTSPOT_IDS) {
    const hot = HOTSPOTS[id];
    if (x >= hot.x && x <= hot.x + hot.w && y >= hot.y && y <= hot.y + hot.h) return id;
  }
  return null;
}

function inventoryAt(x, y) {
  for (let index = 0; index < 2; index += 1) {
    const sx = INVENTORY.x + index * (INVENTORY.slotSize + INVENTORY.gap);
    if (x >= sx && x <= sx + INVENTORY.slotSize && y >= INVENTORY.y && y <= INVENTORY.y + INVENTORY.slotSize) return index;
  }
  return -1;
}

function muteAt(x, y) {
  return x >= 1204 && x <= 1248 && y >= BAR.top + 8 && y <= BAR.top + 44;
}

export function createInput(canvas, world, audio) {
  let actions = 0;
  let focusIndex = -1;

  function cycleFocus(step) {
    focusIndex = (focusIndex + step + HOTSPOT_IDS.length) % HOTSPOT_IDS.length;
    world.state.focus = HOTSPOT_IDS[focusIndex];
  }

  window.addEventListener('keydown', (event) => {
    const state = world.state;
    if (event.code === 'Tab' || event.code === 'ArrowRight' || event.code === 'ArrowDown') {
      cycleFocus(1);
      event.preventDefault();
      return;
    }
    if (event.code === 'ArrowLeft' || event.code === 'ArrowUp') {
      cycleFocus(-1);
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (event.code === 'Digit1') { world.selectItem('key'); return; }
    if (event.code === 'Digit2') { world.selectItem('candle'); return; }
    if (event.code === 'Escape') { world.deselect(); return; }
    if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
      return;
    }
    if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toScene(canvas, event.clientX, event.clientY);
    world.state.hover = hotspotAt(point.x, point.y);
    canvas.style.cursor = world.state.hover !== null ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    world.state.hover = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toScene(canvas, event.clientX, event.clientY);
    const state = world.state;
    if (muteAt(point.x, point.y)) {
      actions |= ACTION_MUTE;
      return;
    }
    // On the title and win screens, any click begins (or begins again).
    if (state.screen === 'title' || state.screen === 'win') {
      actions |= ACTION_CONFIRM;
      return;
    }
    if (point.y >= BAR.top) {
      const slot = inventoryAt(point.x, point.y);
      if (slot >= 0 && state.items[slot]) {
        world.selectItem(state.items[slot].id);
        audio.click();
      }
      return;
    }
    const hot = hotspotAt(point.x, point.y);
    if (hot !== null) {
      state.focus = hot;
      focusIndex = HOTSPOT_IDS.indexOf(hot);
      if (state.screen === 'play') {
        const event = world.interact(hot);
        if (event & EVENT_WIN) audio.win();
        else if (event & EVENT_SUCCESS) audio.success();
        else if (event & EVENT_CLICK) audio.click();
      } else actions |= ACTION_CONFIRM;
      return;
    }
    if (world.deselect() !== 0) audio.click();
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The hotspot the keyboard is peeking at, or null. */
    focused() {
      return world.state.focus;
    },
  };
}
