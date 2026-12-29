// Inside of a Red Line tram, modelled after free photographs taken on board (listed in the credits): white panels, light blue doors,
// steel poles with red grips, red strap loops, blue seats with red rims, dark line maps over the doors, black bellows between the cars.
// One module is 6.5 m long, z runs along the car, the floor is at FLOOR.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch } from './env.js';
import { skin } from './skin.js';

export const N = 5,
  GAP = 6.5,
  FLOOR = 0.38;
const TOP = 2.72,
  W = 1.24,
  E = GAP / 2;
const WHITE = '#a58a5e',
  STEEL = '#b07a30',
  RED = '#7a1f2c',
  BLUE = '#4a1a34',
  DOOR = '#2c5a50',
  DARK = '#3a2214';
// windows and doors sit where the outer shell has them: [centre, half width, bottom, top]
const OPEN = {
  mid: [
    [-1.87, 0.92, 1.22, 2.42],
    [0, 0.7, FLOOR, 2.42],
    [1.87, 0.92, 1.22, 2.42],
  ],
  cab: [
    [-2.28, 0.66, 1.22, 2.42],
    [-0.7, 0.7, FLOOR, 2.42],
    [0.72, 0.5, 1.22, 2.42],
  ],
};
const DOORZ = { mid: 0, cab: -0.7 },
  CABZ = 1.42;

