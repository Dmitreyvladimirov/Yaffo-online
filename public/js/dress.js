// What stands out from the wall: surrounds, hoods, sills, shutters, string courses, cornices, quoins, eyebrows, downpipes, doors, flower boxes
// and washing. Every piece sits on the openings that the facade shader draws, so the same sums are done here as there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from './env.js';
import { inst } from './city.js';
import { hh, F, fr } from './hash.js';

// c: '' takes the colour of the copy; k: 0 plain, 1 leaves and cloth that move, 2 light
const P = (g, c = '', k = 0, f = 1) => {
  g = g.index ? g.toNonIndexed() : g;
  const q = new THREE.Color(c || '#ffffff').multiplyScalar(f),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    b = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    a.set([q.r, q.g, q.b], i * 3);
    b.set([c ? 1 : 0, k], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aD', new THREE.BufferAttribute(b, 2));
  g.deleteAttribute('uv');
  return g;
};
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z),
  J = (a) => mergeGeometries(a);
const ext = (pts, d, seg = 5) => {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg });
};
// a moulding: outline [z,y] drawn along x for one metre, centred
const mould = (pts, w = 1) =>
  ext(pts, w)
    .rotateY(-Math.PI / 2)
    .translate(w / 2, 0, 0);
const arcs = (r0, r1, d, n = 9) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI * i) / n;
    p.push([Math.cos(a) * r1, Math.sin(a) * r1]);
  }
  for (let i = n; i >= 0; i--) {
    const a = (Math.PI * i) / n;
    p.push([Math.cos(a) * r0, Math.sin(a) * r0]);
  }
  return ext(p, d);
};
const SHAPES = {
  jamb: () => J([P(box(0.14, 1, 0.07, 0, 0.5, 0.035)), P(box(0.05, 1, 0.1, -0.03, 0.5, 0.05), '', 0, 0.94)]),
  arch: () =>
    J([
      P(arcs(0.49, 0.64, 0.07)),
      P(arcs(0.63, 0.71, 0.12), '', 0, 1.05),
      P(
        ext(
          [
            [-0.09, 0.47],
            [0.09, 0.47],
            [0.14, 0.8],
            [-0.14, 0.8],
          ],
          0.17,
        ),
        '',
        0,
        1.08,
      ),
      P(box(0.22, 0.09, 0.15, -0.59, -0.04, 0.07), '', 0, 1.06),
      P(box(0.22, 0.09, 0.15, 0.59, -0.04, 0.07), '', 0, 1.06),
    ]),
  hood: () =>
    J([
      P(
        mould(
          [
            [0, 0],
            [0.1, 0],
            [0.12, 0.07],
            [0.24, 0.12],
            [0.26, 0.19],
            [0, 0.24],
          ],
          1.46,
        ),
        '',
        0,
        1.06,
      ),
      P(box(1.3, 0.16, 0.06, 0, -0.09, 0.03)),
      ...[-0.6, 0.6].map((x) =>
        P(
          mould(
            [
              [0, 0],
              [0.17, 0],
              [0.15, -0.12],
              [0.05, -0.26],
              [0, -0.28],
            ],
            0.1,
          ).translate(x, 0, 0),
          '',
          0,
          0.96,
        ),
      ),
    ]),
  gable: () =>
    J([
      P(
        ext(
          [
            [-0.76, 0],
            [0.76, 0],
            [0.76, 0.07],
            [0, 0.42],
            [-0.76, 0.07],
          ],
          0.1,
        ),
      ),
      P(
        ext(
          [
            [-0.8, 0.05],
            [0, 0.42],
            [0.8, 0.05],
            [0.8, 0.13],
            [0, 0.52],
            [-0.8, 0.13],
          ],
          0.22,
        ),
        '',
        0,
        1.07,
      ),
      P(box(1.52, 0.08, 0.2, 0, 0.03, 0.1), '', 0, 1.05),
      P(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12).rotateX(Math.PI / 2).translate(0, 0.2, 0.12), '', 0, 0.9),
    ]),
  sill: () =>
    J([
      P(
        mould(
          [
            [0, -0.02],
            [0.16, -0.02],
            [0.18, 0.03],
            [0.18, 0.08],
            [0, 0.1],
          ],
          1.36,
        ),
        '',
        0,
        1.08,
      ),
      ...[-0.5, 0.5].map((x) =>
        P(
          mould(
            [
              [0, 0],
              [0.12, 0],
              [0.1, -0.09],
              [0, -0.17],
            ],
            0.1,
          ).translate(x, -0.02, 0),
          '',
          0,
          0.95,
        ),
      ),
    ]),
  slab: () =>
    P(
      mould([
        [0, 0],
        [0.92, 0],
        [1, 0.1],
        [1, 0.9],
        [0, 1],
      ]),
      '',
      0,
      1.05,
    ),
  // one leaf hangs on its hinge at x = 0 and spreads to +x
  leaf: () =>
    J([
      P(box(0.46, 1, 0.02, 0.24, 0.5, 0), '', 0, 0.62),
      ...[0.02, 0.46].map((x) => P(box(0.05, 1, 0.045, x, 0.5, 0))),
      ...[0.02, 0.5, 0.98].map((y) => P(box(0.46, 0.035, 0.045, 0.24, y, 0))),
      ...Array.from({ length: 16 }, (_, i) => P(box(0.38, 0.026, 0.03, 0.24, 0.055 + i * 0.0585, 0.004), '', 0, 0.92)),
    ]),
  cornice: () =>
    J([
      P(
        mould([
          [0, 0],
          [0.08, 0.02],
          [0.1, 0.12],
          [0.24, 0.2],
          [0.3, 0.3],
          [0.38, 0.33],
          [0.38, 0.42],
          [0, 0.46],
        ]),
        '',
        0,
        1.07,
      ),
      P(box(1, 0.06, 0.06, 0, -0.03, 0.03), '', 0, 0.97),
      ...[-0.375, -0.125, 0.125, 0.375].map((x) => P(box(0.11, 0.11, 0.1, x, 0.07, 0.12), '', 0, 1.02)),
    ]),
  belt: () =>
    P(
      mould([
        [0, 0],
        [0.05, 0.02],
        [0.08, 0.1],
        [0.08, 0.17],
        [0, 0.2],
      ]),
      '',
      0,
      1.05,
    ),
  quoin: () =>
    J([
      P(box(0.55, 0.37, 0.055, 0.22, 0.19, 0.0275), '', 0, 1.06),
      P(box(0.35, 0.37, 0.055, 0.12, 0.59, 0.0275), '', 0, 1.02),
    ]),
  quoinR: () =>
    J([
      P(box(0.35, 0.37, 0.055, -0.12, 0.19, 0.0275), '', 0, 1.06),
      P(box(0.55, 0.37, 0.055, -0.22, 0.59, 0.0275), '', 0, 1.02),
    ]),
  fin: () =>
    P(
      mould([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]),
      '',
      0,
      0.98,
    ),
  pipe: () => J([P(new THREE.CylinderGeometry(0.045, 0.045, 1, 7).translate(0, 0.5, 0.085), '#8d8a82')]),
  hopper: () =>
    J([
      P(new THREE.CylinderGeometry(0.13, 0.06, 0.2, 6).translate(0, 0, 0.12), '#7d7a73'),
      P(box(0.24, 0.04, 0.24, 0, 0.11, 0.12), '#8d8a82'),
    ]),
  door: () =>
    J([
      P(box(1.9, 2.86, 0.06, 0, 1.43, 0.03)),
      ...[-0.66, 0.66].map((x) => P(box(0.2, 2.35, 0.16, x, 1.17, 0.08), '', 0, 1.07)),
      P(
        mould(
          [
            [0, 0],
            [0.16, 0],
            [0.2, 0.08],
            [0.36, 0.14],
            [0.36, 0.24],
            [0, 0.27],
          ],
          1.72,
        ).translate(0, 2.35, 0),
        '',
        0,
        1.1,
      ),
      P(box(1.12, 0.4, 0.02, 0, 2.13, 0.08), '#ffb765', 2),
      ...[-0.28, 0, 0.28].map((x) => P(box(0.03, 0.4, 0.03, x, 2.13, 0.09), '#2b241d')),
      P(box(1.12, 0.06, 0.06, 0, 1.92, 0.09), '#3b2a1c'),
      ...[-0.28, 0.28].flatMap((x) => [
        P(box(0.54, 1.9, 0.05, x, 0.95, 0.075), '#5a3a22'),
        P(box(0.4, 0.55, 0.03, x, 1.5, 0.105), '#6d4a2c'),
        P(box(0.4, 0.72, 0.03, x, 0.52, 0.105), '#6d4a2c'),
        P(box(0.32, 0.47, 0.02, x, 1.5, 0.122), '#4d3120'),
        P(box(0.32, 0.64, 0.02, x, 0.52, 0.122), '#4d3120'),
      ]),
      P(new THREE.TorusGeometry(0.055, 0.014, 5, 12).translate(-0.09, 1.06, 0.13), '#c79a45'),
      P(new THREE.SphereGeometry(0.03, 7, 5).translate(0.09, 1.06, 0.13), '#c79a45'),
      P(box(1.7, 0.13, 0.55, 0, 0.065, 0.27), '#b9ac97'),
      P(box(1.42, 0.13, 0.3, 0, 0.19, 0.15), '#c4b8a3'),
      ...[-0.9, 0.9].flatMap((x) => [
        P(new THREE.CylinderGeometry(0.055, 0.075, 0.2, 6).translate(x, 2.02, 0.22), '#ffc873', 2),
        P(new THREE.ConeGeometry(0.1, 0.1, 6).translate(x, 2.17, 0.22), '#2b2620'),
        P(box(0.03, 0.03, 0.22, x, 1.9, 0.11), '#2b2620'),
      ]),
    ]),
  // wooden bay with a turned lattice, as on old houses of the region; the lamp inside shows through
  bay: () => {
    const g = [P(box(1.7, 1.62, 0.04, 0, 1.0, 0.5), '#ffb25a', 2, 0.8)],
      W0 = '#6b4226',
      W1 = '#8a5a34';
    for (const x of [-0.85, 0, 0.85]) g.push(P(box(0.09, 1.95, 0.09, x, 0.98, 0.6), W0));
    for (const x of [-0.85, 0.85])
      g.push(P(box(0.05, 1.9, 0.56, x, 0.98, 0.3), W1), P(box(0.02, 1.1, 0.4, x * 1.035, 1.15, 0.32), W0));
    for (const y of [0.03, 0.62, 1.5, 1.92]) g.push(P(box(1.82, 0.08, 0.1, 0, y, 0.61), W0));
    g.push(P(box(1.7, 0.5, 0.06, 0, 0.33, 0.57), W1));
    for (const x of [-0.64, -0.21, 0.21, 0.64]) g.push(P(box(0.3, 0.34, 0.03, x, 0.33, 0.61), W0));
    for (let i = 0; i < 15; i++) {
      const x = -0.77 + i * 0.11;
      if (Math.abs(x) > 0.05) g.push(P(box(0.026, 0.82, 0.026, x, 1.06, 0.59), W1));
    }
    for (let j = 0; j < 7; j++) g.push(P(box(1.62, 0.026, 0.026, 0, 0.71 + j * 0.115, 0.595), W1));
    for (const x of [-0.43, 0.43]) g.push(P(arcs(0.26, 0.33, 0.05, 7).translate(x, 1.54, 0.56), W0));
    g.push(
      P(
        mould(
          [
            [0, 0],
            [0.72, 0],
            [0.8, 0.08],
            [0.6, 0.16],
            [0, 0.42],
          ],
          1.98,
        ).translate(0, 1.96, 0),
        '#7a3b2a',
      ),
    );
    for (const x of [-0.7, 0.7])
      g.push(
        P(
          mould(
            [
              [0, 0],
              [0.56, 0],
              [0.5, -0.14],
              [0.16, -0.42],
              [0, -0.62],
            ],
            0.11,
          ).translate(x, 0, 0),
          W0,
        ),
      );
    g.push(P(box(1.78, 0.06, 0.6, 0, -0.01, 0.31), W0));
    return J(g);
  },
  shade: () => {
    const g = [],
      C = ['#b8452f', '#efe4cd'];
    for (let i = 0; i < 8; i++) {
      const x = -0.4375 + i * 0.125,
        a = Math.hypot(0.8, 0.42);
      g.push(
        P(new THREE.PlaneGeometry(0.125, a).rotateX(-Math.PI / 2 + 0.483).translate(x, -0.21, 0.4), C[i % 2]),
        P(new THREE.CircleGeometry(0.0625, 6, Math.PI, Math.PI).translate(x, -0.42, 0.8), C[i % 2]),
      );
    }
    for (const x of [-0.49, 0.49]) g.push(P(box(0.012, 0.02, 0.8, x, -0.44, 0.4), '#4a4038'));
    return J(g);
  },
  // brass steam line with a valve and a dial
  steam: () => {
    const B = '#b07a30',
      K = '#7d4a22',
      t = (p) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            p.map((q) => new THREE.Vector3(...q)),
            false,
            'catmullrom',
            0.08,
          ),
          26,
          0.055,
          7,
        ),
      g = [
        P(
          t([
            [0, 0, 0.14],
            [0, 1.5, 0.14],
            [0, 1.62, 0.14],
            [0.12, 1.7, 0.14],
            [0.8, 1.7, 0.14],
            [0.92, 1.78, 0.14],
            [0.92, 1.9, 0.14],
            [0.92, 3.6, 0.14],
          ]),
          B,
        ),
        P(
          t([
            [0.24, 0, 0.12],
            [0.24, 1.1, 0.12],
            [0.24, 1.24, 0.12],
            [0.34, 1.32, 0.12],
            [1.04, 1.32, 0.12],
            [1.16, 1.42, 0.12],
            [1.16, 3.6, 0.12],
          ]),
          K,
        ),
      ];
    for (const [x, y] of [
      [0, 0.4],
      [0, 1.2],
      [0.92, 2.2],
      [0.92, 3.2],
      [0.24, 0.7],
      [1.16, 2.6],
    ])
      g.push(P(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8).translate(x, y, 0.13), '#8d6a3a'));
    g.push(
      P(new THREE.TorusGeometry(0.13, 0.022, 5, 14).translate(0.46, 1.7, 0.3), '#a3282a'),
      P(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6).rotateX(Math.PI / 2).translate(0.46, 1.7, 0.22), B),
      P(box(0.24, 0.025, 0.02, 0.46, 1.7, 0.3), '#a3282a'),
      P(box(0.025, 0.24, 0.02, 0.46, 1.7, 0.3), '#a3282a'),
      P(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16).rotateX(Math.PI / 2).translate(0.92, 2.62, 0.22), B),
      P(new THREE.CircleGeometry(0.125, 14).translate(0.92, 2.62, 0.262), '#ffe2ac', 2, 0.7),
      P(box(0.014, 0.1, 0.01, 0.945, 2.655, 0.27), '#2a1c10'),
    );
    return J(g);
  },
  // bougainvillea: a woody stem and a cloud of leaves and bracts, one unit is about 2 x 3.4 m
  vine: () => {
    let k = 11;
    const r = () => (k = (k * 16807) % 2147483647) / 2147483647,
      g = [
        P(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(
              [
                [0, 0, 0.08],
                [0.1, 0.9, 0.1],
                [-0.1, 1.8, 0.1],
                [0.2, 2.7, 0.12],
                [0.6, 3.3, 0.12],
              ].map((q) => new THREE.Vector3(...q)),
            ),
            12,
            0.035,
            5,
          ),
          '#5a4130',
        ),
      ];
    for (let i = 0; i < 150; i++) {
      const v = Math.pow(r(), 0.7),
        y = 0.5 + v * 2.9,
        w = 0.25 + v * 0.85,
        x = (r() + r() - 1) * w + 0.25 * v,
        z = 0.08 + r() * 0.3 * (1 - Math.abs(x) / (w + 0.4)),
        q = 0.09 + r() * 0.1,
        c =
          r() < 0.42
            ? ['#c2287e', '#d8468f', '#a51f6b'][(r() * 3) | 0]
            : ['#3d6b34', '#4f8240', '#2f5a30'][(r() * 3) | 0];
      g.push(
        P(
          new THREE.CircleGeometry(q, 5)
            .scale(1, 0.8, 1)
            .rotateX((r() - 0.5) * 1.6)
            .rotateY((r() - 0.5) * 1.8)
            .translate(x, y, z),
          c,
          1,
        ),
      );
    }
    return J(g);
  },
  // raised middle of the parapet with a round light
  crest: () =>
    J([
      P(
        ext(
          [
            [-1.5, 0],
            [1.5, 0],
            [1.5, 0.25],
            [1.05, 0.25],
            [1.05, 0.55],
            [0.62, 0.55],
            [0.45, 0.85],
            [-0.45, 0.85],
            [-0.62, 0.55],
            [-1.05, 0.55],
            [-1.05, 0.25],
            [-1.5, 0.25],
          ],
          0.18,
        ),
        '',
        0,
        1.02,
      ),
      P(new THREE.TorusGeometry(0.24, 0.045, 6, 18).translate(0, 0.47, 0.19), '#b07a30'),
      P(new THREE.CircleGeometry(0.23, 16).translate(0, 0.47, 0.19), '#ffcf86', 2, 0.7),
      ...[-1.28, 1.28].map((x) => P(new THREE.SphereGeometry(0.12, 8, 6).translate(x, 0.37, 0.09), '', 0, 1.05)),
      P(new THREE.ConeGeometry(0.07, 0.4, 6).translate(0, 1.05, 0.09), '#b07a30'),
    ]),
  flowers: () => {
    const g = [P(box(1, 0.17, 0.2, 0, 0.085, 0.13), '#8a4f33'), P(box(1.04, 0.035, 0.24, 0, 0.17, 0.13), '#9a5d3e')],
      C = ['#d9374a', '#f2a33a', '#e7e1ef', '#b54fc0', '#ff7b9c'];
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 15; i++) {
      const x = (r() - 0.5) * 0.94,
        h = 0.08 + r() * 0.2,
        z = 0.08 + r() * 0.13;
      g.push(
        P(
          new THREE.OctahedronGeometry(0.07 + r() * 0.05, 0).scale(1, 0.8, 1).translate(x, 0.17 + h * 0.5, z),
          r() < 0.5 ? '#3f7a3c' : '#5b9447',
          1,
        ),
      );
      if (i % 2) g.push(P(new THREE.OctahedronGeometry(0.045, 0).translate(x + 0.03, 0.2 + h, z + 0.04), C[i % 5], 1));
    }
    for (let i = 0; i < 5; i++)
      g.push(
        P(
          new THREE.ConeGeometry(0.05, 0.3 + r() * 0.25, 4)
            .rotateX(Math.PI)
            .translate((i - 2) * 0.2 + r() * 0.08, 0.04, 0.25),
          '#4d8a43',
          1,
        ),
      );
    return J(g);
  },
  wash: () => {
    const g = [-0.95, 0.95].map((x) => P(box(0.03, 0.03, 0.62, x, 0, 0.31), '#5d5a54')),
      C = ['#e9e2d3', '#7fa3b8', '#c9564a', '#f1ece2', '#5f7a56', '#d9a441'];
    for (const z of [0.3, 0.56]) g.push(P(box(1.9, 0.012, 0.012, 0, 0.01, z), '#d8d4ca'));
    const cloth = (x, z, w, h, c, sh) => {
      const q = new THREE.PlaneGeometry(w, h, 3, 4).translate(x, -h / 2, z);
      if (sh) {
        const p = q.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getY(i) < -h * 0.3) p.setX(i, x + (p.getX(i) - x) * 0.62);
      }
      g.push(P(q, c, 1));
    };
    cloth(-0.62, 0.56, 0.46, 0.6, C[0], 1);
    cloth(-0.08, 0.56, 0.5, 0.75, C[1]);
    cloth(0.5, 0.56, 0.46, 0.55, C[2], 1);
    cloth(-0.45, 0.3, 0.7, 0.85, C[3]);
    cloth(0.3, 0.3, 0.3, 0.5, C[4]);
    cloth(0.72, 0.3, 0.24, 0.42, C[5]);
    return J(g);
  },
};
export class Dress {
  constructor(low) {
    this.low = low;
    this.L = Object.fromEntries(Object.keys(SHAPES).map((k) => [k, []]));
  }
  // e: one wall seen from outside; a is its left end in the shader's sense, d metres along it
  wall({ ax, az, tx, tz, nx, nz, ry, L, H, fh, fl, st, sd, shop, color, arch, base, street, R, balcony }) {
    const put = (k, d, y, o = 0, sx = 1, sy = 1, sz = 1, c = color, turn = 0) =>
      this.L[k].push([ax + tx * d + nx * o, y, az + tz * d + nz * o, ry + turn, sx, sy, sz, c]);
    const n = Math.max(1, Math.floor(L / (st < 0.5 ? 2.6 : st < 1.5 ? 3.7 : st < 2.5 ? 3.1 : 3.4))),
      bw = L / n,
      top = H - 0.9,
      tone = hh(sd * 57, 21),
      light = color.clone().lerp(new THREE.Color('#f3ead8'), 0.5),
      trim = tone > 0.45 ? light : color,
      S = ['#3f6f6a', '#5b3b26', '#7f9a8c', '#2f5673', '#8c8a7d', '#6e2f2a'][Math.floor(hh(sd * 13, 5) * 6)],
      leaf = new THREE.Color(S);
    const free = (f, d) => !(shop && f * fh < 3.5),
      rich = st < 0.5 && tone > 0.25;
    // the wall as a whole
    if (st < 0.5) {
      const m = Math.max(1, Math.round(L));
      for (let i = 0; i < m; i++) put('cornice', ((i + 0.5) * L) / m, H - 0.5, 0, L / m, 1, 1, trim);
      for (let f = 1; f < fl; f++) if (f * fh > (shop ? 3.6 : 0)) put('belt', L / 2, f * fh - 0.12, 0, L, 1, 1, trim);
      if (rich)
        for (let y = shop ? 3.7 : 0.1; y < H - 1.2; y += 0.8) {
          put('quoin', 0, y, 0.002, 1, 1, 1, trim);
          put('quoinR', L, y, 0.002, 1, 1, 1, trim);
        }
    } else {
      put('slab', L / 2, H - 0.1, 0, L + 0.1, 0.16, 0.14, trim);
      if (st < 1.5 && tone > 0.3)
        for (let f = shop ? 1 : 0; f < fl; f++)
          if (f * fh + 2.6 < top) put('slab', L / 2, f * fh + 2.43, 0, L - 0.3, 0.11, 0.42, trim);
      if (st > 2.5 && tone > 0.5)
        for (let i = 1; i < n; i++) put('fin', i * bw, shop ? 3.5 : 0, 0, 0.16, top - (shop ? 3.5 : 0), 0.17, trim);
    }
    if (hh(sd * 71, 2) < 0.6 && L > 4) {
      const d = st < 0.5 ? L - 0.62 : L - 0.12,
        y = shop ? 3.5 : 0.1;
      put('pipe', d, y, 0, 1, H - 0.7 - y, 1);
      put('hopper', d, H - 0.62);
    }
    if (st > 0.5 && !shop) put('slab', L / 2, 0, 0, L + 0.06, 0.42, 0.07, trim);
    if (st > 0.5 && st < 3.5 && L > 7 && street && hh(sd * 19, 4) < 0.55)
      put('crest', L / 2, H - 0.02, -0.02, Math.min(1.5, L / 6), 1, 1, trim);
    if (st > 0.5 && st < 1.5 && tone <= 0.3)
      for (let i = 1; i < n; i++) put('fin', i * bw, shop ? 3.5 : 0, 0, 0.14, top - (shop ? 3.5 : 0), 0.13, trim);
    // entrance
    let dr = -1;
    if (!shop && !base && street && fh > 2.75 && L > 5) {
      dr = Math.min(n - 1, Math.floor(hh(sd * 33, 9) * n));
      put(
        'door',
        (dr + 0.5) * bw,
        0.02,
        0,
        Math.min(1.25, st < 0.5 ? 1 : bw / 1.95),
        Math.min(1, (fh - 0.1) / 2.9),
        1,
        trim,
      );
    }
    if (!shop && L > 5 && street)
      for (let i = 1; i < n; i++) {
        if (i - 1 === dr || i === dr) continue;
        const q = hh(sd * 83 + i * 1.7, 6);
        if (q < 0.16)
          put('vine', i * bw, 0.05, 0, 1 + fr(q * 50) * 0.5, Math.min((H - 0.4) / 3.4, 1 + fr(q * 31) * 1.1));
        else if (q > 0.9 && st > 0.5) put('steam', i * bw - 0.2, 0.05, 0, 1, Math.max(1, (H - 0.6) / 3.6));
      }
    for (let f = 0; f < fl; f++)
      for (let b = 0; b < n; b++) {
        if (!free(f) || L < 2.2 || (f === 0 && (b === dr || base))) continue;
        const Y = f * fh,
          m = (b + 0.5) * bw,
          r = hh(F(b + F(sd * 17)), F(f + F(sd * 3))),
          rc = hh(F(b + F(sd * 7)), 2);
        let w = 1,
          y0,
          y1;
        if (st < 0.5) {
          y0 = arch ? 0.55 : 0.7;
          y1 = fh - 0.5;
        } else if (st < 1.5) {
          if (rc > 0.45) {
            w = bw - 0.5;
            y0 = 1.05;
            y1 = 2.35;
          } else if (rc > 0.18) {
            w = 1.6;
            y0 = 0.95;
            y1 = 2.4;
          } else continue;
        } else if (st < 2.5) {
          w = bw - 0.8;
          y0 = 0.9;
          y1 = 2.35;
        } else {
          if (rc > 0.6 && f) continue;
          w = bw - 0.9;
          y0 = 0.5;
          y1 = 2.5;
        }
        if (Y + y1 > top + 0.05) continue;
        const open = r < (st < 0.5 ? 0.4 : 0.62),
          bal = balcony?.(f, m);
        if (st < 0.5) {
          if (arch) {
            put('arch', m, Y + y1 - 0.48, 0, 1, 1, 1, trim);
            for (const s of [-1, 1]) put('jamb', m + s * 0.565, Y + y0, 0, 1, y1 - 0.56 - y0, 1, trim);
          } else {
            for (const s of [-1, 1]) put('jamb', m + s * 0.57, Y + y0, 0, 1, y1 - y0, 1, trim);
            if (Y + y1 + 0.5 < top)
              put(rich && f === 1 && tone > 0.6 && fh > 3.5 ? 'gable' : 'hood', m, Y + y1 + 0.02, 0, 1, 1, 1, trim);
          }
          if (!bal) put('sill', m, Y + y0 - 0.1, 0, 1, 1, 1, trim);
          if (open)
            for (const s of [-1, 1])
              this.L.leaf.push([
                ax + tx * (m + s * 0.52) + nx * 0.1,
                Y + y0 + 0.02,
                az + tz * (m + s * 0.52) + nz * 0.1,
                ry + (s > 0 ? -0.22 - r * 0.5 : Math.PI + 0.22 + fr(r * 9) * 0.6),
                1,
                (arch ? y1 - 0.4 : y1) - y0 - 0.04,
                1,
                leaf,
              ]);
        } else {
          const k = hh(sd * 47 + b * 1.3, f + 2.5);
          if (f && !bal && w > 1.5 && fh > 2.65 && k < (street ? 0.15 : 0.05)) {
            put('bay', m, Y + 0.42, 0, Math.min(1.25, w / 1.75), Math.min(1, (fh - 0.55) / 2.3));
            continue;
          }
          put('slab', m, Y + y0 - 0.1, 0, w + 0.2, 0.1, 0.17, trim);
          if (k > (street ? 0.82 : 0.93) && !bal) put('shade', m, Y + y1 + 0.08, 0.02, w + 0.3);
          {
            put('slab', m, Y + y1, 0, w + 0.2, 0.14, 0.1, trim);
            for (const s of [-1, 1]) put('fin', m + s * (w / 2 + 0.05), Y + y0, 0, 0.1, y1 - y0, 0.08, trim);
          }
        }
        const q = fr(r * 37.7 + f * 0.37 + b * 0.19);
        if (bal) continue;
        if (open && q < (street ? 0.2 : 0.1))
          put('flowers', m, Y + y0 - (st < 0.5 ? 0.02 : 0.0), 0.06, st < 0.5 ? 1 : Math.min(1.5, w * 0.6));
        else if (f && st > 0.5 && q > (street ? 0.95 : 0.86) && Y + y0 > 3.4) put('wash', m, Y + y0 - 0.22, 0.1);
      }
  }
  build(scene) {
    const m = std(
      { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide },
      {
        key: 'dress',
        vHead: 'attribute vec2 aD; varying float vK; varying vec3 vC0;',
        vMain: 'vK=aD.y;\n#ifdef USE_INSTANCING_COLOR\n vColor=color*mix(instanceColor,vec3(1.),aD.x);\n#endif\n',
        vPos: '#ifdef USE_INSTANCING\n if(aD.y>.5&&aD.y<1.5){ float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3, h=max(0.,-position.y); transformed.z+=(.02+h*.16)*sin(uTime*1.7+ph+position.x*2.6+position.y*2.)+h*.05; transformed.x+=.015*sin(uTime*2.3+ph+position.y*5.); }\n#endif',
        fHead: 'varying float vK;',
        color: 'diffuseColor.rgb*=(1.-.38*uNight*uNight)*.96;',
        emissive:
          'if(vK>1.5) totalEmissiveRadiance+=diffuseColor.rgb*(.1+uNight*2.2*smoothstep(.02,.35,lampAt((cameraPosition+vFogW).xz)));',
      },
    );
    let n = 0;
    const big = {
      cornice: 150,
      crest: 160,
      bay: 100,
      vine: 80,
      steam: 60,
      shade: 80,
      slab: 110,
      fin: 110,
      belt: 90,
      pipe: 80,
      door: 90,
      quoin: 70,
      quoinR: 70,
    };
    for (const [k, l] of Object.entries(this.L)) {
      if (!l.length) continue;
      n += l.length;
      inst(
        scene,
        SHAPES[k](),
        m,
        l,
        ['cornice', 'door', 'bay', 'shade', 'hood'].includes(k),
        (big[k] || 60) * (this.low ? 0.55 : 1),
        false,
        60,
      );
    }
    this.count = n;
  }
}
