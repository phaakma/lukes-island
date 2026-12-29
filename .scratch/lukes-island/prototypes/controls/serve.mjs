// Serves only controls.html, for a phone or tablet on the same Wi-Fi.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os';
http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(fs.readFileSync(new URL('controls.html', import.meta.url))); }).listen(8124, () => {
  for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:8124`); });
