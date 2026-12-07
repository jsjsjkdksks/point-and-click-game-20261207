// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 scene is scaled to fit the window and centred, the margin filled with
// the backdrop colour. Every picture in the game is drawn here with canvas paths —
// no image files, no network. Text that holds a number is rebuilt only when the
// number changes, so a frame allocates nothing.
import { BAR, FIELD, FONT, FONT_DISPLAY, HOTSPOTS, INVENTORY, PALETTE } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';

const TWO_PI = Math.PI * 2;

/** Rounded-rectangle path. */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A four-point sparkle star. */
function sparkle(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

/** Wrap text to lines that fit `maxWidth`. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width <= maxWidth || line === '') line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, display) {
    const key = `${size}|${display ? 'd' : 'u'}`;
    if (!fonts.has(key)) fonts.set(key, `${display ? 'bold ' : ''}${size}px ${display ? FONT_DISPLAY : FONT}`);
    return fonts.get(key);
  }
  function text(value, x, y, size, color, align, display) {
    context.font = font(size, display);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  // ---------- the room ----------

  function drawWall() {
    const grad = context.createLinearGradient(0, 0, 0, 540);
    grad.addColorStop(0, PALETTE.wallTop);
    grad.addColorStop(1, PALETTE.wallBottom);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, 540);
    // Faint vertical stripes, like old plaster.
    context.fillStyle = 'rgba(160, 110, 50, 0.05)';
    for (let x = 40; x < FIELD.width; x += 80) context.fillRect(x, 0, 26, 540);
    // Wainscot: wood panels along the bottom of the wall.
    context.fillStyle = PALETTE.wainscot;
    context.fillRect(0, 430, FIELD.width, 110);
    context.fillStyle = PALETTE.wainscotDark;
    context.fillRect(0, 430, FIELD.width, 6);
    context.fillRect(0, 534, FIELD.width, 6);
    for (let x = 60; x < FIELD.width; x += 120) {
      context.fillRect(x, 442, 4, 86);
      context.strokeStyle = 'rgba(90, 58, 34, 0.5)';
      context.lineWidth = 2;
      context.strokeRect(x + 8, 444, 104, 82);
    }
  }

  function drawFloor(state) {
    context.fillStyle = PALETTE.floor;
    context.fillRect(0, 540, FIELD.width, 92);
    context.fillStyle = PALETTE.floorDark;
    for (let y = 566; y < 632; y += 24) context.fillRect(0, y, FIELD.width, 3);
    context.fillStyle = 'rgba(255, 220, 160, 0.08)';
    for (let x = 90; x < FIELD.width; x += 180) context.fillRect(x, 540, 3, 92);
    // Warm light spilling from a lit oven.
    if (state.ovenLit) {
      const glow = context.createRadialGradient(212, 600, 10, 212, 600, 260);
      glow.addColorStop(0, 'rgba(255, 157, 60, 0.45)');
      glow.addColorStop(1, 'rgba(255, 157, 60, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 540, 480, 92);
    }
  }

  function drawBunting() {
    const colors = ['#d95f4b', '#f2c94c', '#5d8a4a', '#5a7ec2', '#b06aa8'];
    context.strokeStyle = '#6f4525';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(48, 26);
    context.quadraticCurveTo(640, 66, 1232, 26);
    context.stroke();
    for (let index = 0; index < 13; index += 1) {
      const t = index / 12;
      const x = 48 + t * 1184;
      const y = 26 + Math.sin(t * Math.PI) * 20;
      context.fillStyle = colors[index % colors.length];
      context.beginPath();
      context.moveTo(x - 16, y + 2);
      context.lineTo(x + 16, y + 2);
      context.lineTo(x, y + 30);
      context.closePath();
      context.fill();
    }
  }

  function drawLamp(state) {
    // A soft pool of lamplight over the counter.
    const glow = context.createRadialGradient(640, 150, 8, 640, 150, 240);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.30)');
    glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
    context.fillStyle = glow;
    context.fillRect(380, 0, 520, 420);
    context.strokeStyle = '#6f4525';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(640, 0);
    context.lineTo(640, 96);
    context.stroke();
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.moveTo(604, 96);
    context.lineTo(676, 96);
    context.lineTo(662, 138);
    context.lineTo(618, 138);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffe9a8';
    context.beginPath();
    context.arc(640, 146, 12 + Math.sin(state.time * 2) * 1.2, 0, TWO_PI);
    context.fill();
  }

  function drawWindow(state) {
    const hot = HOTSPOTS.window;
    // Curtains.
    context.fillStyle = PALETTE.curtain;
    context.beginPath();
    context.moveTo(hot.x - 26, hot.y - 14);
    context.lineTo(hot.x + 34, hot.y - 14);
    context.lineTo(hot.x + 22, hot.y + hot.h + 10);
    context.lineTo(hot.x - 26, hot.y + hot.h + 10);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(hot.x + hot.w - 34, hot.y - 14);
    context.lineTo(hot.x + hot.w + 26, hot.y - 14);
    context.lineTo(hot.x + hot.w + 26, hot.y + hot.h + 10);
    context.lineTo(hot.x + hot.w - 22, hot.y + hot.h + 10);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.curtainDark;
    context.fillRect(hot.x - 26, hot.y + hot.h - 6, 60, 16);
    context.fillRect(hot.x + hot.w - 34, hot.y + hot.h - 6, 60, 16);
    // Frame.
    context.fillStyle = PALETTE.woodDark;
    rr(context, hot.x - 8, hot.y - 8, hot.w + 16, hot.h + 16, 14);
    context.fill();
    // Night sky.
    const sky = context.createLinearGradient(0, hot.y, 0, hot.y + hot.h);
    sky.addColorStop(0, PALETTE.nightTop);
    sky.addColorStop(1, PALETTE.nightBottom);
    context.fillStyle = sky;
    context.fillRect(hot.x, hot.y, hot.w, hot.h);
    // Stars, twinkling on their seeded phases.
    for (const star of state.stars) {
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.time * star.speed + star.phase));
      context.globalAlpha = twinkle;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, TWO_PI);
      context.fill();
    }
    context.globalAlpha = 1;
    // Crescent moon.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(1168, 108, 30, 0, TWO_PI);
    context.fill();
    context.fillStyle = PALETTE.nightTop;
    context.beginPath();
    context.arc(1156, 100, 26, 0, TWO_PI);
    context.fill();
    // Rooftops at the bottom of the window.
    context.fillStyle = '#0e1430';
    context.beginPath();
    context.moveTo(hot.x, hot.y + hot.h);
    context.lineTo(hot.x, hot.y + 236);
    context.lineTo(hot.x + 70, hot.y + 208);
    context.lineTo(hot.x + 140, hot.y + 236);
    context.lineTo(hot.x + 210, hot.y + 212);
    context.lineTo(hot.x + hot.w, hot.y + 240);
    context.lineTo(hot.x + hot.w, hot.y + hot.h);
    context.closePath();
    context.fill();
    // A lit window on a rooftop, for warmth.
    context.fillStyle = '#ffd27a';
    context.fillRect(hot.x + 96, hot.y + 216, 12, 14);
    // Window crossbars.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(hot.x + hot.w / 2 - 4, hot.y, 8, hot.h);
    context.fillRect(hot.x, hot.y + hot.h / 2 - 4, hot.w, 8);
    // A shooting star, when one is falling.
    const shoot = state.shootingStar;
    if (shoot.active) {
      const fade = 1 - shoot.t / 0.9;
      const grad = context.createLinearGradient(shoot.x, shoot.y, shoot.x - 70, shoot.y - 30);
      grad.addColorStop(0, `rgba(255, 246, 216, ${0.95 * fade})`);
      grad.addColorStop(1, 'rgba(255, 246, 216, 0)');
      context.strokeStyle = grad;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(shoot.x, shoot.y);
      context.lineTo(shoot.x - 70, shoot.y - 30);
      context.stroke();
    }
  }

  function drawShelves() {
    // Upper shelf with jars.
    context.fillStyle = PALETTE.wood;
    context.fillRect(400, 158, 250, 12);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(400, 170, 250, 4);
    const jars = [
      { x: 424, w: 44, h: 58, color: '#c96a5a' },
      { x: 482, w: 38, h: 46, color: '#7a9e5a' },
      { x: 534, w: 48, h: 62, color: '#e8b64c' },
      { x: 596, w: 36, h: 44, color: '#7a6ab8' },
    ];
    for (const jar of jars) {
      context.fillStyle = jar.color;
      rr(context, jar.x, 158 - jar.h, jar.w, jar.h, 8);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.35)';
      context.fillRect(jar.x + 6, 158 - jar.h + 8, 6, jar.h - 16);
      context.fillStyle = PALETTE.brassDark;
      context.fillRect(jar.x + 4, 158 - jar.h - 6, jar.w - 8, 8);
    }
    // Lower shelf with bowls and the clock above it.
    context.fillStyle = PALETTE.wood;
    context.fillRect(668, 224, 240, 12);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(668, 236, 240, 4);
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = index === 1 ? '#d95f4b' : '#4f7fa8';
      context.beginPath();
      context.ellipse(700 + index * 52, 216, 24, 10, 0, Math.PI, 0);
      context.fill();
    }
    // The wall clock.
    context.fillStyle = '#fdf6e3';
    context.beginPath();
    context.arc(848, 150, 42, 0, TWO_PI);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(848, 150, 42, 0, TWO_PI);
    context.stroke();
    context.strokeStyle = '#3a2a1c';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(848, 150);
    context.lineTo(848, 122);
    context.stroke();
    context.beginPath();
    context.moveTo(848, 150);
    context.lineTo(872, 158);
    context.stroke();
    context.fillStyle = '#3a2a1c';
    context.beginPath();
    context.arc(848, 150, 4, 0, TWO_PI);
    context.fill();
  }

  function drawOven(state) {
    const hot = HOTSPOTS.oven;
    // Chimney with drifting smoke.
    context.fillStyle = PALETTE.brickDark;
    context.fillRect(196, 116, 52, 168);
    context.fillStyle = PALETTE.brickLight;
    context.fillRect(188, 106, 68, 14);
    for (const puff of state.puffs) {
      const px = puff.x - puff.t * 46;
      const py = puff.y - puff.t * 90;
      const pr = 8 + puff.t * 16;
      context.globalAlpha = 0.28 * (1 - puff.t);
      context.fillStyle = '#cfc8bd';
      context.beginPath();
      context.arc(px, py, pr, 0, TWO_PI);
      context.fill();
    }
    context.globalAlpha = 1;
    // Brick body.
    context.fillStyle = PALETTE.brick;
    rr(context, hot.x, hot.y, hot.w, hot.h, 26);
    context.fill();
    context.strokeStyle = 'rgba(90, 40, 20, 0.45)';
    context.lineWidth = 2;
    for (let y = hot.y + 42; y < hot.y + hot.h - 20; y += 42) {
      context.beginPath();
      context.moveTo(hot.x + 8, y);
      context.lineTo(hot.x + hot.w - 8, y);
      context.stroke();
    }
    for (let y = hot.y + 42; y < hot.y + hot.h - 20; y += 42) {
      const offset = ((y - hot.y) / 42) % 2 === 0 ? 40 : 90;
      for (let x = hot.x + offset; x < hot.x + hot.w - 16; x += 100) {
        context.beginPath();
        context.moveTo(x, y - 42);
        context.lineTo(x, y);
        context.stroke();
      }
    }
    // Arched door.
    const door = { x: 140, y: 384, w: 144, h: 176 };
    context.fillStyle = '#2a1c14';
    context.beginPath();
    context.moveTo(door.x, door.y + door.h);
    context.lineTo(door.x, door.y + 44);
    context.arc(door.x + door.w / 2, door.y + 44, door.w / 2, Math.PI, 0);
    context.lineTo(door.x + door.w, door.y + door.h);
    context.closePath();
    context.fill();
    if (state.ovenLit) {
      // Fire inside the door, flickering.
      const flick = 0.85 + 0.15 * Math.sin(state.time * 9) * Math.sin(state.time * 5.3);
      const fire = context.createRadialGradient(212, 520, 6, 212, 520, 90);
      fire.addColorStop(0, `rgba(255, 210, 122, ${0.95 * flick})`);
      fire.addColorStop(0.55, `rgba(255, 157, 60, ${0.8 * flick})`);
      fire.addColorStop(1, 'rgba(230, 90, 30, 0)');
      context.fillStyle = fire;
      context.beginPath();
      context.moveTo(door.x + 8, door.y + door.h - 4);
      context.lineTo(door.x + 8, door.y + 60);
      context.arc(door.x + door.w / 2, door.y + 60, door.w / 2 - 8, Math.PI, 0);
      context.lineTo(door.x + door.w - 8, door.y + door.h - 4);
      context.closePath();
      context.fill();
      // Embers.
      context.fillStyle = '#ff6a2a';
      context.beginPath();
      context.ellipse(196, 540, 16, 8, 0, 0, TWO_PI);
      context.fill();
      context.beginPath();
      context.ellipse(230, 544, 12, 6, 0, 0, TWO_PI);
      context.fill();
    } else {
      // A cold, dark door with a faint glint of the brass handle.
      context.fillStyle = 'rgba(255, 246, 216, 0.06)';
      context.beginPath();
      context.moveTo(door.x + 10, door.y + door.h - 4);
      context.lineTo(door.x + 10, door.y + 60);
      context.arc(door.x + door.w / 2, door.y + 60, door.w / 2 - 10, Math.PI, 0);
      context.lineTo(door.x + door.w - 10, door.y + door.h - 4);
      context.closePath();
      context.fill();
    }
    // Brass handle.
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(284, 470, 7, 0, TWO_PI);
    context.fill();
    // Hearth ledge.
    context.fillStyle = PALETTE.woodDark;
    rr(context, 96, 566, 232, 18, 6);
    context.fill();
    // A kettle on top.
    context.fillStyle = '#4a4a52';
    context.beginPath();
    context.ellipse(308, 276, 30, 20, 0, Math.PI, 0);
    context.fill();
    context.fillRect(278, 256, 60, 22);
    context.beginPath();
    context.moveTo(338, 262);
    context.quadraticCurveTo(360, 262, 356, 282);
    context.strokeStyle = '#4a4a52';
    context.lineWidth = 6;
    context.stroke();
  }

  function drawCounter(state) {
    // Counter top slab.
    context.fillStyle = PALETTE.woodLight;
    rr(context, 392, 462, 536, 30, 8);
    context.fill();
    context.fillStyle = 'rgba(255, 240, 200, 0.25)';
    context.fillRect(392, 462, 536, 5);
    // Counter front with wood panels.
    context.fillStyle = PALETTE.wood;
    context.fillRect(400, 492, 520, 140);
    context.fillStyle = PALETTE.woodDark;
    for (let x = 520; x < 920; x += 120) context.fillRect(x, 496, 4, 132);
    context.fillRect(400, 492, 520, 4);
    // The recipe drawer on the front.
    const drawer = HOTSPOTS.drawer;
    if (state.drawerOpen) {
      // Pulled open: a dark slot with the recipe paper peeking out.
      context.fillStyle = '#241811';
      rr(context, drawer.x, drawer.y, drawer.w, drawer.h, 8);
      context.fill();
      context.fillStyle = '#fdf6e3';
      context.save();
      context.translate(drawer.x + 88, drawer.y + 34);
      context.rotate(-0.12);
      context.fillRect(-34, -22, 68, 44);
      context.strokeStyle = '#b06a48';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(-26, -10);
      context.lineTo(26, -12);
      context.moveTo(-26, 0);
      context.lineTo(20, -2);
      context.moveTo(-26, 10);
      context.lineTo(26, 8);
      context.stroke();
      context.restore();
      context.fillStyle = PALETTE.woodLight;
      rr(context, drawer.x - 8, drawer.y + drawer.h - 12, drawer.w + 16, 22, 6);
      context.fill();
    } else {
      context.fillStyle = PALETTE.woodLight;
      rr(context, drawer.x, drawer.y, drawer.w, drawer.h, 8);
      context.fill();
      context.strokeStyle = 'rgba(90, 58, 34, 0.6)';
      context.lineWidth = 2;
      rr(context, drawer.x + 8, drawer.y + 8, drawer.w - 16, drawer.h - 16, 5);
      context.stroke();
      // Brass knob and keyhole.
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(drawer.x + drawer.w / 2, drawer.y + 34, 9, 0, TWO_PI);
      context.fill();
      context.fillStyle = '#241811';
      context.beginPath();
      context.arc(drawer.x + drawer.w / 2, drawer.y + 62, 4, 0, TWO_PI);
      context.fill();
      context.fillRect(drawer.x + drawer.w / 2 - 2, drawer.y + 62, 4, 10);
    }
    // Rolling pin, left of the bowl.
    context.fillStyle = '#c8a06a';
    rr(context, 420, 446, 150, 16, 8);
    context.fill();
    context.fillStyle = '#a87c4e';
    context.fillRect(420, 446, 14, 16);
    context.fillRect(556, 446, 14, 16);
    // A jar of jam.
    context.fillStyle = '#c96a5a';
    rr(context, 584, 420, 34, 42, 7);
    context.fill();
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(588, 412, 26, 10);
    // Flour sack.
    context.fillStyle = '#f3ead2';
    context.beginPath();
    context.moveTo(806, 470);
    context.quadraticCurveTo(800, 420, 826, 404);
    context.quadraticCurveTo(852, 394, 878, 406);
    context.quadraticCurveTo(902, 420, 896, 470);
    context.closePath();
    context.fill();
    context.strokeStyle = '#b06a48';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(830, 404);
    context.lineTo(874, 404);
    context.stroke();
    text('FLOUR', 852, 448, 15, '#8a6a3e', 'center');
    // Potted herb.
    context.fillStyle = '#b06a48';
    context.beginPath();
    context.moveTo(906, 470);
    context.lineTo(912, 436);
    context.lineTo(946, 436);
    context.lineTo(952, 470);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.leaf;
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI / 2 + (index - 2) * 0.35;
      context.beginPath();
      context.ellipse(929 + Math.cos(angle) * 14, 428 + Math.sin(angle) * 12, 5, 12, angle, 0, TWO_PI);
      context.fill();
    }
    // The mixing bowl.
    const bowl = HOTSPOTS.bowl;
    context.fillStyle = '#fdf6e3';
    context.beginPath();
    context.ellipse(bowl.x + bowl.w / 2, bowl.y + 34, bowl.w / 2, 52, 0, 0, Math.PI);
    context.fill();
    context.fillStyle = '#4f7fa8';
    context.fillRect(bowl.x, bowl.y + 30, bowl.w, 12);
    context.fillStyle = '#fdf6e3';
    context.beginPath();
    context.ellipse(bowl.x + bowl.w / 2, bowl.y + 34, bowl.w / 2 - 10, 44, 0, 0, Math.PI);
    context.fill();
    // Wooden spoon in the bowl.
    context.save();
    context.translate(bowl.x + 118, bowl.y + 8);
    context.rotate(0.5);
    context.fillStyle = '#a87c4e';
    rr(context, -5, -46, 10, 60, 5);
    context.fill();
    context.beginPath();
    context.ellipse(0, -52, 12, 16, 0, 0, TWO_PI);
    context.fill();
    context.restore();
    if (state.baked) {
      // The Moon Bun, golden and glowing on its plate beside the bowl.
      const bunX = 700;
      const bunY = 430;
      const glow = context.createRadialGradient(bunX, bunY, 4, bunX, bunY, 90);
      glow.addColorStop(0, 'rgba(255, 210, 122, 0.55)');
      glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
      context.fillStyle = glow;
      context.fillRect(bunX - 90, bunY - 90, 180, 180);
      context.fillStyle = '#e8e2d2';
      context.beginPath();
      context.ellipse(bunX, bunY + 22, 56, 12, 0, 0, TWO_PI);
      context.fill();
      context.fillStyle = '#e8a94e';
      context.beginPath();
      context.arc(bunX, bunY, 34, 0, TWO_PI);
      context.fill();
      context.fillStyle = '#f2c94c';
      context.beginPath();
      context.arc(bunX - 6, bunY - 8, 26, 0, TWO_PI);
      context.fill();
      context.fillStyle = '#c97a3e';
      context.beginPath();
      context.arc(bunX - 12, bunY - 4, 4, 0, TWO_PI);
      context.fill();
      context.beginPath();
      context.arc(bunX + 10, bunY + 6, 4, 0, TWO_PI);
      context.fill();
      context.beginPath();
      context.arc(bunX + 2, bunY - 16, 3, 0, TWO_PI);
      context.fill();
      // A little crescent on top of the bun.
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.arc(bunX, bunY - 30, 9, 0, TWO_PI);
      context.fill();
      context.fillStyle = '#e8a94e';
      context.beginPath();
      context.arc(bunX - 3, bunY - 32, 8, 0, TWO_PI);
      context.fill();
      sparkle(context, bunX - 44, bunY - 26, 8, '#fff6d8', 0.9);
      sparkle(context, bunX + 46, bunY - 18, 6, '#fff6d8', 0.8);
      sparkle(context, bunX + 30, bunY + 30, 5, '#fff6d8', 0.7);
    }
  }

  // ---------- Pip, the cat baker ----------

  function drawPip(state) {
    const cx = 872;
    const feetY = 628;
    const bob = Math.sin(state.time * 1.6) * 2;
    context.save();
    context.translate(cx, feetY + bob);
    // Tail, curled behind.
    context.strokeStyle = PALETTE.catOrange;
    context.lineWidth = 14;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(28, -28);
    context.quadraticCurveTo(62, -30, 58, -64);
    context.quadraticCurveTo(56, -84, 38, -80);
    context.stroke();
    context.strokeStyle = PALETTE.catCream;
    context.lineWidth = 14;
    context.beginPath();
    context.moveTo(44, -78);
    context.quadraticCurveTo(40, -84, 34, -82);
    context.stroke();
    // Feet.
    context.fillStyle = PALETTE.catOrangeDark;
    context.beginPath();
    context.ellipse(-20, -4, 16, 8, 0, 0, TWO_PI);
    context.fill();
    context.beginPath();
    context.ellipse(20, -4, 16, 8, 0, 0, TWO_PI);
    context.fill();
    // Body.
    context.fillStyle = PALETTE.catOrange;
    context.beginPath();
    context.ellipse(0, -72, 38, 62, 0, 0, TWO_PI);
    context.fill();
    // Cream belly.
    context.fillStyle = PALETTE.catCream;
    context.beginPath();
    context.ellipse(0, -62, 24, 44, 0, 0, TWO_PI);
    context.fill();
    // Apron.
    context.fillStyle = PALETTE.apron;
    context.beginPath();
    context.moveTo(-26, -108);
    context.lineTo(26, -108);
    context.lineTo(20, -40);
    context.lineTo(-20, -40);
    context.closePath();
    context.fill();
    context.strokeStyle = '#d8c49a';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-26, -108);
    context.lineTo(26, -108);
    context.stroke();
    // A star on the apron.
    sparkle(context, 0, -76, 9, PALETTE.gold, 1);
    // Arms: one paw holds a wooden spoon.
    context.strokeStyle = PALETTE.catOrange;
    context.lineWidth = 12;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-30, -96);
    context.quadraticCurveTo(-52, -84, -50, -62);
    context.stroke();
    context.beginPath();
    context.moveTo(30, -96);
    context.quadraticCurveTo(52, -88, 54, -70);
    context.stroke();
    // The spoon in her paw.
    context.save();
    context.translate(56, -78);
    context.rotate(0.6);
    context.fillStyle = '#a87c4e';
    rr(context, -4, -34, 8, 44, 4);
    context.fill();
    context.beginPath();
    context.ellipse(0, -40, 9, 12, 0, 0, TWO_PI);
    context.fill();
    context.restore();
    // Head.
    context.fillStyle = PALETTE.catOrange;
    context.beginPath();
    context.arc(0, -138, 36, 0, TWO_PI);
    context.fill();
    // Ears.
    context.beginPath();
    context.moveTo(-30, -162);
    context.lineTo(-38, -196);
    context.lineTo(-10, -172);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(30, -162);
    context.lineTo(38, -196);
    context.lineTo(10, -172);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.catPink;
    context.beginPath();
    context.moveTo(-28, -166);
    context.lineTo(-33, -186);
    context.lineTo(-15, -172);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(28, -166);
    context.lineTo(33, -186);
    context.lineTo(15, -172);
    context.closePath();
    context.fill();
    // Chef hat.
    context.fillStyle = '#fffdf6';
    context.beginPath();
    context.arc(-20, -168, 16, 0, TWO_PI);
    context.fill();
    context.beginPath();
    context.arc(0, -176, 18, 0, TWO_PI);
    context.fill();
    context.beginPath();
    context.arc(20, -168, 16, 0, TWO_PI);
    context.fill();
    context.fillRect(-32, -172, 64, 12);
    // Face: happy closed eyes, nose, whiskers, blush.
    context.strokeStyle = '#5a3a22';
    context.lineWidth = 3;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(-14, -140, 7, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    context.beginPath();
    context.arc(14, -140, 7, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    context.fillStyle = '#d95f6a';
    context.beginPath();
    context.moveTo(-5, -130);
    context.lineTo(5, -130);
    context.lineTo(0, -124);
    context.closePath();
    context.fill();
    context.strokeStyle = '#5a3a22';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -124);
    context.quadraticCurveTo(0, -118, -6, -116);
    context.moveTo(0, -124);
    context.quadraticCurveTo(0, -118, 6, -116);
    context.stroke();
    context.strokeStyle = 'rgba(90, 58, 34, 0.55)';
    context.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      for (let w = -1; w <= 1; w += 1) {
        context.beginPath();
        context.moveTo(side * 24, -132 + w * 4);
        context.lineTo(side * 44, -136 + w * 7);
        context.stroke();
      }
    }
    context.fillStyle = 'rgba(242, 120, 120, 0.45)';
    context.beginPath();
    context.ellipse(-24, -126, 7, 4, 0, 0, TWO_PI);
    context.fill();
    context.beginPath();
    context.ellipse(24, -126, 7, 4, 0, 0, TWO_PI);
    context.fill();
    context.restore();
  }

  // ---------- hotspots, sparkles, the bar ----------

  function drawHotspots(state) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.6);
    for (const id of Object.keys(HOTSPOTS)) {
      const hot = HOTSPOTS[id];
      const active = state.hover === id || state.focus === id;
      const alpha = active ? 0.95 : 0.30 + 0.22 * pulse;
      context.save();
      context.globalAlpha = alpha;
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = active ? 4 : 3;
      rr(context, hot.x - 6, hot.y - 6, hot.w + 12, hot.h + 12, 16);
      context.stroke();
      context.restore();
      sparkle(context, hot.x + hot.w - 4, hot.y + 2, 9, '#fff6d8', 0.55 + 0.4 * pulse);
      if (active) {
        context.font = font(20, false);
        const labelWidth = context.measureText(hot.label).width + 28;
        const lx = Math.min(Math.max(hot.x + hot.w / 2 - labelWidth / 2, 12), FIELD.width - labelWidth - 12);
        const ly = Math.max(hot.y - 40, 8);
        context.fillStyle = 'rgba(42, 28, 16, 0.92)';
        rr(context, lx, ly, labelWidth, 32, 16);
        context.fill();
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 1.5;
        rr(context, lx, ly, labelWidth, 32, 16);
        context.stroke();
        text(hot.label, lx + labelWidth / 2, ly + 23, 20, PALETTE.gold, 'center');
      }
    }
  }

  function drawSparkles(state) {
    for (const spark of state.sparkles) {
      const fade = 1 - spark.age / spark.life;
      sparkle(context, spark.x, spark.y, spark.size, spark.color, fade);
    }
  }

  function drawKeyIcon(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.rotate(-0.6);
    context.scale(scale, scale);
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(-12, 0, 9, 0, TWO_PI);
    context.stroke();
    context.beginPath();
    context.moveTo(-3, 0);
    context.lineTo(20, 0);
    context.stroke();
    context.beginPath();
    context.moveTo(12, 0);
    context.lineTo(12, 9);
    context.moveTo(19, 0);
    context.lineTo(19, 11);
    context.stroke();
    context.restore();
  }

  function drawCandleIcon(x, y, scale, flame) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = '#fdf6e3';
    rr(context, -7, -4, 14, 26, 4);
    context.fill();
    context.fillStyle = '#d8c49a';
    context.fillRect(-7, 18, 14, 4);
    context.strokeStyle = '#5a3a22';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -4);
    context.lineTo(0, -10);
    context.stroke();
    const flick = flame ? 1 + 0.18 * Math.sin(performance.now() / 90) : 1;
    context.fillStyle = '#ff9d3c';
    context.beginPath();
    context.ellipse(0, -18 * flick, 5, 9 * flick, 0, 0, TWO_PI);
    context.fill();
    context.fillStyle = '#ffd27a';
    context.beginPath();
    context.ellipse(0, -16 * flick, 2.5, 5 * flick, 0, 0, TWO_PI);
    context.fill();
    context.restore();
  }

  function drawBar(state) {
    // The bottom bar: dark walnut with a gold top edge.
    context.fillStyle = PALETTE.bar;
    context.fillRect(0, BAR.top, FIELD.width, BAR.height);
    context.fillStyle = PALETTE.barEdge;
    context.fillRect(0, BAR.top, FIELD.width, 3);
    // Dialogue: the speaker's name above, the line below it.
    const dialogue = state.dialogue;
    text(dialogue.speaker, 28, BAR.top + 26, 19, PALETTE.gold, 'left');
    context.font = font(21, false);
    const lines = wrapText(context, dialogue.text, 780);
    const firstLineY = lines.length > 1 ? BAR.top + 54 : BAR.top + 66;
    context.fillStyle = PALETTE.text;
    context.font = font(21, false);
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    lines.forEach((line, index) => {
      context.fillText(line, 28, firstLineY + index * 26);
    });
    // Inventory strip: two slots with the objects Pip carries.
    text('POCKET', 1036, BAR.top + 58, 14, PALETTE.textMuted, 'right');
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      const sx = INVENTORY.x + index * (INVENTORY.slotSize + INVENTORY.gap);
      const sy = INVENTORY.y;
      const selected = state.selected === item.id;
      context.fillStyle = selected ? 'rgba(242, 201, 76, 0.28)' : 'rgba(0, 0, 0, 0.35)';
      rr(context, sx, sy, INVENTORY.slotSize, INVENTORY.slotSize, 10);
      context.fill();
      context.strokeStyle = selected ? PALETTE.gold : 'rgba(216, 196, 154, 0.5)';
      context.lineWidth = selected ? 3 : 1.5;
      rr(context, sx, sy, INVENTORY.slotSize, INVENTORY.slotSize, 10);
      context.stroke();
      if (item.id === 'key') drawKeyIcon(sx + 31, sy + 31, 1.05, false);
      else drawCandleIcon(sx + 31, sy + 34, 1.05, true);
    }
    // Mute toggle, top-right of the bar: a speaker with sound arcs.
    const mx = 1216;
    const my = BAR.top + 34;
    context.fillStyle = PALETTE.textMuted;
    context.beginPath();
    context.moveTo(mx, my - 4);
    context.lineTo(mx + 7, my - 4);
    context.lineTo(mx + 15, my - 12);
    context.lineTo(mx + 15, my + 12);
    context.lineTo(mx + 7, my + 4);
    context.lineTo(mx, my + 4);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.textMuted;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(mx + 19, my, 7, -0.9, 0.9);
    context.stroke();
    context.beginPath();
    context.arc(mx + 19, my, 12, -0.9, 0.9);
    context.stroke();
    if (state.muted) {
      context.strokeStyle = '#e5534b';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(mx - 2, my - 12);
      context.lineTo(mx + 32, my + 12);
      context.stroke();
    }
  }

  // ---------- screens ----------

  function drawScene(state) {
    drawWall();
    drawFloor(state);
    drawBunting();
    drawWindow(state);
    drawShelves();
    drawLamp(state);
    drawOven(state);
    drawCounter(state);
    drawPip(state);
    drawHotspots(state);
    drawSparkles(state);
  }

  function drawTitle(state) {
    context.fillStyle = 'rgba(28, 18, 10, 0.45)';
    context.fillRect(0, 0, FIELD.width, BAR.top);
    context.fillStyle = 'rgba(58, 42, 28, 0.94)';
    rr(context, 330, 168, 620, 300, 20);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    rr(context, 330, 168, 620, 300, 20);
    context.stroke();
    text('Pip\u2019s Midnight Bakery', 640, 262, 52, PALETTE.gold, 'center', true);
    text('A tiny point-and-click tale', 640, 312, 22, PALETTE.text, 'center');
    text('Bake the Moon Bun before the first star fades.', 640, 348, 20, PALETTE.textMuted, 'center');
    const blink = 0.55 + 0.45 * Math.sin(state.time * 3);
    context.globalAlpha = blink;
    text('Click to begin', 640, 420, 26, '#ffd27a', 'center');
    context.globalAlpha = 1;
    text('Mouse to look and click  ·  1 / 2 to pick an item  ·  Tab to peek around', 640, 448, 16, PALETTE.textMuted, 'center');
  }

  function drawWin(state) {
    const glow = context.createRadialGradient(640, 360, 20, 640, 360, 620);
    glow.addColorStop(0, 'rgba(255, 210, 122, 0.28)');
    glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, FIELD.width, BAR.top);
    // The panel sits high so the Moon Bun on the counter stays visible below it.
    context.fillStyle = 'rgba(58, 42, 28, 0.94)';
    rr(context, 330, 150, 620, 220, 20);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    rr(context, 330, 150, 620, 220, 20);
    context.stroke();
    sparkle(context, 380, 190, 10, '#fff6d8', 0.95);
    sparkle(context, 900, 190, 8, '#fff6d8', 0.85);
    sparkle(context, 900, 330, 9, '#fff6d8', 0.9);
    sparkle(context, 380, 330, 7, '#fff6d8', 0.8);
    text('The Moon Bun is Ready!', 640, 228, 42, PALETTE.gold, 'center', true);
    text('Golden, warm, and smelling of starlight.', 640, 268, 21, PALETTE.text, 'center');
    text('The Star Festival can begin.', 640, 298, 20, PALETTE.textMuted, 'center');
    const blink = 0.55 + 0.45 * Math.sin(state.time * 3);
    context.globalAlpha = blink;
    text('Press R to bake again', 640, 338, 22, '#ffd27a', 'center');
    context.globalAlpha = 1;
  }

  /** Paint one frame: the scene, then the bar, then a panel for the screen the game is on. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1b1f2a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawScene(state);
    drawBar(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_WIN) drawWin(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, drawKeyIcon, drawCandleIcon };
}
