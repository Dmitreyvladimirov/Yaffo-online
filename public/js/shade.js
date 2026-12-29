// Shadows in two layers. The map of three.js holds everything that stands still and is drawn again only when the player has walked a few
// metres or the light changes. People, trams and cars on the move go into a small map of their own every frame (uDM in env.js).
// What moves is found by looking: whatever has changed its place between two drawings of the still map is moved to the second layer.
import * as THREE from 'three';
import { U } from './env.js';
import { cull } from './city.js';

const R = 24,
  STEP = 5,
  REST = 0.4; // half the width of the small map, metres between drawings, seconds between them
export class Shade {
  constructor(renderer, scene, env, low) {
    Object.assign(this, {
      r: renderer,
      scene,
      env,
      low,
      last: new THREE.Vector3(1e9, 0, 0),
      t: 9,
      seen: new WeakMap(),
      moving: new Set(),
    });
    if (low) return; // phones: people stand on their soft round shadow
    const s = 1024,
      d = new THREE.DepthTexture(s, s, THREE.UnsignedIntType);
    d.compareFunction = THREE.LessEqualCompare;
    d.magFilter = d.minFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(s, s, { depthTexture: d });
    this.cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, 160);
    this.set = new THREE.Scene();
    this.set.matrixWorldAutoUpdate = false;
    this.set.overrideMaterial = new THREE.MeshDepthMaterial({
      side: THREE.DoubleSide,
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1.5,
      polygonOffsetUnits: 4,
    });
    U.uDM.value = d;
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.setRenderTarget(null);
  }
  // everything that has moved since the last look leaves the still map for good
  look() {
    for (const o of this.scene.children) {
      if (this.moving.has(o) || o.isLight) continue;
      const e = o.matrixWorld.elements,
        v = o.isInstancedMesh ? o.instanceMatrix.version : 0,
        was = this.seen.get(o);
      let go = o.isSkinnedMesh;
      if (was && !go) {
        go =
          Math.abs(was[0] - e[12]) + Math.abs(was[1] - e[13]) + Math.abs(was[2] - e[14]) + Math.abs(was[3] - e[0]) >
            0.002 ||
          (o.isInstancedMesh && !o.userData.thin && was[4] !== v);
        was[0] = e[12];
        was[1] = e[13];
        was[2] = e[14];
        was[3] = e[0];
        was[4] = v;
      } else if (!was) this.seen.set(o, [e[12], e[13], e[14], e[0], v]);
      if (go) {
        let casts = false;
        o.traverse((m) => {
          if (m.castShadow) {
            casts = true;
            m.castShadow = false;
            m.userData.dyn = 1;
          }
        });
        if (casts || o.isSkinnedMesh) this.moving.add(o);
        else this.seen.delete(o);
      }
    }
  }
  update(dt, p) {
    this.r.shadowMap.autoUpdate = false;
    this.t += dt;
    const d = Math.hypot(p.x - this.last.x, p.y - this.last.y, p.z - this.last.z);
    if (d > 30 || (this.t > REST && (d > STEP || cull.dirty || this.env.k < 1 || this.t > 6))) {
      this.look();
      this.r.shadowMap.needsUpdate = true;
      cull.dirty = false;
      this.last.copy(p);
      this.t = 0;
    }
    if (!this.rt) return;
    const c = this.cam,
      q = (2 * R) / 1024,
      u = U.uSunDir.value;
    c.position.copy(p).addScaledVector(u, 80);
    c.lookAt(p.x, p.y, p.z);
    c.updateMatrixWorld();
    const m = c.matrixWorldInverse.elements; // whole texels only, so that edges stay still
    c.projectionMatrix.elements[12] = 0;
    c.projectionMatrix.elements[13] = 0;
    const ox = m[12] % q,
      oy = m[13] % q;
    c.projectionMatrix.elements[12] = -ox / R;
    c.projectionMatrix.elements[13] = -oy / R;
    const L = this.set.children,
      hid = [];
    L.length = 0; // further off the body alone makes the shadow, not every piece of clothing
    for (const o of this.moving) {
      if (!o.visible || !o.parent) continue;
      if (!o.isInstancedMesh) {
        const e = o.matrixWorld.elements;
        const far = Math.hypot(e[12] - p.x, e[14] - p.z);
        if (far > R + 22) continue;
        o.traverse((m) => {
          if (
            m !== o &&
            m.isMesh &&
            m.visible &&
            ((far > 14 && o.isSkinnedMesh) || (!m.userData.dyn && !m.castShadow))
          ) {
            m.visible = false;
            hid.push(m);
          }
        });
      }
      L.push(o);
    }
    U.uDV.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);
    const auto = this.r.shadowMap.needsUpdate;
    this.r.shadowMap.needsUpdate = false;
    this.r.setRenderTarget(this.rt);
    this.r.render(this.set, c);
    for (const m of hid) m.visible = true;
    this.r.setRenderTarget(null);
    this.r.shadowMap.needsUpdate = auto;
  }
}
