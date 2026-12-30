# Story, clues and Luke's Map

Type: grilling
Status: resolved
Assignee: Paul Haakma
Blocked by: 09
Map: [Luke's Island](../map.md)

## Question

How is the story told from crash to Escape?

Must settle: the opening crash, the ending with and without diamonds, the wording of the poem, Journal and area clues, whether the [first redraw of Luke's Map](../../../docs/pictures/lukes-map.svg) suits the game, and whether it shows the player's position. Item places and clue rules are in [Quest chain and item locations](02-quest-chain-and-item-locations.md).


From [The Diamond Mine](09-diamond-mine.md): the three endings and why the soldier left the diamonds are settled. This ticket still has to write the soldier's last note and the endings, and confirm whether the player is Luke, since the final picture shows Luke's Airline.

## Answer

Agreed with Paul and Luke, 30 December 2026. Words in quotes or block quotes are the agreed game text.

### Setting and voice

- The player is Luke, the pilot. It is the 1950s, about ten years after the soldiers left.
- The story is written only, with no spoken voices. Luke's Journal remarks are short, cheerful and funny; the soldiers' notes are more mysterious.
- One soldier, Private Tom Finch (a made-up name), drew Luke's Map and wrote the poem and the last note. The crate holding the map fell off the boat when the soldiers left in a hurry.

### Opening

About 30 seconds, seen from the cockpit, and skippable. A storm hits, the engine coughs, the island appears, there is a splash, then black. Luke wakes on the beach in sunshine.

The Journal's first page then appears, handwritten, even if the crash was skipped. It holds the Parts List:

> Well, that could have gone better. The storm has thrown my plane onto a tiny island. I'm fine. The plane isn't. I've had a good look, and I need:
>
> 1. left wing
> 2. engine
> 3. cockpit door/window
> 4. propeller
> 5. radiator
>
> There's a bigger island across the water. Maybe I can find some parts there.

### Luke's Map

- **Look:** the army map, style C in [the comparison](../prototypes/map-styles/compare.png); see [the drawing](../prototypes/map-styles/c-army-map.svg). It uses Luke's own lines and lettering, with grid squares, a compass, blue sea, a torn, stained edge and a "TOP SECRET" stamp.
- **Shows only what a soldier knew:** no Plane, no Parts List, nothing about where Plane Parts are, and no waterfall or Diamond Mine.
- **Label:** "Home Island" stays. The soldiers named it, as the first land they saw when sailing in.
- **Position:** no "you are here" marker. Places Luke has visited get a pencil tick.

### Clues

| Where | What it says | Points to |
|---|---|---|
| Boat | "Key's at the Outpost. Spark plug's in the Hangar for cleaning. Fuel's in the shed." | Boat Parts |
| Jeep | "Battery flat AGAIN. Spare's at the Airfield." | Battery |
| Bridge sign | "NO VEHICLE ACCESS. Awaiting repairs." | The Bridge needs mending. It does not say where the planks are |
| Hangar logbook | "Lost two today. One down on the Hill, one low on the Mountain. Both crews safe." | Left wing, propeller |
| Wreck by the runway | "Engine's on the stand in the Hangar. Radiator's gone to the Outpost for mending." | Engine, radiator |

- The cockpit door/window has no clue, because it is on the runway Wreck itself.
- Luke notices that the Wrecks are the same type as his Plane, which explains why the parts fit.

### Journal

- It copies in each clue found and crosses off things found.
- After about 10 minutes with nothing new, Luke writes a gentle nudge, such as "I haven't looked around the Outpost properly yet."

### The poem

> Where the old giant wears his cap of stone,
> He weeps all day, but not alone.
> Step behind his curtain of tears,
> Where stars have slept a thousand years.

The giant is the Mountain, the tears are the waterfall and the stars are the diamonds.

### The last note, in the Diamond Mine

> We sail in an hour. The Sergeant says take only what we need, and nobody needs stars. If you followed my poem, well done. Take some. Leave some for the next explorer. T. Finch

### Endings

- **No diamonds:** the island shrinks behind the Plane at sunset, then the last Journal page: "Five parts, one leaky boat and a very old Jeep. She flies! Next stop: home. And a sandwich."
- **Only Clue Diamonds:** the same, with the diamonds on the dashboard and the extra line "I wonder where these came from…"
- **Diamonds from the mine:** diamonds roll around the cockpit, then a picture of Luke's Airline: a gleaming seaplane, a red carpet on the jetty, Luke in a captain's hat, and Private Finch's poem framed on the wall. Caption: "LUKE'S AIRLINE. First class only. Now boarding."
- **Afterwards:** short credits with "Map and story by Luke", then "Play again" or "Keep exploring", which returns the player to just before take-off.

### Assumptions, not discussed

- The sunset belongs to the ending only. Whether time passes on the island is for [Look of the island](05-look-of-the-island.md).
- The map drawing uses costly SVG effects, so the build should turn it into a flat picture first.
