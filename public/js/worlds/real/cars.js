// Everyday cars of an Israeli street: hatchback, family car (also the taxi), small van. One smooth skin per type; seams, glass, lamps,
// yellow plates, tyres and spokes are drawn in car space by the shader, so a car stays one draw call. Faces +z, wheels on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, U } from '../../env.js';

// smooth curve through [z, v] points without overshoot
const curve = (P) => {
  const n = P.length,
    d = [],
    m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++)
    m.push(
      i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
    );
  return (z) => {
    if (z <= P[0][0]) return P[0][1];
    if (z >= P[n - 1][0]) return P[n - 1][1];
    let i = 0;
    while (z > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0],
      t = (z - P[i][0]) / h,
      a = 1 - t;
    return (
      P[i][1] * (1 + 2 * t) * a * a +
      m[i] * h * t * a * a +
      P[i + 1][1] * t * t * (3 - 2 * t) -
      m[i + 1] * h * t * t * a
    );
  };
};
// top: middle line from the rear bumper over the roof to the nose; belt: lower edge of the side glass; W: half width; axles; glass: side panes [z0, z1]; ws, bw: windscreen and rear window along z
export const CARS = {
  hatch: {
    L: 2.02,
    W: 0.87,
    wheel: 0.315,
    ax: [-1.24, 1.29],
    top: [
      [-2.02, 0.62],
      [-1.99, 0.86],
      [-1.93, 1.0],
      [-1.72, 1.24],
      [-1.5, 1.4],
      [-0.9, 1.475],
      [-0.2, 1.475],
      [0.25, 1.4],
      [0.7, 1.19],
      [1.1, 0.99],
      [1.5, 0.9],
      [1.8, 0.8],
      [1.95, 0.7],
      [2.02, 0.56],
    ],
    belt: [
      [-2, 0.98],
      [-1.2, 0.97],
      [1.1, 0.9],
    ],
    ws: [0.3, 1.04],
    bw: [-1.88, -1.52],
    glass: [
      [-1.5, -1.12],
      [-1.05, -0.2],
      [-0.1, 0.98],
    ],
    seams: [-1.08, -0.15, 0.92],
  },
  mpv: {
    L: 2.2,
    W: 0.9,
    wheel: 0.33,
    ax: [-1.36, 1.42],
    top: [
      [-2.2, 0.6],
      [-2.17, 0.92],
      [-2.1, 1.06],
      [-1.95, 1.33],
      [-1.78, 1.52],
      [-1.2, 1.605],
      [-0.2, 1.61],
      [0.3, 1.54],
      [0.85, 1.27],
      [1.32, 1.03],
      [1.7, 0.95],
      [1.98, 0.84],
      [2.13, 0.72],
      [2.2, 0.55],
    ],
    belt: [
      [-2.1, 1.03],
      [-1, 0.99],
      [1.3, 0.93],
    ],
    ws: [0.38, 1.24],
    bw: [-2.08, -1.8],
    glass: [
      [-1.78, -1.36],
      [-1.29, -0.32],
      [-0.22, 0.72],
      [0.8, 1.15],
    ],
    seams: [-1.3, -0.27, 0.84],
  },
  van: {
    L: 2.18,
    W: 0.9,
    wheel: 0.33,
    ax: [-1.34, 1.39],
    top: [
      [-2.18, 0.6],
      [-2.17, 1.0],
      [-2.13, 1.5],
      [-2.06, 1.74],
      [-1.8, 1.81],
      [-0.5, 1.82],
      [0.1, 1.78],
      [0.45, 1.62],
      [0.85, 1.33],
      [1.2, 1.1],
      [1.65, 1.0],
      [1.98, 0.88],
      [2.12, 0.74],
      [2.18, 0.56],
    ],
    belt: [
      [-2.1, 1.08],
      [1.2, 1.0],
    ],
    ws: [0.4, 1.12],
    bw: [-2.15, -2.03],
    glass: [[-0.1, 0.95]],
    seams: [-1.05, -0.14, 0.86],
    van: 1,
  },
};
const NZ = 44;
function skin(C, low) {
  const top = curve(C.top),
    belt = curve(C.belt),
    nz = low > 1 ? 10 : low > 0.5 ? 15 : low ? 22 : 34,
    NK = low > 1 ? 4 : low > 0.5 ? 6 : 8,
    L = C.L,
    W = C.W,
    p = [],
    q = [],
    ix = [],
    Z = [];
  // sections stand closer at both ends, where the skin turns
  for (let i = 0; i <= nz; i++) {
    const t = (i / nz) * 2 - 1;
    Z.push(L * Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5)));
  }
  const wide = (z) => {
      const e = Math.max(0, Math.abs(z) - (L - 0.55)) / 0.55;
      return W * (1 - 0.3 * Math.pow(e, 2.6));
    },
    low0 = (z) => 0.2 + 0.16 * Math.pow(Math.max(0, (Math.abs(z) - L + 0.4) / 0.4), 2);
  for (const z of Z) {
    const w = wide(z),
      T = top(z),
      f = low0(z),
      b = Math.min(belt(z), T - 0.035),
      s = [
        [0, f, -1],
        [w * 0.86, f, -1],
        [w * 0.965, f + 0.07, -1],
        [w * 0.99, f + 0.17, -1],
        [w, (f + b) * 0.5, -1],
        [w * 0.995, b - 0.16, -1],
        [w * 0.975, b - 0.05, -1],
      ];
    const X0 = w * 0.955,
      H = T - b,
      tap = Math.min(0.3, H * 0.46);
    for (let k = 0; k <= NK; k++) {
      const a = k / NK,
        y =
          H < 0.2
            ? Math.sin((a * Math.PI) / 2)
            : Math.min(1, Math.pow(Math.sin((Math.min(1, a * 1.12) * Math.PI) / 2), 0.8)),
        x = Math.pow(Math.max(0, Math.cos((a * Math.PI) / 2)), H < 0.2 ? 0.8 : 0.42) * (1 - tap * y);
      s.push([X0 * x, b + H * y, a]);
    }
    for (const [x, y, a] of s) {
      p.push(x, y, z);
      q.push(a, H);
    }
    for (const [x, y, a] of s.slice(0, -1).reverse()) {
      p.push(-x, y, z);
      q.push(a, H);
    }
  }
  const n = p.length / 3 / Z.length;
  for (let i = 0; i < nz; i++)
    for (let k = 0; k < n - 1; k++) {
      const a = i * n + k,
        b = a + 1,
        c = a + n,
        d = c + 1;
      ix.push(a, b, c, b, d, c);
    }
  for (const i of [0, nz]) {
    const b = p.length / 3;
    let y = 0;
    for (let k = 0; k < n; k++) y += p[(i * n + k) * 3 + 1] / n;
    p.push(0, y, Z[i]);
    q.push(-1, 0);
    for (let k = 0; k < n; k++) {
      const a = i * n + k,
        c = i * n + ((k + 1) % n);
      i ? ix.push(a, c, b) : ix.push(c, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2));
  return tag(g.toNonIndexed(), 0);
}
const tag = (g, k) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count;
  if (!g.attributes.q) g.setAttribute('q', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.deleteAttribute('uv');
  g.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(n).fill(k), 1));
  return g;
};
export function carGeo(kind, low, taxi) {
  const C = CARS[kind],
    r = C.wheel,
    P = [skin(C, low)],
    seg = low > 1 ? 7 : low > 0.5 ? 10 : low ? 14 : 20;
  // part 1 wheel, 2 dark underbody, 3 painted extras, 4 taxi lamp
  for (const z of C.ax)
    for (const s of [-1, 1]) {
      const pr =
        low > 1
          ? [
              [0, 0.02],
              [r - 0.02, 0.05],
              [r, -0.15],
            ].map(([a, b]) => new THREE.Vector2(a, b))
          : [
              [0.02, 0.0],
              [0.19, 0.0],
              [0.215, 0.035],
              [0.235, 0.06],
              [r - 0.02, 0.055],
              [r, 0.025],
              [r, -0.15],
            ].map(([a, b]) => new THREE.Vector2(a, b));
      P.push(
        tag(
          new THREE.LatheGeometry(pr, seg)
            .rotateZ(-Math.PI / 2)
            .scale(s, 1, 1)
            .translate(s * (C.W - 0.075), r, z),
          1,
        ),
      );
      const g = P.at(-1);
      if (s > 0) {
        const a = g.attributes;
        for (const k of Object.keys(a)) {
          const A = a[k],
            m = A.itemSize;
          for (let i = 0; i < A.count; i += 3)
            for (let j = 0; j < m; j++) {
              const t = A.array[i * m + j];
              A.array[i * m + j] = A.array[(i + 2) * m + j];
              A.array[(i + 2) * m + j] = t;
            }
        }
      }
    }
  P.push(tag(new THREE.BoxGeometry(C.W * 1.5, 0.5, C.L * 2 - 0.5).translate(0, 0.52, 0), 2));
  const by = curve(C.belt)(C.seams[2]);
  if (low < 2)
    for (const s of [-1, 1])
      P.push(
        tag(
          new THREE.SphereGeometry(1, low ? 6 : 10, low ? 4 : 7)
            .scale(0.105, 0.075, 0.07)
            .translate(s * (C.W + 0.045), by + 0.05, C.seams[2] - 0.06),
          3,
        ),
        tag(new THREE.BoxGeometry(0.1, 0.03, 0.05).translate(s * (C.W + 0.01), by + 0.03, C.seams[2] - 0.05), 2),
      );
  if (taxi)
    P.push(
      tag(
        new THREE.CylinderGeometry(0.27, 0.27, 0.13, low > 1 ? 8 : 28)
          .rotateX(Math.PI / 2)
          .scale(1, 0.72, 1)
          .translate(0, curve(C.top)(-0.35) - 0.005, -0.35),
        4,
      ),
    );
  const g = mergeGeometries(P);
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return g;
}
const f = (v) => (v < 0 ? '(' + v.toFixed(3) + ')' : v.toFixed(3));
export function carMat(kind) {
  const C = CARS[kind],
    r = C.wheel,
    L = C.L,
    rnd = `float bx(vec2 p,vec2 c,vec2 h,float r){ vec2 d=abs(p-c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }`;
  // side panes: between belt and roof edge; a = 0 at the belt, 1 on the middle line
  const side = C.glass.map(([a, b]) => `gs=max(gs,smoothstep(.0,.012,min(vC.z-${f(a)},${f(b)}-vC.z)));`).join(' '),
    seam = C.seams.map((z) => `sm=min(sm,abs(vC.z-${f(z)}));`).join(' ');
  return std(
    { vertexColors: true, roughness: 0.3, metalness: 0, envMapIntensity: 1 },
    {
      key: 'car4' + kind,
      vHead:
        'attribute vec2 q; attribute float part; varying vec3 vC; varying vec2 vQ; varying float vPt; varying vec3 vCn;',
      vPos: 'vC=position; vQ=q; vPt=part; vCn=normal;',
      fHead:
        'varying vec3 vC; varying vec2 vQ; varying float vPt; varying vec3 vCn; float gG=0., gR=.3, gE=0.; vec3 gL=vec3(0.); ' +
        rnd,
      color: `{ vec3 c=diffuseColor.rgb*.74; float ax=abs(vC.x), wz=min(length(vec2(vC.z-${f(C.ax[0])},vC.y-${f(r)})),length(vec2(vC.z-${f(C.ax[1])},vC.y-${f(r)})));
      if(vPt<.5){ if(wz<${f(r + 0.045)}&&ax>.5) discard; vec3 N=normalize(vCn); float px=max(fwidth(vC.z),fwidth(vC.y));
        float plastic=0.; plastic=max(plastic,step(vC.y,.29)); plastic=max(plastic,(1.-smoothstep(${f(r + 0.062)},${f(r + 0.066)},wz))*step(.5,ax)*${C.van ? '1.' : '.0'});
        float sm=1.; ${seam} float sl=(1.-smoothstep(.004,.004+px,sm))*step(.34,vC.y)*step(vQ.x,.62)*step(.5,ax)*step(abs(N.z),.6)*step(${f(r + 0.05)},wz); ${C.van ? 'sl=max(sl,(1.-smoothstep(.004,.004+px,abs(vC.y-1.06)))*step(vC.z,-.14)*step(-1.9,vC.z)*step(.6,ax)*.5);' : ''}
        // bonnet, boot and bumper joints
        sl=max(sl,(1.-smoothstep(.004,.004+px,abs(ax-${f(C.W * 0.8)}+.05*smoothstep(${f(C.ws[1])},${f(L)},vC.z))))*step(${f(C.ws[1])},vC.z)*step(vC.z,${f(L - 0.14)})*step(.1,vQ.x));
        sl=max(sl,(1.-smoothstep(.004,.004+px,abs(vC.y-.56)))*step(${f(L - 0.5)},abs(vC.z))*step(${f(r + 0.1)},wz)); sl=max(sl,(1.-smoothstep(.004,.004+px,abs(ax-${f(C.W * 0.74)})))*step(vC.z,${f(-L + 0.5)})*step(.56,vC.y)*step(N.z,-.3)); ${C.van ? `sl=max(sl,(1.-smoothstep(.004,.004+px,ax))*step(vC.z,${f(-L + 0.3)})*step(.56,vC.y)*step(N.z,-.3));` : ''}
        c*=1.-.82*sl; c=mix(c,vec3(.018),plastic); gR=mix(.3,.75,plastic);
        // glass
        float gs=0.; ${side} gs*=smoothstep(.03,.045,vQ.x)*(1.-smoothstep(.50,.515,vQ.x))*step(.1,vQ.y);
        float fw=smoothstep(0.,.01,vC.z-${f(C.ws[0])})*smoothstep(0.,.01,${f(C.ws[1])}-vC.z)*smoothstep(.57,.585,vQ.x), bw=smoothstep(0.,.008,vC.z-(${f(C.bw[0])}))*smoothstep(0.,.008,${f(C.bw[1])}-vC.z)*smoothstep(${C.van ? '.4,.42' : '.5,.515'},vQ.x)*step(N.z,-.12); ${C.van ? 'bw=step(N.z,-.5)*(1.-smoothstep(0.,.01,bx(vec2(ax,vC.y),vec2(.34,1.36),vec2(.29,.2),.06)));' : ''}
        gG=max(gs,max(fw,bw)); c=mix(c,vec3(.012,.014,.015),gG); float rim=max(max(smoothstep(.0,.03,vQ.x)*(1.-smoothstep(.53,.55,vQ.x)),0.),0.)*step(.1,vQ.y)*step(${f(C.glass[0][0] - 0.03)},vC.z)*step(vC.z,${f(C.glass.at(-1)[1] + 0.03)}); c=mix(c,vec3(.015),rim*(1.-gG)); gR=mix(gR,.05,gG);
        if(gG>.5&&vQ.x>.5){ c=mix(c,vec3(.05,.05,.055),step(vC.y,1.18)*.6); }
        // handles, lamps, grille, plates
        for(int i=0;i<2;i++){ float hz=i==0?${f(C.seams[0] + 0.16)}:${f(C.seams[1] + 0.16)}; float d=bx(vec2(vC.z,vC.y),vec2(hz,.86),vec2(.085,.016),.014); if(ax>.6){ c*=1.-.45*(1.-smoothstep(0.,.02,d)); c=mix(c,diffuseColor.rgb*1.08,1.-smoothstep(-.004,.004,d)); } }
        if(vC.z>${f(L - 0.62)}){ float hl=bx(vec2(ax,vC.y),vec2(${f(C.W * 0.74)},${C.van ? '.80' : '.74'}),vec2(.2,.075),.05); float h=1.-smoothstep(0.,.008,hl); c=mix(c,vec3(.55,.57,.6)*(.35+.9*smoothstep(.09,.0,abs(length(vec2(ax-${f(C.W * 0.72)},vC.y-${C.van ? '.80' : '.74'}))-.045))),h*step(.2,N.z+abs(N.x)*.6)); gR=mix(gR,.08,h); gL+=vec3(1.,.9,.7)*h;
          float gr=1.-smoothstep(0.,.006,bx(vec2(ax,vC.y),vec2(0.,.4),vec2(.42,.075),.03)); gr=max(gr,1.-smoothstep(0.,.006,bx(vec2(ax,vC.y),vec2(0.,.69),vec2(.36,.028),.02))); if(N.z>.3) c=mix(c,vec3(.012),gr*(.7+.3*step(.5,fract(vC.y*32.)))); }
        if(vC.z<${f(-L + 0.5)}){ float t=${C.van ? `bx(vec2(ax,vC.y),vec2(${f(C.W - 0.06)},.93),vec2(.085,.2),.03)` : `bx(vec2(ax,vC.y),vec2(${f(C.W * 0.8)},.86),vec2(.2,.075),.04)`}; float h=1.-smoothstep(0.,.008,t); c=mix(c,mix(vec3(.36,.012,.016),vec3(.5,.42,.4),step(.0,sin(ax*31.)*step(vC.y,.85)-.6)),h); gR=mix(gR,.1,h); gL+=vec3(1.,.05,.04)*h; float rf=1.-smoothstep(0.,.006,bx(vec2(ax,vC.y),vec2(${f(C.W * 0.72)},.42),vec2(.1,.02),.01)); if(N.z<-.3) c=mix(c,vec3(.4,.02,.02),rf); }
        { float fr=step(0.,vC.z); vec2 u=vec2(vC.x*(fr>.5?1.:-1.),vC.y-(fr>.5?.5:${C.van ? '.72' : '.68'})); float pd=bx(u,vec2(0.),vec2(.26,.057),.01); if(abs(N.z)>.3&&pd<.006){ vec3 y=vec3(.86,.55,.02); y=mix(y,vec3(.02,.06,.35),step(u.x,-.222)); float d=step(abs(u.y),.034)*step(-.19,u.x)*step(u.x,.23)*step(.3,fract(u.x*19.))*step(.35,fract(sin(floor(u.x*19.)*7.1+floor((u.y+.034)*58.)*3.7)*91.7)); y=mix(y,vec3(.02),d); c=pd<0.?y:vec3(.03); gR=.5; } }
        c*=1.-.35*smoothstep(.62,.25,vC.y)*(1.-plastic); c=mix(c,vec3(.33,.29,.22),.13*smoothstep(.75,.3,vC.y)); }
      else if(vPt<1.5){ vec2 d=vec2(vC.z-(vC.z<0.?${f(C.ax[0])}:${f(C.ax[1])}),vC.y-${f(r)}); float R=length(d)/${f(r)}, a=atan(d.y,d.x)*.7957747; float sp=smoothstep(.5,.36+.1*R,abs(fract(a)-.5)*1.25); c=R>.70?vec3(.016)*(1.+.5*step(.94,R)*step(.5,fract(a*18.))):mix(vec3(.012),vec3(.17,.175,.185),max(max(sp*step(.16,R),step(R,.2)),smoothstep(.62,.66,R))); gR=R>.7?.9:.35; }
      else if(vPt<2.5){ c=vec3(.01); gR=.9; } else if(vPt>3.5){ c=vec3(.95,.62,.02)*(1.-.9*step(abs(vC.x),.15)*step(abs(vC.y-${f(curve(C.top)(-0.35) + 0.085)}),.022)*step(.35,fract(vC.x*24.))*step(.2,abs(vCn.z))); gR=.4; }
      diffuseColor.rgb=c; }`,
      rough: 'roughnessFactor=gR;',
      emissive:
        'vec3 cv=normalize(vFogW), cn=(vec4(normal,0.)*viewMatrix).xyz, cr=reflect(cv,cn); float cf=(vPt<.5?(gG>.5?.06:.035):0.)+(vPt<.5?.5:.0)*pow(1.-abs(dot(cv,cn)),4.5); float cl=vPt<.5?step(gR,.4):0.; float hz=smoothstep(-.1,.12,cr.y); totalEmissiveRadiance+=(mix(vec3(.10,.095,.085),skyAt(cr),hz)*cf+uSunC*pow(max(dot(cr,uSunDir),0.),220.)*1.6*(1.-uNight)*cityLight(cn).x)*cl*cityLight(cn).y+gL*uNight*1.6;',
    },
  );
}

