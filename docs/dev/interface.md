# Interface, controls, sound and films

Paths are under `src`. None of this has automated tests; see "Seeing a change" in `testing.md`.

## Files

| File | Holds |
|---|---|
| `page.html` | All HTML and CSS. Search for the element's `id` |
| `ui.js` | HUD, Journal and maps, notes, the safe, menus, settings, Developer Mode |
| `input.js` | Keys, mouse and touch, read as one input object by `controls.read()` |
| `main.js` | Settings and their defaults, saving, pausing, `event`, `doIt` (one-press actions) |
| `sound.js` | Every sound, made in code with Web Audio |
| `songs.js` | Tunes as text, one symbol for each half beat |
| `film.js` | Title view, opening, endings; the last picture is in `render/tableau.js` |
| `fullscreen.js` | Full screen button |
| `cavemap.js` | The mine's map |
| `review.js` | Tools for `?test` |

## Recipes

**Change a key**: the key maps in `input.js`; the list players see is `HELP` in `game/text.js`; the hint on screen is `g.tip` in `game/game.js`.

**Add a touch button**: the element in `page.html`, when it shows in `ui.js` (search `setPad`), its action in `input.js` or `doIt`.

**Add a setting**: default in `settings` in `main.js`; an input with id `s-name` in `page.html`; its type in `FIELDS` in `ui.js`; then use `settings.name`.

**Add a sound**: an entry in `NOISES` in `sound.js`, played from the game with `g.on('sound', 'name')` (or `sound('name')` in `game/game.js`). A continuous sound, such as an engine, is a loop changed by sound.js's `update`.

**Change a tune**: `SONGS` in `songs.js`.

**Add a bookmark**: `LIST`, `ISLES` or `INSIDE` in `game/bookmarks.js`: name, where to stand, what to look at, how far to look up. Its picture is made by itself. Bookmarks must not give the main game's secrets away; the `bookmarks` test checks.

**Compasses**: there are two, drawn alike by `turnCompass` in `ui.js` (class `compass`). `#compass` is one of the submarine's instruments and always shows on board. `#mycompass` is Luke's own: it shows everywhere else once he has the `compass` item.

**Developer Mode**: long press on the Settings title, then the password (`PASSWORD` in `ui.js`). Flying itself is in `game/soar.js`.
