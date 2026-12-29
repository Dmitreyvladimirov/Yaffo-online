// The flea market of Jaffa: the houses around the crossing of Beit Eshel and Olei Zion, after street panoramas of 2023 (Mapillary
// contributors, CC BY-SA 4.0) and photographs of 2019 (Wikimedia Commons). The pictures are reference only, none is in the game.
// Outlines are the city's. Heights of 37409 and 37718 follow the pictures, the register is out of date there. Backs are guessed.
// Shared by both looks. What stands on the pavement is in bazaar.js.
import * as THREE from 'three';

const M4 = () => new THREE.Matrix4(),
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  },
  row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i));
export const MARKET = {
  4618: '#cdbb98',
  6409: '#d8cfbc',
  4841: '#d9c3b2',
  6407: '#bfa684',
  1873: '#c7a983',
  6408: '#c4b08c',
  4513: '#c2ab88',
  7135: '#c2ab88',
  4845: '#e6cf9c',
  37718: '#e6cf9c',
  25035: '#e9dcc0',
  2060: '#d9a18b',
  4644: '#c9b795',
  37409: '#dd9e98',
};
// top of the walls in decimetres
export const MARKET_H = {
  4618: 70,
  6409: 98,
  4841: 95,
  6407: 70,
  1873: 156,
  6408: 64,
  4513: 64,
  7135: 64,
  4845: 112,
  37718: 118,
  25035: 136,
  2060: 130,
  4644: 66,
  37409: 138,
};
const ST = '#d2c5ab',
  ST2 = '#c4b399',
  PALE = '#ddd3bd',
  TIN = '#cfd0cb',
  DARK = '#2b2d30',
  WOOD = '#8a5a35',
  IRON = '#35342f',
  LOUV = '#8d7f6c';

const pointed = (x, w, h, rise, o = {}) => ({ x, y: 0.1, w, h, arch: rise, pt: 1, d: 0.45, k: 'S', ...o });
// line of an arch: points from the left springing to the right one
const curve = (w, rise, n = 14, pt = 1) => {
  const u = w / 2,
    r = (rise * rise + u * u) / (2 * u);
  return Array.from({ length: n + 1 }, (_, i) => {
    const X = -u + (w * i) / n,
      e = u - Math.abs(X);
    return [
      X,
      pt ? Math.sqrt(Math.max(0, r * r - (r - e) * (r - e))) : rise * Math.sqrt(Math.max(0, 1 - (X / u) ** 2)),
    ];
  });
};
// cut stones around an arch
const ring = (h, q, col, t = 0.26, z = 0.05) => {
  const c = curve(q.w + t, q.arch + t / 2, 14, q.pt),
    H = q.y + q.h - q.arch;
  for (let i = 0; i + 1 < c.length; i++) {
    const [a, b] = c[i],
      [e, f] = c[i + 1],
      l = Math.hypot(e - a, f - b);
    h.put(
      new THREE.BoxGeometry(l * 1.04, t, z)
        .rotateZ(Math.atan2(f - b, e - a))
        .translate(q.x + (a + e) / 2, H + (b + f) / 2, z / 2),
      i % 2 ? col : '#bfa57b',
    );
  }
};
// a pointed tin hood on ribs over an arched door, with a fan of bars behind it
const hood = (h, q, d = 1.15, col = '#d5d8d6') => {
  const c = curve(q.w + 0.5, q.arch + 0.3),
    H = q.y + q.h - q.arch;
  for (let i = 0; i + 1 < c.length; i++) {
    const [a, b] = c[i],
      [e, f] = c[i + 1],
      l = Math.hypot(e - a, f - b),
      an = Math.atan2(f - b, e - a);
    h.put(
      new THREE.BoxGeometry(l * 1.03, 0.03, d).rotateZ(an).translate(q.x + (a + e) / 2, H + (b + f) / 2, d / 2),
      col,
    );
    for (const z of [0.15, d - 0.03])
      h.put(
        new THREE.BoxGeometry(l * 1.03, 0.05, 0.05).rotateZ(an).translate(q.x + (a + e) / 2, H + (b + f) / 2 - 0.04, z),
        DARK,
      );
  }
  fan(h, q, -0.12);
  for (const s of [-1, 1])
    h.line(
      [
        [q.x + s * (q.w / 2 + 0.2), H - 0.5, 0.03],
        [q.x + s * (q.w / 2 + 0.23), H, d - 0.05],
      ],
      0.02,
      DARK,
    );
};
const fan = (h, q, z = -0.2, col = '#54483a') => {
  const c = curve(q.w, q.arch, 12, q.pt),
    H = q.y + q.h - q.arch;
  for (const [a, b] of c.slice(1, -1)) {
    const l = Math.hypot(a, b);
    h.put(new THREE.BoxGeometry(l, 0.03, 0.03).rotateZ(Math.atan2(b, a)).translate(q.x + a / 2, H + b / 2, z), col);
  }
  h.box(q.x, H, z, q.w, 0.07, 0.06, col);
};
// an open shop: a dark deep room with shelves full of small things; at night its back wall glows
const den = (h, x, w, H, seed = 1, y = 0.1) => {
  h.pane(x, 0.9, w, H - 0.9, -1.55, 1);
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++) {
      const Y = 0.55 + k * 0.55;
      h.box(x + s * (w / 2 - 0.25), Y, -0.95, 0.42, 0.04, 1.1, '#6b4c33');
      for (let i = 0; i < 5; i++) {
        const a = hash(seed + k * 7 + i * 3 + s),
          t = 0.12 + a * 0.3;
        h.box(
          x + s * (w / 2 - 0.25),
          Y + t / 2 + 0.02,
          -1.4 + i * 0.23,
          0.12 + a * 0.2,
          t,
          0.15,
          ['#b98a3e', '#8e3b30', '#d9cfb8', '#3f6a78', '#6d7f4a', '#a9713c', '#c9c4b6', '#5a3f58'][Math.floor(a * 8)],
        );
      }
    }
  h.box(x, 0.45, -1.2, w * 0.4, 0.8, 0.5, '#7a5233');
  for (let i = 0; i < 4; i++) {
    const a = hash(seed * 3 + i),
      t = 0.15 + a * 0.25;
    h.box(x + (i - 1.5) * w * 0.1, 0.85 + t / 2, -1.2, 0.16, t, 0.16, ['#c7973f', '#e2dac6', '#7f2f2a', '#47707a'][i]);
  }
};
const room = (x, w, H, y = 0.1) => ({ x, y, w, h: H, k: 'x', col: '#1c1713', d: 1.7 });
const tin = (h, x, y, w, d, col = TIN) => {
  h.awning(x, y, w, d, col);
  for (let i = 0; i < w / 0.22; i++)
    h.put(
      new THREE.BoxGeometry(0.05, 0.035, d)
        .rotateX(0.35)
        .translate(x - w / 2 + (i + 0.5) * 0.22, y - d * 0.17 + 0.02, d / 2),
      '#b9bab4',
    );
  for (const s of [-1, 1])
    h.line(
      [
        [x + s * (w / 2 - 0.1), y - 0.75, 0.02],
        [x + s * (w / 2 - 0.1), y - d * 0.34, d - 0.08],
      ],
      0.018,
      IRON,
    );
};
const cables = (h, L, y, n = 4, seed = 1) => {
  for (let c = 0; c < n; c++)
    h.line(
      [
        [-L / 2, y - c * 0.08, 0.06],
        [-L * 0.2, y - 0.22 - 0.2 * hash(c + seed), 0.1],
        [L * 0.15, y - 0.1 - 0.2 * hash(c * 3 + seed), 0.1],
        [L / 2, y + 0.05 - c * 0.1, 0.06],
      ],
      0.013,
      '#211f1c',
    );
};
const cornice = (h, L, y, col = PALE) => {
  h.box(0, y, 0.1, L + 0.1, 0.16, 0.26, col);
  h.box(0, y - 0.18, 0.05, L + 0.05, 0.2, 0.14, col);
  h.box(0, y + 0.14, 0.14, L + 0.16, 0.1, 0.36, col);
};
// rusted beams left from old canopies
const stubs = (h, L, y, n) =>
  row(L, n, (x, i) =>
    h.put(new THREE.BoxGeometry(0.07, 0.09, 0.75).rotateX(-0.2 - 0.2 * hash(i)).translate(x, y, 0.36), '#6d4434'),
  );
