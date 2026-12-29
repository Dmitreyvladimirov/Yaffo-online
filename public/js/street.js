// Street name signs, corner plates and bus shelters. Shapes and lettering follow photographs of the real ones in Tel Aviv-Yafo:
// the older light box with rounded corners, the newer white flag with a blue edge, the blue corner plate, the glass bus shelter.
// Names in Arabic appear only where an open source has them (Ministry of Transport stop names, OpenStreetMap); otherwise the line is left out.
import { thin } from './city.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skin } from './skin.js';
import { std, patch, canvasTex } from './env.js';
import { lanternGeo, brass, flame } from './hero.js';

const HE = '"David Libre","Frank Ruehl Libre",David,serif',
  AR = '"Noto Kufi Arabic","Geeza Pro",Tahoma,sans-serif',
  SANS = 'Rubik,Arial,sans-serif';
const kind = (he) => /^(שדרות|דרך|סמטת|כיכר|טיילת|מדרגות|רציף|נמל)/.test(he);
export const full = (he, en, ar) => [
  kind(he) ? he : `רח' ${he}`,
  !en ? '' : / (Blvd|Rd|Square|Promenade)|^(Simtat|Namal|Retsif|Derekh)/.test(en) ? en : `${en} St.`,
  !ar ? '' : /^(جادة|طريق|شارع|ميناء)/.test(ar) ? ar : `شارع ${ar}`,
];
const fit = (g, t, x, y, max, s, w, f) => {
  g.font = `${w} ${s}px ${f}`;
  const m = g.measureText(t).width;
  if (m > max) {
    g.font = `${w} ${(s * max) / m}px ${f}`;
  }
  g.fillText(t, x, y);
};
// one cell of the sheet, 512 by 256
function box(g, [he, en, ar]) {
  g.fillStyle = '#f4eedd';
  g.fillRect(0, 0, 512, 256);
  const q = g.createRadialGradient(256, 128, 30, 256, 128, 300);
  q.addColorStop(0, '#fffaf000');
  q.addColorStop(1, '#c9b48c88');
  g.fillStyle = q;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#1d1a24';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const y = ar ? [66, 134, 200] : en ? [92, 0, 180] : [130];
  fit(g, he, 256, y[0], 440, ar ? 82 : 96, 700, HE);
  if (ar) fit(g, ar, 256, y[1], 400, 46, 600, AR);
  if (en) fit(g, en.toUpperCase(), 256, y[2], 440, 50, 700, HE);
}
function flag(g, [he, en, ar]) {
  g.fillStyle = '#efeae0';
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#1f3f94';
  g.fillRect(0, 0, 512, 22);
  g.fillStyle = '#17171b';
  g.textBaseline = 'middle';
  const n = 1 + !!ar + !!en,
    h = 226 / n,
    row = [
      [he, 'right', 484, 66, 700, SANS],
      ar && [ar, 'right', 484, 50, 600, AR],
      en && [en, 'left', 28, 56, 500, SANS],
    ].filter(Boolean);
  row.forEach(([t, a, x, s, w, f], i) => {
    g.textAlign = a;
    g.fillStyle = '#17171b';
    fit(g, t, x, 26 + h * (i + 0.5), 456, s, w, f);
    if (i) {
      g.fillStyle = '#1f3f94';
      g.fillRect(28, 24 + h * i, 456, 3);
    }
  });
}
function blue(g, [he, en, ar]) {
  g.fillStyle = '#e9edf2';
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#1f5798';
  g.fillRect(8, 8, 496, 240);
  g.fillStyle = '#f7f6f0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const y = ar ? [62, 132, 200] : en ? [88, 0, 176] : [128];
  fit(g, he, 256, y[0], 450, 76, 700, SANS);
  if (ar) fit(g, ar, 256, y[1], 420, 46, 600, AR);
  if (en) fit(g, en, 256, y[2], 450, 50, 500, SANS);
}
const paint = (g, c) => {
  const k = new THREE.Color(c),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const rod = (p, r, c, n = 14) =>
  paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, 7), c);
