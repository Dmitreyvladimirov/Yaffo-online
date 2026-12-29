// People get simpler as they get smaller on the screen. The points of a body are shared by all its versions, only the list of triangles is
// new. The lists are cut beforehand (people-lab/build/thin/) for every body, dress, hat and instrument, and lie in data/thin/; a geometry
// finds its own by the number of points and triangles and by its size. Whoever is not in the list stays whole: after a change of clothes run the build again.
// const thin = new Thin(low); then thin.update(cam, height of the drawing in pixels, hero) every frame, before drawing.
import * as THREE from 'three';
import { folk } from '../people.js';
import { WORLD } from '../skin.js';

// how tall somebody is on the screen, in pixels, down to where each version is used: whole, a third, a tenth, a twentieth of the triangles
const STEPS = [330, 120, 50, 0],
  SMALL = 160,
  P = new THREE.Vector3(),
  made = new WeakMap();
const load = (n) =>
  fetch('data/thin/' + n + '.json', { priority: 'low' })
    .then((r) => {
      if (!r.ok) throw Error('thin ' + r.status);
      return r.json();
    })
    .then((L) => {
      const m = new Map();
      for (const [n, t, b, ...v] of L) {
        const k = n + ':' + t;
        m.has(k) ? m.get(k).push({ b, v }) : m.set(k, [{ b, v }]);
      }
      return m;
    });
// the same outfit cut in another size has as many points, so the nearest box decides
function find(book, g, t) {
  const p = g.attributes.position,
    L = book.get(p.count + ':' + t);
  if (!L) return null;
  const b = [9, 9, 9, -9, -9, -9],
    a = p.array;
  for (let i = 0; i < a.length; i++) {
    const c = i % 3;
    if (a[i] < b[c]) b[c] = a[i];
    if (a[i] > b[c + 3]) b[c + 3] = a[i];
  }
  let best = 0.03,
    e = null;
  for (const q of L) {
    const d = q.b.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
    if (d < best) {
      best = d;
      e = q;
    }
  }
  return e;
}
function open(g, s) {
  const b = atob(s),
    ix = [];
  let i = 0,
    l = 0;
  const get = () => {
    let v = 0,
      m = 1,
      c;
    do {
      c = b.charCodeAt(i++);
      v += (c & 127) * m;
      m *= 128;
    } while (c > 127);
    return v & 1 ? -(v + 1) / 2 : v / 2;
  };
  while (i < b.length) {
    const x = l + get(),
      y = x + get(),
      z = y + get();
    ix.push(x, y, z);
    l = x;
  }
  const q = new THREE.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.morphAttributes = g.morphAttributes;
  q.morphTargetsRelative = g.morphTargetsRelative;
  q.boundingSphere = g.boundingSphere;
  q.setIndex(
    new THREE.BufferAttribute(g.attributes.position.count < 65536 ? new Uint16Array(ix) : new Uint32Array(ix), 1),
  );
  return q;
}
export class Thin {
  constructor(low) {
    this.low = low;
    this.full = low ? 600 : STEPS[0];
    this.jobs = [];
    this.tick = 0;
  }
  // the version k of a geometry, or null while it waits in line: one is opened a frame
  get(book, g, k, t) {
    let v = made.get(g);
    if (!v) made.set(g, (v = {}));
    if (v[k] === undefined) {
      v[k] = null;
      this.jobs.push(() => {
        const e = v[book.id] === undefined ? (v[book.id] = find(book, g, t)) : v[book.id];
        v[k] = e ? open(g, e.v[k === 'h' ? 0 : k - 1]) : g;
      });
    }
    return v[k];
  }
  dress(book, m, k) {
    let all = true;
    m.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position) return;
      let w = o.userData.whole;
      if (!w || (o.geometry !== w && o.geometry !== o.userData.cut)) w = o.userData.whole = o.geometry; // somebody may have changed clothes
      const t = Math.round((w.index ? w.index.count : w.attributes.position.count) / 3);
      if (t < SMALL) return;
      const g = k ? this.get(book, w, k, t) : w;
      if (g) o.geometry = o.userData.cut = g;
      else all = false;
    });
    return all;
  }
  update(cam, high, hero) {
    if (!this.asked) {
      this.asked = true;
      const on = (n) =>
        load(n).catch((e) => {
          console.warn('people stay whole', e);
          return null;
        });
      on(WORLD === 'magic' ? 'magic' : 'real').then((b) => {
        if (b) {
          b.id = 'p';
          this.book = b;
        }
      });
      if (this.low)
        on('hero').then((b) => {
          if (b) {
            b.id = 'q';
            this.own = b;
          }
        });
    }
    const s = (high / (2 * Math.tan((cam.fov * Math.PI) / 360))) * 1.75,
      t = this.tick++;
    if (this.book)
      for (const p of folk) {
        if ((t + p.nth) % 6) continue;
        const m = p.m;
        if (!m.visible || !m.parent) continue;
        P.setFromMatrixPosition(m.matrixWorld);
        const px = s / Math.max(0.5, P.distanceTo(cam.position)),
          was = p.step || 0;
        let k = STEPS.findIndex((q, i) => px >= (i ? q : this.full));
        if (k > was && px > (k > 1 ? STEPS[k - 1] : this.full) * 0.9) k = k - 1 > was ? k - 1 : was;
        if (k === was && p.done) continue;
        p.step = k;
        p.done = this.dress(this.book, m, k);
      }
    // a phone draws the hero lighter as well
    if (this.own && hero && t % 30 === 0) this.dress(this.own, hero, 'h');
    this.jobs.shift()?.();
  }
}
