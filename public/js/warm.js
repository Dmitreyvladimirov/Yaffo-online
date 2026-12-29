// Drawing programs are built by the graphics driver, and the first time that takes most of the start (about 200 of them).
// So the game opens as soon as the programs for the opening view are ready. Everything else is hidden on its own layer and
// comes into sight piece by piece, without stopping the picture.
import * as THREE from 'three';

const OFF = 7,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class Warm {
  constructor(renderer, scene, cam, rt) {
    Object.assign(this, { r: renderer, scene, cam, rt });
    renderer.debug.checkShaderErrors = /test/.test(location.hash);
    this.left = 0;
  }
  kind(o, m) {
    const g = o.geometry?.attributes || {};
    return (
      m.uuid +
      (o.isInstancedMesh ? 'i' : '') +
      (o.instanceColor ? 'c' : '') +
      (o.isSkinnedMesh ? 's' : '') +
      (g.color ? 'v' + g.color.itemSize : '') +
      (g.tangent ? 't' : '') +
      (o.receiveShadow ? 'r' : '')
    );
  }
  group(all) {
    const by = new Map();
    for (const o of all)
      for (const m of [].concat(o.material)) {
        if (!m?.isMaterial) continue;
        const k = this.kind(o, m);
        by.has(k) ? by.get(k).push(o) : by.set(k, [o]);
      }
    return by;
  }
  async build(list) {
    const p = this.r.getRenderTarget(),
      fake = new THREE.Object3D();
    fake.children = list;
    this.r.setRenderTarget(this.rt);
    let q;
    try {
      q = this.r.compileAsync(fake, this.cam, this.scene);
    } finally {
      this.r.setRenderTarget(p);
    }
    await q;
  }
  // views: functions that put the camera into place; what they see is built first
  async start(views, step, must = []) {
    const all = [];
    this.scene.traverse((o) => {
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) all.push(o);
    });
    const seen = new Set(),
      f = new THREE.Frustum(),
      M = new THREE.Matrix4(),
      S = new THREE.Sphere();
    this.scene.updateMatrixWorld();
    for (const v of views) {
      v();
      this.cam.updateMatrixWorld();
      f.setFromProjectionMatrix(M.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse));
      this.scene.traverseVisible((o) => {
        if (!o.material || seen.has(o)) return;
        if (o.isInstancedMesh || !o.frustumCulled || !o.geometry)
          return void ((o.isInstancedMesh && !o.count) || seen.add(o));
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (f.intersectsSphere(S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld))) seen.add(o);
      });
    }
    // the player is complete from the first frame, wherever the camera was: hat, hem, lantern
    for (const m of must)
      if (m?.isObject3D)
        m.traverseVisible((o) => {
          if (all.includes(o)) seen.add(o);
        });
    // a program shared with something in view comes for free, so its owner is shown at once
    const first = this.group(seen),
      A = [],
      rest = new Map();
    for (const L of first.values()) A.push(L[0]);
    for (const [k, L] of this.group(all)) if (!first.has(k)) rest.set(k, L);
    for (const L of rest.values())
      for (const o of L) {
        o.userData.layer = o.layers.mask;
        o.layers.set(OFF);
      }
    let n = 0;
    const N = A.length;
    for (let i = 0; i < N; i += 12) {
      const B = A.slice(i, i + 12);
      (this.first ||= []).push(this.build(B).then(() => step?.((n += B.length) / N)));
      await wait(0);
    }
    await Promise.all([...this.first, this.pictures(A)]);
    this.rest = [...rest.values()];
    this.left = this.rest.length;
  }
  // The browser unpacks a picture when it is sent to the graphics card, one after another, and everything waits. Here they are unpacked
  // aside, several at once, sent, and let go; the texture keeps its small packed original.
  async pictures(list) {
    const ua = navigator.userAgent,
      sf = /^((?!chrome|android).)*safari/i.test(ua) ? +(/Version\/(\d+)/.exec(ua)?.[1] || 0) : 99;
    if (!window.createImageBitmap || sf < 17) return; // older Safari ignores the options
    const T = new Set(),
      P = this.r.properties,
      take = (t) => {
        if (
          t?.isTexture &&
          t.image instanceof HTMLImageElement &&
          t.version &&
          t.image.complete &&
          t.image.naturalWidth &&
          P.get(t).__version !== t.version
        )
          T.add(t);
      };
    for (const o of list)
      for (const m of [].concat(o.material)) {
        for (const u of Object.values(P.get(m).uniforms || {})) for (const v of [].concat(u?.value)) take(v);
        for (const v of Object.values(m)) take(v);
      }
    const Q = [...T];
    const one = async () => {
      for (let t; (t = Q.shift());)
        try {
          const im = t.image,
            f = t.flipY,
            b = await createImageBitmap(await (await fetch(im.src, { cache: 'force-cache' })).blob(), {
              imageOrientation: f ? 'flipY' : 'none',
              premultiplyAlpha: t.premultiplyAlpha ? 'premultiply' : 'none',
              colorSpaceConversion: 'none',
            });
          if (t.image === im && t.flipY === f && P.get(t).__version !== t.version) {
            t.source.data = b;
            t.flipY = false;
            try {
              this.r.initTexture(t);
            } finally {
              t.source.data = im;
              t.flipY = f;
            }
          }
          b.close();
          await wait(0);
        } catch (e) {
          console.warn('picture', e);
        }
    };
    await Promise.all([one(), one(), one(), one()]);
  }
  // nearest things first, a few programs at a time
  async finish(pos) {
    const v = new THREE.Vector3(),
      near = (L) =>
        Math.min(
          ...L.map((o) =>
            o.isInstancedMesh ? 60 : v.setFromMatrixPosition(o.matrixWorld).distanceTo(pos) + (o.visible ? 0 : 200),
          ),
        );
    const Q = this.rest
      .map((L) => [near(L), L])
      .sort((a, b) => a[0] - b[0])
      .map((q) => q[1]);
    const one = async () => {
      for (let L; (L = Q.shift());) {
        try {
          await this.build([L[0]]);
        } catch (e) {
          console.warn('warm', e);
        }
        for (const o of L)
          if (o.userData.layer !== undefined) {
            o.layers.mask = o.userData.layer;
            delete o.userData.layer;
          }
        this.left--;
        await wait(16);
      }
    };
    await Promise.all([one(), one(), one(), one()]);
    this.done = true;
  }
}
