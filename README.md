[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/jsjsjkdksks/point-and-click-game-20261207/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/jsjsjkdksks/point-and-click-game-20261207/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# Pip's Midnight Bakery

A tiny point-and-click tale. Pip the cat runs a little bakery, and tonight is the
Star Festival — she must bake the Moon Bun before the first star fades.

## How to play

Serve the game and open it in a desktop browser:

```
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server. The game needs no
network: every picture is drawn with canvas paths and every sound is synthesized
with the Web Audio API.

## The story

The oven is cold, the Moon Recipe is locked in the drawer, and the first star is
already fading. Pick up what Pip carries, look around, and bake the Moon Bun.

## Controls

| Action | Mouse | Keyboard |
| --- | --- | --- |
| Look at / use a hotspot | Click it | Tab or ← → to peek, Enter to use |
| Pick up an item | Click it in the pocket | 1 for the Brass Key, 2 for the Candle |
| Use an item on a hotspot | Click the item, then the hotspot | Pick the item, then Enter on the hotspot |
| Put an item away | Click empty space | Esc |
| Mute | Click the speaker | M |
| Bake again (after winning) | Click | R |

## The puzzle

- The **Recipe Drawer** is locked — the **Brass Key** opens it, and the Moon
  Recipe reads: *flour, starlight, and warmth*.
- The **Oven** is cold — the **Candle** lights it.
- The **Window** shows the night sky; the first star is fading, so hurry.
- When the oven is warm and the recipe is found, click the **Mixing Bowl** to
  bake the Moon Bun and save the Star Festival.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (numbers, colours, dialogue), `world.js` (rules and state),
  `render.js` (all the painted art), `input.js` (mouse and keyboard),
  `audio.js` (synthesized sounds), `random.js` (seeded ambience),
  `shots.js` (the three screenshot scenes), `main.js` (boot and the loop).
- `screenshots/` — three real renders of the game: the opening, mid-game, and
  the finished Moon Bun.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json`.
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit unchanged.

## License

MIT — see `LICENSE`. The game, its art, sounds and names are original.
