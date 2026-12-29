// What stands in front of the shops today: each kind of business from the municipal registers gets its own things on the pavement.
// A greengrocer has slanted crates of fruit, a fishmonger ice and boxes, a cafe tables, a household shop buckets and brooms. Goods and
// price cards are invented and carry no brands. sets() gives one geometry a kind, in the frame of js/wares.js: x along the wall, z to the street.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex } from '../../env.js';

const N = 4,
  V = (x, y, z) => new THREE.Vector3(x, y, z);
let S = 7;
const R = () => (S = (S * 16807) % 2147483647) / 2147483647,
  pick = (a) => a[(R() * a.length) | 0];
// every part: colour, and a cell of the picture sheet when it carries a picture (cell 0 is plain white)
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
      cell ? [(a + 0.01 + 0.98 * uv.getX(i)) / N, 1 - (b + 0.01 + 0.98 * (1 - uv.getY(i))) / N] : [0.1, 0.9],
      i * 2,
    );
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  return g;
};
const box = (x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) =>
    P(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), c),
  cyl = (x, y, z, r, h, c, r2 = r, n = 12) => P(new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), c),
  ball = (x, y, z, r, c, k = [1, 1, 1], n = 6) =>
    P(new THREE.SphereGeometry(r, n, Math.max(4, (n * 0.7) | 0)).scale(...k).translate(x, y, z), c);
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
const pic = (cell, x, y, z, w, h, rx = 0, ry = 0) =>
    P(new THREE.PlaneGeometry(w, h).rotateX(rx).rotateY(ry).translate(x, y, z), '#fff', cell),
  lathe = (p, x, y, z, c, n = 14) =>
    P(
      new THREE.LatheGeometry(
        p.map((q) => new THREE.Vector2(...q)),
        n,
      ).translate(x, y, z),
      c,
    );
const place = (l, x, z, ry = 0) => {
  for (const g of l) g.rotateY(ry).translate(x, 0, z);
  return l;
};

