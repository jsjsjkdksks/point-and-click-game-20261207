// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between three screens: title, play and
// win. Clicking a hotspot uses the item in hand, or just looks when the paws
// are empty.
//
// ?seed=N fixes the ambience. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CLICK, EVENT_SUCCESS, EVENT_WIN, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world, audio);
  let screen = SCREEN_TITLE;
  let announcedScreen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.state.screen = SCREEN_PLAY;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Bake the Moon Bun before the first star fades.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
      return;
    }
    if (actions & ACTION_RESTART && screen === SCREEN_WIN) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) {
        audio.click();
        startGame();
      } else if (screen === SCREEN_WIN) {
        audio.click();
        startGame();
      } else if (screen === SCREEN_PLAY) {
        const focused = input.focused();
        if (focused) {
          const event = world.interact(focused);
          if (event & EVENT_WIN) audio.win();
          else if (event & EVENT_SUCCESS) audio.success();
          else if (event & EVENT_CLICK) audio.click();
        }
      }
    }
  }

  function step() {
    world.step();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    // The title screen's ambience still moves (stars twinkle, smoke drifts).
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    // Keep the renderer's screen in step with the world, and announce a change.
    screen = world.state.screen;
    if (screen !== announcedScreen) {
      if (screen === SCREEN_WIN) announce('You did it. The Moon Bun is ready!');
      announcedScreen = screen;
    }
    renderer.draw(world.state, screen);
  }

  announce('Pip\u2019s Midnight Bakery. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
