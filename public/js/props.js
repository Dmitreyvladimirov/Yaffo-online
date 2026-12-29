// Street things spread over the whole city: one draw call for those beside the player (full shape, with a shadow) and one for the rest
// within sight (rough shape, no shadow); nothing behind the camera.
// prop(scene, geometry, material, list, cast, range, { shape: own far shape, up: stands on a roof, seen from the street only close by })  list: [x, y, z, turn, sx, sy, sz, colour?]
// props(pos) every frame; the buffers are refilled when the player has moved a few metres.
import * as THREE from 'three';
import { behind } from './city.js';
const ALL = [],
  O = new THREE.Object3D(),
  C = new THREE.Color(),
  last = new THREE.Vector3(1e9, 0, 0);
let seen8 = '';
// vertices that share a small cube become one, triangles that lost their size go: roundness and thin parts disappear, the outline stays
export function rough(geo, cell) {
  const g = geo.index ? geo.toNonIndexed() : geo,
    p = g.attributes.position,
    c = g.attributes.color,
    m = new Map(),
    id = new Int32Array(p.count),
    S = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = Math.round(x / cell) + ',' + Math.round(y / cell) + ',' + Math.round(z / cell);
    let j = m.get(k);
    if (j === undefined) {
      j = S.length;
      m.set(k, j);
      S.push([0, 0, 0, 0]);
    }
    const s = S[j];
    s[0] += x;
    s[1] += y;
    s[2] += z;
    s[3]++;
    id[i] = j;
  }
  const P = [],
    K = [],
    seen = new Set();
  for (let i = 0; i < p.count; i += 3) {
    const t = [id[i], id[i + 1], id[i + 2]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const key = [...t].sort((a, b) => a - b).join();
    if (seen.has(key)) continue;
    seen.add(key);
    t.forEach((j, n) => {
      const s = S[j];
      P.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]);
      if (c) K.push(c.getX(i + n), c.getY(i + n), c.getZ(i + n));
    });
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (c) o.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  o.computeVertexNormals();
  return o;
}
export function prop(scene, geo, mat, list, cast = true, range = 120, { shape = null, up = false } = {}) {
  if (!list.length) return null;
  geo.boundingSphere || geo.computeBoundingSphere();
  const r = geo.boundingSphere.radius,
    n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
  let far = shape || geo;
  if (!shape && n > 60 && !mat.map && !geo.attributes.uv) {
    const q = rough(geo, Math.max(0.035, Math.min(0.11, r * 0.07))),
      k = q.attributes.position.count / 3;
    if (k > n * 0.12 && k < n * 0.8) far = q;
  }
  const near = Math.min(range, 14 + r * 2.5),
    mk = (g, s) => {
      const m = new THREE.InstancedMesh(g, mat, list.length);
      m.castShadow = s;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      m.userData.thin = 1;
      if (list[0][7]) m.setColorAt(0, C.set('#fff'));
      scene.add(m);
      return m;
    };
  const q = { list, near, range, up, M: far === geo && !cast ? [mk(geo, false)] : [mk(geo, cast), mk(far, false)] };
  ALL.push(q);
  last.x = 1e9;
  return q;
}
export function props(p) {
  let v = '';
  for (let i = 0; i < 12; i++) v += behind(p.x + 90 * Math.sin(i * 0.5236), p.z + 90 * Math.cos(i * 0.5236), p) ? 1 : 0; // the view has turned
  if (v === seen8 && last.distanceToSquared(p) < 16) return;
  last.copy(p);
  seen8 = v;
  for (const { list, near, range, up, M } of ALL) {
    const far = range * (up && p.y < 4 ? 0.6 : 1);
    for (const m of M) m.count = 0;
    for (const l of list) {
      const d = Math.hypot(l[0] - p.x, l[2] - p.z);
      if (d > far || behind(l[0], l[2], p, near + 4)) continue;
      const m = M[M.length > 1 && d > near ? 1 : 0];
      O.position.set(l[0], l[1], l[2]);
      O.rotation.y = l[3];
      O.scale.set(l[4], l[5], l[6]);
      O.updateMatrix();
      m.setMatrixAt(m.count, O.matrix);
      if (l[7]) m.setColorAt(m.count, C.set(l[7]));
      m.count++;
    }
    for (const m of M) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
