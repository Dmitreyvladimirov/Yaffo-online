// Where people belong to a place: sellers behind stalls or beside their goods, buyers looking at them, guests at the cafe tables.
// Only the places are chosen here; bodies and poses are js/walker/staff.js. Places are thinned out so that no spot of the city
// asks for more figures than Staff keeps alive. const k = new Keepers({ scene, G, low, shops: wares.L, stalls: bazaar.people, seats }); k.update(dt, pos)
import * as THREE from 'three';
import { Staff } from './walker/staff.js';
const R = 35,
  hash = (n) => {
    const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  };
// chairs of the cafe sets in js/worlds/real/goods.js: x, z, turn
const CHAIRS = {
  tea: [
    [-0.85, 0.35, 1.57],
    [0.32, 0.42, -1.45],
    [1.08, 0.95, 3],
  ],
  soup: [
    [-1, 0.35, 1.57],
    [0.1, 0.35, -1.57],
    [0.3, 0.35, 1.57],
    [1.4, 0.35, -1.57],
  ],
};
export class Keepers {
  constructor({ scene, G, low, shops = [], stalls = [], seats = true, max = low ? 3 : 8 }) {
    const all = [],
      add = (o, f, s, ry, q) => {
        const c = Math.cos(o.ry),
          d = Math.sin(o.ry);
        all.push({ x: o.x + c * s + d * f, z: o.z - d * s + c * f, ry: o.ry + ry, set: o, ...q });
      };
    for (const q of shops) {
      if (q.k === 'table') continue;
      const h = hash(q.x * 3.1 + q.z),
        L = seats && CHAIRS[q.k];
      if (L) {
        const a = Math.floor(h * L.length);
        for (const i of h < 0.3 ? [a] : [a, (a + (q.k === 'soup' ? (a % 2 ? -1 : 1) : 1) + L.length) % L.length])
          add(q, L[i][1], L[i][0], L[i][2], { do: 'drink', seat: 0.46, table: 0.745 });
      } else {
        const e = h < 0.5 ? -1 : 1,
          two = h > 0.35;
        if (two && h > 0.7) {
          add(q, 0.55, e * 1.75, -e * 1.35, { do: 'talk' });
          add(q, 0.55, e * 2.85, e * 1.75, { do: 'talk', pair: true });
        } else {
          add(q, 0.1, e * 1.62, -e * 0.35, { do: h < 0.2 ? 'phone' : 'talk', pair: true });
          if (two) add(q, 1.05, -e * 0.3, Math.PI + e * 0.2, { do: 'browse', table: 0.95 });
        }
      }
    }
    for (const { id, ...o } of stalls) all.push({ ...o, set: id });
    // free ground only
    const t = new THREE.Vector3(),
      free = (q) => {
        if (q.seat) return G.at(q.x, q.z) !== 2;
        t.set(q.x, 0, q.z);
        G.collide(t, 0.22);
        return G.at(q.x, q.z) === 0 && Math.hypot(t.x - q.x, t.z - q.z) < 0.3
          ? ((q.x = t.x), (q.z = t.z), true)
          : false;
      };
    const near = (q, r, L) => L.filter((e) => Math.hypot(e.x - q.x, e.z - q.z) < r),
      by = new Map(),
      ok = [];
    for (const q of all)
      if (free(q) && !near(q, 1.1, ok).some((e) => e.set !== q.set)) {
        ok.push(q);
        by.has(q.set) ? by.get(q.set).push(q) : by.set(q.set, [q]);
      }
    const key = (g) => hash(g[0].x + g[0].z * 7) - (typeof g[0].set === 'string' ? 1 : 0),
      L = (this.L = []);
    for (const g of [...by.values()].sort((a, b) => key(a) - key(b)))
      if (near(g[0], R, L).length + g.length <= max * 0.9) L.push(...g);
    for (const q of L) {
      q.y = G.ground(q.x, q.z, 0) + (G.at(q.x, q.z) === 1 ? 0 : 0.16);
      delete q.set;
    }
    this.staff = new Staff(scene, L, { low, max });
  }
  update(dt, c) {
    this.staff.update(dt, c);
    if (c.y < 1.5) this.staff.push(c);
  }
}
