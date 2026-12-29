// The strange lantern on the crossing: it turns the ordinary Jaffa into the magical one and back.
// Two looks never share the memory: the last picture of the old one stays on the screen while the page loads the other, then the new city
// shows through it from the lantern outwards. The camera stands in the same place, and the houses are the same, so only the look changes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std } from './env.js';

export const JUMP = window.JUMP || null,
  KEY = 'jaffa-jump';
const AT = [115.6, -314.6],
  still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Turn {
  constructor(scene, G, magic) {
    this.x = AT[0];
    this.z = AT[1];
    this.k = 0;
    this.go = 0;
    const g = [],
      iron = '#3a3f3c',
      brass = '#8c6a35',
      put = (o, c) => {
        o = o.index ? o.toNonIndexed() : o;
        o.deleteAttribute('uv');
        const q = new THREE.Color(c),
          a = new Float32Array(o.attributes.position.count * 3);
        for (let i = 0; i < a.length; i += 3) a.set([q.r, q.g, q.b], i);
        o.setAttribute('color', new THREE.BufferAttribute(a, 3));
        g.push(o);
      };
    put(
      new THREE.LatheGeometry(
        [
          [0.24, 0],
          [0.24, 0.1],
          [0.17, 0.16],
          [0.15, 0.42],
          [0.19, 0.46],
          [0.19, 0.52],
          [0.09, 0.6],
          [0.065, 1.1],
          [0.055, 2.15],
          [0.1, 2.2],
          [0.1, 2.26],
          [0.05, 2.32],
          [0.05, 2.42],
          [0.17, 2.5],
          [0.17, 2.54],
          [0, 2.55],
        ].map((q) => new THREE.Vector2(...q)),
        20,
      ),
      iron,
    );
    for (let i = 0; i < 8; i++)
      put(new THREE.BoxGeometry(0.018, 1.35, 0.018).translate(0.062, 1.45, 0).rotateY((i * Math.PI) / 4), '#2e3331');
    put(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8).rotateZ(Math.PI / 2).translate(0, 2.12, 0), iron);
    for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.04, 10, 8).translate(s * 0.31, 2.12, 0), brass);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      put(new THREE.CylinderGeometry(0.011, 0.011, 0.56, 6).rotateZ(-0.13).translate(0.2, 2.82, 0).rotateY(a), brass);
    }
    put(new THREE.TorusGeometry(0.17, 0.014, 6, 6).rotateX(Math.PI / 2).translate(0, 2.55, 0), brass);
    put(new THREE.TorusGeometry(0.24, 0.016, 6, 6).rotateX(Math.PI / 2).translate(0, 3.09, 0), brass);
    put(new THREE.ConeGeometry(0.29, 0.26, 6).translate(0, 3.23, 0), iron);
    put(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10).translate(0, 3.39, 0), brass);
    put(new THREE.SphereGeometry(0.045, 10, 8).translate(0, 3.49, 0), brass);
    const m = new THREE.Mesh(
      mergeGeometries(g.map((o) => (o.computeVertexNormals(), o))),
      std({ vertexColors: true, roughness: 0.5, metalness: 0.45 }, { key: 'turnpost' }),
    );
    m.position.set(this.x, 0.16, this.z);
    m.castShadow = true;
    scene.add(m);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.165, 0.52, 6, 1, true),
      std(
        {
          color: '#9fb0ad',
          transparent: true,
          opacity: 0.22,
          roughness: 0.1,
          side: THREE.DoubleSide,
          depthWrite: false,
        },
        { key: 'turnglass' },
      ),
    );
    glass.position.set(this.x, 2.98, this.z);
    glass.rotation.y = Math.PI / 6;
    scene.add(glass);
    // the flame: a drop with a pale core, green in the ordinary city and gold in the magical one
    const col = new THREE.Color(magic ? '#ffb14d' : '#59e0cf');
    this.fire = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 14, 12).scale(1, 1.7, 1),
      new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2) }),
    );
    this.fire.position.set(this.x, 2.92, this.z);
    this.col = col.clone();
    scene.add(this.fire);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const q = c.getContext('2d'),
      r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,.9)');
    r.addColorStop(0.25, 'rgba(255,255,255,.28)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = r;
    q.fillRect(0, 0, 64, 64);
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        color: col,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    this.halo.position.copy(this.fire.position);
    scene.add(this.halo);
    G.circle(this.x, this.z, 0.3, 3.2);
  }
  near(p) {
    return !this.go && p.y < 1.5 && Math.hypot(p.x - this.x, p.z - this.z) < 3.2;
  }
  update(dt, t) {
    if (this.go) this.k = Math.min(1, this.k + dt / 1.1);
    const f = 0.8 + 0.14 * Math.sin(t * 9.1) + 0.1 * Math.sin(t * 23.7 + 2),
      k = this.k * this.k;
    this.fire.scale.setScalar(f * (1 + k * 2));
    this.halo.scale.setScalar(0.9 * f + k * 9);
    this.halo.material.opacity = 0.55 * f + 0.4 * k;
  }
  // where the lantern stands on the screen, 0..1
  spot(cam) {
    const v = this.fire.position.clone().project(cam);
    return v.z < 1 && Math.abs(v.x) < 1.3 && Math.abs(v.y) < 1.3 ? [v.x / 2 + 0.5, 0.5 - v.y / 2] : [0.5, 0.45];
  }
  // cv has just been drawn: keep its picture and open the page again in the other look
  leave(cv, cam, state) {
    state.t0 = Date.now();
    const s = Math.min(1, 1280 / cv.width),
      c = document.createElement('canvas');
    c.width = (cv.width * s) | 0;
    c.height = (cv.height * s) | 0;
    c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height);
    const o = { ...state, at: this.spot(cam), img: c.toDataURL('image/jpeg', 0.82) };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(o));
    } catch {
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ ...o, img: '' }));
      } catch {
        return false;
      }
    }
    window.veil?.(o);
    setTimeout(() => location.reload(), 260);
    return true;
  }
}
// the old picture opens like a pupil; draw() is called for every frame by the game itself
export function reveal(done) {
  const el = document.getElementById('jump');
  if (!el) return done();
  const end = () => {
    el.remove();
    document.body.classList.remove('jump');
    done();
  };
  if (still) {
    end();
    return;
  }
  if (window.veil?.open(end)) return;
  const [u, v] = JUMP.at,
    X = u * innerWidth,
    Y = v * innerHeight,
    R = Math.hypot(Math.max(X, innerWidth - X), Math.max(Y, innerHeight - Y)) + 160,
    ring = el.querySelector('i'),
    pic = el.querySelector('img') || el.querySelector('div'),
    T = 2300;
  let last = 0,
    sum = 0,
    wait = 6; // a slow frame must not swallow the opening: the first frames are left to the new city

  const f = () => {
    const now = performance.now();
    if (wait-- > 0) {
      last = now;
      return requestAnimationFrame(f);
    }
    el.classList.add('open');
    sum += Math.min(50, now - last);
    last = now;
    const t = Math.min(1, sum / T),
      r = R * t * t * (1.6 - 0.6 * t),
      g = (m) => `radial-gradient(circle at ${X}px ${Y}px, ${m})`;
    pic.style.maskImage = pic.style.webkitMaskImage = g(`transparent ${Math.max(0, r - 90)}px, #000 ${r + 1}px`);
    ring.style.background = g(
      `transparent ${Math.max(0, r - 150)}px, ${JUMP.w === 'magic' ? '#ffb14d88' : '#dff3ff88'} ${Math.max(1, r - 40)}px, transparent ${r + 40}px`,
    );
    t < 1 ? requestAnimationFrame(f) : end();
  };
  f();
}
