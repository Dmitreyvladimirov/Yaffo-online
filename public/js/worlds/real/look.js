// The ordinary look: Jaffa as in life. Adds to the shared materials by their key and never changes shapes.
// LOOK[key] = { fHead, color, rough, normal, emissive, uniforms }: each part runs after the material's own code.
// Surface pictures: Poly Haven (CC0), packed by build/realtex.py: R,G = slope, B = brightness around the middle.
import * as THREE from 'three';

const load = (n, wrap = true) => {
  const t = new THREE.TextureLoader().load('img/real/' + n + '.webp');
  if (wrap) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  return t;
};
const T = {},
  tex = (n) => (T[n] ||= { value: load(n) });
// two sizes of the same picture over each other hide the repeat
const DET = `vec3 dtl(sampler2D t,vec2 u){ vec3 a=texture2D(t,u).rgb-.5, b=texture2D(t,u*.31+vec2(.37,.71)).rgb-.5; return a*.72+b*.62; } vec3 gD=vec3(0.);
  float lh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ln(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y); }`;
const flat = (n, size, col, amt, bump) => ({
  uniforms: { uDet: tex(n) },
  fHead: 'uniform sampler2D uDet; ' + DET,
  color: `{ vec2 p=(cameraPosition+vFogW).xz; gD=dtl(uDet,p/${size.toFixed(2)}); diffuseColor.rgb=${col}*(1.+gD.b*${amt.toFixed(2)}); float dirt=ln(p*.23)*.6+ln(p*1.1)*.4; diffuseColor.rgb*=.84+.28*dirt; diffuseColor.rgb*=1.-.16*smoothstep(.3,1.1,ln(p*.8+40.)*ln(p*3.1+9.)*2.)*(.6+.8*ln(p*9.))-.3*smoothstep(.95,.97,ln(p*9.)); }`,
  rough: 'roughnessFactor=clamp(.86-gD.b*.5,.5,1.);',
  normal: `normal=normalize((viewMatrix*vec4(normalize(vec3(gD.r*${bump.toFixed(2)},1.,-gD.g*${bump.toFixed(2)})),0.)).xyz);`,
});
const wall = (n, size, amt, bump, when, peel = 0.8, soft = 0) => ({
  uniforms: { uDet: tex(n) },
  fHead: 'uniform sampler2D uDet; ' + DET + ' vec3 gT; float gOn=0.;',
  color: `{ vec3 p=cameraPosition+vFogW, n=normalize((vec4(vNormal,0.)*viewMatrix).xyz); gOn=${when}; gT=normalize(vec3(-n.z,0.,n.x)+vec3(1e-5)); vec2 u=vec2(dot(p,gT),p.y); gD=dtl(uDet,u/${size.toFixed(2)})*gOn; float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    vec3 c=diffuseColor.rgb*(1.+gD.b*${amt.toFixed(2)}); float soot=ln(u*vec2(1.7,.22)+3.)*ln(u*vec2(.31,.13)+17.); c=mix(c,c*vec3(.55,.51,.46),gOn*smoothstep(.2,.55,soot)*.8); float pe=ln(u*1.1+7.)*.6+ln(u*3.7)*.28+gD.b*.5, low=smoothstep(6.4,4.2,p.y)*.16; float pm=smoothstep(.76-low,.785-low,pe)*gOn*step(.25,l); c=mix(c,mix(vec3(.30,.25,.19),vec3(.36,.34,.31),ln(u*5.))*(1.+gD.b*2.),pm*${peel.toFixed(2)}); c+=c*max(0.,${soft.toFixed(2)}*(.42-l)/max(l,.06)); c=mix(c,min(c,vec3(.52,.5,.46)),gOn); c*=1.-gOn*.3*smoothstep(1.6,0.,p.y); diffuseColor.rgb=c; }`,
  normal: `{ vec3 wn=(vec4(normal,0.)*viewMatrix).xyz; wn=normalize(wn+(gT*gD.r+vec3(0.,1.,0.)*gD.g)*${bump.toFixed(2)}*gOn); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`,
});

