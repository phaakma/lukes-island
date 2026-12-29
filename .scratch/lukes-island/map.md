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

- One HTML file with everything inlined, working offline; separate source files plus a build step. **Under review:** this does not hold on iPhone and iPad, which will use the hosted copy; see [Hosting and supported devices](issues/08-hosting-and-supported-devices.md).
- Hosted publicly on GitHub Pages from a public GitHub repo.
- Desktop (keyboard and mouse, WASD, run, jump, duck, climb) and touch. An explanation of the controls is required.
- Single player, family friendly, no enemies or death. Rescue returns the player to a safe spot with progress kept.
- Outpost machine guns can be fired, for fun only.
- 60 to 90 minutes per playthrough, autosaved on the device.
- Stylised low-poly look with good lighting and water.
- First crossing by Life Raft. The Boat needs three Boat Parts; the Boat Key is in an Outpost building.
- Small Plane Parts are carried by hand; the engine and left wing need the Jeep to reach the Jetties, then the Boat.
- Simple, forgiving flying. A crash returns the player to the water by the Home Island with the Plane still repaired.
- Guidance is the Journal plus Luke's map redrawn in his style. No arrows pointing to answers.
- Diamond clues: one or two diamonds in the Hangars, and a soldier's cryptic poem hidden at the Outpost.

## Decisions so far

- [Single-file and phone browser limits](issues/01-single-file-and-phone-browser-limits.md) — one file works on desktop; iPhone and iPad need a hosted copy; sets a working size and performance budget.
- [Quest chain and item locations](issues/02-quest-chain-and-item-locations.md) — every item placed; battery starts the Jeep, planks fix the Bridge, about three Boat trips; Luke's Map is in a crate on the Home Island.

## Not yet specified

- **Staged build tickets:** the slices of the real build, once the greybox is settled.
- **Set dressing:** the contents of the Airfield, Outpost, Jetties and Hill, including the Wrecks and machine guns.
- **Sound:** effects, ambience and music, within the single-file size limit.
- **Saving:** exactly what is stored, and how a player restarts.
- **Final testing:** a full playthrough on each kind of device.

## Out of scope
