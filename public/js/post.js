// The picture after the scene is drawn: contact shading, sun shafts, bloom, colour, sharpening.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U } from './env.js';
import { skin } from './skin.js';

const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quad = (uniforms, fragmentShader) =>
  new FullScreenQuad(
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VS,
      fragmentShader: 'varying vec2 u;' + fragmentShader,
      depthTest: false,
      depthWrite: false,
    }),
  );
const DEPTH = `uniform sampler2D tD; uniform mat4 pi; vec3 at(vec2 q){ vec4 p=pi*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.); return p.xyz/p.w; }`;
const NOISE = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }';

class ScenePass extends Pass {
  constructor(scene, cam, low, env) {
    super();
    Object.assign(this, { scene, cam, env, ao: !low, rays: true });
    this.rt = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: low ? 2 : 4,
      depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
    });
    const h = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.a = h();
    this.b = h();
    this.c = h();
    const D = { value: this.rt.depthTexture },
      pi = { value: cam.projectionMatrixInverse };
    // half-size contact shading from depth alone, 14 taps on a spiral about 0.9 m wide
    this.qa = quad(
      { tD: D, pi, s: { value: new THREE.Vector2() }, f: { value: 1 } },
      `${DEPTH}${NOISE} uniform vec2 s; uniform float f;
      void main(){ vec3 p=at(u); if(-p.z>90.){ gl_FragColor=vec4(1.); return; }
        vec3 l=p-at(u-vec2(s.x,0.)), r=at(u+vec2(s.x,0.))-p, d=p-at(u-vec2(0.,s.y)), t=at(u+vec2(0.,s.y))-p;
        vec3 n=cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t); n/=max(length(n),1e-9); float o=0., a0=ign(gl_FragCoord.xy)*6.283, R=min(.9*f/-p.z,.16);
        for(int i=0;i<14;i++){ float k=(float(i)+.5)/14., a=a0+k*14.5; vec3 v=at(u+vec2(cos(a),sin(a))*vec2(s.x/s.y,1.)*R*k)-p; float q=dot(v,v); o+=max(0.,dot(v,n)-.012-.0016*-p.z)/(q+.035)*smoothstep(1.4,.3,q); }
        gl_FragColor=vec4(vec3(clamp(1.-o*.088,0.,1.)),1.); }`,
    );
    this.qb = quad(
      { tA: { value: this.a.texture }, tD: D, pi, s: { value: new THREE.Vector2() } },
      `${DEPTH} uniform sampler2D tA; uniform vec2 s;
      void main(){ float z=at(u).z, o=0., w=0.; for(int i=-2;i<2;i++) for(int j=-2;j<2;j++){ vec2 q=u+(vec2(i,j)+.5)*s; float k=exp(-abs(at(q).z-z)/(.06+.01*-z)); o+=texture2D(tA,q).r*k; w+=k; } gl_FragColor=vec4(vec3(w>0.?o/w:1.),1.); }`,
    );
    // quarter-size shafts: how much open sky lies between a pixel and the sun
    this.qc = quad(
      { tD: D, sun: { value: new THREE.Vector3() } },
      `uniform sampler2D tD; uniform vec3 sun; ${NOISE} void main(){ vec2 d=(sun.xy-u)/26.; float o=0., j=ign(gl_FragCoord.xy), k=1.; for(int i=0;i<26;i++){ vec2 q=u+d*(float(i)+j); if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.) o+=step(.99999,texture2D(tD,q).r)*k; k*=.97; } float l=length((sun.xy-u)*vec2(1.6,1.)); gl_FragColor=vec4(vec3(o/18.*sun.z*exp(-l*1.7)),1.); }`,
    );
    this.qf = quad(
      {
        t: { value: this.rt.texture },
        tA: { value: this.b.texture },
        tR: { value: this.c.texture },
        s: { value: new THREE.Vector2() },
        on: { value: 1 },
        ray: { value: 0 },
        sc: U.uSunFog,
        sh: U.uShade,
      },
      `uniform sampler2D t,tA,tR; uniform vec2 s; uniform float on,ray; uniform vec3 sc,sh;
      bool ok(vec3 v){ uvec3 b=floatBitsToUint(v)&0x7f800000u; return b.r!=0x7f800000u&&b.g!=0x7f800000u&&b.b!=0x7f800000u; }
      void main(){ vec4 c=texture2D(t,u); if(!ok(c.rgb)){ vec3 m=vec3(0.); float k=0.; for(int i=0;i<4;i++){ vec3 v=texture2D(t,u+(vec2(i&1,i>>1)*2.-1.)*s*2.).rgb; if(ok(v)){ m+=v; k+=1.; } } c.rgb=m/max(k,1.); } c.rgb=clamp(c.rgb,0.,60.); float ao=texture2D(tA,u).r, a=mix(1.,ok(vec3(ao))?ao:1.,on), l=dot(c.rgb,vec3(.3,.59,.11)); a=mix(a,1.,smoothstep(.9,2.2,l)*.8); c.rgb*=mix(sh*.55*a+(1.-.55)*a,vec3(1.),a);
        float r=0.; if(ray>0.){ for(int i=0;i<4;i++) r+=texture2D(tR,u+(vec2(i&1,i>>1)*2.-1.)*s*3.).r; r*=.25*ray; } c.rgb+=sc*r*(1.-min(l,1.)*.5); gl_FragColor=c; }`,
    );
  }
  setSize(w, h) {
    const H = [w >> 1, h >> 1].map((v) => Math.max(2, v)),
      Q = [w >> 2, h >> 2].map((v) => Math.max(2, v));
    this.rt.setSize(w, h);
    this.a.setSize(...H);
    this.b.setSize(...H);
    this.c.setSize(...Q);
    for (const q of [this.qa, this.qb]) q.material.uniforms.s.value.set(1 / H[0], 1 / H[1]);
    this.qf.material.uniforms.s.value.set(1 / w, 1 / h);
  }
  render(r, out) {
    const c = this.cam,
      S = this.qc.material.uniforms.sun.value;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, c);
    const go = (q, t) => {
      r.setRenderTarget(t);
      q.render(r);
    };
    if (this.ao) {
      this.qa.material.uniforms.f.value = c.projectionMatrix.elements[5] / 2;
      go(this.qa, this.a);
      go(this.qb, this.b);
    }
    S.copy(U.uSunDir.value).multiplyScalar(1000).add(c.position).applyMatrix4(c.matrixWorldInverse);
    const front = -S.z / 1000;
    S.applyMatrix4(c.projectionMatrix);
    S.set(S.x * 0.5 + 0.5, S.y * 0.5 + 0.5, Math.max(0, Math.min(1, front * 3 - 0.4)));
    const ray = this.rays && !U.uIndoor.value ? this.env.ray * S.z : 0;
    if (ray > 0.01) go(this.qc, this.c);
    const f = this.qf.material.uniforms;
    f.on.value = this.ao ? 1 : 0;
    f.ray.value = ray > 0.01 ? this.env.ray : 0;
    go(this.qf, this.renderToScreen ? null : out);
  }
}

