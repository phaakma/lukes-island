# Build the final island

Type: task
Status: resolved
Assignee: Paul Haakma
Blocked by: 03, 09
Map: [Luke's Island](../map.md)

## Question

Build the real island terrain as the first stage of the game, for Paul and Luke to walk around and approve.

Sizes and reasons are in [Walkable greybox of Luke's map](03-walkable-greybox-of-lukes-map.md). It must have:

- **Size:** the Small island, with the Home Island at two thirds of the drawn distance.
- **Outpost:** buildings on a rise, and a couple of bunkers at the edge of a west-facing cliff 10 to 15 m above the ocean. The view out to sea is clear of trees, and the Jeep can drive up easily.
- **Hill:** stays at about 28 m.
- **Mountain:** the waterfall, the ledge behind it, the pool below and the adventure bits on the path, from [The Diamond Mine](09-diamond-mine.md).
- **Every place reachable:** repeat the prototype's scripted walk, plus the Jeep road to the Outpost.

Must settle: the exact cliff height within 10 to 15 m, and where the waterfall and adventure bits go.

## Answer

Approved by Paul and Luke, 30 December 2026. The island in [src/world](../../../src/world/) is the final terrain, and later stages build on it.

- **Outpost cliff:** 12 m above the sea.
- **Waterfall:** south-west side of the Mountain, facing south, falling about 18 m into the pool. The mine entrance goes in the recess behind it.
- **Adventure bits:** a 5.5 m ladder on the main trail, then a 2.5 m gap and a 17 m narrow ledge on the side path to the waterfall.

Exact positions and checks are under Build record.

**Carried forward:** this build has no recorded test on a real iPad or phone. That belongs with [Hosting and supported devices](08-hosting-and-supported-devices.md).

## Build record

Built and checked on 30 December 2026, before approval.

### Positions

Map coordinates are those of Luke's Map, redrawn. All positions are in [layout.js](../../../src/world/layout.js).

| What | Position |
|---|---|
| Outpost cliff | 12 m above the sea, facing west, with two bunkers at the edge |
| Hill | 28 m |
| Waterfall | South-west side of the Mountain, facing south, at (350, 245); falls about 18 m into the pool |
| Pool | At (346, 256); deep enough to jump into safely |
| Ledge behind the waterfall | 14 m below the top of the falls, with a shallow recess where the mine entrance will go |
| Ladder | 5.5 m, on the main trail above the Mountain Wreck, so the summit needs it too |
| Gap | 2.5 m jump, on the side path to the waterfall |
| Narrow ledge | 17 m long and 0.9 m wide, just after the gap |

### Checked by script (`npm test`, all passed)

- Jetties to Plane is 245 m, about 70 seconds by Life Raft. The islands are at least 141 m apart.
- Every place can be walked to and back, including the ladder, gap, ledge and waterfall.
- The Jeep road grades are gentle: steepest 9% from the Bridge to the Outpost, and 12% from the Outpost to the Hill. They are clear of buildings, rocks and trees for 2 m either side of the middle.
- The Bridge is 4 m wide on both sides of its broken middle, which is too narrow for the Jeep until it is repaired.
- Mountain Wreck to the recess behind the waterfall takes 67 seconds without mistakes.
- A fall from the gap, ledge or ladder returns the player close to where they fell.
- There are no shortcuts round the adventure bits, and nowhere to get trapped.

### Checked in a browser on Paul's PC (Edge)

- Keyboard: ladder up and down, the running jump, and Rescue after a fall. Touch: the movement stick, simulated.
- Mouse look, and dragging to look when the browser refuses to capture the mouse.
- Mountain view test at 900 by 520 and at 1920 by 1080: 60 frames per second in both, up to 106 draw calls and 157,000 triangles. Draw calls are slightly over the target of about 100 and under the 150 ceiling.

### Not checked in this ticket

- A real phone or iPad, or browsers other than Edge.
- The hosted page itself. The same file was checked on the PC.
- Driving a Jeep. There is no Jeep yet, so only the road slopes are checked.

### How to try it

- **Computer:** run `npm run build`, then open `dist/lukes-island.html`.
- **iPad:** open the private page <https://claude.ai/artifact/2GKzvnVYMumHzreAqUGQUj> signed in as Paul.
