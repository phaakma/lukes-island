// Serves only the built game, for a phone or tablet on the same Wi-Fi.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';

const file = new URL('../dist/lukes-island.html', import.meta.url);
http.createServer((_, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(fs.readFileSync(file));
}).listen(8123, () => {
  for (const a of Object.values(os.networkInterfaces()).flat())
    if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:8123`);
});
