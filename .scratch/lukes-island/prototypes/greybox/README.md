# Island greybox (prototype, throwaway)

Answers [Walkable greybox of Luke's map](../../issues/03-walkable-greybox-of-lukes-map.md). Not production code.

- **Play:** double-click `greybox.html` on a desktop. Phones and tablets need a web address.
- **Rebuild:** `npm install`, then `npm run build`.
- **Check every route by script:** `npm test`.
- **Phone on the same Wi-Fi:** `npm run serve`, then open the address it prints.

`src/world.js` holds the island shape, sizes, speeds and routes. `trace.mjs` made `src/trace.json` from the redrawn map.
