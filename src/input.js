// Turns keys, mouse and touches into what the player wants to do. Knows nothing about the island.
const $ = id => document.getElementById(id);
export const coarse = matchMedia('(pointer: coarse)').matches;

// on.action(name), on.menu(), on.device(), on.refused()
export function makeControls(canvas, view, on) {
  const keys = {}, held = new Map(), stick = { id: null, x: 0, y: 0, far: false }, look = { id: null };
  const c = { device: coarse ? 'touch' : 'keys', active: false, sticky: false, speed: 1, invert: false, lastLook: 0, get locked() { return locked(); } };
  let runOn = false, duckOn = false, jump = false, mouse = false, noLock = false, everLocked = false, leaving = false, pad = '', shown = [];
  const locked = () => document.pointerLockElement === canvas, box = $('pad');

  const knob = () => { const s = $('stick'); s.hidden = stick.id === null; s.classList.toggle('far', stick.far); if (stick.id !== null) { s.style.left = stick.sx + 'px'; s.style.top = stick.sy + 'px'; } s.firstElementChild.style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`; };
  c.clear = () => { for (const k in keys) keys[k] = false; held.clear(); stick.id = look.id = null; stick.x = stick.y = 0; stick.far = false; runOn = duckOn = jump = mouse = false; knob(); paintPad(); };
  const device = d => { if (c.device !== d) { c.device = d; on.device(); } };
  const turn = (dx, dy, k) => { k *= c.speed; view.yaw -= dx * k; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch - dy * k * (c.invert ? -1 : 1))); c.lastLook = performance.now(); };
  // Browsers refuse the mouse for a second after Esc. Only give up on it if it has never worked; otherwise the next click tries again.
  const refused = () => { if (everLocked) on.refused(); else noLock = true; };
  c.lock = () => { if (locked() || noLock || c.device === 'touch') return; try { canvas.requestPointerLock()?.catch?.(refused); } catch { refused(); } };
  c.unlock = () => { if (locked()) { leaving = true; document.exitPointerLock(); } };
  document.addEventListener('pointerlockerror', refused);
  document.addEventListener('pointerlockchange', () => { if (locked()) { everLocked = true; if (!c.active) c.unlock(); } else { if (!leaving && c.active) on.menu(); leaving = false; } });

  addEventListener('keydown', e => {
    if (!c.active || e.ctrlKey || e.metaKey || e.altKey) return;
    device('keys'); keys[e.code] = true; if (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); return on.menu(); } // or the same press would close it again. When the mouse is free; otherwise the browser frees it and that opens the menu
    if (e.code === 'Space') jump = true; const dial = { KeyF: ['lever', -1], KeyR: ['lever', 1], Digit1: ['lights', 1], Digit2: ['sonar', 1], Digit3: ['lunch', 1] }[e.code]; if (dial) on.action('dial', dial);
    if (c.sticky && e.code.startsWith('Shift')) runOn = !runOn; if (c.sticky && e.code === 'KeyC') duckOn = !duckOn;
    const act = { KeyE: 'act', Enter: 'act', KeyJ: 'journal', KeyM: 'map', Tab: 'journal', KeyL: 'fly' }[e.code]; if (act) { e.preventDefault(); e.stopImmediatePropagation(); on.action(act); }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', c.clear); document.addEventListener('visibilitychange', () => { if (document.hidden) c.clear(); });
  let rolled = 0; canvas.addEventListener('wheel', e => { if (!c.active || Math.abs(e.deltaY) < 4 || e.timeStamp - rolled < 160) return; rolled = e.timeStamp; on.action('dial', ['lever', e.deltaY > 0 ? -1 : 1]); }, { passive: true });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (!c.active) return; const o = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (e.pointerType === 'mouse') {
      device('keys'); if (!locked() && !noLock) return c.lock(); if (!locked()) { try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ } }
      if (e.button === 0) { mouse = true; Object.assign(look, o); } return;
    }
    device('touch'); try { canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (e.clientX < innerWidth * 0.45 && stick.id === null) { Object.assign(stick, o, { sx: e.clientX, sy: e.clientY }); stickTo(e); } else if (look.id === null) Object.assign(look, o);
  });
  function stickTo(e) { const x = (e.clientX - stick.sx) / 50, y = (e.clientY - stick.sy) / 50, l = Math.hypot(x, y), n = Math.max(1, l), live = l < 0.15 ? 0 : 1; stick.x = x / n * live; stick.y = y / n * live; stick.far = l > 1.5; knob(); }
  canvas.addEventListener('pointermove', e => {
    if (!c.active) return; if (locked()) return turn(e.movementX, e.movementY, 0.0022); if (e.pointerId === stick.id) stickTo(e);
    else if (e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, 0.005); look.x = e.clientX; look.y = e.clientY; }
  });
  const up = e => { if (e.pointerType === 'mouse') { if (e.button === 0) { mouse = false; look.id = null; } return; } for (const o of [stick, look]) if (o.id === e.pointerId) o.id = null; if (stick.id === null) { stick.x = stick.y = 0; stick.far = false; knob(); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // Safari on an iPad zooms on a double tap or a pinch whatever the page asks for, so refuse the touch itself. Only the map may be pinched.
  for (const o of [canvas, box, $('subdash'), $('lever')]) for (const t of ['touchstart', 'touchend']) o.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => { if (!e.target.closest?.('#tab-map')) e.preventDefault(); }, { passive: false });

  // Touch buttons. A drag that starts on a button also turns the view, so one thumb can do both.
  const isHeld = id => { for (const h of held.values()) if (h.id === id) return true; return false; }, release = e => { if (held.delete(e.pointerId)) paintPad(); };
  box.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || !c.active) return; e.preventDefault(); if (e.pointerType !== 'mouse') device('touch'); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const id = b.dataset.id; held.set(e.pointerId, { id, x: e.clientX, y: e.clientY }); if (id === 'jump') jump = true; else if (id === 'duck') duckOn = !duckOn; else if (id !== 'fire') on.action(id); paintPad();
  });
  box.addEventListener('pointermove', e => { const h = held.get(e.pointerId); if (h) { turn(e.clientX - h.x, e.clientY - h.y, 0.005); h.x = e.clientX; h.y = e.clientY; } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, release);
  box.addEventListener('contextmenu', e => e.preventDefault());
  // buttons: [{ id, label, at: [column, row], big, plain, off }]. Existing buttons are reused, so a held one is never lost.
  c.setPad = list => { const k = JSON.stringify(list); if (k === pad) return; pad = k; shown = list; paintPad(); };
  function paintPad() {
    for (const b of [...box.children]) if (!shown.some(s => s.id === b.dataset.id)) { for (const [p, h] of held) if (h.id === b.dataset.id) held.delete(p); b.remove(); }
    for (const s of shown) {
      let b = [...box.children].find(x => x.dataset.id === s.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.id = s.id; box.append(b); }
      if (b.textContent !== s.label) b.textContent = s.label; b.className = (s.big ? 'big ' : '') + (s.plain ? 'plain ' : '') + (s.off ? 'off' : ''); b.classList.toggle('on', s.id === 'duck' ? duckOn : isHeld(s.id));
      b.style.right = `calc(${14 + 80 * s.at[0]}px + env(safe-area-inset-right))`; b.style.bottom = `calc(${16 + 80 * s.at[1]}px + env(safe-area-inset-bottom))`;
    }
  }
  c.read = () => {
    const shift = !!(keys.ShiftLeft || keys.ShiftRight), lim = v => Math.max(-1, Math.min(1, v)), fwd = lim((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y), side = lim((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x);
    if (runOn && Math.hypot(fwd, side) < 0.1) runOn = false; // press-once running ends when you stop
    const r = { fwd, side, jump, run: runOn || (!c.sticky && shift) || stick.far, duck: duckOn || (!c.sticky && !!keys.KeyC), fire: mouse || !!keys.Space || isHeld('fire'), rise: !!keys.Space || isHeld('up'), sink: !!keys.KeyC || isHeld('down'), idle: (performance.now() - c.lastLook) / 1000 };
    jump = false; return r;
  };
  c.calm = () => { runOn = duckOn = jump = mouse = false; paintPad(); }; // when getting in or out of something
  return c;
}