// cells: 1 cafe board, 2 menu, 3 prices of fruit, 4 fish, 5 posters, 6 ice cream, 7 hair, 8 packs, 9 bottles, 10 sale, 11 picture, 12 books, 13 pet food, 14 bread
function sheet() {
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
  ];
  return canvasTex(1024, 1024, (g) => {
    const c = (n, bg, f) => {
        g.save();
        g.translate((n % N) * 256, ((n / N) | 0) * 256);
        g.beginPath();
        g.rect(0, 0, 256, 256);
        g.clip();
        g.fillStyle = bg;
        g.fillRect(0, 0, 256, 256);
        g.textAlign = 'center';
        f?.();
        g.restore();
      },
      t = (s, y, z, col, w = 230) => {
        g.fillStyle = col;
        g.font = `700 ${z}px Rubik,Arial,sans-serif`;
        g.fillText(s, 128, y, w);
      };
    c(0, '#fff');
    c(1, '#23211f', () => {
      g.strokeStyle = '#8a6a43';
      g.lineWidth = 14;
      g.strokeRect(0, 0, 256, 256);
      t('קפה', 78, 62, '#f4efe2');
      t('ומאפה', 124, 40, '#f0c46a');
      t('coffee + pastry', 160, 25, '#f4efe2');
      g.strokeStyle = '#f4efe2';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(122, 200, 22, 0, 3.14);
      g.lineTo(100, 200);
      g.stroke();
      g.beginPath();
      g.arc(148, 206, 9, -1.5, 1.5);
      g.stroke();
    });
    c(2, '#f7f1e2', () => {
      t('תפריט', 46, 38, '#8d2a22');
      for (let i = 0; i < 9; i++) {
        g.fillStyle = '#4c4640';
        g.fillRect(120 - ((i * 37) % 50), 68 + i * 20, 112 + ((i * 37) % 50), 6);
        g.fillStyle = '#a2372d';
        g.fillRect(24, 68 + i * 20, 28, 7);
      }
    });
    c(3, '#fbf5d8', () => {
      g.strokeStyle = '#c2281f';
      g.lineWidth = 12;
      g.strokeRect(0, 0, 256, 256);
      t('9.90', 150, 100, '#c2281f');
      t('לק"ג', 214, 44, '#222');
    });
    c(4, '#e7f1f4', () => {
      t('דגים', 104, 78, '#15549a');
      t('טריים', 182, 64, '#15549a');
    });
    c(5, '#d8d2c4', () => {
      for (let i = 0; i < 9; i++) {
        g.fillStyle = HU[i];
        g.fillRect((i % 3) * 86 + 4, ((i / 3) | 0) * 86 + 4, 78, 78);
        g.fillStyle = '#fff';
        g.fillRect((i % 3) * 86 + 12, ((i / 3) | 0) * 86 + 14, 50, 9);
        g.fillRect((i % 3) * 86 + 12, ((i / 3) | 0) * 86 + 30, 62, 5);
      }
    });
    c(6, '#e9f3f7', () => {
      for (let i = 0; i < 12; i++) {
        const x = 34 + (i % 4) * 63,
          y = 60 + ((i / 4) | 0) * 80;
        g.fillStyle = HU[(i * 7) % 10];
        g.beginPath();
        g.roundRect(x - 16, y - 38, 32, 46, 14);
        g.fill();
        g.fillStyle = '#c99a5f';
        g.fillRect(x - 4, y + 8, 8, 18);
      }
    });
    c(7, '#1a1a1d', () => {
      t('מספרה', 90, 58, '#f1ece0');
      t('תספורת', 150, 44, '#e2b25c');
      t('60 ₪', 212, 54, '#f1ece0');
    });
    c(8, '#2b2724', () => {
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 6; i++) {
          g.fillStyle = HU[(r * 5 + i * 3) % 10];
          g.fillRect(i * 42 + 4, r * 64 + 4, 36, 54);
          g.fillStyle = '#f3efe2';
          g.fillRect(i * 42 + 9, r * 64 + 16, 26, 18);
        }
    });
    c(9, '#cfdcdc', () => {
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 11; i++) {
          g.fillStyle = HU[(r * 3 + (i >> 1)) % 10];
          g.beginPath();
          g.roundRect(i * 23 + 4, r * 64 + 20, 17, 38, 4);
          g.fill();
          g.fillRect(i * 23 + 9, r * 64 + 9, 7, 14);
          g.fillStyle = '#f4f1e8';
          g.fillRect(i * 23 + 4, r * 64 + 34, 17, 10);
        }
        g.fillStyle = '#f2f5f5';
        g.fillRect(0, r * 64 + 58, 256, 6);
      }
    });
    c(10, '#c9241c', () => {
      t('מבצע', 118, 88, '#fff');
      t('SALE', 200, 64, '#ffe14d');
    });
    c(11, '#dfe8ea', () => {
      g.fillStyle = '#e8b45c';
      g.fillRect(0, 60, 256, 60);
      g.fillStyle = '#2f7f97';
      g.fillRect(0, 118, 256, 138);
      g.fillStyle = '#c9a77c';
      for (let i = 0; i < 9; i++) g.fillRect(100 + i * 18, 92 - (i % 3) * 13, 17, 60 + (i % 3) * 13);
      g.fillStyle = '#f5e7c4';
      g.beginPath();
      g.arc(56, 88, 22, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)';
      for (let i = 0; i < 16; i++) g.fillRect((i * 41) % 230, 160 + i * 5, 40, 3);
    });
    c(12, '#3a2c22', () => {
      for (let r = 0; r < 3; r++)
        for (let x = 2, i = 0; x < 252; i++) {
          const w = 10 + ((i * 7 + r * 5) % 11);
          g.fillStyle = HU[(i * 3 + r) % 10];
          g.fillRect(x, r * 85 + 8 + (i % 4) * 5, w, 72 - (i % 4) * 5);
          g.fillStyle = 'rgba(255,255,255,.6)';
          g.fillRect(x + 3, r * 85 + 30, w - 6, 20);
          x += w + 1;
        }
    });
    c(13, '#b5462e', () => {
      g.fillStyle = '#f4ead2';
      g.beginPath();
      g.arc(128, 128, 78, 0, 7);
      g.fill();
      g.fillStyle = '#5b3a24';
      g.beginPath();
      g.ellipse(128, 138, 40, 36, 0, 0, 7);
      g.ellipse(88, 118, 14, 30, 0.3, 0, 7);
      g.ellipse(168, 118, 14, 30, -0.3, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(40, 16, 176, 26);
      g.fillRect(40, 218, 176, 14);
    });
    c(14, '#8d5a2c', () => {
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 5; i++) {
          const x = i * 51 + 26,
            y = r * 64 + 34;
          g.fillStyle = '#c78a3e';
          g.beginPath();
          g.ellipse(x, y, 22, 18, 0, 0, 7);
          g.fill();
          g.fillStyle = '#e8bd70';
          g.beginPath();
          g.ellipse(x - 4, y - 5, 13, 9, 0, 0, 7);
          g.fill();
        }
    });
  });
}
const board = (cell, x, z, ry = 0, k = 1) =>
  place(
    [
      ...[1, -1].flatMap((s) => [
        P(
          new THREE.BoxGeometry(0.56 * k, 0.92 * k, 0.025).rotateX(-0.2 * s).translate(0, 0.46 * k, s * 0.1 * k),
          '#2b2723',
        ),
        pic(cell, 0, 0, 0, 0.5 * k, 0.8 * k, 0, s < 0 ? Math.PI : 0)
          .rotateX(-0.2 * s)
          .translate(0, 0.47 * k, s * 0.116 * k),
      ]),
    ],
    x,
    z,
    ry,
  );
const chair = (x, z, ry, c) =>
  place(
    [
      box(0, 0.45, 0, 0.4, 0.03, 0.4, c),
      box(0, 0.7, -0.19, 0.4, 0.3, 0.025, c, -0.12),
      ...[-1, 1].flatMap((a) => [
        bar([a * 0.18, 0, 0.18], [a * 0.17, 0.45, 0.16], 0.013, '#3a3c3e'),
        bar([a * 0.18, 0, -0.2], [a * 0.18, 0.84, -0.2], 0.013, '#3a3c3e'),
      ]),
    ],
    x,
    z,
    ry,
  );
