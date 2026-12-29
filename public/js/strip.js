// The middle of the boulevard: planted beds behind low steel rails, and the cycle path, where witches ride bicycles of the 1880s.
// The path, its pale edge and the beds were traced over the city's aerial photograph; the bicycles follow two real types:
// the high-wheeler of the 1870s and the "safety" of 1885, only the broom tied on behind is ours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, U } from './env.js';
import { rng, inst } from './city.js';
import { lib, Person } from './people.js';
import { skin } from './skin.js';
import { flame } from './hero.js';

const Y = 0.2,
  paint = (g, col) => {
    g = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(col),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  tube = (p, r, col, n = 14, k = 7) =>
    paint(
      new THREE.TubeGeometry(
        p.length > 2 ? new THREE.CatmullRomCurve3(p.map((q) => V(...q))) : new THREE.LineCurve3(V(...p[0]), V(...p[1])),
        p.length > 2 ? n : 1,
        r,
        k,
      ),
      col,
    );
const ball = (r, x, y, z, col, sx = 1, sy = 1, sz = 1) =>
    paint(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), col),
  box = (w, h, d, x, y, z, col) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col);

/* ---------- beds ---------- */
export function beds(scene, w, G, low) {
  const r = rng(515),
    bars = [],
    posts = [],
    bush = [],
    hits = (a, b, c, d) => {
      const s = (p, q, t) => Math.sign((q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0]));
      return s(a, b, c) !== s(a, b, d) && s(c, d, a) !== s(c, d, b);
    };
  const S = [];
  for (const p of w.paths)
    for (let i = 0; i + 3 < p.length; i += 2)
      S.push([
        [p[i] / 10, p[i + 1] / 10],
        [p[i + 2] / 10, p[i + 3] / 10],
      ]);
  for (const [q] of w.beds) {
    const P = [];
    for (let i = 0; i < q.length; i += 2) P.push([q[i] / 10, q[i + 1] / 10]);
    const n = P.length,
      cx = P.reduce((a, p) => a + p[0], 0) / n,
      cz = P.reduce((a, p) => a + p[1], 0) / n;
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.5) continue;
      const ry = Math.atan2(b[0] - a[0], b[1] - a[1]),
        k = Math.max(1, Math.round(L / 1.9)),
        at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        up = new Set();
      for (let j = 0; j < k; j++) {
        const c = at(j / k),
          d = at((j + 1) / k),
          l = L / k;
        if (S.some((s) => Math.abs(s[0][1] - c[1]) < 60 && hits(c, d, s[0], s[1]))) continue; // a gate where people cross
        up.add(j).add(j + 1);
        for (const y of [0.2, 0.46]) bars.push([(c[0] + d[0]) / 2, Y + y, (c[1] + d[1]) / 2, ry, 1, 1, l]);
        G.wall(c[0], c[1], d[0], d[1], 0.62);
      }
      for (const j of up) {
        const c = at(j / k);
        posts.push([c[0], Y, c[1], ry, 1, 1, 1]);
      }
    }
    const z0 = Math.min(...P.map((p) => p[1])),
      z1 = Math.max(...P.map((p) => p[1])),
      m = Math.max(2, ((z1 - z0) / (low ? 2.4 : 1.15)) | 0),
      wd = 1.5;
    for (let j = 0; j < m; j++) {
      const u = (j + 0.3 + r() * 0.4) / m,
        z = z0 + (z1 - z0) * u,
        top = P.filter((p) => p[1] < cz),
        bot = P.filter((p) => p[1] >= cz),
        mx = (a) => a.reduce((s, p) => s + p[0], 0) / (a.length || 1),
        x = mx(top) + (mx(bot) - mx(top)) * u + (r() - 0.5) * (wd - 0.6),
        s = 0.55 + r() * 0.65;
      bush.push([
        x,
        Y - 0.03,
        z,
        r() * 6.28,
        s,
        s * (0.7 + r() * 0.6),
        s,
        ['#6f8f4a', '#5c7f45', '#86a05a', '#4f7350', '#9a9c5c'][(r() * 5) | 0],
      ]);
    }
  }
  if (skin.beds) return skin.beds(scene, bars, posts, bush, low);
  const steel = std({ color: '#8d8f90', roughness: 0.45, metalness: 0.55 }),
    ps = inst(scene, new THREE.BoxGeometry(0.07, 0.62, 0.07).translate(0, 0.31, 0), steel, posts, false, 90),
    bs = inst(scene, new THREE.BoxGeometry(0.045, 0.07, 1), steel, bars, false, 150);
  // a low shrub: leaf blades around a few stems, with flowers on some
  const g = [],
    q = rng(9),
    leaf = (x, y, z, a, t, l, col) =>
      g.push(
        paint(
          new THREE.PlaneGeometry(l * 0.5, l, 1, 2)
            .translate(0, l * 0.45, 0)
            .rotateX(t)
            .rotateY(a)
            .translate(x, y, z),
          col,
        ),
      );
  const N = low ? 40 : 90;
  for (let i = 0; i < N; i++) {
    const a = i * 2.4,
      u = i / N,
      R = 0.34 * Math.sqrt(1 - u * u * 0.8);
    leaf(
      Math.sin(a) * R * 0.8,
      0.06 + u * 0.42,
      Math.cos(a) * R * 0.8,
      a + (q() - 0.5),
      0.35 + (1 - u) * 0.8,
      0.15 + q() * 0.09,
      new THREE.Color().setScalar(0.45 + u * 0.55 + q() * 0.15),
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = q() * 6.28;
    g.push(
      paint(
        new THREE.IcosahedronGeometry(0.028, 0).translate(Math.sin(a) * 0.22, 0.42 + q() * 0.12, Math.cos(a) * 0.22),
        new THREE.Color(2.4, 1.5, 1.7),
      ),
    );
  }
  const bm = std(
    { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide },
    { key: 'shrub', vPos: 'transformed.x+=sin(uTime*1.3+instanceMatrix[3].z*.7+position.y*3.)*.03*position.y;' },
  );
  inst(scene, mergeGeometries(g), bm, bush, false, 80);
}

