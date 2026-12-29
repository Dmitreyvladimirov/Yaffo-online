// Things that make a street look like Jaffa, after street photographs of 2023: a hookah café on the closed end of the lane,
// yellow and blue iron chairs, crates of oranges, rails of scarves, strings of bulbs, cables along old walls. Works in both looks.
//   const kit = jaffa(scene, G, { low, make }); kit.update(dt, pos) every frame. Or one by one:
//   const kit = new Jaffa(scene, G, { low }); kit.hookahCafe(x, z, ry); kit.crates(x, z, ry); ... kit.done();
// x, z in metres; ry turns the local +z towards the street, local +x runs along the wall. Nothing is drawn before done().
// kit.seats = [x, y, z, ry, seat height] for people who sit; kit.tables = [x, y, z, ry, 1, 1, 1] as in G.tables (add them there to let the player sit).
import { tiers } from './detail.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex, U } from './env.js';
import { SHINE } from './shape.js';
import { rng, KERB } from './city.js';

const V = (...a) => new THREE.Vector3(...a),
  M = new THREE.Matrix4(),
  PI = Math.PI;
const BRASS = '#c08a3a',
  WOOD = '#6b4327',
  IRON = '#26272a',
  CHAIRS = ['#e8b21e', '#7fa9c9', '#e8b21e', '#5f93bb'],
  GLASS = ['#1c4f9c', '#8f1d2c', '#1d6b4b', '#a8641a', '#4a2a78'];
const lathe = (p, n) =>
  new THREE.LatheGeometry(
    p.map((q) => new THREE.Vector2(...q)),
    n,
  );
const box = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (a, b, r, n = 6) => {
  const A = V(...a),
    B = V(...b),
    d = B.clone().sub(A),
    l = d.length(),
    g = new THREE.CylinderGeometry(r, r, l, n).translate(0, l / 2, 0);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...a);
};
const tube = (p, r, s, n = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => V(...q))), s, r, n);
const ball = (r, x, y, z, n = 8) => new THREE.SphereGeometry(r, n, Math.max(4, (n * 0.6) | 0)).translate(x, y, z);

export class Jaffa {
  constructor(scene, G, { low = false, seed = 77 } = {}) {
    this.scene = scene;
    this.G = G;
    this.low = low;
    this.r = rng(seed);
    this.n = low ? 9 : 18;
    this.B = { mat: [], shine: [], glow: [], tray: [], cloth: [] };
    this.seats = [];
    this.tables = [];
    this.bulbs = [];
    this.wires = [];
    this.smoke = [];
    this.F = new THREE.Matrix4();
  }
  at(x, z, ry = 0, y = KERB) {
    this.F.makeRotationY(ry).setPosition(x, y, z);
    this.ry = ry;
    return this;
  }
  // k: mat (wood, cloth, paint), shine (brass, glass), glow (coals, lamp glass), tray (engraved brass, keeps its uv)
  add(k, g, col, m) {
    if (m) g.applyMatrix4(m);
    g.applyMatrix4(this.F);
    g = g.index ? g.toNonIndexed() : g;
    const n = g.attributes.position.count,
      a = new Float32Array(n * 3),
      c = new THREE.Color(col);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (k !== 'tray' && k !== 'cloth') g.deleteAttribute('uv');
    this.B[k].push(g);
  }
  P(x, y, z) {
    return V(x, y, z).applyMatrix4(this.F);
  }
  solid(x, z, r) {
    const p = this.P(x, 0, z);
    this.G.circle(p.x, p.z, r);
  }
  seat(x, z, ry, h) {
    const p = this.P(x, 0, z);
    this.seats.push([p.x, p.y, p.z, this.ry + ry, h]);
  }

