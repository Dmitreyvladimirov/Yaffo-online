// The second city, above the first one: what stands on a Jaffa roof. Water tanks, sun boilers in copper, antennas, washing,
// pigeon houses, pots of herbs, a table with two chairs. Twelve of the roofs carry a beacon that waits for a flame.
// Where a thing stands is invented; the outlines and heights of the houses come from the municipal register.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, U } from './env.js';
import { inst, rng, tableGeo, upper } from './city.js';
import { flame } from './hero.js';

const P = (g, c, sway = 0) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count,
    o = new THREE.Color(c),
    C = new Float32Array(n * 3),
    S = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    C.set([o.r, o.g, o.b], i * 3);
    S[i] = sway;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('sw', new THREE.BufferAttribute(S, 1));
  g.deleteAttribute('uv');
  return g;
};
const J = (a) => mergeGeometries(a.flat()),
  box = (a, b, c, x, y, z) => new THREE.BoxGeometry(a, b, c).translate(x, y, z),
  cyl = (a, b, h, x, y, z, n = 12) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z),
  ball = (r, x, y, z, a = 1, b = 1, c = 1) => new THREE.SphereGeometry(r, 9, 7).scale(a, b, c).translate(x, y, z);
const rod = (a, b, r = 0.02, n = 5) => {
  const A = new THREE.Vector3(...a),
    D = new THREE.Vector3(...b).sub(A),
    g = new THREE.CylinderGeometry(r, r, D.length(), n);
  return g
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.clone().normalize()))
    .translate(A.x + D.x / 2, A.y + D.y / 2, A.z + D.z / 2);
};
const lathe = (p, n = 14) =>
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      n,
    ),
  COP = '#94562f',
  BR = '#d0a050',
  IRON = '#4a4744',
  WOOD = '#7a5030';
const hoop = (r, t, x, y, z) => new THREE.CylinderGeometry(r + t, r + t, t * 2.2, 18, 1, true).translate(x, y, z);

