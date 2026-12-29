// The Red Line as a night tram, on the real surveyed tracks. They stop at the real stations and can be ridden.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch, canvasTex } from './env.js';
import { plate } from './landmarks.js';
import { loft, SHINE } from './shape.js';
import { inst, INSIDE } from './city.js';
import { skin } from './skin.js';
import { Saloon, N, GAP } from './saloon.js';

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
// One 6.2 m car of the night tram, faces +z. Size, doors and windows sit where the real Red Line cars have them, so stops, platforms and the
// inside still fit; the coachwork is ours: navy enamel, brass, arched windows, a lantern roof. It runs on wheels, on the rails.
// Pure white marks the shell; SKIN paints glass, doors, filigree and the red line on it. '#ffd98c' glows.
const BR = '#b07a30',
  NAVY = '#16264a',
  GLOW = '#ffd98c';
export function hull(cab) {
  const box = (x, y, z, a, b, c, col) => paint(new THREE.BoxGeometry(a, b, c).translate(x, y, z), col),
    rod = (p, r, col = BR, n = 16) =>
      paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, 6), col);
  const bow = spline(
      [
        [1.9, 1.325],
        [2.3, 1.3],
        [2.62, 1.18],
        [2.9, 0.96],
        [3.1, 0.66],
        [3.19, 0.36],
        [3.21, 0.12],
      ],
      4,
    ),
    sec = (w, t, f) => [
      [0, f],
      [w * 0.82, f],
      [w * 0.95, f + 0.06],
      [w, f + 0.2],
      [w, f + 1.4],
      [w, t - 0.32],
      [w * 0.985, t - 0.16],
      [w * 0.9, t - 0.05],
      [w * 0.7, t],
      [0, t + 0.03],
    ];
  const R = cab
      ? [[-3.05, 1.325], ...bow]
      : [
          [-3.05, 1.325],
          [3.05, 1.325],
        ],
    P = [loft(R, ([, w]) => sec(w, 3.02, 0.32), '#ffffff')];
  // lantern roof with its own row of small lights
  const z1 = cab ? 2.2 : 2.95;
  P.push(
    loft(
      [
        [-2.95, 0.74],
        [z1 - 0.25, 0.74],
        [z1, 0.5],
      ],
      ([, w]) => [
        [0, 3.0],
        [w, 3.0],
        [w, 3.3],
        [w * 1.12, 3.32],
        [w * 1.08, 3.38],
        [w * 0.7, 3.47],
        [0, 3.5],
      ],
      NAVY,
    ),
  );
  for (let z = -2.6; z < z1 - 0.4; z += 0.52)
    for (const s of [-1, 1])
      P.push(box(s * 0.745, 3.17, z, 0.03, 0.15, 0.34, GLOW), box(s * 0.75, 3.17, z + 0.26, 0.05, 0.24, 0.05, BR));
  // brass: cornice, waist rail, skirt, pilasters with small lamps beside the doors
  const line = (y, k, r) => {
    for (const s of [-1, 1])
      P.push(
        rod(
          [
            [s * (1.33 + k), y, -3.03],
            [s * (1.33 + k), y, 0],
            [s * (1.33 + k), y, 1.85],
            ...(cab
              ? bow
                  .filter((_, i) => i % 4 === 0)
                  .slice(1)
                  .map((q) => [s * (q[1] + k), y, q[0] + k])
              : [[s * (1.33 + k), y, 3.03]]),
          ],
          r,
          BR,
          cab ? 34 : 6,
        ),
      );
  };
  line(2.74, 0.015, 0.03);
  line(1.1, 0.01, 0.022);
  line(0.5, 0.0, 0.035);
  const dz = cab ? -0.7 : 0;
  for (const s of [-1, 1]) {
    for (const q of [-0.86, 0.86]) {
      P.push(box(s * 1.34, 1.72, dz + q, 0.05, 2.0, 0.07, BR));
      P.push(
        paint(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 1.3, 1).translate(s * 1.44, 2.3, dz + q), GLOW),
        paint(new THREE.ConeGeometry(0.075, 0.09, 8).translate(s * 1.44, 2.43, dz + q), BR),
      );
    }
    // spoked wheels in brass frames, on the rail (gauge 1.435 m)
    for (const q of [-1.9, 1.9]) {
      P.push(box(s * 0.82, 0.3, q, 0.1, 0.12, 1.7, BR));
      for (const w of [-0.5, 0.5]) {
        P.push(
          paint(
            new THREE.TorusGeometry(0.27, 0.04, 8, 24).rotateY(Math.PI / 2).translate(s * 0.74, 0.31, q + w),
            '#8a8f98',
          ),
          paint(
            new THREE.CylinderGeometry(0.07, 0.07, 0.16, 12).rotateZ(Math.PI / 2).translate(s * 0.78, 0.31, q + w),
            BR,
          ),
        );
        for (let i = 0; i < 4; i++)
          P.push(
            paint(
              new THREE.BoxGeometry(0.035, 0.5, 0.035).rotateX((i * Math.PI) / 4).translate(s * 0.74, 0.31, q + w),
              BR,
            ),
          );
      }
    }
  }
  if (cab) {
    // head lamp, crest with a clock, a bell and a bracket lantern over the front
    P.push(
      paint(new THREE.CylinderGeometry(0.2, 0.24, 0.16, 20).rotateX(Math.PI / 2).translate(0, 0.82, 3.22), BR),
      paint(new THREE.SphereGeometry(0.17, 16, 10).scale(1, 1, 0.45).translate(0, 0.82, 3.3), GLOW),
      paint(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 26).rotateX(Math.PI / 2).translate(0, 3.32, 2.72), BR),
      paint(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 26).rotateX(Math.PI / 2).translate(0, 3.32, 2.785), GLOW),
      box(0, 3.38, 2.81, 0.02, 0.14, 0.01, '#1a120a'),
      box(0.045, 3.32, 2.81, 0.1, 0.02, 0.01, '#1a120a'),
      paint(new THREE.ConeGeometry(0.05, 0.22, 8).translate(0, 3.7, 2.72), BR),
    );
    for (const s of [-1, 1])
      P.push(
        rod(
          Array.from({ length: 18 }, (_, i) => {
            const a = i * 0.34,
              r = 0.26 * (1 - i / 22);
            return [s * (0.55 - Math.cos(a) * r), 3.12 + Math.sin(a) * r * 0.8 + 0.06, 2.72];
          }),
          0.022,
          BR,
          30,
        ),
        rod(
          [
            [s * 0.95, 2.86, 2.75],
            [s * 1.1, 2.98, 2.98],
            [s * 1.08, 2.86, 3.12],
          ],
          0.016,
        ),
        paint(new THREE.SphereGeometry(0.075, 10, 8).scale(1, 1.35, 1).translate(s * 1.08, 2.72, 3.12), GLOW),
        paint(new THREE.ConeGeometry(0.085, 0.1, 8).translate(s * 1.08, 2.86, 3.12), BR),
      );
  } else
    P.push(
      rod(
        [
          [0, 3.48, -0.9],
          [0, 4.4, -0.35],
          [0, 5.55, 0.3],
        ],
        0.03,
        BR,
        8,
      ),
      rod(
        [
          [0, 3.48, 0.2],
          [0, 4.0, -0.2],
          [0, 4.45, -0.32],
        ],
        0.022,
        BR,
        8,
      ),
      paint(new THREE.TorusGeometry(0.1, 0.025, 6, 16).rotateY(Math.PI / 2).translate(0, 5.58, 0.32), BR),
      paint(new THREE.IcosahedronGeometry(0.075, 1).translate(0, 5.6, 0.32), GLOW),
      box(0, 3.55, -0.4, 0.5, 0.1, 1.2, BR),
    ); // the pole touches the real overhead line
  P.push(box(0, 1.7, -3.2, 2.3, 2.7, 0.42, '#4a141c'), box(0, 0.27, 0, 2.2, 0.1, 5.4, '#2a1a12'));
  return mergeGeometries(P);
}
export const SKIN = (cab) => ({
  ...SHINE,
  key: 'ntram' + (cab ? 1 : 0),
  uniforms: INSIDE,
  vHead: 'attribute float aO; varying vec3 vP; varying float vO;',
  vMain: 'vP=position; vO=aO;',
  fHead: `varying vec3 vP; varying float vO; uniform sampler2D uCast; uniform vec2 uCastN; float tG, tW, tP; float cut(float d){ float w=max(fwidth(d),1e-4); return 1.-smoothstep(-w,w,d); } float arch(vec2 q,float c,float h,float a,float b){ vec2 p=vec2(abs(q.x-c),q.y); return p.y>b-h?length(vec2(p.x,p.y-b+h))-h:max(p.x-h,a-p.y); }
    float curl(vec2 p){ float r=length(p), a=atan(p.y,p.x); return abs(fract(r*9.-a/6.2832)-.5)/9.+step(.2,r); }`,
  color: `{ tG=0.; tW=1.; tP=0.; vec3 dc0=diffuseColor.rgb; if(min(dc0.r,min(dc0.g,dc0.b))>.99){ vec3 p=vP; float ax=abs(p.x); vec2 q=p.zy; vec3 br=vec3(.434,.195,.03); vec3 c=mix(vec3(.012,.028,.085),vec3(.16,.012,.03),1.-smoothstep(1.095,1.105,p.y)); float side=smoothstep(1.24,1.28,ax)*(1.-step(${cab ? '1.75' : '9.'},p.z)); float w=9.;
    ${cab ? 'w=min(arch(q,-2.62,.29,1.24,2.52),arch(q,-1.95,.29,1.24,2.52)); w=min(w,arch(q,.72,.44,1.24,2.56));' : 'w=min(arch(q,-2.36,.4,1.24,2.54),arch(q,-1.42,.4,1.24,2.54)); w=min(w,min(arch(q,2.36,.4,1.24,2.54),arch(q,1.42,.4,1.24,2.54)));'}
    float dz=${cab ? '-.7' : '0.'}; float door=cut(max(abs(q.x-dz)-.74,max(.4-q.y,q.y-2.7))); float dw=min(arch(q,dz-.36,.27,.95,2.52),arch(q,dz+.36,.27,.95,2.52)); w=min(w,dw); w=mix(9.,w,side);
    ${cab ? 'float an=atan(p.x,p.z-1.75); if(p.z>1.9){ vec2 f=vec2(an,p.y); w=min(arch(f,0.,.23,1.24,2.5),min(arch(f,-.58,.23,1.24,2.5),arch(f,.58,.23,1.24,2.5))); }' : ''}
    c=mix(c,vec3(.02,.07,.06),door*side); c=mix(c,br,side*cut(abs(abs(q.x-dz)-.74)-.018)*step(q.y,2.7)); c=mix(c,br,side*cut(abs(q.x-dz)-.012)*step(q.y,2.7));
    // filigree on the lower panel and between the windows, the red line itself under the cornice
    vec2 t=vec2(fract((p.z+(p.z>1.9?p.x*1.6:0.))/.62)-.5,(p.y-.8)/.62); t.x=abs(t.x)-.24; float cu=curl(t*vec2(1.,1.)); c=mix(c,br,cut(cu-.012)*step(.55,p.y)*step(p.y,1.06)*(1.-door*side)); c=mix(c,vec3(.55,.012,.03),cut(abs(p.y-2.64)-.03));
    float rim=cut(abs(w-.02)-.02), g=cut(w); float mul=${cab ? 'p.z>1.9?1.:' : ''}cut(.012-abs(fract((q.x)/.2)-.5)*.2); g*=mix(1.,mul,step(2.16,q.y)); c=mix(c,vec3(.35,.2,.08),cut(w)); c=mix(c,br,rim); g*=1.-rim; tG=g; { float sx=abs(p.x)>1.2&&p.z<1.9?p.z:p.x*1.4, id=floor(sx/.62), fx=(fract(sx/.62)-.5)*.62, h=fract(sin(id*12.9+sign(p.x)*3.)*437.5), hy=1.62+.22*h; vec3 vv=normalize(vFogW), nn=(vec4(normalize(vNormal),0.)*viewMatrix).xyz; vec4 pm=vec4(0.); if(uCastN.x>1.&&h>.3&&g>.01){ vec3 tt=normalize(vec3(-nn.z,0.,nn.x)); float dv=max(-dot(vv,nn),.2), dir=abs(p.x)>1.2&&p.z<1.9?sign(p.x):-1.; vec2 qq=vec2(fx*dir+dot(vv,tt)/dv*.35,p.y+vv.y/dv*.35-(h>.62?.42:.12)); if(abs(qq.x)<.31&&qq.y>.05&&qq.y<2.2){ float kk=floor(fract(h*7.7)*uCastN.y*.999), f0=floor(mod(uTime*2.+h*30.,uCastN.x-1.)); vec2 uvc=vec2((f0+qq.x/1.245+.5)/uCastN.x,1.-(kk+1.-qq.y/2.25)/uCastN.y); pm=textureLod(uCast,uvc,log2(max(fwidth(p.y)*85.,1.))); } } float who=smoothstep(.25,.7,pm.a); float cur=cut(2.34-p.y-.05*abs(sin(p.z*14.))); if(vO>.5&&g>.5&&cur<.5&&!(${cab ? 'p.z>1.9' : 'false'})) discard; tW=mix(mix(1.,.0,who),.35,cur); c=mix(c,mix(pm.rgb/max(pm.a,.05),vec3(.3,.02,.03),cur),max(who,cur)*g); tP=who*(1.-cur)*g; } diffuseColor.rgb=c; } else if(dc0.r>.99&&dc0.b<.4) tG=-1.; }`,
  rough: 'roughnessFactor=tG>0.?mix(roughnessFactor,.08,tG):.3;',
  emissive:
    SHINE.emissive +
    ` if(tG<0.) totalEmissiveRadiance+=vec3(1.,.62,.24)*(.5+2.*uNight)*(.92+.08*sin(uTime*6.+vP.z*4.)); totalEmissiveRadiance+=diffuseColor.rgb*tP*vec3(1.,.8,.55)*(.25+.6*uNight); totalEmissiveRadiance+=max(tG,0.)*tW*vec3(1.,.47,.13)*uNight*(.1+.42*smoothstep(1.1,2.5,vP.y)); totalEmissiveRadiance+=diffuseColor.rgb*.2*uNight;`,
});
export class Trams {
  constructor(scene, w, G, low) {
    this.t = w.tram
      .map((l) => {
        const p = [],
          s = [0];
        for (let i = 0; i < l.length; i += 2) p.push([l[i] / 10, l[i + 1] / 10]);
        for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
        return { p, s, L: s.at(-1) };
      })
      .filter((t) => t.L > 400);
    this.stops = w.tstops.map(([he, en, x, z, ar = '']) => ({ he, en, ar, x: x / 10, z: z / 10 }));
    this.t.forEach((t, k) => {
      t.stops = this.stops
        .map((q) => {
          let b = 1e9,
            s = 0;
          for (let d = 0; d < t.L; d += 1) {
            const a = this.pt(t, d),
              e = Math.hypot(a[0] - q.x, a[1] - q.z);
            if (e < b) {
              b = e;
              s = d;
            }
          }
          return { q, s: s + (GAP * (N - 1)) / 2 };
        })
        .sort((a, b) => a.s - b.s);
      t.d = t.stops[k % 2 ? 0 : t.stops.length - 1].s - 60;
      t.v = 8;
      t.wait = t.held = 0;
      t.i = t.stops.findIndex((s) => s.s > t.d);
    });
    const mt = (c) =>
        std({ vertexColors: true, roughness: 0.3, metalness: 0.2, envMapIntensity: 1.3 }, (skin.tram?.SKIN || SKIN)(c)),
      n = this.t.length;
    this.cab = new THREE.InstancedMesh((skin.tram?.hull || hull)(true), mt(true), n * 2);
    this.mid = new THREE.InstancedMesh((skin.tram?.hull || hull)(false), mt(false), n * (N - 2));
    const lm = (c) =>
        patch(new THREE.MeshBasicMaterial({ color: c }), { key: 'carl', color: 'diffuseColor.rgb*=.6+uNight*2.;' }),
      lg = (z) =>
        mergeGeometries([-1, 1].map((s) => new THREE.SphereGeometry(0.085, 14, 10).translate(s * 0.74, 0.82, z)));
    this.H = new THREE.InstancedMesh(lg(3.03), lm('#fff0d0'), n);
    this.T = new THREE.InstancedMesh(lg(3.03), lm('#c00a10'), n);
    for (const x of [this.cab, this.mid, this.H, this.T]) {
      x.frustumCulled = false;
      x.castShadow = x === this.cab || x === this.mid;
      scene.add(x);
    }
    this.inn = new (skin.Saloon || Saloon)(scene, low, this.stops);
    for (const x of [this.cab, this.mid])
      x.geometry.setAttribute('aO', (x.aO = new THREE.InstancedBufferAttribute(new Float32Array(x.count), 1)));
    this.sight = low ? 32 : 62;
    this.cars = this.t.flatMap((t, k) => Array.from({ length: N }, (_, i) => ({ t, k, i, x: 1e6, z: 0, ry: 0 })));
    this.o = new THREE.Object3D();
    // shelters after a photograph of the Bloomfield stop: a folded dark roof with a pointed ridge on two navy posts, an information panel between them, a ribbed name stone with a red edge
    const DK = '#23262e',
      NV = '#262c47',
      part = [],
      bx = (x, y, z, i, j, k, c, o = {}) =>
        paint(
          new THREE.BoxGeometry(i, j, k).applyMatrix4(new THREE.Matrix4().makeRotationZ(o.z || 0)).translate(x, y, z),
          c,
        );
    const fold = (() => {
      const R = [
          [0, 3.42, -3.1],
          [0, 3.62, 3.1],
        ],
        L = [
          [-1.95, 2.92, -2.5],
          [-1.95, 2.92, 2.5],
        ],
        Q = [
          [1.95, 2.92, -2.5],
          [1.95, 2.92, 2.5],
        ],
        P = [],
        tri = (a, b, c) => P.push(...a, ...b, ...c),
        up = (p) => [p[0], p[1] + 0.07, p[2]];
      for (const [A, B, C, D] of [
        [L[0], L[1], R[1], R[0]],
        [R[0], R[1], Q[1], Q[0]],
      ]) {
        tri(up(A), up(B), up(C));
        tri(up(A), up(C), up(D));
        tri(A, C, B);
        tri(A, D, C);
        for (const [a, b] of [
          [A, B],
          [B, C],
          [D, A],
          [C, D],
        ]) {
          tri(a, b, up(b));
          tri(a, up(b), up(a));
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.computeVertexNormals();
      return paint(g, DK);
    })();
    part.push(fold);
    for (let i = 0; i < 30; i++)
      for (const s of [-1, 1]) {
        const z = -2.42 + i * 0.167,
          ry = 3.52 + z * 0.032;
        part.push(
          bx(s * 0.97, (ry + 2.92) / 2 - 0.035, z, 1.96, 0.05, 0.05, '#30343d', {
            z: -s * Math.atan2(ry - 2.92, 1.95),
          }),
        );
      }
    for (const z of [-0.72, 0.72]) part.push(bx(0, 1.72, z, 0.17, 3.44, 0.17, NV));
    part.push(
      bx(0, 1.45, 0, 0.2, 2.1, 1.05, '#6f747b'),
      bx(0, 1.95, 0, 0.22, 0.7, 0.9, '#12151c'),
      bx(0, 0.46, 1.9, 0.5, 0.07, 1.9, '#7d5637'),
      bx(0, 0.23, 1.2, 0.4, 0.42, 0.07, NV),
      bx(0, 0.23, 2.6, 0.4, 0.42, 0.07, NV),
    );
    const nx = (g) => {
        g = g.index ? g.toNonIndexed() : g;
        g.deleteAttribute('uv');
        return g;
      },
      hut = mergeGeometries(part.map(nx)),
      steel = std({ vertexColors: true, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }),
      strip = mergeGeometries(
        [-1, 1].flatMap((s) =>
          [-1.3, 1.3].map((z) => new THREE.BoxGeometry(0.05, 0.03, 1.7).translate(s * 0.95, 3.12, z)),
        ),
      ),
      led = patch(new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), {
        key: 'led',
        color: 'diffuseColor.rgb*=.12+2.1*smoothstep(.03,.35,lampAt((cameraPosition+vFogW).xz));',
      });
    const name = canvasTex(1024, 256 * this.stops.length, (g) =>
      this.stops.forEach((q, i) => {
        g.save();
        g.translate(0, 256 * i);
        g.fillStyle = '#232a4d';
        g.fillRect(0, 0, 1024, 256);
        g.fillStyle = '#c4202c';
        g.fillRect(0, 0, 1024, 26);
        g.fillStyle = '#fff';
        g.textBaseline = 'middle';
        g.textAlign = 'right';
        g.font = '700 112px Rubik,Arial,sans-serif';
        g.fillText(q.he, 984, 102, 940);
        g.font = '500 56px Rubik,Arial,sans-serif';
        g.textAlign = 'left';
        g.fillText(q.en, 40, 204, 480);
        g.textAlign = 'right';
        g.font = '600 54px "Noto Kufi Arabic","Geeza Pro",Tahoma,sans-serif';
        g.fillText(q.ar, 984, 204, 430);
        g.restore();
      }),
    );
    const nm = std(
      { map: name, roughness: 0.4 },
      {
        key: 'station',
        emissive:
          'totalEmissiveRadiance+=diffuseColor.rgb*(.1+.75*smoothstep(.03,.35,lampAt((cameraPosition+vFogW).xz)))*uNight;',
      },
    );
    this.stops.forEach((q, n) => {
      const a = this.near(q.x, q.z),
        g = new THREE.Group();
      g.position.set(q.x, 0.16, q.z);
      g.rotation.y = a.ry;
      scene.add(g);
      g.updateMatrixWorld();
      const face = (W, H, x, y, z, s) => {
        const p = new THREE.PlaneGeometry(W, H),
          uv = p.attributes.uv;
        for (let i = 0; i < 4; i++) uv.setY(i, 1 - (n + 1 - uv.getY(i)) / this.stops.length);
        const m = new THREE.Mesh(p, nm);
        m.position.set(x, y, z);
        m.rotation.y = (s * Math.PI) / 2;
        g.add(m);
      };
      if (skin.plain) return; // the ordinary look builds its own stops
      for (const z of [-15, -5, 5, 15]) {
        const o = new THREE.Mesh(hut, steel),
          l = new THREE.Mesh(strip, led);
        o.position.z = l.position.z = z;
        o.castShadow = o.receiveShadow = true;
        g.add(o, l);
        const c = new THREE.Vector3(0, 0, z).applyMatrix4(g.matrixWorld);
        G.block(c.x, c.z, a.ry, 1.95, 2.8, 2.85, 3.7);
        G.block(c.x, c.z, a.ry, 0.13, 0.82, 0, 3.4);
        for (const k of [-0.7, 0, 0.7, 1.3, 1.9, 2.5]) {
          const v = new THREE.Vector3(0, 0, z + k).applyMatrix4(g.matrixWorld);
          G.circle(v.x, v.z, 0.26);
        }
        for (const s of [-1, 1]) face(0.86, 0.215, s * 0.125, 2.42, z, s);
      }
      for (const z of [21]) {
        const h = [bx(0, 0.95, z, 0.26, 1.9, 2.3, '#84888c'), bx(0, 1.92, z, 0.3, 0.05, 2.36, '#a3a7aa')];
        for (let i = 0; i < 22; i++) h.push(bx(0, 0.1 + i * 0.055, z, 0.31, 0.03, 2.34, '#a3a7aa'));
        const o = new THREE.Mesh(mergeGeometries(h.map(nx)), steel);
        o.castShadow = true;
        g.add(o);
        for (const s of [-1, 1]) face(2.0, 0.5, s * 0.16, 1.58, z, s);
        const v = new THREE.Vector3(0, 0, z).applyMatrix4(g.matrixWorld);
        G.circle(v.x, v.z, 0.5);
        G.block(v.x, v.z, a.ry, 0.19, 1.18, 0, 2.08);
      }
    });
    this.wires(scene, G);
    this.update(0, { x: 0, y: 0, z: 0 });
  }
  // overhead line: a contact wire and a carrying wire above every track, hung from poles between the tracks (their exact places are ours)
  wires(scene, G) {
    const V = [],
      pole = [],
      arm = [];
    this.t.forEach((t, k) => {
      const o = this.t.filter((u) => u !== t);
      let last = null;
      for (let d = 0; d < t.L; d += 6) {
        const [x, z, r] = this.pt(t, d),
          c = [x, 5.65, z],
          i = d / 36,
          h = 6.35 + 0.45 * (2 * (i % 1) - 1) ** 2,
          m = [x, h, z];
        if (last) {
          V.push(...last[0], ...c, ...last[1], ...m);
        }
        if (d % 12 === 0) V.push(...c, ...m);
        last = [c, m];
        if (d % 36 === 0) {
          let s = 1,
            b = 1e9;
          for (const u of o)
            for (let e = 0; e < u.L; e += 4) {
              const q = this.pt(u, e),
                D = Math.hypot(q[0] - x, q[1] - z);
              if (D < b) {
                b = D;
                s = (q[0] - x) * Math.cos(r) - (q[1] - z) * Math.sin(r) > 0 ? 1 : -1;
              }
            }
          const X = x + Math.cos(r) * 2.3 * s,
            Z = z - Math.sin(r) * 2.3 * s;
          if (G.at(X, Z) === 2) continue;
          pole.push([X, 0, Z, r]);
          arm.push([X, 0, Z, r + (s > 0 ? Math.PI : 0)]);
          G.circle(X, Z, 0.16);
        }
      }
    });
    // steel bollards on the street side of the tracks, as on the photographs of the boulevard
    const bo = [];
    this.t.forEach((t) => {
      for (let d = 1; d < t.L; d += 3.2) {
        const [x, z, r] = this.pt(t, d);
        let s = 1,
          b = 1e9;
        for (const u of this.t)
          if (u !== t)
            for (let e = 0; e < u.L; e += 6) {
              const q = this.pt(u, e),
                D = Math.hypot(q[0] - x, q[1] - z);
              if (D < b) {
                b = D;
                s = (q[0] - x) * Math.cos(r) - (q[1] - z) * Math.sin(r) > 0 ? -1 : 1;
              }
            }
        const X = x + Math.cos(r) * 2.05 * s,
          Z = z - Math.sin(r) * 2.05 * s;
        if (
          G.at(X, Z) ||
          G.at(x + Math.cos(r) * 3 * s, z - Math.sin(r) * 3 * s) === 1 ||
          this.stops.some((q) => Math.hypot(q.x - X, q.z - Z) < 32)
        )
          continue;
        bo.push([X, 0.1, Z, 0, 1, 1, 1]);
        G.circle(X, Z, 0.1);
      }
    });
    inst(
      scene,
      mergeGeometries([
        new THREE.CylinderGeometry(0.075, 0.075, 0.85, 12).translate(0, 0.42, 0),
        new THREE.CylinderGeometry(0.02, 0.075, 0.03, 12).translate(0, 0.86, 0),
      ]),
      std({ color: '#a5a8aa', roughness: 0.3, metalness: 0.6 }),
      bo,
      true,
      160,
    );
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
    const l = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ color: '#26282b', transparent: true, opacity: 0.8 }),
    );
    l.frustumCulled = false;
    scene.add(l);
    const pg = new THREE.CylinderGeometry(0.09, 0.13, 7.4, 10).translate(0, 3.7, 0),
      ag = mergeGeometries([
        new THREE.CylinderGeometry(0.035, 0.035, 2.45, 6).rotateZ(Math.PI / 2).translate(1.2, 6.8, 0),
        new THREE.CylinderGeometry(0.028, 0.028, 2.35, 6).rotateZ(Math.PI / 2 - 0.22).translate(1.15, 5.95, 0),
      ]),
      mt = std({ color: '#8b8f92', roughness: 0.5, metalness: 0.4 }),
      O = new THREE.Object3D();
    for (const [ge, L] of [
      [pg, pole],
      [ag, arm],
    ]) {
      const m = new THREE.InstancedMesh(ge, mt, L.length);
      L.forEach((q, i) => {
        O.position.set(q[0], q[1], q[2]);
        O.rotation.y = q[3];
        O.updateMatrix();
        m.setMatrixAt(i, O.matrix);
      });
      m.castShadow = true;
      m.frustumCulled = false;
      scene.add(m);
    }
  }
  near(x, z) {
    let b = 1e9,
      r;
    for (const t of this.t)
      for (let d = 0; d < t.L; d += 2) {
        const a = this.pt(t, d),
          e = Math.hypot(a[0] - x, a[1] - z);
        if (e < b) {
          b = e;
          r = { ry: a[2], d: e };
        }
      }
    return r;
  }
  pt(t, d) {
    d = Math.max(0, Math.min(t.L, d));
    let a = 0,
      b = t.s.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      t.s[m] <= d ? (a = m) : (b = m);
    }
    const u = (d - t.s[a]) / (t.s[b] - t.s[a] || 1),
      A = t.p[a],
      B = t.p[b];
    return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, Math.atan2(B[0] - A[0], B[1] - A[1])];
  }
  update(dt, p, riding) {
    for (const t of this.t) {
      if (t.wait > 0) {
        const by =
          riding !== t && t.held < 14 && this.cars.some((c) => c.t === t && Math.hypot(c.x - p.x, c.z - p.z) < 6);
        if (by) t.held += dt;
        else t.wait -= dt;
        t.v = 0;
        if (t.wait <= 0) t.i++;
        continue;
      }
      const s = t.stops[t.i],
        left = s ? s.s - t.d : 1e9;
      let want = Math.min(12, s ? Math.sqrt(Math.max(0, 2 * 1.3 * left)) : 12);
      if (p.y < 2 && riding !== t) {
        const a = this.pt(t, t.d + 9),
          b = this.pt(t, t.d + 3),
          c = this.pt(t, t.d + 16);
        if (
          [a, b, c].some((q) => {
            const dx = p.x - q[0],
              dz = p.z - q[1];
            return (
              Math.abs(dx * Math.cos(q[2]) - dz * Math.sin(q[2])) < 1.95 &&
              Math.abs(dx * Math.sin(q[2]) + dz * Math.cos(q[2])) < 4.5
            );
          })
        )
          want = 0;
      }
      t.v += Math.max(-4 * dt, Math.min(1.1 * dt, want - t.v));
      t.d += t.v * dt;
      if (s && left < 0.3) {
        t.d = s.s;
        t.wait = 11;
        t.held = 0;
        t.at = s.q;
      }
      if (t.d - GAP * (N - 1) > t.L) {
        t.d = 0;
        t.i = 0;
        t.v = 9;
      }
    }
    let c = 0,
      m = 0;
    for (const q of this.cars) {
      const d = q.t.d - q.i * GAP,
        [x, z] = this.pt(q.t, d),
        f = this.pt(q.t, d + 2.4),
        r = this.pt(q.t, d - 2.4),
        hide = d < 0 || d > q.t.L;
      q.x = x;
      q.z = z;
      q.ry = Math.atan2(f[0] - r[0], f[1] - r[1]) || q.ry;
      q.hide = hide;
      this.o.position.set(x, hide || (riding === q.t && this.inside) ? -60 : 0.02, z);
      this.o.rotation.y = q.ry;
      this.o.updateMatrix();
      const op = this.open === q.t ? 1 : 0;
      if (q.i === 0) {
        this.cab.aO.setX(c, op);
        this.cab.setMatrixAt(c++, this.o.matrix);
        this.H.setMatrixAt(q.k, this.o.matrix);
      } else if (q.i === N - 1) {
        this.o.rotation.y += Math.PI;
        this.o.updateMatrix();
        this.cab.aO.setX(c, op);
        this.cab.setMatrixAt(c++, this.o.matrix);
        this.T.setMatrixAt(q.k, this.o.matrix);
      } else (this.mid.aO.setX(m, op), this.mid.setMatrixAt(m++, this.o.matrix));
    }
    // the nearest tram is a real one: its panes are open and the inside with its passengers can be seen from the street
    if (riding) this.open = riding;
    else {
      let b = null,
        bd = this.open ? this.sight + 8 : this.sight;
      for (const q of this.cars)
        if (!q.hide) {
          const D = Math.hypot(q.x - p.x, q.z - p.z) - (q.t === this.open ? 6 : 0);
          if (D < bd && !(q.t.d - GAP * (N - 1) < 0)) {
            bd = D;
            b = q.t;
          }
        }
      this.open = b;
    }
    this.cab.aO.needsUpdate = this.mid.aO.needsUpdate = true;
    const on = !!this.open;
    this.inn.show(on, on ? this.train(this.open) : []);
    this.inn.warm.value = riding ? 0 : 1;
    if (on) {
      const t = this.open,
        here = t.wait > 0,
        k = t.stops[Math.min(t.i, t.stops.length - 1)],
        north = t.p.at(-1)[1] < t.p[0][1];
      this.inn.draw(k.q, north ? { he: 'פתח תקווה', en: 'Petah Tikva' } : { he: 'הקוממיות', en: 'HaKomemiyut' }, here);
      this.inn.people(dt, this.train(t));
    }
    for (const x of [this.cab, this.mid, this.H, this.T]) x.instanceMatrix.needsUpdate = true;
  }
  train(t) {
    return this.cars.filter((c) => c.t === t);
  }
  nearest(p) {
    return this.stops.reduce((a, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a));
  }
  // where a passenger stands: beside the track that serves this stop
  platform(q) {
    const t = this.trackOf(q),
      s = t.stops.find((k) => k.q === q).s - (GAP * (N - 1)) / 2,
      a = this.pt(t, s),
      nx = Math.cos(a[2]),
      nz = -Math.sin(a[2]),
      k = (q.x - a[0]) * nx + (q.z - a[1]) * nz > 0 ? 1 : -1;
    return { x: a[0] + nx * 2.6 * k, z: a[1] + nz * 2.6 * k, ry: a[2] };
  }
  trackOf(q) {
    return this.t.reduce((a, t) => {
      const d = (u) => {
        const s = u.stops.find((k) => k.q === q),
          b = this.pt(u, s.s - (GAP * (N - 1)) / 2);
        return Math.hypot(b[0] - q.x, b[1] - q.z);
      };
      return d(t) < d(a) ? t : a;
    });
  }
  // bring the next tram of this stop to m metres before it (0: standing at the platform), unless one is already closer
  hurry(q, m) {
    const t = this.trackOf(q),
      i = t.stops.findIndex((k) => k.q === q),
      s = t.stops[i].s;
    if (!(m && s - t.d >= 0 && s - t.d < m) && !(t.wait > 6 && t.at === q)) {
      t.d = s - m;
      t.i = i;
      t.v = m ? 9 : 0;
      t.wait = m ? 0 : 11;
      t.at = q;
      this.update(0, { x: 1e6, y: 9, z: 1e6 });
    }
    return this.cars.find((c) => c.t === t && c.i === (N > 3 ? 1 : 0));
  }
  // the call button of a stop: the next tram appears down the line and arrives in about a quarter of a minute. false if one is already here or closer
  call(q) {
    const t = this.trackOf(q),
      s = t.stops.find((k) => k.q === q).s;
    if ((t.wait > 0 && t.at === q) || (s - t.d > 0 && s - t.d < 150)) return false;
    this.hurry(q, 120);
    return true;
  }
  // seconds until a tram stands at the stop the player is waiting at; null away from stops
  eta(p) {
    let b = null;
    for (const t of this.t)
      t.stops.forEach((k, i) => {
        const a = this.pt(t, k.s - (GAP * (N - 1)) / 2);
        if (Math.hypot(a[0] - p.x, a[1] - p.z) > 22) return;
        let e;
        if (t.wait > 0 && t.at === k.q) e = 0;
        else {
          let d = k.s - t.d,
            n = t.stops.filter((_, j) => j >= t.i && j < i).length;
          if (d < -0.5) {
            d += t.L + GAP * N;
            n = i + t.stops.length - t.i;
          }
          e = d / 10 + n * 14 + Math.min(4, d / 8) + (t.wait || 0);
        }
        if (b === null || e < b) b = e;
      });
    return b;
  }
  board(p) {
    for (const c of this.cars) if (c.t.wait > 0.5 && !c.hide && Math.hypot(c.x - p.x, c.z - p.z) < 4.6) return c;
    return null;
  }
  leave(c) {
    let b;
    for (const s of [-1, 1]) {
      const x = c.x + Math.cos(c.ry) * 2.3 * s,
        z = c.z - Math.sin(c.ry) * 2.3 * s,
        d = Math.min(
          ...this.stops.map((q) => {
            const dx = q.x - x,
              dz = q.z - z;
            return Math.abs(dx * Math.cos(c.ry) - dz * Math.sin(c.ry));
          }),
        );
      if (!b || d < b.d) b = { x, z, d };
    }
    return b;
  }
  // carriages as boxes for the camera
  solid() {
    return this.cars
      .filter((c) => !c.hide)
      .map((c) => ({
        x: c.x,
        z: c.z,
        s: Math.sin(c.ry),
        c: Math.cos(c.ry),
        hx: 1.36,
        hz: GAP / 2 + 0.1,
        y0: 0,
        y1: 3.5,
      }));
  }
  push(p) {
    for (const c of this.cars) {
      if (c.hide) continue;
      const dx = p.x - c.x,
        dz = p.z - c.z;
      if (dx * dx + dz * dz > 20) continue;
      const f = Math.sin(c.ry),
        g = Math.cos(c.ry),
        a = dx * f + dz * g,
        b = dx * g - dz * f;
      if (Math.abs(a) < 3.6 && Math.abs(b) < 1.68) {
        const n = (b < 0 ? -1.68 : 1.68) - b;
        p.x += g * n;
        p.z -= f * n;
      }
    }
  }
}
