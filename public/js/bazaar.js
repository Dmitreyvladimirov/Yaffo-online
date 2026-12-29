// What stands on the pavements of the flea market: tables of old brass and china, rugs, painted chests, clothes, crates, mirrors, cafe
// tables, stone cubes along the kerb and strings of bulbs over the street. Kinds and places follow street panoramas of 2023 and
// photographs of 2019; every single thing is invented and carries no brand. Shared by both looks.
import { tiers } from './detail.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex } from './env.js';
import { KERB } from './city.js';

let S = 11;
const R = () => (S = (S * 16807) % 2147483647) / 2147483647,
  pick = (a) => a[(R() * a.length) | 0],
  N = 4,
  V = (x, y, z) => new THREE.Vector3(x, y, z);
const HU = [
    '#a8342e',
    '#d8a52c',
    '#33658f',
    '#417a48',
    '#c8662f',
    '#b0567e',
    '#e9e4d6',
    '#57477c',
    '#2f8480',
    '#1f2a44',
  ],
  BRASS = ['#b98a3a', '#a97a34', '#c79c4c'],
  WD = ['#6b4227', '#7e5232', '#54321e', '#8f6238'],
  PAINT = ['#e8e4d8', '#7fb0b8', '#d9b43a', '#c25a48', '#8aa870', '#4d7f95', '#e6d2c0'];
// a part: colour and, for pictures, a cell of the sheet (cell 0 is white)
const P = (g, c = '#fff', cell = 0) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count,
    o = new THREE.Color(c),
    C = new Float32Array(n * 3),
    uv = g.attributes.uv,
    T = new Float32Array(n * 2),
    a = cell % N,
    b = (cell / N) | 0;
  for (let i = 0; i < n; i++) {
    C.set([o.r, o.g, o.b], i * 3);
    T.set(
      cell ? [(a + 0.01 + 0.98 * uv.getX(i)) / N, 1 - (b + 0.01 + 0.98 * (1 - uv.getY(i))) / N] : [0.12, 0.88],
      i * 2,
    );
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  return g;
};
const box = (x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) =>
  P(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), c);
const cyl = (x, y, z, r, h, c, r2 = r, n = 10) =>
    P(new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), c),
  ball = (x, y, z, r, c, k = [1, 1, 1], n = 8) =>
    P(new THREE.SphereGeometry(r, n, 6).scale(...k).translate(x, y, z), c);
const lathe = (p, x, y, z, c, n = 12) =>
    P(
      new THREE.LatheGeometry(
        p.map((q) => new THREE.Vector2(...q)),
        n,
      ).translate(x, y, z),
      c,
    ),
  pic = (cell, x, y, z, w, h, rx = 0, ry = 0, rz = 0) =>
    P(new THREE.PlaneGeometry(w, h).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z), '#fff', cell);
const bar = (a, b, r, c, n = 5) => {
  const A = V(...a),
    B = V(...b),
    d = B.clone().sub(A);
  return P(
    new THREE.CylinderGeometry(r, r, d.length(), n, 1, true).applyMatrix4(
      new THREE.Matrix4().compose(
        A.add(B).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
        V(1, 1, 1),
      ),
    ),
    c,
  );
};
const move = (l, x, y, z, ry = 0) => {
  for (const g of l) g.rotateY(ry).translate(x, y, z);
  return l;
};

