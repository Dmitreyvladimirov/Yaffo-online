// A person built from MakeHuman's CC0 body and clothes (see people-lab/build/human.py) on the skeleton of the motion clips.
import * as THREE from 'three';
const LOOK = {
  skin: { roughness: 0.7, bump: 0.7 },
  eyes: { roughness: 0.12 },
  lashes: { alpha: 1, color: '#3a2c26' },
  brows: { alpha: 1, color: '#c9b6a8' },
  hair: { alpha: 1, roughness: 0.8 },
};
// light goes a little under the skin: the edge of a shadow is soft and red
const flesh = (m) => {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_physical_pars_fragment>',
      THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'vec3 irradiance = dotNL * directLight.color;',
        'float wrapN = dot( geometryNormal, directLight.direction ); vec3 irradiance = saturate( ( wrapN + vec3( .28, .1, .06 ) ) / vec3( 1.28, 1.1, 1.06 ) ) * directLight.color;',
      ),
    );
  };
  m.customProgramCacheKey = () => key.call(m) + 'flesh';
  return m;
};
export async function human(dir, look = {}, make = (o) => new THREE.MeshStandardMaterial(o)) {
  const j = await fetch(dir + '/body.json').then((r) => r.json()),
    bin = Uint8Array.from(atob(j.data), (c) => c.charCodeAt(0)).buffer,
    tl = new THREE.TextureLoader(),
    tex = (n, col) =>
      tl.loadAsync(`${dir}/${n}.webp`).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (col) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      });
  const m = new THREE.Group(),
    b = j.bones.map((n, i) => {
      const o = new THREE.Bone(),
        r = j.rest[i];
      o.name = n;
      o.position.set(r[1], r[2], r[3]);
      o.quaternion.set(r[4], r[5], r[6], r[7]).normalize();
      return o;
    });
  j.rest.forEach((r, i) => (r[0] < 0 ? m : b[r[0]]).add(b[i]));
  m.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(b),
    parts = {},
    al = (n) => (n + 3) & ~3;
  await Promise.all(
    j.parts.map(async (p) => {
      const L = { ...LOOK[p.name], ...look[p.name] },
        [map, nm] = await Promise.all([tex(L.map || p.name, true), p.nm ? tex(p.name + '_n') : null]);
      let at = p.at;
      const get = (T, n) => {
          const a = new T(bin, at, n);
          at = al(at + a.byteLength);
          return a;
        },
        g = new THREE.BufferGeometry(),
        N = p.n;
      const P = Float32Array.from(get(Int16Array, N * 3), (v) => v / 8000);
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute(
        'normal',
        new THREE.BufferAttribute(
          Float32Array.from(get(Int8Array, N * 3), (v) => v / 127),
          3,
        ),
      );
      g.setAttribute('uv', new THREE.BufferAttribute(get(Uint16Array, N * 2), 2, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(get(Uint8Array, N * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(get(Uint8Array, N * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(get(Uint16Array, p.i), 1));
      const names = [];
      if (p.m.length) {
        g.morphTargetsRelative = true;
        g.morphAttributes.position = p.m.map(([k, n]) => {
          const ix = get(Uint16Array, n),
            d = get(Int16Array, n * 3),
            a = new Float32Array(N * 3);
          for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) a[ix[i] * 3 + c] = d[i * 3 + c] / 200000;
          names.push(k);
          return new THREE.BufferAttribute(a, 3);
        });
      }
      const mat = make(
          {
            map,
            normalMap: nm,
            roughness: L.roughness ?? 0.85,
            color: L.color ?? '#fff',
            side: L.alpha || L.two ? THREE.DoubleSide : THREE.FrontSide,
            ...(L.bump ? { bumpMap: map, bumpScale: L.bump } : {}),
            ...(L.alpha ? { alphaTest: L.cut ?? 0.62 } : {}),
          },
          p.name,
        ),
        s = new THREE.SkinnedMesh(g, p.name === 'skin' ? flesh(mat) : mat);
      s.name = p.name;
      s.bind(sk, new THREE.Matrix4());
      s.castShadow = !/eyes|lashes|brows/.test(p.name);
      s.receiveShadow = true;
      s.frustumCulled = false;
      if (names.length) {
        s.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i]));
        s.morphTargetInfluences = names.map(() => 0);
      }
      m.add(s);
      parts[p.name] = s;
      // hair, brows and lashes: a solid core plus a soft fringe
      if (L.alpha) {
        const e = new THREE.SkinnedMesh(
          g,
          make(
            {
              map,
              roughness: L.roughness ?? 0.85,
              color: L.color ?? '#fff',
              side: THREE.DoubleSide,
              transparent: true,
              depthWrite: false,
              alphaTest: 0.02,
            },
            p.name + '~',
          ),
        );
        e.bind(sk, new THREE.Matrix4());
        e.frustumCulled = false;
        e.renderOrder = 2;
        if (names.length) {
          e.morphTargetDictionary = s.morphTargetDictionary;
          e.morphTargetInfluences = s.morphTargetInfluences;
        }
        m.add(e);
      }
    }),
  );
  return {
    m,
    b,
    rest: j.rest,
    bones: j.bones,
    k: j.k,
    sole: j.sole,
    parts,
    face(n, v) {
      for (const k in parts) {
        const i = parts[k].morphTargetDictionary?.[n];
        if (i !== undefined) parts[k].morphTargetInfluences[i] = v;
      }
    },
  };
}