// [shape, radius it needs, solid radius for walking, height for the camera]
const SHAPES = {
  // collector tilted to the south, the drum lies above it
  boiler: [
    () => [
      P(box(1.05, 0.06, 1.9, 0, 0, 0).rotateX(0.7).translate(0, 0.85, 0.25), '#14202c'),
      P(box(1.13, 0.05, 1.98, 0, -0.035, 0).rotateX(0.7).translate(0, 0.85, 0.25), '#a9a49a'),
      ...[-0.35, 0, 0.35].map((x) =>
        P(box(0.02, 0.075, 1.88, x, 0, 0).rotateX(0.7).translate(0, 0.85, 0.25), '#8a6a3a'),
      ),
      P(
        cyl(0.3, 0.3, 1.15, 0, 0, 0, 18)
          .rotateZ(Math.PI / 2)
          .translate(0, 1.72, -0.62),
        COP,
      ),
      ...[-0.5, 0, 0.5].map((x) =>
        P(
          cyl(0.318, 0.318, 0.05, 0, 0, 0, 16)
            .rotateZ(Math.PI / 2)
            .translate(x, 1.72, -0.62),
          BR,
        ),
      ),
      ...[-1, 1].map((s) =>
        P(
          new THREE.ConeGeometry(0.3, 0.1, 16, 1, true).rotateZ((-s * Math.PI) / 2).translate(s * 0.62, 1.72, -0.62),
          COP,
        ),
      ),
      ...[-1, 1].flatMap((s) => [
        P(rod([s * 0.45, 0, -0.62], [s * 0.45, 1.45, -0.62], 0.022), IRON),
        P(rod([s * 0.45, 0, -0.62], [s * 0.45, 0.25, 0.98], 0.018), IRON),
        P(rod([s * 0.45, 0, 0.95], [s * 0.45, 0.25, 0.98], 0.02), IRON),
      ]),
      P(rod([0.5, 1.6, -0.4], [0.5, 1.35, -0.35], 0.02), BR),
      P(cyl(0.05, 0.035, 0.22, 0.3, 2.12, -0.62, 8), BR),
      P(cyl(0.07, 0.05, 0.05, 0.3, 2.24, -0.62, 8), BR),
    ],
    1.35,
    0.75,
    1.9,
  ],
  tank: [
    () => [
      P(cyl(0.55, 0.55, 1.15, 0, 1.12, 0, 20), '#e8e3d6'),
      P(
        lathe(
          [
            [0.56, 1.68],
            [0.5, 1.78],
            [0.2, 1.86],
            [0.14, 1.94],
            [0, 1.94],
          ],
          20,
        ),
        '#d8d2c2',
      ),
      ...[0.7, 1.12, 1.55].map((y) => P(hoop(0.555, 0.022, 0, y, 0), BR)),
      ...[0, 1, 2, 3].map((i) =>
        P(box(0.08, 0.55, 0.08, Math.cos(i * 1.571 + 0.785) * 0.45, 0.27, Math.sin(i * 1.571 + 0.785) * 0.45), IRON),
      ),
      P(box(1.05, 0.05, 1.05, 0, 0.52, 0), IRON),
      P(rod([0.56, 0.7, 0], [0.8, 0.7, 0], 0.03), BR),
      P(rod([0.8, 0.7, 0], [0.8, 0, 0], 0.03), BR),
      P(new THREE.TorusGeometry(0.08, 0.014, 5, 12).translate(0.8, 0.5, 0.04), '#a8322a'),
    ],
    1,
    0.72,
    1.9,
  ],
  black: [
    () => [
      P(
        lathe(
          [
            [0, 0.1],
            [0.6, 0.1],
            [0.62, 0.2],
            [0.62, 0.5],
            [0.6, 0.55],
            [0.62, 0.6],
            [0.62, 0.95],
            [0.55, 1.15],
            [0.25, 1.25],
            [0.25, 1.33],
            [0, 1.33],
          ],
          22,
        ),
        '#22252a',
      ),
      P(hoop(0.63, 0.025, 0, 0.57, 0), COP),
      P(rod([0.6, 0.2, 0], [0.95, 0.2, 0], 0.025), COP),
      P(rod([0.95, 0.2, 0], [0.95, 0, 0], 0.025), COP),
      P(box(1.2, 0.1, 1.2, 0, 0.05, 0), '#8a8378'),
    ],
    1,
    0.75,
    1.4,
  ],
  mast: [
    () => [
      P(cyl(0.025, 0.035, 3.4, 0, 1.7, 0, 6), IRON),
      ...[2.5, 2.75, 3, 3.2].map((y, i) =>
        P(
          cyl(0.01, 0.01, 1.1 - i * 0.18, 0, 0, 0, 4)
            .rotateZ(Math.PI / 2)
            .translate(0, y, 0),
          '#8d8a84',
        ),
      ),
      P(
        cyl(0.01, 0.01, 0.9, 0, 0, 0, 4)
          .rotateX(Math.PI / 2)
          .translate(0, 2.85, 0),
        '#8d8a84',
      ),
      P(ball(0.05, 0, 3.45, 0), BR),
      P(box(0.5, 0.015, 0.02, 0, 3.6, 0), BR),
      P(new THREE.ConeGeometry(0.06, 0.16, 4).rotateZ(-Math.PI / 2).translate(0.32, 3.6, 0), BR),
      P(cyl(0.01, 0.01, 0.25, 0, 3.55, 0, 4), BR),
      ...[0, 2.1, 4.2].map((a) => P(rod([0, 2, 0], [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], 0.006, 3), '#77736c')),
    ],
    0.7,
    0.1,
    0,
  ],
  dish: [
    () => [
      P(cyl(0.03, 0.03, 0.8, 0, 0.4, 0, 6), IRON),
      P(
        lathe(
          [
            [0, 0],
            [0.2, 0.02],
            [0.36, 0.08],
            [0.48, 0.17],
            [0.47, 0.185],
            [0.35, 0.1],
            [0, 0.02],
          ],
          18,
        )
          .rotateX(0.95)
          .translate(0, 0.85, 0.05),
        '#d9d5cb',
      ),
      P(rod([0, 0.85, 0.05], [0, 1.12, 0.48], 0.012), IRON),
      P(ball(0.04, 0, 1.12, 0.48), COP),
    ],
    0.7,
    0.3,
    0,
  ],
  // the little house over the stairs
  hut: [
    () => [
      P(box(2.3, 2.25, 2.3, 0, 1.12, 0), '#e6dccb'),
      P(box(2.6, 0.16, 2.6, 0, 2.32, 0), '#cfc4b1'),
      P(box(0.95, 1.9, 0.06, 0, 0.95, 1.16), '#2f5f66'),
      P(box(1.1, 0.08, 0.1, 0, 1.94, 1.17), '#b9ab94'),
      ...[-1, 1].map((s) => P(box(0.08, 1.94, 0.1, s * 0.52, 0.97, 1.17), '#b9ab94')),
      P(ball(0.035, 0.36, 0.98, 1.21), BR),
      ...[0.25, 0.55, 0.85, 1.15, 1.45, 1.75, 2.05, 2.35].map((y) => P(box(0.42, 0.03, 0.03, 0, y, -1.24), IRON)),
      ...[-1, 1].map((s) => P(cyl(0.018, 0.018, 2.6, s * 0.21, 1.3, -1.24, 5), IRON)),
      P(box(0.02, 0.55, 0.55, 1.16, 1.45, 0), '#ffcf86'),
    ],
    1.85,
    1.4,
    2.4,
  ],
  line: [
    () => [
      ...[-1, 1].flatMap((s) => [
        P(cyl(0.03, 0.035, 2, s * 1.75, 1, 0, 6), WOOD),
        P(box(0.04, 0.04, 0.7, s * 1.75, 1.92, 0), WOOD),
      ]),
      ...[-0.3, 0.3].map((z) => P(rod([-1.75, 1.94, z], [1.75, 1.94, z], 0.006, 3), '#d8d4ca')),
      ...[
        [-1.25, 0.3, 0.62, 0.95, '#f1ece2'],
        [-0.5, 0.3, 0.7, 0.7, '#7fa3b8'],
        [0.25, 0.3, 0.5, 0.62, '#c9564a'],
        [1.05, 0.3, 0.85, 1.15, '#efe6d2'],
        [-1, -0.3, 0.8, 1.2, '#d9a441'],
        [0, -0.3, 0.9, 1.1, '#f1ece2'],
        [0.95, -0.3, 0.5, 0.7, '#5f7a56'],
      ].map(([x, z, w, h, c]) => P(new THREE.PlaneGeometry(w, h, 4, 5).translate(x, 1.94 - h / 2, z), c, 1)),
    ],
    2,
    0,
    0,
  ],
  loft: [
    () => [
      ...[-1, 1].flatMap((s) => [-1, 1].map((q) => P(box(0.07, 0.75, 0.07, s * 0.75, 0.37, q * 0.4), WOOD))),
      P(box(1.7, 0.9, 1, 0, 1.2, 0), '#8d5c36'),
      ...[-1, 1].map((s) =>
        P(
          box(1.95, 0.05, 0.82, 0, 0, 0)
            .rotateX(s * 0.62)
            .translate(0, 1.88, s * 0.31),
          '#2f6f72',
        ),
      ),
      P(box(1.66, 0.4, 0.05, 0, 1.8, 0.2).scale(1, 1, 0.5), '#8d5c36'),
      ...[-0.55, 0, 0.55].flatMap((x) =>
        [1.02, 1.4].flatMap((y) => [
          P(new THREE.CircleGeometry(0.12, 12).translate(x, y, 0.506), '#1a110b'),
          P(new THREE.TorusGeometry(0.125, 0.016, 5, 14).translate(x, y, 0.507), BR),
        ]),
      ),
      ...[0.84, 1.22].map((y) => P(box(1.7, 0.035, 0.22, 0, y, 0.6), '#a87446')),
      ...[
        [-0.6, 1.24],
        [0.2, 0.86],
        [0.62, 1.24],
        [-0.1, 2.12],
      ].flatMap(([x, y], i) => {
        const z = i === 3 ? 0 : 0.6;
        return [
          P(ball(0.085, x, y + 0.1, z, 1, 0.85, 1.35), i % 2 ? '#c9ccd2' : '#f4f0e6'),
          P(ball(0.05, x, y + 0.2, z + 0.08), i % 2 ? '#8f98a8' : '#f4f0e6'),
          P(new THREE.ConeGeometry(0.014, 0.05, 4).rotateX(Math.PI / 2).translate(x, y + 0.2, z + 0.145), '#d98a3a'),
        ];
      }),
    ],
    1.5,
    0.95,
    2,
  ],
  herbs: [
    () =>
      [
        [-0.55, 0, 0.26],
        [0, 0.08, 0.32],
        [0.6, -0.04, 0.24],
      ].flatMap(([x, z, r], i) => [
        P(
          lathe(
            [
              [0, 0],
              [r * 0.7, 0],
              [r, r * 1.25],
              [r * 1.08, r * 1.25],
              [r * 1.08, r * 1.45],
              [r * 0.9, r * 1.45],
              [r * 0.85, r * 1.3],
              [0, r * 1.3],
            ],
            14,
          ).translate(x, 0, z),
          ['#b8603a', '#2f6f72', '#c98a4a'][i],
        ),
        ...Array.from({ length: 15 }, (_, k) => {
          const a = k * 2.4,
            q = Math.sqrt((k + 0.5) / 15) * r * 1.1;
          return P(
            new THREE.OctahedronGeometry(0.075 + r * 0.17, 0)
              .scale(1, 1.3 + (k % 3) * 0.3, 0.55)
              .rotateY(a)
              .translate(x + Math.cos(a) * q, r * 1.6 + (1 - q / r) * r * 1.1 + 0.05 * (k % 4), z + Math.sin(a) * q),
            [
              ['#4f7a45', '#3d6a3e', '#6b8f4e'],
              ['#3f6d52', '#54805c', '#2f5a48'],
              ['#5b8048', '#d9508a', '#e86aa0'],
            ][i][k % 3],
            0.25,
          );
        }),
      ]),
    1,
    0.5,
    0,
  ],
  crates: [
    () =>
      [
        [-0.35, 0, 0],
        [0.35, 0, 0.1],
        [0, 0.36, 0.05],
      ].flatMap(([x, y, z], i) => [
        P(box(0.6, 0.03, 0.42, x, y + 0.03, z), WOOD),
        ...[-1, 1].flatMap((s) => [
          P(box(0.6, 0.3, 0.025, x, y + 0.17, z + s * 0.2), '#a9774a'),
          P(box(0.025, 0.3, 0.42, x + s * 0.29, y + 0.17, z), '#a9774a'),
        ]),
        ...(i === 2
          ? Array.from({ length: 8 }, (_, k) =>
              P(ball(0.075, x + ((k % 4) - 1.5) * 0.13, y + 0.3, z + (k < 4 ? -0.09 : 0.09)), '#ff8416'),
            )
          : []),
      ]),
    0.8,
    0.55,
    0,
  ],
};
const P0 = (g, c) => P(g, c),
  inside = (r, x, z) => {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    return c;
  };