const at = (h, F, x, w) => {
  h.F = F.clone().multiply(M4().makeTranslation(x, 0, 0));
  h.L = w;
  return w;
};
const plain = (h, top, col, front, stone) => {
  for (let i = 0; i < h.P.length; i++) {
    if (front.includes(i)) continue;
    const L = h.on(i);
    h.stone = stone ? 1 : 0;
    if (L > 0.02) h.wall(0, top, col);
    h.stone = 0;
  }
};
const leaves = (h, x0, x1, y0, y1, n, seed) => {
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3 + seed),
      b = hash(i * 7 + seed * 2),
      c = hash(i * 11 + seed);
    h.put(
      new THREE.OctahedronGeometry(0.1 + 0.12 * c)
        .scale(1.3, 0.9, 0.6)
        .rotateZ(a * 6)
        .translate(x0 + (x1 - x0) * a, y1 - (y1 - y0) * b * b, 0.1 + 0.12 * c),
      ['#56703a', '#6d8445', '#3f5c30', '#83964f'][i % 4],
    );
  }
};
const consoles = (h, x, y, w, n, d = 1) =>
  row(w, n, (X) => {
    h.box(x + X, y - 0.26, d * 0.3, 0.2, 0.24, d * 0.6, PALE);
    h.box(x + X, y - 0.42, d * 0.17, 0.2, 0.2, d * 0.34, PALE);
  });
// a tall window with a round head, stone rim, glass and louvres folded back against the wall
const tall = (x, y, w, h, o = {}) => ({
  x,
  y,
  w,
  h,
  arch: w / 2,
  k: 'g',
  col: '#e4dfd2',
  d: 0.32,
  n: 2,
  bar: 0.72,
  ...o,
});
const louv = (h, q, col = LOUV) => {
  const H = q.h - q.w / 2;
  for (const s of [-1, 1]) h.slats(q.x + s * (q.w * 0.75 + 0.06), q.y, q.w * 0.48, H, 0.05, col);
};
// low stone shops in a row: each bay is an open room, a shutter or an arch, under tin roofs of all kinds
const souk = (h, L, top, seed, wall = ST, w0 = 3.6) => {
  const n = Math.max(1, Math.round(L / w0)),
    w = L / n,
    O = row(L, n, (x, j) => {
      const a = hash(j * 5.3 + seed),
        W = Math.min(w - 0.7, 3.4);
      return a < 0.5
        ? { ...room(x, W, 2.75), s: j }
        : a < 0.72
          ? pointed(x, Math.min(W, 2.7), Math.min(4.2, top - 1.4), 1.5, { col: ['#3d6f6b', DARK, '#6b4630'][j % 3] })
          : { x, y: 0.1, w: W, h: 2.8, k: 'r', d: 0.35, col: ['#8f9492', '#5f7d86', '#a59f8f'][j % 3] };
    });
  h.stone = 1;
  h.wall(0, top, wall, O);
  h.stone = 0;
  for (const q of O) {
    h.fill(q);
    if (q.pt) {
      ring(h, q, PALE);
      fan(h, q);
    } else if (q.k === 'x') den(h, q.x, q.w, q.h, seed + q.s);
    const a = hash(q.x + seed * 2);
    if (!q.pt)
      tin(
        h,
        q.x,
        3.35 + a * 0.25,
        q.w + 0.5,
        1.2 + a * 0.7,
        ['#cfd0cb', '#8b8d8a', '#5d6163', '#b9ad93', '#7a4a3a'][Math.floor(a * 5)],
      );
    if (a > 0.55) h.ac(q.x + w * 0.3, top - 1.5);
  }
  cornice(h, L, top - 0.3);
  cables(h, L, top - 0.9, 5, seed);
  if (L > 6) {
    stubs(h, L, top - 0.75, Math.round(L / 1.6));
    h.pipe(L / 2 - 0.3, 0.1, top - 0.5, '#9a988d');
    leaves(h, -L / 2, L / 2, top - 0.5, top, 10, seed);
  }
};