/* ---------- bicycles ---------- */
let BR = '#c4923f',
  LEA = '#5a3320';
const STEEL = '#2a2c31',
  RUB = '#1b1a1c';
const wheel = (R, n, col) => {
  const g = [
    paint(new THREE.TorusGeometry(R - 0.012, 0.016, 5, 26).rotateY(Math.PI / 2), RUB),
    paint(new THREE.TorusGeometry(R - 0.034, 0.011, 3, 26).rotateY(Math.PI / 2), col),
    paint(new THREE.CylinderGeometry(0.028, 0.028, 0.13, 12).rotateZ(Math.PI / 2), BR),
  ];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      s = i % 2 ? 0.045 : -0.045;
    g.push(
      tube(
        [
          [s, Math.sin(a + 0.1) * 0.026, Math.cos(a + 0.1) * 0.026],
          [0, Math.sin(a) * (R - 0.04), Math.cos(a) * (R - 0.04)],
        ],
        0.0028,
        '#c9c4b8',
        1,
        4,
      ),
    );
  }
  return mergeGeometries(g);
};
const crank = (l, w) =>
  mergeGeometries(
    [1, -1].flatMap((s) => [
      tube(
        [
          [s * w * 0.55, 0, 0],
          [s * w * 0.6, s * l, 0],
        ],
        0.011,
        BR,
      ),
      tube(
        [
          [s * w * 0.6, s * l, 0],
          [s * (w * 0.6 + 0.1), s * l, 0],
        ],
        0.009,
        BR,
      ),
      box(0.085, 0.022, 0.07, s * (w * 0.6 + 0.06), s * l, 0, RUB),
    ]),
  );
