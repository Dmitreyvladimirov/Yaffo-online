// Sparks: one pool of points for all spells and surprises.
import * as THREE from 'three';

export class Sparks {
  constructor(scene, n) {
    this.n = n;
    this.i = 0;
    this.p = new Float32Array(n * 3).fill(-999);
    this.c = new Float32Array(n * 3);
    this.s = new Float32Array(n);
    this.d = Array.from({ length: n }, () => ({ t: 0 }));
    const g = (this.g = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('col', new THREE.BufferAttribute(this.c, 3));
    g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { h: { value: 700 } },
        vertexShader:
          'attribute vec3 col; attribute float s; varying vec3 v; uniform float h; void main(){ v=col; vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(90.,h*s/max(.3,-m.z)); }',
        fragmentShader:
          'varying vec3 v; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q), a=exp(-d*d*5.)*.55+max(0.,1.-abs(q.x)*9.)*max(0.,1.-abs(q.y))*.5+max(0.,1.-abs(q.y)*9.)*max(0.,1.-abs(q.x))*.5; if(d>1.) discard; gl_FragColor=vec4(v*a*2.2,1.); }',
      }),
    );
    this.m.frustumCulled = false;
    this.m.renderOrder = 5;
    scene.add(this.m);
    this.tc = new THREE.Color();
  }
  one(x, y, z, vx, vy, vz, life, size, col, grav = 0) {
    const i = (this.i = (this.i + 1) % this.n),
      d = this.d[i];
    Object.assign(d, { vx, vy, vz, t: life, L: life, size, grav });
    this.p.set([x, y, z], i * 3);
    this.tc.set(col);
    d.r = this.tc.r;
    d.gr = this.tc.g;
    d.b = this.tc.b;
  }
  burst(p, n, speed, col, life = 1, size = 0.16, grav = 2.5) {
    const C = Array.isArray(col) ? col : [col];
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1,
        a = Math.random() * 6.283,
        r = Math.sqrt(1 - u * u),
        v = speed * (0.35 + Math.random() * 0.8);
      this.one(
        p.x,
        p.y,
        p.z,
        Math.cos(a) * r * v,
        u * v,
        Math.sin(a) * r * v,
        life * (0.5 + Math.random() * 0.7),
        size * (0.6 + Math.random() * 0.8),
        C[i % C.length],
        grav,
      );
    }
  }
  ring(p, r, n, speed, col, life = 1) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      this.one(
        p.x + Math.cos(a) * r,
        p.y,
        p.z + Math.sin(a) * r,
        Math.cos(a) * speed,
        0.5 * Math.random(),
        Math.sin(a) * speed,
        life * (0.7 + Math.random() * 0.5),
        0.16,
        col,
        0,
      );
    }
  }
  update(dt) {
    this.m.material.uniforms.h.value = innerHeight;
    const P = this.p,
      C = this.c;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i];
      if (d.t <= 0) {
        if (this.s[i]) {
          this.s[i] = 0;
          P[i * 3 + 1] = -999;
        }
        continue;
      }
      d.t -= dt;
      const k = Math.max(0, d.t / d.L),
        f = Math.exp(-dt * 1.3);
      d.vx *= f;
      d.vz *= f;
      d.vy = d.vy * f - d.grav * dt;
      P[i * 3] += d.vx * dt;
      P[i * 3 + 1] += d.vy * dt;
      P[i * 3 + 2] += d.vz * dt;
      this.s[i] = d.size * (0.3 + 0.7 * k);
      const b = Math.min(1, k * 2.2);
      C[i * 3] = d.r * b;
      C[i * 3 + 1] = d.gr * b;
      C[i * 3 + 2] = d.b * b;
    }
    for (const k of ['position', 'col', 's']) this.g.attributes[k].needsUpdate = true;
  }
}
