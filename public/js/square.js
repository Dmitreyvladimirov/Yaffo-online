// Clock Square after photographs: the low stone platform around the tower, garlands from the tower to the street lamps,
// rough stone cubes along the kerb, date palms, a flower bed, people who stop to talk, and pigeons that fly up when somebody walks into them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, patch } from './env.js';
import { inst, rng } from './city.js';
import { WALL } from './landmarks.js';

const C = { x: -190.6, z: -336.4 },
  A = Math.atan2(-17, 46); // centre of the tower, direction of the square (towards the south)
const S = Math.sin(A),
  K = Math.cos(A),
  at = (u, v) => [C.x + S * u + K * v, C.z + K * u - S * v],
  loc = (x, z) => {
    const X = x - C.x,
      Z = z - C.z;
    return [X * S + Z * K, X * K - Z * S];
  };
const U0 = -4.6,
  U1 = 9.5,
  R = 4.1; // the platform is a stadium
const inside = (x, z, r) => {
  const [u, v] = loc(x, z),
    q = Math.max(U0 + R - 0.5, Math.min(U1 - R, u));
  return Math.hypot(u - q, v) < r;
};
const col = (g, c) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    q = new THREE.Color(c);
  for (let i = 0; i < n; i++) q.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};

// before the city is built: palms of the square instead of the round trees of the register, tables in front of the western shops
export function plant(w) {
  w.signs = w.signs.filter((s) => Math.hypot(s[0] / 10 - C.x, s[1] / 10 - C.z) > 5); // a shop of the register stands on the tower by mistake
  w.trees = w.trees.filter((t) => Math.hypot(t[0] / 10 + 205, t[1] / 10 + 300) > 14);
  for (const [x, z, h] of [
    [-206.6, -302.5, 9.4],
    [-203.2, -298.6, 8.2],
    [-208.8, -296.6, 8.8],
  ])
    w.trees.push([Math.round(x * 10), Math.round(z * 10), 2, 36, 9800083, Math.round(h * 10)]);
  w.tables2 = [
    [-211.4, -321],
    [-210.5, -323.6],
    [-209.6, -326.2],
    [-208.7, -328.6],
  ];
}
export class Square {
  constructor(scene, w, G, low, plain) {
    this.G = G;
    const r = rng(41);
    // platform of two courses; the height of the ground follows it
    const shape = (q) => {
      const s = new THREE.Shape(),
        a = U0 + R - 0.5,
        b = U1 - R,
        p = [at(b, 0), at(a, 0)],
        n = 20;
      for (let k = 0; k < 2; k++)
        for (let i = 0; i <= n; i++) {
          const t = (k ? Math.PI : 0) + (i / n) * Math.PI - Math.PI / 2,
            c = k ? a : b,
            [x, z] = at(c + Math.cos(t) * q, Math.sin(t) * q);
          s[k || i ? 'lineTo' : 'moveTo'](x, -z);
        }
      return s;
    };
    const stone = std(
      { color: '#cbb591', roughness: 0.93 },
      {
        ...WALL,
        key: 'platform',
        color:
          WALL.color +
          ' { vec3 kp=cameraPosition+vFogW; vec3 pn=abs(normalize(cross(dFdx(kp),dFdy(kp)))); vec2 g=pn.y>.6?kp.xz*vec2(1.15,1.7):vec2((kp.x+kp.z)*1.5,kp.y/.17); g.x+=floor(g.y)*.37; vec2 f=fract(g), w=fwidth(g); float j=1.-smoothstep(.2,.7,max(w.x,w.y)), l=max(1.-smoothstep(.03,.06,min(f.x,1.-f.x)),1.-smoothstep(.04,.08,min(f.y,1.-f.y))), h=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5); diffuseColor.rgb*=(.86+.26*h)*(1.-.34*l*j); }',
      },
    );
    const slab = (q, y0, y1) => {
      const g = new THREE.ExtrudeGeometry(shape(q), {
        depth: y1 - y0,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.03,
        bevelSegments: 1,
        curveSegments: 4,
      })
        .rotateX(-Math.PI / 2)
        .translate(0, y0, 0);
      const m = new THREE.Mesh(g, stone);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    };
    slab(R, 0.1, 0.36);
    slab(R - 0.42, 0.3, 0.55);
    const flat = G.ground.bind(G);
    G.ground = (x, z, y) =>
      Math.abs(x - C.x) > 14 || Math.abs(z - C.z) > 14
        ? flat(x, z, y)
        : inside(x, z, R - 0.42)
          ? 0.38
          : inside(x, z, R)
            ? 0.19
            : flat(x, z, y);
    // cubes of rough stone where the pavement meets the road
    const cubes = [];
    for (let x = -240; x < -160; x += 0.5)
      for (let z = -368; z < -288; z += 0.5) {
        if (G.at(x, z) || inside(x, z, R + 0.4)) continue;
        let nx = 0,
          nz = 0;
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (G.at(x + a * 0.75, z + b * 0.75) === 1) {
            nx += a;
            nz += b;
          }
        if ((!nx && !nz) || G.at(x + nx, z + nz) === 2) continue;
        if (w.cross.some((c) => Math.hypot(c[0] / 10 - x, c[1] / 10 - z) < 5)) continue;
        if (cubes.some((c) => Math.hypot(c[0] - x, c[2] - z) < 2.7)) continue;
        if (Math.hypot(x + 200, z + 311) < 3) continue;
        cubes.push([x, 0.1, z, r() * 0.3 + Math.atan2(nx, nz), 0.85 + r() * 0.25, 0.85 + r() * 0.3, 0.85 + r() * 0.25]);
        G.circle(x, z, 0.3);
      }
    const cb = new THREE.BoxGeometry(0.46, 0.62, 0.46, 2, 2, 2).translate(0, 0.33, 0);
    {
      const p = cb.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i) - 0.33,
          z = p.getZ(i),
          n = (Math.abs(x) > 0.2) + (Math.abs(y) > 0.28) + (Math.abs(z) > 0.2),
          k = n > 2 ? 0.87 : n > 1 ? 0.95 : 1 + 0.06 * Math.sin(x * 40 + z * 23 + y * 17);
        p.setXYZ(i, x * k, y * k + 0.33, z * k);
      }
      cb.computeVertexNormals();
    }
    inst(
      scene,
      cb,
      std(
        { color: '#ad9672', roughness: 0.97 },
        {
          ...WALL,
          key: 'cube',
          color:
            WALL.color +
            ' { vec3 q=(cameraPosition+vFogW)*9.; float n=wn(q)*.6+wn(q*2.7)*.4; diffuseColor.rgb*=.62+.72*n; }',
        },
      ),
      cubes,
      true,
      130,
    );
    // round bed of field stones with flowers, benches, bins
    {
      const [x, z] = [-203.6, -301.6],
        L = [];
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.283;
        L.push(
          col(
            new THREE.IcosahedronGeometry(0.24, 1)
              .scale(1, 0.8, 0.8)
              .rotateY(-a + r())
              .translate(x + Math.cos(a) * 1.5, 0.3, z + Math.sin(a) * 1.5),
            ['#c9b48e', '#b8a27c', '#d3c19d'][i % 3],
          ),
        );
      }
      L.push(col(new THREE.CylinderGeometry(1.42, 1.42, 0.3, 20).translate(x, 0.2, z), '#4f3a28'));
      for (let i = 0; i < 90; i++) {
        const a = r() * 6.283,
          d = Math.sqrt(r()) * 1.25,
          s = 0.1 + r() * 0.09,
          h = 0.42 + r() * 0.2;
        L.push(
          col(
            new THREE.IcosahedronGeometry(s, 0).translate(x + Math.cos(a) * d, h, z + Math.sin(a) * d),
            i % 3 ? ['#5c7a35', '#47682d', '#6f8c3e'][i % 3] : ['#d8476a', '#f2f0e6', '#e9a13a', '#b3417f'][i % 4],
          ),
        );
      }
      const b = (u, v, ry) => {
        const [X, Z] = at(u, v),
          q = [
            new THREE.BoxGeometry(1.8, 0.07, 0.1).translate(0, 0.46, -0.17),
            new THREE.BoxGeometry(1.8, 0.07, 0.1).translate(0, 0.46, -0.03),
            new THREE.BoxGeometry(1.8, 0.07, 0.1).translate(0, 0.46, 0.11),
            new THREE.BoxGeometry(1.8, 0.1, 0.05).translate(0, 0.72, -0.27),
            new THREE.BoxGeometry(1.8, 0.1, 0.05).translate(0, 0.88, -0.3),
          ].map((g) => col(g, '#8a5a36')),
          i = [-0.7, 0.7]
            .flatMap((s) => [
              new THREE.BoxGeometry(0.06, 0.46, 0.42).translate(s, 0.23, 0),
              new THREE.BoxGeometry(0.06, 0.5, 0.05).translate(s, 0.7, -0.24),
            ])
            .map((g) => col(g, '#28352f'));
        for (const g of [...q, ...i]) L.push(g.rotateY(ry).translate(X, 0.2, Z));
        G.circle(X, Z, 0.55);
      };
      b(15.5, -3.6, A + Math.PI / 2);
      b(15.5, 3.6, A - Math.PI / 2);
      b(20.5, 3.4, A - Math.PI / 2);
      for (const [u, v] of [
        [18, -3.7],
        [12.2, 4],
      ]) {
        const [X, Z] = at(u, v);
        L.push(
          col(new THREE.CylinderGeometry(0.27, 0.24, 0.85, 12).translate(X, 0.62, Z), '#2c5a46'),
          col(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12).translate(X, 1.08, Z), '#234839'),
          col(new THREE.SphereGeometry(0.26, 12, 5, 0, 6.3, 0, 1.57).scale(1, 0.5, 1).translate(X, 1.1, Z), '#2c5a46'),
        );
        G.circle(X, Z, 0.34);
      }
      const m = new THREE.Mesh(mergeGeometries(L), std({ vertexColors: true, roughness: 0.85 }));
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      G.circle(x, z, 1.75);
    }
    // garlands: from under the middle cornice to the lamps around, with short icicles
    {
      const near = G.lamps.filter((l) => {
          const d = Math.hypot(l.x - C.x, l.z - C.z);
          return d > 9 && d < 34;
        }),
        ends = [];
      for (const l of near) {
        const a = Math.atan2(l.x - C.x, l.z - C.z);
        if (ends.every((e) => Math.abs(Math.atan2(Math.sin(e.a - a), Math.cos(e.a - a))) > 0.42))
          ends.push({ a, x: l.x, y: l.y + 0.1, z: l.z });
      }
      const bulbs = [],
        wire = [];
      for (const e of ends) {
        const s = { x: C.x + Math.sin(e.a) * 1.9, y: 10.9, z: C.z + Math.cos(e.a) * 1.9 },
          D = Math.hypot(e.x - s.x, e.z - s.z),
          n = Math.round(D / 0.42),
          sag = D * 0.075,
          f = (t) => [s.x + (e.x - s.x) * t, s.y + (e.y - s.y) * t - sag * 4 * t * (1 - t), s.z + (e.z - s.z) * t];
        let p = f(0);
        for (let i = 1; i <= n; i++) {
          const q = f(i / n);
          wire.push(...p, ...q);
          p = q;
          if (i === n) break;
          const d = [1, 3, 2, 4, 1, 2, 3][i % 7];
          for (let k = 0; k < d; k++) bulbs.push(q[0], q[1] - 0.08 - k * 0.15, q[2]);
        }
      }
      const o = new THREE.Object3D(),
        m = new THREE.InstancedMesh(
          new THREE.OctahedronGeometry(0.034, 0),
          patch(new THREE.MeshBasicMaterial({ color: '#ffd08a' }), {
            key: 'garland',
            color: 'diffuseColor.rgb*=.75+uNight*3.2;',
          }),
          bulbs.length / 3,
        );
      for (let i = 0; i < m.count; i++) {
        o.position.fromArray(bulbs, i * 3);
        o.scale.setScalar(0.8 + r() * 0.5);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.computeBoundingSphere();
      scene.add(m);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
      scene.add(
        new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a241e', transparent: true, opacity: 0.7 })),
      );
      this.ends = ends;
    }
    // where people stop to talk
    this.spots = [
      [11.6, 1.2],
      [6.6, 2.2],
      [14, -1.6],
      [2.6, -3.1],
      [19, 0.6],
    ].map((q) => at(...q));
    this.birds(scene, low ? 12 : 26, r);
  }
  birds(scene, n, r) {
    const body = '#8b919c',
      B = [
        col(new THREE.SphereGeometry(0.075, 8, 6).scale(1, 0.95, 1.9).rotateX(-0.25).translate(0, 0.14, 0), body),
        col(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 0.25, 0.12), '#4c6460'),
        col(new THREE.CylinderGeometry(0.034, 0.055, 0.1, 7).rotateX(0.45).translate(0, 0.2, 0.1), '#5f6f78'),
        col(new THREE.ConeGeometry(0.012, 0.04, 5).rotateX(1.6).translate(0, 0.245, 0.175), '#2b2b2b'),
        col(new THREE.BoxGeometry(0.07, 0.015, 0.13).translate(0, 0.12, -0.18), '#5b6069'),
        ...[-1, 1].map((s) =>
          col(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 4).translate(s * 0.025, 0.045, 0), '#b4543a'),
        ),
      ];
    const W = (s) => {
        const h = new THREE.PlaneGeometry(0.32, 0.15, 4, 1).rotateX(-Math.PI / 2).translate(s * 0.18, 0.16, 0),
          p = h.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const t = Math.max(0, (Math.abs(p.getX(i)) - 0.02) / 0.32);
          p.setZ(i, p.getZ(i) * (1 - t * t * 0.85) - t * 0.07 + 0.02);
        }
        const g = col(h, '#a6acb6');
        g.setAttribute('sw', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
        return g;
      },
      F = B.slice(0, 5).map((g) => {
        g = g.clone();
        g.setAttribute('sw', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
        return g;
      });
    const mk = (g, m) => {
      const o = new THREE.InstancedMesh(g, m, n);
      o.frustumCulled = false;
      o.castShadow = true;
      scene.add(o);
      return o;
    };
    this.sit = mk(mergeGeometries(B), std({ vertexColors: true, roughness: 0.8 }));
    this.air = mk(
      mergeGeometries([...F, W(1), W(-1)]),
      std(
        { vertexColors: true, roughness: 0.8, side: THREE.DoubleSide },
        {
          key: 'pigeon2',
          vHead: 'attribute float sw;',
          vPos: 'if(sw>.5){ float ph=float(gl_InstanceID)*1.7, a=sin(uTime*23.+ph)*.95+.15, s=sign(position.x), w=abs(position.x); transformed.y=.16+sin(a)*w; transformed.x=s*cos(a)*w; }',
        },
      ),
    );
    this.O = new THREE.Object3D();
    this.O.rotation.order = 'YXZ';
    this.r = r;
    this.B = Array.from({ length: n }, (_, i) => {
      const q = this.home(i);
      return { x: q[0], z: q[1], y: 0, a: r() * 6.28, ph: r() * 9, t: 0, up: 0, h: q };
    });
  }
  home(i) {
    const c = i % 3 ? [10.8, -1.2] : [15.5, 1.4],
      a = this.r() * 6.283,
      d = Math.sqrt(this.r()) * 2.4;
    return at(c[0] + Math.cos(a) * d * 1.3, c[1] + Math.sin(a) * d);
  }
  update(dt, pos, time) {
    const far = Math.hypot(pos.x - C.x, pos.z - C.z);
    this.sit.visible = this.air.visible = far < 130;
    if (far > 130) return;
    const o = this.O,
      scare = pos.y < 3;
    this.B.forEach((b, i) => {
      const d = Math.hypot(b.x - pos.x, b.z - pos.z);
      if (!b.up && scare && d < 2.8) {
        for (const q of this.B)
          if (!q.up && Math.hypot(q.x - b.x, q.z - b.z) < 3.2) {
            q.up = 0.01;
            q.t = -Math.hypot(q.x - b.x, q.z - b.z) * 0.09;
            const a = Math.atan2(q.x - pos.x, q.z - pos.z) + (this.r() - 0.5);
            q.vx = Math.sin(a) * 3.5;
            q.vz = Math.cos(a) * 3.5;
            q.h = this.home(q.ph | 0);
            q.T = 9 + this.r() * 6;
          }
      }
      const y0 = this.G.ground(b.x, b.z, 0) + 0.2;
      if (b.up) {
        // up, a turn around the tower, then down to a new place
        b.t += dt;
        if (b.t > 0) {
          const T = b.T,
            k = b.t / T;
          if (k < 0.75) {
            const w = b.t * 1.05 + b.ph,
              R1 = 7 + (b.ph % 4),
              tx = C.x + Math.sin(w) * R1,
              tz = C.z + Math.cos(w) * R1,
              e = Math.min(1, b.t * 0.6) * dt * 1.8;
            const px = b.x,
              pz = b.z;
            b.x += b.vx * dt * Math.max(0, 1 - b.t) + (tx - b.x) * e;
            b.z += b.vz * dt * Math.max(0, 1 - b.t) + (tz - b.z) * e;
            b.y += (6 + (b.ph % 3) - b.y) * dt * 0.9 + (b.t < 0.6 ? dt * 3 : 0);
            b.a = Math.atan2(b.x - px, b.z - pz);
          } else {
            const e = Math.min(1, dt * 2.2),
              px = b.x,
              pz = b.z;
            if (scare && Math.hypot(b.h[0] - pos.x, b.h[1] - pos.z) < 4) {
              b.t = T * 0.3;
              b.h = this.home(i);
            }
            b.x += (b.h[0] - b.x) * e;
            b.z += (b.h[1] - b.z) * e;
            b.y += (0 - b.y) * e;
            if (Math.hypot(b.x - px, b.z - pz) > 0.01) b.a = Math.atan2(b.x - px, b.z - pz);
            if (b.y < 0.12 && k > 0.8) {
              b.up = 0;
              b.y = 0;
            }
          }
        }
      } else {
        const s = Math.sin(time * 0.7 + b.ph * 3);
        if (s > 0.55) {
          b.a += dt * Math.sin(time * 1.3 + b.ph) * 2;
          const x = b.x + Math.sin(b.a) * dt * 0.35,
            z = b.z + Math.cos(b.a) * dt * 0.35;
          if (Math.hypot(x - b.h[0], z - b.h[1]) < 1.6) {
            b.x = x;
            b.z = z;
          } else b.a += dt * 3;
        }
      }
      const peck = b.up
        ? 0
        : Math.max(0, Math.sin(time * 5 + b.ph * 7)) * (Math.sin(time * 0.5 + b.ph) > 0 ? 0.75 : 0.1);
      o.position.set(b.x, y0 + b.y, b.z);
      o.rotation.set(peck, b.a, 0);
      o.scale.setScalar(b.up ? 0 : 1);
      o.updateMatrix();
      this.sit.setMatrixAt(i, o.matrix);
      o.scale.setScalar(b.up ? 1.15 : 0);
      o.updateMatrix();
      this.air.setMatrixAt(i, o.matrix);
    });
    this.sit.instanceMatrix.needsUpdate = this.air.instanceMatrix.needsUpdate = true;
  }
}