const table = (x, z, c = '#ece9e1', sq = 0) => [
  sq ? box(x, 0.73, z, 0.62, 0.035, 0.62, c) : cyl(x, 0.715, z, 0.33, 0.03, c, 0.33, 20),
  cyl(x, 0, z, 0.03, 0.72, '#35373a', 0.03, 8),
  cyl(x, 0, z, 0.2, 0.025, '#35373a', 0.2, 14),
];
const cup = (x, y, z) => [
  lathe(
    [
      [0, 0.004],
      [0.026, 0.004],
      [0.04, 0.03],
      [0.043, 0.07],
      [0.038, 0.07],
      [0.03, 0.03],
      [0, 0.02],
    ],
    x,
    y,
    z,
    '#f6f4ee',
    10,
  ),
  cyl(x, y, z, 0.07, 0.008, '#f6f4ee', 0.07, 12),
  cyl(x, y + 0.055, z, 0.036, 0.004, '#7a4b26', 0.036, 10),
];
const awn = (c1, c2, w = 2.3, y = 2.86, d = 1.15) => {
  const o = [],
    n = Math.round(w / 0.23);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n,
      c = i % 2 ? c1 : c2;
    o.push(
      P(
        new THREE.PlaneGeometry(w / n, Math.hypot(d, 0.42))
          .rotateX(-Math.atan2(d, 0.42))
          .translate(x, y - 0.21, -0.3 + d / 2),
        c,
      ),
      P(new THREE.PlaneGeometry(w / n, 0.16).translate(x, y - 0.5, -0.3 + d), c),
    );
  }
  for (const s of [-1, 1])
    o.push(bar([(s * w) / 2, y - 0.42, d - 0.3], [(s * w) / 2, y - 0.75, -0.36], 0.012, '#8d9092'));
  return o;
};
const crate = (x, y, z, w, d, tilt, c) =>
  [
    [0, -0.09, 0, w, 0.015, d],
    [0, 0, d / 2, w, 0.17, 0.015],
    [0, 0, -d / 2, w, 0.17, 0.015],
    [w / 2, 0, 0, 0.015, 0.17, d],
    [-w / 2, 0, 0, 0.015, 0.17, d],
  ].map((q) =>
    P(
      new THREE.BoxGeometry(...q.slice(3))
        .translate(...q.slice(0, 3))
        .rotateX(tilt)
        .translate(x, y, z),
      c,
    ),
  );
const fill = (x, y, z, w, d, tilt, f, r) => {
  const o = [],
    nx = Math.max(1, (w / (r * 1.95)) | 0),
    nz = Math.max(1, (d / (r * 1.95)) | 0);
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const q = V(
        ((i + 0.5 - nx / 2) * w) / nx + (R() - 0.5) * 0.02,
        0.01 + R() * 0.035,
        ((k + 0.5 - nz / 2) * d) / nz,
      ).applyAxisAngle(V(1, 0, 0), tilt);
      o.push(f(x + q.x, y + q.y, z + q.z, r * (0.9 + R() * 0.2)));
    }
  return o;
};
const FR = [
  [0.043, (x, y, z, r) => ball(x, y, z, r, pick(['#e8861d', '#ef9526', '#e27b16']))],
  [0.043, (x, y, z, r) => ball(x, y, z, r, pick(['#c42a1c', '#b9241a', '#d23c22']), [1, 0.85, 1])],
  [0.04, (x, y, z, r) => ball(x, y, z, r, pick(['#e9cf3a', '#f0d944']), [1.25, 0.9, 0.9])],
  [0.05, (x, y, z, r) => ball(x, y, z, r, pick(['#4d7a34', '#5f8b3c', '#3f6a2d']), [0.62, 0.62, 1.5])],
  [0.055, (x, y, z, r) => ball(x, y, z, r, pick(['#3a2140', '#45264b']), [0.8, 0.8, 1.3])],
  [0.047, (x, y, z, r) => ball(x, y, z, r, pick(['#7fae3f', '#94bf4c']))],
  [0.05, (x, y, z, r) => ball(x, y, z, r, pick(['#c8a676', '#b89464']), [1.2, 0.8, 0.9])],
  [0.05, (x, y, z, r) => ball(x, y, z, r, pick(['#c93a24', '#e8b52a', '#4c8d3a']), [0.85, 0.95, 1])],
];
const herbs = (x, y, z, n = 26) =>
  Array.from({ length: n }, () => {
    const a = R() * 6.28;
    return P(
      new THREE.PlaneGeometry(0.05, 0.22, 1, 1)
        .rotateX(0.5 * R())
        .rotateY(a)
        .translate(x + (R() - 0.5) * 0.34, y + 0.09, z + (R() - 0.5) * 0.2),
      pick(['#3f7a2e', '#5a9a3e', '#2f6428']),
    );
  });
const cloth = (x, z, top, c, h = 0.62, w = 0.36) => [
    P(new THREE.CylinderGeometry(w * 0.42, w * 0.62, h, 9, 3, true).scale(1, 1, 0.45).translate(x, top - h / 2, z), c),
  ],
  stand = (cell, x, z, w = 0.62, h = 1.75) => [
    box(x, h / 2 + 0.06, z, w, h, 0.42, '#dfe2e0'),
    pic(cell, x, h / 2 + 0.12, z + 0.215, w - 0.08, h - 0.32),
    box(x, h + 0.02, z + 0.2, w, 0.16, 0.03, '#b8261f'),
  ];
const plant = (x, z, h = 1.1) => [
  lathe(
    [
      [0, 0],
      [0.14, 0],
      [0.19, 0.34],
      [0.16, 0.34],
      [0.15, 0.3],
      [0, 0.3],
    ],
    x,
    0,
    z,
    '#8d8f8e',
  ),
  ...Array.from({ length: 26 }, () => {
    const a = R() * 6.28,
      t = 0.5 + R() * 0.9;
    return P(
      new THREE.ConeGeometry(0.03, 0.62 * h, 3)
        .translate(0, 0.3 * h, 0)
        .rotateX(t * 0.9)
        .rotateY(a)
        .translate(x, 0.34, z),
      pick(['#3c6b30', '#4f8038', '#2d5627']),
    );
  }),
];

