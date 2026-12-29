// People: scanned and rigged characters from the Microsoft Rocketbox library (MIT), moved by recorded human motion.
import * as THREE from 'three';
import { std } from './env.js';
import { rng } from './city.js';

const raw = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
export const lib = { bones: [], av: {}, clip: {} };
export const folk = new Set();
let nth = 0; // everybody alive in the city, for js/walker/thin.js
const BALL = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
export const bound = (o) => {
  o.boundingSphere = BALL;
  o.frustumCulled = true;
}; // round any pose: who is behind the camera is not drawn
const HERO = 'Male_Adult_01',
  smooth = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };

export async function loadPeople(low, step, only) {
  // bones, movement and the first person come together, everybody else in a file of their own (build/people/split.py)
  const get = async (n) => {
      const r = await fetch('data/people/' + n + '.json');
      if (!r.ok) throw Error('people ' + r.status);
      return r.json();
    },
    rows = await get('core'),
    more = [...(only || [])].filter((k) => /^(Male|Female|Medical|Business)_/.test(k) && k !== HERO);
  step(0.5);
  rows.push(...(await Promise.all(more.map(get))));
  const tl = new THREE.TextureLoader(),
    tex = (n, col) =>
      tl.loadAsync('img/people/' + n + '.webp').then((t) => {
        if (col) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      });
  await Promise.all(
    rows.map(async (d) => {
      if (d.kind === 'bones') lib.bones = d.names;
      if (d.kind === 'clip') {
        const n = lib.bones.length,
          F = d.f,
          q = raw(d.q, Int16Array),
          t = d.t || Array.from({ length: F }, (_, i) => (i / (F - 1)) * d.d);
        const tr = lib.bones.map(
          (b, i) =>
            new THREE.QuaternionKeyframeTrack(
              b + '.quaternion',
              t,
              Float32Array.from(q.subarray(i * F * 4, (i + 1) * F * 4), (v) => v / 32767),
            ),
        );
        // the hips keep their recorded bob and sway; walking forward is done by the game
        tr.push(new THREE.VectorKeyframeTrack('Bip01.position', t, d.root));
        const c = new THREE.AnimationClip(d.id, d.d, tr);
        c.len = d.len;
        lib.clip[d.id] = c;
      }
      if (d.kind === 'person') {
        if (d.id !== HERO && only && !only.has(d.id)) return;
        const g = new THREE.BufferGeometry(),
          f = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
        f(
          'position',
          Float32Array.from(raw(d.pos, Int16Array), (v) => v / 8000),
          3,
        );
        f(
          'normal',
          Float32Array.from(raw(d.nor, Int8Array), (v) => v / 127),
          3,
        );
        f('uv', raw(d.uv, Uint16Array), 2, true);
        f('skinIndex', new Uint16Array(raw(d.si, Uint8Array)), 4);
        f('skinWeight', raw(d.sw, Uint8Array), 4, true);
        g.setIndex(new THREE.BufferAttribute(raw(d.ix, Uint16Array), 1));
        const hero = d.id === HERO,
          a = (lib.av[d.id] = { g, rest: d.rest, fem: d.id.includes('Female'), name: d.id }),
          [map, nm] = await Promise.all([tex(d.id, true), hero ? tex(d.id + '_n') : null]);
        // thin light around the outline towards the sun lifts the figure off the background
        a.mat = std(
          { map, normalMap: nm, alphaTest: 0.45, roughness: 0.72, side: THREE.DoubleSide },
          {
            key: 'person',
            color: 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))*.6+.12),diffuseColor.rgb,.9);',
            emissive:
              'vec3 pv=normalize(vFogW); float rim=pow(max(0.,1.-abs(dot((vec4(normal,0.)*viewMatrix).xyz,pv))),3.); totalEmissiveRadiance+=diffuseColor.rgb*uNight*uNight*vec3(.34,.24,.26); totalEmissiveRadiance+=diffuseColor.rgb*rim*uSunFog*(.12+.9*pow(max(dot(pv,uSunDir),0.),2.));',
          },
        );
      }
    }),
  );
  step(1);
}
// how far apart in the cycle two gaits are, so that blending keeps the same foot in front
const phase = {};
function offset(a, b) {
  const k = a + b;
  if (k in phase) return phase[k];
  const v = (c, u) => {
    const tr = lib.clip[c].tracks.find((t) => t.name === 'Bip01_L_Thigh.quaternion'),
      n = tr.times.length - 1,
      i = Math.round((u - Math.floor(u)) * n) * 4;
    return tr.values.subarray(i, i + 4);
  };
  let best = -1,
    at = 0;
  for (let o = 0; o < 24; o++) {
    let s = 0;
    for (let i = 0; i < 24; i++) {
      const p = v(a, i / 24),
        q = v(b, i / 24 + o / 24);
      s += Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]);
    }
    if (s > best) {
      best = s;
      at = o / 24;
    }
  }
  return (phase[k] = at);
}
const blob = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    q = g.createRadialGradient(32, 32, 1, 32, 32, 31);
  q.addColorStop(0, 'rgba(0,0,0,.75)');
  q.addColorStop(0.45, 'rgba(0,0,0,.34)');
  q.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};
