// Trees of the municipal survey. Each kind has its own trunk, limbs and leaves; positions, crown widths and tints come from open data.
import { behind } from './city.js';
import * as THREE from 'three';
import { std, U } from './env.js';

const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0);
// leaf cells in img/trees/leaves.webp: u0, v0, u1, v1 (v up)
export const CELL = {
  ficus: [0, 0.5, 0.25, 1],
  olive: [0.25, 0.5, 0.5, 1],
  feather: [0.5, 0.5, 0.75, 1],
  broad: [0.75, 0.5, 1, 1],
  fan: [0, 0, 0.25, 0.5],
  cypress: [0.25, 0, 0.5, 0.5],
  frond: [0.5, 0, 1, 0.5],
};
// R crown radius, H height, F height of the first fork, tr trunk radius, L lobes, sq how flat the lobes are, card size in metres
export const KIND = [
  {
    n: 'ficus',
    R: 4.6,
    H: 10.6,
    F: 2.9,
    tr: 0.37,
    L: 25,
    lr: 0.36,
    lo: 3.8,
    card: 1.05,
    leaf: 'ficus',
    cards: 2300,
    bark: 0,
    bc: '#c9c4bd',
    tint: '#cfc9c0',
    stems: 1,
    tilt: 0.16,
  },
  { n: 'washingtonia', palm: 'fan', R: 1.9, H: 12.5, tr: 0.23, bark: 0, bc: '#a39a8b', tint: '#ffffff' },
  { n: 'date palm', palm: 'frond', R: 3.6, H: 9, tr: 0.27, bark: 1, bc: '#a99782', tint: '#ffffff' },
  {
    n: 'olive, tamarisk',
    R: 2.6,
    H: 5.2,
    F: 1.2,
    tr: 0.2,
    L: 11,
    lr: 0.4,
    lo: 1.7,
    card: 0.82,
    leaf: 'olive',
    cards: 1000,
    bark: 1,
    bc: '#b5aa9d',
    tint: '#a3a886',
    stems: 3,
    lean: 0.35,
  },
  {
    n: 'jacaranda, melia, albizia',
    R: 3.9,
    H: 7.8,
    F: 2.6,
    tr: 0.19,
    L: 13,
    lr: 0.37,
    lo: 4,
    card: 1.05,
    leaf: 'feather',
    cards: 950,
    bark: 1,
    bc: '#b7ab9e',
    tint: '#d2cdb8',
    stems: 2,
  },
  {
    n: 'brachychiton, broad leaf',
    R: 2.7,
    H: 8.2,
    F: 2.3,
    tr: 0.19,
    L: 13,
    lr: 0.42,
    lo: 2.7,
    card: 0.98,
    leaf: 'broad',
    cards: 1100,
    bark: 0,
    bc: '#aaa294',
    tint: '#ffffff',
    stems: 1,
  },
  {
    n: 'cypress',
    R: 1.1,
    H: 9.5,
    F: 0.4,
    tr: 0.16,
    L: 0,
    lo: 0.5,
    card: 1.0,
    leaf: 'cypress',
    cards: 520,
    bark: 1,
    bc: '#94867a',
    tint: '#c9c0b0',
    stems: 1,
  },
  {
    n: 'citrus, small',
    R: 1.7,
    H: 3.5,
    F: 1,
    tr: 0.09,
    L: 7,
    lr: 0.5,
    lo: 1.15,
    card: 0.66,
    leaf: 'ficus',
    cards: 520,
    bark: 0,
    bc: '#9c9184',
    tint: '#e2dcc0',
    stems: 2,
  },
  // a grown boulevard ficus: thick pale trunk, bare limbs that sweep up and outwards, leaves in separate clumps at their ends with sky between them
  {
    n: 'old ficus',
    old: 1,
    own: 'far-ficus',
    R: 5.4,
    H: 12.4,
    F: 3.1,
    tr: 0.5,
    L: 17,
    lr: 0.3,
    lo: 4.6,
    card: 0.74,
    leaf: 'ficus',
    cards: 3700,
    bark: 0,
    bc: '#d6d4cd',
    tint: '#cfc9c0',
    stems: 1,
    tilt: 0.05,
  },
];
export const OLD = KIND.length - 1,
  GROWN = 43; // survey crowns wider than this radius, in decimetres, are grown trees