export function picture(renderer, scene, cam, low, env) {
  const comp = new EffectComposer(
      renderer,
      new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }),
    ),
    view = new ScenePass(scene, cam, low, env);
  view.needsSwap = true;
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.6, 1.05);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, s: { value: new THREE.Vector2(1, 1) }, n: U.uNight },
    vertexShader: VS,
    fragmentShader:
      skin.grade ||
      `varying vec2 u; uniform sampler2D tDiffuse; uniform float t,n; uniform vec2 s;
    void main(){ vec3 c=texture2D(tDiffuse,u).rgb, b=(texture2D(tDiffuse,u+vec2(s.x,0.)).rgb+texture2D(tDiffuse,u-vec2(s.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,s.y)).rgb+texture2D(tDiffuse,u-vec2(0.,s.y)).rgb)*.25; c=max(c+clamp(c-b,-.08,.08)*.1,0.);
      float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.96); c*=mix(vec3(.96,1.,1.04),vec3(1.03,1.,.96),smoothstep(.04,.5,l)); vec2 q=u-.5; c*=1.-dot(q,q)*.42; c+=(fract(sin(dot(u+t,vec2(12.9,78.2)))*43758.5)-.5)*.005; gl_FragColor=vec4(c,1.); }`,
  });
  for (const p of [view, bloom, grade, new OutputPass()]) comp.addPass(p);
  return { comp, view, grade };
}
