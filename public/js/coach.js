// Motor cars of about 1905-1915 as steam would have built them: an open tourer, a town car behind a riveted boiler and a delivery wagon.
// Wheels turn and steer, chimneys smoke. Paint takes the colour of the copy; brass, leather, wood and glass keep their own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from './env.js';

let Q = 1;
const q3 = (n, lo = 3) => Math.max(lo, Math.round(n * Q));
const BRASS = '#b98336',
  COPPER = '#a4552a',
  IRON = '#1d1a18',
  LEATHER = '#5c2a17',
  WOOD = '#7a4a26',
  RUBBER = '#9a917f',
  LIT = '#ffc873',
  RED = '#ff3d2e';
// m: 0 metal, 1 paint, 2 light, 3 leather, wood and rubber, 4 lit window, 5 clear glass, 6 the driver, who is only there when the car moves
const P = (g, c, m = 0, W = null) => {
  g = g.index ? g.toNonIndexed() : g;
  const k = new THREE.Color(c),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    b = new Float32Array(n).fill(m),
    w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    a.set([k.r, k.g, k.b], i * 3);
    if (W) w.set(W, i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aM', new THREE.BufferAttribute(b, 1));
  g.setAttribute('aW', new THREE.BufferAttribute(w, 4));
  g.deleteAttribute('uv');
  return g;
};
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z),
  ball = (r, x, y, z, a = 1, b = 1, c = 1, n = 12) =>
    new THREE.SphereGeometry(r, q3(n), q3(n * 0.7, 2)).scale(a, b, c).translate(x, y, z);
const tube = (p, r, n = 10, s = 6) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => V(...q))), q3(n, 4), r, q3(s)),
  rod = (a, b, r, s = 6) => {
    const A = V(...a),
      B = V(...b),
      d = B.clone().sub(A),
      g = new THREE.CylinderGeometry(r, r, d.length(), q3(s), 1, Q < 0.3);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  };
const cylX = (r, w, x, y, z, n = 18) =>
    new THREE.CylinderGeometry(r, r, w, q3(n, 5)).rotateZ(Math.PI / 2).translate(x, y, z),
  cylZ = (r, w, x, y, z, n = 18, r2 = r) =>
    new THREE.CylinderGeometry(r, r2, w, q3(n, 5)).rotateX(Math.PI / 2).translate(x, y, z),
  cylY = (r, h, x, y, z, n = 18, r2 = r) => new THREE.CylinderGeometry(r, r2, h, q3(n, 5)).translate(x, y, z);
const ringZ = (r, t, x, y, z, n = 20) => new THREE.TorusGeometry(r, t, q3(5), q3(n, 6)).translate(x, y, z),
  ringY = (r, t, x, y, z, n = 20) =>
    new THREE.TorusGeometry(r, t, q3(5), q3(n, 6)).rotateX(Math.PI / 2).translate(x, y, z),
  ringX = (r, t, x, y, z, n = 20) =>
    new THREE.TorusGeometry(r, t, q3(5), q3(n, 6)).rotateY(Math.PI / 2).translate(x, y, z);
// a side outline [z,y] given width and soft edges
const slab = (pts, w, x = 0, bev = 0.025, curve = 5) => {
  const s = new THREE.Shape();
  pts.forEach((p, i) =>
    i ? (p.length === 4 ? s.quadraticCurveTo(p[0], p[1], p[2], p[3]) : s.lineTo(p[0], p[1])) : s.moveTo(p[0], p[1]),
  );
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: w - bev * 2,
    bevelEnabled: bev > 0 && Q > 0.3,
    bevelSize: bev * 0.8,
    bevelThickness: bev,
    bevelSegments: Q > 0.8 ? 2 : 1,
    curveSegments: q3(curve, 2),
  })
    .translate(0, 0, -(w - bev * 2) / 2)
    .rotateY(-Math.PI / 2)
    .scale(1, 1, 1)
    .translate(x, 0, 0);
};
// mudguard: a thin crowned strip along a path [z,y]
const guard = (path, w, x) => {
  const c = new THREE.CatmullRomCurve3(path.map((q) => V(0, q[1], q[0]))).getPoints(q3(18, 6)),
    pos = [],
    ix = [],
    M = Q > 0.3 ? 7 : 3,
    n = c.length;
  c.forEach((p, i) => {
    const t = c[Math.min(n - 1, i + 1)]
        .clone()
        .sub(c[Math.max(0, i - 1)])
        .normalize(),
      N = V(0, t.z, -t.y);
    if (N.y < -0.2) N.negate();
    for (let k = 0; k < M; k++) {
      const u = (k / (M - 1)) * 2 - 1,
        h = 0.045 * (1 - u * u);
      pos.push(x + (u * w) / 2, p.y + N.y * h, p.z + N.z * h);
    }
    for (let k = 0; k < M; k++) {
      const u = 1 - (k / (M - 1)) * 2,
        h = 0.045 * (1 - u * u) - 0.022;
      pos.push(x + (u * w) / 2, p.y + N.y * h, p.z + N.z * h);
    }
  });
  const R = M * 2;
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < R; k++) {
      const a = i * R + k,
        b = i * R + ((k + 1) % R);
      ix.push(a, a + R, b, b, a + R, b + R);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
};
// spoked wheel; W = centre x, y, z and radius (negative radius: it steers)
const wheel = (x, z, r, steer, n = 12) => {
  const W = [x, r, z, steer ? -r : r],
    o = Math.sign(x),
    g = [
      P(
        new THREE.TorusGeometry(r - 0.045, 0.045, q3(7), q3(26, 12)).rotateY(Math.PI / 2).translate(x, r, z),
        RUBBER,
        3,
        W,
      ),
      P(
        new THREE.TorusGeometry(r - 0.1, 0.026, q3(5), q3(26, 12)).rotateY(Math.PI / 2).translate(x, r, z),
        '#ffffff',
        1,
        W,
      ),
      P(cylX(0.085, 0.16, x + o * 0.015, r, z, 14), BRASS, 0, W),
      P(ball(0.05, x + o * 0.1, r, z, 0.7, 1, 1, 10), BRASS, 0, W),
      P(ringX(0.16, 0.012, x + o * 0.035, r, z, 16), BRASS, 0, W),
    ];
  n = Q < 0.3 ? 8 : n;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832;
    g.push(
      P(
        rod(
          [x, r + Math.cos(a) * 0.06, z + Math.sin(a) * 0.06],
          [x, r + Math.cos(a) * (r - 0.1), z + Math.sin(a) * (r - 0.1)],
          0.017,
          5,
        ),
        WOOD,
        3,
        W,
      ),
    );
  }
  return g;
};
const lamp = (x, y, z, r = 0.12) => [
  P(cylZ(r * 0.55, r * 1.5, x, y, z - r * 0.75, 14, r), BRASS),
  P(ringZ(r, r * 0.14, x, y, z), BRASS),
  P(ball(r * 0.9, x, y, z - r * 0.1, 1, 1, 0.45), LIT, 2),
  P(cylY(r * 0.3, r * 0.7, x, y + r * 1.05, z - r * 0.7, 8, r * 0.4), BRASS),
  P(cylY(r * 0.42, r * 0.1, x, y + r * 1.42, z - r * 0.7, 8), BRASS),
  P(rod([x, y - r, z - r * 0.7], [x, y - r - 0.16, z - r * 0.7], 0.018), IRON),
];
const lantern = (x, y, z) => [
  P(box(0.11, 0.16, 0.11, x, y, z), LIT, 2),
  ...[-1, 1].flatMap((a) => [-1, 1].map((b) => P(box(0.018, 0.18, 0.018, x + a * 0.055, y, z + b * 0.055), BRASS))),
  P(new THREE.ConeGeometry(0.095, 0.09, 4).rotateY(Math.PI / 4).translate(x, y + 0.13, z), BRASS),
  P(ball(0.02, x, y + 0.19, z, 1, 1, 1, 6), BRASS),
  P(box(0.13, 0.02, 0.13, x, y - 0.09, z), BRASS),
];
const rear = (x, y, z) => [
  P(cylZ(0.05, 0.07, x, y, z, 12), BRASS),
  P(ball(0.042, x, y, z - 0.035, 1, 1, 0.5, 8), RED, 2),
];
const chimney = (x, y, z, h, r = 0.06) => [
  P(cylY(r, h, x, y + h / 2, z, 14, r * 1.15), IRON),
  P(cylY(r * 1.55, h * 0.2, x, y + h * 0.98, z, 14, r), BRASS),
  P(ringY(r * 1.55, 0.014, x, y + h * 1.08, z, 14), BRASS),
  P(ringY(r * 1.15, 0.012, x, y + h * 0.35, z, 14), BRASS),
  P(cylY(r * 1.5, 0.04, x, y + 0.01, z, 14), BRASS),
];
const rivets = (n, r, y, z) =>
  Q < 0.8
    ? []
    : Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 6.2832;
        return P(ball(0.013, Math.cos(a) * r, y + Math.sin(a) * r, z, 1, 1, 1, 4), BRASS);
      });
