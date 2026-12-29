# Controls test (prototype, throwaway)

For [Controls on desktop and touch](../../issues/04-controls-on-desktop-and-touch.md). Not production code.

A practice yard on the real runway, with one of everything the player has to do, and three sets of controls to swap between while playing.

- **Play:** double-click `controls.html` on a desktop. Phones and tablets need a web address.
- **Rebuild:** `npm install` in the repo root, then `node build.mjs` here. It uses the real island from the root `src` folder.
- **Phone on the same Wi-Fi:** `node serve.mjs`, then open the address it prints.

`src/schemes.js` holds the wording of each set of controls, `src/controls.js` reads the keys and touches, `src/yard.js` builds the yard and `src/main.js` runs it.

**Result:** Paul and Luke chose One button. The committed `controls.html` is the version they tried plus the Jeep windscreen fix, built before the Golden look went into the game. Rebuilding picks up the new look; that combination builds but has not been tested.
