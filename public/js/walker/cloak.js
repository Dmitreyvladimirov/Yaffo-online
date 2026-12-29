// The hero's cloak: cut wide and gathered at the neck, so that it falls in folds by itself. Legs and arms push it, the air lifts it.
// Points of a net are moved with position based dynamics in fixed steps; the drawn surface is a smooth sheet through them.
import * as THREE from 'three';
import { std, canvasTex, U } from '../env.js';

const NX = 37,
  NY = 15,
  SX = 2,
  SY = 2,
  MX = (NX - 1) * SX + 1,
  MY = (NY - 1) * SY + 1,
  N = NX * NY,
  HOLD = 3,
  LEN = 1.2,
  FOLDS = 9,
  V3 = THREE.Vector3,
  H = 1 / 60,
  ITER = 5;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  mix = (a, b, k) => a + (b - a) * k,
  ease = (x) => {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  };
const wool = () =>
  canvasTex(
    256,
    256,
    (g, w, h) => {
      const d = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const t = ((x + y * 2) % 8) / 8,
            v = 196 + 34 * Math.sin(t * 6.283) + (Math.random() - 0.5) * 60,
            i = (y * w + x) * 4;
          d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
          d.data[i + 3] = 255;
        }
      g.putImageData(d, 0, 0);
    },
    true,
  );
// the hem: a branch of orange blossom sewn in old gold; red is the thread, green the fruit, blue the height of the stitches
const hem = () =>
  canvasTex(
    512,
    256,
    (g, w, h) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      const stitch = (pts, r, c) => {
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1],
            [x1, y1] = pts[i],
            L = Math.hypot(x1 - x0, y1 - y0),
            n = Math.max(1, L / 2.2),
            a = Math.atan2(y1 - y0, x1 - x0) + 1.05;
          for (let k = 0; k < n; k++) {
            const x = x0 + ((x1 - x0) * k) / n,
              y = y0 + ((y1 - y0) * k) / n,
              s = 0.72 + Math.random() * 0.28;
            g.strokeStyle = `rgba(${(c[0] * 255 * s) | 0},${(c[1] * 255 * s) | 0},${(255 * s) | 0},1)`;
            g.lineWidth = 1.7;
            g.beginPath();
            g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
            g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            g.stroke();
          }
        }
      };
      const wave = Array.from({ length: 65 }, (_, i) => [i * 8, 128 + Math.sin((i / 64) * Math.PI * 4) * 38]);
      for (const dx of [0])
        stitch(
          wave.map((p) => [p[0] + dx, p[1]]),
          4,
          [1, 0],
        );
      const leaf = (x, y, a, l) => {
        for (const s of [-1, 0, 1])
          stitch(
            Array.from({ length: 9 }, (_, i) => {
              const u = i / 8,
                q = Math.sin(u * Math.PI) * l * 0.24 * s;
              return [x + Math.cos(a) * u * l - Math.sin(a) * q, y + Math.sin(a) * u * l + Math.cos(a) * q];
            }),
            3.4 * (s ? 1 : 1.3),
            [1, 0],
          );
      };
      const fruit = (x, y, r) => {
          for (let q = r; q > 1; q -= 3)
            stitch(
              Array.from({ length: 19 }, (_, i) => [
                x + Math.cos((i / 18) * 6.283) * q,
                y + Math.sin((i / 18) * 6.283) * q,
              ]),
              3,
              [0.75, 1],
            );
        },
        bloom = (x, y) => {
          for (let k = 0; k < 5; k++) leaf(x, y, k * 1.257 + 0.3, 20);
        };
      for (let i = 0; i < 4; i++) {
        const x = i * 128 + 32,
          up = i % 2 ? 1 : -1,
          y = 128 - up * 38;
        for (const o of [-w, 0, w]) {
          leaf(x + o - 14, y, -up * 2.2 + (up > 0 ? Math.PI : Math.PI), 46);
          leaf(x + o + 12, y, up * 0.75, 46);
          leaf(x + o + 40, 128, -up * 0.9, 40);
          if (i % 2) bloom(x + o + 8, y + up * -44);
          else {
            stitch(
              [
                [x + o, y],
                [x + o + 4, y + up * 30],
              ],
              3,
              [1, 0],
            );
            fruit(x + o + 6, y + up * 46, 17);
          }
        }
      }
      for (const y of [14, 24, 232, 242])
        stitch(
          [
            [0, y],
            [w, y],
          ],
          5,
          [1, 0],
        );
    },
    true,
  );

