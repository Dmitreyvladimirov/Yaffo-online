// The Red Line car as photographs show it: white shell, one arched windscreen, silver band, thin red line. Same size, doors and panes as
// the night tram. aO = 1: the panes of the nearest tram are open, so the inside is seen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loft, SHINE } from '../../shape.js';

const paint = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  const k = new THREE.Color(c),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
const spline = (R, n) => {
  const o = [],
    at = (k, c) => R[Math.max(0, Math.min(R.length - 1, k))][c];
  for (let i = 0; i + 1 < R.length; i++)
    for (let k = 0; k < n; k++) {
      const u = k / n;
      o.push(
        R[i].map((_, c) => {
          const a = at(i - 1, c),
            b = at(i, c),
            d = at(i + 1, c),
            e = at(i + 2, c);
          return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3);
        }),
      );
    }
  o.push(R.at(-1));
  return o;
};
// One 6.2 m car, faces +z. The shape follows photographs of the Red Line cars: an egg-shaped nose with one arched windscreen.
// Pure white marks the shell; SKIN paints glass, doors, the silver band and the red line on it.
export function hull(cab) {
  const box = (x, y, z, a, b, c, col) => paint(new THREE.BoxGeometry(a, b, c).translate(x, y, z), col);
  const nose = spline(
      [
        [1.0, 1.325, 3.36, 0.28],
        [1.45, 1.325, 3.36, 0.28],
        [1.9, 1.31, 3.31, 0.28],
        [2.25, 1.28, 3.18, 0.28],
        [2.5, 1.24, 2.98, 0.29],
        [2.7, 1.19, 2.68, 0.3],
        [2.86, 1.13, 2.3, 0.31],
        [3.0, 1.05, 1.88, 0.33],
        [3.12, 0.95, 1.48, 0.36],
        [3.21, 0.81, 1.18, 0.41],
        [3.27, 0.62, 0.98, 0.48],
        [3.3, 0.38, 0.84, 0.56],
      ],
      4,
    ),
    R = cab
      ? [[-3.05, 1.325, 3.36, 0.28], ...nose]
      : [
          [-3.05, 1.325, 3.36, 0.28],
          [3.05, 1.325, 3.36, 0.28],
        ];
  const P = [
    loft(
      R,
      ([, w, t, f]) => {
        const h = t - f;
        return [
          [0, f],
          [w * 0.78, f],
          [w * 0.93, f + h * 0.03],
          [w * 0.985, f + h * 0.09],
          [w, f + h * 0.2],
          [w, f + h * 0.5],
          [w * 0.995, f + h * 0.72],
          [w * 0.96, f + h * 0.84],
          [w * 0.87, f + h * 0.925],
          [w * 0.68, f + h * 0.975],
          [w * 0.4, f + h * 0.995],
          [0, t],
        ];
      },
      '#ffffff',
    ),
  ];
  if (cab) {
    P.push(box(0.35, 1.72, 3.0, 0.025, 0.75, 0.03, '#23262a').rotateZ(0));
    for (const s of [-1, 1])
      P.push(
        paint(
          new THREE.CylinderGeometry(0.16, 0.16, 0.1, 16)
            .rotateX(Math.PI / 2)
            .scale(1.7, 0.45, 1)
            .translate(s * 0.8, 1.3, 2.98),
          '#1b1d21',
        ),
      );
  }
  P.push(
    box(0, 3.42, -0.6, 1.9, 0.2, 3.4, '#c9cbcc'),
    box(0, 3.5, -0.6, 1.3, 0.16, 2.2, '#aeb1b3'),
    box(0, 1.8, -3.25, 2.35, 2.9, 0.52, '#33363a'),
    box(0, 0.2, 0, 2.1, 0.3, 4.4, '#1c1b1e'),
  );
  return mergeGeometries(P);
}
export const SKIN = (cab) => ({
  ...SHINE,
  key: 'rtram' + (cab ? 1 : 0),
  vHead: 'attribute float aO; varying vec3 vP; varying float vO;',
  vMain: 'vP=position; vO=aO;',
  fHead: `varying vec3 vP; varying float vO; float tG; float rbox(vec2 p,vec2 c,vec2 h,float r){ vec2 d=abs(p-c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; } float cut(float d){ float w=max(fwidth(d),1e-4); return 1.-smoothstep(-w,w,d); }`,
  color: `{ tG=0.; if(min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))>.99){ vec3 p=vP; float ax=abs(p.x); vec2 q=p.zy; vec3 c=vec3(.76,.77,.77); float side=smoothstep(1.2,1.24,ax); float g=0.,fr=0.;
    float dc=${cab ? '-.7' : '0.'}; float door=cut(rbox(q,vec2(dc,1.6),vec2(.74,1.2),.08))*side; float dg=cut(min(rbox(q,vec2(dc-.36,1.6),vec2(.31,1.09),.1),rbox(q,vec2(dc+.36,1.6),vec2(.31,1.09),.1)))*side; c=mix(c,vec3(.5,.52,.54),door); g=max(g,dg);
    ${cab ? 'float w1=min(rbox(q,vec2(.72,1.97),vec2(.55,.8),.12),rbox(q,vec2(-2.28,1.97),vec2(.72,.8),.12));' : 'float w1=min(rbox(q,vec2(1.85,1.97),vec2(.98,.8),.12),rbox(q,vec2(-1.85,1.97),vec2(.98,.8),.12));'} g=max(g,cut(w1)*side);
    ${
      cab
        ? `float z0=1.5+.35*smoothstep(1.7,1.42,p.y)+.28*smoothstep(2.3,3.,p.y); float ws=cut(max(max(1.42-p.y,p.y-(3.04-.5*pow(ax/1.28,3.))),z0-p.z)); g=max(g,ws); float nz=smoothstep(1.28,1.34,p.z);
    c=mix(c,vec3(.4,.42,.45),nz*cut(max(1.19-p.y,p.y-1.42))); c=mix(c,vec3(.72,.05,.09),smoothstep(.9,1.6,p.z)*cut(abs(p.y-1.16)-.03)); c*=1.-.45*nz*cut(abs(p.y-.74+.05*ax)-.006);
    g=max(g,nz*cut(max(max(1.235-p.y,p.y-1.385),max(.7+(1.385-p.y)*.5-ax,(p.y-1.235)*.6+1.55-p.z)))); vec2 lg=vec2(p.x,p.y-1.305); float dm=abs(lg.x)*.62+abs(lg.y); c=mix(c,vec3(.12,.42,.72),step(2.6,p.z)*cut(dm-.075)*(1.-cut(dm-.028)));`
        : ''
    }
    c*=1.-.35*cut(abs(p.y-.62)-.006)*side*(1.-door); c=mix(c,vec3(.03,.036,.045),g); if(vO>.5&&g>.5&&side>.5) discard; tG=g; diffuseColor.rgb=c*mix(.66,1.,g); } }`,
  rough: 'roughnessFactor=mix(roughnessFactor,.05,tG);',
  emissive:
    SHINE.emissive +
    ` totalEmissiveRadiance+=tG*vec3(.95,.93,.85)*uNight*uNight*${cab ? 'mix(.42,.05,step(1.5,vP.z))' : '.42'};${cab ? ' totalEmissiveRadiance+=vec3(1.,.5,.08)*tG*step(2.,vP.z)*step(abs(vP.x),.52)*step(2.68,vP.y)*step(vP.y,2.8)*step(.35,fract(vP.x*16.))*(.35+uNight*.5);' : ''}`,
});
