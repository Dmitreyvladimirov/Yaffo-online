// The large map: opens over the game, turns no way but north, and always starts at the player.
// Not tied to one game. new BigMap({ w, B, colors, text, pins, me, onTarget }):
//   w, B    world.json and buildings.json (decimetres)
//   pins()  -> [{ id, x, z, name, note, color, kind: 'place' | 'stop' | 'extra', done }]   metres
//   me()    -> { x, z, a }   a = heading, 0 looks to +z (south)
//   onTarget(pin | null)     the player marked a place
import { INK, patterns, prepare, land, icon, rose, feet } from './ink.js';
const css = `
#bigmap{position:fixed;inset:0;z-index:6;background:var(--bm-bg);opacity:0;visibility:hidden;transition:opacity .22s,visibility 0s .22s}
#bigmap.on{opacity:1;visibility:visible;transition:opacity .22s}
#bigmap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline:0}#bigmap canvas:active{cursor:grabbing}
#bigmap button{min-width:48px;min-height:48px;padding:0 18px;border:0;border-radius:24px;border:1px solid #b98336;background:var(--bm-panel);color:var(--bm-ink);font:inherit;font-weight:700;cursor:pointer}
#bigmap button:focus-visible{outline:3px solid var(--bm-hi);outline-offset:2px}
#bigmap .t{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(16px,env(safe-area-inset-top))}
#bigmap .z{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;align-items:flex-end}
#bigmap .i{position:absolute;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));max-width:min(360px,calc(100vw - 180px));background:var(--bm-panel);color:var(--bm-ink);border-radius:14px;padding:14px 18px;line-height:1.35}
#bigmap .i b{display:block;font-size:20px;line-height:1.2}#bigmap .i[hidden]{display:none}#bigmap .i button{margin-top:10px;background:var(--bm-hi);color:#2e1d10}
@media(prefers-reduced-motion:reduce){#bigmap{transition:none!important}}`;
const COL = {
  bg: '#e6d2a4',
  panel: '#2e1d10f0',
  ink: '#fbeccb',
  hi: '#ffc766',
  street: '#24525c',
  side: '#12404b',
  park: '#1c5b4d',
  track: '#c9a15a',
  house: '#071f27',
  name: '#a9cfcb',
  me: '#fff1cf',
  halo: '#06202a',
};

