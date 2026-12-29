// What the shops sell tonight. Which shop is where, and what kind of shop it is, comes from the municipal registers;
// the goods are the same goods, only awake: tea pours itself, boots walk, a pet shop keeps small dragons.
import { coarse } from './detail.js';
import { behind } from './city.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex } from './env.js';
import { skin } from './skin.js';

/* ---------- the workbench: every part carries its colour and the way it moves ---------- */
// moves: 0 still, 1 spin, 2 pour, 3 stream, 4 circle around the pivot, 5 flap, 6 walk, 7 snip, 8 sway, 9 rise and fade, 10 dance, 11 knock, 12 fill, 13 cog, 14 drift
const TITLES = [],
  uvOf = (t) => {
    let i = TITLES.indexOf(t);
    if (i < 0) i = TITLES.push(t) - 1;
    return i;
  },
  ROWS = 26,
  V3 = THREE.Vector3;
const P = (g, c, k = 0, at = [0, 0, 0], ph = 0, bob = 0, s = 1, glow = 0, title = null) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count,
    o = new THREE.Color(c),
    C = new Float32Array(n * 3),
    M = new Float32Array(n * 4),
    E = new Float32Array(n * 4),
    uv = g.attributes.uv,
    T = new Float32Array(n * 2),
    r = title === null ? 0 : uvOf(title) + 1;
  for (let i = 0; i < n; i++) {
    C.set([o.r, o.g, o.b], i * 3);
    M.set([k, ...at], i * 4);
    E.set([ph, bob, s, glow], i * 4);
    T.set(title === null ? [0.5, 1 - 0.5 / ROWS] : [uv.getX(i), 1 - (r + 1 - uv.getY(i)) / ROWS], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('mo', new THREE.BufferAttribute(M, 4));
  g.setAttribute('me', new THREE.BufferAttribute(E, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  return g;
};
const ball = (r, x, y, z, a = 1, b = 1, c = 1, n = 12) =>
    new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(a, b, c).translate(x, y, z),
  box = (a, b, c, x, y, z) => new THREE.BoxGeometry(a, b, c).translate(x, y, z),
  cyl = (a, b, h, x, y, z, n = 12) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z),
  ring = (r, t, x, y, z, n = 18) => new THREE.TorusGeometry(r, t, 6, n).translate(x, y, z),
  cone = (r, h, x, y, z, n = 8) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const lathe = (p, x, y, z, n = 18) =>
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      n,
    ).translate(x, y, z),
  tube = (p, r, n = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new V3(...q))), n, r, 6);
// a flat outline with a little thickness, bent like a wing
const leaf = (pts, x, y, z, d = 0.008) => {
  const s = new THREE.Shape(pts.map((q) => new THREE.Vector2(...q)));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }).translate(x, y, z);
};
const GOLD = '#e0ac58',
  WOOD = '#5b3420',
  RED = '#b5322f',
  TEAL = '#2b8c86',
  CREAM = '#f3e4c6';
const wings = (x, y, z, k, c, ph, bob) =>
  [-1, 1].map((s) =>
    P(
      leaf(
        [
          [0, 0],
          [s * 0.1, 0.1],
          [s * 0.24, 0.13],
          [s * 0.2, 0.05],
          [s * 0.21, -0.01],
          [s * 0.13, 0.0],
          [s * 0.11, -0.05],
          [s * 0.05, -0.02],
        ].map((q) => q.map((v) => v * k)),
        x,
        y,
        z,
      ),
      c,
      5,
      [x, y, z],
      ph,
      bob,
      s,
    ),
  );