const gauge = (x, y, z, r) => [
  P(cylZ(r, 0.04, x, y, z, 16), BRASS),
  P(ringZ(r, r * 0.13, x, y, z + 0.022, 18), BRASS),
  P(cylZ(r * 0.86, 0.01, x, y, z + 0.024, 16), '#ffe9b8', 2),
  P(box(r * 0.09, r * 0.75, 0.008, x + r * 0.2, y + r * 0.2, z + 0.034).rotateZ(0), IRON, 3),
];
// buttoned leather: a row of upright rolls between a cushion and a top bolster
const seat = (z, y, w, h = 0.5) => {
  const g = [
      P(
        slab(
          [
            [z - 0.24, y - 0.13],
            [z + 0.3, y - 0.13],
            [z + 0.32, y + 0.02],
            [z - 0.24, y + 0.02],
          ],
          w,
          0,
          0.05,
        ),
        LEATHER,
        3,
      ),
    ],
    n = Math.round(w / (Q > 0.3 ? 0.15 : 0.35));
  for (let i = 0; i < n; i++)
    g.push(
      P(
        new THREE.CapsuleGeometry((w / n) * 0.52, h - 0.12, q3(3, 1), q3(8, 4))
          .rotateX(-0.16)
          .translate(((i + 0.5) / n) * w - w / 2, y + h / 2, z - 0.25),
        LEATHER,
        3,
      ),
    );
  g.push(
    P(
      new THREE.CapsuleGeometry(0.06, w - 0.1, q3(4, 1), q3(8, 4))
        .rotateZ(Math.PI / 2)
        .translate(0, y + h + 0.01, z - 0.31),
      LEATHER,
      3,
    ),
  );
  return g;
};
const wheelhand = (x, y, z) => {
  const t = new THREE.TorusGeometry(0.19, 0.018, 6, 22),
    g = [
      P(t.rotateX(-0.95).translate(x, y, z), WOOD, 3),
      P(rod([x, y, z], [x, y - 0.42, z + 0.34], 0.02), BRASS),
      P(ball(0.04, x, y, z, 1, 1, 1, 8), BRASS),
    ];
  for (const a of [0, 2.09, 4.19])
    g.push(
      P(
        rod([0, 0, 0], [Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0], 0.01, 4)
          .rotateX(-0.95)
          .translate(x, y, z),
        BRASS,
      ),
    );
  return g;
};
// chauffeur in a long coat, cap and goggles, hands on the wheel (hx, hy, hz)
const driver = (x, y, z, hx, hy, hz) => {
  if (Q < 0.3 || Q === 1) return [];
  const D = (g, c) => P(g, c, 6),
    COAT = '#4a3626',
    g = [
      D(
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.2, 0.02],
            [0.21, 0.15],
            [0.19, 0.32],
            [0.215, 0.46],
            [0.17, 0.56],
            [0.07, 0.62],
            [0, 0.63],
          ].map((q) => new THREE.Vector2(...q)),
          16,
        )
          .scale(1.05, 1, 0.72)
          .rotateX(-0.06)
          .translate(x, y, z),
        COAT,
      ),
      D(
        tube(
          [
            [x, y + 0.58, z],
            [x, y + 0.68, z + 0.01],
          ],
          0.055,
          3,
          8,
        ),
        '#c98f6c',
      ),
      D(ball(0.105, x, y + 0.78, z + 0.02, 0.88, 1.12, 1, 14), '#c98f6c'),
      D(ball(0.03, x, y + 0.765, z + 0.125, 0.7, 1, 0.9, 8), '#c98f6c'),
      D(new THREE.TorusGeometry(0.085, 0.04, 7, 16).rotateX(Math.PI / 2).translate(x, y + 0.63, z), '#8c2b22'),
      D(ball(0.125, x, y + 0.865, z + 0.005, 1, 0.52, 1.08, 14), '#2c2723'),
      D(ball(0.09, x, y + 0.85, z + 0.1, 1, 0.18, 0.8, 10), '#1c1816'),
      D(ball(0.075, x, y + 0.7, z + 0.085, 1, 0.45, 0.5, 10), '#3a2416'),
    ];
  for (const s of [-1, 1])
    g.push(
      D(cylZ(0.036, 0.03, x + s * 0.042, y + 0.8, z + 0.115, 10), BRASS),
      D(ball(0.03, x + s * 0.042, y + 0.8, z + 0.13, 1, 1, 0.4, 8), '#9fd6d0'),
      D(
        tube(
          [
            [x + s * 0.2, y + 0.5, z],
            [x + s * 0.27, y + 0.28, z + 0.12],
            [hx + s * 0.16, hy + 0.02, hz - 0.03],
          ],
          0.058,
          8,
          8,
        ),
        COAT,
      ),
      D(ball(0.048, hx + s * 0.16, hy + 0.03, hz, 1, 0.9, 1.2, 8), '#33200f'),
      D(
        tube(
          [
            [x + s * 0.1, y + 0.06, z + 0.06],
            [x + s * 0.11, y + 0.1, z + 0.4],
            [x + s * 0.1, y - 0.28, z + 0.52],
          ],
          0.075,
          8,
          8,
        ),
        '#2b221c',
      ),
    );
  return g;
};
const chassis = (zf, zb, y = 0.5) =>
  [-1, 1]
    .flatMap((s) => [
      P(box(0.07, 0.1, zf - zb + 0.7, s * 0.42, y, (zf + zb) / 2), IRON),
      P(
        tube(
          [
            [s * 0.52, y - 0.02, zf - 0.42],
            [s * 0.52, y - 0.14, zf],
            [s * 0.52, y - 0.02, zf + 0.42],
          ],
          0.03,
          8,
          4,
        ),
        IRON,
      ),
      P(
        tube(
          [
            [s * 0.52, y - 0.02, zb - 0.45],
            [s * 0.52, y - 0.12, zb],
            [s * 0.52, y - 0.02, zb + 0.45],
          ],
          0.03,
          8,
          4,
        ),
        IRON,
      ),
    ])
    .concat([zf, zb].map((z, i) => P(cylX(0.035, 1.36, 0, i ? 0.46 : 0.42, z, 8), IRON)));
