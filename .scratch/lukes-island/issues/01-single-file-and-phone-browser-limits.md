# Single-file and phone browser limits

Type: research
Status: resolved
Map: [Luke's Island](../map.md)

## Question

What do current three.js and mobile browsers allow for one self-contained HTML game, and what limits must the build respect?

Cover:

- bundling three.js, models, textures and sounds into one file, and a sensible size limit
- opening from `file://` compared with hosted, on desktop, iOS and Android
- fullscreen, orientation, pointer lock, audio unlock and multi-touch
- how reliable on-device saving is, including `file://` and iOS storage eviction
- a realistic performance budget for a mid-range phone, given long views from the Mountain and in flight

Findings go in `../research/single-file-and-phone-browser-limits.md`.

## Answer

Full findings and sources: [research](../research/single-file-and-phone-browser-limits.md). Nothing was run on a real phone, tablet or Mac.

- **Desktop:** one self-contained file opens directly and works in Chrome, Edge and Firefox on Windows (tested headless). Everything must be inlined.
- **iPhone and iPad:** opening the file from the Files app reportedly runs no JavaScript, so a hosted HTTPS copy is needed. Opening it locally on Android is uncertain.
- **Offline on touch devices:** dependable offline play needs a small separate service worker file beside the game.
- **Saves:** Safari can delete them after seven days of Safari use without visiting the game. Adding the game to the Home Screen first avoids that rule.
- **Touch limits:** do not depend on fullscreen, orientation lock or pointer lock. Use a "turn your device" screen and a "Tap to play" button.
- **Working budget (judgement, not sourced):** 10 MB file, 20 MB ceiling; on a mid-range phone 30 fps, about 100 draw calls and 100,000 to 200,000 triangles per frame.
- **Renderer:** `WebGLRenderer`; avoid mirror-style water on phones.
