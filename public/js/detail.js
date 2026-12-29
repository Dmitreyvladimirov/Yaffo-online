// Small parts of a modelled house (bars, slats, window frames, cables) live in a mesh of their own: beyond R metres they are not drawn,
// beyond S metres they cast no shadow. The renderer chooses by distance itself (THREE.LOD), one extra draw call for a near house only.
// split(scene, geometry, material, name);  geometry: not indexed
import * as THREE from 'three';
const SMALL = 0.055; // square metres of one triangle: a slat is .02, a post .01, a pane or a stretch of wall far more
export function split(scene, g, m, name, { R = 80, S = 26 } = {}) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position.array,
    n = p.length / 9,
    fine = new Uint8Array(n);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 9,
      ax = p[o + 3] - p[o],
      ay = p[o + 4] - p[o + 1],
      az = p[o + 5] - p[o + 2],
      bx = p[o + 6] - p[o],
      by = p[o + 7] - p[o + 1],
      bz = p[o + 8] - p[o + 2];
    if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2 < SMALL) {
      fine[i] = 1;
      k++;
    }
  }
  const mesh = (q, cast) => {
    const o = new THREE.Mesh(q, m);
    o.name = name;
    o.castShadow = cast;
    o.receiveShadow = true;
    return o;
  };
  if (k < 600) {
    const o = mesh(g, true);
    scene.add(o);
    return o;
  }
  const part = (want, cnt) => {
    const q = new THREE.BufferGeometry();
    for (const [key, a] of Object.entries(g.attributes)) {
      const s = a.itemSize * 3,
        src = a.array,
        d = new src.constructor(cnt * s);
      let j = 0;
      for (let i = 0; i < n; i++)
        if (fine[i] === want) {
          for (let t = 0; t < s; t++) d[j + t] = src[i * s + t];
          j += s;
        }
      q.setAttribute(key, new THREE.BufferAttribute(d, a.itemSize, a.normalized));
    }
    return q;
  };
  const o = mesh(part(0, n - k), true),
    f = part(1, k);
  scene.add(o);
  f.computeBoundingSphere();
  const c = f.boundingSphere.center.clone(),
    r = f.boundingSphere.radius;
  f.translate(-c.x, -c.y, -c.z);
  const L = new THREE.LOD();
  L.position.copy(c);
  L.addLevel(mesh(f, true), 0);
  L.addLevel(mesh(f, false), S + r);
  L.addLevel(new THREE.Object3D(), R + r);
  L.updateMatrixWorld();
  scene.add(L);
  return o;
}