const boards = (z0, z1, w = 0.26, x = 0.76) =>
  [-1, 1].flatMap((s) => [
    P(box(w, 0.035, z1 - z0, s * x, 0.36, (z0 + z1) / 2), WOOD, 3),
    P(box(0.02, 0.05, z1 - z0, s * (x + w / 2), 0.36, (z0 + z1) / 2), BRASS),
  ]);

function tourer() {
  const zf = 1.36,
    zb = -1.18,
    g = [
      ...chassis(zf, zb),
      ...[-1, 1].flatMap((s) => [...wheel(s * 0.72, zf, 0.42, true), ...wheel(s * 0.72, zb, 0.45, false)]),
      ...boards(-0.68, 0.78),
    ];
  for (const s of [-1, 1])
    g.push(
      P(
        guard(
          [
            [1.88, 0.62],
            [1.72, 0.84],
            [1.38, 0.94],
            [1.08, 0.82],
            [0.92, 0.55],
            [0.76, 0.38],
          ],
          0.27,
          s * 0.76,
        ),
        '#ffffff',
        1,
      ),
      P(
        guard(
          [
            [-0.66, 0.38],
            [-0.72, 0.62],
            [-0.92, 0.9],
            [-1.2, 1],
            [-1.5, 0.9],
            [-1.72, 0.6],
          ],
          0.28,
          s * 0.77,
        ),
        '#ffffff',
        1,
      ),
    );
  // bonnet with louvres, a strap, brass radiator with a cap
  g.push(
    P(
      slab(
        [
          [0.62, 0.56],
          [1.62, 0.56],
          [1.62, 0.94],
          [1.6, 1.05, 1.48, 1.06],
          [0.62, 1.12],
        ],
        0.58,
        0,
        0.07,
      ),
      '#ffffff',
      1,
    ),
    P(cylX(0.02, 0.02, 0, 1, 1), BRASS),
  );
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) g.push(P(box(0.02, 0.24, 0.035, s * 0.295, 0.8, 0.82 + i * 0.11).rotateZ(0), IRON));
  {
    const s = new THREE.Shape();
    s.moveTo(-0.33, 0.5);
    s.lineTo(0.33, 0.5);
    s.lineTo(0.33, 0.95);
    s.quadraticCurveTo(0.33, 1.14, 0, 1.18);
    s.quadraticCurveTo(-0.33, 1.14, -0.33, 0.95);
    s.closePath();
    g.push(
      P(
        new THREE.ExtrudeGeometry(s, {
          depth: 0.07,
          bevelSize: 0.02,
          bevelThickness: 0.02,
          bevelSegments: 2,
          curveSegments: 6,
        }).translate(0, 0, 1.62),
        BRASS,
      ),
    );
    g.push(P(box(0.5, 0.48, 0.02, 0, 0.78, 1.715), IRON));
    for (let i = 0; i < 8; i++) g.push(P(box(0.012, 0.47, 0.02, -0.22 + i * 0.063, 0.78, 1.722), BRASS));
    for (let i = 0; i < 4; i++) g.push(P(box(0.5, 0.01, 0.02, 0, 0.62 + i * 0.11, 1.724), BRASS));
    g.push(P(cylY(0.05, 0.06, 0, 1.21, 1.66, 10), BRASS), P(ball(0.045, 0, 1.28, 1.66), BRASS));
  }
  // three pipes out of the bonnet, one chimney
  for (let i = 0; i < 3; i++)
    g.push(
      P(
        tube(
          [
            [0.3, 0.9, 1.42 - i * 0.2],
            [0.43, 0.9, 1.4 - i * 0.2],
            [0.47, 0.74, 1.28 - i * 0.2],
            [0.47, 0.52, 1.05 - i * 0.12],
            [0.5, 0.46, 0.7],
          ],
          0.036,
          12,
          7,
        ),
        BRASS,
      ),
      P(ringX(0.05, 0.012, 0.31, 0.9, 1.42 - i * 0.2, 12), COPPER),
    );
  g.push(...chimney(-0.2, 1.08, 1.28, 0.46, 0.05), ...gauge(0.13, 1.21, 0.74, 0.07));
  // open body: floor, sides that dip at the doors, cowl, two benches
  g.push(
    P(box(1.16, 0.1, 2.2, 0, 0.6, -0.45), IRON, 3),
    P(
      slab(
        [
          [0.2, 0.58],
          [0.64, 0.56],
          [0.64, 1.1],
          [0.5, 1.2, 0.3, 1.16],
          [0.24, 1.0],
        ],
        1.0,
        0,
        0.05,
      ),
      '#ffffff',
      1,
    ),
  );
  for (const s of [-1, 1]) {
    g.push(
      P(
        slab(
          [
            [0.62, 0.56],
            [0.62, 1.1],
            [0.4, 1.12],
            [0.32, 0.9, 0.1, 0.9],
            [-0.18, 0.9],
            [-0.3, 0.94, -0.32, 1.14],
            [-0.44, 1.2, -0.5, 1.0],
            [-0.56, 0.92, -0.7, 0.92],
            [-0.86, 0.92],
            [-0.98, 1.0, -1.02, 1.22],
            [-1.3, 1.36, -1.52, 1.26],
            [-1.62, 0.9, -1.5, 0.56],
          ],
          0.07,
          s * 0.59,
        ),
        '#ffffff',
        1,
      ),
      P(
        tube(
          [
            [s * 0.6, 1.13, 0.56],
            [s * 0.6, 0.94, 0.2],
            [s * 0.6, 0.93, -0.16],
            [s * 0.6, 1.17, -0.38],
            [s * 0.6, 0.96, -0.62],
            [s * 0.6, 0.97, -0.88],
            [s * 0.6, 1.25, -1.06],
            [s * 0.6, 1.33, -1.32],
            [s * 0.6, 1.24, -1.52],
          ],
          0.02,
          22,
          5,
        ),
        BRASS,
      ),
      P(box(0.02, 0.02, 0.1, s * 0.635, 0.82, 0.02), BRASS),
      P(box(0.02, 0.02, 0.1, s * 0.635, 0.82, -0.62), BRASS),
      ...lantern(s * 0.62, 1.2, 0.5),
      ...rear(s * 0.5, 0.72, -1.62),
      ...lamp(s * 0.36, 0.9, 1.86, 0.125),
    );
  }
  g.push(
    P(
      slab(
        [
          [-1.36, 0.56],
          [-1.52, 0.56],
          [-1.64, 0.9, -1.54, 1.28],
          [-1.42, 1.28],
        ],
        1.18,
        0,
        0.03,
      ),
      '#ffffff',
      1,
    ),
    ...seat(-0.16, 0.86, 1.04, 0.42),
    ...seat(-1.12, 0.88, 1.04, 0.48),
  );
  // folded hood, windscreen, spare wheel, trunk, horn
  for (let i = 0; i < 4; i++)
    g.push(
      P(
        new THREE.CapsuleGeometry(0.05, 1.1, q3(4, 1), q3(8, 4))
          .rotateZ(Math.PI / 2)
          .scale(1, 0.8, 1.5)
          .translate(0, 1.32 + i * 0.05, -1.6 - i * 0.035),
        i % 2 ? '#2a211b' : '#352a22',
        3,
      ),
    );
  for (const s of [-1, 1])
    g.push(
      P(rod([s * 0.64, 1.0, -1.3], [s * 0.62, 1.46, -1.68], 0.014), BRASS),
      P(rod([s * 0.52, 1.16, 0.5], [s * 0.52, 1.66, 0.38], 0.017), BRASS),
      P(rod([s * 0.52, 1.5, 0.42], [s * 0.36, 0.96, 1.2], 0.01), BRASS),
    );
  g.push(
    P(rod([-0.52, 1.66, 0.38], [0.52, 1.66, 0.38], 0.017), BRASS),
    P(rod([-0.52, 1.4, 0.443], [0.52, 1.4, 0.443], 0.01), BRASS),
    P(
      box(1.02, 0.46, 0.008, 0, 1.42, 0)
        .rotateX(-0.236)
        .translate(0, 0.335 - 0.27, 0.44 + 0.33),
      '#cfe6e2',
      5,
    ),
  );
  g.push(
    P(
      tube(
        [
          [-0.66, 1.05, 0.3],
          [-0.72, 1.02, 0.6],
          [-0.7, 0.98, 0.85],
        ],
        0.016,
        8,
        5,
      ),
      BRASS,
    ),
    P(new THREE.ConeGeometry(0.075, 0.16, 12, 1, true).rotateX(-Math.PI / 2).translate(-0.7, 0.98, 0.92), BRASS),
    P(ball(0.05, -0.66, 1.07, 0.26), IRON, 3),
    P(box(0.84, 0.34, 0.3, 0, 0.82, -1.82), LEATHER, 3),
    P(box(0.86, 0.03, 0.32, 0, 0.9, -1.82), BRASS),
    ...[-0.25, 0.25].map((x) => P(box(0.05, 0.36, 0.32, x, 0.82, -1.82), WOOD, 3)),
  );
  g.push(...wheelhand(0.27, 1.2, 0.16), ...driver(0.27, 0.86, -0.2, 0.27, 1.2, 0.16));
  return mergeGeometries(g);
}
function town() {
  const zf = 1.36,
    zb = -1.2,
    g = [
      ...chassis(zf, zb),
      ...[-1, 1].flatMap((s) => [...wheel(s * 0.72, zf, 0.42, true), ...wheel(s * 0.72, zb, 0.46, false)]),
      ...boards(-0.7, 0.8),
    ];
  for (const s of [-1, 1])
    g.push(
      P(
        guard(
          [
            [1.86, 0.56],
            [1.7, 0.82],
            [1.38, 0.94],
            [1.06, 0.82],
            [0.9, 0.55],
            [0.76, 0.38],
          ],
          0.27,
          s * 0.76,
        ),
        IRON,
      ),
      P(
        guard(
          [
            [-0.66, 0.38],
            [-0.74, 0.64],
            [-0.94, 0.93],
            [-1.22, 1.02],
            [-1.52, 0.92],
            [-1.74, 0.6],
          ],
          0.28,
          s * 0.77,
        ),
        IRON,
      ),
    );
  // the boiler lies where the engine would be
  g.push(
    P(cylZ(0.31, 1.0, 0, 0.92, 1.22, 26), '#2a2724'),
    P(cylZ(0.33, 0.1, 0, 0.92, 1.74, 26), BRASS),
    P(ball(0.3, 0, 0.92, 1.76, 1, 1, 0.35, 18), IRON),
    ...rivets(16, 0.29, 0.92, 1.795),
    ...gauge(0, 0.92, 1.87, 0.1),
    P(rod([-0.25, 0.8, 1.84], [0.25, 1.04, 1.84], 0.016), BRASS),
  );
  for (const z of [0.82, 1.12, 1.44]) g.push(P(ringZ(0.315, 0.018, 0, 0.92, z, 24), BRASS));
  g.push(
    ...chimney(0, 1.2, 1.5, 0.62, 0.075),
    P(ball(0.12, 0, 1.24, 1.02, 1, 0.9, 1, 14), BRASS),
    P(cylY(0.02, 0.14, 0, 1.38, 1.02, 8), BRASS),
    P(ball(0.032, 0, 1.46, 1.02, 1, 1, 1, 8), BRASS),
  );
  for (const s of [-1, 1])
    g.push(
      P(
        tube(
          [
            [s * 0.12, 1.24, 1.02],
            [s * 0.3, 1.2, 1.02],
            [s * 0.4, 1.0, 1.05],
            [s * 0.4, 0.64, 1.1],
          ],
          0.024,
          12,
          6,
        ),
        COPPER,
      ),
      P(cylZ(0.075, 0.36, s * 0.44, 0.62, 1.12, 12), BRASS),
      P(rod([s * 0.44, 0.62, 0.94], [s * 0.44, 0.56, 0.5], 0.018), IRON),
      ...lamp(s * 0.47, 0.92, 1.84, 0.13),
      ...lantern(s * 0.66, 1.24, 0.42),
      ...rear(s * 0.52, 0.72, -1.76),
    );
  // driver's place in the open, under a long roof; the cabin behind has arched windows
  g.push(
    P(box(1.1, 0.1, 1.1, 0, 0.6, 0.3), IRON, 3),
    P(
      slab(
        [
          [0.52, 0.56],
          [0.7, 0.56],
          [0.7, 1.16],
          [0.56, 1.2],
        ],
        1.06,
        0,
        0.03,
      ),
      '#ffffff',
      1,
    ),
    ...seat(0.0, 0.9, 1.0, 0.3),
  );
  for (const s of [-1, 1])
    g.push(
      P(
        slab(
          [
            [0.56, 0.56],
            [0.56, 1.14],
            [0.4, 0.84, 0.12, 0.84],
            [-0.2, 0.84],
            [-0.2, 0.56],
          ],
          0.06,
          s * 0.56,
        ),
        '#ffffff',
        1,
      ),
      P(
        tube(
          [
            [s * 0.57, 1.15, 0.58],
            [s * 0.57, 0.92, 0.36],
            [s * 0.57, 0.86, 0.1],
            [s * 0.57, 0.87, -0.2],
          ],
          0.018,
          10,
          5,
        ),
        BRASS,
      ),
      P(rod([s * 0.54, 1.18, 0.62], [s * 0.56, 1.98, 0.52], 0.017), BRASS),
    );
  g.push(
    P(
      slab(
        [
          [-0.28, 0.56],
          [-0.28, 1.92],
          [-1.5, 1.92],
          [-1.72, 1.9, -1.74, 1.6],
          [-1.72, 1.2, -1.56, 0.56],
        ],
        1.24,
        0,
        0.05,
      ),
      '#ffffff',
      1,
    ),
  );
  g.push(
    P(
      slab(
        [
          [0.68, 1.98],
          [0.68, 2.02],
          [-0.3, 2.08, -1.62, 2.02],
          [-1.8, 1.98, -1.8, 1.92],
        ],
        1.34,
        0,
        0.03,
      ),
      IRON,
    ),
  );
  for (const s of [-1, 1])
    g.push(
      P(
        tube(
          [
            [s * 0.67, 1.985, 0.7],
            [s * 0.67, 1.99, -0.3],
            [s * 0.67, 1.97, -1.6],
            [s * 0.66, 1.9, -1.8],
          ],
          0.018,
          12,
          5,
        ),
        BRASS,
      ),
    );
  g.push(P(rod([-0.67, 1.99, 0.7], [0.67, 1.99, 0.7], 0.018), BRASS));
  // roof rail with luggage
  for (const s of [-1, 1]) {
    g.push(P(rod([s * 0.5, 2.16, -0.35], [s * 0.5, 2.16, -1.6], 0.012), BRASS));
    for (const z of [-0.35, -0.97, -1.6]) g.push(P(rod([s * 0.5, 2.02, z], [s * 0.5, 2.16, z], 0.01, 5), BRASS));
  }
  for (const z of [-0.35, -1.6]) g.push(P(rod([-0.5, 2.16, z], [0.5, 2.16, z], 0.012), BRASS));
  g.push(
    P(box(0.62, 0.2, 0.4, -0.08, 2.14, -1.3), LEATHER, 3),
    P(box(0.4, 0.15, 0.34, 0.1, 2.12, -0.72), '#7d5a34', 3),
    P(box(0.05, 0.22, 0.42, -0.25, 2.14, -1.3), WOOD, 3),
    P(box(0.05, 0.22, 0.42, 0.1, 2.14, -1.3), WOOD, 3),
  );
  // arched panes, sides then back
  const arch = (w, h, y) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, y);
      s.lineTo(w / 2, y);
      s.lineTo(w / 2, y + h - (w / 2) * 0.6);
      s.quadraticCurveTo(w / 2, y + h, 0, y + h);
      s.quadraticCurveTo(-w / 2, y + h, -w / 2, y + h - (w / 2) * 0.6);
      return s;
    },
    rim = (w, h, y) => {
      const p = arch(w, h, y)
        .getPoints(6)
        .map((q) => V(q.x, q.y, 0));
      return new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(p, true, 'catmullrom', 0.1),
        q3(26, 12),
        0.016,
        q3(5),
        true,
      );
    };
  for (const s of [-1, 1])
    for (const [z, w] of [
      [-0.62, 0.5],
      [-1.22, 0.48],
    ]) {
      g.push(
        P(
          new THREE.ShapeGeometry(arch(w, 0.62, 1.14), 6).rotateY((s * Math.PI) / 2).translate(s * 0.628, 0, z),
          '#ffffff',
          4,
        ),
        P(
          rim(w, 0.62, 1.14)
            .rotateY(Math.PI / 2)
            .translate(s * 0.63, 0, z),
          BRASS,
        ),
      );
    }
  for (const s of [-1, 1])
    g.push(
      P(box(0.012, 1.0, 0.02, s * 0.626, 0.84 + 0.05, -0.3), BRASS),
      P(box(0.012, 1.2, 0.015, s * 0.626, 1.2, -0.92), IRON),
      P(box(0.03, 0.025, 0.12, s * 0.64, 1.03, -0.8), BRASS),
      P(box(0.012, 0.02, 1.28, s * 0.626, 1.07, -0.94), BRASS),
    );
  g.push(
    P(new THREE.ShapeGeometry(arch(0.5, 0.4, 1.36), 6).rotateY(Math.PI).translate(0, 0, -1.755), '#ffffff', 4),
    P(rim(0.5, 0.4, 1.36).translate(0, 0, -1.757), BRASS),
    P(new THREE.ShapeGeometry(arch(0.8, 0.5, 1.3), 6).translate(0, 0, -0.225), '#ffffff', 4),
    P(rim(0.8, 0.5, 1.3).translate(0, 0, -0.225), BRASS),
  );
  g.push(
    P(box(1.04, 0.5, 0.008, 0, 1.58, 0.59), '#cfe6e2', 5),
    P(rod([-0.54, 1.33, 0.6], [0.54, 1.33, 0.6], 0.013), BRASS),
    ...wheelhand(0.27, 1.22, 0.3),
    ...driver(0.27, 0.9, -0.04, 0.27, 1.22, 0.3),
  );
  return mergeGeometries(g);
}
function wagon() {
  const zf = 1.3,
    zb = -1.16,
    g = [
      ...chassis(zf, zb, 0.54),
      ...[-1, 1].flatMap((s) => [...wheel(s * 0.72, zf, 0.42, true, 10), ...wheel(s * 0.73, zb, 0.5, false, 14)]),
      ...boards(-0.55, 0.72, 0.22, 0.74),
    ];
  for (const s of [-1, 1])
    g.push(
      P(
        guard(
          [
            [1.8, 0.6],
            [1.62, 0.84],
            [1.32, 0.94],
            [1.02, 0.82],
            [0.86, 0.55],
            [0.72, 0.38],
          ],
          0.25,
          s * 0.75,
        ),
        IRON,
      ),
      P(
        guard(
          [
            [-0.54, 0.42],
            [-0.64, 0.76],
            [-0.88, 1.02],
            [-1.16, 1.1],
            [-1.46, 1.02],
            [-1.7, 0.74],
          ],
          0.26,
          s * 0.76,
        ),
        IRON,
      ),
    );
  // an upright copper boiler stands in front
  g.push(
    P(
      new THREE.LatheGeometry(
        [
          [0, 0.5],
          [0.36, 0.5],
          [0.38, 0.56],
          [0.36, 0.62],
          [0.35, 1.2],
          [0.37, 1.24],
          [0.34, 1.3],
          [0.2, 1.44],
          [0.1, 1.48],
          [0, 1.48],
        ].map((q) => new THREE.Vector2(...q)),
        28,
      ).translate(0, 0, 1.36),
      COPPER,
    ),
  );
  for (const y of [0.72, 0.94, 1.14]) g.push(P(ringY(0.358, 0.016, 0, y, 1.36, 26), BRASS));
  if (Q > 0.8)
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.2832;
      g.push(P(ball(0.014, Math.cos(a) * 0.36, 1.045, 1.36 + Math.sin(a) * 0.36, 1, 1, 1, 4), BRASS));
    }
  {
    const s = new THREE.Shape();
    s.moveTo(-0.12, 0.6);
    s.lineTo(0.12, 0.6);
    s.lineTo(0.12, 0.76);
    s.quadraticCurveTo(0, 0.86, -0.12, 0.76);
    s.closePath();
    g.push(P(new THREE.ShapeGeometry(s).translate(0, 0, 1.735), '#ff8a2e', 2));
    for (const x of [-0.06, 0, 0.06]) g.push(P(box(0.014, 0.24, 0.02, x, 0.71, 1.745), IRON));
    g.push(
      P(box(0.28, 0.02, 0.04, 0, 0.59, 1.735), BRASS),
      P(box(0.02, 0.22, 0.03, -0.13, 0.7, 1.735), BRASS),
      P(box(0.02, 0.22, 0.03, 0.13, 0.7, 1.735), BRASS),
    );
  }
  g.push(
    ...chimney(0, 1.44, 1.36, 0.78, 0.085),
    ...gauge(-0.13, 1.03, 1.73, 0.075),
    ...gauge(0.13, 1.03, 1.73, 0.075),
    P(cylY(0.018, 0.16, 0.2, 1.45, 1.25, 8), BRASS),
    P(ball(0.03, 0.2, 1.55, 1.25, 1, 1, 1, 8), BRASS),
  );
  for (const s of [-1, 1])
    g.push(
      P(
        tube(
          [
            [s * 0.22, 1.38, 1.3],
            [s * 0.42, 1.36, 1.28],
            [s * 0.5, 1.16, 1.2],
            [s * 0.5, 0.7, 1.0],
            [s * 0.46, 0.62, 0.5],
          ],
          0.028,
          14,
          6,
        ),
        BRASS,
      ),
      P(ringY(0.045, 0.012, s * 0.5, 0.92, 1.1, 10), COPPER),
      ...lamp(s * 0.52, 0.98, 1.72, 0.115),
      ...rear(s * 0.56, 0.82, -1.78),
      ...lantern(s * 0.7, 1.36, 0.5),
    );
  // cab
  g.push(P(box(1.16, 0.08, 0.9, 0, 0.62, 0.42), IRON, 3), ...seat(0.12, 0.95, 1.06, 0.34));
  for (const s of [-1, 1])
    g.push(
      P(
        slab(
          [
            [0.84, 0.58],
            [0.84, 1.16],
            [0.6, 1.14, 0.54, 0.9],
            [0.2, 0.86],
            [-0.18, 0.86],
            [-0.18, 0.58],
          ],
          0.06,
          s * 0.58,
        ),
        '#ffffff',
        1,
      ),
      P(rod([s * 0.58, 1.15, 0.8], [s * 0.58, 2.0, 0.74], 0.02), WOOD, 3),
      P(
        tube(
          [
            [s * 0.59, 1.17, 0.82],
            [s * 0.59, 1.04, 0.62],
            [s * 0.59, 0.88, 0.4],
            [s * 0.59, 0.88, -0.16],
          ],
          0.016,
          10,
          5,
        ),
        BRASS,
      ),
    );
  g.push(
    P(
      slab(
        [
          [0.98, 2.0],
          [0.98, 2.03],
          [0.3, 2.1, -0.3, 2.06],
          [-0.3, 2.02],
        ],
        1.34,
        0,
        0.02,
      ),
      '#ffffff',
      1,
    ),
  );
  // panel van body with a rounded roof
  {
    const s = new THREE.Shape();
    s.moveTo(-0.68, 0.66);
    s.lineTo(0.68, 0.66);
    s.lineTo(0.72, 1.86);
    s.quadraticCurveTo(0.66, 2.1, 0, 2.14);
    s.quadraticCurveTo(-0.66, 2.1, -0.72, 1.86);
    s.closePath();
    const D = 1.52;
    g.push(
      P(
        new THREE.ExtrudeGeometry(s, {
          depth: D,
          bevelSize: 0.025,
          bevelThickness: 0.03,
          bevelSegments: 2,
          curveSegments: 8,
        }).translate(0, 0, -1.78),
        '#ffffff',
        1,
      ),
    );
    for (const z of [-1.76, -1.02, -0.28]) {
      const p = s
        .getPoints(8)
        .slice(1)
        .map((q) => V(q.x * 1.02, q.y + 0.012, z));
      g.push(
        P(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'catmullrom', 0.1), q3(26, 12), 0.018, q3(5)),
          BRASS,
        ),
      );
    }
  }
  for (const q of [-1, 1]) {
    g.push(
      P(box(0.012, 0.02, 1.46, q * 0.715, 0.98, -1.02), BRASS),
      P(box(0.012, 0.02, 1.46, q * 0.742, 1.74, -1.02), BRASS),
      P(cylX(0.24, 0.03, q * 0.72, 1.36, -1.02, 28), IRON),
      P(ringX(0.24, 0.02, q * 0.735, 1.36, -1.02, 26), BRASS),
      P(cylX(0.2, 0.034, q * 0.722, 1.36, -1.02, 26), '#ffffff', 4),
      P(box(0.02, 0.4, 0.014, q * 0.742, 1.36, -1.02), BRASS),
      P(box(0.02, 0.014, 0.4, q * 0.742, 1.36, -1.02), BRASS),
    );
  }
  g.push(
    P(box(0.02, 1.2, 0.02, 0, 1.34, -1.815), BRASS),
    P(box(0.04, 0.12, 0.03, 0.07, 1.3, -1.82), BRASS),
    P(box(1.2, 0.06, 0.22, 0, 0.56, -1.86), WOOD, 3),
  );
  g.push(P(cylX(0.13, 0.46, 0, 1.0, 0.62, 14), WOOD, 3).translate(0, -0.24, 0));
  g.push(...wheelhand(0.26, 1.24, 0.44), ...driver(0.26, 0.95, 0.08, 0.26, 1.24, 0.44));
  return mergeGeometries(g);
}
// the same three cars seen from afar: a few hundred triangles
export const plain = (k) => {
  const g = [],
    w = (x, z, r) => g.push(P(cylX(r, 0.08, x, r, z, 10), RUBBER, 3), P(cylX(r * 0.82, 0.09, x, r, z, 10), WOOD, 3));
  Q = 1;
  for (const s of [-1, 1]) {
    w(s * 0.72, 1.34, 0.42);
    w(s * 0.72, -1.2, 0.46);
    g.push(
      P(box(0.26, 0.05, 0.9, s * 0.76, 0.93, 1.36), k ? IRON : '#ffffff', k ? 0 : 1),
      P(box(0.26, 0.05, 0.9, s * 0.76, 1.02, -1.2), k ? IRON : '#ffffff', k ? 0 : 1),
      P(box(0.24, 0.04, 1.5, s * 0.76, 0.36, 0.05), WOOD, 3),
      P(box(0.18, 0.2, 0.08, s * 0.45, 0.92, 1.84), LIT, 2),
      P(box(0.08, 0.08, 0.05, s * 0.52, 0.74, -1.78), RED, 2),
    );
  }
  g.push(P(box(0.9, 0.12, 3.2, 0, 0.52, 0.05), IRON));
  if (k === 0)
    g.push(
      P(box(0.58, 0.5, 1.0, 0, 0.82, 1.12), '#ffffff', 1),
      P(box(0.66, 0.62, 0.1, 0, 0.84, 1.68), BRASS),
      P(box(1.2, 0.5, 2.1, 0, 0.82, -0.45), '#ffffff', 1),
      P(box(1.0, 0.5, 0.2, 0, 1.15, -0.42), LEATHER, 3),
      P(box(1.0, 0.5, 0.2, 0, 1.18, -1.4), LEATHER, 3),
      P(box(1.2, 0.24, 0.3, 0, 1.4, -1.65), '#352a22', 3),
      P(box(0.84, 0.34, 0.3, 0, 0.82, -1.82), LEATHER, 3),
      P(cylY(0.06, 0.5, -0.2, 1.3, 1.28, 6), IRON),
      P(box(1.05, 0.03, 0.03, 0, 1.66, 0.38), BRASS),
    );
  if (k === 1) {
    g.push(
      P(cylZ(0.32, 1.1, 0, 0.92, 1.25, 10), '#2a2724'),
      P(cylY(0.08, 0.7, 0, 1.5, 1.5, 7), IRON),
      P(cylY(0.12, 0.1, 0, 1.86, 1.5, 7), BRASS),
      P(box(1.1, 0.5, 0.9, 0, 0.82, 0.2), '#ffffff', 1),
      P(box(1.24, 1.36, 1.42, 0, 1.24, -1.0), '#ffffff', 1),
      P(box(1.34, 0.07, 2.5, 0, 2.0, -0.55), IRON),
      P(box(0.7, 0.2, 1, 0, 2.14, -1.1), LEATHER, 3),
    );
    for (const s of [-1, 1])
      for (const z of [-0.62, -1.22]) g.push(P(box(0.02, 0.55, 0.45, s * 0.625, 1.42, z), '#ffffff', 4));
  }
  if (k === 2) {
    g.push(
      P(cylY(0.36, 0.9, 0, 0.97, 1.36, 10), COPPER),
      P(new THREE.ConeGeometry(0.34, 0.2, 10).translate(0, 1.5, 1.36), COPPER),
      P(cylY(0.09, 0.75, 0, 1.85, 1.36, 7), IRON),
      P(cylY(0.14, 0.12, 0, 2.2, 1.36, 7), BRASS),
      P(box(1.16, 0.5, 0.9, 0, 0.82, 0.35), '#ffffff', 1),
      P(box(1.42, 1.4, 1.5, 0, 1.36, -1.03), '#ffffff', 1),
      P(box(1.34, 0.06, 1.3, 0, 2.03, 0.34), '#ffffff', 1),
    );
    for (const s of [-1, 1]) g.push(P(cylX(0.2, 0.03, s * 0.72, 1.36, -1.02, 10), '#ffffff', 4));
  }
  return mergeGeometries(g);
};
const mat = (fly) =>
  std(
    { vertexColors: true, roughness: 0.3, metalness: 0.25, envMapIntensity: 1.4, side: THREE.DoubleSide },
    {
      key: 'motor' + fly,
      vHead: `attribute float aM; attribute vec4 aW; ${fly ? 'attribute vec2 aS;' : ''} varying float vM; varying vec3 vRaw,vP;`,
      vMain: 'vM=aM; vRaw=color; vP=position;',
      vPos: fly
        ? `#ifdef USE_INSTANCING
    if(aW.w!=0.){ float r=abs(aW.w), a=aS.x/r, c=cos(a), s=sin(a); vec3 q=position-aW.xyz, m=normal; q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c); m.yz=vec2(m.y*c-m.z*s,m.y*s+m.z*c);
      if(aW.w<0.){ float d=clamp(aS.y,-.6,.6), e=cos(d), f=sin(d); q.xz=vec2(q.x*e+q.z*f,q.z*e-q.x*f); m.xz=vec2(m.x*e+m.z*f,m.z*e-m.x*f); } transformed=aW.xyz+q;
      #if !defined(FLAT_SHADED) && defined(USE_INSTANCING) && defined(STANDARD)
      vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*m));
      #endif
    } else { transformed.y+=.006*sin(uTime*31.+instanceMatrix[3].x)*smoothstep(.5,1.,position.y); }
    #endif`
        : '',
      fHead: 'varying float vM; varying vec3 vRaw,vP;',
      color: `float gw=0.; if(vM<.5||vM>1.5) diffuseColor.rgb=vRaw; if(vM>1.5&&vM<2.5) gw=1.; if(vM>3.5&&vM<4.5){ float cu=.5+.5*sin(vP.z*46.); diffuseColor.rgb=mix(vec3(.62,.27,.09),vec3(1.,.62,.24),smoothstep(1.1,1.75,vP.y))*(.8+.2*cu*smoothstep(1.4,1.7,vP.y)); gw=.42; }
    if(vM>4.5&&vM<5.5){ if(fract(gl_FragCoord.x*.5+floor(gl_FragCoord.y)*.25)>.2) discard; }`,
      rough: 'roughnessFactor=vM<.5?.24:vM>2.5?.75:.22;',
      emissive: `vec3 cv=normalize(vFogW), cn=(vec4(normal,0.)*viewMatrix).xyz, cr=reflect(cv,cn); float sh=vM<.5?.5:vM<1.5?.09:.0; float cf=sh+(vM>2.5&&(vM<3.5||vM>5.5)?.04:.5)*pow(clamp(1.-abs(dot(cv,cn)),0.,1.),4.); vec3 tint=vM<.5?vRaw*1.6:vec3(1.); totalEmissiveRadiance+=skyAt(cr)*tint*cf*smoothstep(-.15,.2,cr.y)*cityLight(cn).y*(1.-gw)*(1.+uNight)+diffuseColor.rgb*(.04+.08*uNight)+diffuseColor.rgb*gw*(.25+uNight*${fly ? '1.9' : '.6'})*(.93+.07*sin(uTime*7.+vP.z*3.));`,
    },
  );
