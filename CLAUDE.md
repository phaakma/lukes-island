# Luke's Island

A three.js browser game in plain JavaScript, built into one HTML file. Read the **one** doc below that fits the task; it names the files and symbols to open.

| Changing | Read |
|---|---|
| Speeds, physics, collisions, vehicles, swimming, flying, balls | `docs/dev/movement.md` |
| Quests, items, things to press E on, story text, journal, hints, saves | `docs/dev/gameplay.md` |
| Islands, terrain, buildings, rooms, furniture, the maps | `docs/dev/world.md` |
| Models, colours, lighting, water, camera, effects | `docs/dev/rendering.md` |
| Keys, touch, HUD, menus, settings, sound, music, films | `docs/dev/interface.md` |
| Tests: which part to run, adding one | `docs/dev/testing.md` |
| Work across several of these, or a term you don't know (space, mode, event, map metres) | `docs/dev/architecture.md` |

## Rules for every task

- **Source lines run to 1,000+ characters.** Search with `grep -no ".\{0,80\}symbol.\{0,150\}" file` (or Grep with `-o`), then read only the line range you need.
- Search in `src`, `test` and `tools`. `.scratch`, `dist`, `src/map*`, `src/world/trace.json` and `docs/pictures` are huge or generated.
- Keep `src/world`, `src/game` and `src/player.js` free of three.js and the DOM: the tests run them in Node.
- Run the matching test part while working (`node test/play.mjs "wolf"`), and `npm test` once at the end.
- Words in the game: NZ English, short, funny, in Luke's voice.
- `docs/pictures` photos can hold location data: never commit them.
- When you add, move or rename a file or a symbol these docs name, update the doc in the same change.