/* ---------- the goods. x along the counter (-.8 .. .8), y from the ground, z towards the street ---------- */
const T0 = 0.92;
const pot = (x, y, z, c, ph) => {
  const at = [x + 0.1, y + 0.42, z],
    g = (q) => q.translate(x, y + 0.3, z);
  return [
    P(
      g(
        lathe(
          [
            [0, 0],
            [0.07, 0],
            [0.105, 0.05],
            [0.1, 0.11],
            [0.06, 0.16],
            [0.055, 0.17],
            [0.02, 0.195],
            [0.018, 0.21],
            [0.028, 0.225],
            [0, 0.24],
          ],
          0,
          0,
          0,
        ),
      ),
      c,
      2,
      at,
      ph,
      0.02,
    ),
    P(
      g(
        tube(
          [
            [0.09, 0.05, 0],
            [0.15, 0.08, 0],
            [0.18, 0.15, 0],
            [0.215, 0.165, 0],
          ],
          0.014,
        ),
      ),
      c,
      2,
      at,
      ph,
      0.02,
    ),
    P(
      g(
        tube(
          [
            [-0.085, 0.13, 0],
            [-0.16, 0.14, 0],
            [-0.16, 0.05, 0],
            [-0.095, 0.04, 0],
          ],
          0.009,
        ),
      ),
      c,
      2,
      at,
      ph,
      0.02,
    ),
    P(
      g(
        ring(0.103, 0.006, 0, 0, 0)
          .rotateX(Math.PI / 2)
          .translate(0, 0.07, 0),
      ),
      GOLD,
      2,
      at,
      ph,
      0.02,
    ),
  ];
};
export const cup = (x, y, z, c, ph, tea = '#c4752a') => [
  P(
    lathe(
      [
        [0, 0.006],
        [0.03, 0.006],
        [0.045, 0.03],
        [0.052, 0.085],
        [0.048, 0.085],
        [0.04, 0.03],
        [0, 0.016],
      ],
      x,
      y,
      z,
    ),
    c,
  ),
  P(ring(0.02, 0.005, x - 0.062, y + 0.045, z), c),
  P(cyl(0.075, 0.06, 0.01, x, y + 0.004, z), c),
  P(cyl(0.047, 0.036, 0.062, x, y + 0.047, z), tea, 12, [x, y + 0.016, z], ph, 0, 1, 0.3),
];
const pour = (x, y, z, c, ph, tea) => [
  ...pot(x - 0.2, y, z, c, ph),
  ...cup(x + 0.1, y, z, CREAM, ph, tea),
  P(cyl(0.007, 0.009, 0.36, x + 0.1, y + 0.23, z, 6), tea || '#c4752a', 3, [x + 0.1, y + 0.05, z], ph, 0, 1, 0.5),
  ...[0, 1, 2].map((i) =>
    P(ball(0.022, x + 0.1, y + 0.1, z, 1, 1, 1, 6), '#fff3df', 9, [x + 0.1, y + 0.1, z], ph + i * 0.33, 0.34, 1, 0.5),
  ),
];
const bread = (x, y, z, ph) => [
  P(
    new THREE.TorusGeometry(0.075, 0.034, 8, 12, 4).rotateX(-1.2).translate(x, y, z),
    '#d28a3a',
    14,
    [x, y, z],
    ph,
    0.05,
  ),
  ...wings(x, y + 0.02, z, 0.75, '#fff4dc', ph, 0.05),
];
const bottle = (x, y, z, c, ph, h = 1) => [
  P(
    lathe(
      [
        [0, 0],
        [0.055, 0],
        [0.062, 0.03],
        [0.058, 0.09 * h],
        [0.02, 0.14 * h],
        [0.018, 0.19 * h],
        [0.026, 0.2 * h],
      ],
      x,
      y,
      z,
    ),
    c,
    0,
    [0, 0, 0],
    ph,
    0,
    1,
    0.55,
  ),
  P(cyl(0.018, 0.02, 0.035, x, y + 0.21 * h, z, 8), '#8a5a34'),
  ...[0, 1, 2].map((i) =>
    P(
      ball(0.013, x + (i - 1) * 0.012, y + 0.2 * h, z, 1, 1, 1, 6),
      c,
      9,
      [x, y + 0.2 * h, z],
      ph + i * 0.33,
      0.3,
      1,
      1,
    ),
  ),
];
const fish = (x, y, z, c, ph, r) => {
  const a = [x, y, z],
    X = x + r;
  return [
    P(ball(0.045, X, y, z, 0.5, 0.85, 2, 10), c, 4, a, ph, 0.05, 1, 0.25),
    P(
      cone(0.045, 0.08, 0, 0, 0, 4)
        .scale(0.3, 1, 1)
        .rotateX(Math.PI / 2)
        .translate(X, y, z - 0.115),
      c,
      4,
      a,
      ph,
      0.05,
      1,
      0.25,
    ),
    P(ball(0.075, X, y, z, 1, 1, 1.5, 12), '#bfeee8', 4, a, ph, 0.05, 1, 2),
  ];
};
const boot = (x, z, c, ph) => {
  const y = T0;
  return [
    P(cyl(0.05, 0.046, 0.17, x, y + 0.13, z, 10), c, 6, [x, y, z], ph),
    P(ball(0.055, x, y + 0.035, z + 0.045, 0.95, 0.75, 1.75), c, 6, [x, y, z], ph),
    P(box(0.1, 0.018, 0.2, x, y + 0.006, z + 0.04), '#2a1710', 6, [x, y, z], ph),
    P(
      ring(0.051, 0.009, 0, 0, 0)
        .rotateX(Math.PI / 2)
        .translate(x, y + 0.215, z),
      GOLD,
      6,
      [x, y, z],
      ph,
    ),
    P(box(0.03, 0.02, 0.012, x, y + 0.1, z + 0.053), GOLD, 6, [x, y, z], ph),
  ];
};
const dragon = (x, y, z, c, ph) => {
  const b = 0.035,
    a = [x, y, z],
    m = 14,
    t = (q) => P(q, c, m, a, ph, b);
  return [
    t(ball(0.075, x, y, z, 1.45, 1, 0.95)),
    t(ball(0.052, x + 0.14, y + 0.1, z, 1.25, 0.9, 0.9)),
    t(
      tube(
        [
          [x + 0.06, y + 0.03, z],
          [x + 0.11, y + 0.06, z],
          [x + 0.13, y + 0.09, z],
        ],
        0.03,
        6,
      ),
    ),
    t(
      tube(
        [
          [x - 0.08, y, z],
          [x - 0.18, y - 0.03, z + 0.02],
          [x - 0.25, y + 0.04, z + 0.04],
          [x - 0.27, y + 0.12, z + 0.02],
        ],
        0.016,
        14,
      ),
    ),
    t(cone(0.028, 0.05, x - 0.27, y + 0.14, z + 0.02, 4)),
    P(ball(0.05, x + 0.02, y - 0.03, z, 1.5, 0.8, 0.85), '#ffd98a', m, a, ph, b),
    ...[-1, 1].flatMap((s) => [
      P(ball(0.012, x + 0.175, y + 0.118, z + s * 0.034), '#1b0e08', m, a, ph, b),
      P(cone(0.012, 0.05, x + 0.11, y + 0.155, z + s * 0.025, 5), CREAM, m, a, ph, b),
      t(ball(0.022, x + 0.05, y - 0.075, z + s * 0.045, 1, 1.4, 1, 8)),
      t(ball(0.022, x - 0.06, y - 0.075, z + s * 0.045, 1, 1.4, 1, 8)),
    ]),
    ...[0, 1, 2, 3].map((i) => t(cone(0.016, 0.035, x + 0.07 - i * 0.05, y + 0.085 - (i > 2 ? 0.02 : 0), z, 4))),
    ...[-1, 1].map((s) =>
      P(
        leaf(
          [
            [0, 0],
            [-0.02, 0.13],
            [0.07, 0.22],
            [0.09, 0.13],
            [0.13, 0.12],
            [0.1, 0.05],
            [0.12, 0.0],
          ].map(([p, q]) => [p, q * 1.1]),
          0,
          0,
          0,
        )
          .rotateX(s * 0.55)
          .translate(x - 0.02, y + 0.05, z + s * 0.05),
        '#e8722a',
        15,
        [x, y + 0.05, z + s * 0.05],
        ph,
        b,
        s,
      ),
    ),
    P(
      cone(0.02, 0.09, 0, 0, 0, 6)
        .rotateZ(-Math.PI / 2)
        .translate(x + 0.27, y + 0.09, z),
      '#ffb23e',
      16,
      [x + 0.21, y + 0.09, z],
      ph,
      b,
      1,
      3,
    ),
  ];
};
export const cat = (x, y, z, c, ph) => {
  const a = [x, y, z],
    t = (q, k = c) => P(q, k, 14, a, ph, 0.012);
  return [
    t(ball(0.08, x, y + 0.07, z, 0.9, 1.15, 0.9)),
    t(ball(0.062, x, y + 0.2, z + 0.03)),
    ...[-1, 1].flatMap((s) => [
      t(cone(0.024, 0.055, x + s * 0.035, y + 0.262, z + 0.03, 4)),
      P(ball(0.013, x + s * 0.024, y + 0.208, z + 0.083), '#bff56a', 14, a, ph, 0.012, 1, 1.4),
      t(ball(0.024, x + s * 0.04, y + 0.012, z + 0.06, 1, 0.7, 1.4, 8), CREAM),
    ]),
    t(ball(0.02, x, y + 0.184, z + 0.088, 1.2, 0.8, 0.8, 8), CREAM),
    P(
      tube(
        [
          [x - 0.05, y + 0.03, z - 0.05],
          [x - 0.15, y + 0.04, z - 0.04],
          [x - 0.18, y + 0.14, z - 0.02],
          [x - 0.13, y + 0.22, z],
        ],
        0.014,
        12,
      ),
      c,
      8,
      [x - 0.05, y, z],
      ph,
      0.1,
    ),
    ...wings(x, y + 0.12, z - 0.06, 0.85, '#fff4dc', ph, 0.012),
  ];
};
const hare = (x, y, z, c, ph) => {
  const a = [x, y, z],
    t = (q, k = c) => P(q, k, 6, a, ph);
  return [
    t(ball(0.075, x, y + 0.07, z, 1, 1, 1.25)),
    t(ball(0.052, x, y + 0.17, z + 0.06)),
    ...[-1, 1].flatMap((s) => [
      t(ball(0.018, x + s * 0.025, y + 0.26, z + 0.045, 0.8, 3.4, 0.5, 8)),
      t(ball(0.009, x + s * 0.036, y + 0.185, z + 0.1), '#1b0e08'),
      t(
        tube(
          [
            [x + s * 0.02, y + 0.21, z + 0.07],
            [x + s * 0.06, y + 0.27, z + 0.08],
            [x + s * 0.07, y + 0.34, z + 0.07],
          ],
          0.006,
          6,
        ),
        '#c9903c',
      ),
      t(
        tube(
          [
            [x + s * 0.055, y + 0.265, z + 0.08],
            [x + s * 0.1, y + 0.3, z + 0.085],
          ],
          0.005,
          4,
        ),
        '#c9903c',
      ),
    ]),
    t(ball(0.028, x, y + 0.07, z - 0.1), CREAM),
  ];
};
const box2 = (x, y, z, c, r, ph) => [
  P(box(0.17, 0.13, 0.15, x, y, z), c, 14, [x, y, z], ph, 0.05),
  P(box(0.176, 0.134, 0.025, x, y, z), r, 14, [x, y, z], ph, 0.05),
  P(box(0.025, 0.134, 0.156, x, y, z), r, 14, [x, y, z], ph, 0.05),
  ...[-1, 1].map((s) => P(ring(0.025, 0.008, x + s * 0.026, y + 0.08, z), r, 14, [x, y, z], ph, 0.05)),
  ...wings(x, y + 0.05, z - 0.03, 1, '#fff4dc', ph, 0.05),
];
const book = (x, y, z, c, ph) =>
  [-1, 1].flatMap((s) => [
    P(box(0.13, 0.01, 0.17, x + s * 0.068, y, z), c, 5, [x, y, z], ph, 0.06, s * 0.6),
    P(box(0.12, 0.016, 0.155, x + s * 0.063, y + 0.012, z), CREAM, 5, [x, y, z], ph, 0.06, s * 0.6),
  ]);