function parts() {
  const P = [],
    push = (g, c) => {
      g = g.index ? g.toNonIndexed() : g;
      const k = new THREE.Color(c),
        n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      g.deleteAttribute('uv');
      P.push(g);
    };
  const box = (x, y, z, a, b, c, col, rx = 0, rz = 0) =>
    push(new THREE.BoxGeometry(a, b, c).rotateX(rx).rotateZ(rz).translate(x, y, z), col);
  const tube = (pts, r, col, n = 24, closed = false) =>
    push(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          pts.map((p) => new THREE.Vector3(...p)),
          closed,
        ),
        n,
        r,
        7,
        closed,
      ),
      col,
    );
  const pole = (x, z, y0, y1, col = STEEL, r = 0.018) =>
    push(new THREE.CylinderGeometry(r, r, y1 - y0, 10).translate(x, (y0 + y1) / 2, z), col);
  return { P, push, box, tube, pole };
}
// a frame across the car with a rounded opening
function portal(outer, w, y1, z, d, r = 0.34) {
  const s = new THREE.Shape(
      [
        [-outer, FLOOR],
        [outer, FLOOR],
        [outer, 2.9],
        [-outer, 2.9],
      ].map((p) => new THREE.Vector2(...p)),
    ),
    h = new THREE.Path();
  h.moveTo(-w, FLOOR);
  h.lineTo(-w, y1 - r);
  h.quadraticCurveTo(-w, y1, -w + r, y1);
  h.lineTo(w - r, y1);
  h.quadraticCurveTo(w, y1, w, y1 - r);
  h.lineTo(w, FLOOR);
  s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z);
}
function build(kind) {
  const { P, push, box, tube, pole } = parts(),
    glass = [],
    cab = kind === 'cab',
    z1 = cab ? CABZ : 2.93,
    z0 = -2.93,
    op = OPEN[kind],
    dz = DOORZ[kind];
  box(0, FLOOR - 0.03, (z0 - 0.32 + (cab ? z1 : E)) / 2, 2.44, 0.06, (cab ? z1 : E) - z0 + 0.32, '#4a3020');
  box(0, TOP + 0.03, (z0 + z1) / 2, 2.5, 0.06, z1 - z0, '#1c2c50'); // floor and ceiling
  for (const s of [-1, 1]) {
    const wall = (a, b, y0, y1, col = WHITE) =>
      box(s * (W + 0.03), (y0 + y1) / 2, (a + b) / 2, 0.08, y1 - y0, b - a, col);
    let at = z0;
    for (const [c, h, y0, y1] of op) {
      wall(at, c - h, FLOOR, TOP);
      if (y0 > FLOOR) wall(c - h, c + h, FLOOR, y0);
      wall(c - h, c + h, y1, TOP);
      at = c + h;
    }
    wall(at, z1, FLOOR, TOP);
    for (const [c, h, y0, y1] of op) {
      {
        const n = y0 > FLOOR && h > 0.8 ? 2 : 1,
          hw = h / n;
        for (let i = 0; i < n; i++) {
          const m = c - h + hw * (2 * i + 1),
            q = new THREE.Shape();
          q.moveTo(-hw, y1 - hw * 0.8);
          q.absellipse(0, y1 - hw * 0.8, hw, hw * 0.78, Math.PI, 0, true);
          q.lineTo(hw, y1);
          q.lineTo(-hw, y1);
          q.closePath();
          push(
            new THREE.ExtrudeGeometry(q, { depth: 0.05, bevelEnabled: false, curveSegments: 14 })
              .rotateY(Math.PI / 2)
              .translate(s > 0 ? W - 0.035 : -W - 0.015, 0, m),
            y0 > FLOOR ? DARK : DOOR,
          );
          if (i) box(s * (W - 0.01), (y0 + y1) / 2, c, 0.05, y1 - y0, 0.06, DARK);
        }
      }
      glass.push(
        new THREE.PlaneGeometry(h * 2, y1 - y0).rotateY((-s * Math.PI) / 2).translate(s * (W + 0.03), (y0 + y1) / 2, c),
      );
      if (y0 > FLOOR) {
        for (const q of [-1, 1]) box(s * (W - 0.02), (y0 + y1) / 2, c + q * h, 0.03, y1 - y0 + 0.06, 0.05, DARK);
        for (const y of [y0, y1]) box(s * (W - 0.02), y, c, 0.03, 0.05, h * 2, DARK);
        continue;
      }
      for (const q of [-1, 1]) {
        const m = c + (q * h) / 2;
        for (const [y, k] of [
          [FLOOR + 0.08, 0.16],
          [1.36, 0.1],
          [y1 - 0.05, 0.1],
        ])
          box(s * W, y, m, 0.05, k, h - 0.02, DOOR);
        for (const e of [-1, 1]) box(s * W, (FLOOR + y1) / 2, m + e * (h / 2 - 0.05), 0.05, y1 - FLOOR, 0.09, DOOR);
        box(s * (W - 0.03), 1.85, c + q * 0.06, 0.01, 0.34, 0.05, '#22262b');
        for (const y of [1.98, 1.86, 1.74])
          box(s * (W - 0.037), y, c + q * 0.06, 0.006, 0.07, 0.04, y > 1.9 ? '#d9b23a' : '#c9cccd');
      }
      box(s * (W - 0.03), (FLOOR + y1) / 2, c, 0.05, y1 - FLOOR, 0.035, '#0f1113'); // rubber between the leaves
      for (const q of [-1, 1]) {
        const Z = c + q * (h + 0.13);
        box(s * (W - 0.06), 1.55, Z, 0.16, 2.34, 0.2, WHITE);
        pole(s * (W - 0.2), Z, 0.78, 2.02);
        pole(s * (W - 0.2), Z, 1.3, 1.78, RED, 0.022);
        for (const y of [0.8, 2]) box(s * (W - 0.13), y, Z, 0.16, 0.05, 0.06, STEEL);
      }
      box(s * (W - 0.13), 1.62, c - h - 0.13, 0.03, 0.26, 0.13, RED);
      box(s * (W - 0.36), FLOOR + 0.004, c, 0.5, 0.008, h * 2 + 0.3, '#6b4a2a');
      for (let i = 0; i < 9; i++) box(s * (W - 0.13 - i * 0.055), FLOOR + 0.01, c, 0.012, 0.008, h * 2 + 0.3, STEEL); // emergency handle, ribbed threshold
    }
    // sloping panel under the ceiling, strip light, strap rail
    box(s * (W - 0.1), 2.6, (z0 + z1) / 2, 0.34, 0.04, z1 - z0, '#8a6a3a', 0, s * 0.85);
    box(s * 0.72, TOP - 0.012, (z0 + z1) / 2, 0.17, 0.02, z1 - z0, '#ffffff');
    box(s * 0.59, TOP - 0.01, (z0 + z1) / 2, 0.02, 0.03, z1 - z0, STEEL);
    const a = z0 + 0.35,
      b = z1 - 0.3;
    tube(
      [
        [s * 0.62, TOP, a],
        [s * 0.62, 2.42, a + 0.04],
        [s * 0.62, 2.36, a + 0.16],
        [s * 0.62, 2.36, 0],
        [s * 0.62, 2.36, b - 0.16],
        [s * 0.62, 2.42, b - 0.04],
        [s * 0.62, TOP, b],
      ],
      0.018,
      STEEL,
      40,
    );
    for (let z = a + 1.2; z < b - 0.6; z += 1.4) pole(s * 0.62, z, 2.36, TOP);
    for (let z = a + 0.4; z < b - 0.25; z += 0.37) {
      box(s * 0.62, 2.33, z, 0.045, 0.1, 0.035, RED);
      box(s * 0.62, 2.27, z, 0.05, 0.035, 0.04, '#d9d4cc');
      tube(
        [
          [s * 0.62, 2.26, z],
          [s * 0.62, 2.14, z - 0.035],
          [s * 0.62, 2.03, z - 0.06],
          [s * 0.62, 1.985, z],
          [s * 0.62, 2.03, z + 0.06],
          [s * 0.62, 2.14, z + 0.035],
        ],
        0.009,
        RED,
        22,
        true,
      );
    }
    // seats: along the wall under the windows of a middle car, facing forward behind the driver
    if (!cab)
      for (const c of [-1.87, 1.87]) {
        box(s * 0.98, 0.5, c, 0.5, 0.2, 1.72, '#4a2a18');
        for (let i = -1; i <= 1; i++) {
          box(s * 0.95, 0.84, c + i * 0.5, 0.5, 0.07, 0.46, BLUE);
          box(s * 1.17, 1.09, c + i * 0.5, 0.07, 0.5, 0.46, BLUE, 0, -s * 0.12);
        }
        box(s * 0.95, 0.79, c, 0.53, 0.05, 1.52, WHITE);
        for (const q of [-1, 1]) {
          const Z = c + q * 0.8;
          tube(
            [
              [s * 1.2, 0.8, Z],
              [s * 0.85, 0.78, Z],
              [s * 0.64, 0.84, Z],
              [s * 0.66, 1.0, Z],
              [s * 0.85, 1.09, Z],
              [s * 1.2, 1.12, Z],
            ],
            0.024,
            RED,
            22,
            true,
          );
          box(s * 0.95, 0.8, Z, 0.5, 0.05, 0.04, WHITE);
        }
      }
    else {
      box(s * 0.82, 0.54, -2.2, 0.84, 0.3, 0.8, '#4a2a18');
      box(s * 0.82, 0.86, -2.12, 0.82, 0.1, 0.46, BLUE);
      box(s * 0.82, 1.22, -2.4, 0.82, 0.68, 0.08, BLUE, -0.1);
      box(s * 0.82, 1.6, -2.45, 0.82, 0.14, 0.09, DARK, -0.1);
      for (const [a, b] of [
        [
          [0.46, 1.64],
          [0.49, 1.93],
        ],
        [
          [0.49, 1.93],
          [0.8, 1.64],
        ],
        [
          [0.8, 1.64],
          [0.46, 1.64],
        ],
      ])
        push(
          new THREE.CapsuleGeometry(0.021, Math.hypot(b[0] - a[0], b[1] - a[1]), 3, 8)
            .rotateZ(-s * Math.atan2(b[0] - a[0], b[1] - a[1]))
            .translate((s * (a[0] + b[0])) / 2, (a[1] + b[1]) / 2, -2.46),
          RED,
        );
      box(s * 0.95, 0.79, 0.72, 0.5, 0.06, 0.84, WHITE);
      for (const i of [-0.5, 0.5]) {
        box(s * 0.95, 0.84, 0.72 + i * 0.42, 0.5, 0.07, 0.4, BLUE);
        box(s * 1.17, 1.09, 0.72 + i * 0.42, 0.07, 0.5, 0.4, BLUE, 0, -s * 0.12);
      }
      tube(
        [
          [s * 1.2, 0.8, 0.27],
          [s * 0.85, 0.78, 0.27],
          [s * 0.64, 0.84, 0.27],
          [s * 0.66, 1.0, 0.27],
          [s * 0.85, 1.09, 0.27],
          [s * 1.2, 1.12, 0.27],
        ],
        0.024,
        RED,
        22,
        true,
      );
    }
  }
  for (let z = z0 + 0.5; z < z1; z += 0.8) {
    tube(
      [
        [-W, 2.5, z],
        [-0.7, TOP - 0.03, z],
        [0, TOP - 0.015, z],
        [0.7, TOP - 0.03, z],
        [W, 2.5, z],
      ],
      0.014,
      STEEL,
      16,
    );
  }
  // steel post with a looped grip in the middle of the entrance, oval ceiling lamp
  pole(0, dz, FLOOR, TOP);
  push(new THREE.CylinderGeometry(0.03, 0.055, 0.08, 12).translate(0, FLOOR + 0.04, dz), STEEL);
  const loop = [
    [0, 1.2, -0.0],
    [0, 1.24, 0.07],
    [0, 1.45, 0.085],
    [0, 1.75, 0.085],
    [0, 1.94, 0.07],
    [0, 1.98, 0],
    [0, 1.94, -0.07],
    [0, 1.75, -0.085],
    [0, 1.45, -0.085],
    [0, 1.24, -0.07],
  ].map((p) => [p[0], p[1], p[2] + dz]);
  tube(loop, 0.016, STEEL, 40, true);
  for (const q of [-1, 1]) pole(0, dz + q * 0.085, 1.44, 1.76, RED, 0.021);
  // ring lamp in the middle of the ceiling: a glowing ring in a grey rim
  {
    const Z = dz + (cab ? 1.1 : 1.6),
      ring = (a, b, h, y, c) => {
        const q = new THREE.Shape();
        q.absarc(0, 0, b, 0, 7, false);
        const o = new THREE.Path();
        o.absarc(0, 0, a, 0, 7, true);
        q.holes.push(o);
        push(
          new THREE.ExtrudeGeometry(q, { depth: h, bevelEnabled: false, curveSegments: 28 })
            .rotateX(Math.PI / 2)
            .translate(0, y, Z),
          c,
        );
      };
    ring(0.2, 0.33, 0.05, TOP, '#ffffff');
    ring(0.33, 0.39, 0.06, TOP, STEEL);
    ring(0.17, 0.2, 0.06, TOP, STEEL);
  }
  // bellows: white portal, then black ribs up to the middle of the joint
  for (const e of cab ? [-1] : [-1, 1]) {
    push(portal(1.3, 0.86, 2.42, e > 0 ? 2.93 : -2.99, 0.06), WHITE);
    for (let i = 0; i < 6; i++)
      push(
        portal(1.2, 0.84 + (i % 2) * 0.035, 2.4 + (i % 2) * 0.035, e > 0 ? 2.99 + i * 0.045 : -3.03 - i * 0.045, 0.04),
        i % 2 ? '#24150c' : '#5a3a24',
      );
    for (const k of [2.93, 3.2]) box(0, FLOOR + 0.004, e * k, 1.75, 0.01, 0.07, STEEL);
    for (const s of [-1, 1]) {
      pole(s * 0.8, e * 2.86, 0.85, 1.95);
      pole(s * 0.8, e * 2.86, 1.25, 1.7, RED, 0.022);
    }
  }
  if (cab) {
    box(0, 1.05, CABZ + 0.03, 2.5, 1.34, 0.06, WHITE);
    box(0, 2.6, CABZ + 0.03, 2.5, 0.3, 0.06, WHITE);
    for (const x of [-1.18, -0.42, 0.42, 1.18]) box(x, 2.08, CABZ + 0.03, 0.1, 0.78, 0.06, WHITE);
    glass.push(new THREE.PlaneGeometry(2.4, 0.78).translate(0, 2.08, CABZ + 0.03));
    box(0, 1.0, 2.2, 1.9, 0.3, 0.5, '#2b2e32');
    for (const s of [-1, 1]) {
      box(s * 1.2, 0.8, 2.0, 0.06, 0.9, 1.15, WHITE);
      box(s * 1.13, 1.9, 2.52, 0.07, 1.5, 0.09, DARK, -0.25);
    }
    box(0, 2.68, 2.0, 2.3, 0.08, 1.2, '#1c2c50');
    box(0.0, 0.9, 1.85, 0.5, 0.8, 0.12, '#33363a');
    glass.push(new THREE.PlaneGeometry(2.1, 1.5).rotateX(-0.25).translate(0, 1.95, 2.55));
  }
  return { solid: mergeGeometries(P), glass: mergeGeometries(glass.map((g) => g.toNonIndexed())) };
}
// signs share one picture: next stop screen, line map, stickers
function signGeo(kind) {
  const G = [],
    q = (w, h, x, y, z, ry, u, tilt = 0) => {
      const g = new THREE.PlaneGeometry(w, h),
        t = g.attributes.uv;
      for (let i = 0; i < 4; i++) t.setXY(i, u[0] + t.getX(i) * (u[2] - u[0]), 1 - u[3] + t.getY(i) * (u[3] - u[1]));
      G.push(g.rotateX(tilt).rotateY(ry).translate(x, y, z).toNonIndexed());
    };
  const A = [0, 0, 0.5, 0.3],
    M = [0, 0.32, 1, 0.5],
    D = [0.5, 0, 1, 0.12],
    S1 = [0, 0.55, 0.12, 0.8],
    S2 = [0.14, 0.55, 0.26, 0.8],
    S3 = [0.28, 0.55, 0.4, 0.95],
    S4 = [0.42, 0.55, 0.54, 0.95],
    dz = DOORZ[kind],
    z = kind === 'cab' ? 0.55 : 1.25;
  for (const e of [-1, 1]) q(0.72, 0.22, 0, 2.5, z + e * 0.03, e < 0 ? Math.PI : 0, A);
  if (kind === 'mid') q(0.62, 0.09, 0, 2.52, 2.92, Math.PI, D);
  q(0.62, 0.09, 0, 2.52, -2.92, 0, D);
  for (const s of [-1, 1]) {
    const r = (-s * Math.PI) / 2;
    q(1.36, 0.245, s * (W - 0.125), 2.575, dz, r, M, 0.72);
    q(0.13, 0.15, s * (W - 0.015), 1.92, dz + s * 0.915, r, S1);
    q(0.13, 0.15, s * (W - 0.015), 1.74, dz + s * 0.915, r, S2);
    q(0.1, 0.22, s * (W - 0.145), 1.92, dz - 0.83, r, S3);
    q(0.12, 0.22, s * (W - 0.145), 1.86, dz + 0.83, r, S4);
  }
  return mergeGeometries(G);
}

