// The Gesher Theatre (Noga Hall, once the Nabil cinema) by the fountain and its neighbour to the north, after photographs of 2019-2022 from
// Wikimedia Commons (PikiWiki Israel 70195, 72526, 96128; reference only) and the aerial photo of 2026: a hall with a low gable, the
// stage tower behind it, a round canopy in the middle of the front. Earlier versions had the theatre in the neighbour house by mistake.
import * as THREE from 'three';
import { std, canvasTex } from './env.js';
export const GESHER = { 5756: '#e6e2da', 8342: '#ddd6c6' },
  GESHER_H = { 5756: 100, 8342: 118 };
// the register draws the canopy and columns into the outline; this is the wall line behind them
export const GESHER_R = {
  5756: [
    1639, -4348, 1627, -4574, 1769, -4573, 1770, -4588, 1937, -4593, 1942, -4577, 2032, -4581, 2072, -4384, 2038, -4343,
    1943, -4338, 1939, -4364,
  ],
};
const C = '#e6e2da',
  ROUGH = '#cbc5b8',
  DARK = '#23272b',
  U = 22.63 / 1185,
  X = (p) => (p - 640) * U,
  Y = (p) => (795 - p) * U; // pixels of the front photograph to metres
const hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  },
  row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i));
const rect = (a, b, t, u, k, o = {}) => ({
  x: (X(a) + X(b)) / 2,
  y: Math.max(0.05, Y(u)),
  w: X(b) - X(a),
  h: Y(t) - Math.max(0.05, Y(u)),
  k,
  ...o,
});
// horizontal joints and rough courses, left out where the wall has an opening
function courses(h, L, O, y0, y1, step, bands = []) {
  const run = (y, t, z, d, col) => {
    let s = [[-L / 2, L / 2]];
    for (const q of O)
      if (y + t > q.y && y - t < q.y + q.h)
        s = s.flatMap(([a, b]) =>
          [
            [a, Math.min(b, q.x - q.w / 2 - 0.06)],
            [Math.max(a, q.x + q.w / 2 + 0.06), b],
          ].filter((e) => e[1] - e[0] > 0.1),
        );
    for (const [a, b] of s) h.box((a + b) / 2, y, z, b - a, t, d, col);
  };
  for (let y = y0; y < y1; y += step) run(y, 0.018, 0.003, 0.012, '#aaa498');
  for (const [y, t] of bands) run(y, t, 0.012, 0.04, ROUGH);
}
export const GESHERS = {
  5756(h, roof) {
    const n = h.P.length,
      top = Y(162),
      sill = Y(237),
      head = Y(188),
      GR = '#30343a';
    // parapet with openings and wrought iron fans, open to the sky
    const crown = (L, list) => {
      const o = list.map((x) => ({ x, y: sill, w: 1.34, h: head - sill, d: 0.3 }));
      h.wall(roof, top, C, o, L);
      h.F = h.F.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.3));
      h.wall(roof, top, C, o, L);
      h.F = h.F.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.3));
      h.box(0, top + 0.02, -0.15, L, 0.06, 0.36, '#d8d3c8');
      for (const x of list) {
        for (const y of [sill + 0.1, head - 0.1]) h.box(x, y, -0.12, 1.34, 0.025, 0.025, GR);
        for (const s of [-0.45, 0.45]) h.box(x + s, (sill + head) / 2, -0.12, 0.025, head - sill, 0.025, GR);
        for (const [u, r] of [
          [0, 0.42],
          [0, 0.27],
          [-0.4, 0.24],
          [0.4, 0.24],
        ])
          h.put(new THREE.TorusGeometry(r, 0.013, 4, 12, Math.PI).translate(x + u, sill + 0.12, -0.12), GR);
      }
    };
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i === 0) {
        // the front on the boulevard
        const G = { ...rect(486, 784, 422, 795, 'x'), col: '#14171a', d: 0.5 },
          O = [
            rect(88, 152, 435, 487, 'g', { n: 1, col: DARK }),
            rect(90, 156, 577, 630, 'g', { n: 1, col: DARK }),
            rect(1125, 1191, 438, 490, 'g', { n: 1, col: DARK }),
            rect(1124, 1188, 582, 632, 'g', { n: 1, col: DARK }),
            rect(391, 458, 573, 787, 'g', { n: 1, col: DARK }),
            rect(813, 881, 573, 787, 'g', { n: 1, col: DARK }),
            rect(94, 157, 697, 790, 's', { col: '#cfcbc2', d: 0.1 }),
            rect(1030, 1201, 700, 795, 'r', { col: '#cdc6b4', d: 0.18, keep: 1 }),
            G,
          ];
        h.wall(0, roof, C, O);
        O.slice(0, 6).forEach((q) => h.fill(q));
        h.box(O[6].x, O[6].y + O[6].h / 2, -0.05, O[6].w, O[6].h, 0.06, '#d3cfc6');
        h.box(O[6].x + 0.45, 1, 0, 0.05, 0.18, 0.05, '#555');
        h.fill(O[7]);
        courses(h, L, O, 0.45, roof, 0.262, [
          [Y(461), Y(450) - Y(472)],
          [Y(605), 0.38],
          [Y(320), 0.4],
        ]);
        h.box(0, 0.3, 0.02, L, 0.02, 0.02, '#aaa498');
        // tall dark glass in the middle, doors under it
        h.pane(G.x, 2.05, G.w, G.h - 2, -0.32);
        for (let k = 0; k <= 5; k++) h.box(G.x - G.w / 2 + (k * G.w) / 5, G.y + G.h / 2, -0.28, 0.07, G.h, 0.07, DARK);
        for (const y of [2.05, 2.9, Y(572), Y(525), Y(478), Y(424)]) h.box(G.x, y, -0.28, G.w, 0.07, 0.07, DARK);
        h.pane(G.x, 0.1, G.w, 1.95, -0.34, 1);
        for (let k = 0; k <= 8; k++) h.box(G.x - G.w / 2 + (k * G.w) / 8, 1.05, -0.3, 0.05, 1.95, 0.05, '#15181b');
        h.box(G.x, 0.06, 0.5, 7.2, 0.12, 1.4, '#b9b2a4', 1);
        for (const s of [483, 792])
          h.put(new THREE.CylinderGeometry(0.42, 0.42, Y(570), 18).translate(X(s), Y(570) / 2, 0.1), '#ece9e2');
        // round canopy: rough stone above, two smooth rings below, three globes
        const cx = X(634),
          R = X(743) - cx,
          half = (r, y0, y1, col) =>
            h.put(
              new THREE.CylinderGeometry(r, r, y1 - y0, 28, 1, false, -Math.PI / 2, Math.PI)
                .scale(1, 1, 0.86)
                .translate(cx, (y0 + y1) / 2, -0.1),
              col,
            );
        half(R, Y(645), Y(610), '#d2ccbf');
        half(R - 0.1, Y(658), Y(645), '#efece5');
        half(R - 0.32, Y(676), Y(658), '#e4e0d7');
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 16; j++) {
            const a = -Math.PI / 2 + ((j + 0.5 + (k % 2) * 0.4) * Math.PI) / 16.6,
              y = Y(645) + 0.1 + k * 0.22,
              g = new THREE.BoxGeometry(0.34, 0.19, 0.05)
                .rotateY(a)
                .translate(cx + Math.sin(a) * R, y, -0.1 + Math.cos(a) * R * 0.86);
            h.put(g, ['#d9d4c8', '#c6c0b2', '#cfc9bc'][Math.floor(hash(j * 7 + k) * 3)]);
          }
        for (const a of [-1.35, 0, 1.35])
          h.put(
            new THREE.SphereGeometry(0.13, 12, 8).translate(
              cx + Math.sin(a) * (R - 0.15),
              Y(610) + 0.12,
              -0.1 + Math.cos(a) * (R - 0.15) * 0.86,
            ),
            '#f2f0ea',
          );
        // cornice of the ticket window, meters, floodlights on the parapet
        h.box(X(1130), Y(679), 0.16, X(1244) - X(1016), 0.3, 0.34, '#d9d3c3');
        h.box(X(279), 0.55, 0.03, 2.9, 0.62, 0.05, '#d5d0c5');
        crown(
          L,
          Array.from({ length: 13 }, (_, k) => X(144.5 + k * 82.6)),
        );
        for (const p of [118, 290, 463, 638, 812, 988, 1160]) {
          h.box(X(p), Y(178), 0.22, 0.42, 0.26, 0.1, '#4a4c4e');
          h.box(X(p), Y(178) + 0.02, 0.1, 0.04, 0.04, 0.24, '#4a4c4e');
        }
        h.pipe(-L / 2 + 0.12, 0.1, roof, '#d5d0c5');
      } else if (i === n - 1) {
        // the side wall by the fountain: the front turns the corner for ten metres, then a lower plain hall
        const f = -L / 2,
          O = [
            { x: f + 3.1, y: 5.3, w: 0.95, h: 1.1, k: 'g', col: '#d8d3c8' },
            { x: f + 2.6, y: 0.1, w: 2.3, h: 2.2, k: 'r', col: '#cdc6b4', d: 0.18, keep: 1 },
            { x: f + 6.4, y: 0.1, w: 1.1, h: 2.1, k: 's', col: '#d9d5cb' },
            ...[13, 18, 23].map((x) => ({
              x: f + x,
              y: 0.1,
              w: 1.9,
              h: 2.6,
              k: 'r',
              col: '#d6d1c4',
              d: 0.18,
              keep: 1,
            })),
          ];
        h.wall(0, roof, '#e0dcd2', O);
        O.forEach((q) => h.fill(q));
        courses(h, L, O, 0.45, roof, 0.262, [
          [Y(461), 0.4],
          [Y(605), 0.38],
        ]);
        for (const [x, y] of [
          [4.6, 3.1],
          [5.6, 3.1],
          [6.6, 3.1],
          [7.2, 2.5],
        ])
          h.ac(f + x, y);
        h.box(f + 9.6, roof / 2, 0.12, 0.7, roof, 0.24, C);
        const F = h.F;
        h.F = F.clone().multiply(new THREE.Matrix4().makeTranslation(f + 4.2, 0, 0));
        crown(8.4, [-2.7, -1.2, 0.3]);
        h.F = F;
        h.box(f + L / 2 + 4.6, roof + 0.1, 0.06, L - 9.6, 0.3, 0.3, '#d5d0c5');
        h.pipe(f + 10.3, 0.1, roof);
      } else {
        h.wall(0, roof, '#d9d4c8');
        if (L > 9) for (const x of row(L, Math.round(L / 6), (x) => x)) h.fill({ x, y: 0.1, w: 0, h: 0, k: 'x' });
      }
    }
    // roofs: a long low gable of metal sheets, the stage tower clad in square tiles
    h.F = new THREE.Matrix4();
    const g = new THREE.Shape(
      [
        [-10.6, 0],
        [10.6, 0],
        [10.6, 0.5],
        [0, 2.1],
        [-10.6, 0.5],
      ].map((q) => new THREE.Vector2(...q)),
    );
    h.put(
      new THREE.ExtrudeGeometry(g, { depth: 24.5, bevelEnabled: false })
        .rotateY(Math.PI / 2)
        .translate(168, roof, -445.9),
      '#c9c2ad',
    );
    for (let k = 0; k < 16; k++) h.box(169 + k * 1.5, roof + 1.32, -445.9, 0.05, 1.64, 0.1, '#b5ae9a');
    h.box(198.6, 10.75, -445.9, 12.2, 21.5, 22, '#cfcabd');
    for (let y = roof + 1; y < 21.5; y += 1.15) {
      h.box(192.48, y, -445.9, 0.02, 0.03, 22, '#a8a294');
      h.box(198.6, y, -434.88, 12.2, 0.03, 0.02, '#a8a294');
    }
    for (let k = 0; k < 19; k++)
      h.box(192.48, (roof + 21.5) / 2, -456.3 + k * 1.15, 0.02, 21.5 - roof, 0.03, '#a8a294');
    for (let k = 0; k < 11; k++) h.box(193 + k * 1.15, (roof + 21.5) / 2, -434.88, 0.03, 21.5 - roof, 0.02, '#a8a294');
  },
  // the neighbour: stone ground floor with shops, a row of small windows, a long window under the roof
  8342(h, top) {
    const W = '#dcd6c8';
    for (let i = 0; i < h.P.length; i++) {
      const L = h.on(i);
      if (L < 6) {
        h.wall(0, top, W);
        continue;
      }
      const front = i === 6,
        n = Math.round(L / 2.7);
      const O = row(L, front ? 6 : Math.round(L / 4), (x, j) => ({
        x,
        y: 0.12,
        w: 2.3,
        h: 2.7,
        k: front && j === 5 ? 'd' : 'S',
        col: ['#4a4d4f', '#6b5a45', '#c9c5b8'][j % 3],
      }));
      h.face(0, 3.7, '#c7b592', O);
      for (let y = 0.5; y < 3.7; y += 0.42) courses(h, L, O, y, y + 0.1, 1);
      h.box(0, 3.75, 0.05, L, 0.16, 0.16, '#d3cbb9');
      h.face(
        3.7,
        7.5,
        W,
        row(L, n, (x, j) => ({ x, y: 5.1, w: 0.95, h: 1.25, k: hash(j + i) > 0.75 ? 'h' : 'g', col: '#e9e6dd' })),
      );
      h.face(
        7.5,
        top,
        W,
        row(L, Math.round(L / 5.4), (x) => ({ x, y: 8.8, w: 4, h: 1.45, k: 'g', n: 5, col: '#e9e6dd' })),
      );
      h.box(0, 7.5, 0.03, L, 0.12, 0.1, '#cbc4b4');
      h.box(0, top, 0.02, L, 0.16, 0.2, '#cbc4b4');
      if (front)
        for (const [x, y] of [
          [-8.2, 4.3],
          [-3.1, 4.4],
          [2.2, 4.3],
          [6.8, 7.7],
        ])
          h.ac(x, y);
      if (front) h.awning(5.4, 3.2, 4.2, 1.5, '#5f7f8a');
      h.pipe(L / 2 - 0.3, 0.1, top);
    }
  },
};
// the open square in front of the theatre: palms and small trees in beds, as the aerial photo of 2026 shows them
export function noga(w) {
  w.trees = w.trees.filter((t) => !(t[0] > 1455 && t[0] < 1600 && t[1] > -4780 && t[1] < -4400));
  for (const [x, z, k, r, h] of [
    [146.1, -473.6, 2, 20, 105],
    [145.2, -458.6, 2, 19, 98],
    [150, -479, 4, 11, 34],
    [149.8, -465.5, 4, 12, 36],
    [148.4, -454.2, 4, 12, 34],
  ])
    w.trees.push([(x * 10) | 0, (z * 10) | 0, k, r, 0x7c8a70, h]);
}
// the names on the wall: plain dark letters, not the theatre's drawn logo
export function names(scene) {
  const a = [163.9, -434.8],
    b = [162.7, -457.4],
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dx, dz),
    nx = dz / l,
    nz = -dx / l,
    ry = Math.atan2(nx, nz),
    put = (t, w, h, x, y, z = 0.09) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        std({ map: t, transparent: true, alphaTest: 0.35, roughness: 0.6 }),
      );
      m.position.set((a[0] + b[0]) / 2 + nx * z + nz * x, y, (a[1] + b[1]) / 2 + nz * z - nx * x);
      m.rotation.y = ry;
      scene.add(m);
    };
  put(
    canvasTex(768, 288, (g) => {
      g.fillStyle = '#23303c';
      g.fillRect(8, 6, 752, 58);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.direction = 'rtl';
      g.fillStyle = '#e9e7e0';
      g.font = '700 48px Rubik,Arial,sans-serif';
      g.fillText('ת י א ט ר ו ן', 384, 37);
      g.fillStyle = '#23303c';
      g.font = '900 250px Rubik,Arial,sans-serif';
      g.fillText('גשר', 384, 186, 740);
    }),
    4.94,
    1.85,
    X(633),
    Y(350),
  );
  put(
    canvasTex(256, 128, (g) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#b9793f';
      g.font = '800 104px Rubik,Arial,sans-serif';
      g.fillText('נגה', 128, 68);
    }),
    1.34,
    0.67,
    X(1150),
    Y(262),
    0.05,
  );
  put(
    canvasTex(256, 80, (g) => {
      g.fillStyle = '#33383c';
      g.fillRect(4, 4, 248, 72);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#eceae4';
      g.font = '700 54px Rubik,Arial,sans-serif';
      g.fillText('קופה', 128, 42);
    }),
    0.85,
    0.27,
    X(995),
    Y(712),
    0.05,
  );
}
