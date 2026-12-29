// Prototype build. Uses esbuild and three from the repo root, and the real island from the root src folder.
import { build } from 'esbuild'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const here = p => fileURLToPath(new URL(p, import.meta.url));
const r = await build({ entryPoints: [here('src/main.js')], bundle: true, minify: true, format: 'esm', write: false, target: 'es2022' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
fs.writeFileSync(here('controls.html'), fs.readFileSync(here('src/page.html'), 'utf8').replace('/*BUNDLE*/', () => js));
console.log('controls.html', (fs.statSync(here('controls.html')).size / 1024).toFixed(0) + ' KB');