const slab = (w, h, r, d) => {
  const s = new THREE.Shape(),
    a = w / 2,
    b = h / 2;
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 6,
  }).translate(0, 0, -d / 2);
};
const flat = (g) => {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
};

export class Streets {
  constructor(scene, w, G, edges, low) {
    const S = [],
      byName = new Map();
    for (const [he, en, l, ar] of w.names) {
      byName.set(he, [he, en, ar]);
      for (let i = 0; i + 3 < l.length; i += 2)
        S.push({ he, ax: l[i] / 10, az: l[i + 1] / 10, bx: l[i + 2] / 10, bz: l[i + 3] / 10 });
    }
    this.byName = byName;
    const main = new Set([
      'שדרות ירושלים',
      'יפת',
      'דרך שלמה',
      'אילת',
      'יהודה הימית',
      'בן צבי',
      'מרזוק ועזר',
      'דוד רזיאל',
    ]);
    // crossings of two differently named streets
    for (const s of S) {
      s.x0 = Math.min(s.ax, s.bx) - 3;
      s.x1 = Math.max(s.ax, s.bx) + 3;
      s.z0 = Math.min(s.az, s.bz) - 3;
      s.z1 = Math.max(s.az, s.bz) + 3;
    } // a common crossing lies in the boxes of both
    const X = [];
    for (let i = 0; i < S.length; i++)
      for (let j = i + 1; j < S.length; j++) {
        const a = S[i],
          b = S[j];
        if (a.he === b.he || a.x0 > b.x1 || b.x0 > a.x1 || a.z0 > b.z1 || b.z0 > a.z1) continue;
        for (const [x, z] of [
          [a.ax, a.az],
          [a.bx, a.bz],
          [b.ax, b.az],
          [b.bx, b.bz],
        ]) {
          const d = (s) => {
            const X = s.bx - s.ax,
              Z = s.bz - s.az,
              t = Math.max(0, Math.min(1, ((x - s.ax) * X + (z - s.az) * Z) / (X * X + Z * Z || 1)));
            return Math.hypot(s.ax + X * t - x, s.az + Z * t - z);
          };
          if (d(a) < 3 && d(b) < 3) {
            if (!X.some((q) => Math.hypot(q.x - x, q.z - z) < 24)) X.push({ x, z, a, b });
            break;
          }
        }
      }
    const cells = [],
      key = new Map(),
      cell = (style, he) => {
        const k = style + he;
        if (!key.has(k)) {
          key.set(k, cells.length);
          cells.push([style, full(...byName.get(he))]);
        }
        return key.get(k);
      };
    const face = [],
      poles = [],
      arms = [],
      plates = [],
      lamp = [];
    this.at = [];
    for (const q of X) {
      let best = null;
      for (let r = 5; r < 17 && !best; r += 1.5)
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 6.283 + 0.3,
            x = q.x + Math.cos(a) * r,
            z = q.z + Math.sin(a) * r;
          if (
            [
              [0, 0],
              [0.7, 0],
              [-0.7, 0],
              [0, 0.7],
              [0, -0.7],
            ].every((o) => G.at(x + o[0], z + o[1]) === 0)
          ) {
            best = [x, z];
            break;
          }
        }
      if (!best) continue;
      const [x, z] = best,
        big = main.has(q.a.he) || main.has(q.b.he),
        y0 = big ? 2.62 : 2.75;
      this.at.push({ x, z, big, names: [q.a.he, q.b.he] });
      G.circle(x, z, 0.12);
      poles.push([x, z, big]);
      [q.a, q.b].forEach((s, i) => {
        let dx = s.bx - s.ax,
          dz = s.bz - s.az;
        const L = Math.hypot(dx, dz) || 1;
        dx /= L;
        dz /= L;
        if (dx * (q.x - x) + dz * (q.z - z) < 0) {
          dx = -dx;
          dz = -dz;
        }
        const W = big ? 1.16 : 0.98,
          H = W / 2,
          off = big ? 0.3 : 0.09,
          y = y0 + (big ? i * 0.74 : i * 0.56),
          cx = x + dx * (off + W / 2),
          cz = z + dz * (off + W / 2);
        face.push({
          x: cx,
          y: y + H / 2,
          z: cz,
          dx,
          dz,
          w: W,
          h: H,
          d: big ? 0.1 : 0.02,
          c: cell(big ? 'box' : 'flag', s.he),
        });
        arms.push([x, y + H / 2, z, Math.atan2(-dz, dx), big]);
        if (big && !i) lamp.push([x, y0 + 1.75, z]);
      });
    }
    // blue plates on the corners of houses that stand near a crossing, one for each street
    // only on bare wall: whatever stands out from the facade (see dress.js) keeps its place, and a street without a free corner has its pole sign
    const cl = new Map(),
      ck = (x, z) => Math.floor(x / 4) * 9999 + Math.floor(z / 4),
      SPAN = {
        arch: () => [0.8, -9, 0.85],
        hood: () => [0.8, -0.3, 0.3],
        gable: () => [0.85, -0.2, 0.6],
        jamb: (l) => [0.62, -0.2, l[5] + 0.1],
        sill: () => [0.75, -0.35, 0.15],
        door: (l) => [1.05 * l[4], 0, 3],
        bay: (l) => [1.05 * l[4], -0.7, 2.5],
        vine: (l) => [1.1 * l[4], 0, 3.6 * l[5]],
        shade: (l) => [0.55 * l[4], -0.7, 0.15],
        steam: (l) => [1.3, 0, 3.7 * l[5]],
        leaf: (l) => [0.35, 0, l[5]],
        pipe: (l) => [0.1, 0, l[5]],
        flowers: (l) => [0.55 * l[4], -0.3, 0.6],
        wash: () => [1, -1, 0.2],
        slab: (l) =>
          l[6] > 0.3 ? [l[4] / 2, -0.08, 0.2] : l[4] < 3.6 && l[5] < 0.12 ? [l[4] / 2, -0.1, 1.8] : [0, 0, 0],
        iron: () => [1.3, -0.75, 1.15],
        bal: (l) => [l[4] / 2 + 0.1, -0.2, 1],
      };
    for (const [k, f] of Object.entries(SPAN))
      for (const l of G.dress.L[k] || G.dress[k] || []) {
        const [w, a, b] = f(l);
        if (!w) continue;
        const c = ck(l[0], l[2]);
        (cl.get(c) || cl.set(c, []).get(c)).push([l[0], l[2], w, l[1] + a, l[1] + b]);
      }
    const clash = (x, y, z) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const c of cl.get(ck(x + i * 4, z + j * 4)) || [])
            if (y + 0.24 > c[3] && y - 0.24 < c[4] && Math.hypot(c[0] - x, c[1] - z) < c[2] + 0.46) return true;
      return plates.some((p) => Math.hypot(p.x - x, p.z - z) < 1 && Math.abs(p.y - y) < 0.5);
    };
    for (const q of X)
      for (const s of [q.a, q.b]) {
        let b = null;
        for (const e of edges) {
          if (e.low || e.L < 4) continue;
          const ex = e.x - q.x,
            ez = e.z - q.z,
            er = 26 + e.L / 2;
          if (ex * ex + ez * ez > er * er) continue;
          const dx = s.bx - s.ax,
            dz = s.bz - s.az,
            L = Math.hypot(dx, dz) || 1;
          if (Math.abs(e.nx * dx + e.nz * dz) / L > 0.35) continue;
          const f = (q.x - e.x) * e.nz - (q.z - e.z) * e.nx;
          for (const o of [0.62, 0.9, 1.4, 1.9, 2.6, 3.3]) {
            const t = Math.sign(f) * (e.L / 2 - o),
              px = e.x + e.nz * t,
              pz = e.z - e.nx * t,
              k = Math.hypot(px - q.x, pz - q.z);
            if (
              o > e.L - 0.6 ||
              (b && k >= b.k) ||
              (q.x - px) * e.nx + (q.z - pz) * e.nz < 0 ||
              k > 20 ||
              G.at(px + e.nx * 1.2, pz + e.nz * 1.2) !== 0
            )
              continue;
            const y = [e.fy, 2.7, 3, 3.4, 3.8, 4.2, 4.7, 5.2].find(
              (y) => y >= e.min && y <= e.top && !clash(px, y, pz),
            );
            if (y) {
              b = { k, px, pz, e, y };
              break;
            }
          }
        }
        if (b)
          plates.push({
            x: b.px + b.e.nx * 0.075,
            y: b.y,
            z: b.pz + b.e.nz * 0.075,
            dx: b.e.nz,
            dz: -b.e.nx,
            w: 0.84,
            h: 0.42,
            c: cell('blue', s.he),
          });
      }
    this.plates = plates;
    // sheet of all faces
    const NX = 4,
      CW = low ? 256 : 512,
      CH = CW / 2,
      per = NX * (low ? 8 : 8) * (low ? 2 : 2),
      rows = per / NX,
      draw = { box, flag, blue },
      T = [];
    for (let a = 0; a * per < cells.length; a++)
      T.push(
        canvasTex(NX * CW, rows * CH, (g) =>
          cells.slice(a * per, (a + 1) * per).forEach(([s, t], i) => {
            g.save();
            g.translate((i % NX) * CW, ((i / NX) | 0) * CH);
            g.scale(CW / 512, CW / 512);
            g.beginPath();
            g.rect(0, 0, 512, 256);
            g.clip();
            draw[s](g, t);
            g.restore();
          }),
        ),
      );
    // the light boxes wake up together with the street lamps around them
    const mat = (t) =>
      std(
        { map: t, roughness: 0.42 },
        {
          key: 'strsign',
          vHead: 'attribute float aB; varying float vB2;',
          vMain: 'vB2=aB;',
          fHead: 'varying float vB2;',
          emissive:
            'float sl=smoothstep(.03,.35,lampAt((cameraPosition+vFogW).xz)); totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.05),vec3(1.25,1.05,.72),vB2*sl)*(.25+.75*uNight);',
        },
      );
    T.forEach((t, a) => {
      const P = [],
        N = [],
        U = [],
        B = [],
        I = [];
      const quad = (f, s, d) => {
        const i = f.c - a * per,
          u = (i % NX) / NX,
          v = 1 - ((i / NX) | 0) / rows,
          o = P.length / 3,
          nx = -f.dz * s,
          nz = f.dx * s,
          tx = nz,
          tz = -nx;
        for (const [k, y] of [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 1],
        ]) {
          P.push(f.x + (tx * k * f.w) / 2 + nx * d, f.y - f.h / 2 + y * f.h, f.z + (tz * k * f.w) / 2 + nz * d);
          N.push(nx, 0, nz);
          U.push(u + (k > 0 ? 0.998 : 0.002) / NX, v - (y ? 0.004 : 0.996) / rows);
          B.push(cells[f.c][0] === 'box' ? 1 : 0);
        }
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
      for (const f of face)
        if (((f.c / per) | 0) === a) {
          const g = {
            ...f,
            w: f.w * (cells[f.c][0] === 'box' ? 0.93 : 1),
            h: f.h * (cells[f.c][0] === 'box' ? 0.88 : 1),
          };
          quad(g, 1, f.d / 2 + 0.016);
          quad(g, -1, f.d / 2 + 0.016);
        }
      for (const f of plates)
        if (((f.c / per) | 0) === a) {
          quad(f, 1, 0);
          quad(f, -1, 0);
        }
      if (!P.length) return;
      const g = new THREE.BufferGeometry();
      for (const [k, v, n] of [
        ['position', P, 3],
        ['normal', N, 3],
        ['uv', U, 2],
        ['aB', B, 1],
      ])
        g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
      g.setIndex(I);
      const m = new THREE.Mesh(g, mat(t));
      m.receiveShadow = true;
      scene.add(m);
    });
    // casings, forged brackets and poles
    const metal = std({ vertexColors: true, roughness: 0.38, metalness: 0.55 }),
      O = new THREE.Object3D(),
      inst = (g, m, L, set) => {
        if (!L.length) return;
        const q = new THREE.InstancedMesh(g, m, L.length);
        L.forEach((l, i) => {
          O.position.set(0, 0, 0);
          O.rotation.set(0, 0, 0);
          O.scale.setScalar(1);
          set(O, l);
          O.updateMatrix();
          q.setMatrixAt(i, O.matrix);
        });
        q.castShadow = true;
        q.frustumCulled = false;
        scene.add(q);
        thin(q, 170);
      };
    const C = '#8b8478',
      K = skin.plain ? '#8d9295' : '#4a443c',
      bigs = face.filter((f) => cells[f.c][0] === 'box'),
      smalls = face.filter((f) => cells[f.c][0] === 'flag'),
      turn = (o, f) => {
        o.position.set(f.x, f.y, f.z);
        o.rotation.y = Math.atan2(-f.dz, f.dx);
      };
    inst(flat(paint(slab(1.18, 0.6, 0.13, 0.1), C)), metal, bigs, turn);
    inst(flat(paint(slab(0.985, 0.495, 0.008, 0.012), '#cfcabf')), metal, smalls, turn);
    const curl = [...Array(16)].map((_, i) => {
      const a = (i / 15) * 5.2,
        r = 0.13 * (1 - i / 19);
      return [0.42 + Math.cos(a - 1.57) * r, 0.47 + Math.sin(a - 1.57) * r, 0];
    });
    inst(
      mergeGeometries(
        [
          rod(
            [
              [0, 0.18, 0],
              [0.32, 0.18, 0],
            ],
            0.016,
            K,
            2,
          ),
          rod(
            [
              [0, -0.18, 0],
              [0.32, -0.18, 0],
            ],
            0.016,
            K,
            2,
          ),
        ].map(flat),
      ),
      metal,
      arms.filter((a) => a[4]),
      (o, a) => {
        o.position.set(a[0], a[1], a[2]);
        o.rotation.y = a[3];
      },
    );
    inst(
      mergeGeometries(
        [
          paint(new THREE.CylinderGeometry(0.05, 0.062, 4.05, 14).translate(0, 2.02, 0), K),
          paint(new THREE.CylinderGeometry(0.085, 0.11, 0.5, 14).translate(0, 0.25, 0), K),
          paint(new THREE.TorusGeometry(0.066, 0.016, 6, 16).rotateX(1.57).translate(0, 0.52, 0), K),
          paint(new THREE.TorusGeometry(0.06, 0.014, 6, 16).rotateX(1.57).translate(0, 2.4, 0), K),
          rod(
            [
              [0, 4.02, 0],
              [0, 4.3, 0],
              [0.12, 4.42, 0],
              [0.24, 4.34, 0],
            ],
            0.014,
            K,
            12,
          ),
          rod(
            curl.map((p) => [p[0] - 0.4, p[1] + 3.55, 0]),
            0.01,
            K,
            24,
          ),
        ].map(flat),
      ),
      metal,
      poles.filter((p) => p[2]),
      (o, p) => o.position.set(p[0], 0.14, p[1]),
    );
    inst(
      mergeGeometries(
        [
          paint(new THREE.CylinderGeometry(0.04, 0.045, 3.9, 12).translate(0, 1.95, 0), '#7b766c'),
          paint(new THREE.SphereGeometry(0.055, 10, 8).translate(0, 3.92, 0), '#b08a45'),
        ].map(flat),
      ),
      metal,
      poles.filter((p) => !p[2]),
      (o, p) => o.position.set(p[0], 0.14, p[1]),
    );
    if (!skin.plain)
      inst(lanternGeo(), brass(), lamp, (o, p) => {
        o.position.set(p[0] + 0.24, p[1] - 0.32, p[2]);
        o.scale.setScalar(0.8);
      });
    if (!skin.plain)
      inst(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.5, 1), flame(), lamp, (o, p) => {
        o.position.set(p[0] + 0.24, p[1] - 0.32, p[2]);
      });
    this.stops(scene, w, G, low, metal, inst);
  }
  // glass shelter with a slanting roof, two posts at the back, an advertising light box at one end: the city's own type, with posters of this night
  stops(scene, w, G, low, metal, inst) {
    const K = '#3d4448',
      L = [],
      roads = w.edges || [],
      bus = (this.bus = []);
    for (const [X, Z, he, en, ar] of w.busstops || []) {
      let x = X / 10,
        z = Z / 10,
        dir = null;
      for (let r = 1; r < 9 && !dir; r += 0.5)
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * 6.283;
          if (G.at(x + Math.sin(a) * r, z + Math.cos(a) * r) === 1) {
            dir = a;
            break;
          }
        }
      if (dir === null) continue;
      let ok = false;
      for (const s of [0, 3, -3, 6, -6]) {
        for (let b = 0; b < 5 && !ok; b += 0.5) {
          const px = x - Math.sin(dir) * b + Math.cos(dir) * s,
            pz = z - Math.cos(dir) * b - Math.sin(dir) * s;
          if (
            [
              [0, 0],
              [1.9, 0],
              [-1.9, 0],
              [0, 0.7],
              [1.9, 0.7],
              [-1.9, 0.7],
              [0, -0.8],
            ].every(
              ([u, v]) =>
                G.at(px + Math.cos(dir) * u + Math.sin(dir) * v, pz - Math.sin(dir) * u + Math.cos(dir) * v) === 0,
            )
          ) {
            ok = true;
            x = px;
            z = pz;
          }
        }
        if (ok) break;
      }
      if (!ok || bus.some((q) => Math.hypot(q.x - x, q.z - z) < 9)) continue;
      bus.push({ x, z, ry: dir, he, en, ar });
    }
    if (!bus.length) return;
    const bx = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c),
      arc = [...Array(9)].map((_, i) => [
        0,
        2.42 + 0.1 * Math.sin((i / 8) * 3.14) + 0.12 * (i / 8),
        -0.72 + (i / 8) * 1.62,
      ]);
    const frame = mergeGeometries(
      [-1.72, 1.72]
        .flatMap((x) => [
          paint(new THREE.CylinderGeometry(0.045, 0.05, 2.5, 12).translate(x, 1.25, -0.66), K),
          rod(
            arc.map((p) => [x, p[1], p[2]]),
            0.03,
            K,
          ),
        ])
        .concat([
          paint(new THREE.CylinderGeometry(0.05, 0.05, 3.9, 12).rotateZ(1.5708).translate(0, 2.47, -0.6), K),
          bx(3.5, 0.05, 0.05, 0, 0.95, -0.66, K),
          bx(3.5, 0.05, 0.05, 0, 0.2, -0.66, K),
          ...[-0.62, 1.0].map((x) => bx(0.05, 0.48, 0.05, x, 0.24, -0.42, K)),
          ...[0, 1, 2, 3].map((i) => bx(1.9, 0.035, 0.085, 0.2, 0.48, -0.5 + i * 0.105, '#8a5a35')),
          bx(0.2, 1.95, 1.32, -1.74, 1.3, 0.06, K),
          bx(0.12, 0.34, 0.9, -1.74, 0.17, 0.06, K),
          ...[...Array(6)].map((_, i) =>
            rod(
              arc.map((p) => [-1.7 + (i + 0.5) * 0.57, p[1] + 0.02, p[2]]),
              0.008,
              '#6d6a60',
              8,
            ),
          ),
        ])
        .map(flat),
    );
    const place = (o, q) => {
      o.position.set(q.x, 0.14, q.z);
      o.rotation.y = q.ry;
    };
    inst(frame, metal, bus, place);
    const glass = std(
        {
          color: '#9fc0c4',
          roughness: 0.08,
          metalness: 0.1,
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
          envMapIntensity: 1.6,
        },
        { key: 'shglass' },
      ),
      roof = new THREE.PlaneGeometry(3.7, 1.62, 1, 8).rotateX(-Math.PI / 2);
    {
      const p = roof.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = (p.getZ(i) + 0.81) / 1.62;
        p.setY(i, 2.45 + 0.1 * Math.sin(k * 3.14) + 0.12 * k);
        p.setZ(i, p.getZ(i) + 0.09);
      }
      roof.computeVertexNormals();
    }
    inst(mergeGeometries([roof, new THREE.PlaneGeometry(3.4, 1.4).translate(0, 1.68, -0.66)]), glass, bus, place);
    // posters: a cast list of this night, drawn here
    const ru = document.documentElement.lang === 'ru',
      post = canvasTex(1024, 768, (g, W, H) => {
        for (let i = 0; i < 2; i++) {
          g.save();
          g.translate(i * 512, 0);
          g.beginPath();
          g.rect(0, 0, 512, 768);
          g.clip();
          if (skin.poster) {
            skin.poster(g, i);
            g.restore();
            continue;
          }
          const q = g.createLinearGradient(0, 0, 0, 768);
          q.addColorStop(0, i ? '#3a1730' : '#0b2b38');
          q.addColorStop(1, i ? '#c2562b' : '#2c6d6b');
          g.fillStyle = q;
          g.fillRect(0, 0, 512, 768);
          const r = g.createRadialGradient(256, 330, 10, 256, 330, 250);
          r.addColorStop(0, '#ffdf9a');
          r.addColorStop(0.25, '#ffb45acc');
          r.addColorStop(1, '#ffb45a00');
          g.fillStyle = r;
          g.fillRect(0, 0, 512, 768);
          g.fillStyle = '#150f18';
          if (i) {
            g.beginPath();
            g.moveTo(60, 600);
            g.lineTo(200, 420);
            g.lineTo(300, 470);
            g.lineTo(452, 300);
            g.lineTo(452, 330);
            g.lineTo(310, 510);
            g.lineTo(210, 470);
            g.lineTo(80, 620);
            g.fill();
            g.beginPath();
            g.ellipse(256, 395, 26, 48, 0.5, 0, 7);
            g.fill();
          } else {
            for (const s of [-1, 1]) {
              g.beginPath();
              g.moveTo(256, 330);
              g.bezierCurveTo(256 + s * 60, 180, 256 + s * 210, 190, 256 + s * 200, 300);
              g.bezierCurveTo(256 + s * 190, 380, 256 + s * 90, 390, 256, 350);
              g.fill();
              g.beginPath();
              g.moveTo(256, 350);
              g.bezierCurveTo(256 + s * 120, 390, 256 + s * 140, 500, 256 + s * 90, 510);
              g.bezierCurveTo(256 + s * 40, 500, 256 + s * 10, 420, 256, 350);
              g.fill();
            }
          }
          g.fillStyle = '#fff1cf';
          g.textAlign = 'center';
          fit(
            g,
            ru ? (i ? 'Метлы напрокат' : 'Мотыльки пьют свет') : i ? 'Brooms for hire' : 'Moths drink light',
            256,
            90,
            440,
            62,
            400,
            '"Yeseva One",Georgia,serif',
          );
          fit(
            g,
            ru
              ? i
                ? 'посадка на любой крыше'
                : 'увидел мотылька, свети'
              : i
                ? 'land on any roof'
                : 'see one, light it up',
            256,
            700,
            420,
            36,
            500,
            SANS,
          );
          g.restore();
        }
      });
    const pg = new THREE.PlaneGeometry(1.18, 1.78);
    const lit = std(
      { map: post, roughness: 0.2 },
      {
        key: 'poster',
        emissive:
          'totalEmissiveRadiance+=diffuseColor.rgb*(.08+1.05*smoothstep(.03,.35,lampAt((cameraPosition+vFogW).xz)))*uNight;',
      },
    );
    for (const s of [0, 1]) {
      const g = pg.clone(),
        uv = g.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * 0.5 + s * 0.5);
      g.rotateY(s ? -Math.PI / 2 : Math.PI / 2);
      g.translate(-1.74 + (s ? -0.105 : 0.105), 1.3, 0.06);
      inst(g, lit, bus, place);
    }
    // name of the stop above the bench, in the languages the ministry gives
    const NX = 2,
      rows = Math.ceil(bus.length / NX),
      nt = canvasTex(1024, rows * 96, (g) =>
        bus.forEach((q, i) => {
          g.save();
          g.translate((i % NX) * 512, ((i / NX) | 0) * 96);
          g.beginPath();
          g.rect(0, 0, 512, 96);
          g.clip();
          g.fillStyle = '#1b2430';
          g.fillRect(0, 0, 512, 96);
          g.fillStyle = '#f2b43c';
          g.fillRect(0, 90, 512, 6);
          g.fillStyle = '#fff6e0';
          g.textBaseline = 'middle';
          g.textAlign = 'center';
          fit(g, q.he.replace("''", '״'), 256, 32, 480, 38, 700, SANS);
          g.textAlign = 'left';
          if (q.en) fit(g, q.en, 16, 70, 230, 22, 500, SANS);
          g.textAlign = 'right';
          if (q.ar) fit(g, q.ar, 496, 70, 230, 24, 600, AR);
          g.restore();
        }),
      );
    const P = [],
      U2 = [],
      N = [],
      I = [];
    bus.forEach((q, i) => {
      const c = Math.cos(q.ry),
        s = Math.sin(q.ry),
        o = P.length / 3,
        u = (i % NX) / NX,
        v = 1 - ((i / NX) | 0) / rows;
      for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        const lx = 0.55 + a * 1.05,
          lz = 0.93;
        P.push(q.x + c * lx + s * lz, 0.14 + 2.24 + b * 0.39, q.z - s * lx + c * lz);
        N.push(s, 0, c);
        U2.push(u + (a > 0 ? 1 / NX : 0), v - (b ? 0 : 1 / rows));
      }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      G.block(q.x - s * 0.66, q.z - c * 0.66, q.ry, 1.78, 0.08, 0, 2.5);
      const px = q.x - 1.72 * c,
        pz = q.z + 1.72 * s;
      G.block(px, pz, q.ry, 0.12, 0.68, 0, 2.3);
      for (const k of [-0.7, 0, 0.7]) G.circle(q.x + c * (k + 0.2) - s * 0.45, q.z - s * (k + 0.2) - c * 0.45, 0.3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2));
    g.setIndex(I);
    scene.add(
      new THREE.Mesh(
        g,
        std(
          { map: nt, roughness: 0.4, side: THREE.DoubleSide },
          {
            key: 'stopname',
            emissive:
              'totalEmissiveRadiance+=diffuseColor.rgb*.55*smoothstep(.03,.35,lampAt((cameraPosition+vFogW).xz));',
          },
        ),
      ),
    );
  }
}
