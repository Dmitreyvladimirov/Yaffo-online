// Houses modelled after free photographs taken on the spot. The outline, height and floors are the city's; bays, windows, balconies and
// colours follow the pictures: Tatosian House at Jerusalem Boulevard 28, the fountain by the Gesher theatre,
//  the corner house with a turret (panoramio 31, 32) and Hizbon House (PikiWiki 51494, 51496).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from './env.js';
import { REAL, corner } from './corner.js';
import { settle } from './sights.js';

export const HOUSES = {
  1399: { style: 4.8, color: '#d9a985' },
  38484: { style: 4.8, color: '#cfcbc0' },
  25523: { style: 4.8, color: '#a99377' },
  ...REAL,
};
// the register draws balconies and eaves of Tatosian House into its outline; this is the wall line behind them
export const tidy = (B, w) => {
  settle(B, w);
  const b = B.find((q) => q[0] === 25523);
  if (b) b[6] = [514, -755, 540, -966, 744, -946, 772, -908, 754, -763, 719, -733];
  const s = B.find((q) => q[0] === 7013);
}; // one low storey on the photographs
const GLASS = '#39424a',
  WOOD = '#6d4527',
  ROLL = '#8f9291',
  STONE = ['#cfc4b1', '#bda48e'],
  PLAIN = ['#cdc9be', '#c6c1b5'];
const shape = (pts) => {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
  return s;
};
const curve = (w, d, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (Math.PI * i) / n,
      c = Math.cos(a),
      s = Math.sin(a),
      e = 0.55;
    return [(-Math.sign(c) * Math.abs(c) ** e * w) / 2, s ** e * d];
  }); // plan of a bowed balcony
const arc = (w, rise, y, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / n);
    return [(Math.cos(a) * w) / 2, y + Math.sin(a) * rise];
  });

