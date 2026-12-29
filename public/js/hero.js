// What makes the player a lamplighter: cloak, hat, wand, broom and a small lantern that floats along.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, U } from './env.js';
import { Cloak } from './walker/cloak.js';
import { PEAK, feltMat, swing } from './walker/hat.js';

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
// the hat of the hero, fitted to the measured head
export const HAT = (c, b) => PEAK(c, b && '#' + new THREE.Color(b).multiplyScalar(0.32).getHexString());
export const WIZHAT = (felt = '#143a40', band = '#9a5a1e') => {
  // the tall hat of the crowd: a wide brim and a bent tip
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
        0.07 * Math.sin(u * 34 + Math.sin(an + 1) * 2.2) * Math.min(1, Math.max(0, u * 5 - 0.6)) * (1 - u * 0.4) +
        0.03 * Math.sin(an * 3 + u * 9) * Math.min(1, u * 4));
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
    paint(new THREE.CylinderGeometry(0.1125, 0.1205, 0.036, 40, 1, true).translate(0, 0.04, 0), band),
    ...[-1, 1].map((s) =>
      paint(
        new THREE.TorusGeometry(0.1165 + s * 0.004 * -1, 0.0022, 5, 40)
          .rotateX(Math.PI / 2)
          .translate(0, 0.04 + s * 0.018, 0),
        new THREE.Color(band).multiplyScalar(0.6),
      ),
    ),
    // buckle
    ...[
      [0.036, 0.005, 0, 0.0205],
      [0.036, 0.005, 0, -0.0205],
      [0.005, 0.046, 0.0165, 0],
      [0.005, 0.046, -0.0165, 0],
      [0.004, 0.03, 0.002, 0],
    ].map((q) => paint(new THREE.BoxGeometry(q[0], q[1], 0.006).translate(q[2], q[3] + 0.04, 0.1215), '#c08a35')),
  ]);
};
let hatM;
export const hatMat = () =>
  (hatM ||= std(
    { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide },
    {
      key: 'felt2',
      vHead: 'varying vec3 vL;',
      vMain: 'vL=position;',
      fHead: 'varying vec3 vL; float fz(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*4375.5); }',
      color:
        '{ float n=fz(floor(vL*520.))*.5+fz(floor(vL*260.))*.3+fz(floor(vL*90.))*.2; diffuseColor.rgb*=.5+.62*n; }',
      emissive:
        '{ float nv=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=diffuseColor.rgb*nv*nv*nv*.5; }',
    },
  ));