const PAVERS = `{ vec2 p=(cameraPosition+vFogW).xz; float dq=length(vFogW), fa=1.-smoothstep(9.,30.,dq); vec2 q=mat2(.995,.1,-.1,.995)*p/vec2(.2,.1); q.x+=.5*mod(floor(q.y),2.); vec2 i=floor(q), f=abs(fract(q)-.5); vec2 wd=fwidth(q); float jx=smoothstep(.5-.018-wd.x,.5-.008,f.x), jy=smoothstep(.5-.036-wd.y,.5-.015,f.y), j=max(jx,jy)*(1.-smoothstep(.25,.7,max(wd.x,wd.y))); float h=lh(i*.0137+.31), h2=lh(i.yx*.0171+.77); vec3 tone=mix(vec3(1.),mix(vec3(.80,.80,.82),vec3(1.16,1.06,.92),h),.85)*(.9+.2*h2); diffuseColor.rgb*=mix(vec3(1.),tone,1.-smoothstep(.4,1.2,max(wd.x,wd.y)))*(1.-.34*j); gD*=.6; }`,
  pav = (l) => ({ ...l, color: l.color + PAVERS });
// the boulevard since the tram: dark basalt blocks with pale stone bands along and across it; bx = metres from the middle, bz = along
const BLVD = `{ vec2 p=(cameraPosition+vFogW).xz; float bz=p.y+300., bx=(p.x-116.9+bz*.1155)*.9934, on=1.-smoothstep(27.,27.5,abs(bx)); if(on>0.){ float s=bz*1.0066; float md=step(abs(bx),6.2); vec2 q=vec2(s,bx)/mix(vec2(.4,.2),vec2(.5,.3),md); q.x+=.5*mod(floor(q.y),2.); vec2 i=floor(q),f=abs(fract(q)-.5), wd=fwidth(q); float fd=1.-smoothstep(.3,.9,max(wd.x,wd.y)); float j=max(smoothstep(.5-.012-wd.x,.5-.004,f.x),smoothstep(.5-.024-wd.y,.5-.008,f.y))*fd; float h=lh(i*.0137+.31), h2=lh(i.yx*.0171+.77); vec3 c=mix(vec3(.15,.138,.125),vec3(.205,.186,.163),md)*mix(1.,.72+.5*h+.12*h2,fd)*(1.+gD.b*1.5); c*=mix(vec3(1.),vec3(1.12,1.02,.92),step(.86,h2)*fd);
  float w=max(fwidth(bx),fwidth(s)), band=max(1.-smoothstep(.2,.2+w,abs(abs(bx)-11.2)),1.-smoothstep(.2,.2+w,abs(fract(s/14.4)-.5)*14.4)); vec3 pale=vec3(.30,.275,.225)*(.85+.3*lh(floor(vec2(s,bx)*2.5)))*(1.+gD.b*1.4); c=mix(c,pale,band); c*=1.-.45*j; float di=ln(p*.31)*.6+ln(p*1.7)*.4; c*=.82+.34*di; c*=1.-.35*smoothstep(.955,.97,ln(p*8.)); diffuseColor.rgb=mix(diffuseColor.rgb,c,on); } }`,
  blvd = (l) => ({ ...l, color: l.color + BLVD });
