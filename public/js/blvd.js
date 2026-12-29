// Twelve more houses of Jerusalem Boulevard after street photographs of 2021-2026 (Project TLV; reference only, no picture is in the game):
// numbers 1, 3, 22, 39 (Alhambra), 47, 48, 49-57 with the tower behind, 62, 69, 70 and 71. Outlines are the city's; hidden sides are guessed.
import * as THREE from 'three';

const IRON = '#35332f',
  WHITE = '#ece9e0',
  M4 = () => new THREE.Matrix4(),
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
const row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i)),
  arch = (x, y, w, h, k = 0.5, d) => ({ x, y, w, h, arch: w * k, d }),
  mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const BLVD = {
  42648: '#e8e6e0',
  38236: '#dccba6',
  1903: '#ece6d8',
  36846: '#e4dfd1',
  36017: '#d9b48c',
  4634: '#ebe8df',
  36973: '#cdc2a8',
  7715: '#d5c4a2',
  8115: '#d0ae6b',
  7857: '#e6ebea',
  6116: '#cfc8b8',
  32824: '#dde3e2',
};
// where the register gives the height of the highest part, the walls of the low part end lower and the rest is built on top
export const BLVD_H = { 42648: 198, 38236: 262, 36846: 125, 36017: 196, 4634: 188 };

const part = (h, x, w, f, z = 0) => {
  const F = h.F,
    L = h.L;
  h.F = F.clone().multiply(M4().makeTranslation(x, 0, z));
  h.L = w;
  f(w);
  h.F = F;
  h.L = L;
};
// slab with rounded front corners, seen from above
const tongue = (h, x, y0, y1, w, d, col, r = 0.75) => {
  const s = new THREE.Shape(),
    a = w / 2;
  s.moveTo(-a, 0);
  s.lineTo(-a, d - r);
  s.quadraticCurveTo(-a, d, -a + r, d);
  s.lineTo(a - r, d);
  s.quadraticCurveTo(a, d, a, d - r);
  s.lineTo(a, 0);
  h.put(
    new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 7 })
      .rotateX(Math.PI / 2)
      .translate(x, y1, 0),
    col,
  );
};
const solid = (h, x, y, z, w, H, d) => h.G.part(new THREE.BoxGeometry(w, H, d).translate(x, y, z), h.F);
// pierced brick parapet between small posts
const lace = (h, L, n, y, H, col, dark = '#6d6455') => {
  const w = L / n;
  for (let i = 0; i <= n; i++) h.box(-L / 2 + i * w, y + H / 2, -0.1, 0.3, H, 0.32, col);
  h.box(0, y + 0.08, -0.1, L, 0.16, 0.26, col);
  h.box(0, y + H, -0.1, L + 0.1, 0.12, 0.4, col);
  h.box(0, y + H / 2, -0.17, L, H - 0.1, 0.04, dark);
  row(L, n, (x) => {
    const m = Math.max(2, Math.round((w - 0.3) / 0.34)),
      s = (w - 0.3) / m;
    for (let k = 0; k < m; k++)
      for (const u of [-1, 1])
        h.box(
          x - w / 2 + 0.15 + (k + 0.5) * s,
          y + 0.16 + (H - 0.22) * (u > 0 ? 0.75 : 0.25),
          -0.08,
          s * 0.62,
          (H - 0.22) * 0.3,
          0.1,
          col,
        );
  });
};
const frameArch = (h, q, col, t = 0.14) => {
  const n = 9,
    H = q.y + q.h - q.arch,
    rx = q.w / 2 + t / 2,
    ry = q.arch + t / 2;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * i) / n,
      b = (Math.PI * (i + 1)) / n,
      p = [-Math.cos(a) * rx, Math.sin(a) * ry],
      e = [-Math.cos(b) * rx, Math.sin(b) * ry],
      l = Math.hypot(e[0] - p[0], e[1] - p[1]) * 1.1;
    h.put(
      new THREE.BoxGeometry(l, t, 0.06)
        .rotateZ(Math.atan2(e[1] - p[1], e[0] - p[0]))
        .translate(q.x + (p[0] + e[0]) / 2, H + (p[1] + e[1]) / 2, 0.03),
      col,
    );
  }
};
// arched window: leaves below, a glazed fan above
const fanDoor = (h, q, leaf, frame = WHITE, open) => {
  const d = -(q.d || 0.24) + 0.04,
    H = q.y + q.h - q.arch;
  h.pane(q.x, q.y, q.w, q.h, d - 0.03);
  h.box(q.x, H, d + 0.02, q.w, 0.08, 0.08, frame);
  for (let i = 1; i < 5; i++) {
    const a = (Math.PI * i) / 5,
      r = Math.min(q.arch, q.w / 2) * 0.95;
    h.put(
      new THREE.BoxGeometry(r, 0.035, 0.04)
        .translate(r / 2, 0, 0)
        .rotateZ(a)
        .translate(q.x, H, d),
      frame,
    );
  }
  if (open) {
    h.frame(q.x, q.y, q.w, H - q.y, d + 0.02, frame, 2, 0.7);
  } else for (const s of [-1, 1]) h.slats(q.x + (s * q.w) / 4, q.y, q.w / 2 - 0.02, H - q.y, d + 0.05, leaf);
};
// a patch of other plaster: the openings that lie inside stay open
const coat = (h, x, y, w, H, col, o, z = 0.008) => {
  const F = h.F;
  h.F = F.clone().multiply(M4().makeTranslation(x, 0, z));
  h.wall(
    y,
    y + H,
    col,
    o
      .filter(
        (q) => q.x - q.w / 2 > x - w / 2 + 0.02 && q.x + q.w / 2 < x + w / 2 - 0.02 && q.y >= y && q.y + q.h < y + H,
      )
      .map((q) => ({ ...q, x: q.x - x, d: 0.02 })),
    w,
  );
  h.F = F;
};
const tub = (h, x, y, w, d, col, H = 0.95) => {
  tongue(h, x, y - 0.16, y + H, w, d, col, Math.min(0.5, d * 0.45));
  solid(h, x, y + 0.4, d / 2, w, 1.1, d);
  h.box(x, y + H + 0.03, d / 2, w - 0.5, 0.02, d - 0.35, '#57503f');
  for (const s of [-1, 1]) {
    h.box(x + s * w * 0.3, y - 0.34, d * 0.32, 0.18, 0.36, d * 0.6, col);
  }
};
const plainSide = (h, L, top, col, F, seed = 0) =>
  h.face(
    0,
    top,
    col,
    L > 3
      ? F.flatMap((y) =>
          row(L, Math.max(1, Math.round(L / 3.6)), (x, j) => ({
            x,
            y: y + 0.9,
            w: 1.05,
            h: 1.45,
            k: ['g', 's', 'h', 'g'][Math.floor(hash(j * 3 + y + seed) * 4)],
          })),
        )
      : [],
  );
const poly = (h, P, f) => {
  for (let i = 0; i < P.length; i++) f(h.run(P[i], P[(i + 1) % P.length]), i);
};
const lid = (h, P, y, col) => {
  const s = new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], p[1])));
  h.F = M4();
  h.put(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2).translate(0, y, 0), col);
};

