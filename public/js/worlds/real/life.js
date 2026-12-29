// Everything that makes the street look lived in and is not architecture: roofs with water heaters and dishes, traffic lights, road signs,
// painted kerbs' posts, bins, scooters, sagging cables. new Life(scene, w, B, G, low). Placement at the crossing of Jerusalem Boulevard
// follows street photographs of 2018 (KartaView contributors, CC BY-SA 4.0), elsewhere open data (signals, houses) and habit.
import { prop, props } from '../../props.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex, U } from '../../env.js';
import { inst, upper, rng, KERB } from '../../city.js';
import { shop } from './shop.js';
import { median } from './median.js';

const geo = (g, col) => {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const c = new THREE.Color(col),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const box = (x, y, z, w, h, d, c) => geo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c),
  cyl = (x, y, z, r, h, c, r2 = r, s = 12) =>
    geo(new THREE.CylinderGeometry(r2, r, h, s).translate(x, y + h / 2, z), c);
const bar = (a, b, r, c, s = 6) => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    d = B.clone().sub(A),
    g = new THREE.CylinderGeometry(r, r, d.length(), s);
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      A.clone().add(B).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
      new THREE.Vector3(1, 1, 1),
    ),
  );
  return geo(g, c);
};
const tube = (p, r, c, n = 12) =>
    geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, 5), c),
  M = mergeGeometries;
const STEEL = '#8b9094',
  DARK = '#1b1d1f';

const inside = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};