const LOOK = {
  'ground-asphalt': flat('asphalt', 4.5, 'vec3(.112,.108,.10)', 1.5, 1.1),
  ground: {
    uniforms: { uDet: tex('paving') },
    fHead: 'uniform sampler2D uDet; ' + DET,
    color: 'gD=dtl(uDet,(cameraPosition+vFogW).xz/1.15);' + BLVD.replace('27.,27.5', '8.8,8.9'),
  },
  'ground-tile': blvd(pav(flat('paving', 1.15, 'vec3(.27,.25,.22)', 1.7, 1.3))),
  'ground-walk': blvd(pav(flat('paving', 1.15, 'vec3(.30,.27,.22)', 1.7, 1.3))),
  // between the rails: the same dark blocks, laid in concrete; the steel stays bright
  track: {
    uniforms: { uDet: tex('asphalt') },
    fHead: 'uniform sampler2D uDet; ' + DET,
    color: `{ vec2 r=vR; float gr=band(abs(r.x)-.7,.105); gD=dtl(uDet,(cameraPosition+vFogW).xz/2.); vec2 q=vec2(r.y,r.x)/vec2(.4,.2); q.x+=.5*mod(floor(q.y),2.); vec2 i=floor(q),f=abs(fract(q)-.5),wd=fwidth(q); float fd=1.-smoothstep(.3,.9,max(wd.x,wd.y)); float j=max(smoothstep(.485-wd.x,.495,f.x),smoothstep(.47-wd.y,.49,f.y))*fd; vec3 c=vec3(.135,.133,.13)*(1.+gD.b*1.4)*mix(1.,.78+.42*lh(i*.0137+.3),fd)*(1.-.4*j); c=mix(c,vec3(.25,.235,.205)*(1.+gD.b),band(abs(r.x)-1.33,.09)); c*=.85+.3*ln(r*vec2(1.5,.4)); diffuseColor.rgb=mix(c,diffuseColor.rgb,max(gr,gR)); }`,
    emissive: 'totalEmissiveRadiance*=.6;',
  },
  wares: { color: 'if(uNight>-1.) discard;' },
  'ground-bed': flat('asphalt', 1.6, 'vec3(.23,.118,.058)', 2.2, 2.2),
  'ground-cycle': flat('asphalt', 3.1, 'vec3(.128,.107,.088)', 1.6, 0.9),
  'ground-paint': {
    uniforms: { uDet: tex('asphalt') },
    fHead: 'uniform sampler2D uDet; ' + DET,
    color:
      '{ vec2 p=(cameraPosition+vFogW).xz; gD=dtl(uDet,p/4.5); float w=ln(p*5.)*.5+ln(p*19.)*.3+ln(p*1.1)*.35; diffuseColor.rgb=mix(vec3(.46,.45,.42),vec3(.11),smoothstep(.42,.72,ln(p*1.3)*.55+ln(p*6.7)*.2+gD.b*1.6)*.75); }',
    rough: 'roughnessFactor=.7;',
  },
  // Israeli kerbs: red and white means no stopping, blue and white paid parking, the rest is bare concrete
  kerb: {
    uniforms: { uDet: tex('asphalt') },
    fHead: 'uniform sampler2D uDet; ' + DET,
    color: `{ vec3 p=cameraPosition+vFogW, n=normalize((vec4(vNormal,0.)*viewMatrix).xyz); vec2 t=normalize(vec2(-n.z,n.x)+1e-5); t*=t.x+t.y*.37<0.?-1.:1.; float u=dot(p.xz,t); vec3 c=vec3(.30,.29,.27); float k=ln(p.xz*.021+5.), s=step(.5,fract(u*.5)); float bz=p.z+300., bx=abs(p.x-116.9+bz*.1155); float bl=1.-step(13.,bx), nr=step(abs(p.z+332.),30.); float rd=step(length(p.xz-vec2(115.,-330.)),34.)+step(.62,k); vec3 a=rd>.5?vec3(.42,.05,.04):vec3(.05,.13,.36); vec3 pc=mix(vec3(.5,.49,.46),a,s);
    if(bl>.5){ pc=vec3(.36,.045,.035); k=nr>.5?0.:1.; rd=0.; c=vec3(.25,.24,.215); } gD=dtl(uDet,vec2(u,p.y)/1.7); float wear=smoothstep(.3,.75,ln(vec2(u*1.7,p.y*6.))*.8+gD.b*1.8); c=mix(c,pc,(rd>.5||k<.5?1.:0.)*(1.-wear*.8)); c*=.7+.45*ln(vec2(u*2.,p.y*9.)); c*=1.-.8*(1.-smoothstep(.0,.02,abs(fract(u)-.5)*-1.+.5)); diffuseColor.rgb=c; }`,
  },
  realwall: wall('plaster', 2.6, 1.5, 1.5, 'step(.12,dot(diffuseColor.rgb,vec3(.3,.59,.11)))*step(abs(n.y),.5)'),
  realrock2: wall('stone', 2.4, 1.1, 1.4, 'step(abs(n.y),.5)', 0, 0.55),
  // panes are dark and mirror the street; the painted blue goes away
  facade: {
    inside: true,
    uniforms: { uDet: tex('plaster') },
    fHead: 'uniform sampler2D uDet; ' + DET,
    color: `{ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.031,.033)*(.6+1.2*hh(vec2(bi+3.,fl+sd))),gGlass);
      float on=1.-win; gD=dtl(uDet,vF/2.6)*on; vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12)*(1.+gD.b*1.5); float soot=ln(vF*vec2(1.3,.2)+sd*31.)*ln(vF*vec2(.27,.11)+sd*7.); c=mix(c,c*vec3(.52,.48,.43),on*smoothstep(.16,.5,soot)*.85); diffuseColor.rgb=min(c,vec3(.5,.485,.45)); }`,
    normal:
      '{ vec3 N=normalize(gN),T=vec3(-N.z,0.,N.x); normal=normalize((viewMatrix*vec4(normalize(N+(T*gD.r+vec3(0.,1.,0.)*gD.g)*1.4),0.)).xyz); }',
  },
  leaf3: {
    rough: 'roughnessFactor=1.;',
    color:
      '{ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.9)*vec3(.55,.72,.38); }',
    emissive: 'totalEmissiveRadiance*=vec3(.8,.9,.4);',
  },
  far3: {
    color:
      '{ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.9)*vec3(.55,.72,.38); }',
    emissive: 'totalEmissiveRadiance*=vec3(.22,.26,.14);',
  },
  // shops by day: dark glass, goods on shelves behind it, the street mirrored on top
  realglass: {
    color: 'diffuseColor.rgb=vec3(.012);',
    emissive: `{ totalEmissiveRadiance*=.35; if(vR.y<.5){ float g0=gh(vR.x*5.); totalEmissiveRadiance+=mix(vec3(.02,.028,.032),vec3(.11,.19,.25),g0*g0)*(.55+.6*vU.y)*(1.-uNight); } if(vR.y>.5){ vec2 g=vU*vec2(17.,9.)+floor(vR.x*37.); vec2 i=floor(g),f=fract(g); float a=gh(i.x+i.y*7.3), b=gh(i.x*3.1+i.y); vec3 k=.5+.5*cos(6.28*(b+vec3(0.,.18,.36))); k=mix(vec3(dot(k,vec3(.33))),k,.4); float in1=step(.08,f.x)*step(f.x,.55+.4*a)*step(f.y,.35+.5*b)*step(.25,a)*step(vU.y,.72); totalEmissiveRadiance+=(k*.05*in1+vec3(.022,.02,.017))*(.45+.75*vU.y)*(1.-uNight); } vec3 cr=reflect(normalize(vFogW),(vec4(normal,0.)*viewMatrix).xyz); totalEmissiveRadiance+=mix(vec3(.10,.095,.085)*(.4+.6*smoothstep(-.3,.0,cr.y)),skyAt(cr),smoothstep(.12,.3,cr.y))*.09*(1.-uNight); }`,
  },
};

