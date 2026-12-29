// Keeps modelled houses affordable. The renderer chooses by distance itself (THREE.LOD).
//   fine   bars, slats, window frames, cables: drawn within R metres of the house, no shadow
//   middle sills, blinds, railings' slabs, conditioners: drawn within M metres, shadow within S metres
//   rest   walls, roofs, balcony slabs: always, always with a shadow
// split(scene, geometry, material, name)    geometry: not indexed
import * as THREE from 'three';
const area = (p, o, r) => {
  const ax = p[o + 3] - p[o],
    ay = p[o + 4] - p[o + 1],
    az = p[o + 5] - p[o + 2],
    bx = p[o + 6] - p[o],
    by = p[o + 7] - p[o + 1],
    bz = p[o + 8] - p[o + 2],
    cx = bx - ax,
    cy = by - ay,
    cz = bz - az;
  r[0] = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2;
  r[1] =
    (2 * r[0]) /
    Math.sqrt(Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz, 1e-9));
};
export function split(scene, g, m, name, { R = 38, M = 95, S = 16 } = {}) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position.array,
    n = p.length / 9,
    kind = new Uint8Array(n),
    c = [0, 0, 0],
    q = [0, 0];
  for (let i = 0; i < n; i++) {
    area(p, i * 9, q);
    c[(kind[i] = q[0] < 0.05 || q[1] < 0.075 ? 2 : q[0] < 0.5 || q[1] < 0.2 ? 1 : 0)]++;
  } // q: area and smallest height of the triangle
  const mesh = (t, cast) => {
    const o = new THREE.Mesh(t, m);
    o.name = name;
    o.castShadow = cast;
    o.receiveShadow = true;
    return o;
  };
  if (n < 900) {
    const o = mesh(g, true);
    scene.add(o);
    return o;
  }
  const part = (want) => {
    const t = new THREE.BufferGeometry();
    for (const [key, a] of Object.entries(g.attributes)) {
      const s = a.itemSize * 3,
        src = a.array,
        d = new src.constructor(c[want] * s);
      let j = 0;
      for (let i = 0; i < n; i++)
        if (kind[i] === want) {
          d.set(src.subarray(i * s, i * s + s), j);
          j += s;
        }
      t.setAttribute(key, new THREE.BufferAttribute(d, a.itemSize, a.normalized));
    }
    return t;
  };
  const lod = (want, far, cast) => {
    if (!c[want]) return;
    const f = part(want);
    f.computeBoundingSphere();
    const o = f.boundingSphere.center.clone(),
      r = f.boundingSphere.radius;
    f.translate(-o.x, -o.y, -o.z);
    const L = new THREE.LOD();
    L.position.copy(o);
    L.addLevel(mesh(f, cast), 0);
    if (cast) L.addLevel(mesh(f, false), S + r * 0.7);
    L.addLevel(new THREE.Object3D(), far + r * 0.7);
    L.updateMatrixWorld();
    scene.add(L);
  };
  const o = mesh(part(0), true);
  scene.add(o);
  lod(1, M, true);
  lod(2, R, false);
  return o;
}
// Collects the parts of a house in three growing arrays (position, normal, colour; not indexed). A house has thousands of bars and slats:
// a geometry object for each of them, merged at the end, took most of the time in which the houses were built.
const CO = new Map(),
  rgb = (col) => {
    let c = CO.get(col);
    if (!c) {
      const k = new THREE.Color(col);
      CO.set(col, (c = [k.r, k.g, k.b]));
    }
    return c;
  },
  V = new THREE.Vector3(),
  NM = new THREE.Matrix3();
let CUBE = null;
const SP = new Float32Array(108),
  SN = new Float32Array(108);
