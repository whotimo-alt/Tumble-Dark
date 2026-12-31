# Tumble Dark

A 2D arcade shooter for one or two players on one screen. A flock of chickens found your lost
laundry and is wearing it. You fly a clothespin with a rocket in it.

Plain HTML canvas and JavaScript: no engine, no build step, no dependencies.

## Play

Open `index.html` in a browser. To host it on GitHub Pages, push this folder to a repository and
choose Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

| | Move | Dash | Rinse |
| --- | --- | --- | --- |
| Solo | Mouse, WASD or arrows | Space, Shift or right click | E, Enter or left click |
| Player 1 | WASD | Space or left Shift | E |
| Player 2 | Arrows | Right Shift or `/` | Enter |
| Gamepad | Left stick | A or RB | X or B |
| Touch | Drag | Tap a second finger | Rinse button |

Guns fire themselves. P pauses, M mutes.

On iPhone, play sideways. For full screen, open the game in Safari, tap Share, then Add to Home Screen.

## Where things are

| Path | What it holds |
| --- | --- |
| `DESIGN.md` | Setting, visual rules, upgrade and enemy design |
| `js/data/stage1.js` | The stage: waves and fittings as timed events |
| `js/data/upgrades.js` | Upgrade catalogue and which three are offered |
| `js/data/modes.js` | Ships and challenge modes |
| `js/game/foes.js`, `bosses.js` | Every chicken: stats, behaviour, drawing |
| `js/game/weapons.js` | Guns, blends and damage rules |
| `js/game/events.js` | Hazards, danger zones, side objectives |
| `js/game/world.js` | Stage director, update order, draw order |
| `js/core/` | Maths, input, sound |
| `tools/bot.js` | A bot that plays whole stages to check balance |

## Extending it

- **New enemy**: add an entry to `TD.FOES` with `hp`, `r`, `mat`, `update` and `draw`, then use its key in a stage.
- **New stage**: add an object to `TD.STAGES`. The game currently always loads the first one.
- **New challenge mode**: add an entry to `TD.MODES`; it appears in the menu.
- **New side objective or hazard**: add to `TD.OBJECTIVES` or `TD.HAZARDS`.

Jump to a stage step while testing over http: `?step=7&god=1` (add `&coop=1` for two players).
