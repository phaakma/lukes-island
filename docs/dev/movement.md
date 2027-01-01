# Movement and physics

Spoilers! Speeds are metres a second. Paths are under `src`.

## What moves, and where

| What | File | Start with |
|---|---|---|
| Walking, jumping, falling, swimming, ladders, Life Raft | `player.js` | `SPEED`, `STEEP`, `CLIFF`, `BAD_FALL`; `GRAVITY` and `JUMP` near the top; `step` |
| Walking as the game calls it: sprint, what is carried | `game/game.js` | `function walk(` |
| Jeep, Boat, Plane | `game/vehicles.js` | `TOP` (top speeds), `drive` (acceleration, steering, take-off), `jeepFits`, `boatFits`, `tooWet` |
| What a drive does to the game: bumps, edges of the sea | `game/game.js` | `function ride(` |
| Motorbike | `game/bike.js` | `BIKE`, `rideOn`, `bikeStep` |
| Submarine | `game/deep.js` | `subStep`; routes and depths in `world/deep.js` (`where`, `seabed`, `roof`) |
| River rafting and parachute | `game/ride.js` | `SINK`, `makeRides` |
| Scuba diving | `game/dive.js` | `AIR` (seconds), `SWIM` (usual, fast), `FLOW`, `diveStep` |
| Spacewalk jets, the line, the winch | `game/starship.js` | `JET`, `REEL`, `jetStep`; `TETHER` and `outside` in `world/starship.js` |
| Moon boots, the bouncing room | `game/starship.js`, `world/starship.js` | `LEAP`, `GYM_PULL` |
| Developer Mode flying | `game/soar.js` | `SOAR`, `soarStep` |
| Flying, speed and wobble from flower tea | `game/glass.js` | `GLIDE`, `TOP`, `ZOOM`, `WEAK`, `glideStep`, `teaPace`, `teaKeys` |
| Riding a wolf | `game/isles.js` | `GALLOP` (times Luke's pace), `wolfStep`, `isleWalk` |
| The leader wolf, the pack, a called wolf | `game/pack.js` | `LEADER` (times Luke's pace), `RUN`, `CATCHUP`, `packStep` |
| Dragon Island's little boat | `game/isles.js` | `DINGHY`, `dinghyStep` (uses `drive`) |
| Dragon flight | `game/isles.js` | `LOOP` (the route), `TIME`, `dragonStep` |
| Mine cart | `game/game.js` | `function pushCart(`; its rails: `TRACK` in `world/rooms.js` |
| Tunnel trolley | `game/game.js` | `m === 'trolley'` in `g.step` |
| Beach balls | `game/balls.js` | `R`, `MOST`, `makeBalls`; `water` and `flow` for currents |
| Whales and dolphins | `world/sealife.js` | `makeSealife` |

The walking-speed slider in Settings (`settings.walk`, passed on as `g.pace`) multiplies the pace on foot.

## Collisions

- **Walls and floors** are data on each space: `solids` (boxes to walk into), `decks` (floors to stand on), `ladders`. `surface(x, z, reach)` gives the floor under a point, no higher than `reach`.
- **Trees and rocks**: `world/stuff.js`. Rocks smaller than `BIG` are bumped over. Somebody already well inside a tree (landed in it) may walk out through the leaves: `caught` in `tryMove`.
- **Vehicles**: `hitsWall` and `jeepInside` in `game/vehicles.js`; `bikeInside` in `game/bike.js`.
- **Balls** have their own shapes in `world/bounce.js` (still) and `game/movers.js` (moving). A new solid thing that is not a plain box may need one there too.
- **Rescue** (`rescue` in `player.js`) puts Luke back at the last safe ground after a bad fall.

## Adding a vehicle or mode

1. State in `fresh()` in `game/game.js` (`freshIsles` in `game/isles.js` for a far island).
2. A thing to press E on that calls `g.enter('name')`; add it to the vehicle list inside `g.enter`, which resets its speed and sets the view.
3. Its step, called from `g.step`; and whether `p.space` is `'none'` while riding (the same function).
4. Getting off in `g.stop`, "I'm stuck" in `g.stuck`, the key hint in `g.tip`.
5. `g.load`: set its speed to 0 after loading.
6. Drawing, in `render/stage.js`: the model, `SEAT`, `const take = ` (the snapshot that smooths motion between steps) and the lookup ending `[mode] || plane.group` (a mode missing there uses the Plane). Buttons and hints: `ui.js`.

Look at `dinghy` for a small complete example: `grep -rno ".\{0,60\}dinghy.\{0,80\}" src`.

## Tests

`node test/walk.mjs` (reachability, falls), and `node test/play.mjs` with: `walking`, `solid things`, `jeep anywhere`, `river`, `motorbike`, `bike anywhere`, `under way` (submarine), `parachute`, `bouncing`, `flying`, `glass` (tea), `wolf`, `dragon`, `scuba`, `walk in space`.
