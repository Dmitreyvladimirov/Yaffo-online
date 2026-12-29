// Shop signs and house numbers. Names and kinds of business come from the municipal registers, the look of the boards is ours.
import * as THREE from 'three';
import { std, canvasTex } from './env.js';
import { ARABIC, BOARD } from './names.js';
const AR = /[\u0600-\u06ff]/,
  KUFI = '"Noto Kufi Arabic","Geeza Pro","Segoe UI",Tahoma,Arial,sans-serif';

// board and lettering by kind: food, general, fashion, workshop, groceries, art, hair and beauty, office, -, closed
const LOOK = [
  [
    ['#8c1f1f', '#fff3dc'],
    ['#20301f', '#f3e6c0'],
    ['#f4ecdc', '#7a2318'],
    ['#1b1b1d', '#ffd27a'],
  ],
  [
    ['#f2f2ef', '#1d3f8a'],
    ['#1d3f8a', '#ffffff'],
    ['#d9261c', '#ffffff'],
  ],
  [
    ['#17171a', '#f4f1ea'],
    ['#f5f2ec', '#26242a'],
  ],
  [
    ['#f0efe9', '#22334f'],
    ['#f2c21a', '#1c1c1c'],
    ['#28465e', '#ffffff'],
  ],
  [
    ['#c9201a', '#ffffff'],
    ['#1e6b38', '#ffffff'],
    ['#ffd51f', '#b3170f'],
    ['#f7f6f2', '#1e6b38'],
  ],
  [
    ['#f6f4ef', '#2b2a2e'],
    ['#2b2a2e', '#f6f4ef'],
  ],
  [
    ['#f7eef0', '#8a2350'],
    ['#1c1b1f', '#f0d9b0'],
  ],
  [
    ['#f4f5f7', '#1f4e8c'],
    ['#1f4e8c', '#ffffff'],
  ],
];
export function signs(scene, w, low) {
  const list = w.signs.filter((s) => s[5]),
    CW = low ? 170 : 340,
    CH = low ? 28 : 56,
    W = low ? 1024 : 2048,
    H = low ? 2048 : 4096,
    NX = (W / CW) | 0,
    NY = (H / CH) | 0,
    per = NX * NY,
    key = new Map();
  for (const s of list) {
    const k = s[5] + '|' + s[3] + '|' + s[4];
    if (!key.has(k)) key.set(k, { n: key.size, s });
    s.k = key.get(k).n;
  }
  const all = [...key.values()];
  for (let a = 0; a * per < all.length; a++) {
    const tex = canvasTex(W, H, (g) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const { n, s } of all.slice(a * per, (a + 1) * per)) {
        const i = n - a * per,
          x = (i % NX) * CW,
          y = ((i / NX) | 0) * CH,
          L = LOOK[s[4]] || LOOK[1],
          [bg, fg] = BOARD[s[5]] || L[(n * 7 + s[5].length) % L.length],
          ar = ARABIC[s[5]] || (AR.test(s[5]) ? s[5] : ''),
          he = ar === s[5] ? '' : s[5],
          asp = s[3] / 10 / 0.62,
          sx = CW / (CH * asp);
        g.save();
        g.beginPath();
        g.rect(x, y, CW, CH);
        g.clip();
        g.fillStyle = bg;
        g.fillRect(x, y, CW, CH);
        g.fillStyle = 'rgba(0,0,0,.16)';
        g.fillRect(x, y + CH * 0.94, CW, CH);
        g.translate(x + CW / 2, y + CH * 0.53);
        g.scale(sx, 1);
        g.fillStyle = fg;
        g.direction = he && !/[\u0590-\u05ff]/.test(he) ? 'ltr' : 'rtl';
        const ink = (t, x, z, w, f) => {
            g.font = f(z);
            const k = g.measureText(t).width / w;
            if (k > 1.25) g.font = f((z / k) * 1.25);
            g.fillText(t, x, 0, w);
          },
          H1 = (z) => `${n % 3 ? 700 : 600} ${z}px ${n % 2 ? 'Rubik,' : ''}"Secular One",Arial,sans-serif`,
          A1 = (z) => `700 ${z}px ${KUFI}`,
          W1 = CH * asp;
        if (!ar) {
          g.font = H1(CH * 0.66);
          g.fillText(he, 0, 0, W1 * 0.92);
        } else if (!he) ink(ar, 0, CH * 0.56, W1 * 0.92, A1);
        else {
          ink(he, W1 * 0.25, CH * 0.58, W1 * 0.45, H1);
          ink(ar, -W1 * 0.25, CH * 0.5, W1 * 0.45, A1);
        }
        /* Hebrew to the right, Arabic to the left of it */ g.restore();
      }
    });
    const P = [],
      N = [],
      T = [],
      C = [],
      I = [],
      q = (a, b, c, d, n, uv, k) => {
        const o = P.length / 3;
        for (const p of [a, b, c, d]) P.push(...p);
        for (let i = 0; i < 4; i++) {
          N.push(...n);
          C.push(k, k, k);
        }
        T.push(...uv);
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
    for (const s of list) {
      if ((s.k / per) | (0 !== a) && ((s.k / per) | 0) !== a) continue;
      const i = s.k - a * per,
        u = ((i % NX) * CW) / W,
        v = 1 - (((i / NX) | 0) * CH) / H,
        du = CW / W,
        dv = CH / H,
        nx = Math.sin(s[2]),
        nz = Math.cos(s[2]),
        tx = nz,
        tz = -nx,
        h = s[3] / 20,
        X = s[0] / 10,
        Z = s[1] / 10,
        p = (a, y, d) => [X + tx * a + nx * d, y, Z + tz * a + nz * d],
        y0 = 2.93,
        y1 = 3.55,
        D = 0.24,
        e = [u + 0.001, v - dv * 0.97];
      q(
        p(-h, y0, D),
        p(h, y0, D),
        p(h, y1, D),
        p(-h, y1, D),
        [nx, 0, nz],
        [u, v - dv, u + du, v - dv, u + du, v, u, v],
        1,
      );
      q(p(-h, y1, D), p(h, y1, D), p(h, y1, 0), p(-h, y1, 0), [0, 1, 0], [...e, ...e, ...e, ...e], 0.8);
      q(p(-h, y0, 0), p(h, y0, 0), p(h, y0, D), p(-h, y0, D), [0, -1, 0], [...e, ...e, ...e, ...e], 0.4);
      q(p(-h, y0, 0), p(-h, y0, D), p(-h, y1, D), p(-h, y1, 0), [-tx, 0, -tz], [...e, ...e, ...e, ...e], 0.7);
      q(p(h, y0, D), p(h, y0, 0), p(h, y1, 0), p(h, y1, D), [tx, 0, tz], [...e, ...e, ...e, ...e], 0.7);
    }
    mesh(
      scene,
      P,
      N,
      T,
      C,
      I,
      std(
        { map: tex, vertexColors: true, roughness: 0.45 },
        {
          key: 'sign3',
          vPos: '{ float aw=sin(uTime*1.7+position.x*.9+position.z*1.1), bw=sin(uTime*2.3+position.x*1.6-position.z*1.3); transformed.y+=aw*.055; transformed+=normal*(.05+.05*bw); }',
          emissive:
            'totalEmissiveRadiance+=diffuseColor.rgb*(.04+uNight*.95*smoothstep(.02,.4,lampAt((cameraPosition+vFogW).xz)));',
        },
      ),
      true,
    );
  }
  // house numbers
  const nums = [...new Set(w.nums.map((n) => n[3]))],
    NC = 20,
    S = low ? 36 : 64,
    tex = canvasTex(NC * S, Math.ceil(nums.length / NC) * S, (g) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      nums.forEach((n, i) => {
        const x = (i % NC) * S,
          y = ((i / NC) | 0) * S;
        g.fillStyle = '#f3f1ea';
        g.fillRect(x, y, S, S);
        g.strokeStyle = '#1d3f7a';
        g.lineWidth = S * 0.07;
        g.strokeRect(x + S * 0.07, y + S * 0.07, S * 0.86, S * 0.86);
        g.fillStyle = '#1b2f5c';
        g.font = `700 ${S * 0.52}px Rubik,Arial,sans-serif`;
        g.fillText(n, x + S / 2, y + S * 0.54, S * 0.74);
      });
    });
  const P = [],
    N = [],
    T = [],
    C = [],
    I = [],
    NR = Math.ceil(nums.length / NC),
    ix = new Map(nums.map((n, i) => [n, i]));
  for (const [x, z, a, n] of w.nums) {
    const i = ix.get(n),
      u = (i % NC) / NC,
      v = 1 - ((i / NC) | 0) / NR,
      nx = Math.sin(a),
      nz = Math.cos(a),
      o = P.length / 3;
    for (const [s, y] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      P.push(x / 10 + nz * s * 0.15 + nx * 0.05, 2.2 + y * 0.3, z / 10 - nx * s * 0.15 + nz * 0.05);
      N.push(nx, 0, nz);
      C.push(1, 1, 1);
      T.push(u + (s > 0 ? 1 / NC : 0), v - (y ? 0 : 1 / NR));
    }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  mesh(scene, P, N, T, C, I, std({ map: tex, vertexColors: true, roughness: 0.4 }), false);
}
function mesh(scene, P, N, T, C, I, m, cast) {
  const g = new THREE.BufferGeometry(),
    f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  f('position', P, 3);
  f('normal', N, 3);
  f('uv', T, 2);
  f('color', C, 3);
  g.setIndex(I);
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = true;
  scene.add(o);
  return o;
}
