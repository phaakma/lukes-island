# Walkable greybox of Luke's map

Type: prototype
Status: resolved
Assignee: Paul Haakma
Blocked by: 01
Map: [Luke's Island](../map.md)

## Question

How big should the islands be, and does Luke's map feel right to walk around?

Build a rough, untextured version of both islands with every place in Luke's drawing, including the Bridge, with walking on desktop and touch. Try it on Paul and Luke's own phone or tablet.

Must settle: walking times that suit a 60 to 90 minute game, the distance to the Home Island, and whether the view from the Mountain runs smoothly on a phone.

## Progress

Prototype built on 30 December 2026: [Island greybox](../prototypes/greybox/README.md), also on a [private page](https://claude.ai/artifact/LQxZ167kH4B22k2Uf38XSa) for phones. The result is in the Answer below.

| Size | Mainland length | Estimated travel, knowing the way | Estimated travel while exploring | Life Raft crossing, as drawn |
|---|---|---|---|---|
| Small | 1.0 km | 17 min | 26 min | 1:45 |
| Medium | 1.5 km | 25 min | 39 min | 2:38 |
| Large | 2.0 km | 33 min | 52 min | 3:30 |

- **Speeds used:** walk 3 m/s, run 6, Life Raft 3.5, Boat 9, Jeep 9. "While exploring" assumes 2.5 times the direct distance on foot. These are judgement, not measurements.
- **Tested by script:** every place, including the summit, can be reached on foot at all three sizes.
- **Interpretation:** the Mountain is drawn side-on in a thin strip, so its slopes were extended south around the top of the river. Heights are invented.
- **Load:** the scenery setting "Like the game" reached 95 draw calls and 153,000 triangles on the Mountain, shadows included, within the working budget. "Heavy" reached 99 and 349,000.

## Answer

Agreed with Paul and Luke, 30 December 2026, after trying the prototype.

- **Island size:** Small. One unit on the redrawn map is one metre, so the Mainland is about 1 km long.
- **Sea crossing:** about two thirds of the distance as drawn. That is about 245 m from the Jetties to the Plane: 70 seconds by Life Raft, 27 by Boat. The islands stay at least 140 m apart.
- **Outpost:** it guards the west, so it must look out to sea. The buildings stand on a rise. A couple of bunkers sit at the edge of a cliff 10 to 15 m above the ocean, facing west. (First suggested as 50 to 75 m, then lowered by Paul the same day so the Jeep can drive up easily and the Hill can stay as it is.) No trees block the view. The prototype has none of this; it goes into the final island.
- **Frame rate:** the Mountain view runs smoothly on an iPad and a laptop, even with "Heavy" scenery. See the results below.

### Mountain view results, Small island

| Device | Scenery | Average | Slowest 5% | Worst frame | Draw calls | Triangles | Minutes open |
|---|---|---|---|---|---|---|---|
| iPad | Like the game | 120 fps | 111 fps | 11 ms | 95 | 152,000 | 1 |
| iPad | Heavy | 120 fps | 111 fps | 19 ms | 96 | 314,000 | 2 |
| Laptop, Edge | Like the game | 60 fps | 59 fps | 17 ms | 96 | 154,000 | 16 |
| Laptop, Edge | Heavy | 60 fps | 59 fps | 17 ms | 98 | 322,000 | 17 |

iPad screen 1366 x 844, pixel ratio 1.5 of 2. Laptop screen 1910 x 995, pixel ratio 1, Intel Iris Xe graphics.

### Assumptions, not discussed

- The crossing was judged on the Small island with the distance set to "As drawn".
- Everything else about the layout felt right, as nothing else was raised.

### What this asks of other work

- **Game length:** travel is now estimated at about 24 minutes while exploring, so searching, puzzles, repairs and the Diamond Mine must fill the rest of the 60 to 90 minutes.
- **Outpost road:** the cliff edge is about 260 m from the Bridge, so the climb is gentle for the Jeep, averaging about 1 in 20.
- **Hill:** stays at about 28 m, still clearly higher than the Outpost cliff.
- **Phones:** no phone has been tested, nor a long session on the iPad. Carried to [Hosting and supported devices](08-hosting-and-supported-devices.md).