const edge = (r, x, z) => {
  let d = 1e9;
  for (let i = 0; i < r.length; i += 2) {
    const k = (i + 2) % r.length,
      X = r[k] - r[i],
      Z = r[k + 1] - r[i + 1],
      t = Math.max(0, Math.min(1, ((x - r[i]) * X + (z - r[i + 1]) * Z) / (X * X + Z * Z || 1)));
    d = Math.min(d, Math.hypot(r[i] + X * t - x, r[i + 1] + Z * t - z));
  }
  return d;
};

export const CATS = [
  ['Halva', 'Халва'],
  ['Tahini', 'Тхина'],
  ['Shakshuka', 'Шакшука'],
  ['Bamba', 'Бамба'],
  ['Zaatar', 'Заатар'],
  ['Jachnun', 'Джахнун'],
  ['Baklava', 'Баклава'],
  ['Labneh', 'Лабне'],
  ['Kubbeh', 'Куббе'],
  ['Falafel', 'Фалафель'],
  ['Pilpel', 'Пильпель'],
  ['Malabi', 'Малаби'],
  ['Knafeh', 'Кнафе'],
  ['Sumac', 'Сумак'],
  ['Olive', 'Маслинка'],
  ['Bourekas', 'Бурекас'],
];

export class Roofs {
  constructor(scene, G, B, skip, dist, low, fx) {
    this.G = G;
    this.fx = fx;
    this.low = low;
    this.spots = [];
    this.beacons = [];
    const R = rng(4127),
      put = Object.fromEntries(Object.keys(SHAPES).map((k) => [k, []])),
      tables = [];
    this.cir = new Map();
    this.birds = null;
    const H = B.filter((b) => b[6]?.length > 5 && !skip(b[0]))
      .map((b) => {
        const r = b[6].map((v) => v / 10),
          n = r.length;
        let a = 0,
          L = 0,
          ry = 0,
          x0 = 1e9,
          x1 = -1e9,
          z0 = 1e9,
          z1 = -1e9;
        for (let i = 0; i < n; i += 2) {
          const k = (i + 2) % n,
            l = Math.hypot(r[k] - r[i], r[k + 1] - r[i + 1]);
          a += r[i] * r[k + 1] - r[k] * r[i + 1];
          if (l > L) {
            L = l;
            ry = Math.atan2(r[k + 1] - r[i + 1], -(r[k] - r[i]));
          }
          x0 = Math.min(x0, r[i]);
          x1 = Math.max(x1, r[i]);
          z0 = Math.min(z0, r[i + 1]);
          z1 = Math.max(z1, r[i + 1]);
        }
        return {
          id: b[0],
          r,
          a: Math.abs(a) / 2,
          y: b[4] / 10 - 0.9,
          ry: ry + Math.PI / 2,
          x0,
          x1,
          z0,
          z1,
          d: dist((x0 + x1) / 2, (z0 + z1) / 2),
          got: [],
        };
      })
      .filter((h) => h.y > 2.6 && h.a > 32 && h.d < 260);
    for (const h of H) h.in = h.x0 > G.x0 + 5 && h.x1 < G.x1 - 5 && h.z0 > G.z0 + 5 && h.z1 < G.z1 - 5; // only where the player can go
    // a free place on the roof, far enough from the rim and from everything that is there already
    const free = (h, need, tries = 14) => {
      for (let i = 0; i < tries; i++) {
        const x = h.x0 + R() * (h.x1 - h.x0),
          z = h.z0 + R() * (h.z1 - h.z0);
        if (
          !inside(h.r, x, z) ||
          edge(h.r, x, z) < need + 0.25 ||
          h.got.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + need + 0.3)
        )
          continue;
        const g = G.roof(x, z);
        if (!g || g.id !== h.id) continue;
        h.got.push([x, z, need]);
        return [x, z];
      }
      return null;
    };
    const add = (h, k, ry, col) => {
      const [, need, solid, top] = SHAPES[k],
        q = free(h, need);
      if (!q) return null;
      put[k].push([q[0], h.y, q[1], ry, 1, 1, 1, col]);
      if (solid) this.solid(q[0], q[1], solid, h.y);
      if (top) G.block(q[0], q[1], 0, solid * 0.8, 0, h.y, h.y + top);
      return q;
    };
    // beacons: high roofs along the boulevard, spread as far from each other as they can be
    const C = H.filter((h) => h.in && h.a > 90 && h.d < 95 && h.y > 6 && h.y < 24).sort((a, b) => b.y - a.y),
      chosen = [];
    const want = 12;
    while (chosen.length < want && C.length) {
      let best = null,
        bd = 0;
      for (const h of C) {
        if (chosen.includes(h)) continue;
        const x = (h.x0 + h.x1) / 2,
          z = (h.z0 + h.z1) / 2,
          d = chosen.length
            ? Math.min(...chosen.map((c) => Math.hypot(c.cx - x, c.cz - z)))
            : Math.max(1, 500 - Math.hypot(x - 100, z + 380));
        if (d * (0.8 + Math.min(12, h.y) / 60) > bd) {
          bd = d * (0.8 + Math.min(12, h.y) / 60);
          best = h;
          h.cx = x;
          h.cz = z;
        }
      }
      if (!best) break;
      const q = free(best, 1.3, 90);
      if (!q) {
        C.splice(C.indexOf(best), 1);
        continue;
      }
      chosen.push(best);
      this.solid(q[0], q[1], 0.55, best.y);
      this.beacons.push({ k: 'beacon', x: q[0], y: best.y, z: q[1], n: chosen.length, lit: false, t: 0, r: 2.1 });
    }
    const lofts = [],
      cats = [];
    for (const h of H.sort((a, b) => a.d - b.d)) {
      if (h.in && h.d < 150 && h.a > 60 && lofts.every((l) => Math.hypot(l.x - h.x0, l.z - h.z0) > 48)) {
        const ry = h.ry,
          q = add(h, 'loft', ry);
        if (q) {
          const l = { k: 'loft', x: q[0], y: h.y, z: q[1], r: 2.4 };
          lofts.push(l);
          this.spots.push(l);
        }
      }
      if (h.a > 70 && R() < 0.5) add(h, 'hut', h.ry, ['#ffffff', '#f3e2cc', '#e2e6e4', '#f0d2bd'][(R() * 4) | 0]);
      if (h.in && h.d < 130 && h.a > 45 && tables.every((t) => Math.hypot(t[0] - h.x0, t[2] - h.z0) > 34)) {
        const q = free(h, 1.25);
        if (q) {
          tables.push([q[0], h.y + 0.02, q[1], R() * 3, 1, 1, 1]);
          this.solid(q[0], q[1], 0.42, h.y);
        }
      }
      if (h.in && h.d < 130 && cats.length < 16 && cats.every((c) => Math.hypot(c.x - h.x0, c.z - h.z0) > 62)) {
        const q = free(h, 0.4);
        if (q) {
          const c = {
            k: 'cat',
            x: q[0],
            y: h.y,
            z: q[1],
            ry: R() * 6.283,
            r: 1.35,
            name: CATS[cats.length % CATS.length],
            c: cats.length % 5,
          };
          cats.push(c);
          this.spots.push(c);
        }
      }
      const n = Math.min(low ? 4 : 11, (1 + h.a / 36) | 0);
      for (let i = 0; i < n; i++) {
        const u = R();
        if (u < 0.4) add(h, 'boiler', (R() - 0.5) * 0.25, ['#ffffff', '#ffe2c8', '#dfe8ea'][(R() * 3) | 0]);
        else if (u < 0.53) add(h, R() < 0.6 ? 'tank' : 'black', R() * 6);
        else if (u < 0.64) add(h, 'mast', R() * 3);
        else if (u < 0.72) add(h, 'dish', -0.8 + R() * 0.4);
        else if (u < 0.82) add(h, 'line', h.ry + (R() < 0.5 ? 0 : Math.PI / 2));
        else if (u < 0.94) add(h, 'herbs', R() * 6);
        else add(h, 'crates', R() * 6);
      }
    }
    this.cats = cats;
    this.tables = tables;
    G.tables.push(...tables);
    this.spots.push(...this.beacons);
    const m = std(
      { vertexColors: true, roughness: 0.72, side: THREE.DoubleSide },
      {
        key: 'roofs',
        vHead: 'attribute float sw;',
        vPos: 'if(sw>0.){ vec2 rp=instanceMatrix[3].xz; float sa=sin(uTime*1.6+rp.x+position.x*2.1)*.5+sin(uTime*2.7+rp.y+position.x*3.7)*.3; float sk=sw>.5?max(0.,1.94-position.y):.12; transformed.z+=sa*.16*sk*sw; transformed.x+=sa*.04*sk*sw; }',
        emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.055;',
      },
    );
    this.count = {};
    for (const k in SHAPES) {
      this.count[k] = put[k].length;
      upper(
        inst(
          scene,
          J(SHAPES[k][0]()),
          m,
          put[k],
          ['hut', 'tank', 'black', 'loft'].includes(k),
          { hut: 300, tank: 170, boiler: 120, loft: 170, herbs: 60, crates: 60 }[k] || (low ? 70 : 95),
          false,
          90,
        ),
      );
    }
    upper(inst(scene, P0(tableGeo(), '#f2e6dc'), m, tables, false, 70, false, 60));
    // beacon: a brass bowl on three legs, a ladder of bands, a flame when it is lit
    const bowl = J([
      P(
        lathe(
          [
            [0, 0.95],
            [0.18, 0.95],
            [0.42, 1.1],
            [0.55, 1.34],
            [0.58, 1.36],
            [0.58, 1.41],
            [0.52, 1.41],
            [0.4, 1.2],
            [0, 1.08],
          ],
          24,
        ),
        COP,
      ),
      P(hoop(0.565, 0.03, 0, 1.385, 0), BR),
      P(
        lathe(
          [
            [0, 0],
            [0.5, 0],
            [0.5, 0.1],
            [0.38, 0.14],
            [0.12, 0.2],
            [0.09, 0.5],
            [0.13, 0.55],
            [0.09, 0.6],
            [0.08, 0.95],
            [0, 0.95],
          ],
          18,
        ),
        '#8b8478',
      ),
      ...[0, 1, 2].flatMap((i) => {
        const a = i * 2.094;
        return [
          P(
            rod([Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62], [Math.cos(a) * 0.5, 1.24, Math.sin(a) * 0.5], 0.025, 6),
            BR,
          ),
          P(ball(0.05, Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62), BR),
        ];
      }),
      ...Array.from({ length: 7 }, (_, i) =>
        P(
          cyl(0.05, 0.05, 0.7, 0, 0, 0, 6)
            .rotateZ(1.35)
            .rotateY(i * 0.9)
            .translate(0, 1.32 + (i % 3) * 0.05, 0),
          '#5a3a22',
        ),
      ),
    ]);
    const bm = std(
        { vertexColors: true, roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide },
        { key: 'beacon', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+uNight*.12);' },
      ),
      fl = flameGeo(),
      fm = flameMat(),
      beam = patch(
        new THREE.MeshBasicMaterial({
          color: '#ffb45a',
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
        {
          key: 'bbeam',
          vHead: 'varying float vY; varying vec3 vNw;',
          vMain: 'vY=uv.y; vNw=normal;',
          fHead: 'varying float vY; varying vec3 vNw;',
          color:
            'float bf=abs(dot(normalize(vNw.xz),normalize(vFogW.xz))); diffuseColor.a*=(1.-vY)*(1.-vY)*smoothstep(0.,.03,vY)*bf*bf*bf*.4;',
        },
      );
    beam.defines = { USE_UV: '' };
    for (const b of this.beacons) {
      const g = (b.g = new THREE.Group()),
        q = new THREE.Mesh(bowl, bm);
      q.castShadow = true;
      b.f = new THREE.Mesh(fl, fm);
      b.f.position.y = 1.3;
      b.f.visible = false;
      b.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.5, 42, 16, 1, true).translate(0, 22.4, 0), beam);
      b.beam.visible = false;
      g.add(q, b.f, b.beam);
      g.position.set(b.x, b.y, b.z);
      scene.add(g);
    }
    this.flock(scene, low ? 14 : 26);
    this.sky(scene, low ? 90 : 220);
  }
  solid(x, z, r, y) {
    const k = Math.floor(x / 8) * 4096 + Math.floor(z / 8),
      v = { x, z, r, y };
    this.cir.has(k) ? this.cir.get(k).push(v) : this.cir.set(k, [v]);
  }
  collide(p, r) {
    if (p.y < 2) return;
    const I = Math.floor(p.x / 8),
      J = Math.floor(p.z / 8);
    for (let i = I - 1; i <= I + 1; i++)
      for (let j = J - 1; j <= J + 1; j++)
        for (const c of this.cir.get(i * 4096 + j) || []) {
          if (Math.abs(p.y - c.y) > 1.2) continue;
          const x = p.x - c.x,
            z = p.z - c.z,
            d = Math.hypot(x, z),
            R = r + c.r;
          if (d < R && d > 1e-4) {
            p.x = c.x + (x / d) * R;
            p.z = c.z + (z / d) * R;
          }
        }
  }
  // pigeons: a body, a tail and two wings that beat in the shader
  flock(scene, n) {
    const W = P(new THREE.PlaneGeometry(0.3, 0.16, 2, 1).rotateX(-Math.PI / 2).translate(0.17, 0.02, 0), '#f7f3ea', 1),
      X = P(new THREE.PlaneGeometry(0.3, 0.16, 2, 1).rotateX(-Math.PI / 2).translate(-0.17, 0.02, 0), '#f7f3ea', 1),
      g = J([
        P(ball(0.06, 0, 0, 0, 1, 0.85, 2.1), '#f7f3ea'),
        P(ball(0.036, 0, 0.035, 0.13), '#e8e6e4'),
        P(box(0.09, 0.01, 0.12, 0, 0, -0.16), '#d8d6d2'),
        W,
        X,
      ]);
    const m = std(
      { vertexColors: true, roughness: 0.8, side: THREE.DoubleSide },
      {
        key: 'pigeon',
        vHead: 'attribute float sw;',
        vPos: 'if(sw>.5){ float ph=instanceMatrix[3].x*.7+float(gl_InstanceID)*1.7, a=sin(uTime*21.+ph)*.95+.15, s=sign(position.x), w=abs(position.x); transformed.y=.02+sin(a)*w; transformed.x=s*cos(a)*w; }',
        emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+.3*uNight);',
      },
    );
    const o = (this.bm = new THREE.InstancedMesh(g, m, n));
    o.frustumCulled = false;
    o.visible = false;
    scene.add(o);
    this.fly = null;
    this.O = new THREE.Object3D();
    this.O.rotation.order = 'YXZ';
    this.B = Array.from({ length: n }, (_, i) => ({
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      a: i * 2.39996,
      r: 1.6 + (i % 7) * 0.45,
      h: (i % 5) * 0.35,
      s: 1 + (i % 4) * 0.13,
    }));
  }
  free(l, pos) {
    this.fly = { t: 0, c: new THREE.Vector3(l.x, l.y + 2, l.z), to: this.next(pos), home: l };
    this.B.forEach((b, i) => {
      b.p.set(l.x + Math.cos(b.a) * 0.6, l.y + 1.1 + (i % 4) * 0.2, l.z + Math.sin(b.a) * 0.6);
      b.v.set(Math.cos(b.a) * 4, 3 + (i % 5), Math.sin(b.a) * 4);
    });
    this.bm.visible = true;
    return this.fly.to;
  }
  next(p) {
    let b = null,
      d = 1e9;
    for (const q of this.beacons) {
      const e = Math.hypot(q.x - p.x, q.z - p.z);
      if (!q.lit && e < d) {
        d = e;
        b = q;
      }
    }
    return b;
  }
  light(b, lamps) {
    if (b.lit) return 0;
    b.lit = true;
    b.t = 0;
    b.f.visible = b.beam.visible = true;
    const p = new THREE.Vector3(b.x, b.y + 1.6, b.z);
    this.fx.burst(p, 90, 6, ['#ffb14d', '#ffe2a6', '#ff7a3a'], 1.6, 0.2, 1);
    this.fx.ring(p, 0.6, 60, 12, '#ffb14d', 1.6);
    return lamps.wave(b, 75, 30);
  }
  get lit() {
    return this.beacons.filter((b) => b.lit).length;
  }
  // when all twelve burn: paper lanterns rise from the whole boulevard
  sky(scene, n) {
    const g = J([
        P(
          lathe(
            [
              [0.2, 0],
              [0.27, 0.2],
              [0.3, 0.45],
              [0.24, 0.66],
              [0.1, 0.74],
              [0, 0.75],
            ],
            10,
          ),
          '#ffffff',
        ),
      ]),
      R = rng(9),
      L = this.beacons.length ? this.beacons : [{ x: 0, y: 8, z: 0 }],
      a = new Float32Array(n * 4);
    this.uSky = { value: -1 };
    const m = patch(
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false }),
      {
        key: 'skylan',
        uniforms: { uSky: this.uSky },
        vHead: 'attribute vec4 sk; uniform float uSky; varying float vA; varying float vH;',
        vPos: 'float st=max(0.,uSky-sk.w); vA=smoothstep(0.,2.,st)*(1.-smoothstep(120.,170.,st)); vH=position.y; transformed*=2.4*min(1.,st*.6); transformed+=vec3(sk.x+sin(st*.23+sk.w)*3.+st*.35,sk.y+st*(.75+.05*fract(sk.w*7.)),sk.z+cos(st*.19+sk.w*2.)*3.);',
        fHead: 'varying float vA; varying float vH;',
        color:
          'if(vA<.01) discard; diffuseColor.rgb=mix(vec3(3.2,1.7,.55),vec3(1.5,.42,.1),smoothstep(0.,.75,vH)); diffuseColor.a=vA*.92;',
      },
    );
    for (let i = 0; i < n; i++) {
      const b = L[i % L.length],
        u = R() * 6.283,
        d = R() * 45;
      a.set([b.x + Math.cos(u) * d, b.y - 1 + R() * 4, b.z + Math.sin(u) * d, R() * 22], i * 4);
    }
    g.setAttribute('sk', new THREE.InstancedBufferAttribute(a, 4));
    const o = (this.sm = new THREE.InstancedMesh(g, m, n)),
      I = new THREE.Matrix4();
    for (let i = 0; i < n; i++) o.setMatrixAt(i, I);
    o.frustumCulled = false;
    o.visible = false;
    scene.add(o);
  }
  party() {
    this.sm.visible = true;
    this.uSky.value = 0;
  }
  near(p) {
    let b = null,
      d = 1e9;
    for (const s of this.spots) {
      if (
        Math.abs(p.y - s.y) > 1 ||
        (s.k === 'beacon' && s.lit) ||
        (s.k === 'loft' && this.fly && this.fly.t < 12) ||
        (s.k === 'cat' && s.pet > 0)
      )
        continue;
      const e = Math.hypot(p.x - s.x, p.z - s.z);
      if (e < s.r && e < d) {
        d = e;
        b = s;
      }
    }
    return b;
  }
  update(dt, p) {
    let glow = null,
      gd = 60;
    for (const b of this.beacons)
      if (b.lit) {
        b.t += dt;
        const k = Math.min(1, b.t * 1.5),
          t = U.uTime.value + b.n * 3;
        b.f.scale.set(
          k * (1 + 0.06 * Math.sin(t * 7)),
          k * (1 + 0.12 * Math.sin(t * 9.3) * Math.sin(t * 5.1)),
          k * (1 + 0.06 * Math.cos(t * 6.1)),
        );
        const d = Math.hypot(b.x - p.x, b.z - p.z);
        if (d < gd) {
          gd = d;
          glow = b;
        }
        if (d < 70 && Math.random() < dt * 9)
          this.fx.one(
            b.x + (Math.random() - 0.5) * 0.5,
            b.y + 1.9,
            b.z + (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.8,
            1.6 + Math.random() * 1.6,
            (Math.random() - 0.5) * 0.8,
            1.8,
            0.1,
            '#ffb14d',
            -0.2,
          );
      }
    {
      const c = U.uMC.value[1];
      if (glow && c.r === 0) {
        U.uMP.value[1].set(glow.x, glow.y + 2.1, glow.z, 24);
        const k = Math.min(1, glow.t) * (0.92 + 0.08 * Math.sin(U.uTime.value * 11));
        c.setRGB(3.2 * k, 1.7 * k, 0.62 * k);
      }
    }
    for (const c of this.cats) if (c.pet > 0) c.pet -= dt;
    if (this.sm.visible) {
      this.uSky.value += dt;
      if (this.uSky.value > 195) this.sm.visible = false;
    }
    const F = this.fly;
    if (!F) return;
    F.t += dt;
    // first around the player, then ahead of them towards the next dark beacon; they wait when the player falls behind
    if (F.to?.lit) F.to = this.next(p);
    const to = F.to,
      D = to ? Math.hypot(to.x - p.x, to.z - p.z) : 0,
      C = (this.tmp ||= new THREE.Vector3());
    if (F.t < 4 || !to) C.set(p.x, p.y + 4.2, p.z);
    else {
      const a = Math.min(D, 17);
      C.set(p.x + ((to.x - p.x) / (D || 1)) * a, 0, p.z + ((to.z - p.z) / (D || 1)) * a);
      C.y = D < 20 ? to.y + 3.4 : Math.max(p.y + 4.5, to.y * Math.min(1, 40 / D) + 4);
    }
    F.c.lerp(C, 1 - Math.exp(-dt * 1.5));
    const end = F.t > (to ? 75 : 16),
      gone = F.t - (to ? 75 : 16);
    if (end) {
      F.c.y += dt * 9;
      if (gone > 7) {
        this.fly = null;
        this.bm.visible = false;
        return;
      }
    }
    const O = this.O;
    this.B.forEach((b, i) => {
      b.a += dt * 1.35 * b.s;
      const x = F.c.x + Math.cos(b.a) * b.r,
        y = F.c.y + b.h + Math.sin(b.a * 2.3 + i) * 0.4,
        z = F.c.z + Math.sin(b.a) * b.r,
        k = 5;
      b.v.x += ((x - b.p.x) * k - b.v.x * 2.6) * dt;
      b.v.y += ((y - b.p.y) * k - b.v.y * 2.6) * dt;
      b.v.z += ((z - b.p.z) * k - b.v.z * 2.6) * dt;
      const s = b.v.length();
      if (s > 17) b.v.multiplyScalar(17 / s);
      b.p.addScaledVector(b.v, dt);
      O.position.copy(b.p);
      O.rotation.set(-Math.max(-0.6, Math.min(0.6, b.v.y * 0.1)), Math.atan2(b.v.x, b.v.z), -0.25);
      O.scale.setScalar(1.35 * (end ? Math.max(0.01, 1 - gone / 7) : 1));
      O.updateMatrix();
      this.bm.setMatrixAt(i, O.matrix);
    });
    this.bm.instanceMatrix.needsUpdate = true;
  }
}
const flameGeo = () => {
  const g = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256,
      r = i ? 0.2 : 0,
      s = i ? 0.7 : 1.15;
    g.push(
      new THREE.LatheGeometry(
        [
          [0, 0],
          [0.2, 0.1],
          [0.26, 0.28],
          [0.2, 0.55],
          [0.1, 0.85],
          [0.03, 1.08],
          [0, 1.15],
        ].map((q) => new THREE.Vector2(q[0] * s, q[1] * s)),
        12,
      ).translate(Math.cos(a) * r, 0, Math.sin(a) * r),
    );
  }
  return mergeGeometries(g);
};
const flameMat = () =>
  patch(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), {
    key: 'bfire',
    vHead: 'varying float vF;',
    vPos: 'vF=position.y; float fk=position.y*position.y; transformed.x+=sin(uTime*7.+position.y*5.)*.1*fk; transformed.z+=cos(uTime*6.1+position.y*4.3)*.1*fk;',
    fHead: 'varying float vF;',
    color:
      'diffuseColor.rgb=mix(vec3(1.9,1.1,.35),vec3(1.1,.18,.03),smoothstep(.1,1.2,vF)); diffuseColor.a*=1.-smoothstep(.75,1.3,vF);',
  });
export { flame };