export class House {
  constructor() {
    this.g = [];
  }
  at(a, b, c) {
    this.F = new THREE.Matrix4().makeRotationY(Math.atan2(b, c)).setPosition(a.x, 0, a.z);
    return this;
  }
  push(g, col) {
    this.G?.part(g, this.F);
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    const c = new THREE.Color(col),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.g.push(g.applyMatrix4(this.F));
  }
  box(x, y, z, a, b, c, col) {
    this.push(new THREE.BoxGeometry(a, b, c).translate(x, y, z), col);
  }
  flat(pts, x, y, z, d, col) {
    this.push(new THREE.ExtrudeGeometry(shape(pts), { depth: d, bevelEnabled: false }).translate(x, y, z), col);
  }
  ring(x, y, z, r, t, col) {
    this.push(new THREE.TorusGeometry(r, t, 5, 18).translate(x, y, z), col);
  }
  slats(x, y, z, w, h, col) {
    this.box(x, y + h / 2, z, w, h, 0.05, '#b9b19f');
    const n = Math.round(h / 0.11);
    for (let i = 0; i < n; i++) this.box(x, y + ((i + 0.5) * h) / n, z + 0.035, w - 0.1, (h / n) * 0.55, 0.03, col);
    this.box(x, y + h / 2, z + 0.04, 0.05, h, 0.05, col);
    for (const s of [-1, 1]) this.box(x + s * (w / 2 - 0.03), y + h / 2, z + 0.04, 0.06, h, 0.05, col);
  }
  keyhole(x, y, w, h, z = 0, col = '#ece6d8') {
    // louvred leaves below, a round light above
    const r = w * 0.52,
      H = h - r * 1.75;
    this.box(x, y + H / 2, z + 0.02, w + 0.16, H + 0.12, 0.08, '#f1ede4');
    this.slats(x, y, z + 0.06, w, H, col);
    const c = y + H + r * 0.78;
    this.push(new THREE.CircleGeometry(r, 18).translate(x, c, z + 0.05), GLASS);
    this.ring(x, c, z + 0.05, r, 0.05, '#f1ede4');
  }
  arched(x, y, w, h, z = 0, bars = true) {
    const p = [[-w / 2, 0], [w / 2, 0], ...arc(w, w / 2, h - w / 2).reverse()],
      q = [[-w / 2 - 0.1, -0.08], [w / 2 + 0.1, -0.08], ...arc(w + 0.2, w / 2 + 0.1, h - w / 2).reverse()];
    this.flat(q, x, y, z, 0.05, '#efece4');
    this.flat(p, x, y, z + 0.03, 0.04, GLASS);
    if (bars) {
      this.box(x, y + (h - w / 2) / 2, z + 0.08, 0.05, h - w / 2, 0.03, '#d9d4c8');
      this.box(x, y + (h - w / 2) * 0.62, z + 0.08, w, 0.05, 0.03, '#d9d4c8');
    }
  }
  balcony(x, y, w, d, slab, rail, belly = 0) {
    const p = curve(w, d);
    this.push(
      new THREE.ExtrudeGeometry(shape(p), { depth: 0.16, bevelEnabled: false }).rotateX(Math.PI / 2).translate(x, y, 0),
      slab,
    );
    for (const s of [-1, 1])
      this.push(
        new THREE.ExtrudeGeometry(
          shape([
            [0, 0],
            [d * 0.8, 0],
            [d * 0.7, -0.18],
            [0.18, -0.5],
            [0, -0.56],
          ]),
          { depth: 0.2, bevelEnabled: false },
        )
          .rotateY(-Math.PI / 2)
          .translate(x + s * w * 0.32 + 0.1, y - 0.16, 0),
        slab,
      );
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = p[i],
        [c, e] = p[i + 1],
        l = Math.hypot(c - a, e - b),
        an = Math.atan2(-(e - b), c - a);
      if (l < 0.02) continue;
      this.push(
        new THREE.BoxGeometry(l + 0.03, 0.045, 0.045).rotateY(an).translate(x + (a + c) / 2, y + 0.98, (b + e) / 2),
        rail,
      );
      const n = Math.max(1, Math.round(l / 0.14));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n,
          X = a + (c - a) * u,
          Z = b + (e - b) * u;
        if (!belly) this.box(x + X, y + 0.5, Z, 0.022, 0.96, 0.022, rail);
        else {
          const nx = (X / w) * 1.2,
            nz = (Z / d) * 0.8,
            L = Math.hypot(nx, nz) || 1;
          let o;
          for (const [h, f] of [
            [0, 0],
            [0.18, 0.8],
            [0.38, 1],
            [0.66, 0.35],
            [0.98, 0],
          ]) {
            const q = new THREE.Vector3(x + X * 0.97 + (nx / L) * belly * f, y + h, Z * 0.97 + (nz / L) * belly * f);
            if (o) {
              const m = q.clone().sub(o),
                g = new THREE.BoxGeometry(0.022, m.length() + 0.01, 0.022);
              g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), m.normalize()));
              g.translate((q.x + o.x) / 2, (q.y + o.y) / 2, (q.z + o.z) / 2);
              this.push(g, rail);
            }
            o = q;
          }
        }
      }
    }
  }
  hood(x, y, w, d, col) {
    this.push(
      new THREE.ExtrudeGeometry(shape(curve(w, d)), { depth: 0.18, bevelEnabled: false })
        .rotateX(Math.PI / 2)
        .translate(x, y, 0),
      col,
    );
    for (const s of [-1, 1])
      this.push(
        new THREE.ExtrudeGeometry(
          shape([
            [0, 0],
            [d * 0.75, 0],
            [d * 0.7, -0.16],
            [0.16, -0.42],
            [0, -0.46],
          ]),
          { depth: 0.22, bevelEnabled: false },
        )
          .rotateY(-Math.PI / 2)
          .translate(x + s * w * 0.32 + 0.11, y - 0.18, 0),
        col,
      );
  }
  leaves(x, y, w, h, col) {
    this.box(x, y + h / 2, 0.02, w + 0.2, h + 0.16, 0.06, '#eeebe2');
    this.box(x, y + h / 2, 0.05, w, h, 0.04, GLASS);
    for (const k of [-0.5, 0, 0.5]) this.box(x + k * w, y + h / 2, 0.08, 0.05, h, 0.04, '#e8e4da');
    this.box(x, y + h * 0.72, 0.08, w, 0.05, 0.04, '#e8e4da'); // shutters swung open
    const F = this.F;
    for (const s of [-1, 1]) {
      this.F = F.clone()
        .multiply(new THREE.Matrix4().makeTranslation(x + s * (w / 2 + 0.06), y, 0.06))
        .multiply(new THREE.Matrix4().makeRotationY(-s * 0.75));
      this.slats(s * w * 0.24, 0, 0, w * 0.46, h, col);
    }
    this.F = F;
  }
  seg(x, y, w, h, col, k = 1) {
    const s = w * 0.22,
      top = (W, e) => arc(W, s + e, h - s).reverse();
    this.flat([[-w / 2 - 0.13, -0.12], [w / 2 + 0.13, -0.12], ...top(w + 0.26, 0.1)], x, y, 0, 0.05, '#a98a63');
    this.flat([[-w / 2, 0], [w / 2, 0], ...top(w, 0)], x, y, 0.02, 0.05, GLASS);
    this.box(x, y + h * 0.5, 0.08, 0.06, h * 0.92, 0.03, '#8d9a94');
    this.box(x, y + h * 0.68, 0.08, w, 0.05, 0.03, '#8d9a94');
    const c = arc(w + 0.5, s + 0.16, h - s, 10);
    for (let i = 0; i < 10; i++) {
      const [a, b] = c[i],
        [d, e] = c[i + 1];
      this.flat(
        [
          [a, b],
          [d, e],
          [d, e + 0.1],
          [a, b + 0.1],
        ],
        x,
        y,
        0,
        0.15,
        '#b5a084',
      );
    }
    this.box(x, y - 0.16, 0.08, w + 0.4, 0.1, 0.2, '#b5a084');
    const F = this.F;
    for (const q of [-1, 1]) {
      this.F = F.clone()
        .multiply(new THREE.Matrix4().makeTranslation(x + (q * w) / 2, y, 0.09))
        .multiply(new THREE.Matrix4().makeRotationY(k ? q * -0.42 : 0));
      this.slats(q * w * 0.25 * (k ? 1 : -1), 0, 0, w * 0.49, h - s * 0.45, col);
    }
    this.F = F;
  }
  oculus(x, y, q = 0.36) {
    this.push(new THREE.CircleGeometry(q, 20).translate(x, y, 0.05), GLASS);
    this.push(new THREE.TorusGeometry(q + 0.08, 0.1, 6, 22).scale(1, 1, 0.7).translate(x, y, 0.04), '#b0835a');
  }
  balustrade(L, y) {
    this.box(0, y + 0.06, -0.1, L, 0.12, 0.3, '#a8916f');
    this.box(0, y + 0.72, -0.1, L + 0.1, 0.14, 0.34, '#a8916f');
    const n = Math.round(L / 0.3);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * L) / n - L / 2;
      if (i % 9 === 0) this.box(x, y + 0.4, -0.1, 0.34, 0.7, 0.3, '#a99377');
      else this.push(new THREE.CylinderGeometry(0.06, 0.1, 0.56, 6).translate(x, y + 0.38, -0.1), '#a08a69');
    }
  }
  ashlar(L, y0, y1, step, seed = 0) {
    for (let y = y0 + step; y < y1; y += step) this.box(0, y, 0.003, L, 0.022, 0.012, '#96815f');
    for (let j = 0, y = y0; y < y1 - 0.1; y += step, j++)
      for (let x = -L / 2 + 0.3 + ((j * 37 + seed) % 10) * 0.08; x < L / 2; x += 0.95)
        this.box(x, y + step / 2, 0.003, 0.018, step, 0.012, '#968160');
  }
  stripes(L, h) {
    const n = Math.round(h / 0.42);
    for (let i = 0; i < n; i++) {
      this.box(0, ((i + 0.5) * h) / n, 0.01, L, h / n - 0.02, 0.06, STONE[i % 2]);
      for (let x = -L / 2 + 0.4 + (i % 2) * 0.4; x < L / 2; x += 0.8)
        this.box(x, ((i + 0.5) * h) / n, 0.036, 0.018, h / n - 0.02, 0.012, '#9d927f');
    }
  }
  gate(x, w, h, rise, kind, S = STONE) {
    // segmental arch with two-tone voussoirs
    const sp = h - rise,
      out = arc(w + 0.8, rise + 0.4, sp, 14),
      inn = arc(w, rise, sp, 14);
    for (let i = 0; i < 14; i++) this.flat([inn[i], inn[i + 1], out[i + 1], out[i]], x, 0, 0.04, 0.12, S[i % 2]);
    this.flat(
      [[-w / 2, 0], [w / 2, 0], ...arc(w, rise, sp, 14).reverse()],
      x,
      0,
      0.03,
      0.03,
      kind === 'wood' ? WOOD : ROLL,
    );
    if (kind === 'wood') {
      for (let i = 1; i < 6; i++)
        this.box(x + (i / 6 - 0.5) * w, sp / 2, 0.07, i === 3 ? 0.1 : 0.035, sp, 0.04, '#4c2f1a');
      this.box(x, sp, 0.07, w, 0.1, 0.05, '#4c2f1a');
    } else for (let i = 0; i < sp / 0.16; i++) this.box(x, i * 0.16 + 0.08, 0.07, w - 0.06, 0.05, 0.03, '#a3a6a5');
  }
  // column of facets standing out of a wall; f(k) draws on each facet
  bay(x, z, r, y0, y1, a0, a1, n, col, f) {
    const F = this.F,
      w = 2 * r * Math.sin((a1 - a0) / n / 2),
      d = r * Math.cos((a1 - a0) / n / 2);
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
      this.F = F.clone()
        .multiply(new THREE.Matrix4().makeTranslation(x + Math.sin(a) * d, 0, z + Math.cos(a) * d))
        .multiply(new THREE.Matrix4().makeRotationY(a));
      this.box(0, (y0 + y1) / 2, -d / 2, w, y1 - y0, d, col);
      f?.(i);
    }
    this.F = F;
  }
}
export function houses(scene, B, G, plate) {
  G.real = corner(scene, B, G);
  House.prototype.G = G; // every part also stops the camera
  const m = std(
    { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide },
    {
      key: 'house',
      fHead:
        'float hq(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float hv(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z); }',
      color: 'vec3 hp=cameraPosition+vFogW; diffuseColor.rgb*=.82+.17*hv(hp*vec3(.9,.8,.9))+.12*hv(hp*vec3(5.,.7,5.));',
    },
  );
  const by = (id) => B.find((b) => b[0] === id),
    edge = (r, i) => {
      const n = r.length,
        j = i * 2,
        k = (j + 2) % n,
        ax = r[j] / 10,
        az = r[j + 1] / 10,
        bx = r[k] / 10,
        bz = r[k + 1] / 10,
        L = Math.hypot(bx - ax, bz - az);
      return { x: (ax + bx) / 2, z: (az + bz) / 2, L, nx: (bz - az) / L, nz: -(bx - ax) / L };
    };
  const done = (id, h) => {
    const o = new THREE.Mesh(mergeGeometries(h.g), m);
    o.name = 'house' + id;
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  };
  const T = by(1399);
  if (T) {
    const r = T[6],
      h = new House(),
      P = '#d9a985',
      top = T[4] / 10,
      F = [4.75, 8.45],
      slab = '#a8694c',
      iron = '#4a4743',
      on = (i) => {
        const e = edge(r, i);
        h.at(e, e.nx, e.nz);
        return e;
      };
    const cornice = (L) => {
      h.box(0, top - 1.15, 0.08, L + 0.1, 0.16, 0.2, '#cfa27e');
      h.box(0, 4.45, 0.06, L + 0.06, 0.2, 0.18, '#cdbfa9');
    };
    {
      const e = on(2);
      h.stripes(e.L, 4.4);
      cornice(e.L);
      h.gate(-e.L / 2 + 2.7, 3, 3.7, 0.95, 'wood');
      h.gate(e.L / 2 - 2.6, 3, 3.7, 0.95, 'wood');
      for (const y of F) {
        for (const [x, w, q] of [
          [-4.3, 0.68, 2.35],
          [-3, 0.95, 2.75],
          [-1.75, 0.68, 2.35],
          [-0.55, 0.68, 2.35],
          [0.75, 0.95, 2.75],
          [2.05, 0.68, 2.35],
          [3.9, 0.68, 2.35],
        ])
          h.keyhole(x, y + (w > 0.9 ? 0.05 : 0.45), w, q);
        h.balcony(-2.9, y, 2.5, 1.05, slab, iron, 0.2);
        h.balcony(0.85, y, 2.5, 1.05, slab, iron, 0.2);
      }
    }
    {
      const e = on(8);
      h.stripes(e.L, 4.4);
      cornice(e.L);
      h.gate(0, 2.5, 3.6, 0.9, 'wood');
      for (const y of F) {
        h.keyhole(-1.05, y + 0.45, 0.68, 2.35);
        h.keyhole(0.2, y + 0.05, 0.95, 2.75);
        h.keyhole(1.3, y + 0.45, 0.62, 2.35);
        h.balcony(0.1, y, 2.5, 1.05, slab, iron, 0.2);
      }
    }
    {
      const e = on(10);
      h.stripes(e.L, 4.4);
      cornice(e.L);
      h.gate(0, 2.5, 3.6, 0.9, 'roll');
      for (const y of F) for (const x of [-0.75, 0.75]) h.keyhole(x, y + 0.45, 0.55, 2.35);
    }
    {
      const e = on(12);
      h.stripes(e.L, 4.4);
      cornice(e.L);
      for (const x of [-2.9, 0, 2.9]) h.gate(x, 2.2, 3.5, 0.8, 'roll');
      for (const y of F) {
        for (const [x, w] of [
          [-3.6, 0.68],
          [-2.4, 0.95],
          [-1.2, 0.68],
          [1.2, 0.68],
          [2.4, 0.95],
          [3.6, 0.68],
        ])
          h.keyhole(x, y + (w > 0.9 ? 0.05 : 0.45), w, w > 0.9 ? 2.75 : 2.35);
        for (const x of [-2.4, 2.4]) h.balcony(x, y, 2.5, 1.05, slab, iron, 0.2);
      }
    }
    // the turret stands on the small corner edges of the outline
    let cx = 0,
      cz = 0;
    for (const i of [4, 5, 6, 7]) {
      const e = edge(r, i);
      cx += e.x / 4;
      cz += e.z / 4;
    }
    h.F = new THREE.Matrix4().setPosition(cx + 0.15, 0, cz + 0.55);
    const R = 1.72,
      all = Math.PI * 2,
      o = Math.PI + 0.52,
      oct = (y0, y1, R, c, f) => h.bay(0, 0, R, y0, y1, o - Math.PI, o + Math.PI, 8, c, f);
    oct(0, 3.9, 1.64, STONE[0]);
    for (let i = 0; i < 9; i += 2) oct(i * 0.43, i * 0.43 + 0.42, 1.66, STONE[1]);
    for (const [y, q] of [
      [3.9, 1.74],
      [4.12, 1.86],
      [4.34, 2],
    ])
      oct(y, y + 0.22, q, y > 4.3 ? '#cf9f7b' : '#cdbfa9');
    oct(4.56, top + 1.2, R, P, (i) => {
      for (const y of F) h.keyhole(0, y + 0.3, 0.55, 2.35);
    });
    oct(top + 1.2, top + 1.42, R + 0.2, '#cfa27e');
    oct(top + 1.42, top + 3.6, R - 0.02, P, (i) => {
      if (i % 2) return;
      h.arched(0, top + 2.1, 0.5, 0.95, 0, false);
    });
    oct(top + 3.6, top + 3.8, R + 0.18, '#cfa27e');
    h.push(new THREE.ConeGeometry(1.15, 1.5, 6).translate(0, top + 4.5, 0), '#d9b18e');
    done(1399, h);
  }
  const Z = by(38484);
  if (Z) {
    const r = Z[6],
      h = new House(),
      top = Z[4] / 10,
      F = [4.75, 8.65],
      W = '#d2cec3',
      mint = '#a9c4b8',
      rail = '#cfcbc1';
    const face = (i, plan) => {
      const e = edge(r, i);
      h.at(e, e.nx, e.nz);
      h.box(0, 4.45, 0.08, e.L, 0.22, 0.22, W);
      h.box(0, 8.4, 0.05, e.L, 0.16, 0.16, W);
      h.box(0, top - 1.2, 0.07, e.L, 0.18, 0.2, W);
      const sum = plan.reduce((a, [, w]) => a + w, 0);
      let x = -e.L / 2;
      plan.forEach(([k, w0], n) => {
        const w = (w0 * e.L) / sum,
          c = x + w / 2;
        x += w;
        if (k !== 't') {
          h.box(c - w / 2, (4.5 + top) / 2, 0.04, 0.34, top - 4.6, 0.14, W);
          F.forEach((y, f) => {
            if (k === 'a') {
              for (const q of [-1, 0, 1]) h.arched(c + q * 0.85, y + 0.1, 0.66, q ? 2.1 : 2.6);
            } else if ((n + f) % 3) h.leaves(c, y + 0.08, 1.45, 2.35, mint);
            else {
              h.box(c, y + 1.25, 0.03, 1.7, 2.4, 0.07, '#8a7f70');
              h.box(c + 0.2, y + 1.1, 0.07, 1.1, 2.1, 0.04, GLASS);
            }
            h.balcony(c, y, Math.min(w - 0.5, k === 'a' ? 3.2 : 2.6), 1.05, W, rail);
          });
          h.hood(c, top - 0.9, Math.min(w - 0.7, k === 'a' ? 3 : 2.3), 0.95, W);
          const teal = i === 8 && n < 2;
          if (teal) h.box(c, 2.2, 0.02, w, 4.4, 0.05, n ? '#5d8c8c' : '#8fb3b8');
          h.gate(c, Math.min(2.7, w - 0.8), 3.75, 1.1, n % 3 === 1 ? 'wood' : 'roll', PLAIN);
        } else {
          h.bay(c, 0.1, 1.3, 4.7, top + 0.6, -Math.PI / 2, Math.PI / 2, 5, W, (i) => {
            if (i > 0 && i < 4) for (const y of [5.4, 9.2]) h.arched(0, y, 0.42, 2.5, 0, false);
          });
          for (const [y, q] of [
            [4.45, 1.05],
            [4.2, 0.8],
            [3.95, 0.5],
          ])
            h.bay(c, 0.1, q + 0.15, y, y + 0.26, -Math.PI / 2, Math.PI / 2, 5, W);
          h.arched(c, 0, 1.1, 3.4, 0.02, false);
          h.box(c, 1.2, 0.1, 1, 2.4, 0.05, '#40352c');
        }
      });
    };
    face(8, [
      ['b', 3.4],
      ['b', 3.4],
      ['t', 2.8],
      ['b', 3.2],
      ['b', 3.2],
      ['a', 4],
    ]);
    face(1, [
      ['b', 3.4],
      ['b', 3.4],
      ['a', 4],
      ['t', 2.8],
      ['b', 3.3],
      ['b', 3.3],
      ['t', 2.8],
      ['b', 3.2],
      ['b', 3.2],
    ]);
    {
      const e = edge(r, 0);
      h.at(e, e.nx, e.nz);
      for (const y of F) {
        h.leaves(0, y + 0.08, 1.4, 2.35, mint);
        h.balcony(0, y, 3.1, 1.15, W, rail);
      }
      h.hood(0, top - 0.9, 3, 1.05, W);
      h.gate(0, 2, 3.6, 1, 'roll', PLAIN);
    }
    done(38484, h);
  }
  const H = by(25523);
  if (H) {
    const r = H[6],
      h = new House(),
      top = H[4] / 10,
      SAGE = '#8a9b7c',
      BROWN = '#6a5240',
      EAVE = '#8b8073',
      IRON = '#3d3a36',
      y = 4.75;
    const wall = (i, seed) => {
      const e = edge(r, i);
      h.at(e, e.nx, e.nz);
      h.ashlar(e.L, 0.1, 4.4, 0.46, seed);
      h.ashlar(e.L, 4.7, top - 1, 0.36, seed + 3);
      h.box(0, 4.55, 0.06, e.L, 0.2, 0.16, '#b5a084');
      h.box(0, top - 0.95, 0.08, e.L, 0.16, 0.24, '#b9a588');
      h.box(0, top - 0.72, 0.05, e.L, 0.1, 0.16, '#b89c76');
      h.balustrade(e.L, top);
      return e;
    };
    const door = (x, col) => {
      h.seg(x, y + 0.1, 1.15, 3, col);
      h.balcony(x, y, 2.5, 1.05, EAVE, IRON, 0.12);
      h.hood(x, top - 0.75, 2.4, 1.1, EAVE);
      h.oculus(x - 0.1, top - 1.45, 0.3);
    };
    {
      const e = wall(3, 1),
        X = (u) => (0.5 - u) * -e.L; // towards the boulevard; u runs from the south corner to the north one
      for (const [u, k] of [
        [0.13, 1],
        [0.27, 1],
        [0.44, 1],
        [0.56, 1],
        [0.73, 1],
        [0.87, 0],
      ])
        h.seg(X(u), y + 0.65, 0.95, 2.35, SAGE, k);
      door(X(0.355), SAGE);
      door(X(0.65), SAGE);
      h.oculus(X(0.045), top - 1.5);
      h.oculus(X(0.93), top - 1.5);
      for (const [u, w, k] of [
        [0.17, 3.3, 'shop'],
        [0.43, 3.1, 'shop'],
        [0.68, 2.6, 'roll'],
        [0.9, 2, 'roll'],
      ]) {
        h.gate(X(u), w, 4, 1, 'roll', ['#a58d6d', '#9b8261']);
        h.push(
          new THREE.ShapeGeometry(shape([[-w / 2, 0], [w / 2, 0], ...arc(w, 0.95, 0, 12).reverse()])).translate(
            X(u),
            3.02,
            0.1,
          ),
          '#2a2826',
        );
        for (let i = 1; i < 8; i++) {
          const a = (Math.PI * i) / 8,
            l = 0.46 * w;
          h.push(
            new THREE.BoxGeometry(0.03, 1, 0.03)
              .translate(0, 0.5, 0)
              .scale(1, Math.hypot(Math.cos(a) * l, Math.sin(a) * 0.9), 1)
              .rotateZ(a - Math.PI / 2)
              .translate(X(u), 3.02, 0.13),
            '#6f6a62',
          );
        }
        if (k === 'shop') {
          h.box(X(u), 1.5, 0.09, w - 0.1, 2.9, 0.06, '#1d1b19');
          h.box(X(u), 0.5, 0.16, w - 0.3, 1, 0.12, '#8d7f74');
          h.box(X(u), 1.35, 0.15, w - 0.5, 0.06, 0.08, '#cfd2d2');
          h.box(X(u), 1.75, 0.14, w - 0.5, 0.05, 0.06, '#cfd2d2');
          for (let i = 0; i < 9; i++)
            for (const q of [1.45, 1.85])
              h.box(
                X(u) + (i / 8 - 0.5) * (w - 0.8),
                q,
                0.15,
                0.22,
                0.14,
                0.05,
                ['#c98d45', '#b5642d', '#d9b36c', '#8e3b28'][(i * 3 + (q > 1.5 ? 1 : 0)) % 4],
              );
        }
      }
      const sx = (X(0.17) + X(0.43)) / 2,
        sw = 7.6;
      h.box(sx, 3.05, 0.3, sw, 0.85, 0.1, '#17171a');
      h.push(new THREE.BoxGeometry(sw + 0.5, 0.06, 1.7).rotateX(0.12).translate(sx, 3.68, 0.95), '#d9d6cf');
      h.push(new THREE.BoxGeometry(sw + 0.5, 0.26, 0.05).translate(sx, 3.45, 1.79), '#9c2f2c');
      if (plate)
        for (const q of [-1, 1]) {
          const l = plate('מאפיית עטיה', '#e6c77c', '#17171a', 3.6, 0.72, 175);
          l.position.set(sx + q * 1.9, 3.05, 0.37).applyMatrix4(h.F);
          l.quaternion.setFromRotationMatrix(h.F);
          scene.add(l);
        }
    }
    for (const [i, col] of [
      [2, SAGE],
      [4, SAGE],
    ]) {
      const e = wall(i, 5);
      h.arched(0, 0, 1.3, 4.1, 0.03, false);
      h.box(0, 1.5, 0.1, 1.2, 3, 0.06, ROLL);
      h.seg(0, y + 0.1, 1.25, 3.1, col);
      for (const x of [-1.55, 1.55]) h.seg(x, y + 0.55, 0.85, 2.5, col);
      h.balcony(0, y, 6.3, 2.1, EAVE, IRON, 0.1);
      h.hood(0, top - 0.55, 6.2, 2, EAVE);
      for (const x of [-2.2, -0.7, 0.8, 2]) {
        const z = 1.75 - Math.abs(x) * 0.28;
        h.box(x, y + 1, z, 0.9, 0.22, 0.24, '#a4563c');
        for (let k = 0; k < 5; k++)
          h.push(
            new THREE.IcosahedronGeometry(0.16, 0).translate(x + (k - 2) * 0.17, y + 1.2 + (k % 2) * 0.08, z),
            k % 2 ? '#5c7a3c' : '#6f8f47',
          );
      }
    }
    for (const i of [1, 5]) {
      const e = wall(i, 7),
        n = Math.max(3, Math.round(e.L / 2.1));
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5 - n / 2) * e.L) / n;
        k % 3 === 1 ? door(x, BROWN) : h.seg(x, y + 0.65, 0.95, 2.35, BROWN, k % 2);
        if (k % 2 === 0) h.gate(x + e.L / n / 2, 2.2, 3.7, 0.9, k % 4 ? 'wood' : 'roll', ['#a58d6d', '#9b8261']);
      }
    }
    done(25523, h);
  }
  // north end of the long low building: a stone arcade with an open bell tower, facing the fountain
  if (0) {
    const h = new House(),
      S = '#bfa27b',
      D = '#a98c66';
    h.F = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(148.6, 0, -428.6); // +z looks north
    h.box(-0.2, 2.85, -0.02, 9.2, 5.7, 0.12, S);
    h.at({ x: 148.6, z: -428.72 }, 0, -1);
    h.ashlar(8.4, 0.1, 5.6, 0.42);
    for (const x of [-2.1, 1.1]) {
      h.gate(x, 2.4, 3.9, 1.2, 'roll', [S, D]);
      h.box(x, 1.6, 0.1, 2.2, 3, 0.05, '#3a3631');
    }
    h.box(-0.5, 5.7, 0, 8.6, 0.22, 0.3, D);
    for (const [x, z] of [
      [2.8, 0.4],
      [5, 0.4],
      [2.8, -1.9],
      [5, -1.9],
    ]) {
      h.box(x, 4.7, z, 0.55, 9.4, 0.55, S);
    }
    h.box(3.9, 5.2, -0.75, 2.7, 0.35, 2.8, D);
    h.box(3.9, 5.7, 0.45, 2.2, 0.7, 0.12, '#d6c7ab');
    for (const z of [0.4, -1.9]) {
      h.flat([...arc(1.7, 0.85, 8.3, 12), [1.1, 9.4], [-1.1, 9.4]], 3.9, 0, z - 0.2, 0.4, S);
    }
    h.box(3.9, 9.5, -0.75, 3.1, 0.3, 3.1, D);
    h.push(new THREE.ConeGeometry(2, 1.5, 4).rotateY(Math.PI / 4).translate(3.9, 10.4, -0.75), '#8f7a5e');
    done(7013, h);
  }
  {
    const h = new House(),
      S = '#cdb48c',
      E2 = '#b89b70',
      x0 = 153.7,
      z0 = -438.2,
      Y = 0.16;
    h.F = new THREE.Matrix4().setPosition(x0, Y, z0);
    const lathe = (p, c) =>
        h.push(
          new THREE.LatheGeometry(
            p.map((q) => new THREE.Vector2(...q)),
            40,
          ),
          c,
        ),
      cyl = (a, b, hh, y, c, n = 24) => h.push(new THREE.CylinderGeometry(a, b, hh, n).translate(0, y + hh / 2, 0), c);
    lathe(
      [
        [2.75, 0.1],
        [2.75, 0.55],
        [2.8, 0.62],
        [3.25, 0.62],
        [3.3, 0.55],
        [3.22, 0.45],
        [3.22, 0],
      ],
      S,
    );
    cyl(5.2, 5.25, 0.08, 0, '#b7ac9a', 48);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      h.push(new THREE.BoxGeometry(0.28, 1.1, 0.28).translate(Math.cos(a) * 0.55, 0.65, Math.sin(a) * 0.55), '#8a4f2c');
      h.push(new THREE.BoxGeometry(0.17, 0.75, 0.17).translate(Math.cos(a) * 0.3, 1.85, Math.sin(a) * 0.3), '#8a4f2c');
    }
    lathe(
      [
        [0, 1.2],
        [0.9, 1.2],
        [1.45, 1.4],
        [1.62, 1.6],
        [1.5, 1.62],
        [0, 1.45],
      ],
      E2,
    );
    lathe(
      [
        [0, 2.2],
        [0.5, 2.2],
        [0.8, 2.35],
        [0.9, 2.52],
        [0.8, 2.54],
        [0, 2.4],
      ],
      E2,
    );
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2,
        X = Math.cos(a) * 4.75,
        Z = Math.sin(a) * 4.75;
      h.push(new THREE.BoxGeometry(0.95, 0.75, 0.95).translate(X, 0.45, Z), S);
      h.push(new THREE.BoxGeometry(1.1, 0.14, 1.1).translate(X, 0.87, Z), E2);
      h.push(new THREE.CylinderGeometry(0.28, 0.4, 0.22, 14).translate(X, 1.02, Z), S);
      h.push(new THREE.SphereGeometry(0.34, 16, 12).translate(X, 1.4, Z), '#d8d0c0');
      G.circle(x0 + X, z0 + Z, 0.7);
    }
    done('fountain', h);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      G.circle(x0 + Math.cos(a) * 2.4, z0 + Math.sin(a) * 2.4, 0.95);
    }
    G.circle(x0, z0, 1.7);
    const wm = std(
      { color: '#7fa6ad', roughness: 0.08, transparent: true, opacity: 0.8 },
      {
        key: 'pool2',
        emissive:
          'vec3 wp=cameraPosition+vFogW; totalEmissiveRadiance+=vec3(.10,.13,.14)*(.5+.5*sin(length(wp.xz-vec2(153.7,-438.2))*9.-uTime*5.));',
      },
    );
    const w = new THREE.Mesh(new THREE.CircleGeometry(2.76, 40).rotateX(-Math.PI / 2), wm);
    w.position.set(x0, Y + 0.48, z0);
    scene.add(w);
    const fm = std(
      { color: '#eef6f8', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3 },
      {
        key: 'fall',
        vHead: 'varying vec2 vU;',
        vMain: 'vU=uv;',
        fHead: 'varying vec2 vU; float fh(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9,78.2)))*437.5); }',
        color:
          'float cx=floor(vU.x*110.), id=fract(sin(cx*12.9)*437.5), st=.5+.5*sin(vU.y*(6.+id*9.)+uTime*(7.+id*4.)+id*40.), ed=1.-abs(fract(vU.x*110.)-.5)*1.7; diffuseColor.a*=step(.3,id)*ed*(.35+.65*st)*mix(.75,1.,id);',
        emissive: 'totalEmissiveRadiance+=vec3(.12);',
      },
    );
    const fall = (a, b, y0, y1) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, y1 - y0, 40, 1, true), fm);
      m.position.set(x0, Y + (y0 + y1) / 2, z0);
      scene.add(m);
    };
    fall(1.6, 1.85, 0.5, 1.62);
    fall(0.88, 1.1, 1.6, 2.54);
    fall(0.1, 0.5, 2.5, 3.0);
  }
}