export const MARKETS = {
  // north-east side of Beit Eshel: one long low stone house with a moulded cornice. From the corner to the left: a cafe, a shop with
  // crates, a grey shutter under a striped cloth, a covered passage, a wall of socks, the shakshuka house, an antique dealer
  4618(h, top) {
    plain(h, top - 0.4, '#c7b592', [0, 2, 4, 6, 8, 9, 10, 13, 17], 1);
    const L = h.on(9),
      F = h.F.clone(),
      R = L / 2,
      bay = (a, b) => [R - (a + b) / 2, b - a];
    const O = [
      { x: R - 2.5, y: 0.1, w: 2.9, h: 3.35, arch: 0.55, k: 'S', col: '#241f1d', d: 0.4 },
      room(R - 6.6, 3.2, 2.9),
      { x: R - 10.1, y: 0.1, w: 2.5, h: 2.75, k: 'r', col: '#8e9290', d: 0.3 },
      room(R - 13.4, 2.9, 3.4),
      room(R - 17, 3.1, 2.8),
      { x: R - 20.6, y: 0.1, w: 2.5, h: 3.3, arch: 0.5, k: 'S', col: '#4a3a2c', d: 0.5 },
      room(R - 24.4, 3.3, 2.8),
    ];
    h.stone = 1;
    h.wall(0, top, PALE, O);
    h.stone = 0;
    for (const q of O) h.fill(q);
    den(h, O[1].x, 3.2, 2.9, 3);
    den(h, O[3].x, 2.9, 3.4, 8);
    den(h, O[4].x, 3.1, 2.8, 5);
    den(h, O[6].x, 3.3, 2.8, 9);
    h.box(O[0].x, 3.75, 0.22, 3.6, 0.5, 0.4, '#26211f');
    h.box(R - 0.75, 2.1, 0.06, 0.95, 1.1, 0.06, '#2e2b29');
    h.box(R - 0.75, 2.1, 0.1, 0.8, 0.02, 0.02, '#d9cda8');
    h.box(O[1].x, 3.35, 0.2, 3.4, 0.9, 0.06, '#efece2');
    h.box(O[1].x + 0.9, 3.2, 0.235, 1.4, 0.4, 0.02, '#e8c435');
    h.box(O[1].x - 1, 3.2, 0.235, 0.7, 0.4, 0.02, '#c23a30');
    h.awning(O[2].x, 3.45, 2.9, 1, '#a59e97', '#c9c3b9');
    for (const s of [-1, 1]) {
      h.box(O[2].x + s * 1.75, 2.9, 0.07, 0.42, 5.6, 0.14, PALE);
      h.box(O[2].x + s * 1.75, 5.35, 0.12, 0.6, 0.3, 0.24, PALE);
    }
    h.box(O[3].x, 4.25, 0.16, 3.3, 1.15, 0.05, '#d8cdb8');
    tin(h, O[4].x, 3.35, 4.6, 1.5, '#eceae4');
    tin(h, O[6].x, 3.4, 4.4, 1.2, '#dfe0dc');
    h.awning(O[5].x, 3.85, 3, 0.8, '#a22c38');
    h.box(O[5].x, 3.2, 0.1, 2.7, 0.36, 0.08, '#1f1c1b');
    for (let i = 0; i < 9; i++)
      h.box(O[5].x + (i - 4) * 0.3, 4.5 + 0.22 * Math.cos((i - 4) * 0.3), 0.12, 0.2, 0.32, 0.08, '#c4273a');
    leaves(h, O[5].x + 0.8, O[5].x + 2, 1.2, 5.4, 46, 3);
    for (const s of [-1, 1]) {
      h.rail(O[5].x + s * 1.25, 0.1, 0.7, 0.3, '#4c5a44', true);
    }
    row(L, 7, (x, i) => {
      if (i % 2) h.box(x, 5.25, 0.03, 1.9, 0.5, 0.04, '#d2c198');
    });
    cornice(h, L, top - 0.35);
    stubs(h, L * 0.55, top - 0.85, 9);
    cables(h, L, 5.2, 6, 2);
    h.pipe(R - 11.8, 0.1, top - 0.4, '#b5b0a2');
    h.pipe(-R + 0.3, 0.1, top - 0.4, '#b5b0a2');
    h.box(O[6].x + 1.5, top + 1.5, -2, 4.6, 0.08, 3.4, '#6d3a30');
    for (const s of [-1, 1]) h.box(O[6].x + 1.5 + s * 2, top + 0.5, -0.6, 0.08, 2, 0.08, '#8d8f8c');
    h.put(
      new THREE.CylinderGeometry(0.4, 0.4, 2.6, 12).rotateZ(1.57).translate(O[6].x + 2, top + 0.7, -1.6),
      '#c3c6c4',
    );
    h.ac(O[5].x - 1.4, 5.2);
    for (const i of [0, 2, 4, 6, 8]) {
      const l = h.on(i);
      souk(h, l, top - 0.5, i + 2, ST, 4.4);
      if (i % 4 === 0) h.awning(0, 3.7, l - 0.2, 2.2, i ? '#6d6257' : '#3f7f78');
    }
    for (const i of [10, 13, 17]) souk(h, h.on(i), top - 0.5, i, ST);
  },
  // next to it: shutters below, a white ruined floor with empty windows above
  6409(h, top) {
    plain(h, top - 0.9, '#d6ccb8', [1, 2, 3], 1);
    for (const i of [1, 2, 3]) {
      const L = h.on(i);
      souk(h, L, 5.6, i * 3 + 1, PALE, 4);
      h.stone = 1;
      h.face(
        5.6,
        i === 1 ? top : top - 1,
        '#e3dccb',
        L > 5
          ? row(L, 3, (x, j) => ({
              x,
              y: 6.5,
              w: 1.1,
              h: 2,
              k: j === 1 ? 'g' : 'x',
              col: j === 1 ? '#6b5a48' : '#4a4640',
              d: 0.5,
            }))
          : [],
      );
      h.stone = 0;
      if (L > 5)
        row(L, 3, (x) => {
          h.box(x, 8.58, 0.05, 1.5, 0.16, 0.12, PALE);
          h.box(x, 6.42, 0.08, 1.5, 0.12, 0.18, PALE);
        });
      h.band(i, i + 1, top - 0.12, top + 0.06, -0.2, 0.1, '#d2c6ac');
    }
  },
  // a white patched house over a dark shop front, then brick arches
  4841(h, top) {
    plain(h, 7, '#cdb79a', [12, 14, 16], 1);
    let L = h.on(14);
    h.face(0, 3.9, '#35302d', [room(-1.5, 2.2, 2.7), { x: 1.4, y: 0.1, w: 2.4, h: 2.7, k: 'S', col: '#1f1f21' }]);
    den(h, -1.5, 2.2, 2.7, 4);
    h.box(0, 3.35, 0.12, L, 0.75, 0.16, '#1d1c1d');
    tin(h, 0, 4.1, L, 1.1, '#77756f');
    h.face(3.9, top, '#e9d9d0', [
      { x: -1.5, y: 6.2, w: 1.1, h: 1.6, k: 'x', col: '#39474a' },
      { x: 0.4, y: 5.4, w: 0.8, h: 2.3, k: 'g', col: '#8b5a48' },
      { x: 2, y: 6.6, w: 1, h: 1.4, k: 's', col: '#3d4f5a' },
    ]);
    h.slats(-2.35, 6.2, 0.55, 1.6, 0.05, '#3d4f5a');
    for (let i = 0; i < 6; i++)
      h.box(-2.3 + i * 0.9, 4.6 + hash(i) * 1.4, 0.006, 0.5 + hash(i * 3), 0.3 + hash(i * 5) * 0.5, 0.01, '#a79c92');
    h.ac(2.2, 4.7);
    h.box(0, top - 0.05, 0.25, L + 0.3, 0.1, 0.7, '#7a4a3c');
    cables(h, L, 5.6, 4, 7);
    L = h.on(12);
    souk(h, L, 6.4, 5, ST2, 3.6);
    h.stone = 1;
    h.face(
      6.4,
      top,
      '#c9ad85',
      row(L, 4, (x, j) => ({ x, y: 6.9, w: 1, h: 1.5, k: j % 2 ? 'g' : 's', col: j % 2 ? '#e8e2d4' : '#5d7480' })),
    );
    h.stone = 0;
    h.box(0, top, 0.02, L + 0.1, 0.14, 0.3, PALE);
    h.on(16);
    h.wall(0, 6.6, ST2);
  },
  // brown stone arches: antiques, a door between, a wide arch of furniture, a stair
  6407(h, top) {
    plain(h, top - 0.6, '#b89d78', [12], 1);
    const L = h.on(12),
      R = L / 2,
      O = [
        pointed(-R + 2.2, 3, 4.5, 1.9, { k: '', d: 1.7 }),
        pointed(-R + 5.9, 2.2, 4.5, 1.6, { k: '', d: 0.6 }),
        { x: -R + 10.7, y: 0.1, w: 5, h: 4.9, arch: 2.1, k: '', d: 1.7 },
        { x: R - 1.5, y: 0.1, w: 1.1, h: 2.5, k: 'x', col: '#4c4038', d: 0.6 },
      ];
    h.stone = 1;
    h.wall(0, top, ST2, O);
    h.stone = 0;
    for (const q of O.slice(0, 3)) {
      ring(h, q, '#cbb088', 0.3);
      h.box(q.x, (q.y + q.h) / 2, -q.d - 0.02, q.w, q.h, 0.04, '#1c1713');
      h.box(q.x, 3.05, -0.3, q.w, 0.16, 0.2, '#7f7a70');
      if (q.w > 2.5) {
        den(h, q.x, q.w, 2.9, q.w * 3);
        h.box(q.x, 3.9, -0.4, q.w * 0.7, 1, 0.04, '#d9d6cf');
        tin(h, q.x, 3.15, q.w + 0.5, 1.2, q.w > 4 ? '#d3d5d2' : '#8e8a82');
      } else {
        h.fill({ ...q, h: 2.9, y: 0.1, k: 'S', d: 0.55, col: '#d8d6cd' });
        fan(h, q, -0.4);
        h.put(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20).rotateX(1.57).translate(q.x, 3.75, 0.1), '#e8d9a8');
      }
    }
    h.fill(O[3]);
    cornice(h, L, top - 0.55, '#bfa67f');
    stubs(h, L, top - 1, 8);
    cables(h, L, 5.4, 6, 4);
    leaves(h, -R, R, top - 0.9, top - 0.2, 40, 8);
    h.pipe(R - 2.7, 0.1, top - 0.4, '#8b8c86');
    h.box(R - 1.5, 4.1, 0.1, 1.5, 1, 0.05, '#2f4a5e');
    h.rail(0, top - 0.1, L, 0.1, '#5b5a55', true);
  },
  // the tall house of the crossing: stone to the third floor, arched windows with louvres, iron balconies on stone consoles, a red eave
  1873(h, top) {
    const Y = [5, 8.5, 11.95],
      W = '#c6b196',
      YE = '#ddc18f';
    plain(h, top, YE, [2, 3, 1], 0);
    let L = h.on(1);
    h.wall(0, 11.5, '#dcc79a');
    h.face(11.5, top, '#dcc79a', [{ x: 2, y: 12.2, w: 1, h: 1.5, k: 'g' }]);
    for (const [x, y] of [
      [-3, 8.2],
      [1.5, 8.2],
    ])
      h.put(new THREE.CircleGeometry(0.7, 20).scale(1, 1.5, 1).translate(x, y + 1, 0.02), '#54606a');
    h.pipe(L / 2 - 0.4, 0.1, top, '#8f8d84');
    for (const e of [2, 3]) {
      L = h.on(e);
      const n = 4,
        w = L / n,
        xs = row(L, n, (x) => x);
      const G =
        e === 2
          ? [
              room(xs[0], 2, 3),
              room(xs[1] + 0.4, 2.9, 3),
              { x: xs[3] - 0.4, y: 0.1, w: 1.7, h: 2.9, k: 'r', col: '#a7a59d', d: 0.4 },
            ]
          : [
              { x: xs[0], y: 0.1, w: 2.2, h: 3.4, arch: 1.1, k: 'S', col: '#3a342e' },
              { x: xs[1], y: 0.1, w: 2.2, h: 3.4, arch: 1.1, k: 'S', col: '#3a342e' },
              { x: xs[2], y: 0.1, w: 1.3, h: 2.8, k: 'd', col: '#51606a' },
              room(xs[3], 2.1, 3),
            ];
      const o1 = xs.map((x, i) =>
          tall(x, Y[0] + (i === 2 || i === 1 ? 0 : 0.45), 1.05, i === 2 || i === 1 ? 2.75 : 2.3),
        ),
        o2 = xs.map((x, i) => tall(x, Y[1] + (i === 2 || i === 1 ? 0 : 0.45), 1, i === 2 || i === 1 ? 2.7 : 2.25)),
        o3 = xs.map((x, i) => ({
          x,
          y: Y[2] + (i === 1 || i === 2 ? 0.05 : 0.7),
          w: 0.95,
          h: i === 1 || i === 2 ? 2.2 : 1.5,
          k: 'g',
          col: '#e4dfd2',
          d: 0.28,
        }));
      h.stone = 1;
      h.wall(0, 4.6, ST2, G);
      h.wall(4.6, 11.6, W, [...o1, ...o2]);
      h.stone = 0;
      h.wall(11.6, top, YE, o3);
      for (const q of [...G, ...o1, ...o2, ...o3]) h.fill(q);
      for (const q of G) if (q.k === 'x') den(h, q.x, q.w, q.h, q.x);
      for (const q of [...o1, ...o2]) {
        ring(h, q, PALE, 0.2);
        louv(h, q);
        h.box(q.x, q.y - 0.06, 0.06, 1.5, 0.12, 0.18, PALE);
      }
      for (const y of [4.55, 8.1, 11.55]) {
        h.box(0, y, 0.1, L + 0.2, 0.16, 0.28, '#cfb58c');
      }
      h.box(0, top + 0.02, 0.3, L + 1, 0.1, 0.9, '#8f4a38');
      for (let i = 0; i < L / 0.3; i++)
        h.put(
          new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6).rotateX(1.35).translate(-L / 2 + i * 0.3, top + 0.1, 0.55),
          '#9d5540',
        );
      const X = (xs[1] + xs[2]) / 2;
      Y.forEach((y, f) => {
        h.balcony(X, y - 0.02, f === 2 ? 4.4 : 5.4, 1.05, '#3d3b36', f !== 1);
        consoles(h, X, y - 0.1, 5, 4);
        if (f === 1) h.pots(X - 1, y + 0.9, 1.05, 2, '#7d5a3e');
      });
      if (e === 2) {
        h.awning(xs[0] - 0.1, 3.85, 2.7, 1.3, '#2d3138');
        h.awning(xs[1] + 0.5, 3.85, 3.3, 1.3, '#2d3138');
        tin(h, xs[3] - 0.4, 3.6, 2.4, 0.9, '#6c6d6a');
      } else h.awning(xs[3], 3.8, 2.8, 1.3, '#3a3d42');
      cables(h, L, 4.35, 5, e);
      h.pipe(-L / 2 + 0.25, 0.1, top, '#8f8d84');
      h.pipe(L / 2 - 0.25, 0.1, top, '#8f8d84');
      h.ac(xs[3] + 1.1, 4.9);
    }
  },
  6408(h, top) {
    plain(h, top - 0.4, '#bda883', [3, 2], 1);
    souk(h, h.on(3), top, 14, ST, 3.1);
    h.on(2);
    h.wall(0, top - 0.4, ST);
  },
  // the corner of painted furniture; its wall is grey with old paint
  4513(h, top) {
    plain(h, top - 0.5, '#bba47f', [4, 5, 6, 1, 2], 1);
    let L = h.on(6);
    h.stone = 1;
    const q = room(0, 3.3, 2.95);
    h.wall(0, top, ST2, [q]);
    h.stone = 0;
    h.fill(q);
    den(h, 0, 3.3, 2.95, 21);
    h.box(0, 3.25, 0.15, L - 0.1, 0.36, 0.3, '#8b8f8d');
    fan(h, { x: 0, y: 3.5, w: 1.7, h: 1.1, arch: 1.1, pt: 1 }, 0.04, '#8a6a45');
    cornice(h, L, top - 0.3, '#bda47c');
    L = h.on(5);
    h.wall(0, top - 0.2, '#c3b5a2');
    L = h.on(4);
    souk(h, L, top - 0.4, 3, '#bfae93', 3.2);
    for (const i of [1, 2]) souk(h, h.on(i), top - 0.4, 30 + i, ST, 3.4);
  },
  // two pointed doors under tin hoods
  7135(h, top) {
    plain(h, top - 0.5, '#bba47f', [5, 4], 1);
    const L = h.on(5),
      O = [
        pointed(-2.1, 3, 4.5, 1.7, { col: '#5a5148' }),
        pointed(1.75, 2.7, 4.5, 1.7, { col: '#2b2724' }),
        { x: 3.75, y: 0.5, w: 0.75, h: 2.6, arch: 0.5, pt: 1, k: 'g', col: '#6b5a48', d: 0.3 },
      ];
    h.stone = 1;
    h.wall(0, top, ST2, O);
    h.stone = 0;
    for (const q of O) h.fill(q);
    hood(h, O[0]);
    hood(h, O[1]);
    ring(h, O[2], PALE, 0.16);
    h.box(0, top, 0.02, L + 0.1, 0.3, 0.3, '#dcc592');
    cables(h, L, 5.4, 4, 6);
    leaves(h, -4.3, -3, 2, top, 34, 5);
    leaves(h, 0, 4, top - 0.8, top, 26, 9);
    h.on(4);
    h.wall(0, top - 0.4, ST2);
  },
  // stone below, yellow plaster above that stands out over the street; pale louvres
  4845(h, top) {
    plain(h, top, '#e3cc98', [3], 0);
    const L = h.on(3),
      O = [
        { x: -1.2, y: 0.1, w: 2.8, h: 3, k: 'S', col: '#26262a', d: 0.4 },
        { x: -1.2, y: 4.1, w: 0.9, h: 1.5, arch: 0.45, k: 'g', col: '#5a4a3a', d: 0.4 },
      ];
    h.stone = 1;
    h.wall(0, 6.2, ST2, O);
    h.stone = 0;
    for (const q of O) h.fill(q);
    ring(h, O[1], PALE, 0.16);
    h.box(-1.2, 3.3, 0.1, 3, 0.36, 0.16, '#1f1f22');
    h.awning(-1.2, 3.75, 3.4, 1.1, '#55585c');
    yellow(h, L, top, 0);
  },
  37718(h, top) {
    plain(h, top - 1, '#e3cc98', [1, 2, 3], 0);
    let L = h.on(1),
      O = [
        { x: 1, y: 0.1, w: 3.6, h: 3, k: 'S', col: '#4a4038', d: 0.5 },
        { x: 0, y: 4.1, w: 0.9, h: 1.5, arch: 0.45, k: 'g', col: '#5a4a3a', d: 0.4 },
      ];
    h.stone = 1;
    h.wall(0, 6.2, ST2, O);
    h.stone = 0;
    for (const q of O) h.fill(q);
    ring(h, O[1], PALE, 0.16);
    h.awning(0, 3.8, L - 0.4, 1.4, '#55585c');
    yellow(h, L, top, 1);
    L = h.on(3);
    O = [
      { x: -1.9, y: 0.1, w: 1.1, h: 2.9, arch: 0.45, k: 'd', col: '#4d5258', d: 0.5 },
      { x: 1, y: 0.1, w: 3, h: 3, k: 'S', col: '#26262a', d: 0.4 },
      { x: 1, y: 4.1, w: 0.9, h: 1.5, arch: 0.45, k: 'g', col: '#5a4a3a', d: 0.4 },
      { x: -1.6, y: 6.3, w: 1.6, h: 1.5, k: 'g', col: '#e4e6e6', d: 0.3 },
    ];
    h.stone = 1;
    h.wall(0, 8.4, ST2, O);
    h.stone = 0;
    for (const q of O) h.fill(q);
    ring(h, O[2], PALE, 0.16);
    for (const s of [-1, 1]) h.slats(-1.6 + s * 1.15, 6.3, 0.6, 1.5, 0.05, '#c3c8cb');
    h.awning(1, 3.8, 3.8, 1.4, '#55585c');
    h.face(8.4, top + 1.4, '#ecdcae', [
      { x: -1.6, y: 9.2, w: 0.9, h: 1.3, k: 'g' },
      { x: -1.6, y: 11.6, w: 0.8, h: 0.9, k: 'g' },
    ]);
    h.slats(-2.4, 9.2, 0.5, 1.3, 0.05, '#c3c8cb');
    h.slats(-0.8, 9.2, 0.5, 1.3, 0.05, '#c3c8cb');
    h.box(0, top + 1.45, 0.2, L + 0.5, 0.12, 0.9, '#5c5148');
    h.on(2);
    h.wall(0, top, ST2);
  },
  // the hotel: pale stone arches under brown cloth, two plastered floors with small balconies, a round corner
  25035(h, top) {
    const C = '#ecdfc4',
      Y = [5.75, 9.15],
      SB = '#e4dcc8',
      faces = { 2: 4, 3: 4, 7: 3, 8: 5, 4: 1, 5: 1, 6: 1 };
    for (let i = 0; i < h.P.length; i++) {
      const L = h.on(i),
        n = faces[i];
      if (!n) {
        const big = L > 1;
        h.stone = 1;
        h.wall(0, 5.2, SB);
        h.stone = 0;
        h.wall(5.2, top, C);
        continue;
      }
      const w = L / n,
        A = row(L, n, (x) => ({ x, y: 0.1, w: Math.min(3, w - 1), h: 3.9, arch: 0.8, k: 'S', col: WOOD, d: 0.45 }));
      h.stone = 1;
      h.wall(0, 5.2, SB, A);
      h.stone = 0;
      for (const q of A) {
        h.fill(q);
        ring(h, q, '#efe4c6', 0.3, 0.06);
        if (i !== 4 && i !== 8) h.awning(q.x, 3.45, q.w + 0.5, 1.35, '#6d4a3c');
      }
      h.face(
        5.2,
        top,
        C,
        Y.flatMap((y) => row(L, n, (x) => ({ x, y: y + 0.02, w: 1.2, h: 2.3, k: 'g', col: WOOD, d: 0.3 }))),
      );
      for (const y of Y)
        row(L, n, (x, j) => {
          h.balcony(x, y, Math.min(2.7, w - 0.4), 1, IRON, true);
          h.slats(x + 0.95, y + 0.05, 0.6, 2.2, 0.04, WOOD);
        });
      for (let k = 0; k <= n; k++) {
        const x = -L / 2 + k * w;
        for (let y = 0.3; y < 4.6; y += 0.46)
          h.box(x, y + 0.2, 0.04, ((y / 0.46) | 0) % 2 ? 0.5 : 0.72, 0.4, 0.08, '#efe4c6');
      }
    }
    h.band(2, 8, 5.05, 5.3, 0, 0.22, '#e6d8b6');
    h.band(8, 11, 5.05, 5.3, 0, 0.22, '#e6d8b6');
    h.band(11, 12 > h.P.length ? 11 : 12, 5.05, 5.3, 0, 0.22, '#e6d8b6');
    h.band(0, 2, 5.05, 5.3, 0, 0.22, '#e6d8b6');
    h.band(2, 8, top - 0.5, top - 0.1, 0, 0.3, '#e2c99c');
    h.band(8, 11, top - 0.5, top - 0.1, 0, 0.3, '#e2c99c');
    h.band(0, 2, top - 0.5, top - 0.1, 0, 0.3, '#e2c99c');
  },
  // the pink corner: stone arches with plum frames, windows in toothed stone, a bright blue door further on
  2060(h, top) {
    const P = '#dda08c';
    plain(h, top, '#d29a86', [0, 1, 2], 0);
    for (const i of [0, 1, 2]) {
      const L = h.on(i),
        n = Math.round(L / 3.9),
        w = L / n,
        A = row(L, n, (x, j) =>
          pointed(x, w - 0.95, 4.2, 1.75, {
            col: i === 0 && j === n - 5 ? '#2a66b8' : ['#5d2b33', '#3a3230', '#5d2b33', '#47535a'][j % 4],
            d: 0.5,
          }),
        );
      h.stone = 1;
      h.wall(0, 5, ST2, A);
      h.stone = 0;
      for (const q of A) {
        h.fill(q);
        ring(h, q, PALE, 0.3);
        fan(h, q, -0.4, q.col);
        if (q.col === '#2a66b8') {
          h.box(q.x, 3.3, 0.02, q.w, 0.9, 0.1, '#2a5fae');
          for (let k = -4; k < 5; k++) h.box(q.x + k * 0.28, 1.6, -0.36, 0.05, 2.8, 0.05, '#3b7fd0');
        }
      }
      const O = [5.9, 9.4].flatMap((y) =>
        row(L, Math.round(L / 2.5), (x) => ({ x, y, w: 0.95, h: 1.75, arch: 0.2, k: 'g', col: '#e6e2d8', d: 0.3 })),
      );
      h.face(5, top, P, O);
      O.forEach((q, j) => {
        for (const s of [-1, 1])
          for (let k = 0; k < 5; k++)
            h.box(
              q.x + s * (q.w / 2 + 0.11 + (k % 2) * 0.05),
              q.y + 0.2 + k * 0.36,
              0.03,
              0.22 + (k % 2) * 0.1,
              0.34,
              0.06,
              PALE,
            );
        h.box(q.x, q.y + q.h + 0.12, 0.05, q.w + 0.6, 0.24, 0.1, PALE);
        h.box(q.x, q.y - 0.08, 0.08, q.w + 0.5, 0.14, 0.2, PALE);
        if (hash(j + i * 5) > 0.6) h.slats(q.x - 0.78, q.y, 0.46, 1.7, 0.08, '#8f8a80');
        if (hash(j * 3 + i) > 0.5)
          for (let k = 0; k < 6; k++) h.box(q.x - 0.38 + k * 0.152, q.y + 0.45, 0.05, 0.02, 0.9, 0.02, IRON);
        if (hash(j * 7 + i) > 0.8) h.pots(q.x, q.y + 0.1, 0.18, 1, '#c98f2f');
      });
      if (i === 0)
        for (const [x, y] of [
          [4, 5.6],
          [-7, 5.6],
          [-1, 9.1],
        ]) {
          h.balcony(x, y, 3.2, 1.1, '#6d6a62', true);
          consoles(h, x, y - 0.1, 2.8, 3);
        }
      h.pipe(L / 2 - 0.3, 0.1, top, '#a9a29a', 0.07);
      cables(h, L, 4.9, 5, i + 3);
      if (i === 0) tin(h, -L / 2 + 3, 3.9, 5, 1.3, '#4a4a46');
    }
    h.band(0, 3, 4.95, 5.12, 0, 0.16, PALE);
    h.band(0, 3, top - 0.1, top + 0.1, -0.1, 0.4, '#b8786a');
  },
  4644(h, top) {
    plain(h, top - 0.4, '#c2ae88', [2, 4, 5, 10, 12], 1);
    for (const i of [2, 4, 5, 10, 12]) souk(h, h.on(i), top - 0.2, 40 + i, ST, 3.3);
  },
  // the pink house: three arched windows in the middle, balconies on scrolls, great arches below
  37409(h, top) {
    const P = '#e6a6a0',
      W = '#f0dfc6';
    plain(h, top - 1, '#dba09a', [5, 6], 0);
    let L = h.on(6);
    h.face(0, 4.4, P, [{ x: 0, y: 0.1, w: 3, h: 2.8, k: 'S', col: '#2d2a2a' }]);
    h.wall(4.4, top - 1, P);
    h.ac(1.4, 3.6);
    L = h.on(5);
    const A = [
        pointed(-3, 3.8, 4.3, 2, { col: '#26262a', d: 0.5 }),
        pointed(2.6, 3.8, 4.3, 2, { col: '#26262a', d: 0.5 }),
      ],
      a = [-0.95, 0, 0.95].map((x) => ({ ...tall(x - 0.3, 5.6, 0.75, 2.9), pt: 0 })),
      b = [-4.3, 3.9].map((x) => ({ x, y: 6, w: 0.95, h: 2.4, arch: 0.75, pt: 1, k: 'g', col: '#e6e2d8', d: 0.3 })),
      c = [-4.3, -1.3, 0.7, 3.9].map((x, i) => ({
        x,
        y: i % 3 ? 9.75 : 10.2,
        w: 0.95,
        h: i % 3 ? 2.1 : 1.6,
        k: 'g',
        col: '#e6e2d8',
        d: 0.28,
      }));
    h.face(0, top, P, [...A, ...a, ...b, ...c]);
    for (const q of A) {
      ring(h, q, W, 0.3);
      fan(h, q, -0.35, '#3a3733');
      h.awning(q.x, 3.35, 4.2, 1.2, '#3c3f44');
      leaves(h, q.x - 2.2, q.x - 1.5, 0.6, 3.6, 30, q.x);
    }
    for (const q of [...a, ...b]) ring(h, q, W, 0.16);
    for (const x of [-1.85, 1.25]) h.box(x + 0, 6.6, 0.04, 0.14, 2, 0.08, W);
    for (const y of [5.6, 9.75]) {
      h.balcony(-0.3, y - 0.04, y > 9 ? 4.8 : 4.2, 1.05, '#55606a', true);
      consoles(h, -0.3, y - 0.1, 4, 4);
    }
    h.box(-1.2, 6, 0.6, 0.5, 0.06, 0.45, '#2f6b52');
    h.box(0.5, 10.1, 0.6, 0.5, 0.06, 0.45, '#2f6b52');
    for (const q of c) for (const s of [-1, 1]) h.slats(q.x + s * 0.78, q.y, 0.46, q.h, 0.05, '#cdd2d4');
    for (const y of [9.1, 12.6]) h.box(0, y, 0.05, L, 0.12, 0.1, W);
    h.box(0, top, 0.1, L + 0.2, 0.16, 0.4, W);
    h.pipe(L / 2 - 0.2, 0.1, top, '#9d8f8c');
    h.ac(-4.7, 4.6);
  },
};
function yellow(h, L, top, open) {
  const F = h.F.clone(),
    D = 1.15,
    C = '#edd9a4';
  row(L, Math.round(L / 1.2), (x) => {
    h.put(new THREE.BoxGeometry(0.2, 0.24, 1.3).rotateX(-0.12).translate(x, 6, 0.55), '#8b8378');
  });
  h.box(0, 6.25, D / 2, L, 0.16, D, '#d9c68f', 1);
  h.F = F.clone().multiply(M4().makeTranslation(0, 0, D));
  h.L = L;
  if (open) {
    h.wall(6.2, 7.35, C);
    h.box(0, 7.4, -0.1, L, 0.1, 0.24, '#d6c494');
    h.F = F;
    h.L = L;
    h.face(
      7.3,
      top - 1.6,
      '#e8cf92',
      row(L, 4, (x) => ({ x, y: 7.45, w: 0.8, h: 1.8, k: 'g', col: '#e4e6e6' })),
    );
    row(L, 4, (x) => {
      for (const s of [-1, 1]) h.slats(x + s * 0.62, 7.45, 0.4, 1.8, 0.05, '#bfc7cc');
    });
    h.box(0, top - 1.05, D / 2, L, 1.2, D, C, 1);
    h.wall(top - 1.6, top, C);
  } else {
    h.face(
      6.2,
      top,
      C,
      [-1.9, 1.7].map((x) => ({ x, y: 7.4, w: 1.2, h: 2, k: 'g', col: '#6b4a32' })),
    );
    for (const x of [-1.9, 1.7]) for (const s of [-1, 1]) h.slats(x + s * 0.98, 7.4, 0.62, 2, 0.07, '#c3c8cb');
    h.box(0, 9.9, 0.06, L, 0.12, 0.12, '#f2e6c4');
    for (const s of [-1, 1]) h.box(s * (L / 2 - 0.02), (6.2 + top) / 2, -D / 2, 0.04, top - 6.2, D, C);
    h.box(0, top, -D / 2, L, 0.08, D + 0.1, '#d6c494');
  }
  h.F = F;
  h.L = L;
}
// before the city is built: young street trees and three date palms as on the pictures, and no boards of the register for shops whose
// name is unknown ("fashion", "furniture"): the things in front of the doors tell what they sell
const KINDS = new Set(['אופנה', 'גלריה', 'חשמל', 'קוסמטיקה', 'תכשיטים', 'חנות', 'רהיטים', 'מזון', 'חנות ']);
export function plan(w) {
  const near = (x, z) => x > -206 && x < -128 && z > -282 && z < -180,
    on = Math.cos(0.86),
    a = [-187, -276],
    b = [-133, -205];
  w.signs = w.signs.filter((s) => !(MARKET[s[6]] && KINDS.has(s[5])));
  const street = (x, z) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz);
    return Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / l;
  };
  w.trees = w.trees.filter((t) => !(near(t[0] / 10, t[1] / 10) && street(t[0] / 10, t[1] / 10) < 10.5));
  for (const [x, z, h] of [
    [-152.4, -229.7, 84],
    [-149.6, -226.1, 90],
    [-146.8, -222.4, 86],
  ])
    w.trees.push([Math.round(x * 10), Math.round(z * 10), 2, 36, 0x808080, h]);
  for (const [x, z, h] of [
    [-183.6, -271, 50],
    [-177.6, -262.6, 46],
    [-167.4, -250, 52],
    [-182.6, -256, 44],
    [-177.2, -249, 48],
    [-155.6, -221, 45],
    [-146.6, -208.8, 47],
    [-139.4, -199.6, 50],
  ])
    w.trees.push([Math.round(x * 10), Math.round(z * 10), 4, 15, 0x7c8a70, h]);
}
