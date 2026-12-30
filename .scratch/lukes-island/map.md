# Luke's Island

Label: wayfinder:map

## Destination

A finished, playable first-person three.js game, delivered as one self-contained HTML file: crash-land, repair the Boat, recover the five Plane Parts, repair the Plane and Escape, with the optional Diamond Mine. It plays on desktop and on phones and tablets.

## Notes

- **This effort includes execution.** It overrides wayfinder's planning-only default: building the game is part of the map. Build in stages, with the main story playable before the Diamond Mine is added.
- **Tracker:** local Markdown. Tickets are in `issues/`, with `Type:`, `Status:` and `Blocked by:` lines. Resolve by adding an `## Answer`, setting `Status: resolved`, and adding a line to Decisions so far.
- **Source material:** [Luke's Map, redrawn](../../docs/pictures/lukes-map.svg), traced from Luke's original drawing; use its coordinates for the island layout. Vocabulary: [CONTEXT.md](CONTEXT.md), kept here and not at the repo root because it contains spoilers.
- **Public repo rules:** these planning files may be public, but keep spoilers inside `.scratch/`. The main README must contain no spoilers and must not point to them. Never commit original camera photos, which can carry location data. Commit with the repo's GitHub noreply email.
- **Skills:** grilling and domain-modeling for grilling tickets; prototype for prototype tickets.
- **People:** Paul and Luke answer together. Keep questions short, concrete and jargon-free.

Settled while charting:

- One HTML file with everything inlined, working offline; separate source files plus a build step. iPhone and iPad use the hosted copy; see [Hosting and supported devices](issues/08-hosting-and-supported-devices.md).
- Hosted publicly on GitHub Pages from a public GitHub repo.
- Desktop (keyboard and mouse, WASD, run, jump, duck, climb) and touch. An explanation of the controls is required.
- Single player, family friendly, no enemies or death. Rescue returns the player to a safe spot with progress kept.
- Outpost machine guns can be fired, for fun only.
- 60 to 90 minutes per playthrough, autosaved on the device.
- Stylised low-poly look with good lighting and water.
- First crossing by Life Raft. The Boat needs three Boat Parts; the Boat Key is in an Outpost building.
- Small Plane Parts are carried by hand; the engine and left wing need the Jeep to reach the Jetties, then the Boat.
- Simple, forgiving flying. A crash returns the player to the water by the Home Island with the Plane still repaired.
- Guidance is the Journal plus Luke's Map, restyled as a soldier's army map; see [Story, clues and Luke's Map](issues/10-story-and-lukes-map.md). No arrows pointing to answers.
- Diamond clues: one or two diamonds in the Hangars, and a soldier's cryptic poem hidden at the Outpost.

## Decisions so far

- [Single-file and phone browser limits](issues/01-single-file-and-phone-browser-limits.md) — one file works on desktop; iPhone and iPad need a hosted copy; sets a working size and performance budget.
- [Quest chain and item locations](issues/02-quest-chain-and-item-locations.md) — every item placed; battery starts the Jeep, planks fix the Bridge, about three Boat trips; Luke's Map is in a crate on the Home Island.
- [The Diamond Mine](issues/09-diamond-mine.md) — an 1800s mine found later by soldiers; easy climb, ledge behind the waterfall, ore-cart puzzle, unlimited diamonds; they change only the ending, which shows Luke's Airline.
- [Walkable greybox of Luke's map](issues/03-walkable-greybox-of-lukes-map.md) — Small island, about 1 km long; sea crossing two thirds of the drawn distance; Outpost bunkers on a 10 to 15 m west-facing cliff; runs smoothly on an iPad and a laptop.
- [Story, clues and Luke's Map](issues/10-story-and-lukes-map.md) — the player is Luke, in the 1950s; Private Finch drew the army-style map and wrote the poem; the Parts List is Luke's own, shown at the start; all key wording is agreed.
- [Build the final island](issues/11-build-the-final-island.md) — the real terrain is built and approved: 12 m Outpost cliff, waterfall on the south-west of the Mountain, with the ladder, gap and narrow ledge on the way.
- [Controls on desktop and touch](issues/04-controls-on-desktop-and-touch.md) — one button does whatever makes sense and says so on its label; left thumb moves and drives, right thumb looks; the Jeep's windscreen must not block the view.
- [Look of the island](issues/05-look-of-the-island.md) — Golden: smooth shapes, warm light and soft foam; always sunny until the ending's sunset; released to beta testers without full phone testing.
- [Hauling with the Jeep and Boat](issues/06-hauling-with-the-jeep-and-boat.md) — small parts are loaded by hand, the engine and left wing by winch and crane; the menu brings back a stuck vehicle.
- [Flying and the Escape](issues/07-flying-and-the-escape.md) — sightseeing is allowed; the ending plays more than one kilometre out; Keep exploring returns to just before take-off.
- [Hosting and supported devices](issues/08-hosting-and-supported-devices.md) — published from `main` to GitHub Pages by a workflow; no offline copy on phones.
- [Surprises](issues/12-surprises.md) — Wreck names, beach party, beach balls, sea cave, river ride, parachutes and something under the Outpost.

## Not yet specified

- **Playtest:** a full playthrough by Paul and Luke on a computer, then on a tablet and phones. The decisions in tickets 06, 07, 08 and 12 need their agreement.
- **Sound levels:** effects and music are made in code and need a listen.
- **Phone speed:** some views are over the triangle aim and the draw call ceiling, so check them on a real phone.

## Out of scope
