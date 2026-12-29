// Places rebuilt after photographs: the stone arcade opposite the post office, the Nuzha mosque, the pink villa at 111, the houses with
// round balconies at the Bloomfield stop, the corner by the fountain and the row on the Clock Square. No photograph is in the game.
import * as THREE from 'three';
import { MARKET_H } from './market.js';
import { MOSQUE_H, MOSQUE_R } from './mosque.js';
import { GESHER_H, GESHER_R } from './gesher.js';
import { row } from './corner.js';
import { BLVD_H } from './blvd.js';
import { MID_H, MID_R } from './mid.js';

const S = '#c2ab85',
  S2 = '#d8c6a2',
  WB = '#ebe5d6',
  DARK = '#4b443b',
  WHITE = '#ece9e0',
  IRON = '#35332f',
  TILE = '#a5492f',
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const SIGHTS = {
  7013: '#b9a888',
  7636: '#c9ae78',
  41410: '#dcb9b0',
  7145: '#d8d1bf',
  7630: '#c4ad88',
  43470: '#cfc8b4',
  4817: '#d9b98e',
  6565: '#b9a98c',
  4851: '#b9a98c',
  8475: '#cbbda3',
};
const WEST = [
  [135.3, -345.5],
  [144.6, -428.7],
];
// outlines and heights that the city's data does not know: the walk under the arches, the villa without its sheds
export const settle = (B, w) => {
  for (const id of [2254, 6625]) {
    const i = B.findIndex((b) => b[0] === id);
    if (i >= 0) B.splice(i, 1);
  } // huts still in the register, gone on the aerial photograph of 2026
  const g = (id) => B.find((b) => b[0] === id),
    a = g(7013);
  if (a) {
    a[4] = 71;
    a[6] = [
      1478, -3444, 1465, -3428, 1457, -3422, 1437, -3415, 1427, -3416, 1409, -3422, 1402, -3428, 1395, -3435, 1380,
      -3452, 1470, -4256, 1533, -4249,
    ];
    for (const s of w.signs)
      if (s[6] === 7013 && Math.sin(s[2]) < 0.5) {
        s[0] -= Math.sin(s[2]) * 27;
        s[1] -= Math.cos(s[2]) * 27;
      }
    for (const n of w.nums)
      if (n[0] > 1350 && n[0] < 1450 && n[1] < -3440 && n[1] > -4290 && Math.sin(n[2]) < 0) n[0] += 27;
  }
  const v = g(41410);
  if (v) {
    v[4] = 112;
    v[6] = [210, 6965, 342, 6981, 326, 7112, 195, 7096];
  }
  for (const [id, r] of Object.entries({ ...MOSQUE_R, ...GESHER_R })) if (g(+id)) g(+id)[6] = r;
  for (const id in MID_R) if (g(+id)) g(+id)[6] = MID_R[id];
  for (const [id, h] of [
    ...Object.entries({ ...MID_H, ...MARKET_H, ...MOSQUE_H, ...GESHER_H }).map((q) => [+q[0], q[1]]),
    [7636, 104],
    [7145, 145],
    [4817, 122],
    [6565, 95],
    [4851, 95],
    [7630, 145],
    ...Object.entries(BLVD_H).map((q) => [+q[0], q[1]]),
  ])
    if (g(id)) g(id)[4] = h;
};
const arch = (x, y, w, h, k = 0.5, d) => ({ x, y, w, h, arch: w * k, d });
// arch of wedge stones with a keystone, sides of long and short blocks
const trim = (h, q, col, t = 0.16, z = 0.05) => {
  const was = h.stone,
    base = new THREE.Color(col);
  h.stone = 2;
  let k = 0;
  const H = q.y + q.h - q.arch,
    n = Math.max(7, Math.round((q.w + q.arch) / 0.34) | 1),
    g = 0.006;
  const slab = (p, d) => {
    const s = 1 + (hash(k++ + q.x * 3.1) - 0.5) * 0.16;
    h.put(
      new THREE.ExtrudeGeometry(new THREE.Shape(p.map((v) => new THREE.Vector2(...v))), {
        depth: d,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelOffset: -0.008,
        bevelThickness: 0.008,
        bevelSegments: 1,
      }),
      base.clone().multiplyScalar(s),
    );
  };
  const at = (a, r) => [q.x - Math.cos(a) * (q.w / 2 + r), H + Math.sin(a) * (q.arch + r)];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * i) / n + g,
      b = (Math.PI * (i + 1)) / n - g,
      m = (a + b) / 2,
      key = i === n >> 1,
      T = key ? t * 1.45 : t * (i % 2 ? 1.12 : 1);
    slab([at(a, 0), at(a, T), at(m, T), at(b, T), at(b, 0), at(m, 0)], z + (key ? 0.035 : 0.006 * (i % 2)));
  }
  const c = Math.max(2, Math.round((H - q.y) / 0.36)),
    u = (H - q.y) / c;
  for (const s of [-1, 1])
    for (let i = 0; i < c; i++) {
      const a = q.x + (s * q.w) / 2,
        b = a + s * t * ((i + (s > 0)) % 2 ? 1.5 : 1),
        y = q.y + i * u;
      slab(
        [
          [Math.min(a, b), y + g],
          [Math.max(a, b), y + g],
          [Math.max(a, b), y + u - g],
          [Math.min(a, b), y + u - g],
        ],
        z,
      );
    }
  h.stone = was;
};
const fan = (h, q, col = WHITE) => {
  const z = -(q.d || 0.24) + 0.05,
    H = q.y + q.h - q.arch;
  h.pane(q.x, q.y, q.w, q.h, z - 0.03);
  h.box(q.x, q.y + (q.h - q.arch) / 2, z, 0.05, q.h - q.arch, 0.05, col);
  h.box(q.x, H, z, q.w, 0.06, 0.05, col);
  for (const s of [-1, 1]) h.box(q.x + s * (q.w / 2 - 0.03), (q.y + H) / 2, z, 0.06, H - q.y, 0.05, col);
  for (let i = 1; i < 6; i++) {
    const a = (Math.PI * i) / 6,
      r = q.arch * 0.96;
    h.put(
      new THREE.BoxGeometry(r, 0.035, 0.04)
        .translate(r / 2, 0, 0)
        .rotateZ(a)
        .translate(q.x, H, z),
      col,
    );
  }
  h.put(new THREE.TorusGeometry(q.w * 0.22, 0.02, 4, 14, Math.PI).translate(q.x, H, z), col);
  h.box(q.x, q.y + (H - q.y) / 2, z, q.w, 0.04, 0.04, col);
};
const hip = (h, L, D, y, up, over = 0.55) => {
  const a = L / 2 + over,
    b = over,
    c = -D - over,
    m = -D / 2,
    r = L / 2 - D / 2,
    v = [],
    q = (...p) => {
      for (const i of [0, 1, 2, 0, 2, 3]) v.push(...p[i]);
    };
  q([-a, y, b], [a, y, b], [r, y + up, m], [-r, y + up, m]);
  q([a, y, c], [-a, y, c], [-r, y + up, m], [r, y + up, m]);
  q([a, y, b], [a, y, c], [r, y + up, m], [r, y + up, m]);
  q([-a, y, c], [-a, y, b], [-r, y + up, m], [-r, y + up, m]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  h.put(g, TILE);
  h.box(0, y - 0.06, -D / 2, L + over * 2, 0.12, D + over * 2, '#5a4031');
};
// a run of round arches on square piers, white course under a dark one, as along the boulevard
const arcade = (h, L, n, H, w, crown, D = 0.8) => {
  const o = row(L, n, (x) => arch(x, 0.02, w, crown, 0.5, D));
  h.stone = 1;
  h.wall(0, H, S, o);
  const F = h.F;
  h.F = F.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -D));
  h.wall(
    0,
    H,
    S,
    o.map((q) => ({ ...q, d: 0.01 })),
  );
  h.F = F;
  h.stone = 0;
  const sp = crown - w / 2;
  h.box(0, H + 0.06, -D / 2, L, 0.16, D + 0.16, '#a8977a');
  for (let i = 0; i <= n; i++) {
    const e = i === 0 || i === n,
      x = -L / 2 + (i * L) / n + ((i === 0 ? 1 : i === n ? -1 : 0) * (L / n - w)) / 4,
      W = (L / n - w) / (e ? 2 : 1);
    h.box(x, sp - 0.32, -D / 2, W + 0.05, 0.34, D + 0.05, WB);
    h.box(x, sp - 0.06, -D / 2, W + 0.14, 0.1, D + 0.14, DARK);
    h.stone = 1;
    h.box(x, 0.5, -D / 2, W + 0.16, 1, D + 0.16, '#ad9873');
    h.stone = 0;
    const p = new THREE.Vector3(x, 0, -D / 2).applyMatrix4(h.F);
    h.G.circle(p.x, p.z, Math.min(0.62, W / 2 + 0.15));
    if (!e) h.box(x + L / n / 2, crown + 0.22, 0.03, 0.16, 0.5, 0.1, S2);
  }
  h.box(-L / 2 + L / n / 2, crown + 0.22, 0.03, 0.16, 0.5, 0.1, S2);
};

