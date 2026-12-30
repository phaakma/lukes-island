// Full screen, where the browser allows it. An iPhone may not, and neither may a page that holds the game in a frame: there the buttons stay hidden.
export function makeFullscreen() {
  const d = document, root = d.documentElement, buttons = [...d.querySelectorAll('[data-full]')], on = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const show = () => { const v = on(), words = v ? 'Leave full screen' : 'Full screen'; d.body.classList.toggle('full', v); for (const b of buttons) { b.setAttribute('aria-label', words); b.title = words; const t = b.querySelector('span'); if (t) t.textContent = words; } };
  // The whole page goes full screen, not just the view, or the buttons and menus would be left behind.
  const swap = () => { try { (on() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' }))?.catch?.(() => {}); } catch { /* stay as we are */ } };
  const can = !!(d.fullscreenEnabled || d.webkitFullscreenEnabled); for (const b of buttons) { b.hidden = !can; b.onclick = () => { b.blur(); swap(); }; }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(e, show); show();
}
