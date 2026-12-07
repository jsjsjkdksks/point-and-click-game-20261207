// The game's rules and state, with no drawing and no browser in it: the flags, the
// inventory, the dialogue line and what each hotspot does. step() advances the
// ambience (twinkling stars, smoke, glow) one fixed step. Nothing here allocates
// after createWorld returns.
import { HOTSPOTS, LINES, STEP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

export const EVENT_NONE = 0;
export const EVENT_CLICK = 1;
export const EVENT_SUCCESS = 2;
export const EVENT_WIN = 4;

/** The inventory Pip carries from the start: a brass key and a candle. */
const START_ITEMS = [
  { id: 'key', name: 'Brass Key' },
  { id: 'candle', name: 'Candle' },
];

export function createWorld(random) {
  const state = {
    screen: SCREEN_TITLE,
    ovenLit: false,
    drawerOpen: false,
    recipeFound: false,
    baked: false,
    items: START_ITEMS.map((item) => ({ ...item })),
    selected: null,
    dialogue: { speaker: 'Pip', text: LINES.intro },
    hover: null,
    focus: null,
    muted: false,
    time: 0,
    stars: [],
    puffs: [],
    sparkles: [],
    shootingStar: { x: 0, y: 0, active: false, t: 0 },
  };

  // The night sky's stars, fixed by the seed so a screenshot always shows the same sky.
  for (let index = 0; index < 46; index += 1) {
    state.stars.push({
      x: 972 + random() * 232,
      y: 68 + random() * 220,
      r: 0.8 + random() * 1.6,
      phase: random() * Math.PI * 2,
      speed: 0.6 + random() * 1.8,
    });
  }
  // Chimney smoke puffs, rising on a loop.
  for (let index = 0; index < 5; index += 1) {
    state.puffs.push({ t: index / 5, x: 222, y: 118 });
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.ovenLit = false;
    state.drawerOpen = false;
    state.recipeFound = false;
    state.baked = false;
    state.items = START_ITEMS.map((item) => ({ ...item }));
    state.selected = null;
    state.dialogue = { speaker: 'Pip', text: LINES.intro };
    state.hover = null;
    state.focus = null;
    state.time = 0;
    state.sparkles = [];
    state.shootingStar = { x: 0, y: 0, active: false, t: 0 };
  }

  function say(text) {
    state.dialogue = { speaker: 'Pip', text };
  }

  function burst(x, y, count, color) {
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 24 + random() * 60;
      state.sparkles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 0.7 + random() * 0.5,
        age: 0,
        size: 2 + random() * 3,
        color,
      });
    }
  }

  /**
   * What happens when the player clicks a hotspot. `selected` is the inventory item
   * in hand (or null for a plain look). Returns an EVENT_* flag for sound.
   */
  function interact(id) {
    if (state.screen !== SCREEN_PLAY) return EVENT_NONE;
    const hot = HOTSPOTS[id];
    if (!hot) return EVENT_NONE;
    const used = state.selected;

    if (id === 'oven') {
      if (!state.ovenLit) {
        if (used === 'candle') {
          state.ovenLit = true;
          state.selected = null;
          say(LINES.ovenLit);
          burst(212, 470, 26, '#ffd27a');
          return EVENT_SUCCESS;
        }
        if (used === 'key') { say(LINES.ovenWrongKey); return EVENT_CLICK; }
        say(LINES.ovenCold);
        return EVENT_CLICK;
      }
      say(LINES.ovenWarm);
      return EVENT_CLICK;
    }

    if (id === 'drawer') {
      if (!state.drawerOpen) {
        if (used === 'key') {
          state.drawerOpen = true;
          state.recipeFound = true;
          state.selected = null;
          say(LINES.drawerOpen);
          burst(540, 560, 22, '#f2c94c');
          return EVENT_SUCCESS;
        }
        if (used === 'candle') { say(LINES.drawerWrongCandle); return EVENT_CLICK; }
        say(LINES.drawerLocked);
        return EVENT_CLICK;
      }
      say(LINES.drawerRead);
      return EVENT_CLICK;
    }

    if (id === 'window') {
      say(state.ovenLit ? LINES.windowLate : LINES.windowEarly);
      if (!state.shootingStar.active) {
        state.shootingStar = { x: 1000 + random() * 160, y: 80 + random() * 60, active: true, t: 0 };
      }
      return EVENT_CLICK;
    }

    if (id === 'bowl') {
      if (state.baked) return EVENT_NONE;
      if (!state.recipeFound) { say(LINES.bowlEmpty); return EVENT_CLICK; }
      if (!state.ovenLit) { say(LINES.bowlCold); return EVENT_CLICK; }
      state.baked = true;
      state.screen = SCREEN_WIN;
      say(LINES.win);
      burst(700, 420, 40, '#ffd27a');
      burst(700, 420, 24, '#fff6d8');
      return EVENT_WIN;
    }
    return EVENT_NONE;
  }

  function selectItem(id) {
    if (state.screen !== SCREEN_PLAY) return EVENT_NONE;
    if (state.selected === id) {
      state.selected = null;
      return EVENT_CLICK;
    }
    state.selected = id;
    return EVENT_CLICK;
  }

  function deselect() {
    if (state.selected !== null) {
      state.selected = null;
      return EVENT_CLICK;
    }
    return EVENT_NONE;
  }

  /** One fixed step of ambience: twinkle, smoke, sparkles, the shooting star. */
  function step() {
    state.time += STEP;
    for (const puff of state.puffs) {
      puff.t += STEP / 6;
      if (puff.t > 1) puff.t = 0;
    }
    for (let index = state.sparkles.length - 1; index >= 0; index -= 1) {
      const spark = state.sparkles[index];
      spark.age += STEP;
      spark.x += spark.vx * STEP;
      spark.y += spark.vy * STEP;
      spark.vy += 60 * STEP;
      if (spark.age >= spark.life) state.sparkles.splice(index, 1);
    }
    if (state.shootingStar.active) {
      state.shootingStar.t += STEP;
      state.shootingStar.x += 260 * STEP;
      state.shootingStar.y += 110 * STEP;
      if (state.shootingStar.t > 0.9) state.shootingStar.active = false;
    }
  }

  reset();
  return { state, reset, interact, selectItem, deselect, say, step, burst };
}
