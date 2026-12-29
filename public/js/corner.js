// Seven houses around the crossing of Jerusalem Boulevard, rebuilt after street photographs of 2018 (KartaView contributors,
// CC BY-SA 4.0). Floors, openings, balconies, shutters, colours and shop fronts follow the pictures; outline and height are the city's.
// Unlike the ordinary houses these have real openings: the wall is cut, glass and shutters stand behind it.
import { SHOPS, SHOP_CAST, SHOP_GLSL } from './shopfront.js';
import { skin } from './skin.js';
import { stone } from './stone.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from './env.js';
import { SIGHTS, PLACES } from './sights.js';
import { NOGA, NOGA_PLANS } from './noga.js';
import { BLVD, HOMES } from './blvd.js';
import { MID, MIDS } from './mid.js';
import { MARKET, MARKETS } from './market.js';
import { MOSQUE, MOSQUES } from './mosque.js';
import { GESHER, GESHERS } from './gesher.js';
import { split, slim, Bag } from './detail.js';

export const REAL = {
  ...NOGA,
  25078: { style: 4.8, color: '#d5cba9', bare: 1 },
  6043: { style: 4.8, color: '#dccda2', bare: 1 },
  25472: { style: 4.8, color: '#8f4a43', bare: 1 },
  1905: { style: 4.8, color: '#e6e1d2', bare: 1 },
  1400: { style: 4.8, color: '#b9b096', bare: 1 },
  1903: { style: 4.8, color: '#d9d4c5', bare: 1 },
  37396: { style: 4.8, color: '#e6dfcb', bare: 1 },
};
for (const [id, color] of Object.entries({ ...SIGHTS, ...BLVD, ...MID, ...MARKET, ...MOSQUE, ...GESHER }))
  REAL[id] = { style: 4.8, color, bare: 1 };
