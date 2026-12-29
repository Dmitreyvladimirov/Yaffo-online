// People get simpler as they get smaller on the screen. The points of a body are shared by all its versions, only the list of triangles
// is new, so a version costs a few kilobytes. Versions are cut in the game itself, one a frame, the first time somebody needs them:
// that way sewn clothes, hats and instruments are covered as well, and nothing is added to the download but the cutter (MIT, 68 KB).
// const thin = new Thin(low); then thin.update(cam, height of the drawing in pixels, hero) every frame, before drawing.
import * as THREE from 'three';
import { folk } from '../people.js';

// how tall somebody is on the screen, in pixels, down to where a version is used; share of the triangles it keeps; how far it may stray, as part of the size
const STEPS = [
    [330, 1, 0],
    [120, 0.34, 0.012],
    [50, 0.1, 0.05],
    [0, 0.045, 0.1],
  ],
  HERO = [0.36, 0.008],
  SMALL = 160;
const cut = new WeakMap(),
  P = new THREE.Vector3();
let tool = null;

function simpler(g, keep, err) {
  const p = g.attributes.position,
    n = p.count,
    ix = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i),
    P3 = new Float32Array(n * 3),
    A = new Float32Array(n * 5),
    N = g.attributes.normal,
    T = g.attributes.uv;
  for (let i = 0; i < n; i++) {
    P3[i * 3] = p.getX(i);
    P3[i * 3 + 1] = p.getY(i);
    P3[i * 3 + 2] = p.getZ(i);
    if (N) {
      A[i * 5] = N.getX(i);
      A[i * 5 + 1] = N.getY(i);
      A[i * 5 + 2] = N.getZ(i);
    }
    if (T) {
      A[i * 5 + 3] = T.getX(i);
      A[i * 5 + 4] = T.getY(i);
    }
  }
  const want = Math.max(24, Math.floor((ix.length / 3) * keep)) * 3;
  let [out] = tool.simplifyWithAttributes(
    ix,
    P3,
    3,
    A,
    5,
    [0.25, 0.25, 0.25, 0.6, 0.6],
    null,
    want,
    err,
    keep < 0.2 || !g.attributes.skinIndex ? ['Permissive'] : [],
  );
  const q = new THREE.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.morphAttributes = g.morphAttributes;
  q.morphTargetsRelative = g.morphTargetsRelative;
  q.boundingSphere = g.boundingSphere;
  q.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(out) : out, 1));
  return q;
}
export class Thin {
  constructor(low) {
    this.low = low;
    this.full = low ? 600 : STEPS[0][0];
    this.jobs = [];
    this.tick = 0;
    import('../lib/meshopt_simplifier.js')
      .then(async (m) => {
        await m.MeshoptSimplifier.ready;
        tool = m.MeshoptSimplifier;
      })
      .catch((e) => console.warn('people stay whole', e));
  }
  // the version of a geometry, or null while it waits in line
  get(g, k, keep, err) {
    let v = cut.get(g);
    if (!v) cut.set(g, (v = {}));
    if (v[k] === undefined) {
      v[k] = null;
      this.jobs.push(() => {
        try {
          v[k] = simpler(g, keep, err);
        } catch (e) {
          v[k] = g;
          console.warn('thin', e);
        }
      });
    }
    return v[k];
  }
  dress(m, k, keep, err) {
    let all = true;
    m.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position) return;
      let w = o.userData.whole;
      if (!w || (o.geometry !== w && o.geometry !== o.userData.cut)) w = o.userData.whole = o.geometry; // somebody may have changed clothes
      if ((w.index ? w.index.count : w.attributes.position.count) / 3 < SMALL) return;
      const g = k ? this.get(w, k, keep, err) : w;
      if (g) o.geometry = o.userData.cut = g;
      else all = false;
    });
    return all;
  }
  update(cam, high, hero) {
    if (!tool) return;
    const s = (high / (2 * Math.tan((cam.fov * Math.PI) / 360))) * 1.75,
      t = this.tick++;
    for (const p of folk) {
      if ((t + p.nth) % 6) continue;
      const m = p.m;
      if (!m.visible || !m.parent) continue;
      P.setFromMatrixPosition(m.matrixWorld);
      const px = s / Math.max(0.5, P.distanceTo(cam.position)),
        was = p.step || 0;
      let k = STEPS.findIndex((q, i) => px >= (i ? q[0] : this.full));
      if (k > was && px > (k > 1 ? STEPS[k - 1][0] : this.full) * 0.9) k = k - 1 > was ? k - 1 : was;
      if (k === was && p.done) continue;
      p.step = k;
      p.done = this.dress(m, k, STEPS[k][1], STEPS[k][2]);
    }
    // a phone draws the hero lighter as well
    if (this.low && hero && t % 30 === 0) this.dress(hero, 'h', ...HERO);
    this.jobs.shift()?.();
  }
}
