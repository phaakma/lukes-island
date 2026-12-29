// PROTOTYPE. Turns keys, mouse and touches into what the player wants to do. Knows nothing about the island.
const $ = id => document.getElementById(id);

// on.action(name), on.tap(x, y), on.menu(), on.device()
export function makeControls(canvas, view, on) {
  const keys = {}, held = new Map(), stick = { id: null, x: 0, y: 0, far: false }, look = { id: null };
  const c = { scheme: 'one', device: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', active: false, sticky: false, gun: false, lastLook: 0 };
  let runOn = false, duckOn = false, jump = false, mouse = false, noLock = false, everLocked = false, leaving = false, pad = '';
  const locked = () => document.pointerLockElement === canvas;

  const knob = () => { const s = $('stick'); s.hidden = stick.id === null; s.classList.toggle('far', stick.far); if (stick.id !== null) { s.style.left = stick.sx + 'px'; s.style.top = stick.sy + 'px'; } s.firstElementChild.style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`; };
  c.clear = () => { for (const k in keys) keys[k] = false; held.clear(); stick.id = look.id = null; stick.x = stick.y = 0; stick.far = false; runOn = duckOn = jump = mouse = false; knob(); paintPad(); };
  const device = d => { if (c.device !== d) { c.device = d; on.device(); } };
  const turn = (dx, dy, k) => { view.yaw -= dx * k; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch - dy * k)); c.lastLook = performance.now(); };
  // Browsers refuse the mouse for a second after Esc. Only give up on it if it has never worked; otherwise the next click tries again.
  const refused = () => { if (everLocked) on.refused(); else noLock = true; };
  c.lock = () => { if (locked() || noLock) return; try { canvas.requestPointerLock()?.catch?.(refused); } catch { refused(); } };
  c.unlock = () => { if (locked()) { leaving = true; document.exitPointerLock(); } };
  document.addEventListener('pointerlockerror', refused);
  document.addEventListener('pointerlockchange', () => { if (locked()) everLocked = true; else { if (!leaving && c.active) on.menu(); leaving = false; } });

  const JOB = { one: { KeyE: 'act' }, tap: {}, jobs: { KeyE: 'take', KeyQ: 'drop', KeyF: 'ride', KeyR: 'use' } };
  addEventListener('keydown', e => {
    if (!c.active || e.ctrlKey || e.metaKey || e.altKey) return;
    device('keys'); keys[e.code] = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') return on.menu(); // when the mouse is free; otherwise the browser frees it and that opens the menu
    if (e.code === 'Space') jump = true;
    if (c.sticky && e.code.startsWith('Shift')) runOn = !runOn;
    if (c.sticky && e.code === 'KeyC') duckOn = !duckOn;
    if (JOB[c.scheme][e.code]) on.action(JOB[c.scheme][e.code]);
    if (/^Digit[123]$/.test(e.code)) on.action('scheme' + e.code[5]);
    if (e.code === 'KeyN') on.action('next');
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', c.clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) c.clear(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const quick = (o, e) => performance.now() - o.t < 300 && Math.hypot(e.clientX - o.x0, e.clientY - o.y0) < 12;
  canvas.addEventListener('pointerdown', e => {
    if (!c.active) return;
    const o = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() };
    if (e.pointerType === 'mouse') {
      device('keys');
      if (!locked() && !noLock) return c.lock();
      if (!locked()) { try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } }
      if (e.button === 2) { if (c.scheme === 'tap') on.action('stop'); return; }
      if (e.button !== 0) return;
      mouse = true; Object.assign(look, o);
      if (locked() && c.scheme === 'tap' && !c.gun) on.tap(innerWidth / 2, innerHeight / 2);
      return;
    }
    device('touch'); try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (e.clientX < innerWidth * 0.45 && stick.id === null) { Object.assign(stick, o, { sx: e.clientX, sy: e.clientY }); stickTo(e); }
    else if (look.id === null) Object.assign(look, o);
  });
  function stickTo(e) { const x = (e.clientX - stick.sx) / 50, y = (e.clientY - stick.sy) / 50, l = Math.hypot(x, y), n = Math.max(1, l); const dead = l < 0.15 ? 0 : 1; stick.x = x / n * dead; stick.y = y / n * dead; stick.far = l > 1.5; knob(); }
  canvas.addEventListener('pointermove', e => {
    if (locked()) return turn(e.movementX, e.movementY, 0.0022);
    if (e.pointerId === stick.id) stickTo(e);
    else if (e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, 0.005); look.x = e.clientX; look.y = e.clientY; }
  });
  const up = e => {
    if (e.pointerType === 'mouse') { if (e.button === 0) { if (mouse && !locked() && c.scheme === 'tap' && !c.gun && quick(look, e)) on.tap(e.clientX, e.clientY); mouse = false; look.id = null; } return; }
    for (const o of [stick, look]) if (o.id === e.pointerId) { o.id = null; if (e.type === 'pointerup' && c.scheme === 'tap' && !c.gun && quick(o, e)) on.tap(e.clientX, e.clientY); }
    if (stick.id === null) { stick.x = stick.y = 0; stick.far = false; knob(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // Touch buttons. A drag that starts on a button also turns the view, so one thumb can do both.
  const box = $('pad');
  const release = e => { if (held.delete(e.pointerId)) paintPad(); };
  box.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || !c.active) return;
    e.preventDefault(); if (e.pointerType !== 'mouse') device('touch');
    try { b.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const id = b.dataset.id; held.set(e.pointerId, { id, x: e.clientX, y: e.clientY });
    if (id === 'jump') jump = true; else if (id === 'run') runOn = !runOn; else if (id === 'duck') duckOn = !duckOn;
    else if (!['fire', 'go', 'back', 'fast', 'slow'].includes(id)) on.action(id);
    paintPad();
  });
  box.addEventListener('pointermove', e => { const h = held.get(e.pointerId); if (h) { turn(e.clientX - h.x, e.clientY - h.y, 0.005); h.x = e.clientX; h.y = e.clientY; } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, release);
  box.addEventListener('contextmenu', e => e.preventDefault());

  // buttons: [{ id, label, at: [column, row], big, off }]. Existing buttons are reused, so a held one is never lost.
  let shown = [];
  c.setPad = list => { const k = JSON.stringify(list); if (k === pad) return; pad = k; shown = list; paintPad(); };
  function paintPad() {
    for (const b of [...box.children]) if (!shown.some(s => s.id === b.dataset.id)) { for (const [p, h] of held) if (h.id === b.dataset.id) held.delete(p); b.remove(); }
    for (const s of shown) {
      let b = [...box.children].find(x => x.dataset.id === s.id);
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = s.id; box.append(b); }
      if (b.textContent !== s.label) b.textContent = s.label;
      b.className = (s.big ? 'big ' : '') + (s.pill ? 'pill ' : '') + (s.off ? 'off' : '');
      b.classList.toggle('on', s.id === 'run' ? runOn : s.id === 'duck' ? duckOn : isHeld(s.id));
      if (!s.pill) { b.style.right = `calc(${14 + 80 * s.at[0]}px + env(safe-area-inset-right))`; b.style.bottom = `calc(${16 + 80 * s.at[1]}px + env(safe-area-inset-bottom))`; }
    }
  }
  const isHeld = id => { for (const h of held.values()) if (h.id === id) return true; return false; };

  c.read = () => {
    const shift = !!(keys.ShiftLeft || keys.ShiftRight), fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    if (runOn && Math.hypot(fwd, side) < 0.1 && c.device === 'keys') runOn = false; // press-once running ends when you stop
    const r = { fwd: Math.max(-1, Math.min(1, fwd)), side: Math.max(-1, Math.min(1, side)), jump, run: runOn || (!c.sticky && shift) || (stick.far && c.scheme !== 'jobs'), duck: duckOn || (!c.sticky && !!keys.KeyC),
      pedal: (isHeld('go') ? 1 : 0) - (isHeld('back') ? 1 : 0) + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0),
      power: (isHeld('fast') || shift ? 1 : 0) - (isHeld('slow') || keys.KeyC ? 1 : 0),
      fire: mouse || !!keys.Space || isHeld('fire') || (c.scheme === 'tap' && c.device === 'touch' && look.id !== null) };
    jump = false; return r;
  };
  c.calm = () => { runOn = duckOn = jump = mouse = false; paintPad(); }; // when getting in or out of something
  c.debug = () => ({ keys: Object.keys(keys).filter(k => keys[k]), held: held.size, stick: stick.id, look: look.id, runOn, duckOn, mouse });
  return c;
}
