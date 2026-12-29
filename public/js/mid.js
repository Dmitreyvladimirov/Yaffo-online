// Ten houses of Jerusalem Boulevard between the crossing and the Alhambra, after street photographs of April 2026 (Project TLV; reference
// only, no picture is in the game): 26, 29, 30, 31, 32, 33, 34, 35, 36, 37. Outlines are the city's; 31 stands higher than the register
// says, because the photographs show more floors. 34 and 36 are seen only from afar. Sides that no photograph shows are guessed.
import * as THREE from 'three';

const M4 = () => new THREE.Matrix4(),
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  },
  row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i));
export const MID = {
  5676: '#e4e2d8',
  5006: '#d3bf8c',
  42892: '#e8e0cc',
  38247: '#e3e3e4',
  43428: '#d9cdb4',
  6963: '#cdbcaa',
  1703: '#cfcabd',
  5853: '#c9c4b8',
  1528: '#d8d2c2',
  6964: '#e0c98f',
};
// top of the walls in decimetres; the register counts lift rooms and masts too
export const MID_H = {
  5676: 151,
  5006: 88,
  42892: 97,
  38247: 236,
  43428: 146,
  6963: 146,
  1703: 146,
  5853: 146,
  1528: 146,
  6964: 150,
};
// the register draws every fold of the hotel's skin; this is the line behind them
export const MID_R = { 38247: [1147, -1344, 1376, -1330, 1364, -1070, 1150, -1076, 1120, -1115] };

const DK = '#2c2f33',
  AL = '#b9bdbd';
