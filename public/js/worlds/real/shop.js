// The corner house 25078 as a street photograph of 2018 shows it (KartaView contributors, CC BY-SA 4.0): a kiosk open to the pavement
// under a chipped red canopy, toys and buckets outside, two drink fridges, a shabby mezzanine full of cables, lived-in balconies.
// Goods are invented and carry no brands. shop(scene, B, G, kit, R) with kit = the small shape helpers of life.js.
import { tiers } from '../../detail.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex } from '../../env.js';

const HUE = [
  '#a8342e',
  '#c79a2a',
  '#33658f',
  '#417a48',
  '#b8632f',
  '#b0567e',
  '#d9d5c8',
  '#57477c',
  '#357f7b',
  '#1f2a44',
];
// one picture for everything that is flat: 0 hanging packs, 1 fridge, 2 shelves inside, 3 papers
function goods(R) {
  const pick = (a) => a[(R() * a.length) | 0];
  return canvasTex(1024, 1024, (g) => {
    const cell = (n, f) => {
      g.save();
      g.translate((n % 2) * 512, (n >> 1) * 512);
      g.beginPath();
      g.rect(0, 0, 512, 512);
      g.clip();
      f();
      g.restore();
    };
    cell(0, () => {
      g.fillStyle = '#2b2724';
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = '#8d9092';
      g.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.moveTo(i * 46, 0);
        g.lineTo(i * 46, 512);
        g.stroke();
      }
      for (let r = 0; r < 6; r++)
        for (let x = 4; x < 500;) {
          const w = 46 + R() * 46,
            h = 60 + R() * 18,
            y = r * 85 + 6 + R() * 5,
            c = pick(HUE);
          g.save();
          g.translate(x + w / 2, y + h / 2);
          g.rotate((R() - 0.5) * 0.07);
          g.fillStyle = 'rgba(0,0,0,.45)';
          g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
          g.fillStyle = c;
          g.fillRect(-w / 2, -h / 2, w, h);
          g.fillStyle = pick(['#fff', '#f7e9b5', '#cfe4f2']);
          g.fillRect(-w / 2 + 4, -h / 2 + 15, w - 8, h * 0.5);
          for (let k = 0; k < 4; k++) {
            g.fillStyle = pick(HUE);
            g.beginPath();
            g.ellipse((R() - 0.5) * w * 0.5, -h * 0.08 + (R() - 0.5) * h * 0.25, 4 + R() * 8, 4 + R() * 8, 0, 0, 7);
            g.fill();
          }
          g.fillStyle = 'rgba(255,255,255,.8)';
          g.fillRect(-w / 2 + 6, h / 2 - 13, w * 0.6, 4);
          g.fillStyle = 'rgba(255,255,255,.18)';
          g.beginPath();
          g.moveTo(-w / 2, -h / 2);
          g.lineTo(-w / 2 + w * 0.5, -h / 2);
          g.lineTo(-w / 2, h / 2);
          g.fill();
          g.restore();
          x += w + 4;
        }
    });
    cell(1, () => {
      g.fillStyle = '#c9d6d6';
      g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 5; r++) {
        const y = r * 100 + 96;
        const a = pick(HUE),
          b = pick(HUE);
        for (let i = 0; i < 13; i++) {
          const c = i < 6 + (r % 3) ? a : b,
            x = 8 + i * 39;
          g.fillStyle = 'rgba(20,30,30,.35)';
          g.fillRect(x + 28, y - 66, 7, 66);
          g.fillStyle = c;
          g.beginPath();
          g.roundRect(x, y - 56, 29, 56, 5);
          g.fill();
          g.fillRect(x + 9, y - 78, 11, 26);
          g.fillStyle = '#f4f1e8';
          g.fillRect(x, y - 38, 29, 17);
          g.fillStyle = 'rgba(255,255,255,.5)';
          g.fillRect(x + 4, y - 54, 4, 50);
        }
        g.fillStyle = '#eef2f2';
        g.fillRect(0, y, 512, 7);
      }
    });
    cell(2, () => {
      g.fillStyle = '#15100c';
      g.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 6; r++) {
        for (let x = 0; x < 512;) {
          const w = 14 + R() * 34,
            h = 28 + R() * 34;
          g.globalAlpha = 0.55;
          g.fillStyle = pick(HUE);
          g.fillRect(x, r * 85 + 74 - h, w, h);
          g.fillStyle = '#fff';
          g.globalAlpha = 0.2;
          g.fillRect(x + 3, r * 85 + 80 - h, w - 6, 8);
          x += w + 1 + R() * 4;
        }
        g.globalAlpha = 1;
        g.fillStyle = '#4b3a2a';
        g.fillRect(0, r * 85 + 74, 512, 6);
      }
    });
    cell(3, () => {
      g.fillStyle = '#e9e5da';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 12; i++) {
        const x = (i % 3) * 170 + 6,
          y = ((i / 3) | 0) * 128 + 6;
        g.fillStyle = pick(['#fff', '#f6f1df', '#f1d9d6', '#dbe6ee']);
        g.fillRect(x, y, 158, 116);
        g.fillStyle = pick(HUE);
        g.fillRect(x + 6, y + 6, 146, 20);
        g.fillStyle = '#77736b';
        for (let k = 0; k < 7; k++) g.fillRect(x + 6, y + 36 + k * 11, k % 3 ? 70 : 60, 4);
        g.fillStyle = '#9d978a';
        g.fillRect(x + 84, y + 34, 68, 60);
      }
    });
  });
}
export function shop(scene, B, G, { box, cyl, bar, tube, geo }, R, met) {
  const b = B.find((q) => q[0] === 25078);
  if (!b) return;
  const r = b[6].map((v) => v / 10),
    N = r.length / 2,
    P = [],
    F = [],
    top = b[4] / 10,
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    pick = (a) => a[(R() * a.length) | 0];
  // stand before edge i, as the houses do: x to the right, z towards the street
  let M4, L;
  const on = (i) => {
    const a = [r[i * 2], r[i * 2 + 1]],
      k = (i + 1) % N,
      c = [r[k * 2], r[k * 2 + 1]],
      dx = c[0] - a[0],
      dz = c[1] - a[1];
    L = Math.hypot(dx, dz);
    const nx = dz / L,
      nz = -dx / L;
    M4 = new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2);
    return L;
  };
  const put = (g) => {
      P.push(g.applyMatrix4(M4));
    },
    solid = (x, z, q) => {
      const v = V(x, 0, z).applyMatrix4(M4);
      G.circle(v.x, v.z, q);
    };
  const flat = (n, x, y, z, w, h, lit = 0, tilt = 0, u = [0, 0, 1, 1]) => {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed(),
      t = g.attributes.uv,
      l = new Float32Array(6).fill(lit);
    for (let i = 0; i < 6; i++)
      t.setXY(
        i,
        ((n % 2) + 0.01 + 0.98 * (u[0] + t.getX(i) * u[2])) / 2,
        1 - ((n >> 1) + 1 - 0.01 - 0.98 * (u[1] + t.getY(i) * u[3])) / 2,
      );
    g.setAttribute('lit', new THREE.BufferAttribute(l, 1));
    F.push(g.rotateX(tilt).translate(x, y, z).applyMatrix4(M4));
  };
  const ball = (x, y, z, s, c, k = [1, 1, 1]) =>
    put(geo(new THREE.IcosahedronGeometry(s, 2).scale(...k).translate(x, y, z), c));
  const leaves = (x, y, z, rx, ry, n, l, cols) => {
    const p = [],
      c = [];
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28,
        d = Math.sqrt(R()),
        q = V(x + Math.cos(a) * d * rx, y + (R() - 0.5) * 2 * ry, z + Math.sin(a) * d * rx),
        t = V(Math.cos(a), 0.4 + R() * 0.9, Math.sin(a)).normalize(),
        u = V(R() - 0.5, R() * 0.4, R() - 0.5)
          .cross(t)
          .normalize(),
        k = l * (0.6 + R() * 0.8),
        e = q.clone().addScaledVector(t, k),
        m = q.clone().addScaledVector(t, k * 0.5);
      m.y += k * 0.12;
      const w = k * 0.24,
        A = m.clone().addScaledVector(u, w),
        B2 = m.clone().addScaledVector(u, -w);
      for (const v of [q, A, e, q, e, B2]) p.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    const o = geo(g, '#fff'),
      a = o.attributes.color,
      C = new THREE.Color();
    for (let i = 0; i < n; i++) {
      C.set(pick(cols)).multiplyScalar(0.75 + R() * 0.5);
      for (let k = 0; k < 6; k++) a.setXYZ(i * 6 + k, C.r, C.g, C.b);
    }
    put(o);
  };
  const plush = (x, y, z, s, c, d) => {
    ball(x, y, z, 0.17 * s, c, [1, 1.2, 0.8]);
    ball(x, y + 0.3 * s, z + 0.02, 0.14 * s, d);
    ball(x, y + 0.28 * s, z + 0.13 * s, 0.055 * s, '#f3e3c6');
    for (const k of [-1, 1]) {
      ball(x + k * 0.11 * s, y + 0.42 * s, z, 0.055 * s, d);
      ball(x + k * 0.19 * s, y + 0.06 * s, z + 0.03, 0.06 * s, c, [1, 1.7, 1]);
      ball(x + k * 0.1 * s, y - 0.24 * s, z + 0.05, 0.075 * s, d, [1, 1.3, 1.2]);
    }
    put(bar([x, y + 0.4 * s, z], [x, 3, z], 0.005, '#cfccc2', 3));
  };
  const bucket = (x, z, c, f) => {
    put(cyl(x, 0.14, z, 0.13, 0.34, c, 0.17, 14));
    if (f) {
      leaves(x, 0.56, z, 0.15, 0.1, 60, 0.16, ['#3c5f31', '#4d7539', '#2f4c28']);
      leaves(x, 0.72, z, 0.2, 0.1, 170, 0.055, f);
    } else
      for (let i = 0; i < 5; i++) {
        const a = R() * 6.28;
        put(bar([x, 0.2, z], [x + Math.cos(a) * 0.16, 1.15 + R() * 0.35, z + Math.sin(a) * 0.12], 0.011, pick(HUE), 5));
      }
    solid(x, z, 0.16);
  };
  const fridge = (x, w, h, c) => {
    put(box(x, 0.14 + h / 2, 0.3, w, h, 0.56, c));
    put(box(x, 0.14 + h - 0.13, 0.585, w - 0.02, 0.24, 0.02, '#f2efe4'));
    put(box(x, 0.14 + h - 0.13, 0.6, w * 0.6, 0.08, 0.01, c));
    put(box(x, 0.34, 0.585, w - 0.06, 0.24, 0.02, '#35383a'));
    for (let k = 0; k < 6; k++) put(box(x, 0.26 + k * 0.035, 0.6, w - 0.12, 0.008, 0.01, '#7c8082'));
    flat(1, x, 0.14 + h * 0.53, 0.59, w - 0.1, h - 0.72, 1);
    for (const s of [-1, 1]) put(box(x + s * (w / 2 - 0.035), 0.14 + h * 0.53, 0.6, 0.04, h - 0.7, 0.03, '#c9cccc'));
    put(box(x + w / 2 - 0.09, 0.14 + h * 0.53, 0.63, 0.02, 0.4, 0.03, '#808487'));
    solid(x, 0.3, 0.36);
  };
  const net = (x, y, z, s) => {
    for (let i = 0; i < 16; i++)
      ball(x + (R() - 0.5) * s, y + (R() - 0.5) * s * 1.7, z + (R() - 0.5) * s * 0.7, 0.085, pick(HUE));
    put(bar([x, y + s * 0.8, z], [x, 3, z], 0.006, '#dedbd0', 3));
  };
  const ac = (x, y, z = 0.3) => {
    put(box(x, y, z, 0.8, 0.56, 0.3, pick(['#cfcdc2', '#bdbaae', '#d8d6cb'])));
    put(geo(new THREE.CircleGeometry(0.2, 18).translate(x - 0.13, y, z + 0.153), '#25282a'));
    for (let k = 0; k < 6; k++) put(box(x - 0.13, y - 0.17 + k * 0.068, z + 0.158, 0.4, 0.008, 0.006, '#9a9b97'));
    put(
      tube(
        [
          [x + 0.38, y - 0.2, 0.2],
          [x + 0.5, y - 0.6, 0.1],
          [x + 0.42, y - 1.1, 0.06],
        ],
        0.018,
        '#d9d6ca',
        8,
      ),
    );
  };

  // ---- the corner itself: packs, a fridge, the way in, toys on the red pier
  on(9);
  put(box(-L / 2 + 0.12, 1.6, 0.06, 0.28, 2.95, 0.1, '#7c2620'));
  put(box(L / 2 - 0.62, 1.6, 0.07, 1.1, 2.95, 0.1, '#8f2a24'));
  put(box(-1.3, 1.45, 0.16, 1.32, 2.35, 0.06, '#3c3530'));
  flat(0, -1.3, 1.5, 0.2, 1.26, 2.2, 0.1);
  flat(3, -1.55, 0.5, 0.42, 0.7, 0.55, 0.05, -0.5);
  put(box(-1.55, 0.32, 0.3, 0.75, 0.36, 0.36, '#8a6a45'));
  fridge(-0.2, 0.72, 2.02, '#d9b21c');
  put(box(0.62, 1.4, 0.02, 0.9, 2.55, 0.02, '#0d0b0a'));
  flat(2, 0.62, 1.55, 0.035, 0.84, 1.9, 0.55);
  put(box(0.62, 0.16, 0.3, 0.9, 0.04, 0.6, '#5d5850'));
  bucket(-0.86, 0.62, '#2a6fb5', ['#a9446a', '#cf7f9b', '#7a4a94']);
  bucket(1.18, 0.5, '#22252a', ['#7d4a96', '#f1ede2', '#c86a92']);
  bucket(1.55, 0.6, '#22252a', ['#f1ede2', '#e7c23a']);
  plush(-0.72, 2.35, 0.6, 1, '#b8453b', '#2f2a28');
  plush(1.35, 2.05, 0.4, 1.25, '#2f64a8', '#e9b53a');
  plush(1.8, 1.55, 0.38, 0.85, '#d86a9b', '#e6d3b2');
  net(-1.95, 1.9, 0.5, 0.3);
  flat(3, 1.52, 1.35, 0.13, 0.75, 0.62, 0.05);
  bucket(2, 0.4, '#d2412f');
  // ---- to the left, along the boulevard: open front, a table with small things, nets of balls
  on(10);
  const E = L / 2;
  for (const x of [E - 1.35, E - 3.9]) {
    put(box(x, 1.42, 0.02, 1.9, 2.5, 0.02, '#0f0c0a'));
    flat(2, x, 1.5, 0.035, 1.85, 2.2, 0.5);
  }
  put(box(E - 1.2, 0.78, 0.55, 1.7, 0.05, 0.7, '#8f8a7e'));
  for (const x of [-0.8, 0.8]) put(box(E - 1.2 + x, 0.45, 0.55, 0.05, 0.64, 0.6, '#6b675e'));
  for (let i = 0; i < 26; i++)
    put(
      box(
        E - 1.95 + R() * 1.5,
        0.86 + R() * 0.03,
        0.28 + R() * 0.54,
        0.1 + R() * 0.12,
        0.1 + R() * 0.1,
        0.08 + R() * 0.1,
        pick(HUE),
      ),
    );
  solid(E - 1.7, 0.55, 0.4);
  solid(E - 0.8, 0.55, 0.4);
  net(E - 0.35, 2.05, 0.7, 0.34);
  net(E - 2.2, 2.2, 0.7, 0.3);
  plush(E - 1.0, 2.3, 0.8, 1.05, '#e8a82a', '#c9483a');
  plush(E - 1.65, 2.35, 0.75, 0.9, '#d86a9b', '#f1e6da');
  plush(E - 2.75, 2.2, 0.6, 1, '#5aa04b', '#5aa04b');
  flat(0, E - 2.62, 1.35, 0.14, 0.7, 1.9, 0.1, 0, [0, 0, 0.5, 1]);
  bucket(E - 2.5, 0.5, '#c93c2d');
  bucket(E - 2.95, 0.45, '#2f8a57', ['#e7c23a', '#e88b2b']);
  flat(3, E - 5.4, 1.5, 0.1, 0.9, 1.1, 0.04);
  for (let i = 0; i < 4; i++)
    put(
      box(
        E - 5.3 + (i % 2) * 0.5,
        0.32 + (i >> 1) * 0.33,
        0.34,
        0.46,
        0.32,
        0.36,
        pick(['#a7824f', '#98764a', '#b08d5a']),
      ),
    );
  // ---- to the right: a red fridge, a dark doorway, a parked bicycle
  on(8);
  fridge(-L / 2 + 0.75, 0.74, 2.05, '#a8271f');
  for (const x of [-0.35, 1.15]) {
    put(box(x, 1.4, 0.02, 1.05, 2.5, 0.02, '#0e0c0b'));
    flat(2, x, 1.5, 0.035, 1, 2.1, 0.4);
  }
  net(-L / 2 + 1.35, 1.7, 0.45, 0.26);
  put(box(0.42, 1.75, 0.07, 0.5, 0.9, 0.03, '#d9c832'));
  bucket(0.45, 0.4, '#7d8288', ['#4f7d3f', '#6c9450']);
  bucket(1.95, 0.4, '#3b7fc0');
  {
    const y = 0.14 + 0.34,
      z = 0.85,
      q = 1.1;
    for (const s of [-1, 1]) {
      put(geo(new THREE.TorusGeometry(0.33, 0.018, 5, 26).translate(q + s * 0.52, y, z), '#17181a'));
      for (let k = 0; k < 8; k++)
        put(
          bar(
            [q + s * 0.52, y, z],
            [q + s * 0.52 + Math.cos(k * 0.785) * 0.32, y + Math.sin(k * 0.785) * 0.32, z],
            0.003,
            '#9da1a4',
            3,
          ),
        );
    }
    const c = '#3f6d4e';
    for (const [a, d] of [
      [
        [-0.52, 0],
        [-0.18, 0.5],
      ],
      [
        [-0.18, 0.5],
        [0.4, 0.52],
      ],
      [
        [-0.12, 0],
        [-0.2, 0.58],
      ],
      [
        [-0.12, 0],
        [0.4, 0.5],
      ],
      [
        [-0.52, 0],
        [-0.12, 0],
      ],
      [
        [0.52, 0],
        [0.38, 0.66],
      ],
    ])
      put(bar([q + a[0], y + a[1], z], [q + d[0], y + d[1], z], 0.016, c, 6));
    put(box(q - 0.21, y + 0.62, z, 0.24, 0.05, 0.13, '#1b1b1c'));
    put(bar([q + 0.38, y + 0.68, z - 0.25], [q + 0.38, y + 0.68, z + 0.25], 0.012, '#2a2b2d', 5));
    put(box(q + 0.55, y + 0.5, z, 0.28, 0.2, 0.3, '#7b7f82'));
    solid(q - 0.4, z, 0.3);
    solid(q + 0.4, z, 0.3);
  }
  // ---- the canopy: red paint gone in long patches, two tubes under it, junk on top
  for (const i of [8, 9, 10]) {
    on(i);
    const w = L / 2 + (i === 9 ? 0.55 : 0.3);
    for (let x = -w; x < w - 0.3;) {
      const l = 0.25 + R() * 0.9;
      if (R() < 0.52) {
        const s = new THREE.Shape(),
          n = 9,
          d = 0.05 + R() * 0.1;
        s.moveTo(x, 3.245);
        for (let k = 0; k <= n; k++) s.lineTo(x + (l * k) / n, 3.245 - (k % n ? d * (0.35 + R() * 0.8) : 0));
        s.lineTo(x + l, 3.245);
        put(geo(new THREE.ShapeGeometry(s).translate(0, 0, 1.156), pick(['#c9c5b8', '#b7b3a6', '#d3cfc3'])));
      }
      x += l;
    }
    put(box(0, 3, 0.85, 1.5, 0.05, 0.09, '#e9ebe6'));
  }
  on(9);
  for (const [x, z, w, d, a, c] of [
    [-0.9, 0.6, 1.9, 0.14, 0.16, '#4a2b26'],
    [0.2, 0.75, 1.6, 0.12, -0.1, '#7d766a'],
    [0.9, 0.5, 1.3, 0.3, 0.07, '#8e2f2a'],
    [-0.2, 0.45, 1, 0.35, 0.1, '#3d4a3f'],
  ])
    put(
      geo(
        new THREE.BoxGeometry(w, 0.07, d)
          .rotateZ(a)
          .rotateY(a * 2)
          .translate(x, 3.42, z),
        c,
      ),
    );
  put(geo(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 12).rotateZ(1.2).translate(-0.7, 3.46, 0.85), '#2d6aa8'));
  put(geo(new THREE.CylinderGeometry(0.15, 0.11, 0.26, 12).translate(-1.6, 3.38, 0.7), '#d95a2c'));
  for (const [a, c] of [
    [
      [0.2, 3.24],
      [0.2, 3.72],
    ],
    [
      [1.9, 3.24],
      [1.9, 3.72],
    ],
    [
      [0.2, 3.72],
      [1.9, 3.72],
    ],
    [
      [-1.7, 3.24],
      [-1.7, 3.6],
    ],
  ])
    put(bar([a[0], a[1], 1.02], [c[0], c[1], 1.02], 0.018, '#dcdcd4', 5));
  on(10);
  for (let i = 0; i < 9; i++)
    put(
      geo(
        new THREE.BoxGeometry(0.3 + R() * 0.8, 0.05 + R() * 0.2, 0.2 + R() * 0.3)
          .rotateY(R() * 3)
          .translate((R() - 0.4) * 6, 3.32, 0.3 + R() * 0.5),
        pick(['#6b5a43', '#8a857a', '#46525a', '#a39a86', '#7b2f29']),
      ),
    );
  on(8);
  for (let i = 0; i < 5; i++)
    put(
      geo(
        new THREE.BoxGeometry(0.3 + R() * 0.9, 0.05 + R() * 0.16, 0.2 + R() * 0.3)
          .rotateY(R() * 3)
          .translate((R() - 0.5) * 4, 3.3, 0.3 + R() * 0.5),
        pick(['#6b5a43', '#8a857a', '#46525a', '#a39a86']),
      ),
    );
  // ---- an old advertising cloth, torn and twisted, hangs from the corner balcony; no picture on it
  on(9);
  {
    const g = new THREE.PlaneGeometry(1, 1, 14, 18),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = 0.5 - p.getY(i),
        w = 0.98 * (1 - v * 0.62 + 0.1 * Math.sin(v * 9));
      p.setXYZ(
        i,
        -0.35 + u * w + 0.12 * v,
        5.62 - v * 2.25,
        0.93 - v * 0.3 + 0.055 * Math.sin(u * 17 + v * 5) * (0.3 + v) + 0.05 * Math.sin(v * 13),
      );
    }
    g.computeVertexNormals();
    const q = geo(g, '#8c2430'),
      a = q.attributes.color;
    const o = q.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const k = Math.abs(o.getX(i) + 0.35 - (0.12 * (5.62 - o.getY(i))) / 2.25);
      if (k < 0.2) a.setXYZ(i, 0.045, 0.03, 0.035);
    }
    put(q);
  }
  // ---- green shade net in a wooden frame, then the bars, boxes and pipes of the mezzanine
  on(10);
  {
    const x0 = E - 1.9,
      x1 = E - 0.25,
      z = 0.42;
    {
      const w = x1 - x0,
        g = new THREE.PlaneGeometry(w, 1.35, 40, 16),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / w + 0.5,
          v = 0.5 - p.getY(i) / 1.35;
        p.setXYZ(
          i,
          (x0 + x1) / 2 + p.getX(i),
          4.98 - v * (1.25 + 0.16 * Math.sin(u * 23) + 0.1 * Math.sin(u * 61) - 0.3 * Math.max(0, u - 0.6)),
          z + 0.035 * Math.sin(u * 34 + v * 3) * (0.4 + v) + 0.02 * Math.sin(v * 11 + u * 9),
        );
      }
      g.computeVertexNormals();
      const q = geo(g, '#fff'),
        a = q.attributes.color,
        o = q.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const k = 0.55 + 0.3 * Math.sin(o.getX(i) * 21) * Math.sin(o.getY(i) * 3.1) + 0.25 * (5 - o.getY(i));
        a.setXYZ(i, 0.03 * k + 0.012, 0.125 * k, 0.07 * k);
      }
      put(q);
    }
    for (const y of [3.62, 5.0]) put(box((x0 + x1) / 2, y, z + 0.02, x1 - x0 + 0.1, 0.05, 0.04, '#a5814f'));
    for (const x of [x0, x1]) put(box(x, 4.3, z + 0.02, 0.05, 1.45, 0.04, '#a5814f'));
  }
  for (const i of [8, 6, 2]) {
    on(i);
    const w = Math.min(L - 0.6, 2.4);
    for (let x = -w / 2; x <= w / 2; x += 0.11) put(bar([x, 3.7, 0.13], [x, 5.02, 0.13], 0.009, '#dedcd2', 4));
    for (const y of [3.7, 4.35, 5.02]) put(bar([-w / 2, y, 0.13], [w / 2, y, 0.13], 0.011, '#dedcd2', 4));
  }
  for (const [i, x, y] of [
    [10, E - 2.6, 4.55],
    [10, E - 3.7, 3.75],
    [10, E - 4.8, 4.5],
    [10, E - 6.2, 3.9],
    [9, -0.95, 4.6],
    [9, 0.9, 4.65],
    [8, 1.9, 3.75],
    [2, -2.4, 3.8],
    [2, 2.9, 4.4],
    [12, 4.6, 3.75],
    [12, 1.2, 4.45],
    [12, -2.5, 3.8],
  ]) {
    on(i);
    ac(x, y);
  }
  for (const [i, x, y] of [
    [9, -1.72, 5.02],
    [9, 1.65, 4.9],
    [10, 0, 5],
    [8, -1.8, 5],
  ]) {
    on(i);
    put(box(x, y, 0.1, 0.34, 0.24, 0.12, pick(['#c3bda5', '#a9a893', '#8c918f'])));
    put(box(x, y, 0.165, 0.28, 0.015, 0.01, '#5d5b52'));
  }
  // ---- cables: bundles that sag from corner to corner and loose ends that nobody took down
  for (const [i, n] of [
    [9, 20],
    [10, 24],
    [8, 18],
    [12, 16],
    [2, 14],
  ]) {
    on(i);
    const w = L / 2;
    for (let k = 0; k < n; k++) {
      const y = 5.22 - R() * 0.42,
        s = 0.06 + R() * 0.42,
        z = 0.09 + R() * 0.14;
      put(
        tube(
          [
            [-w, y + (R() - 0.5) * 0.1, z],
            [-w * 0.4, y - s * (0.6 + R() * 0.5), z + 0.05],
            [w * 0.3, y - s * (0.5 + R() * 0.6), z + 0.04],
            [w, y + (R() - 0.5) * 0.16, z],
          ],
          0.008 + R() * 0.009,
          pick(['#151413', '#232120', '#38342f', '#b9b5a8', '#4a4640']),
          14,
        ),
      );
    }
    for (let k = 0; k < n / 2; k++) {
      const x = (R() - 0.5) * L * 0.94,
        y = 5.1 - R() * 0.3,
        l = 0.5 + R() * 1.3;
      put(
        tube(
          [
            [x, y, 0.1],
            [x + (R() - 0.5) * 0.3, y - l * 0.5, 0.16],
            [x + (R() - 0.5) * 0.5, y - l, 0.09],
          ],
          0.007 + R() * 0.006,
          pick(['#171614', '#2b2826', '#c0bcae']),
          9,
        ),
      );
    }
    for (let k = 0; k < 3; k++) {
      const x = (R() - 0.5) * L * 0.85;
      put(bar([x, 3.24, 0.07], [x, 5.2, 0.07], 0.022 + R() * 0.03, pick(['#8f8b7e', '#a5a192', '#6d6a61']), 7));
    }
  }
  // ---- balconies: pots, a chair, a drying rack, a broom; a long dark awning over the loggia of the side street
  const pot = (x, y, z, s, c) => {
      put(cyl(x, y, z, 0.1 * s, 0.2 * s, c, 0.14 * s, 10));
      leaves(x, y + 0.42 * s, z, 0.17 * s, 0.2 * s, 110, 0.15 * s, ['#3f6130', '#567a3a', '#2f4d28', '#6b8b45']);
      if (R() < 0.35) leaves(x, y + 0.55 * s, z, 0.18 * s, 0.14 * s, 30, 0.06, ['#c2507a', '#d9d5c8', '#c84a3a']);
    },
    chair = (x, y, z, c) => {
      put(box(x, y + 0.42, z, 0.42, 0.04, 0.4, c));
      put(box(x, y + 0.7, z - 0.19, 0.42, 0.46, 0.04, c));
      for (const a of [-1, 1])
        for (const d of [-1, 1]) put(box(x + a * 0.18, y + 0.2, z + d * 0.17, 0.03, 0.42, 0.03, c));
    };
  on(10);
  const y = 5.56,
    w3 = L / 3;
  pot(w3 - 0.55, y, 0.55, 1.5, '#b4603f');
  pot(w3 + 0.5, y, 0.6, 1, '#2c2f2f');
  pot(w3 - 0.1, y, 0.62, 0.8, '#3f8fc0');
  put(bar([w3 - 0.7, y, 0.5], [w3 - 0.5, y + 1.7, 0.3], 0.015, '#8a6a45', 5));
  put(box(w3, y + 1.75, 0.45, 1.9, 0.03, 0.9, '#58534a'));
  chair(-w3 + 0.3, y, 0.45, '#e8e6de');
  pot(-w3 - 0.5, y, 0.6, 1.2, '#a5553a');
  pot(0.4, y, 0.6, 1.1, '#7a7468');
  on(12);
  for (let i = 0; i < 9; i++)
    pot(-L / 2 + 0.9 + i * 1.45, y, 0.62, 0.8 + R() * 0.7, pick(['#b4603f', '#a5553a', '#5b6f7c', '#c98a4b']));
  on(2);
  put(geo(new THREE.BoxGeometry(L - 0.5, 0.03, 1.5).rotateX(0.32).translate(0, 8.02, 0.75), '#262a30'));
  for (let x = -L / 2 + 0.4; x < L / 2 - 0.3; x += 0.32)
    put(box(x, 7.68, 1.47, 0.3, 0.18 + R() * 0.03, 0.015, '#2d3138'));
  for (let i = 0; i < 9; i++)
    pot(
      -L / 2 + 0.8 + i * 0.98,
      i % 2 ? y : 6.45,
      0.66,
      0.8 + R() * 0.6,
      pick(['#c2507a', '#b4603f', '#4d8a4a', '#a5553a']),
    );
  chair(-1.3, y, 0.45, '#3a3532');
  chair(1.6, y, 0.4, '#e8e6de');
  tiers(scene, mergeGeometries(P.map((g) => (g.index ? g.toNonIndexed() : g))), met, 'shop', {
    near: 7,
    S: 20,
    far: 110,
    size: 0.06,
  });
  const f = new THREE.Mesh(
    mergeGeometries(F),
    std(
      { map: goods(R), roughness: 0.5 },
      {
        key: 'goods',
        vHead: 'attribute float lit; varying float vLit;',
        vMain: 'vLit=lit;',
        fHead: 'varying float vLit;',
        emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vLit*mix(.10,.8,uNight);',
      },
    ),
  );
  f.receiveShadow = true;
  scene.add(f);
}
