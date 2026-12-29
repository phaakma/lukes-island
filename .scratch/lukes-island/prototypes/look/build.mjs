// Uses the game's own node_modules and island, so run `npm install` in the repo root first.
import { build } from 'esbuild'; import fs from 'node:fs';
const at = p => new URL(p, import.meta.url);
const r = await build({ entryPoints: [at('src/main.js').pathname.replace(/^\/(\w:)/, '$1')], bundle: true, minify: true, format: 'esm', write: false, target: 'es2022' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
fs.writeFileSync(at('look.html'), fs.readFileSync(at('src/page.html'), 'utf8').replace('/*BUNDLE*/', () => js));
console.log('look.html', (fs.statSync(at('look.html')).size / 1024).toFixed(0) + ' KB');
