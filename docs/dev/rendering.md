# Rendering

Spoilers! three.js, all in `src/render` (paths below are in that folder). It reads the world and `g.S` and never changes them.

Nothing here has automated tests: build, open the game and look. See "Seeing a change" in `testing.md`.

## stage.js: the hub

`makeStage` owns the renderer, camera and scenes, and draws whatever moves. Search for:

| Search for | It does |
|---|---|
| `SEAT = ` | Camera position in each vehicle |
| `HOLD = ` | How a carried item sits in the hands |
| `LOADS = ` | Where cargo sits on the Jeep and Boat |
| `const room = ` | Builds a space's scene the first time it is needed |
| `function drawItems(`, `function drawBalls(`, `function drawBike(`, `function drawFar(` | Items, balls, motorbike, wolves and dragon |
| `const stage = ` | `update` (each frame: vehicles, then camera), `event`, `reset` |

## Outdoors

| File | Draws |
|---|---|
| `golden.js` | **Colours** of sky, light, land and plants (`GOLDEN`), and each island's own (`LOOKS`) |
| `mood.js` | Light of the day: golden in play, a storm in the opening, sunset at the end |
| `sky.js`, `horizon.js` | Sky and sun; islands in the distance |
| `land.js` | The ground and its colours |
| `water.js` | Sea (`makeSea`) and waterfalls (`makeFalls`) |
| `scenery.js` | Trees, stones, buildings |
| `dress.js` | Roofs, wrecks, bushes, writing |
| `isle.js` | The scene of a far island |
| `particles.js` | Spray, smoke, dust |
| `diver.js` | Under water while scuba diving |

## Models

| File | Holds |
|---|---|
| `models.js` | Jeep, Boat, raft, parachute, cart, gun, balls, and most items (`ITEM`) |
| `plane.js`, `bike.js`, `submarine.js` | Those vehicles |
| `beasts.js` | Far islands: dragons, wolves, gnomes, campfire… (`makeFolk`), `makeWolf`, `makeFlyer`, `makeDinghy`, items (`farItem`) |
| `portal.js` | Rings and the stone slab |
| `tableau.js` | The last picture of the best ending |
| `geometry.js` | Shape builders: `box`, `drum`, `ball`, `tube`, `ring`, `loft`, `merge`, `at` |
| `materials.js` | `solid`, `glow`, `signs` |
| `posters.js` | Pictures on walls (`ART`) |

`beasts.js` is 47 KB: search for `case 'gnome'` or the function you need.

## Rooms

| File | Draws |
|---|---|
| `interior.js` | Any room: rock, boxes, lamp light baked into the colours |
| `starship.js` | Cave paintings, star ship, spacewalk, the islands seen from space (`addSpace`), the speck in the sky (`addSpeck`) |
| `base.js` | Submarine Base |
| `tracker.js` | The map tables with little moving models |
| `glass.js` | Glass Island's glass, bookcases, flowers, junk and tea things: `glassFolk`, `glassItem` |
| `seaview.js` | The sea outside the long window of Wolf Island's bunker |
| `secret.js`, `panel.js` | Under the Outpost; the stock room panel |
| `tubesea.js` | Sea outside the glass tunnel |

## Under the sea

| File | Draws |
|---|---|
| `deep.js` | The submarine's journey and cabin (38 KB) |
| `deepsea.js` | Open sea, jetty legs, the northern waters |
| `creatures.js` | Fish, squid, rays, coral, kelp |
| `sealife.js` | Whales and dolphins |
| `underwater.js` | Specks, light shafts, floor and surface, shared by all of them |

## Conventions

- Models face -Z and stand on y = 0, in metres.
- Many pieces merge into one mesh with colours per vertex. Repeated things are instanced. Keep draw calls low: it must run on phones.
- Something drawn that Luke should bump into also needs a solid in `src/world`.
