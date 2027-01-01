# Architecture

Spoilers! Read this for work that crosses layers, or to look up a term. Each topic doc stands alone.

## Layers

`src/main.js` wires everything. Each layer uses only those to its left:

`src/world` (land, buildings, solids) → `src/player.js` and `src/game` (rules, state) → `src/render` (three.js)

`src/ui.js`, `src/sound.js`, `src/input.js` and `src/film.js` sit beside `render` and are browser only.

`build.mjs` bundles `src/main.js` into `src/page.html` (all the HTML and CSS) and writes `dist/lukes-island.html`.

## One frame (`frame` in main.js)

1. `controls.read()` turns keys, mouse and touch into one input object `i` (`fwd`, `side`, `run`, `jump`, …).
2. `g.step(i, 1/60)` runs in fixed steps, as many as the frame needs.
3. `stage.update(...)` draws between the last two steps; then sound and the HUD.

## State

- `g` is the game, made by `makeGame(w, rooms, on)` in `src/game/game.js`. `w` is the main islands' world, `rooms` every other space, `g.p` the player, `g.view` where he looks.
- `g.S` is the **whole save**, plain JSON, made by `fresh()`. Anything directly on `g` is lost on reload.
- Saves live in localStorage. See "Saves" in `gameplay.md` before adding a field.

## Terms

- **Space** (`g.S.space`): a place with its own coordinates and scene. `g.sp()` gives the current one.

  | Id | Place | Made in |
  |---|---|---|
  | `out` | Mainland and Home Island | `world/world.js` |
  | `mine`, `sea`, `vault`, `bunker`, `stream` | Diamond Mine, sea cave with the submarine base, portal room, Wolf Island's bunker and underground stream | `world/rooms.js` |
  | `below`, `tube` | Under the Outpost, the tunnel under the sea | `world/below.js`, `world/tube.js` |
  | `cosmic`, `ship`, `orbit` | Secret cave behind Wolf Island's waterfall, Star Ship Tuatara, outside it in space | `world/starship.js` |
  | `west`, `north`, `glass` | Dragon Island, Wolf Island, Glass Island | `world/isles.js`, `world/far.js` |

  All answer the same questions (`surface`, `ground`, `waterLevel`, `solids`, `decks`, `spots`, `ladders`), so one set of movement rules works everywhere. The submarine's sea (`world/deep.js`) is separate, with `toWorld` to convert.
- **Mode** (`g.S.mode`): what Luke is using: `foot`, `jeep`, `boat`, `plane`, `bike`, `wolf`, `dinghy`, `dragon`, `cart`, `gun`, `sub`, `lounger`, `trolley`, `scope`. On foot, `g.p.mode` says how: `foot`, `swim`, `afloat` (Life Raft), `ladder`, `chute`, `dive`, `fly` (`g.flying` is Developer Mode, `g.aloft` is skybell tea), `jet` (spacewalk).
- **Spot**: a named position in a space's `spots`, set by the world and used by the game and the renderer.
- **Event**: the game calls `on(name, data)`; `event` in main.js passes it to `stage.event`, `sound.event` and the UI. Events are for one-off happenings; anything continuous (positions, engine sound, HUD) is read from `g` each frame by `stage.update`, `sound.update` and `ui.js`. Common: `say`, `sound`, `note`, `journal`, `mode`, `space`, `fade`, `rescue`, `found`, `ending`.
- **Map metres and world axes**: places are written in map metres (x east, y south). The world uses X east, Z south, Y up, with its origin at map (500, 650). Convert with `X(x)`, `Z(y)` and back with `U(X)`, `V(Z)` from `world/world.js`. Home Island positions go through `homeAt(x, y)`. Rooms use their own metres directly.
- **Facing**: yaw 0 looks towards -Z. Models face -Z and stand on y = 0.

The agreed names for places and things are in `.scratch/lukes-island/CONTEXT.md`.
