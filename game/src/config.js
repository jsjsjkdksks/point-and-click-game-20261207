// Every tuning number, colour and layout rect in one place. The scene is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The animation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The bottom UI bar (dialogue on the left, inventory on the right). */
export const BAR = { top: 632, height: 88 };

/** Hotspots: the four things the player can click. Each has a rect in scene space. */
export const HOTSPOTS = {
  oven:   { id: 'oven',   label: 'Oven',         x: 72,  y: 280, w: 280, h: 352 },
  drawer: { id: 'drawer', label: 'Recipe Drawer', x: 452, y: 516, w: 176, h: 88 },
  window: { id: 'window', label: 'Window',       x: 956, y: 52,  w: 264, h: 268 },
  bowl:   { id: 'bowl',   label: 'Mixing Bowl',  x: 616, y: 372, w: 168, h: 100 },
};

/** Inventory slots, in bar space. */
export const INVENTORY = {
  slotSize: 62,
  gap: 14,
  x: 1052,
  y: 644,
};

export const PALETTE = {
  wallTop: '#f6e3b8',
  wallBottom: '#eacf9a',
  wainscot: '#b98a56',
  wainscotDark: '#9a6f42',
  floor: '#a9743f',
  floorDark: '#8a5c31',
  floorLight: '#c08d52',
  wood: '#8a5a33',
  woodDark: '#6f4525',
  woodLight: '#a06a3a',
  brass: '#d9a441',
  brassDark: '#a87c2e',
  brick: '#b06a48',
  brickDark: '#8f5236',
  brickLight: '#c98a62',
  ovenDoor: '#3a2a22',
  ovenGlow: '#ff9d3c',
  ovenGlowCore: '#ffd27a',
  nightTop: '#141c38',
  nightBottom: '#3d4f86',
  moon: '#ffe9a8',
  star: '#fff6d8',
  curtain: '#a83a3a',
  curtainDark: '#8a2c2c',
  catOrange: '#e8955a',
  catOrangeDark: '#c97a3e',
  catCream: '#fff3dd',
  catPink: '#f2a0a0',
  apron: '#fff8ec',
  leaf: '#5d8a4a',
  bar: '#5a3a22',
  barEdge: '#d9a441',
  text: '#fdf6e3',
  textMuted: '#d8c49a',
  gold: '#f2c94c',
  panel: '#3a2a1c',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'pips-midnight-bakery.best';

/** Dialogue lines, keyed by what the player just did. */
export const LINES = {
  intro: 'Tonight is the Star Festival — I must bake the Moon Bun before the first star fades!',
  ovenCold: 'The oven is cold as the night air. It needs a flame.',
  ovenWrongKey: 'The key does not fit the oven. The oven needs a flame, not a key.',
  ovenLit: 'The candle\u2019s flame catches — the oven glows warm and ready!',
  ovenWarm: 'The oven hums warm. The Moon Bun will bake beautifully.',
  drawerLocked: 'Locked tight. The Moon Recipe is inside, I just know it.',
  drawerWrongCandle: 'The candle cannot open the drawer. I need the key for that.',
  drawerOpen: 'Click! The drawer opens — the Moon Recipe! Flour, starlight, and warmth.',
  drawerRead: 'The Moon Recipe: flour, starlight, and warmth. Simple — and perfect.',
  windowEarly: 'The first star is already fading... I must hurry!',
  windowLate: 'The stars are bright tonight. The oven is ready — time to bake.',
  bowlEmpty: 'The bowl is empty. I need the Moon Recipe first — it is locked in the drawer.',
  bowlCold: 'The bowl is ready, but the oven is still cold. It needs a flame.',
  bowlBake: 'Flour, starlight, warmth... into the bowl it goes!',
  win: 'The Moon Bun is ready! Golden, warm, and smelling of starlight. The Star Festival can begin!',
  wrongItem: 'That does not work here.',
  deselect: 'Pip puts the thought aside.',
};