let bm, bg;
export const names = () => Object.keys(lib.av).filter((k) => k !== HERO);
export class Person {
  constructor(scene, name = HERO, slow = false) {
    const A = lib.av[name] || lib.av[HERO];
    this.name = A.name;
    const f = A.fem ? 'f' : 'm';
    this.b = lib.bones.map((n, i) => {
      const b = new THREE.Bone(),
        r = A.rest[i];
      b.name = n;
      b.position.set(r[1], r[2], r[3]);
      b.quaternion.set(r[4], r[5], r[6], r[7]);
      return b;
    });
    this.m = new THREE.SkinnedMesh(A.g, A.mat);
    A.rest.forEach((r, i) => (r[0] < 0 ? this.m : this.b[r[0]]).add(this.b[i]));
    this.m.updateMatrixWorld(true);
    this.m.bind(new THREE.Skeleton(this.b));
    this.m.castShadow = this.m.receiveShadow = true;
    bound(this.m);
    this.nth = nth++;
    folk.add(this);
    scene.add(this.m);
    bm ||= new THREE.MeshBasicMaterial({
      map: blob(),
      transparent: true,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    });
    bg ||= new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2);
    this.s = new THREE.Mesh(bg, bm);
    this.s.position.y = 0.015;
    this.s.renderOrder = 1;
    this.m.add(this.s);
    this.mx = new THREE.AnimationMixer(this.m);
    this.g = [name === HERO ? 'midle' : f + 'idle', slow ? f + 'stroll' : f + 'walk', 'mrun', f + 'talk'];
    if (!lib.clip[this.g[0]]) this.g[0] = 'midle2';
    this.a = this.g.map((k) => {
      const a = this.mx.clipAction(lib.clip[k]);
      a.play();
      a.weight = 0;
      a.enabled = true;
      return a;
    });
    this.o = offset(this.g[1], 'mrun');
    this.ph = Math.random();
    this.t = Math.random() * 20;
    this.v = 0;
    this.air = 0;
  }
  // sit down after pose(): hips drop to the seat, thighs forward, shins down, hands on the knees. seat = height of the cushion above the feet
  sit(seat) {
    const q = (Person.q ||= new THREE.Quaternion()),
      Z = (Person.z ||= new THREE.Vector3(0, 0, 1)),
      B = (n) => this.b[lib.bones.indexOf('Bip01_' + n)],
      rest = lib.av[this.name].rest,
      set = (n, a) => {
        const r = rest[lib.bones.indexOf('Bip01_' + n)];
        B(n).quaternion.set(r[4], r[5], r[6], r[7]).multiply(q.setFromAxisAngle(Z, a));
      };
    this.b[0].position.y = seat;
    for (const s of ['L', 'R']) {
      set(s + '_Thigh', 1.5);
      set(s + '_Calf', -1.45);
      set(s + '_Foot', 0.05);
    }
  }
  // puts a hand where it is wanted. side 'L' or 'R'; at: wrist, pole: where the elbow points, fingers and palm: directions, all as seen from the person (x left, y up, z forward); grip 0..1
  reach(side, at, pole, fingers, palm, grip = 0.5) {
    const V = (Person.V ||= Array.from({ length: 12 }, () => new THREE.Vector3())),
      M = (Person.M ||= new THREE.Matrix4()),
      Q = (Person.Q ||= [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()]),
      ix = (Person.ix ||= Object.fromEntries(lib.bones.map((n, i) => [n.slice(6), i]))),
      B = (n) => this.b[ix[side + '_' + n]],
      up = B('UpperArm'),
      fo = B('Forearm'),
      ha = B('Hand');
    up.parent.updateWorldMatrix(true, false);
    const mw = this.m.matrixWorld,
      [A, T, D, P, E, X, Y, Z, W] = V;
    this.m.getWorldQuaternion(Q[0]);
    A.copy(up.position).applyMatrix4(up.parent.matrixWorld);
    T.set(...at).applyMatrix4(mw);
    const k = this.m.scale.x,
      a = fo.position.length() * k,
      b = ha.position.length() * k;
    D.copy(T).sub(A);
    const d = Math.min(D.length(), (a + b) * 0.995);
    D.normalize();
    P.set(...pole)
      .applyQuaternion(Q[0])
      .addScaledVector(D, -D.dot(P.clone()))
      .normalize();
    const c = (a * a + d * d - b * b) / (2 * a * d),
      h = Math.sqrt(Math.max(0, 1 - c * c));
    E.copy(D).multiplyScalar(c).addScaledVector(P, h);
    T.copy(D).multiplyScalar(d).addScaledVector(E, -a).normalize(); // E: upper arm, T: forearm
    const put = (o, x, y) => {
      X.copy(x).normalize();
      Y.copy(y).addScaledVector(X, -y.dot(X)).normalize();
      Z.crossVectors(X, Y);
      M.makeBasis(X, Y, Z);
      Q[1].setFromRotationMatrix(M);
      o.parent.getWorldQuaternion(Q[2]);
      o.quaternion.copy(Q[2].invert().multiply(Q[1]));
      o.updateWorldMatrix(false, false);
    };
    W.copy(T).negate();
    put(up, E, W);
    W.copy(E);
    put(fo, T, W);
    put(ha, D.set(...fingers).applyQuaternion(Q[0]), W.set(...palm).applyQuaternion(Q[0]));
    const rest = lib.av[this.name].rest,
      z = (Person.zz ||= new THREE.Vector3(0, 0, 1));
    for (const f of [1, 2, 3, 4])
      for (const e of ['', '1']) {
        const n = side + '_Finger' + f + e,
          r = rest[ix[n]];
        this.b[ix[n]].quaternion
          .set(r[4], r[5], r[6], r[7])
          .multiply(Q[1].setFromAxisAngle(z, grip * (e ? 1.5 : 1.15)));
      }
  }
  pose(dt, v, air, talk) {
    // v: speed in m/s
    this.v += (v - this.v) * Math.min(1, dt * 9);
    v = this.v;
    this.t += dt;
    this.air += ((air ? 1 : 0) - this.air) * Math.min(1, dt * 10);
    const move = smooth(0.05, 0.9, v),
      run = smooth(2.2, 4.6, v),
      L = (c) => lib.clip[this.g[c]].len;
    this.ph += (v * dt) / (L(1) * (1 - run) + L(2) * run);
    this.ph -= Math.floor(this.ph);
    const w = [talk ? 0 : 1 - move, move * (1 - run), move * run, talk ? 1 - move : 0],
      u = [this.t, this.ph * lib.clip[this.g[1]].duration, 0, this.t];
    let p = this.ph + this.o;
    u[2] = (p - Math.floor(p)) * lib.clip.mrun.duration;
    if (this.air > 0.02) {
      for (let i = 0; i < 4; i++) w[i] *= 1 - this.air;
      w[2] += this.air;
      if (air) this.ph += (0.28 - this.o - this.ph) * Math.min(1, dt * 3);
    }
    this.a.forEach((a, i) => {
      a.enabled = true;
      a.setEffectiveWeight(w[i]);
      a.time = u[i] % a.getClip().duration;
    });
    this.mx.update(0);
    this.s.visible = !air;
  }
}