// cells: 1-3 rugs, 4 clock, 5 radio, 6 books, 7 record, 8-9 paintings, 10 socks, 11 patterned cloth, 12 newspapers, 13 mirror
const sheet = () =>
  canvasTex(1024, 1024, (g) => {
    const c = (n, f) => {
        g.save();
        g.translate((n % N) * 256, ((n / N) | 0) * 256);
        g.beginPath();
        g.rect(0, 0, 256, 256);
        g.clip();
        f();
        g.restore();
      },
      F = (col, ...r) => {
        g.fillStyle = col;
        g.fillRect(...r);
      },
      dia = (x, y, w, h, col) => {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(x, y - h);
        g.lineTo(x + w, y);
        g.lineTo(x, y + h);
        g.lineTo(x - w, y);
        g.fill();
      };
    c(0, () => F('#fff', 0, 0, 256, 256));
    [
      ['#7d1f22', '#1f2c4c', '#d9b77a', '#a8452f'],
      ['#23375a', '#8a2a26', '#dcc9a0', '#5b7f86'],
      ['#a5563a', '#3a2a24', '#e2cfa6', '#2f5a55'],
    ].forEach(([a, b, l, m], i) =>
      c(i + 1, () => {
        F(b, 0, 0, 256, 256);
        F(l, 10, 10, 236, 236);
        F(a, 14, 14, 228, 228);
        for (let k = 0; k < 14; k++)
          for (const [x, y] of [
            [23 + k * 16, 26],
            [23 + k * 16, 230],
            [26, 23 + k * 16],
            [230, 23 + k * 16],
          ])
            dia(x, y, 6, 7, k % 2 ? l : m);
        F(l, 38, 38, 180, 180);
        F(b, 42, 42, 172, 172);
        if (i < 2) {
          dia(128, 128, 78, 82, l);
          dia(128, 128, 72, 76, a);
          dia(128, 128, 46, 50, l);
          dia(128, 128, 40, 44, m);
          dia(128, 128, 18, 20, l);
          for (const [x, y] of [
            [62, 62],
            [194, 62],
            [62, 194],
            [194, 194],
          ]) {
            dia(x, y, 18, 18, l);
            dia(x, y, 12, 12, a);
          }
        } else
          for (let y = 0; y < 5; y++)
            for (let x = 0; x < 5; x++) {
              dia(62 + x * 33, 62 + y * 33, 14, 14, (x + y) % 2 ? l : a);
              dia(62 + x * 33, 62 + y * 33, 7, 7, m);
            }
        for (let k = 0; k < 900; k++)
          F(`rgba(${k % 2 ? '255,240,210' : '20,12,8'},.10)`, R() * 256, R() * 256, 1 + R() * 9, 1);
      }),
    );
    c(4, () => {
      F('#f3ecd8', 0, 0, 256, 256);
      g.translate(128, 128);
      g.strokeStyle = '#4a3418';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(0, 0, 108, 0, 7);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        g.rotate(Math.PI / 6);
        F('#2a2018', -5, -102, 10, 24);
      }
      g.lineCap = 'round';
      g.strokeStyle = '#1c1612';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-48, -34);
      g.moveTo(0, 0);
      g.lineTo(26, -84);
      g.stroke();
    });
    c(5, () => {
      F('#6b3f22', 0, 0, 256, 256);
      F('#c9b184', 20, 30, 150, 190);
      for (let i = 0; i < 24; i++) F('#8d744a', 20, 30 + i * 8, 150, 3);
      F('#efe3b8', 182, 40, 56, 90);
      for (let i = 0; i < 7; i++) F('#7b3a22', 188, 48 + i * 12, 44, 2);
      for (const y of [158, 200]) {
        g.fillStyle = '#e8d9b0';
        g.beginPath();
        g.arc(210, y, 16, 0, 7);
        g.fill();
      }
    });
    c(6, () => {
      F('#3a2a1e', 0, 0, 256, 256);
      for (let r = 0; r < 3; r++)
        for (let x = 4; x < 250;) {
          const w = 9 + R() * 16,
            h = 58 + R() * 20;
          F(pick(HU), x, r * 85 + 82 - h, w, h);
          F('rgba(240,220,170,.8)', x + 2, r * 85 + 96 - h, w - 4, 3);
          x += w + 1;
        }
    });
    c(7, () => {
      F('#d9c7a4', 0, 0, 256, 256);
      g.translate(128, 128);
      g.fillStyle = '#141414';
      g.beginPath();
      g.arc(0, 0, 120, 0, 7);
      g.fill();
      g.strokeStyle = '#333';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.arc(0, 0, 48 + i * 8, 0, 7);
        g.stroke();
      }
      g.fillStyle = '#b5372c';
      g.beginPath();
      g.arc(0, 0, 38, 0, 7);
      g.fill();
    });
    c(8, () => {
      F('#9fc4d6', 0, 0, 256, 130);
      F('#2f7a94', 0, 130, 256, 60);
      F('#d8b581', 0, 176, 256, 80);
      for (let i = 0; i < 7; i++) F(i % 2 ? '#e0c69a' : '#c79c70', 120 + i * 20, 70 + ((i * 37) % 40), 24, 110);
      g.fillStyle = '#f4efe2';
      g.beginPath();
      g.moveTo(60, 60);
      g.lineTo(96, 140);
      g.lineTo(60, 140);
      g.fill();
      F('#6b3f22', 40, 140, 62, 9);
    });
    c(9, () => {
      F('#51402c', 0, 0, 256, 256);
      F('#79603e', 0, 170, 256, 86);
      g.fillStyle = '#3f6f86';
      g.fillRect(98, 120, 60, 72);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = pick(['#d9593f', '#e9b73d', '#f0e6d2', '#c23c62', '#56743d']);
        g.beginPath();
        g.arc(128 + (R() - 0.5) * 120, 84 + (R() - 0.5) * 90, 13 + R() * 8, 0, 7);
        g.fill();
      }
    });
    c(10, () => {
      F('#e8e6e0', 0, 0, 256, 256);
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 8; x++) {
          F(pick(HU), x * 32 + 5, y * 51 + 6, 22, 40);
          F('#fff', x * 32 + 5, y * 51 + 20, 22, 7);
        }
    });
    c(11, () => {
      F('#8e2f3a', 0, 0, 256, 256);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          g.fillStyle = (x + y) % 2 ? '#e5c06a' : '#efe3cf';
          g.beginPath();
          g.arc(16 + x * 32, 16 + y * 32, 7, 0, 7);
          g.fill();
          g.strokeStyle = '#d99a5a';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(16 + x * 32, 16 + y * 32, 12, 0, 7);
          g.stroke();
        }
    });
    c(12, () => {
      F('#e6dfcc', 0, 0, 256, 256);
      F('#2b2722', 20, 18, 216, 28);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 20; i++) F('#8b8374', 20 + k * 74, 58 + i * 9, 62 - R() * 16, 4);
      F('#77705f', 94, 58, 136, 70);
    });
    c(13, () => {
      const q = g.createLinearGradient(0, 0, 256, 256);
      q.addColorStop(0, '#dfeaf0');
      q.addColorStop(0.45, '#9fb8c6');
      q.addColorStop(0.5, '#e9f1f4');
      q.addColorStop(1, '#7d919c');
      g.fillStyle = q;
      g.fillRect(0, 0, 256, 256);
    });
  });