const side = (h, L, top, col, seed = 0) => {
  const F = [4.9, 8, 11.1, 14.2, 17.3, 20.4].filter((y) => y + 2.6 < top);
  h.face(
    0,
    top,
    col,
    L > 3
      ? F.flatMap((y, f) =>
          row(L, Math.max(1, Math.round(L / 4.2)), (x, j) => ({
            x,
            y: y + 0.9,
            w: 1.2,
            h: 1.35,
            k: ['g', 'h', 'g', 'w'][Math.floor(hash(j * 3 + f * 5 + seed) * 4)],
            col: undefined,
          })),
        )
      : [],
  );
  if (L > 5) {
    h.pipe(-L / 2 + 0.4, 0.1, top - 0.3, '#a9a9a2');
    F.forEach((y, f) => hash(f + seed * 3) > 0.5 && h.ac(L * (0.3 - 0.17 * f), y + 0.5));
  }
};
const others = (h, top, col, front) => {
  for (let i = 0; i < h.P.length; i++) {
    if (front.includes(i)) continue;
    const L = h.on(i);
    if (L > 0.05) side(h, L, top, col, i);
  }
};
// roller shutters, shop windows and dark doors in a row; col: colours of the frames
const shops = (h, L, n, y1, base, pat, seed = 0) => {
  const w = L / n,
    C = ['#8f9492', '#3a3d40', '#6d7273', '#a33a33', '#4a5a50'];
  h.face(
    0,
    y1,
    base,
    row(L, n, (x, j) => {
      const k = pat[j % pat.length];
      return {
        x,
        y: 0.1,
        w: w - 0.4,
        h: 2.75,
        k,
        d: 0.35,
        col: k === 'S' ? C[1 + ((j + seed) % 2)] : k === 'r' ? C[Math.floor(hash(j + seed) * 5)] : '#2b2724',
      };
    }),
  );
};
// balconies closed over the years, each flat in its own way: strips of blue glass, white panels, louvres, an open one with a rail
const loggias = (h, L, n, y0, k, H, frame, seed, sill = '#a8a294') => {
  const w = L / n;
  h.wall(
    y0,
    y0 + k * H,
    '#3a3c3d',
    row(L, n, (x) =>
      Array.from({ length: k }, (_, f) => ({ x, y: y0 + f * H + 0.2, w: w - 0.3, h: H - 0.38, d: 0.9 })),
    ).flat(),
  );
  for (let i = 0; i <= n; i++) h.box(-L / 2 + i * w, y0 + (k * H) / 2, 0.06, 0.28, k * H, 0.3, frame);
  for (let f = 0; f <= k; f++) h.box(0, y0 + f * H, 0.1, L, 0.3, 0.38, frame);
  for (let f = 0; f < k; f++)
    row(L, n, (x, j) => {
      const y = y0 + f * H + 0.16,
        r = hash(j * 7.3 + f * 3.1 + seed),
        W = w - 0.3,
        T = H - 0.32,
        S = 0.95,
        q = r < 0.3 ? 0 : r < 0.5 ? 1 : r < 0.66 ? 2 : r < 0.84 ? 3 : 4;
      if (q < 4) {
        h.box(x, y + S / 2, 0.02, W, S, 0.08, [sill, '#dcdad2', frame, '#c9cccb'][Math.floor(hash(r * 91) * 4)]);
        const c = hash(r * 57);
        if (c > 0.8) for (let i = 1; i < 8; i++) h.box(x, y + i * 0.12, 0.07, W, 0.02, 0.02, '#8e8f8a');
      }
      if (q === 0) {
        h.pane(x, y + S, W, T - S, -0.02);
        h.frame(x, y + S, W, T - S, 0.02, r < 0.15 ? '#e9e9e4' : '#8d9496', 4, 0.3);
      } else if (q === 1) {
        for (let i = 0; i < 3; i++)
          h.box(
            x + ((i - 1) * W) / 3,
            y + S + (T - S) / 2,
            0.02 + (i % 2) * 0.03,
            W / 3 - 0.02,
            T - S,
            0.04,
            i === 2 && r > 0.4 ? '#c9d3d6' : '#e6e7e3',
          );
        for (let i = 1; i < 12; i++) h.box(x, y + S + (i * (T - S)) / 12, 0.065, W - 0.06, 0.012, 0.01, '#bfc1bd');
      } else if (q === 2) {
        h.pane(x - W / 4, y + S, W / 2, T - S, -0.02);
        h.frame(x - W / 4, y + S, W / 2, T - S, 0.02, '#e9e9e4', 2);
        for (let i = 0; i < 9; i++)
          h.box(x + W / 4, y + S + ((i + 0.5) * (T - S)) / 9, 0.02, W / 2, 0.12, 0.05, '#dcd8ca');
      } else if (q === 3) {
        h.pane(x, y + S, W, T - S, -0.06);
        h.frame(x, y + S, W, T - S, -0.02, AL, 3);
        for (let i = 0; i <= 14; i++)
          h.box(x - W / 2 + (i * W) / 14, y + S + (T - S) * 0.42, 0.07, 0.02, (T - S) * 0.84, 0.02, DK);
        for (const t of [0.05, 0.8]) h.box(x, y + S + (T - S) * t, 0.07, W, 0.03, 0.02, DK);
      } else {
        h.pane(x + W * 0.1, y, W * 0.6, T - 0.3, -0.88);
        h.rail(x, y, W, 0.06, r > 0.92 ? '#5b6a72' : DK, true);
        if (r > 0.9) h.pots(x, y + 0.85, 0.12, 3);
        else h.box(x - W * 0.3, y + 1.2, -0.5, 0.5, 1.1, 0.04, '#8d5c44');
      }
      if (hash(r * 33 + j) > 0.55) h.ac(x + (hash(r * 11) - 0.5) * W * 0.6, y + 0.55);
      if (hash(r * 71) > 0.9) h.box(x, y + T - 0.1, 0.4, W, 0.05, 0.8, '#d8d2c0');
    });
  row(L, Math.ceil(n / 3), (x, j) => h.pipe(x + w * 0.5, y0, y0 + k * H, j % 2 ? '#c3c2ba' : '#8f938f'));
};
// the low floor over the shops: grilles, pierced blocks, machines and cables
const mezz = (h, L, n, y0, y1, col, seed) => {
  h.face(
    y0,
    y1,
    col,
    row(L, n, (x, j) => ({
      x,
      y: y0 + 0.28,
      w: L / n - 0.7,
      h: y1 - y0 - 0.55,
      k: hash(j + seed) > 0.5 ? 'l' : 'x',
      col: '#3b3a37',
    })),
  );
  row(L, n, (x, j) => {
    if (hash(j * 3 + seed) > 0.45) h.ac(x + 0.3, y0 + 0.55);
  });
  for (let i = 0; i < 4; i++)
    h.line(
      [
        [-L / 2, y1 - 0.15 - i * 0.09, 0.1],
        [-L * 0.15, y1 - 0.35 - i * 0.12, 0.13],
        [L * 0.2, y1 - 0.28 - i * 0.07, 0.13],
        [L / 2, y1 - 0.1 - i * 0.1, 0.1],
      ],
      0.012,
      '#1d1c1b',
    );
};
const parapet = (h, L, top, col) => {
  h.box(0, top + 0.05, -0.1, L + 0.1, 0.16, 0.4, col);
};