for (const h of [96, 125, 90, 52, 78, 82, 95, 35]) LOOK['far3' + h] = LOOK.far3;
// lamps are off by day; lanterns, beacons and fires of the other look are not shown
LOOK.lamp2 = {
  color: 'diffuseColor.rgb=mix(vec3(.42,.43,.42),diffuseColor.rgb*vec3(.95,1.25,1.6),smoothstep(0.,.25,uNight));',
};
LOOK.spill = { color: 'diffuseColor.a*=uNight;' };
LOOK.halo2 = { color: 'diffuseColor.a*=smoothstep(.1,.9,uNight)*.6;' };
for (const k of ['beam', 'beacon', 'bbeam', 'skylan', 'bfire']) LOOK[k] = { color: 'if(uNight>-1.) discard;' };
LOOK.leaf3.color =
  '{ float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.9)*vec3(.72,.92,.4); }';
// trunks along the boulevard are whitewashed up to the fork, worn and with dark knots; palms in the middle keep their bark
LOOK.wood3 = {
  fHead: DET.slice(DET.indexOf('float lh')),
  color: `{ vec3 p=cameraPosition+vFogW; float bx=abs(p.x-116.9+(p.z+300.)*.1155), on=(1.-smoothstep(6.4,6.6,bx))*step(2.75,bx); float n=ln(p.xz*3.+p.y*2.1)*.5+ln(vec2(p.x+p.z,p.y)*vec2(7.,2.3))*.5; float t=on*(1.-smoothstep(2.6,4.6,p.y+n*1.4)); float pm=1.-smoothstep(2.4,2.6,bx); float rg=.5+.5*sin(p.y*21.+n*7.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.185,.155)*(.55+.55*n+.22*rg),pm*.85); vec3 g=vec3(.47,.45,.41)*(.62+.6*n); g=mix(g,vec3(.13,.11,.09),smoothstep(.70,.80,ln(vec2(p.x+p.z,p.y)*vec2(3.1,2.2)+4.))*.7); diffuseColor.rgb=mix(diffuseColor.rgb,g,t*.85); }`,
};
export const materials = LOOK;

