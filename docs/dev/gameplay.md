# Gameplay, quests and words

Spoilers! Paths are under `src`.

## Files

| File | Holds |
|---|---|
| `game/game.js` | The main rules. Sections below |
| `game/text.js` | Words: `ITEMS`, `PAGES` (Journal), `NUDGES` (hints), `HELP` (keys), `ENDING`, joke lists |
| `game/isles.js` | Dragon Island, Wolf Island, the ring's buttons, portals, the ruby quest: `freshIsles`, `isleThings`, `isleStep`, `ISLE_AREAS` |
| `game/pack.js` | Wolf whistle and collar |
| `game/glass.js` | Glass Island: flower tea (`g.S.tea`), its two-minute effects (`g.S.effect`), everything to press E on there: `glassThings`, `glassStep`. What each flower does is in `TEAS` in `text.js` |
| `game/dive.js` | Scuba gear, air, the underground stream |
| `game/starship.js` | The bracelet, the waterfall cave, the star ship's puzzles, the spacewalk: `freshStar`, `cosmicThings`, `shipThings`, `orbitThings`, `starStep` |
| `game/below.js` | Rooms under the Outpost, and the safe (`CODE`) |
| `game/fuses.js` | Stock room panel: `SOCKETS`, `LEVERS` |
| `game/base.js`, `game/subs.js` | Submarine Base; where each submarine is, mooring, the grapple, its compass (`facing`) |
| `game/whereabouts.js` | Where Luke is and which way he faces in any space (`standing`), and as map metres on the drawn map (`onPaper`): Luke's own compass and the dot on the maps. **A new space needs a line in `standing`** |
| `game/deep.js` | On board the submarine: `DIALS`, sights, salvage, creatures |
| `game/tube.js` | Tunnel under the sea |
| `game/bike.js` | Motorbike: finding its parts, and riding |
| `game/bookmarks.js` | Places to jump to in Developer Mode |

Some words sit beside the action that says them: search for the sentence.

## Finding your way in game.js

Search for these; each is a few lines.

| Search for | It does |
|---|---|
| `AREAS = ` | Areas of the main islands to discover |
| `function fresh(` | A new game: all state, and where items start |
| `g.load = ` | Loading and repairing old saves |
| `g.take = ` | Picking up an item |
| `function things(` | Everything in reach now; calls the others |
| `function outThings(` | Outdoors on the main islands |
| `function vehicleThings(` | Getting in, loading, refuelling |
| `function craneJob(`, `function loadPlane(` | Jetty crane; fitting parts to the Plane |
| `g.enter = `, `g.stop = ` | Changing mode |
| `g.step = ` | One tick: movement, areas, hints |
| `g.tip = ` | The key hint for what is in front of Luke |
| `g.stuck = `, `g.visit = ` | "I'm stuck"; jumping to a bookmark |

Helpers: `g.say(text, seconds)`, `g.page(id)` adds a Journal page, `g.has(id)`, `did(id)` marks a hint as learnt, `sound(name)`, `go(space, x, z, y, yaw)` moves Luke to another space.

## Add something to press E on

In the right function (`outThings`, `things` by space, `isleThings`, `belowThings`, `baseThings`, `tubeThings`):

`add(id, [x, y, z], radius, 'Label', () => { ... }, extra)`

- Take the position from the space's `spots`, so the drawing and the rule agree.
- `extra`: `reach` (default 2 m), `hands: true` (needs free hands), `aim` (small things side by side).
- Remember one-off or counted things in `s.seen.x`.

## Add an item

1. `ITEMS` in `game/text.js`: `{ name, kind }`. `pack` goes in the backpack, `hand` is carried, `big` needs the Jeep's winch.
2. A spot for it (see `world.md`).
3. `put(id, spot, space)` in `fresh()`, or in `freshIsles` for the far islands and their rooms. Picking it up then works.
4. Model: `ITEM` in `render/models.js`, or `farItem` in `render/beasts.js` for the far islands (`glassItem` in `render/glass.js` for Glass Island). Carried in the hands: `HOLD` in `render/stage.js` too.
5. A Journal page of its own: add it to `PAGES` and to the list of ids in `g.take`.
6. A test in the matching part of `test/play.mjs`.

`whistle` is a complete example: `grep -rnow whistle src test`.

## Journal pages and hints

- `PAGES`: `{ me }` is Luke's remark, `{ note, title }` copied from something found. Show one with `g.page(id)`.
- `NUDGES`: `[test(g), thought]`. After ten quiet minutes the first that applies is added, so order is priority and the last one always applies. Saves store the index: inserting one changes which hint an old save shows in its Journal.

## Saves

`g.load` lays the save over `fresh()`. A new **top-level** field or item gets its default in old saves. A new key **inside** an existing object does not: read it with a fallback (`s.seen.x || 0`) or repair it in `g.load`. State must survive `JSON.stringify`.

## The star bracelet and the star ship

State is `g.S.star`; `setStar` repairs it in old saves and resets what is not saved (`g.song`, `g.warp`, `g.jet`).

- `behindFalls` lets Luke through the waterfall. Nothing outside may hint at it: no map tick, bookmark or `HELP` row before it is found.
- The `bracelet` event opens the `wear` panel (wear, or backpack). The backpack list has a put on/take off button for whatever `dress` knows; `wearing(g, id)` says what is on.
- While he wears it, every ring calls `toShip`, which keeps the space in `star.from`; the ship's ring calls `fromShip`.
- Three crystals wake the engine: the bouncing room, the star song (`touch`, `sing`), and outside in space. The captain's code is `ORDER`, painted in the cave.
- A game saved in `orbit` starts again in the airlock (`airlock`).

## Tests

One part per quest: see `testing.md`.
