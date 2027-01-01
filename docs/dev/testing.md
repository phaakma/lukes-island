# Testing

The tests play the real game in Node with a scripted player. They cover the world and the rules, not drawing or menus. For sound they check only that it runs in every place without breaking (`hearing`): an error there also freezes the picture.

## Run

- `node test/play.mjs "wolf"`: only parts whose name contains that text. Use this while working; add `-v` for more output.
- `node test/walk.mjs`: what can be reached on foot, falls, sizes of things.
- `node test/sealife.mjs`: whales and dolphins.
- `npm test`: everything, four at a time, in about two minutes. It prints one line for each part, and the details of any that failed; `npm test -- -a` prints the details of all.

`test/play.mjs` is 106 KB. Find a part with `grep -n "^part(" test/play.mjs | cut -c1-80` and read only that range.

## Which part

| Area | Filter |
|---|---|
| Main story, endings | `main` (1 min), `endings` |
| Carrying, hints, "I'm stuck" | `rules` |
| Mine, sea cave | `mine`, `out of the water`, `sea` |
| Outpost, guns, rooms below | `outpost`, `jeep gun`, `stock room` |
| Tunnel under the sea | `long walk` |
| Submarines | `under way`, `round the` (80 s), `submarine base` (40 s), `salvage` |
| Motorbike | `motorbike`, `bike anywhere` |
| Jeep, Boat, crane | `jeep anywhere`, `river`, `jetty crane` |
| Walking, walls | `walking`, `solid things` |
| River, parachute, beach, balls | `river`, `parachute`, `beach party`, `bouncing` |
| Giant diamond | `side trip` |
| Far islands | `ruby`, `dragon`, `wolf`, `glass`, `scuba` |
| Waterfall cave, star ship, spacewalk | `star ship`, `walk in space` |
| Developer Mode | `bookmarks`, `flying` |
| Compass, dot on the maps | `compass` |
| Sound runs everywhere | `hearing` |

## Add a test

Add a `check('what should be true', condition, detail)` to the matching `part(...)` in `test/play.mjs`. For a **new part, also add its filter to the `jobs` list in `test/all.mjs`**, or `npm test` never runs it.

The player is `test/bot.mjs`: `b.wait(seconds, input)`, `b.go(x, z)` (world axes), `b.to(x, y)` and `b.warp(x, y)` (map metres), `b.use(id, /label/)`, `b.drive`. After `b.use` fails, `b.why` says why. Copy the style of a neighbouring part.

## Seeing a change

`npm run build`, then open `dist/lukes-island.html`. With `?test` on the address, `window.island` and the tools in `src/review.js` can jump to places and show the frame rate. Developer Mode bookmarks reach most places quickly.