export const SETS = {
  tea: [
    'SELF-POURING TEA',
    () => [
      ...pour(-0.42, T0, 0.02, '#2f7f8c', 0),
      ...pour(0.28, T0, 0, '#a83a3a', 0.5, '#4a2412'),
      ...cup(0.7, T0, 0.04, GOLD, 0.2),
    ],
  ],
  bakery: [
    'CATCH YOUR OWN PASTRY',
    () => [
      P(
        lathe(
          [
            [0, 0],
            [0.2, 0],
            [0.27, 0.06],
            [0.26, 0.06],
            [0.19, 0.012],
          ],
          -0.35,
          T0,
          0,
        ),
        '#a86a3a',
      ),
      P(ball(0.07, -0.42, T0 + 0.08, 0, 1.4, 0.8, 0.8), '#d28a3a'),
      P(ball(0.07, -0.29, T0 + 0.09, 0.03, 0.8, 0.8, 1.4), '#c47a2e'),
      ...bread(-0.35, 1.42, 0.04, 0),
      ...bread(0.12, 1.6, 0, 0.35),
      ...bread(0.55, 1.38, 0.05, 0.7),
      P(cyl(0.16, 0.16, 0.02, 0.4, T0 + 0.01, 0, 20), '#e2b56a'),
      P(cyl(0.14, 0.14, 0.008, 0.4, T0 + 0.025, 0, 20), RED),
    ],
  ],
  soup: [
    'SOUP STIRS ITSELF',
    () => [
      P(
        lathe(
          [
            [0, 0],
            [0.17, 0],
            [0.2, 0.05],
            [0.2, 0.22],
            [0.215, 0.23],
            [0.19, 0.23],
            [0.18, 0.06],
          ],
          -0.25,
          T0,
          0,
          22,
        ),
        '#8a5230',
      ),
      P(cyl(0.185, 0.185, 0.01, -0.25, T0 + 0.19, 0, 20), '#e08a2a', 0, [0, 0, 0], 0, 0, 1, 0.5),
      P(box(0.018, 0.4, 0.012, -0.16, T0 + 0.36, 0), '#c79055', 4, [-0.25, T0 + 0.3, 0], 0, 0),
      ...[0, 1, 2, 3].map((i) =>
        P(
          ball(0.03, -0.25 + (i - 1.5) * 0.05, T0 + 0.25, 0, 1, 1, 1, 7),
          '#fff3df',
          9,
          [-0.25, T0 + 0.25, 0],
          i * 0.25,
          0.5,
          1,
          0.5,
        ),
      ),
      ...[0, 1, 2].map((i) =>
        P(
          lathe(
            [
              [0, 0],
              [0.06, 0],
              [0.105, 0.025],
              [0.1, 0.027],
              [0.055, 0.01],
            ],
            0.5,
            1.25 + i * 0.14,
            0,
          ),
          CREAM,
          1,
          [0.5, 1.2, 0],
          i * 0.3,
          0.03,
        ),
      ),
      ...[0, 1].map((i) =>
        P(
          lathe(
            [
              [0, 0],
              [0.05, 0],
              [0.09, 0.06],
              [0.083, 0.06],
              [0.045, 0.012],
            ],
            0.32 + i * 0.3,
            T0,
            0.08,
          ),
          i ? TEAL : RED,
        ),
      ),
    ],
  ],
  fish: [
    'FRESH FISH, STILL ARGUING',
    () => [
      P(box(1.3, 0.05, 0.34, 0, T0 + 0.02, 0), '#cfe7ea', 0, [0, 0, 0], 0, 0, 1, 0.2),
      ...Array.from({ length: 12 }, (_, i) =>
        P(
          new THREE.IcosahedronGeometry(0.045, 0).translate(-0.58 + i * 0.105, T0 + 0.05, ((i % 3) - 1) * 0.1),
          '#e8fbff',
          0,
          [0, 0, 0],
          0,
          0,
          1,
          0.25,
        ),
      ),
      ...fish(-0.3, 1.32, 0, '#ff8a4a', 0, 0.2),
      ...fish(0.3, 1.45, 0, '#59c9bd', 0.4, 0.24),
      ...fish(0, 1.66, 0, '#c9a2ff', 0.7, 0.3),
    ],
  ],
  meat: [
    'SAUSAGES, TRAINED',
    () => [
      P(box(1.2, 0.03, 0.34, 0, T0 + 0.015, 0), '#c79a68'),
      ...Array.from({ length: 9 }, (_, i) =>
        P(
          ball(0.034, -0.4 + i * 0.1, 1.3 + Math.sin(i * 0.9) * 0.12, 0, 1.7, 1, 1, 9),
          '#a8402f',
          8,
          [-0.4 + i * 0.1, 1.0, 0],
          i * 0.06,
          0.16,
        ),
      ),
      P(ball(0.012, 0.47, 1.42, 0.03), '#1b0e08', 8, [0.4, 1, 0], 0.48, 0.16),
      P(
        tube(
          [
            [-0.55, T0, 0],
            [-0.52, 1.1, 0],
            [-0.44, 1.28, 0],
          ],
          0.01,
        ),
        CREAM,
        8,
        [-0.5, 1, 0],
        0,
        0.1,
      ),
    ],
  ],
  fruit: [
    'FRUIT THAT JUGGLES',
    () => [
      ...[-0.5, 0.5].flatMap((x) => [
        P(
          lathe(
            [
              [0, 0],
              [0.17, 0],
              [0.22, 0.1],
              [0.21, 0.1],
              [0.16, 0.012],
            ],
            x,
            T0,
            0,
          ),
          '#a86a3a',
        ),
        ...[0, 1, 2, 3, 4].map((i) =>
          P(
            ball(0.05, x + Math.cos(i * 1.26) * 0.1, T0 + 0.11, Math.sin(i * 1.26) * 0.1),
            x < 0 ? '#ff8416' : '#8fae3a',
          ),
        ),
        P(ball(0.05, x, T0 + 0.17, 0), x < 0 ? '#ff8416' : RED),
      ]),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        P(
          ball(0.048, 0.24, 1.45, 0),
          ['#ff8416', '#f2c832', '#b5322f', '#8fae3a', '#7a3b8c', '#ff8416'][i],
          17,
          [0, 1.45, 0],
          i / 6,
          0.1,
          1,
          0.12,
        ),
      ),
    ],
  ],
  sweets: [
    'SWEETS THAT GIGGLE',
    () => [
      ...[-0.6, -0.4, -0.2, 0].flatMap((x, i) => [
        P(cyl(0.006, 0.006, 0.3, x, T0 + 0.15, 0, 5), CREAM, 8, [x, T0, 0], i * 0.2, 0.3),
        P(
          cyl(0.075, 0.075, 0.025, 0, 0, 0, 18)
            .rotateX(Math.PI / 2)
            .translate(x, T0 + 0.36, 0),
          ['#ff6f91', '#59e0cf', '#ffc75a', '#b98cff'][i],
          8,
          [x, T0, 0],
          i * 0.2,
          0.3,
          1,
          0.25,
        ),
        P(ring(0.045, 0.011, x, T0 + 0.36, 0.014), CREAM, 8, [x, T0, 0], i * 0.2, 0.3),
      ]),
      P(
        lathe(
          [
            [0, 0],
            [0.12, 0],
            [0.14, 0.04],
            [0.14, 0.24],
            [0.09, 0.3],
            [0.1, 0.32],
          ],
          0.42,
          T0,
          0,
        ),
        '#d9f2ef',
        0,
        [0, 0, 0],
        0,
        0,
        1,
        2,
      ),
      ...Array.from({ length: 16 }, (_, i) =>
        P(
          ball(0.03, 0.42 + Math.cos(i * 2.4) * 0.08, T0 + 0.05 + i * 0.011, Math.sin(i * 2.4) * 0.08, 1, 1, 1, 7),
          ['#ff6f91', '#ffc75a', '#59e0cf', '#b98cff'][i % 4],
          6,
          [0.42, T0, 0],
          i * 0.13,
        ),
      ),
    ],
  ],
  dress: [
    'DRESSES THAT DANCE',
    () =>
      [-0.45, 0.1, 0.58].flatMap((x, i) => {
        const c = ['#b5325f', '#e0a23a', '#2b6f9c'][i],
          a = [x, 1.55, 0];
        return [
          P(
            lathe(
              [
                [0.045, 0.62],
                [0.1, 0.56],
                [0.085, 0.42],
                [0.07, 0.36],
                [0.12, 0.22],
                [0.2, 0],
                [0.19, 0],
                [0.06, 0.36],
              ],
              x,
              1.04,
              0,
              16,
            ).scale(1, 1, 1),
            c,
            10,
            a,
            i * 0.3,
            0.03,
          ),
          ...[-1, 1].map((s) =>
            P(
              tube(
                [
                  [x + s * 0.08, 1.6, 0],
                  [x + s * 0.17, 1.55, 0.02],
                  [x + s * 0.2, 1.62 + i * 0.03, 0.05],
                ],
                0.026,
                8,
              ),
              c,
              10,
              a,
              i * 0.3,
              0.03,
            ),
          ),
          P(
            ring(0.076, 0.009, 0, 0, 0)
              .rotateX(Math.PI / 2)
              .translate(x, 1.42, 0),
            GOLD,
            10,
            a,
            i * 0.3,
            0.03,
          ),
          P(
            ring(0.198, 0.007, 0, 0, 0, 24)
              .rotateX(Math.PI / 2)
              .translate(x, 1.045, 0),
            GOLD,
            10,
            a,
            i * 0.3,
            0.03,
          ),
        ];
      }),
  ],
  shoes: [
    'BOOTS THAT KNOW THE WAY',
    () =>
      [
        [-0.5, '#7a3320'],
        [0, '#23485e'],
        [0.5, '#6a2348'],
      ].flatMap(([x, c], i) => [...boot(x - 0.07, 0, c, i * 0.31), ...boot(x + 0.07, 0, c, i * 0.31 + 0.5)]),
  ],
  gems: [
    'TIME BY THE OUNCE',
    () => [
      ...[-0.45, 0, 0.45].flatMap((x, i) => [
        P(
          cyl(0.13, 0.13, 0.04, 0, 0, 0, 22)
            .rotateX(Math.PI / 2)
            .translate(x, 1.38, 0),
          GOLD,
          14,
          [x, 1.38, 0],
          i * 0.3,
          0.04,
        ),
        P(
          cyl(0.112, 0.112, 0.044, 0, 0, 0, 22)
            .rotateX(Math.PI / 2)
            .translate(x, 1.38, 0.002),
          CREAM,
          14,
          [x, 1.38, 0],
          i * 0.3,
          0.04,
          1,
          0.3,
        ),
        P(box(0.01, 0.085, 0.006, x, 1.415, 0.03), '#1b1210', 13, [x, 1.38, 0.03], i * 0.3, 0.04, 3),
        P(box(0.012, 0.055, 0.006, x, 1.4, 0.03), '#1b1210', 13, [x, 1.38, 0.03], i * 0.3, 0.04, -0.7),
        P(ring(0.02, 0.006, x, 1.53, 0), GOLD, 14, [x, 1.38, 0], i * 0.3, 0.04),
      ]),
      ...['#ff5a6a', '#59e0cf', '#b98cff', '#ffc75a', '#7ab8ff'].map((c, i) =>
        P(
          new THREE.OctahedronGeometry(0.04).scale(1, 1.25, 1).translate(-0.5 + i * 0.25, T0 + 0.1, 0.05),
          c,
          1,
          [-0.5 + i * 0.25, T0 + 0.1, 0.05],
          i * 0.2,
          0.02,
          1,
          0.9,
        ),
      ),
    ],
  ],
  carpet: [
    'CARPETS, TEST FLIGHTS DAILY',
    () =>
      [0, 1]
        .flatMap((i) => {
          const y = 1.25 + i * 0.36,
            c = ['#8c2230', '#1f5a6e'][i],
            a = [0, y, 0],
            z = i * -0.04;
          return [
            P(new THREE.BoxGeometry(1.1 - i * 0.2, 0.014, 0.34, 18, 1, 1).translate(0, y, z), c, 18, a, i * 0.4, 0.04),
            P(
              new THREE.BoxGeometry(0.95 - i * 0.2, 0.017, 0.25, 18, 1, 1).translate(0, y, z),
              GOLD,
              18,
              a,
              i * 0.4,
              0.04,
            ),
            P(
              new THREE.BoxGeometry(0.9 - i * 0.2, 0.02, 0.2, 18, 1, 1).translate(0, y, z),
              ['#c4503a', '#2f8a8c'][i],
              18,
              a,
              i * 0.4,
              0.04,
            ),
            ...[-1, 1].flatMap((s) =>
              Array.from({ length: 7 }, (_, k) =>
                P(box(0.05, 0.006, 0.012, s * (0.575 - i * 0.1), y, z - 0.15 + k * 0.05), CREAM, 18, a, i * 0.4, 0.04),
              ),
            ),
          ];
        })
        .concat([
          P(
            cyl(0.07, 0.07, 0.8, 0, 0, 0, 14)
              .rotateZ(Math.PI / 2)
              .translate(0, T0 + 0.07, 0),
            '#5c2f6a',
          ),
          P(
            cyl(0.072, 0.072, 0.1, 0, 0, 0, 14)
              .rotateZ(Math.PI / 2)
              .translate(-0.2, T0 + 0.07, 0),
            GOLD,
          ),
        ]),
  ],
  hair: [
    'HAIRCUTS BY THEMSELVES',
    () => [
      P(ball(0.085, 0, 1.2, 0, 0.95, 1.15, 1), '#e9c9a4'),
      P(cyl(0.035, 0.05, 0.2, 0, 1.02, 0), '#e9c9a4'),
      P(ball(0.1, 0, 1.25, -0.02, 1, 1.05, 1), '#7a3320', 8, [0, 1.15, 0], 0, 0.06),
      ...[-1, 1].map((s) => P(box(0.012, 0.2, 0.008, 0.2, 1.52, 0.04), '#dfe6ea', 7, [0.2, 1.44, 0.04], 0, 0.05, s)),
      ...[-1, 1].map((s) => P(ring(0.03, 0.008, 0.2 + s * 0.022, 1.37, 0.04), GOLD, 7, [0.2, 1.44, 0.04], 0, 0.05, s)),
      P(box(0.2, 0.03, 0.012, -0.24, 1.4, 0.05), '#2a1710', 14, [-0.24, 1.4, 0.05], 0.4, 0.06),
      ...Array.from({ length: 9 }, (_, i) =>
        P(box(0.008, 0.05, 0.01, -0.33 + i * 0.022, 1.365, 0.05), '#2a1710', 14, [-0.24, 1.4, 0.05], 0.4, 0.06),
      ),
      ...bottle(-0.55, T0, 0, '#ff7a9c', 0),
      ...bottle(0.55, T0, 0, '#59e0cf', 0.4),
    ],
  ],
  potion: [
    'POTIONS, SHAKE POLITELY',
    () =>
      [
        ['#ff5a8c', 1],
        ['#59e0cf', 1.35],
        ['#ffc04a', 0.9],
        ['#a77bff', 1.2],
        ['#8fe05a', 1],
      ].flatMap(([c, h], i) => bottle(-0.56 + i * 0.28, T0, (i % 2) * 0.06, c, i * 0.21, h)),
  ],
  garage: [
    'REPAIRS ITSELF, MOSTLY',
    () => [
      ...[
        [-0.3, 1.45, 0.17, 10, 1],
        [0.02, 1.3, 0.13, 8, -1.3],
        [-0.02, 1.62, 0.1, 7, -1.7],
      ].flatMap(([x, y, r, n, s], i) => [
        P(
          new THREE.TorusGeometry(r * 0.72, r * 0.22, 6, 22).translate(x, y, 0),
          ['#c98b3a', '#9aa4ad', '#b8653a'][i],
          13,
          [x, y, 0],
          0,
          0,
          s,
        ),
        ...Array.from({ length: n }, (_, k) =>
          P(
            box(r * 0.3, r * 0.28, 0.05, 0, r, 0)
              .rotateZ((k / n) * 6.283)
              .translate(x, y, 0),
            ['#c98b3a', '#9aa4ad', '#b8653a'][i],
            13,
            [x, y, 0],
            0,
            0,
            s,
          ),
        ),
        P(box(r * 1.4, r * 0.16, 0.03, x, y, 0), '#6d4a2a', 13, [x, y, 0], 0, 0, s),
      ]),
      P(box(0.03, 0.3, 0.02, 0.5, 1.2, 0), '#c79055', 11, [0.5, 1.06, 0], 0),
      P(box(0.15, 0.06, 0.06, 0.5, 1.36, 0), '#8b98a2', 11, [0.5, 1.06, 0], 0),
      P(box(0.22, 0.05, 0.14, 0.28, T0 + 0.03, 0), '#5b646b'),
      P(cyl(0.01, 0.01, 0.24, 0.62, T0 + 0.02, 0.08, 6).rotateX(0), '#9aa4ad'),
    ],
  ],
  wood: [
    'CHAIRS THAT FOLLOW YOU HOME',
    () =>
      [-0.36, 0.36].flatMap((x, i) => {
        const c = ['#a86a3a', '#7a4426'][i],
          y = T0,
          t = (q, ph, k = 6) => P(q, c, k, [x, y, 0], ph);
        return [
          t(box(0.26, 0.03, 0.24, x, y + 0.25, 0), i * 0.5, 19),
          t(box(0.26, 0.05, 0.02, x, y + 0.56, -0.11), i * 0.5, 19),
          t(box(0.26, 0.04, 0.02, x, y + 0.44, -0.11), i * 0.5, 19),
          ...[-1, 1].flatMap((s) => [
            t(box(0.022, 0.34, 0.022, x + s * 0.115, y + 0.42, -0.11), i * 0.5, 19),
            t(box(0.024, 0.25, 0.024, x + s * 0.11, y + 0.125, 0.1), s > 0 ? 0 : 0.5),
            t(box(0.024, 0.25, 0.024, x + s * 0.11, y + 0.125, -0.1), s > 0 ? 0.5 : 0),
          ]),
        ];
      }),
  ],
  art: [
    'PAINTS WHILE YOU WAIT',
    () => [
      P(box(0.62, 0.46, 0.02, -0.1, 1.42, -0.04), CREAM),
      ...[
        [0, 0.24, '#7a4a24'],
        [0, -0.24, '#7a4a24'],
      ].map(([, y, c]) => P(box(0.68, 0.035, 0.04, -0.1, 1.42 + y, -0.03), c)),
      ...[-1, 1].map((s) => P(box(0.035, 0.5, 0.04, -0.1 + s * 0.325, 1.42, -0.03), '#7a4a24')),
      P(box(0.6, 0.16, 0.004, -0.1, 1.28, -0.026), '#2b6f8c'),
      P(ball(0.07, 0.02, 1.45, -0.03, 1, 1, 0.2), '#ff9a3e', 0, [0, 0, 0], 0, 0, 1, 0.4),
      P(box(0.05, 0.2, 0.006, -0.24, 1.43, -0.025), '#c98b5a'),
      P(cone(0.045, 0.08, -0.24, 1.56, -0.026, 4).scale(1, 1, 1), RED),
      P(cyl(0.009, 0.006, 0.26, 0.08, 1.5, 0.09, 6), '#c79055', 4, [-0.02, 1.45, 0.09], 0, 0.03, 2),
      P(cone(0.014, 0.05, 0.08, 1.355, 0.09, 6).scale(1, 1, 1), '#ff6f91', 4, [-0.02, 1.45, 0.09], 0, 0.03, 2),
      P(cyl(0.14, 0.14, 0.015, 0.52, T0 + 0.02, 0.02, 20), '#a86a3a'),
      ...['#ff5a5a', '#ffc75a', '#59c9bd', '#7a6bff', '#fff'].map((c, i) =>
        P(ball(0.026, 0.52 + Math.cos(i * 1.2) * 0.09, T0 + 0.03, 0.02 + Math.sin(i * 1.2) * 0.09, 1, 0.5, 1, 8), c),
      ),
      P(box(0.03, 0.3, 0.03, -0.1, 1.06, -0.05), '#7a4a24'),
    ],
  ],
  quill: [
    'LETTERS, WRITTEN OVERNIGHT',
    () => [
      P(box(0.5, 0.01, 0.3, -0.15, T0 + 0.01, 0.02), CREAM),
      ...[0, 1, 2, 3].map((i) =>
        P(box(0.38 - (i % 2) * 0.08, 0.003, 0.008, -0.17, T0 + 0.018, -0.08 + i * 0.05), '#2a1a3a'),
      ),
      P(
        leaf(
          [
            [0, 0],
            [0.03, 0.1],
            [0.045, 0.24],
            [0.0, 0.36],
            [-0.03, 0.22],
            [-0.02, 0.08],
          ],
          -0.08,
          T0 + 0.03,
          0.04,
        ),
        '#fff6e4',
        20,
        [-0.08, T0 + 0.02, 0.04],
        0,
        0,
      ),
      P(cyl(0.04, 0.05, 0.06, 0.24, T0 + 0.03, 0), '#1a1830'),
      ...book(0.5, 1.35, 0, RED, 0),
      ...book(-0.5, 1.5, -0.02, TEAL, 0.4),
    ],
  ],
  books: [
    'BOOKS, MIGRATING SOUTH',
    () => [
      ...book(-0.45, 1.3, 0, RED, 0),
      ...book(0.02, 1.55, 0, TEAL, 0.3),
      ...book(0.48, 1.36, 0, '#6a3b8c', 0.6),
      ...Array.from({ length: 7 }, (_, i) =>
        P(
          box(0.045 + (i % 3) * 0.01, 0.22 - (i % 2) * 0.03, 0.16, -0.35 + i * 0.075, T0 + 0.11 - (i % 2) * 0.015, 0),
          [RED, TEAL, GOLD, '#6a3b8c'][i % 4],
        ),
      ),
    ],
  ],
  pets: [
    'DRAGONS, HOUSE-TRAINED',
    () => [
      ...dragon(-0.42, 1.45, 0.02, '#2f9c7a', 0),
      ...cat(0.12, T0, 0, '#3a3340', 0.3),
      ...hare(0.52, T0, 0, '#c79a68', 0.6),
      P(
        ring(0.3, 0.008, 0, 0, 0, 26)
          .rotateX(Math.PI / 2)
          .translate(-0.42, 1.06, 0),
        GOLD,
      ),
      P(cyl(0.012, 0.012, 0.14, -0.42, T0 + 0.07, 0, 6), GOLD),
    ],
  ],
  bolt: [
    'LIGHTNING IN JARS',
    () =>
      [-0.5, 0, 0.5].flatMap((x, i) => [
        P(
          lathe(
            [
              [0, 0],
              [0.1, 0],
              [0.115, 0.03],
              [0.115, 0.26],
              [0.07, 0.32],
              [0.08, 0.34],
            ],
            x,
            T0,
            0,
          ),
          '#cfeaf2',
          0,
          [0, 0, 0],
          0,
          0,
          1,
          2,
        ),
        P(cyl(0.075, 0.075, 0.04, x, T0 + 0.35, 0), '#8a5a34'),
        P(
          leaf(
            [
              [0, 0],
              [0.05, 0.1],
              [0.015, 0.1],
              [0.05, 0.22],
              [-0.045, 0.09],
              [-0.008, 0.09],
            ],
            x,
            T0 + 0.04,
            0,
            0.01,
          ),
          ['#ffe27a', '#8fe6ff', '#ff9ad0'][i],
          21,
          [x, T0 + 0.15, 0],
          i * 0.37,
          0,
          1,
          4,
        ),
      ]),
  ],
  gifts: [
    'PARCELS DELIVER THEMSELVES',
    () => [
      ...box2(-0.45, 1.32, 0, '#c4503a', GOLD, 0),
      ...box2(0.02, 1.55, 0, TEAL, CREAM, 0.35),
      ...box2(0.48, 1.3, 0, '#6a3b8c', '#ffc75a', 0.7),
      P(box(0.24, 0.16, 0.2, -0.1, T0 + 0.08, 0), '#a86a3a'),
      P(box(0.245, 0.164, 0.03, -0.1, T0 + 0.08, 0), RED),
    ],
  ],
};
// words in the registers that tell what a place sells; the category of the register decides the rest
const WORDS = [
  ['pets', /חיות|כלבטוש|היי פט|וטרינ/],
  ['potion', /פארם|קוסמטיקה|קליניק|טבע/],
  ['shoes', /נעל/],
  ['carpet', /שטיח/],
  ['gems', /תכשיט|שענות|צורף|מתכות עדינות|עתיקות/],
  ['books', /ספרים|דפוס/],
  ['fish', /דג|דייג|פיש/],
  ['meat', /אטליז|איטליז|בשר|נקניק|שווארמה|מיט |המבורגר|burger/i],
  ['bakery', /מאפ|בייקרי|בורקס|פיצה|פיתה|לחם|כנאפה|פטיסרי|אבולעפיה|בקרי/],
  ['sweets', /ממתק|סוכרי|גליד|פיצוצ|מלבי|דולצ|ג'לידה|גולדה|קרמבו|שוקו|שייק|shake/i],
  ['tea', /קפה|caffe|cafe|ארומה|פינג'אן|אספרסו|תה /i],
  ['hair', /מספר|שיער|barb|cuts/i],
  ['wood', /נגר|רהיט|מרפד|רפדי|עץ/],
  ['garage', /מוסך|צמיג|רכב|מוטור|קרבורט|חילוף|מסגר|מתכת|אלומיניום|פלסט/],
  ['bolt', /חשמל|פנסים|פלאפון|מיזוג/],
  ['fruit', /פירות|ירקות|מרקט|מכולת|מכלת|סופר|מינימרקט|שוק/],
  ['dress', /אופנה|טקסטיל|הלבשה|גזירה/],
  ['art', /גלריה|סטודיו|פוטו/],
];
const SKIP = /מחסן|חניו|חנין|מלון|תיאטרון|מקווה|כנסיה|תחנת דלק|הובל|^\s*$/,
  BYCAT = ['soup', 'gifts', 'dress', 'garage', 'fruit', 'art', 'potion', 'quill'];
// where the register says only "food" or "shop", neighbours should not sell the same thing
const MORE = { soup: ['soup', 'tea', 'bakery', 'sweets'], gifts: ['gifts', 'books', 'potion', 'bolt', 'gems'] };
export const kindOf = (s) =>
  SKIP.test(s[5]) || !BYCAT[s[4]] ? null : (WORDS.find((w) => w[1].test(s[5])) || [BYCAT[s[4]]])[0];

export class Wares {
  constructor(scene, w, G, low, skip) {
    this.L = [];
    this.o = new THREE.Object3D();
    this.t = 0;
    this.max = low ? 26 : skin.goods ? 34 : 70;
    this.R = low ? 45 : skin.goods ? 60 : 80;
    const cell = new Map(),
      near = (x, z, d) => {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (const q of cell.get((Math.floor(x / 4) + i) * 9999 + Math.floor(z / 4) + j) || [])
              if (Math.hypot(q.x - x, q.z - z) < d) return true;
      };
    for (const s of w.signs) {
      let k = kindOf(s);
      if (!k || skip?.(s) || skin.goods?.skip(s)) continue;
      const nx = Math.sin(s[2]),
        nz = Math.cos(s[2]),
        W = s[3] / 10;
      // beside the door, not in front of it, and only where a pavement is left to walk on
      for (const a of [0.24, -0.24, 0, 0.5, -0.5]) {
        const x = s[0] / 10 + nz * W * a + nx * 0.42,
          z = s[1] / 10 - nx * W * a + nz * 0.42;
        if (
          near(x, z, 2.3) ||
          [
            [0.35, 0],
            [1.3, 0],
            [0.35, 0.8],
            [0.35, -0.8],
          ].some(([f, e]) => G.at(x + nx * f + nz * e, z + nz * f - nx * e) !== 0)
        )
          continue;
        if (MORE[k] && !skin.goods) {
          let best = 0;
          for (const e of MORE[k]) {
            let d = 40;
            for (const p of this.L) if (p.k === e) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
            if (d > best + 1) {
              best = d;
              k = e;
            }
          }
        }
        const q = { k, x, z, ry: s[2], y: 0.16, name: s[5] };
        this.L.push(q);
        const c = Math.floor(x / 4) * 9999 + Math.floor(z / 4);
        cell.has(c) ? cell.get(c).push(q) : cell.set(c, [q]);
        for (const e of [-0.55, 0, 0.55]) G.circle(x + nz * e, z - nx * e, 0.24);
        break;
      }
    }
    for (const [x, y, z, ry] of G.tables || []) this.L.push({ k: 'table', x, z, y: y + 0.02, ry });
    // the counter: dark wood, brass edge, the name of the ware on its front
    const desk = (t) => [
      P(box(1.72, 0.05, 0.46, 0, T0 - 0.025, 0), '#7a4a28'),
      P(box(1.6, 0.84, 0.38, 0, 0.43, 0), WOOD),
      P(box(1.74, 0.018, 0.48, 0, T0 - 0.055, 0), GOLD),
      P(box(1.64, 0.06, 0.42, 0, 0.03, 0), '#2e1a12'),
      ...[-1, 1].map((s) => P(box(0.05, 0.8, 0.4, s * 0.8, 0.45, 0), '#7a4a28')),
      P(new THREE.PlaneGeometry(1.46, 0.2).translate(0, 0.62, 0.196), '#ffffff', 0, [0, 0, 0], 0, 0, 1, 0.5, t),
      P(box(1.52, 0.015, 0.01, 0, 0.73, 0.194), GOLD),
      P(box(1.52, 0.015, 0.01, 0, 0.51, 0.194), GOLD),
    ];
    const sets = skin.goods
      ? skin.goods.sets()
      : Object.fromEntries(
          Object.entries(SETS).map(([k, [t, f]]) => [
            k,
            mergeGeometries([...desk(t), ...f()].map((g) => (g.index ? g.toNonIndexed() : g))),
          ]),
        );
    if (!skin.goods)
      sets.table = mergeGeometries(
        [...pour(0, 0.77, 0, '#2f7f8c', 0), ...cup(-0.02, 0.77, 0.2, CREAM, 0.5)].map((g) =>
          g.index ? g.toNonIndexed() : g,
        ),
      );
    const tex = canvasTex(1024, 1664, (g, A, H) => {
      const h = H / ROWS;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, A, h);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      TITLES.forEach((t, i) => {
        const y = (i + 1) * h;
        g.fillStyle = '#24130c';
        g.fillRect(0, y, A, h);
        g.fillStyle = '#ffd68a';
        g.font = '700 46px "Almendra","Alegreya",Georgia,serif';
        g.fillText(t, A / 2, y + h * 0.54, A * 0.94);
      });
    });
    const m = skin.goods
      ? skin.goods.mat()
      : std(
          { map: tex, vertexColors: true, roughness: 0.5, side: THREE.DoubleSide },
          {
            key: 'wares',
            vHead: `attribute vec4 mo; attribute vec4 me; varying float vGl; varying float vFd; mat2 r2(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
      float pourA(float t){ float q=fract(t); return smoothstep(.12,.26,q)*(1.-smoothstep(.62,.74,q)); }`,
            vPos: `{ float k=mo.x, ph=me.x*6.283+instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3, t=uTime, q=fract(t*.14+me.x+instanceMatrix[3].x*.31), po=pourA(q); vec3 c=mo.yzw, d=transformed-c; vGl=me.w; vFd=0.;
        if(k>.5){
          if(k<1.5) d.xz=r2(t*.9*me.z+ph)*d.xz;
          else if(k<2.5){ d.xy=r2(-.95*po)*d.xy; d.x+=-.02*po; }
          else if(k<3.5){ float o=smoothstep(.2,.27,q)*(1.-smoothstep(.6,.66,q)); d.xz*=o; d.y*=mix(0.,1.,smoothstep(.2,.3,q)); if(o<.02) d=vec3(0.); }
          else if(k<4.5) d.xz=r2(t*1.1*me.z+ph)*d.xz;
          else if(k<5.5) d.xy=r2(me.z*(.25+.65*sin(t*8.+ph)))*d.xy;
          else if(k<6.5){ float a=sin(t*4.+ph); d.y+=max(0.,a)*.07; d.z+=cos(t*4.+ph)*.03; d.yz=r2(-.25*max(0.,a))*d.yz; }
          else if(k<7.5) d.xy=r2(me.z*(.22+.2*sin(t*6.+ph)))*d.xy;
          else if(k<8.5) d.xy=r2(me.y*sin(t*1.9+ph))*d.xy;
          else if(k<9.5){ float u=fract(t*.35+me.x+instanceMatrix[3].z*.17); d*=sin(u*3.1416)*(1.+u); d.y+=u*me.y; d.x+=sin(u*7.+ph)*.03; }
          else if(k<10.5){ float a=t*1.5+ph; d.xz=r2(sin(a)*.9)*d.xz; d.xy=r2(.12*sin(a*2.))*d.xy; d.xz*=1.+max(0.,-d.y)*.5*abs(cos(a)); d.x+=.05*sin(a); }
          else if(k<11.5){ float u=fract(t*.8+ph*.1); d.xy=r2(1.15*(u<.7?1.-smoothstep(0.,.6,u)*1.:smoothstep(.7,.78,u)*0.+smoothstep(.78,1.,u)))*d.xy; }
          else if(k<12.5) d.y*=.15+.85*smoothstep(.24,.62,q)*(1.-smoothstep(.86,1.,q));
          else if(k<13.5) d.xy=r2(-t*.8*me.z)*d.xy;
          else if(k<14.5){ d.xz=r2(.35*sin(t*.8+ph))*d.xz; }
          else if(k<15.5) d.yz=r2(me.z*(.3+.55*sin(t*7.+ph)))*d.yz;
          else if(k<16.5){ float u=fract(t*.23+ph*.1); d*=smoothstep(.8,.84,u)*(1.-smoothstep(.94,1.,u))*(1.+.25*sin(t*40.)); }
          else if(k<17.5){ float a=t*1.6+ph; d=position-vec3(.24,c.y,0.)+vec3(cos(a)*.36,sin(a)*.3,sin(a*.5)*.04); }
          else if(k<18.5) d.y+=.035*sin(d.x*7.-t*2.6+ph);
          else if(k<19.5) d.y+=abs(sin(t*2.+ph))*.03;
          else if(k<20.5){ d.xy=r2(-.45+.12*sin(t*9.))*d.xy; d.x+=.15*sin(t*.9); d.z+=.05*sin(t*7.); }
          else { d.x+=.02*sin(t*31.+ph); d*=.75+.35*step(.2,fract(sin(floor(t*9.)+ph)*43.7)); }
          if(k<8.5&&k>7.5||k>8.5&&k<9.5){} else if(k<1.5||k>1.5&&k<2.5||k>3.5&&k<5.5||k>6.5) d.y+=me.y*sin(t*1.6+ph*(k>4.5&&k<5.5?1.:1.));
          transformed=c+d; } }`,
            fHead: 'varying float vGl;',
            color:
              'if(vGl>1.5&&vGl<2.5){ float f=pow(clamp(1.-abs(dot(normalize(vFogW),normalize(cross(dFdx(vFogW),dFdy(vFogW))))),0.,1.),1.5); if(fract(gl_FragCoord.x*.5+floor(gl_FragCoord.y)*.25)>.12+f*.6) discard; }',
            emissive:
              'totalEmissiveRadiance+=diffuseColor.rgb*(vGl>1.5&&vGl<2.5?.35:.06+uNight*(.3*smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz))+.07)+vGl*(.35+.65*uNight));',
          },
        );
    this.m = m;
    this.sets = {};
    for (const [k, g] of Object.entries(sets)) {
      const n = Math.min(this.max, this.L.filter((q) => q.k === k).length);
      if (!n) continue;
      const o = new THREE.InstancedMesh(g, m, n);
      o.count = 0;
      o.frustumCulled = false;
      o.castShadow = !!skin.goods;
      o.receiveShadow = true;
      scene.add(o);
      this.sets[k] = o;
      o.userData.thin = 1;
      if (skin.goods) {
        const f = (o.far = new THREE.InstancedMesh(coarse(g, 0.07), m, n));
        f.count = 0;
        f.frustumCulled = false;
        f.receiveShadow = true;
        f.userData.thin = 1;
        scene.add(f);
      }
    }
  }
  update(dt, p, hide) {
    for (const k in this.sets) {
      const o = this.sets[k];
      o.visible = !hide && o.count > 0;
      if (o.far) o.far.visible = !hide && o.far.count > 0;
    }
    if ((this.t -= dt) > 0 || hide) return;
    this.t = 0.4;
    const n = {},
      R = this.R;
    let c = 0;
    for (const q of this.L.map((q) => [Math.hypot(q.x - p.x, q.z - p.z), q])
      .filter((q) => q[0] < R)
      .sort((a, b) => a[0] - b[0])) {
      const s = q[1],
        a = this.sets[s.k],
        o = a?.far && q[0] > 11 ? a.far : a,
        i = (o && n[o.uuid]) || 0;
      if (!o || i >= o.instanceMatrix.count || behind(s.x, s.z, p, 14) || c++ >= this.max) continue;
      this.o.position.set(s.x, s.y, s.z);
      this.o.rotation.y = s.ry;
      this.o.updateMatrix();
      o.setMatrixAt(i, this.o.matrix);
      n[o.uuid] = i + 1;
    }
    for (const k in this.sets)
      for (const o of [this.sets[k], this.sets[k].far])
        if (o) {
          o.count = n[o.uuid] || 0;
          o.instanceMatrix.needsUpdate = true;
        }
  }
}
