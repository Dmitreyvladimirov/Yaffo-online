// Small things that move: birds, drifting leaves, dust in the sunlight.
import * as THREE from 'three';
import { U } from './env.js';
import { skin } from './skin.js';

export class Air {
  constructor(scene, low, w) {
    const u = {
      uTime: U.uTime,
      uNight: U.uNight,
      uSunC: U.uSunC,
      uSunDir: U.uSunDir,
      c: { value: new THREE.Vector3() },
    };
    this.u = u;
    // a flock circles far above the roofs
    const p = [],
      a = [];
    for (let i = 0; i < 26; i++)
      for (const s of [-1, 1]) {
        for (const v of [
          [0, 0, 0.24],
          [0, 0, -0.2],
          [s * 0.72, 0, -0.1],
        ]) {
          p.push(...v);
          a.push(i);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('id', new THREE.Float32BufferAttribute(a, 1));
    const birds = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: `attribute float id; uniform float uTime; uniform vec3 c;
      void main(){ float k=fract(id*.618), t=uTime*.11+id*.035+k*.12; vec3 o=vec3(cos(t)*(58.+k*14.),30.+k*9.+sin(uTime*.4+id)*1.2,sin(t)*(44.+k*12.)-50.); vec3 q=position*1.25; q.y+=abs(position.x)*sin(uTime*(8.+k*3.)+id*2.)*.75; float a=-t; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz; vec3 b=floor(c/60.+.5)*60.; gl_Position=projectionMatrix*viewMatrix*vec4(q+o+vec3(b.x,0.,b.z),1.); }`,
        fragmentShader:
          'uniform float uNight; void main(){ gl_FragColor=vec4(mix(vec3(.16,.11,.22),vec3(.05,.04,.12),uNight),1.); }',
      }),
    );
    // leaves fall and dust floats in a box that travels with the camera
    const n = low ? 60 : 170,
      P = new Float32Array(n * 3),
      K = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      P.set([Math.random(), Math.random(), Math.random()], i * 3);
      K[i] = i < n * 0.22 ? 1 : 0;
    }
    const d = new THREE.BufferGeometry();
    d.setAttribute('position', new THREE.BufferAttribute(P, 3));
    d.setAttribute('leaf', new THREE.BufferAttribute(K, 1));
    const dust = (this.dust = new THREE.Points(
      d,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...u, h: { value: 700 } },
        vertexShader: `attribute float leaf; varying vec4 v; uniform float uTime,uNight,h; uniform vec3 c,uSunC,uSunDir;
      void main(){ vec3 B=vec3(24.,7.,24.), o=position*B; o.y-=uTime*mix(.05,.55,leaf); o.x+=sin(uTime*.7+position.z*40.)*mix(.4,.9,leaf)+uTime*.25; o.z+=cos(uTime*.5+position.x*40.)*.6; vec3 b=c-B*.5; b.y=0.; o=mod(o-b,B)+b; vec4 m=viewMatrix*vec4(o,1.); gl_Position=projectionMatrix*m; float e=max(dot(normalize(o-c),uSunDir),0.);
        v=leaf>.5?vec4(mix(vec3(1.,.42,.3),vec3(.95,.72,.3),fract(position.x*9.))*mix(.8,.25,uNight),.95):vec4(uSunC*1.6,(.05+.4*pow(e,3.))*(1.-uNight*.6)); gl_PointSize=h*mix(.022,.075,leaf)*(leaf>.5?.65+.35*sin(uTime*4.+position.x*50.):1.)/-m.z; if(-m.z<1.2) gl_PointSize=0.; }`,
        fragmentShader:
          'varying vec4 v; void main(){ vec2 q=gl_PointCoord*2.-1.; float a=smoothstep(1.,.5,length(q)); if(a*v.a<.01) discard; gl_FragColor=vec4(v.rgb,v.a*a); }',
      }),
    ));
    for (const m of [birds, dust]) {
      m.frustumCulled = false;
      scene.add(m);
    }
  }
  update(dt, cam) {
    this.u.c.value.copy(cam.position);
    this.dust.visible = !U.uIndoor.value && !skin.plain;
    this.dust.material.uniforms.h.value = innerHeight;
  }
}
