# Surprises

Type: task
Status: resolved
Map: [Luke's Island](../map.md)

## Question

Add the extras Paul and Luke asked for on 30 December 2026.

## Answer

- **Names on the Wrecks:** Holly Dolly, The Talianator, Sophia's Revenge and Nic Cage.
- **Beach party:** marquee, tiki bar, loungers and volleyball on the beach west of the river mouth.
- **Beach balls:** a hidden lever in an Outpost bunker drops hundreds as target practice. They pop when shot, can be carried and thrown, and float down the river. They bounce off each other and off everything drawn: shapes in `src/world/bounce.js`, moving things in `src/game/movers.js`. Luke and the Jeep use the simpler `solids`, plus the trees and rocks in `src/world/stuff.js`.
- **Under the Outpost:** there is something there, with three ways in. What it holds is for Paul and Luke to discover, so it is not written down here.
- **Sea cave:** reached by Life Raft or Boat through the north cliff, with a climb up to the Diamond Mine and diamonds on the way.
- **River ride:** stepping into the river launches the Life Raft. It goes over every fall and down to the sea, with no Rescue.
- **Parachutes:** two in the Hangars and one at the Mountain Wreck. Jumping, not walking, off the summit opens one. It can be steered, sinks slowly enough to reach Home Island, and is lost on landing. A landing on water launches the Life Raft. They are a secret: not in How to play, the README or `docs/`.

Settled by Paul (30 December 2026):

- A used parachute goes straight back to where it was found.
- Heavy Plane Parts cannot ride the river in the Life Raft.
- The Boat can go up the river, under the Bridge, as far as the foot of the falls. Luke gets out at the Jetties, beside the Plane and in the sea cave. A small Jetty on the west bank, 15 m south of the Bridge, was added for this.
- The theme music plays all the time unless turned off in Settings, which has separate sliders for music and effects.
- **Developer Mode:** a long press on the Settings title asks for a password, which is in `src/ui.js`. It shows Developer Options in Settings, keeps a faint watermark on the screen, and stays on until it is left from the same place. It replaced five clicks on the title (31 December).
- Developer Options has a walking speed slider, from 0.5 to 3. Shift doubles whatever is set. It counts only in Developer Mode.
- In Developer Mode a Fly button, or L, lets Luke fly like Superman (`src/game/soar.js`). Out of doors he passes through trees and buildings. In a room the walls stop him.
- Developer Options also has picture bookmarks, grouped by island, that jump straight to the main places. One of them is the Submarine Base, which Paul asked for on 31 December in place of the top of the ladder. The others never mention the cave or anything underground.
- The Jeep can park at the foot of the Mountain ladder.

## Build record

- **By script (`npm test`):** every item above except how it looks.
- **In Edge on Paul's PC:** pictures of every place, the opening, saving and continuing, the ending and Keep exploring, with no errors. 60 frames per second; up to 157 draw calls, slightly over the ceiling of 150, and up to 256,000 triangles, over the aim of 200,000.
- **Touch:** layouts checked at phone sizes on the PC. No real phone or tablet has been tried.
- **Sound:** runs without errors, but nobody has listened to it.
