// What makes the player a lamplighter: cloak, hat, wand, broom and a small lantern that floats along.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, U } from './env.js';

const paint = (g, col) => {
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(col),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
export const HAT = (felt = '#17424a', band = '#ff8a2e') => {
  // a soft hat with a wide brim and a bent tip
  // the tip falls over in two folds, the felt is creased, the brim is thick and wavy
  const M = 34,
    N = 40,
    cone = new THREE.CylinderGeometry(1, 1, 1, N, M, true),
    a = cone.attributes.position,
    spine = new THREE.CatmullRomCurve3(
      [
        [0, 0.02, 0],
        [0, 0.11, 0],
        [0.012, 0.2, -0.012],
        [0.045, 0.275, -0.035],
        [0.075, 0.315, -0.095],
        [0.06, 0.3, -0.155],
        [0.05, 0.262, -0.18],
      ].map((q) => new THREE.Vector3(...q)),
    ),
    A = new THREE.Vector3(),
    T = new THREE.Vector3(),
    X = new THREE.Vector3(),
    Z = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) {
    const u = a.getY(i) + 0.5,
      an = Math.atan2(a.getZ(i), a.getX(i));
    spine.getPoint(u, A);
    spine.getTangent(u, T);
    X.set(1, 0, 0).addScaledVector(T, -T.x).normalize();
    Z.crossVectors(X, T);
    const r =
      (0.117 * (1 - u) ** 0.8 + 0.006) *
      (1 +
        0.07 * Math.sin(u * 34 + Math.sin(an + 1) * 2.2) * Math.min(1, u * 5) * (1 - u * 0.4) +
        0.03 * Math.sin(an * 3 + u * 9));
    a.setXYZ(
      i,
      A.x + (X.x * Math.cos(an) + Z.x * Math.sin(an)) * r,
      A.y + (X.y * Math.cos(an) + Z.y * Math.sin(an)) * r,
      A.z + (X.z * Math.cos(an) + Z.z * Math.sin(an)) * r,
    );
  }
  cone.computeVertexNormals();
  const brim = new THREE.LatheGeometry(
      [
        [0.1, 0.012],
        [0.14, 0.004],
        [0.19, 0.004],
        [0.228, 0.014],
        [0.243, 0.024],
        [0.247, 0.033],
        [0.241, 0.04],
        [0.225, 0.034],
        [0.185, 0.021],
        [0.14, 0.021],
        [0.1, 0.032],
      ].map((q) => new THREE.Vector2(...q)),
      56,
    ),
    b = brim.attributes.position;
  for (let i = 0; i < b.count; i++) {
    const x = b.getX(i),
      z = b.getZ(i),
      r = Math.hypot(x, z),
      k = (r - 0.1) / 0.147,
      an = Math.atan2(z, x);
    b.setY(i, b.getY(i) - z * z * 0.45 + k * k * (0.012 * Math.sin(an * 3 + 0.6) + 0.007 * Math.sin(an * 5)));
  }
  brim.computeVertexNormals();
  return mergeGeometries([
    paint(cone, felt),
    paint(brim, felt),
    paint(new THREE.CylinderGeometry(0.115, 0.121, 0.035, 16, 1, true).translate(0, 0.042, 0), band),
  ]);
};
let hatM;
export const hatMat = () =>
  (hatM ||= std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }, { key: 'felt' }));
// the head bone points up along its own x axis
export const wearHat = (person, geo) => {
  const h = person.b.find((b) => b.name === 'Bip01_Head'),
    m = new THREE.Mesh(geo, hatMat());
  m.rotation.set(0, 0, -Math.PI / 2);
  m.rotation.order = 'ZYX';
  m.scale.setScalar(1.12);
  m.position.set(0.14, 0.012, 0);
  m.castShadow = true;
  h.add(m);
  return m;
};

