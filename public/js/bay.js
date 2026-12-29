// Facades modelled in Blender (build/blender/bay.py): one bay with real depth, repeated along the walls of a house and bent a little so that nothing is ruler-straight.
import * as THREE from 'three';
import { std } from './env.js';
import { lanternGeo, brass, flame } from './hero.js';

const raw = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};
export const loadBay = async () => {
  const d = await (await fetch('data/bay.json')).json(),
    t = new THREE.TextureLoader();
  await Promise.all(
    ['w', 'd'].map(async (v) => {
      const [map, nor] = await Promise.all(['', 'n'].map((k) => t.loadAsync(`img/bay/post_${v}${k}.webp`)));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = nor.anisotropy = 8;
      for (const k of ['wall', 'bars'])
        d[v][k] = { p: raw(d[v][k].p, Int16Array), n: raw(d[v][k].n, Int8Array), c: raw(d[v][k].c, Uint8Array) };
      Object.assign(d[v], { map, nor });
    }),
  );
  return d;
};
const OUT = 0.47; // the new wall stands in front of the plain one, so that windows and arches can be deep
export function dress(scene, edges, D) {
  const A = { w: [[], [], [], []], d: [[], [], [], []], bars: [[], [], [], []], gl: [[], [], [], []] };
  // slow waves along the wall and up its height: the hand-made look
  const bend = (x, y, z, e) => {
    const u = x * Math.abs(e.nz) + z * Math.abs(e.nx),
      k = Math.min(1, y / 5),
      q = (Math.sin(u * 0.31 + y * 0.35) * 0.07 + Math.sin(u * 0.83 - y * 0.5) * 0.025) * k;
    return [x + e.nx * q, y + (Math.sin(u * 0.27 + 1) * 0.09 + Math.sin(u * 0.9) * 0.03) * k, z + e.nz * q];
  };
  const add = (S, e, x, y, z, n, uv, c) => {
    const tx = e.nz,
      tz = -e.nx,
      d = z + OUT,
      p = bend(e.x + tx * x + e.nx * d, y, e.z + tz * x + e.nz * d, e);
    S[0].push(...p);
    S[1].push(tx * n[0] + e.nx * n[2], n[1], tz * n[0] + e.nz * n[2]);
    S[2].push(...uv);
    if (c) S[3].push(...c);
  };
  const Q = [];
  for (const e of edges) {
    // short sides, such as a cut corner, get plain masonry from the pier of the bay
    if (e.L < 4) {
      const l = e.L / 2 + 0.24;
      for (let j = 0; j < 8; j++) {
        const y0 = (j * D.H) / 8,
          y1 = y0 + D.H / 8;
        for (const [a, b] of [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 0],
          [1, 1],
          [-1, 1],
        ])
          add(A.w, e, a * l, b ? y1 : y0, 0.03, [0, 0, 1], [(0.12 + 0.57 * (a + 1)) / D.W, (b ? y1 : y0) / D.H]);
      }
      continue;
    }
    const L = e.L + OUT * 2,
      N = Math.max(1, Math.round(L / D.W)),
      s = L / N;
    for (let i = 0; i <= N; i++) {
      const x = i * s - L / 2,
        d = OUT + 0.42,
        p = bend(e.x + e.nz * x + e.nx * d, 4.3, e.z - e.nx * x + e.nz * d, e);
      if (i % N || N < 3) {
        Q.push([...p, Math.atan2(e.nx, e.nz)]);
      }
    }
    for (let i = 0; i < N; i++) {
      const cx = (i + 0.5) * s - L / 2,
        k = s / D.W;
      // the front has a door under its first and last arch, as the real one does
      const kind = e === edges.front && (i === 0 || i === N - 1) ? 'd' : 'w';
      for (const key of ['wall', 'bars']) {
        const m = D[kind][key],
          S = A[key === 'bars' ? key : kind];
        for (let v = 0; v < m.p.length; v += 3) {
          const x = m.p[v] / 1000,
            y = m.p[v + 1] / 1000,
            z = m.p[v + 2] / 1000,
            n = [m.n[v] / 127, m.n[v + 1] / 127, m.n[v + 2] / 127],
            q = z < 0.001 && Math.abs(n[2]) < 0.3 ? 0.07 : 0;
          add(
            S,
            e,
            cx + x * k,
            y,
            z,
            n,
            [(x - n[0] * q) / D.W + 0.5, (y - n[1] * q) / D.H],
            key === 'bars' && [m.c[v] / 255, m.c[v + 1] / 255, m.c[v + 2] / 255],
          );
        }
      }
      // glass; the second value of uv keeps the height inside of the window, the first one is a number for the room
      for (const [x, y, w, h, r] of [
        [0, 1.72, 1.96, 4.11, 1],
        [0, 7.75, 1.15, 2.1, 0],
        [-1.12, 12.05, 0.62, 1.2, 0],
        [1.12, 12.05, 0.62, 1.2, 0],
      ]) {
        if (r && kind === 'd') continue;
        const id = r ? 0 : 1 + Math.floor(Math.abs(Math.sin((e.x + i * 7.3 + x * 3.1 + y) * 12.9)) * 60);
        for (const [a, b] of [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 0],
          [1, 1],
          [-1, 1],
        ])
          add(A.gl, e, cx + (x + (a * w) / 2) * k, y + b * h, -0.38, [0, 0, 1], [id + (a + 1) * 0.49, b]);
      }
    }
  }
  const mk = (S, mat, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(S[0], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(S[1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(S[2], 2));
    if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(S[3], 3));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  for (const v of ['w', 'd'])
    if (A[v][0].length)
      mk(
        A[v],
        std(
          {
            map: D[v].map,
            normalMap: D[v].nor,
            normalScale: new THREE.Vector2(1.15, 1.15),
            roughness: 0.82,
            side: THREE.DoubleSide,
          },
          {
            key: 'bay',
            vHead: 'varying vec2 vB;',
            vMain: 'vB=uv;',
            fHead: 'varying vec2 vB;',
            emissive:
              'vec2 bl=vec2((.5-abs(fract(vB.x)-.5))*4.78,vB.y*15.6-4.45); float bd=length(bl*vec2(1.,bl.y<0.?.62:.95)); vec3 bw=vec3(1.,.55,.21)*(1.25*exp(-bd*bd*1.5)+.42*exp(-bd*.85))*(.95+.05*sin(uTime*6.+vFogW.x)); totalEmissiveRadiance+=diffuseColor.rgb*(bw*(.7+.3*dot(normal,vec3(0.,1.,0.)))+vec3(.13,.19,.23)*smoothstep(5.,10.,vB.y*15.6));',
          },
        ),
      );
  mk(A.bars, std({ vertexColors: true, roughness: 0.6 }, { key: 'baybar' }), true);
  // a lit room seen through old glass: warm at the lamp, darker to the floor, curtains and a slow flicker
  const g = std(
    { color: '#0d1c22', roughness: 0.16 },
    {
      key: 'baygl',
      vHead: 'varying vec2 vG;',
      vMain: 'vG=uv;',
      fHead: 'varying vec2 vG;',
      emissive:
        'float id=floor(vG.x), gx=fract(vG.x)/.98, on=id<.5?1.:step(.42,fract(id*.618)); vec2 lp=vec2(gx-.5,(vG.y-.78)*(id<.5?2.2:1.4)); float gl=exp(-dot(lp,lp)*5.); float cu=id<.5?1.:mix(.45,1.,smoothstep(.0,.22,min(gx,1.-gx)+.03*sin(vG.y*9.)))*(.85+.15*sin(gx*44.)*step(min(gx,1.-gx),.2)); vec3 wm=mix(vec3(.62,.17,.045),vec3(1.7,1.02,.42),gl)*(.55+.45*vG.y)*cu*(.94+.06*sin(uTime*2.3+id*4.)); if(id<.5){ vec2 sg=vec2(gx*6.,vG.y*9.); float row=floor(sg.y), h=fract(sin(dot(floor(sg+vec2(row*.37,0.)),vec2(12.9,78.2)))*437.5), sx=fract(sg.x+row*.37), sy=fract(sg.y); float box=smoothstep(.0,.07,sx-.06)*smoothstep(.0,.07,.94-sx)*smoothstep(.0,.08,.25+h*.6-sy)*step(.22,h); float sh=max(box*.6,smoothstep(.1,.02,sy)*.75)*step(vG.y,.6); wm*=1.-sh; for(int k=0;k<2;k++){ vec2 lq=vec2((gx-(k==0?.3:.72))*2.3,(vG.y-(k==0?.74:.66))*6.3); wm+=vec3(2.6,1.7,.75)*(exp(-dot(lq,lq)*26.)+.12*exp(-dot(lq,lq)*2.)); wm*=1.-.7*smoothstep(.02,.0,abs(lq.x))*step(.1,lq.y); } } totalEmissiveRadiance+=wm*on*(id<.5?.95:.8);',
    },
  );
  mk(A.gl, g).castShadow = false;
  // a lantern on every pier; the wall above carries its light
  const arm = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [0, 0.55, -0.42],
          [0, 0.62, -0.28],
          [0, 0.55, -0.1],
          [0, 0.4, 0],
        ].map((q) => new THREE.Vector3(...q)),
      ),
      14,
      0.016,
      6,
    ),
    o = new THREE.Object3D(),
    I = [
      [arm, std({ color: '#2a2119', roughness: 0.5 })],
      [lanternGeo(), brass()],
      [new THREE.SphereGeometry(0.075, 12, 10).scale(1, 1.5, 1), flame()],
    ].map(([g, m]) => new THREE.InstancedMesh(g, m, Q.length));
  Q.forEach(([x, y, z, r], i) => {
    o.position.set(x, y, z);
    o.rotation.y = r;
    o.scale.setScalar(1.35);
    o.updateMatrix();
    for (const m of I) m.setMatrixAt(i, o.matrix);
  });
  scene.add(...I);
}
