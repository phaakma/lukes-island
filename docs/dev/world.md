# Islands, buildings and rooms

Spoilers! Everything here is shape and position. How it looks is in `rendering.md`. Paths are under `src`.

Positions outdoors are map metres (x east, y south); convert with `X(x)` and `Z(y)`. Home Island goes through `homeAt(x, y)`. Rooms use their own metres.

## Main islands

| File | Holds |
|---|---|
| `world/layout.js` | **Where everything is**: paths, jetties, `RUNWAY`, `BRIDGE`, `FALLS`, `JEEP_START`, `PARTY`, `PLACES`, `HATCH_HOME` (the far end of the tunnel, hidden in one of three `THICKETS`). Start here to move something |
| `world/trace.json` | Coastline, river and Hill, traced from `docs/pictures/lukes-map.svg` by `tools/trace-map.mjs` |
| `world/terrain.js` | Height of the ground: `makeMainland`, `makeHome`, `STREAM`; the grid (`CELL` = 4 m) |
| `world/world.js` | `buildWorld`: buildings, bridge, jetties, wrecks, bunkers, mountain path, trees and rocks, thickets and their long grass (`tussocks`) |
| `world/dressing.js` | Furniture, signs, crane, beach party; sets most of `w.spots` |
| `world/tools.js` | Builders: box, block, building, deck, piles |
| `world/stuff.js` | Tree and rock collisions |
| `world/bounce.js` | Shapes that balls bounce off |
| `world/maths.js` | `clamp`, `smooth`, `lerp`, distances, seeded random `rng` |

## Far islands

| File | Holds |
|---|---|
| `world/far.js` | Outlines and places of Dragon Island (`WEST`), Wolf Island (`NORTH`) and Glass Island (`GLASS`), in their own map metres. Start here |
| `world/isles.js` | Heights (`westHeight`, `northHeight`) and contents (`makeWest`, `makeNorth`) |

Creatures and special objects are placed in `world/isles.js` by kind and drawn by `makeFolk` in `render/beasts.js` (Glass Island's by `glassFolk` in `render/glass.js`). Every kind needs a model there. Its glass is a `glazing`: panes and bars in world axes, with unseen solids to stop Luke.

## Rooms and under the sea

| File | Holds |
|---|---|
| `world/rooms.js` | `makeSpace` (a hollow from `open`, `floor` and `ceil` functions), the mine, sea cave, portal room, bunker, underground stream; `makeRooms` lists them all |
| `world/starship.js` | The cave behind the waterfall (`makeCosmic`), the star ship (`makeStarship`; its rooms are the list `R`, three decks side by side in one plan), outside it (`makeOrbit`, `HULL`, `TETHER`) |
| `world/base.js` | Submarine Base, part of the sea cave: `ROOMS`, `LAMPS`, `dressBase` |
| `world/below.js` | Rooms under the Outpost: `BELOW`, `HATCHES`, `dressBelow` |
| `world/tube.js` | Tunnel under the sea |
| `world/deep.js` | The submarine's sea: `WAY`, `seabed`, `roof`, `SIGHTS`, `GOODS`, `RUBY` |
| `world/sealife.js` | Where whales and dolphins swim |

## Moving a place

1. Change it in `world/layout.js` or `world/far.js`.
2. Find its other users: `grep -rnow LONG_JETTY src test tools`. Some neighbours have constants of their own (a jetty, the `CRANE` on it and `JETTY_BOAT`).
3. Check the maps, below.
4. Run `node test/walk.mjs` and the play part for that place.

## Adding to a place

- Building or deck: `world/world.js`, with the builders in `world/tools.js`.
- Furniture: `world/dressing.js`, measured from the middle of the building.
- Something the player uses: give it a spot (`S.name = ...`), then follow `gameplay.md`.
- New room: a `makeSpace` in `world/rooms.js`, listed in `makeRooms`; ways in and out with `go(...)` in the game; `render/interior.js` draws it.

## Maps in the Journal

- `src/map.jpg` (main islands) is a fixed picture; no script here makes it. A moved place will no longer match it, so tell the user.
- `src/map-west.svg`, `src/map-north.svg` and `src/map-glass.svg` are generated. After changing a far island run `node tools/draw-maps.mjs`; symbols and labels are in that script.
- Ticks for discovered areas: `MAPS` in `ui.js`, from `AREAS` (`game/game.js`) and `ISLE_AREAS` (`game/isles.js`). If a map's crop changes, change its box in `MAPS`.
- The mine's map is drawn by `cavemap.js` from the room itself.
- The flashing dot (`#here`) is placed by `ui.book` with `onPaper` from `game/whereabouts.js`; on the mine's map it is `caveDot`, only while he is in the mine. The Home Island is drawn away from where it really is (`HOME_OFFSET`), so never put a world position on the drawing without `onPaper`.