const IRON = '#3b3a38',
  WHITE = '#ece9e0',
  GREEN = '#1f6a45',
  STONE = '#cdbb93',
  SLAB = '#b5ad9a',
  D = 0.24;
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export class Front {
  constructor(r, G) {
    this.g = new Bag();
    this.gs = [];
    this.gt = [];
    this.stone = 0;
    this.gl = [];
    this.G = G;
    const P = [];
    for (let i = 0; i < r.length; i += 2) P.push([r[i] / 10, r[i + 1] / 10]);
    this.P = P;
    this.n = 0;
  }
  // edge i, seen from the street: x runs to the right from the middle, z comes towards the viewer. out: how far the wall stands in front of the outline
  on(i, out = 0) {
    const a = this.P[i],
      b = this.P[(i + 1) % this.P.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz),
      nx = dz / L,
      nz = -dx / L;
    this.L = L;
    this.F = new THREE.Matrix4()
      .makeRotationY(Math.atan2(nx, nz))
      .setPosition((a[0] + b[0]) / 2 + nx * out, 0, (a[1] + b[1]) / 2 + nz * out);
    return L;
  }
  run(a, b) {
    const P = this.P;
    this.P = [a, b];
    const L = this.on(0);
    this.P = P;
    return L;
  }
  add(g, col) {
    if (!this.stone) return void this.g.push(g, col);
    g = g.index ? g.toNonIndexed() : g;
    if (this.stone) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const c = new THREE.Color(col),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.stone === 2 ? this.gt : this.gs).push(g);
  }
  put(g, col) {
    this.add(g.applyMatrix4(this.F), col);
  }
  box(x, y, z, w, h, d, col, solid) {
    if (solid) this.G.part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), this.F);
    this.stone ? this.put(slim(w, h, d).translate(x, y, z), col) : this.g.box(this.F, x, y, z, w, h, d, col);
  }
  // glass: kind 0 room behind a window, 1 shop, 2 no light; every pane remembers its own corner and number
  pane(x, y, w, h, z, kind = 0) {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed(),
      n = 6,
      q = new Float32Array(n * 4),
      u = g.attributes.uv,
      r = hash(++this.n + this.P[0][0]);
    for (let i = 0; i < n; i++) q.set([u.getX(i), u.getY(i), r, kind], i * 4);
    g.setAttribute('q', new THREE.BufferAttribute(q, 4));
    g.setAttribute(
      'qs',
      new THREE.BufferAttribute(
        new Float32Array(n * 3).map((_, i) => [w, h, y][i % 3]),
        3,
      ),
    );
    g.deleteAttribute('uv');
    this.gl.push(g.translate(x, y + h / 2, z).applyMatrix4(this.F));
  }
  // the wall with its openings cut out: o = { x, y, w, h, arch }
  wall(y0, y1, col, o = [], L = this.L) {
    const s = new THREE.Shape(
      [
        [-L / 2, y0],
        [L / 2, y0],
        [L / 2, y1],
        [-L / 2, y1],
      ].map((q) => new THREE.Vector2(...q)),
    );
    if (!o.length) return this.put(new THREE.PlaneGeometry(L, y1 - y0).translate(0, (y0 + y1) / 2, 0), col);
    for (const q of o) {
      const a = q.x - q.w / 2,
        b = q.x + q.w / 2,
        p = [[a, q.y]];
      if (q.arch) {
        const H = q.y + q.h - q.arch;
        p.push([a, H]);
        if (q.pt) {
          const u = q.w / 2,
            r = (q.arch * q.arch + u * u) / (2 * u);
          for (let i = 1; i < 12; i++) {
            const X = -u + (q.w * i) / 12,
              e = u - Math.abs(X);
            p.push([q.x + X, H + Math.sqrt(Math.max(0, r * r - (r - e) * (r - e)))]);
          }
        } else
          for (let i = 1; i < 10; i++) {
            const t = (Math.PI * i) / 10;
            p.push([q.x - (Math.cos(t) * q.w) / 2, H + Math.sin(t) * q.arch]);
          }
        p.push([b, H], [b, q.y]);
      } else p.push([a, q.y + q.h], [b, q.y + q.h], [b, q.y]);
      s.holes.push(new THREE.Path(p.map((v) => new THREE.Vector2(...v))));
    }
    this.put(new THREE.ShapeGeometry(s, 4), col);
    for (const q of o) {
      const d = q.d || D,
        a = q.x - q.w / 2,
        b = q.x + q.w / 2,
        t = q.y + q.h,
        pl = (w, h) => new THREE.PlaneGeometry(w, h);
      this.put(
        pl(d, q.h)
          .rotateY(Math.PI / 2)
          .translate(a, q.y + q.h / 2, -d / 2),
        col,
      );
      this.put(
        pl(d, q.h)
          .rotateY(-Math.PI / 2)
          .translate(b, q.y + q.h / 2, -d / 2),
        col,
      );
      this.put(
        pl(q.w, d)
          .rotateX(Math.PI / 2)
          .translate(q.x, t, -d / 2),
        col,
      );
      this.put(
        pl(q.w, d)
          .rotateX(-Math.PI / 2)
          .translate(q.x, q.y, -d / 2),
        col,
      );
    }
  }
  slats(x, y, w, h, z, col) {
    this.box(x, y + h / 2, z - 0.02, w, h, 0.03, col);
    for (const s of [-1, 1]) this.box(x + s * (w / 2 - 0.03), y + h / 2, z + 0.01, 0.06, h, 0.05, col);
    for (const k of [0, 0.5, 1]) this.box(x, y + 0.04 + k * (h - 0.08), z + 0.01, w, 0.07, 0.05, col);
    const n = Math.round(h / 0.1);
    for (let i = 0; i < n; i++)
      this.put(
        new THREE.PlaneGeometry(w - 0.12, (h / n) * 1.05)
          .rotateX(-0.5)
          .translate(x, y + ((i + 0.5) * h) / n, z + 0.012),
        col,
      );
  }
  frame(x, y, w, h, z, col, n = 2, bar = 0) {
    const t = 0.055;
    for (const s of [-1, 1]) this.box(x + s * (w / 2 - t / 2), y + h / 2, z, t, h, 0.06, col);
    for (const s of [0, 1]) this.box(x, y + (s ? h - t / 2 : t / 2), z, w, t, 0.06, col);
    for (let i = 1; i < n; i++) this.box(x - w / 2 + (w * i) / n, y + h / 2, z, 0.05, h, 0.05, col);
    if (bar) this.box(x, y + h * bar, z, w, 0.05, 0.05, col);
  }
  // what stands in an opening. k: g window, s closed louvres, o louvres open to the sides, d green door, w white rolled blind, h half rolled, l lattice, r roller shutter, S shop, x empty
  fill(q) {
    const { x, y, w, h } = q,
      z = -(q.d || D) + 0.03;
    let { k, col } = q;
    if ((k === 'r' || k === 'l') && w > 1.3 && !q.keep && hash(x * 3.7 + w + this.P[0][0]) < 0.8) {
      k = 'S';
      col = '#3a3d3f';
    }
    if (k === 'g') {
      this.pane(x, y, w, h, z - 0.02);
      this.frame(x, y, w, h, z + 0.02, col || WHITE, q.n || Math.max(2, Math.round(w / 0.8)), q.bar);
    } else if (k === 's') {
      const n = q.n || Math.max(1, Math.round(w / 0.62));
      for (let i = 0; i < n; i++)
        this.slats(x - w / 2 + ((i + 0.5) * w) / n, y, w / n - 0.02, h, z + 0.06, col || WHITE);
    } else if (k === 'o') {
      this.pane(x, y, w, h, z - 0.02);
      this.frame(x, y, w, h, z + 0.02, col || WHITE, 2, 0.72);
      const F = this.F;
      for (const s of [-1, 1]) {
        this.F = F.clone()
          .multiply(new THREE.Matrix4().makeTranslation(x + (s * w) / 2, y, 0.03))
          .multiply(new THREE.Matrix4().makeRotationY(-s * 0.5));
        this.slats(s * w * 0.25, 0, w * 0.5, h, 0.02, q.leaf || col || WHITE);
      }
      this.F = F;
    } else if (k === 'd') {
      this.pane(x, y + h * 0.4, w, h * 0.6, z - 0.02);
      this.box(x, y + h * 0.2, z, w, h * 0.4, 0.05, col);
      this.frame(x, y, w, h, z + 0.03, col, 2, 0.76);
      this.box(x, y + h * 0.4, z + 0.03, w, 0.06, 0.05, col);
    } else if (k === 'w' || k === 'h') {
      const c = k === 'w' ? h : h * (0.35 + 0.3 * hash(this.n + 3));
      if (k === 'h') {
        this.pane(x, y, w, h, z - 0.02);
        this.frame(x, y, w, h, z, '#5d6265', Math.max(2, Math.round(w / 0.8)));
      }
      this.box(x, y + h - c / 2, z + 0.05, w - 0.02, c, 0.03, col || '#d9d8d2');
      for (let i = 1; i < c / 0.11; i++) this.box(x, y + h - i * 0.11, z + 0.068, w - 0.02, 0.015, 0.01, '#aeaca4');
      this.box(x, y + h - 0.09, z + 0.1, w, 0.18, 0.12, col || '#d9d8d2');
    } else if (k === 'r') {
      this.box(x, y + h / 2, z, w, h, 0.03, col || '#9a9d9b');
      for (let i = 1; i < h / 0.13; i++)
        this.put(
          new THREE.PlaneGeometry(w - 0.05, 0.1).rotateX(-0.4).translate(x, y + i * 0.13, z + 0.035),
          col || '#a5a8a6',
        );
      this.box(x, y + h - 0.14, z + 0.12, w, 0.28, 0.26, '#7f8280');
    } else if (k === 'l') {
      this.pane(x, y, w, h, z - 0.06, 1);
      for (let u = -h; u < w; u += 0.19)
        for (const s of [0, 1]) {
          const a = Math.max(0, u),
            b = Math.min(w, u + h);
          if (b - a < 0.05) continue;
          const l = (b - a) * 1.414,
            c = (a + b) / 2,
            v = c - u;
          this.put(
            new THREE.PlaneGeometry(l, 0.018)
              .rotateZ(s ? -0.7854 : 0.7854)
              .translate(x - w / 2 + c, y + (s ? h - v : v), z + s * 0.006),
            '#a9aaa6',
          );
        }
    } else if (k === 'S') {
      this.pane(x, y + 0.25, w, h - 0.25, z, 1);
      this.frame(x, y, w, h, z + 0.03, col || '#4a4d4f', Math.max(2, Math.round(w / 1.1)), 0.74);
      this.box(x, y + 0.13, z + 0.03, w, 0.26, 0.06, col || '#4a4d4f');
    } else if (k === 'b') {
      this.box(x, y + h / 2, z - 0.02, w, h, 0.03, col || '#a8a294');
      this.pane(x + w * 0.18, y, w * 0.3, h * 0.9, z + 0.005);
      this.frame(x + w * 0.18, y, w * 0.3, h * 0.9, z + 0.02, WHITE);
      this.box(x - w * 0.28, y + h * 0.35, z + 0.1, w * 0.16, h * 0.4, 0.2, '#7d5a3e');
      this.line(
        [
          [x - w / 2, y + h * 0.82, -0.12],
          [x, y + h * 0.76, -0.12],
          [x + w / 2, y + h * 0.82, -0.12],
        ],
        0.008,
        '#ddd',
      );
      for (let i = 0; i < 4; i++)
        this.box(
          x - w * 0.4 + i * 0.32,
          y + h * 0.62,
          -0.12,
          0.26,
          h * 0.32,
          0.015,
          ['#c9d4d8', '#9c4b46', '#e6e0cf', '#5a7488'][i],
        );
    } else this.box(x, y + h / 2, z, w, h, 0.02, col || '#2c2824');
  }
  face(y0, y1, col, o) {
    this.wall(y0, y1, col, o);
    const st = this.stone;
    this.stone = 0;
    for (const q of o) this.fill(q);
    this.stone = st;
  }
  // iron rail around a slab: fine posts with two bands and a row of squares, or plain bars
  rail(x, y, w, d, col = IRON, bars = false) {
    const seg = (cx, cz, l, side) => {
      const b = (u, h, a, c) =>
        side ? this.box(cx, y + h, cz + u, 0.022, c, a, col) : this.box(cx + u, y + h, cz, a, c, 0.022, col);
      for (const h of bars ? [0.08, 0.98] : [0.08, 0.3, 0.62, 0.98]) b(0, h, l, h > 0.9 ? 0.035 : 0.022);
      const n = Math.max(1, Math.round(l / (bars ? 0.13 : 0.42)));
      for (let i = 0; i <= n; i++) b((i / n - 0.5) * l, 0.5, 0.022, 0.98);
      if (!bars)
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * l,
            s = (l / n) * 0.24;
          b(u, 0.46, s * 2, 0.02);
          for (const q of [-1, 1]) b(u + q * s, 0.46, 0.02, 0.3);
        }
    };
    seg(x, d - 0.04, w, 0);
    for (const s of [-1, 1]) if (d > 0.3) seg(x + s * (w / 2 - 0.01), d / 2, d - 0.06, 1);
  }
  balcony(x, y, w, d, col, bars) {
    this.box(x, y - 0.08, d / 2, w + 0.06, 0.16, d, SLAB, 1);
    this.box(x, y - 0.19, d * 0.4, w - 0.3, 0.1, d * 0.8, SLAB);
    this.rail(x, y, w, d, col, bars);
  }
  pots(x, y, z, n, col = '#b5603c') {
    for (let i = 0; i < n; i++) {
      const X = x + (i - (n - 1) / 2) * 0.62;
      this.box(X, y, z, 0.52, 0.16, 0.2, col);
      for (let k = 0; k < 7; k++)
        this.put(
          new THREE.OctahedronGeometry(0.1 + 0.05 * hash(k + X))
            .scale(1, 1.2, 0.8)
            .translate(
              X + (hash(k * 3 + X) - 0.5) * 0.5,
              y + 0.15 + 0.14 * hash(k + i),
              z + (hash(k * 7) - 0.5) * 0.16,
            ),
          ['#4f7a3c', '#3f6833', '#6d8f45', '#b8476a'][k % 7 === 6 ? 3 : k % 3],
        );
    }
  }
  ac(x, y) {
    this.box(x, y, 0.24, 0.82, 0.58, 0.3, '#d9d8d0');
    this.put(new THREE.CircleGeometry(0.21, 14).translate(x - 0.12, y, 0.395), '#3b3d3e');
    this.put(new THREE.RingGeometry(0.197, 0.222, 14).translate(x - 0.12, y, 0.402), '#c4c3bb');
    for (const s of [-1, 1]) this.box(x + s * 0.3, y - 0.34, 0.2, 0.04, 0.06, 0.4, '#77756f');
    this.line(
      [
        [x + 0.4, y - 0.1, 0.2],
        [x + 0.5, y - 0.5, 0.06],
        [x + 0.48, y - 1.3, 0.03],
      ],
      0.018,
      '#c9c7be',
    );
  }
  line(p, r, col) {
    this.put(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))),
        p.length > 3 ? 8 : 5,
        r,
        3,
      ),
      col,
    );
  }
  pipe(x, y0, y1, col = '#7f8784', r = 0.055) {
    this.put(new THREE.CylinderGeometry(r, r, y1 - y0, 6, 1, true).translate(x, (y0 + y1) / 2, 0.09), col);
    for (let y = y0 + 0.8; y < y1; y += 2) this.box(x, y, 0.06, 0.15, 0.05, 0.1, col);
  }
  awning(x, y, w, d, col, s2) {
    const n = s2 ? Math.round(w / 0.3) : 1;
    for (let i = 0; i < n; i++) {
      const X = x - w / 2 + ((i + 0.5) * w) / n,
        c = i % 2 ? s2 : col;
      this.put(new THREE.BoxGeometry(w / n, 0.03, d).rotateX(0.35).translate(X, y - d * 0.17, d / 2), c);
      this.box(X, y - d * 0.37 - 0.1, d * 0.97, w / n, 0.2, 0.02, c);
    }
  }
  // a band that runs around several corners: outline moved outwards by a and by b
  band(i0, i1, y0, y1, a, b, col, solid) {
    const P = this.P,
      N = P.length,
      at = (i, d) => {
        const p = P[(i + N) % N],
          q = i === i0 ? P[(i + 1) % N] : P[(i - 1 + N) % N],
          n = (u, v) => {
            const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
            return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l];
          };
        const A = i === i0 ? n(p, q) : n(q, p),
          B = i === i1 ? A : n(p, P[(i + 1) % N]),
          k = 1 + A[0] * B[0] + A[1] * B[1],
          m = Math.min(1.7, 2 / Math.max(0.4, k));
        return [p[0] + ((A[0] + B[0]) / 2) * d * m, p[1] + ((A[1] + B[1]) / 2) * d * m];
      };
    const v = [];
    const quad = (p, q, r, s) => v.push(...p, ...q, ...r, ...p, ...r, ...s);
    for (let i = i0; i < i1; i++) {
      const A = at(i, a),
        B = at(i + 1, a),
        C = at(i + 1, b),
        E = at(i, b),
        p = (u, y) => [u[0], y, u[1]];
      quad(p(C, y0), p(E, y0), p(E, y1), p(C, y1));
      quad(p(E, y1), p(A, y1), p(B, y1), p(C, y1));
      quad(p(A, y0), p(E, y0), p(C, y0), p(B, y0));
      if (a > 0.05) quad(p(A, y0), p(B, y0), p(B, y1), p(A, y1));
      if (i === i0) quad(p(E, y0), p(A, y0), p(A, y1), p(E, y1));
      if (i === i1 - 1) quad(p(B, y0), p(C, y0), p(C, y1), p(B, y1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    this.add(g, col);
  }
}
// n equal openings along a wall
export const row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i));