  /* ---------- hookah ---------- */
  // glass vase, brass stem with knobs, tray, clay bowl with coals, a hose that winds down and up to its rest
  // to: [x, y, z] of a hand that holds the mouthpiece, tip: where it points
  hookah(x, z, k = 0, dir = 0, to, tip) {
    const n = this.n,
      low = this.low,
      T = M.clone().makeTranslation(x, 0, z),
      g = (kind, geo, c) => this.add(kind, geo, c, T),
      C = GLASS[k % GLASS.length];
    g(
      'shine',
      lathe(
        [
          [0, 0.005],
          [0.088, 0.005],
          [0.1, 0.02],
          [0.108, 0.06],
          [0.1, 0.11],
          [0.07, 0.16],
          [0.042, 0.2],
          [0.033, 0.235],
          [0.036, 0.27],
        ],
        n,
      ),
      C,
    );
    for (const [y, r] of [
      [0.03, 0.106],
      [0.095, 0.106],
      [0.215, 0.04],
    ])
      g('shine', new THREE.TorusGeometry(r, 0.0035, 4, n).rotateX(PI / 2).translate(0, y, 0), '#d9b25a');
    if (!this.low)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 2 * PI;
        g(
          'shine',
          new THREE.OctahedronGeometry(0.013)
            .scale(1, 1.6, 0.4)
            .rotateY(PI / 2 - a)
            .translate(Math.cos(a) * 0.109, 0.062, Math.sin(a) * 0.109),
          '#e3c06a',
        );
      }
    g(
      'shine',
      lathe(
        [
          [0.038, 0.262],
          [0.044, 0.275],
          [0.034, 0.3],
          [0.016, 0.315],
          [0.014, 0.35],
          [0.028, 0.372],
          [0.028, 0.385],
          [0.013, 0.405],
          [0.012, 0.44],
          [0.024, 0.458],
          [0.033, 0.478],
          [0.024, 0.5],
          [0.012, 0.515],
          [0.011, 0.575],
          [0.02, 0.585],
          [0.02, 0.6],
          [0.012, 0.61],
          [0.012, 0.65],
        ],
        n,
      ),
      BRASS,
    );
    g(
      'shine',
      lathe(
        [
          [0.012, 0.598],
          [0.1, 0.592],
          [0.118, 0.602],
          [0.122, 0.612],
          [0.116, 0.608],
          [0.1, 0.6],
          [0.012, 0.606],
        ],
        n + 6,
      ),
      '#cf9c48',
    );
    g(
      'mat',
      lathe(
        [
          [0.012, 0.645],
          [0.02, 0.66],
          [0.017, 0.675],
          [0.036, 0.7],
          [0.04, 0.725],
          [0.034, 0.728],
        ],
        n,
      ),
      '#9c5234',
    );
    g('shine', new THREE.CylinderGeometry(0.036, 0.038, 0.008, n).translate(0, 0.73, 0), '#c9ccd0');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + k;
      g(
        'glow',
        new THREE.BoxGeometry(0.019, 0.015, 0.019)
          .rotateY(a)
          .translate(Math.cos(a) * 0.017, 0.742, Math.sin(a) * 0.017),
        '#ff5a1a',
      );
    }
    // the port and the hose: to the ground, one loop, up to a wooden mouthpiece that leans on the tray
    const R = (a, r, y) => [Math.cos(dir + a) * r, y, Math.sin(dir + a) * r],
      c = ['#7a1f2b', '#1f3f7a', '#26262b', '#6d2a5e'][k % 4];
    g('shine', rod(R(0, 0.02, 0.29), R(0, 0.07, 0.315), 0.009, 8), BRASS);
    if (to) {
      const A = [to[0] - x, to[1], to[2] - z],
        E = [tip[0] - x, tip[1], tip[2] - z],
        a0 = Math.atan2(A[2], A[0]),
        d = a0 - dir,
        l = Math.hypot(A[0], A[2]),
        dn = A.map((v, i) => v - (E[i] - v) * 0.7);
      g(
        'mat',
        tube(
          [
            R(0, 0.07, 0.315),
            R(d * 0.1, 0.17, 0.27),
            R(d * 0.35, 0.3, 0.06),
            R(d * 0.7, 0.36, 0.016),
            R(d, 0.3, 0.016),
            [A[0] * 0.75 + 0.05, 0.1, A[2] * 0.75],
            [dn[0], dn[1] - 0.16, dn[2]],
            dn,
            A,
          ],
          0.0095,
          low ? 24 : 60,
          7,
        ),
        c,
      );
      g('mat', rod(A, E, 0.0085, 8), '#3a2316');
      g('shine', ball(0.008, ...E, 6), '#d8c9a0');
      g('shine', rod(dn, A, 0.0115, 8), BRASS);
    } else {
      g(
        'mat',
        tube(
          [
            R(0, 0.07, 0.315),
            R(0.1, 0.16, 0.3),
            R(0.3, 0.25, 0.12),
            R(0.6, 0.3, 0.017),
            R(1.2, 0.3, 0.015),
            R(1.9, 0.24, 0.015),
            R(2.6, 0.23, 0.016),
            R(3.3, 0.25, 0.06),
            R(3.6, 0.2, 0.3),
            R(3.75, 0.13, 0.52),
            R(3.8, 0.105, 0.63),
          ],
          0.0095,
          this.low ? 24 : 56,
          7,
        ),
        c,
      );
      g('mat', rod(R(3.8, 0.105, 0.62), R(3.86, 0.05, 0.86), 0.0085, 8), '#3a2316');
      g('shine', rod(R(3.8, 0.106, 0.605), R(3.8, 0.101, 0.635), 0.0125, 8), BRASS);
      g('shine', ball(0.008, ...R(3.86, 0.05, 0.865), 6), '#d8c9a0');
    }
    const p = this.P(x, 0.77, z);
    this.smoke.push([p.x, p.y, p.z]);
    this.solid(x, z, 0.14);
    return this;
  }

  /* ---------- tables, stools, chairs ---------- */
  // low engraved tray on crossed wooden legs, with tea
  tray(x, z, k = 0) {
    const T = M.clone().makeTranslation(x, 0, z),
      h = 0.42,
      R = 0.36;
    this.add('tray', new THREE.CircleGeometry(R - 0.012, 40).rotateX(-PI / 2).translate(0, h, 0), '#ffffff', T);
    this.add(
      'shine',
      lathe(
        [
          [R - 0.02, h - 0.012],
          [R, h],
          [R + 0.012, h + 0.018],
          [R + 0.004, h + 0.02],
          [R - 0.014, h + 0.001],
        ],
        36,
      ),
      BRASS,
      T,
    );
    this.add('shine', new THREE.CircleGeometry(R, 24).rotateX(PI / 2).translate(0, h - 0.012, 0), '#8a6128', T);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + k;
      for (const s of [-1, 1])
        this.add(
          'mat',
          rod(
            [Math.cos(a) * 0.27 * s, 0, Math.sin(a) * 0.27 * s],
            [-Math.cos(a) * 0.22 * s, h - 0.015, -Math.sin(a) * 0.22 * s],
            0.014,
            6,
          ),
          WOOD,
          T,
        );
    }
    this.tea(x, z, h + 0.002, k);
    this.solid(x, z, 0.36);
  }
  tea(x, z, h, k) {
    const T = M.clone()
        .makeTranslation(x, h, z)
        .multiply(new THREE.Matrix4().makeRotationY(k * 1.7)),
      g = (kind, geo, c) => this.add(kind, geo, c, T);
    // pot: belly, lid, spout, handle
    g(
      'shine',
      lathe(
        [
          [0, 0],
          [0.045, 0],
          [0.06, 0.02],
          [0.064, 0.055],
          [0.05, 0.09],
          [0.03, 0.108],
          [0.033, 0.114],
          [0.024, 0.13],
          [0.006, 0.145],
          [0.007, 0.155],
          [0, 0.162],
        ],
        this.n,
      ),
      k % 2 ? '#b9bdc2' : '#c89440',
    );
    g(
      'shine',
      tube(
        [
          [0.055, 0.045, 0],
          [0.09, 0.06, 0],
          [0.1, 0.1, 0],
          [0.122, 0.125, 0],
        ],
        0.0095,
        8,
        7,
      ),
      k % 2 ? '#b9bdc2' : '#c89440',
    );
    g(
      'mat',
      tube(
        [
          [-0.045, 0.1, 0],
          [-0.095, 0.105, 0],
          [-0.1, 0.06, 0],
          [-0.058, 0.035, 0],
        ],
        0.007,
        10,
        6,
      ),
      '#2a211c',
    );
    // glasses with a waist: tea, mint, saucer
    for (let i = 0; i < 3; i++) {
      const a = 1 + i * 1.5,
        X = Math.cos(a) * 0.19,
        Z = Math.sin(a) * 0.19;
      g(
        'shine',
        lathe(
          [
            [0, 0.002],
            [0.04, 0.004],
            [0.052, 0.011],
            [0.05, 0.012],
            [0.03, 0.007],
            [0, 0.007],
          ],
          16,
        ).translate(X, 0, Z),
        '#efe9dc',
      );
      g(
        'shine',
        lathe(
          [
            [0, 0.01],
            [0.021, 0.01],
            [0.023, 0.03],
            [0.019, 0.045],
            [0.026, 0.078],
            [0, 0.078],
          ],
          12,
        ).translate(X, 0, Z),
        '#a2480f',
      );
      g('shine', new THREE.TorusGeometry(0.0265, 0.0018, 4, 14).rotateX(PI / 2).translate(X, 0.088, Z), '#f3e3b0');
      for (let j = 0; j < 3; j++)
        g(
          'mat',
          new THREE.OctahedronGeometry(0.012)
            .scale(1, 0.3, 0.6)
            .rotateZ(0.5 * j)
            .rotateY(j * 2)
            .translate(X + (j - 1) * 0.007, 0.084 + j * 0.005, Z),
          '#3f7a2c',
        );
      g('shine', rod([X + 0.035, 0.013, Z - 0.02], [X + 0.035, 0.013, Z + 0.045], 0.0025, 4), '#c9ccd0');
    }
    g(
      'shine',
      lathe(
        [
          [0, 0],
          [0.03, 0],
          [0.045, 0.025],
          [0.043, 0.026],
          [0, 0.012],
        ],
        12,
      ).translate(-0.13, 0, -0.14),
      '#efe9dc',
    );
    for (let i = 0; i < 6; i++)
      g(
        'mat',
        box(-0.13 + ((i % 3) - 1) * 0.016, 0.022 + (i > 2 ? 0.01 : 0), -0.14 + (i % 2) * 0.014, 0.013, 0.011, 0.013),
        '#f7f4ec',
      );
  }
  // backgammon: the board, points, stones and dice
  sheshbesh(x, z, h, ry = 0) {
    const T = M.clone().makeRotationY(ry).setPosition(x, h, z),
      g = (kind, geo, c) => this.add(kind, geo, c, T);
    g('mat', box(0, 0.012, 0, 0.44, 0.024, 0.4), '#4b2c18');
    for (const s of [-1, 1]) g('mat', box(s * 0.108, 0.0255, 0, 0.2, 0.004, 0.37), '#b98a55');
    for (const s of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const X = (i < 6 ? -0.193 : 0.023) + (i % 6) * 0.034,
          q = new THREE.BufferGeometry();
        q.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            s > 0
              ? [X - 0.015, 0.0282, 0.18, X + 0.015, 0.0282, 0.18, X, 0.0282, 0.03]
              : [X + 0.015, 0.0282, -0.18, X - 0.015, 0.0282, -0.18, X, 0.0282, -0.03],
            3,
          ),
        );
        q.computeVertexNormals();
        g('mat', q, (i + (s > 0)) % 2 ? '#5b2a1a' : '#e4cda2');
      }
    for (const [i, s, n, w] of [
      [0, 1, 5, 0],
      [4, 1, 3, 1],
      [6, 1, 5, 1],
      [11, 1, 2, 0],
      [0, -1, 5, 1],
      [4, -1, 3, 0],
      [6, -1, 4, 0],
      [11, -1, 2, 1],
    ])
      for (let j = 0; j < n; j++)
        g(
          'shine',
          new THREE.CylinderGeometry(0.0145, 0.0145, 0.007, 12).translate(
            (i < 6 ? -0.193 : 0.023) + (i % 6) * 0.034,
            0.032,
            s * (0.165 - j * 0.03),
          ),
          w ? '#efe3c8' : '#2b1712',
        );
    for (const [a, b] of [
      [0.08, 0.01],
      [0.12, -0.015],
    ])
      g('mat', new THREE.BoxGeometry(0.012, 0.012, 0.012).rotateY(a * 9).translate(a, 0.034, b), '#fbf8f0');
  }
  // low stool with a seat woven of rope
  stool(x, z, ry = 0, c = WOOD) {
    const T = M.clone().makeRotationY(ry).setPosition(x, 0, z),
      g = (k, q, col) => this.add(k, q, col, T),
      h = 0.36,
      w = 0.17;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) g('mat', rod([a * w * 1.05, 0, b * w * 1.05], [a * w, h + 0.015, b * w], 0.017, 8), c);
    for (const s of [-1, 1])
      for (const y of [0.12, h - 0.02]) {
        g('mat', rod([-w, y, s * w], [w, y, s * w], 0.011, 6), c);
        g('mat', rod([s * w, y, -w], [s * w, y, w], 0.011, 6), c);
      }
    const n = this.low ? 7 : 13;
    for (let i = 0; i < n; i++) {
      const u = -w + ((i + 0.5) * 2 * w) / n,
        d = (w / n) * 0.98;
      g(
        'mat',
        new THREE.CylinderGeometry(d, d, w * 2, 5).rotateZ(PI / 2).translate(0, h - 0.002 - Math.abs(u) * 0.02, u),
        i % 4 === 1 ? '#a8854f' : '#c9a86c',
      );
      g(
        'mat',
        new THREE.CylinderGeometry(d, d, w * 2 - Math.abs(u) * 1.1, 5).rotateX(PI / 2).translate(u, h + 0.003, 0),
        i % 5 === 2 ? '#b08c55' : '#d2b27a',
      );
    }
    this.seat(x, z, ry, h);
  }
  // black café chair
  chair(x, z, ry = 0, c = IRON) {
    const T = M.clone().makeRotationY(ry).setPosition(x, 0, z),
      g = (k, q) => this.add(k, q, c, T),
      h = 0.45;
    g('mat', new THREE.CylinderGeometry(0.2, 0.2, 0.024, 20).translate(0, h, 0));
    for (const s of [-1, 1]) {
      g('mat', rod([s * 0.19, 0, 0.17], [s * 0.15, h, 0.14], 0.011));
      g(
        'mat',
        tube(
          [
            [s * 0.19, 0, -0.21],
            [s * 0.165, h, -0.16],
            [s * 0.17, 0.72, -0.2],
            [s * 0.1, 0.86, -0.225],
            [0, 0.885, -0.23],
          ],
          0.011,
          14,
        ),
      );
    }
    g(
      'mat',
      tube(
        [
          [-0.155, 0.6, -0.18],
          [0, 0.62, -0.215],
          [0.155, 0.6, -0.18],
        ],
        0.008,
        8,
      ),
    );
    g('mat', new THREE.TorusGeometry(0.155, 0.007, 5, 20).rotateX(PI / 2).translate(0, 0.22, 0));
    this.seat(x, z, ry, h);
  }
  table(x, z, c = '#e8ddc4') {
    const T = M.clone().makeTranslation(x, 0, z),
      h = 0.74;
    this.add(
      'mat',
      lathe(
        [
          [0, h - 0.025],
          [0.33, h - 0.025],
          [0.35, h - 0.015],
          [0.35, h],
          [0.34, h + 0.005],
          [0, h + 0.005],
        ],
        28,
      ),
      c,
      T,
    );
    this.add(
      'mat',
      lathe(
        [
          [0.22, 0],
          [0.22, 0.012],
          [0.05, 0.035],
          [0.024, 0.07],
          [0.024, h - 0.03],
          [0.09, h - 0.02],
        ],
        14,
      ),
      IRON,
      T,
    );
    this.solid(x, z, 0.36);
    const p = this.P(x, 0, z);
    this.tables.push([p.x, p.y, p.z, this.ry, 1, 1, 1]);
    return h + 0.005;
  }
  // armchair of painted steel strips, as they stand along Beit Eshel
  strip(x, z, ry = 0, c = CHAIRS[0]) {
    const T = M.clone()
        .makeRotationY(ry)
        .setPosition(x, KERB > 0.1 ? 0 : 0, z),
      g = (q) => this.add('mat', q, c, T),
      w = 0.27;
    for (const s of [-1, 1])
      g(
        tube(
          [
            [s * w, 0.012, 0.26],
            [s * w, 0.3, 0.24],
            [s * w, 0.62, 0.2],
            [s * w, 0.655, 0.1],
            [s * w, 0.645, -0.18],
            [s * w, 0.4, -0.2],
            [s * w, 0.012, -0.29],
          ],
          0.012,
          22,
        ),
      );
    for (let i = 0; i < 8; i++) {
      const u = i / 7;
      g(box(0, 0.415 - 0.035 * u, 0.2 - u * 0.4, w * 2, 0.008, 0.042));
    }
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      g(new THREE.BoxGeometry(w * 2, 0.042, 0.008).rotateX(-0.28).translate(0, 0.46 + u * 0.33, -0.235 - u * 0.1));
    }
    for (const s of [-1, 1]) g(rod([s * w, 0.38, -0.2], [s * w, 0.83, -0.345], 0.011));
    this.solid(x, z, 0.3);
    this.seat(x, z, ry, 0.42);
  }

  /* ---------- shops ---------- */
  // plastic crates with oranges and lemons, stacked in steps
  crates(x, z, ry = 0, n = 3, y = 0) {
    const F = M.clone().makeRotationY(ry).setPosition(x, y, z),
      C = ['#1f7a3d', '#c4242b', '#1d56a5', '#1f7a3d', '#e0a21b'],
      W = 0.54,
      D = 0.36,
      H = 0.28,
      r = this.r;
    const crate = (X, Y, Z, c, fruit) => {
      const T = F.clone().multiply(new THREE.Matrix4().makeRotationY((r() - 0.5) * 0.08).setPosition(X, Y, Z)),
        g = (q) => this.add('mat', q, c, T);
      g(box(0, 0.012, 0, W, 0.024, D));
      for (const s of [-1, 1]) {
        for (const [h, t] of [
          [0.05, 0.05],
          [0.13, 0.035],
          [0.2, 0.035],
          [0.262, 0.036],
        ]) {
          g(box(0, h, (s * D) / 2, W, t, 0.012));
          g(box((s * W) / 2, h, 0, 0.012, t, D));
        }
        for (let i = 0; i <= 6; i++) g(box((i / 6 - 0.5) * W, 0.14, (s * D) / 2, 0.016, 0.26, 0.017));
        for (let i = 0; i <= 4; i++) g(box((s * W) / 2, 0.14, (i / 4 - 0.5) * D, 0.017, 0.26, 0.016));
      }
      if (fruit) {
        const q = { o: ['#ef7f12', 0.041], l: ['#f0cf24', 0.033], p: ['#a51f2c', 0.046], c: ['#e58a1c', 0.03] }[fruit],
          R = q[1];
        for (let a = -W / 2 + R + 0.012; a < W / 2 - R; a += R * 2.02)
          for (let b = -D / 2 + R + 0.012; b < D / 2 - R; b += R * 2.02)
            this.add(
              'mat',
              new THREE.IcosahedronGeometry(R, this.low ? 0 : 1)
                .rotateY(r() * 6)
                .translate(a + (r() - 0.5) * 0.012, 0.235 + r() * 0.045 + 0.035 * Math.cos(a * 5), b),
              new THREE.Color(q[0]).multiplyScalar(0.86 + r() * 0.28),
              T,
            );
      }
    };
    const f = ['o', 'l', 'o', 'p', 'c'];
    for (let i = 0; i < n; i++) {
      const X = (i - (n - 1) / 2) * (W + 0.03),
        hi = 1 + ((i + 1) % 2);
      for (let k = 0; k < hi; k++) crate(X, k * H, -0.02, C[(i + k * 2) % 5], k === hi - 1 ? f[(i + k) % 5] : '');
      crate(X, 0, D + 0.02, C[(i + 3) % 5], f[(i + 2) % 5]);
    }
    const p = V(0, 0, 0.15).applyMatrix4(F).applyMatrix4(this.F);
    this.G.circle(p.x, p.z, 0.55);
  }
  // rail with scarves and striped cloth
  scarves(x, z, ry = 0, L = 1.6) {
    const T = M.clone().makeRotationY(ry).setPosition(x, 0, z),
      H = 1.62;
    for (const s of [-1, 1]) {
      this.add('shine', rod([(s * L) / 2, 0, 0], [(s * L) / 2, H, 0], 0.014, 8), '#8d9196', T);
      this.add('shine', rod([(s * L) / 2, 0.02, -0.26], [(s * L) / 2, 0.02, 0.26], 0.014, 8), '#8d9196', T);
    }
    this.add('shine', rod([-L / 2, H, 0], [L / 2, H, 0], 0.014, 8), '#8d9196', T);
    const n = Math.round(L / 0.15),
      nx = this.low ? 4 : 9,
      ny = 14;
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const w = 0.2,
          h = 0.7 + this.r() * 0.55,
          g = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, -h / 2, 0),
          p = g.attributes.position,
          uv = g.attributes.uv,
          ph = this.r() * 6,
          c = (this.r() * 8) | 0;
        for (let k = 0; k < p.count; k++) {
          const u = p.getX(k) / w,
            v = -p.getY(k) / h;
          uv.setXY(k, (c + 0.5 + u * 0.96) / 8, 1 - (v * h) / 1.25);
          p.setXYZ(
            k,
            p.getX(k) * (0.95 - 0.5 * v * (1 - v)) + 0.02 * Math.sin(v * 4 + ph) * v,
            p.getY(k),
            s * (0.018 + 0.03 * v) + 0.02 * Math.sin(u * 17 + ph + v * 2) * (0.25 + v),
          );
        }
        g.computeVertexNormals();
        this.add(
          'cloth',
          g.translate(((i + 0.5) / n) * L - L / 2 + (this.r() - 0.5) * 0.03, H + 0.012, 0),
          new THREE.Color().setScalar(0.8 + this.r() * 0.2),
          T,
        );
      }
    const p = V(0, 0, 0).applyMatrix4(T).applyMatrix4(this.F);
    this.G.circle(p.x, p.z, 0.4);
  }
  // pierced brass lamp on a chain
  lantern(x, y, z, s = 1, k = 0) {
    const T = M.clone().makeScale(s, s, s).setPosition(x, y, z),
      g = (a, q, c) => this.add(a, q, c, T),
      n = 8;
    g('shine', rod([0, 0.2, 0], [0, 0.55, 0], 0.003, 4), '#6d5228');
    g(
      'shine',
      lathe(
        [
          [0, 0.2],
          [0.02, 0.19],
          [0.03, 0.16],
          [0.085, 0.11],
          [0.09, 0.1],
        ],
        n,
      ),
      BRASS,
    );
    g(
      'glow',
      lathe(
        [
          [0.082, 0.1],
          [0.105, 0.02],
          [0.082, -0.07],
          [0, -0.07],
        ],
        n,
      ),
      ['#ffb04a', '#ff8a5a', '#8fd0c0'][k % 3],
    );
    g(
      'shine',
      lathe(
        [
          [0.088, -0.065],
          [0.05, -0.11],
          [0.014, -0.13],
          [0.018, -0.145],
          [0, -0.16],
        ],
        n,
      ),
      BRASS,
    );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        q = [Math.cos(a), Math.sin(a)];
      g(
        'shine',
        tube(
          [
            [q[0] * 0.088, 0.102, q[1] * 0.088],
            [q[0] * 0.111, 0.02, q[1] * 0.111],
            [q[0] * 0.088, -0.068, q[1] * 0.088],
          ],
          0.0045,
          6,
          4,
        ),
        BRASS,
      );
      for (const h of [0.055, -0.025]) {
        const R = 0.098,
          b = a + PI / n;
        g(
          'shine',
          rod(
            [Math.cos(a) * R, h, Math.sin(a) * R],
            [Math.cos(a + (2 * PI) / n) * R, h - 0.001, Math.sin(a + (2 * PI) / n) * R],
            0.003,
            4,
          ),
          BRASS,
        );
      }
    }
  }

  /* ---------- over the street and on the walls (world coordinates) ---------- */
  string(a, b, sag = 0.5, step = 0.42) {
    const D = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.max(4, Math.round(D / step));
    let p = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      if (p) this.wires.push(...p, ...q);
      if (i && i < n) this.bulbs.push(q[0], q[1] - 0.07, q[2]);
      p = q;
    }
  }
  // three black cables that droop between hooks, a box, one cable down
  cables(a, b, y, off = 0.05) {
    this.F.identity();
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz),
      t = [dx / L, dz / L],
      n = [-t[1], t[0]],
      at = (u, h, o) => [a[0] + t[0] * u + n[0] * o, h, a[1] + t[1] * u + n[1] * o],
      hooks = Math.max(2, Math.round(L / 2.2));
    for (let c = 0; c < 3; c++) {
      const P = [];
      for (let i = 0; i <= hooks; i++) {
        const u = (i / hooks) * L;
        P.push(at(u, y - c * 0.035, off));
        if (i < hooks) P.push(at(u + L / hooks / 2, y - c * 0.035 - 0.05 - 0.07 * this.r(), off + 0.01));
      }
      this.add('mat', tube(P, 0.008 + 0.003 * (c === 1), hooks * 8, 5), ['#1d1e20', '#2b2a28', '#74706a'][c]);
    }
    const u = L * 0.5,
      q = at(u, y - 0.3, off + 0.02);
    this.add(
      'mat',
      new THREE.BoxGeometry(0.24, 0.32, 0.12).rotateY(-Math.atan2(t[1], t[0])).translate(...q),
      '#b9b5a8',
    );
    this.add(
      'mat',
      tube([at(u, y - 0.46, off), at(u + 0.01, y - 1.2, off), at(u - 0.02, y - 2, off)], 0.009, 8, 5),
      '#1d1e20',
    );
  }

  /* ---------- the café ---------- */
  // the hand of somebody who sits at x, z and looks along ry, and the tip of the mouthpiece near the lips
  hand(x, z, ry, h) {
    const f = (a, y, b) => [
      x + a * Math.cos(ry) + b * Math.sin(ry),
      h + 0.12 + y,
      z - a * Math.sin(ry) + b * Math.cos(ry),
    ];
    return [f(-0.12, 0.4, 0.3), f(-0.045, 0.5, 0.19)];
  }
  // open parasol of eight panels with a hanging edge
  parasol(x, z, c = '#d9cdb4', R = 1.45) {
    const T = M.clone().makeTranslation(x, 0, z),
      g = (q, col) => this.add('mat', q, col, T),
      H = 2.62,
      y = 2.12,
      n = 8,
      v = [],
      P = (i, r) => {
        const a = ((i + 0.5) / n) * 2 * PI;
        return [Math.cos(a) * r, H - (H - y) * Math.pow(r / R, 1.12), Math.sin(a) * r];
      };
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 6; k++) {
        const r0 = (R * k) / 6,
          r1 = (R * (k + 1)) / 6,
          m = (r, q) => {
            const a = P(i, r),
              b = P(i + 1, r);
            return a.map((u, j) => u + (b[j] - u) * q + (j === 1 ? (-0.045 * Math.sin(q * PI) * r) / R : 0));
          };
        for (let q = 0; q < 4; q++) {
          const A = m(r0, q / 4),
            B = m(r0, (q + 1) / 4),
            C = m(r1, (q + 1) / 4),
            D = m(r1, q / 4);
          v.push(...A, ...B, ...C, ...A, ...C, ...D);
          if (k === 5) {
            const E = [C[0], C[1] - 0.16, C[2]],
              F = [D[0], D[1] - 0.16, D[2]];
            v.push(...D, ...C, ...E, ...D, ...E, ...F);
          }
        }
      }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    q.computeVertexNormals();
    g(q, c);
    for (let i = 0; i < n; i++) {
      const a = P(i, R),
        b = P(i, R * 0.5);
      g(rod([0, H - 0.02, 0], [a[0], a[1] - 0.012, a[2]], 0.008, 4), '#8a6a45');
      g(rod([0, 1.95, 0], [b[0], b[1] - 0.02, b[2]], 0.007, 4), '#8a6a45');
    }
    g(rod([0, 0, 0], [0, H + 0.07, 0], 0.022, 10), '#8a6a45');
    g(
      lathe(
        [
          [0, 0],
          [0.26, 0],
          [0.27, 0.02],
          [0.27, 0.06],
          [0.05, 0.09],
          [0.05, 0.3],
          [0, 0.3],
        ],
        20,
      ),
      '#77736b',
    );
    this.solid(x, z, 0.16);
  }
  // the first wall from x, z along the local direction s (1 across the street, -1 back); null if there is none within 14 m
  face(x, z, s) {
    for (let d = 0; d < 14; d += 0.1) {
      const p = this.P(x, 0, z + s * d);
      if (this.G.at(p.x, p.z) === 2) return z + s * (d - 0.06);
    }
    return null;
  }
  // about 13 by 4 m: low trays with stools and high tables with black chairs in turn, a hookah at each, parasols, bulbs above
  hookahCafe(x, z, ry, { sets = 5, step = 2.6, people = true } = {}) {
    const o = this.at(x, z, ry),
      W = (sets - 1) / 2;
    this.sit ||= [];
    const smoker = (X, Z, r, h, hx, hz, i, dir) => {
      if (!people) return o.hookah(hx, hz, i, dir + 2.6);
      const [a, b] = o.hand(X, Z, r, h);
      o.hookah(hx, hz, i, dir, a, b);
      o.sit.push({ s: o.seats[o.seats.length - 1], hose: 1 });
    };
    for (let i = 0; i < sets; i++) {
      const X = (i - W) * step,
        Z = i % 2 ? 2.75 : 1.75;
      if (i % 2) {
        const h = o.table(X, Z, '#2f2b28');
        o.chair(X + 0.7, Z - 0.05, -PI / 2);
        if (i === 1) o.sit.push({ s: o.seats.at(-1) });
        o.chair(X + 0.05, Z - 0.72, 0);
        o.chair(X - 0.7, Z + 0.05, PI / 2);
        if (i === 1) {
          o.sheshbesh(X, Z, h, PI / 2);
          smoker(X - 0.7, Z + 0.05, PI / 2, 0.45, X - 0.42, Z + 0.72, i, 0.2);
        } else {
          o.tea(X, Z, h, i);
          o.hookah(X - 0.45, Z + 0.68, i, 1);
        }
        o.parasol(X + 0.15, Z + 0.95, i === 1 ? '#d9cdb4' : '#8f3a2c');
      } else {
        o.tray(X, Z, i);
        const c = i ? '#5a3520' : '#7a4a28',
          at = (a) => [X + Math.cos(a) * 0.74, Z + Math.sin(a) * 0.74, PI * 1.5 - a];
        for (const a of [2.5, 4.3]) o.stool(...at(a), c);
        if (i !== 2) o.sit.push({ s: o.seats.at(-1) });
        const q = at(0.35);
        o.stool(...q, c);
        const hx = X + Math.cos(1.45) * 0.78,
          hz = Z + Math.sin(1.45) * 0.78;
        if (i !== 4) smoker(...q, 0.36, hx, hz, i, 0.4);
        else o.hookah(hx, hz, i, 3.2);
      }
    }
    for (let i = 0; i < 3; i++) {
      const X = (i - 1) * step * 1.5,
        w = o.face(X, 1.2, -1) ?? 0;
      o.lantern(X, 2.55, w + 0.42, 1.15 + 0.2 * (i % 2), i);
      o.add('mat', rod([X, 3.1, w], [X, 3.1, w + 0.44], 0.012, 6), IRON);
    }
    for (let i = 0; i < 4; i++) {
      const X = (i - 1.5) * step * 1.15,
        a = o.face(X, 1.2, -1),
        b = o.face(X + 0.8, 1.2, 1);
      if (a !== null && b !== null) o.string(o.P(X, 4, a).toArray(), o.P(X + 0.8, 4.3, b).toArray(), 0.6);
    }
    return this;
  }
  // people at the tables, smokers first: their mouthpieces are in the air and need a hand. make(i) returns a dressed person (js/people.js); call after hookahCafe()
  people(make, n = 6) {
    this.who = (this.sit || [])
      .sort((a, b) => !!b.hose - !!a.hose)
      .slice(0, Math.max(n, 3))
      .map((q, i) => {
        const p = make(i),
          [x, y, z, ry, h] = q.s;
        for (const o of [p.comp, p.bow]) if (o) o.visible = false;
        for (const o of p.m.children) if (o.position.z < -0.2) o.visible = false; // instruments and the urn on the back stay at home
        p.m.position.set(x, y, z);
        p.m.rotation.y = ry;
        this.sitDown(p, q, h, 0);
        return { p, q, h };
      });
    return this;
  }
  sitDown(p, q, h, dt) {
    const y = h + 0.12;
    p.pose(dt || 0.016, 0, false, !q.hose);
    p.sit(y);
    p.m.updateMatrixWorld(true);
    if (q.hose) {
      p.reach('R', [-0.13, y + 0.385, 0.245], [-1, -0.7, -0.1], [0.45, 0.3, 0.85], [0.85, -0.2, -0.3], 0.95);
      p.reach('L', [0.15, y + 0.07, 0.36], [1, -0.2, -0.5], [-0.15, -0.2, 1], [0, -1, -0.2], 0.2);
    } else p.reach('L', [0.13, y + 0.07, 0.38], [1, -0.2, -0.5], [-0.15, -0.2, 1], [0, -1, -0.2], 0.25);
  }
  // every frame; c = position of the player
  update(dt, c) {
    for (const { p, q, h } of this.who || []) {
      const d = Math.hypot(p.m.position.x - c.x, p.m.position.z - c.z);
      p.m.visible = d < 75;
      if (d < 28) this.sitDown(p, q, h, dt);
    }
  }

  done() {
    const { scene, low, B } = this,
      N =
        'float jh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float jv(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(jh(i),jh(i+vec3(1,0,0)),f.x),mix(jh(i+vec3(0,1,0)),jh(i+vec3(1,1,0)),f.x),f.y),mix(mix(jh(i+vec3(0,0,1)),jh(i+vec3(1,0,1)),f.x),mix(jh(i+vec3(0,1,1)),jh(i+vec3(1,1,1)),f.x),f.y),f.z); }';
    const mesh = (k, m, cast = true) => {
      if (!B[k].length) return;
      (this.meshes ||= []).push(
        ...tiers(scene, mergeGeometries(B[k].map((g) => (g.index ? g.toNonIndexed() : g))), m, 'jaffa-' + k, {
          cast,
          far: low ? 70 : 140,
        }),
      );
    };
    // worn paint and wood: scratches near the ground, uneven tone
    mesh(
      'mat',
      std(
        { vertexColors: true, roughness: 0.72, side: THREE.DoubleSide },
        {
          key: 'jaffamat',
          fHead: N,
          color:
            'vec3 jp=cameraPosition+vFogW; float ja=jv(jp*9.), jb=jv(jp*vec3(70.,18.,70.)); diffuseColor.rgb*=.8+.22*ja+.18*jb;',
          rough: 'roughnessFactor=clamp(roughnessFactor+.25*(jb-.5),.35,1.);',
        },
      ),
    );
    mesh('shine', std({ vertexColors: true, roughness: 0.24, metalness: 0.35 }, { ...SHINE, key: 'jaffashine' }));
    mesh(
      'tray',
      std(
        { map: canvasTex(512, 512, (g) => this.engrave(g)), vertexColors: true, roughness: 0.34, metalness: 0.45 },
        { ...SHINE, key: 'jaffatray' },
      ),
      false,
    );
    if (B.cloth.length) {
      const t = canvasTex(1024, 1024, (g) => this.weave(g));
      t.anisotropy = 4;
      mesh(
        'cloth',
        std({ map: t, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }, { key: 'jaffacloth' }),
      );
    }
    mesh(
      'glow',
      patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
        key: 'jaffaglow',
        color: 'diffuseColor.rgb*=.55+uNight*1.9;',
      }),
      false,
    );
    if (this.bulbs.length) {
      const b = this.bulbs,
        m = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.032, 8, 6),
          patch(new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), {
            key: 'jaffabulb',
            color: 'diffuseColor.rgb*=.8+uNight*3.;',
          }),
          b.length / 3,
        ),
        o = new THREE.Matrix4();
      for (let i = 0; i < m.count; i++) m.setMatrixAt(i, o.makeTranslation(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]));
      m.computeBoundingSphere();
      scene.add(m);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.wires, 3));
      scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#221e1a' })));
    }
    // a thin thread of smoke over every bowl, always turned to the viewer
    if (this.smoke.length && !low) {
      const L = this.smoke,
        g = new THREE.InstancedBufferGeometry(),
        q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
      g.index = q.index;
      g.setAttribute('position', q.attributes.position);
      g.setAttribute('uv', q.attributes.uv);
      g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 3));
      g.instanceCount = L.length;
      const m = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { uTime: U.uTime, uNight: U.uNight },
          vertexShader:
            'attribute vec3 at; varying vec2 q; varying float s; void main(){ q=uv; s=at.x*3.7+at.z*1.9; vec3 d=normalize(vec3(cameraPosition.z-at.z,0.,at.x-cameraPosition.x)); vec3 p=at+d*position.x*.24+vec3(0.,position.y*.7,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
          fragmentShader:
            'uniform float uTime,uNight; varying vec2 q; varying float s; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*4375.5); } float n(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ float t=uTime*.35; float c=(n(vec2(q.y*3.-t*2.,s))-.5)*.5*q.y+(n(vec2(q.y*8.-t*4.,s+7.))-.5)*.16*q.y; float w=.03+.2*q.y; float a=smoothstep(w,0.,abs(q.x-.5-c)); a*=.35+.65*n(vec2(q.x*7.,q.y*6.-t*5.)); a*=smoothstep(0.,.06,q.y)*(1.-smoothstep(.35,1.,q.y)); gl_FragColor=vec4(mix(vec3(.72,.73,.76),vec3(.5,.52,.6),uNight),a*.34); }',
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = 4;
      scene.add(m);
    }
    return this;
  }
  // eight woven cloths side by side: stripes, checks of a keffiyeh, bands with diamonds; threads and fringe
  weave(g) {
    const r = this.r,
      W = 128,
      H = 1024,
      C = [
        ['#7d2430', '#d9b36a', '#2b2a33'],
        ['#29486b', '#d8cdb6', '#8d5a3a'],
        ['#ddd6c6', '#2a2a2e', '#2a2a2e'],
        ['#2f6660', '#d8a05a', '#e4d9c2'],
        ['#6d3a5c', '#caa2a0', '#e0cfae'],
        ['#b8703a', '#59262a', '#e6d3a8'],
        ['#ddd6c6', '#96222b', '#96222b'],
        ['#8f8a7c', '#d9d1bd', '#4c4a48'],
      ];
    C.forEach(([a, b, c], i) => {
      const x0 = i * W;
      g.fillStyle = a;
      g.fillRect(x0, 0, W, H);
      if (i === 2 || i === 6) {
        g.fillStyle = b;
        for (let y = 60; y < H; y += 11)
          for (let x = 0; x < W; x += 11) {
            if ((x / 11 + ((y / 11) | 0)) % 2) g.fillRect(x0 + x, y, 7, 7);
          }
        for (let y = 40; y < H; y += 330) {
          g.fillRect(x0, y, W, 9);
          g.fillRect(x0, y + 16, W, 4);
        }
      } else
        for (let y = 20; y < H;) {
          const h = 3 + r() * 20,
            k = r();
          g.fillStyle = k < 0.45 ? b : k < 0.7 ? c : a;
          g.fillRect(x0, y, W, h);
          if (k > 0.62 && k < 0.8) {
            g.fillStyle = b;
            for (let x = 0; x < W; x += 16) {
              g.beginPath();
              g.moveTo(x0 + x, y + h / 2);
              g.lineTo(x0 + x + 8, y - 2);
              g.lineTo(x0 + x + 16, y + h / 2);
              g.lineTo(x0 + x + 8, y + h + 2);
              g.fill();
            }
          }
          y += h + 4 + r() * 60;
        }
    });
    for (let y = 0; y < H; y += 2) {
      g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,245,220'},${0.04 + r() * 0.09})`;
      g.fillRect(0, y, 1024, 1);
    }
    for (let x = 0; x < 1024; x += 2) {
      g.fillStyle = `rgba(0,0,0,${r() * 0.14})`;
      g.fillRect(x, 0, 1, H);
    }
  }
  // rosette, rings and arcs of an engraved tray
  engrave(g) {
    g.fillStyle = '#c9974a';
    g.fillRect(0, 0, 512, 512);
    const r = this.r;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '70,40,10' : '255,230,170'},${r() * 0.1})`;
      g.fillRect(r() * 512, r() * 512, 1 + r() * 30, 1);
    }
    g.translate(256, 256);
    g.strokeStyle = 'rgba(70,38,8,.75)';
    for (const [R, w] of [
      [248, 3],
      [236, 1.5],
      [196, 2],
      [188, 1],
      [120, 2],
      [112, 1],
      [40, 2],
    ]) {
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, R, 0, 7);
      g.stroke();
    }
    g.lineWidth = 1.6;
    const star = (n, a, b, k) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * 2 * PI);
        g.beginPath();
        g.moveTo(0, -a);
        g.quadraticCurveTo(k, -(a + b) / 2, 0, -b);
        g.quadraticCurveTo(-k, -(a + b) / 2, 0, -a);
        g.stroke();
        g.restore();
      }
    };
    star(16, 42, 110, 22);
    star(32, 122, 186, 16);
    star(16, 122, 186, 30);
    star(48, 199, 233, 9);
    star(8, 4, 38, 14);
    g.fillStyle = 'rgba(70,38,8,.55)';
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 2 * PI;
      g.beginPath();
      g.arc(Math.cos(a) * 216, Math.sin(a) * 216, 2.6, 0, 7);
      g.fill();
    }
  }
}

// everything at its place for the first walk: the café by the flea market, the corner of the Clock Square. make(i) returns a dressed person
export function jaffa(scene, G, { low = false, make } = {}) {
  const k = new Jaffa(scene, G, { low });
  k.hookahCafe(-149.5, -249.5, 0.6435, { people: !!make });
  // west front of house 4851, seen from the square: cloth, fruit, two iron chairs, cables above the arches
  const ry = Math.atan2(-0.94, -0.34);
  k.at(-187.2, -310.2, ry);
  k.scarves(1.6, 0, 0, 1.6);
  k.crates(-1.7, -0.25, 0, 3);
  k.strip(3.9, 0.5, 0.3, CHAIRS[0]);
  k.strip(4.9, 0.7, -0.35, CHAIRS[1]);
  k.cables([-183.45, -317.6], [-188.05, -305.2], 4.75);
  if (make) k.people(make, low ? 3 : 6);
  return k.done();
}
