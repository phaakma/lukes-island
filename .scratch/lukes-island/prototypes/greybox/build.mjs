import { build } from 'esbuild'; import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false, target: 'es2022' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
fs.writeFileSync('greybox.html', fs.readFileSync('src/page.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('greybox.html', (fs.statSync('greybox.html').size / 1024).toFixed(0) + ' KB');
