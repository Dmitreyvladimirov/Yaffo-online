// Shared materials, sky, light and time of day.
import * as THREE from 'three';
import { skin } from './skin.js';

export const U = {
  uTime: { value: 0 },
  uNight: { value: 0.4 },
  uSunDir: { value: new THREE.Vector3(0, 0.2, 1) },
  uSunFog: { value: new THREE.Color() },
  uHF: { value: null },
  uHB: { value: new THREE.Vector4(0, 0, 1, 1) },
  uIndoor: { value: 0 },
  uShade: { value: new THREE.Color() },
  // light of the street lamps, one pixel per metre: r = lamps the player has lit, g = all lamps. uWave: centre x, z, radius of the dark, 1 while it is dark
  uLM: { value: null },
  uWave: { value: new THREE.Vector4(0, 0, 0, 0) },
  // four small lights of the spells: position and reach, colour
  uMP: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 1)) },
  uMC: { value: Array.from({ length: 4 }, () => new THREE.Color(0, 0, 0)) },
  // the small shadow map of everything that moves, and the way into it (shade.js)
  uDM: { value: null },
  uDV: { value: new THREE.Matrix4() },
  uTop: { value: new THREE.Color() },
  uMid: { value: new THREE.Color() },
  uLow: { value: new THREE.Color() },
  uSunC: { value: new THREE.Color() },
};
const low = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) < 4; // the same rule as in main.js
// Light that needs no shadow map: uHF stores, per metre of ground, how high the sun shadow of the buildings reaches (r),
// how built-up the surroundings are (g) and what stands right on the spot, such as a tree or a parked car (b).
const LIGHT = `uniform sampler2D uHF; uniform vec4 uHB; uniform float uIndoor; uniform vec3 uShade,uTop,uMid,uLow,uSunC; uniform sampler2D uLM; uniform highp sampler2DShadow uDM; uniform mat4 uDV; uniform vec4 uWave, uMP[4]; uniform vec3 uMC[4];
  float lampAt(vec2 w){ vec2 q=(w-uHB.xy)*uHB.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 0.; vec2 l=texture2D(uLM,q).rg; float out1=uWave.w*(1.-smoothstep(uWave.z-14.,uWave.z,distance(w,uWave.xy))); return min(max(l.r,l.g*(1.-out1)),1.8); }
  vec3 spellLight(vec3 p,vec3 n){ vec3 s=vec3(0.); ${skin.plain ? 'return s;' : ''} for(int i=0;i<4;i++){ vec3 d=uMP[i].xyz-p; float l=length(d), a=max(0.,1.-l/uMP[i].w); s+=uMC[i]*a*a*(.35+.65*max(dot(n,d/max(l,.01)),0.)); } return s; }
  
  vec2 cityLight(vec3 n){ vec3 p=cameraPosition+vFogW; vec2 q=(p.xz+n.xz*1.6-uHB.xy)*uHB.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||uIndoor>.5) return vec2(1.);
    vec4 h=texture2D(uHF,q); float sun=smoothstep(-.7,1.1,p.y-h.r); ${low ? '' : 'if(sun>.01){ vec3 dm=(uDV*vec4(p+n*.03,1.)).xyz; vec2 de=abs(dm.xy-.5); if(max(de.x,de.y)<.495){ float e=.6/1024.; float ds=(texture(uDM,dm+vec3(-e,-e,0.))+texture(uDM,dm+vec3(e,-e,0.))+texture(uDM,dm+vec3(-e,e,0.))+texture(uDM,dm+vec3(e,e,0.)))*.25; sun*=mix(ds,1.,smoothstep(.42,.495,max(de.x,de.y))); } }'} float sky=1.-.62*clamp((h.g-p.y+.6)/9.,0.,1.); sky*=1.-.55*h.b*(1.-smoothstep(.2,2.6,p.y)); return vec2(sun,sky); }
  vec3 skyAt(vec3 r){ float y=max(r.y,0.); vec3 c=mix(uLow,uMid,smoothstep(0.,.22,y)); return mix(c,uTop,smoothstep(.14,.75,y)); }`;
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= cityL.x;',
);