export class BigMap {
  constructor(o) {
    Object.assign(this, o);
    const C = (this.C = { ...COL, ...o.colors });
    this.area = o.w.area.map((v) => v / 10);
    this.on = false;
    this.pick = null;
    this.target = null;
    this.k = 2;
    this.x = this.z = 0;
    this.ptr = new Map();
    const st = document.createElement('style');
    st.textContent = css;
    document.head.append(st);
    const el = (this.el = document.createElement('div'));
    el.id = 'bigmap';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', o.text.title);
    el.inert = true;
    for (const k of ['bg', 'panel', 'ink', 'hi']) el.style.setProperty('--bm-' + k, C[k]);
    el.innerHTML =
      '<canvas tabindex="0"></canvas><div class="t"><button data-a="close"></button></div><div class="z"><button data-a="in" aria-label="+">+</button><button data-a="out" aria-label="−">−</button><button data-a="me"></button></div><div class="i" hidden><b></b><span></span><br><button data-a="go"></button></div>';
    document.body.append(el);
    this.cv = el.querySelector('canvas');
    this.g = this.cv.getContext('2d');
    this.info = el.querySelector('.i');
    el.querySelector('[data-a=close]').textContent = o.text.close;
    el.querySelector('[data-a=me]').textContent = o.text.me;
    el.addEventListener('click', (e) => {
      const a = e.target.dataset?.a;
      if (a === 'close') this.close();
      if (a === 'in') this.zoom(1.5);
      if (a === 'out') this.zoom(1 / 1.5);
      if (a === 'me') this.home();
      if (a === 'go') {
        this.target = this.target?.id === this.pick.id ? null : this.pick;
        this.onTarget?.(this.target);
        this.close();
      }
    });
    // drag, pinch, wheel
    const c = this.cv;
    c.addEventListener('pointerdown', (e) => {
      try {
        c.setPointerCapture(e.pointerId);
      } catch {}
      this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptr.size === 1) this.tap = { x: e.clientX, y: e.clientY };
      else this.tap = null;
    });
    c.addEventListener('pointermove', (e) => {
      const p = this.ptr.get(e.pointerId);
      if (!p) return;
      const q = [...this.ptr.values()].find((v) => v !== p),
        d0 = q && Math.hypot(p.x - q.x, p.y - q.y);
      this.x -= (e.clientX - p.x) / this.k / this.ptr.size;
      this.z -= (e.clientY - p.y) / this.k / this.ptr.size;
      p.x = e.clientX;
      p.y = e.clientY;
      if (q && d0 > 8) this.zoom(Math.hypot(p.x - q.x, p.y - q.y) / d0, (p.x + q.x) / 2, (p.y + q.y) / 2);
      if (this.tap && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) > 8) this.tap = null;
      this.draw();
    });
    const up = (e) => {
      if (this.tap && e.type === 'pointerup') this.choose(e.clientX, e.clientY);
      this.ptr.delete(e.pointerId);
      this.tap = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
      },
      { passive: false },
    );
    addEventListener('resize', () => this.on && this.draw());
    addEventListener('keydown', (e) => {
      if (!this.on) return;
      const s = 70 / this.k,
        m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.code];
      if (m) {
        this.x += m[0];
        this.z += m[1];
        this.draw();
        e.preventDefault();
      }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') this.zoom(1.5);
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.zoom(1 / 1.5);
      if (e.code === 'Escape') this.close();
    });
  }
  build() {
    // outlines are prepared once, in metres
    const w = this.w;
    this.P = prepare(w, this.B);
    // one label per street and stretch, on its longest straight piece
    this.L = [];
    for (const [he, en, l] of w.names) {
      let b = null;
      for (let i = 0; i + 3 < l.length; i += 2) {
        const x = l[i] / 10,
          z = l[i + 1] / 10,
          X = l[i + 2] / 10,
          Z = l[i + 3] / 10,
          d = Math.hypot(X - x, Z - z);
        if (!b || d > b.d) b = { d, x: (x + X) / 2, z: (z + Z) / 2, a: Math.atan2(Z - z, X - x) };
      }
      const t = this.text.street?.(he, en) || en || he;
      if (!b || /^\d+$/.test(t)) continue;
      if (b.a > Math.PI / 2) b.a -= Math.PI;
      if (b.a < -Math.PI / 2) b.a += Math.PI;
      this.L.push({ ...b, t, len: l.length });
    }
    this.L.sort((a, b) => b.d - a.d);
  }
  toggle() {
    this.on ? this.close() : this.open();
  }
  open() {
    if (!this.P) this.build();
    this.on = true;
    this.back = document.activeElement;
    this.el.inert = false;
    this.el.classList.add('on');
    this.k = innerWidth < 640 ? 1.5 : 2;
    this.show(null);
    this.home();
    this.cv.focus({ preventScroll: true });
    this.onOpen?.();
  }
  close() {
    if (!this.on) return;
    this.on = false;
    this.el.inert = true;
    this.el.classList.remove('on');
    this.ptr.clear();
    this.back?.focus?.({ preventScroll: true });
    this.onClose?.();
  }
  home() {
    const m = this.me();
    this.x = m.x;
    this.z = m.z;
    this.draw();
  }
  zoom(f, px = innerWidth / 2, py = innerHeight / 2) {
    const k = Math.max(0.45, Math.min(9, this.k * f)),
      dx = px - innerWidth / 2,
      dy = py - innerHeight / 2;
    this.x += dx / this.k - dx / k;
    this.z += dy / this.k - dy / k;
    this.k = k;
    this.draw();
  }
  at(x, z) {
    return [(x - this.x) * this.k + innerWidth / 2, (z - this.z) * this.k + innerHeight / 2];
  }
  choose(x, y) {
    let b = null,
      m = 30;
    for (const p of this.pins()) {
      const q = this.at(p.x, p.z),
        d = Math.hypot(q[0] - x, q[1] - y);
      if (d < m) {
        m = d;
        b = p;
      }
    }
    this.show(b);
  }
  show(p) {
    this.pick = p;
    this.info.hidden = !p;
    if (p) {
      const m = this.me(),
        d = Math.hypot(p.x - m.x, p.z - m.z);
      this.info.querySelector('b').textContent = p.name;
      this.info.querySelector('span').textContent = [p.note, this.text.far(Math.round(d))].filter(Boolean).join(' · ');
      this.info.querySelector('button').textContent = this.target?.id === p.id ? this.text.unmark : this.text.mark;
    }
    this.on && this.draw();
  }
  draw() {
    const D = Math.min(devicePixelRatio || 1, 2),
      W = innerWidth,
      H = innerHeight,
      c = this.cv,
      g = this.g,
      C = this.C,
      k = this.k;
    if (c.width !== Math.round(W * D) || c.height !== Math.round(H * D)) {
      c.width = Math.round(W * D);
      c.height = Math.round(H * D);
    }
    const [ax, az, bx, bz] = this.area,
      serif = '"Yeseva One",Georgia,serif',
      hand = 'italic 500 ';
    this.x = Math.max(ax, Math.min(bx, this.x));
    this.z = Math.max(az, Math.min(bz, this.z));
    // parchment moves with the map, so that it feels like one sheet
    g.setTransform(D, 0, 0, D, 0, 0);
    {
      const p = g.createPattern(patterns().paper, 'repeat');
      p.setTransform(new DOMMatrix().translate(W / 2 - this.x * k, H / 2 - this.z * k));
      g.fillStyle = p;
      g.fillRect(0, 0, W, H);
    }
    g.setTransform(D * k, 0, 0, D * k, D * (W / 2 - this.x * k), D * (H / 2 - this.z * k));
    g.save();
    g.beginPath();
    g.rect(ax, az, bx - ax, bz - az);
    g.clip();
    land(g, this.P, k, this.area);
    // light: lamps that burn, and the way the player has come
    if (this.lit) {
      g.globalCompositeOperation = 'multiply';
      const S = (this.spot ||= (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const q = c.getContext('2d'),
          v = q.createRadialGradient(32, 32, 0, 32, 32, 32);
        v.addColorStop(0, 'rgba(255,176,60,.75)');
        v.addColorStop(1, 'rgba(255,190,90,0)');
        q.fillStyle = v;
        q.fillRect(0, 0, 64, 64);
        return c;
      })());
      for (const [x, z] of this.lit()) g.drawImage(S, x - 12, z - 12, 24, 24);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = INK.gold;
      for (const [x, z] of this.lit()) {
        g.beginPath();
        g.arc(x, z, Math.max(0.7, 1.6 / k), 0, 7);
        g.fill();
      }
    }
    g.strokeStyle = INK.ink;
    g.lineWidth = 3 / k;
    g.strokeRect(ax, az, bx - ax, bz - az);
    g.restore();
    g.setTransform(D, 0, 0, D, 0, 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const used = [],
      free = (x, y, w, h) => {
        if (used.some((u) => Math.abs(u[0] - x) * 2 < u[2] + w && Math.abs(u[1] - y) * 2 < u[3] + h)) return false;
        used.push([x, y, w, h]);
        return true;
      };
    let font = '"Alegreya","David Libre",Georgia,serif';
    const label = (t, x, y, s, col, b = 700) => {
      g.font = `${b} ${s}px ${font}`;
      g.strokeStyle = '#efdfb6';
      g.lineWidth = 4;
      g.strokeText(t, x, y);
      g.fillStyle = col;
      g.fillText(t, x, y);
    };
    // places first, so that street names give way to them
    const pins = this.pins().map((p) => ({ ...p, q: this.at(p.x, p.z) })),
      R = { place: 11, extra: 11, stop: 7 };
    for (const p of pins) used.push([p.q[0], p.q[1] - (p.kind === 'stop' ? 0 : 20), 34, p.kind === 'stop' ? 24 : 44]);
    const M = this.me(),
      mq = this.at(M.x, M.z);
    used.push([...mq, 40, 40]);
    const names = [];
    for (const p of [...pins].sort((a, b) => (a.kind === 'stop') - (b.kind === 'stop'))) {
      if (p.kind === 'stop' && k < 1.2) continue;
      g.font = p.kind === 'stop' ? `700 15px ${font}` : `400 18px ${serif}`;
      const w = g.measureText(p.name).width + 8;
      for (const dy of p.kind === 'stop' ? [22, -22, 38] : [17, -56, 38])
        if (free(p.q[0], p.q[1] + dy, w, 20)) {
          names.push([p, dy]);
          break;
        }
    }
    const seen = [];
    for (const l of this.L) {
      const s = k > 3 ? 18 : 15;
      g.font = `italic 500 ${s}px ${font}`;
      const w = g.measureText(l.t).width;
      if (w > l.d * k * 1.25 + 10) continue;
      if (l.x < ax || l.x > bx || l.z < az || l.z > bz) continue;
      const [x, y] = this.at(l.x, l.z);
      if (seen.some((u) => u[0] === l.t && Math.hypot(u[1] - x, u[2] - y) < 300)) continue;
      if (x < -80 || y < -40 || x > W + 80 || y > H + 40) continue;
      const co = Math.abs(Math.cos(l.a)),
        si = Math.abs(Math.sin(l.a));
      if (!free(x, y, w * co + s * si + 12, w * si + s * co + 6)) continue;
      seen.push([l.t, x, y]);
      g.save();
      g.translate(x, y);
      g.rotate(l.a);
      label(l.t, 0, 0, s, INK.ink, 'italic 500');
      g.restore();
    }
    if (this.target) {
      const q = this.at(this.target.x, this.target.z);
      g.setLineDash([2, 9]);
      g.lineCap = 'round';
      g.lineWidth = 4;
      g.strokeStyle = INK.red;
      g.beginPath();
      g.moveTo(...mq);
      g.lineTo(...q);
      g.stroke();
      g.setLineDash([]);
    }
    for (const p of pins) {
      const sel = this.pick?.id === p.id || this.target?.id === p.id;
      if (sel) {
        g.beginPath();
        g.arc(p.q[0], p.q[1] - (p.kind === 'stop' ? 0 : 18), p.kind === 'stop' ? 17 : 32, 0, 7);
        g.strokeStyle = INK.red;
        g.lineWidth = 2.5;
        g.setLineDash([7, 5]);
        g.stroke();
        g.setLineDash([]);
      }
      icon(g, p.kind === 'stop' ? 'stop' : p.id, ...p.q, p.kind === 'stop' ? 36 : 44, p.done);
    }
    for (const [p, dy] of names) {
      if (p.kind !== 'stop') font = serif;
      label(
        p.name,
        p.q[0],
        p.q[1] + dy,
        p.kind === 'stop' ? 15 : 18,
        p.kind === 'stop' ? INK.red : INK.ink,
        p.kind === 'stop' ? 700 : 400,
      );
      font = '"Alegreya","David Libre",Georgia,serif';
    }
    // footprints: everyone near the player, with their name on a slip of paper; the player's own are red
    {
      const sx = (x) => W / 2 + (x - this.x) * k,
        sy = (z) => H / 2 + (z - this.z) * k,
        z0 = Math.max(6, Math.min(11, k * 2.6)),
        steps = (t, col, most) => {
          let l = null,
            n = 0;
          for (let i = t.length - 1; i >= 0; i--) {
            const q = [sx(t[i][0]), sy(t[i][1])];
            if (l && Math.hypot(q[0] - l[0], q[1] - l[1]) < z0 * 1.9) continue;
            l = q;
            if (++n > most) break;
            feet(g, ...q, Math.PI - t[i][2], z0, 1 - ((n - 1) / most) * 0.85, col);
          }
        },
        box = names.flatMap(([p, dy]) => [
          [p.q[0], p.q[1] + dy, 150],
          [p.q[0], p.q[1] - 12, 40],
          [p.q[0], p.q[1] - 30, 40],
        ]);
      if (this.trail) steps(this.trail(), INK.red, 40);
      for (const f of k > 0.9 && this.folk ? this.folk() : []) {
        steps(f.t, INK.ink, 6);
        const e = f.t.at(-1),
          x = sx(e[0]),
          y = sy(e[1]) + z0 * 2.6;
        if (k < 1.8) continue;
        g.font = 'italic 500 15px "Alegreya",Georgia,serif';
        const w = g.measureText(f.n).width + 18;
        if (box.some((b) => Math.abs(b[0] - x) < (b[2] + w) / 2 && Math.abs(b[1] - y) < 23)) continue;
        box.push([x, y, w]);
        g.fillStyle = '#f6e8c4';
        g.strokeStyle = INK.ink;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x - w / 2, y - 10);
        g.lineTo(x + w / 2, y - 10);
        g.lineTo(x + w / 2 - 5, y);
        g.lineTo(x + w / 2, y + 10);
        g.lineTo(x - w / 2, y + 10);
        g.lineTo(x - w / 2 + 5, y);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = INK.ink;
        g.fillText(f.n, x, y + 1);
      }
    }
    // darker towards the edges, a double frame, a compass rose and a title ribbon
    {
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.56);
      v.addColorStop(0, 'rgba(90,50,15,0)');
      v.addColorStop(1, 'rgba(70,35,8,.62)');
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = INK.ink;
      g.lineWidth = 3;
      g.strokeRect(7, 7, W - 14, H - 14);
      g.lineWidth = 1;
      g.strokeRect(12.5, 12.5, W - 25, H - 25);
    }
    if (W > 700) {
      rose(g, W - 118, H - 300, 58, 0, this.text.north[0]);
      const y = 54,
        L = Math.min(250, W * 0.2);
      g.fillStyle = '#f1deb0';
      g.strokeStyle = INK.ink;
      g.lineWidth = 1.6;
      for (const q of [-1, 1]) {
        g.beginPath();
        g.moveTo(W / 2 + q * (L - 16), y - 12);
        g.lineTo(W / 2 + q * (L + 46), y - 4);
        g.lineTo(W / 2 + q * (L + 30), y + 14);
        g.lineTo(W / 2 + q * (L + 46), y + 34);
        g.lineTo(W / 2 + q * (L - 16), y + 28);
        g.closePath();
        g.fill();
        g.stroke();
      }
      g.beginPath();
      g.moveTo(W / 2 - L, y - 24);
      g.quadraticCurveTo(W / 2, y - 38, W / 2 + L, y - 24);
      g.lineTo(W / 2 + L, y + 20);
      g.quadraticCurveTo(W / 2, y + 6, W / 2 - L, y + 20);
      g.closePath();
      g.fill();
      g.stroke();
      g.font = `400 25px ${serif}`;
      g.fillStyle = INK.ink;
      g.fillText(this.text.title, W / 2, y - 8, L * 1.85);
    }
    g.save();
    g.translate(...mq);
    g.rotate(Math.PI - M.a);
    g.shadowColor = '#ffb23a';
    g.shadowBlur = 22;
    g.fillStyle = '#ffb23a';
    g.strokeStyle = INK.ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -17);
    g.lineTo(12, 13);
    g.lineTo(0, 7);
    g.lineTo(-12, 13);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.stroke();
    g.restore();
    const n = [50, 100, 200, 500].find((v) => v * k > 70) || 500;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#f3e3bd' : INK.ink;
      g.fillRect(28 + (n * k * i) / 4, 30, (n * k) / 4, 6);
    }
    g.strokeStyle = INK.ink;
    g.lineWidth = 1;
    g.strokeRect(28, 30, n * k, 6);
    g.textAlign = 'left';
    label(`${n} ${this.text.m}`, 28, 52, 16, INK.ink);
    g.textAlign = 'center';
  }
}