const PLANS = {
  // the corner house: shops under a red canopy, a shabby mezzanine, one good floor with iron balconies
  25078(h, top) {
    const C = '#d5cba9',
      M = '#aaa48f',
      y = 5.55,
      n = h.P.length,
      SH = '#c9c0a4',
      street = [0, 2, 4, 6, 8, 9, 10, 12];
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (!street.includes(i)) {
        h.wall(0, top, C);
        continue;
      }
      if (L < 3) {
        h.wall(0, 5.3, M);
        h.wall(5.3, top, C);
        continue;
      }
      const k = Math.max(1, Math.round(L / 2.75)),
        big = i === 9 ? 1 : k,
        kinds = {
          9: ['s'],
          10: ['s', 's', 's'],
          12: ['d', 'd', 'o', 's', 's'],
          8: ['s', 's'],
          2: ['s', 's', 'g', 's'],
        }[i] || ['s'];
      h.face(
        0,
        3.15,
        i === 9 || i === 10 || i === 8 ? '#6d3a34' : SH,
        row(L, i === 9 ? 1 : Math.max(1, Math.round(L / 3)), (x, j) => ({
          x,
          y: 0.12,
          w: L / (i === 9 ? 1 : Math.max(1, Math.round(L / 3))) - 0.5,
          h: 2.65,
          k: i === 12 ? ['S', 'l', 'l', 'S'][j % 4] : i === 2 ? ['S', 'r', 'S'][j % 3] : 'S',
          d: 0.32,
        })),
      );
      h.face(
        3.15,
        5.3,
        M,
        row(L, big, (x, j) => ({
          x: x + (j % 2 ? 0.2 : -0.15),
          y: 3.95,
          w: j % 3 === 1 ? 0.62 : 1.15,
          h: 0.85,
          k: ['x', 'g', 'h'][(j + i) % 3],
          col: j % 3 === 0 ? '#2a2826' : undefined,
        })),
      );
      h.face(
        5.3,
        top,
        C,
        row(L, big, (x, j) => {
          const q = kinds[j % kinds.length];
          return { x, y: y + 0.02, w: q === 'd' ? 1.15 : 1.25, h: 2.35, k: q, col: q === 'd' ? GREEN : undefined };
        }),
      );
      row(L, big, (x, j) => {
        const g = i === 12 && j < 2;
        h.balcony(x, y, Math.min(2, L / big - 0.35), 0.82, g ? '#2d7a4e' : i === 12 && j === 2 ? '#d8d6cc' : IRON);
        if ((j + i) % 2 === 0 || g) h.pots(x, y + 0.98, 0.84, 2);
        if (g) h.pots(x - 0.3, y + 0.1, 0.6, 2);
      });
      if (i !== 9)
        row(L, big, (x, j) => {
          if ((j * 7 + i) % 3 !== 0) h.ac(x + 1, 3.75 + (j % 2) * 0.5);
        });
      if (i === 10) {
        h.pipe(L / 2 - 0.15, 0.1, top - 1, '#6f7f86', 0.08);
      }
      if (i === 12) {
        h.pipe(-L / 2 + 0.25, 0.1, top - 0.6);
        h.pipe(1.4, 0.1, 5.2, '#8d8f8b');
      }
      for (let c = 0; c < 4; c++)
        h.line(
          [
            [-L / 2, 5.2 - c * 0.07, 0.05],
            [-L / 6, 5 - c * 0.09, 0.08],
            [L / 5, 5.1 - c * 0.05, 0.07],
            [L / 2, 5.25 - c * 0.06, 0.05],
          ],
          0.013,
          '#25231f',
        );
      if (i === 12 || i === 2)
        for (let c = 0; c < 9; c++) {
          const x = (hash(c + i) - 0.5) * L * 0.8;
          for (let j = 0; j < 6; j++)
            h.put(
              new THREE.OctahedronGeometry(0.16 + 0.1 * hash(j + c))
                .scale(1.2, 0.9, 0.7)
                .translate(x + (hash(j * 5 + c) - 0.5) * 0.8, top - 0.1 - 0.3 * hash(j + c * 3), 0.08),
              ['#4b6e35', '#5f7f3d', '#3c5c2d'][j % 3],
            );
        }
    }
    h.band(8, 11, 3.02, 3.24, 0, 1.15, '#a63a32');
    h.band(8, 13, top - 1.22, top - 1, 0, 0.2, '#c9bf9f');
    h.band(0, 9, top - 1.22, top - 1, 0, 0.16, '#c9bf9f');
    h.band(0, 13, top - 0.06, top + 0.04, -0.1, 0.06, '#bfb596');
  },
  // number 16: stone below, a strip of glass blocks, three floors of wide windows over salmon bands
  6043(h, top) {
    const C = '#dccda2',
      R = '#c9765c',
      fl = [6.9, 10.3, 13.7],
      front = { 10: 1, 17: 1, 0: 1, 13: 1, 14: 1, 15: 1, 12: 1 },
      n = h.P.length;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 1) {
        h.wall(0, top, C);
        continue;
      }
      if (!front[i]) {
        const w = L > 4 ? row(L, Math.round(L / 3), (x) => x) : [];
        h.face(
          0,
          top,
          C,
          w.flatMap((x) => fl.map((y) => ({ x, y: y + 0.9, w: 1.2, h: 1.3, k: hash(x + y) > 0.5 ? 'g' : 'h' }))),
        );
        continue;
      }
      h.face(
        0,
        3.3,
        STONE,
        L > 4
          ? row(L, Math.round(L / 3.6), (x) => ({
              x,
              y: 0.75,
              w: L / Math.round(L / 3.6) - 0.8,
              h: 2.1,
              k: 'S',
              col: '#c9ccca',
            }))
          : [],
      );
      const nar = L > 3 && [
        { x: (i === 10 ? -1 : 1) * (L / 2 - 1.1), y: 4.75, w: 1.5, h: 0.8, k: 'g', col: '#5a605f' },
      ];
      h.face(3.3, 5.9, STONE, nar || []);
      for (let y = 0.5; y < 5.8; y += 0.42) h.box(0, y, 0.003, L, 0.016, 0.012, '#a5946e');
      for (let y = 3.4, j = 0; y < 5.7; y += 0.42, j++)
        for (let x = -L / 2 + 0.4 + (j % 2) * 0.4; x < L / 2; x += 0.8)
          if (!nar || Math.abs(x - nar[0].x) > 0.85) h.box(x, y + 0.2, 0.003, 0.014, 0.4, 0.012, '#a5946e');
      h.wall(5.9, 6.12, C);
      h.put(new THREE.PlaneGeometry(L, 0.5).translate(0, 6.37, -0.05), '#6f8f8a');
      for (let x = -L / 2; x <= L / 2; x += 0.25) h.box(x, 6.37, -0.03, 0.02, 0.5, 0.03, '#a9bab4');
      h.box(0, 6.37, -0.03, L, 0.02, 0.03, '#a9bab4');
      h.wall(6.62, 6.9, C);
      fl.forEach((y, f) => {
        const N = Math.max(1, Math.round(L / 1.9)),
          b = f === 2 ? top : y + 3.4;
        h.face(
          y,
          b,
          C,
          row(L, N, (x, j) => ({
            x,
            y: y + 0.62,
            w: L / N - 0.1,
            h: 2.05,
            k: ['g', 'g', 'w', 's', 'h'][Math.floor(hash(j * 3 + f * 5 + i) * 5)],
            n: 2,
            col: undefined,
            d: 0.3,
          })),
        );
        h.box(0, y + 0.32, 0.012, L, 0.5, 0.02, R);
        h.box(0, y + 0.02, 0.06, L, 0.1, 0.12, C);
        h.box(0, y + 2.82, 0.05, L, 0.12, 0.1, C);
        h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.12));
        h.rail(0, y + 0.55, L - 0.06, 0.14, '#cfcabb', true);
        h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.12));
        if (L > 5) {
          h.pots(-L / 4 + f, y + 1.45, 0.28, 2, '#9dbf2a');
          h.ac(L / 4 - f * 0.6, y + 1);
        }
      });
      if (i === 10) h.pipe(L / 2 - 0.1, 0.1, top);
    }
    h.band(10, 17, top - 0.1, top + 0.02, -0.1, 0.12, '#d3c59b');
    h.band(17, 18, top - 0.1, top + 0.02, -0.1, 0.12, '#d3c59b');
    h.on(10);
    h.box(-0.6, 3.05, 0.16, 5.6, 0.62, 0.22, '#c6cfcf');
    h.awning(2.6, 2.7, 2, 1, '#d9d8d2');
  },
  // the red house with the round corner: a dark tiled belt, a ribbon window, a balcony with a stepped parapet
  25472(h, top) {
    const R = '#8f4a43',
      T = '#30383a',
      GREY = '#a29c8c',
      n = h.P.length,
      V = [3, 4, 5, 6, 7, 8];
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (!V.includes(i)) {
        h.face(
          0,
          top,
          R,
          L > 2.5
            ? row(L, Math.round(L / 3), (x, j) => ({ x, y: 6.1, w: 1, h: 1.5, k: j % 2 ? 'g' : 'o', leaf: '#8c5a36' }))
            : [],
        );
        continue;
      }
      h.face(
        0,
        2.9,
        '#8f8877',
        L > 1.5
          ? [{ x: 0, y: 0.15, w: L - 0.4, h: 2.5, k: i === 8 ? 'r' : 'S', col: i === 8 ? '#c9cac6' : '#5a4a3a' }]
          : [],
      );
      h.wall(2.9, 4.2, T);
      for (let y = 3.1; y < 4.2; y += 0.19) h.box(0, y, 0.003, L, 0.012, 0.01, '#59635f');
      for (let x = -L / 2 + 0.15; x < L / 2; x += 0.3) h.box(x, 3.6, 0.003, 0.012, 1.15, 0.01, '#59635f');
      h.face(
        4.2,
        5.35,
        '#b1aa99',
        L > 0.8
          ? [{ x: 0, y: 4.32, w: L - 0.12, h: 0.88, k: 'g', col: '#8a8f90', n: Math.max(1, Math.round(L / 0.65)) }]
          : [],
      );
      h.wall(5.35, 5.75, R);
      h.face(
        5.75,
        top,
        '#7d3a37',
        L > 1.9
          ? row(L, L > 4 ? 2 : 1, (x, j) => ({
              x,
              y: j ? 6.4 : 5.85,
              w: j ? 1.4 : 1,
              h: j ? 1.35 : 2.1,
              k: j ? 'g' : 'o',
              col: WHITE,
              leaf: '#8c5a36',
            }))
          : [],
      );
    }
    h.band(3, 9, 2.86, 3.02, 0, 0.5, GREY);
    h.band(3, 9, 4.18, 4.3, 0, 0.1, GREY);
    h.band(3, 9, 5.62, 5.8, 0, 1.1, GREY);
    h.band(3, 9, 5.8, 6.3, 0.98, 1.1, R);
    h.band(3, 5, 6.3, 6.72, 0.98, 1.1, R);
    h.band(8, 9, 6.3, 6.72, 0.98, 1.1, R);
    for (const y of [6.5, 6.72, 6.9]) h.band(3, 9, y, y + 0.03, 1.03, 1.06, IRON);
    h.band(3, 9, 8.35, 8.6, 0, 1.1, GREY);
    h.band(3, 9, 8.6, 9.05, 0.95, 1.1, R);
    h.band(3, 5, 9.05, 9.4, 0.95, 1.1, R);
    h.band(8, 9, 9.05, 9.4, 0.95, 1.1, R);
    h.band(3, 9, 9.25, 9.28, 1, 1.04, IRON);
    h.on(8);
    h.ac(1, 7.9);
    h.pipe(-2.7, 0.1, top);
  },
  // the clinic: a white block, one framed column of windows towards the boulevard, a grid of slabs to the street
  1905(h, top) {
    const C = '#e6e1d2',
      F = [4.5, 7.9, 11.3, 14.7, 18.1],
      n = h.P.length,
      STR = '#8fa3a3';
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 3.2) {
        h.wall(0, top, C);
        continue;
      }
      const side = i === 7 || i === 1,
        N = side ? 1 : Math.round(L / 2.35);
      h.face(
        0,
        4.1,
        STONE,
        side
          ? [
              { x: -1.6, y: 1.5, w: 1.1, h: 1.1, k: 'g' },
              { x: 2.2, y: 0.15, w: 2.2, h: 2.7, k: 'S' },
            ]
          : row(L, Math.max(1, Math.round(L / 3.4)), (x, j) => ({
              x,
              y: 0.15,
              w: 2.4,
              h: 2.8,
              k: j % 3 === 1 ? 'r' : 'S',
            })),
      );
      for (let y = 0.5; y < 4; y += 0.45) h.box(0, y, 0.003, L, 0.016, 0.012, '#a5946e');
      h.face(
        4.1,
        top,
        C,
        F.flatMap((y) =>
          row(side ? 2.2 : L, N, (x, j) =>
            side
              ? { x: 0.6, y: y + 0.35, w: 1.9, h: 2.35, k: 'g', n: 2, bar: 0.5, col: '#c9d2cd' }
              : {
                  x,
                  y: y + 0.75,
                  w: L / N - 0.5,
                  h: 1.65,
                  k: hash(j + y) > 0.75 ? 'h' : 'g',
                  n: 2,
                  col: '#59605f',
                  d: 0.3,
                },
          ),
        ),
      );
      if (side) {
        for (const s of [-1, 1]) h.box(0.6 + s * 1.15, 12.2, 0.12, 0.24, 16, 0.24, C);
        h.box(0.6, 4.3, 0.12, 2.5, 0.24, 0.24, C);
        h.box(0.6, 20.2, 0.12, 2.5, 0.24, 0.24, C);
        h.box(0, 4.15, 0.25, L, 0.2, 0.5, C);
      } else if (L > 6) {
        for (const y of [...F, top - 0.9]) h.box(0, y + 0.05, 0.28, L, 0.14, 0.56, C, 1);
        for (let j = 0; j <= N; j++)
          h.box(-L / 2 + (j * L) / N, (F[0] + top - 0.9) / 2, 0.2, 0.2, top - 0.9 - F[0], 0.4, C);
        row(L, N, (x, j) => {
          if (hash(j * 9 + i) > 0.55) h.ac(x, F[j % 5] + 0.45);
        });
      }
    }
    h.band(7, 8, top - 0.08, top + 0.04, -0.1, 0.1, C);
  },
  // four floors of the sixties: the upper three stand a metre out over the pavement, windows from pier to pier behind rails
  1400(h, top) {
    const C = '#b9b096',
      DK = '#8d8672',
      n = h.P.length,
      y0 = 4.3,
      H = (top - y0 - 0.5) / 3,
      O = 1.05;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i !== 2 && i !== 4 && i !== 7) {
        h.wall(0, top, C);
        continue;
      }
      if (i === 7 || i === 4) {
        h.face(
          0,
          top,
          C,
          row(L, i === 7 ? 3 : 1, (x) =>
            [1, 2, 3].map((f) => ({ x, y: 1.3 + f * 3.6, w: 1.2, h: 1.2, k: 'g' })),
          ).flat(),
        );
        continue;
      }
      h.face(
        0,
        y0,
        '#bdb59c',
        row(L, 8, (x, j) => ({
          x,
          y: 0.12,
          w: L / 8 - 0.45,
          h: j === 6 ? 3.6 : 2.9,
          k: ['S', 'r', 'S', 'l', 'x', 'S', 'r', 'S'][j],
          col: j === 6 ? '#c4452a' : j === 4 ? '#4a2f22' : undefined,
        })),
      );
      row(L, 8, (x, j) => {
        if (j === 6) h.box(x, 3.2, 0.04, L / 8 - 0.3, 1.2, 0.06, '#c4452a');
        if (j % 3 === 0) h.awning(x, 3.35, L / 8 - 0.3, 1, '#6d6a60');
        if (j % 2) h.ac(x + 0.8, 3.7);
      });
      h.on(i, O);
      for (let f = 0; f < 3; f++) {
        const y = y0 + f * H + (f ? 0 : 0);
        h.face(
          y,
          f === 2 ? top : y + H,
          C,
          row(L, 10, (x, j) => ({
            x,
            y: y + 0.75,
            w: L / 10 - 0.22,
            h: H - 1.15,
            d: 0.34,
            n: 3,
            k: ['g', 'g', 'h', 's', 'g', 'w', 'g', 'h'][Math.floor(hash(j * 4.3 + f * 7) * 8)],
            col: undefined,
          })),
        );
        h.box(0, y + 0.35, 0.05, L, 0.14, 0.1, DK);
        h.box(0, y + H - 0.2, 0.06, L, 0.14, 0.12, DK);
        row(L, 10, (x, j) => {
          h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.02));
          h.rail(x, y + 0.5, L / 10 - 0.2, 0.16, IRON, true);
          h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.02));
          if (hash(j * 3.1 + f) > 0.62) h.pots(x, y + 1.5, 0.26, 2);
          if (hash(j * 5.7 + f * 2) > 0.68) h.ac(x + 0.4, y + 0.95);
        });
      }
      for (let j = 0; j <= 10; j++) h.box(-L / 2 + (j * L) / 10, (y0 + top) / 2, 0.05, 0.16, top - y0, 0.14, C);
      h.box(0, y0 - 0.08, -O / 2, L, 0.16, O, DK, 1);
      h.box(0, top - 0.06, -O / 2, L, 0.12, O + 0.1, DK);
      for (const s of [-1, 1])
        h.put(
          new THREE.PlaneGeometry(O, top - y0)
            .rotateY((s * Math.PI) / 2)
            .translate((s * L) / 2, (top + y0) / 2, -O / 2),
          C,
        );
    }
  },
  // the white eclectic house: four columns of balconies on brackets, tall doors, arches under the cornice, pink piers at the corners
  37396(h, top) {
    const C = '#e6dfcb',
      W = '#f1ece0',
      F = [4.4, 7.4, 10.4],
      n = h.P.length;
    const fancy = (L, N) => {
      h.face(
        4.1,
        top,
        C,
        F.flatMap((y, f) =>
          row(L, N * 2, (x, j) => ({
            x: x + (j % 2 ? -0.35 : 0.35),
            y: y + (j % 2 ? 0.06 : 0.8),
            w: j % 2 ? 1.1 : 0.95,
            h: j % 2 ? 2.35 : 1.6,
            k: j % 2 ? ['o', 's', 'd'][(j + f) % 3] : ['g', 's', 'h'][(j + f * 2) % 3],
            arch: f === 2 && j % 2 ? 0.5 : 0,
            col: (j + f) % 3 === 0 ? '#7f9c86' : WHITE,
          })),
        ),
      );
      F.forEach((y, f) =>
        row(L, N * 2, (x, j) => {
          if (!(j % 2)) {
            h.box(x + 0.35, y + 0.72, 0.07, 1.2, 0.1, 0.16, W);
            return;
          }
          const X = x - 0.35,
            w = 2.3;
          h.box(X, y - 0.07, 0.5, w, 0.15, 1, W, 1);
          for (const s of [-1, 1]) {
            h.box(X + s * 0.8, y - 0.3, 0.3, 0.16, 0.32, 0.6, W);
            h.box(X + s * 0.8, y - 0.52, 0.16, 0.16, 0.16, 0.3, W);
          }
          h.box(X, y + 0.92, 0.95, w, 0.09, 0.16, W);
          for (const s of [-1, 1]) {
            h.box(X + s * (w / 2 - 0.06), y + 0.48, 0.95, 0.14, 0.9, 0.16, W);
            h.box(X + s * (w / 2 - 0.04), y + 0.92, 0.5, 0.1, 0.09, 1, W);
          }
          if (f === 1) {
            h.rail(X, y - 0.02, w - 0.2, 0.97, '#6c6a64', true);
          } else {
            for (let q = 0; q < 9; q++)
              h.put(
                new THREE.LatheGeometry(
                  [
                    [0.03, 0],
                    [0.06, 0.12],
                    [0.065, 0.3],
                    [0.03, 0.5],
                    [0.035, 0.78],
                    [0.055, 0.84],
                  ].map((v) => new THREE.Vector2(...v)),
                  6,
                ).translate(X - 0.92 + q * 0.23, y + 0.02, 0.95),
                W,
              );
          }
          if ((j + f) % 4 === 1) h.pots(X, y + 0.15, 0.7, 3);
          h.box(X, y + 2.6, 0.1, 1.5, 0.12, 0.22, W);
        }),
      );
    };
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i === 0 || i === 8) {
        const N = i ? 6 : 4;
        h.face(
          0,
          4.1,
          '#c9c2ae',
          row(L, Math.round(L / 3), (x, j) => ({
            x,
            y: 0.15,
            w: L / Math.round(L / 3) - 0.7,
            h: 2.95,
            k: ['S', 'r', 'S', 'l'][j % 4],
            d: 0.35,
          })),
        );
        fancy(L, N);
        for (const s of [-1, 1])
          for (const q of [0.18, 0.5]) h.box(s * (L / 2 - q), 8.8, 0.06, 0.16, 8.8, 0.14, '#d3a79a');
        h.box(0, 4.05, 0.12, L, 0.22, 0.26, W);
        if (!i)
          row(L, 6, (x, j) => {
            if (j % 2 === 0) h.awning(x, 3.5, 2.8, 1, ['#3f5e54', '#c9c2ae', '#a8443a'][j / 2]);
          });
      } else {
        const N = Math.max(1, Math.round(L / 3.2));
        h.face(
          0,
          top,
          C,
          L > 3
            ? F.flatMap((y) =>
                row(L, N, (x, j) => ({ x, y: y + 0.8, w: 0.95, h: 1.5, k: ['g', 's', 'h'][(j + (y | 0)) % 3] })),
              )
            : [],
        );
      }
    }
    h.band(8, 9, top - 0.85, top - 0.5, 0, 0.35, W);
    h.band(0, 1, top - 0.85, top - 0.5, 0, 0.35, W);
    h.band(0, 2, top - 0.1, top + 0.05, -0.1, 0.1, W);
    h.band(8, 9, top - 0.1, top + 0.05, -0.1, 0.1, W);
  },
};