function roofs(scene, B, mat, low) {
  // the water heater of nearly every roof in Israel: white tank standing over a tilted dark collector
  const heater = M([
    cyl(0, 0.75, -0.35, 0.29, 1.15, '#e9e8e2', 0.29, 8),
    geo(new THREE.SphereGeometry(0.29, 8, 3).scale(1, 0.3, 1).translate(0, 1.9, -0.35), '#dcdad2'),
    cyl(0, 1.0, -0.35, 0.295, 0.03, '#9aa0a2', 0.295, 8),
    cyl(0, 1.6, -0.35, 0.295, 0.03, '#9aa0a2', 0.295, 8),
    geo(new THREE.BoxGeometry(1.05, 0.07, 1.9).rotateX(0.62).translate(0, 0.72, 0.75), '#10161f'),
    geo(new THREE.BoxGeometry(1.13, 0.05, 1.98).rotateX(0.62).translate(0, 0.69, 0.74), '#9ea3a5'),
    bar([-0.45, 0, -0.2], [-0.45, 1.2, 0], 0.02, '#7a7e80', 4),
    bar([0.45, 0, -0.2], [0.45, 1.2, 0], 0.02, '#7a7e80', 4),
    bar([-0.3, 0, -0.5], [-0.2, 0.8, -0.4], 0.02, '#7a7e80', 4),
    bar([0.3, 0, -0.5], [0.2, 0.8, -0.4], 0.02, '#7a7e80', 4),
    tube(
      [
        [0.29, 1.5, -0.3],
        [0.55, 1.7, -0.1],
        [0.5, 1.25, 0.1],
      ],
      0.016,
      '#2a2c2e',
      3,
    ),
  ]);
  const dp = [];
  for (let i = 0; i <= 3; i++) dp.push(new THREE.Vector2((i / 3) * 0.55, 0.14 * (i / 3) ** 2));
  const D = new THREE.LatheGeometry(dp, 11).rotateX(1.0);
  const back = D.clone();
  {
    const ix = back.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i];
      ix[i] = ix[i + 1];
      ix[i + 1] = t;
    }
    back.computeVertexNormals();
  }
  const dish = M([
    geo(D, '#d9d8d2').translate(0, 1.05, 0),
    geo(back, '#c4c3bd').translate(0, 1.049, 0),
    cyl(0, 0, -0.06, 0.025, 1.05, '#8d9092', 0.025, 6),
    bar([0, 0.75, 0.3], [0, 1.42, 0.42], 0.012, '#77797b', 4),
    box(0, 1.44, 0.43, 0.07, 0.07, 0.1, '#3b3d3f'),
  ]);
  const mast = M([
    cyl(0, 0, 0, 0.02, 2.6, '#85888a', 0.02, 5),
    ...[0, 1, 2, 3, 4].map((i) =>
      bar(
        [-0.45 + i * 0.04, 2.5 - i * 0.02, i * 0.16 - 0.3],
        [0.45 - i * 0.04, 2.5 - i * 0.02, i * 0.16 - 0.3],
        0.006,
        '#9b9ea0',
        3,
      ),
    ),
    bar([0, 2.46, -0.35], [0, 2.46, 0.4], 0.01, '#9b9ea0', 3),
  ]);
  const shed = M([
      box(0, 1.15, 0, 2.2, 2.3, 2.6, '#d3cdbd'),
      box(0, 2.36, 0, 2.5, 0.12, 2.9, '#bdb7a8'),
      box(0.2, 1, 1.31, 0.8, 2, 0.03, '#6f7a80'),
    ]),
    pergola = M([
      box(0, 2.3, 0, 3.2, 0.06, 2.6, '#dfe1de'),
      ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(a * 1.5, 1.15, b * 1.2, 0.06, 2.3, 0.06, '#c9ccc9'))),
    ]);
  const H = [],
    DS = [],
    A = [],
    S = [],
    P = [],
    cond = M([
      box(0, 0.45, 0, 0.85, 0.65, 0.34, '#d8d7d0'),
      geo(new THREE.CircleGeometry(0.24, 9).translate(-0.12, 0.45, 0.175), '#2f3234'),
      box(0, 0.07, 0, 0.7, 0.1, 0.3, '#77797b'),
    ]),
    Q = [];
  for (const b of B) {
    const r = b[6].map((v) => v / 10);
    if (r.length < 6 || b[0] === 4869) continue;
    const R = rng(b[0] | 1),
      h = b[4] / 10 - 0.9;
    let a = 0,
      x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9,
      L = 0,
      ry = 0;
    for (let i = 0; i < r.length; i += 2) {
      const k = (i + 2) % r.length;
      a += r[i] * r[k + 1] - r[k] * r[i + 1];
      x0 = Math.min(x0, r[i]);
      x1 = Math.max(x1, r[i]);
      z0 = Math.min(z0, r[i + 1]);
      z1 = Math.max(z1, r[i + 1]);
      const l = Math.hypot(r[k] - r[i], r[k + 1] - r[i + 1]);
      if (l > L) {
        L = l;
        ry = Math.atan2(r[k + 1] - r[i + 1], r[k] - r[i]);
      }
    }
    a = Math.abs(a / 2);
    if (a < 45 || h < 3 || h > 45) continue;
    const spot = (m) => {
        for (let t = 0; t < 14; t++) {
          const x = x0 + R() * (x1 - x0),
            z = z0 + R() * (z1 - z0);
          if (
            [
              [0, 0],
              [m, 0],
              [-m, 0],
              [0, m],
              [0, -m],
            ].every(([u, v]) => inside(r, x + u, z + v))
          )
            return [x, h, z];
        }
      },
      put = (l, m, ry, c) => {
        const p = spot(m);
        if (p) l.push([...p, ry, 1, 1, 1, c]);
      };
    const fl = Math.max(1, Math.round(b[4] / 32)),
      n = Math.min(14, Math.round((a / 70) * Math.min(fl, 4) * 0.55 + R()));
    for (let i = 0; i < n; i++) put(H, 1, (R() - 0.5) * 0.3);
    for (let i = 0; i < Math.min(5, n * 0.7); i++) put(DS, 0.6, 0 + (R() - 0.5) * 0.2);
    if (R() < 0.5) put(A, 0.4, R() * 6);
    if (a > 130 && fl > 1) put(S, 1.8, -ry);
    else if (R() < 0.25) put(P, 1.7, -ry, ['#fff', '#e8e2d0', '#c9d2d4'][(R() * 3) | 0]);
    for (let i = 0; i < n / 2; i++) put(Q, 0.6, -ry + Math.PI * (R() < 0.5));
  }
  const far = low ? 160 : 230;
  const up = [];
  for (const [g, l, sh, f] of [
    [heater, H, true, far],
    [dish, DS, false, far * 0.7],
    [mast, A, false, low ? 90 : 160],
    [shed, S, true, far + 90],
    [pergola, P, true, far],
    [cond, Q, false, low ? 70 : 110],
  ])
    prop(scene, g, mat, l, sh, f, {
      up: true,
      shape:
        g === heater
          ? M([
              cyl(0, 0.9, -0.35, 0.29, 1, '#e9e8e2', 0.22, 5),
              geo(new THREE.PlaneGeometry(1.1, 1.95).rotateX(0.62 - Math.PI / 2).translate(0, 0.76, 0.75), '#10161f'),
              geo(new THREE.PlaneGeometry(1.1, 1.95).rotateX(0.62 + Math.PI / 2).translate(0, 0.7, 0.75), '#9ea3a5'),
            ])
          : null,
    });
}
// round and square road signs and street plates in one picture: cell n of an 8 x 4 sheet
const PLATES = [];
function sheet() {
  const c = (g, i, f) => {
    g.save();
    g.translate((i % 8) * 128, ((i / 8) | 0) * 128);
    g.beginPath();
    g.rect(0, 0, 128, 128);
    g.clip();
    f(g);
    g.restore();
  };
  return canvasTex(1024, 512, (g) => {
    g.fillStyle = '#9ea2a4';
    g.fillRect(0, 0, 1024, 512);
    const disc = (a, b) => (g) => {
        g.fillStyle = b;
        g.beginPath();
        g.arc(64, 64, 62, 0, 7);
        g.fill();
        g.fillStyle = a;
        g.beginPath();
        g.arc(64, 64, 57, 0, 7);
        g.fill();
      },
      arrow = (g, a, k = 1) => {
        g.save();
        g.translate(64, 64);
        g.rotate(a);
        g.scale(k, k);
        g.fillStyle = '#fff';
        g.beginPath();
        for (const [x, y] of [
          [0, -44],
          [28, -10],
          [10, -10],
          [10, 42],
          [-10, 42],
          [-10, -10],
          [-28, -10],
        ])
          g.lineTo(x, y);
        g.fill();
        g.restore();
      };
    c(g, 0, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#1756a9';
      g.fillRect(5, 5, 118, 118);
      arrow(g, 0, 1.05);
    });
    c(g, 1, (g) => {
      disc('#1756a9', '#fff')(g);
      g.strokeStyle = g.fillStyle = '#fff';
      g.lineWidth = 4;
      for (const x of [42, 86]) {
        g.beginPath();
        g.arc(x, 82, 15, 0, 7);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(42, 82);
      g.lineTo(56, 56);
      g.lineTo(80, 56);
      g.lineTo(86, 82);
      g.moveTo(56, 56);
      g.lineTo(66, 82);
      g.lineTo(80, 56);
      g.stroke();
    });
    c(g, 2, (g) => {
      disc('#1756a9', '#fff')(g);
      arrow(g, 0, 0.8);
      arrow(g, 1.57, 0.6);
    });
    c(g, 3, (g) => {
      disc('#1756a9', '#c8202c')(g);
      g.strokeStyle = '#c8202c';
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(24, 24);
      g.lineTo(104, 104);
      g.stroke();
    });
    c(g, 4, (g) => {
      disc('#c8202c', '#fff')(g);
      g.fillStyle = '#fff';
      g.fillRect(24, 52, 80, 24);
    });
    c(g, 5, (g) => {
      g.fillStyle = '#f0c21c';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#1a1a1a';
      g.font = '700 21px Rubik,Arial';
      g.textAlign = 'center';
      g.fillText('פרט לאוטובוס', 64, 46, 116);
      g.fillText('ומוניות', 64, 78, 110);
      g.fillRect(16, 96, 96, 4);
    });
    c(g, 6, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#1756a9';
      g.fillRect(5, 5, 118, 118);
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(64, 20);
      g.lineTo(112, 104);
      g.lineTo(16, 104);
      g.fill();
      g.fillStyle = '#111';
      g.beginPath();
      g.arc(66, 48, 6, 0, 7);
      g.fill();
      g.strokeStyle = '#111';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(66, 56);
      g.lineTo(62, 76);
      g.lineTo(74, 96);
      g.moveTo(62, 76);
      g.lineTo(50, 96);
      g.moveTo(52, 70);
      g.lineTo(66, 60);
      g.lineTo(78, 70);
      g.stroke();
    });
    PLATES.forEach((p, i) => {
      g.save();
      g.translate((i % 4) * 256, 128 + ((i / 4) | 0) * 128);
      g.beginPath();
      g.rect(0, 0, 256, 128);
      g.clip();
      g.fillStyle = '#fbfbf7';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#c9d8e2';
      g.beginPath();
      g.roundRect(3, 3, 250, 122, 12);
      g.fill();
      g.fillStyle = '#1b2d56';
      g.textAlign = 'center';
      g.font = '700 36px Rubik,Arial';
      g.fillText(p[0], 128, 48, 236);
      g.font = '600 25px Rubik,Arial';
      if (p[2]) {
        g.fillText(p[2], 128, 80, 236);
        g.fillText(p[1], 128, 112, 236);
      } else g.fillText(p[1], 128, 96, 236);
      g.restore();
    });
  });
}
class Signs {
  // flat plates, both sides: picture in front, grey metal behind
  constructor() {
    this.p = [];
    this.n = [];
    this.t = [];
    this.i = [];
  }
  put(x, y, z, ry, w, h, n, wide, round) {
    const nx = Math.sin(ry),
      nz = Math.cos(ry),
      tx = nz,
      tz = -nx,
      u0 = wide ? (n % 4) / 4 : (n % 8) / 8,
      du = wide ? 0.25 : 0.125,
      v0 = 1 - (wide ? 1 + ((n / 4) | 0) : (n / 8) | 0) / 4,
      dv = 0.25,
      C = round
        ? Array.from({ length: 20 }, (_, i) => [Math.cos(i * 0.314159) * 0.98, Math.sin(i * 0.314159) * 0.98])
        : [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ];
    for (const s of [1, -1]) {
      const o = this.p.length / 3;
      for (const [a, b] of C) {
        this.p.push(x + (tx * a * w) / 2 + nx * 0.012 * s, y + (b * h) / 2, z + (tz * a * w) / 2 + nz * 0.012 * s);
        this.n.push(nx * s, 0, nz * s);
        s > 0 ? this.t.push(u0 + (du * (a + 1)) / 2, v0 - dv * (1 - (b + 1) / 2)) : this.t.push(0.97, 0.8);
      }
      for (let k = 1; k + 1 < C.length; k++)
        s > 0 ? this.i.push(o, o + k, o + k + 1) : this.i.push(o, o + k + 1, o + k);
    }
  }
  build(scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(
      g,
      std(
        { map: sheet(), roughness: 0.45 },
        { key: 'plates', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.04;' },
      ),
    );
    m.castShadow = true;
    scene.add(m);
  }
}
// a signal head faces +z; lens colours follow the shared phase in the shader
const head = (x, y, z, ph) => {
  const P = [box(x, y, z - 0.1, 0.34, 0.98, 0.2, '#111315'), box(x, y, z - 0.21, 0.5, 1.14, 0.02, '#0d0f10')];
  for (let i = 0; i < 3; i++)
    P.push(
      geo(
        new THREE.CylinderGeometry(0.125, 0.125, 0.16, 14, 1, true, Math.PI * 0.5 + 0.0, Math.PI)
          .rotateX(Math.PI / 2)
          .translate(x, y + 0.3 - i * 0.3, z + 0.07),
        '#0a0b0c',
      ),
    );
  return P;
};
const lens = (x, y, z) =>
  M(
    [0, 1, 2].map((i) =>
      geo(
        new THREE.CircleGeometry(0.105, 16).translate(x, y + 0.3 - i * 0.3, z + 0.004),
        ['#ff2418', '#ffa010', '#1cff7a'][i],
      ),
    ),
  );

const dishGeo = (k) => {
  const dp = [];
  for (let i = 0; i <= 6; i++) dp.push(new THREE.Vector2((i / 6) * 0.55 * k, 0.16 * k * (i / 6) ** 2));
  return M([
    geo(new THREE.LatheGeometry(dp, 26).rotateX(1.05).translate(0, 1.1, 0), '#dcdbd5'),
    cyl(0, 0, -0.06, 0.035, 1.1, '#8d9092', 0.035, 8),
    bar([0, 0.7, 0.3], [0, 1.45, 0.62], 0.014, '#77797b', 4),
    box(0, 1.47, 0.63, 0.09, 0.09, 0.12, '#3b3d3f'),
  ]);
};
export class Life {
  constructor(stage, w, B, G, low) {
    const scene = (this.root = new THREE.Group());
    stage.add(scene); // everything of this look hangs here, so that it can be hidden at once
    const mat = std({ vertexColors: true, roughness: 0.62 }, { key: 'life' }),
      met = std({ vertexColors: true, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide }, { key: 'life2' }),
      S = new Signs(),
      post = [],
      R = rng(77),
      lens3 = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), {
        key: 'lens',
        uniforms: { uPh: (this.ph = { value: 0 }) },
        vHead: 'flat varying float vP; varying vec3 vK;',
        vPos: 'vP=instanceColor.r; vK=color.rgb;',
        fHead: 'uniform float uPh; flat varying float vP; varying vec3 vK;',
        color:
          'float ph=fract(uPh+vP); float rd=step(.6,vK.r)*step(vK.g,.2), am=step(.6,vK.r)*step(.2,vK.g), gr=step(vK.r,.3); float on=gr*step(ph,.44)+am*step(.44,ph)*step(ph,.5)+rd*step(.5,ph); diffuseColor.rgb=vK*(.035+2.2*on);',
      });
    roofs(scene, B, mat, low);
    // traffic lights: surveyed points of the street map, each at the kerb, with an arm over wide streets
    const arm = M([
        cyl(0, 0, 0, 0.085, 5.1, STEEL, 0.07, 12),
        bar([0, 4.95, 0], [2.9, 5.45, 0], 0.045, STEEL),
        bar([0, 4.6, 0], [0.7, 5.05, 0], 0.025, STEEL),
        cyl(0, 0, 0, 0.15, 0.35, '#74797c', 0.15, 12),
        ...head(3.0, 5.3, 0.1),
        ...head(0.28, 2.95, 0.1),
        box(0, 1.25, 0.11, 0.12, 0.2, 0.1, '#e0b020'),
      ]),
      armL = M([lens(3.0, 5.3, 0.1), lens(0.28, 2.95, 0.1)]);
    const pole = M([
        cyl(0, 0, 0, 0.06, 3.6, STEEL, 0.06, 12),
        ...head(0, 3.0, 0.18),
        box(0, 1.25, 0.1, 0.12, 0.2, 0.1, '#e0b020'),
      ]),
      poleL = lens(0, 3.0, 0.18),
      aL = [],
      pL = [];
    const near = (x, z) => {
      let b = null;
      w.edges.forEach(([, , ow, wd, l]) => {
        for (let i = 0; i + 3 < l.length; i += 2) {
          const ax = l[i] / 10,
            az = l[i + 1] / 10,
            dx = l[i + 2] / 10 - ax,
            dz = l[i + 3] / 10 - az,
            L = Math.hypot(dx, dz) || 1,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L / L)),
            d = Math.hypot(ax + dx * t - x, az + dz * t - z);
          if (!b || d < b.d) b = { d, x: ax + dx * t, z: az + dz * t, dx: dx / L, dz: dz / L, ow, w: wd / 10 };
        }
      });
      return b;
    };
    const own = (x, z) => Math.hypot(x - 115, z + 330) < 32;
    for (const [sx, sz] of w.signals) {
      const X = sx / 10,
        Z = sz / 10;
      if (own(X, Z)) continue;
      const e = near(X, Z);
      if (!e || e.d > 12) continue;
      for (const s of e.ow ? [1] : [1, -1]) {
        const dx = e.dx * s,
          dz = e.dz * s,
          o = (e.ow ? e.w / 2 : e.w / 2) + 0.7;
        let x = e.x - dz * o,
          z = e.z + dx * o;
        if (G.at(x, z) !== 0) {
          x -= dz * 0.8;
          z += dx * 0.8;
        }
        if (G.at(x, z) !== 0) continue;
        const ph = Math.abs(dx) > Math.abs(dz) ? 0 : 0.5;
        (e.w > 7 ? aL : pL).push([x, KERB, z, Math.atan2(-dx, -dz), 1, 1, 1, ph]);
      }
    }
    // the crossing itself, after the photographs
    aL.push([114.4, KERB, -320.7, Math.PI * 0.5 - 1.35 + Math.PI / 2, 1, 1, 1, 0.1]);
    pL.push(
      [94.2, KERB, -319.8, 0.35, 1, 1, 1, 0.1],
      [101.8, KERB, -324.6, 0.25, 1, 1, 1, 0.1],
      [122.4, KERB, -319.8, -0.25 + Math.PI / 2, 1, 1, 1, 0.6],
      [124.5, KERB, -339.6, Math.PI, 1, 1, 1, 0.1],
    );
    const lit = (g, m, l, sh, far) => {
      const c = l.map((q) => q.slice(0, 7));
      if (!l.length) return;
      prop(scene, g, m, c, sh, far);
    };
    lit(arm, met, aL, true, 260);
    lit(pole, met, pL, true, 220);
    for (const [g, l] of [
      [armL, aL],
      [poleL, pL],
    ]) {
      const m = new THREE.InstancedMesh(g, lens3, l.length),
        o = new THREE.Object3D();
      l.forEach((q, i) => {
        o.position.set(q[0], q[1], q[2]);
        o.rotation.y = q[3];
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, new THREE.Color().setRGB(q[7], 0, 0, THREE.LinearSRGBColorSpace));
      });
      m.frustumCulled = false;
      scene.add(m);
    }
    for (const q of [...aL, ...pL]) {
      G.circle(q[0], q[2], 0.14);
      G.block(q[0], q[2], 0, 0.08, 0, 0, 4);
    }
    // street name plates in the city's pattern at the ends of streets. Hebrew and English come from the street map; Arabic only where a photograph shows it
    const pole2 = M([cyl(0, 0, 0, 0.035, 2.75, '#9a9ea0', 0.035, 8), cyl(0, 0, 0, 0.05, 0.5, '#84888a', 0.05, 8)]),
      sgn = (x, z, ry, l) => {
        post.push([x, KERB, z, 0, 1, 1, 1]);
        G.circle(x, z, 0.1);
        for (const [y, wd, h, n, wide, round, a = 0] of l)
          S.put(x + Math.sin(ry + a) * 0.05, KERB + y, z + Math.cos(ry + a) * 0.05, ry + a, wd, h, n, wide, round);
      };
    const nm = (he, en, ar) => {
      let i = PLATES.findIndex((p) => p[0] === he);
      if (i < 0) {
        PLATES.push([he, en, ar]);
        i = PLATES.length - 1;
      }
      return i;
    };
    const MZ = nm('רח׳ מרזוק ועזר', 'MARZOUK and AZAR ST.', 'شارع مرزوق وعزر'),
      JB = nm('שד׳ ירושלים', 'JERUSALEM BLVD.');
    sgn(100.6, -324.0, 0.5, [[2.45, 0.95, 0.5, MZ, 1]]);
    sgn(98.9, -324.2, 0.45, [[2.6, 0.55, 0.55, 0]]);
    sgn(115.4, -321.2, 0.2, [[2.5, 0.55, 0.55, 1, 0, 1]]);
    sgn(93.9, -316.6, 0.3, [
      [2.55, 0.5, 0.5, 3, 0, 1],
      [2.0, 0.5, 0.45, 5],
    ]);
    sgn(121.4, -318.2, -0.1, [[2.45, 0.95, 0.5, JB, 1]]);
    sgn(124.2, -340.8, Math.PI, [[2.5, 0.55, 0.55, 2, 0, 1]]);
    // crossings carry the pedestrian sign, one-way streets the arrow
    for (const [x, z, a, W] of w.cross) {
      const X = x / 10,
        Z = z / 10;
      if (own(X, Z) || R() < 0.35) continue;
      const e = near(X, Z);
      if (!e || e.d > 4) continue;
      const o = e.w / 2 + 0.55,
        s = 1,
        q = [e.x - e.dz * o * s - e.dx * 2.6, e.z + e.dx * o * s - e.dz * 2.6];
      if (G.at(...q) !== 0) continue;
      sgn(q[0], q[1], Math.atan2(-e.dx, -e.dz), [[2.5, 0.6, 0.6, 6]]);
    }
    prop(scene, pole2, met, post, true, 180);
    // steel posts, green bins, parked scooters and bicycles
    const bol = M([
        cyl(0, 0, 0, 0.1, 0.78, '#b9bcbd', 0.1, 18),
        cyl(0, 0.78, 0, 0.1, 0.02, '#d5d7d7', 0.085, 18),
        cyl(0, 0.6, 0, 0.102, 0.06, '#e6e3d8', 0.102, 18),
        cyl(0, 0, 0, 0.13, 0.03, '#6d7071', 0.13, 18),
      ]),
      bl = [
        [117.0, -321.3],
        [118.4, -321.2],
        [119.8, -321.1],
        [121.2, -321.0],
        [107.0, -323.0],
        [105.5, -323.2],
        [104.0, -323.4],
        [102.5, -323.6],
      ].map(([x, z]) => [x, KERB, z, R() * 6, 1, 1, 1]);
    prop(scene, bol, std({ vertexColors: true, roughness: 0.34, metalness: 0.75 }, { key: 'steel' }), bl, true, 160);
    bl.forEach((q) => {
      G.circle(q[0], q[2], 0.15);
      G.block(q[0], q[2], 0, 0.13, 0, 0, 0.9);
    });
    const SEAT = '#17181a',
      scooter = (c) =>
        M([
          geo(new THREE.TorusGeometry(0.2, 0.062, 8, 18).rotateY(Math.PI / 2).translate(0, 0.26, 0.62), '#121314'),
          geo(new THREE.TorusGeometry(0.2, 0.062, 8, 18).rotateY(Math.PI / 2).translate(0, 0.26, -0.56), '#121314'),
          geo(
            new THREE.CylinderGeometry(0.13, 0.13, 0.07, 12).rotateZ(Math.PI / 2).translate(0, 0.26, 0.62),
            '#8a8d8f',
          ),
          geo(
            new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12).rotateZ(Math.PI / 2).translate(0, 0.26, -0.56),
            '#6d7072',
          ),
          box(0, 0.32, 0.08, 0.34, 0.08, 0.55, SEAT),
          geo(new THREE.SphereGeometry(1, 14, 10).scale(0.19, 0.25, 0.42).translate(0, 0.55, -0.46), c),
          geo(
            new THREE.CapsuleGeometry(0.13, 0.5, 4, 10)
              .rotateX(Math.PI / 2)
              .scale(1, 0.6, 1)
              .translate(0, 0.8, -0.32),
            SEAT,
          ),
          geo(new THREE.BoxGeometry(0.4, 0.62, 0.05).rotateX(-0.28).translate(0, 0.62, 0.4), c),
          geo(new THREE.SphereGeometry(1, 12, 8).scale(0.13, 0.13, 0.16).translate(0, 1.0, 0.42), c),
          geo(new THREE.CircleGeometry(0.07, 12).rotateX(-0.2).translate(0, 1.0, 0.585), '#8f9698'),
          bar([0, 0.3, 0.62], [0, 1.02, 0.4], 0.03, '#55585a'),
          bar([-0.34, 1.08, 0.32], [0.34, 1.08, 0.32], 0.016, '#1c1d1f'),
          geo(new THREE.CapsuleGeometry(0.02, 0.1, 3, 6).rotateZ(1.57).translate(0.34, 1.08, 0.32), SEAT),
          geo(new THREE.SphereGeometry(1, 10, 6).scale(0.06, 0.045, 0.02).translate(-0.3, 1.26, 0.36), '#222'),
          geo(new THREE.SphereGeometry(1, 10, 6).scale(0.06, 0.045, 0.02).translate(0.3, 1.26, 0.36), '#222'),
          bar([-0.27, 1.08, 0.34], [-0.3, 1.25, 0.36], 0.008, '#222', 4),
          bar([0.27, 1.08, 0.34], [0.3, 1.25, 0.36], 0.008, '#222', 4),
          geo(new THREE.SphereGeometry(1, 12, 6, 0, 6.3, 0, 1.6).scale(0.12, 0.11, 0.28).translate(0, 0.4, 0.64), c),
          box(0, 0.62, -0.9, 0.19, 0.15, 0.012, '#e8b41c'),
          box(0, 0.5, -0.84, 0.16, 0.05, 0.05, '#a01c20'),
          bar([0.17, 0.3, -0.3], [0.19, 0.42, -0.78], 0.035, '#3a3c3e'),
          bar([0.1, 0.3, 0.0], [0.24, 0.02, -0.06], 0.012, '#444', 4),
        ]);
    const crate = box(0, 1.02, -0.82, 0.42, 0.4, 0.42, '#a9a9a4'),
      kinds = [
        scooter('#1d1f22'),
        scooter('#e7e6e1'),
        scooter('#7c1f23'),
        M([scooter('#e7e6e1'), crate]),
        M([scooter('#24364f'), crate.clone()]),
      ],
      sc = kinds.map(() => []);
    const row = (x, z, dx, dz, ry, n) => {
      for (let i = 0; i < n; i++) {
        const X = x + dx * i,
          Z = z + dz * i;
        if (G.at(X, Z) !== 0 || Math.hypot(X - 115.6, Z + 314.6) < 3.2) continue;
        const k = (R() * kinds.length) | 0;
        sc[k].push([X, KERB, Z, ry + (R() - 0.5) * 0.25, 1, 1, 1]);
        G.circle(X, Z, 0.4);
        G.block(X, Z, ry, 0.25, 0.8, 0, 1.1);
      }
    };
    row(105.7, -305.5, -0.08, 0.92, 1.5, 4);
    row(119.3, -316.0, 0.92, 0.06, 0.15, 4);
    const med = w.lamps;
    for (let i = 0; i < med.length; i += 5) {
      const X = med[i][0] / 10 + 1.6,
        Z = med[i][1] / 10 + 1.2;
      if (R() < 0.55 && G.at(X, Z) === 0 && G.at(X + 1.6, Z) === 0 && G.at(X - 1.2, Z) === 0)
        row(X, Z, 0.85, 0.1, R() < 0.5 ? 0.2 : 3.3, 1 + ((R() * 4) | 0));
    }
    kinds.forEach((g, i) => prop(scene, g, met, sc[i], true, low ? 60 : 130));
    const bin = M([
        cyl(0, 0.16, 0, 0.24, 0.72, '#2e5a43', 0.27, 14),
        cyl(0, 0.88, 0, 0.285, 0.06, '#234534', 0.285, 14),
        cyl(0, 0, 0, 0.05, 0.2, '#2b2d2e'),
        geo(new THREE.TorusGeometry(0.275, 0.012, 5, 18).rotateX(Math.PI / 2).translate(0, 0.62, 0), '#b9bcbd'),
      ]),
      bn = [];
    for (let i = 0; i < med.length; i += 3) {
      const X = med[i][0] / 10 + 0.55,
        Z = med[i][1] / 10 + 0.2;
      if (G.at(X, Z) === 0) {
        bn.push([X, KERB, Z, 0, 1, 1, 1]);
        G.circle(X, Z, 0.28);
      }
    }
    prop(scene, bin, mat, bn, true, 150);
    // twin-headed street lamp with cameras at the corner of the boulevard's garden
    const twin = M([
      cyl(0, 0, 0, 0.12, 9.4, '#8f9294', 0.06, 12),
      cyl(0, 0, 0, 0.17, 0.9, '#7d8183', 0.17, 12),
      ...[-1, 1].flatMap((s) => [
        bar([0, 9.35, 0], [s * 0.5, 9.6, 0], 0.035, '#8f9294'),
        geo(
          new THREE.SphereGeometry(1, 14, 8)
            .scale(0.42, 0.09, 0.17)
            .rotateZ(s * 0.28)
            .translate(s * 0.85, 9.72, 0),
          '#4b4f52',
        ),
        geo(new THREE.CapsuleGeometry(0.06, 0.22, 4, 10).rotateZ(1.57).translate(s * 0.3, 4.8, 0.12), '#d5d7d6'),
      ]),
      box(0, 4.75, 0.06, 0.5, 0.06, 0.06, '#8f9294'),
    ]);
    prop(scene, twin, met, [[116.0, KERB, -319.4, 0.15, 1, 1, 1]], true, 400);
    G.circle(116, -319.4, 0.2);
    G.block(116, -319.4, 0, 0.13, 0, 0, 6);
    // the corner house of the photograph: big dish on the parapet, cables let down the wall, laundry
    const cb = B.find((b) => b[0] === 25078);
    if (cb) {
      const top = cb[4] / 10,
        r = cb[6].map((v) => v / 10),
        V = (i) => [r[(i * 2) % r.length], r[(i * 2 + 1) % r.length]],
        A = V(9),
        C = V(10),
        m = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2],
        cx = (r.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b) / r.length) * 2,
        cz = (r.filter((_, i) => i % 2).reduce((a, b) => a + b) / r.length) * 2,
        P = [];
      const on = (i, t, o) => {
        const a = V(i),
          b = V(i + 1),
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          L = Math.hypot(dx, dz);
        return [a[0] + dx * t + (dz / L) * o, a[1] + dz * t - (dx / L) * o];
      };
      for (const [i, t, y0, y1, sg] of [
        [9, 0.9, top, 5.2, 0.5],
        [10, 0.1, top, 3.4, 0.9],
        [10, 0.55, top - 0.1, 5.3, 0.5],
        [10, 0.8, top, 3.3, 0.7],
        [12, 0.2, top, 5.2, 0.6],
        [12, 0.5, top, 3.4, 0.8],
        [8, 0.5, top, 5.2, 0.5],
        [12, 0.78, top, 3.4, 0.5],
      ]) {
        const a = on(i, t, 0.09),
          b = on(i, Math.min(0.98, t + 0.16), 0.1),
          c = on(i, t + 0.07, 0.12);
        P.push(
          tube(
            [
              [a[0], y0, a[1]],
              [c[0], (y0 + y1) / 2 - sg * 0.4, c[1]],
              [b[0], y1, b[1]],
            ],
            0.013,
            '#1e1d1b',
            10,
          ),
        );
      }
      for (let k = 0; k < 7; k++) {
        const i = [9, 10, 12, 8][k % 4],
          y = 4.5 + (k % 3) * 0.28,
          a = on(i, 0.02, 0.1),
          b = on(i, 0.98, 0.1),
          c = on(i, 0.3 + 0.06 * k, 0.14);
        P.push(
          tube(
            [
              [a[0], y, a[1]],
              [c[0], y - 0.18 - 0.05 * k, c[1]],
              [b[0], y + 0.1, b[1]],
            ],
            0.014,
            '#201f1d',
            12,
          ),
        );
      }
      const cl = ['#c9cdd2', '#8d2f3d', '#33425e', '#e3e0d8', '#5c6b58', '#b98a9a', '#1f2022'];
      for (const [i, t, n] of [
        [12, 0.42, 6],
        [12, 0.74, 5],
        [10, 0.3, 4],
      ])
        for (let k = 0; k < n; k++) {
          const a = on(i, t + k * 0.024, 0.98),
            a2 = on(i, t + k * 0.024 + 0.02, 0.98),
            h = 0.35 + R() * 0.45,
            y = 6.42;
          const ang = Math.atan2(-(a2[1] - a[1]), a2[0] - a[0]);
          P.push(
            geo(
              new THREE.BoxGeometry(0.3 + R() * 0.16, h, 0.025)
                .rotateY(ang + (R() - 0.5) * 0.2)
                .translate(a[0], y - h / 2, a[1]),
              cl[(R() * cl.length) | 0],
            ),
          );
        }
      scene.add(Object.assign(new THREE.Mesh(M(P), met), { castShadow: true, receiveShadow: true }));
      prop(
        scene,
        dishGeo(1.25),
        met,
        [[m[0] + (cx - m[0]) * 0.12, top, m[1] + (cz - m[1]) * 0.12, 0.3, 1, 1, 1]],
        true,
        300,
      );
    }
    // drain covers and manholes on the carriageway
    const mh = [],
      gr = [];
    w.edges.forEach(([, , , wd, l]) => {
      for (let i = 0; i + 3 < l.length; i += 2) {
        const ax = l[i] / 10,
          az = l[i + 1] / 10,
          dx = l[i + 2] / 10 - ax,
          dz = l[i + 3] / 10 - az,
          L = Math.hypot(dx, dz);
        for (let d = 6 + R() * 10; d < L; d += 17 + R() * 18) {
          const o = ((R() - 0.5) * wd) / 22,
            x = ax + (dx / L) * d - (dz / L) * o,
            z = az + (dz / L) * d + (dx / L) * o;
          if (G.at(x, z) === 1) mh.push([x, 0.006, z, R() * 6, 1, 1, 1]);
        }
      }
    });
    const lid = canvasTex(128, 128, (g) => {
      g.fillStyle = '#4a4a49';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#6a6966';
      g.beginPath();
      g.arc(64, 64, 58, 0, 7);
      g.fill();
      g.fillStyle = '#4e4d4b';
      g.beginPath();
      g.arc(64, 64, 53, 0, 7);
      g.fill();
      g.fillStyle = '#6b6a67';
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 9; j++)
          if (Math.hypot(i * 12 - 48, j * 12 - 48) < 48) g.fillRect(13 + i * 12, 13 + j * 12, 7, 7);
      g.fillStyle = '#4a4a49';
      g.fillRect(34, 54, 60, 20);
    });
    prop(
      scene,
      new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2),
      std({
        map: lid,
        roughness: 0.55,
        metalness: 0.3,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
      }),
      mh,
      false,
      90,
    );
    const pit = w.trees
      .filter(
        (t) => t[1] > -3150 && t[1] < -1960 && !t[2] && Math.abs(t[0] / 10 - 116.9 + (t[1] / 10 + 300) * 0.1155) < 5,
      )
      .map((t) => [t[0] / 10, KERB + 0.066, t[1] / 10, 0.115, 1, 1, 1]);
    prop(
      scene,
      M([
        geo(new THREE.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2), '#5f4d39'),
        ...[-1, 1].flatMap((s) => [
          box(s * 1.09, 0.015, 0, 0.1, 0.05, 2.28, '#8f8876'),
          box(0, 0.015, s * 1.09, 2.28, 0.05, 0.1, '#8f8876'),
        ]),
      ]),
      std({ vertexColors: true, roughness: 1 }, { key: 'pit' }),
      pit,
      false,
      140,
    );
    median(scene, w, G, low, met);
    S.build(scene);
    shop(scene, B, G, { box, cyl, bar, tube, geo }, rng(913), met);
    for (const s of [-0.85, 0.85]) G.lamps.push({ x: 116 + s, z: -319.4, y: KERB + 9.66, a: 0, old: false }); // the twin lamp burns like the surveyed ones
  }
  update(t, dt, pos) {
    this.ph.value = t / 46;
    if (pos) props(pos);
  }
}