// small things for a table, each about a hand high
const bits = [
  () =>
    lathe(
      [
        [0, 0],
        [0.07, 0],
        [0.11, 0.06],
        [0.1, 0.13],
        [0.04, 0.19],
        [0.035, 0.26],
        [0.06, 0.3],
        [0, 0.3],
      ],
      0,
      0,
      0,
      pick(BRASS),
    ),
  () =>
    lathe(
      [
        [0, 0],
        [0.05, 0],
        [0.08, 0.1],
        [0.03, 0.2],
        [0.05, 0.26],
        [0.045, 0.26],
      ],
      0,
      0,
      0,
      pick(['#2f5f8f', '#e8e2d2', '#9c3b34', '#3f7a68']),
    ),
  () => [box(0, 0.13, 0, 0.36, 0.26, 0.16, '#5d3820'), pic(5, 0, 0.13, 0.081, 0.34, 0.24)],
  () => [
    cyl(0, 0, 0, 0.1, 0.03, pick(BRASS)),
    cyl(0, 0.03, 0, 0.012, 0.24, pick(BRASS)),
    P(
      new THREE.CylinderGeometry(0.05, 0.13, 0.15, 12, 1, true).translate(0, 0.33, 0),
      pick(['#e6d6ae', '#a8433a', '#4f7a68']),
    ),
  ],
  () => [
    P(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 16).rotateX(1.57).translate(0, 0.12, 0), pick(BRASS)),
    P(new THREE.CircleGeometry(0.088, 16).translate(0, 0.12, 0.037), '#fff', 4),
  ],
  () => [
    cyl(0, 0, 0, 0.09, 0.03, '#e8e2d2', 0.1),
    cyl(0, 0.03, 0, 0.05, 0.06, '#e8e2d2', 0.06),
    cyl(0.17, 0, 0.04, 0.05, 0.07, '#cfdbe2', 0.06),
  ],
  () => Array.from({ length: 5 }, (_, i) => box(0, 0.02 + i * 0.035, 0, 0.2, 0.032, 0.15, pick(HU), R() * 0.4)),
  () => [box(0, 0.08, 0, 0.26, 0.16, 0.18, pick(WD)), box(0, 0.165, 0, 0.27, 0.015, 0.19, pick(BRASS))],
  () => [
    cyl(0, 0, 0, 0.12, 0.03, '#23211f'),
    P(new THREE.TorusGeometry(0.1, 0.016, 6, 16).translate(0, 0.16, 0), pick(BRASS)),
    cyl(0, 0.02, 0, 0.012, 0.1, pick(BRASS)),
  ],
  () => [
    P(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6).rotateZ(1.4).translate(0, 0.03, 0), '#c9c4b8'),
    P(new THREE.TorusGeometry(0.06, 0.02, 6, 12).rotateX(1.57).translate(0.14, 0.02, 0.05), pick(HU)),
  ],
  () => [
    box(0, 0.11, 0, 0.3, 0.2, 0.1, '#23211f'),
    P(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 14).rotateX(1.57).translate(0, 0.11, 0.08), '#3a3a3c'),
    box(0.08, 0.23, 0, 0.08, 0.03, 0.06, '#c4c4c0'),
  ],
];
const strew = (w, d, y, n) =>
  Array.from({ length: n }, (_, i) =>
    move(
      [bits[(R() * bits.length) | 0]()].flat(),
      (((i % Math.ceil(n / 2)) + 0.5) / Math.ceil(n / 2)) * w - w / 2 + (R() - 0.5) * 0.06,
      y,
      (i < n / 2 ? -0.24 : 0.22) * d + (R() - 0.5) * 0.05,
      (R() - 0.5) * 1.1,
    ),
  ).flat();
