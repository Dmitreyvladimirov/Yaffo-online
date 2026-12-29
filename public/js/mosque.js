// The south side of the Mahmoudiya Mosque and the Sabil Suleiman (Abu Nabbut's fountain), after photographs of 2013-2022 from Wikimedia
// Commons; the pictures are reference only. Outlines and house heights come from the city, the domes and the minaret stand where the
// aerial photo of 2026 shows them, their heights are estimated from the pictures. The lettering is real: a mask traced from
// "ISR-2013-Jaffa-Sabil Suleiman.jpg" by Godot13, CC BY-SA 4.0 (img/sabil-letters.webp, build/sabilletters.py). Shared by both looks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex } from './env.js';
import { KERB } from './city.js';
import { stone } from './stone.js';

const V2 = (a, b) => new THREE.Vector2(a, b),
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  },
  row = (L, n, f) => Array.from({ length: n }, (_, i) => f(-L / 2 + ((i + 0.5) * L) / n, i));
export const MOSQUE = { 4256: '#c9b089', 6418: '#c3ab86', 6559: '#dccbae' };
export const MOSQUE_H = { 4256: 60, 6418: 45, 6559: 50 };
// the house behind the fountain steps back by the depth of the niche
export const MOSQUE_R = {
  6559: [
    -2398, -3139, -2334, -3117, -2329, -3132, -2304, -3123, -2286, -3121, -2301, -3071, -2343, -3081, -2344, -3078,
    -2360, -3086, -2362, -3090, -2371, -3112, -2414, -3125,
  ],
};
// wall of the fountain: from the shops (west) to the round pillar (east)
const A = [-246.35, -312.05],
  Z = [-236.35, -309.35],
  LEN = Math.hypot(Z[0] - A[0], Z[1] - A[1]),
  MID = 5.15,
  U = 0.0083; // metres in one unit of the drawing
const dir = [(Z[0] - A[0]) / LEN, (Z[1] - A[1]) / LEN],
  C = [A[0] + dir[0] * MID, A[1] + dir[1] * MID],
  RY = Math.atan2(-dir[1], dir[0]);
export const SABIL = {
  x: C[0],
  z: C[1],
  ry: RY,
  stand: [C[0] - dir[1] * 3.1, C[1] + dir[0] * 3.1],
  basin: [C[0] - dir[1] * 0.1, 0.43, C[1] + dir[0] * 0.1],
};

