// Motor cars (see coach.js): moving ones follow the real street graph, the rest are parked along it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, U } from './env.js';
import { along, inst, mover, rng, behind } from './city.js';
import { skin } from './skin.js';

export class Traffic {
  constructor(scene, w, G, n, clearOf) {
    const { COACH, coachMat, pool, smoke, plain, pick } = skin.cars,
      NK = (this.NK = COACH.length);
    const r = rng(1234),
      geo = COACH.map((c, k) => plain(k)),
      some = COACH.map((c) => c.geo(0.2)),
      mid = COACH.map((c) => c.geo(0.55)),
      fine = COACH.map((c) => c.geo(1));
    this.E = w.edges.map(([a, b, ow, wd, l]) => {
      const p = [];
      for (let i = 0; i < l.length; i += 2) p.push([l[i] / 10, l[i + 1] / 10]);
      let L = 0;
      const s = [0];
      for (let i = 1; i < p.length; i++) s.push((L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])));
      return { a, b, ow, w: wd / 10, p, s, L };
    });
    this.out = new Map();
    const put = (n, e, d) => {
      this.out.has(n) || this.out.set(n, []);
      this.out.get(n).push([e, d]);
    };
    this.E.forEach((e) => {
      put(e.a, e, 1);
      if (!e.ow) put(e.b, e, -1);
    });
    const park = [];
    for (const [, , ow, wd, l] of w.edges) {
      let L = 0;
      for (let i = 2; i < l.length; i += 2) L += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]) / 10;
      let d = 0;
      along(l, 5.6, (x, z, dx, dz) => {
        d += 5.6;
        if (d < 10 || d > L - 7 || r() < 0.42) return;
        const o = wd / 20 - 1,
          X = x - dz * o,
          Z = z + dx * o;
        if (
          G.at(X, Z) !== 1 ||
          G.at(X + dx * 2, Z + dz * 2) !== 1 ||
          clearOf(X, Z) ||
          w.cross.some((c) => Math.abs(c[0] / 10 - X) < 5 && Math.abs(c[1] / 10 - Z) < 5)
        )
          return;
        park.push([X, 0, Z, Math.atan2(dx, dz), 1, 0.94 + r() * 0.16, 0.92 + r() * 0.14, '']);
        const [kind, col] = pick
          ? pick(r, false)
          : ((k) => [k, COACH[k].cols[(r() * COACH[k].cols.length) | 0]])((r() * NK) | 0);
        park.at(-1).kind = kind;
        park.at(-1)[7] = col;
        G.block(X, Z, Math.atan2(dx, dz), 0.95, 1.9, 0, 1.8);
        for (const s of [-1.25, 0, 1.25]) G.circle(X + dx * s, Z + dz * s, 0.85);
      });
    }
    const M0 = coachMat(0),
      M1 = coachMat(1);
    COACH.forEach((_, k) =>
      inst(
        scene,
        geo[k],
        COACH[k].mat?.(0) || M0,
        park.filter((p) => p.kind === k),
        true,
        230,
        true,
      )?.forEach((m) => (m.userData.thin = 1)),
    );
    this.park = park;
    this.parked = park.length;
    // the nearest parked cars are shown in full detail, the simple copy steps aside
    this.T = [
      [fine, 22, 3],
      [some, 75, 12],
    ].map(([ge, far, n]) => ({
      far,
      n,
      M: COACH.map((c, k) => {
        const m = inst(
          scene,
          ge[k],
          c.mat?.(0) || M0,
          Array.from({ length: n }, () => [0, -50, 0, 0, 1, 1, 1, '#fff']),
        );
        m.frustumCulled = false;
        m.userData.thin = 1;
        return m;
      }),
    }));
    this.ht = 0;
    this.O2 = new THREE.Object3D();
    this.CC = new THREE.Color();
    this.c = [];
    if (!n) return;
    this.M = COACH.map((c, k) =>
      inst(
        scene,
        mid[k],
        c.mat?.(1) || M1,
        Array.from({ length: Math.max(1, Math.ceil((n - k) / NK)) }, () => [
          0,
          -50,
          0,
          0,
          1,
          1,
          1,
          c.cols[(r() * c.cols.length) | 0],
        ]),
      ),
    );
    this.L = inst(scene, ...pool(), Array(n).fill([0, -50, 0, 0, 1, 1, 1]), false);
    for (const m of this.M) mover(m, 240);
    for (const m of this.M)
      m.geometry.setAttribute('aS', (m.aS = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 2), 2)));
    this.S = inst(scene, ...smoke(U.uTime), Array(n).fill([0, -50, 0, 0, 1, 1, 1]), false);
    this.S.renderOrder = 5;
    this.S.geometry.setAttribute('aC', (this.aC = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)));
    for (let k = 0; k < n; k++) this.aC.setXYZW(k, ...(COACH[k % this.NK].pipe || [0, -50, 0]), 0);
    this.all = [...this.M, this.L, this.S];
    for (const m of this.all) m.frustumCulled = false;
    this.c = Array.from({ length: n }, () => ({ e: null, v: 0, x: 1e9, z: 0, ry: 0 }));
    this.o = new THREE.Object3D();
  }
  at(c) {
    const e = c.e,
      t = c.d > 0 ? c.t : e.L - c.t;
    let i = 1;
    while (i < e.s.length - 1 && e.s[i] < t) i++;
    const [A, B] = [e.p[i - 1], e.p[i]],
      l = e.s[i] - e.s[i - 1] || 1,
      u = (t - e.s[i - 1]) / l,
      dx = ((B[0] - A[0]) / l) * c.d,
      dz = ((B[1] - A[1]) / l) * c.d,
      o = e.ow ? -0.75 : 0.9;
    return [A[0] + (B[0] - A[0]) * u - dz * o, A[1] + (B[1] - A[1]) * u + dx * o, Math.atan2(dx, dz)];
  }
  near(dt, p) {
    const { COACH } = skin.cars;
    if ((this.ht -= dt) > 0) return;
    this.ht = 0.3;
    const O = this.O2,
      put = (c, m, i, s) => {
        O.position.set(c[0], s ? c[1] : -50, c[2]);
        O.rotation.set(0, c[3], 0);
        O.scale.set(c[4], c[5], c[6]);
        O.updateMatrix();
        m.setMatrixAt(i, O.matrix);
        m.instanceMatrix.needsUpdate = true;
      };
    COACH.forEach((_, k) => {
      const L = this.park
          .filter(
            (c) =>
              c.kind === k &&
              !c.up &&
              (c.D = Math.hypot(c[0] - p.x, c[2] - p.z)) < this.T[1].far &&
              !behind(c[0], c[2], p, 14),
          )
          .sort((a, b) => a.D - b.D),
        now = new Map();
      let j = 0;
      for (const T of this.T) {
        const s = [];
        while (s.length < T.n && j < L.length && L[j].D < T.far) s.push(L[j++]);
        T.M[k].userData.want = s;
        s.forEach((c, i) => now.set(c, [T, i]));
      }
      for (const c of this.near1 || [])
        if (c.kind === k && !now.has(c)) {
          c.at = c.far;
          put(c, c.at.m, c.at.i, 1);
          c.tier = null;
        }
      for (const T of this.T) {
        const m = T.M[k],
          s = m.userData.want;
        for (let i = 0; i < T.n; i++) {
          const c = s[i];
          if (!c) {
            if (m.userData.n > i) put([0, -50, 0, 0, 1, 1, 1], m, i, 0);
            continue;
          }
          c.far ||= c.at;
          if (!c.tier) put(c, c.far.m, c.far.i, 0);
          if (c.tier !== m || c.at.i !== i) {
            m.setColorAt(i, this.CC.set(c[7]));
            m.instanceColor.needsUpdate = true;
          }
          c.tier = m;
          c.at = { m, i };
          put(c, m, i, 1);
        }
        m.userData.n = s.length;
        m.visible = s.length > 0;
        m.count = Math.max(1, s.length);
      }
      this.next1 = (this.next1 || []).concat([...now.keys()]);
    });
    this.near1 = this.next1;
    this.next1 = null;
  }
  update(dt, p, block = []) {
    this.near(dt, p);
    if (!this.M) return;
    this.c.forEach((c, k) => {
      if (Math.hypot(c.x - p.x, c.z - p.z) > 230) {
        for (let t = 0; t < 20; t++) {
          const e = this.E[(Math.random() * this.E.length) | 0],
            q = e.p[0],
            d = Math.hypot(q[0] - p.x, q[1] - p.z);
          if (e.L < 15 || d > 215 || d < 60) continue;
          Object.assign(c, { e, d: 1, t: Math.random() * e.L * 0.5, v: 5, max: 7 + Math.random() * 4 });
          [c.x, c.z, c.ry] = this.at(c);
          break;
        }
      }
      if (!c.e) return;
      const fx = Math.sin(c.ry),
        fz = Math.cos(c.ry);
      let stop = false;
      const ahead = (x, z, n, s) => {
        const dx = x - c.x,
          dz = z - c.z,
          f = dx * fx + dz * fz;
        return f > 0 && f < n && Math.abs(dx * fz - dz * fx) < s;
      };
      if (p.y < 2 && ahead(p.x, p.z, 8, 1.5)) stop = true;
      if (!stop)
        for (const b of block)
          if (ahead(b.x, b.z, 9, 4.2) && Math.hypot(b.x - c.x, b.z - c.z) > 3.4) {
            stop = true;
            break;
          }
      for (const o of this.c)
        if (o !== c && ahead(o.x, o.z, 7.5, 1.4) && Math.cos(o.ry - c.ry) > -0.2) {
          stop = true;
          break;
        }
      c.stuck = stop && c.v < 0.2 ? (c.stuck || 0) + dt : 0;
      if (c.stuck > 12 && Math.hypot(c.x - p.x, c.z - p.z) > 40) {
        c.x = 1e9;
        return;
      }
      c.v += Math.max(-14 * dt, Math.min(3 * dt, (stop ? 0 : c.max) - c.v));
      c.v = Math.max(0, c.v);
      c.t += c.v * dt;
      if (c.t >= c.e.L) {
        const n = c.d > 0 ? c.e.b : c.e.a,
          op = (this.out.get(n) || []).filter((o) => o[0] !== c.e);
        if (!op.length) {
          c.x = 1e9;
          c.e = null;
          this.o.position.set(0, -50, 0);
          this.set(k);
          return;
        }
        const t = c.t - c.e.L;
        [c.e, c.d] = op[(Math.random() * op.length) | 0];
        c.t = Math.min(t, c.e.L);
      }
      const [x, z, ry] = this.at(c),
        q = Math.min(1, dt * 6),
        jump = Math.hypot(x - c.x, z - c.z) > 12;
      c.x = jump ? x : c.x + (x - c.x) * Math.min(1, dt * 9);
      c.z = jump ? z : c.z + (z - c.z) * Math.min(1, dt * 9);
      const tn = Math.atan2(Math.sin(ry - c.ry), Math.cos(ry - c.ry));
      c.ry += tn * q;
      c.odo = ((c.odo || 0) + c.v * dt) % 791.68;
      c.st = (c.st || 0) + (Math.max(-0.6, Math.min(0.6, tn * 1.6)) - (c.st || 0)) * q;
      this.M[k % this.NK].aS.setXY((k / this.NK) | 0, c.odo, c.st);
      this.aC.setW(k, c.v);
      this.o.position.set(c.x, 0, c.z);
      this.o.rotation.y = c.ry;
      this.set(k);
    });
    for (const m of this.all) m.instanceMatrix.needsUpdate = true;
    for (const m of this.M) m.aS.needsUpdate = true;
    this.aC.needsUpdate = true;
  }
  set(k) {
    this.o.updateMatrix();
    this.M[k % this.NK].setMatrixAt((k / this.NK) | 0, this.o.matrix);
    this.L.setMatrixAt(k, this.o.matrix);
    this.S.setMatrixAt(k, this.o.matrix);
  }
  // moving carriages as boxes for the camera
  solid() {
    return this.c
      .filter((c) => c.e)
      .map((c) => ({ x: c.x, z: c.z, s: Math.sin(c.ry), c: Math.cos(c.ry), hx: 0.98, hz: 2, y0: 0.1, y1: 2.1 }));
  }
  push(p) {
    for (const c of this.c) {
      const dx = p.x - c.x,
        dz = p.z - c.z;
      if (dx * dx + dz * dz > 16) continue;
      const f = Math.sin(c.ry),
        g = Math.cos(c.ry),
        a = dx * f + dz * g,
        b = dx * g - dz * f;
      if (Math.abs(a) < 2.4 && Math.abs(b) < 1.2) {
        const n = (b < 0 ? -1.2 : 1.2) - b;
        p.x += g * n;
        p.z -= f * n;
      }
    }
  }
}