// Every material goes through here: fog glows towards the sun, and extra shader code can be injected.
// A look may add its own shader parts to a material by its key: skin.materials[key] = { fHead, color, rough, normal, emissive, uniforms, inside }.
// inside: the colour part goes into the last block of the material's own colour code, where its local variables are visible.
const extra = (o) => {
  const l = skin.materials?.[o.key || 'base'];
  if (!l) return o;
  const q = { ...o, uniforms: { ...o.uniforms, ...l.uniforms }, normal: l.normal };
  for (const k of ['fHead', 'rough', 'emissive']) q[k] = [o[k], l[k]].filter(Boolean).join('\n');
  const c = o.color || '',
    i = l.inside ? c.lastIndexOf('}') : -1;
  q.color = i < 0 ? [c, l.color].filter(Boolean).join('\n') : c.slice(0, i) + (l.color || '') + c.slice(i);
  return q;
};
export function patch(m, base = {}) {
  m.onBeforeCompile = (s) => {
    const o = extra(base);
    Object.assign(s.uniforms, U, o.uniforms || {});
    let v = s.vertexShader,
      f = s.fragmentShader;
    v = v
      .replace(
        '#include <common>',
        `#include <common>
      varying vec3 vFogW; uniform float uTime; ${o.vHead || ''}`,
      )
      .replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
      vFogW = mvPosition.xyz * mat3(viewMatrix); ${o.vMain || ''}\n`,
      );
    if (o.vPos) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vPos);
    f = f
      .replace(
        '#include <common>',
        `#include <common>
      varying vec3 vFogW; uniform float uTime, uNight; uniform vec3 uSunDir, uSunFog; ${LIGHT} ${o.fHead || ''}`,
      )
      .replace(
        '#include <lights_fragment_begin>',
        `vec3 wN=(vec4(normal,0.)*viewMatrix).xyz; vec2 cityL=cityLight(wN); ${o.light || ''}\n` + LFB,
      )
      .replace(
        '#include <aomap_fragment>',
        !m.isMeshStandardMaterial
          ? ''
          : 'reflectedLight.indirectDiffuse*=mix(uShade,vec3(1.),cityL.y)*cityL.y; reflectedLight.indirectSpecular*=cityL.y;',
      )
      .replace(
        '#include <fog_fragment>',
        `
      #ifdef USE_FOG
        float fogF = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        float toSun = max(dot(normalize(vFogW), uSunDir), 0.);
        vec3 fogC = mix(fogColor, uSunFog, pow(toSun, 5.) * .85);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, fogF);
      #endif
      // one broken pixel would be spread over the screen by the bloom, so it never leaves the material
      { uvec3 fb=floatBitsToUint(gl_FragColor.rgb)&0x7f800000u; if(fb.r==0x7f800000u||fb.g==0x7f800000u||fb.b==0x7f800000u) gl_FragColor.rgb=diffuse*.05; gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,60.); }`,
      );
    if (o.color) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
    if (m.isMeshStandardMaterial)
      f = f.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
      { vec3 mp=cameraPosition+vFogW, mn=(vec4(normal,0.)*viewMatrix).xyz; if(uIndoor<.5){ vec2 lw0=mp.xz+mn.xz*.9; float la=lampAt(lw0); if(la>.004){ vec2 lg0=vec2(lampAt(lw0+vec2(1.6,0.))-lampAt(lw0-vec2(1.6,0.)),lampAt(lw0+vec2(0.,1.6))-lampAt(lw0-vec2(0.,1.6)))/(la+.05); vec3 ld=normalize(vec3(lg0.x,0.,lg0.y)*2.6+vec3(0.,max(4.8-mp.y,-.6)*.16+.12,0.)); float nl=max(dot(mn,ld),0.); vec3 lc=vec3(1.,.66,.36)*la*(1.-smoothstep(5.,12.5,mp.y))*uNight; totalEmissiveRadiance+=diffuseColor.rgb*lc*(.2+1.15*nl); vec3 vh=normalize(ld-normalize(vFogW)); float gl0=1.-roughnessFactor; totalEmissiveRadiance+=lc*pow(max(dot(mn,vh),0.),mix(8.,60.,gl0*gl0))*(.03+.42*gl0*gl0)*step(.001,nl)*(.1+.9*smoothstep(.35,.8,mn.y)); } } totalEmissiveRadiance+=diffuseColor.rgb*spellLight(mp,mn); }`,
      );
    if (o.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
    if (o.emissive) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emissive);
    s.vertexShader = v;
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => base.key || 'base';
  return m;
}
export const std = (p, o) => patch(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...p }), o);

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// az: compass bearing of the sun, el: elevation, both in degrees
export const TIMES = {
  night: {
    az: 214,
    el: 19,
    sun: '#bccbe6',
    sunI: 1.9,
    hs: '#6d83a6',
    hg: '#4a5058',
    hI: 1.35,
    top: '#060d1c',
    mid: '#142a44',
    low: '#3b5a72',
    fog: '#1b3044',
    sf: '#587a96',
    sh: '#a3b2c8',
    fd: 0.0034,
    night: 1,
    exp: 1.12,
    stars: 1,
    ray: 0.22,
  },
  dusk: {
    az: 222,
    el: 12,
    sun: '#ff9a4d',
    sunI: 4.2,
    hs: '#86aebd',
    hg: '#a97a5c',
    hI: 1.9,
    top: '#0d3a55',
    mid: '#4c8b8f',
    low: '#ffb066',
    fog: '#6d8c8a',
    sf: '#ffb070',
    sh: '#a9c2c6',
    fd: 0.0028,
    night: 0.8,
    exp: 0.98,
    stars: 0.25,
    ray: 0.5,
  },
};
const COL = ['sun', 'hs', 'hg', 'top', 'mid', 'low', 'fog', 'sf', 'sh'];
const parse = (t) => {
  const o = { ...t };
  COL.forEach((k) => (o[k] = new THREE.Color(t[k])));
  return o;
};

