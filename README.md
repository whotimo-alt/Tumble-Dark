# Tumble Dark

A 2D arcade shooter for one player, two on one screen, or up to four friends online. A flock of chickens found your lost
laundry and is wearing it. You fly a clothespin with a rocket in it.

Plain HTML canvas and JavaScript: no engine and no build step. Online play loads one small
library (PeerJS) when you open a room; everything else works without it.

## Play

Open `index.html` in a browser. To host it on GitHub Pages, push this folder to a repository and
choose Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

| | Move | Dash | Rinse |
| --- | --- | --- | --- |
| Solo | Mouse, WASD or arrows | Space, Shift or right click | E, Enter or left click |
| Player 1 | WASD | Space or left Shift | E |
| Player 2 | Arrows | Right Shift or `/` | Enter |
| Gamepad | Left stick | A or RB | X or B |
| Touch | Thumb joystick anywhere, or drag (choose in the menu) | Tap a second finger | Rinse button |

Guns fire themselves. P pauses, M mutes.

On iPhone, play sideways. For full screen, open the game in Safari, tap Share, then Add to Home Screen.

## Play online

1. One player picks **Online**, then **Create a room**, and sends the code or invite link to up to three friends.
2. Friends open the link, or pick **Online** and type the code, then **Join**.
3. The host picks a mode to start. Friends can join between runs, not during one.

The host's device runs the game, so the host must keep the page open and on screen. Players connect
straight to each other, so friends in a room can technically see each other's IP address. Some mobile,
school or work networks block direct connections. Each extra player adds about 25% more chickens, 35%
more health on each and 80% more boss health. Bullets on screen are capped.

## Where things are

| Path | What it holds |
| --- | --- |
| `DESIGN.md` | Setting, visual rules, weapon and enemy design |
| `js/data/stage1.js` | The stage: waves as timed events |
| `js/data/weapons.js` | Weapon levels, damage and drop rates |
| `js/data/modes.js` | Ships and challenge modes |
| `js/game/foes.js`, `bosses.js` | Every chicken: stats, behaviour, drawing |
| `js/game/weapons.js` | How each gun fires, damage rules |
| `js/game/drops.js` | Parcels, power-ups and weapon icons |
| `js/game/events.js` | Hazards, danger zones, side objectives |
| `js/game/world.js` | Stage director, update order, draw order |
| `js/net/net.js` | Online rooms and syncing |
| `js/core/` | Maths, input, sound |
| `tools/bot.js` | A bot that plays whole stages to check balance |

## Extending it

- **Every release**: raise the `?v=` number on all files in `index.html`, so phones load the new files instead of saved old ones.
- **New enemy**: add an entry to `TD.FOES` with `hp`, `r`, `mat`, `update` and `draw`, then use its key in a stage. List any extra fields its drawing needs under `EXTRA` in `js/net/net.js`.
- **New weapon**: add it to `TD.WEAPONS`, to `GUNS` in `js/game/weapons.js` and to the icons in `js/game/drops.js`.
- **New stage**: add an object to `TD.STAGES`. The game currently always loads the first one.
- **New challenge mode**: add an entry to `TD.MODES`; it appears in the menu.
- **New side objective or hazard**: add to `TD.OBJECTIVES` or `TD.HAZARDS`.

Jump to a stage step while testing over http: `?step=4&god=1` (add `&coop=1` for two players).