export const PLACES = {
  7013(h, top) {
    const P = (u) => lerp(WEST[0], WEST[1], u),
      sub = (a, b) => h.run(P(a), P(b)),
      T0 = 0.466,
      T1 = 0.586,
      N0 = 0.96;
    let L = sub(0, T0);
    arcade(h, L, 8, 6.9, 3.65, 5.25);
    h.box(0, 6.25, -1.9, L, 0.16, 2.3, '#8f8571', 1);
    L = sub(T1, N0);
    arcade(h, L, 6, 6.9, 3.75, 5.3);
    h.box(0, 6.25, -1.9, L, 0.16, 2.3, '#8f8571', 1);
    // the gate in the middle: a stone cube on two pylons, green steel between them
    L = sub(T0, T1);
    const big = arch(0, 0.02, L - 2.6, 9.8, 0.32, 0.8),
      GR = '#2f6b47';
    h.stone = 1;
    h.wall(0, 11.5, S2, [big]);
    h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.8));
    h.wall(0, 11.5, S2, [{ ...big, d: 0.01 }]);
    h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.8));
    h.stone = 0;
    for (const s of [-1, 1]) {
      const p = new THREE.Vector3(s * (L / 2 - 0.65), 0, -0.4).applyMatrix4(h.F);
      h.G.circle(p.x, p.z, 0.7);
      h.box(s * (L / 2 - 0.65), 3.1, -0.4, 1.36, 0.34, 0.86, WB);
    }
    for (const x of [-3.3, -1.15, 1.15, 3.3]) {
      h.box(x, 4.7, -0.55, 0.16, 9.4, 0.22, GR);
    }
    for (const y of [3.2, 6.1, 8.3]) h.box(0, y, -0.55, L - 2.7, 0.2, 0.18, GR);
    for (const x of [-2.2, 0, 2.2])
      for (const [y, H] of [
        [3.2, 2.9],
        [6.1, 2.2],
      ])
        for (const s of [-1, 1])
          h.put(
            new THREE.BoxGeometry(Math.hypot(2.1, H), 0.08, 0.08)
              .rotateZ(s * Math.atan2(H, 2.1))
              .translate(x, y + H / 2, -0.55),
            GR,
          );
    {
      const F = h.F.clone(),
        a = [
          new THREE.Vector3(-L / 2, 0, 0),
          new THREE.Vector3(L / 2, 0, 0),
          new THREE.Vector3(L / 2, 0, -5),
          new THREE.Vector3(-L / 2, 0, -5),
        ].map((p) => {
          p.applyMatrix4(F);
          return [p.x, p.z];
        });
      h.stone = 1;
      for (const [i, j] of [
        [2, 1],
        [0, 3],
        [3, 2],
      ]) {
        const l = h.run(a[i], a[j]),
          o = i === 3 ? [arch(0, 7.4, 4, 3, 0.5, 0.5)] : [arch(0, 7.3, 2, 3.1, 0.5, 0.5)];
        h.wall(6.2, 11.5, S2, o);
      }
      h.stone = 0;
      h.F = F;
      h.box(0, 11.56, -2.5, L + 0.3, 0.2, 5.3, '#cbb894', 1);
    }
    // the belvedere at the fountain
    {
      L = sub(N0, 1);
      const F = h.F.clone(),
        w = L,
        a = [
          [-w / 2, 0],
          [w / 2, 0],
          [w / 2, -w],
          [-w / 2, -w],
        ].map(([x, z]) => {
          const p = new THREE.Vector3(x, 0, z).applyMatrix4(F);
          return [p.x, p.z];
        });
      h.stone = 1;
      for (const [i, j] of [
        [1, 0],
        [0, 3],
        [3, 2],
        [2, 1],
      ]) {
        const l = h.run(a[i], a[j]),
          o = [arch(0, 0.02, l - 1.5, 4.9, 0.5, 0.7), arch(0, 6.7, l - 1.5, 3.3, 0.5, 0.7)];
        h.stone = 1;
        h.wall(0, 10.8, S2, o);
        h.stone = 0;
        h.box(0, 8.4, 0.02, l, 0.3, 0.05, WB);
        h.box(0, 3.4, 0.02, l, 0.3, 0.05, WB);
        h.box(0, 6.66, 0.06, l - 1.2, 0.12, 0.26, WB);
        for (let k = 0; k < 6; k++) h.box((k - 2.5) * 0.3, 6.95, -0.1, 0.1, 0.5, 0.1, WB);
        h.box(0, 7.25, -0.1, l - 1.4, 0.09, 0.16, WB);
      }
      h.stone = 0;
      h.F = F;
      h.box(0, 10.86, -w / 2, w + 0.3, 0.18, w + 0.3, S2, 1);
      h.put(new THREE.ConeGeometry(w * 0.74, 1.7, 4).rotateY(Math.PI / 4).translate(0, 11.8, -w / 2), '#94815f');
      h.box(0, 6.2, -w / 2, w - 0.1, 0.2, w - 0.1, S2);
      for (const [x, z] of [
        [-1, -0.1],
        [1, -0.1],
        [1, -0.9],
        [-1, -0.9],
      ]) {
        const p = new THREE.Vector3(x * (w / 2 - 0.4), 0, z * w).applyMatrix4(F);
        h.G.circle(p.x, p.z, 0.5);
      }
    }
    {
      const a = P(1),
        t = new THREE.Vector3(-WEST[1][0] + WEST[0][0], 0, -WEST[1][1] + WEST[0][1]).normalize(),
        b = [a[0] + 3.35, a[1] + 0.35];
      L = h.run(b, [154.2, -427.7]);
      arcade(h, L, 2, 6.9, 2.45, 4.35, 0.7);
      h.box(0, 6.25, -1.9, L, 0.16, 2.6, '#8f8571');
    }
    // what is under the arches
    L = h.on(8);
    h.wall(3.4, top, '#a99c83');
    h.face(
      0,
      3.4,
      '#b9ab90',
      row(L, 17, (x, i) => ({
        x,
        y: 0.1,
        w: 3.5,
        h: 2.75,
        k: ['S', 'S', 'r', 'S', 'l', 'S', 'r'][i % 7],
        col: ['#3f5e54', '#4a4d4f', undefined, '#5a4a3a'][i % 7],
      })),
    );
    L = h.on(9);
    h.face(0, top, '#c9bda4', [{ x: -0.6, y: 1.15, w: 3.6, h: 1.7, k: 'r' }]);
    h.box(-0.6, 1.05, 0.25, 3.9, 0.1, 0.5, '#4d4943');
    L = h.on(10);
    h.stone = 1;
    h.face(
      0,
      top + 0.3,
      S,
      row(L, 17, (x, i) => ({ x, y: 0.1, w: 3.2, h: 2.9, k: ['S', 'r', 'S', 'l', 'S'][i % 5] })),
    );
    h.stone = 0;
    row(L, 17, (x, i) => {
      if (i % 3)
        h.awning(x, 3.6, 3.8, 1.5, ['#d8d2c0', '#55705f', '#b9502f', '#d8c08a'][i % 4], i % 4 === 2 ? '#e8e0cc' : null);
      else h.ac(x, 4.2);
    });
    for (let i = 0; i < 8; i++) {
      L = h.on(i);
      h.stone = 1;
      h.face(0, top + 0.3, S, L > 1.8 ? [{ ...arch(0, 0.1, L - 0.55, 3.4, 0.45, 0.35), k: 'S' }] : []);
      h.stone = 0;
    }
    h.band(0, 8, top + 0.2, top + 0.42, -0.1, 0.12, '#a8977a');
  },
  // the mosque at 82: a stepped stone front behind a tiled fence, olive walls, an eight-sided minaret and a green dome
  7636(h, top, ctx) {
    const Y = '#c4a568',
      OL = '#c9b565',
      n = h.P.length,
      e = 9.7;
    let L;
    for (const i of [1, 2, 3, 4]) {
      L = h.on(i);
      const k = Math.max(1, Math.round(L / 4)),
        o = L > 5 ? row(L, k, (x, j) => [arch(x, 1.1, 1.3, 2.5), arch(x, 6, 1.25, 2)]).flat() : [];
      h.wall(0, top, i === 1 ? Y : OL, o);
      for (const q of o) {
        fan(h, q);
        trim(h, q, S2);
      }
    }
    L = h.on(5);
    {
      const o = row(L, 4, (x) => [arch(x, 1.1, 1.3, 2.6), arch(x, 6, 1.3, 2.1)])
        .flat()
        .filter((q) => Math.abs(q.x - 5) > 1.9);
      h.wall(0, top, OL, o);
      for (const q of o) {
        fan(h, q);
        trim(h, q, S2);
      }
      h.awning(-4.5, 4.6, 6, 1.6, '#e6dcc4');
    }
    L = h.on(0);
    {
      const up = row(9.2, 3, (x) => arch(x, 6.55, 1.5, 1.75)),
        lo = [arch(-3.4, 0.6, 1.5, 2.9), arch(0, 0.1, 2, 3.4), arch(3.4, 0.6, 1.5, 2.9)];
      h.stone = 1;
      h.wall(0, e, Y, [...up, ...lo]);
      for (let k = 0; k < 6; k++) h.box(0, e + 0.16 + k * 0.32, -0.25, Math.max(1.2, L - 0.2 - k * 1.85), 0.33, 0.5, Y);
      h.stone = 0;
      for (const q of up) {
        fan(h, q, '#dfe6ea');
        trim(h, q, S2, 0.2);
        h.box(q.x, q.y - 0.1, 0.08, 2.1, 0.16, 0.2, S2);
      }
      for (const q of lo) {
        fan(h, q, '#5d4028');
      }
      h.box(0, e - 0.02, 0.06, L + 0.1, 0.12, 0.2, S2);
      for (const s of [-1, 1])
        for (let k = 0; k < 6; k++) {
          const x = s * (L / 2 - 0.25 - k * 0.93),
            y = e + k * 0.32;
          h.box(x, y + 0.28, -0.2, 0.26, 0.56, 0.26, S2);
          h.put(new THREE.SphereGeometry(0.18, 8, 6).scale(1, 1.25, 1).translate(x, y + 0.7, -0.2), S2);
        }
      h.put(new THREE.SphereGeometry(0.2, 8, 6).translate(0, e + 2.25, -0.2), S2);
      for (const s of [-1, 1]) {
        const g = new THREE.BoxGeometry(5.5, 0.05, 3.3).rotateX(0.42).translate(s * 2.8, 4.85, 1.45);
        h.put(g, '#fff0d4');
        h.box(s * 2.8, 4.06, 2.95, 5.5, 0.28, 0.03, '#f6e6c6');
      }
      // the fence with its tile panels
      const z = 2.9,
        F = h.F.clone();
      h.F.multiply(new THREE.Matrix4().makeTranslation(0, 0, z));
      const W = L + 1.6,
        gx = 0.55,
        gate = arch(gx, 0.02, 2.5, 3, 0.42, 0.4);
      const posts = [-W / 2 + 0.2, -W / 2 + 1.55, gx - 1.6, gx + 1.6, W / 2 - 1.55, W / 2 - 0.2];
      h.stone = 1;
      for (const x of posts) {
        h.box(x, 1.45, -0.2, 0.42, 2.9, 0.46, S2);
      }
      const wl = h.L;
      h.L = 3.4;
      h.F.multiply(new THREE.Matrix4().makeTranslation(gx, 0, 0));
      h.wall(0, 3.35, S2, [{ ...gate, x: 0 }]);
      h.F.multiply(new THREE.Matrix4().makeTranslation(-gx, 0, 0));
      h.L = wl;
      h.stone = 0;
      trim(h, gate, '#b89d68', 0.2, 0.1);
      for (const x of posts) h.put(new THREE.SphereGeometry(0.17, 8, 6).scale(1, 1.3, 1).translate(x, 3.1, -0.2), S2);
      for (const [a, b] of [
        [posts[1], posts[2]],
        [posts[3], posts[4]],
      ]) {
        const w = b - a - 0.4;
        h.box((a + b) / 2, 1.25, -0.2, w, 2.5, 0.3, '#b9a272');
        ctx.tiles(h.F, (a + b) / 2, 1.2, -0.035, w - 0.1, 2.2);
      }
      ctx.fount(h.F, (posts[1] + posts[2]) / 2, 1.35, -0.02);
      h.put(
        new THREE.SphereGeometry(0.42, 12, 6, 0, 6.3, 1.57, 1.57).translate((posts[1] + posts[2]) / 2, 0.75, 0.12),
        '#8f8a7c',
      );
      for (const x of [(posts[0] + posts[1]) / 2, (posts[4] + posts[5]) / 2]) {
        for (let k = -3; k <= 3; k++) h.box(x + k * 0.13, 1.2, -0.2, 0.03, 2.2, 0.03, '#22211f');
        h.box(x, 1.2, -0.2, 0.9, 0.05, 0.04, '#22211f');
        h.box(x, 2.3, -0.2, 0.9, 0.05, 0.04, '#22211f');
      }
      for (const s of [-1, 1])
        for (let k = 0; k < 5; k++)
          h.put(
            new THREE.BoxGeometry(0.03, 2.2, 0.03)
              .translate(k * 0.22, 1.1, 0)
              .rotateY(s > 0 ? Math.PI / 2 + 0.25 : Math.PI / 2 - 0.25)
              .translate(gx + s * 1.18, 0, -0.4),
            '#22211f',
          );
      for (const x of [gx - 1.85, gx + 1.85]) {
        h.put(new THREE.CylinderGeometry(0.26, 0.2, 0.75, 10).translate(x, 0.38, 0.45), '#26282b');
        for (let k = 0; k < 11; k++)
          h.put(
            new THREE.PlaneGeometry(0.13, 1.15, 1, 3)
              .translate(0, 0.55, 0)
              .rotateX(0.35 + 0.5 * hash(k))
              .rotateY(k * 0.571)
              .translate(x, 0.75, 0.45),
            k % 2 ? '#7d9a3c' : '#94b04a',
          );
      }
      const w3 = (a, b) => {
        const p = new THREE.Vector3(a, 0, -0.2).applyMatrix4(h.F),
          q = new THREE.Vector3(b, 0, -0.2).applyMatrix4(h.F);
        h.G.wall(p.x, p.z, q.x, q.z, 3);
      };
      w3(posts[0], gx - 1.3);
      w3(gx + 1.3, posts[5]);
      h.F = F;
    }
    // minaret and dome
    const M = new THREE.Matrix4(),
      cy = (r0, r1, y0, y1, c, s = 8) => {
        const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, s).rotateY(Math.PI / s).translate(0, (y0 + y1) / 2, 0);
        h.put(g, c);
      };
    h.F = M.clone().makeRotationY(-0.12).setPosition(-7.4, 0, 551.2);
    h.stone = 1;
    h.box(0, 4.6, 0, 3.1, 9.2, 3.1, Y);
    cy(1.95, 1.45, 9.2, 10.4, Y, 8);
    cy(1.42, 1.3, 10.4, 20.4, Y);
    h.stone = 0;
    for (const y of [10.5, 13.8, 17.1]) cy(1.55, 1.55, y, y + 0.16, S2);
    h.stone = 1;
    cy(1.3, 1.95, 20.2, 21.5, Y);
    h.stone = 0;
    cy(2.02, 2.02, 21.5, 21.7, S2);
    cy(1.02, 1.02, 21.7, 23.6, S2);
    cy(1.95, 1.95, 23.5, 23.65, '#3a3833');
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        F = h.F.clone();
      h.F.multiply(M.clone().makeRotationY(a));
      h.box(0, 22.2, 1.8, 1.46, 0.95, 0.05, '#2a2f4a');
      for (const x of [-0.36, 0.36]) {
        h.put(new THREE.CircleGeometry(0.24, 8).translate(x, 22.2, 1.83), '#d9a743');
        h.put(new THREE.CircleGeometry(0.12, 8).translate(x, 22.2, 1.835), '#a5372c');
      }
      h.box(0, 22.72, 1.8, 1.5, 0.06, 0.1, '#1f1f1f');
      h.box(0.72, 22.6, 1.74, 0.05, 1.9, 0.05, '#1f1f1f');
      h.box(0, 23.35, 1.78, 1.5, 0.28, 0.04, '#33312d');
      if (i % 2 === 0)
        [11.6, 14.6, 16.2, 18.4].forEach((y, k) => {
          h.box(
            0,
            y,
            1.32 - (y - 10.4) * 0.011,
            0.24,
            0.85,
            0.04,
            ['#2fa860', '#3a62c4', '#b8433c', '#2fa860'][(k + i / 2) % 4],
          );
        });
      h.F = F;
    }
    h.put(new THREE.SphereGeometry(1.12, 18, 10, 0, 6.3, 0, 1.57).scale(1, 1.15, 1).translate(0, 23.6, 0), S2);
    h.put(new THREE.CylinderGeometry(0.03, 0.05, 0.8, 6).translate(0, 25.2, 0), '#b8923f');
    h.F = M.clone().setPosition(-14.3, 1.3, 555.4);
    const GR = '#1f8a78';
    cy(6.1, 6.1, top - 2.4, 11.2, '#1a6b5c', 8);
    cy(5.85, 5.85, 11.2, 12, GR, 24);
    cy(6.05, 6.05, 11.95, 12.15, '#2b8f7b', 24);
    h.put(new THREE.SphereGeometry(5.8, 40, 18, 0, 6.3, 0, 1.57).scale(1, 0.92, 1).translate(0, 12.1, 0), GR);
    h.put(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 6).translate(0, 17.9, 0), '#c9a24a');
    h.put(new THREE.SphereGeometry(0.17, 8, 6).translate(0, 18, 0), '#c9a24a');
    h.put(new THREE.TorusGeometry(0.26, 0.045, 5, 18, 4.6).rotateZ(2.4).translate(0, 18.75, 0), '#c9a24a');
    for (let i = 0; i < 8; i++) {
      h.F = M.clone()
        .makeRotationY((i * Math.PI) / 4)
        .setPosition(-14.3, 1.3, 555.4);
      h.box(0, 10.55, 5.66, 1.7, 1, 0.06, WHITE);
      h.pane(0, 10.12, 1.5, 0.85, 5.71);
    }
  },
  // the house left of the mosque: beige plaster, two boxed windows, a wide shop front
  8475(h, top) {
    const C = '#cbbda3';
    for (let i = 0; i < 4; i++) {
      const L = h.on(i);
      if (i) {
        h.face(
          0,
          top,
          C,
          row(L, Math.round(L / 4), (x, j) => [
            { x, y: 1.4, w: 1, h: 1.6, k: 's' },
            { x, y: 5.4, w: 1.05, h: 1.7, k: j % 2 ? 's' : 'g' },
          ]).flat(),
        );
        h.box(0, 4.4, 0.05, L, 0.16, 0.1, '#b3a488');
        continue;
      }
      h.face(0, 3.9, '#b7ab94', [
        { x: -1.3, y: 0.1, w: 8.4, h: 3.3, k: 'S', col: '#2f5f5a', d: 0.4 },
        { x: 4.7, y: 0.1, w: 1.5, h: 2.6, k: 'd', col: '#23262b' },
      ]);
      h.face(
        3.9,
        top,
        C,
        row(L, 5, (x, j) => ({ x, y: 5.1, w: 1.1, h: 1.6, k: 's' })),
      );
      h.box(0, 4, 0.35, L, 0.25, 0.7, '#d6cbb4', 1);
      for (const x of [-3, 1.2]) {
        h.box(x, 7.9, 0.5, 2.5, 0.2, 1, C, 1);
        h.box(x, 8.35, 0.5, 2.4, 0.7, 0.95, C);
        h.pane(x, 8.7, 2.3, 1.1, 1);
        h.frame(x, 8.7, 2.4, 1.15, 1.02, '#4a3d30', 3);
        h.box(x, 9.95, 0.5, 2.6, 0.16, 1.1, '#4a3d30');
      }
      h.rail(0, top, L, 0.1, IRON, true);
      h.pipe(L / 2 - 0.3, 0.1, top);
    }
  },
  // number 111: a pink house with a round glazed bay on black columns, green shutters and a grey fence
  41410(h, top) {
    const C = '#dfb9b2',
      GRN = '#6f8279',
      W = '#efe9df',
      G2 = '#8e9391',
      M = new THREE.Matrix4();
    for (let i = 0; i < 4; i++) {
      const L = h.on(i),
        f = i === 3,
        o = row(L, 4, (x, j) => [
          { x: f ? [-5.2, -3, 3, 5.2][j] : x, y: 1.1, w: 1.05, h: 2.3, k: 's', n: 2, col: GRN },
          { x: f ? [-5.2, -3, 3, 5.2][j] : x, y: 5.6, w: 1.05, h: 2.35, k: f && j > 1 ? 'o' : 's', n: 2, col: GRN },
        ]).flat();
      if (f) {
        o.push(
          { ...arch(-1.3, 0.5, 1.1, 2.9), k: 'x' },
          { ...arch(0, 0.5, 1.1, 2.9), k: 'x' },
          { ...arch(1.3, 0.5, 1.1, 2.9), k: 'x' },
        );
      }
      h.face(0, 9.7, f ? C : '#d8b0a8', o);
      for (const s of [-1, 1]) h.box(s * (L / 2 - 0.2), 4.9, 0.03, 0.45, 9.7, 0.08, W);
      h.box(0, 9.75, 0.12, L + 0.5, 0.3, 0.5, W);
      h.box(0, 10.05, 0, L, 0.3, 0.3, W);
      h.box(0, 11.05, 0, L + 0.1, 0.16, 0.34, W);
      for (let k = 0; k < L / 0.5; k++) h.box(-L / 2 + k * 0.5 + 0.2, 10.6, 0, 0.17, 0.85, 0.2, W);
      for (let k = 0; k <= 4; k++) h.box(-L / 2 + (k * L) / 4, 10.6, 0, 0.5, 0.95, 0.3, W);
      if (f)
        for (const s of [-1, 1]) {
          h.put(new THREE.TorusGeometry(0.42, 0.1, 6, 22).translate(s * 4.1, 8.95, 0.03), W);
          h.put(new THREE.CircleGeometry(0.38, 18).translate(s * 4.1, 8.95, 0.03), '#2b3f66');
        }
    }
    h.on(3);
    const F = h.F.clone(),
      R = 2.55,
      half = (r, y0, y1, c, open) =>
        h.put(
          new THREE.CylinderGeometry(r, r, y1 - y0, 30, 1, !!open, -Math.PI / 2, Math.PI).translate(
            0,
            (y0 + y1) / 2,
            0,
          ),
          c,
        );
    half(R + 0.15, 4.1, 4.4, W);
    half(R, 4.4, 5.5, C);
    half(R + 0.1, 5.45, 5.6, W);
    half(R + 0.14, 8.7, 9.05, W);
    half(R + 0.3, 9.75, 10.05, W);
    half(R, 9.05, 9.8, W);
    half(R, 10, 11.9, W);
    half(R + 0.1, 11.85, 12.05, W);
    half(R - 0.35, 5.5, 8.8, '#8c8276');
    half(R + 0.4, 0, 0.35, '#a5a297');
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 26; k++) {
        const a = ((k + (r % 2) / 2 + 0.3) / 26) * Math.PI - Math.PI / 2;
        h.put(
          new THREE.BoxGeometry(0.13, 0.13, 0.04)
            .rotateZ(0.785)
            .translate(0, 10.55 + r * 0.3, R + 0.005)
            .rotateY(a),
          '#b9908a',
        );
      }
    for (let k = 0; k < 7; k++) {
      const a = (k / 6 - 0.5) * Math.PI;
      for (const [y0, y1, r] of [
        [0.35, 4.1, 0.17],
        [5.6, 8.7, 0.11],
      ])
        if (y0 > 5 || k === 1 || k === 5 || k === 0 || k === 6) {
          h.put(
            new THREE.CylinderGeometry(r * 0.88, r, y1 - y0 - 0.5, 12).translate(0, (y0 + y1) / 2, R - 0.15).rotateY(a),
            y0 > 5 ? '#6d6463' : '#3a3434',
          );
          for (const y of [y0 + 0.12, y1 - 0.12])
            h.put(new THREE.BoxGeometry(r * 2.8, 0.24, r * 2.8).translate(0, y, R - 0.15).rotateY(a), '#8d8078');
        }
    }
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) / 6 - 0.5) * Math.PI;
      h.F = F.clone()
        .multiply(M.clone().makeRotationY(a))
        .multiply(M.clone().makeTranslation(0, 0, R - 0.1));
      const l = h.L,
        q = arch(0, 5.75, 0.92, 2.75, 0.62, 0.1);
      h.L = 1.32;
      h.wall(5.6, 8.72, W, [q]);
      h.L = l;
      h.pane(0, 5.75, 0.92, 2.75, -0.12);
      h.box(0, 6.95, -0.08, 0.05, 2.4, 0.05, W);
      for (const y of [6.5, 7.4]) h.box(0, y, -0.08, 0.92, 0.05, 0.05, W);
    }
    h.F = F;
    // fence along the pavement
    const z = 4.1,
      W2 = 17.2;
    h.F = F.clone().multiply(M.clone().makeTranslation(0, 0, z));
    const seg = (a, b) => {
      const x = (a + b) / 2,
        w = b - a;
      h.box(x, 0.95, 0, w, 1.9, 0.3, G2);
      for (let r = 0; r < 5; r++) h.box(x, 0.2 + r * 0.38, 0.152, w, 0.02, 0.01, '#6f7472');
      h.box(x, 1.95, 0, w, 0.12, 0.4, '#b9b3a4');
      h.box(x, 2.75, 0, w, 0.12, 0.36, '#b9b3a4');
      for (let k = 0; k < w / 0.28; k++)
        h.put(
          new THREE.LatheGeometry(
            [
              [0.05, 0],
              [0.09, 0.16],
              [0.085, 0.34],
              [0.05, 0.56],
              [0.06, 0.72],
            ].map((v) => new THREE.Vector2(...v)),
            7,
          ).translate(a + 0.15 + k * 0.28, 2, 0),
          '#c6bfae',
        );
      const p = new THREE.Vector3(a, 0, 0).applyMatrix4(h.F),
        q = new THREE.Vector3(b, 0, 0).applyMatrix4(h.F);
      h.G.wall(p.x, p.z, q.x, q.z, 2.8);
    };
    seg(-4.4, -1.9);
    seg(2.6, W2 / 2);
    seg(-W2 / 2, -7.2);
    for (const x of [-7, -4.6, -1.5, 1.4]) {
      h.box(x, 1.7, 0, 0.6, 3.4, 0.6, G2);
      h.box(x, 3.45, 0, 0.8, 0.14, 0.8, '#b9b3a4');
      h.put(
        new THREE.LatheGeometry(
          [
            [0.12, 0],
            [0.1, 0.1],
            [0.3, 0.35],
            [0.36, 0.42],
            [0.3, 0.46],
          ].map((v) => new THREE.Vector2(...v)),
          12,
        ).translate(x, 3.5, 0),
        '#b9b3a4',
      );
    }
    for (const [a, b] of [
      [-6.6, -5],
      [1.8, 2.6],
    ]) {
      h.box((a + b) / 2, 1.4, -0.05, b - a, 2.7, 0.06, '#1d1e20');
      const p = new THREE.Vector3(a, 0, 0).applyMatrix4(h.F),
        q = new THREE.Vector3(b, 0, 0).applyMatrix4(h.F);
      h.G.wall(p.x, p.z, q.x, q.z, 2.8);
    }
    for (let k = 0; k < 9; k++)
      h.put(
        new THREE.TorusGeometry(0.16, 0.018, 4, 12, 4.8)
          .rotateZ(k)
          .translate(-6.5 + k * 0.18, 2.95 + 0.35 * Math.sin(((k + 0.5) / 9) * Math.PI), 0),
        '#1d1e20',
      );
    for (let k = 0; k < 3; k++) h.box(0, 0.1 + k * 0.13, 0.75 - k * 0.25, 2.6, 0.14, 0.5, '#a5a297');
    h.F = F;
  },
  // the stop's houses: a white block, three narrow fronts with rounded concrete balconies, an ochre stair tower
  7145(h, top) {
    const n = h.P.length,
      C = '#ddd6c6',
      GRY = '#8f8674',
      Q = '#b89a4c';
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i !== 21) {
        h.face(
          0,
          top - 0.3,
          '#c9c1ae',
          L > 5
            ? row(L, Math.round(L / 3.4), (x) =>
                [1, 2, 3].map((f) => ({ x, y: 1.2 + f * 3.3, w: 1.05, h: 1.3, k: hash(x + f) > 0.5 ? 'g' : 'h' })),
              ).flat()
            : [],
        );
        continue;
      }
      const F0 = h.F.clone(),
        part = (a, b, f) => {
          h.F = F0.clone().multiply(new THREE.Matrix4().makeTranslation((a + b) / 2, 0, 0));
          h.L = b - a;
          f(b - a);
        };
      part(-L / 2, -2.4, (l) => {
        h.face(
          0,
          4,
          '#cfc8b6',
          row(l, 3, (x, j) => ({ x, y: 0.12, w: l / 3 - 0.7, h: 3, k: j === 1 ? 'r' : 'S' })),
        );
        h.face(
          4,
          13.8,
          '#ece8dc',
          [4.9, 8.1, 11.3].flatMap((y) => [
            { x: -l * 0.33, y, w: 1.5, h: 1.35, k: 'g', col: '#5a6f8c' },
            { x: -l * 0.04, y, w: 2.6, h: 1.35, k: 'g', col: '#5a6f8c' },
            { x: l * 0.33, y, w: 1.35, h: 1.35, k: 'g', col: '#5a6f8c' },
          ]),
        );
        for (const y of [4.1, 7.4, 10.6, 13.7]) h.box(0, y, 0.06, l, 0.14, 0.14, '#f3efe4');
        h.pots(-l * 0.04, 8, 0.12, 3);
        h.pipe(l / 2 - 0.2, 0.1, 13.6, '#c9a94a');
      });
      const bal = (l, y, r, wash) => {
        const g = (y0, y1, a, b, c) => {
          const s = new THREE.Shape(),
            w = l / 2 - 0.25;
          s.moveTo(-w, 0);
          s.lineTo(-w, r * 0.45);
          s.quadraticCurveTo(-w, r, -w + 0.75, r);
          s.lineTo(w - 0.75, r);
          s.quadraticCurveTo(w, r, w, r * 0.45);
          s.lineTo(w, 0);
          const e = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 7 })
            .rotateX(Math.PI / 2)
            .translate(0, y1, 0);
          h.put(e, c);
        };
        g(y - 0.15, y + 0.85, 0, 0, GRY);
        h.G.part(new THREE.BoxGeometry(l - 0.5, 1, r).translate(0, y + 0.35, r / 2), h.F);
        g(y + 0.83, y + 0.87, 0, 0, '#5b5446');
        for (const s of [-1, 1]) h.box(s * l * 0.22, y - 0.35, 0.3, 0.2, 0.4, 0.6, GRY);
        h.rail(0, y + 0.5, l - 0.7, r - 0.05, IRON, true);
        if (wash)
          for (let k = 0; k < 7; k++)
            h.box(
              -l * 0.3 + k * l * 0.1,
              y + 0.55,
              r + 0.06,
              l * 0.085,
              0.7 + 0.3 * hash(k + y),
              0.02,
              ['#23262e', '#2f3440', '#1f2024', '#2b9bd4', '#4a4e5a', '#1d1d22', '#8a93a0'][k],
            );
        else h.pots(0, y + 1, r - 0.15, 2);
      };
      const house = (a, b, wall1, gr, wash) =>
        part(a, b, (l) => {
          h.face(0, 4.1, gr, [{ x: 0, y: 0.1, w: l - 1, h: 3, k: wash ? 'S' : 'r', d: 0.35 }]);
          h.face(4.1, 7.6, wall1, [
            { x: -0.1, y: 4.5, w: 1.1, h: 2.2, k: 'g', col: '#4d4438' },
            { x: l * 0.33, y: 5.3, w: 0.55, h: 1.1, k: 'g' },
            { x: -l * 0.34, y: 5.3, w: 0.55, h: 1.1, k: 'g' },
          ]);
          h.face(7.6, 13.4, C, [
            { x: 0, y: 7.95, w: 1.5, h: 2.25, k: 'g', col: '#5b5348' },
            { x: l * 0.35, y: 8.1, w: 0.7, h: 1.9, k: 's' },
            { x: -l * 0.35, y: 8.1, w: 0.7, h: 1.9, k: 'g' },
          ]);
          bal(l, 4.45, 1.1, wash);
          bal(l, 7.75, 1.2, 0);
          bal(l, 11.6, 1.25, 1 && wash);
          h.ac(l * 0.2, 6.9);
          h.pipe(-l / 2 + 0.12, 0.1, 13.4, '#c4b48f');
          for (let c = 0; c < 4; c++)
            h.line(
              [
                [-l / 2, 4 - c * 0.1, 0.06],
                [0, 3.8 - c * 0.06, 0.09],
                [l / 2, 4.05 - c * 0.1, 0.06],
              ],
              0.012,
              '#25231f',
            );
        });
      house(-2.4, 1.7, '#8aa69c', '#a5803f', 0);
      house(1.7, 6.7, '#7f93ab', '#c4623f', 1);
      house(6.7, 11.3, '#eeeae0', '#b3a27e', 0);
      part(1.7, 6.7, () => h.awning(0, 3.9, 4.4, 1.5, '#b3a78c'));
      part(11.3, L / 2, (l) => {
        h.wall(0, 4.4, '#a5893f');
        const d = { ...arch(0, 0.1, 1.5, 3.5, 0.5, 0.3), k: 'x', col: '#6b665c' };
        h.wall(0, 4.4, '#a5893f', [d]);
        h.fill(d);
        trim(h, d, '#c9b06a');
        h.face(
          4.4,
          18,
          Q,
          [5, 8.2, 11.4, 14.6].map((y) => ({ x: 0, y, w: 1.35, h: 2.3, k: 'x', col: '#3a2f27', d: 0.3 })),
        );
        for (const y of [5, 8.2, 11.4, 14.6]) {
          for (let k = -4; k <= 4; k++) h.box(k * 0.15, y + 1.15, -0.12, 0.025, 2.3, 0.025, '#2a211c');
          h.box(0, y + 2.75, 0.12, l * 0.82, 0.14, 0.3, '#a8935c');
        }
        h.stone = 0;
        h.box(0, 13.4 + 2.3, -1.9, l, 4.6, 3.7, Q, 1);
        h.box(0, 18.05, -1.8, l + 0.3, 0.16, 4.1, '#cdb98a');
        h.put(new THREE.CylinderGeometry(0.35, 0.35, 1.4, 12).translate(0.6, 18.9, -1.5), '#e9e7e0');
      });
      h.F = F0;
      h.L = L;
    }
  },
  // the corner by the fountain: sand plaster, white and brown shutters, two balconies on the chamfer, arched cafes below
  7630(h, top) {
    const C = '#c9b28c',
      D2 = '#b09871',
      BR = '#5a3a35',
      n = h.P.length;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i === 1) {
        h.face(0, 5, D2, [{ ...arch(0, 0.1, 3, 4.1, 0.5, 0.35), k: 'S', col: '#2c2a27' }]);
        h.face(5, top, '#d8cbad', [
          { x: 0, y: 5.4, w: 1.15, h: 2.5, k: 'g', bar: 0.75 },
          { x: 0, y: 9.7, w: 1.1, h: 2.4, k: 'g', bar: 0.75 },
          { x: -1.15, y: 9.8, w: 0.7, h: 2.2, k: 's' },
          { x: 1.15, y: 9.8, w: 0.7, h: 2.2, k: 's' },
        ]);
        for (const y of [5.3, 9.6]) {
          h.balcony(0, y, 3.9, 1.15, IRON, y > 6 ? false : true);
          for (const s of [-1, 1]) h.box(s * 1.4, y - 0.4, 0.35, 0.22, 0.5, 0.7, '#d9cdb2');
        }
        h.pots(-0.9, 5.45, 0.8, 2);
        h.pots(1, 5.45, 0.8, 1);
        h.awning(0, 13, 3.8, 1.5, '#a9a297');
        h.box(0, 8.1, 0.1, 1.9, 0.14, 0.24, '#e0d5bb');
        continue;
      }
      const k = Math.max(1, Math.round(L / (i === 0 ? 2.7 : 3.4))),
        st = i === 0 || i === 2;
      h.face(
        0,
        5,
        D2,
        row(L, st ? Math.max(1, Math.round(L / 4)) : k, (x, j) => ({
          ...arch(x, 0.1, 2.6, 3.9, 0.5, 0.3),
          k: j % 3 === 1 ? 'x' : 'S',
          col: j % 3 === 1 ? '#3b342c' : j % 2 ? '#c4a02f' : '#2c2a27',
        })),
      );
      h.face(
        5,
        top,
        C,
        row(L, k, (x, j) => [
          { x, y: 6, w: 1.05, h: 2.15, k: j % 2 ? 'o' : 's', col: j % 2 ? '#d8d0bd' : BR, leaf: BR },
          { x, y: 10.2, w: 1.05, h: 2.2, k: 's', col: WHITE },
        ]).flat(),
      );
      row(L, k, (x, j) => {
        h.box(x, 8.35, 0.06, 1.5, 0.12, 0.16, '#d6c5a1');
        if (j % 3 === 2) h.ac(x + 1.1, 9.4);
      });
      h.box(0, 9.2, 0.02, L, 0.1, 0.06, D2);
      if (st) {
        h.pipe(L / 2 - 0.15, 0.1, top, '#8f7d62');
        for (let c = 0; c < 3; c++)
          h.line(
            [
              [-L / 2, 4.9 - c * 0.1, 0.06],
              [0, 4.6 - c * 0.1, 0.09],
              [L / 2, 4.85 - c * 0.1, 0.06],
            ],
            0.013,
            '#25231f',
          );
      }
      if (i === 0) h.awning(1.5, 4.4, 4, 1.4, '#26282a');
    }
    h.band(0, 3, top - 0.12, top + 0.03, -0.1, 0.12, '#d6c5a1');
  },
  // next to it: strip windows and climbing green
  43470(h, top) {
    const C = '#cfc8b4';
    for (let i = 0; i < 4; i++) {
      const L = h.on(i);
      if (i !== 3) {
        h.wall(0, top, C);
        continue;
      }
      h.face(
        0,
        3.9,
        '#bdb49c',
        row(L, 3, (x, j) => ({ x, y: 0.1, w: 3.2, h: 3, k: ['S', 'S', 'r'][j] })),
      );
      h.face(
        3.9,
        top,
        C,
        [5, 8.2, 11.3].flatMap((y) =>
          row(L - 0.8, 3, (x, j) => ({
            x,
            y,
            w: (L - 0.8) / 3 - 0.35,
            h: 1.9,
            k: hash(x + y) > 0.8 ? 'w' : 'g',
            n: 4,
            col: '#c9d2d6',
          })),
        ),
      );
      h.pipe(L / 2 - 0.2, 0.1, top);
      for (let k = 0; k < 150; k++) {
        const u = hash(k),
          x = -L / 2 + 4 * u * u + 0.1 + (k % 5 === 0 ? 5 * hash(k + 9) : 0),
          y = k % 5 === 0 ? 4.2 + 0.5 * hash(k + 2) + u : 3.6 + 8 * hash(k + 3) * (1 - u * 0.6);
        h.put(
          new THREE.OctahedronGeometry(0.3 + 0.25 * hash(k + 4)).scale(1.2, 0.95, 0.4).translate(x, y, 0.1),
          ['#3f6a34', '#517f3c', '#35592c'][k % 3],
        );
      }
    }
  },
  // the yellow house on the Clock Square and the colonnade of the Saraya next to it
  4817(h, top) {
    const C = '#dcbf94',
      SH = '#6b6258',
      n = h.P.length,
      TR = '#efe6d3';
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i !== 5) {
        h.face(
          0,
          i === 7 || i < 4 ? 5 : top - 1,
          C,
          L > 5
            ? row(L, Math.round(L / 3.6), (x, j) => [
                { ...arch(x, 0.1, 1.7, 3.1), k: 'x', col: '#4b4137' },
                ...(i === 8 || i === 4
                  ? [
                      { x, y: 5.3, w: 1, h: 2, k: 's', col: SH },
                      { x, y: 8.6, w: 1, h: 1.7, k: 's', col: SH },
                    ]
                  : []),
              ]).flat()
            : [],
        );
        continue;
      }
      const lo = row(L, 7, (x, j) => ({
          ...arch(x, 0.1, 1.9, 3.2, 0.5, 0.4),
          k: j === 3 ? 'x' : j % 3 === 1 ? 'x' : 'S',
          col: j === 3 ? '#8c2f2a' : '#2f2b27',
        })),
        tri = (y) =>
          [-1.15, 0, 1.15].map((x) => ({ ...arch(x, y, 0.95, 2.75, 0.85, 0.2), k: 'g', col: TR, n: 2, bar: 0.62 })),
        win = [-7.2, -4.7, 4.7, 7.2];
      h.stone = 1;
      h.face(0, 4.2, '#c9b189', lo);
      h.stone = 0;
      for (const q of lo) trim(h, q, TR, 0.14);
      h.face(4.2, top - 1, C, [
        ...tri(4.75),
        ...tri(8),
        ...win.flatMap((x) => [
          { x, y: 4.8, w: 1.05, h: 2.3, k: 's', col: SH },
          { x, y: 8.3, w: 1, h: 1.8, k: 's', col: SH },
        ]),
      ]);
      for (const y of [4.75, 8])
        for (const x of [-0.575, 0.575])
          h.put(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 8).translate(x, y + 0.95, 0.02), WHITE);
      h.balcony(0, 4.6, L - 0.5, 1.25, IRON, true);
      h.balcony(0, 7.85, 4.2, 1, IRON, true);
      for (let x = -L / 2 + 0.8; x < L / 2; x += 2.3) h.box(x, 4.25, 0.45, 0.14, 0.5, 0.8, '#8f7d62');
      h.box(0, 11, 0.1, L, 0.25, 0.3, TR);
      hip(h, L, 9.4, 11.3, 2.7);
      h.box(0, 7.7, -9.3, L, 7.2, 0.2, C);
      for (const s of [-1, 1]) {
        h.box(s * (L / 2 - 0.1), 7.7, -4.7, 0.2, 7.2, 9.4, C);
        for (const z of [-2.6, -6.6])
          for (const y of [5.9, 9.1]) {
            h.box((s * L) / 2, y, z, 0.08, 1.9, 1.05, SH);
            h.box(s * (L / 2 + 0.02), y - 1.05, z, 0.16, 0.12, 1.3, TR);
          }
      }
    }
    // four Ionic columns under a long beam; the south half is filled with a wall, the north one is open to the sky
    const K = '#e4dbc7',
      L = h.run([-168, -359.3], [-161.6, -372.7]),
      X = [L / 2 - 0.9, L / 6 - 0.2, -L / 6 - 0.1, -L / 2 + 0.9];
    for (const [j, x] of X.entries()) {
      h.box(x, 2, -0.6, 1.75, 4, 1.7, K);
      h.box(x, 0.3, -0.6, 2, 0.6, 1.95, K);
      h.box(x, 4.05, -0.6, 1.95, 0.2, 1.9, K);
      h.put(new THREE.CylinderGeometry(0.53, 0.64, 6.3, 20).translate(x, 7.35, -0.6), K);
      for (const y of [4.3, 4.55])
        h.put(new THREE.TorusGeometry(0.64, 0.1, 6, 20).rotateX(Math.PI / 2).translate(x, y, -0.6), K);
      for (const s of [-1, 1])
        for (const z of [-0.05, -1.15])
          h.put(new THREE.TorusGeometry(0.2, 0.1, 6, 14).translate(x + s * 0.55, 10.55, z), K);
      h.box(x, 10.85, -0.6, 1.6, 0.18, 1.5, K);
      const p = new THREE.Vector3(x, 0, -0.6).applyMatrix4(h.F);
      h.G.circle(p.x, p.z, 1.05);
    }
    h.box(0, 11.35, -0.6, L, 0.85, 1.3, K, 1);
    h.box(0, 11.95, -0.6, L + 0.3, 0.4, 1.6, K);
    h.box(0, 12.35, -0.6, L + 0.7, 0.35, 2, K);
    h.F.multiply(new THREE.Matrix4().makeTranslation((X[0] + X[1]) / 2, 0, -0.7));
    h.L = X[0] - X[1];
    h.face(0, 11, K, [
      { x: 0, y: 0.1, w: 1.5, h: 3.2, k: 'x', col: '#4d3f33' },
      { x: 0, y: 5.2, w: 1.15, h: 2, k: 'g', col: '#4a3c30' },
      { x: 0, y: 8.7, w: 0.9, h: 1.6, k: 'g', col: '#8fb0c8' },
    ]);
    h.box(0, 7.4, 0.08, 1.7, 0.16, 0.24, K);
    h.box(0, 3.6, 0.1, 2.1, 0.2, 0.3, K);
    {
      const p = new THREE.Vector3(-h.L / 2, 0, 0).applyMatrix4(h.F),
        q = new THREE.Vector3(h.L / 2, 0, 0).applyMatrix4(h.F);
      h.G.wall(p.x, p.z, q.x, q.z, 11);
    }
    h.F.multiply(new THREE.Matrix4().makeTranslation(-h.L - 0.2, 0, -2.2));
    h.L = 3.6;
    h.stone = 1;
    h.wall(0, 5.6, '#cda581', [arch(0, 0.05, 2.3, 4.6, 0.5, 0.5)]);
    h.stone = 0;
    h.box(0, 5.7, -0.2, 3.8, 0.2, 0.7, K);
    for (let k = -3; k <= 3; k++) h.box(k * 0.5, 6.15, -0.2, 0.16, 0.8, 0.18, K);
    h.box(0, 6.6, -0.2, 3.8, 0.14, 0.4, K);
  },
  6565(h, top) {
    old(h, top, [4]);
  },
  4851(h, top) {
    old(h, top, null);
  },
};
// the stone row with the red roof: cafes behind arches, windows in pale frames above, half of them blind
function old(h, top, front) {
  const n = h.P.length;
  for (let i = 0; i < n; i++) {
    const L = h.on(i),
      k = Math.max(1, Math.round(L / 3.4));
    h.stone = 1;
    if (L < 4) {
      h.wall(0, top - 0.5, '#a89a80');
      h.stone = 0;
      continue;
    }
    const lo = row(L, k, (x, j) => ({
        ...arch(x, 0.1, 2.2, 3.4, 0.5, 0.4),
        k: j % 4 === 2 ? 'x' : 'S',
        col: '#26241f',
      })),
      hi = row(L, k * 2, (x, j) => ({
        x,
        y: 5.6,
        w: 0.95,
        h: 2.1,
        k: ['g', 's', 'x', 's'][Math.floor(hash(j + i * 5) * 4)],
        col: ['#8b9199', '#9a958a', '#6d6a63'][j % 3],
      }));
    h.wall(0, 4.5, '#b3a386', lo);
    h.wall(4.5, top - 0.5, '#a3a09c', hi);
    h.stone = 0;
    for (const q of [...lo, ...hi]) h.fill(q);
    for (const q of lo) trim(h, q, S2, 0.2);
    h.stone = 2;
    for (const q of hi) {
      h.box(q.x, q.y + 2.2, 0.06, 1.35, 0.16, 0.14, S2);
      h.box(q.x, q.y - 0.06, 0.06, 1.25, 0.12, 0.16, S2);
      for (const s of [-1, 1]) h.box(q.x + s * 0.57, q.y + 1.05, 0.04, 0.14, 2.1, 0.08, S2);
    }
    h.box(0, 4.5, 0.08, L, 0.18, 0.18, S2);
    h.box(0, top - 0.55, 0.1, L, 0.2, 0.28, S2);
    h.stone = 0;
    row(L, k, (x, j) => {
      if (j % 2) h.awning(x, 3.7, 2.8, 1.3, '#26282a');
    });
    if (front?.includes(i)) hip(h, L, 12, top - 0.5, 2.4, 0.4);
    if (!front && L > 14) hip(h, L, Math.min(9, L * 0.6), top - 0.5, 2.2, 0.3);
  }
}
