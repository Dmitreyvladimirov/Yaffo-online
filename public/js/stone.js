// Real stone for the shared look: colour, relief and gloss come from scanned masonry (Poly Haven, CC0), laid by world position, so no uv is needed.
// const m = std({ color, roughness: .9 }, stone('dressed', { at: [x, z], foot: 0, ledges: [5.1, 9.85, 13.85] }));   wait for stoneReady before the first frame
//   kind    'dressed' smooth blocks (the tower, trims), 'rough' split-faced courses (old houses)
//   size    metres per tile; relief strength of the bumps; at world point near the object (keeps the numbers small and exact)
//   foot    height of the ground: damp and dirt gather there; ledges heights under which the wall is shaded and streaked
//   course  height of a course in metres: thin joints and a slightly different tone for every block, readable from across the square (0 = only what the scan has)
//   contrast  strength of the scanned colour, 1 = as scanned
//   deep    parallax in metres, felt closer than 14 m; low colour only, no relief texture is loaded (default: touch devices and weak processors)
import * as THREE from 'three';
const TL = new THREE.TextureLoader(),
  wait = [],
  cache = {};
const load = (n, srgb) =>
  (cache[n] ??= (() => {
    let t;
    wait.push(
      new Promise((r) => {
        t = TL.load(`img/stone/${n}.webp`, r, undefined, r);
      }),
    );
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })());
export const stoneReady = () => Promise.all(wait);
const LOW = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) < 4;
const f = (n) => (+n).toFixed(3);
export function stone(
  kind = 'dressed',
  {
    size = kind === 'rough' ? 2.5 : 2.6,
    relief = 1,
    at = [0, 0],
    foot = 0,
    ledges = [],
    deep = 0,
    course = 0,
    contrast = 1,
    low = LOW,
    key = '',
    extra = '',
  } = {},
) {
  if (low) deep = 0;
  const N = !low;
  return {
    key: `stone-${kind}${key}${deep ? 'p' : ''}${course ? 'c' : ''}${low ? 'l' : ''}`,
    uniforms: N
      ? { sD: { value: load(kind, true) }, sN: { value: load(kind + '_n') } }
      : { sD: { value: load(kind, true) } },
    fHead: `uniform sampler2D sD${N ? ',sN' : ''}; vec3 sT,sB,sG; vec2 sU; vec3 sR; float sH;
      float sq(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float sv(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(sq(i),sq(i+vec3(1,0,0)),f.x),mix(sq(i+vec3(0,1,0)),sq(i+vec3(1,1,0)),f.x),f.y),mix(mix(sq(i+vec3(0,0,1)),sq(i+vec3(1,0,1)),f.x),mix(sq(i+vec3(0,1,1)),sq(i+vec3(1,1,1)),f.x),f.y),f.z); }`,
    color: `{ vec3 p=cameraPosition+vFogW; sG=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); if(!gl_FrontFacing) sG=-sG;
      // tangent frame of the face: along the wall and up; floors and ledges lie in the ground plane
      if(abs(sG.y)>.8){ sT=vec3(1.,0.,0.); sB=vec3(0.,0.,-1.); } else { sT=normalize(vec3(sG.z,0.,-sG.x)); sB=cross(sG,sT); }
      vec3 q=p-vec3(${f(at[0])},${f(foot)},${f(at[1])}); sU=vec2(dot(q,sT),dot(q,sB))/${f(size)}; float ds=length(vFogW);
      // the four sides start at different stones
      sU.x+=abs(sG.y)>.8?0.:floor(sG.x*2.+.5)*.37+floor(sG.z*2.+.5)*.61;
      ${deep ? `if(ds<14.){ vec3 e=normalize(vFogW); vec3 r=vec3(dot(e,sT),dot(e,sB),max(-dot(e,sG),.22)); vec2 st=r.xy/r.z*${f(deep / size)}*smoothstep(14.,7.,ds)/10.; vec2 gx=dFdx(sU),gy=dFdy(sU); float z=1.; for(int i=0;i<10;i++){ if(textureGrad(sN,sU,gx,gy).b>z) break; sU+=st; z-=.1; } }` : ''}
      ${N ? 'sR=texture2D(sN,sU).xyz;' : 'sR=vec3(.5,.5,.5);'} sH=sR.z; vec3 t=mix(vec3(1.),texture2D(sD,sU).rgb*2.5,${f(contrast)}); float far=smoothstep(90.,25.,ds);
      ${course ? `if(abs(sG.y)<.8){ vec2 g=vec2(dot(q,sT)/${f(course * 2.1)},q.y/${f(course)}); g+=(vec2(sv(q*5.),sv(q*5.+9.))-.5)*vec2(.02,.05); float c0=floor(g.y); g.x+=fract(sin(c0*12.99)*43.7)*.6+c0*.5; vec2 fg=fract(g),wg=fwidth(vec2(dot(q,sT)/${f(course * 2.1)},q.y/${f(course)})); vec2 e=min(fg,1.-fg),j=1.-smoothstep(vec2(.006,.014),vec2(.018,.04)+wg,e); float k=1.-smoothstep(.25,.9,wg.y),h=sq(vec3(floor(g.x),c0,floor(sG.x*2.+.5)+3.)*.73); t*=mix(vec3(1.),mix(vec3(.84,.82,.8),vec3(1.12,1.1,1.06),h),k)*(1.-.34*max(j.x*.8,j.y)*k); }` : ''}
      float big=sv(q*vec3(.42,.3,.42)+7.),mid=sv(q*vec3(1.6,1.1,1.6)),run=sv(vec3(q.x*3.1,q.y*.22,q.z*3.1));
      diffuseColor.rgb*=mix(vec3(1.),t,.35+.65*far)*(.8+.26*big+.14*mid); diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.96,.84),smoothstep(.55,.8,mid)*.7);
      float dk=smoothstep(.55,.9,run)*(.25+.5*big), ft=smoothstep(1.5,0.,q.y+mid*.7); ${ledges.map((l) => `{ float d=${f(l - foot)}-q.y; if(d>0.&&abs(sG.y)<.8){ dk+=exp(-d*3.2)*.55+smoothstep(2.4,0.,d)*smoothstep(.45,.8,run)*.4; } }`).join(' ')}
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.51,.46),clamp(dk,0.,1.)); diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.57,.52),ft*.75); diffuseColor.rgb*=mix(1.,.55,smoothstep(.4,.8,-sG.y)); ${extra} }`,
    rough: 'roughnessFactor=clamp(.98-.2*sH,.6,1.);',
    normal: !N
      ? ''
      : `{ vec2 b=(sR.xy*2.-1.)*${f(relief)}*smoothstep(70.,12.,length(vFogW)); vec3 w=normalize(sG+sT*b.x+sB*b.y); normal=normalize((viewMatrix*vec4(w,0.)).xyz); }`,
  };
}
