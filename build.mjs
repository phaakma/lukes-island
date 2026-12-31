// Bundles everything into one HTML file that can be opened directly.
import { build } from 'esbuild';
import fs from 'node:fs';

const result = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false, target: 'es2022', loader: { '.jpg': 'dataurl', '.svg': 'dataurl' } });
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const page = fs.readFileSync('src/page.html', 'utf8').replace('/*BUNDLE*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/lukes-island.html', page);
console.log(`dist/lukes-island.html ${(page.length / 1024).toFixed(0)} KB`);