// paint of the time: oxblood, bottle green, midnight blue, cream, black
export const COACH = [
  {
    geo: (q) => {
      Q = q;
      const g = tourer();
      Q = 1;
      return g;
    },
    pipe: [-0.2, 1.6, 1.28],
    cols: ['#6e1a18', '#1c3d2c', '#c9b48a', '#1d2c4a', '#7a3a1c'],
  },
  {
    geo: (q) => {
      Q = q;
      const g = town();
      Q = 1;
      return g;
    },
    pipe: [0, 1.88, 1.5],
    cols: ['#1b2f28', '#5a1620', '#1a2440', '#2a211d', '#3f2a4a'],
  },
  {
    geo: (q) => {
      Q = q;
      const g = wagon();
      Q = 1;
      return g;
    },
    pipe: [0, 2.28, 1.36],
    cols: ['#7a2a1a', '#23483f', '#b58a45', '#2b3d5c', '#4b5236'],
  },
];
export const coachMat = mat;
// headlamps on the road ahead
export const pool = () => {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    vertexShader:
      'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:
      'varying vec2 u; void main(){ float v=1.-u.y, a=0.; for(int i=0;i<2;i++){ float x=(u.x-.5-(float(i)-.5)*.2)/(.1+v*.28); a+=exp(-x*x*2.2); } a*=smoothstep(0.,.12,v)*max(0.,1.-v)*max(0.,1.-v); gl_FragColor=vec4(vec3(1.,.66,.3)*a*.55,1.); }',
  });
  return [
    new THREE.PlaneGeometry(4.4, 9)
      .rotateX(-Math.PI / 2)
      .rotateY(Math.PI)
      .translate(0, 0.06, 6.2),
    m,
  ];
};
// smoke and steam from the chimney: soft puffs that rise, grow and fall behind; aC is the chimney, aV the speed
export const smoke = (time) => {
  const N = 9,
    g = new THREE.BufferGeometry(),
    p = [],
    u = [],
    ix = [];
  for (let i = 0; i < N; i++) {
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(x, y, i / N);
      u.push(x, y);
    }
    const a = i * 4;
    ix.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: time },
    vertexShader:
      'attribute vec4 aC; uniform float t; varying vec2 u; varying float a,s; void main(){ u=uv; float k=fract(t*.42+position.z), q=position.z*37.; s=q; vec3 c=aC.xyz+vec3(sin(q)*.16*k,k*1.25-k*k*.3,-k*aC.w*.32+cos(q)*.12*k); vec4 w=modelViewMatrix*instanceMatrix*vec4(c,1.); w.xy+=position.xy*(.07+k*.42); a=smoothstep(0.,.08,k)*(1.-k)*(1.-k); gl_Position=projectionMatrix*w; }',
    fragmentShader:
      'varying vec2 u; varying float a,s; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y); } void main(){ float d=length(u), e=n(u*2.2+s)*.6+n(u*5.+s)*.4, o=smoothstep(1.,.25,d+(e-.5)*.7)*a*.8; if(o<.004) discard; gl_FragColor=vec4(mix(vec3(.13,.14,.18),vec3(.4,.36,.34),clamp(u.y*.4+e*.7,0.,1.)),o); }',
  });
  return [g, m];
};
