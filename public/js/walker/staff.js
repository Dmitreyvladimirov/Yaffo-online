// People who belong to a place: sellers behind counters, buyers at the shelves, guests at the tables. Works in both looks.
// const staff = new Staff(scene, spots, { low }); then staff.update(dt, pos) every frame.
// spot: { x, y, z, ry, do, seat, table, id, pipe }   metres; y: floor under the feet, ry: where the person faces, seat: height of the seat,
// table: height of the counter or table top, id: a member of skin.people.CAST (chosen by itself if left out), pipe: [x, y, z] where the hose leaves a hookah
// pair: true for two who talk to each other, they take turns; staff.push(pos) keeps the player from walking through anybody
// do: serve, talk, browse, phone, sit, drink, hookah
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, canvasTex, U } from '../env.js';
import { lib } from '../people.js';
import { skin } from '../skin.js';
const V3 = THREE.Vector3,
  sm = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  FAR = 40,
  SEATED = { sit: 1, drink: 1, hookah: 1 };
const LIKE = {
  plain: {
    serve: ['cargo', 'saba', 'hijab', 'jacket', 'ethiopw', 'tee', 'datia', 'savta', 'jeansw'],
    hookah: ['tee', 'cargo', 'jacket', 'ethiop', 'summer', 'saba'],
  },
  magic: {
    serve: ['ethiopian', 'sous', 'yemenite', 'thobe', 'settler', 'lamper', 'haredit', 'elder'],
    hookah: ['elder', 'player', 'sous', 'dj', 'mage'],
  },
};
const cup = () =>
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.022, 0],
        [0.033, 0.03],
        [0.036, 0.068],
        [0.033, 0.068],
        [0.029, 0.03],
        [0.0, 0.012],
      ].map((q) => new THREE.Vector2(...q)),
      18,
    ),
  phone = () => new THREE.BoxGeometry(0.072, 0.148, 0.008),
  pipe = () =>
    mergeGeometries([
      new THREE.CylinderGeometry(0.009, 0.012, 0.2, 10),
      new THREE.CylinderGeometry(0.005, 0.008, 0.05, 10).translate(0, 0.12, 0),
    ]);