const lamp = (x, y, z) => [
  paint(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 10).translate(x, y, z), BR),
  paint(new THREE.ConeGeometry(0.055, 0.05, 10).translate(x, y + 0.075, z), BR),
  paint(new THREE.CylinderGeometry(0.043, 0.035, 0.03, 14).rotateX(Math.PI / 2).translate(x, y, z + 0.055), '#ffe2a6'),
];
const broom = (y, z, tilt) => {
  const g = [
    tube(
      [
        [0, 0, 0.62],
        [0, 0.012, 0.1],
        [0, 0, -0.3],
      ],
      0.014,
      '#7a5230',
      10,
    ),
    paint(new THREE.CylinderGeometry(0.05, 0.035, 0.1, 10).rotateX(Math.PI / 2).translate(0, 0, -0.32), LEA),
  ];
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4,
      k = Math.sqrt(i / 44);
    g.push(
      tube(
        [
          [Math.sin(a) * 0.03 * k, Math.cos(a) * 0.03 * k, -0.32],
          [Math.sin(a) * 0.1 * k, Math.cos(a) * 0.09 * k, -0.52],
          [Math.sin(a) * 0.075 * k, Math.cos(a) * 0.06 * k - 0.02, -0.78 - 0.05 * Math.sin(i * 7)],
        ],
        0.0065,
        i % 3 ? '#a87b42' : '#c4995a',
        5,
        4,
      ),
    );
  }
  return mergeGeometries(g).rotateX(tilt).translate(0, y, z);
};
const saddle = (y, z) => [
  paint(new THREE.SphereGeometry(0.11, 14, 8).scale(1, 0.32, 1.05).translate(0, y, z - 0.05), LEA),
  paint(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8).rotateX(Math.PI / 2).translate(0, y + 0.004, z + 0.09), LEA),
  ...[-1, 1].map((s) =>
    tube(
      [
        [s * 0.05, y - 0.02, z - 0.1],
        [s * 0.055, y - 0.1, z - 0.06],
        [0, y - 0.09, z + 0.06],
      ],
      0.006,
      BR,
    ),
  ),
];
// f: axle of the front wheel, b: of the rear one, c: cranks; s: hips, h: hands (x is mirrored)
const KINDS = [
  {
    name: 'high',
    f: [0.68, 0.24, 0.68, 22],
    b: [0.2, -0.62, 0.2, 10],
    c: [0.68, 0.24, 0.125, 0.2],
    s: [1.5, 0.0],
    h: [0.27, 1.56, 0.3],
    frame: (col) => [
      tube(
        [
          [0, 1.44, 0.2],
          [0, 1.4, 0.0],
          [0, 1.16, -0.34],
          [0, 0.72, -0.56],
          [0, 0.3, -0.62],
        ],
        0.021,
        col,
        24,
      ),
      ...[-1, 1].flatMap((s) => [
        tube(
          [
            [s * 0.04, 1.42, 0.21],
            [s * 0.075, 1.3, 0.22],
            [s * 0.085, 0.68, 0.24],
          ],
          0.013,
          col,
        ),
        tube(
          [
            [0, 0.4, -0.61],
            [s * 0.05, 0.32, -0.615],
            [s * 0.055, 0.2, -0.62],
          ],
          0.011,
          col,
        ),
        tube(
          [
            [0, 1.5, 0.24],
            [s * 0.14, 1.52, 0.23],
            [s * 0.25, 1.47, 0.25],
            [s * 0.3, 1.49, 0.2],
          ],
          0.011,
          BR,
        ),
        paint(
          new THREE.CapsuleGeometry(0.018, 0.1, 4, 8).rotateZ(Math.PI / 2 - s * 0.15).translate(s * 0.3, 1.49, 0.2),
          LEA,
        ),
      ]),
      paint(new THREE.CylinderGeometry(0.03, 0.026, 0.16, 12).translate(0, 1.44, 0.22), BR),
      ...saddle(1.43, -0.02),
      ...lamp(0, 1.6, 0.33),
      tube(
        [
          [0, 1.5, 0.24],
          [0, 1.56, 0.3],
        ],
        0.008,
        BR,
      ),
      box(0.1, 0.012, 0.06, 0, 0.62, -0.6, BR),
    ],
    broom: [0.86, -0.72, -0.5],
    lamp: [0, 1.6, 0.33],
  },
  {
    name: 'safety',
    f: [0.37, 0.62, 0.37, 20],
    b: [0.37, -0.52, 0.37, 20],
    c: [0.3, 0.02, 0.15, 0.17],
    s: [1.02, -0.24],
    h: [0.26, 1.13, 0.2],
    frame: (col) => [
      tube(
        [
          [0, 1.0, 0.4],
          [0, 0.92, 0.4],
          [0, 0.46, 0.3],
          [0, 0.3, 0.02],
        ],
        0.019,
        col,
        18,
      ),
      tube(
        [
          [0, 0.3, 0.02],
          [0, 0.62, -0.12],
          [0, 0.92, -0.22],
        ],
        0.017,
        col,
      ),
      tube(
        [
          [0, 0.78, 0.39],
          [0, 0.5, 0.1],
          [0, 0.52, -0.1],
        ],
        0.015,
        col,
      ),
      ...[-1, 1].flatMap((s) => [
        tube(
          [
            [s * 0.03, 0.3, 0.02],
            [s * 0.06, 0.34, -0.28],
            [s * 0.062, 0.37, -0.52],
          ],
          0.011,
          col,
        ),
        tube(
          [
            [s * 0.02, 0.72, -0.16],
            [s * 0.06, 0.6, -0.36],
            [s * 0.062, 0.37, -0.52],
          ],
          0.01,
          col,
        ),
        tube(
          [
            [s * 0.035, 0.84, 0.42],
            [s * 0.065, 0.72, 0.48],
            [s * 0.066, 0.37, 0.62],
          ],
          0.012,
          col,
        ),
        tube(
          [
            [0, 1.05, 0.4],
            [s * 0.12, 1.1, 0.42],
            [s * 0.25, 1.07, 0.3],
            [s * 0.28, 1.05, 0.14],
          ],
          0.011,
          BR,
        ),
        paint(
          new THREE.CapsuleGeometry(0.018, 0.1, 4, 8).rotateX(Math.PI / 2 + 0.1).translate(s * 0.283, 1.045, 0.1),
          LEA,
        ),
      ]),
      paint(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 12).rotateX(-0.1).translate(0, 0.93, 0.4), BR),
      ...saddle(0.95, -0.24),
      ...(skin.plain ? [] : lamp(0, 0.92, 0.5)),
      paint(new THREE.TorusGeometry(0.075, 0.009, 6, 20).rotateY(Math.PI / 2).translate(0.05, 0.3, 0.02), BR),
      paint(new THREE.TorusGeometry(0.035, 0.008, 6, 14).rotateY(Math.PI / 2).translate(0.05, 0.37, -0.52), BR),
      tube(
        [
          [0.05, 0.372, 0.02],
          [0.05, 0.404, -0.52],
        ],
        0.006,
        STEEL,
      ),
      tube(
        [
          [0.05, 0.228, 0.02],
          [0.05, 0.336, -0.52],
        ],
        0.006,
        STEEL,
      ),
      paint(
        new THREE.TorusGeometry(0.42, 0.016, 4, 20, 2.1)
          .scale(1, 1, 1)
          .rotateZ(1.0)
          .rotateY(-Math.PI / 2)
          .translate(0, 0.37, -0.52),
        col,
      ), // mudguard
      ...(skin.plain ? [] : basket()),
    ],
    broom: [0.86, -0.62, -0.12],
    lamp: [0, 0.92, 0.5],
  },
];
function basket() {
  const g = [],
    z = 0.66,
    y = 0.98,
    W = '#a97a42';
  for (let k = 0; k < 6; k++) {
    const R = 0.125 + k * 0.009;
    g.push(
      paint(
        new THREE.TorusGeometry(R, 0.011, 5, 22)
          .rotateX(Math.PI / 2)
          .scale(1.25, 1, 0.85)
          .translate(0, y + k * 0.03, z),
        k % 2 ? W : '#8f6334',
      ),
    );
  }
  g.push(paint(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 18).scale(1.25, 1, 0.85).translate(0, y, z), '#6d4a26'));
  const r = rng(4);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      k = Math.sqrt(i / 11) * 0.11;
    g.push(
      ball(
        0.042,
        Math.sin(a) * k * 1.2,
        y + 0.15 + r() * 0.03,
        z + Math.cos(a) * k * 0.8,
        i % 4 === 3 ? '#4f7a3a' : ['#e98324', '#f09a30', '#dd7420'][i % 3],
      ),
    );
  }
  return g;
} // Jaffa oranges, of course

