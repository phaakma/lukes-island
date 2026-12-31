# Developer details

Luke's Island is written in plain JavaScript with [three.js](https://threejs.org/), and bundled by [esbuild](https://esbuild.github.io/) into one HTML file.

## Build and play locally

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

Every push to `main` runs [a workflow](../.github/workflows/pages.yml) that tests and builds the game, then publishes it to [GitHub Pages](https://phaakma.github.io/lukes-island/). If a test fails, the published game stays as it was.

In a fork, set **Settings > Pages > Source** to **GitHub Actions** first.

## Where things are

| Doc | What it covers |
|---|---|
| [Architecture](dev/architecture.md) | How the parts fit together, and the terms used |
| [Movement](dev/movement.md) | Physics, vehicles and collisions |
| [Gameplay](dev/gameplay.md) | Quests, items, words and saves |
| [World](dev/world.md) | Islands, buildings, rooms and maps |
| [Rendering](dev/rendering.md) | How it all looks |
| [Interface](dev/interface.md) | Controls, menus, sound and films |
| [Testing](dev/testing.md) | The scripted player and its tests |

They give away the secrets of the game.