const puff = () =>
  canvasTex(64, 64, (g) => {
    const q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    q.addColorStop(0, 'rgba(255,255,255,.55)');
    q.addColorStop(0.5, 'rgba(255,255,255,.2)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
  });
export class Staff {
  constructor(scene, spots, { low = false, max = low ? 5 : 10 } = {}) {
    this.scene = scene;
    this.max = max;
    this.on = new Map();
    this.free = {};
    this.all = spots.map((s, i) => ({
      do: 'serve',
      table: SEATED[s.do] ? 0.74 : 1,
      seat: 0.46,
      ...s,
      i,
      t: (i * 3.7) % 11,
    }));
    this.tick = 0;
    this.G = {};
    this.M = {};
  }
  who(s) {
    const P = skin.people,
      ok = P.ORDER.filter((k) => lib.av[P.CAST[k].b]),
      pick = (L) => {
        const l = L.filter((k) => ok.includes(k));
        return l.length ? l[(s.i * 7 + 3) % l.length] : ok[s.i % ok.length];
      };
    if (s.id && ok.includes(s.id)) return s.id;
    const L = LIKE[skin.plain ? 'plain' : 'magic'][s.do];
    return L ? pick(L) : ok[(s.i * 5 + 2) % ok.length];
  }
  prop(k) {
    const mt = (this.M[k] ||=
        k === 'cup'
          ? std({ color: skin.plain ? '#f1ede4' : '#c9903c', roughness: 0.35 }, { key: 'staffcup' })
          : k === 'phone'
            ? std({ color: skin.plain ? '#4a6274' : '#e2d3ab', roughness: skin.plain ? 0.3 : 0.9 }, { key: 'staffcup' })
            : std({ color: '#7a2531', roughness: 0.5 }, { key: 'staffcup' })),
      g = (this.G[k] ||= { cup, phone, pipe }[k]().scale(...(k === 'cup' ? [1.12, 1.25, 1.12] : [1, 1, 1])));
    return new THREE.Mesh(g, mt);
  }
  enter(s) {
    const id = (s.who ||= this.who(s)),
      p = (this.free[id] ||= []).pop() || skin.people.dressed(this.scene, id, true);
    if (p.comp) p.comp.visible = false;
    if (p.bow) p.bow.visible = false;
    p.after = null;
    s.p = p;
    p.m.visible = true;
    p.m.scale.setScalar(0.96 + ((s.i * 0.37) % 1) * 0.07);
    p.m.position.set(s.x, s.y, s.z);
    p.m.rotation.set(0, s.ry, 0);
    p.near = false;
    s.look = { yaw: s.ry, pitch: 0, k: 0 };
    s.w = 0;
    const k = { drink: 'cup', phone: 'phone', hookah: 'pipe' }[s.do];
    if (k) {
      s.o = this.prop(k);
      this.scene.add(s.o);
    }
    if (s.do === 'hookah') {
      const mt = () =>
        new THREE.SpriteMaterial({ map: (this.M.puff ||= puff()), transparent: true, depthWrite: false, opacity: 0 });
      s.sm = [0, 1, 2].map(() => {
        const q = new THREE.Sprite(mt());
        this.scene.add(q);
        return q;
      });
      if (s.pipe) {
        const g = new THREE.BufferGeometry();
        s.hose = new THREE.Mesh(g, this.M.pipe);
        s.hose.frustumCulled = false;
        this.scene.add(s.hose);
      }
    }
    for (let i = 0; i < 3; i++) this.act(s, 0.1, null, 9);
  }
  leave(s) {
    const p = s.p;
    p.m.visible = false;
    if (p.st) p.st.look = null;
    this.free[s.who].push(p);
    s.p = null;
    for (const o of [s.o, s.hose, ...(s.sm || [])])
      if (o) {
        this.scene.remove(o);
        if (o === s.hose) o.geometry.dispose();
        if (o.isSprite) o.material.dispose();
      }
    s.o = s.hose = s.sm = null;
  }
  update(dt, pos) {
    if (this.tick++ % 12 === 0) {
      const L = this.all
          .map((s) => [s, Math.hypot(s.x - pos.x, s.z - pos.z) - (s.p ? 3 : 0)])
          .filter((q) => q[1] < FAR)
          .sort((a, b) => a[1] - b[1])
          .slice(0, this.max),
        keep = new Set(L.map((q) => q[0]));
      for (const s of this.all) if (s.p && !keep.has(s)) this.leave(s);
      let n = 0;
      for (const [s] of L)
        if (!s.p && n < 2) {
          this.enter(s);
          n++;
        }
    }
    for (const s of this.all) {
      if (!s.p) continue;
      const d = Math.hypot(s.x - pos.x, s.z - pos.z);
      s.p.m.castShadow = d < 14;
      s.lag = (s.lag || 0) + dt;
      if (d > 12 && (this.tick + s.i) % 3) continue;
      this.act(s, s.lag, pos, d);
      s.lag = 0;
    }
  }
  act(s, dt, pos, d) {
    const p = s.p,
      m = p.m,
      sit = SEATED[s.do],
      t = (s.t += dt),
      sin = Math.sin,
      k = m.scale.x,
      near = pos && d < 5 ? 1 : 0,
      L = s.look;
    // eyes: on the visitor who comes close, otherwise on the work at hand
    let yaw = s.ry + sin(t * 0.31 + s.i) * 0.3,
      pit = 0;
    if (s.do === 'phone') {
      yaw = s.ry;
      pit = 0.38;
    }
    if (s.do === 'talk' && s.pair) yaw = s.ry + sin(t * 0.5) * 0.1;
    if (s.do === 'browse') {
      yaw = s.ry + sin(t * 0.4) * 0.35;
      pit = 0.16 + sin(t * 0.23) * 0.14;
    }
    if (near && (s.do !== 'phone' || t % 17 < 3)) {
      const a = Math.atan2(pos.x - s.x, pos.z - s.z),
        q = Math.atan2(Math.sin(a - s.ry), Math.cos(a - s.ry));
      if (Math.abs(q) < 1.7) {
        yaw = s.ry + Math.max(-1.1, Math.min(1.1, q));
        pit = 0;
      }
    }
    const f = Math.min(1, dt * 3.5);
    L.yaw += Math.atan2(Math.sin(yaw - L.yaw), Math.cos(yaw - L.yaw)) * f;
    L.pitch += (pit - L.pitch) * f;
    L.k = 1;
    if (p.st) p.st.look = L;
    const talk =
      (s.do === 'talk' && (!s.pair || (t + (s.i % 2) * 5) % 10 < 6)) || (s.do === 'serve' && near && t % 14 < 8);
    m.position.set(s.x, s.y, s.z);
    m.rotation.set(0, s.ry, 0);
    p.pose(dt, 0, false, talk);
    m.position.set(s.x, s.y, s.z);
    if (sit) p.sit(s.seat / k);
    m.updateMatrixWorld(true);
    const at = (x, y, z) => [x / k, y / k, z / k],
      hd = H.setFromMatrixPosition(p.b[HEAD()].matrixWorld);
    m.worldToLocal(hd);
    const mouth = [hd.x, hd.y + (skin.plain ? -0.05 : 0.035), hd.z + 0.125],
      down = [
        [0, -0.15, 1],
        [0, -1, 0.1],
      ],
      T = s.table;
    if (s.do === 'serve') {
      const w = (s.w += ((talk || t % 22 > 13 ? 0 : 1) - s.w) * f);
      if (w > 0.02)
        for (const q of ['L', 'R']) {
          const g = q === 'L' ? 1 : -1;
          this.arm(p, q, w, at(g * 0.24, T + 0.045, 0.33), [g, -0.4, -0.6], [-g * 0.25, -0.12, 1], [0, -1, 0.1], 0.12);
        }
    }
    if (s.do === 'browse') {
      const c = t % 13,
        w = sm(1, 2.4, c) * (1 - sm(7.5, 9, c)),
        y = T + 0.16 + 0.12 * sin(t * 0.5 + s.i);
      if (w > 0.01)
        this.arm(
          p,
          'R',
          w,
          at(-0.14 + 0.1 * sin(t * 0.7), y, 0.44 + 0.03 * sin(t * 1.3)),
          [-0.7, -1, 0],
          [0.1, -0.1, 1],
          [0.5, -0.8, 0],
          0.35 + 0.2 * sin(t * 1.3),
        );
    }
    if (s.do === 'phone') {
      this.arm(
        p,
        'R',
        1,
        [hd.x - 0.075, hd.y - 0.3 + sin(t) * 0.004, hd.z + 0.27],
        [-0.7, -1, -0.2],
        [0.35, 0.85, 0.3],
        [0.45, 0.1, -1],
        0.4,
      );
      this.put(s.o, m, [hd.x - 0.025, hd.y - 0.15 + sin(t) * 0.004, hd.z + 0.285], [0.05, 0.85, -0.42], [0, 0.4, 0.9]);
    }
    if (sit) {
      const c = t % 11,
        up = s.do === 'sit' ? 0 : sm(2, 3.3, c) * (1 - sm(5.2, 6.6, c)),
        g = s.table && s.do !== 'hookah' ? 0 : 1;
      this.arm(p, 'L', 1, at(0.15, s.seat + 0.13, 0.36), [1, -0.3, -0.4], ...down, 0.2);
      if (s.do === 'sit') this.arm(p, 'R', 1, at(-0.15, s.seat + 0.13, 0.35), [-1, -0.3, -0.4], ...down, 0.2);
      if (s.do === 'drink') {
        const a = at(-0.16, T + 0.055, 0.36),
          b = [mouth[0] - 0.1, mouth[1] - 0.075, mouth[2] + 0.075],
          mx = (p, q) => p.map((v, i) => v + (q[i] - v) * up),
          h = mx(a, b),
          fi = mx([0.45, 0, 0.9], [0.88, 0.34, -0.05]),
          pa = mx([0.88, 0, -0.45], [0.05, 0.1, -1]);
        h[1] += Math.sin(up * Math.PI) * 0.03;
        this.arm(p, 'R', 1, h, [-1, -0.8, 0.1], fi, pa, 0.42);
        this.put(
          s.o,
          m,
          [0, 1, 2].map((i) => h[i] + fi[i] * 0.095 + pa[i] * 0.058 - (i === 1 ? 0.02 : 0)),
          [0, 1 - up * 0.1, -up * 0.42],
          [0, up * 0.42, 1],
        );
      }
      if (s.do === 'hookah') {
        const a = at(-0.13, s.seat + 0.24, 0.33),
          b = [mouth[0] - 0.05, mouth[1] - 0.17, mouth[2] + 0.09],
          h = a.map((v, i) => v + (b[i] - v) * up);
        this.arm(p, 'R', 1, h, [-1, -0.55, 0], [0.7, 0.3, 0.55], [0.6, 0.2, -0.75], 0.8);
        const e = [h[0] + 0.055, h[1] + 0.02, h[2] + 0.035];
        this.put(s.o, m, e, [0.0 - 0.1 * up, 0.72, -0.55], [0, 0.5, 0.8]);
        // breath out after the pipe goes down
        const o = c - 6.4;
        s.sm.forEach((q, i) => {
          const u = (o - i * 0.28) / 3.2;
          q.visible = u > 0 && u < 1;
          if (!q.visible) return;
          q.position
            .set(mouth[0] + sin(t + i) * 0.05 * u, mouth[1] + 0.02 + u * 0.38, mouth[2] + 0.06 + u * 0.5)
            .applyMatrix4(m.matrixWorld);
          q.scale.setScalar(0.09 + u * 0.62);
          q.material.opacity = 0.32 * sm(0, 0.12, u) * (1 - u);
        });
        if (s.hose && d < 22) {
          const a0 = new V3(...e).addScaledVector(UP.set(0.1 * up, -0.72, 0.55), 0.1).applyMatrix4(m.matrixWorld),
            z = new V3(...s.pipe),
            md = a0.clone().lerp(z, 0.5);
          md.y = Math.max(s.y + 0.05, Math.min(a0.y, z.y) - 0.22);
          s.hose.geometry.dispose();
          s.hose.geometry = new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([
              a0,
              a0
                .clone()
                .lerp(md, 0.55)
                .setY((a0.y + md.y) / 2 - 0.06),
              md,
              z,
            ]),
            16,
            0.0085,
            6,
          );
        }
      }
    }
  }
  // the thing in the hand: position, its up and its front, as seen from the person
  put(o, m, at, up, front) {
    const Y = B1.set(...up).normalize(),
      Z = B2.set(...front);
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    const X = B3.crossVectors(Y, Z);
    MX.makeBasis(X, Y, Z).setPosition(...at);
    o.matrixAutoUpdate = false;
    o.matrix.multiplyMatrices(m.matrixWorld, MX);
    o.matrixWorld.copy(o.matrix);
  }
  // keeps the player out of the people: call it with the position of the player after the walls had their say
  push(pos, r = 0.55) {
    for (const s of this.all) {
      if (!s.p || Math.abs(pos.y - s.y) > 1.2) continue;
      const x = pos.x - s.x,
        z = pos.z - s.z,
        d = Math.hypot(x, z);
      if (d < r && d > 1e-4) {
        pos.x = s.x + (x / d) * r;
        pos.z = s.z + (z / d) * r;
      }
    }
  }
  // reach() of the person, taken only in part
  arm(p, side, w, ...how) {
    if (w > 0.98) return p.reach(side, ...how);
    const I = (ARM[side] ||= lib.bones
        .map((n, i) => (n.startsWith('Bip01_' + side + '_') && /UpperArm|Forearm|Hand|Finger/.test(n) ? i : -1))
        .filter((i) => i >= 0)),
      was = I.map((i) => p.b[i].quaternion.clone());
    p.reach(side, ...how);
    I.forEach((i, j) => p.b[i].quaternion.copy(was[j].slerp(p.b[i].quaternion, w)));
    p.b[I[0]].updateWorldMatrix(false, true);
  }
}
const ARM = {},
  H = new V3(),
  UP = new V3(),
  B1 = new V3(),
  B2 = new V3(),
  B3 = new V3(),
  MX = new THREE.Matrix4();
let hi = -1;
const HEAD = () => (hi < 0 ? (hi = lib.bones.indexOf('Bip01_Head')) : hi);
