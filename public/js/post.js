// The picture after the scene is drawn: contact shading, sun shafts, bloom, colour, smooth edges.
// Everything after the scene costs two full-size passes: one puts light, bloom, tone and colour together, one smooths and sharpens the edges.
// Multisampling is off by default (it took a quarter of the frame on an M1); picture().view.samples turns it on where there is time to spare.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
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

const HDR = { type: THREE.HalfFloatType, depthBuffer: false };
// colour of each look: c is the light of the pixel before tone mapping, u the place on the screen, t a number that changes with every frame
const TONE = {
  magic:
    'float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.96); c*=mix(vec3(.96,1.,1.04),vec3(1.03,1.,.96),smoothstep(.04,.5,l)); vec2 q=u-.5; c*=1.-dot(q,q)*.42; c+=(fract(sin(dot(u+t,vec2(12.9,78.2)))*43758.5)-.5)*.005*gr;',
  real: 'float l=dot(c,vec3(.3,.59,.11)); c*=mix(vec3(1.03,1.,.95),vec3(1.055,1.005,.915),smoothstep(.05,.6,l)); vec2 q=u-.5; c*=1.-dot(q,q)*.22; c+=(fract(sin(dot(u+t,vec2(12.9,78.2)))*43758.5)-.5)*.014*gr;',
};
const OK =
  'bool ok(vec3 v){ uvec3 b=floatBitsToUint(v)&0x7f800000u; return b.r!=0x7f800000u&&b.g!=0x7f800000u&&b.b!=0x7f800000u; }';
const LEVELS = 5,
  SZ = new THREE.Vector2();