export const MIDS = {
  // 26: long and white, small bars before the windows, a black slatted front on the ground floor under a band of pierced blocks
  5676(h, top) {
    const C = '#e6e4da',
      Y = [5.7, 8.85, 12];
    others(h, top, '#dcd8c8', [5]);
    const L = h.on(5),
      n = 10,
      w = L / n;
    shops(h, L, n, 3.6, '#4a4c4e', ['S', 'S', 'S', 'x']);
    h.box(-L * 0.16, 3.42, 0.55, L * 0.68, 0.1, 1.1, '#1f2123');
    for (let i = 0; i < 6; i++) h.box(-L * 0.16, 3.5 + i * 0.13, 1.02 - i * 0.05, L * 0.68, 0.06, 0.04, '#26282a');
    h.face(
      3.6,
      Y[0],
      C,
      row(L, n, (x, j) => ({ x, y: 4.3, w: w - 0.8, h: 0.95, k: 'x', col: '#8f8c80' })),
    );
    row(L, n, (x) => {
      for (let a = 0; a < 9; a++)
        for (let b = 0; b < 3; b++)
          h.box(x + ((a - 4) * (w - 0.8)) / 9, 4.46 + b * 0.32, -0.1, 0.16, 0.2, 0.12, '#dcd9cb');
    });
    const kind = (j, f) => Math.floor(hash(j * 5 + f * 3 + 2) * 4),
      o = Y.flatMap((y, f) =>
        row(L, n, (x, j) => {
          const k = kind(j, f);
          return {
            x: x + (k === 1 ? -0.45 : 0),
            y: y + 0.55,
            w: k === 1 ? 1.5 : 2.2,
            h: 1.75,
            k: 'g',
            col: '#6b7074',
            n: 3,
          };
        }),
      );
    h.face(Y[0], top, C, o);
    Y.forEach((y, f) =>
      row(L, n, (x, j) => {
        const k = kind(j, f),
          X = x + (k === 1 ? -0.45 : 0),
          W = k === 1 ? 1.5 : 2.2;
        h.rail(X, y + 0.5, W + 0.1, 0.1, '#2b2e31', true);
        if (k === 1) h.slats(x + 0.95, y + 0.55, 0.8, 1.75, 0.06, '#eae6d8');
        if (k === 2) h.slats(x + 0.6, y + 0.55, 0.95, 1.75, 0.04, '#8d9296');
        if (k === 3) h.box(x - 0.5, y + 1.75, -0.08, 1.1, 1.1, 0.03, '#d3d2cb');
        if (hash(j + f * 9) > 0.72) h.ac(x + 1.2, y + 0.2);
      }),
    );
    for (let i = 1; i < n; i += 2) h.pipe(-L / 2 + i * w, 3.8, top, '#d6d4ca', 0.07);
    parapet(h, L, top, C);
  },
  // 29: low yellow plaster full of machines; the fish shop with its blue board, the pet shop painted bright green
  5006(h, top) {
    const C = '#d9c795',
      G = '#6fc02c',
      L0 = h.on(4);
    others(h, top - 1, '#cbb98a', [4]);
    let L = h.on(4),
      F = h.F.clone();
    const X = 5.2,
      W = 8.4,
      at = (x, w) => {
        h.F = F.clone().multiply(M4().makeTranslation(x, 0, 0));
        h.L = w;
        return w;
      };
    const wl = X - W / 2 + L0 / 2;
    L = at(-L0 / 2 + wl / 2, wl);
    shops(h, L, 5, 3.7, '#c8b680', ['r', 'S', 'S', 'S', 'S'], 3);
    h.face(
      3.7,
      top,
      C,
      row(L, 6, (x, j) => ({ x, y: 4.9, w: 1, h: 1.25, k: j % 3 === 1 ? 'h' : 'g' })),
    );
    row(L, 6, (x, j) => {
      h.ac(x + 0.2, 4.35);
      if (j % 2) h.ac(x - 0.9, 3.9);
    });
    h.box(0, 3.62, 0.5, L, 0.08, 1, '#a99c78');
    parapet(h, L, top, '#c6b588');
    for (let i = 0; i < 5; i++)
      h.line(
        [
          [-L / 2, 7.3 - i * 0.1, 0.1],
          [0, 6.7 - i * 0.16, 0.16],
          [L / 2, 7.5 - i * 0.12, 0.1],
        ],
        0.012,
        '#23211f',
      );
    L = at(X, W);
    h.face(0, 3.8, G, [
      { x: -2.2, y: 0.1, w: 3, h: 2.8, k: 'l', d: 0.5 },
      { x: 2, y: 0.1, w: 3.2, h: 2.8, k: 'S', col: '#2b2d2c' },
    ]);
    for (const x of [-2.2, 2]) h.box(x, 3.36, 0.1, 3.4, 0.6, 0.16, '#23301c');
    h.awning(-2.2, 3.05, 3.2, 1.1, '#8d2f3c');
    h.ac(0.1, 4.15);
    h.face(3.8, 7.4, '#cdb67a', [
      { x: -2.3, y: 4.3, w: 2.4, h: 2.3, k: 'g', col: '#4a4d4f' },
      { x: 2.4, y: 5, w: 1.1, h: 1.2, k: 'g' },
    ]);
    h.balcony(-2.3, 4.3, 3, 1.1, '#3a3b3a', true);
    h.box(2.4, 5.7, 0.35, 3, 3, 0.7, '#d9c795', 1);
    h.box(0, 7.5, -0.1, W, 0.2, 0.4, '#c6b588');
    const wr = L0 / 2 - X - W / 2;
    L = at(L0 / 2 - wr / 2, wr);
    shops(h, L, 2, 3.7, '#c8b680', ['r', 'S']);
    h.face(
      3.7,
      top - 0.6,
      C,
      row(L, 2, (x) => ({ x, y: 4.7, w: 1.2, h: 1.4, k: 'g' })),
    );
    parapet(h, L, top - 0.6, '#c6b588');
  },
  // 30: two floors, arches of stone below, wooden windows under stepped eaves above; a cafe under a striped awning
  42892(h, top) {
    const C = '#ebe4d2',
      ST = '#cdb78f',
      WD = '#8a4f2c';
    others(h, top, C, [6, 7]);
    let L = h.on(6);
    side(h, L, top, C, 4);
    L = h.on(7);
    const A = row(L, 4, (x, j) => ({
      x,
      y: 0.1,
      w: 3.1,
      h: 3.9,
      arch: 1.1,
      d: 0.4,
      k: j > 1 ? 'S' : 'r',
      col: j > 1 ? '#25282a' : '#8f9492',
    }));
    h.stone = 1;
    h.wall(0, 4.75, ST, A);
    h.stone = 0;
    for (const q of A) {
      if (q.k === 'S') {
        h.pane(q.x, 0.1, 3.1, 3.9, -0.36, 1);
        h.frame(q.x, 0.1, 3.1, 2.7, -0.3, '#25282a', 4, 0.75);
        h.box(q.x, 2.85, -0.28, 3.1, 0.1, 0.1, '#25282a');
      } else {
        h.box(q.x, 1.45, -0.33, 3.1, 2.7, 0.03, '#8f9492');
        for (let i = 1; i < 20; i++) h.box(q.x, 0.1 + i * 0.135, -0.31, 3, 0.02, 0.02, '#6d7271');
        h.box(q.x, 2.85, -0.2, 3.1, 0.22, 0.3, '#7f8280');
        h.box(q.x, 3.4, -0.36, 3.1, 1.2, 0.02, '#8fa5a0');
        h.ac(q.x + 0.3, 3.35);
      }
      for (let i = 0; i < 9; i++) {
        const t = (Math.PI * (i + 0.5)) / 9;
        h.put(
          new THREE.BoxGeometry(0.5, 0.38, 0.1)
            .rotateZ(-t + Math.PI / 2 + 1.5708)
            .translate(q.x - Math.cos(t) * 1.8, 2.9 + Math.sin(t) * 1.32, 0.03),
          i % 2 ? '#c6ae83' : '#d6c39c',
        );
      }
    }
    h.awning(L / 4, 3.5, L / 2 - 0.4, 2.2, '#efeadc', '#6f6a5e');
    h.box(0, 4.8, 0.06, L + 0.1, 0.14, 0.16, '#d8ceb6');
    const O = [
      [-5.6, 1.3],
      [-1.4, 1.6],
      [4.6, 2.6],
    ];
    h.face(
      4.75,
      top,
      C,
      O.map(([x, w]) => ({ x, y: 5.05, w, h: 2.5, k: 'g', col: WD, n: w > 2 ? 4 : 2, bar: 0.74 })),
    );
    for (const [x, w] of O) {
      h.balcony(x, 5.05, w + 1.5, 1.2, '#4a4a48', true);
      h.pots(x, 5.9, 1.25, 2 + (w > 2), '#a8432f');
      h.box(x, 8.05, 0.4, w + 1.5, 0.16, 0.8, C);
      h.box(x, 8.24, 0.3, w + 0.9, 0.22, 0.6, C);
      h.box(x, 8.45, 0.2, w + 0.3, 0.2, 0.4, C);
    }
    h.ac(1.7, 7.2);
    parapet(h, L, top, '#d8ceb6');
    for (let i = 8; i < 16 && i < h.P.length; i++) {
      const l = h.on(i);
      h.wall(0, top, C);
      if (l > 1.2) h.pipe(0, 0.1, top, '#c9c0a8');
    }
  },
  // 31: the hotel over the household store: pale walls, a column of trays with black rails, a corner of brown slats, orange below
  38247(h, top) {
    const C = '#e6e6e6',
      BR = '#4a2c25',
      OR = '#df4a1c',
      H = 3.05,
      Y = Array.from({ length: 6 }, (_, i) => 4.75 + i * H);
    for (const i of [0, 1, 2]) side(h, h.on(i), top, C, i);
    const brown = (x, w) => {
      h.box(x, (4.6 + top) / 2, 0.3, w, top - 4.6, 0.6, BR);
      for (let y = 4.75; y < top; y += 0.3) h.box(x, y, 0.62, w, 0.1, 0.05, '#613c32');
    };
    let L = h.on(3);
    h.face(0, 4.6, '#d9d6cd', [{ x: 0, y: 0.1, w: L - 0.6, h: 3, k: 'S', col: '#55585a' }]);
    brown(0, L + 0.5);
    h.box(0, 3.75, 0.15, L, 0.95, 0.3, '#d6d3ca');
    h.wall(4.6, top, BR);
    L = h.on(4);
    const B = 4.2,
      l = L - B,
      n = 5,
      w = l / n,
      xs = row(l, n, (x) => x + B / 2);
    h.face(0, 4.7, C, [
      ...xs.map((x) => ({ x, y: 0.1, w: w - 1, h: 3.9, k: 'S', col: '#6d7274', d: 0.3 })),
      { x: -L / 2 + B / 2, y: 0.1, w: B - 0.5, h: 3, k: 'S', col: '#55585a' },
    ]);
    for (const x of xs) {
      h.box(x, 0.72, -0.18, w - 1, 1.24, 0.12, OR);
      h.box(x, 3.6, 0.02, w - 1, 0.7, 0.1, '#f3f1ec');
      h.box(x, 3.6, 0.08, w - 1.7, 0.24, 0.02, OR);
    }
    brown(-L / 2 + B / 2, B);
    h.box(-L / 2 + B / 2, 3.75, 0.3, B, 0.95, 0.6, '#d6d3ca');
    h.box(-L / 2 + B / 2, 3.75, 0.62, B - 1, 0.42, 0.04, OR);
    h.face(
      4.7,
      top,
      C,
      Y.flatMap((y) => xs.map((x) => ({ x: x - 0.3, y: y + 0.12, w: 1.5, h: 2.35, k: 'g', col: '#3a3d40', n: 2 }))),
    );
    for (const y of Y)
      xs.forEach((x, j) => {
        h.box(x, y - 0.02, 0.62, 2.7, 0.3, 1.24, '#efefee', 1);
        h.rail(x, y + 0.12, 2.66, 1.2, '#26292c', true);
        if (j % 2) {
          h.box(x + 0.7, y + 0.45, 0.6, 0.45, 0.06, 0.45, '#a5463c');
          h.box(x + 0.7, y + 0.7, 0.4, 0.45, 0.5, 0.05, '#a5463c');
        } else h.box(x + 0.75, y + 0.42, 0.7, 0.5, 0.5, 0.5, '#d9d6cd');
      });
    parapet(h, L, top, C);
    h.box(-L / 2 + 0.6, 1.3, 0.02, 1, 2.4, 0.02, '#c9c6bd');
  },
  // 32: loggias again; one part has been covered with boards the colour of wood
  43428(h, top) {
    others(h, top, '#d0c39c', [5]);
    const L = h.on(5),
      F = h.F.clone(),
      a = 9,
      at = (x, w) => {
        h.F = F.clone().multiply(M4().makeTranslation(x, 0, 0));
        h.L = w;
      };
    shops(h, L, 9, 3.4, '#b9b2a0', ['r', 'S', 'r', 'S', 'S'], 2);
    mezz(h, L, 9, 3.4, 5, '#b5ad9b', 5);
    h.awning(-4, 3.3, 9, 1.4, '#d9d4c4');
    at(L / 2 - a / 2, a);
    h.face(
      5,
      top,
      '#a47c5e',
      [5.3, 8.4, 11.5].flatMap((y) =>
        row(a, 2, (x) => ({ x, y: y + 0.4, w: 2.4, h: 1.6, k: 'g', col: '#e4e2da', n: 3 })),
      ),
    );
    for (let i = 1; i < 26; i++) h.box(-a / 2 + (i * a) / 26, (5 + top) / 2, 0.01, 0.03, top - 5, 0.02, '#7f5c43');
    at(-a / 2, L - a);
    loggias(h, L - a, 6, 5, 3, 3.1, '#cfc4ac', 17);
    h.F = F;
    h.L = L;
    parapet(h, L, top, '#cfc4ac');
  },
  // 33 and 35: one long front of glazed loggias, awnings and boards
  6963(h, top) {
    others(h, top, '#c9b7a3', [2, 4]);
    const FR = '#d6bfae';
    let L = h.on(2);
    shops(h, L, 7, 3.4, '#a89c8a', ['S', 'r', 'S', 'S', 'r'], 4);
    mezz(h, L, 7, 3.4, 5, '#b0a290', 2);
    loggias(h, L, 6, 5, 3, 3.1, FR, 5);
    parapet(h, L, top, FR);
    h.awning(-6.8, 3.35, 5, 1.5, '#e4dcc4');
    h.awning(0, 3.35, 5.4, 1.5, '#eceae2');
    L = h.on(4);
    shops(h, L, 1, 3.4, '#a89c8a', ['S']);
    h.wall(3.4, 5, '#b0a290');
    loggias(h, L, 1, 5, 3, 3.1, FR, 9);
  },
  5853(h, top) {
    others(h, top, '#c4bdae', [0, 1]);
    for (const i of [0, 1]) {
      const L = h.on(i),
        FR = i ? '#d2c3b4' : '#c9cac5';
      shops(h, L, 6, 3.4, '#9c968a', i ? ['S', 'S', 'r'] : ['r', 'S', 'S', 'r'], i * 3);
      mezz(h, L, 6, 3.4, 5, '#a9a397', 7 + i);
      loggias(h, L, 5, 5, 3, 3.1, FR, 23 + i * 8);
      parapet(h, L, top, FR);
      h.awning(i ? -4 : 3, 3.35, 6, 1.5, i ? '#e9e3d2' : '#8d3c44');
      h.awning(i ? 4.5 : -5, 3.35, 4.6, 1.3, i ? '#b5727a' : '#e4dfd0');
    }
  },
  1703(h, top) {
    others(h, top, '#b9b2a2', [0]);
    const L = h.on(0);
    shops(h, L, 4, 3.4, '#a8a397', ['r', 'S', 'S', 'r'], 1);
    mezz(h, L, 4, 3.4, 5, '#aea89b', 11);
    loggias(h, L, 4, 5, 3, 3.1, '#d8d3c6', 41);
    parapet(h, L, top, '#d8d3c6');
    h.awning(0, 3.35, L - 1, 1.3, '#e9e5d8');
  },
  1528(h, top) {
    others(h, top, '#cdc5b0', [2]);
    const L = h.on(2);
    shops(h, L, 8, 3.4, '#b2ab9a', ['S', 'r', 'S', 'S'], 6);
    mezz(h, L, 8, 3.4, 5, '#bdb5a2', 13);
    loggias(h, L, 7, 5, 3, 3.1, '#ddd6c6', 57);
    parapet(h, L, top, '#ddd6c6');
    h.awning(-6, 3.35, 7, 1.4, '#e6dfca');
    h.awning(5, 3.35, 5, 1.3, '#3f5d86');
  },
  // 37: yellow plaster, balconies that bend around the corners
  6964(h, top) {
    const C = '#e6cb86',
      W = '#f0e6c8',
      Y = [4.8, 7.95, 11.1];
    others(h, top, C, [4, 5, 6]);
    for (const i of [4, 5, 6]) {
      const L = h.on(i),
        N = Math.max(1, Math.round(L / 3.4));
      if (L < 2) {
        h.wall(0, top, C);
        continue;
      }
      shops(h, L, N, 3.6, '#cdb781', ['S', 'r', 'S'], i);
      h.face(
        3.6,
        top,
        C,
        Y.flatMap((y, f) =>
          row(L, N, (x, j) => ({
            x,
            y: y + 0.1,
            w: j % 2 ? 1.3 : 2,
            h: j % 2 ? 2.2 : 2.25,
            k: ['g', 'h', 'w', 'g'][Math.floor(hash(j + f * 3 + i) * 4)],
            col: undefined,
          })),
        ),
      );
      h.pipe(L / 2 - 0.4, 0.1, top, '#cdb986');
      parapet(h, L, top, W);
    }
    for (const y of Y) {
      h.band(4, 6, y - 0.2, y + 0.02, 0, 1.2, W, 1);
      h.band(4, 6, y + 0.02, y + 0.75, 1.08, 1.2, C, 1);
      h.band(4, 6, y + 0.88, y + 0.94, 1.1, 1.16, '#5b5f60');
    }
  },
};