function broomGeo() {
  const c = new THREE.CatmullRomCurve3(
      [
        [0, 0.06, 1.05],
        [0, 0.0, 0.6],
        [0, 0.02, 0],
        [0, -0.02, -0.55],
      ].map((q) => new THREE.Vector3(...q)),
    ),
    P = [paint(new THREE.TubeGeometry(c, 20, 0.021, 8), '#6b4326')];
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996,
      r = Math.sqrt((i + 0.5) / 90),
      x = Math.cos(a) * r,
      y = Math.sin(a) * r,
      l = 0.6 + 0.13 * Math.sin(i * 7.3),
      s = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x * 0.04, y * 0.04, 0),
        new THREE.Vector3(x * 0.15, y * 0.15, -l * 0.45),
        new THREE.Vector3(x * 0.1, y * 0.1 - 0.02, -l),
      ]);
    P.push(
      paint(
        new THREE.TubeGeometry(s, 4, 0.0085, 3).translate(0, -0.02, -0.5),
        ['#c28b45', '#a8733a', '#d9a55a'][i % 3],
      ),
    );
  }
  for (const z of [-0.54, -0.62])
    P.push(
      paint(new THREE.TorusGeometry(0.058 + (z < -0.6 ? 0.03 : 0), 0.012, 6, 16).translate(0, -0.02, z), '#ff8a2e'),
    );
  return mergeGeometries(P);
}
function lanternGeo() {
  // six-sided lantern with a brass cap
  const P = [
    paint(new THREE.CylinderGeometry(0.03, 0.14, 0.1, 6).translate(0, 0.21, 0), '#a8793a'),
    paint(new THREE.CylinderGeometry(0.125, 0.1, 0.04, 6).translate(0, -0.16, 0), '#a8793a'),
    paint(new THREE.TorusGeometry(0.045, 0.009, 6, 14).translate(0, 0.3, 0), '#a8793a'),
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    P.push(
      paint(
        new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4)
          .rotateX(0)
          .translate(Math.sin(a) * 0.115, 0, Math.cos(a) * 0.115),
        '#a8793a',
      ),
    );
  }
  return mergeGeometries(P);
}
export const brass = () =>
  std(
    { vertexColors: true, roughness: 0.35, metalness: 0.55 },
    { key: 'brass', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.16;' },
  );
export const flame = (c = '#ffb14d', k = 2.6) =>
  patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), { key: 'flame' });
export { lanternGeo };

// the cloth is computed on a coarse net and drawn as a smooth surface through its points
const NX = 13,
  NY = 9,
  SUB = 4,
  MX = (NX - 1) * SUB + 1,
  MY = (NY - 1) * SUB + 1,
  W4 = Array.from({ length: SUB }, (_, i) => {
    const t = i / SUB,
      a = t * t,
      b = a * t;
    return [(-b + 2 * a - t) / 2, (3 * b - 5 * a + 2) / 2, (-3 * b + 4 * a + t) / 2, (b - a) / 2];
  }),
  tmp = new Float32Array(MX * NY * 3);