class Buf {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.c = [];
    this.i = [];
  }
  quad(P, N, T, C) {
    const b = this.p.length / 3;
    for (let k = 0; k < 4; k++) {
      this.p.push(P[k].x, P[k].y, P[k].z);
      this.n.push(N[k].x, N[k].y, N[k].z);
      this.uv.push(...T[k]);
      const c = C[k] ?? C;
      this.c.push(c.r, c.g, c.b);
    }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo() {
    const g = new THREE.BufferGeometry(),
      f = (k, a, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, m));
    f('position', this.p, 3);
    f('normal', this.n, 3);
    f('uv', this.uv, 2);
    f('color', this.c, 3);
    g.setIndex(this.i);
    return g;
  }
}
// a tube along a path; the bark runs along it at a constant scale
function tube(B, pts, rad, seg, bark, col) {
  let L = 0;
  const rings = pts.map((p, i) => {
    const t = (pts[i + 1] || p)
        .clone()
        .sub(pts[i - 1] || p)
        .normalize(),
      a = Math.abs(t.y) > 0.9 ? V(1, 0, 0) : UP,
      x = a.clone().cross(t).normalize(),
      y = t.clone().cross(x);
    if (i) L += p.distanceTo(pts[i - 1]);
    return Array.from({ length: seg + 1 }, (_, k) => {
      const an = (k / seg) * Math.PI * 2,
        n = x.clone().multiplyScalar(Math.cos(an)).addScaledVector(y, Math.sin(an)),
        r = typeof rad[i] === 'number' ? rad[i] : rad[i](an);
      return { p: p.clone().addScaledVector(n, r), n, v: L };
    });
  });
  const w = 1,
    C = new THREE.Color(col),
    U0 = (k) => (bark ? 0.5 : 0) + 0.02 + 0.46 * Math.abs((k / seg) * w * 2 - 1);
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < seg; k++) {
      const a = rings[i][k],
        b = rings[i][k + 1],
        c = rings[i + 1][k + 1],
        d = rings[i + 1][k];
      B.quad(
        [a.p, b.p, c.p, d.p],
        [a.n, b.n, c.n, d.n],
        [
          [U0(k), a.v * 0.35],
          [U0(k + 1), b.v * 0.35],
          [U0(k + 1), c.v * 0.35],
          [U0(k), d.v * 0.35],
        ],
        C,
      );
    }
}
const bend = (a, b, sag, n = 5) => {
  const m = a
    .clone()
    .lerp(b, 0.5)
    .add(V(0, sag, 0));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return a
      .clone()
      .multiplyScalar((1 - t) ** 2)
      .addScaledVector(m, 2 * t * (1 - t))
      .addScaledVector(b, t * t);
  });
};
// lod 0 near, 1 middle distance. Returns { wood, leaf } in metres
export function treeGeo(sp, lod, thin = 1) {
  const K =
      thin > 1 ? { ...KIND[sp], cards: KIND[sp].cards / thin, card: KIND[sp].card * Math.pow(thin, 0.42) } : KIND[sp],
    r = rng(sp * 97 + 13),
    W = new Buf(),
    F = new Buf(),
    C = new THREE.Color(),
    seg = lod ? 5 : 10;
  if (K.palm) {
    const fan = K.palm === 'fan',
      H = K.H - (fan ? 0.6 : 1.6),
      top = V(0.35, H, 0.1),
      pts = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return V(0.35 * t * t, H * t, 0.1 * Math.sin(t * 3));
      });
    tube(
      W,
      pts,
      pts.map((_, i) => K.tr * (i ? 1 - (0.3 * i) / 8 : 1.5) * (fan || i < 7 ? 1 : 1.25)),
      seg,
      K.bark,
      K.bc,
    );
    const n = lod ? (fan ? 22 : 24) : fan ? 46 : 54,
      cell = CELL[K.palm];
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = i * 2.39996,
        dead = fan && t > 0.74,
        el = dead ? -1.15 - r() * 0.3 : 1.35 - t * (fan ? 2.3 : 2.05),
        d = V(Math.cos(a), 0, Math.sin(a)),
        s = V(-d.z, 0, d.x),
        g = C.clone()
          .set(dead ? '#b89a63' : '#ffffff')
          .multiplyScalar(dead ? 0.62 + r() * 0.2 : (0.72 + 0.5 * (1 - t)) * (0.9 + r() * 0.2));
      const o = top
        .clone()
        .add(V(0, dead ? -(t - 0.74) * 5 : 0.1 - t * 0.5, 0))
        .addScaledVector(d, 0.12);
      if (fan) {
        // petiole and blade in one card, bent once so that it catches the light
        const L = (dead ? 1.25 : 1.95) * (0.85 + r() * 0.25),
          dir = d
            .clone()
            .multiplyScalar(Math.cos(el))
            .add(V(0, Math.sin(el), 0)),
          m = o.clone().addScaledVector(dir, L * 0.5),
          dir2 = dir
            .clone()
            .add(V(0, -0.55, 0))
            .normalize(),
          e = m.clone().addScaledVector(dir2, L * 0.5),
          w = L * 0.5,
          tw = (r() - 0.5) * 0.9,
          S = s.clone().multiplyScalar(Math.cos(tw)).addScaledVector(UP, Math.sin(tw)).multiplyScalar(w);
        const N = S.clone().cross(dir).normalize();
        if (N.y < 0) N.negate();
        N.addScaledVector(d, 0.3)
          .add(V(0, 0.3, 0))
          .normalize();
        const N2 = N.clone().addScaledVector(d, 0.5).normalize(),
          [u0, v0, u1, v1] = cell,
          vm = (v0 + v1) / 2;
        F.quad(
          [o.clone().sub(S), o.clone().add(S), m.clone().add(S), m.clone().sub(S)],
          [N, N, N, N],
          [
            [u0, v0],
            [u1, v0],
            [u1, vm],
            [u0, vm],
          ],
          g,
        );
        F.quad(
          [m.clone().sub(S), m.clone().add(S), e.clone().add(S), e.clone().sub(S)],
          [N, N, N2, N2],
          [
            [u0, vm],
            [u1, vm],
            [u1, v1],
            [u0, v1],
          ],
          g,
        );
      } else {
        // a pinnate frond arches over in five pieces, each half folded up like a V
        const Q = lod ? 3 : 5,
          L = 3.9 * (0.85 + r() * 0.25),
          w = 0.62;
        let P = o.clone(),
          e = el + 0.25;
        const [u0, v0, u1, v1] = cell,
          vm = (v0 + v1) / 2;
        for (let k = 0; k < Q; k++) {
          const nx = P.clone()
              .addScaledVector(d, (L / Q) * Math.cos(e))
              .add(V(0, (L / Q) * Math.sin(e), 0)),
            a0 = u0 + ((u1 - u0) * k) / Q,
            a1 = u0 + ((u1 - u0) * (k + 1)) / Q,
            up = V(-d.x * Math.sin(e), Math.cos(e), -d.z * Math.sin(e));
          for (const q of [-1, 1]) {
            const S = s
                .clone()
                .multiplyScalar(q * w * 0.85)
                .addScaledVector(up, w * 0.42),
              N = up
                .clone()
                .addScaledVector(s, -q * 0.4)
                .add(V(0, 0.3, 0))
                .normalize(),
              ve = q > 0 ? v1 : v0;
            F.quad(
              [P, nx, nx.clone().add(S), P.clone().add(S)],
              [N, N, N, N],
              [
                [a0, vm],
                [a1, vm],
                [a1, ve],
                [a0, ve],
              ],
              g,
            );
          }
          P = nx;
          e -= (1.35 + t * 0.5) / Q;
        }
      }
    }
    return { wood: W.geo(), leaf: F.geo() };
  }
  const cell = CELL[K.leaf],
    cy = (K.H + K.lo) / 2,
    ry = (K.H - K.lo) / 2,
    base = [],
    lobes = [];
  // roots flare, then one or several stems up to the fork
  for (let s = 0; s < K.stems; s++) {
    const a = (s / K.stems) * 6.283 + 0.6,
      k = K.stems > 1 ? 1 : 0,
      ln = K.lean || 0.16,
      f = V(Math.cos(a) * k * K.F * ln + K.F * (K.tilt || 0), K.F * (0.9 + r() * 0.25), Math.sin(a) * k * K.F * ln),
      tr = K.tr * (K.stems > 1 ? 0.62 : 1),
      p0 = V(Math.cos(a) * k * K.tr * 0.55, -0.05, Math.sin(a) * k * K.tr * 0.55);
    const pts = [
      p0,
      p0.clone().lerp(f, 0.1),
      p0
        .clone()
        .lerp(f, 0.4)
        .add(V((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12)),
      p0.clone().lerp(f, 0.8),
      f,
      f.clone().add(V((r() - 0.5) * 0.5, K.R * 0.32, (r() - 0.5) * 0.5)),
      f.clone().add(V((r() - 0.5) * 0.7, K.R * 0.62, (r() - 0.5) * 0.7)),
    ];
    tube(
      W,
      pts,
      [(an) => tr * (1.75 + 0.35 * Math.sin(an * 4 + s)), tr * 1.15, tr * 0.95, tr * 0.86, tr * 0.74, tr * 0.45, 0.03],
      seg,
      K.bark,
      K.bc,
    );
    base.push({ f, d: f.clone().sub(p0).normalize(), tr: tr * 0.8 });
  }
  if (!K.L) {
    tube(W, [V(0, 0, 0), V(0, K.H * 0.8, 0)], [K.tr, 0.03], 6, K.bark, K.bc);
    const m = lod ? (K.cards / 6) | 0 : K.cards,
      z = lod ? 2.1 : 1;
    for (let i = 0; i < m; i++) {
      const t = Math.pow((i + 0.5) / m, 0.8),
        a = i * 2.39996,
        y = K.lo + t * (K.H - K.lo - 0.5),
        R0 = K.R * Math.sin(Math.PI * Math.min(1, 0.16 + (1 - t) * 0.62)) * (1 - t * 0.55),
        d = V(Math.cos(a), 0, Math.sin(a)),
        o = d
          .clone()
          .multiplyScalar(R0 * (0.55 + r() * 0.35))
          .add(V(0, y, 0));
      card(
        o,
        d
          .clone()
          .multiplyScalar(0.34)
          .add(V(0, 1, 0))
          .normalize(),
        d
          .clone()
          .add(V(0, 0.25, 0))
          .normalize(),
        K.card * z * (0.8 + r() * 0.4),
        0.55 + 0.45 * r(),
      );
    }
    return { wood: W.geo(), leaf: F.geo() };
  }
  function card(o, dir, N, s, k, tint) {
    const X = dir
        .clone()
        .cross(V(r() - 0.5, r() - 0.5, r() - 0.5))
        .normalize()
        .multiplyScalar(s * 0.5),
      e = o.clone().addScaledVector(dir, s),
      g = C.clone()
        .set(tint || '#ffffff')
        .multiplyScalar(k),
      gd = g.clone().multiplyScalar(0.72);
    const [u0, v0, u1, v1] = cell;
    F.quad(
      [o.clone().sub(X), o.clone().add(X), e.clone().add(X), e.clone().sub(X)],
      [N, N, N, N],
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      [gd, gd, g, g],
    );
  }
  for (let i = 0; i < K.L; i++) {
    const u = K.L > 1 ? 1 - (1.55 * (i + 0.5)) / K.L : 1,
      k = Math.sqrt(1 - u * u),
      a = i * 2.39996 + r() * 0.5,
      q = 1 - K.lr * 0.8;
    lobes.push({
      c: V(Math.cos(a) * k * K.R * q, cy + u * ry * q, Math.sin(a) * k * K.R * q),
      s: K.lr * (0.85 + r() * 0.35),
      i,
    });
  }
  lobes.push({ c: V(0, cy + ry * 0.15, 0), s: K.lr * 1.1, i: K.L });
  if (K.old) return oldFicus();
  function oldFicus() {
    const f = base[0].f,
      puffs = [],
      add = (c, s) => puffs.push({ c, s });
    const limb = (P, r0, r1, n) =>
      tube(
        W,
        P,
        P.map((_, i) => r0 + (r1 - r0) * Math.pow(i / (P.length - 1), 0.8)),
        n,
        K.bark,
        K.bc,
      );
    // five limbs of unequal length; two of them carry most of the crown, so the outline differs from every side
    const A = [
      [0.2, 4.3, 9.6, 0.3],
      [1.75, 2.9, 10.9, 0.27],
      [2.75, 4.5, 8.6, 0.26],
      [4.1, 3.2, 10.3, 0.28],
      [5.3, 4.1, 7.6, 0.2],
    ];
    for (const [a, out, top, rad] of A) {
      const d = V(Math.cos(a), 0, Math.sin(a)),
        o = f.clone().add(V(0, -0.55 + r() * 0.5, 0)),
        knee = o
          .clone()
          .addScaledVector(d, out * (0.5 + r() * 0.3))
          .add(V((r() - 0.5) * 0.9, (top - o.y) * (0.18 + r() * 0.22), (r() - 0.5) * 0.9)),
        e = V(d.x * out, top, d.z * out);
      const N = lod ? 5 : 9,
        P = Array.from({ length: N + 1 }, (_, i) => {
          const t = i / N,
            w = Math.sin(t * 8 + a * 3) * 0.34 * Math.sin(t * Math.PI);
          return o
            .clone()
            .multiplyScalar((1 - t) ** 2)
            .addScaledVector(knee, 2 * t * (1 - t))
            .addScaledVector(e, t * t)
            .add(V(-d.z * w, 0, d.x * w));
        });
      limb(P, rad, 0.06, lod ? 5 : 8);
      add(e.clone().add(V(0, 0.35, 0)), 1.45 + r() * 0.35);
      for (let k = 0; k < 3; k++) {
        // boughs fork off the upper half, to the left and right in turn
        const i = Math.round(N * (0.5 + k * 0.17)),
          q = P[i],
          b = a + (k & 1 ? -1 : 1) * (0.7 + r() * 0.5),
          l = 1.7 + r() * 1.3,
          c = q.clone().add(V(Math.cos(b) * l, 0.55 + r() * 1.5 - (k === 0 ? 0.5 : 0), Math.sin(b) * l));
        const h = Math.hypot(c.x, c.z);
        if (h > K.R * 0.86) {
          c.x *= (K.R * 0.86) / h;
          c.z *= (K.R * 0.86) / h;
        }
        limb(bend(q, c, 0.25, lod ? 2 : 5), rad * (0.52 - k * 0.1), 0.03, lod ? 4 : 6);
        add(c, 1.05 + r() * 0.55);
      }
    }
    add(V(0.3, K.H - 1.5, -0.2), 1.35);
    limb(bend(f, V(0.3, K.H - 1.7, -0.2), 0.2, lod ? 3 : 7), 0.2, 0.04, lod ? 4 : 6);
    const tot = puffs.reduce((m, p) => m + p.s * p.s, 0),
      z = lod ? 2.5 : 1,
      all = lod ? K.cards / 9 : K.cards;
    for (const p of puffs) {
      const m = Math.round((all * p.s * p.s) / tot),
        sh = r() * 9;
      if (!lod)
        for (let j = 0; j < 4; j++) {
          const d = V(r() - 0.5, r() * 0.6 - 0.1, r() - 0.5)
            .normalize()
            .multiplyScalar(p.s * 0.8);
          limb(bend(p.c.clone().addScaledVector(d, -0.35), p.c.clone().add(d), 0.08, 2), 0.04, 0.01, 3);
        }
      for (let i = 0; i < m; i++) {
        const u = 1 - (1.7 * (i + 0.5)) / m,
          a = i * 2.39996 + sh,
          k = Math.sqrt(1 - u * u),
          d = V(Math.cos(a) * k, u, Math.sin(a) * k),
          wob = 1 + 0.28 * Math.sin(a * 2 + sh) * k + 0.16 * Math.sin(a * 5 + sh * 2 + u * 4),
          rr = (i % 4 ? 0.55 + r() * 0.4 : 0.15 + r() * 0.4) * wob;
        const o = p.c.clone().add(V(d.x * p.s * rr * 1.12, d.y * p.s * rr * 0.8, d.z * p.s * rr * 1.12)),
          hi = Math.max(0, Math.min(1, (o.y - K.lo) / (K.H - K.lo))),
          O = V(o.x / K.R, (o.y - cy) / ry, o.z / K.R);
        const dir = d
            .clone()
            .multiplyScalar(0.9)
            .add(V((r() - 0.5) * 0.9, 0.2 + (r() - 0.5) * 0.6, (r() - 0.5) * 0.9))
            .normalize(),
          N = d
            .clone()
            .addScaledVector(O, 0.45)
            .add(V(0, 0.35, 0))
            .normalize();
        card(
          o,
          dir,
          N,
          K.card * z * (0.7 + r() * 0.55),
          (0.5 + 0.5 * Math.min(1, O.length())) *
            (0.55 + 0.45 * hi) *
            (0.55 + 0.45 * Math.max(0, u * 0.6 + 0.5)) *
            (0.6 + 0.4 * Math.min(1, rr)) *
            (0.86 + r() * 0.34) *
            1.5,
        );
      }
    }
    return { wood: W.geo(), leaf: F.geo() };
  }
  const limbs = [];
  if (K.L > 18) lobes.sort((a, b) => (a.i % 5 > 0) - (b.i % 5 > 0));
  for (const l of lobes) {
    // a dense crown: every fourth lobe has a limb of its own, the others branch off the nearest limb
    const n = lod ? 3 : 6,
      own = K.L <= 18 || l.i % 5 === 0;
    let P, r0;
    if (own) {
      const b = base.reduce((m, q) => (q.f.distanceTo(l.c) < m.f.distanceTo(l.c) ? q : m));
      P = bend(b.f.clone().addScaledVector(b.d, -0.25 + 0.5 * r() * K.R * 0.4), l.c, 0.02 * K.R, n);
      r0 = b.tr * (K.L > 18 ? 0.8 : 0.6);
      tube(
        W,
        P,
        P.map((_, i) => r0 * (1 - (0.93 * i) / n)),
        lod ? 4 : 6,
        K.bark,
        K.bc,
      );
      limbs.push({ P, r0, n });
    } else {
      let q = null;
      for (const m of limbs)
        for (let k = m.n >> 1; k < m.n; k++) {
          const d = m.P[k].distanceTo(l.c);
          if (!q || d < q.d) q = { d, p: m.P[k], r: m.r0 * (1 - (0.78 * k) / m.n) * 0.7 };
        }
      r0 = q.r;
      P = bend(q.p, l.c, 0.04 * K.R, n);
      tube(
        W,
        P,
        P.map((_, i) => r0 * (1 - (0.93 * i) / n)),
        4,
        K.bark,
        K.bc,
      );
    }
    if (!lod)
      for (let j = 0; j < 5; j++) {
        const d = V(r() - 0.5, r() * 0.7 - 0.1, r() - 0.5)
          .normalize()
          .multiplyScalar(l.s * K.R * 0.85);
        d.y *= ry / K.R;
        tube(W, bend(P[n - 1 - (j & 1)], l.c.clone().add(d), 0.1, 2), [r0 * 0.26, r0 * 0.16, 0.012], 4, K.bark, K.bc);
      }
    const m = ((lod ? K.cards / 6 : K.cards) / lobes.length) | 0,
      z = lod ? 2.05 : 1;
    for (let i = 0; i < m; i++) {
      const u = 1 - (1.72 * (i + 0.5)) / m,
        a = i * 2.39996 + l.i,
        k = Math.sqrt(1 - u * u),
        d = V(Math.cos(a) * k, u, Math.sin(a) * k),
        rr = i % 4 ? 0.62 + r() * 0.32 : 0.2 + r() * 0.4,
        o = l.c.clone().add(V(d.x * l.s * K.R * rr, d.y * l.s * ry * 1.05 * rr, d.z * l.s * K.R * rr));
      const O = V(o.x / K.R, (o.y - cy) / ry, o.z / K.R),
        depth = Math.min(1, O.length()),
        dir = d
          .clone()
          .multiplyScalar(0.9)
          .add(V((r() - 0.5) * 0.9, 0.28 + (r() - 0.5) * 0.5, (r() - 0.5) * 0.9))
          .normalize(),
        N = d
          .clone()
          .multiplyScalar(0.8)
          .addScaledVector(O, 0.8)
          .add(V(0, 0.35, 0))
          .normalize();
      card(
        o,
        dir,
        N,
        K.card * z * (0.75 + r() * 0.5),
        (0.34 + 0.66 * depth * depth) *
          (0.62 + 0.38 * Math.max(0, Math.min(1, O.y * 0.6 + 0.55))) *
          (0.62 + 0.38 * rr) *
          (0.88 + r() * 0.3) *
          1.25,
      );
    }
  }
  return { wood: W.geo(), leaf: F.geo() };
}
export const span = (K) => Math.max(K.H + (K.palm === 'frond' ? 2.6 : K.palm ? 2 : 1.2), K.R * 2.6);
export const load = (u, srgb = true, rep) => {
  const t = new THREE.TextureLoader().load(u);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
let MATS; // one set for trees and hedges
export const mats = () => (MATS ||= makeMats());
function makeMats() {
  const sway =
    'vec3 wp=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float sw=max(position.y-2.,0.)*.012; transformed.x+=sin(uTime*1.1+wp.x*.2+position.y*.9)*sw; transformed.z+=cos(uTime*.9+wp.z*.23+position.x*.8)*sw;';
  // mip levels thin the leaves out, so alpha is raised with distance; leaves glow when the sun is behind them
  const leaf = std(
    {
      map: load('img/trees/leaves.webp'),
      vertexColors: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.92,
      envMapIntensity: 0.3,
    },
    {
      key: 'leaf3',
      vPos: sway + 'transformed+=(hashL(position.xyz)-.5)*.035*sin(uTime*3.+position.x*5.+position.z*7.);',
      vHead:
        'vec3 hashL(vec3 p){ return fract(sin(vec3(dot(p,vec3(12.9,78.2,37.7)),dot(p,vec3(39.3,11.1,83.1)),dot(p,vec3(73.1,52.2,9.1))))*4375.5); }',
      color:
        'vec2 lt=vMapUv*vec2(2048.,1024.); float lm=max(0.,.5*log2(max(dot(dFdx(lt),dFdx(lt)),dot(dFdy(lt),dFdy(lt))))); diffuseColor.a*=1.+lm*.3; float nr=length(vFogW); if(nr<4.6&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(3.6,4.6,nr)) discard;',
      emissive:
        'normal=normalize(vNormal); vec3 lv=normalize(vFogW); float tl=cityLight(vec3(0.)).x*(1.-uNight*.85); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.2,.45)*uSunC*tl*(.16+.75*pow(max(dot(lv,uSunDir),0.),5.));',
    },
  );
  leaf.shadowSide = THREE.DoubleSide;
  const wood = std(
    {
      map: load('img/pbr/bark.webp', true, true),
      normalMap: load('img/pbr/bark_n.webp', false, true),
      vertexColors: true,
      roughness: 0.95,
    },
    {
      key: 'wood3',
      vPos: sway,
      color:
        'diffuseColor.rgb*=1.25; float wr=length(vFogW); if(wr<1.3&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(.7,1.3,wr)) discard;',
    },
  );
  return { leaf, wood };
}
const FAR = {
  vHead: 'varying vec3 vR; varying vec2 vQ;',
  vPos: 'vec3 bw=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 tc=cameraPosition-bw; tc.y=0.; tc=normalize(tc); vR=vec3(tc.z,0.,-tc.x); vQ=position.xy; transformed=vR*position.x+vec3(0.,position.y,0.);',
};
export class Trees {
  constructor(scene, list, G, low) {
    const { leaf, wood } = mats();
    this.low = low;
    this.S = [];
    this.seen = '';
    this.L = KIND.map(() => []);
    for (const [x, z, kind, r, col, h] of list) {
      const sp = !kind && r > GROWN ? OLD : kind,
        K = KIND[sp],
        X = x / 10,
        Z = z / 10,
        s = K.palm ? 1 : Math.max(0.45, Math.min(1.7, r / 10 / K.R)),
        R = rng((x * 7 + z) | 1),
        sy = h ? h / 10 / K.H : s * (0.92 + R() * 0.16);
      this.L[sp].push([
        X,
        Z,
        K.palm ? 0.85 + R() * 0.3 : s,
        sy,
        R() * 6.28,
        new THREE.Color(K.tint).multiply(
          new THREE.Color().setRGB(((col >> 16) & 255) / 128, ((col >> 8) & 255) / 128, (col & 255) / 128),
        ),
      ]);
      if (K.palm || r > 14) {
        const q = K.tr * (K.stems > 1 ? 1.4 : 1.2) * (K.palm ? 1 : s);
        if (q > 0.12) G.block(X, Z, 0, q, 0, 0, K.palm ? K.H * 0.85 : K.F * sy);
        G.circle(X, Z, K.tr * 1.2 * (K.palm ? 1 : s));
      }
    }
    const sheet = load('img/trees/far.webp');
    this.M = this.L.map((l, sp) => {
      const K = KIND[sp],
        imp = K.own ? load(`img/trees/${K.own}.webp`) : sheet,
        cap = [low ? 40 : 90, low ? 130 : 420, l.length || 1],
        mk = (g, m, n, cast) => {
          const q = new THREE.InstancedMesh(g, m, n);
          q.castShadow = q.receiveShadow = cast;
          q.frustumCulled = false;
          q.count = 0;
          q.userData.thin = 1;
          q.setColorAt(0, new THREE.Color());
          scene.add(q);
          return q;
        };
      const a = treeGeo(sp, low ? 1 : 0, 1.35),
        h = low ? null : treeGeo(sp, 0, 3.2),
        b = treeGeo(sp, 1),
        S = span(K),
        u = K.own ? 0 : (sp % 4) / 4,
        v = K.own ? 0 : sp < 4 ? 0.5 : 0,
        pg = new THREE.PlaneGeometry(S, S).translate(0, S / 2 - 0.3, 0),
        uv = pg.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, u + uv.getX(i) * (K.own ? 1 : 0.25), v + uv.getY(i) * (K.own ? 1 : 0.5));
      const fm = std(
        { map: imp, alphaTest: 0.4, roughness: 1, envMapIntensity: 0.4 },
        {
          key: 'far3' + ((K.H * 10) | 0),
          ...FAR,
          fHead: FAR.vHead,
          color:
            (K.own ? 'vec2 lt=vMapUv*512.;' : 'vec2 lt=vMapUv*vec2(2048.,1024.);') +
            ' float lm=max(0.,.5*log2(max(dot(dFdx(lt),dFdx(lt)),dot(dFdy(lt),dFdy(lt))))); diffuseColor.a*=1.+lm*.22;',
          emissive: `vec2 bq=vec2(vQ.x/${(K.R * 1.1).toFixed(2)},(vQ.y-${((K.H + (K.lo || K.H - 2)) / 2).toFixed(2)})/${((K.H - (K.lo || K.H - 2)) / 2).toFixed(2)}); vec3 bn=normalize(vR*bq.x+vec3(0.,bq.y*.8+.35,0.)+normalize(vec3(vR.z*-1.,0.,vR.x))*.75); normal=normalize((viewMatrix*vec4(bn,0.)).xyz); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.2,.45)*uSunC*cityLight(vec3(0.)).x*(1.-uNight*.85)*(.12+.5*pow(max(dot(normalize(vFogW),uSunDir),0.),5.));`,
        },
      );
      this.S.push([shade(mk(b.leaf, leaf, 120, true)), shade(mk(b.wood, wood, 120, true))]);
      return [
        [mk(a.leaf, leaf, cap[0], false), mk(a.wood, wood, cap[0], false)],
        h ? [mk(h.leaf, leaf, cap[0], false), mk(h.wood, wood, cap[0], false)] : null,
        [mk(b.leaf, leaf, cap[1], false), mk(b.wood, wood, cap[1], false)],
        [mk(pg, fm, cap[2], false)],
      ].map((g) => {
        g?.forEach((m) => (m.receiveShadow = m.material !== fm));
        return g;
      });
    });
    this.last = V(1e9, 0, 0);
  }
  update(p) {
    let v = '';
    for (let i = 0; i < 12; i++)
      v += behind(p.x + 90 * Math.sin(i * 0.5236), p.z + 90 * Math.cos(i * 0.5236), p) ? 1 : 0; // the view has turned
    if (v === this.seen && p.distanceToSquared(this.last) < 16) return;
    this.seen = v;
    this.last.copy(p);
    const o = new THREE.Object3D(),
      N = this.low ? [16, 0, 40, 420] : [11, 28, 75, 900],
      SH = this.low ? 24 : 46;
    this.L.forEach((l, sp) => {
      const M = this.M[sp],
        S = this.S[sp];
      for (const g of M) if (g) for (const m of g) m.count = 0;
      let c = 0;
      for (const t of l) {
        const d = Math.hypot(t[0] - p.x, t[1] - p.z);
        if (d > N[2]) continue;
        let k = d < N[0] ? 0 : d < N[1] ? 1 : d < N[2] ? 2 : 3;
        while (k < 3 && (!M[k] || M[k][0].count >= M[k][0].instanceMatrix.count)) k++;
        const hid = behind(t[0], t[1], p, 16),
          sh = d < SH && c < 120;
        if (hid && !sh) continue;
        o.position.set(t[0], 0.12, t[1]);
        o.rotation.y = k === 3 ? 0 : t[4];
        o.scale.set(t[2], t[3], t[2]);
        o.updateMatrix();
        if (sh) {
          for (const m of S) m.setMatrixAt(c, o.matrix);
          c++;
        }
        if (hid) continue;
        for (const m of M[k]) {
          m.setMatrixAt(m.count, o.matrix);
          m.setColorAt(m.count++, m === M[k][1] ? WHITE : t[5]);
        }
      }
      for (const m of S) {
        m.userData.n = c;
        m.castShadow = c > 0;
        m.instanceMatrix.needsUpdate = true;
      }
      for (const g of M)
        if (g)
          for (const m of g) {
            m.visible = m.count > 0;
            m.instanceMatrix.needsUpdate = true;
            m.instanceColor.needsUpdate = true;
          }
    });
  }
}
const WHITE = new THREE.Color(1, 1, 1);
// a mesh that only casts a shadow: it has no copies while the picture itself is drawn
const shade = (m) => {
  m.receiveShadow = false;
  m.count = 0;
  m.userData.n = 0;
  m.userData.thin = 1;
  m.onBeforeShadow = () => {
    m.count = m.userData.n;
  };
  m.onAfterShadow = () => {
    m.count = 0;
  };
  return m;
};