const SETS = {
  fruit: () => {
    const o = [...awn('#2f7a45', '#f1ede2', 2.6)];
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 4; i++) {
        const x = -0.84 + i * 0.56,
          y = 0.42 + r * 0.27,
          z = 0.62 - r * 0.36,
          q = FR[(r * 3 + i * 5) % 8];
        o.push(
          ...crate(x, y, z, 0.54, 0.38, 0.42, (i + r) % 3 ? '#2d6a47' : '#b98a55'),
          ...(r === 2 && i === 3 ? herbs(x, y, z) : fill(x, y, z, 0.5, 0.34, 0.42, q[1], q[0])),
        );
        if ((i + r) % 2) o.push(pic(3, x, y + 0.17, z - 0.12, 0.15, 0.12, -0.1));
      }
    o.push(
      box(0, 0.22, 0.2, 2.2, 0.4, 0.9, '#5c4a36'),
      ...crate(-1.45, 0.1, 0.45, 0.5, 0.4, 0, '#b98a55'),
      ...fill(-1.45, 0.16, 0.45, 0.46, 0.36, 0, FR[6][1], 0.05),
      ball(1.42, 0.2, 0.3, 0.2, '#3f6b33', [1.25, 1, 1], 12),
      ball(1.5, 0.19, 0.68, 0.19, '#47763a', [1.2, 1, 1], 12),
    );
    return o;
  },
  tea: () => [
    ...board(1, -1.15, 0.75, 0.3),
    ...table(-0.25, 0.35),
    ...cup(-0.35, 0.745, 0.3),
    ...cup(-0.12, 0.745, 0.45),
    ...chair(-0.85, 0.35, 1.57, '#b98a55'),
    ...chair(0.32, 0.42, -1.45, '#b98a55'),
    ...table(1.05, 0.35),
    ...cup(1.05, 0.745, 0.25),
    ...chair(1.08, 0.95, 3.0, '#b98a55'),
    ...plant(1.6, 0.05, 0.9),
  ],
  soup: () => {
    const o = [...board(2, -1.3, 0.85, 0.35)];
    for (const x of [-0.45, 0.85])
      o.push(
        ...table(x, 0.35, '#d9d3c4', 1),
        ...chair(x - 0.55, 0.35, 1.57, '#8d2a22'),
        ...chair(x + 0.55, 0.35, -1.57, '#8d2a22'),
        cyl(x + 0.12, 0.75, 0.2, 0.028, 0.14, '#c2281f', 0.02, 8),
        cyl(x + 0.2, 0.75, 0.22, 0.028, 0.14, '#e4b72c', 0.02, 8),
        box(x - 0.16, 0.79, 0.2, 0.1, 0.08, 0.1, '#d8dada'),
        cyl(x - 0.02, 0.75, 0.48, 0.09, 0.025, '#f4f1e8', 0.12, 14),
      );
    return o;
  },
  bakery: () => [
    box(0, 0.42, 0.1, 1.9, 0.84, 0.6, '#e9e5da'),
    box(0, 0.86, 0.1, 1.94, 0.04, 0.64, '#a9835a'),
    ...[-0.62, 0, 0.62].flatMap((x, i) => [
      box(x, 0.9, 0.12, 0.56, 0.03, 0.46, '#c3c7c8'),
      ...fill(
        x,
        0.95,
        0.12,
        0.54,
        0.42,
        0,
        (X, Y, Z, r) =>
          [
            ball(X, Y, Z, r, pick(['#c98d45', '#b87a35', '#d9a45c']), [1.2, 0.6, 0.8]),
            P(
              new THREE.TorusGeometry(r, r * 0.42, 5, 9).rotateX(1.57).translate(X, Y, Z),
              pick(['#bb7c37', '#d09a50']),
            ),
            ball(X, Y, Z, r, '#d8b87c', [0.7, 0.55, 1.4]),
          ][i],
        0.058,
      ),
    ]),
    box(0, 1.24, -0.18, 1.9, 0.02, 0.02, '#a9adb0'),
    ...[-0.94, 0.94].map((x) => bar([x, 0.88, -0.18], [x, 1.24, -0.18], 0.01, '#a9adb0')),
    ...board(1, 1.45, 0.7, -0.3),
    ...awn('#a5582c', '#f1ede2', 2.2),
  ],
  fish: () => [
    box(0, 0.4, 0.15, 2, 0.7, 0.78, '#dfe6e8', 0.0),
    box(0, 0.8, 0.2, 2.05, 0.06, 0.9, '#b9c4c8', 0.16),
    box(0, 0.85, 0.2, 1.94, 0.06, 0.8, '#f1f7f9', 0.16),
    ...Array.from({ length: 21 }, (_, i) => {
      const x = -0.82 + (i % 7) * 0.273,
        z = -0.06 + ((i / 7) | 0) * 0.27,
        c = ['#6f8590', '#b9786c', '#93a1a6'][(i / 7) | 0];
      return [
        P(
          new THREE.SphereGeometry(0.058, 9, 7)
            .scale(0.85, 0.6, 2.15)
            .rotateX(0.16)
            .rotateY((R() - 0.5) * 0.3)
            .translate(x, 0.915 - z * 0.16, z),
          c,
        ),
        P(
          new THREE.ConeGeometry(0.06, 0.1, 4)
            .scale(1, 1, 0.25)
            .rotateX(-1.4)
            .translate(x, 0.925 - z * 0.16, z - 0.15),
          c,
        ),
      ];
    }).flat(),
    ...[-1, 0, 1].map((i) =>
      P(new THREE.SphereGeometry(0.04, 6, 5).scale(1.6, 0.8, 0.8).translate(i * 0.7 + 0.12, 0.84, 0.62), '#e9d43f'),
    ),
    ...[-0.6, 0.55].flatMap((x) => [
      box(x, 0.14, 0.9, 0.56, 0.24, 0.36, '#f3f4f2'),
      box(x, 0.27, 0.9, 0.5, 0.02, 0.3, '#d9e6ea'),
    ]),
    pic(4, -0.62, 1.3, -0.1, 0.5, 0.5),
    bar([-0.62, 0.8, -0.12], [-0.62, 1.1, -0.12], 0.015, '#888'),
    ...awn('#1f5f9c', '#f1ede2', 2.3),
  ],
  meat: () => [
    box(0, 0.32, 0.05, 1.8, 0.64, 0.7, '#e8e9e6'),
    box(0, 0.66, 0.05, 1.8, 0.03, 0.7, '#a2a7a9'),
    ...fill(
      0,
      0.72,
      0.1,
      1.7,
      0.5,
      0,
      (x, y, z, r) => ball(x, y, z, r, pick(['#a13a31', '#8d2a26', '#b7564a', '#c98d7c']), [1.2, 0.5, 1]),
      0.075,
    ),
    box(0, 1.16, -0.26, 1.8, 0.03, 0.1, '#a2a7a9'),
    ...[-0.9, 0.9].map((x) => bar([x, 0.66, -0.26], [x, 1.16, -0.26], 0.015, '#a2a7a9')),
    ...Array.from({ length: 7 }, (_, i) =>
      P(new THREE.CapsuleGeometry(0.024, 0.2, 3, 6).translate(-0.6 + i * 0.2, 1.03, -0.24), '#8d3a2a'),
    ),
    ...board(2, 1.4, 0.55, -0.3),
  ],
  sweets: () => [
    box(-0.35, 0.43, 0.1, 1.3, 0.8, 0.62, '#f1f3f3'),
    box(-0.35, 0.85, 0.1, 1.3, 0.03, 0.62, '#9fb6bf'),
    pic(6, -0.35, 0.44, 0.415, 1.2, 0.7),
    ...stand(9, 0.85, 0.02),
    ...board(6, -1.4, 0.6, 0.35, 0.9),
  ],
  gifts: () => {
    const o = [];
    for (let i = 0; i < 7; i++) {
      const x = -0.95 + i * 0.1,
        c = pick(['#c6302a', '#2a6fb5', '#2f8a57', '#e2b428', '#d8d6cf']);
      o.push(
        bar([x, 0.3, 0.1 + R() * 0.14], [x + (R() - 0.5) * 0.14, 1.55, -0.12], 0.012, c),
        i % 2 ? box(x, 1.55, -0.1, 0.24, 0.1, 0.05, c) : cyl(x, 1.48, -0.12, 0.06, 0.2, '#e8e4d6', 0.02, 8),
      );
    }
    o.push(cyl(-0.65, 0.0, 0.14, 0.3, 0.36, '#7b8084', 0.33, 14));
    const st = (x, z, n, c, r = 0.17) => {
      for (let i = 0; i < n; i++) o.push(cyl(x, i * 0.075, z, r * 0.8, 0.24, c[i % c.length], r, 14));
    };
    st(-0.1, 0.3, 6, ['#c6302a', '#2a6fb5', '#e8e6df']);
    st(0.32, 0.2, 9, ['#2f8a57', '#e2b428']);
    st(-0.05, 0.75, 3, ['#d8d6cf', '#6fa9cf'], 0.21);
    o.push(
      box(1, 0.5, 0.1, 0.72, 0.03, 0.45, '#8f8a7e'),
      ...[-1, 1].flatMap((a) =>
        [-1, 1].map((b) =>
          bar([1 + a * 0.33, 0, 0.1 + b * 0.2], [1 + a * 0.33, 1.35, 0.1 + b * 0.2], 0.012, '#8b9094'),
        ),
      ),
      box(1, 0.95, 0.1, 0.72, 0.03, 0.45, '#8f8a7e'),
      pic(8, 1, 0.73, 0.325, 0.68, 0.4),
      pic(8, 1, 1.18, 0.325, 0.68, 0.4),
      box(1, 0.74, 0.1, 0.66, 0.4, 0.4, '#6b6560'),
      box(1, 1.18, 0.1, 0.66, 0.4, 0.4, '#6b6560'),
      pic(10, 1, 1.55, 0.3, 0.34, 0.24),
    );
    return o;
  },
  dress: () => {
    const o = [
      bar([-0.95, 1.5, 0.1], [0.35, 1.5, 0.1], 0.014, '#a9adb0'),
      ...[-0.95, 0.35].flatMap((x) => [
        bar([x, 0, 0.1], [x, 1.5, 0.1], 0.014, '#a9adb0'),
        bar([x, 0.03, -0.15], [x, 0.03, 0.35], 0.014, '#a9adb0'),
      ]),
    ];
    for (let i = 0; i < 13; i++) {
      const x = -0.87 + i * 0.095,
        c = pick(['#8d2a3a', '#23395b', '#e6dfd0', '#2b2b2e', '#c08a3a', '#4f7a6a', '#b9637c', '#8aa3b8']),
        h = 0.6 + R() * 0.4;
      o.push(
        P(new THREE.BoxGeometry(0.035, h, 0.38).translate(x, 1.44 - h / 2, 0.1), c),
        bar([x, 1.44, 0.1], [x, 1.51, 0.1], 0.005, '#999', 3),
      );
    }
    for (const [x, c, d] of [
      [0.8, '#a3313c', '#efe8da'],
      [1.3, '#27466b', '#efe8da'],
    ])
      o.push(
        cyl(x, 0, 0.1, 0.17, 0.025, '#c9ccce', 0.17, 14),
        cyl(x, 0, 0.1, 0.015, 0.95, '#b9bcbe'),
        P(
          new THREE.LatheGeometry(
            [
              [0.3, 0.42],
              [0.24, 0.75],
              [0.13, 1.02],
              [0.165, 1.25],
              [0.18, 1.38],
              [0.06, 1.46],
              [0.045, 1.52],
            ].map((q) => new THREE.Vector2(...q)),
            16,
          )
            .scale(1, 1, 0.68)
            .translate(x, 0, 0.1),
          c,
        ),
        ball(x, 1.62, 0.1, 0.085, d, [0.85, 1.15, 0.95], 10),
      );
    return o;
  },
  shoes: () => {
    const o = [];
    for (let r = 0; r < 4; r++) {
      const y = 0.22 + r * 0.34,
        z = 0.4 - r * 0.13;
      o.push(box(0, y, z, 1.9, 0.025, 0.3, '#c9ccce', 0.18));
      for (let i = 0; i < 9; i++) {
        const x = -0.84 + i * 0.21,
          c = pick(['#1f1f22', '#7a3c22', '#efece4', '#b7302a', '#2b4a78', '#c79a5e']);
        for (const s of [-0.042, 0.042])
          o.push(
            ball(x + s, y + 0.05, z + 0.04, 0.037, c, [0.95, 0.85, 2.5], 7),
            ball(x + s, y + 0.085, z - 0.035, 0.034, c, [0.95, 1, 1.1], 7),
          );
      }
    }
    for (const x of [-0.95, 0.95])
      o.push(
        bar([x, 0, 0.55], [x, 1.4, -0.03], 0.015, '#8b9094'),
        bar([x, 0, -0.1], [x, 1.4, -0.05], 0.015, '#8b9094'),
      );
    o.push(pic(10, 0, 1.6, -0.02, 0.4, 0.28));
    return o;
  },
  gems: () =>
    [-0.55, 0.55].flatMap((x) => [
      box(x, 0.45, -0.02, 0.8, 0.9, 0.36, '#3a2b22'),
      box(x, 0.92, -0.02, 0.82, 0.03, 0.38, '#c9a25a'),
      P(new THREE.BoxGeometry(0.7, 0.02, 0.28).rotateX(0.35).translate(x, 1.0, -0.02), '#1f2c4c'),
      ...Array.from({ length: 9 }, (_, i) =>
        P(
          new THREE.TorusGeometry(0.022, 0.006, 4, 10)
            .rotateX(0.6)
            .translate(x - 0.28 + i * 0.07, 1.02 + (i % 2) * 0.03, 0.03 - (i % 2) * 0.08),
          i % 3 ? '#e4b64f' : '#dfe3e6',
        ),
      ),
    ]),
  carpet: () => [
    ...Array.from({ length: 6 }, (_, i) =>
      cyl(
        -1 + i * 0.2,
        0,
        0.02 + (i % 2) * 0.14,
        0.095,
        1.5 + (i % 3) * 0.25,
        ['#8c2230', '#274d6b', '#c9b48a', '#6b2b36', '#39594a', '#b07a3c'][i],
        0.095,
        12,
      ),
    ),
    ...[
      ['#8c2230', '#e3d3ac'],
      ['#1f5a6e', '#e3d3ac'],
    ].flatMap(([a, b], i) => [
      box(0.45 + i * 0.66, 1.05, -0.12, 0.6, 1.7, 0.02, a),
      box(0.45 + i * 0.66, 1.05, -0.106, 0.5, 1.58, 0.01, b),
      box(0.45 + i * 0.66, 1.05, -0.1, 0.42, 1.48, 0.01, a),
      P(new THREE.CircleGeometry(0.16, 6).scale(1, 1.8, 1).translate(0.45 + i * 0.66, 1.05, -0.09), b),
    ]),
    box(0.6, 0.06, 0.55, 1.2, 0.09, 0.5, '#9b7f55'),
    box(0.6, 0.14, 0.55, 1.15, 0.07, 0.48, '#7a2c30'),
  ],
  hair: () => [
    ...board(7, -0.95, 0.55, 0.3),
    cyl(0.95, 1.35, -0.12, 0.075, 0.55, '#f1efe8', 0.075, 14),
    ...Array.from({ length: 4 }, (_, i) =>
      P(
        new THREE.TorusGeometry(0.077, 0.018, 4, 14).rotateX(1.57 + 0.5).translate(0.95, 1.43 + i * 0.13, -0.12),
        i % 2 ? '#b8261f' : '#24508f',
      ),
    ),
    cyl(0.95, 1.9, -0.12, 0.09, 0.06, '#c9ccce', 0.09, 14),
    cyl(0.95, 1.29, -0.12, 0.09, 0.06, '#c9ccce', 0.09, 14),
    ...chair(0.1, 0.15, 0, '#1b1c1e'),
    ...chair(-0.4, 0.1, 0.15, '#1b1c1e'),
    ...plant(1.35, 0.1, 0.9),
  ],
  potion: () => [...stand(8, -0.5, -0.02, 0.8, 1.5), ...stand(9, 0.4, -0.02, 0.7, 1.5), ...board(10, 1.25, 0.55, -0.3)],
  garage: () => {
    const o = [];
    for (const [x, n] of [
      [-0.8, 5],
      [-0.1, 3],
    ])
      for (let i = 0; i < n; i++)
        o.push(
          P(
            new THREE.TorusGeometry(0.24, 0.1, 8, 18)
              .rotateX(1.57)
              .translate(x + (R() - 0.5) * 0.05, 0.1 + i * 0.19, 0.15 + (R() - 0.5) * 0.05),
            '#1d1e20',
          ),
        );
    o.push(
      box(0.75, 0.4, 0.02, 0.62, 0.72, 0.4, '#b3271f'),
      ...[0, 1, 2, 3].map((i) => box(0.75, 0.16 + i * 0.17, 0.225, 0.56, 0.14, 0.01, '#8d1d18')),
      box(1.3, 0.15, 0.3, 0.4, 0.28, 0.26, '#30343a'),
      P(new THREE.TorusGeometry(0.3, 0.09, 8, 18).rotateX(-0.25).translate(-1.35, 0.38, 0.05), '#1d1e20'),
      cyl(0.3, 0, 0.55, 0.13, 0.34, '#2f5e94', 0.13, 12),
    );
    return o;
  },
  wood: () => [
    ...table(0, 0.3, '#9c6b3f', 1),
    ...chair(-0.7, 0.3, 1.57, '#8a5a34'),
    ...chair(0.7, 0.3, -1.57, '#8a5a34'),
    box(1.35, 0.45, -0.02, 0.6, 0.9, 0.42, '#a87a4c'),
    ...[0, 1, 2].map((i) => box(1.35, 0.2 + i * 0.27, 0.2, 0.54, 0.23, 0.015, '#8f6238')),
    box(0, 0.92, 0.3, 0.36, 0.34, 0.36, '#c9b48a'),
    pic(10, 1.35, 1.05, 0.1, 0.28, 0.22),
    box(-1.35, 0.5, 0.05, 0.5, 0.08, 0.5, '#6e3a32'),
    box(-1.35, 0.25, 0.05, 0.46, 0.42, 0.46, '#6b4a2e'),
  ],
  art: () => [
    ...[-0.7, 0.5].flatMap((x, i) => [
      bar([x - 0.3, 0, 0.3], [x, 1.75, 0.02], 0.016, '#9a7248'),
      bar([x + 0.3, 0, 0.3], [x, 1.75, 0.02], 0.016, '#9a7248'),
      bar([x, 0, -0.25], [x, 1.6, 0], 0.016, '#9a7248'),
      box(x, 1.12, 0.17, 0.82, 0.66, 0.03, i ? '#e9e4d6' : '#2b2723', -0.17),
      pic(i ? 5 : 11, x, 1.12, 0.19, 0.74, 0.58, -0.17),
    ]),
    box(1.35, 0.4, 0.0, 0.5, 0.7, 0.04, '#c9a25a', -0.2),
    pic(11, 1.35, 0.4, 0.03, 0.42, 0.62, -0.2),
  ],
  books: () => [
    box(0, 0.72, 0.15, 1.8, 0.04, 0.62, '#8a5a34'),
    ...[-0.8, 0.8].flatMap((x) => [-0.1, 0.4].map((z) => bar([x, 0, z], [x, 0.72, z], 0.02, '#6b4a2e'))),
    ...[-0.1, 0.15, 0.38].flatMap((z) => [
      box(0, 0.83, z, 1.7, 0.18, 0.14, '#7a6a58'),
      pic(12, 0, 0.83, z + 0.072, 1.7, 0.18),
    ]),
    ...stand(12, 1.35, -0.05, 0.7, 1.5),
  ],
  pets: () => [
    ...[0, 1, 2, 3, 4].flatMap((i) => {
      const x = -0.95 + (i % 3) * 0.5 + (i > 2 ? 0.22 : 0),
        y = i > 2 ? 0.5 : 0,
        z = 0.18;
      return [
        P(
          new THREE.BoxGeometry(0.44, 0.5, 0.24, 3, 3, 1).translate(x, y + 0.25, z),
          ['#b5462e', '#2f6a8c', '#4c7a3a'][i % 3],
        ),
        pic(13, x, y + 0.27, z + 0.123, 0.34, 0.38),
      ];
    }),
    ...[0, 1].flatMap((k) => {
      const x = 0.95,
        y = 0.3 + k * 0.62,
        o = [
          box(x, y - 0.24, 0, 0.7, 0.05, 0.45, '#3a6ea5'),
          bar([x - 0.33, y + 0.12, 0], [x + 0.33, y + 0.12, 0], 0.01, '#9a7248'),
        ];
      for (let i = 0; i <= 10; i++)
        o.push(bar([x - 0.35 + i * 0.07, y - 0.22, 0.22], [x - 0.35 + i * 0.07, y + 0.3, 0.22], 0.005, '#c9ccce', 3));
      for (const Y of [-0.22, 0.04, 0.3])
        o.push(bar([x - 0.35, y + Y, 0.22], [x + 0.35, y + Y, 0.22], 0.007, '#c9ccce', 4));
      for (const s of [-0.35, 0.35])
        o.push(bar([x + s, y - 0.22, -0.22], [x + s, y + 0.3, -0.22], 0.008, '#c9ccce', 4));
      o.push(box(x, y + 0.3, 0, 0.7, 0.01, 0.45, '#c9ccce'));
      for (const [d, c] of [
        [-0.12, '#e8c62f'],
        [0.14, k ? '#6fae5a' : '#5a9ad0'],
      ])
        o.push(ball(x + d, y + 0.18, 0, 0.045, c, [0.8, 1.2, 0.9]), ball(x + d, y + 0.25, 0.015, 0.028, c));
      return o;
    }),
    ...[-0.9, -0.45].map((x, i) =>
      P(new THREE.TorusGeometry(0.19, 0.07, 7, 16).rotateX(1.57).translate(x, 0.07, 0.66), i ? '#8a8f94' : '#a87a5a'),
    ),
  ],
  bolt: () => [
    ...[0, 1, 2, 3, 4].map((i) =>
      box(
        -0.95 + (i % 3) * 0.44 + (i > 2 ? 0.2 : 0),
        i > 2 ? 0.6 : 0.2,
        0.1,
        0.4,
        0.4,
        0.4,
        i % 2 ? '#e8e6e0' : '#b08d5a',
      ),
    ),
    pic(5, -0.95, 0.2, 0.305, 0.32, 0.32),
    pic(5, -0.07, 0.2, 0.305, 0.32, 0.32),
    ...[0.6, 1.1].flatMap((x) => [
      cyl(x, 0, 0.1, 0.18, 0.03, '#e8e8e6', 0.18, 14),
      cyl(x, 0, 0.1, 0.014, 1.05, '#d8dadb', 0.014, 6),
      P(new THREE.TorusGeometry(0.2, 0.01, 5, 20).translate(x, 1.2, 0.16), '#d8dadb'),
      P(new THREE.TorusGeometry(0.11, 0.006, 4, 16).translate(x, 1.2, 0.17), '#d8dadb'),
      ...[0, 1, 2].map((i) =>
        P(
          new THREE.CircleGeometry(0.09, 8)
            .scale(1, 0.5, 1)
            .translate(0.09, 0, 0)
            .rotateY(0.3)
            .rotateZ(i * 2.09)
            .translate(x, 1.2, 0.13),
          '#9fc0d4',
        ),
      ),
      cyl(x, 1.15, 0.04, 0.05, 0.1, '#d8dadb'),
    ]),
  ],
  quill: () => [...plant(-0.8, 0.05), ...plant(0.8, 0.05), ...board(5, 0, 0.3, 0.2, 0.9)],
  table: () => [
    ...cup(-0.1, 0.74, 0.05),
    ...cup(0.12, 0.74, -0.08),
    cyl(0, 0.74, 0.14, 0.05, 0.06, '#c9ccce', 0.05, 10),
  ],
};
export const goods = {
  exact: true, // the kind of the register, never a guess that varies it for the picture
  skip: (s) => s[6] === 25078, // the kiosk at the crossing has its own goods, after a photograph
  sets: () => Object.fromEntries(Object.entries(SETS).map(([k, f]) => [k, mergeGeometries(f())])),
  mat: () =>
    std(
      { map: sheet(), vertexColors: true, roughness: 0.62, side: THREE.DoubleSide },
      { key: 'goods', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+uNight*.08);' },
    ),
};

