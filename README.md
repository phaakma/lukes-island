# Luke's Island

A first-person island adventure that runs in a web browser, on a computer, phone or tablet. It is built with [three.js](https://threejs.org/) from a map drawn by Luke.

The game is in progress. So far you can explore the islands; there are no missions yet.

## Build and play

You need [Node.js](https://nodejs.org/).

```
npm install
npm run build
```

Open `dist/lukes-island.html` in a desktop browser. The whole game is in that one file.

To play on a phone or tablet on the same Wi-Fi, run `npm run serve` and open one of the addresses it prints.

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD | Left thumb |
| Look | Mouse | Right thumb |
| Run | Shift | Run button |
| Jump | Space | Jump button |

Walk into a ladder to climb it. Walk into the sea to launch the life raft.

## Test

`npm test` walks the island by script and checks that every place can be reached.