export class Crowd {
  // make(i, slow) returns a dressed person
  constructor(scene, w, G, n, make) {
    const r = rng(99);
    this.L = w.paths.map((p) => {
      const a = [];
      for (let i = 0; i < p.length; i += 2) a.push([p[i] / 10, p[i + 1] / 10]);
      return a;
    });
    // the first few stand in pairs and chat, the rest walk
    this.G = G;
    this.a = Array.from({ length: n }, (_, i) => ({
      p: make(i, i % 3 === 0),
      x: 1e9,
      z: 0,
      k: 0.95 + r() * 0.08,
      pair: i < Math.floor(n * 0.25) * 2 ? i : -1,
    }));
  }
  // people who came through the lantern stand and walk where they were: [cast, x, z, turn, standing]
  place(list) {
    const free = new Set(this.a);
    for (const [cast, x, z, ry, stand] of list) {
      const L = [...free],
        o = L.find((q) => q.p.cast === cast) || L[0];
      if (!o) return;
      free.delete(o);
      let b = null;
      if (!stand)
        for (const l of this.L)
          for (let i = 0; i + 1 < l.length; i++) {
            const A = l[i],
              B = l[i + 1],
              ex = B[0] - A[0],
              ez = B[1] - A[1],
              n = Math.hypot(ex, ez) || 1,
              t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (z - A[1]) * ez) / n / n)),
              d = Math.hypot(x - A[0] - ex * t, z - A[1] - ez * t);
            if (!b || d < b.d)
              b = {
                l,
                i,
                d,
                f: ex * Math.sin(ry) + ez * Math.cos(ry) > 0,
                s: ((x - A[0]) * -ez + (z - A[1]) * ex) / n,
              };
          }
      if (stand || !b) {
        if (o.pair < 0) o.pair = 1000;
      } else
        Object.assign(o, {
          pair: -1,
          l: b.l,
          i: b.f ? b.i + 1 : b.i,
          d: b.f ? 1 : -1,
          off: Math.max(-1.5, Math.min(1.5, b.f ? b.s : -b.s)),
          sp: 1.25 * (o.p.pace || 1),
        });
      o.x = x;
      o.z = z;
      o.p.m.rotation.y = ry;
    }
  }
  spawn(o, c, first) {
    if (o.pair % 2 === 1) {
      const q = this.a[o.pair - 1];
      if (q.x > 1e8) {
        o.x = 1e9;
        return;
      }
      const a = Math.random() * 6.28;
      o.x = q.x + Math.sin(a) * 0.95;
      o.z = q.z + Math.cos(a) * 0.95;
      o.p.m.rotation.y = a + Math.PI;
      q.p.m.rotation.y = a;
      return;
    }
    if (o.pair >= 0)
      for (const q of this.spots || []) {
        const d = Math.hypot(q[0] - c.x, q[1] - c.z);
        if (d < 75 && d > (first ? 3 : 30) && !this.a.some((e) => e !== o && Math.hypot(e.x - q[0], e.z - q[1]) < 3)) {
          Object.assign(o, { x: q[0], z: q[1] });
          return;
        }
      }
    for (let t = 0; t < 30; t++) {
      const l = this.L[(Math.random() * this.L.length) | 0],
        i = (Math.random() * (l.length - 1)) | 0,
        u = Math.random(),
        A = l[i],
        B = l[i + 1],
        len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1,
        s = o.pair >= 0 ? (Math.random() < 0.5 ? -1.7 : 1.7) : 0,
        x = A[0] + (B[0] - A[0]) * u - ((B[1] - A[1]) / len) * s,
        z = A[1] + (B[1] - A[1]) * u + ((B[0] - A[0]) / len) * s,
        d = Math.hypot(x - c.x, z - c.z);
      if (
        d > (o.pair >= 0 ? 60 : 72) ||
        d < (first ? 5 : 45) ||
        (o.pair >= 0 &&
          [
            [0, 0],
            [1.2, 0],
            [-1.2, 0],
            [0, 1.2],
            [0, -1.2],
          ].some((q) => this.G.at(x + q[0], z + q[1]) !== 0))
      )
        continue;
      const f = Math.random() < 0.5;
      Object.assign(o, {
        l,
        i: f ? i + 1 : i,
        d: f ? 1 : -1,
        x,
        z,
        off: (Math.random() - 0.5) * 1.4,
        sp: Math.random() < 0.08 && !o.p.calm ? 3.6 : (1.05 + Math.random() * 0.5) * (o.p.pace || 1),
      });
      return;
    }
    o.x = 1e9;
  }
  update(dt, c, first) {
    for (const o of this.a) {
      let far = Math.hypot(o.x - c.x, o.z - c.z);
      if (far > 88) {
        this.spawn(o, c, first);
        far = Math.hypot(o.x - c.x, o.z - c.z);
      }
      const m = o.p.m;
      m.visible = o.x < 1e8;
      if (o.x > 1e8) continue;
      m.castShadow = far < 34;
      let v = 0;
      // distant figures are animated less often
      o.lag = (o.lag || 0) + dt;
      const due = far < 35 || (o.skip = ((o.skip || 0) + 1) % 3) === 0;
      if (o.pair < 0) {
        const q = o.l[o.i],
          pr = o.l[Math.max(0, Math.min(o.l.length - 1, o.i - o.d))],
          sx = q[0] - pr[0],
          sz = q[1] - pr[1],
          sl = Math.hypot(sx, sz) || 1;
        let dx = q[0] - (sz / sl) * o.off - o.x,
          dz = q[1] + (sx / sl) * o.off - o.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.5) {
          o.i += o.d;
          if (o.i < 0 || o.i >= o.l.length) {
            o.d *= -1;
            o.i += 2 * o.d;
            o.off *= -1;
          }
          continue;
        }
        const px = o.x - c.x,
          pz = o.z - c.z,
          pd = Math.hypot(px, pz);
        v = o.sp;
        if (pd < 1.5 && c.y < 2) {
          dx += (px / pd) * d * 1.3;
          dz += (pz / pd) * d * 1.3;
          v *= 0.7;
        }
        const n = Math.hypot(dx, dz) || 1,
          a = Math.atan2(dx, dz);
        let da = a - m.rotation.y;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        m.rotation.y += da * Math.min(1, dt * 5);
        o.x += (dx / n) * v * dt;
        o.z += (dz / n) * v * dt;
      }
      const y = this.G.ground(o.x, o.z, m.position.y) + (this.G.at(o.x, o.z) === 1 ? 0 : 0.16);
      m.position.set(o.x, first ? y : m.position.y + (y - m.position.y) * Math.min(1, dt * 10), o.z);
      m.scale.setScalar(o.k);
      if (due) {
        o.p.pose(o.lag, v, false, o.pair >= 0);
        o.p.after?.(far);
        o.lag = 0;
      }
    }
  }
}
