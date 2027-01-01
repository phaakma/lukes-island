// Everything written on the screen: hints, Luke's Journal, the map, notes, menus and settings.
import { AREAS } from './game/game.js';
import { ISLE_AREAS, NAMES } from './game/isles.js';
import { teaDoes, teaText } from './game/glass.js';
import { BOOKMARKS, isleOf } from './game/bookmarks.js';
import { DIALS, found } from './game/deep.js';
import { bearing, facing } from './game/subs.js';
import { onPaper, standing } from './game/whereabouts.js';
import { airText, diving } from './game/dive.js';
import { jetting } from './game/starship.js';
import { SIGHTS } from './world/deep.js';
import { clock, ENDING, HELP, ITEMS, LIST, PAGE_ONE, PAGES, NUDGES, POEM, timeTaken } from './game/text.js';
import { HOME_OFFSET } from './world/layout.js';
import mapPicture from './map.jpg';
import westPicture from './map-west.svg';
import northPicture from './map-north.svg';
import glassPicture from './map-glass.svg';

const $ = id => document.getElementById(id), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), lines = t => esc(t).replace(/\n/g, '<br>');
// A compass: the submarine's is one of its instruments, and the other is Luke's own, once he has found it. A bearing of null is in space, where the needle only wanders.
const COMPASS = '<span><u>N</u><u>E</u><u>S</u><u>W</u><i></i></span><b></b><small>Facing</small>';
const turnCompass = (c, f) => { const way = f ? f.deg : Math.round(performance.now() / 14) % 360; if (c.way !== way) { c.way = way; c.querySelector('i').style.transform = `rotate(${way}deg)`; } const mark = f ? f.mark : '?'; if (c.mark !== mark) { c.mark = mark; c.querySelector('b').textContent = mark; c.setAttribute('aria-label', f ? `Compass: facing ${f.name}` : 'Compass: there is no north up here'); } };
// Where each area's tick goes, in per cent of the picture. A box is the whole picture in map metres [x, y, wide, high]; the islands' come from tools/draw-maps.mjs.
const ticksOn = ([x0, y0, wide, high], areas) => areas.map(([name, , places]) => { const [x, y] = places[0], home = name === 'Home Island' ? HOME_OFFSET : [0, 0]; return [name, (x - home[0] - x0) / wide * 100, (y - home[1] - y0) / high * 100]; });
const MAPS = {
  luke: { picture: mapPicture, alt: 'An old army map of two islands', box: [130, 20, 790, 1220], ticks: ticksOn([130, 20, 790, 1220], AREAS), none: "I don't have a map. It would be handy if one washed up on the beach." },
  west: { picture: westPicture, alt: 'An old army map of Dragon Island', box: [27.4, -110.3, 858.2, 1325.4], ticks: ticksOn([27.4, -110.3, 858.2, 1325.4], ISLE_AREAS.west), none: "I don't have a map of this island. Maybe somebody left one lying about." },
  north: { picture: northPicture, alt: 'An old army map of Wolf Island', box: [3.1, -153.1, 873.8, 1349.4], ticks: ticksOn([3.1, -153.1, 873.8, 1349.4], ISLE_AREAS.north), none: "I don't have a map of this island. Maybe somebody left one lying about." },
  glass: { picture: glassPicture, alt: 'An old army map of Glass Island', box: [81.1, 24.2, 837.9, 1293.9], ticks: ticksOn([81.1, 24.2, 837.9, 1293.9], ISLE_AREAS.glass), none: "I don't have a map of this island. Maybe somebody left one lying about." },
};

