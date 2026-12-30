# Look of the island

Type: prototype
Status: resolved
Assignee: Paul Haakma
Blocked by: 01
Map: [Luke's Island](../map.md)

## Question

What should the island look like?

Show two or three stylised low-poly versions of one small scene (beach, trees, water and the Plane) for Paul and Luke to choose from. Settle colours, time of day, water, and how models are made. Check the winner on a phone.

## Progress

Prototype built on 30 December 2026: [Look of the island](../prototypes/look/README.md), also on a [private page](https://claude.ai/artifact/9fGCjcRy4GwGEPcHXYbPrt) for phones and tablets. [Side-by-side pictures](../prototypes/look/compare.png). The result is in the Answer below.

It is the real Home Island beach, with the damaged Plane, the Life Raft, fir trees and the Mountain across the water. You can walk about, jump between five places, and see the Plane repaired.

| | A Crisp | B Golden | C Storybook |
|---|---|---|---|
| Shapes | Flat facets, like folded paper | Smooth and rounded | Flat colour with ink outlines |
| Colours | Clear blues and greens, pale sand | Warm browns, olive and amber | Bright greens, yellow sand |
| Time of day | Midday | Low, warm afternoon sun | Sunny morning |
| Water | Turquoise, faceted, white edge | Soft waves and foam, sun glitter | Bands of colour with drawn wave lines |
| Clouds | Solid shapes | Wispy, painted on the sky | Solid shapes, rounded |
| Most triangles seen | 99k | 178k | 202k |

The aim is 100k to 200k triangles and about 100 draw calls, with a ceiling of 150. All three looks need a similar number of draw calls. The most seen was 115, from the top of the Mountain.

### Tested by script

The buttons, keys, walking, looking and jumping work with simulated keyboard, mouse and touch, in Edge. Layout checked from 320 x 568 up to 1280 x 720. It ran at 60 frames a second on Paul's laptop in every view tried.

**Not checked:** no test on a real phone or tablet is recorded. The view from the Mountain was measured in one direction only.

## Answer

Agreed with Paul and Luke, 30 December 2026.

- **Look:** B Golden. Smooth, rounded shapes; warm sand, olive greens and amber; soft waves and foam with sun glitter; wispy clouds painted on the sky. The exact colours and light are look `b` in [looks.js](../prototypes/look/src/looks.js).
- **Time of day:** fixed and sunny for the whole game. The sunset belongs to the ending.
- **Phones:** the look does not have to pass a phone check first. The game will be released to beta testers without full phone testing, and they will provide it. This replaces "Check the winner on a phone" in the question.

### Assumptions, not discussed

These were proposed with the prototype and nobody objected.

- **Water:** simple moving colour and foam, with no mirror reflections, which would mean drawing the scene twice.
- **Models:** made in code, as in the prototype. The five missing Plane Parts are already separate pieces. Blender is the fallback for anything too hard to build this way, such as people.
- **Trees:** firs, as Luke drew. Far trees swap to a 12-triangle version.

### What this asks of other work

- **Building it in:** done. See the build record below.
- **Room left:** at phone size, Golden reached 178k triangles among the trees, against an aim of 100k to 200k. New scenery and vehicles must stay light.
- **Ending:** Golden is already warm, so the sunset must be clearly redder and lower to stand apart.
- **Beta:** carried to [Hosting and supported devices](08-hosting-and-supported-devices.md).

## Build record

Golden went into the game on 30 December 2026: land, sea, sky, light, trees, stones, grass, the Plane, the Life Raft and driftwood. The colours are in `src/render/golden.js`.

- **Plane:** moved 5.5 m to the water's edge, as in the prototype. The five missing Plane Parts are separate named pieces, hidden until fitted.
- **Life Raft:** rests on the beach, is under the player at sea, and goes back in the backpack when they step off.
- **Still plain:** the Wreck and Crate stand-ins, buildings, bridge and jetties. They have Golden light and shade, but not finished models. The Jeep and Boat are not in the game yet.

Measured in Edge on Paul's laptop, at 844 x 390 with simulated touch. The laptop is far faster than a phone, so its frame rate says nothing about phones.

| | Plain scenery | Golden | Aim |
|---|---|---|---|
| Draw calls, full turn on the Mountain | 106 | 107 | about 100, ceiling 150 |
| Triangles, full turn on the Mountain | 157k | 121k | 100k to 200k |
| Most triangles, turning at 14 places | not measured | 217k, at the Plane | 200k |
| Most draw calls, turning at 14 places | not measured | 110, on the Hill | about 100, ceiling 150 |
| Loading, processor slowed to a quarter | 1.5 to 2.2 s | 2.5 to 2.9 s | none set |

**If phones struggle:** first turn off antialiasing on touch devices (`antialias` in `src/main.js`). It was off before Golden, and is now on to match the prototype.

The walking tests pass. Scripts also checked play, walking, looking, jumping and the Life Raft with keyboard and mouse, and with simulated touch. **Not checked:** a real phone or tablet, or any browser but Edge.