// low shops under cloth awnings, west of the fountain; the mosque's long stone wall; the plastered shop on the corner
export const MOSQUES = {
  4256(h, top) {
    for (let i = 0; i < h.P.length; i++) {
      const L = h.on(i);
      h.stone = 1;
      if (i !== 5) {
        h.wall(0, top, '#cbb694');
        h.stone = 0;
        continue;
      }
      const O = [-10.4, -5.6, -0.4, 4.6, 9.2].map((x, j) => ({
          x,
          y: j % 2 ? 2.1 : 2.5,
          w: 0.8,
          h: j % 2 ? 1.5 : 1.1,
          k: 'g',
          col: '#4a4438',
          d: 0.4,
          n: 2,
        })),
        D = { x: 11.4, y: 0.1, w: 1.3, h: 2.5, arch: 0.4, k: 'd', col: '#3f6a55', d: 0.5 };
      h.wall(0, top, '#cdb48c', [...O, D]);
      for (const s of [-12.2, -7.9, -3.1, 2.1, 6.9]) h.box(s, 1.5, 0.1, 0.55, 3, 0.3, '#c4aa82');
      h.box(0, top - 0.12, 0.05, L, 0.24, 0.3, '#d3bd98');
      h.stone = 0;
      for (const q of [...O, D]) h.fill(q);
      for (const q of O)
        for (let k = 0; k < 5; k++) h.box(q.x - 0.32 + k * 0.16, q.y + q.h / 2, -0.08, 0.022, q.h, 0.022, '#34322e');
      for (let c = 0; c < 3; c++)
        h.line(
          [
            [-L / 2, 4.6 - c * 0.09, 0.06],
            [-3, 4.35 - c * 0.1, 0.09],
            [4, 4.45 - c * 0.07, 0.09],
            [L / 2, 4.7 - c * 0.1, 0.06],
          ],
          0.013,
          '#26231f',
        );
      h.pipe(L / 2 - 0.3, 0.1, top - 0.3, '#a79c86');
    }
  },
  6418(h, top) {
    for (let i = 1; i < h.P.length; i++) {
      const L = h.on(i);
      h.wall(0, top, '#c6b28f');
      void L;
    }
    const L = h.on(0),
      n = 4,
      w = L / n,
      O = row(L, n, (x, j) => ({
        x,
        y: 0.1,
        w: w - 0.5,
        h: 2.85,
        k: j === 3 ? 'r' : 'x',
        col: j === 3 ? '#23493f' : '#1d1814',
        d: j === 3 ? 0.3 : 1.9,
        keep: 1,
        j,
      }));
    h.stone = 1;
    h.wall(0, top, '#c4ab84', O);
    h.stone = 0;
    for (const q of O) h.fill(q);
    const HU = [
      '#a8342e',
      '#d8a52c',
      '#33658f',
      '#417a48',
      '#c8662f',
      '#b0567e',
      '#e9e4d6',
      '#57477c',
      '#2f8480',
      '#7fb0b8',
    ];
    for (const q of O) {
      const j = q.j,
        W = q.w;
      h.awning(
        q.x,
        3.5 - (j === 3 ? 0.1 : 0),
        w - 0.04,
        2.1,
        ['#2c4a86', '#27437c', '#d9cdb0', '#8c3a2c'][j],
        j === 2 ? '#a89a74' : undefined,
      );
      for (const s of [-1, 1]) h.box(q.x + s * (w / 2 - 0.1), 1.35, 1.95, 0.05, 2.7, 0.05, '#6d6b66');
      if (j === 3) continue;
      h.pane(q.x, 0.9, W, 2, -1.8, 1);
      for (let k = 0; k < 13; k++) {
        const a = hash(k * 3 + j * 17),
          H = 0.75 + 0.4 * hash(k + j);
        h.put(
          new THREE.BoxGeometry(0.24, H, 0.035)
            .rotateY((a - 0.5) * 0.5)
            .translate(q.x - W / 2 + ((k + 0.5) * W) / 13, 2.62 - H / 2, 0.25 + 0.5 * (k % 3)),
          HU[Math.floor(a * 10)],
        );
      }
      h.box(q.x, 2.66, 0.5, W, 0.03, 0.03, '#8b8984');
      for (const s of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const y = 0.6 + k * 0.55;
          h.box(q.x + s * (W / 2 - 0.2), y, -0.9, 0.36, 0.04, 1.4, '#6b4c33');
          for (let m = 0; m < 5; m++) {
            const a = hash(k * 7 + m * 3 + s + j);
            h.box(
              q.x + s * (W / 2 - 0.2),
              y + 0.13,
              -1.45 + m * 0.27,
              0.26,
              0.2 + a * 0.1,
              0.22,
              HU[Math.floor(a * 10)],
            );
          }
        }
      h.box(q.x, 0.62, 0.75, W * 0.8, 0.06, 0.85, '#8a6a45');
      for (const s of [-1, 1]) h.box(q.x + s * W * 0.36, 0.33, 0.75, 0.06, 0.56, 0.7, '#6d5236', 1);
      for (let k = 0; k < 16; k++) {
        const a = hash(k * 5 + j * 29),
          b = hash(k * 11 + j);
        h.put(
          new THREE.BoxGeometry(0.24 + a * 0.12, 0.05 + b * 0.12, 0.2)
            .rotateY(a)
            .translate(q.x - W * 0.36 + (k % 8) * W * 0.1, 0.7 + b * 0.05, 0.55 + (k >> 3) * 0.38),
          HU[Math.floor(b * 10)],
        );
      }
    }
    h.box(0, top - 0.35, 0.05, L, 0.5, 0.08, '#8f8b84');
    for (const x of [-3.4, 1.8]) h.ac(x, top - 0.75);
    for (let c = 0; c < 4; c++)
      h.line(
        [
          [-L / 2, 4 - c * 0.07, 0.07],
          [0, 3.8 - c * 0.09, 0.1],
          [L / 2, 4 - c * 0.06, 0.07],
        ],
        0.013,
        '#26231f',
      );
  },
  6559(h, top) {
    for (const i of [0, 1, 2, 3, 4, 8, 9, 10, 11]) {
      h.on(i);
      h.wall(0, i === 11 || i === 10 ? top - 0.4 : top, '#d6c6a8');
    }
    const L = h.run(h.P[5], [-236.05, -308.65]),
      O = [{ x: -0.1, y: 0.1, w: 4.2, h: 2.85, k: 'r', col: '#26282b', d: 0.3, keep: 1 }];
    h.face(0, top, '#e6d6ba', O);
    h.box(-0.1, 3.05, 0.14, 4.5, 0.34, 0.3, '#1f2123');
    h.box(0, top, -0.1, L, 0.14, 0.34, '#d8c8a8');
    // big patches where the plaster has gone
    for (const [x, y, a, b] of [
      [-2.7, 0.7, 0.5, 1.1],
      [2.5, 3.5, 0.8, 0.6],
      [-1.4, 4.1, 1.2, 0.4],
    ])
      h.put(new THREE.CircleGeometry(0.5, 9).scale(a * 1.4, b * 1.4, 1).translate(x, y, 0.012), '#cdb691');
    h.ac(1.7, top + 0.35);
    h.ac(-1.2, top + 0.35);
    for (const x of [2.72, -2.72]) h.pipe(x, 0.1, top - 0.2, '#3f6f66', 0.03);
    h.line(
      [
        [-L / 2, 4.2, 0.05],
        [0, 3.7, 0.1],
        [L / 2, 4.4, 0.06],
      ],
      0.014,
      '#26231f',
    );
  },
};

// before the city is built: kerbs, trees and shop boards as the aerial photo of 2026 has them (the city's older survey has the road 3 m further north)
export function court(w) {
  const swap = (from, to, pts) => {
    for (const p of w.side)
      for (const r of p)
        for (let i = 0; i + 1 < r.length; i += 2)
          if (r[i] === from[0] && r[i + 1] === from[1])
            for (let j = i; j + 1 < r.length && j < i + 40; j += 2)
              if (r[j] === to[0] && r[j + 1] === to[1]) {
                r.splice(i, j + 2 - i, ...pts.flat());
                return true;
              }
    return false;
  };
  const ok =
    swap(
      [-2889, -3212],
      [-2298, -3048],
      [
        [-2889, -3212],
        [-2872, -3194],
        [-2765, -3149],
        [-2580, -3114],
        [-2410, -3074],
        [-2320, -3049],
        [-2298, -3043],
      ],
    ) &&
    swap(
      [-2432, -3039],
      [-2569, -3077],
      [
        [-2320, -2990],
        [-2432, -3018],
        [-2569, -3052],
        [-2765, -3101],
        [-2890, -3133],
      ],
    );
  if (!ok) console.warn('mosque: kerb lines not found');
  for (const [x, z, h] of [
    [-274.4, -317.2, 52],
    [-269.4, -315.9, 40],
  ])
    w.trees.push([Math.round(x * 10), Math.round(z * 10), 3, 15, 6711149, h]);
  w.signs = w.signs.filter((s) => ![4256, 6418, 6559].includes(s[6]));
  for (const n of w.nums)
    if (n[3] === '3' && n[0] === -2384) {
      n[0] = -2358;
      n[1] = -3083;
      n[2] = -0.24;
    } else if (n[3] === '5' && n[0] === -2493) {
      n[0] = -2453;
      n[1] = -3118;
      n[2] = -0.27;
    }
  return ok;
}