function smooth(P, out) {
  const at = (i, n) => Math.max(0, Math.min(n - 1, i));
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < MX; i++) {
      const a = Math.floor(i / SUB),
        w = W4[i % SUB],
        o = (j * MX + i) * 3;
      for (let c = 0; c < 3; c++) {
        let v = 0;
        for (let k = 0; k < 4; k++) v += P[(j * NX + at(a - 1 + k, NX)) * 3 + c] * w[k];
        tmp[o + c] = v;
      }
    }
  for (let j = 0; j < MY; j++) {
    const a = Math.floor(j / SUB),
      w = W4[j % SUB];
    for (let i = 0; i < MX; i++) {
      const o = (j * MX + i) * 3;
      for (let c = 0; c < 3; c++) {
        let v = 0;
        for (let k = 0; k < 4; k++) v += tmp[(at(a - 1 + k, NY) * MX + i) * 3 + c] * w[k];
        out[o + c] = v;
      }
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0),
  va = new THREE.Vector3(),
  vb = new THREE.Vector3(),
  qa = new THREE.Quaternion(),
  qb = new THREE.Quaternion(),
  qc = new THREE.Quaternion();
export class Hero {
  constructor(scene, me) {
    this.me = me;
    this.scene = scene;
    me.m.rotation.order = 'YXZ';
    const B = (n) => me.b.find((b) => b.name === 'Bip01_' + n);
    this.B = {
      neck: B('Neck'),
      sp: B('Spine2'),
      up: B('R_UpperArm'),
      fo: B('R_Forearm'),
      ha: B('R_Hand'),
      lu: B('L_UpperArm'),
      lf: B('L_Forearm'),
      lh: B('L_Hand'),
      pel: B('Pelvis'),
    };
    this.hat = wearHat(me, HAT());
    // wand: turned wood with a glowing end, held in the right hand
    this.wand = new THREE.Group();
    const w = new THREE.Mesh(
      mergeGeometries([
        paint(new THREE.CylinderGeometry(0.006, 0.012, 0.3, 8).translate(0, 0.19, 0), '#5b3720'),
        paint(new THREE.CylinderGeometry(0.014, 0.012, 0.09, 8), '#a8793a'),
        paint(new THREE.SphereGeometry(0.016, 8, 6).translate(0, -0.05, 0), '#a8793a'),
      ]),
      brass(),
    );
    this.wand.add(w);
    this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), flame());
    this.tip.position.y = 0.35;
    this.wand.add(this.tip);
    this.wand.position.set(0.085, 0.0, 0.025);
    this.wand.rotation.z = -Math.PI / 2;
    this.B.ha.add(this.wand);
    this.broom = new THREE.Mesh(broomGeo(), std({ vertexColors: true, roughness: 0.75 }));
    this.broom.castShadow = true;
    this.broom.visible = false;
    me.m.add(this.broom);
    this.lan = new THREE.Group();
    const lb = new THREE.Mesh(lanternGeo(), brass());
    lb.castShadow = false;
    this.lan.add(lb);
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10).scale(1, 1.4, 1), flame());
    this.lan.add(this.core);
    scene.add(this.lan);
    this.lan.position.copy(me.m.position);
    // cloak: a small cloth of points held at the shoulders
    this.p = new Float32Array(NX * NY * 3);
    this.o = new Float32Array(NX * NY * 3);
    const g = (this.g = new THREE.BufferGeometry()),
      ix = [],
      uv = [];
    for (let j = 0; j < MY; j++)
      for (let i = 0; i < MX; i++) {
        uv.push(i / (MX - 1), j / (MY - 1));
        if (i + 1 < MX && j + 1 < MY) {
          const a = j * MX + i;
          ix.push(a, a + 1, a + MX, a + 1, a + MX + 1, a + MX);
        }
      }
    g.setIndex(ix);
    this.fine = new Float32Array(MX * MY * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.fine, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const co = (this.collar = new THREE.Mesh(
      mergeGeometries([
        paint(new THREE.TorusGeometry(0.098, 0.034, 8, 24).rotateX(Math.PI / 2).scale(1.15, 1, 0.95), '#1c5660'),
        paint(new THREE.SphereGeometry(0.026, 10, 8).translate(0, -0.012, 0.118), '#ffb14d'),
      ]),
      std({ vertexColors: true, roughness: 0.8 }),
    ));
    co.castShadow = true;
    scene.add(co);
    this.col = { value: new THREE.Color('#1c5660') };
    this.trail = new THREE.Color('#ffb14d');
    const mat = std(
      { side: THREE.DoubleSide, roughness: 0.9 },
      {
        key: 'cloak',
        uniforms: { uCloak: this.col },
        vHead: 'varying vec2 vC;',
        vMain: 'vC=uv;',
        fHead: 'varying vec2 vC; uniform vec3 uCloak;',
        color:
          'diffuseColor.rgb=gl_FrontFacing?uCloak*(.8+.35*vC.y):vec3(.95,.38,.1); if(gl_FrontFacing){ float hem=smoothstep(.925,.93,vC.y)*smoothstep(.985,.98,vC.y); vec2 st=fract(vC*vec2(7.,6.))-.5; float star=smoothstep(.055,.03,length(st))*step(.45,fract(sin(dot(floor(vC*vec2(7.,6.)),vec2(12.9,78.2)))*437.5))*step(.35,vC.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.3),max(hem,star)); }',
        emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.07;',
      },
    );
    mat.defines = { ...mat.defines, USE_UV: '' };
    this.cloak = new THREE.Mesh(g, mat);
    this.cloak.frustumCulled = false;
    this.cloak.castShadow = true;
    scene.add(this.cloak);
    this.cast = 0;
    this.dir = new THREE.Vector3(0, 0, 1);
    this.fly = false;
    this.reset = true;
  }
  // turn a limb so that it points along dir; k is how much of the turn is taken
  aim(b, dir, k) {
    b.updateWorldMatrix(true, false);
    b.getWorldQuaternion(qa);
    va.set(1, 0, 0).applyQuaternion(qa);
    qb.setFromUnitVectors(va, dir).multiply(qa);
    b.parent.getWorldQuaternion(qc);
    qb.premultiply(qc.invert());
    b.quaternion.slerp(qb, k);
    b.updateWorldMatrix(false, true);
  }
  tipAt(v) {
    return this.tip.getWorldPosition(v);
  }
  update(dt, lit, indoor, ride = false) {
    // inside a moving tram the air moves along: cloak and lantern travel with the wearer
    const M0 = this.me.m.position;
    if (!this.fly && this.was) {
      /* on foot the air follows by .6, or a run would turn the cloak inside out */ const f = ride ? 1 : 0.6,
        d = [(M0.x - this.was.x) * f, (M0.y - this.was.y) * f, (M0.z - this.was.z) * f];
      if (Math.hypot(...d) < 3) {
        for (let i = 0; i < NX * NY * 3; i++) {
          this.p[i] += d[i % 3];
          this.o[i] += d[i % 3];
        }
        if (ride) {
          this.lan.position.x += d[0];
          this.lan.position.z += d[2];
        }
      }
    }
    (this.was ||= new THREE.Vector3()).copy(M0);
    this.lan.scale.setScalar(ride ? (this.ls ??= this.lan.scale.x) * 0.5 : (this.ls ??= this.lan.scale.x));
    const m = this.me.m,
      t = U.uTime.value;
    this.broom.visible = this.fly;
    m.updateMatrixWorld(true);
    const c = Math.min(1, this.cast * 4);
    if (this.fly) {
      // both hands reach for the handle, the right one lets go to cast
      this.broom.position.set(0, 0.93, 0.12);
      m.updateMatrixWorld(true);
      const at = new THREE.Vector3(0, 0.98, 0.62).applyMatrix4(m.matrixWorld);
      for (const [u, f, k] of [
        [this.B.lu, this.B.lf, 1],
        [this.B.up, this.B.fo, 1 - c],
      ])
        for (const b of [u, f])
          if (k > 0.05) {
            b.getWorldPosition(vb);
            this.aim(b, vb.subVectors(at, vb).normalize(), k);
          }
    }
    if (c > 0) {
      this.aim(this.B.up, this.dir, c);
      this.aim(this.B.fo, this.dir, c * 0.95);
      this.aim(this.B.ha, this.dir, c * 0.9);
    }
    this.cast = Math.max(0, this.cast - dt);
    m.updateMatrixWorld(true);
    this.cloth(Math.min(dt, 0.033));
    this.tip.scale.setScalar(1 + c * 1.6);
    // the lantern floats over the left shoulder
    const a = m.rotation.y,
      s = Math.sin(a),
      q = Math.cos(a),
      side = this.fly ? 0.75 : 0.62;
    va.set(
      m.position.x + q * side - s * 0.1,
      m.position.y + 1.75 + Math.sin(t * 1.7) * 0.05,
      m.position.z - s * side - q * 0.1,
    );
    if (this.lan.position.distanceTo(va) > 5) this.lan.position.copy(va);
    this.lan.position.lerp(va, 1 - Math.exp(-dt * 7));
    this.lan.rotation.set(Math.sin(t * 1.3) * 0.08, t * 0.3, Math.sin(t * 1.9) * 0.08);
    const k = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3);
    this.core.scale.setScalar(k);
    U.uMP.value[0].set(this.lan.position.x, this.lan.position.y + 0.1, this.lan.position.z, indoor ? 5 : 11);
    U.uMC.value[0].setRGB(1.25 * k, 0.72 * k, 0.32 * k);
  }
  cloth(dt) {
    const m = this.me.m,
      P = this.p,
      O = this.o,
      a = m.rotation.y;
    this.B.neck.getWorldPosition(va);
    const nx = va.x,
      ny = va.y - 0.045,
      nz = va.z;
    this.collar.position.set(nx + Math.sin(m.rotation.y) * 0.02, ny + 0.035, nz + Math.cos(m.rotation.y) * 0.02);
    this.collar.rotation.set(0.22 + m.rotation.x, m.rotation.y, m.rotation.z, 'YXZ');
    this.collar.visible = this.cloak.visible;
    this.B.pel.getWorldPosition(vb);
    const hx = vb.x,
      hy = vb.y,
      hz = vb.z,
      seg = 0.128,
      L = 1.12;
    const S = Math.sin(a),
      Q = Math.cos(a),
      pin = (i) => {
        const u = i / (NX - 1),
          an = Math.PI + (u - 0.5) * -4.3,
          x = Math.sin(an) * 0.205,
          z = Math.cos(an) * 0.125 - 0.02,
          e = Math.abs(u - 0.5) * 2;
        return [nx + x * Q + z * S, ny - 0.02 - 0.05 * Math.sin(e * 1.9) + (e > 0.9 ? 0.015 : 0), nz - x * S + z * Q];
      };
    if (this.reset || Math.hypot(P[0] - nx, P[1] - ny, P[2] - nz) > 1.6) {
      this.reset = false;
      for (let i = 0; i < NX; i++) {
        const q = pin(i);
        for (let j = 0; j < NY; j++) {
          const k = (j * NX + i) * 3,
            f = 1 + j * 0.07;
          P[k] = O[k] = nx + (q[0] - nx) * f;
          P[k + 1] = O[k + 1] = q[1] - j * seg;
          P[k + 2] = O[k + 2] = nz + (q[2] - nz) * f;
        }
      }
    }
    const t = U.uTime.value,
      g = 9.8 * dt * dt * 0.55;
    for (let k = NX; k < NX * NY; k++) {
      const q = k * 3,
        r = (k / NX) | 0,
        w = Math.sin(t * 2.1 + P[q] * 2 + P[q + 1] * 3) * 0.0009,
        flap = this.fly ? ((Math.sin(t * 11 - r * 0.95 + (k % NX) * 0.22) * 0.0032 * r) / NY) * 2 : 0;
      for (let c = 0; c < 3; c++) {
        const v = (P[q + c] - O[q + c]) * 0.955;
        O[q + c] = P[q + c];
        P[q + c] += Math.max(-0.12, Math.min(0.12, v)) + (c === 1 ? flap - g * (this.fly ? 1.7 : 1) : w);
      }
    }
    const con = (a, b, d) => {
      const A = a * 3,
        B = b * 3,
        x = P[B] - P[A],
        y = P[B + 1] - P[A + 1],
        z = P[B + 2] - P[A + 2],
        l = Math.hypot(x, y, z) || 1e-6,
        wa = a < NX ? 0 : b < NX ? 1 : 0.5,
        wb = b < NX ? 0 : a < NX ? 1 : 0.5,
        f = (l - d) / l;
      P[A] += x * f * wa;
      P[A + 1] += y * f * wa;
      P[A + 2] += z * f * wa;
      P[B] -= x * f * wb;
      P[B + 1] -= y * f * wb;
      P[B + 2] -= z * f * wb;
    };
    const y0 = m.position.y + 0.06;
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < NX; i++) {
        const q = pin(i),
          k = i * 3;
        P[k] = O[k] = q[0];
        P[k + 1] = O[k + 1] = q[1];
        P[k + 2] = O[k + 2] = q[2];
      }
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          if (j) con(k - NX, k, seg);
          if (i && j) con(k - 1, k, 0.062 + j * 0.0125);
          if (i > 1 && j) con(k - 2, k, (0.062 + j * 0.0125) * 1.93);
        }
      // keep the cloth outside of the body: an upright column between hips and neck
      for (let k = NX; k < NX * NY; k++) {
        const q = k * 3,
          u = Math.max(0, Math.min(1, (P[q + 1] - hy) / Math.max(0.2, ny - hy))),
          cx = hx + (nx - hx) * u,
          cz = hz + (nz - hz) * u,
          dx = P[q] - cx,
          dz = P[q + 2] - cz,
          d = Math.hypot(dx, dz) || 1e-5,
          r = this.fly && P[q + 1] < hy ? 0.1 : P[q + 1] < hy - 0.35 ? 0.2 : 0.19;
        if (d < r) {
          P[q] = cx + (dx / d) * r;
          P[q + 2] = cz + (dz / d) * r;
        }
        if (P[q + 1] < y0) P[q + 1] = y0;
      }
    }
    smooth(P, this.fine);
    this.g.attributes.position.needsUpdate = true;
    this.g.computeVertexNormals();
  }
}
