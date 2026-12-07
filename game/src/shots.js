// The screenshot scenes behind ?shot=start|play|end. Each one sets the real game
// to a fixed state — the same world, the same rules, the same renderer — so the
// frame is what the game really looks like at that moment, and the same seed
// always gives the same frame.
import { SCREEN_PLAY, SCREEN_WIN } from './world.js';
import { LINES } from './config.js';

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the adventure just begun, oven cold, drawer locked.
 * play: mid-game, oven lit and drawer open, recipe in hand.
 * end: the Moon Bun baked, the festival saved.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    state.screen = SCREEN_PLAY;
    state.ovenLit = true;
    state.drawerOpen = true;
    state.recipeFound = true;
    state.dialogue = { speaker: 'Pip', text: 'The oven is warm now. The recipe says: flour, starlight, and warmth.' };
    state.hover = 'bowl';
    world.burst(700, 420, 12, '#ffd27a');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    state.screen = SCREEN_WIN;
    state.ovenLit = true;
    state.drawerOpen = true;
    state.recipeFound = true;
    state.baked = true;
    state.dialogue = { speaker: 'Pip', text: LINES.win };
    world.burst(700, 420, 30, '#ffd27a');
    return { screen: SCREEN_WIN };
  }
  // start (and any other name): the opening scene.
  state.screen = SCREEN_PLAY;
  state.dialogue = { speaker: 'Pip', text: LINES.intro };
  state.hover = 'oven';
  return { screen: SCREEN_PLAY };
}
