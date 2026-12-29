// Things the ordinary hero carries: a small camera on a leather strap. It swings with the steps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from '../env.js';
const V3 = THREE.Vector3,
  paint = (g, c) => {
    g = g.index ? g.toNonIndexed() : g;
    const q = new THREE.Color(c),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c),
  rod = (r0, r1, h, x, y, z, c, n = 24) =>
    paint(new THREE.CylinderGeometry(r0, r1, h, n).rotateX(Math.PI / 2).translate(x, y, z), c);
export class Camera {
  constructor(who) {
    this.who = who;
    const B = (n) => who.b.find((b) => b.name === 'Bip01_' + n);
    this.sp = B('Spine2');
    this.nk = B('Neck');
    this.L = B('L_UpperArm');
    this.R = B('R_UpperArm');
    this.lo = B('Spine1');
    const metal = '#b9b5ab',
      skin = '#1c1a19',
      body = mergeGeometries([
        box(0.112, 0.05, 0.03, 0, 0, 0, skin),
        box(0.112, 0.013, 0.031, 0, 0.0305, 0, metal),
        box(0.112, 0.006, 0.031, 0, -0.027, 0, metal),
        rod(0.015, 0.015, 0.03, 0.056, 0, 0, skin).rotateX(0),
        rod(0.027, 0.027, 0.012, -0.004, -0.001, 0.02, metal),
        rod(0.0235, 0.025, 0.022, -0.004, -0.001, 0.034, '#26262a'),
        paint(new THREE.TorusGeometry(0.0215, 0.0024, 6, 28).translate(-0.004, -0.001, 0.0455), metal),
        box(0.016, 0.009, 0.003, 0.036, 0.0305, 0.016, '#20242a'),
        box(0.012, 0.009, 0.003, -0.006, 0.0305, 0.016, '#20242a'),
        ...[
          [0.04, 0.008, 0.008],
          [0.018, 0.0065, 0.006],
          [-0.036, 0.0095, 0.007],
        ].map((q) => paint(new THREE.CylinderGeometry(q[1], q[1], q[2], 18).translate(q[0], 0.0405, 0), metal)),
        box(0.004, 0.012, 0.008, 0.058, 0.02, 0, metal),
        box(0.004, 0.012, 0.008, -0.058, 0.02, 0, metal),
      ]);
    this.m = new THREE.Group();
    const mt = std({ vertexColors: true, roughness: 0.42, metalness: 0.3 }, { key: 'cam' }),
      b = new THREE.Mesh(body, mt);
    b.castShadow = true;
    this.m.add(b);
    const g = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 20, 10, 0, 6.3, 0, 1)
        .rotateX(Math.PI / 2)
        .scale(1, 1, 0.45)
        .translate(-0.004, -0.001, 0.0385),
      std({ color: '#141b2c', roughness: 0.06, metalness: 0.4 }, { key: 'lens' }),
    );
    this.m.add(g);
    who.m.add(this.m);
    this.n = 25;
    this.w = 0.0075;
    this.g = new THREE.BufferGeometry();
    const ix = [];
    for (let i = 0; i < this.n - 1; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.g.setIndex(ix);
    this.P = new Float32Array(this.n * 6);
    this.g.setAttribute('position', new THREE.BufferAttribute(this.P, 3));
    this.g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n * 6), 3));
    this.s = new THREE.Mesh(
      this.g,
      std({ color: '#4a2c18', roughness: 0.7, side: THREE.DoubleSide }, { key: 'strap' }),
    );
    this.s.frustumCulled = false;
    this.s.castShadow = true;
    who.m.add(this.s);
    this.a = [0, 0];
    this.v = [0, 0];
    this.o = null;
  }
  // everything is worked out as seen from the person: x left, y up, z forward
  update(dt) {
    const m = this.who.m,
      I = MI.copy(m.matrixWorld).invert();
    m.updateMatrixWorld(true);
    const at = (b, v) => v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(I),
      nk = at(this.nk, A),
      sp = at(this.lo, B),
      l = at(this.L, C),
      r = at(this.R, D);
    X.subVectors(l, r).normalize();
    Y.subVectors(nk, sp).addScaledVector(X, -Y.dot(X));
    Y.subVectors(nk, sp);
    Y.addScaledVector(X, -Y.dot(X)).normalize();
    Z.crossVectors(X, Y);
    const c = E.copy(nk).addScaledVector(Y, -0.275).addScaledVector(Z, 0.163); // where the camera rests on the chest
    if (this.o && dt > 0) {
      const ay = clamp((c.y - this.o.y) / dt, -2, 2),
        ax = clamp((c.x - this.o.x) / dt, -2, 2);
      for (const [i, f] of [
        [0, (ay - (this.py || 0)) * 0.5],
        [1, (ax - (this.px || 0)) * 0.9],
      ]) {
        const n = Math.ceil(dt / 0.012),
          h = dt / n;
        this.v[i] += clamp(f, -1.4, 1.4);
        for (let k = 0; k < n; k++) {
          this.v[i] += (-95 * this.a[i] - 5 * this.v[i]) * h;
          this.a[i] += this.v[i] * h;
        }
        this.a[i] = clamp(this.a[i], i ? -0.3 : -0.04, i ? 0.3 : 0.3);
      }
      this.py = ay;
      this.px = ax;
    }
    (this.o ||= new V3()).copy(c);
    QM.makeBasis(X, Y, Z);
    this.m.quaternion.setFromRotationMatrix(QM).multiply(q1.setFromEuler(eu.set(-this.a[0] - 0.06, 0, this.a[1])));
    this.m.position
      .copy(c)
      .addScaledVector(Z, this.a[0] * 0.06)
      .addScaledVector(X, this.a[1] * 0.08);
    // strap: from one lug over the shoulder, behind the neck and back
    const lug = (s) => new V3(s * 0.06, 0.024, 0).applyQuaternion(this.m.quaternion).add(this.m.position),
      pt = (x, y, z) => new V3().copy(nk).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z),
      K = [
        lug(1),
        pt(0.073, -0.2, 0.176),
        pt(0.08, -0.13, 0.172),
        pt(0.088, -0.045, 0.118),
        pt(0.082, 0.022, 0.02),
        pt(0.045, 0.036, -0.042),
        pt(0, 0.036, -0.058),
        pt(-0.045, 0.036, -0.042),
        pt(-0.082, 0.022, 0.02),
        pt(-0.088, -0.045, 0.118),
        pt(-0.08, -0.13, 0.172),
        pt(-0.073, -0.2, 0.176),
        lug(-1),
      ],
      cv = new THREE.CatmullRomCurve3(K, false, 'centripetal'),
      N = this.g.attributes.normal.array,
      O = G.copy(nk).addScaledVector(Y, -0.1);
    for (let i = 0; i < this.n; i++) {
      const u = i / (this.n - 1);
      cv.getPoint(u, T);
      cv.getTangent(u, S);
      F.subVectors(T, O).normalize();
      H.crossVectors(S, F).normalize().multiplyScalar(this.w);
      const k = i * 6;
      this.P[k] = T.x + H.x;
      this.P[k + 1] = T.y + H.y;
      this.P[k + 2] = T.z + H.z;
      this.P[k + 3] = T.x - H.x;
      this.P[k + 4] = T.y - H.y;
      this.P[k + 5] = T.z - H.z;
      for (const o of [0, 3]) {
        N[k + o] = F.x;
        N[k + o + 1] = F.y;
        N[k + o + 2] = F.z;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  [A, B, C, D, E, F, G, H, S, T, X, Y, Z] = Array.from({ length: 13 }, () => new V3()),
  MI = new THREE.Matrix4(),
  QM = new THREE.Matrix4(),
  q1 = new THREE.Quaternion(),
  eu = new THREE.Euler();
