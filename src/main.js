import { buildWorld } from './world/world.js';
import { makeRooms } from './world/rooms.js';
import { makeGame } from './game/game.js';
import { makeStage } from './render/stage.js';
import { makeControls, coarse } from './input.js';
import { makeUI } from './ui.js';
import { makeFullscreen } from './fullscreen.js';
import { makeSound } from './sound.js';
import { makeFilms } from './film.js';
import { BOOKMARKS } from './game/bookmarks.js';
import { caveDot, caveMap } from './cavemap.js';

const $ = id => document.getElementById(id), query = new URLSearchParams(location.search), testing = query.has('test');
const keep = { get(k) { try { return localStorage.getItem('lukes-island-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('lukes-island-' + k, v); return true; } catch { return false; } }, wipe(k) { try { localStorage.removeItem('lukes-island-' + k); } catch { /* nothing kept */ } } };
const settings = { music: 0.7, effects: 0.7, always: true, walk: 1, dev: false, speed: 1, invert: false, sticky: false, hints: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }; try { const { volume, dev, ...old } = JSON.parse(keep.get('settings') || '{}'); Object.assign(settings, volume === undefined ? {} : { music: volume, effects: volume }, old); } catch { /* use the usual ones */ } // Developer Mode is never kept: every refresh starts without it, even if an older version stored it

function begin() {
  const w = buildWorld(), rooms = makeRooms(), canvas = $('view');
  let stage; try { stage = makeStage(canvas, w, rooms, { touch: coarse, heavy: query.has('heavy') }); } catch (e) { console.error(e); $('loading').textContent = 'Sorry, this device cannot draw the island. Try another browser or a newer device.'; return; }
  const sound = makeSound(w, settings); let cave = '', playing = false, refused = false, saveAt = 0, mode = 'title';
  const g = makeGame(w, rooms, event), { view } = g;
  const controls = makeControls(canvas, view, { action: doIt, menu: () => { if (playing) openMenu(); }, device: () => document.body.classList.toggle('touch', controls.device === 'touch'), refused: () => { refused = playing; } });
  const films = makeFilms(stage, g, sound, () => ui);
  const ui = makeUI(settings, {
    play: () => resume(true), fresh, close: () => (mode === 'title' ? title() : resume()), title, tick: () => sound.play('click'), touch: () => controls.device === 'touch',
    setting: k => { useSettings(); keep.set('settings', JSON.stringify({ ...settings, dev: undefined })); if (k === 'effects') sound.play('click'); }, stuck: what => { resume(); g.stuck(what); controls.calm(); }, safe: code => { const ok = g.trySafe(code); if (ok) resume(); return ok; },
    cave: () => { cave ||= caveMap(rooms.mine); return g.S.space === 'mine' ? cave.replace('</svg>', caveDot(g.p) + '</svg>') : cave; }, picture: (m, c) => stage.picture(g, m, c),
    lever: n => { if (playing) { sound.wake(); g.lever(n); } },
    dial: (id, by) => { if (playing) { sound.wake(); g.dial(id, by); } },
    visit: i => { if (mode === 'title') { if (keep.get('save')) resume(true); else { films.stop(); g.start(); mode = 'play'; resume(); } } else resume(); if (!playing) return; g.visit(BOOKMARKS[i]); ui.fade(0.6); save(); },
    skip: () => films.skip(), again: fresh, dress: (id, v) => { g.dress(id, v); save(); }, explore: () => { films.stop(); g.keepExploring(); mode = 'play'; resume(); ui.fade(1.2); save(); },
  });
  const useSettings = () => { controls.speed = settings.speed; controls.invert = settings.invert; controls.sticky = settings.sticky; g.pace = Math.max(0.5, Math.min(3, settings.walk)); if (!settings.dev) g.soar(false); $('devmark').hidden = $('fly').hidden = !settings.dev; sound.volume(); }; useSettings();
  for (const n of ['pointerup', 'keydown']) addEventListener(n, () => sound.wake()); // browsers allow sound only after a press
  document.body.classList.toggle('touch', coarse); makeFullscreen();

  // ---- playing and pausing ----
  const pause = () => { playing = false; controls.active = false; controls.clear(); controls.unlock(); sound.pause(true); };
  const resume = first => {
    if (first === true) { films.stop(); mode = 'play'; try { g.load(keep.get('save')); } catch (e) { console.warn(e); return fresh(); } ui.fade(0.9); }
    ui.hide(); if (g.S.mode === 'safe') g.stop(); playing = true; refused = false; controls.active = true; behind = 0; sound.wake(); sound.pause(false); controls.lock();
  };
  function fresh() { films.stop(); keep.wipe('save'); mode = 'film'; ui.hide(); $('hud').hidden = true; sound.wake(); sound.pause(false); g.start(); films.opening(() => { mode = 'play'; save(); pause(); ui.book(g, 'pages'); }); }
  function title() { save(); pause(); if (!g.S) g.start(); mode = 'title'; ui.title(!!keep.get('save')); films.title(); }
  function openMenu() { pause(); save(); ui.menu(g); }
  function openBook(tab) { pause(); ui.book(g, tab); }
  function save() { if (!g.S || mode !== 'play' || g.ended) return; saveAt = 0; keep.set('save', g.save()); }
  function doIt(name, by) { if (!playing) return; sound.wake(); if (name === 'dial') return void (g.S.mode === 'sub' && g.dial(...by)); if (name === 'act') g.act(); else if (name === 'journal') openBook('pages'); else if (name === 'map') openBook('map'); else if (name === 'fly' && settings.dev) { g.soar(); controls.calm(); } }
  $('journal').onclick = () => openBook('pages'); $('mapbtn').onclick = () => openBook('map'); $('open').onclick = openMenu;
  { const b = $('fly'); let at = -999; b.addEventListener('pointerdown', e => { e.preventDefault(); at = e.timeStamp; doIt('fly'); }); b.addEventListener('click', e => { b.blur(); if (e.detail === 0 && e.timeStamp - at > 700) doIt('fly'); }); } // on the press, so that it works while the other thumb steers
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (playing) openMenu(); sound.hidden(true); } else sound.hidden(false); });

  // ---- what the game says has happened ----
  function event(name, d, far) {
    stage?.event(name, d, g); sound.event(name, d, g, far);
    if (name === 'say') ui.say(d.text, d.seconds); else if (name === 'start') { stage.reset(g); controls.clear(); ui.quiet(); ui.unread(false); }
    else if (name === 'journal') { ui.unread(true); save(); } else if (name === 'note') { pause(); ui.note(d); } else if (name === 'safe') { if (d) { pause(); ui.safe(); } }
    else if (name === 'bracelet') { pause(); ui.wear(); } else if (name === 'fade') ui.fade(0.8); else if (name === 'rescue') { ui.fade(1.3, 'Back to safety'); controls.calm(); } else if (name === 'mode') { controls.calm(); saveSoon = 1; } else if (name === 'found' || name === 'space') saveSoon = 1;
    else if (name === 'ending') { const e = d; pause(); mode = 'end'; $('hud').hidden = true; if (g.before) keep.set('save', g.before); sound.pause(false); films.ending(e, () => { ui.end(e.diamonds, e.giant, e.time); }); }
  }
  let saveSoon = 0;

  // ---- every frame ----
  const size = () => { stage.size(innerWidth, innerHeight); }; addEventListener('resize', size); size();
  let last = performance.now(), behind = 0; const review = { before() {}, after() {} };
  function frame(now) {
    requestAnimationFrame(frame); const ms = now - last, dt = Math.max(0, Math.min(ms / 1000, 0.1)); last = now; review.before(ms, dt);
    if (playing) {
      for (behind += dt; behind > 1 / 60 && playing; behind -= 1 / 60) { stage.before(g); g.step(controls.read(), 1 / 60); }
      if (controls.locked || controls.device === 'touch') refused = false; if (saveSoon && !(saveSoon = 0)) save(); if ((saveAt += dt) > 10) save(); if (playing) ui.hud(g, controls, refused);
    }
    films.update(dt); const live = playing || films.on; stage.update(g, view, live ? dt : 0, films.on ? films.time : clock += live ? dt : 0, playing ? Math.max(0, Math.min(1, behind * 60)) : 1, { calm: settings.calm });
    sound.update(g, view, dt, playing || films.on, films); review.after(stage.render(), ms);
  }
  let clock = 0;
  if (testing) import('./review.js').then(r => Object.assign(review, r.makeReview({ g, stage, controls, resume, films, start: () => { films.stop(); mode = 'play'; if (!g.S) g.start(); resume(); } })));
  title(); $('loading').remove(); requestAnimationFrame(frame);
  if (testing) window.island = { g, w, rooms, stage, controls, ui, films, sound, resume, pause, save, keep, set mode(v) { mode = v; }, get mode() { return mode; } };
}
setTimeout(begin, 30); // let the page draw first