// light: a clear morning, the hour before sunset, a street-lit night
export const times = {
  day: {
    az: 104,
    el: 44,
    sun: '#ffe3bd',
    sunI: 5.8,
    hs: '#e2ddd0',
    hg: '#c9b596',
    hI: 2.9,
    top: '#5c86b4',
    mid: '#97b6cf',
    low: '#d6dcda',
    fog: '#c6d0d3',
    sf: '#e9e6da',
    sh: '#d8d4cc',
    fd: 0.0013,
    night: 0,
    exp: 0.79,
    stars: 0,
    ray: 0.07,
  },
  dusk: {
    az: 262,
    el: 9,
    sun: '#ffab66',
    sunI: 5.2,
    hs: '#b9c0d2',
    hg: '#b08f78',
    hI: 1.75,
    top: '#4a6fa6',
    mid: '#a9b4c4',
    low: '#ffc792',
    fog: '#c9b3a4',
    sf: '#ffc58e',
    sh: '#cfc6cb',
    fd: 0.0018,
    night: 0.3,
    exp: 0.84,
    stars: 0.3,
    ray: 0.35,
  },
  night: {
    az: 235,
    el: 40,
    sun: '#a9b8d8',
    sunI: 0.7,
    hs: '#8b93a6',
    hg: '#8a7860',
    hI: 3.1,
    top: '#0b111f',
    mid: '#1b2435',
    low: '#4a4238',
    fog: '#2a2c33',
    sf: '#4d463d',
    sh: '#a7a6ad',
    fd: 0.0022,
    night: 1,
    exp: 1.05,
    stars: 0.55,
    ray: 0,
  },
};
// a photographed sky (Poly Haven, kloofendal_48d_partly_cloudy_puresky), turned so that its sun stands where ours does by day
const AZ = (times.day.az * Math.PI) / 180,
  T0 = load('sky', false);
T0.wrapS = THREE.RepeatWrapping;
T0.generateMipmaps = false;
T0.minFilter = THREE.LinearFilter;
export const skyUniforms = {
  skyMap: { value: T0 },
  skyTurn: { value: 0.5951 - (Math.atan2(-Math.cos(AZ), Math.sin(AZ)) / (2 * Math.PI) + 0.5) },
};
export const sky = `varying vec3 d; uniform sampler2D skyMap; uniform float skyTurn; vec3 photoSky(vec3 v){ float e=asin(clamp(v.y,0.,1.))/1.5707963; float x=atan(v.z,v.x)/6.2831853+.5+skyTurn; vec3 c=textureLod(skyMap,vec2(x,max(e,.004)),0.).rgb; c=c*c*6.*2.; float l=dot(c,vec3(.3,.59,.11)); float cl=smoothstep(.02,.3,(c.b-c.r)/max(c.b,.01)); c=mix(c,c*vec3(.52,.86,1.12),cl); c=mix(c,vec3(.66,.8,.95),.92*exp(-e*e*70.)); c*=1.+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)*.02; return c; } uniform vec3 top,mid,low,sunC,sunDir; uniform float stars,uTime; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,sunDir),0.); vec3 g=mix(mix(low,mid,smoothstep(0.,.22,y)),top,smoothstep(.14,.75,y)); g+=sunC*(pow(s,6.)*.2+pow(s,60.)*.3)*step(stars,.5);
    vec3 p=photoSky(v); float cl=smoothstep(.55,.95,min(p.r,1.2)/max(p.b,.01)); vec3 e=mix(g,mix(g*1.12+sunC*.12,sunC*.9,pow(s,3.)*.6)*(stars>.5?.45:1.),cl*(stars>.5?.12:.6)); vec2 q=floor(v.xz/(y+.4)*220.); e+=step(.4,stars)*step(.9985,h(q))*smoothstep(.1,.5,y)*(1.-cl)*.35;
    e=mix(e,vec3(1.3),smoothstep(.99955,.99972,s)*step(.5,stars)); gl_FragColor=vec4(mix(p,e,clamp(stars*3.4,0.,1.)),1.); }`;
export const grade = `varying vec2 u; uniform sampler2D tDiffuse; uniform float t,n; uniform vec2 s;
  void main(){ vec3 c=texture2D(tDiffuse,u).rgb, b=(texture2D(tDiffuse,u+vec2(s.x,0.)).rgb+texture2D(tDiffuse,u-vec2(s.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,s.y)).rgb+texture2D(tDiffuse,u-vec2(0.,s.y)).rgb)*.25; c=max(c+clamp(c-b,-.12,.12)*.25,0.);
    float l=dot(c,vec3(.3,.59,.11)); c*=mix(vec3(1.03,1.,.95),vec3(1.055,1.005,.915),smoothstep(.05,.6,l)); vec2 q=u-.5; c*=1.-dot(q,q)*.22; c+=(fract(sin(dot(u+t,vec2(12.9,78.2)))*43758.5)-.5)*.014; gl_FragColor=vec4(max(c,0.),1.); }`;
