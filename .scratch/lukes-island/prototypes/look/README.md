# Look of the island (prototype, throwaway)

For [Look of the island](../../issues/05-look-of-the-island.md). Not production code.

The real Home Island beach, with the damaged Plane, fir trees and sea, in three looks to swap between: A Crisp, B Golden and C Storybook. [compare.png](compare.png) shows them side by side.

- **Play:** double-click `look.html` on a desktop. Phones and tablets need a web address.
- **Swap looks:** the buttons at the bottom, or keys 1, 2 and 3. The buttons at the top jump between places and repair the Plane.
- **Rebuild:** `npm install` in the repo root, then `node build.mjs` here. It uses the real island from the root `src` folder as it was at commit 2735551. The game has changed since, so a rebuild from newer code may not match.
- **Phone on the same Wi-Fi:** `node serve.mjs`, then open the address it prints.

`src/looks.js` holds each look's colours, light, land and trees. `src/seasky.js` draws the sea and sky, `src/plane.js` and `src/shapes.js` build the models, and `src/main.js` runs it.