// number 1: a white frame filled with grey panels, blue glass and black balconies
const loft = (h, L, n, y0, k, H, seed) => {
  const w = L / n,
    DK = '#33363b',
    PAN = '#a9aab2';
  for (let f = 0; f < k; f++) {
    const y = y0 + f * H;
    h.face(
      y,
      y + H,
      '#eceae5',
      row(L, n, (x, j) => ({ x, y: y + 0.3, w: w - 0.34, h: H - 0.42, k: 'x', col: DK, d: 0.3 })),
    );
    row(L, n, (x, j) => {
      const W = w - 0.34,
        t = (j + seed) % 3,
        bal = t === 0 || (t === 2 && hash(j + seed * 5) > 0.35);
      if (bal) {
        h.pane(x, y + 0.3, W, H - 0.42, -0.24);
        h.frame(x, y + 0.3, W, H - 0.42, -0.2, DK, 3);
        h.box(x, y + 0.16, 0.62, w - 0.1, 0.26, 1.35, DK, 1);
        h.rail(x, y + 0.28, w - 0.14, 1.28, '#26282c', true);
      } else {
        const s = hash(j + seed) > 0.5 ? 1 : -1;
        h.box(x + (s * W) / 4, y + 0.3 + (H - 0.42) / 2, -0.12, W / 2, H - 0.42, 0.08, PAN);
        h.box(x + (s * W) / 4, y + 0.3 + (H - 0.42) / 2, -0.07, 0.03, H - 0.42, 0.02, '#8b8c95');
        h.pane(x - (s * W) / 4, y + 0.7, W / 2, H - 0.85, -0.24);
        h.frame(x - (s * W) / 4, y + 0.7, W / 2, H - 0.85, -0.2, DK, 1, 0.35);
      }
    });
  }
};

