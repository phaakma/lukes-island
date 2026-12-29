// Keyboard and mouse, or touch: left thumb moves, right thumb looks. Stand-in controls until they are designed properly.
const $ = id => document.getElementById(id);
export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;

export function makeInput(canvas, view) { // view = { yaw, pitch }
  const keys = {}, stick = { id: null, x: 0, y: 0 }, look = { id: null };
  let runOn = false, jump = false, active = false;
  const knob = (x, y) => {
    const s = $('stick'); s.hidden = stick.id === null;
    if (x !== undefined) { s.style.left = x + 'px'; s.style.top = y + 'px'; }
    s.firstElementChild.style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`;
  };
  const clear = () => { for (const k in keys) keys[k] = false; stick.id = look.id = null; stick.x = stick.y = 0; jump = false; knob(); };
  const turn = (dx, dy, k) => { view.yaw -= dx * k; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch - dy * k)); };
  const lock = () => { if (document.pointerLockElement) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* drag to look instead */ } };

  addEventListener('keydown', e => {
    if (!active) return;
    keys[e.code] = true;
    if (e.code === 'Space' && !e.repeat) jump = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (!active) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* not essential */ }
    if (e.pointerType === 'mouse') { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; lock(); return; }
    if (e.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.x = stick.y = 0; knob(e.clientX, e.clientY); }
    else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
  });
  canvas.addEventListener('pointermove', e => {
    if (document.pointerLockElement === canvas) return turn(e.movementX, e.movementY, 0.0022);
    if (e.pointerId === stick.id) {
      const x = (e.clientX - stick.sx) / 55, y = (e.clientY - stick.sy) / 55, l = Math.max(1, Math.hypot(x, y));
      stick.x = x / l; stick.y = y / l; knob();
    } else if (e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, 0.005); look.x = e.clientX; look.y = e.clientY; }
  });
  const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knob(); } if (e.pointerId === look.id) look.id = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  $('run').addEventListener('pointerdown', e => { e.preventDefault(); runOn = !runOn; $('run').setAttribute('aria-pressed', runOn); });
  $('jump').addEventListener('pointerdown', e => { e.preventDefault(); jump = true; });

  return {
    lock,
    setActive(on) { active = on; clear(); if (!on) document.exitPointerLock?.(); },
    read() { // wanted movement in world axes
      const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y;
      const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
      const c = Math.cos(view.yaw), n = Math.sin(view.yaw);
      return { dx: s * c - f * n, dz: -s * n - f * c, run: !!(keys.ShiftLeft || keys.ShiftRight || runOn), jump };
    },
    jumped() { jump = false; },
  };
}
