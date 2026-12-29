// How a person moves. Mover turns the wish of the player into speed and heading with weight behind it; Gait turns speed, heading and
// the ground into a pose: recorded gaits blended by speed, feet that stay where they were put, knees that follow steps and slopes,
// a trunk that leans into starts, stops and curves, jumps with a take-off and a landing.
import * as THREE from 'three';
import { CYC } from './clips.js';

const V3 = THREE.Vector3,
  Q4 = THREE.Quaternion,
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// a spring without overshoot (or with, if d < 1)
class Spring {
  constructor(w, d = 1) {
    this.x = this.v = 0;
    this.w = w;
    this.d = d;
  }
  to(t, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.w * this.w * (t - this.x) - 2 * this.d * this.w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/* ---------- speed and heading ---------- */
export class Mover {
  // state: pos, vel (Vector3), yaw, vy, ground; floor(x, z) gives the height of the ground
  constructor(state) {
    this.s = state;
    this.yv = 0;
    this.skid = false;
    this.run = 0;
    state.vy ||= 0;
    state.ground ??= true;
  }
  // want: Vector3, where to and how fast; jump: true while the key is pressed
  step(dt, want, jump) {
    this.steer(dt, want);
    const s = this.s;
    s.pos.x += s.vel.x * dt;
    s.pos.z += s.vel.z * dt;
    this.height(dt, jump);
  }
  // only speed and heading: the game moves the body itself and keeps it out of walls
  steer(dt, want) {
    const s = this.s,
      sp = Math.hypot(want.x, want.z);
    let v = Math.hypot(s.vel.x, s.vel.z);
    if (s.ground) {
      if (sp > 0.05) {
        this.br = 0;
        const to = Math.atan2(want.x, want.z);
        let d = wrap(to - s.yaw);
        if (!this.skid && v > 3.4 && Math.abs(d) > 2.2) this.skid = true; // turning back at speed: brake first, then turn
        if (this.skid) {
          v = Math.max(0, v - 17 * dt);
          if (v < 1.3 || Math.abs(d) < 1.2) this.skid = false;
          d = 0;
          this.yv = damp(this.yv, 0, 14, dt);
        } else {
          // the faster the run, the wider the curve
          const w = 15 - Math.min(v, 7) * 0.75,
            n = Math.max(1, Math.ceil(dt / 0.01)),
            h = dt / n;
          for (let i = 0; i < n; i++) {
            this.yv += (w * w * wrap(to - s.yaw) - 2 * w * this.yv) * h;
            this.yv = clamp(this.yv, -13, 13);
            s.yaw += this.yv * h;
          }
          const goal = sp * clamp(Math.cos(d) * 1.15, v < 1 ? 0.08 : 0.45, 1);
          v = v < goal ? Math.min(goal, v + (12.5 - Math.min(v, 7) * 0.8) * dt) : Math.max(goal, v - 13 * dt);
        }
      } else {
        this.skid = false;
        this.br = Math.min(1, (this.br || 0) + dt / 0.07);
        v = Math.max(0, v - (10 + Math.max(0, v - 3.5) * 1.6) * this.br * dt);
        this.yv = damp(this.yv, 0, 16, dt);
        s.yaw += this.yv * dt;
      }
      s.vel.set(Math.sin(s.yaw) * v, 0, Math.cos(s.yaw) * v);
    } else if (sp > 0.05) {
      s.vel.x = damp(s.vel.x, want.x, 1.6, dt);
      s.vel.z = damp(s.vel.z, want.z, 1.6, dt);
      const d = wrap(Math.atan2(want.x, want.z) - s.yaw);
      this.yv = damp(this.yv, clamp(d * 4, -4, 4), 8, dt);
      s.yaw += this.yv * dt;
    }
    s.skid = this.skid;
  }
  height(dt, jump) {
    const s = this.s,
      gy = s.floor(s.pos.x, s.pos.z);
    if (s.ground && s.pos.y > gy + 0.45) {
      s.ground = false;
      s.vy = 0;
    }
    if (jump && s.ground) {
      s.ground = false;
      s.vy = 4.7;
    }
    s.hit = 0;
    if (!s.ground) {
      s.vy = Math.max(-11, s.vy - 13 * dt);
      s.pos.y += s.vy * dt;
      if (s.pos.y <= gy && s.vy < 0) {
        s.pos.y = gy;
        s.ground = true;
        s.hit = -s.vy;
        s.vy = 0;
      }
    } else s.pos.y = gy;
  }
}

/* ---------- pose ---------- */
const CL = 0.1,
  UA = 0.07; // how far the shoulders hang below the recording
const A = new V3(),
  B = new V3(),
  H = new V3(),
  K = new V3(),
  T = new V3(),
  P = new V3(),
  D = new V3(),
  E = new V3(),
  UP = new V3(0, 1, 0),
  q0 = new Q4(),
  q1 = new Q4(),
  q2 = new Q4(),
  q3 = new Q4(),
  eu = new THREE.Euler(0, 0, 0, 'YXZ');
export class Gait {
  // person: { m: SkinnedMesh, b: bones }, clips from loadClips()
  constructor(person, clips) {
    this.p = person;
    this.C = clips;
    const ix = Object.fromEntries(clips.bones.map((n, i) => [n.slice(6), i])),
      b = (n) => person.b[ix[n]];
    this.root = person.b[0];
    this.sp = [b('Spine'), b('Spine1'), b('Spine2')];
    this.neck = b('Neck');
    this.head = b('Head');
    this.arm = [b('L_UpperArm'), b('R_UpperArm')];
    this.leg = ['L', 'R'].map((s, i) => ({
      i,
      th: b(s + '_Thigh'),
      ca: b(s + '_Calf'),
      fo: b(s + '_Foot'),
      to: b(s + '_Toe0'),
      off: new V3(),
      yo: 0,
      lock: null,
      ly: 0,
      st: 1,
      o0: new V3(),
      y0: 0,
      dy: 0,
      lift: 0,
      c: 1,
      B: new V3(),
      A: new V3(),
      Q: new Q4(),
      T: new V3(),
      l1: 0,
      l2: 0,
    }));
    for (const l of this.leg) {
      l.l1 = l.ca.position.length();
      l.l2 = l.fo.position.length();
    }
    this.pose = { q: new Float32Array(clips.bones.length * 4), r: [0, 0, 0], c: [0, 0] };
    this.armPose = { q: new Float32Array(clips.bones.length * 4), r: [0, 0, 0], c: [0, 0] };
    this.aw = {};
    this.isArm = clips.bones.map((n) => /Clavicle|UpperArm|Forearm|Hand|Finger/.test(n));
    this.ph = 0;
    this.V = 0;
    this.t = Math.random() * 9;
    this.idleT = 0;
    this.air = 0;
    this.at = 0;
    this.land = 9;
    this.y = null;
    this.fw = new Spring(18, 0.8);
    this.sd = new Spring(10);
    this.hip = new Spring(17, 0.72);
    this.drop = new Spring(22);
    this.ay = new Spring(8);
    this.ap = new Spring(8);
    this.lastV = 0;
    this.lastYaw = null;
    this.moving = false;
    this.ik = true;
    this.k = person.k || 1;
    // third finger joints, forearm twist and eyes exist only in the detailed bodies
    const by = Object.fromEntries(person.b.map((o) => [o.name.slice(6), o])),
      rq = (n) => {
        const r = person.rest[person.b.indexOf(by[n])];
        return new Q4(r[4], r[5], r[6], r[7]).normalize();
      };
    this.fine = by.L_ForeTwist && {
      tip: ['L', 'R'].flatMap((s) =>
        [0, 1, 2, 3, 4].map((f) => ({
          o: by[`${s}_Finger${f}2`],
          from: by[`${s}_Finger${f}1`],
          r: rq(`${s}_Finger${f}2`),
          i: rq(`${s}_Finger${f}1`).invert(),
        })),
      ),
      tw: ['L', 'R'].map((s) => ({ o: by[s + '_ForeTwist'], h: by[s + '_Hand'], i: rq(s + '_Hand').invert() })),
      arm: [
        [by.L_Clavicle, CL],
        [by.R_Clavicle, -CL],
        [by.L_UpperArm, -UA],
        [by.R_UpperArm, UA],
      ],
      hand: ['L', 'R'].map((s) => ({ o: by[s + '_Hand'], r: rq(s + '_Hand') })),
      curl: ['L', 'R'].flatMap((s) =>
        [1, 2, 3, 4].map((f) => ({ o: by[`${s}_Finger${f}`], r: rq(`${s}_Finger${f}`) })),
      ),
      eye: [by.L_Eye, by.R_Eye].map((o) => ({ o, r: o.quaternion.clone() })),
    };
    this.bl = 2;
    this.ex = 0;
    this.ey = 0;
    this.et = 0;
  }
  update(dt, s) {
    if (dt <= 0) return;
    const C = this.C,
      X = this.pose,
      m = this.p.m,
      v = Math.hypot(s.vel.x, s.vel.z);
    this.t += dt;
    this.lastYaw ??= s.yaw;
    const yr = wrap(s.yaw - this.lastYaw) / dt;
    this.lastYaw = s.yaw;
    const acc = (v - this.lastV) / dt;
    this.lastV = v;
    this.acc = damp(this.acc || 0, acc, 25, dt);
    this.yr = yr;
    this.V = damp(this.V, v, v < this.V ? 13 : 20, dt);
    const V = this.V;
    // take-off, flight, landing
    if (!s.ground) {
      if (!this.up) {
        this.up = true;
        this.at = 0;
        this.vj = V;
        this.fromJump = s.vy > 1;
        this.side = this.ph < 0.5;
      }
      this.at += dt;
      this.land = 9;
    } else {
      if (this.up) {
        this.up = false;
        this.land = 0;
        if (V > 1) this.ph = this.side ? 0.47 : 0.97;
        this.hip.v -= Math.min(4.2, (s.hit || 2) * 0.62);
        this.hard = smooth(2.5, 7, s.hit || 0);
      }
      this.land += dt;
    }
    this.air = damp(this.air, s.ground ? 0 : 1, s.ground ? 16 : 18, dt);
    // which gaits, how much of each
    const go = smooth(0.12, 0.85, V);
    if (V > 0.25 && !this.moving && s.ground) {
      this.moving = true;
      const a = this.leg[0],
        b = this.leg[1],
        f = Math.sin(s.yaw),
        g = Math.cos(s.yaw),
        l = (a.B.x - b.B.x) * f + (a.B.z - b.B.z) * g;
      this.ph = (Math.abs(l) > 0.06 ? l > 0 : Math.abs(yr) > 1 ? yr > 0 : Math.random() < 0.5) ? 0.3 : 0.8;
    }
    if (V < 0.12) this.moving = false;
    if (V > 0.6) this.closed = false;
    let i = 0;
    while (i < CYC.length - 2 && V > C[CYC[i + 1]].speed * this.k) i++;
    const g0 = C[CYC[i]],
      g1 = C[CYC[i + 1]],
      k = smooth(0, 1, clamp((V / this.k - g0.speed) / (g1.speed - g0.speed), 0, 1));
    const len = (g0.len * (1 - k) + g1.len * k) * this.k; // a faster runner takes longer steps rather than more of them; the planted feet make up the difference
    const pace =
      this.fine && this.ik ? Math.max(V * (0.93 + 0.04 * smooth(5, 6.5, V)), V - Math.max(0, V - 4.2) * 0.45) : V;
    this.ph += ((pace * dt) / len) * (s.ground ? 1 : 0.3);
    this.ph -= Math.floor(this.ph);
    X.q.fill(0);
    X.r[0] = X.r[1] = X.r[2] = X.c[0] = X.c[1] = 0;
    const gr = 1 - this.air,
      still = 1 - go;
    let ld = still * (1 - smooth(0.25, 1.05, this.land)) * (this.hard || 0) * gr;
    this.idleT = still > 0.95 && gr > 0.95 ? this.idleT + dt : 0;
    // arms take the same clips, but cross over from one to the next in their own time: a hand is not thrown from a run to a rest in two frames
    const slow = !!this.fine,
      put = (c, u, w) => {
        c.add(X, u, w);
        if (slow) {
          const e = (this.aw[c.name] ||= { c, w: null, t: 0, u: 0 });
          e.t += w;
          e.u = u;
        }
      };
    if (go * gr > 0.001) {
      put(g0, g0.time(this.ph), go * gr * (1 - k));
      put(g1, g1.time(this.ph), go * gr * k);
    }
    const id = still * gr - ld;
    if (id > 0.001) {
      const f = this.idleT % (this.fine ? 33 : 19),
        w = smooth(7, 8, f) * (1 - smooth(10.6, 11.6, f)),
        z = this.fine && C.idle2 ? smooth(17, 18.2, f) * (1 - smooth(27.2, 28.4, f)) : 0,
        n = C.idle;
      put(n, (this.t % n.d) / n.d, id * (1 - w - z));
      if (w > 0) put(C.look, clamp((f - 7) / C.look.d, 0, 1), id * w);
      if (z > 0) put(C.idle2, clamp((f - 17) / C.idle2.d, 0, 1), id * z);
      X.c[0] += id - X.c[0] * 0;
      X.c[1] += id;
    }
    if (ld > 0.001) {
      const n = C.jumpLand;
      put(n, clamp(0.1 + (this.land / n.d) * 1.25, 0, 1), ld);
      X.c[0] += ld;
      X.c[1] += ld;
    }
    if (this.air > 0.001) {
      const a = this.air,
        r = smooth(1.5, 4, this.vj || 0) * 0.72,
        js = C.jumpStart;
      if (r > 0) {
        const g = C.runF2;
        put(g, g.time((this.side ? 0.27 : 0.8) + Math.min(0.12, this.at * 0.16)), a * r);
      }
      const down = smooth(1.5, -3.5, s.vy);
      put(js, this.fromJump ? clamp(0.1 + this.at * 0.42, 0.1, 0.34) : 0.34, a * (1 - r) * (1 - down));
      put(C.jumpLoop, (this.t % 2.5) / 2.5, a * (1 - r) * down);
    }
    const c0 = Math.min(1, X.c[0]),
      c1 = Math.min(1, X.c[1]),
      Bn = this.p.b,
      q = X.q;
    for (let j = 0; j < C.bones.length; j++) {
      const l = Math.hypot(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]) || 1;
      Bn[j].quaternion.set(q[j * 4] / l, q[j * 4 + 1] / l, q[j * 4 + 2] / l, q[j * 4 + 3] / l);
    }
    if (slow) this.arms(dt, Bn);
    // lean: forward when speeding up, back when braking, into the curve when turning
    const fw = this.fw.to(clamp(this.acc * 0.02, -0.2, 0.2) * (s.ground ? 1 : 0.2) + (s.skid ? -0.08 : 0), dt),
      sd = this.sd.to(s.ground ? clamp(-yr * v * 0.034, -0.36, 0.36) : 0, dt),
      y = s.pos.y;
    this.y ??= y;
    const jump = Math.abs(y - this.y) > 1.2;
    this.y = s.ground && !jump ? damp(this.y, y, 13, dt) : damp(this.y, y, 60, dt);
    const sway = this.fine
      ? go *
        gr *
        (0.02 + 0.055 * smooth(2.5, 4, V)) *
        Math.sin((this.ph + 0.02 + 0.1 * smooth(2.5, 4, V)) * Math.PI * 2)
      : 0;
    this.sway = sway;
    q0.setFromEuler(eu.set(fw, 0, sd + sway));
    const hip = clamp(this.hip.to(0, dt), -0.42, 0.12);
    this.root.position.set(X.r[0] * this.k, X.r[1] * this.k + hip, X.r[2] * this.k).applyQuaternion(q0);
    this.root.quaternion.premultiply(q0);
    const so = this.p.sole || [0, 0];
    m.position.copy(s.pos);
    this.root.position.y += this.y - s.pos.y - so[0] + (so[0] - so[1]) * smooth(1.8, 2.8, V);
    m.rotation.set(0, s.yaw, 0, 'YXZ');
    m.updateMatrixWorld(true);
    // moved from place to place, or carried: the feet forget where they stood
    const jumped = this.at0 && this.at0.distanceTo(s.pos) > 0.6 + v * dt * 2;
    (this.at0 ||= new V3()).copy(s.pos);
    if (jumped || !this.ik)
      for (const l of this.leg) {
        l.lock = null;
        l.off.set(0, 0, 0);
        l.o0.set(0, 0, 0);
        l.yo = l.y0 = l.dy = l.lift = 0;
        l.st = 1;
      }
    if (this.ik) this.feet(dt, s, [c0, c1], V, still);
    this.look(dt, s, yr, fw, sd, V);
    if (this.fine) this.detail(dt);
  }
  arms(dt, Bn) {
    const Y = this.armPose,
      q = Y.q,
      f = 1 - Math.exp(-dt * (this.air > 0.2 ? 18 : 8));
    q.fill(0);
    let sum = 0;
    for (const n in this.aw) {
      const e = this.aw[n];
      e.w = e.w === null ? e.t : e.w + (e.t - e.w) * f;
      e.t = 0;
      if (e.w > 0.004) {
        e.c.add(Y, e.c.cyc && !this.up ? e.c.time(this.ph) : e.u, e.w);
        sum += e.w;
      }
    }
    // the recorded wrists hang loose and bent, the recorded fists are clenched
    const calm = sum > 0.01 ? 1 : 0;
    if (calm)
      for (let j = 0; j < this.isArm.length; j++)
        if (this.isArm[j]) {
          const l = Math.hypot(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]) || 1;
          Bn[j].quaternion.set(q[j * 4] / l, q[j * 4 + 1] / l, q[j * 4 + 2] / l, q[j * 4 + 3] / l);
        }
    const fist = smooth(2.2, 3.2, this.V) * 0.32;
    if (calm) {
      for (const h of this.fine.hand) h.o.quaternion.slerp(h.r, 0.6);
      if (fist > 0) for (const h of this.fine.curl) h.o.quaternion.slerp(h.r, fist);
    }
  }
  detail(dt) {
    this.p.face?.('smile', 0.12);
    for (const [o, a] of this.fine.arm) o.quaternion.multiply(q0.setFromAxisAngle(E.set(0, 1, 0), a));
    for (const t of this.fine.tip)
      t.o.quaternion.copy(t.r).multiply(q0.identity().slerp(q1.copy(t.i).multiply(t.from.quaternion), 0.7));
    for (const t of this.fine.tw) {
      q1.copy(t.i).multiply(t.h.quaternion);
      t.o.quaternion.setFromAxisAngle(E.set(1, 0, 0), wrap(2 * Math.atan2(q1.x, q1.w)) * 0.5);
    }
    if ((this.bl -= dt) < -0.16) this.bl = 1.6 + Math.random() * 3.6;
    this.p.face?.('blink', this.bl < 0 ? Math.sin((-this.bl / 0.16) * Math.PI) : 0);
    if ((this.et -= dt) < 0) {
      this.et = 0.5 + Math.random() * 2.2;
      this.ex = (Math.random() - 0.5) * 0.34;
      this.ey = (Math.random() - 0.5) * 0.12;
    }
    for (const e of this.fine.eye) e.o.quaternion.copy(e.r).multiply(q0.setFromEuler(eu.set(this.ey, this.ex, 0)));
  }
  feet(dt, s, con, V, still) {
    const m = this.p.m,
      up = !s.ground;
    let need = 0;
    this.rough = Math.max(
      up ? 0 : smooth(2.5, 6, Math.abs(this.acc)),
      s.skid ? 1 : 0,
      smooth(2, 4, Math.abs(this.yr)),
      damp(this.rough || 0, 0, 5, dt),
    );
    const brake = smooth(-3, -8, this.acc);
    for (const l of this.leg) {
      l.A.setFromMatrixPosition(l.fo.matrixWorld);
      l.B.setFromMatrixPosition(l.to.matrixWorld);
      l.fo.getWorldQuaternion(l.Q);
      D.subVectors(l.B, l.A);
      const fy = Math.atan2(D.x, D.z),
        on = !up && con[l.i] > 0.5,
        other = this.leg[1 - l.i];
      if (up) {
        l.lock = null;
        l.st = 1;
      } else if (l.st < 1) {
        // a small step on the spot
        l.st = Math.min(1, l.st + dt / 0.27);
        const k = smooth(0, 1, l.st);
        l.off.copy(l.o0).multiplyScalar(1 - k);
        l.yo = l.y0 * (1 - k);
        l.lift = Math.sin(l.st * Math.PI) * (0.02 + Math.min(0.035, l.o0.length() * 0.12));
        if (l.st >= 1) {
          l.lock = l.B.clone().add(l.off);
          l.ly = fy;
          l.lift = 0;
        } else if (V > 0.5) {
          l.st = 1;
        }
      } else if (on) {
        if (!l.lock) {
          l.lock = l.B.clone().add(l.off);
          l.ly = fy + l.yo;
        }
        l.off.subVectors(l.lock, l.B);
        l.off.y = 0;
        l.yo = wrap(l.ly - fy);
        const e = l.off.length();
        if (
          still > 0.6
            ? (e > (this.closed ? 0.2 : 0.085) || Math.abs(l.yo) > 0.42) &&
              other.st >= 1 &&
              (e > 0.3 || e >= other.off.length() * 0.98)
            : e > 0.17 + V * 0.02 + brake * 0.14 || Math.abs(l.yo) > 0.7
        ) {
          if (still > 0.6) {
            l.st = 0;
            l.o0.copy(l.off);
            l.y0 = l.yo;
            this.closed = true;
          }
          l.lock = null;
        }
      } else l.lock = null;
      if (!l.lock && l.st >= 1) {
        const k = Math.exp(-dt * 11);
        l.off.multiplyScalar(k);
        l.yo *= k;
        l.lift = damp(l.lift, 0, 20, dt);
      }
      // height of the ground under the ball of the foot; a foot in the air also looks ahead for the next step
      const bx = l.B.x + l.off.x,
        bz = l.B.z + l.off.z,
        fs = l.w ? Math.hypot(bx - l.w[0], bz - l.w[1]) / dt : 0;
      l.w = [bx, bz]; // a foot that travels while the body starts, brakes or turns is carried over the ground, never dragged along it
      const clear =
        l.lock || up || l.st < 1
          ? 0
          : Math.max(0, Math.min(0.13, fs * 0.06) * this.rough - Math.max(0, l.B.y - this.y - 0.085));
      l.car = damp(l.car || 0, clear, clear > (l.car || 0) ? 40 : 18, dt);
      const sy = Math.sin(s.yaw),
        cy = Math.cos(s.yaw);
      let h = s.floor(bx, bz);
      if (!on && V > 0.3 && !up)
        h = Math.max(h, s.floor(bx + sy * 0.2, bz + cy * 0.2), s.floor(bx + sy * 0.08, bz + cy * 0.08));
      h = clamp(h - this.y, -0.5, 0.5);
      if (up) l.dy = Math.max(0, h + this.y + 0.03 - l.B.y);
      else l.dy = damp(l.dy, h, on ? 26 : h > l.dy ? 20 : 11, dt);
      q1.setFromAxisAngle(UP, l.yo);
      T.copy(l.A).sub(l.B).applyQuaternion(q1);
      l.Q.premultiply(q1);
      // the sole follows a slope, but not the edge of a step
      const hx = bx + T.x,
        hz = bz + T.z,
        dh = s.floor(bx, bz) - s.floor(hx, hz),
        dl = Math.hypot(T.x, T.z),
        pit = up || Math.abs(dh) > 0.075 ? 0 : -Math.atan2(dh, dl) * con[l.i];
      l.pi = damp(l.pi || 0, pit, 16, dt);
      if (Math.abs(l.pi) > 0.002) {
        E.crossVectors(UP, T).normalize().negate();
        q2.setFromAxisAngle(E, l.pi);
        T.applyQuaternion(q2);
        l.Q.premultiply(q2);
      }
      l.T.set(bx, l.B.y + l.dy + l.lift + l.car, bz).add(T);
      H.setFromMatrixPosition(l.th.matrixWorld);
      const R = (l.l1 + l.l2) * m.scale.x * 0.992,
        r = Math.hypot(l.T.x - H.x, l.T.z - H.z),
        dyh = H.y - l.T.y;
      if (Math.hypot(r, dyh) > R && r < R) need = Math.max(need, dyh - Math.sqrt(R * R - r * r));
    }
    const drop = up ? this.drop.to(0, dt) : this.drop.to(clamp(need, 0, 0.34), dt);
    if (drop > 0.0005) {
      this.root.position.y -= drop;
      m.updateMatrixWorld(true);
    }
    for (const l of this.leg) this.solve(l);
  }
  // hip, knee and ankle: the knee keeps the side it had in the recording
  solve(l) {
    H.setFromMatrixPosition(l.th.matrixWorld);
    K.setFromMatrixPosition(l.ca.matrixWorld);
    A.setFromMatrixPosition(l.fo.matrixWorld);
    T.copy(l.T).sub(H);
    const sc = this.p.m.scale.x,
      a = l.l1 * sc,
      b = l.l2 * sc,
      d = clamp(T.length(), Math.abs(a - b) + 0.02, (a + b) * 0.9985);
    T.normalize();
    P.subVectors(K, H);
    D.subVectors(A, H).normalize();
    P.addScaledVector(D, -P.dot(D));
    if (P.lengthSq() < 0.0004) {
      D.set(0, 0, 1).applyQuaternion(this.p.m.quaternion);
      P.addScaledVector(D, 0.02);
    }
    P.addScaledVector(T, -P.dot(T)).normalize();
    const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
    B.copy(T)
      .multiplyScalar(c * a)
      .addScaledVector(P, Math.sqrt(1 - c * c) * a); // knee, from the hip
    D.subVectors(K, H).normalize();
    E.copy(B).normalize();
    q1.setFromUnitVectors(D, E);
    l.ca.getWorldQuaternion(q0).premultiply(q1);
    l.th.getWorldQuaternion(q2).premultiply(q1);
    l.th.parent.getWorldQuaternion(q3);
    l.th.quaternion.copy(q3.invert()).multiply(q2);
    q3.copy(q0);
    D.subVectors(A, K).applyQuaternion(q1).normalize();
    E.copy(T).multiplyScalar(d).sub(B).normalize();
    q1.setFromUnitVectors(D, E);
    q3.premultiply(q1);
    l.ca.quaternion.copy(q2.invert()).multiply(q3);
    l.fo.quaternion.copy(q3.invert()).multiply(l.Q);
    l.th.updateMatrixWorld(true);
  }
  // which way the face looks, in the axes of the head bone: forward when the body rests
  faceAxis() {
    const R = this.p.rest,
      i = this.p.b.indexOf(this.head),
      ch = [];
    for (let k = i; k >= 0; k = R[k][0]) ch.unshift(k);
    const q = new Q4();
    for (const k of ch) q.multiply(q1.set(R[k][4], R[k][5], R[k][6], R[k][7]).normalize());
    return new V3(0, 0, 1).applyQuaternion(q.invert());
  }
  // the trunk rights itself against the lean, the eyes go where the turn goes or where s.look (yaw, pitch) says
  look(dt, s, yr, fw, sd, V) {
    let y = clamp(yr * 0.13, -0.55, 0.55),
      p = clamp(-fw * 0.4, -0.15, 0.15);
    if (s.look && V < 3) {
      const d = wrap(s.look.yaw - s.yaw),
        k = s.look.k ?? 1;
      if (Math.abs(d) < 2) {
        y += (clamp(d, -1, 1) - y) * k;
        p += (clamp(s.look.pitch, -0.4, 0.4) - p) * k;
      }
    }
    y = this.ay.to(y, dt);
    p = this.ap.to(p, dt);
    const turn = (b, a, c, e) => {
      b.parent.getWorldQuaternion(q3);
      q1.copy(this.p.m.quaternion)
        .multiply(q0.setFromEuler(eu.set(a, c, e)))
        .multiply(q2.copy(this.p.m.quaternion).invert());
      q2.copy(q3).invert().multiply(q1).multiply(q3);
      b.quaternion.premultiply(q2);
      b.updateMatrixWorld(true);
    };
    const up = this.fine ? smooth(0.4, 1.2, V) * (1 - smooth(2.2, 3.2, V)) * 0.085 : 0,
      sw = this.sway || 0;
    if (this.fine) turn(this.sp[0], -up * 0.6, 0, -sw * 0.5);
    turn(this.sp[1], -fw * 0.2 - up * 0.4, y * 0.12, -sd * 0.25 - sw * 0.5);
    turn(this.sp[2], -fw * 0.2, y * 0.2, -sd * 0.25);
    if (up > 0.002 && this.V > 0.4) for (const b of this.arm) turn(b, up * 1.3, 0, 0);
    turn(this.neck, p * 0.4 - fw * 0.2, y * 0.28, -sd * 0.15);
    let hy = 0,
      hp = 0;
    if (this.fine && V > 0.5) {
      D.set(0, 0, 1).applyQuaternion(this.p.m.quaternion);
      const a0 = Math.atan2(D.x, D.z);
      this.head.getWorldQuaternion(q0);
      this.hf ||= this.faceAxis();
      D.copy(this.hf).applyQuaternion(q0);
      hy = -clamp(wrap(Math.atan2(D.x, D.z) - a0 - y * 0.7), -0.4, 0.4) * 0.6 * smooth(0.5, 1.4, V);
      hp = -clamp(-Math.asin(clamp(D.y, -1, 1)) - p - 0.04, 0, 0.3) * 0.8 * smooth(2.5, 5, V);
    }
    turn(this.head, p * 0.6 - fw * 0.2 + hp, y * 0.4 + hy, -sd * 0.2);
  }
}
