# Luke's Island

A first-person island adventure that runs in a web browser. You are Luke, a pilot in the 1950s, and a storm has thrown your seaplane onto a tiny island. Explore, find the missing parts, mend the plane and fly home.

Map and story by Luke. Built with [three.js](https://threejs.org/).

There are no enemies and you cannot lose. The story takes about 60 to 90 minutes, and there is plenty to find along the way. The game saves by itself on your device.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Walk | WASD or arrows | Left thumb |
| Look | Mouse | Right thumb |
| Run | Hold Shift | Push the left thumb further out |
| Jump | Space | Jump button |
| Duck | Hold C | Duck button |
| Everything else | E | The big button, which says what it will do |
| Journal and map | J and M | Buttons at the top |

Walk into a ladder to climb it, and into the water to launch the life raft. **How to play** in the menu covers the rest.

Stuck? Check the Journal, or choose **I'm stuck** in the menu to be moved somewhere safe.

## Devices

The game is tested in Microsoft Edge on a Windows computer. Touch controls are built in, but phones and tablets are not fully tested yet, so please report anything odd.

## Build and play

You need [Node.js](https://nodejs.org/) 24.

```
npm install
npm run build
```

Open `dist/lukes-island.html` in a desktop browser. The whole game is in that one file and works offline.

To play on a phone or tablet on the same Wi-Fi, run `npm run serve` and open one of the addresses it prints.

## Test

`npm test` plays the game by script, from the crash to the flight home.

## Publish

Pushing to `main` tests and builds the game, then publishes it to GitHub Pages. In the repository settings, set **Pages > Source** to **GitHub Actions** first.
