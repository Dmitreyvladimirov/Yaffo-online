// The long stone house on the east side of Jerusalem Boulevard, opposite the kiosk (5848): a walk under round arches, paired windows
// and loggias above, a corner turret with a round window. After street photographs of 2018 (KartaView) and 2023 (Mapillary), both CC BY-SA 4.0.
import * as THREE from 'three';
const S = '#d2c6ab',
  S2 = '#dfd4ba',
  FR = '#4d4a44',
  IRON = '#3a3936',
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
const row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i)),
  arch = (x, y, w, h, d, k = 0.5) => ({ x, y, w, h, arch: w * k, d });
// the lower half of a round window: stone in the two corners that the arch leaves open
const round = (h, x, y, r) => {
  for (const s of [-1, 1]) {
    const q = new THREE.Shape();
    q.moveTo(s * r, 0);
    q.lineTo(s * r, -r);
    q.lineTo(0, -r);
    for (let i = 1; i <= 10; i++) {
      const a = ((i / 10) * Math.PI) / 2;
      q.lineTo(s * Math.sin(a) * r, -Math.cos(a) * r);
    }
    h.stone = 1;
    h.put(new THREE.ShapeGeometry(q).translate(x, y, 0.002), S);
    h.stone = 0;
  }
};
export const NOGA = { 5848: { style: 4.8, color: S, bare: 1 }, 5441: { style: 4.8, color: '#d9d2c0', bare: 1 } };
export const NOGA_PLANS = {
  // the higher block behind it: plain rendered walls over a stone base, windows with rolled blinds, balconies one above the other
  5441(h, top) {
    const C = '#d9d2c0',
      n = h.P.length,
      H = 3.15,
      F = Math.floor((top - 4.2) / H);
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (L < 4) {
        h.wall(0, top, C);
        continue;
      }
      const N = Math.max(1, Math.round(L / 3.3)),
        o = row(L, N, (x) => x),
        bal = (j) => (j + i) % 5 === 1 || (j + i) % 5 === 2;
      h.stone = 1;
      const g = o.map((x, j) => ({
        x,
        y: 0.15,
        w: L / N - 0.9,
        h: 2.9,
        d: 0.4,
        k: ['S', 'r', 'S'][j % 3],
        col: '#6d706e',
      }));
      h.wall(0, 3.9, S, g);
      h.stone = 0;
      g.forEach((q) => h.fill(q));
      h.box(0, 3.95, 0.06, L, 0.16, 0.22, S2);
      const w = [];
      for (let f = 0; f < F; f++)
        o.forEach((x, j) =>
          w.push(
            bal(j)
              ? { x, y: 4.2 + f * H + 0.05, w: 2.1, h: 2.25, d: 0.3, k: 'g', n: 3, col: '#e3e1d8' }
              : {
                  x,
                  y: 4.2 + f * H + 0.95,
                  w: j % 3 ? 1.45 : 0.8,
                  h: 1.3,
                  d: 0.22,
                  k: ['g', 'h', 'g', 'w', 'h'][Math.floor(hash(j * 3 + f * 7 + i) * 5)],
                  col: '#e3e1d8',
                },
          ),
        );
      h.face(3.9, top, C, w);
      for (let f = 0; f < F; f++)
        o.forEach((x, j) => {
          const y = 4.2 + f * H;
          if (bal(j)) {
            h.box(x, y - 0.06, 0.6, L / N, 0.16, 1.2, '#cfc8b6');
            if ((j + i) % 5 === 1) h.box(x, y + 0.5, 1.17, L / N, 0.95, 0.1, C);
            else h.rail(x, y, L / N - 0.06, 1.17, IRON, true);
            if (hash(j + f * 5) > 0.7) h.pots(x, y + 1.02, 1.1, 2);
          } else if (hash(j * 5 + f + i) > 0.72) h.ac(x + 1.1, y + 0.75);
        });
      h.pipe(L / 2 - 0.3, 0.1, top, '#b9b3a4');
    }
    h.band(0, n, top - 0.1, top + 0.06, -0.1, 0.08, '#cfc8b6');
  },
  5848(h, top) {
    const n = h.P.length,
      B1 = 4.6,
      F2 = 8,
      F3 = 10.9,
      stone = (y0, y1, o) => {
        h.stone = 1;
        h.wall(y0, y1, S, o);
        h.stone = 0;
        for (const q of o) if (q.k) h.fill(q);
      };
    const lintel = (q) => {
      h.box(q.x, q.y - 0.07, 0.05, q.w + 0.26, 0.13, 0.14, S2);
    };
    for (let i = 0; i < n; i++) {
      const L = h.on(i);
      if (i === 7 || i === 1) {
        // the arcade: one arch for each bay, deep piers, shop fronts at the back of the walk
        const N = Math.round(L / 3.45),
          D = 2.3,
          w = L / N - 0.95,
          F = h.F,
          o = row(L, N, (x) => arch(x, 0.02, w, 3.75, 0.75));
        stone(0, B1, o);
        const back = F.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -D));
        h.F = back;
        h.face(
          0,
          4.1,
          '#b9aa8a',
          row(L, N, (x, j) => ({
            x,
            y: 0.14,
            w: w - 0.1,
            h: 2.9,
            k: ['S', 'S', 'r', 'S', 'g'][(j * 3 + i) % 5],
            col: '#3a3d3e',
            d: 0.12,
          })),
        );
        h.F = F;
        h.box(0, 4.06, -D / 2, L, 0.08, D, '#c9bfa8');
        h.box(0, 0.07, -D / 2 - 0.3, L, 0.14, D - 0.6, '#77756f');
        for (const s of i === 7 ? [1] : [-1, 1])
          h.put(
            new THREE.PlaneGeometry(D, 4.1).rotateY((-s * Math.PI) / 2).translate((s * L) / 2 - s * 0.02, 2.05, -D / 2),
            S,
          );
        for (const x of row(L, Math.ceil(N / 2), (x) => x)) h.box(x, 3.98, -1.2, 0.5, 0.08, 0.22, '#efe6cf');
        h.box(0, B1 + 0.02, 0.07, L + 0.1, 0.2, 0.3, S2);
        // first floor: a pair of tall narrow windows in each bay; second floor: pairs and open loggias by turns
        const pair = (x, y, H) =>
            [-0.62, 0.62].map((s, k) => ({
              x: x + s,
              y,
              w: 0.86,
              h: H,
              d: 0.3,
              k: ['g', 'g', 'h', 'g', 'w'][Math.floor(hash(x * 3.1 + k + y) * 5)],
              n: 2,
              col: FR,
            })),
          log = (j, f) => (j * 5 + f * 3 + i) % 4 === 1;
        const f1 = row(L, N, (x, j) => pair(x, 5.5, 1.95)).flat(),
          f2 = row(L, N, (x, j) =>
            log(j, 1) ? [{ x, y: F2 + 0.1, w: 2.3, h: 2.35, d: 1.05, k: 'g', n: 3, col: FR }] : pair(x, F2 + 0.75, 1.7),
          ).flat();
        stone(B1, F2, f1);
        stone(F2, F3, f2);
        [...f1, ...f2].forEach((q) => q.w < 1 && lintel(q));
        h.box(0, F2 - 0.02, 0.03, L, 0.12, 0.1, S2);
        row(L, N, (x, j) => {
          if (log(j, 1)) {
            h.rail(x, F2 + 0.12, 2.2, 0.06, IRON, true);
            if (hash(j) > 0.4) h.pots(x, F2 + 1.05, 0.12, 2);
          } else if ((j + i) % 3 === 0) h.ac(x, 5.05);
        });
        // the attic: blocks of wall and roof terraces between them, brown beams over the terraces
        row(L, N, (x, j) => {
          const W = L / N + 0.02,
            up = j % 4 === 0 || j % 4 === 3,
            y1 = up ? top : F3 + 0.95,
            q = up ? pair(x, F3 + 0.7, 1.35) : [];
          h.stone = 1;
          const G = h.F;
          h.F = G.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0));
          h.wall(
            F3,
            y1,
            S,
            q.map((k) => ({ ...k, x: k.x - x })),
            W,
          );
          h.stone = 0;
          for (const k of q) h.fill({ ...k, x: k.x - x });
          h.box(0, y1 + 0.04, -0.12, W, 0.1, 0.42, S2);
          if (!up) {
            for (let k = 0; k < 6; k++)
              h.box(-W / 2 + ((k + 0.5) * W) / 6, top - 0.15, -0.8, 0.09, 0.14, 2.1, '#5d4636');
            h.box(0, top - 0.28, 0.12, W, 0.14, 0.1, '#5d4636');
            for (const s of [-1, 1])
              h.put(
                new THREE.PlaneGeometry(1.8, top - y1)
                  .rotateY((s * Math.PI) / 2)
                  .translate((s * W) / 2, (top + y1) / 2, -0.9),
                S,
              );
          }
          h.F = G;
        });
        if (i === 7) {
          h.box(L / 2 - 0.5, 3.2, 0.03, 0.42, 0.26, 0.03, '#1d4f8f');
        }
        h.pipe(-L / 2 + 0.12, 0.1, top, '#a99b7d');
        for (let j = 0; j <= N; j++) {
          const p = new THREE.Vector3(-L / 2 + (j * L) / N, 0, -0.35).applyMatrix4(h.F);
          h.G.circle(p.x, p.z, 0.5);
        }
      } else if (i === 8) {
        const q = [
          arch(0, 0.02, 1.95, 3.55, 0.5),
          { x: 0, y: 5.2, w: 0.42, h: 2.3, d: 0.25, k: 'g', n: 1, col: FR },
          { x: 0, y: 9, w: 0.42, h: 1.6, d: 0.25, k: 'g', n: 1, col: FR },
        ];
        stone(0, top, q);
        h.box(0, B1 + 0.02, 0.07, L + 0.3, 0.2, 0.3, S2);
        h.box(0, 2.95, -0.42, 1.3, 0.42, 0.05, '#15100f');
        h.box(0, 2.95, -0.39, 0.95, 0.16, 0.01, '#c4352b');
        h.box(0, 0.07, -1.2, 2.2, 0.14, 2.2, '#77756f');
      } else if (i === 11 || i === 12) {
        const sh = { x: 0, y: 0.14, w: L - 1.5, h: 3.6, d: 0.3, k: 'S', col: '#16181a' },
          w1 = arch(i === 11 ? 0.9 : -0.6, 5, 1.5, 2.45, 0.3),
          rd = i === 11 ? -1.35 : 1.4;
        stone(0, top, [
          sh,
          { ...w1, k: 'g', col: FR },
          { x: 0, y: 8.55, w: 1.9, h: 1.9, arch: 0.95, d: 0.35, k: 'g', col: FR },
          { x: rd, y: 5.7, w: 0.6, h: 1.1, arch: 0.3, d: 0.25, k: 'g', n: 1, col: FR },
        ]);
        h.box(0, 3.3, 0.1, L - 1.4, 0.66, 0.12, '#17191b');
        h.box(0, 3.06, 0.17, L - 1.4, 0.07, 0.02, '#b5402e');
        h.box(0, B1 + 0.02, 0.07, L + 0.1, 0.2, 0.3, S2);
        round(h, 0, 9.5, 0.95);
        h.put(new THREE.TorusGeometry(1.02, 0.09, 6, 30).translate(0, 9.5, 0.03), S2);
        h.rail(w1.x, 5.05, 1.5, 0.1, IRON, true);
        if (i === 11) {
          h.box(-1.7, 1.6, -0.15, 0.02, 2.2, 0.02, '#e5e2d8');
        }
      } else if (L > 7) {
        const N = Math.round(L / 3.3);
        stone(
          0,
          top,
          row(L, N, (x, j) => [
            { x, y: 0.3, w: 1.6, h: 2.5, k: j % 3 ? 'r' : 'g', col: j % 3 ? '#8d8f8c' : FR },
            { x, y: 5.4, w: 1.2, h: 1.6, k: 'g', col: FR },
            { x, y: 8.6, w: 1.2, h: 1.6, k: j % 2 ? 'h' : 'g', col: FR },
          ]).flat(),
        );
        h.box(0, B1, 0.05, L, 0.18, 0.2, S2);
      } else {
        h.stone = 1;
        h.wall(0, top, S);
        h.stone = 0;
        h.box(0, B1 + 0.02, 0.06, L + 0.1, 0.2, 0.24, S2);
      }
    }
    h.band(8, 13, top - 0.1, top + 0.1, -0.15, 0.16, S2);
    h.band(0, 7, top - 0.02, top + 0.05, -0.1, 0.03, S2);
  },
};
