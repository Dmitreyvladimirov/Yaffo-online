// Recorded human motion: Microsoft Rocketbox (MIT) for walking, running, stopping and idling, Universal Animation Library by
// Quaternius (CC0) for jumps. Everything is stored for the 43 bones of the Rocketbox skeleton.
import * as THREE from 'three';

export const raw = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
const qm = (a, b, o) => {
  const [ax, ay, az, aw] = a,
    [bx, by, bz, bw] = b;
  o[0] = ax * bw + aw * bx + ay * bz - az * by;
  o[1] = ay * bw + aw * by + az * bx - ax * bz;
  o[2] = az * bw + aw * bz + ax * by - ay * bx;
  o[3] = aw * bw - ax * bx - ay * by - az * bz;
  return o;
};
const qv = (q, v) => {
  const [x, y, z, w] = q,
    [a, b, c] = v,
    tx = 2 * (y * c - z * b),
    ty = 2 * (z * a - x * c),
    tz = 2 * (x * b - y * a);
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
};

export class Clip {
  // cyc: a loop that walks on the spot. Its phase is 0 when the left foot lands and .5 when the right one does.
  constructor(name, c, bones, rest, cyc) {
    this.name = name;
    this.f = c.f;
    this.d = c.d;
    this.n = bones.length;
    const n = this.n,
      F = c.f,
      q = raw(c.q, Int16Array);
    this.q = new Float32Array(F * n * 4);
    this.root = Float32Array.from(c.root);
    this.cyc = cyc;
    for (let b = 0; b < n; b++)
      for (let i = 0; i < F; i++) {
        let l = 0;
        for (let k = 0; k < 4; k++) {
          const v = q[(b * F + i) * 4 + k] / 32767;
          this.q[(i * n + b) * 4 + k] = v;
          l += v * v;
        }
        l = Math.sqrt(l) || 1;
        for (let k = 0; k < 4; k++) this.q[(i * n + b) * 4 + k] /= l;
      }
    this.len = this.root[(F - 1) * 3 + 2] - this.root[2];
    if (cyc) for (let i = 0, z0 = this.root[2]; i < F; i++) this.root[i * 3 + 2] -= z0 + (this.len * i) / (F - 1);
    this.speed = this.len / this.d;
    this.feet(bones, rest);
  }
  // where the ankles and the balls of the feet are in every frame, and when they rest on the ground
  feet(bones, rest) {
    const n = this.n,
      F = this.f,
      ix = (s) => bones.indexOf('Bip01_' + s),
      chain = (s) => {
        const o = [];
        for (let i = ix(s + '_Toe0'); i >= 0; i = rest[i][0]) o.unshift(i);
        return o;
      };
    this.toe = [];
    this.con = [];
    for (const s of ['L', 'R']) {
      const ch = chain(s),
        P = new Float32Array(F * 3),
        C = new Float32Array(F);
      for (let i = 0; i < F; i++) {
        let Q = null,
          p = [this.root[i * 3], this.root[i * 3 + 1], this.root[i * 3 + 2]];
        for (const b of ch) {
          const l = this.q.subarray((i * n + b) * 4, (i * n + b) * 4 + 4);
          if (Q) {
            const o = qv(Q, rest[b].slice(1, 4));
            p = p.map((v, k) => v + o[k]);
            Q = qm(Q, l, [0, 0, 0, 0]);
          } else Q = [...l];
        }
        P.set(p, i * 3);
      }
      let lo = 9;
      for (let i = 0; i < F; i++) lo = Math.min(lo, P[i * 3 + 1]);
      const dt = this.d / (F - 1);
      for (let i = 0; i < F; i++) {
        const a = this.cyc ? (i - 1 + F - 1) % (F - 1) : Math.max(0, i - 1),
          b = this.cyc ? (i + 1) % (F - 1) : Math.min(F - 1, i + 1),
          t = this.cyc ? 2 * dt : Math.max(1, b - a) * dt,
          vx = (P[b * 3] - P[a * 3]) / t,
          vz = (P[b * 3 + 2] - P[a * 3 + 2]) / t + (this.cyc ? this.speed : 0),
          v = Math.hypot(vx, vz);
        C[i] = P[i * 3 + 1] < lo + 0.045 && v < 0.35 + this.speed * 0.22 ? 1 : 0;
      }
      this.toe.push(P);
      this.con.push(C);
    }
    if (!this.cyc) return;
    const strike = (C) => {
      for (let i = 0; i < F - 1; i++) if (C[i] && !C[(i + F - 2) % (F - 1)] && C[(i + 1) % (F - 1)]) return i / (F - 1);
      return 0;
    };
    const a = strike(this.con[0]);
    let b = strike(this.con[1]) - a;
    b -= Math.floor(b);
    this.s0 = a;
    this.s1 = Math.max(0.35, Math.min(0.65, b));
  }
  time(ph) {
    ph -= Math.floor(ph);
    const u = ph < 0.5 ? ph * 2 * this.s1 : this.s1 + (ph - 0.5) * 2 * (1 - this.s1);
    return (this.s0 + u) % 1;
  }
  // adds this clip with weight w to a pose; u runs from 0 to 1
  add(pose, u, w) {
    const x = Math.max(0, Math.min(1, u)) * (this.f - 1),
      i = Math.min(this.f - 2, x | 0),
      k = x - i,
      n4 = this.n * 4,
      a = i * n4,
      b = a + n4,
      q = this.q,
      o = pose.q,
      r = this.root;
    for (let j = 0; j < n4; j += 4) {
      const s =
          q[a + j] * q[b + j] +
            q[a + j + 1] * q[b + j + 1] +
            q[a + j + 2] * q[b + j + 2] +
            q[a + j + 3] * q[b + j + 3] <
          0
            ? -k
            : k,
        x0 = q[a + j] * (1 - k) + q[b + j] * s,
        x1 = q[a + j + 1] * (1 - k) + q[b + j + 1] * s,
        x2 = q[a + j + 2] * (1 - k) + q[b + j + 2] * s,
        x3 = q[a + j + 3] * (1 - k) + q[b + j + 3] * s,
        g = o[j] * x0 + o[j + 1] * x1 + o[j + 2] * x2 + o[j + 3] * x3 < 0 ? -w : w;
      o[j] += x0 * g;
      o[j + 1] += x1 * g;
      o[j + 2] += x2 * g;
      o[j + 3] += x3 * g;
    }
    for (let j = 0; j < 3; j++) pose.r[j] += (r[i * 3 + j] * (1 - k) + r[i * 3 + 3 + j] * k) * w;
    pose.c[0] += (this.con[0][i] * (1 - k) + this.con[0][i + 1] * k) * w;
    pose.c[1] += (this.con[1][i] * (1 - k) + this.con[1][i + 1] * k) * w;
  }
}
export const CYC = ['stroll', 'walk', 'walkF2', 'runS', 'run', 'runF'];
// clips of a file are unpacked once for each skeleton; ready() gives them when they are already here
const got = new Map(),
  here = new Map();
export const ready = (rest) => here.get(rest);
export function loadClips(url, rest) {
  if (!got.has(rest))
    got.set(
      rest,
      unpack(url, rest).then(
        (c) => (here.set(rest, c), c),
        (e) => {
          got.delete(rest);
          throw e;
        },
      ),
    );
  return got.get(rest);
}
async function unpack(url, rest) {
  const j = await (await fetch(url)).json(),
    out = {};
  for (const [k, c] of Object.entries(j.clips))
    out[k] = new Clip(k, c, j.bones, rest, CYC.includes(k) || k === 'fwalk' || k === 'fstroll' || k === 'runF2');
  out.bones = j.bones;
  return out;
}