export class Cloak {
  // person: { m, b }; col: { value: Color } of the cloth
  constructor(scene, person, col) {
    this.me = person;
    const B = (n) => person.b.find((b) => b.name === 'Bip01_' + n);
    this.B = Object.fromEntries(
      [
        'Neck',
        'Spine2',
        'Spine',
        'Pelvis',
        'L_UpperArm',
        'R_UpperArm',
        'L_Forearm',
        'R_Forearm',
        'L_Hand',
        'R_Hand',
        'L_Thigh',
        'R_Thigh',
        'L_Calf',
        'R_Calf',
        'L_Foot',
        'R_Foot',
      ].map((n) => [n, B(n)]),
    );
    this.W = Object.fromEntries(Object.keys(this.B).map((k) => [k, new V3()]));
    this.p = new Float32Array(N * 3);
    this.o = new Float32Array(N * 3);
    this.nr = new Float32Array(N * 3);
    this.k0 = new Float32Array(NX * HOLD * 3);
    this.k1 = new Float32Array(NX * HOLD * 3);
    this.acc = 0;
    this.reset = true;
    this.cap = [];
    this.base = new V3();
    this.fly = false;
    this.gust = 0;
    // lengths of the cut: narrow at the neck, more than three metres round the hem
    this.rx = Array.from({ length: NY }, (_, j) =>
      mix(0.017, 0.092, ease((j / (NY - 1)) * 1.02) * 0.35 + (j / (NY - 1)) * 0.65),
    );
    this.ry = LEN / (NY - 1);
    const n = MX * MY,
      ix = [],
      uv = new Float32Array(n * 2);
    for (let j = 0; j < MY; j++)
      for (let i = 0; i < MX; i++) {
        uv[(j * MX + i) * 2] = i / (MX - 1);
        uv[(j * MX + i) * 2 + 1] = j / (MY - 1);
        if (i + 1 < MX && j + 1 < MY) {
          const a = j * MX + i;
          ix.push(a, a + MX, a + 1, a + 1, a + MX, a + MX + 1);
        }
      }
    const g = (this.g = new THREE.BufferGeometry());
    this.fp = new Float32Array(n * 3);
    this.fn = new Float32Array(n * 3);
    this.fo = new Float32Array(n);
    g.setIndex(ix);
    g.setAttribute('position', new THREE.BufferAttribute(this.fp, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.fn, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aFold', new THREE.BufferAttribute(this.fo, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const map = wool(),
      hm = hem();
    this.mat = std(
      { side: THREE.DoubleSide, roughness: 0.92, bumpMap: map, bumpScale: 1.1 },
      {
        key: 'cloak2',
        uniforms: {
          uFwd: { value: (this.fwd = new V3(0, 0, 1)) },
          uCloak: col,
          uWool: { value: map },
          uHem: { value: hm },
        },
        vHead: 'attribute float aFold; varying float vFold; varying vec2 vC;',
        vMain:
          'vC=uv; vFold=aFold; { vec4 q=projectionMatrix*(mvPosition+vec4(0.,0.,.012,0.)); gl_Position.z=q.z/q.w*gl_Position.w; } // the jacket may press into the cloth by a finger, never show through it\n',
        fHead:
          'varying float vFold; varying vec2 vC; uniform vec3 uCloak,uFwd; uniform sampler2D uWool,uHem; float gSew;',
        // outside: heavy wool, darker in the folds, with a sewn border; inside: copper satin
        color: `gSew=0.; { float w=texture2D(uWool,vC*vec2(26.,11.)).r; vec3 wo=uCloak*(.34+.34*w); float f=gl_FrontFacing?vFold:-vFold; float ao=clamp(1.+f*1.5,.38,1.22);
        if(gl_FrontFacing){ float e=min(vC.x,1.-vC.x)*2.9; vec2 q=vec2(vC.x*8.,(vC.y-.845)/.125); vec2 q2=vec2(vC.y*4.6,(e-.012)/.075); bool side=e<.09&&vC.y<.845; vec3 s=side?(q2.y>0.&&q2.y<1.?texture2D(uHem,q2).rgb:vec3(0.)):(q.y>0.&&q.y<1.?texture2D(uHem,q).rgb:vec3(0.)); float a=smoothstep(.18,.5,s.r)*step(.0,vC.y-.02); vec3 th=mix(vec3(.50,.32,.10),vec3(.62,.23,.05),s.g)*(.45+.75*s.b); wo=mix(wo,th,a); gSew=a; }
        else { float sat=max(smoothstep(.76,.84,vC.y),smoothstep(-.45,.1,dot(normalize(vViewPosition),(viewMatrix*vec4(uFwd,0.)).xyz))); wo=mix(wo*.62,vec3(.20,.068,.028)*(.75+.5*w),sat); } // from behind, a fold that turns over shows wool, or it reads as an orange slit; the lining is for the front and the hem
        diffuseColor.rgb=wo*ao; }`,
        emissive: `{ float nv=1.-abs(dot(normal,normalize(vViewPosition))); totalEmissiveRadiance+=diffuseColor.rgb*(.04+.5*nv*nv*nv+gSew*.25*uNight); }`,
      },
    );
    this.mat.defines = { ...this.mat.defines, USE_UV: '' };
    map.repeat.set(26, 11);
    this.m = new THREE.Mesh(g, this.mat);
    this.m.frustumCulled = false;
    this.m.castShadow = this.m.receiveShadow = true;
    scene.add(this.m);
    this.hood(col, map);
  }
  // the hood lies on the back in soft folds, a clasp holds the neck
  hood(col, map) {
    const A = 64,
      R = 24,
      P = [],
      UVs = [],
      F = [],
      ix = [],
      gap = 0.42;
    for (let j = 0; j <= R; j++)
      for (let i = 0; i <= A; i++) {
        const u = i / A,
          t = Math.PI + (u - 0.5) * (Math.PI * 2 - gap * 2),
          back = ease(((1 - Math.cos(t)) / 2) * 1.25 - 0.2),
          side = Math.abs(Math.sin(t)),
          v = j / R,
          front = 1 - back;
        // section: a thin roll round the neck, then the hood itself, a flat sack that hangs down the back in loops
        const w0 = 0.017 + back * 0.016 + side * 0.006,
          w = Math.min(1, v / 0.42),
          d = Math.max(0, v - 0.42) / 0.58,
          a = Math.PI * (1.05 - w * 1.1);
        let r = 0.088 + w0 + Math.cos(a) * w0,
          y = Math.sin(a) * (0.026 + back * 0.012);
        const drop = 0.022 + ease(back * 1.15 - 0.15) * 0.15 + Math.pow(back, 9) * 0.055,
          off = Math.abs((t - Math.PI) / 1.5);
        y -= d * drop;
        r += (Math.sin(Math.min(1, d * 1.12) * Math.PI) * 0.034 + d * 0.02) * back + d * 0.012;
        const loop =
            Math.sin((d * 2.6 + off * off * 1.5) * Math.PI) *
            0.0085 *
            back *
            Math.min(1, d * 5) *
            Math.min(1, (1 - d) * 6),
          f = loop + Math.sin(t * 9 + v * 3) * 0.003 * (1 - d);
        r += f;
        y += f * 0.4;
        P.push(
          Math.sin(t) * r * 1.16,
          y + Math.abs(Math.cos(t)) * 0.0 - front * 0.022,
          Math.cos(t) * r * (Math.cos(t) > 0 ? 0.92 : 1.02),
        );
        UVs.push(0.3 + u * 0.24, v * 0.16 + 0.3);
        F.push(clamp(f * 34 - (v < 0.16 ? 0.4 : 0) - (Math.abs(v - 0.45) < 0.05 ? 0.16 * back : 0), -0.6, 0.3));
        if (i < A && j < R) {
          const k = j * (A + 1) + i;
          ix.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2));
    g.setAttribute('aFold', new THREE.Float32BufferAttribute(F, 1));
    g.setIndex(ix);
    g.computeVertexNormals();
    this.hd = new THREE.Group();
    const m = new THREE.Mesh(g, this.mat);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    this.hd.add(m);
    const brass = std(
        { color: '#8d6426', roughness: 0.34, metalness: 0.85 },
        { key: 'clasp', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.1;' },
      ),
      stone = std(
        { color: '#c2500e', roughness: 0.12 },
        { key: 'clasp', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*.35;' },
      ),
      put = (geo, mt, x, y, z, rx = 0) => {
        const o = new THREE.Mesh(geo, mt);
        o.position.set(x, y, z);
        o.rotation.x = rx;
        o.castShadow = true;
        this.hd.add(o);
        return o;
      };
    for (const s of [-1, 1]) {
      put(
        new THREE.CylinderGeometry(0.02, 0.023, 0.008, 20).rotateX(Math.PI / 2),
        brass,
        s * 0.057,
        -0.03,
        0.122,
        -0.25,
      );
      put(new THREE.TorusGeometry(0.0165, 0.0028, 8, 24), brass, s * 0.057, -0.03, 0.127, -0.25);
      put(new THREE.SphereGeometry(0.0095, 14, 10).scale(1, 1, 0.6), stone, s * 0.057, -0.03, 0.127, -0.25);
    }
    const c = new THREE.CatmullRomCurve3(
        [
          [-0.05, -0.034, 0.13],
          [-0.025, -0.054, 0.138],
          [0, -0.06, 0.14],
          [0.025, -0.054, 0.138],
          [0.05, -0.034, 0.13],
        ].map((q) => new V3(...q)),
      ),
      n = 15;
    for (let i = 0; i < n; i++) {
      const q = c.getPointAt((i + 0.5) / n),
        t = c.getTangentAt((i + 0.5) / n),
        o = put(new THREE.TorusGeometry(0.0046, 0.0012, 5, 10).scale(1.35, 1, 1), brass, q.x, q.y, q.z);
      o.rotation.set(i % 2 ? 1.2 : -0.3, 0, Math.atan2(t.y, t.x));
    }
    const hd = this.hd;
    Object.defineProperty(hd, 'material', {
      value: {
        get visible() {
          return hd.children[0].visible;
        },
        set visible(v) {
          for (const c of hd.children) c.visible = v;
        },
      },
    });
    this.m.parent.add(hd);
  }
  // rows that the shoulders carry
  held(out) {
    const W = this.W,
      q = this.q;
    for (let j = 0; j < HOLD; j++)
      for (let i = 0; i < NX; i++) {
        const u = (i / (NX - 1)) * 2 - 1,
          th = Math.PI + u * 1.98,
          s = Math.sin(th),
          c = Math.cos(th),
          pl = Math.cos(u * FOLDS * Math.PI),
          e = Math.abs(u);
        const w = Math.max(0.17, this.sw),
          rx = [0.098, w * 0.78, w + 0.064][j] + [0.0, 0.006, 0.016][j] * pl,
          rz = [0.092, 0.13, 0.156][j] + [0.0, 0.006, 0.016][j] * pl,
          y = [0.012, -0.004 - 0.006 * Math.abs(s), -0.056 - 0.036 * Math.abs(s) ** 3][j];
        const x = s * rx,
          z = c * rz * (c > 0 ? 0.8 : 1) - [0.0, 0.012, 0.02][j],
          k = (j * NX + i) * 3;
        T.set(x, y, z).applyQuaternion(q).add(this.nk);
        out[k] = T.x;
        out[k + 1] = T.y;
        out[k + 2] = T.z;
      }
  }
  // follow: how much of the way the air goes with the wearer (1 inside a tram)
  update(dt, fly, ride) {
    const m = this.me.m,
      W = this.W;
    for (const k in this.B) W[k].setFromMatrixPosition(this.B[k].matrixWorld);
    const nk = (this.nk ||= new V3());
    nk.copy(W.Neck);
    nk.y -= 0.012;
    // axes of the upper back: from arm to arm, and up the spine
    const X = AX.subVectors(W.L_UpperArm, W.R_UpperArm),
      Y = AY.subVectors(W.Neck, W.Spine);
    this.sw = X.length() / 2;
    X.normalize();
    Y.addScaledVector(X, -Y.dot(X)).normalize();
    AZ.crossVectors(X, Y);
    (this.q ||= new THREE.Quaternion()).setFromRotationMatrix(MM.makeBasis(X, Y, AZ));
    this.fwd.copy(AZ);
    if (!fly) {
      AZ.y = 0;
    }
    nk.addScaledVector(AZ, -0.012);
    this.hd.position.copy(nk).addScaledVector(Y, 0.012);
    this.hd.quaternion.copy(this.q);
    this.hd.visible = this.m.visible;
    if (this.acc + dt >= H || this.reset) this.k0.set(this.k1);
    this.held(this.k1);
    const P = this.p,
      O = this.o,
      b = m.position,
      d = T2.subVectors(b, this.base),
      a = m.rotation.y;
    let da = a - (this.ang ?? a);
    da = Math.atan2(Math.sin(da), Math.cos(da));
    this.ang = a;
    if (this.reset || d.length() > 2.5 || dt > 0.4) {
      this.reset = false;
      this.lay();
      this.base.copy(b);
      for (let i = 0; i < 45; i++) this.step(H, 0, 1, b.y);
      this.draw();
      return;
    }
    // the air is carried along, or a run would hold the cloak flat out behind; the faster, the more
    const v = d.length() / Math.max(dt, 0.001),
      keep = ride ? 0 : fly ? 2.1 : Math.min(v * 0.4, 1.15),
      f = v > 0.01 ? 1 - keep / Math.max(v, keep) : 1,
      tx = d.x * f,
      ty = d.y * f,
      tz = d.z * f,
      r = da * 0.55,
      cs = Math.cos(r),
      sn = Math.sin(r),
      bx = this.base.x,
      bz = this.base.z;
    for (let i = 0; i < N * 3; i += 3)
      for (const Q of [P, O]) {
        const x = Q[i] - bx,
          z = Q[i + 2] - bz;
        Q[i] = bx + x * cs + z * sn + tx;
        Q[i + 1] += ty;
        Q[i + 2] = bz + z * cs - x * sn + tz;
      }
    this.base.copy(b);
    this.air = this.air || new V3();
    if (v > 0.05) this.air.copy(d).multiplyScalar(-(1 - f) / Math.max(dt, 0.001));
    else this.air.set(0, 0, 0);
    if (!this.fly && fly) this.gust = 1;
    this.fly = fly;
    this.acc = Math.min(this.acc + dt, H * 4);
    const n = Math.floor(this.acc / H);
    this.acc -= n * H;
    for (let i = 0; i < n; i++) this.step(H, (i + 1) / n, ride ? 0 : 1, b.y);
    this.draw();
  }
  lay() {
    const P = this.p,
      O = this.o;
    P.set(this.k1);
    this.k0.set(this.k1);
    for (let j = HOLD; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const k = (j * NX + i) * 3,
          a = ((HOLD - 1) * NX + i) * 3,
          g = 1 + (j - HOLD + 1) * 0.085;
        P[k] = this.nk.x + (this.k1[a] - this.nk.x) * g;
        P[k + 1] = this.k1[a + 1] - (j - HOLD + 1) * this.ry * 0.985;
        P[k + 2] = this.nk.z + (this.k1[a + 2] - this.nk.z) * g;
      }
    O.set(P);
  }
  step(h, u, wind, y0) {
    const P = this.p,
      O = this.o,
      R = this.nr,
      t = U.uTime.value,
      W = this.W,
      A = this.air,
      hh = h * h,
      g = 9.8 * hh * 0.92,
      damp = Math.exp(-h * 1.5),
      G0 = NX * HOLD;
    // normals of the net, for the push of the air
    for (let j = HOLD; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i,
          l = (i ? k - 1 : k) * 3,
          r = (i < NX - 1 ? k + 1 : k) * 3,
          a = (k - NX) * 3,
          b = (j < NY - 1 ? k + NX : k) * 3,
          ux = P[r] - P[l],
          uy = P[r + 1] - P[l + 1],
          uz = P[r + 2] - P[l + 2],
          vx = P[b] - P[a],
          vy = P[b + 1] - P[a + 1],
          vz = P[b + 2] - P[a + 2];
        let x = uy * vz - uz * vy,
          y = uz * vx - ux * vz,
          z = ux * vy - uy * vx;
        const q = 1 / (Math.hypot(x, y, z) || 1);
        R[k * 3] = x * q;
        R[k * 3 + 1] = y * q;
        R[k * 3 + 2] = z * q;
      }
    const wx = (A?.x || 0) + wind * (0.32 * Math.sin(t * 0.7) + 0.16 * Math.sin(t * 1.9 + 1)),
      wz = (A?.z || 0) + wind * (0.26 * Math.sin(t * 0.53 + 2) + 0.14 * Math.sin(t * 2.3)),
      wy = A?.y || 0,
      sp = Math.hypot(wx, wy, wz);
    for (let k = G0; k < N; k++) {
      const q = k * 3,
        i = k % NX,
        j = (k / NX) | 0;
      let vx = (P[q] - O[q]) / h,
        vy = (P[q + 1] - O[q + 1]) / h,
        vz = (P[q + 2] - O[q + 2]) / h;
      const tb = 1 + 0.45 * Math.sin(t * 8.2 - j * 0.8 + i * 0.31) + 0.25 * Math.sin(t * 13.1 - j * 1.1 - i * 0.5),
        ax = wx * tb - vx,
        ay = wy * tb - vy + sp * 0.04,
        az = wz * tb - vz,
        dn = clamp((ax * R[q] + ay * R[q + 1] + az * R[q + 2]) * 5.2, -26, 26);
      O[q] = P[q];
      O[q + 1] = P[q + 1];
      O[q + 2] = P[q + 2];
      const l = Math.hypot(vx, vy, vz),
        s = damp * (l > 7 ? 7 / l : 1);
      P[q] += vx * s * h + (dn * R[q] + ax * 0.5) * hh;
      P[q + 1] += vy * s * h + (dn * R[q + 1] + ay * 0.3) * hh - g;
      P[q + 2] += vz * s * h + (dn * R[q + 2] + az * 0.5) * hh;
    }
    const K0 = this.k0,
      K1 = this.k1;
    for (let i = 0; i < G0 * 3; i++) {
      O[i] = P[i];
      P[i] = K0[i] + (K1[i] - K0[i]) * u;
    }
    const ry = this.ry,
      rx = this.rx,
      dia = (this.dia ||= rx.map((x) => Math.hypot(x, ry)));
    const con = (a, b, d, s) => {
      const x = P[b] - P[a],
        y = P[b + 1] - P[a + 1],
        z = P[b + 2] - P[a + 2],
        l = Math.sqrt(x * x + y * y + z * z) || 1e-6,
        wa = a < G0 * 3 ? 0 : b < G0 * 3 ? 1 : 0.5,
        f = ((l - d) / l) * s,
        fa = f * wa,
        fb = f * (b < G0 * 3 ? 0 : 1 - wa);
      P[a] += x * fa;
      P[a + 1] += y * fa;
      P[a + 2] += z * fa;
      P[b] -= x * fb;
      P[b + 1] -= y * fb;
      P[b + 2] -= z * fb;
    };
    // the body: trunk, arms and legs as round bars
    const C = (this.C ||= []);
    let n = 0;
    const bar = (a, b, ra, rb) => {
      const c = (C[n++] ||= new Float32Array(9));
      c[0] = a.x;
      c[1] = a.y;
      c[2] = a.z;
      c[3] = b.x - a.x;
      c[4] = b.y - a.y;
      c[5] = b.z - a.z;
      c[6] = ra;
      c[7] = rb;
      c[8] = 1 / (c[3] * c[3] + c[4] * c[4] + c[5] * c[5] + 1e-9);
    };
    bar(W.Pelvis, W.Spine2, 0.165, 0.16);
    for (const s of ['L_', 'R_']) {
      bar(W[s + 'UpperArm'], W[s + 'Forearm'], 0.092, 0.07);
      bar(W[s + 'Forearm'], W[s + 'Hand'], 0.062, 0.052);
      bar(W[s + 'Thigh'], W[s + 'Calf'], 0.115, 0.09);
      bar(W[s + 'Calf'], W[s + 'Foot'], 0.088, 0.075);
    }
    for (let it = 0; it < ITER; it++) {
      for (let j = HOLD; j < NY; j++) {
        const r = rx[j],
          D = dia[j];
        for (let i = 0; i < NX; i++) {
          const k = (j * NX + i) * 3;
          con(k - NX * 3, k, ry, 1);
          if (i) {
            con(k - 3, k, r, 0.9);
            con(k - NX * 3 - 3, k, D, 0.25);
            con(k - NX * 3, k - 3, D, 0.25);
          }
          if (i > 1) {
            const x = P[k] - P[k - 6],
              y = P[k + 1] - P[k - 5],
              z = P[k + 2] - P[k - 4];
            if (x * x + y * y + z * z < r * r * 2.2) con(k - 6, k, r * 1.5, 0.22);
          }
          if (j > HOLD) con(k - NX * 6, k, ry * 1.96, 0.12);
        }
      }
      if (it % 2 === 0)
        for (let k = G0 * 3; k < N * 3; k += 3)
          for (let c = 0; c < n; c++) {
            const c0 = C[c],
              x = P[k] - c0[0],
              y = P[k + 1] - c0[1],
              z = P[k + 2] - c0[2],
              s = clamp((x * c0[3] + y * c0[4] + z * c0[5]) * c0[8], 0, 1),
              dx = x - c0[3] * s,
              dy = y - c0[4] * s,
              dz = z - c0[5] * s,
              l2 = dx * dx + dy * dy + dz * dz,
              r = c0[6] + (c0[7] - c0[6]) * s;
            if (l2 < r * r) {
              const l = Math.sqrt(l2) || 1e-5,
                f = (r - l) / l;
              P[k] += dx * f;
              P[k + 1] += dy * f;
              P[k + 2] += dz * f;
            }
          }
    }
    // every strip stays on its own side: the middle behind the back, the edges beside the arms; without this a jump could throw a strip to the front for good
    const ax = AX,
      fx = this.fwd.x,
      fy = this.fwd.y,
      fz = this.fwd.z,
      S = W.Spine;
    for (let k = G0; k < N; k++) {
      const q = k * 3,
        i = k % NX,
        u = (i / (NX - 1)) * 2 - 1,
        e = Math.abs(u),
        x = P[q] - S.x,
        y = P[q + 1] - S.y,
        z = P[q + 2] - S.z;
      if (e < 0.62) {
        const d = x * fx + y * fy + z * fz,
          lim = y > -0.12 ? -0.09 : -0.05 + Math.min(0.11, -y * 0.16);
        if (d > lim) {
          const f = (lim - d) * 0.5;
          P[q] += fx * f;
          P[q + 1] += fy * f;
          P[q + 2] += fz * f;
        }
      }
      if (e > 0.3) {
        const s = u > 0 ? -1 : 1,
          d = (x * ax.x + y * ax.y + z * ax.z) * s,
          lim = e > 0.5 && y > -0.1 ? 0.1 : -0.06;
        if (d < lim) {
          const f = (lim - d) * s * 0.5;
          P[q] += ax.x * f;
          P[q + 1] += ax.y * f;
          P[q + 2] += ax.z * f;
        }
      }
    }
    // and the hem hangs below what is above it, unless the wearer flies
    if (!this.fly)
      for (let j = HOLD; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          const q = (j * NX + i) * 3,
            r = q - NX * 6,
            d = P[q + 1] - P[r + 1] + ry * 0.25;
          if (d > 0) {
            P[q + 1] -= d * 0.2;
            P[r + 1] += j > HOLD + 1 ? d * 0.1 : 0;
          }
        }
    // neighbours keep their order round the body, so the cloth cannot stay tangled
    for (let j = HOLD; j < NY; j++)
      for (let i = 3; i < NX - 2; i++) {
        const q = (j * NX + i) * 3,
          r = q - 6,
          d = (P[q] - P[r]) * ax.x + (P[q + 1] - P[r + 1]) * ax.y + (P[q + 2] - P[r + 2]) * ax.z,
          m = Math.abs((i / (NX - 1)) * 2 - 1) < 0.72 ? -0.004 : 0.06;
        if (d > m) {
          const f = (m - d) * 0.22;
          P[q] += ax.x * f;
          P[q + 1] += ax.y * f;
          P[q + 2] += ax.z * f;
          P[r] -= ax.x * f;
          P[r + 1] -= ax.y * f;
          P[r + 2] -= ax.z * f;
        }
      }
    // the cloth does not stretch: no point hangs lower than its thread allows
    for (let k = G0; k < N; k++) {
      const i = k % NX,
        j = (k / NX) | 0,
        a = ((HOLD - 1) * NX + i) * 3,
        q = k * 3,
        x = P[q] - P[a],
        y = P[q + 1] - P[a + 1],
        z = P[q + 2] - P[a + 2],
        l = Math.hypot(x, y, z),
        L = (j - HOLD + 1) * ry * 1.015;
      if (l > L) {
        const f = L / l;
        P[q] = P[a] + x * f;
        P[q + 1] = P[a + 1] + y * f;
        P[q + 2] = P[a + 2] + z * f;
      }
      if (P[q + 1] < y0 + 0.035) {
        P[q + 1] = y0 + 0.035;
        O[q] += (P[q] - O[q]) * 0.5;
        O[q + 2] += (P[q + 2] - O[q + 2]) * 0.5;
      }
    }
  }
  // twice as fine as the net, through all of its points; normals and the depth of the folds come with it
  draw() {
    const P = this.p,
      F = this.fp,
      M = this.fn,
      D = this.fo,
      at = (i, n) => (i < 0 ? 0 : i >= n ? n - 1 : i);
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const a = (j * NX + i) * 3,
          o = (j * SY * MX + i * SX) * 3;
        F[o] = P[a];
        F[o + 1] = P[a + 1];
        F[o + 2] = P[a + 2];
        if (i < NX - 1) {
          const l = (j * NX + at(i - 1, NX)) * 3,
            r = a + 3,
            s = (j * NX + at(i + 2, NX)) * 3;
          for (let c = 0; c < 3; c++) F[o + 3 + c] = (P[a + c] + P[r + c]) * 0.5625 - (P[l + c] + P[s + c]) * 0.0625;
        }
      }
    const L = MX * 3;
    for (let j = 0; j < NY - 1; j++) {
      const y = j * SY,
        a = y * L,
        b = (y + 2) * L,
        l = at(y - 2, MY) * L,
        s = Math.min(y + 4, MY - 1) * L,
        o = (y + 1) * L;
      for (let c = 0; c < L; c++) F[o + c] = (F[a + c] + F[b + c]) * 0.5625 - (F[l + c] + F[s + c]) * 0.0625;
    }
    for (let j = 0; j < MY; j++)
      for (let i = 0; i < MX; i++) {
        const k = (j * MX + i) * 3,
          l = i ? k - 3 : k,
          r = i < MX - 1 ? k + 3 : k,
          a = j ? k - L : k,
          b = j < MY - 1 ? k + L : k,
          ux = F[r] - F[l],
          uy = F[r + 1] - F[l + 1],
          uz = F[r + 2] - F[l + 2],
          vx = F[b] - F[a],
          vy = F[b + 1] - F[a + 1],
          vz = F[b + 2] - F[a + 2];
        const x = vy * uz - vz * uy,
          y = vz * ux - vx * uz,
          z = vx * uy - vy * ux,
          q = 1 / (Math.hypot(x, y, z) || 1);
        M[k] = x * q;
        M[k + 1] = y * q;
        M[k + 2] = z * q;
        const l2 = Math.max(0, i - 3),
          r2 = Math.min(MX - 1, i + 3),
          g = (j * MX + l2) * 3,
          h = (j * MX + r2) * 3;
        D[k / 3] =
          i < 3 || i > MX - 4
            ? 0
            : clamp(
                ((F[k] - (F[g] + F[h]) / 2) * M[k] +
                  (F[k + 1] - (F[g + 1] + F[h + 1]) / 2) * M[k + 1] +
                  (F[k + 2] - (F[g + 2] + F[h + 2]) / 2) * M[k + 2]) *
                  14,
                -0.6,
                0.35,
              );
      }
    const A = this.g.attributes;
    A.position.needsUpdate = A.normal.needsUpdate = A.aFold.needsUpdate = true;
  }
}
const T = new V3(),
  T2 = new V3(),
  AX = new V3(),
  AY = new V3(),
  AZ = new V3(),
  MM = new THREE.Matrix4();