const legs = (w, d, h, c, t = 0.05) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => box(a * (w / 2 - t), h / 2, b * (d / 2 - t), t, h, t, c)));
const T = {
  table(w = 2, cloth) {
    const c = cloth || pick(['#a3252c', '#e9e5da', '#e9e5da', '#33526b']),
      d = 0.85,
      o = [box(0, 0.74, 0, w, 0.04, d, c)];
    o.push(
      box(0, 0.5, d / 2, w, 0.5, 0.015, c),
      box(-w / 2, 0.56, 0, 0.015, 0.36, d, c),
      box(w / 2, 0.56, 0, 0.015, 0.36, d, c),
    );
    for (let i = 0; i < w / 0.25; i++)
      o.push(
        box(-w / 2 + 0.12 + i * 0.25, 0.47, d / 2 + 0.012, 0.05, 0.5, 0.02, new THREE.Color(c).multiplyScalar(0.82)),
      );
    return [...o, ...legs(w, d, 0.72, '#6d6a64', 0.04), ...strew(w - 0.2, d, 0.76, Math.round(w * 7))];
  },
  low() {
    return [box(0, 0.4, 0, 1.3, 0.05, 0.7, pick(WD)), ...legs(1.2, 0.6, 0.4, WD[0]), ...strew(1.2, 0.7, 0.43, 8)];
  },
  chest() {
    const c = pick(PAINT),
      w = 0.8 + R() * 0.3,
      h = 0.8 + R() * 0.25,
      o = [
        box(0, h / 2 + 0.08, 0, w, h, 0.45, c),
        box(0, h + 0.1, 0, w + 0.08, 0.05, 0.5, c),
        ...legs(w, 0.42, 0.1, c),
      ];
    for (let i = 0; i < 3; i++) {
      o.push(
        box(0, 0.08 + (h * (i + 0.5)) / 3, 0.23, w - 0.08, h / 3 - 0.05, 0.02, new THREE.Color(c).multiplyScalar(0.9)),
      );
      for (const s of [-1, 1]) o.push(ball(s * w * 0.24, 0.08 + (h * (i + 0.5)) / 3, 0.25, 0.022, BRASS[0]));
    }
    return [...o, ...strew(w, 0.4, h + 0.125, 3)];
  },
  desk() {
    const c = pick(PAINT),
      o = [
        box(0, 0.74, 0, 1.1, 0.05, 0.5, c),
        box(0, 0.64, 0, 1, 0.16, 0.44, c),
        box(0, 0.64, 0.225, 0.4, 0.1, 0.02, '#b9b09a'),
      ];
    for (const a of [-1, 1])
      for (const b of [-1, 1]) o.push(bar([a * 0.5, 0.6, b * 0.2], [a * 0.54, 0, b * 0.23], 0.024, c));
    return o;
  },
  chair(c) {
    c ||= pick([...PAINT, ...WD, ...WD]);
    const o = [box(0, 0.45, 0, 0.42, 0.04, 0.42, c)];
    for (const a of [-1, 1]) {
      o.push(
        bar([a * 0.18, 0.45, 0.18], [a * 0.2, 0, 0.2], 0.018, c),
        bar([a * 0.18, 0, -0.2], [a * 0.19, 0.95, -0.24], 0.019, c),
      );
    }
    for (const y of [0.62, 0.76, 0.92]) o.push(box(0, y, -0.225, 0.36, 0.05, 0.02, c));
    return o;
  },
  armchair() {
    const c = pick(['#5d6e4e', '#8f3a38', '#c9b48a', '#3f5d6d', '#b9863f']),
      w = pick(WD),
      o = [
        box(0, 0.38, 0.02, 0.62, 0.16, 0.56, c),
        box(0, 0.74, -0.27, 0.62, 0.62, 0.12, c, 0, -0.15),
        box(0, 1.07, -0.33, 0.66, 0.06, 0.1, w),
      ];
    for (const a of [-1, 1]) {
      o.push(box(a * 0.34, 0.6, 0, 0.07, 0.05, 0.56, w), box(a * 0.34, 0.44, 0.26, 0.05, 0.32, 0.05, w));
      for (const b of [-1, 1]) o.push(bar([a * 0.28, 0.32, b * 0.24], [a * 0.3, 0, b * 0.27], 0.025, w));
    }
    return o;
  },
  rugs() {
    const o = [];
    for (let i = 0; i < 5; i++) {
      const r = 0.1 + R() * 0.05,
        h = 1.5 + R() * 0.5,
        x = (i - 2) * 0.26,
        c = pick(['#7d1f22', '#23375a', '#a5563a', '#c9a86a', '#5b2f3a']);
      o.push(
        P(new THREE.CylinderGeometry(r, r, h, 12).rotateX(-0.16).translate(x, h / 2, -0.12 - R() * 0.06), c),
        P(
          new THREE.TorusGeometry(r * 0.55, r * 0.16, 5, 14).rotateX(1.41).translate(x, h * 0.994, -0.12 - h * 0.08),
          '#e2cfa6',
        ),
      );
    }
    o.push(
      P(
        new THREE.PlaneGeometry(1.3, 2, 1, 1).rotateX(-1.5708).translate(0.1, 0.012, 1.15),
        '#fff',
        1 + ((R() * 3) | 0),
      ),
    );
    return o;
  },
  rugline() {
    const o = [bar([-1.4, 2.1, 0], [1.4, 2.1, 0], 0.025, '#4a4a48')];
    for (const s of [-1, 1])
      o.push(
        bar([s * 1.4, 0, 0], [s * 1.4, 2.15, 0], 0.03, '#4a4a48'),
        bar([s * 1.4, 0.05, -0.35], [s * 1.4, 0.05, 0.35], 0.03, '#4a4a48'),
      );
    [-0.92, 0, 0.92].forEach((x, i) => {
      for (const z of [-0.035, 0.035])
        o.push(
          P(
            new THREE.PlaneGeometry(0.86, 1.5 + (i % 2) * 0.25)
              .rotateY(z < 0 ? Math.PI : 0)
              .translate(x, 1.33 - (i % 2) * 0.12, z),
            '#fff',
            1 + ((i + ((R() * 3) | 0)) % 3),
          ),
        );
    });
    return o;
  },
  rack() {
    const o = [bar([-0.75, 1.6, 0], [0.75, 1.6, 0], 0.016, '#c4c5c3')];
    for (const s of [-1, 1])
      o.push(
        bar([s * 0.75, 0, 0], [s * 0.75, 1.6, 0], 0.016, '#c4c5c3'),
        bar([s * 0.75, 0.03, -0.25], [s * 0.75, 0.03, 0.25], 0.016, '#c4c5c3'),
      );
    for (let i = 0; i < 15; i++) {
      const h = 0.65 + R() * 0.4,
        c = pick([...HU, '#23222a', '#c9b48a', '#e9e4d6']);
      o.push(
        P(
          new THREE.CylinderGeometry(0.035, 0.1, h, 6, 1).scale(0.5, 1, 2).translate(-0.68 + i * 0.097, 1.5 - h / 2, 0),
          c,
        ),
      );
    }
    return o;
  },
  mannequin() {
    const c = pick(['#c2333c', '#2d3a5a', '#d7a94a', '#8a8d92', '#3d6b58', '#e4d9c4']),
      o = [cyl(0, 0, 0, 0.16, 0.02, '#2a2a2a'), cyl(0, 0, 0, 0.015, 0.75, '#2a2a2a')];
    o.push(
      lathe(
        [
          [0.34, 0.42],
          [0.27, 0.62],
          [0.19, 0.88],
          [0.13, 1.02],
          [0.16, 1.2],
          [0.2, 1.36],
          [0.13, 1.44],
          [0.05, 1.48],
          [0.045, 1.56],
          [0, 1.57],
        ],
        0,
        0,
        0,
        c,
        14,
      ).scale(1, 1, 0.72),
    );
    return o;
  },
  crates() {
    const C = ['#e3bf2a', '#c5312c', '#2b62a8', '#2f8f55'],
      o = [],
      crate = (x, y, z, c, ry) =>
        move(
          [
            box(0, 0.02, 0, 0.52, 0.03, 0.36, c),
            ...[-1, 1].flatMap((s) =>
              [0.07, 0.17, 0.27].flatMap((h) => [
                box(0, h, s * 0.175, 0.52, 0.075, 0.012, c),
                box(s * 0.255, h, 0, 0.012, 0.075, 0.36, c),
              ]),
            ),
            ...Array.from({ length: 9 }, (_, i) =>
              box(((i % 5) - 2) * 0.1, 0.24 + R() * 0.08, i < 5 ? -0.07 : 0.08, 0.09, 0.16, 0.13, pick(HU), R()),
            ),
          ],
          x,
          y,
          z,
          ry,
        );
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 2 - (i === 2); k++)
        for (let y = 0; y < 2 - k; y++)
          o.push(...crate(-0.58 + i * 0.58, y * 0.34, k * 0.42 - 0.15, C[(i * 2 + k + y * 3) % 4], (R() - 0.5) * 0.1));
    return o;
  },
  socks() {
    const o = [];
    for (const [x, z, ry] of [
      [-0.55, 0, 0.12],
      [0.55, 0, -0.12],
    ])
      o.push(
        ...move(
          [
            bar([-0.5, 0, 0], [-0.5, 1.75, 0], 0.015, '#9a9c9a'),
            bar([0.5, 0, 0], [0.5, 1.75, 0], 0.015, '#9a9c9a'),
            box(0, 1.1, -0.01, 1, 1.3, 0.015, '#d9d9d4'),
            pic(10, 0, 1.42, 0.012, 0.96, 0.62),
            pic(10, 0, 0.8, 0.012, 0.96, 0.62),
          ],
          x,
          0,
          z,
          ry,
        ),
      );
    return o;
  },
  books() {
    const o = [];
    for (let i = 0; i < 3; i++)
      o.push(
        box(-0.5 + i * 0.5, 0.2, 0, 0.46, 0.4, 0.34, pick(WD)),
        pic(6, -0.5 + i * 0.5, 0.405, 0.02, 0.42, 0.3, -1.35),
        pic(6, -0.5 + i * 0.5, 0.21, 0.172, 0.42, 0.32),
      );
    return o;
  },
  records() {
    const o = [box(0, 0.25, 0, 0.8, 0.5, 0.4, WD[1])];
    for (let i = 0; i < 16; i++) o.push(box(-0.35 + i * 0.047, 0.47, 0.0, 0.012, 0.3, 0.31, pick(HU), 0, 0, 0.12));
    o.push(pic(7, 0.1, 0.3, 0.205, 0.34, 0.34));
    return o;
  },
  mirror() {
    const h = 1.3 + R() * 0.4,
      w = 0.75,
      o = [
        box(0, h / 2, 0, w, h, 0.05, pick(BRASS), 0, -0.18),
        P(
          new THREE.PlaneGeometry(w - 0.14, h - 0.16)
            .translate(0, 0, 0.03)
            .rotateX(-0.18)
            .translate(0, h / 2, 0),
          '#fff',
          13,
        ),
      ];
    for (let i = 0; i < 7; i++)
      o.push(ball((i - 3) * 0.08, h + 0.02 + 0.1 * Math.cos((i - 3) * 0.45), -h * 0.09, 0.05, BRASS[0]));
    return o;
  },
  pictures() {
    return [8, 9, 8].flatMap((c, i) => {
      const w = 0.55 + R() * 0.25,
        h = 0.45 + R() * 0.2,
        x = (i - 1) * 0.75;
      return [
        box(x, h / 2 + 0.02, i * 0.04, w + 0.1, h + 0.1, 0.035, pick([...BRASS, ...WD]), 0, -0.2),
        P(
          new THREE.PlaneGeometry(w, h)
            .translate(0, 0, 0.02)
            .rotateX(-0.2)
            .translate(x, h / 2 + 0.02, i * 0.04),
          '#fff',
          c,
        ),
      ];
    });
  },
  gramophone() {
    const o = move(
      [
        box(0, 0.1, 0, 0.42, 0.2, 0.42, WD[0]),
        P(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 18).translate(0, 0.21, 0), '#161616'),
        bar([-0.12, 0.2, -0.14], [-0.12, 0.5, -0.2], 0.014, BRASS[0]),
        P(new THREE.CylinderGeometry(0.03, 0.3, 0.42, 16, 1, true).rotateX(-2).translate(-0.12, 0.68, 0), BRASS[2]),
      ],
      0,
      0.5,
      0,
    );
    return [box(0, 0.25, 0, 0.6, 0.5, 0.5, WD[2]), ...o];
  },
  cases() {
    return [
      ['#7a4a2a', 0.7, 0.22],
      ['#33475a', 0.62, 0.2],
      ['#a3372f', 0.5, 0.17],
    ].reduce(
      ([o, y], [c, w, h]) => {
        const ry = (R() - 0.5) * 0.3;
        o.push(
          ...move(
            [
              box(0, h / 2, 0, w, h - 0.01, 0.44, c),
              ...[-0.3, 0.3].map((k) => box(k * w, h / 2, 0, 0.035, h + 0.004, 0.446, '#2a1d14')),
              box(0, h * 0.6, 0.235, 0.12, 0.03, 0.03, '#2a1d14'),
            ],
            0,
            y,
            0,
            ry,
          ),
        );
        return [o, y + h];
      },
      [[], 0],
    )[0];
  },
  bicycle() {
    const c = '#7f2f2a',
      o = [];
    for (const x of [-0.52, 0.52]) {
      o.push(P(new THREE.TorusGeometry(0.33, 0.017, 6, 24).translate(x, 0.34, 0), '#1d1d1d'));
      for (let i = 0; i < 6; i++)
        o.push(
          bar(
            [x, 0.34, 0],
            [x + Math.cos(i * 1.047) * 0.32, 0.34 + Math.sin(i * 1.047) * 0.32, 0],
            0.003,
            '#b9b9b5',
            3,
          ),
        );
    }
    for (const [a, b] of [
      [
        [-0.52, 0.34, 0],
        [-0.05, 0.34, 0],
      ],
      [
        [-0.05, 0.34, 0],
        [-0.18, 0.85, 0],
      ],
      [
        [-0.05, 0.34, 0],
        [0.38, 0.78, 0],
      ],
      [
        [-0.16, 0.76, 0],
        [0.36, 0.8, 0],
      ],
      [
        [-0.52, 0.34, 0],
        [-0.16, 0.76, 0],
      ],
      [
        [0.52, 0.34, 0],
        [0.36, 0.92, 0],
      ],
      [
        [0.36, 0.94, -0.24],
        [0.36, 0.94, 0.24],
      ],
    ])
      o.push(bar(a, b, 0.015, c));
    o.push(ball(-0.19, 0.9, 0, 0.1, '#5a3a22', [1.3, 0.4, 0.7]));
    for (const g of o) g.rotateX(-0.12);
    return o;
  },
  cafe(n = 3) {
    seat = [];
    const o = [
      cyl(0, 0, 0, 0.2, 0.03, '#26272a'),
      cyl(0, 0.03, 0, 0.025, 0.69, '#26272a'),
      cyl(0, 0.72, 0, 0.34, 0.025, '#2f3033', 0.34, 18),
    ];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + R() * 0.5,
        c = [];
      seat.push([Math.sin(a) * 0.62, Math.cos(a) * 0.62, a + Math.PI]);
      c.push(box(0, 0.45, 0, 0.38, 0.025, 0.38, '#2d2e31'));
      for (const s of [-1, 1])
        c.push(
          bar([s * 0.17, 0, 0.18], [s * 0.17, 0.86, -0.2], 0.012, '#26272a'),
          bar([s * 0.17, 0, -0.18], [s * 0.17, 0.45, 0.16], 0.012, '#26272a'),
        );
      for (const y of [0.68, 0.8]) c.push(box(0, y, -0.17 - (y - 0.68) * 0.2, 0.36, 0.06, 0.012, '#2d2e31'));
      o.push(...move(c, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, a + Math.PI));
    }
    o.push(cyl(0.08, 0.745, 0.05, 0.035, 0.06, '#f1ede2', 0.042), cyl(-0.1, 0.745, -0.06, 0.03, 0.1, '#cfe0e4'));
    return o;
  },
  parasol() {
    return [
      box(0, 0.04, 0, 0.5, 0.08, 0.5, '#8d8b84'),
      cyl(0, 0, 0, 0.025, 2.5, '#d9d6cd'),
      lathe(
        [
          [0.03, 1.05],
          [0.13, 1.2],
          [0.1, 1.9],
          [0.05, 2.45],
          [0, 2.55],
        ],
        0,
        0,
        0,
        '#ebe4d2',
        9,
      ),
    ];
  },
  gazebo() {
    const o = [];
    for (const a of [-1, 1])
      for (const b of [-1, 1]) o.push(bar([a * 1.4, 0, b * 1.4], [a * 1.4, 2.2, b * 1.4], 0.025, '#dfe0de'));
    o.push(P(new THREE.ConeGeometry(2.08, 0.85, 4, 1, true).rotateY(Math.PI / 4).translate(0, 2.62, 0), '#f3f1ea'));
    for (const [x, z, r] of [
      [0, 1.46, 0],
      [0, -1.46, 0],
      [1.46, 0, 1.5708],
      [-1.46, 0, 1.5708],
    ])
      o.push(box(x, 2.1, z, 2.95, 0.24, 0.02, '#f3f1ea', r));
    return o;
  },
  pot() {
    const c = pick(['#e4e0d6', '#b5653f', '#4c5054']),
      o = [
        lathe(
          [
            [0, 0],
            [0.17, 0],
            [0.25, 0.45],
            [0.22, 0.45],
            [0.2, 0.4],
            [0, 0.4],
          ],
          0,
          0,
          0,
          c,
        ),
      ];
    for (let i = 0; i < 26; i++) {
      const a = R() * 6.283,
        r = R() * 0.36,
        y = 0.55 + R() * 0.75;
      o.push(
        P(
          new THREE.OctahedronGeometry(0.13 + R() * 0.08)
            .scale(1.1, 0.55, 0.8)
            .rotateZ(R() - 0.5)
            .rotateY(a)
            .translate(Math.cos(a) * r, y, Math.sin(a) * r),
          pick(['#4c6e3a', '#5f8244', '#3c5a2f', '#7a9550']),
        ),
      );
    }
    return o;
  },
  cube() {
    return [
      P(new THREE.BoxGeometry(0.42, 0.5, 0.42, 2, 2, 2).translate(0, 0.25, 0), pick(['#cdb990', '#c2ad84', '#d6c49e'])),
    ];
  },
  chandelier() {
    const b = BRASS[0],
      o = [bar([0, 0, 0], [0, 0.7, 0], 0.008, '#3a3027'), ball(0, 0, 0, 0.07, b)];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047,
        x = Math.cos(a) * 0.3,
        z = Math.sin(a) * 0.3;
      o.push(
        bar([0, 0, 0], [x, 0.06, z], 0.01, b),
        cyl(x, 0.06, z, 0.02, 0.08, '#efe6cf'),
        ball(x, -0.05, z, 0.02, '#dfe9ee'),
      );
    }
    return o;
  },
  sofa() {
    const c = pick(['#a04a3e', '#5c6f58', '#c2a878']),
      w = WD[0],
      o = [
        box(0, 0.4, 0, 1.6, 0.18, 0.6, c),
        box(0, 0.75, -0.3, 1.6, 0.55, 0.12, c, 0, -0.12),
        box(0, 1.05, -0.35, 1.7, 0.07, 0.09, w),
      ];
    for (const a of [-1, 1])
      o.push(
        box(a * 0.85, 0.52, 0, 0.09, 0.4, 0.62, w),
        bar([a * 0.8, 0.3, 0.26], [a * 0.82, 0, 0.28], 0.03, w),
        bar([a * 0.8, 0.3, -0.26], [a * 0.82, 0, -0.28], 0.03, w),
      );
    return o;
  },
};
let seat = []; // chairs of the cafe table made last
// where a seller and a buyer stand at each kind of stall: x along it, z to the street
const SELL = {
  table: [
    [0.2, -0.72, 0, 'serve', 0.76],
    [0.3, 1, Math.PI, 'browse', 0.8],
  ],
  rack: [
    [1.15, 0.1, -0.4, 'phone'],
    [-0.2, 0.75, Math.PI, 'browse', 1.1],
  ],
  rugs: [[1.05, 0.3, -0.3, 'talk']],
  crates: [
    [1.3, 0, -0.3, 'phone'],
    [0.2, 1.15, Math.PI, 'browse', 0.75],
  ],
  socks: [[-0.4, 0.8, Math.PI, 'browse', 1.1]],
  books: [[0, 0.75, Math.PI, 'browse', 0.6]],
  records: [[0, 0.85, Math.PI, 'browse', 0.7]],
  pictures: [
    [1.5, 0.5, -1.2, 'talk'],
    [2.5, 0.5, 1.6, 'talk'],
  ],
  sofa: [[1.45, 0.1, -0.4, 'phone']],
  chest: [[0.1, 0.95, Math.PI, 'browse', 0.95]],
};
// the two sides of the street: a line along the house fronts, s metres from its north-west end, d metres out from the wall
const NE = { a: [-174.5, -264.2], b: [-158, -243.4] },
  SW = { a: [-191.5, -264.3], b: [-170.6, -234.4] },
  HOTEL = { a: [-153.3, -236.4], b: [-143.4, -223.4] },
  SW2 = { a: [-163.1, -227.7], b: [-136.6, -189.7] },
  NW = { a: [-186.8, -273.9], b: [-174.8, -264.6] },
  PINK = { a: [-138.7, -210], b: [-121, -186] };