export class Saloon {
  constructor(scene, low, stops) {
    this.warm = { value: 0 };
    this.line = stops
      .slice()
      .sort((a, b) => a.z - b.z)
      .map((q) => q.he);
    const m = std(
      { vertexColors: true, roughness: 0.5 },
      {
        key: 'saloon3',
        uniforms: { uWarm: this.warm },
        vHead: 'varying vec3 vP;',
        vMain: 'vP=position;',
        fHead:
          'uniform float uWarm; varying vec3 vP; float sh2(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*437.5); }',
        color:
          'vec3 k=diffuseColor.rgb; if(vP.y<.386&&vP.y>.36) { diffuseColor.rgb*=.96+.1*sh2(vP.xz*60.); diffuseColor.rgb+=.1*step(.985,sh2(vP.xz*110.)); } if(k.b>k.r*2.6&&k.b>.1&&k.b<.3) { vec2 sp=vP.zy*vec2(46.,60.)+vP.x*46.; diffuseColor.rgb*=.8+.45*step(.55,sh2(sp)); }',
        rough: 'if(abs(k.r-.434)<.01&&abs(k.g-.195)<.01) roughnessFactor=.22;',
        emissive:
          'totalEmissiveRadiance+=diffuseColor.rgb*(.07+.38*uNight+uWarm*uNight*vec3(1.15,.82,.5)); if(min(k.r,min(k.g,k.b))>.98) totalEmissiveRadiance+=vec3(.6,.4,.19)*(1.+uNight);',
      },
    );
    const gm = std(
      {
        color: '#9fb4bb',
        roughness: 0.06,
        metalness: 0.1,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      },
      { key: 'saloonglass' },
    );
    this.cv = document.createElement('canvas');
    this.cv.width = 1024;
    this.cv.height = 1024;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    const sm = patch(new THREE.MeshBasicMaterial({ map: this.tex, side: THREE.FrontSide }), {
      key: 'saloonsign',
      color: 'diffuseColor.rgb*=.95;',
    });
    this.M = [];
    for (const [k, n] of [
      ['mid', N - 2],
      ['cab', 2],
    ]) {
      const g = build(k);
      for (const [geo, mat, sh] of [
        [g.solid, m, true],
        [g.glass, gm, false],
        [signGeo(k), sm, false],
      ]) {
        const o = new THREE.InstancedMesh(geo, mat, n);
        o.castShadow = false;
        o.receiveShadow = sh;
        /* the hull casts the shadow of the whole tram */ o.frustumCulled = false;
        o.visible = false;
        if (mat === gm) o.renderOrder = 3;
        scene.add(o);
        this.M.push([k, o]);
      }
    }
    this.scene = scene;
    this.n = low ? 4 : 9;
    this.o = new THREE.Object3D();
    this.folk = null;
    this.text = '';
  }
  draw(next, to, here) {
    const id = next.he + to.he + here;
    if (id === this.text) return;
    this.text = id;
    const g = this.cv.getContext('2d'),
      T = (t, x, y, s, c, al = 'center', w = 700, mw) => {
        g.font = `${w} ${s}px Rubik,Arial,sans-serif`;
        g.fillStyle = c;
        g.textAlign = al;
        g.textBaseline = 'middle';
        g.fillText(t, x, y, mw);
      };
    g.fillStyle = '#e9eaea';
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = '#1b2350';
    g.fillRect(0, 0, 512, 308);
    const row = (y, h, t, c, bg, s) => {
      g.fillStyle = bg;
      g.fillRect(14, y, 330, h);
      T(t, 179, y + h / 2 + 2, s, c, 'center', 700, 316);
    };
    T(here ? 'תחנה נוכחית · Current stop' : 'התחנה הבאה · Next stop', 179, 30, 24, '#fff', 'center', 500, 320);
    row(52, 52, next.he, '#1b2350', '#fff', 38);
    row(108, 42, next.en, '#1b2350', '#fff', 28);
    T('יעד הרכבת · Destination', 179, 178, 24, '#fff', 'center', 500, 320);
    row(200, 48, to.he, '#1b2350', '#fff', 34);
    row(252, 40, to.en, '#1b2350', '#fff', 26);
    g.strokeStyle = '#7fd0ea';
    g.lineWidth = 7;
    for (const k of [62, 42, 22]) {
      g.beginPath();
      g.moveTo(428, 150 - k);
      g.lineTo(428 + k, 150);
      g.lineTo(428, 150 + k);
      g.lineTo(428 - k, 150);
      g.closePath();
      g.stroke();
    }
    g.fillStyle = '#0b0c0e';
    g.fillRect(512, 0, 512, 123);
    T(next.he + ' · ' + next.en, 768, 64, 48, '#ffa31a', 'center', 600, 490); // amber display
    g.fillStyle = '#20263a';
    g.fillRect(0, 328, 1024, 184);
    g.strokeStyle = '#d3202e';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(40, 440);
    g.lineTo(984, 440);
    g.stroke();
    T('הקו האדום · Red Line · الخط الأحمر', 512, 356, 28, '#fff', 'center', 600);
    this.line.forEach((t, i) => {
      const x = 512 + (i - (this.line.length - 1) / 2) * 300,
        on = t === next.he;
      g.fillStyle = on ? '#ffd23a' : '#fff';
      g.beginPath();
      g.arc(x, 440, on ? 13 : 9, 0, 7);
      g.fill();
      T(t, x, 402, 27, on ? '#ffd23a' : '#fff', 'center', 600, 280);
    });
    const st = (x, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, 563, w, h);
    };
    st(0, 123, 256, '#1464b4');
    st(143, 123, 256, '#1464b4');
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = 9;
    g.beginPath();
    g.arc(70, 660, 34, 3.4, 7.2);
    g.stroke();
    g.beginPath();
    g.arc(70, 664, 14, 3, 7.5);
    g.stroke();
    T('T', 92, 770, 50, '#fff'); // hearing loop
    g.beginPath();
    g.arc(196, 612, 13, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(196, 630);
    g.lineTo(199, 690);
    g.lineTo(234, 690);
    g.lineTo(246, 740);
    g.stroke();
    g.beginPath();
    g.arc(200, 715, 38, 0.5, 4.2);
    g.stroke();
    st(287, 123, 410, '#c01f2c');
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = '#fff';
      g.lineWidth = 6;
      g.strokeRect(312, 600 + i * 122, 72, 84);
    }
    st(430, 123, 410, '#f4f4f2');
    g.fillStyle = '#23262b';
    g.fillRect(430, 563, 123, 40);
    for (let i = 0; i < 14; i++) g.fillRect(442, 622 + i * 24, 60 + ((i * 37) % 40), 7);
    this.tex.needsUpdate = true;
  }
  // free half-width for a walking person at z in a car: benches, posts and bellows narrow the aisle
  static room(z, cab) {
    if (cab) return z < -2.8 ? 0.55 : z < -1.55 ? 0.14 : z < 0.1 ? 0.92 : 0.42;
    const a = Math.abs(z);
    return a > 2.8 ? 0.55 : a > 0.85 ? 0.42 : 0.92;
  }
  show(on, cars, o) {
    for (const [, m] of this.M) m.visible = on;
    if (this.folk) for (const f of this.folk) f.p.m.visible = on;
    if (!on) return;
    const c = { mid: 0, cab: 0 };
    for (const q of cars) {
      const end = q.i === 0 || q.i === N - 1,
        k = end ? 'cab' : 'mid';
      this.o.position.set(q.x, 0.02, q.z);
      this.o.rotation.y = q.ry + (q.i === N - 1 ? Math.PI : 0);
      this.o.updateMatrix();
      for (const [kk, m] of this.M) if (kk === k) m.setMatrixAt(c[k], this.o.matrix);
      c[k]++;
    }
    for (const [, m] of this.M) m.instanceMatrix.needsUpdate = true;
  }
  // nobody's head may fill the picture: a passenger right at the lens (this.eye) is left out. Fellow passengers: most sit on the benches, some stand by the walls
  people(dt, cars) {
    if (!this.folk) {
      const { IN_TRAM: all, dressed } = skin.people,
        S = [
          [1, 0.93, 1.87, 1],
          [1, -0.93, -2.37, 1],
          [2, 0.93, -1.87, 1],
          [2, 0.93, -1.37, 1],
          [2, -0.93, 1.37, 1],
          [3, -0.93, 1.87, 1],
          [3, 0.93, -2.37, 1],
          [3, 1.0, 0.62, 0],
          [2, -1.0, -0.6, 0],
        ];
      this.folk = S.slice(0, this.n).map(([i, x, z, sit], k) => ({
        p: dressed(this.scene, all[k % all.length]),
        i,
        x,
        z,
        sit,
      }));
    }
    for (const f of this.folk) {
      const c = cars[f.i];
      const s = Math.sin(c.ry),
        k = Math.cos(c.ry),
        x = f.sit ? f.x * 0.98 : f.x;
      f.p.m.visible = true;
      f.p.m.position.set(c.x + k * x + s * f.z, FLOOR + 0.02, c.z - s * x + k * f.z);
      f.p.m.rotation.y = c.ry + ((x > 0 ? -1 : 1) * Math.PI) / 2;
      f.p.s.visible = false;
      f.p.pose(dt, 0, false);
      f.p.s.visible = false;
      if (f.sit) f.p.sit(0.56);
      if (f.p.comp) f.p.comp.visible = false;
      const e = this.eye;
      f.p.m.visible = !e || Math.hypot(e.x - f.p.m.position.x, e.z - f.p.m.position.z) > 0.95;
    }
  }
  // --- the player on board. u runs along the whole train (0 = middle of the first car, falling towards the tail), x across it ---
  static car(u) {
    return Math.max(0, Math.min(N - 1, Math.round(-u / GAP)));
  }
  static half(u) {
    const i = Saloon.car(u),
      z = u + i * GAP,
      cab = i === 0 || i === N - 1;
    return Saloon.room(i === N - 1 ? -z : z, cab);
  }
  static walk(p, dx, du) {
    const top = 1.05,
      end = -GAP * (N - 1) - 1.05,
      u = Math.max(end, Math.min(top, p.u + du));
    if (Saloon.half(u) >= Math.min(Math.abs(p.x), 0.3)) p.u = u;
    const h = Saloon.half(p.u);
    p.x += dx;
    p.x = Math.max(-h, Math.min(h, p.x));
  }
  // free space for the lens: the walls and ceiling of the car, tighter in the gangways, stopped by the drivers' cabs
  static lens(x, y, u) {
    const i = Saloon.car(u),
      z = u + i * GAP,
      a = Math.abs(z),
      cab = i === 0 ? z > 1.3 : i === N - 1 ? z < -1.3 : false;
    return !cab && y > 0.75 && (a > 2.78 ? Math.abs(x) < 0.72 && y < 2.3 : Math.abs(x) < 1.0 && y < 2.5);
  }
  static place(cars, x, u, o) {
    const i = Saloon.car(u),
      c = cars[i],
      z = u + i * GAP,
      s = Math.sin(c.ry),
      k = Math.cos(c.ry);
    o.x = c.x + k * x + s * z;
    o.z = c.z - s * x + k * z;
    return c;
  }
}
