// Every street lamp of the district. Positions come from the municipal register; the player lights them again one by one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch, canvasTex, U } from './env.js';

const OFF = 1e6;
export class Lamps {
  constructor(scene, renderer, G) {
    this.r = renderer;
    this.L = G.lamps.map((l, i) => ({ ...l, i, lit: false }));
    this.queue = [];
    this.count = 0;
    this.fade = [];
    // meshes split into map cells, so that far ones are skipped
    const cell = new Map();
    for (const l of this.L) {
      const k = Math.floor(l.x / 120) + ',' + Math.floor(l.z / 120);
      cell.has(k) ? cell.get(k).push(l) : cell.set(k, [l]);
    }
    const VH = 'attribute float aLit; varying float vK; uniform vec4 uWave;',
      VM =
        'vec2 lc=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz; float all1=1.-uWave.w*(1.-smoothstep(uWave.z-6.,uWave.z,distance(lc,uWave.xy))); float age=uTime-aLit; vK=max(all1,smoothstep(0.,.5,age)*(1.+1.4*exp(-max(age,0.)*2.2)*step(0.,age))); vK*=.94+.06*sin(uTime*7.+lc.x*3.);';
    const glow = patch(new THREE.MeshBasicMaterial({ color: '#fff' }), {
      key: 'lamp2',
      vHead: VH,
      vMain: VM,
      fHead: 'varying float vK;',
      color: 'diffuseColor.rgb=mix(vec3(.05,.12,.15),vec3(3.1,1.75,.72),min(vK,2.));',
    });
    const tex = canvasTex(128, 128, (g) => {
      const q = g.createRadialGradient(64, 64, 2, 64, 64, 63);
      q.addColorStop(0, 'rgba(255,190,105,.6)');
      q.addColorStop(0.35, 'rgba(255,160,80,.2)');
      q.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, 128, 128);
    });
    // soft ball of light around the lantern, always turned to the camera
    const halo = patch(
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      {
        key: 'halo2',
        vHead: VH,
        vMain:
          VM +
          ' { vec4 hc=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); hc.xy+=position.xy; hc.z+=.5; gl_Position=projectionMatrix*hc; }',
        fHead: 'varying float vK;',
        color: 'diffuseColor.a*=vK*.62*smoothstep(260.,120.,length(vFogW));',
      },
    );
    const old = new THREE.CylinderGeometry(0.2, 0.13, 0.42, 10),
      head = new THREE.BoxGeometry(0.24, 0.05, 0.55),
      q = new THREE.PlaneGeometry(3.4, 3.4),
      o = new THREE.Object3D();
    this.cells = [];
    for (const list of cell.values()) {
      const c = { x: 0, z: 0, m: [], a: [] };
      list.forEach((l) => {
        c.x += l.x / list.length;
        c.z += l.z / list.length;
      });
      for (const [geo, mat, sub] of [
        [old, glow, list.filter((l) => l.old)],
        [head, glow, list.filter((l) => !l.old)],
        [q, halo, list],
      ]) {
        if (!sub.length) continue;
        const g = geo.clone(),
          a = new THREE.InstancedBufferAttribute(new Float32Array(sub.length).fill(OFF), 1);
        g.setAttribute('aLit', a);
        const m = new THREE.InstancedMesh(g, mat, sub.length);
        m.frustumCulled = false;
        sub.forEach((l, i) => {
          o.position.set(l.x, l.y, l.z);
          o.rotation.set(0, l.old ? 0 : l.a, 0);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          (l.at ||= []).push([a, i]);
        });
        if (mat === halo) m.renderOrder = 3;
        m.computeBoundingSphere();
        m.boundingSphere.radius += 3;
        m.frustumCulled = true;
        m.userData.far = mat === halo ? 330 : 420;
        scene.add(m);
        c.m.push(m);
      }
      this.cells.push(c);
    }
    // the map of lamp light, painted on the GPU; walls, ground, trees and people read it (lampAt in env.js)
    this.rt = new THREE.WebGLRenderTarget(Math.ceil(G.W), Math.ceil(G.H), {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
    U.uLM.value = this.rt.texture;
    this.cam = new THREE.OrthographicCamera(G.x0, G.x0 + Math.ceil(G.W), G.z0 + Math.ceil(G.H), G.z0, -1, 1);
    this.sc = new THREE.Scene();
    this.bm = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: { c: { value: new THREE.Vector2() } },
      vertexShader:
        'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying vec2 u; uniform vec2 c; void main(){ float d=length(u), a=pow(max(0.,1.-d),2.)*1.15; gl_FragColor=vec4(c*a,0.,0.); }',
    });
    this.bl = new THREE.InstancedMesh(new THREE.PlaneGeometry(26, 26), this.bm, this.L.length);
    this.bl.frustumCulled = false;
    this.sc.add(this.bl);
    this.o = o;
    const ac = renderer.autoClear;
    renderer.setRenderTarget(this.rt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    this.paint(this.L, 0, 1);
    renderer.setRenderTarget(null);
    renderer.autoClear = ac;
  }
  paint(list, r, g) {
    this.o.rotation.set(0, 0, 0);
    list.forEach((l, i) => {
      this.o.position.set(l.x, l.z, 0);
      this.o.updateMatrix();
      this.bl.setMatrixAt(i, this.o.matrix);
    });
    this.bl.count = list.length;
    this.bl.instanceMatrix.needsUpdate = true;
    this.bm.uniforms.c.value.set(r, g);
    const ac = this.r.autoClear,
      t = this.r.getRenderTarget();
    this.r.autoClear = false;
    this.r.setRenderTarget(this.rt);
    this.r.render(this.sc, this.cam);
    this.r.setRenderTarget(t);
    this.r.autoClear = ac;
  }
  near(p, r, dark = true) {
    return this.L.filter((l) => (!dark || !l.lit) && Math.hypot(l.x - p.x, l.z - p.z) < r);
  }
  light(l, delay = 0) {
    if (l.lit) return false;
    l.lit = true;
    this.count++;
    this.queue.push({ l, t: U.uTime.value + delay });
    return true;
  }
  // a wave of light around a place that has woken up
  wave(p, r, speed = 26) {
    let n = 0;
    for (const l of this.near(p, r)) n += this.light(l, Math.hypot(l.x - p.x, l.z - p.z) / speed);
    return n;
  }
  update(dt, p) {
    const t = U.uTime.value,
      now = [];
    this.queue = this.queue.filter((q) => q.t > t || (now.push(q.l), false));
    for (const l of now) {
      for (const [a, i] of l.at) {
        a.setX(i, t);
        a.needsUpdate = true;
      }
      this.fade.push({ l, n: 6 });
    }
    if (this.fade.length) {
      this.paint(
        this.fade.map((f) => f.l),
        1 / 6,
        0,
      );
      this.fade = this.fade.filter((f) => --f.n > 0);
    }
    for (const c of this.cells) {
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      c.m.forEach((m) => (m.visible = d < m.userData.far));
    }
  }
}