const OLEI = { a: [-179.8, -224], b: [-197.5, -205] },
  OLEI2 = { a: [-168.8, -223.4], b: [-184, -209.4] };
// kind, s, d, turn; a second number is the radius of the body in the way (0: walk through)
const SET = [
  [
    NE,
    1,
    [
      ['table', 1.2, 1.4],
      ['sofa', 3.6, 0.75],
      ['chandelier', 2.4, 1, 0, 2.05],
      ['gramophone', 4.4, 1.7, 0.3],
      ['mirror', 0.5, 0.5],
      ['chair', 2.9, 2, 0.5],
      ['books', 1.4, 2.6, 0.1],
      ['mannequin', 5.6, 0.6],
      ['pot', 7.6, 0.7],
      ['pot', 4.9, 0.6],
      ['socks', 11.9, 0.7, 0.1],
      ['rack', 12.9, 1.5, 0.3],
      ['crates', 19.7, 1.1],
      ['crates', 21.2, 1.3, -0.1],
      ['cafe', 23.6, 2.1],
      ['cafe', 25.6, 2.2],
      ['pot', 26.2, 0.6],
    ],
  ],
  [
    NW,
    1,
    [
      ['rugs', 1.6, 0.7],
      ['rugline', 5, 1.2, 0.1],
      ['table', 8.6, 1.3],
      ['chair', 10.6, 1.3, -0.5],
      ['cases', 12, 0.8, 0.2],
      ['records', 13.6, 0.9],
    ],
  ],
  [
    SW,
    -1,
    [
      ['armchair', 5, 1, 0.2],
      ['armchair', 6.1, 1.1, -0.3],
      ['sofa', 8.1, 0.9],
      ['desk', 10.2, 1.1, 0.1],
      ['chair', 11.4, 1.3, 0.6],
      ['chair', 12, 1.4, -0.4],
      ['pictures', 13.2, 0.6],
      ['cases', 14.6, 0.8],
      ['mirror', 16.2, 0.55],
      ['table', 17.8, 1.4, 0, 0],
      ['armchair', 20.2, 0.9],
      ['gramophone', 21.5, 0.8],
      ['chandelier', 9, 0.9, 0, 2.1],
      ['chandelier', 18, 0.9, 0, 2.1],
      ['mannequin', 27.3, 0.7],
      ['mannequin', 28.3, 0.8],
      ['rack', 30, 0.8],
      ['mannequin', 32, 0.7],
      ['pot', 26, 0.6],
      ['pot', 35.6, 0.7],
      ['bicycle', 24.4, 0.7],
    ],
  ],
  [
    HOTEL,
    1,
    [
      ['cafe', 2.2, 1.6],
      ['cafe', 5, 1.7],
      ['cafe', 7.8, 1.6],
      ['cafe', 10.6, 1.7],
      ['parasol', 3.7, 2.4],
      ['parasol', 9.2, 2.4],
      ['pot', 0.7, 0.6],
      ['pot', 13.9, 0.6],
    ],
  ],
  [
    SW2,
    -1,
    [
      ['chest', 0.9, 0.75, 0.1],
      ['desk', 2.2, 1.5, 0.2],
      ['chair', 2.4, 2.4, 0.3],
      ['chest', 3.4, 0.8, -0.05],
      ['desk', 4, 1.9, -0.2],
      ['chair', 1.1, 2, -0.4],
      ['pot', 5.2, 0.6],
      ['pot', 9, 0.7],
      ['cafe', 10.6, 1.2],
      ['pot', 13.4, 0.6],
      ['mannequin', 16, 0.7],
      ['pot', 23.6, 0.6],
      ['cafe', 25.5, 1.3],
      ['cafe', 27.4, 1.3],
      ['pot', 31, 0.7],
      ['rack', 34.5, 1],
      ['armchair', 37, 0.9],
      ['pot', 41, 0.7],
    ],
  ],
  [
    PINK,
    1,
    [
      ['mannequin', 3, 0.7],
      ['rack', 5.2, 1],
      ['pot', 7.4, 0.6],
      ['table', 10, 1.3],
      ['chest', 12.4, 0.8],
      ['pictures', 14.6, 0.7],
      ['rugs', 17, 0.7],
      ['table', 20.6, 1.3],
      ['chair', 22.4, 1.1, 0.4],
      ['socks', 25, 1],
    ],
  ],
  [
    OLEI,
    1,
    [
      ['table', 1.8, 1.2],
      ['chest', 3.9, 0.7],
      ['books', 5.6, 0.8],
      ['rugline', 8.2, 1.2],
      ['sofa', 11, 0.8],
      ['table', 13.6, 1.2],
      ['cases', 15.6, 0.8],
      ['rugs', 17.6, 0.7],
      ['armchair', 20, 0.9, 0.2],
      ['records', 21.6, 0.9],
      ['table', 24, 1.2],
    ],
  ],
  [
    OLEI2,
    -1,
    [
      ['chest', 2.4, 0.7],
      ['chair', 3.6, 1.2, 0.5],
      ['pictures', 5.2, 0.7],
      ['table', 7.6, 1.2],
      ['mirror', 9.4, 0.5],
      ['armchair', 11, 0.9],
      ['rack', 13.2, 1],
      ['bicycle', 15.4, 0.8],
      ['table', 18, 1.2],
    ],
  ],
];
const WIDE = {
  table: 1,
  sofa: 0.8,
  rugline: 1.3,
  socks: 1,
  crates: 0.8,
  rack: 0.7,
  books: 0.7,
  pictures: 0.9,
  bicycle: 0.7,
  rugs: 0.6,
  desk: 0.5,
};
// a place on a stall that is kept free: the cat of the quests sits there
export const FREE = {};
export class Bazaar {
  constructor(scene, G, low) {
    this.people = [];
    const parts = new Map(),
      put = (l, x, z, ry, y = KERB) => {
        const k = `${Math.floor(x / 26)},${Math.floor(z / 26)}`;
        parts.has(k) || parts.set(k, []);
        parts.get(k).push(...move(l, x, y, z, ry));
      };
    for (const [L, side, list] of SET) {
      const dx = L.b[0] - L.a[0],
        dz = L.b[1] - L.a[1],
        l = Math.hypot(dx, dz),
        tx = dx / l,
        tz = dz / l,
        nx = -tz * side,
        nz = tx * side,
        face = Math.atan2(nx, nz);
      for (const [kind, s, d, turn = 0, y = 0] of list) {
        const x = L.a[0] + tx * s + nx * d,
          z = L.a[1] + tz * s + nz * d,
          ry = face + turn;
        if (G.at(x, z) === 2) {
          this.skipped = (this.skipped || 0) + 1;
          continue;
        }
        if (low && (kind === 'socks' ? 0 : R() < 0.3)) continue;
        put(T[kind](), x, z, ry, KERB + y);
        {
          const id = this.people.length + '' + kind,
            at = (u, v, a, act, table, seat, pair) =>
              this.people.push({
                x: x + Math.cos(ry) * u + Math.sin(ry) * v,
                z: z - Math.sin(ry) * u + Math.cos(ry) * v,
                ry: ry + a,
                do: act,
                table,
                seat,
                pair,
                id,
              });
          if (kind === 'cafe') seat.slice(0, 2).forEach((q) => at(...q, 'drink', 0.745, 0.47));
          else (SELL[kind] || []).forEach((q, i) => at(...q, undefined, kind === 'pictures' && i > 0));
        }
        if (y || kind === 'chandelier') continue;
        const w = WIDE[kind] || 0,
          cx = Math.cos(ry),
          cz = -Math.sin(ry);
        for (const k of w ? [-w * 0.7, 0, w * 0.7] : [0])
          G.circle(
            x + cx * k,
            z + cz * k,
            kind === 'cafe' ? 0.5 : kind === 'pot' || kind === 'mannequin' ? 0.25 : 0.42,
          );
      }
    }
    // white tents of the open-air sellers and a last table with room for a cat
    for (const [x, z, ry] of [
      [-184.5, -213.5, 0.75],
      [-189.6, -208.6, 0.75],
    ])
      if (G.at(x, z) !== 2) {
        put(T.gazebo(), x, z, ry);
        put(T.table(2.2, '#a3252c'), x, z, ry);
        for (const s of [-1, 0, 1]) G.circle(x + Math.cos(ry) * s * 0.8, z - Math.sin(ry) * s * 0.8, 0.45);
      }
    {
      const x = -171.6,
        z = -257.6,
        ry = Math.atan2(-0.78, 0.62);
      put(
        [
          box(0, 0.74, 0, 1.4, 0.05, 0.7, WD[1]),
          ...legs(1.3, 0.6, 0.72, WD[0]),
          ...move(strew(0.6, 0.7, 0.765, 4), -0.34, 0, 0),
        ],
        x,
        z,
        ry,
      );
      G.circle(x, z, 0.5);
      FREE.cat = { x: x + Math.cos(ry) * 0.38, y: KERB + 0.77, z: z - Math.sin(ry) * 0.38, ry };
    }
    // sandstone cubes along the south-western kerb
    for (let i = 0; i < 13; i++) {
      const t = i / 12,
        x = -183.2 + 15.6 * t,
        z = -260.4 + 20.5 * t;
      if (G.at(x, z) === 0) {
        put(T.cube(), x, z, 0.86 + (R() - 0.5) * 0.1);
        G.circle(x, z, 0.28);
      }
    }
    const mat = std(
      { map: sheet(), vertexColors: true, roughness: 0.75, side: THREE.DoubleSide },
      { key: 'bazaar', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.05;' },
    );
    this.tris = 0;
    for (const l of parts.values()) {
      const g = mergeGeometries(l),
        n = g.attributes.position.count / 3;
      this.tris += n;
      tiers(scene, g, mat, 'bazaar', { near: 7, S: low ? 12 : 24, far: low ? 60 : 130 });
    }
    // strings of bulbs from side to side
    const wire = [],
      bulb = [];
    for (const [a, b] of [
      [
        [-187, -262.5],
        [-174, -262],
      ],
      [
        [-181, -254],
        [-168.6, -256],
      ],
      [
        [-181, -254],
        [-164, -250.6],
      ],
      [
        [-172.6, -239],
        [-164, -250.6],
      ],
      [
        [-162, -226.6],
        [-152.4, -234.6],
      ],
      [
        [-157, -220.4],
        [-152.4, -234.6],
      ],
      [
        [-157, -220.4],
        [-146.4, -227],
      ],
      [
        [-149.6, -209.4],
        [-146.4, -227],
      ],
      [
        [-149.6, -209.4],
        [-137.4, -208.4],
      ],
      [
        [-141, -196.6],
        [-137.4, -208.4],
      ],
      [
        [-141, -196.6],
        [-130, -198.4],
      ],
    ]) {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.9),
        p = Array.from({ length: n + 1 }, (_, i) => {
          const t = i / n;
          return V(a[0] + (b[0] - a[0]) * t, 5.6 - 2.6 * t * (1 - t), a[1] + (b[1] - a[1]) * t);
        });
      for (let i = 0; i < n; i++) wire.push(bar(p[i].toArray(), p[i + 1].toArray(), 0.009, '#1b1a19', 3));
      for (const q of p.slice(1, -1)) {
        wire.push(cyl(q.x, q.y - 0.07, q.z, 0.022, 0.07, '#1b1a19', 0.022, 5));
        bulb.push(P(new THREE.SphereGeometry(0.05, 7, 5).translate(q.x, q.y - 0.1, q.z), '#ffe2ae'));
      }
    }
    this.lod(scene, new THREE.Mesh(mergeGeometries(wire), mat), 90);
    this.lod(
      scene,
      new THREE.Mesh(
        mergeGeometries(bulb),
        std(
          { vertexColors: true, roughness: 0.3 },
          { key: 'bazbulb', emissive: 'totalEmissiveRadiance+=vec3(1.,.66,.3)*(.12+uNight*3.2);' },
        ),
      ),
      170,
    );
  }
  // hidden beyond a distance: the renderer switches LOD objects by itself
  lod(scene, m, far) {
    m.geometry.computeBoundingSphere();
    const c = m.geometry.boundingSphere.center.clone();
    m.geometry.translate(-c.x, -c.y, -c.z);
    const o = new THREE.LOD();
    o.position.copy(c);
    o.addLevel(m, 0);
    o.addLevel(new THREE.Object3D(), far);
    scene.add(o);
  }
}