export const HOMES = {
  42648(h, top) {
    const Q = h.P,
      y0 = 4.55,
      H = 3.05,
      k = 5,
      K = 8,
      T = y0 + K * H,
      a = mix(Q[2], Q[3], 0.53),
      b = mix(Q[4], Q[0], 0.47);
    for (let i = 0; i < 5; i++) {
      const L = h.on(i);
      h.face(
        0,
        y0,
        '#8d8f90',
        row(L, Math.round(L / 3.6), (x, j) => ({
          x,
          y: 0.12,
          w: L / Math.round(L / 3.6) - 0.35,
          h: 3.7,
          k: j % 5 === 4 ? 'x' : 'S',
          col: '#3a3d40',
          d: 0.7,
        })),
      );
      h.box(0, y0 - 0.1, 0.05, L, 0.2, 0.1, '#eceae5');
    }
    let L = h.run(Q[0], Q[1]);
    loft(h, L, 3, y0, K, H, 0);
    L = h.run(Q[1], Q[2]);
    loft(h, L, 4, y0, K, H, 1);
    L = h.run(Q[2], a);
    loft(h, L, 5, y0, K, H, 2);
    L = h.run(a, Q[3]);
    loft(h, L, 4, y0, k, H, 1);
    L = h.on(3);
    loft(h, L, 6, y0, k, H, 0);
    L = h.run(Q[4], b);
    loft(h, L, 4, y0, k, H, 2);
    L = h.run(b, Q[0]);
    loft(h, L, 5, y0, K, H, 0);
    L = h.run(a, b);
    h.face(
      top,
      T,
      '#eceae5',
      row(L, 4, (x, j) =>
        [6, 7].map((f) => ({ x, y: y0 + f * H + 0.9, w: 1.3, h: 1.4, k: 'g', col: '#33363b' })),
      ).flat(),
    );
    const P = [Q[0], Q[1], Q[2], a, b],
      c = P.reduce((s, p) => [s[0] + p[0] / 5, s[1] + p[1] / 5], [0, 0]),
      R = P.map((p) => mix(c, p, 0.8));
    lid(h, P, T, '#c9c6bd');
    {
      h.on(0);
      const w = 17,
        d = 22;
      h.F = M4().makeRotationY(Math.atan2(-1, 0.13)).setPosition(c[0], 0, c[1]);
      solid(h, 0, (top + T) / 2, 0, d, T - top, w);
    }
    poly(h, P, (l) => {
      h.box(0, T + 0.05, -0.1, l, 0.3, 0.25, '#eceae5');
      h.rail(0, T + 0.15, l - 0.3, -0.05, '#26282c', true);
    });
    poly(h, R, (l) =>
      h.face(
        T,
        T + 3.1,
        '#e2dfd7',
        row(l, Math.max(1, Math.round(l / 4)), (x) => ({ x, y: T + 0.3, w: 2.6, h: 2.2, k: 'g', col: '#33363b' })),
      ),
    );
    lid(h, R, T + 3.12, '#c9c6bd');
    for (const e of [
      [a, Q[3]],
      [Q[3], Q[4]],
      [Q[4], b],
    ]) {
      L = h.run(...e);
      h.box(0, top + 0.1, -0.1, L, 0.3, 0.25, '#eceae5');
      h.rail(0, top + 0.2, L - 0.3, -0.05, '#26282c', true);
    }
  },
  // number 3: beige stone, a balcony around every floor, two white floors stepping back
  38236(h, top) {
    const C = '#dfcea9',
      W = '#eee7d6',
      H = 3.06,
      y0 = 4.75,
      Q = h.P;
    for (let i = 0; i < 4; i++) {
      const L = h.on(i),
        n = 5,
        f0 = i === 1 || i === 2;
      h.stone = 1;
      h.face(
        0,
        y0,
        '#cdbd99',
        row(L, 4, (x, j) => ({
          ...arch(x, 0.12, L / 4 - 0.9, 4.1, 0.32, 0.35),
          k: 'S',
          col: j % 2 ? '#3d4a44' : '#33363b',
        })),
      );
      h.stone = 0;
      if (i === 1) {
        h.awning(-L / 4, 3.3, L / 2 - 1, 1.5, '#5d8a64', '#eee7d6');
        h.ac(1.2, 3.75);
        h.ac(5.4, 3.75);
      }
      for (let f = 0; f < 7; f++) {
        const y = y0 + f * H;
        h.face(
          y,
          y + H,
          C,
          row(L, n, (x, j) => ({
            x,
            y: y + 0.12,
            w: j % 2 ? 1.2 : 1.6,
            h: 2.25,
            k: ['g', 'g', 'o', 'g', 'h'][Math.floor(hash(j * 5 + f * 3 + i) * 5)],
            col: '#f3efe4',
          })),
        );
        const w = f0 ? L + 1.2 : L * 0.62;
        h.box(0, y, 0.6, w, 0.34, 1.25, W, 1);
        h.rail(0, y + 0.17, w - 0.1, 1.18, '#a7a294', true);
        if (hash(f * 3 + i) > 0.55) h.pots(-L / 3 + ((2 * f) % 5), y + 0.3, 0.9, 2);
        if (hash(f + i * 2) > 0.6) h.ac(L * 0.38, y + 2.2);
      }
      h.box(0, top, 0.7, L + 1.4, 0.36, 1.5, W, 1);
      h.rail(0, top + 0.15, L + 1.2, 1.35, '#a7a294', true);
    }
    const c = Q.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]),
      A = Q.map((p) => mix(c, p, 0.82)),
      T = Q.map((p, i) => mix(c, p, 0.42));
    poly(h, A, (l) =>
      h.face(
        top,
        top + 3.2,
        W,
        row(l, 5, (x) => ({ x, y: top + 0.15, w: 1.2, h: 2.2, k: 'g', col: '#8a8f90' })),
      ),
    );
    lid(h, A, top + 3.2, '#d3ccba');
    poly(h, T, (l) => {
      h.face(top + 3.2, top + 6.4, W, [{ x: 0, y: top + 3.9, w: 2.4, h: 1.8, k: 'g', col: '#6d7375' }]);
      h.box(0, top + 6.4, 0, l + 0.3, 0.22, 0.4, W);
    });
    lid(h, T, top + 6.4, '#d3ccba');
  },
  // number 22 after the renovation: smooth cream walls, a rounded corner of glass, balconies like trays, a glass ground floor
  1903(h, top) {
    const C = '#ece6d8',
      FR = '#38474a',
      F = [5.35, 9.05, 12.75],
      n = h.P.length,
      win = (x, y, w = 2.2) => ({ x, y: y + 0.95, w, h: 1.55, k: 'g', col: FR, n: 3, bar: 0.28, d: 0.2 });
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const L = h.on(i),
        N = Math.max(1, Math.round(L / 3.4));
      h.face(
        0,
        top,
        C,
        L > 3
          ? [
              ...row(L, N, (x, j) => ({
                x,
                y: i === 9 ? 0.15 : 1.7,
                w: i === 9 ? 2 : 0.9,
                h: i === 9 ? 3.1 : 1.1,
                k: i === 9 && j % 3 !== 1 ? 'S' : 'g',
                col: FR,
              })),
              ...F.flatMap((y) => row(L, N, (x, j) => win(x, y, j % 3 === 1 ? 1.9 : 1.05))),
            ]
          : [],
      );
      if (i === 1)
        for (const y of F.slice(0, 2)) {
          h.box(-3.6, y + 1.7, 0.45, 2.6, 2.7, 0.9, C, 1);
          h.pane(-3.6, y + 1, 2.3, 1.5, 0.92);
          h.frame(-3.6, y + 1, 2.3, 1.5, 0.94, FR, 3, 0.28);
        }
    }
    const a = [94.2, -240.6],
      b = [89.65, -201.4];
    let L = h.run(a, b);
    const X = [-15.5, -7.2, 1, 9.2].map((x) => -x - 3.2 + 3),
      Z = [-18, -11.3, -3.1, 5, 13].map((x) => x);
    const B = [-12.1, -3.9, 4.3, 12.4],
      V = [-16.6, -8, 0.2, 8.4, 16.6];
    h.face(
      0,
      5.2,
      C,
      row(L, 10, (x, j) => ({ x, y: 0.12, w: L / 10 - 0.5, h: 4.1, k: j === 5 ? 'x' : 'S', col: '#26292b', d: 0.45 })),
    );
    h.face(
      5.2,
      top,
      C,
      F.flatMap((y) => [
        ...V.map((x) => win(x, y)),
        ...B.map((x) => ({ x, y: y + 0.1, w: 2.3, h: 2.4, k: 'g', col: FR, n: 3, d: 0.3 })),
      ]),
    );
    for (const x of B) {
      for (const y of F) {
        tongue(h, x, y - 0.32, y + 0.22, 4.5, 1.25, C, 0.9);
        solid(h, x, y + 0.3, 0.62, 4.5, 1.2, 1.25);
        h.rail(x, y + 0.18, 4, 1.18, FR, true);
        h.pots(x + 1.4, y + 0.35, 0.7, 1);
      }
      tongue(h, x, 16.15, 16.4, 4.5, 1.25, C, 0.9);
    }
    {
      const x = -L / 2 + (5.5 * L) / 10;
      h.box(x, 4.35, 0.8, 3, 0.3, 1.7, C);
      for (const s of [-1, 1]) {
        h.put(new THREE.CylinderGeometry(0.36, 0.28, 0.7, 10).translate(x + s * 1.7, 0.35, 0.7), '#2f6f73');
        for (let k = 0; k < 9; k++)
          h.put(
            new THREE.PlaneGeometry(0.12, 1.2, 1, 3)
              .translate(0, 0.6, 0)
              .rotateX(0.4 + 0.4 * hash(k))
              .rotateY(k * 0.7)
              .translate(x + s * 1.7, 0.7, 0.7),
            k % 2 ? '#4d7a3a' : '#3f6833',
          );
      }
    }
    // rounded glazed corners at both ends
    for (const [p, q, c] of [
      [b, h.P[1], h.P[0]],
      [h.P[10], a, h.P[12]],
    ]) {
      const f = [],
        N = 6;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        f.push(mix(mix(p, c, t), mix(c, q, t), t));
      }
      for (let i = 0; i < N; i++) {
        const l = h.run(f[i], f[i + 1]);
        h.wall(0, 0.5, C);
        h.pane(0, 0.5, l, 3.7, 0, 1);
        h.wall(4.2, F[0] + 0.8, C);
        F.forEach((y, k) => {
          h.pane(0, y + 0.8, l, 1.9, -0.03);
          h.box(0, y + 1.35, 0, l, 0.05, 0.06, FR);
          h.box(-l / 2, y + 1.75, 0, 0.06, 1.9, 0.06, FR);
          h.wall(y + 2.7, k < 2 ? F[k + 1] + 0.8 : top, C);
        });
      }
    }
  },
  // the Alhambra at 39: a tower behind a rounded corner, slit windows, a wavy canopy with a blue band
  36846(h, top) {
    const C = '#e6e1d4',
      C2 = '#d8d2c3',
      BL = '#8aa3c4',
      DK = '#33475a',
      n = h.P.length;
    let L;
    const slit = (x, y, w, H) => {
      for (const [k, z] of [
        [0.5, 0.05],
        [0.28, 0.1],
      ]) {
        for (const s of [-1, 1]) h.box(x + s * (w / 2 + k / 2), y + H / 2 + k / 2, z / 2, 0.2, H + k, z, C2);
        h.box(x, y + H + k, z / 2, w + k * 2, 0.16, z, C2);
      }
      h.pane(x, y, w, H, -0.18);
      for (let i = 1; i < 4; i++) h.box(x - w / 2 + (i * w) / 4, y + H / 2, -0.12, 0.06, H, 0.08, '#5b6a72');
      for (let r = 0; r < H / 0.42; r++)
        h.box(x, y + r * 0.42 + 0.2, -0.13, w * 0.22, 0.1, 0.05, r % 2 ? '#b58a3a' : DK);
    };
    L = h.on(1);
    const S = [
      [-7.6, 6.2, 1.1, 4.6],
      [-2.2, 6.4, 0.95, 3.9],
      [1, 6.4, 0.95, 3.9],
      [7.6, 6.4, 1.5, 6.1],
    ];
    h.wall(0, top, C, [
      { x: -0.8, y: 0.02, w: 9.6, h: 3.7, d: 2.2 },
      { x: -9.4, y: 0.8, w: 2.6, h: 2.2 },
      ...S.slice(0, 3).map(([x, y, w, H]) => ({ x, y, w, h: H })),
    ]);
    h.fill({ x: -9.4, y: 0.8, w: 2.6, h: 2.2, k: 'S', col: '#3b3d3c' });
    h.F.multiply(M4().makeTranslation(-0.8, 0, -2.2));
    h.face(
      0,
      3.7,
      C2,
      row(9.6, 4, (x) => ({ x, y: 0.05, w: 1.9, h: 2.8, k: 'd', col: '#4a3d33', d: 0.1 })),
    );
    h.L = L;
    h.on(1);
    for (const s of S.slice(0, 3)) slit(...s);
    // the block that steps forward on the right
    part(h, 7.6, 7.4, (w) => {
      h.box(0, 8, 0.35, w, 16, 0.7, C, 1);
      for (const s of [-1, 1]) h.box(s * (w / 2 - 0.7) * 0, 0, 0, 0.01, 0.01, 0.01, C);
      h.box(0.9, 15.4, -1.5, w - 1.8, 2.2, 4.4, C, 1);
      h.box(-w / 2 + 1.1, 13.4, -1.4, 2.2, 1.9, 4.2, C);
      h.F.multiply(M4().makeTranslation(0, 0, 0.9));
      slit(...[0, 6.4, 1.5, 6.1]);
      h.box(0, 1.7, -0.16, 3, 2.4, 0.1, '#5a5f60');
    });
    {
      const g = new THREE.CircleGeometry(0.62, 24).translate(-0.6, 11.4, 0.06);
      h.put(g, '#8fa3ad');
      h.put(new THREE.TorusGeometry(0.64, 0.06, 6, 24).translate(-0.6, 11.4, 0.06), '#5b6a72');
      h.box(-0.6, 11.6, 0.1, 0.05, 0.45, 0.03, '#2c3338');
      h.box(-0.42, 11.4, 0.1, 0.4, 0.05, 0.03, '#2c3338');
    }
    h.box(0, top + 0.1, -0.12, L, 0.24, 0.3, C);
    h.rail(-0.5, top + 0.1, 10, -0.2, '#77756f', true);
    // canopy
    const can = (x, w, d) => {
      tongue(h, x, 4, 4.25, w, d + 0.12, C, 1.4);
      tongue(h, x, 4.25, 5.1, w - 0.1, d, BL, 1.35);
      tongue(h, x, 5.1, 5.35, w, d + 0.12, C, 1.4);
      solid(h, x, 4.7, d / 2, w, 1.4, d);
      for (let i = 0; i < w / 1.6; i++)
        h.put(
          new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10).translate(x - w / 2 + 0.8 + i * 1.6, 3.98, d - 0.8),
          '#fff0c8',
        );
    };
    can(-7.4, 6.4, 1.5);
    can(-0.5, 11.4, 2.5);
    can(7.3, 8.4, 3.1);
    // the rounded corner, its two rows of coloured glass, the stepped tower
    for (const i of [2, 3, 4, 5]) {
      const l = h.on(i);
      h.wall(0, 1, C);
      h.pane(0, 1, l, 2.1, -0.02, 1);
      h.wall(3.1, 7.2, C);
      h.pane(0, 7.2, l, 1, -0.1);
      h.wall(8.2, 10.2, C);
      h.wall(
        10.2,
        13.6,
        C,
        row(l, 2, (x) =>
          [
            [10.4, 1.25],
            [11.85, 0.5],
            [12.55, 0.5],
          ].map(([y, H]) => ({ x, y, w: l / 2 - 0.14, h: H, d: 0.2 })),
        ).flat(),
      );
      row(l, 2, (x, j) =>
        [
          [10.4, 1.25],
          [11.85, 0.5],
          [12.55, 0.5],
        ].forEach(([y, H], r) =>
          h.box(x, y + H / 2, -0.17, l / 2 - 0.14, H, 0.03, (j + r + i) % 2 ? '#24408f' : '#7a4030'),
        ),
      );
    }
    {
      const p = h.P[1],
        c = [h.P[2][0] + 3.2, h.P[2][1] + 0.4];
      h.on(1);
      const F = h.F.clone();
      h.F = F.multiply(M4().makeTranslation(-L / 2 + 1.9, 0, -2.3));
      h.box(0.2, (top + 21.2) / 2 - 0.5, -0.4, 4.4, 21.2 - top + 1, 5.6, C, 1);
      h.box(0.2, 21.35, -0.4, 4, 0.5, 5.2, C);
      h.box(0.2, 21.8, -0.4, 3.5, 0.5, 4.7, C);
      for (const [d, y] of [
        [0.55, 20.2],
        [1, 18.9],
        [1.4, 17.6],
      ])
        h.box(-2.1 - d / 2, (13.5 + y) / 2, 0.4, d, y - 13.5, 3.4 - d * 0.8, C);
      h.box(-1.1, 17.6, -3.6, 1.2, 8, 0.5, C);
      h.put(new THREE.CylinderGeometry(1.45, 1.45, 0.3, 24).translate(-1.4, 13.62, 1.4), C);
    }
    // the side street: square and round windows, a stepped portal, a long roof garden
    L = h.on(6);
    const sq = row(L * 0.74, 5, (x, j) => ({ x: x - 1.2, y: 8, w: 0.95, h: 1.05, k: 'l' })),
      ro = row(L * 0.7, 5, (x, j) => ({ ...arch(x - 1.2, 5.6, 0.9, 0.9, 0.5), k: 'l' }));
    h.face(0, top - 1.4, C, [
      { x: L / 2 - 2.4, y: 0.8, w: 3.2, h: 2.3, k: 'S', col: '#3b3d3c' },
      { x: L / 2 - 6.4, y: 0.1, w: 1.4, h: 3.1, k: 'l' },
      ...row(L * 0.5, 5, (x) => ({ x: x - 4.6, y: 2.2, w: 0.5, h: 1.1, k: 'l' })),
      ...sq,
      ...ro,
    ]);
    h.box(L / 2 - 6.4, 3.75, 0.15, 3, 0.3, 0.4, C2);
    for (const s of [-1, 1]) h.box(L / 2 - 6.4 + s * 1.2, 1.8, 0.1, 0.5, 3.6, 0.2, C2);
    h.wall(top - 1.4, top, C);
    for (const q of sq) h.box(q.x + 1.6, 8.6, 0.04, 0.1, 3.4, 0.08, C2);
    for (let i = 0; i < n; i++) {
      if (i >= 1 && i <= 6) continue;
      const l = h.on(i);
      h.face(
        0,
        top,
        C,
        l > 5
          ? row(l, Math.round(l / 5), (x, j) => [
              { x, y: 6.6, w: 0.95, h: 1.1, k: 'l' },
              { x, y: 1.6, w: 1, h: 1.2, k: j % 3 ? 'g' : 'h' },
            ]).flat()
          : [],
      );
      h.box(0, top + 0.08, -0.1, l, 0.2, 0.3, C);
    }
  },
  // number 47, the residence with two metal towers: sand stone below, apricot plaster above, a zinc vault
  36017(h, top) {
    const ST = '#cdb68d',
      AP = '#dba77c',
      ZN = '#8f9ba3',
      n = h.P.length;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 5) {
        h.stone = 1;
        h.wall(0, 13, ST);
        h.stone = 0;
        h.wall(13, top, AP);
        continue;
      }
      const N = Math.max(1, Math.round(L / 3.1));
      h.stone = 1;
      h.face(
        0,
        13,
        ST,
        row(L, N, (x, j) => [
          { ...arch(x, 0.15, 2, 3.4, 0.5), k: 'S', col: '#4a4f52' },
          ...[5, 7.7, 10.4].map((y) => ({ x, y, w: 2.1, h: 1.7, k: 'g', n: 3, col: '#5a6266' })),
        ]).flat(),
      );
      h.stone = 0;
      h.face(
        13,
        top,
        AP,
        row(L, N, (x, j) => [13.6, 16.7].map((y) => ({ x, y, w: 1.1, h: 2, k: 'g', col: '#4d6673' }))).flat(),
      );
      row(L, N, (x, j) => {
        for (const y of [13.55, 16.65]) h.rail(x, y, 1.5, 0.4, '#7d8d96', true);
      });
      h.box(0, 13, 0.1, L, 0.25, 0.3, '#e0cda6');
      if (L > 30) {
        const g = new THREE.CylinderGeometry(3, 3, L, 14, 1, true, 0, Math.PI / 2)
          .rotateZ(Math.PI / 2)
          .translate(0, top - 0.2, -2.6);
        g.scale(1, 1, 1);
        h.put(new THREE.BoxGeometry(L, 0.2, 0.5).translate(0, top, 0.1), ZN);
        for (let k = 0; k < 6; k++) {
          const a = ((k / 6) * Math.PI) / 2,
            b = (((k + 1) / 6) * Math.PI) / 2,
            p = [Math.cos(a) * 3 - 3, Math.sin(a) * 2.2],
            q = [Math.cos(b) * 3 - 3, Math.sin(b) * 2.2],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          h.put(
            new THREE.BoxGeometry(L, 0.08, l * 1.05)
              .rotateX(Math.atan2(q[1] - p[1], p[0] - q[0]))
              .translate(0, top + (p[1] + q[1]) / 2, (p[0] + q[0]) / 2 + 0.2),
            k % 2 ? ZN : '#98a4ab',
          );
        }
      }
    }
    const tin = (x, z, r, y0, y1, cut) => {
      h.F = M4().makeTranslation(x, 0, z);
      const g = new THREE.CylinderGeometry(r * 0.92, r, y1 - y0, 40, 1).translate(0, (y0 + y1) / 2, 0),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > y1 - 0.1) p.setY(i, y1 + (p.getX(i) / r) * cut);
      g.computeVertexNormals();
      h.put(g, ZN);
      solid(h, 0, (y0 + y1) / 2, 0, r * 1.5, y1 - y0, r * 1.5);
      for (let y = y0 + 0.6; y < y1 - Math.abs(cut) - 0.3; y += 0.62)
        h.put(
          new THREE.CylinderGeometry(
            r * (1 - (0.08 * (y - y0)) / (y1 - y0)) + 0.02,
            r * (1 - (0.08 * (y - y0)) / (y1 - y0)) + 0.03,
            0.035,
            40,
            1,
            true,
          ).translate(0, y, 0),
          '#74818a',
        );
    };
    tin(131.6, 160.8, 6.6, 0, 27.5, 3);
    tin(149.2, 120.6, 4.8, 0, 23.5, -1.6);
  },
  // number 48: a white frame, tall windows with black rails, brick-red roller blinds pulled down at random
  4634(h, top) {
    const C = '#efece4',
      DK = '#26282b',
      RED = '#93453a',
      n = h.P.length,
      y0 = 5,
      H = 3.35;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 3) {
        h.wall(0, top, C);
        continue;
      }
      if (i !== 0 && i !== 1 && i !== 9) {
        plainSide(h, L, top, '#e2ddd0', [1.2, 5, 8.3, 11.7, 15], i);
        continue;
      }
      const N = Math.round(L / 3.5);
      h.face(
        0,
        y0,
        C,
        row(L, N, (x, j) => ({
          x,
          y: 0.1,
          w: L / N - 0.4,
          h: 3.2,
          k: j === N - 2 ? 'S' : 'r',
          col: j === N - 2 ? DK : '#6f7274',
          d: 0.35,
        })),
      );
      h.box(0, 4.35, 0.04, L, 0.75, 0.1, DK);
      for (let f = 0; f < 4; f++) {
        const y = y0 + f * H;
        h.wall(
          y,
          y + H,
          C,
          row(L, N, (x) => ({ x, y: y + 0.3, w: L / N - 0.5, h: H - 0.6, d: 0.32 })),
        );
        row(L, N, (x, j) => {
          const w = L / N - 0.5,
            t = hash(j * 7 + f * 3 + i),
            c = t > 0.62 ? 1 : t > 0.45 ? 0.5 : t < 0.1 ? 0.3 : 0,
            HH = H - 0.6;
          h.pane(x, y + 0.3, w, HH, -0.28);
          h.frame(x, y + 0.3, w, HH, -0.24, DK, 4);
          if (c) {
            h.box(x, y + 0.3 + HH * (1 - c / 2), -0.12, w, HH * c, 0.06, RED);
            for (let k = 1; k < (HH * c) / 0.13; k++)
              h.box(x, y + 0.3 + HH - k * 0.13, -0.085, w, 0.02, 0.01, '#6f3029');
          }
          h.rail(x, y + 0.3, w, 0.04, DK, true);
          if (hash(j * 3 + f * 11) > 0.72) h.pots(x, y + 1.25, 0.12, 3, '#7a4a34');
        });
        h.box(0, y + 0.02, 0.05, L, 0.12, 0.1, '#dcd8cc');
      }
      h.box(0, top + 0.1, -0.1, L, 0.24, 0.3, C);
      h.rail(0, top + 0.15, L - 1, -0.3, DK, true);
    }
  },
  // numbers 49 to 57: a long concrete front of the eighties that remembers arches, windows by twos above
  36973(h, top) {
    const C = '#cfc5ad',
      C2 = '#bdb196',
      GR = '#5f8a80',
      n = h.P.length;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 4) {
        h.wall(0, top, C);
        continue;
      }
      if (i > 11) {
        h.face(
          0,
          top,
          C2,
          L > 6 ? row(L, Math.round(L / 5), (x) => ({ x, y: 5.7, w: 1.4, h: 1.9, k: 'g', col: '#5d6265' })) : [],
        );
        continue;
      }
      const N = Math.max(1, Math.round(L / 4.7)),
        w = L / N,
        o = row(L, N, (x, j) => ({ ...arch(x, 0.12, 3, 4, 0.5, 0.4), j }));
      h.wall(0, 5, C, o);
      for (const q of o) {
        const H = q.y + q.h - q.arch;
        h.pane(q.x, q.y, q.w, q.h, -0.36, 1);
        h.box(q.x, H, -0.3, q.w, 0.12, 0.1, GR);
        for (let k = 1; k < 8; k++) {
          const a = (Math.PI * k) / 8;
          h.put(new THREE.BoxGeometry(1.42, 0.05, 0.05).translate(0.71, 0, 0).rotateZ(a).translate(q.x, H, -0.3), GR);
        }
        h.put(new THREE.TorusGeometry(0.75, 0.03, 4, 16, Math.PI).translate(q.x, H, -0.3), GR);
        if (q.j % 3 === 1) h.fill({ x: q.x, y: 0.12, w: q.w, h: H - 0.12, k: 'r', d: 0.3 });
        else for (const s of [-0.5, 0, 0.5]) h.box(q.x + s * q.w * 0.5, H / 2, -0.3, 0.07, H, 0.07, GR);
        frameArch(h, q, '#e0d8c4', 0.2);
      }
      const up = row(L, N, (x) =>
        [-0.72, 0.72].map((s) => ({
          x: x + s,
          y: 5.95,
          w: 0.95,
          h: 2.1,
          k: 'g',
          col: '#51606b',
          n: 1,
          bar: 0.4,
          d: 0.35,
        })),
      ).flat();
      h.face(5, top - 0.3, C, up);
      h.wall(top - 0.3, top + 0.9, C);
      h.box(0, top + 0.92, -0.1, L, 0.16, 0.4, C2);
      h.box(0, 5, 0.06, L, 0.16, 0.14, C2);
      for (let j = 0; j <= N; j++) {
        h.box(-L / 2 + j * w, (top + 0.6) / 2, 0.09, 0.5, top + 0.5, 0.2, C);
        h.box(-L / 2 + j * w, 2.4, 0.2, 0.03, 4.6, 0.02, C2);
      }
    }
  },
  // the tower behind: a beige honeycomb of small windows, blind arches under the roof
  7715(h, top) {
    const C = '#d9c8a5',
      D2 = '#c3b18d',
      n = h.P.length;
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 4) {
        h.wall(0, top, i % 3 ? C : '#51616c');
        continue;
      }
      const N = Math.max(1, Math.round(L / 4.4)),
        F = Array.from({ length: 10 }, (_, k) => 4.6 + k * 3.3);
      h.face(
        0,
        top,
        C,
        F.flatMap((y, f) =>
          row(L, N, (x, j) =>
            [-0.68, 0.68].map((s) => ({ x: x + s, y: y + 0.9, w: 1, h: 1.35, k: 'g', n: 1, col: '#51616c', d: 0.3 })),
          ),
        ).flat(),
      );
      row(L, N, (x) => {
        const q = arch(x, 38.3, 2.6, 1.6, 0.5);
        h.put(new THREE.CircleGeometry(1.3, 16, 0, Math.PI).translate(x, 38.4, 0.03), D2);
        frameArch(h, { ...q, h: 1.4, arch: 1.3 }, C, 0.14);
      });
      for (const y of F) h.box(0, y + 0.05, 0.01, L, 0.05, 0.04, D2);
      for (let j = 0; j <= N; j++) h.box(-L / 2 + (j * L) / N, top / 2, 0.01, 0.05, top, 0.04, D2);
    }
  },
  // number 62: ochre plaster in patches, concrete balconies like tubs, three pointed arches, a stair tower
  8115(h, top) {
    const C = '#c4a673',
      W = '#e4ddcd',
      G2 = '#a59c88',
      BR = '#5b3a2c',
      n = h.P.length,
      F = [4.75, 8.75];
    for (let i = 16; i < n; i++) {
      const L = h.on(i);
      if (i === 20 || L > 6) {
        h.face(
          0,
          top - 1.1,
          i > 20 ? '#c3b18c' : C,
          row(L, Math.max(1, Math.round(L / 3)), (x, j) => [
            { ...arch(x, 0.2, 1.7, 3.3, 0.5), k: 'x', col: '#3c342b' },
            { ...arch(x, F[0] + 0.1, 1, 2.8, 0.7), k: 's', col: W },
            { x, y: F[1] + 0.5, w: 1, h: 1.9, k: 's', col: BR },
          ]).flat(),
        );
      } else h.wall(0, top - 1.1, C);
      h.wall(top - 1.1, top, '#b09a72');
    }
    h.on(0);
    h.wall(0, top, '#c3b18c');
    const L = h.run([23.35, 371.85], [20.6, 388.9]),
      X = [-6.2, -1.9, 2.7],
      st = 6.75;
    const lo = [
      arch(-6.4, 0.1, 2.6, 3.6, 0.5, 0.4),
      arch(-2.1, 0.1, 3, 3.6, 0.5, 0.4),
      arch(2.8, 0.1, 3.7, 3.6, 0.48, 0.4),
    ];
    h.stone = 0;
    h.wall(0, 4.3, '#d9d2c2', lo);
    lo.forEach((q, j) => h.fill({ ...q, k: 'S', col: ['#3b3f3e', '#6d5a3c', '#4a4d4f'][j] }));
    h.awning(-2.1, 3.3, 3, 1.3, '#4f86bd');
    h.ac(0.4, 3.9);
    h.ac(5, 4.6);
    const o = [];
    X.forEach((x, j) => {
      if (j < 2) o.push({ ...arch(x, F[0], 1.15, 2.95, 0.75), k: 0, j }, { x, y: F[1], w: 1.15, h: 2.5, j });
      else
        for (const s of [-1.35, 0, 1.35])
          o.push(
            { ...arch(x + s, F[0], 0.98, 3, 0.85), k: 1, j },
            { x: x + s, y: F[1] + (s ? 0.1 : 0), w: s ? 0.85 : 1.15, h: s ? 2.2 : 2.5, j, s },
          );
    });
    h.wall(4.3, 12.1, C, o);
    for (const q of o) {
      if (q.arch) {
        fanDoor(h, q, W, W, q.j < 2);
        frameArch(h, q, '#e2d3ae', 0.13);
      } else if (q.s) h.slats(q.x, q.y, q.w, q.h, 0.03, BR);
      else {
        h.pane(q.x, q.y, q.w, q.h, -0.2);
        h.frame(q.x, q.y, q.w, q.h, -0.16, W, 2, 0.72);
        for (const s of [-1, 1]) h.slats(q.x + s * 0.85, q.y, 0.55, q.h, 0.06, BR);
        h.awning(q.x, q.y + 3.05, 2, 1, '#7d8076');
      }
    }
    for (const x of [-6.2, -1.9]) {
      h.box(x - 0.95, F[0] + 1.3, 0.012, 0.7, 2.7, 0.02, W);
      h.box(x + 0.95, F[0] + 1.3, 0.012, 0.7, 2.7, 0.02, W);
    }
    coat(h, 2.75, F[1] - 0.15, 4.3, 2.95, W, o);
    coat(h, -6.2, F[1] - 0.2, 2.9, 3.5, '#a89572', o);
    coat(h, -1.9, F[1] - 0.2, 4.1, 3.5, '#b0a07c', o);
    tub(h, X[0], F[0], 2.3, 1.15, '#c9c1ae');
    tub(h, X[1], F[0], 2.7, 1.15, G2);
    tub(h, X[2], F[0], 3, 1.2, '#8f8877');
    tub(h, X[0], F[1], 2.3, 1.15, G2);
    tub(h, X[1], F[1], 2.5, 1.15, '#b1a994');
    tub(h, X[2], F[1], 2.8, 1.2, '#ddd6c5');
    h.box(0, 8.45, 0.04, L, 0.14, 0.1, '#cdb581');
    h.box(0, 4.3, 0.08, L, 0.2, 0.2, '#cbb9a2');
    part(h, -1.75, L - 3.5, (w) => {
      h.wall(12.1, 12.4, '#a89878');
      lace(h, w, 6, 12.35, 1.05, '#b8a988');
    });
    h.ac(-0.1, F[0] + 0.5);
    h.ac(4.6, F[1] + 1.2);
    h.pots(X[1], F[0] + 1.02, 0.7, 3);
    h.pots(X[2], F[1] + 1.02, 0.8, 3);
    part(h, st, 3.6, (w) => {
      const q = [
        arch(0, 5.6, 1.15, 1.9, 0.85),
        arch(0, 9.1, 1.2, 1.2, 0.85),
        arch(0, 12.6, 1.15, 1, 0.85),
        arch(0, 14.6, 1.15, 0.95, 0.85),
        arch(0, 0.1, 1.6, 3.4, 0.5, 0.4),
      ];
      for (const s of [-1, 1]) h.box(s * (w / 2 - 0.02), 8.2, 0.03, 0.04, 16.4, 0.1, C);
      h.F.multiply(M4().makeTranslation(0, 0, 0.08));
      h.wall(4.3, 16.4, '#c2a26c', q.slice(0, 4));
      h.wall(0, 4.3, '#dcc4b0', [q[4]]);
      for (const p of q.slice(0, 4)) {
        h.pane(p.x, p.y, p.w, p.h, -0.05);
        h.box(0, p.y + p.h / 2, -0.03, 0.05, p.h, 0.04, '#4a4238');
        frameArch(h, p, '#8f7d5a', 0.1);
      }
      h.fill({ ...q[4], k: 'x', col: '#3a2f27', d: 0.06 });
      frameArch(h, q[4], '#cfa893', 0.3);
      h.box(0, 14.9, -1.85, w - 0.02, 3, 3.5, '#b9a274', 1);
      h.box(0, 16.42, -1.8, w + 0.2, 0.16, 3.8, '#a08f6b');
    });
    h.pipe(4.9, 0.1, 12.1, '#5d5e59');
    h.pipe(-4.2, 0.1, 12.1, '#5d5e59');
  },
  // number 70: grey stone below, white patches, two iron balconies of three pointed arches
  6116(h, top) {
    const C = '#b8ae9c',
      W = '#e9e6dd',
      F = [4.6, 8.5],
      n = h.P.length;
    for (let i = 0; i < n; i++) {
      if (i === 8) continue;
      const L = h.on(i);
      plainSide(h, L, top, '#c4b89f', F, i);
    }
    const L = h.on(8),
      lo = [
        { x: -4.5, y: 0.9, w: 2.4, h: 1.8, k: 'r' },
        { ...arch(-0.2, 0.1, 2.5, 3.7, 0.5, 0.35), k: 'r' },
        { x: 4.2, y: 0.1, w: 3.2, h: 2.7, k: 'S', col: '#3a3433' },
      ];
    h.stone = 1;
    h.wall(0, 4.3, '#c0b196', lo);
    h.stone = 0;
    lo.forEach((q) => h.fill(q));
    h.awning(-4.5, 3.4, 2.7, 1, '#6a4038');
    h.awning(4, 3.9, 4.6, 1.9, '#b8465c');
    frameArch(h, lo[1], '#cfc2a6', 0.2);
    const o = [];
    F.forEach((y, f) => {
      o.push({ ...arch(-4.7, y, 1, 2.9, 0.85), e: f }, { ...arch(4.4, y, 1.1, 2.9, 0.85), e: 1 });
      for (const s of [-1.35, 0, 1.35]) o.push({ ...arch(-0.2 + s, y, 0.95, 3, 0.85), e: f ? 0 : s ? 2 : 1 });
    });
    h.wall(4.3, 12.2, C, o);
    for (const q of o) {
      fanDoor(h, q, q.e === 1 ? '#7d8a8c' : W, W, q.e === 2);
      frameArch(h, q, '#cdc4b0', 0.13);
    }
    for (const [x, y, w, H] of [
      [-0.2, 4.5, 4.7, 3.7],
      [-4.7, 4.55, 2, 3.2],
      [4.4, 8.4, 2.4, 3.3],
    ])
      coat(h, x, y, w, H, W, o);
    for (const y of F) {
      h.balcony(-4.7, y, 2.2, 1, IRON, true);
      h.balcony(-0.2, y, 4.7, 1.1, IRON, true);
      h.balcony(4.4, y, 2.4, 1, IRON, true);
      for (const x of [-2.1, 1.7]) h.box(x, y - 0.4, 0.35, 0.2, 0.45, 0.65, '#cfc6b2');
    }
    h.awning(-0.2, 12, 4.6, 1.1, '#8b8776');
    h.ac(-3, 6.2);
    h.ac(-3, 9.9);
    h.ac(2.9, 7.4);
    h.ac(6, 6.9);
    h.box(0, 8.25, 0.04, L, 0.14, 0.1, '#cdc4b0');
    h.wall(12.2, 12.5, C);
    lace(h, L, 5, 12.45, 1, '#a89e8b', '#5b5549');
    h.pipe(-6.2, 0.1, 12.2, '#5d5e59');
    h.pipe(2.6, 4.2, 12.2, '#8f8a7c');
    for (let k = 0; k < 6; k++)
      h.box(
        -1.8 + k * 0.6,
        F[1] + 0.55,
        1.13,
        0.5,
        0.7 + 0.3 * hash(k),
        0.02,
        ['#b8465c', '#e6e0cf', '#5a7488', '#d8c08a', '#8a93a0', '#3b5a78'][k],
      );
  },
  // number 69: verandas glazed from pier to pier, small balusters below the glass, a pierced parapet
  7857(h, top) {
    const C = '#e9eeed',
      C2 = '#cfd9da',
      BLU = '#a9c3d2',
      n = h.P.length,
      F = [5.9, 11.1],
      bays = (L, N) => {
        const w = L / N,
          o = F.flatMap((y) => row(L, N, (x) => ({ x, y: y + 1.05, w: w - 0.55, h: 3.45, arch: 0.42, d: 0.3 })));
        h.wall(4.6, top - 1.1, C, o);
        for (const q of o) {
          h.pane(q.x, q.y, q.w, q.h, -0.26);
          const m = Math.max(3, Math.round(q.w / 0.62));
          h.frame(q.x, q.y, q.w, q.h, -0.2, '#dfe9ec', m, 0.7);
          h.box(q.x, q.y + q.h * 0.35, -0.2, q.w, 0.05, 0.05, '#dfe9ec');
          h.box(q.x, q.y - 0.56, -0.02, q.w, 0.82, 0.08, BLU);
          h.box(q.x, q.y - 0.08, 0.1, q.w + 0.1, 0.12, 0.28, C);
          h.box(q.x, q.y - 0.98, 0.08, q.w + 0.1, 0.12, 0.24, C);
          for (let k = 0; k < q.w / 0.24; k++)
            h.put(
              new THREE.LatheGeometry(
                [
                  [0.05, 0],
                  [0.085, 0.2],
                  [0.05, 0.45],
                  [0.06, 0.78],
                ].map((v) => new THREE.Vector2(...v)),
                6,
              ).translate(q.x - q.w / 2 + 0.12 + k * 0.24, q.y - 0.94, 0.1),
              C,
            );
        }
        for (let j = 0; j <= N; j++) h.box(-L / 2 + j * w, (4.6 + top) / 2, 0.1, 0.34, top - 4.6, 0.2, C);
        h.wall(top - 1.1, top - 0.9, C);
        lace(h, L, N, top - 0.95, 1, C, '#8d8a78');
      };
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i === 13) {
        h.face(
          0,
          4.6,
          '#d6d3c8',
          row(L, 6, (x, j) => ({
            x,
            y: 0.1,
            w: L / 6 - 0.5,
            h: 3.1,
            k: ['S', 'r', 'S', 'S', 'l', 'S'][j],
            col: ['#2d5f8a', 0, '#4a4d4f', '#5b7a6a', 0, '#4a4d4f'][j] || undefined,
          })),
        );
        row(L, 6, (x, j) => {
          if (j % 5 < 4)
            h.awning(
              x,
              3.7,
              L / 6 - 0.3,
              1.5,
              ['#2f6fb0', '#e6dfcc', '#cfc7b2', '#7d9a86', '#e6dfcc'][j],
              j === 1 ? '#8a8f90' : null,
            );
          if (j % 2) h.ac(x, 4.9);
        });
        bays(L, 6);
      } else if (i === 12 || i === 11) {
        h.wall(0, 4.6, '#d6d3c8');
        if (i === 12) bays(L, 1);
        else h.wall(4.6, top, C);
      } else {
        h.face(
          0,
          top,
          '#e0d6bd',
          L > 5
            ? [1.4, 6.6, 11.8].flatMap((y) =>
                row(L, Math.round(L / 3.6), (x, j) => ({
                  x,
                  y,
                  w: 1.1,
                  h: 1.7,
                  k: ['g', 's', 'h'][(j + (y | 0)) % 3],
                })),
              )
            : [],
        );
        if (i === 10) {
          const x = L / 2 - 1.6;
          for (const y of F) {
            h.pane(x, y + 1.05, 1.9, 3.4, 0.02);
            h.frame(x, y + 1.05, 1.9, 3.4, 0.05, C, 4, 0.7);
            h.balcony(x - 4.2, y - 0.4, 3, 1, IRON, true);
          }
        }
      }
    }
  },
  // number 71, the Khalaf house: pale blue plaster, arches by threes, a turquoise balcony under the pierced parapet
  32824(h, top) {
    const C = '#d3dde2',
      Y = '#e2d2ae',
      TQ = '#2f9a92',
      GRN = '#1f7a58',
      DK = '#4b4f59',
      n = h.P.length,
      F = [4.7, 8.75],
      side = (L) => {
        const N = Math.max(1, Math.round(L / 3.4)),
          o = F.flatMap((y, f) => row(L, N, (x) => ({ ...arch(x, y, 1.05, 2.8, 0.7), f })));
        h.face(
          0,
          4.4,
          '#d8d0bc',
          row(L, N, (x, j) => ({ x, y: 0.12, w: 2.3, h: 3, k: j % 2 ? 'r' : 'S' })),
        );
        h.wall(4.4, 12.3, Y, o);
        for (const q of o) {
          fanDoor(h, q, q.f ? GRN : DK, WHITE);
          frameArch(h, q, '#f0e8d4', 0.12);
          h.balcony(q.x, q.y, 2, 0.95, q.f ? TQ : IRON, false);
        }
        h.wall(12.3, 12.6, Y);
        lace(h, L, Math.max(1, Math.round(L / 2.8)), 12.5, 0.95, Y, '#7d715a');
      };
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i === 3) continue;
      if (i === 4 || i === 6 || i === 2) side(L);
      else h.wall(0, top, Y);
    }
    const L = h.on(3),
      o = [];
    h.face(
      0,
      4.4,
      '#cfd2cc',
      row(L, 4, (x, j) => ({
        ...arch(x, 0.1, L / 4 - 0.8, 3.7, 0.35, 0.4),
        k: 'S',
        col: j % 2 ? '#3b342c' : '#33363b',
      })),
    );
    h.awning(0, 3.7, L - 0.6, 1.7, '#26282b');
    F.forEach((y, f) => {
      for (const x of [-5.7, 5.4]) o.push({ ...arch(x, y, 1.1, 3, 0.8), f });
      for (const s of [-1.4, 0, 1.4]) o.push({ ...arch(-0.4 + s, y, 1, 3.05, 0.8), f });
    });
    h.wall(4.4, 12.3, C, o);
    for (const q of o) {
      fanDoor(h, q, q.f ? GRN : DK, WHITE, q.f && Math.abs(q.x + 0.4) < 0.1);
      frameArch(h, q, '#eef2f2', 0.14);
      if (q.f && Math.abs(q.x) > 5) for (const s of [-1, 1]) h.slats(q.x + s * 0.85, q.y, 0.5, 2.4, 0.06, GRN);
    }
    h.balcony(0, F[1], L - 1.4, 1.1, TQ, false);
    h.balcony(-5.7, F[0], 2.2, 1, IRON, false);
    h.balcony(0.6, F[0], 8.6, 1.05, IRON, false);
    for (const y of F)
      row(L - 2, 7, (x) => {
        h.box(x, y - 0.38, 0.32, 0.16, 0.4, 0.6, '#dfe4e2');
        h.box(x, y - 0.62, 0.14, 0.14, 0.14, 0.24, '#dfe4e2');
      });
    h.ac(-3.6, 6.9);
    h.ac(3.4, 10.9);
    h.pots(1.5, F[0] + 0.15, 0.75, 4);
    h.pots(-3, F[1] + 0.15, 0.8, 3);
    h.wall(12.3, 12.6, C);
    lace(h, L, 5, 12.5, 0.95, C, '#8b8371');
    h.box(0, 12.35, 0.08, L, 0.14, 0.2, '#eef2f2');
    h.pipe(-L / 2 + 0.3, 0.1, 12.3, '#b9c4c8');
  },
};