export class Riders {
  constructor(scene, w, low) {
    const { RIDERS, CAST, dressed } = skin.people,
      b = w.bike || [];
    this.P = [];
    let s = 0;
    for (let i = 0; i < b.length; i += 2) {
      const p = [b[i] / 10, b[i + 1] / 10, 0];
      if (i) s += Math.hypot(p[0] - this.P.at(-1)[0], p[1] - this.P.at(-1)[1]);
      p[2] = s;
      this.P.push(p);
    }
    this.L = s;
    this.a = [];
    if (s < 50) return;
    const m = std(
        { vertexColors: true, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide },
        { key: 'bike', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.16*uNight);' },
      ),
      fl = flame('#ffb14d', 2.2),
      fg = new THREE.SphereGeometry(0.026, 8, 6),
      cols = ['#7a2531', '#1d5a57', '#2b3b6e', '#3f2a56', '#8a5a1c', '#23482f'];
    if (skin.plain) {
      BR = '#50545a';
      LEA = '#17181a';
    } // an ordinary black city bicycle
    const K = KINDS.map((k) => ({
        f: wheel(k.f[2], k.f[3], '#b9b2a2'),
        b: wheel(k.b[2], k.b[3], '#b9b2a2'),
        c: crank(k.c[2], k.c[3]),
        w: broom(...k.broom),
      })),
      ok = RIDERS.filter((id) => lib.av[CAST[id].b]),
      n = low ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const kd = i % 3 === 0 && !skin.plain ? 0 : 1,
        k = KINDS[kd],
        g = K[kd],
        o = { k, g: new THREE.Group(), u: 0, d: i % 2 ? 1 : -1, v: 0, sp: 3.4 + ((i * 0.37) % 1) * 1.3, a: i, i };
      const add = (geo, y = 0, z = 0) => {
        const q = new THREE.Mesh(geo, m);
        q.position.set(0, y, z);
        q.castShadow = true;
        o.g.add(q);
        return q;
      };
      add(mergeGeometries(k.frame(cols[i % 6])));
      skin.plain || add(g.w);
      o.f = add(g.f, k.f[0], k.f[1]);
      o.b = add(g.b, k.b[0], k.b[1]);
      o.c = add(g.c, k.c[0], k.c[1]);
      const e = new THREE.Mesh(fg, fl);
      e.position.set(...k.lamp);
      skin.plain || o.g.add(e);
      o.p = dressed(scene, ok[i % ok.length]);
      if (o.p.comp) o.p.comp.visible = false;
      if (o.p.bow) o.p.bow.visible = false;
      o.p.after = null;
      scene.add(o.g);
      this.a.push(o);
    }
    this.first = true;
  }
  at(u) {
    const P = this.P;
    let a = 0,
      b = P.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      P[m][2] <= u ? (a = m) : (b = m);
    }
    const A = P[a],
      B = P[b],
      l = B[2] - A[2] || 1,
      k = (u - A[2]) / l;
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, (B[0] - A[0]) / l, (B[1] - A[1]) / l];
  }
  near(p) {
    let m = 1e9,
      u = 0;
    for (const q of this.P) {
      const d = (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2;
      if (d < m) {
        m = d;
        u = q[2];
      }
    }
    return [u, Math.sqrt(m)];
  }
  update(dt, pos) {
    if (!this.a.length) return;
    const [pu, pd] = this.near(pos),
      cl = (x, a, b) => Math.max(a, Math.min(b, x));
    for (const o of this.a) {
      if (this.first) {
        o.u = cl(pu + (o.i - this.a.length / 2) * 23 + 9, 1, this.L - 1);
        o.v = o.sp;
      } else if (Math.abs(o.u - pu) > 150 && this.L > 300) {
        const s = Math.random() < 0.5 ? -1 : 1,
          u = pu + s * (105 + Math.random() * 40);
        if (u > 2 && u < this.L - 2) {
          o.u = u;
          o.d = -s;
        }
      }
      const k = o.k,
        gap = (pu - o.u) * o.d,
        inWay = pd < 1.9 && pos.y < 2 && gap > 0 && gap < 7,
        q = this.a.some((e) => e !== o && e.d === o.d && (e.u - o.u) * o.d > 0 && (e.u - o.u) * o.d < 5);
      let want = inWay ? Math.max(0, (gap - 2.4) * 0.8) : q ? 2.2 : o.sp;
      o.v += (want - o.v) * Math.min(1, dt * 2.5);
      o.u += o.v * o.d * dt;
      if (o.u < 1 || o.u > this.L - 1) {
        o.u = cl(o.u, 1, this.L - 1);
        o.d *= -1;
      }
      const [x, z, tx, tz] = this.at(o.u),
        dx = tx * o.d,
        dz = tz * o.d,
        off = 0.62,
        X = x - dz * off,
        Z = z + dx * off,
        ry = Math.atan2(dx, dz),
        far = Math.hypot(X - pos.x, Z - pos.z),
        vis = far < 130;
      o.g.visible = o.p.m.visible = vis;
      if (!vis) continue;
      o.x = X;
      o.z = Z;
      const sway = Math.sin(U.uTime.value * 1.7 + o.i * 2) * 0.022;
      o.g.position.set(X, Y + 0.005, Z);
      o.g.rotation.set(0, ry, sway, 'YXZ');
      const roll = o.v * dt;
      o.f.rotation.x += roll / k.f[2];
      o.b.rotation.x += roll / k.b[2];
      o.a += roll / (k.name === 'high' ? k.f[2] : 0.62);
      o.c.rotation.x = o.a;
      const m = o.p.m;
      m.position.copy(o.g.position);
      m.rotation.set(0, ry, sway, 'YXZ');
      if (U.uDM) m.castShadow = false;
      else {
        m.castShadow = far < 22;
        if (o.sh !== m.castShadow) {
          o.sh = m.castShadow;
          o.g.traverse((q) => {
            if (q.isMesh) q.castShadow = o.sh;
          });
        }
      }
      o.lag = (o.lag || 0) + dt;
      if (far > 45 && (o.skip = ((o.skip || 0) + 1) % 2)) continue;
      o.p.pose(o.lag, 0, false, false);
      o.lag = 0;
      ride(o.p, k, o.a);
    }
    this.first = false;
  }
}
// hips on the saddle, feet on the pedals, both hands round the grips
const T = Array.from({ length: 8 }, () => new THREE.Vector3()),
  M = new THREE.Matrix4(),
  Q = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()],
  RZ = V(0, 0, 1),
  ix = {};
