// Passers-by of the ordinary look: MakeHuman bodies and clothes (CC0), one mesh and one picture each, moved by the same gait as the hero.
import * as THREE from 'three';
import { lib, Person } from '../../people.js';
import { std } from '../../env.js';
import { loadClips, raw } from '../../walker/clips.js';
import { Gait } from '../../walker/gait.js';
export const CAST = [
  'hijab',
  'tee',
  'haredi',
  'summer',
  'cargo',
  'abaya',
  'dati',
  'jeansw',
  'saba',
  'datia',
  'ethiop',
  'savta',
  'jacket',
  'runner',
  'ethiopw',
  'shorts',
];
export const FEW = CAST.slice(0, 9),
  RIDERS = ['tee', 'jeansw', 'shorts', 'cargo', 'runner'],
  IN_TRAM = ['saba', 'hijab', 'dati', 'savta', 'ethiop', 'jeansw', 'haredi', 'tee', 'abaya'];
const DIR = 'data/real/people/',
  EDGE =
    'vec3 pv=normalize(vFogW); float rim=pow(max(0.,1.-abs(dot((vec4(normal,0.)*viewMatrix).xyz,pv))),3.); totalEmissiveRadiance+=diffuseColor.rgb*uNight*uNight*vec3(.34,.24,.26); totalEmissiveRadiance+=diffuseColor.rgb*rim*uSunFog*(.12+.9*pow(max(dot(pv,uSunDir),0.),2.));';
const PACE = { saba: 0.72, savta: 0.68, abaya: 0.85, hijab: 0.92, runner: 1.25 },
  JOG = ['runner', 'tee', 'shorts', 'summer', 'ethiop']; // who walks slower or faster, who may run
let M, F, MT, FT;
export async function loadPassers(ids = CAST) {
  const tl = new THREE.TextureLoader(),
    all = await Promise.all(
      ids.map(async (id) => {
        const [d, map] = await Promise.all([
          fetch(DIR + id + '.json').then((r) => r.json()),
          tl.loadAsync(DIR + id + '.webp'),
        ]);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        const g = new THREE.BufferGeometry(),
          f = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
        f(
          'position',
          Float32Array.from(raw(d.pos, Int16Array), (v) => v / 8000),
          3,
        );
        f(
          'normal',
          Float32Array.from(raw(d.nor, Int8Array), (v) => v / 127),
          3,
        );
        f('uv', raw(d.uv, Uint16Array), 2, true);
        f('skinIndex', new Uint16Array(raw(d.si, Uint8Array)), 4);
        f('skinWeight', raw(d.sw, Uint8Array), 4, true);
        g.setIndex(new THREE.BufferAttribute(raw(d.ix, Uint16Array), 1));
        lib.av[id] = {
          g,
          rest: d.rest,
          fem: d.fem,
          name: id,
          k: d.k,
          sole: d.sole,
          mat: std(
            { map, alphaTest: 0.45, roughness: 0.78, side: THREE.DoubleSide },
            { key: 'person', emissive: EDGE },
          ),
        };
        return d;
      }),
    );
  const C = await loadClips('data/walk.json', all.find((d) => !d.fem).rest);
  M = C;
  F = { ...C, stroll: C.fstroll, walk: C.fwalk, idle: C.fidle };
  MT = { ...M, idle: C.mtalk, look: C.mtalk };
  FT = { ...F, idle: C.ftalk, look: C.ftalk };
}
export class Passer extends Person {
  constructor(scene, id, slow) {
    super(scene, id, slow);
    this.cast = id;
    this.pace = PACE[id] || 1;
    this.calm = !JOG.includes(id);
    const A = lib.av[id],
      fem = A.fem;
    this.quiet = fem ? F : M;
    this.chat = fem ? FT : MT;
    this.near = true;
    this.st = {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      yaw: 0,
      vy: 0,
      ground: true,
      floor: () => this.st.pos.y,
    };
    this.gait = new Gait({ m: this.m, b: this.b, rest: A.rest, bones: lib.bones, k: A.k, sole: A.sole }, this.quiet);
  }
  pose(dt, v, air, talk) {
    if (dt <= 0) return;
    const s = this.st,
      m = this.m,
      went = Math.hypot(m.position.x - s.pos.x, m.position.z - s.pos.z) / dt;
    s.pos.copy(m.position);
    s.yaw = m.rotation.y;
    s.vel.set(Math.sin(s.yaw) * v, 0, Math.cos(s.yaw) * v);
    // on a bicycle or in a tram the feet are not tied to places on the ground
    this.gait.C = talk ? this.chat : this.quiet;
    this.gait.ik = this.near && Math.abs(went - v) < 0.8;
    this.gait.update(dt, s);
    this.s.visible = !air;
  }
  after(far) {
    this.near = far < 30;
  }
}