export class Bag {
  constructor() {
    this.n = 0;
    this.cap = 0;
    this.p = this.q = this.c = new Float32Array(0);
  }
  room(n) {
    if (this.n + n <= this.cap) return;
    this.cap = Math.max(this.n + n, this.cap * 2, 6000);
    for (const k of ['p', 'q', 'c']) {
      const a = new Float32Array(this.cap * 3);
      a.set(this[k].subarray(0, this.n * 3));
      this[k] = a;
    }
  }
  // a finished geometry, with its normals
  push(g, col) {
    const a = g.attributes,
      I = g.index?.array,
      n = I ? I.length : a.position.count,
      P = a.position.array,
      N = a.normal.array,
      k = rgb(col);
    this.room(n);
    let o = this.n * 3;
    for (let i = 0; i < n; i++, o += 3) {
      const j = (I ? I[i] : i) * 3;
      for (let t = 0; t < 3; t++) {
        this.p[o + t] = P[j + t];
        this.q[o + t] = N[j + t];
        this.c[o + t] = k[t];
      }
    }
    this.n += n;
  }
  // slim(w, h, d) at x, y, z, moved by the matrix F
  box(F, x, y, z, w, h, d, col) {
    let n = bars(w, h, d, SP, SN);
    if (!n) {
      if (!CUBE) {
        const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
        CUBE = [g.attributes.position.array, g.attributes.normal.array];
      }
      const [P, N] = CUBE;
      n = 36;
      for (let i = 0; i < 108; i += 3) {
        SP[i] = P[i] * w;
        SP[i + 1] = P[i + 1] * h;
        SP[i + 2] = P[i + 2] * d;
        SN[i] = N[i];
        SN[i + 1] = N[i + 1];
        SN[i + 2] = N[i + 2];
      }
    }
    this.room(n);
    const e = F.elements,
      m = NM.getNormalMatrix(F).elements,
      k = rgb(col),
      p = this.p,
      q = this.q,
      c = this.c;
    let o = this.n * 3;
    for (let i = 0; i < n * 3; i += 3, o += 3) {
      const X = SP[i] + x,
        Y = SP[i + 1] + y,
        Z = SP[i + 2] + z,
        a = SN[i],
        b = SN[i + 1],
        g = SN[i + 2];
      p[o] = e[0] * X + e[4] * Y + e[8] * Z + e[12];
      p[o + 1] = e[1] * X + e[5] * Y + e[9] * Z + e[13];
      p[o + 2] = e[2] * X + e[6] * Y + e[10] * Z + e[14];
      V.set(m[0] * a + m[3] * b + m[6] * g, m[1] * a + m[4] * b + m[7] * g, m[2] * a + m[5] * b + m[8] * g).normalize();
      q[o] = V.x;
      q[o + 1] = V.y;
      q[o + 2] = V.z;
      c[o] = k[0];
      c[o + 1] = k[1];
      c[o + 2] = k[2];
    }
    this.n += n;
  }
  geometry() {
    const g = new THREE.BufferGeometry(),
      t = (a) => new THREE.BufferAttribute(a.slice(0, this.n * 3), 3);
    g.setAttribute('position', t(this.p));
    g.setAttribute('normal', t(this.q));
    g.setAttribute('color', t(this.c));
    return g;
  }
}
// a box without the faces nobody sees: a bar becomes two crossed strips, a thin panel its front, a flat part loses its back. Front: +z
// writes positions and normals to P and N and returns the number of corners, 0 for a full box
function bars(w, h, d, P, N) {
  const s = Math.min(w, h, d);
  if (s > 0.1) return 0;
  let l = 0;
  const quad = (a, b, c, e, x, y, z) => {
      for (const v of [a, b, c, a, c, e]) {
        P[l] = v[0];
        P[l + 1] = v[1];
        P[l + 2] = v[2];
        N[l] = x;
        N[l + 1] = y;
        N[l + 2] = z;
        l += 3;
      }
    },
    X = w / 2,
    Y = h / 2,
    Z = d / 2;
  const front = (z) => quad([-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z], 0, 0, 1),
    side = (x) =>
      quad(
        [x, -Y, x > 0 ? Z : -Z],
        [x, -Y, x > 0 ? -Z : Z],
        [x, Y, x > 0 ? -Z : Z],
        [x, Y, x > 0 ? Z : -Z],
        x < 0 ? -1 : 1,
        0,
        0,
      ),
    top = (y) =>
      quad(
        [-X, y, y > 0 ? Z : -Z],
        [X, y, y > 0 ? Z : -Z],
        [X, y, y > 0 ? -Z : Z],
        [-X, y, y > 0 ? -Z : Z],
        0,
        y < 0 ? -1 : 1,
        0,
      );
  const T = 0.036,
    thin = (w <= T) + (h <= T) + (d <= T);
  if (thin >= 2) {
    if (w > T) {
      front(0);
      top(1e-6);
    } else if (h > T) {
      front(0);
      side(1e-6);
    } else {
      side(1e-6);
      top(1e-6);
    }
  } else if (d <= T) front(Z);
  else if (w <= 0.08 && d <= 0.08) {
    front(Z);
    side(-X);
    side(X);
  } else if (h <= 0.08 && d <= 0.08) {
    front(Z);
    top(-Y);
    top(Y);
  } else if (d <= 0.1) {
    front(Z);
    side(-X);
    side(X);
    top(-Y);
    top(Y);
  } else return 0;
  return l / 3;
}
export function slim(w, h, d) {
  const P = [],
    N = [];
  if (!bars(w, h, d, P, N)) return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}