// the two posters of a bus shelter, 512 x 768 each: the shore of Jaffa seen from the north, and the theatre season. Drawn here, no advertiser
export function poster(g, i) {
  const t = (s, y, z, c, w = 460) => {
    g.fillStyle = c;
    g.textAlign = 'center';
    g.font = `700 ${z}px Rubik,Arial,sans-serif`;
    g.fillText(s, 256, y, w);
  };
  if (i) {
    const q = g.createLinearGradient(0, 0, 0, 768);
    q.addColorStop(0, '#7fc4dc');
    q.addColorStop(0.55, '#f3e2b8');
    q.addColorStop(0.56, '#2b86a3');
    q.addColorStop(1, '#1b5f7e');
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 768);
    for (let k = 0; k < 30; k++) {
      const h = 40 + Math.sin(k * 0.21) * 90 + ((k * 37) % 34);
      g.fillStyle = ['#d9bd8c', '#c9a873', '#e5cfa4', '#b8935f'][k % 4];
      g.fillRect(150 + k * 13, 425 - h, 20, h);
    }
    g.fillStyle = '#d3b27e';
    g.fillRect(352, 200, 26, 150);
    g.beginPath();
    g.moveTo(346, 200);
    g.lineTo(365, 160);
    g.lineTo(384, 200);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let k = 0; k < 26; k++) g.fillRect((k * 73) % 460, 450 + k * 11, 60, 3);
    t('יפו', 110, 96, '#ffffff');
    t('ללכת לאורך הים', 700, 46, '#ffffff');
  } else {
    g.fillStyle = '#f2ede2';
    g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#b3261e';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 0);
    g.lineTo(512, 60);
    for (let k = 8; k >= 0; k--) g.quadraticCurveTo(k * 64 + 32, 130 + (k % 2) * 30, k * 64, 60);
    g.fill();
    g.fillStyle = '#1c1b1f';
    g.beginPath();
    g.arc(256, 330, 120, 0, 7);
    g.fill();
    g.fillStyle = '#e9c45c';
    g.beginPath();
    g.arc(220, 310, 62, 0, 7);
    g.fill();
    g.fillStyle = '#f2ede2';
    g.beginPath();
    g.arc(300, 350, 62, 0, 7);
    g.fill();
    t('עונת התיאטרון', 560, 62, '#1c1b1f');
    t('2026-2027', 640, 54, '#b3261e');
  }
}