export function makeUI(settings, on) { // on: play, fresh, resume, close, setting, stuck, title, safe, skip, again, explore, visit, picture, cave
  const ui = { open: null, cave: () => on.cave() }, panels = ['title', 'menu', 'book', 'note', 'safe', 'wear', 'how', 'set', 'sure', 'end']; let sayUntil = 0, unread = false, back = null, tab = 'pages', game = null, focusFrom = null, wasKeys = '', wasTime = '', wasTea = '', wasSub = '';
  ui.show = (id, from = null) => {
    if (!ui.open) focusFrom = document.activeElement; ui.open = id; back = from; for (const p of panels) $(p).hidden = p !== id; $('hud').hidden = !!id; document.body.classList.toggle('paused', !!id && id !== 'title' && id !== 'end');
    if (id) { const f = $(id).querySelector('[data-first]') || $(id).querySelector('button'); f?.focus({ preventScroll: true }); $(id).scrollTop = 0; } else focusFrom?.blur?.();
  };
  ui.hide = () => ui.show(null);
  ui.back = () => { if (!$('devask').hidden) return ask(false); if (!ui.open || ui.open === 'end' || (ui.open === 'title' && !back)) return; if (back) { const b = back; ui.show(b, b === 'sure' || b === 'menu' || b === 'title' ? null : null); } else on.close(); };

  // ---- the line of speech, hints and the thing in reach ----
  ui.say = (text, seconds) => { $('say').textContent = text; $('say').hidden = false; sayUntil = performance.now() + seconds * 1000 + text.length * 22; };
  ui.quiet = () => { sayUntil = 0; $('say').hidden = true; };
  let pages = null, wasPages = -1; ui.hud = (g, c, refused) => { pages = g.S.pages; if (pages.length !== wasPages) { wasPages = pages.length; $('backsub').hidden = !pages.includes('sub'); $('backbike').hidden = !pages.includes('bikeready'); }
    const time = diving(g) ? `Air ${airText(g)}` : clock(g.S.t); if (time !== wasTime) $('timer').textContent = wasTime = time;
    const tea = teaText(g); if (tea !== wasTea) { wasTea = tea; $('tea').hidden = !tea; $('tea').textContent = tea; $('tea').classList.toggle('bad', teaDoes(g) === 'poison'); }
    if (sayUntil && performance.now() > sayUntil) ui.quiet(); const T = c.device === 'touch', label = g.prompt(), tip = settings.hints ? g.tip(T) : '', m = g.S.mode, armed = m === 'gun' || (m === 'jeep' && g.mounted());
    { const u = m === 'sub' && g.sub, now = u ? [...DIALS.map(d => u.dials[d.id]), u.lever, u.sonarText, found(g), Math.round(-u.y), T].join('|') : ''; if (now !== wasSub) { wasSub = now; $('subdash').hidden = $('lever').hidden = !u; if (u) { const L = $('lever'); L.dataset.at = u.lever; L.setAttribute('aria-valuenow', u.lever); L.setAttribute('aria-valuetext', ['Down', 'Stay', 'Up'][u.lever + 1]); for (const k of L.querySelectorAll('kbd')) k.hidden = T; DIALS.forEach((d, i) => { const b = $('subdials').children[i], n = u.dials[d.id], last = d.marks.length - 1; b.querySelector('i').style.transform = `rotate(${-130 + n / last * 260}deg)`; b.querySelector('b').textContent = d.marks[n]; b.querySelector('small').textContent = d.name; b.setAttribute('aria-label', `${d.name}: ${d.marks[n]}`); b.querySelector('kbd').hidden = T; }); $('subinfo').textContent = [`Depth ${Math.max(0, Math.round(-u.y))} m`, `Seen: ${found(g)} of ${SIGHTS.length}`, u.sonarText].filter(Boolean).join('   '); } } }
    if (m === 'sub' && g.sub) turnCompass($('compass'), facing(g, g.sub));
    const mine = m !== 'sub' && g.has('compass'); $('mycompass').hidden = !mine; if (mine) { const q = standing(g); turnCompass($('mycompass'), q && bearing(q.yaw)); }
    const key = [label, tip, T, m, armed, g.p.mode, g.flying, refused].join('|'); if (key === wasKeys) return; wasKeys = key; $('fly').setAttribute('aria-pressed', !!g.flying);
    $('reach').hidden = T || !label || refused; if (label) $('reach').innerHTML = `<kbd>E</kbd> ${esc(label)}`; $('tip').hidden = !tip || refused; $('tip').textContent = tip; $('click').hidden = !refused;
    $('cross').hidden = ['jeep', 'bike', 'boat', 'plane', 'lounger', 'trolley', 'sub', 'dragon', 'dinghy'].includes(m); $('cross').classList.toggle('near', !!label && (m === 'foot' || m === 'wolf')); $('scope').hidden = m !== 'scope'; $('sight').hidden = !armed;
    // Jump has the corner, as in other games. The action button keeps its place when there is no Jump, so tapping Jump never sets it off.
    const walk = m === 'foot' && g.p.mode === 'foot', fly = m === 'foot' && (g.p.mode === 'fly' || g.p.mode === 'dive' || jetting(g)); c.setPad(!T ? [] : [armed ? { id: 'fire', label: 'Fire', at: [0, 0], big: true } : null, { id: 'act', label: label || 'Nothing here', at: [1.4, 0], big: true, off: !label }, walk || m === 'wolf' ? { id: 'jump', label: 'Jump', at: [0, 0], big: true, plain: true } : null, walk ? { id: 'duck', label: 'Duck', at: [0, 1.35] } : null, fly ? { id: 'up', label: 'Up', at: [0, 0], big: true, plain: true } : null, fly ? { id: 'down', label: 'Down', at: [0, 1.35] } : null].filter(Boolean));
  };
  ui.unread = v => { unread = v; $('journal').classList.toggle('new', v); };
  ui.fade = (seconds = 0.7, text = '') => { const f = $('fade'); f.textContent = text; f.style.transition = 'none'; f.style.opacity = 1; f.offsetWidth; f.style.transition = `opacity ${seconds}s ease-in`; f.style.opacity = 0; };
  ui.dark = v => { const f = $('fade'); f.textContent = ''; f.style.transition = 'none'; f.style.opacity = v; };

  // ---- the submarine's dials: a press turns one to its next mark, and round again ----
  $('subdials').innerHTML = DIALS.map(d => `<button type="button" data-dial="${d.id}"><span><i></i></span><b></b><small></small><kbd>${d.keys}</kbd></button>`).join('') + `<div id="compass" class="compass" role="img">${COMPASS}</div>`; $('mycompass').innerHTML = COMPASS;
  let turned = -999; $('subdials').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); turned = e.timeStamp; on.dial(b.dataset.dial, 1); });
  $('subdials').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0 && e.timeStamp - turned > 700) on.dial(b.dataset.dial, 1); });

  // ---- the dive lever: it goes to wherever it is touched, follows the finger, and stays where it is left ----
  { const el = $('lever'); let by = null; const move = e => { const r = el.getBoundingClientRect(), k = (e.clientY - r.top) / r.height; on.lever(k < 0.36 ? 1 : k > 0.64 ? -1 : 0); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); by = e.pointerId; try { el.setPointerCapture(by); } catch { /* fine */ } move(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === by) move(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { if (e.pointerId === by) by = null; }); el.addEventListener('contextmenu', e => e.preventDefault()); }

  // ---- the Journal ----
  const pageHTML = id => {
    if (id.startsWith('nudge')) return `<article class="thought"><p>${esc(NUDGES[+id.slice(5)][1])}</p></article>`; const p = PAGES[id]; if (!p) return '';
    return `<article>${p.note ? `<div class="scrap${id === 'poem' ? ' poem' : ''}"><b>${esc(p.title)}</b>${id === 'cavemap' ? ui.cave() : ''}<p>${lines(p.note)}</p></div>` : ''}${p.me ? `<p>${lines(p.me)}</p>` : ''}</article>`;
  };
  ui.book = (g, which) => {
    game = g; tab = which || tab; const s = g.S; ui.unread(false);
    $('pages').innerHTML = `<article><h2>Day 1</h2><p>${esc(PAGE_ONE[0])}</p><ul class="parts">${LIST.map(([id, n]) => { const done = s.fitted.includes(id), got = g.found(id); return `<li class="${done ? 'done' : ''}"><span>${esc(n)}</span>${done ? '' : got ? ' <i>found!</i>' : ''}</li>`; }).join('')}</ul><p>${esc(PAGE_ONE[1])}</p></article>${s.pages.map(pageHTML).join('')}`;
    const gems = ['diamond1', 'diamond2', 'gem1', 'gem2', 'gem3', 'gem4'].filter(g.has).length, pack = Object.keys(s.items).filter(id => g.has(id) && !ITEMS[id].gem).map(id => (id === 'poem' ? '<button type="button" class="link" data-poem>a poem in an old tin</button>' : id === 'cavemap' ? '<button type="button" class="link" data-cave>a map of the Diamond Mine</button>' : id === 'map' ? 'an army map' : esc('a ' + ITEMS[id].name) + (id === 'bracelet' || id === 'moonboots' ? `${s.star.on[id] ? ' (I am wearing ' + (id === 'bracelet' ? 'it' : 'them') + ')' : ''}: <button type="button" class="link" data-dress="${id}">${s.star.on[id] ? 'take' : 'put'} the ${id === 'bracelet' ? 'bracelet' : 'boots'} ${s.star.on[id] ? 'off' : 'on'}</button>` : '')));
    if (gems) pack.push(gems === 1 ? 'one diamond' : `${gems} diamonds`); if (s.heap) pack.push('handfuls and handfuls of diamonds'); if (s.peach) pack.push('tinned peaches'); if (s.hand) pack.push(`in my hands: ${s.hand === 'ball' ? 'a beach ball' : 'the ' + esc(ITEMS[s.hand].name)}`);
    $('bag').innerHTML = pack.length ? pack.map(p => `<li>${p}</li>`).join('') : '<li>Nothing yet. Not even a sandwich.</li>';
    const at = onPaper(g), isle = !at || at.map === 'luke' ? '' : at.map, M = MAPS[isle || 'luke'], map = !at ? false : isle ? !!s.seen?.['map' + isle] : g.has('map');
    if ($('mapimg').getAttribute('src') !== M.picture) $('mapimg').src = M.picture; $('mapimg').alt = M.alt; $('nomap').textContent = !at ? 'I am off the edge of every map I have. The best map of all is out of the big window.' : M.none;
    $('ticks').innerHTML = map ? M.ticks.filter(t => g.visited(isle ? `${isle}:${t[0]}` : t[0])).map(([n, x, y]) => `<svg viewBox="0 0 40 40" style="left:${x}%;top:${y}%" role="img" aria-label="${n}: visited"><path d="M6 22 L15 33 L35 5"/></svg>`).join('') : ''; $('mapbox').hidden = !map; $('nomap').hidden = map;
    $('here').hidden = !map; if (map) { const [x0, y0, wide, high] = M.box, edge = v => Math.max(1.5, Math.min(98.5, v)); $('here').style.left = edge((at.x - x0) / wide * 100) + '%'; $('here').style.top = edge((at.y - y0) / high * 100) + '%'; } // out at sea he may be off the paper: then it waits at the edge
    ui.tab(tab); ui.show('book'); if (tab === 'pages') { const l = $('pages').lastElementChild; $('pages').scrollTop = l === $('pages').firstElementChild ? 0 : l.offsetTop - 60; } seeDot();
  };
  const seeDot = () => { const box = $('tab-map'), dot = $('here'); if (box.hidden || dot.hidden) return; const a = box.getBoundingClientRect(), b = dot.getBoundingClientRect(); box.scrollTop += b.top - a.top - a.height / 2; }; $('mapimg').addEventListener('load', () => seeDot()); // the map is taller than the screen
  ui.tab = t => { tab = t; for (const b of document.querySelectorAll('[data-tab]')) { b.setAttribute('aria-selected', b.dataset.tab === t); $('tab-' + b.dataset.tab).hidden = b.dataset.tab !== t; } if (t === 'map') seeDot(); };
  ui.note = (d, bag) => { // read where it lies, just picked up, or taken out of the backpack
    const n = d.id === 'cavemap' ? { title: PAGES.cavemap.title, text: PAGES.cavemap.note, picture: ui.cave() } : d.id === 'poem' ? { title: 'A poem in an old tin', text: POEM.join('\n') + '\n\nT. Finch', poem: true } : d.page ? { title: PAGES[d.page].title, text: PAGES[d.page].note } : d; $('notetitle').textContent = n.title; $('notetext').innerHTML = (n.picture || '') + lines(n.text); $('note').classList.toggle('poem', !!n.poem); $('note').classList.toggle('wide', !!n.picture); $('noteback').textContent = bag ? 'Put it back in my backpack' : d.taken ? 'Put it in my backpack' : 'Put it back'; ui.show('note', bag ? 'book' : null);
  };

  // ---- the safe ----
  const dial = [0, 0, 0], drawDials = () => { [...$('dials').children].forEach((d, i) => { d.querySelector('output').textContent = dial[i]; }); };
  $('dials').innerHTML = ['Red', 'White', 'Blue'].map((c, i) => `<div class="dial ${c.toLowerCase()}"><button type="button" data-up="${i}" aria-label="${c} up">▲</button><output aria-label="${c}">0</output><button type="button" data-down="${i}" aria-label="${c} down">▼</button></div>`).join('');
  $('dials').onclick = e => { const b = e.target.closest('button'); if (!b) return; const up = b.dataset.up !== undefined, i = +(up ? b.dataset.up : b.dataset.down); dial[i] = (dial[i] + (up ? 1 : 9)) % 10; drawDials(); on.tick(); };
  $('trysafe').onclick = () => { if (!on.safe([...dial])) { $('safemsg').textContent = 'Clunk. It stays shut.'; const d = $('dials'); d.classList.remove('no'); d.offsetWidth; d.classList.add('no'); } };
  ui.safe = () => { $('safemsg').textContent = 'Three dials: red, white and blue.'; drawDials(); ui.show('safe'); };

  // ---- the bracelet: on his wrist, or in the backpack for later. Closing it any other way leaves it in the backpack ----
  ui.wear = () => ui.show('wear'); $('wearyes').onclick = () => { on.close(); on.dress('bracelet', true); }; $('wearno').onclick = () => { on.close(); on.dress('bracelet', false); };

  // ---- menus ----
  ui.title = (saved, note = '') => { $('continue').hidden = !saved; $('start').textContent = saved ? 'New game' : 'Play'; $('start').classList.toggle('main', !saved); $('start').toggleAttribute('data-first', !saved); $('titlenote').textContent = note; ui.show('title'); };
  ui.menu = g => { $('backjeep').hidden = !g.S.jeep.power; $('backboat').hidden = !g.S.boat.ready; ui.show('menu'); };
  const how = T => { $('howrows').innerHTML = HELP.filter(h => !h[3] || pages?.includes(h[3])).map(([a, k, t]) => `<tr><th>${esc(a)}</th><td>${esc(T ? t : k)}</td></tr>`).join(''); };
  ui.how = (T, from) => { how(T); $('howtouch').textContent = T ? 'Show the keyboard controls' : 'Show the touch controls'; $('howtouch').onclick = () => ui.how(!T, from); ui.show('how', from); };
  const showWalk = () => { $('walkshow').textContent = '\u00d7' + settings.walk.toFixed(1); }; showWalk();
  const FIELDS = { music: 'range', effects: 'range', always: 'check', walk: 'range', speed: 'range', invert: 'check', sticky: 'check', hints: 'check', calm: 'check' };
  for (const [k, kind] of Object.entries(FIELDS)) { const f = $('s-' + k); if (kind === 'range') f.value = settings[k]; else f.checked = settings[k]; f.addEventListener('input', () => { settings[k] = kind === 'range' ? +f.value : f.checked; showWalk(); on.setting(k); }); }
  // Developer Mode: a long press on the title asks for the password. It only keeps casual players out, so it is no secret here.
  const PASSWORD = 'edible-pie', LONG = 700;
  { const el = $('settitle'); let timer = 0, from = null; const stop = () => { clearTimeout(timer); timer = 0; };
    el.addEventListener('pointerdown', e => { stop(); if (settings.dev || e.button) return; from = [e.clientX, e.clientY]; timer = setTimeout(ask, LONG, true); });
    el.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12) stop(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, stop); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('touchend', e => { if ($('devask').hidden) return; e.preventDefault(); $('devword').focus({ preventScroll: true }); }, { passive: false }); } // lifting the finger would take the focus away, and a phone shows its keyboard only now
  function ask(v) { $('devask').hidden = !v; $('set').inert = v; $('devword').value = $('devmsg').textContent = ''; if (v) $('devword').focus({ preventScroll: true }); }
  $('devform').onsubmit = e => { e.preventDefault(); if ($('devword').value.trim().toLowerCase() !== PASSWORD) { $('devmsg').textContent = 'That is not it.'; $('devword').select(); return; } ask(false); settings.dev = true; on.setting('dev'); showDev(); $('dev').scrollIntoView({ block: 'nearest' }); };
  $('devcancel').onclick = () => ask(false); $('devleave').onclick = () => { settings.dev = false; on.setting('dev'); showDev(); $('set').scrollTop = 0; };
  function showDev() { $('dev').hidden = !settings.dev; $('set').classList.toggle('wide', settings.dev); if (settings.dev) gallery(); }
  function gallery() { // pictures of places to jump to, island by island. Made once, when first wanted
    if ($('gallery').children.length) return; const pics = [];
    for (const [isle, title] of Object.entries(NAMES)) {
      const h = document.createElement('h4'), box = document.createElement('div'); h.textContent = title; box.className = 'pics'; $('gallery').append(h, box);
      BOOKMARKS.forEach((m, i) => { if (isleOf(m) !== isle) return; const b = document.createElement('button'), c = document.createElement('canvas'), name = m.name.replace(`${title}: `, ''); b.type = 'button'; c.width = 320; c.height = 200; b.append(c, name[0].toUpperCase() + name.slice(1)); b.onclick = () => on.visit(i); box.append(b); pics.push([m, c]); });
    }
    const next = i => { if (i < pics.length) { on.picture(...pics[i]); setTimeout(next, 20, i + 1); } }; setTimeout(next, 60, 0);
  }
  ui.end = (kind, giant, time) => { $('endtime').textContent = `Home in ${timeTaken(time)}`; $('endline').textContent = giant ? ENDING.giant : ''; $('endmore').textContent = kind === 'mine' ? '' : kind === 'clue' ? 'Somewhere on the island, there are more where those came from.' : 'The island still has a secret or two.'; ui.show('end'); };
  const click = (id, f) => { $(id).onclick = f; };
  click('continue', () => on.play()); click('start', () => { if ($('continue').hidden) on.fresh(); else ui.sure('title'); }); ui.sure = from => { ui.show('sure', from); }; click('sureyes', () => on.fresh()); click('sureno', () => ui.back());
  click('resume', () => on.close()); click('m-stuck', () => on.stuck()); click('backjeep', () => on.stuck('jeep')); click('backboat', () => on.stuck('boat')); click('backsub', () => on.stuck('sub')); click('backbike', () => on.stuck('bike')); click('m-new', () => ui.sure('menu')); click('m-title', () => on.title()); click('again', () => on.fresh()); click('explore', () => on.explore());
  for (const b of document.querySelectorAll('[data-how]')) b.onclick = () => ui.how(on.touch(), ui.open); for (const b of document.querySelectorAll('[data-set]')) b.onclick = () => { ui.show('set', ui.open); showDev(); }; for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => ui.back(); for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => ui.tab(b.dataset.tab);
  $('bag').onclick = e => { const d = e.target.closest('[data-dress]')?.dataset.dress; if (d) { on.dress(d, !game.S.star.on[d]); ui.book(game, tab); $('bag').querySelector(`[data-dress="${d}"]`)?.focus(); return; } const id = e.target.closest('[data-poem]') ? 'poem' : e.target.closest('[data-cave]') ? 'cavemap' : ''; if (id) ui.note({ id }, true); };
  addEventListener('keydown', e => { if (!ui.open || e.repeat) return; const quit = e.code === 'Escape' || (['KeyJ', 'KeyM', 'Tab'].includes(e.code) && ui.open === 'book') || (e.code === 'KeyE' && ['note', 'book'].includes(ui.open)); if (quit && !(e.code === 'Tab' && e.shiftKey)) { e.preventDefault(); if (e.code === 'KeyM' && tab !== 'map') return ui.tab('map'); if (e.code === 'KeyJ' && tab !== 'pages') return ui.tab('pages'); ui.back(); } });

  // ---- words over a film ----
  ui.caption = (text, big = '') => { $('caption').hidden = !text && !big; $('capbig').textContent = big; $('captext').textContent = text || ''; };
  ui.skip = v => { $('skip').hidden = !v; }; click('skip', () => on.skip());
  return ui;
}