// glazed tiles of the mosque's fence: a simple eight-pointed star repeated, and one round medallion; drawn here, not copied
function tileArt(scene) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'),
    star = (x, y, r, f, k = 0.72) => {
      g.fillStyle = f;
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          R = i % 2 ? r * k : r;
        g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
      }
      g.fill();
    };
  g.fillStyle = '#e9e2d0';
  g.fillRect(0, 0, 256, 256);
  for (const [x, y] of [
    [0, 0],
    [128, 0],
    [256, 0],
    [0, 128],
    [128, 128],
    [256, 128],
    [0, 256],
    [128, 256],
    [256, 256],
  ]) {
    star(x, y, 62, '#2c5d86');
    star(x, y, 52, '#e9e2d0');
    star(x, y, 42, '#3f7f6a');
    star(x, y, 28, '#c08a34');
    star(x, y, 14, '#23406b');
  }
  for (const [x, y] of [
    [64, 64],
    [192, 64],
    [64, 192],
    [192, 192],
  ]) {
    star(x, y, 30, '#23406b', 0.6);
    star(x, y, 17, '#b8573a', 0.6);
    star(x, y, 8, '#e9e2d0');
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = std({ map: t, roughness: 0.25 }, { key: 'zellij' }),
    put = (o, F) => {
      o.applyMatrix4(F);
      const q = new THREE.Mesh(o, m);
      q.receiveShadow = true;
      scene.add(q);
    },
    uv = (o, k) => {
      const a = o.attributes.uv;
      for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * k[0], a.getY(i) * k[1]);
      return o;
    };
  return {
    tiles: (F, x, y, z, w, h) => put(uv(new THREE.PlaneGeometry(w, h), [w / 0.5, h / 0.5]).translate(x, y, z), F),
    fount: (F, x, y, z) =>
      put(uv(new THREE.CircleGeometry(0.72, 28), [1.5, 1.5]).scale(1, 1.15, 1).translate(x, y, z), F),
  };
}
export function corner(scene, B, G) {
  const N =
    'float hq(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float hv(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z); }';
  // plaster that has seen sixty summers: broad patches, streaks that run down, dirt near the ground
  const wall = std(
    { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide },
    {
      key: 'realwall',
      fHead: N,
      color:
        'vec3 hp=cameraPosition+vFogW; vec3 fn=normalize(cross(dFdx(hp),dFdy(hp))); float st=hv(vec3(hp.x*4.2,hp.y*.28,hp.z*4.2)), bl=hv(hp*vec3(.7,.6,.7)), fi=hv(hp*7.); diffuseColor.rgb*=.8+.16*bl+.12*fi; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.58,.52),smoothstep(.62,.95,st)*.55*smoothstep(.2,.7,bl)); diffuseColor.rgb*=.72+.28*smoothstep(0.,1.6,hp.y+fi*.5); if(diffuseColor.r>2.8*diffuseColor.g&&diffuseColor.r>.13&&hp.z<-340.) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.24,.2)*(.75+.5*fi),smoothstep(.0,.05,hv(hp*vec3(.9,1.5,.9)+40.)+.34*hv(hp*6.)+.12*fi-.99)*.9); diffuseColor.rgb*=mix(1.,.5,smoothstep(.4,.8,-fn.y));',
    },
  );
  const hewn = std(
    { color: '#ebe0cf', vertexColors: true, roughness: 0.9, side: THREE.DoubleSide },
    stone('dressed', { key: 'hw', size: 3.1, relief: 0.8, contrast: 0.85 }),
  );
  const rock = std(
    { vertexColors: true, roughness: 0.92, side: THREE.DoubleSide },
    stone('rough', { size: 2.7, relief: 0.75, contrast: 0.72, deep: 0.035 }),
  );
  // glass: at night about half of the rooms are lit; a curtain, a lamp, a shelf are hinted at behind it
  const glass = std(
    { color: '#10161a', roughness: 0.12, metalness: 0, envMapIntensity: 1.3, side: THREE.DoubleSide },
    {
      key: 'realglass',
      uniforms: SHOPS,
      vHead:
        'attribute vec4 q; attribute vec3 qs; varying vec2 vU; flat varying vec2 vR; flat varying vec3 vQs; flat varying vec3 vWn;',
      vMain: 'vU=q.xy; vR=q.zw; vQs=qs; vWn=normal;',
      fHead: `${SHOP_CAST} varying vec2 vU; flat varying vec2 vR; flat varying vec3 vQs; flat varying vec3 vWn; float gh(float n){ return fract(sin(n*91.7)*4375.85); }
${SHOP_GLSL}`,
      emissive: `if(vR.y>.5){ vec3 N=normalize(vWn); vec2 rt=vec2(N.z,-N.x); float side=dot(vFogW,N); if(side<0.){ vec2 o=vec2((vU.x-.5)*vQs.x,vU.y*vQs.y+vQs.z), bc=(cameraPosition+vFogW).xz-rt*o.x; vec2 d=vec2(dot(vFogW.xz,rt),vFogW.y)/max(-side,.001); vec4 a=shopAt(bc+N.xz*.6); float k=a.x; if(vR.y>9.5){ k=floor(vR.y-9.5); if(a.x<0.||a.x>100.) a.yz=bc; } else if(k<0.||k>100.){ k=floor(gh(vR.x*5.)*24.99); a=vec4(k,bc,vR.x); }
      vec2 fq=fwidth(vU)*vQs.xy; float fr=.06+.7*pow(max(0.,1.-max(-side/length(vFogW),0.)),4.); vec3 sc=shopView(k,a,bc,rt,o,d,vQs.x,vQs.y+vQs.z,max(max(fq.x,fq.y),.0005),length(vFogW)); totalEmissiveRadiance+=sc*(1.-fr)*${skin.plain ? 'mix(1.05,1.3,uNight)' : 'mix(.5,1.3,smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz+N.xz*5.)))'}; } } else { vec4 vQ=vec4(vU,vR); float on=vQ.w>.5?step(.22,vQ.z):step(.52,vQ.z); vec2 u=vQ.xy; float a=gh(vQ.z*13.); vec3 w=mix(vec3(1.,.62,.3),vec3(1.,.8,.55),a); if(vQ.w<.5&&a>.86) w=vec3(.45,.6,1.);
      float cur=smoothstep(.0,.04,abs(u.x-.5)-(.18+.22*gh(vQ.z*7.))), fold=.78+.22*sin(u.x*90.+vQ.z*30.); float room=mix(.42,1.1,u.y)*(1.-.5*smoothstep(.0,.9,length(u-vec2(gh(vQ.z*3.),.85))));
      float sh=1.; if(vQ.w>.5){ float ro=floor(u.y*5.), fy=fract(u.y*5.), k=u.x*11.+gh(ro+vQ.z*9.)*3., it=floor(k), g=gh(it*1.7+ro*5.3+vQ.z*31.), top=.35+.5*gh(g*17.);
        vec3 gc=mix(vec3(.62,.5,.36),.42+.34*cos(6.28*(g+vec3(0.,.12,.24))),.8)*(.6+.6*gh(g*7.)); float in1=step(fy,top)*step(.1,fract(k))*step(.12,fy)*step(u.y,.8)*step(.25,g); w=mix(w*.62,gc*vec3(1.,.8,.55),in1*.8); w*=mix(.35,1.,step(.09,fy)+step(.8,u.y)); w+=vec3(1.,.8,.5)*smoothstep(.05,.0,abs(u.y-.93))*.8; }
      totalEmissiveRadiance+=mix(vec3(.012,.016,.022),vec3(.05,.06,.075),u.y*u.y)*(1.-on*uNight); vec3 e=w*room*mix(1.,.62*fold,cur*step(vQ.w,.5))*sh; totalEmissiveRadiance+=e*on*uNight*(vQ.w>.5?1.05:.8); }`,
    },
  );
  const list = [],
    gs = [];
  const all = { ...PLANS, ...PLACES, ...NOGA_PLANS, ...HOMES, ...MIDS, ...MARKETS, ...MOSQUES, ...GESHERS },
    ctx = tileArt(scene);
  for (const id in all) {
    const b = B.find((q) => q[0] === +id);
    if (!b) continue;
    const h = new Front(b[6], G);
    all[id](h, b[4] / 10, ctx);
    if (h.gt.length) {
      const q = new THREE.Mesh(mergeGeometries(h.gt), hewn);
      q.castShadow = q.receiveShadow = true;
      scene.add(q);
    }
    if (h.gs.length) {
      const q = new THREE.Mesh(mergeGeometries(h.gs), rock);
      q.castShadow = q.receiveShadow = true;
      scene.add(q);
    }
    const o = split(scene, h.g.geometry(), wall, 'real' + id);
    if (h.gl.length) {
      const p = new THREE.Mesh(mergeGeometries(h.gl), glass);
      p.receiveShadow = true;
      scene.add(p);
    }
    list.push([id, (o.geometry.attributes.position.count / 3) | 0]);
  }
  return list;
}
