# Tumble Dark: design proposal

A 2D arcade shooter for one or two players. Browser, plain canvas and JavaScript, no engine.

## Setting

Every sock ever lost in a dryer went somewhere: the Tumble Dark, a pocket of space
behind the lint filter. A flock of chickens found it first, moved in, and got dressed. They now
wear your socks, box in your mittens and brood on your pillows, and they are not giving any of
it back. You fly **Peg**, a clothespin with a rocket in it, for the Orbital Laundry Service.
Each stage is a *load*; each boss is a chicken inside an appliance.

Every enemy is a chicken. What a chicken is *wearing* tells you its material, its attack and
its weakness. No eggs, drumsticks or saucers: the laundry carries the jokes and the mechanics.

Tone: deadpan household absurdity. Nothing talks much; the jokes are in how things move.

## Visual identity

Everything is **felt appliqué on night denim**: flat cloth shapes, running stitches, a small
drop shadow, googly eyes. The interface is sewn-in care labels.

Colour is a rule, not decoration:

| Meaning | Look | Never used for anything else |
| --- | --- | --- |
| It hurts | Hot red bullet, white core, dark ring. Always drawn on top | yes |
| It is about to hurt | Amber hatched zone, dashed edge, fills as it arms; solid when live | yes |
| Yours | Cool, translucent, drawn *under* bullets. P1 aqua, P2 lilac | yes |
| Take it | Mint, slow bob, white ring, larger than any bullet | yes |
| Enemy | Matte felt chickens: plum knit, slate metal, oatmeal fluff. Combs are dusty rose, never bullet red | yes |

Shape repeats every colour cue, so the game does not depend on colour vision. The ship's real
hitbox is a visible white dot, much smaller than the ship.

## Core loop

1. **Fight a wave** (25 to 45 s): read the combination, take position, clear it.
2. **Collect thread**: fills the Rinse meter (screen-clearing panic button).
3. **Fitting**: three care labels hang in the arena; hover on one to sew it on. No menu, no pause.
4. **Adapt**: the next waves lean on different materials.
5. **Mini-boss, more waves, boss**, results, unlocks.

The prototype stage takes roughly 4 to 7 minutes. Upgrades belong to the run; unlocks belong to you.

## Controls

| | Move | Dash (brief invulnerability) | Rinse |
| --- | --- | --- | --- |
| Solo | WASD, arrows, or mouse | Shift or Space or right click | E or Enter or left click |
| Co-op P1 | WASD | Left Shift or Space | E |
| Co-op P2 | Arrows | Right Shift or `/` | Enter |
| Gamepad | Left stick or d-pad | A or right shoulder | X or B |
| Touch | Drag anywhere | second finger tap | Rinse button |

Guns fire by themselves. That keeps two players on one keyboard inside key-rollover limits,
and leaves the player three decisions: where to be, when to dash, when to rinse.
P or Esc pauses, M mutes.

## Upgrades

**Threads** (weapon paths, three levels each). Every thread has a job and a favourite material.

| Thread | Feel | Best against |
| --- | --- | --- |
| Static | Instant arcs that chain between targets | Metal |
| Suds | Slow bubbles that burst, soak and slow | Knit |
| Starch | Long needles that pierce everything in line | Fluff |

**Blends** unlock when you own both parents:

- *Live Wash* (Static + Suds): bursting bubbles throw arcs.
- *Stiff Rinse* (Suds + Starch): needles freeze soaked targets; frozen ones shatter into shards.
- *Lightning Rod* (Static + Starch): needles stay in the target and keep zapping its neighbours.

**Trims** (support): Quick Spool, Spare Button, Fabric Softener, Lint Trap.

A stage offers six fittings. That is enough for a blend and one thread at full level, or a
wide, flexible build, never everything. Each fitting also firms up the base gun by 10%, so a
support-heavy build stays viable.

## Enemies

| Chicken | Material | Pattern | How to beat it |
| --- | --- | --- | --- |
| Sock Hen | Knit | Struts in conga lines; beak opens, then one aimed shot | Lead the line |
| Mitten Rooster | Knit | Tracks you, shows a lane, punches down it | Bait, sidestep, punish |
| Button Pullet | Metal | Orbits in rings behind a button shield; fires a rotating plus | Sit between the arms |
| Press Hen | Metal | Parks a hot iron overhead, vents a steam column; two take turns | Leave the column, hit it while it reheats |
| Lint Chick | Fluff | Drifts and homes; bursts into three smaller chicks | Kill it far away |
| Pillow Hen | Fluff | Slow, asleep, eats shots; puffs a ring | Pierce or go around |
Combination rule: **at most one enemy that restricts space, one that aims, one that crowds**
at the same time until the last wave. Every attack has a visible wind-up of 0.4 s or more.

- **Mini-boss, Old Zip**: a rooster whose neck is a very long zipper. Its teeth fire sideways curtains; its body then
  rips along a marked rail. Hit the head.
- **Boss, The Grand Tumbler**: a colossal hen wearing a washing machine. Its dial shows the phase. *Wash*: spirals,
  then the door opens. *Rinse*: water columns with safe lanes. *Spin*: suction and faster
  spirals with the door jammed open.

## Hazards and side objectives

They share the arena with the wave and never stop it.

- **Clothesline**: drifting sheets that block *everyone's* shots. Cover or nuisance.
- **Draught**: wind with visible streaks and an arrow before it starts.
- **Matched pair**: two hens in matching socks; pop both within five seconds.
- **Laundry basket**: keep bullets and chicks off it until it crosses.

Reward is a repair button, thread and score. Failing costs nothing.

## Co-op

- One shared screen, no scrolling, no camera tug-of-war.
- Each player has their own half for fittings, their own three offers and their own HUD corner.
- Threads (pickups) are credited to both players. No stealing.
- A downed player becomes a tangle; hover beside them to unpick them. The next wave also
  brings them back.
- Each extra player adds about 25% more chickens, 35% more health on each and 80% more boss
  health. Bullets on screen are capped, so the fight gets harder but stays readable.
- Online rooms hold up to four. Each player picks from their own three labels on their own screen;
  after 25 seconds a label is picked for them, so nobody is left waiting.

## Replay without grind

- Unlocks come from *doing a thing once*, never from accumulated currency.
- Every ship is a sidegrade. Nothing permanent raises damage or health.
- Challenge modes in the prototype: **Delicates** (one button of hull) and **Hot Wash**
  (faster, angrier). Both open on the first stage clear.
- Planned ships: *Thimble* (short dash, reflects), *Bobbin* (tethered drone). Unlocks: beat
  Old Zip unhurt; finish a load with a blend.
- Losing offers a retry from the same wave with the same build; only the score resets.

## Prototype scope

In: Peg, six chickens, Old Zip, the Grand Tumbler, one nine-wave load, three threads, three
blends, four trims, two hazards, two objectives, co-op, two challenge modes.
Added since: online rooms for up to four, iPhone full screen.
Out: more ships, more loads, key remapping.
