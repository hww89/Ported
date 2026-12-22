// Touch controls: translates fingers into the keyboard and mouse events the game reads.
(() => {
  const key = (k, down) => document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const mouse = (type, init) => document.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
  const css = document.createElement('style');
  css.textContent = `
  #touch *{text-shadow:none}
  *{-webkit-user-select:none;-webkit-touch-callout:none}
  #touch{position:fixed;inset:0;z-index:2000;display:none;touch-action:none;font:bold 13px sans-serif;color:#fff}
  #touch div{position:absolute;touch-action:none}
  #look{left:40%;top:0;right:0;bottom:0} #move{left:0;top:30%;width:40%;bottom:0}
  #knob{width:56px;height:56px;border-radius:50%;background:#fff5;display:none;pointer-events:none}
  .btn{width:58px;height:58px;border-radius:50%;background:#0006;border:2px solid #fff8;display:flex;align-items:center;justify-content:center}`;
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = '<div id="look"></div><div id="move"></div><div id="knob"></div>';
  document.body.appendChild(root);

  const on = (el, start, move, end) => {
    let id = null;
    el.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; el.setPointerCapture(id); start?.(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) move?.(e); });
    const stop = e => { if (e.pointerId !== id) return; id = null; end?.(e); };
    el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
    el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  };
  const button = (label, pos, down, up) => {
    const b = document.createElement('div'); b.className = 'btn'; b.textContent = label;
    Object.assign(b.style, pos); root.appendChild(b); on(b, down, null, up);
  };
  const hold = (label, pos, k) => button(label, pos, () => key(k, true), () => key(k, false));
  const R = 'env(safe-area-inset-right, 0px)';
  const right = n => `calc(${n}px + ${R})`;

  button('FIRE', { right: right(24), bottom: '70px' }, () => mouse('mousedown', { button: 0 }), () => mouse('mouseup', { button: 0 }));
  button('AIM',  { right: right(24), bottom: '145px' }, () => mouse('mousedown', { button: 2 }), () => mouse('mouseup', { button: 2 }));
  hold('USE',   { right: right(100), bottom: '40px' }, 'e');
  hold('THROW', { right: right(100), bottom: '115px' }, 'q');
  hold('TALK',  { right: right(176), bottom: '20px' }, 'f');
  hold('NEXT',  { right: right(252), bottom: '20px' }, ' ');
  hold('RETRY', { right: right(90), top: '14px' }, 'r');
  button('II',  { right: right(14), top: '14px' }, () => document.exitPointerLock());

  // Look: drag on the right side.
  let last;
  on(root.querySelector('#look'), e => last = e, e => {
    mouse('mousemove', { movementX: (e.clientX - last.clientX) * 2, movementY: (e.clientY - last.clientY) * 2 });
    last = e;
  });

  // Move: floating stick on the left side. A full push sprints.
  const knob = root.querySelector('#knob');
  let origin, held = {};
  const set = (k, v) => { if (!!held[k] !== v) { held[k] = v; key(k, v); } };
  const release = () => ['w','a','s','d','shift'].forEach(k => set(k, false));
  const place = (x, y) => Object.assign(knob.style, { display: 'block', left: x - 28 + 'px', top: y - 28 + 'px' });
  on(root.querySelector('#move'), e => { origin = e; place(e.clientX, e.clientY); }, e => {
    const dx = e.clientX - origin.clientX, dy = e.clientY - origin.clientY;
    set('w', dy < -15); set('s', dy > 15); set('a', dx < -15); set('d', dx > 15); set('shift', Math.hypot(dx, dy) > 75);
    place(e.clientX, e.clientY);
  }, () => { release(); knob.style.display = 'none'; });

  // Show the controls only while playing, so menus stay tappable.
  document.addEventListener('pointerlockchange', () => {
    const playing = !!document.pointerLockElement;
    root.style.display = playing ? 'block' : 'none';
    if (!playing) { release(); knob.style.display = 'none'; mouse('mouseup', { button: 0 }); mouse('mouseup', { button: 2 }); }
  });
})();