// what traffic.js asks a look for: shapes in three levels of detail (0 far, .2 near, 1 beside the player), one material per shape, lamplight on the road, no smoke
const KINDS = [
    ['hatch', 0],
    ['mpv', 0],
    ['van', 0],
    ['mpv', 1],
  ],
  WHITE = '#f1f0ec',
  COLS = [
    WHITE,
    WHITE,
    '#eceae6',
    WHITE,
    '#c4c7ca',
    '#b2b5b9',
    '#8d9196',
    '#6d7278',
    '#2a2c30',
    '#1c1d20',
    '#7d2127',
    '#2c3f5c',
    '#d8d5cc',
  ],
  MAT = {};
export const COACH = KINDS.map(([k, t]) => ({
  geo: (q) => carGeo(k, q < 0.1 ? 2 : q < 0.5 ? 0.6 : q < 0.9 ? 0.4 : 0, t),
  cols: k === 'van' || t ? [WHITE] : COLS,
  mat: () => (MAT[k] ||= carMat(k)),
}));
export const plain = (k) => COACH[k].geo(0),
  coachMat = () => (MAT.any ||= std({ vertexColors: true }));
export const pick = (r) => {
  const v = r(),
    k = v < 0.56 ? 0 : v < 0.78 ? 1 : v < 0.93 ? 2 : 3;
  return [k, k > 1 ? WHITE : COLS[(r() * COLS.length) | 0]];
};
export const pool = () => [
  new THREE.PlaneGeometry(4.4, 11)
    .rotateX(-Math.PI / 2)
    .rotateY(Math.PI)
    .translate(0, 0.06, 7.4),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uNight: U.uNight },
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    vertexShader:
      'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:
      'varying vec2 u; uniform float uNight; void main(){ if(uNight<.05) discard; float v=1.-u.y, a=0.; for(int i=0;i<2;i++){ float x=(u.x-.5-(float(i)-.5)*.24)/(.09+v*.3); a+=exp(-x*x*2.2); } a*=smoothstep(0.,.12,v)*max(0.,1.-v)*max(0.,1.-v); gl_FragColor=vec4(vec3(1.,.94,.82)*a*.6*uNight,1.); }',
  }),
];
export const smoke = () => {
  const g = new THREE.PlaneGeometry(0.01, 0.01),
    m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  return [g, m];
};