export class Env {
  constructor(scene, renderer, shadowSize) {
    this.scene = scene;
    this.r = renderer;
    Object.assign(TIMES, skin.times);
    this.name = skin.modes?.[0] || 'night';
    this.cur = parse(TIMES[this.name]);
    this.k = 1;
    scene.fog = new THREE.FogExp2(0xffffff, 0.002);
    this.hemi = new THREE.HemisphereLight();
    scene.add(this.hemi);
    const s = (this.sun = new THREE.DirectionalLight());
    s.castShadow = true;
    s.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(s.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 800 });
    s.shadow.bias = -0.0003;
    s.shadow.normalBias = 0.03;
    s.shadow.radius = 3;
    scene.add(s, s.target);
    this.skyU = {
      top: { value: new THREE.Color() },
      mid: { value: new THREE.Color() },
      low: { value: new THREE.Color() },
      sunC: { value: new THREE.Color() },
      stars: { value: 0 },
      sunDir: U.uSunDir,
      uTime: U.uTime,
    };
    Object.assign(this.skyU, skin.skyUniforms);
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(2600, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyU,
        vertexShader:
          'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          skin.sky ||
          `varying vec3 d; uniform vec3 top,mid,low,sunC,sunDir; uniform float stars,uTime;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
        void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
          vec3 c=mix(low,mid,smoothstep(0.,.22,y)); c=mix(c,top,smoothstep(.14,.75,y));
          float s=max(dot(v,sunDir),0.);
          c+=sunC*(pow(s,6.)*.22+pow(s,60.)*.35)*(1.-stars*.8);
          vec2 q=v.xz/(y+.16)*vec2(1.1,1.5)+uTime*.004;
          float cl=smoothstep(.5,.82,fbm(q))*smoothstep(.02,.2,y);
          vec3 cc=mix(mix(mid,low,.55)*1.08,sunC*1.15,pow(s,3.)*.8); cc=mix(cc,top*1.5,stars*.75);
          c=mix(c,cc,cl*.62);
          float moon=step(.5,stars), disc=moon>.5?smoothstep(.99755,.9978,s):smoothstep(.9982,.9988,s);
          vec3 mx=normalize(cross(sunDir,vec3(0.,1.,0.))), my=cross(mx,sunDir); vec2 mq=vec2(dot(v,mx),dot(v,my))*15.; float cr=fbm(mq*2.6+4.)*.55+fbm(mq*7.)*.25;
          c+=moon*sunC*(pow(s,900.)*.55+pow(s,120.)*.16);
          c=mix(c,moon>.5?vec3(1.5,1.42,1.18)*(1.12-cr*.75):sunC*2.4+.5,disc*(1.-cl*.45));
          float bd=dot(v,normalize(vec3(.62,.18,-.76)))*3.2, band=exp(-bd*bd)*smoothstep(.05,.35,y); c+=moon*band*(1.-cl)*vec3(.05,.09,.1)*(.4+1.4*fbm(v.xz/(y+.4)*5.));
          vec2 g=floor(v.xz/(y+.4)*220.); float sb=h(g); c+=stars*step(.996,sb)*smoothstep(.06,.35,y)*(1.-cl)*(1.-disc)*(.35+1.1*fract(sb*977.))*(.7+.3*sin(uTime*2.+sb*9000.));
          gl_FragColor=vec4(c,1.); }`,
      }),
    );
    this.sky.frustumCulled = false;
    scene.add(this.sky);
    this.pm = new THREE.PMREMGenerator(renderer);
    this.apply();
    this.bake();
  }
  // heights: canvas, one pixel per metre, red = height / 64 m, blue = trees and parked cars
  city(G, canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.flipY = false;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    this.G = G;
    U.uHB.value.set(G.x0, G.z0, 1 / G.W, 1 / G.H);
    this.hr = new THREE.WebGLRenderTarget(canvas.width >> 1, canvas.height >> 1, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
    this.hq = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        depthTest: false,
        uniforms: {
          h: { value: t },
          s: { value: new THREE.Vector2(1 / G.W, 1 / G.H) },
          d: { value: new THREE.Vector3() },
        },
        vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `varying vec2 u; uniform sampler2D h; uniform vec2 s; uniform vec3 d; void main(){ float r=0., g=0., b=0.; vec2 q=normalize(d.xz); float k=d.y/length(d.xz);
        for(int i=1;i<200;i++){ float t=float(i)*1.5; if(t*k>50.) break; r=max(r,texture2D(h,u+q*t*s).r*64.-t*k); }
        for(int i=0;i<48;i++){ float a=float(i)*2.39996, R=sqrt((float(i)+.5)/48.); vec2 o=vec2(cos(a),sin(a)); g+=texture2D(h,u+o*R*11.*s).r*64.; b+=texture2D(h,u+o*R*1.1*s).b; }
        gl_FragColor=vec4(r,g/48.,b/48.,1.); }`,
      }),
    );
    this.hq.frustumCulled = false;
    this.sunMap();
  }
  sunMap(c = this.cur) {
    if (!this.hq) return;
    const a = (c.az * Math.PI) / 180,
      e = (c.el * Math.PI) / 180;
    this.hq.material.uniforms.d.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const s = new THREE.Scene();
    s.add(this.hq);
    this.r.setRenderTarget(this.hr);
    this.r.render(s, new THREE.Camera());
    this.r.setRenderTarget(null);
    U.uHF.value = this.hr.texture;
  }
  set(name) {
    this.from = this.snap();
    this.to = parse(TIMES[name]);
    this.name = name;
    this.k = 0;
  }
  snap() {
    const o = { ...this.cur };
    COL.forEach((k) => (o[k] = this.cur[k].clone()));
    return o;
  }
  bake() {
    const s = new THREE.Scene(),
      sky = this.sky.clone();
    sky.position.set(0, 0, 0);
    sky.scale.setScalar(0.01);
    s.add(sky);
    const rt = this.pm.fromScene(s, 0, 0.1, 100);
    this.rt?.dispose();
    this.rt = rt;
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = 0.5;
  }
  apply() {
    const c = this.cur,
      a = (c.az * Math.PI) / 180,
      e = (c.el * Math.PI) / 180;
    U.uSunDir.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    U.uNight.value = c.night;
    U.uSunFog.value.copy(c.sf);
    U.uShade.value.copy(c.sh);
    U.uTop.value.copy(c.top);
    U.uMid.value.copy(c.mid);
    U.uLow.value.copy(c.low);
    U.uSunC.value.copy(c.sun);
    this.ray = c.ray;
    this.sun.color.copy(c.sun);
    this.sun.intensity = c.sunI;
    this.hemi.color.copy(c.hs);
    this.hemi.groundColor.copy(c.hg);
    this.hemi.intensity = c.hI;
    this.scene.fog.color.copy(c.fog);
    this.scene.fog.density = c.fd;
    this.r.toneMappingExposure = c.exp;
    for (const k of ['top', 'mid', 'low']) this.skyU[k].value.copy(c[k]);
    this.skyU.sunC.value.copy(c.sun);
    this.skyU.stars.value = c.stars;
  }
  update(dt, p, cam) {
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / 2.2);
      const t = this.k * this.k * (3 - 2 * this.k);
      for (const k in this.to)
        this.cur[k] = COL.includes(k)
          ? this.from[k].clone().lerp(this.to[k], t)
          : this.from[k] + (this.to[k] - this.from[k]) * t;
      this.apply();
      if (this.k === 1) {
        this.bake();
        this.sunMap();
      }
    }
    this.sky.position.copy(cam.position);
    // snap the shadow frame so that shadow edges do not crawl while walking
    const q = 0.75;
    this.sun.target.position.set(Math.round(p.x / q) * q, p.y, Math.round(p.z / q) * q);
    this.sun.position.copy(this.sun.target.position).addScaledVector(U.uSunDir.value, 420);
  }
}