class View {
  constructor(scene, cam, low, env) {
    Object.assign(this, { scene, cam, env, low, ao: !low, rays: true, bloom: true, samples: 0, w: 4, h: 4 });
    this.rt = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: 0,
      depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
    });
    const small = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.a = small();
    this.b = small();
    this.c = small();
    this.out = small();
    this.fin = small();
    this.m = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, HDR));
    this.up = Array.from({ length: LEVELS - 1 }, () => new THREE.WebGLRenderTarget(4, 4, HDR));
    const D = { value: this.rt.depthTexture },
      pi = { value: cam.projectionMatrixInverse },
      v2 = () => ({ value: new THREE.Vector2() });
    // half-size contact shading from depth alone, 10 taps on a spiral about 0.9 m wide
    this.qa = quad(
      { tD: D, pi, s: v2(), f: { value: 1 } },
      `${DEPTH}${NOISE} uniform vec2 s; uniform float f;
      void main(){ vec3 p=at(u); if(-p.z>70.){ gl_FragColor=vec4(1.); return; }
        vec3 l=p-at(u-vec2(s.x,0.)), r=at(u+vec2(s.x,0.))-p, d=p-at(u-vec2(0.,s.y)), t=at(u+vec2(0.,s.y))-p;
        vec3 n=cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t); n/=max(length(n),1e-9); float o=0., a0=ign(gl_FragCoord.xy)*6.283, R=min(.9*f/-p.z,.16);
        for(int i=0;i<10;i++){ float k=(float(i)+.5)/10., a=a0+k*14.5; vec3 v=at(u+vec2(cos(a),sin(a))*vec2(s.x/s.y,1.)*R*k)-p; float q=dot(v,v); o+=max(0.,dot(v,n)-.012-.0016*-p.z)/(q+.035)*smoothstep(1.4,.3,q); }
        gl_FragColor=vec4(vec3(clamp(1.-o*.1232,0.,1.)),1.); }`,
    );
    this.qb = quad(
      { tA: { value: this.a.texture }, tD: D, pi, s: v2() },
      `${DEPTH} uniform sampler2D tA; uniform vec2 s;
      void main(){ float z=at(u).z, o=0., w=0.; for(int i=-2;i<2;i++) for(int j=-2;j<2;j++){ vec2 q=u+(vec2(i,j)+.5)*s; float k=exp(-abs(at(q).z-z)/(.06+.01*-z)); o+=texture2D(tA,q).r*k; w+=k; } gl_FragColor=vec4(vec3(w>0.?o/w:1.),1.); }`,
    );
    // quarter-size shafts: how much open sky lies between a pixel and the sun
    this.qc = quad(
      { tD: D, sun: { value: new THREE.Vector3() } },
      `uniform sampler2D tD; uniform vec3 sun; ${NOISE} void main(){ vec2 d=(sun.xy-u)/26.; float o=0., j=ign(gl_FragCoord.xy), k=1.; for(int i=0;i<26;i++){ vec2 q=u+d*(float(i)+j); if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.) o+=step(.99999,texture2D(tD,q).r)*k; k*=.97; } float l=length((sun.xy-u)*vec2(1.6,1.)); gl_FragColor=vec4(vec3(o/18.*sun.z*exp(-l*1.7)),1.); }`,
    );
    // bloom: bright parts at a quarter of the size, then halved four times and added back on the way up
    this.q0 = quad(
      { t: { value: this.rt.texture }, s: v2() },
      `uniform sampler2D t; uniform vec2 s; ${OK} void main(){ vec3 o=vec3(0.); for(int i=0;i<4;i++){ vec3 v=texture2D(t,u+(vec2(i&1,i>>1)*2.-1.)*s).rgb; if(ok(v)){ v=clamp(v,0.,60.); o+=v*smoothstep(1.05,1.06,dot(v,vec3(.2126,.7152,.0722))); } } gl_FragColor=vec4(o*.25,1.); }`,
    );
    this.q1 = quad(
      { t: { value: null }, s: v2() },
      `uniform sampler2D t; uniform vec2 s; void main(){ vec3 o=texture2D(t,u).rgb*4.; for(int i=0;i<4;i++) o+=texture2D(t,u+(vec2(i&1,i>>1)*2.-1.)*s).rgb; gl_FragColor=vec4(o/8.,1.); }`,
    );
    this.q2 = quad(
      { t: { value: null }, b: { value: null }, s: v2() },
      `uniform sampler2D t,b; uniform vec2 s; void main(){ vec3 o=vec3(0.); for(int i=0;i<4;i++){ vec2 d=(vec2(i&1,i>>1)*2.-1.)*s; o+=texture2D(b,u+d).rgb*2.+texture2D(b,u+vec2(d.x+d.y,d.y-d.x)).rgb; } gl_FragColor=vec4(texture2D(t,u).rgb+o/12.,1.); }`,
    );
    // light, shafts, bloom, tone and colour in one go; the brightness of the result goes into alpha for the last pass
    this.qf = quad(
      {
        t0: { value: this.rt.texture },
        tA: { value: this.b.texture },
        tR: { value: this.c.texture },
        tB: { value: this.up[0].texture },
        s: v2(),
        on: { value: 1 },
        ray: { value: 0 },
        bl: { value: 1 },
        sc: U.uSunFog,
        sh: U.uShade,
        t: { value: 0 },
        gr: { value: low ? 0.2 : 1 },
        toneMappingExposure: { value: 1 },
      },
      `uniform sampler2D t0,tA,tR,tB; uniform vec2 s; uniform float on,ray,bl,t,gr; uniform vec3 sc,sh; ${OK}
      #define saturate(a) clamp(a,0.,1.)
      uniform float toneMappingExposure;
      vec3 RRT(vec3 v){ vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777)), O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); c*=toneMappingExposure/.6; return saturate(O*RRT(I*c)); }
      void main(){ vec3 c=texture2D(t0,u).rgb; if(!ok(c)){ vec3 m=vec3(0.); float k=0.; for(int i=0;i<4;i++){ vec3 v=texture2D(t0,u+(vec2(i&1,i>>1)*2.-1.)*s*2.).rgb; if(ok(v)){ m+=v; k+=1.; } } c=m/max(k,1.); } c=clamp(c,0.,60.);
        if(on>.5){ float ao=texture2D(tA,u).r, a=ok(vec3(ao))?ao:1., l0=dot(c,vec3(.3,.59,.11)); a=mix(a,1.,smoothstep(.9,2.2,l0)*.8); c*=mix(sh*.55*a+(1.-.55)*a,vec3(1.),a); }
        if(ray>0.){ float r=0., l0=dot(c,vec3(.3,.59,.11)); for(int i=0;i<4;i++) r+=texture2D(tR,u+(vec2(i&1,i>>1)*2.-1.)*s*3.).r; c+=sc*r*.25*ray*(1.-min(l0,1.)*.5); }
        if(bl>.5){ vec3 b=texture2D(tB,u).rgb; if(ok(b)) c+=b*.25; }
        ${TONE[skin.plain ? 'real' : 'magic']} c=aces(max(c,0.)); c=mix(c*12.92,1.055*pow(max(c,1e-6),vec3(.41666))-.055,step(.0031308,c)); gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114))); }`,
    );
    // edges: look along the edge under the pixel and blend across it, then a little sharpening of everything else
    this.qe = quad(
      { t: { value: this.out.texture }, s: v2(), k: { value: skin.plain ? 0.22 : 0.14 } },
      `uniform sampler2D t; uniform vec2 s; uniform float k;
      void main(){ vec4 m=texture2D(t,u); float a=textureOffset(t,u,ivec2(-1,1)).a, b=textureOffset(t,u,ivec2(1,1)).a, c=textureOffset(t,u,ivec2(-1,-1)).a, d=textureOffset(t,u,ivec2(1,-1)).a, lo=min(m.a,min(min(a,b),min(c,d))), hi=max(m.a,max(max(a,b),max(c,d)));
        if(hi-lo<max(.04,hi*.11)){ float avg=(a+b+c+d)*.25; gl_FragColor=vec4(m.rgb+clamp(m.a-avg,-.06,.06)*k*2.,1.); return; }
        vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float q=max((a+b+c+d)*.03125,.0078125), r=1./(min(abs(g.x),abs(g.y))+q); g=clamp(g*r,-8.,8.)*s;
        vec3 A=.5*(texture2D(t,u+g*(1./3.-.5)).rgb+texture2D(t,u+g*(2./3.-.5)).rgb), B=A*.5+.25*(texture2D(t,u-g*.5).rgb+texture2D(t,u+g*.5).rgb); float l=dot(B,vec3(.299,.587,.114)); gl_FragColor=vec4(l<lo||l>hi?A:B,1.); }`,
    );
    // a phone draws fewer dots than its screen has: a bicubic pass (Catmull-Rom in five reads, held between its neighbours) enlarges the picture
    // instead of the browser's plain stretching, which smears it
    this.qz = quad(
      { t: { value: this.fin.texture }, s: v2() },
      `uniform sampler2D t; uniform vec2 s;
      void main(){ vec2 p=u/s, q=floor(p-.5)+.5, f=p-q, a=f*(-.5+f*(1.-.5*f)), b=1.+f*f*(-2.5+1.5*f), c=f*(.5+f*(2.-1.5*f)), d=f*f*(-.5+.5*f), m=b+c, x=(q+c/m)*s, l=(q-1.)*s, h=(q+2.)*s;
        vec3 M=texture2D(t,x).rgb, L=texture2D(t,vec2(l.x,x.y)).rgb, R=texture2D(t,vec2(h.x,x.y)).rgb, D=texture2D(t,vec2(x.x,l.y)).rgb, T=texture2D(t,vec2(x.x,h.y)).rgb;
        vec4 k=vec4(a.x*m.y,d.x*m.y,a.y*m.x,d.y*m.x); float w=m.x*m.y; vec3 o=(M*w+L*k.x+R*k.y+D*k.z+T*k.w)/(w+k.x+k.y+k.z+k.w);
        vec3 e=texture2D(t,q*s).rgb, g=texture2D(t,(q+vec2(1.,0.))*s).rgb, i=texture2D(t,(q+vec2(0.,1.))*s).rgb, j=texture2D(t,(q+1.)*s).rgb, lo=min(min(e,g),min(i,j)), hi=max(max(e,g),max(i,j)), z=(hi-lo)*.12; gl_FragColor=vec4(clamp(o,lo-z,hi+z),1.); }`,
    );
    this.quads = [this.qz, this.qa, this.qb, this.qc, this.q0, this.q1, this.q2, this.qf, this.qe];
    for (const q of this.quads) {
      q.material.toneMapped = false;
      q.material.blending = THREE.NoBlending;
    }
  }
  setSize(w, h) {
    this.w = w;
    this.h = h;
    if (this.rt.samples !== this.samples) {
      this.rt.samples = this.samples;
      this.rt.dispose();
    }
    const at = (k) => [Math.max(2, w >> k), Math.max(2, h >> k)],
      H = at(1),
      Q = at(2);
    this.rt.setSize(w, h);
    this.out.setSize(w, h);
    this.big = false;
    this.a.setSize(...H);
    this.b.setSize(...H);
    this.c.setSize(...Q);
    this.m.forEach((r, i) => r.setSize(...at(i + 2)));
    this.up.forEach((r, i) => r.setSize(...at(i + 2)));
    for (const q of [this.qa, this.qb]) q.material.uniforms.s.value.set(1 / H[0], 1 / H[1]);
    for (const q of [this.q0, this.qf, this.qe, this.qz]) q.material.uniforms.s.value.set(1 / w, 1 / h);
  }
  render(r) {
    const c = this.cam,
      S = this.qc.material.uniforms.sun.value,
      go = (q, t) => {
        r.setRenderTarget(t);
        q.render(r);
      },
      auto = r.shadowMap.autoUpdate,
      need = r.shadowMap.needsUpdate;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, c);
    // the passes below cast no shadows
    r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false;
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
    if (this.bloom) {
      go(this.q0, this.m[0]);
      const d = this.q1.material.uniforms,
        p = this.q2.material.uniforms;
      for (let i = 1; i < LEVELS; i++) {
        d.t.value = this.m[i - 1].texture;
        d.s.value.set(1 / this.m[i - 1].width, 1 / this.m[i - 1].height);
        go(this.q1, this.m[i]);
      }
      for (let i = LEVELS - 2; i >= 0; i--) {
        const b = i === LEVELS - 2 ? this.m[i + 1] : this.up[i + 1];
        p.t.value = this.m[i].texture;
        p.b.value = b.texture;
        p.s.value.set(1 / b.width, 1 / b.height);
        go(this.q2, this.up[i]);
      }
    }
    const f = this.qf.material.uniforms;
    f.on.value = this.ao ? 1 : 0;
    f.ray.value = ray > 0.01 ? this.env.ray : 0;
    f.bl.value = this.bloom ? 1 : 0;
    f.toneMappingExposure.value = r.toneMappingExposure;
    go(this.qf, this.out);
    r.getDrawingBufferSize(SZ);
    if (SZ.x > this.w * 1.02) {
      if (!this.big) {
        this.big = true;
        this.fin.setSize(this.w, this.h);
      }
      go(this.qe, this.fin);
      go(this.qz, null);
    } else go(this.qe, null);
    r.shadowMap.autoUpdate = auto;
  }
}

export function picture(renderer, scene, cam, low, env) {
  const view = new View(scene, cam, low, env);
  let W = 4,
    H = 4,
    ratio = 1;
  const fit = () => view.setSize(Math.floor(W * ratio), Math.floor(H * ratio));
  const comp = {
    render: () => view.render(renderer),
    setSize(w, h) {
      W = w;
      H = h;
      fit();
    },
    setPixelRatio(k) {
      ratio = k;
    },
  };
  return { comp, view, grade: { uniforms: { t: view.qf.material.uniforms.t, s: { value: new THREE.Vector2() } } } };
}