// the head bone points up along its own x axis
// the bone points up along x and forward along y; the band sits just above the brows and lower at the back
export const wearHat = (person, geo) => {
  const h = person.b.find((b) => b.name === 'Bip01_Head'),
    m = new THREE.Mesh(geo, feltMat());
  m.quaternion
    .setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)),
    )
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.27));
  m.scale.setScalar(1.12);
  m.position.set(0.09, -0.004, 0);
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
    this.stick = new THREE.Group();
    this.stick.add(w);
    this.wand.add(this.stick);
    this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), flame());
    this.tip.position.y = 0.35;
    this.stick.add(this.tip);
    this.held = 0;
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
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10).scale(1, 1.5, 1), flame('#ff9f3d', 1.7));
    this.lan.add(this.core);
    scene.add(this.lan);
    this.lan.position.copy(me.m.position);
    this.col = { value: new THREE.Color('#1c5660') };
    this.trail = new THREE.Color('#ffb14d');
    this.cape = new Cloak(scene, me, this.col);
    this.cloak = this.cape.m;
    this.collar = this.cape.hd;
    this.cast = 0;
    this.dir = new THREE.Vector3(0, 0, 1);
    this.fly = false;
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
  // the soft point of the hat lags behind the head: 2.5 swings a second, soon at rest
  point(dt) {
    const h = this.hat.parent.matrixWorld.elements,
      x = h[12],
      y = h[13],
      z = h[14],
      P = (this.pt ||= { x, y, z, vx: 0, vy: 0, vz: 0, a: 0, b: 0, da: 0, db: 0 }),
      d = Math.max(dt, 0.004);
    if (Math.hypot(x - P.x, y - P.y, z - P.z) > 2) Object.assign(P, { x, y, z, vx: 0, vy: 0, vz: 0 });
    const k = 1 - Math.exp(-dt * 30),
      vx = P.vx + ((x - P.x) / d - P.vx) * k,
      vy = P.vy + ((y - P.y) / d - P.vy) * k,
      vz = P.vz + ((z - P.z) / d - P.vz) * k,
      cl = (q) => Math.max(-14, Math.min(14, q)),
      ax = cl((vx - P.vx) / d),
      ay = cl((vy - P.vy) / d),
      az = cl((vz - P.vz) / d),
      r = this.me.m.rotation.y,
      s = Math.sin(r),
      c = Math.cos(r);
    Object.assign(P, { x, y, z, vx, vy, vz });
    const sx = -(ax * c - az * s) - 0.5 * (vx * c - vz * s),
      sz = -(ax * s + az * c) - 0.55 * (vx * s + vz * c) - ay * 0.5,
      n = Math.max(1, Math.ceil(dt / 0.01)),
      e = dt / n;
    for (let i = 0; i < n; i++) {
      P.da += (sx * 3 - 246 * P.a - 11 * P.da) * e;
      P.db += (sz * 3 - 246 * P.b - 11 * P.db) * e;
      P.a += P.da * e;
      P.b += P.db * e;
    }
    swing.value.set(Math.max(-0.06, Math.min(0.06, P.a * 0.3)), Math.max(-0.06, Math.min(0.06, P.b * 0.3)));
  }
  set reset(v) {
    this.cape.reset = v;
  }
  tipAt(v) {
    return this.tip.getWorldPosition(v);
  }
  update(dt, lit, indoor, ride = false) {
    // inside a moving tram the air moves along: cloak and lantern travel with the wearer
    const M0 = this.me.m.position;
    if (ride && this.was) {
      const x = M0.x - this.was.x,
        z = M0.z - this.was.z;
      if (Math.hypot(x, z) < 3) {
        this.lan.position.x += x;
        this.lan.position.z += z;
      }
    }
    (this.was ||= new THREE.Vector3()).copy(M0);
    this.lan.scale.setScalar((this.ls ??= 1) * (ride ? 0.4 : 0.66));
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
    // the wand is drawn from the sleeve for a spell and goes back a moment later
    this.held = this.cast > 0 ? 1.1 : Math.max(0, this.held - dt);
    const out = Math.min(1, this.held * 6);
    this.stick.scale.setScalar(Math.max(0.001, out));
    this.stick.visible = out > 0;
    if (c > 0) {
      this.aim(this.B.up, this.dir, c);
      this.aim(this.B.fo, this.dir, c * 0.95);
      this.aim(this.B.ha, this.dir, c * 0.9);
    }
    this.cast = Math.max(0, this.cast - dt);
    this.point(dt);
    m.updateMatrixWorld(true);
    this.cape.update(dt, this.fly, ride);
    this.tip.scale.setScalar(1 + c * 1.6);
    // the lantern floats over the left shoulder
    const a = m.rotation.y,
      s = Math.sin(a),
      q = Math.cos(a),
      side = this.fly ? 0.75 : 0.6;
    va.set(
      m.position.x + q * side + s * 0.12,
      m.position.y + 1.62 + Math.sin(t * 1.7) * 0.05,
      m.position.z - s * side + q * 0.12,
    );
    if (this.lan.position.distanceTo(va) > 5) this.lan.position.copy(va);
    this.lan.position.lerp(va, 1 - Math.exp(-dt * 7));
    this.lan.rotation.set(Math.sin(t * 1.3) * 0.08, t * 0.3, Math.sin(t * 1.9) * 0.08);
    const k = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3);
    this.core.scale.setScalar(k);
    U.uMP.value[0].set(this.lan.position.x, this.lan.position.y + 0.1, this.lan.position.z, indoor ? 5 : 11);
    U.uMC.value[0].setRGB(1.25 * k, 0.72 * k, 0.32 * k);
  }
}
