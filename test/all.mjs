// Runs every scripted check, four at a time, and prints only what failed unless asked with -a.
import { spawn } from 'node:child_process';
const jobs = [['walk'], ...['main', 'endings', 'mine', 'out of the water', 'sea', 'under', 'outpost fun', 'bouncing', 'solid things', 'jetty crane', 'jeep anywhere', 'beach party', 'rules', 'river', 'parachute', 'walking'].map(k => ['play', k])], all = process.argv.includes('-a'); let bad = 0;
const run = ([f, ...a]) => new Promise(done => { let out = ''; const t = Date.now(), c = spawn(process.execPath, ['test/' + f + '.mjs', ...a]); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => { if (code) bad++; const n = (out.match(/^ok/gm) || []).length; console.log(`${code ? 'FAILED' : 'passed'}  ${[f, ...a].join(' ')}: ${n} checks, ${((Date.now() - t) / 1000).toFixed(0)} s`); if (code || all) console.log(all ? out : out.split('\n').filter(l => l && !l.startsWith('ok')).join('\n')); done(); }); });
const next = async () => { while (jobs.length) await run(jobs.shift()); };
await Promise.all([1, 2, 3, 4].map(next)); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exitCode = bad ? 1 : 0;