function ride(p, k, a) {
  if (!ix.Head) lib.bones.forEach((n, i) => (ix[n.slice(6)] = i));
  const rest = lib.av[p.name].rest,
    r0 = rest[0],
    B = (n) => p.b[ix[n]];
  p.b[0].position.set(r0[1], k.s[0], k.s[1]);
  p.s.visible = true;
  p.m.updateMatrixWorld(true);
  const mw = p.m.matrixWorld;
  p.m.getWorldQuaternion(Q[0]);
  for (const s of [1, -1]) {
    // left is +x
    const S = s > 0 ? 'L' : 'R',
      th = B(S + '_Thigh'),
      ca = B(S + '_Calf'),
      fo = B(S + '_Foot'),
      [A, D, F, E, X, Yy, Z, W] = T,
      cy = k.c[0] + s * Math.cos(a) * k.c[2],
      cz = k.c[1] + s * Math.sin(a) * k.c[2];
    A.copy(th.position).applyMatrix4(th.parent.matrixWorld);
    D.set(s * (k.c[3] * 0.6 + 0.055), cy + 0.105, cz - 0.085)
      .applyMatrix4(mw)
      .sub(A);
    const l1 = ca.position.length(),
      l2 = fo.position.length(),
      d = Math.min(D.length(), (l1 + l2) * 0.995);
    D.normalize();
    F.set(s * 0.12, 0.25, 1).applyQuaternion(Q[0]);
    F.addScaledVector(D, -F.dot(D)).normalize();
    const c = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    E.copy(D)
      .multiplyScalar(c)
      .addScaledVector(F, Math.sqrt(1 - c * c));
    W.copy(D).multiplyScalar(d).addScaledVector(E, -l1).normalize();
    const put = (o, x) => {
      X.copy(x).normalize();
      Yy.copy(F).addScaledVector(X, -F.dot(X)).normalize();
      Z.crossVectors(X, Yy);
      M.makeBasis(X, Yy, Z);
      Q[1].setFromRotationMatrix(M);
      o.parent.getWorldQuaternion(Q[2]);
      o.quaternion.copy(Q[2].invert().multiply(Q[1]));
      o.updateWorldMatrix(false, true);
    };
    const knee = E.clone(),
      shin = W.clone();
    put(th, knee);
    put(ca, shin); // the sole stays level: undo the lean of the shin
    const v = shin.applyQuaternion(Q[2].copy(Q[0]).invert()),
      lean = Math.atan2(v.z, -v.y),
      r = rest[ix[S + '_Foot']];
    fo.quaternion.set(r[4], r[5], r[6], r[7]).multiply(Q[1].setFromAxisAngle(RZ, -lean));
    p.reach(
      S,
      [s * k.h[0], k.h[1] + 0.03, k.h[2] - 0.09],
      [s * 0.6, -1, -0.35],
      k.name === 'high' ? [-s * 0.1, -0.25, 1] : [-s * 0.15, -0.2, 1],
      [0, -1, -0.15],
      1.05,
    );
  }
}