const TEXT = [
  [229, 375, 306, 409, 0, 0, 308, 136],
  [421, 371, 528, 409, 312, 0, 428, 152],
  [635, 376, 720, 412, 0, 156, 340, 144],
  [230, 551, 313, 582, 344, 156, 332, 124],
  [635, 547, 722, 583, 0, 304, 348, 144],
  [451, 555, 492, 571, 352, 304, 164, 64],
  [440, 60, 484, 101, 520, 304, 176, 164],
]; // x0 y0 x1 y1 in the drawing, then the cell in the mask
const X = (p) => (p - 478) * U,
  Y = (p) => (740 - p) * U,
  SY = 505,
  RIN = 330,
  ROUT = 437,
  BACK = -0.82;

export class Mosque {
  constructor(scene, G, low) {
    this.scene = scene;
    const bag = new Map(),
      F = new THREE.Matrix4().makeRotationY(RY).setPosition(C[0], 0, C[1]),
      at = [C[0], C[1]];
    const kurkar = std(
        { color: '#cdb48a', roughness: 0.9, side: THREE.DoubleSide },
        stone('dressed', { at, key: 'sabil', course: 0.36, relief: 0.8, ledges: [Y(240)], contrast: 0.8 }),
      ),
      trim = std(
        { color: '#d9c49c', roughness: 0.88, side: THREE.DoubleSide },
        stone('dressed', { at, key: 'sabilt', size: 3.4, relief: 0.7, contrast: 0.7 }),
      ),
      rough = std(
        { color: '#c8b089', roughness: 0.92, side: THREE.DoubleSide },
        stone('rough', { at, key: 'sabilr', size: 2.4, relief: 0.8, contrast: 0.75 }),
      );
    const VEIN =
      'float mh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float mv(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z); }';
    // marble: soft clouds and thin slanting veins, worn and dusty near the ground
    const marble = std(
      { vertexColors: true, roughness: 0.42, side: THREE.DoubleSide },
      {
        key: 'marble',
        fHead: VEIN,
        color: `vec3 mp=cameraPosition+vFogW-vec3(${C[0].toFixed(1)},0.,${C[1].toFixed(1)}); float ma=mv(mp*3.1),mb=mv(vec3(mp.x*3.+mp.y*9.,mp.y*4.-mp.x*2.,mp.z*3.)+ma*3.); diffuseColor.rgb*=.86+.2*ma-.2*smoothstep(.62,.9,mb); diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.8,.7),smoothstep(1.2,.1,mp.y+ma*.5)*.6);`,
      },
    );
    const white = std({ color: '#e8e5de', roughness: 0.85 }),
      lead = std({ color: '#b9b7ae', roughness: 0.5, metalness: 0.4 }),
      dark = std({ color: '#23282e', roughness: 0.25 }),
      brass = std({ color: '#b08a3c', roughness: 0.35, metalness: 0.8 }),
      shaft = std(
        { color: '#b08760', roughness: 0.9 },
        stone('dressed', { at: [-282.4, -326], key: 'minaret', course: 0.34, contrast: 0.9 }),
      ),
      iron = std({ color: '#2f3230', roughness: 0.6 });
    const add = (g, m, M = F, solid = false) => {
      if (solid) G.part?.(g.clone(), M);
      g = g.index ? g.toNonIndexed() : g;
      g.deleteAttribute('uv');
      if (g.attributes.uv1) g.deleteAttribute('uv1');
      g.applyMatrix4(M);
      bag.has(m) || bag.set(m, []);
      bag.get(m).push(g);
    };
    const tint = (g, c) => {
      g = g.index ? g.toNonIndexed() : g;
      const n = g.attributes.position.count,
        o = new THREE.Color(c),
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([o.r, o.g, o.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    };
    const mar = (g, c) => add(tint(g, c), marble),
      box = (x, y, z, w, h, d, m, solid) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, F, solid);
    // slab given in units of the drawing: corners, how far it stands out of the back wall, colour
    const slab = (x0, y0, x1, y1, d, c, z = BACK) =>
      mar(
        new THREE.BoxGeometry((x1 - x0) * U, (y1 - y0) * U, d).translate(X((x0 + x1) / 2), Y((y0 + y1) / 2), z + d / 2),
        c,
      );
    // a moulding: profile [[outwards, forwards]...] drawn along a path in the plane of the wall
    const sweep = (path, prof, m, c) => {
      const n = path.length,
        N = path.map((p, i) => {
          const a = path[Math.max(0, i - 1)],
            b = path[Math.min(n - 1, i + 1)],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        }),
        v = [];
      const P = (i, k) => [path[i][0] + N[i][0] * prof[k][0], path[i][1] + N[i][1] * prof[k][0], prof[k][1]];
      for (let i = 0; i + 1 < n; i++)
        for (let k = 0; k + 1 < prof.length; k++) {
          const a = P(i, k),
            b = P(i + 1, k),
            e = P(i + 1, k + 1),
            f = P(i, k + 1);
          v.push(...a, ...f, ...b, ...b, ...f, ...e);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.computeVertexNormals();
      c ? mar(g, c) : add(g, m);
    };
    const arc = (cx, cy, r, n = 28) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const t = Math.PI * (1 - i / n);
          return [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
        }),
      S = low ? 20 : 40;

    // the wall: a wave that rises over the arch
    const x0 = -MID,
      x1 = LEN - MID,
      top = [
        [x0, Y(236)],
        [X(0) - 0.1, Y(238)],
        [X(30), Y(234)],
        [X(66), Y(222)],
        [X(104), Y(199)],
        [X(150), Y(154)],
        [X(200), Y(108)],
        [X(262), Y(70)],
        [X(330), Y(43)],
        [X(400), Y(30)],
        [X(470), Y(27)],
        [X(540), Y(33)],
        [X(610), Y(50)],
        [X(680), Y(78)],
        [X(742), Y(115)],
        [X(796), Y(162)],
        [X(844), Y(204)],
        [X(880), Y(224)],
        [X(916), Y(233)],
        [x1, Y(236)],
      ];
    const wave = new THREE.SplineCurve(top.map((q) => V2(...q))).getPoints(low ? 40 : 80).map((q) => [q.x, q.y]),
      R = ROUT * U,
      r = RIN * U,
      cy = Y(SY),
      door = { x: x0 + 0.72, w: 0.92, h: 1.62 },
      shop = { x: x1 - 0.86, w: 1.28, h: 2.45 };
    {
      const s = new THREE.Shape([
          V2(x0, 0),
          V2(x1, 0),
          ...wave
            .slice()
            .reverse()
            .map((q) => V2(...q)),
        ]),
        hole = (p) => s.holes.push(new THREE.Path(p.map((q) => V2(...q))));
      hole([[-R, 0.001], ...arc(0, cy, R, S), [R, 0.001]]);
      hole([
        [door.x - door.w / 2, 0.002],
        ...arc(door.x, door.h - door.w / 2, door.w / 2, 10),
        [door.x + door.w / 2, 0.002],
      ]);
      hole([
        [shop.x - shop.w / 2, 0.002],
        [shop.x - shop.w / 2, shop.h],
        [shop.x + shop.w / 2, shop.h],
        [shop.x + shop.w / 2, 0.002],
      ]);
      add(
        new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.3),
        kurkar,
      );
      const back = new THREE.Shape([
        V2(x0, 0),
        V2(x1, 0),
        ...wave
          .slice()
          .reverse()
          .map((q) => V2(...q)),
      ]);
      add(new THREE.ShapeGeometry(back).rotateY(Math.PI).scale(-1, 1, 1).translate(0, 0, -1.12), rough);
    }
    sweep(
      wave,
      [
        [-0.34, 0],
        [-0.34, 0.05],
        [-0.25, 0.07],
        [-0.2, 0.13],
        [-0.12, 0.15],
        [-0.1, 0.22],
        [-0.02, 0.25],
        [0, 0.25],
        [0.02, -1.12],
      ],
      trim,
    );
    box(shop.x, shop.h / 2, -0.22, shop.w, shop.h, 0.06, dark);
    for (let i = 1; i < 19; i++) box(shop.x, i * 0.13, -0.18, shop.w, 0.02, 0.03, iron);
    box(shop.x, shop.h + 0.08, -0.02, shop.w + 0.16, 0.26, 0.22, iron);
    box(door.x, 0.75, -0.26, door.w, 1.7, 0.06, std({ color: '#6b3a26', roughness: 0.8 }));
    for (let i = -2; i < 3; i++) box(door.x + i * 0.18, 0.75, -0.22, 0.012, 1.6, 0.02, dark);
    sweep(
      arc(door.x, door.h - door.w / 2, door.w / 2, 12),
      [
        [0, -0.2],
        [0, 0.03],
        [0.2, 0.03],
        [0.2, 0],
      ],
      trim,
    );
    // the arch: mouldings on the face, then a deep splay down to the marble
    const jamb = [[-r, 0.02], [-r, cy * 0.5], ...arc(0, cy, r, S), [r, cy * 0.5], [r, 0.02]],
      k = R - r;
    sweep(
      jamb,
      [
        [k + 0.03, 0],
        [k + 0.03, 0.07],
        [k - 0.05, 0.1],
        [k - 0.1, 0.04],
        [k - 0.16, 0.04],
        [k - 0.18, -0.05],
        [k * 0.72, -0.08],
        [k * 0.7, -0.16],
        [k * 0.62, -0.17],
        [k * 0.3, -0.6],
        [k * 0.27, -0.68],
        [k * 0.18, -0.69],
        [k * 0.14, -0.76],
        [0, -0.78],
        [0, BACK - 0.02],
      ],
      trim,
    );
    for (const s of [-1, 1]) {
      const x = s * (R - 0.02);
      add(
        new THREE.CylinderGeometry(0.115, 0.13, 1.5, 18).translate(x, 0.29 + 0.75, 0.12),
        std({ color: '#b9b5ab', roughness: 0.45 }),
      );
      add(new THREE.CylinderGeometry(0.19, 0.12, 0.2, 18).translate(x, 1.87, 0.12), trim);
      box(x, 2, 0.1, 0.46, 0.09, 0.4, trim);
      box(x, 0.17, 0.12, 0.36, 0.34, 0.36, trim);
      for (let q = 0; q < 6; q++) {
        const a = (q * Math.PI) / 3;
        add(
          new THREE.SphereGeometry(0.045, 6, 5)
            .scale(1, 1.6, 1)
            .translate(x + Math.sin(a) * 0.14, 1.88, 0.12 + Math.cos(a) * 0.14),
          trim,
        );
      }
      box(s * (r + k * 0.45), cy - 0.16, -0.34, k * 0.7, 0.1, 0.36, trim);
      G.circle?.(...this.world(x, 0.12, F), 0.22);
    }

    // marble: the flat work is drawn, everything that stands out is built
    const K = low ? 1.46 : 2.926,
      DW = Math.round(700 * K),
      DH = Math.round(575 * K),
      tex = canvasTex(DW, DH, () => {}),
      g = tex.image.getContext('2d');
    let sd = 5;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.setTransform(K, 0, 0, K, -130 * K, -170 * K);
    const TONE = ['#aeaaa3', '#a19f9b', '#b8b3a8', '#989795', '#aca598', '#b0ada8'],
      RED = ['#86716a', '#7b665f', '#8e7a73', '#806c65'];
    const block = (x, y, w, h, c, ang = rnd() * 3, veins = 7) => {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
      g.translate(x + w / 2, y + h / 2);
      g.rotate(ang);
      const l = Math.hypot(w, h);
      for (let i = 0; i < veins; i++) {
        g.strokeStyle = `rgba(${rnd() < 0.6 ? '96,98,104' : '245,243,238'},${0.06 + rnd() * 0.16})`;
        g.lineWidth = 1 + rnd() * rnd() * 14;
        const v = (rnd() - 0.5) * l;
        g.beginPath();
        g.moveTo(-l, v);
        g.bezierCurveTo(-l / 3, v + (rnd() - 0.5) * 16, l / 3, v + (rnd() - 0.5) * 16, l, v + (rnd() - 0.5) * 20);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(70,62,52,.42)';
      g.lineWidth = 0.7;
      g.strokeRect(x, y, w, h);
    };
    const lay = (x0, y0, x1, y1, h, pal, w0, w1, veins) => {
      for (let y = y0; y < y1 - 1; y += h)
        for (let x = x0; x < x1 - 1;) {
          const w = Math.min(x1 - x, w0 + rnd() * (w1 - w0)),
            H = Math.min(h, y1 - y);
          block(x, y, w, H, pal[(rnd() * pal.length) | 0], undefined, veins);
          x += w;
        }
    };
    block(130, 170, 700, 575, '#a9a59d');
    lay(130, 170, 830, 292, 122, TONE, 34, 60, 8);
    lay(130, 292, 830, 320, 28, TONE, 90, 180, 8);
    lay(140, 328, 820, 456, 128, TONE, 60, 120, 8);
    lay(140, 464, 820, 705, 40, TONE, 50, 130, 8);
    lay(140, 703, 820, 745, 42, ['#c5b594', '#bba986'], 60, 110, 3);
    block(402, 205, 143, 86, '#76594f', 0.4, 5);
    for (const [a, b] of [
      [174, 355],
      [594, 779],
    ])
      lay(a, 355, b, 431, 25, ['#7f7e7a', '#74736f', '#8a8883', '#6b6a67'], 24, 48, 2);
    lay(403, 331, 543, 352, 21, ['#7f7e7a', '#8a8883'], 24, 40, 2);
    lay(403, 430, 543, 453, 23, ['#7f7e7a', '#74736f'], 24, 40, 2);
    for (const y of [351, 416]) block(403, y, 140, 14, '#866a61', 0, 4);
    const NI = [
      [270, 98, 583, 1],
      [472.5, 56, 0, 0],
      [682, 94, 583, 1],
    ];
    for (const [cx, w, , big] of NI) {
      const t = big ? 543 : 552;
      g.save();
      g.beginPath();
      g.rect(cx - w / 2, t - 20, w, 740 - t);
      g.clip();
      block(cx - w / 2, t - 20, w, 62, '#bab2a2', 0.1, 5);
      block(cx - w / 2, big ? 583 : 580, w, 122, big ? '#c4bba9' : '#a5a5a4', 1.2, big ? 3 : 9);
      if (big)
        for (let i = 0; i < 5; i++) {
          const x = cx + (rnd() - 0.5) * 60,
            y = 600 + rnd() * 70,
            q = g.createRadialGradient(x, y, 1, x, y, 12 + rnd() * 16);
          q.addColorStop(0, 'rgba(178,112,58,.4)');
          q.addColorStop(1, 'rgba(178,112,58,0)');
          g.fillStyle = q;
          g.fillRect(cx - 60, 580, 120, 130);
        }
      g.restore();
    }
    // rain streaks and dust
    for (let i = 0; i < 60; i++) {
      const x = 140 + rnd() * 680,
        y = 190 + rnd() * 420,
        q = g.createLinearGradient(0, y, 0, y + 90);
      q.addColorStop(0, 'rgba(60,52,44,.13)');
      q.addColorStop(1, 'rgba(60,52,44,0)');
      g.fillStyle = q;
      g.fillRect(x, y, 1 + rnd() * 5, 90);
    }
    const slabTex = std({ map: tex, roughness: 0.4, side: THREE.DoubleSide }),
      uv = (o) => {
        const p = o.attributes.position,
          u = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++)
          u.set([(p.getX(i) / U + 478 - 130) / 700, 1 - (740 - p.getY(i) / U - 170) / 575], i * 2);
        o.setAttribute('uv', new THREE.BufferAttribute(u, 2));
        return o;
      },
      flat = [];
    const plate = (sh, z, d, edge) => {
      const o = new THREE.ShapeGeometry(sh, 24);
      flat.push(uv(o).toNonIndexed().translate(0, 0, z));
      if (d)
        mar(
          new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 24 }).translate(
            0,
            0,
            z - d - 0.002,
          ),
          edge,
        );
    };
    plate(new THREE.Shape([[-r - 0.02, 0], ...arc(0, cy, r + 0.02, 40), [r + 0.02, 0]].map((q) => V2(...q))), BACK, 0);
    const oval = (cx, y, a, b) => {
        const s = new THREE.Shape();
        s.absellipse(X(cx), Y(y), a * U, b * U, 0, Math.PI * 2);
        return s;
      },
      draw = (f) => {
        g.save();
        f();
        g.restore();
      };
    // three ovals and the long board in the middle
    for (const [cx, y, a, b, c] of [
      [472, 246, 58, 31, '#747775'],
      [268, 399, 57, 28, '#a9aaa7'],
      [680, 391, 58, 32, '#bcb7a9'],
    ]) {
      draw(() => {
        g.beginPath();
        g.ellipse(cx, y, a, b, 0, 0, 7);
        g.clip();
        block(cx - a, y - b, a * 2, b * 2, c, 0.25, 10);
      });
      plate(oval(cx, y, a, b), BACK + 0.055, 0.05, '#bdbbb5');
    }
    draw(() => block(405, 366, 138, 50, '#a7a5a0', 0.1, 8));
    {
      const s = new THREE.Shape(
        [
          [420, 368],
          [527, 368],
          [527, 373],
          [537, 382],
          [537, 401],
          [527, 410],
          [527, 415],
          [420, 415],
          [420, 410],
          [410, 401],
          [410, 382],
          [420, 373],
        ].map((q) => V2(X(q[0]), Y(q[1]))),
      );
      plate(s, BACK + 0.06, 0.055, '#b4b2ac');
    }
    {
      const s = new THREE.Shape(
        [
          [446, 551],
          [500, 551],
          [500, 577],
          [446, 577],
        ].map((q) => V2(X(q[0]), Y(q[1]))),
      );
      plate(s, BACK + 0.12, 0.04, '#cfccc4');
    }
    const F0 = new THREE.Mesh(mergeGeometries(flat), slabTex);
    F0.applyMatrix4(F);
    F0.receiveShadow = true;
    scene.add(F0);
    // the cartouche over the arch with the sultan's monogram
    {
      const s = new THREE.Shape();
      s.absellipse(X(462), Y(78), 43 * U, 29 * U, 0, 7);
      add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 24 }), trim);
      for (const q of [-1, 1]) {
        add(new THREE.TorusGeometry(15 * U, 4 * U, 8, 16).translate(X(462 + q * 33), Y(78), 0.3), trim);
        for (const e of [-1, 1])
          add(new THREE.TorusGeometry(9 * U, 3.4 * U, 8, 14).translate(X(462 + q * 22), Y(78 + e * 22), 0.3), trim);
      }
      for (const e of [-1, 1])
        for (let i = -3; i < 4; i++)
          add(new THREE.CapsuleGeometry(2.4 * U, 7 * U, 3, 6).translate(X(462 + i * 5), Y(78 + e * 26), 0.3), trim);
      const t = canvasTex(256, 176, () => {}),
        q = t.image.getContext('2d'),
        o = new THREE.Shape();
      this.seal = [t, q];
      o.absellipse(0, 0, 28 * U, 20 * U, 0, 7);
      const e = new THREE.ShapeGeometry(o, 24),
        u = e.attributes.uv,
        p = e.attributes.position;
      for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / U / 56 + 0.5, p.getY(i) / U / 40 + 0.5);
      e.translate(X(462), Y(78), 0.312).applyMatrix4(F);
      q.fillStyle = '#d6cdb6';
      q.fillRect(0, 0, 256, 176);
      scene.add(new THREE.Mesh(e, std({ map: t, roughness: 0.8 })));
      add(new THREE.TorusGeometry(1, 0.05, 6, 32).scale(28 * U, 20 * U, 0.4).translate(X(462), Y(78), 0.315), trim);
    }
    // pilasters with flutes and small capitals, two long cornices
    const LT = '#b3afa6',
      pil = (cx, w, y0, y1, up) => {
        slab(cx - w / 2, y0, cx + w / 2, y1, 0.1, LT);
        for (let i = 0; i < 3; i++)
          slab(
            cx - w / 2 + 3 + (i * (w - 6)) / 3 + 1,
            y0 + 26,
            cx - w / 2 + 3 + ((i + 1) * (w - 6)) / 3 - 1,
            up ? y1 - 8 : 648,
            0.118,
            '#bbb7ad',
          );
        slab(cx - w / 2 - 3, y0, cx + w / 2 + 3, y0 + 4, 0.16, LT);
        slab(cx - w / 2 - 1, y0 + 20, cx + w / 2 + 1, y0 + 23, 0.13, LT);
        for (const s of [-1, 1])
          mar(
            new THREE.CylinderGeometry(4.6 * U, 4.6 * U, 0.05, 12)
              .rotateX(1.571)
              .translate(X(cx + s * (w / 2 - 3)), Y(y0 + 9), BACK + 0.13),
            LT,
          );
        mar(new THREE.SphereGeometry(4 * U, 8, 6).translate(X(cx), Y(y0 + 13), BACK + 0.11), LT);
        if (!up) {
          slab(cx - w / 2 - 2, 648, cx + w / 2 + 2, 652, 0.14, LT);
          slab(cx - w / 2 - 3, 694, cx + w / 2 + 3, 704, 0.15, LT);
          mar(new THREE.CircleGeometry(4.4 * U, 14).translate(X(cx), Y(571), BACK + 0.125), '#bfbcb4');
        }
      };
    for (const [c, w] of [
      [153, 24],
      [389, 24],
      [556, 26],
      [802, 25],
    ])
      pil(c, w, 467, 703, 0);
    for (const c of [389, 556]) pil(c, 22, 328, 453, 1);
    for (const [y, a, b, d] of [
      [455, 134, 826, 0.2],
      [316, 196, 757, 0.16],
    ]) {
      slab(a, y, b, y + 4, d, '#b8b4ab');
      slab(a + 3, y + 4, b - 3, y + 8, d - 0.05, LT);
      slab(a + 6, y + 8, b - 6, y + 11, d - 0.09, LT);
      for (const c of [389, 556]) slab(c - 18, y - 2, c + 18, y + 8, d + 0.05, LT);
    }
    for (const [a, b, c, d] of [
      [402, 205, 408, 291],
      [539, 205, 545, 291],
    ])
      slab(a, b, c, d, 0.03, '#70564c');
    for (const [a, b] of [
      [166, 363],
      [586, 787],
    ]) {
      slab(a, 350, b, 355, 0.05, LT);
      slab(a, 431, b, 437, 0.05, LT);
    }
    // three drinking niches: striped arches on red posts, a key stone, brass taps
    const STR = ['#826a62', '#9a8a83', '#95866f', '#aaa59b', '#858381'];
    for (const [i, [cx, w, , big]] of NI.entries()) {
      const ri = big ? 49 : 46,
        ro = big ? 80 : 73,
        sy = 583,
        n = big ? 11 : 9,
        cyN = Y(sy - (big ? 2 : 0));
      for (let j = 0; j < n; j++) {
        const a0 = (Math.PI * j) / n + 0.012,
          a1 = (Math.PI * (j + 1)) / n - 0.012,
          s = new THREE.Shape();
        s.absarc(X(cx), cyN, ro * U, a0, a1, false);
        s.absarc(X(cx), cyN, ri * U, a1, a0, true);
        mar(
          new THREE.ExtrudeGeometry(s, {
            depth: 0.1 + (j % 2) * 0.008,
            bevelEnabled: false,
            curveSegments: 4,
          }).translate(0, 0, BACK),
          big ? STR[(j * 2 + i) % 5] : STR[j % 2 ? 0 : 1],
        );
      }
      if (!big)
        for (let j = 0; j < 7; j++) {
          const s = new THREE.Shape(),
            a0 = (Math.PI * j) / 7,
            a1 = (Math.PI * (j + 1)) / 7 - 0.015;
          s.absarc(X(cx), cyN, 46 * U, a0, a1, false);
          s.absarc(X(cx), cyN, 30 * U, a1, a0, true);
          mar(
            new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, BACK),
            j % 2 ? '#8d7a73' : '#826a62',
          );
        }
      for (const s of [-1, 1]) {
        slab(
          cx + (s * (ri + ro)) / 2 - (ro - ri) / 2,
          589,
          cx + (s * (ri + ro)) / 2 + (ro - ri) / 2,
          702,
          0.1,
          '#7c645c',
        );
        slab(
          cx + (s * (ri + ro)) / 2 - (ro - ri) / 2,
          640,
          cx + (s * (ri + ro)) / 2 + (ro - ri) / 2,
          680,
          0.104,
          '#867068',
        );
        slab(
          cx + (s * (ri + ro)) / 2 - (ro - ri) / 2 - 3,
          578,
          cx + (s * (ri + ro)) / 2 + (ro - ri) / 2 + 3,
          589,
          0.15,
          '#bab6ac',
        );
        if (!big) slab(cx + s * 37 - 9, 583, cx + s * 37 + 9, 702, 0.06, '#826a62');
      }
      {
        const s = new THREE.Shape(
          [
            [-12, 496],
            [12, 496],
            [8, 534],
            [-8, 534],
          ].map((q) => V2(X(cx + q[0]), Y(q[1] + (big ? 2 : 0)))),
        );
        mar(
          new THREE.ExtrudeGeometry(s, { depth: 0.19, bevelEnabled: false }).translate(0, 0, BACK),
          i === 1 ? '#b7b3a9' : '#7e675e',
        );
      }
      for (const dx of [-13, 0, 13]) {
        const M = [X(cx + dx), Y(672), BACK];
        add(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 8).rotateX(1.571).translate(M[0], M[1], M[2] + 0.06), brass);
        add(new THREE.CylinderGeometry(0.012, 0.015, 0.06, 8).translate(M[0], M[1] - 0.03, M[2] + 0.11), brass);
        add(new THREE.BoxGeometry(0.06, 0.012, 0.014).translate(M[0], M[1] + 0.035, M[2] + 0.08), brass);
        add(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6).translate(M[0], M[1] + 0.02, M[2] + 0.08), brass);
      }
    }
    // the step under the taps and the bench of worn stone in front
    box(0, 0.15, BACK + 0.34, r * 2, 0.3, 0.72, trim);
    for (let i = 0; i < 9; i++) {
      const w = (R * 2 - 0.5) / 9;
      box(
        -R + 0.25 + (i + 0.5) * w,
        0.16 + 0.012 * hash(i),
        0.06 + 0.02 * hash(i * 3),
        w - 0.02,
        0.26 + 0.024 * hash(i),
        0.36,
        trim,
      );
    }
    G.wall?.(...this.world(-R, 0.24, F), ...this.world(R, 0.24, F), 1.2);
    G.wall?.(...this.world(x0, 0, F), ...this.world(-R, 0, F), 5);
    G.wall?.(...this.world(R, 0, F), ...this.world(x1, 0, F), 5);
    // the rough wall above the shop and the round pillar at the corner
    box(x1 - 1.1, 4.55, -0.62, 2.6, 1.1, 0.7, rough);
    add(new THREE.CylinderGeometry(0.6, 0.66, 5.1, 22).translate(x1 + 0.22, 2.55, -0.42), rough, F);
    add(new THREE.CylinderGeometry(0.76, 0.62, 0.2, 22).translate(x1 + 0.22, 4.3, -0.42), trim);
    G.circle?.(...this.world(x1 + 0.22, -0.42, F), 0.7);
    // the plate by the small door, as in a photograph of 2024
    {
      const t = canvasTex(512, 340, (q) => {
          q.fillStyle = '#7d8583';
          q.fillRect(0, 0, 512, 340);
          for (let i = 0; i < 2600; i++) {
            q.fillStyle = `rgba(${i % 2 ? '225,230,226' : '40,48,46'},.16)`;
            q.fillRect(rnd() * 512, rnd() * 340, 2 + rnd() * 5, 2 + rnd() * 3);
          }
          q.strokeStyle = '#1d211f';
          q.lineWidth = 4;
          q.strokeRect(12, 12, 488, 316);
          q.fillStyle = '#141615';
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          const l = (s, y, z, ar) => {
            q.direction = ar ? 'rtl' : 'ltr';
            q.font = `700 ${z}px ${ar ? '"Noto Kufi Arabic","Geeza Pro",' : ''}Arial,sans-serif`;
            q.fillText(s, 256, y);
          };
          l('مسجد المحمودية', 48, 38, 1);
          l('al-mahmoudiyah mosque', 88, 27);
          l('1148هـ / 1735م', 122, 26, 1);
          l('مدخل سبيل ابو نبوت', 163, 34, 1);
          l('sabil abu naboot entrance', 203, 27);
          l('مركز الدعوة - يافا', 244, 34, 1);
          l('al-daowa center jaffa', 280, 25);
          l('1439هـ / 2018م', 311, 24, 1);
        }),
        o = new THREE.PlaneGeometry(0.62, 0.41).translate(door.x + 0.02, 2.12, 0.035).applyMatrix4(F);
      scene.add(new THREE.Mesh(o, std({ map: t, roughness: 0.35 })));
    }

    // the prayer hall: two white domes on eight-sided drums, a third row of small domes along the lane
    const I = new THREE.Matrix4(),
      half = (x, y, z, rad, h, m, n = 40) =>
        add(
          new THREE.SphereGeometry(rad, n, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / rad, 1).translate(x, y, z),
          m,
          I,
        ),
      spike = (x, y, z) => {
        for (const [d, q] of [
          [0, 0.16],
          [0.32, 0.11],
          [0.55, 0.07],
        ])
          add(new THREE.SphereGeometry(q, 8, 6).translate(x, y + d, z), lead, I);
        add(new THREE.CylinderGeometry(0.02, 0.04, 0.9, 6).translate(x, y + 0.4, z), lead, I);
      };
    for (const [x, z, q] of [
      [-262.3, -325.3, 4.7],
      [-273.3, -328.4, 4.4],
    ]) {
      add(new THREE.CylinderGeometry(q + 0.75, q + 0.95, 2.5, 8).rotateY(0.13).translate(x, 7.15, z), white, I);
      add(new THREE.CylinderGeometry(q + 0.95, q + 0.85, 0.2, 8).rotateY(0.13).translate(x, 8.45, z), white, I);
      half(x, 8.5, z, q, 3.7, white);
      spike(x, 12.25, z);
      for (let i = 0; i < 8; i++) {
        const a = 0.13 + ((i + 0.5) * Math.PI) / 4,
          M = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z),
          s = new THREE.Shape();
        s.moveTo(-0.4, 7);
        s.lineTo(0.4, 7);
        s.lineTo(0.4, 7.75);
        s.absarc(0, 7.75, 0.4, 0, Math.PI);
        add(
          new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 8 }).translate(
            0,
            0,
            (q + 0.84) * Math.cos(Math.PI / 8),
          ),
          dark,
          M,
        );
      }
    }
    for (const [x, z] of [
      [-282.8, -355.1],
      [-279.2, -354.7],
      [-283.3, -351.8],
      [-279.9, -351.1],
      [-284.1, -348.6],
      [-280.7, -347.8],
      [-281.4, -344.3],
      [-282.1, -340.7],
      [-282.8, -337.1],
      [-283.6, -333.7],
      [-284.5, -329.7],
    ])
      half(x, 5.45, z, 1.6, 1.25, white, 20);
    // the minaret: brown stone, two iron balconies
    {
      const M = new THREE.Matrix4().makeTranslation(-282.4, 0, -325.9),
        t = (a, b, h, y, m, n = 20) => add(new THREE.CylinderGeometry(b, a, h, n).translate(0, y + h / 2, 0), m, M);
      t(1.5, 1.42, 7, 0, shaft, 8);
      t(1.42, 1.18, 0.5, 7, trim);
      t(1.16, 1.08, 9.3, 7.5, shaft);
      t(1.24, 1.24, 0.22, 12.6, trim);
      t(1.08, 1.6, 0.5, 16.8, trim);
      t(1.6, 1.6, 0.12, 17.3, trim);
      t(1, 0.96, 4.4, 17.4, shaft);
      t(0.96, 1.4, 0.45, 21.6, trim);
      t(1.4, 1.4, 0.1, 22.05, trim);
      t(0.78, 0.74, 2, 22.1, shaft);
      t(0.9, 0.84, 0.18, 24.1, trim);
      add(new THREE.SphereGeometry(0.76, 20, 10, 0, 7, 0, 1.571).scale(1, 1.5, 1).translate(0, 24.25, 0), shaft, M);
      spike(-282.4, 25.5, -325.9);
      for (const [y, q] of [
        [17.42, 1.55],
        [22.15, 1.35],
      ]) {
        for (const h of [0.1, 0.55, 1])
          add(new THREE.TorusGeometry(q, 0.025, 5, 28).rotateX(1.571).translate(0, y + h, 0), iron, M);
        for (let i = 0; i < 28; i++) {
          const a = (i * Math.PI) / 14;
          add(
            new THREE.CylinderGeometry(0.014, 0.014, 1, 4).translate(Math.sin(a) * q, y + 0.5, Math.cos(a) * q),
            iron,
            M,
          );
        }
      }
      for (const [y, q] of [
        [10, 1.12],
        [14.6, 1.08],
        [19.4, 0.96],
      ])
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + y;
          add(new THREE.BoxGeometry(0.16, 0.7, 0.1).translate(0, y, q).rotateY(a), dark, M);
        }
      for (const a of [0.4, 2.5, 4.6])
        add(new THREE.CylinderGeometry(0.16, 0.3, 0.45, 10).rotateX(1.571).translate(0, 23.3, 1).rotateY(a), white, M);
    }
    // stone cubes along the kerb, about every 2.2 m on the north side
    {
      const p = [
          [-287, -319],
          [-276.5, -314.7],
          [-258, -311.2],
          [-241, -307.2],
          [-232.4, -304.7],
        ],
        T = [],
        cube = new THREE.BoxGeometry(0.46, 0.5, 0.46);
      let d = 0;
      for (let i = 0; i + 1 < p.length; i++) {
        const [a, b] = p[i],
          [e, f] = p[i + 1],
          l = Math.hypot(e - a, f - b);
        for (; d < l; d += 2.25) T.push([a + ((e - a) * d) / l, b + ((f - b) * d) / l, Math.atan2(-(f - b), e - a)]);
        d -= l;
      }
      for (const [x, z, q] of T) {
        add(
          cube
            .clone()
            .rotateY(q)
            .translate(x, KERB + 0.25, z),
          trim,
          I,
        );
        G.circle?.(x, z, 0.3);
      }
    }
    for (const [m, l] of bag) {
      const o = new THREE.Mesh(mergeGeometries(l), m);
      o.castShadow = o.receiveShadow = true;
      o.name = 'mosque';
      scene.add(o);
    }
    // the lettering is painted in when the mask has arrived
    this.ready = new Promise((ok) => {
      const im = new Image();
      im.onload = () => {
        for (const [i, [a, b, c, d, sx, sy, w, h]] of TEXT.entries())
          if (i < 6) {
            g.globalAlpha = 0.9;
            g.drawImage(im, sx, sy, w, h, a, b, c - a, d - b);
          } else {
            const [t, q] = this.seal;
            q.globalAlpha = 0.55;
            q.drawImage(im, sx, sy, w, h, 34, 12, 188, 152);
            t.needsUpdate = true;
          }
        g.globalAlpha = 1;
        tex.needsUpdate = true;
        ok();
      };
      im.onerror = ok;
      im.src = 'img/sabil-letters.webp';
    });
  }
  world(x, z, F) {
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(F);
    return [v.x, v.z];
  }
}