// the same mesh for a distance: corners of small triangles that share a cube become one, triangles that lost their size go.
// Large triangles (boards, boxes, pictures) and every other attribute stay as they are.
export function coarse(geo, cell) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    p = g.attributes.position.array,
    n = p.length / 9,
    id = new Int32Array(n * 3).fill(-1),
    m = new Map(),
    S = [],
    keep = [],
    seen = new Set();
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    let l = 0;
    for (let k = 0; k < 3; k++) {
      const a = o + k * 3,
        b = o + ((k + 1) % 3) * 3;
      l = Math.max(l, Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]));
    }
    if (l > cell * 1.6) continue;
    for (let k = 0; k < 3; k++) {
      const a = o + k * 3,
        key = Math.round(p[a] / cell) + ',' + Math.round(p[a + 1] / cell) + ',' + Math.round(p[a + 2] / cell);
      let j = m.get(key);
      if (j === undefined) {
        j = S.length;
        m.set(key, j);
        S.push([0, 0, 0, 0]);
      }
      const s = S[j];
      s[0] += p[a];
      s[1] += p[a + 1];
      s[2] += p[a + 2];
      s[3]++;
      id[i * 3 + k] = j;
    }
  }
  for (let i = 0; i < n; i++) {
    const a = id[i * 3],
      b = id[i * 3 + 1],
      c = id[i * 3 + 2];
    if (a < 0) {
      keep.push(i);
      continue;
    }
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join();
    if (!seen.has(key)) {
      seen.add(key);
      keep.push(i);
    }
  }
  const o = new THREE.BufferGeometry();
  for (const [key, a] of Object.entries(g.attributes)) {
    const s = a.itemSize * 3,
      d = new a.array.constructor(keep.length * s);
    keep.forEach((i, j) => d.set(a.array.subarray(i * s, i * s + s), j * s));
    o.setAttribute(key, new THREE.BufferAttribute(d, a.itemSize, a.normalized));
  }
  const q = o.attributes.position.array;
  keep.forEach((i, j) => {
    if (id[i * 3] >= 0)
      for (let k = 0; k < 3; k++) {
        const s = S[id[i * 3 + k]];
        for (let t = 0; t < 3; t++) q[j * 9 + k * 3 + t] = s[t] / s[3];
      }
  });
  return o;
}
// things that stand on the pavement, one merged mesh for many places: cut into cells, full shape near, coarse further on, shadow while it can be seen
export function tiers(scene, g, m, name, { cell = 24, near = 9, S = 26, far = 120, size = 0.07, cast = true } = {}) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position.array,
    n = p.length / 9,
    C = new Map(),
    out = [];
  for (let i = 0; i < n; i++) {
    const o = i * 9,
      k =
        Math.floor((p[o] + p[o + 3] + p[o + 6]) / 3 / cell) +
        ',' +
        Math.floor((p[o + 2] + p[o + 5] + p[o + 8]) / 3 / cell);
    C.has(k) ? C.get(k).push(i) : C.set(k, [i]);
  }
  for (const l of C.values()) {
    const f = new THREE.BufferGeometry();
    for (const [key, a] of Object.entries(g.attributes)) {
      const s = a.itemSize * 3,
        d = new a.array.constructor(l.length * s);
      l.forEach((i, j) => d.set(a.array.subarray(i * s, i * s + s), j * s));
      f.setAttribute(key, new THREE.BufferAttribute(d, a.itemSize, a.normalized));
    }
    f.computeBoundingSphere();
    const c = f.boundingSphere.center.clone(),
      r = f.boundingSphere.radius;
    f.translate(-c.x, -c.y, -c.z);
    const q = l.length > 300 ? coarse(f, size) : f,
      mesh = (t, sh) => {
        const o = new THREE.Mesh(t, m);
        o.name = name;
        o.castShadow = sh;
        o.receiveShadow = true;
        return o;
      };
    const L = new THREE.LOD();
    L.position.copy(c);
    L.addLevel(mesh(f, cast), 0);
    if (q !== f) L.addLevel(mesh(q, cast), near + r * 0.8);
    if (cast) L.addLevel(mesh(q, false), S + r);
    L.addLevel(new THREE.Object3D(), far + r);
    L.updateMatrixWorld();
    scene.add(L);
    out.push(L);
  }
  return out;
}
