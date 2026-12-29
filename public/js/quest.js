// The goal: seven great lanterns at seven real places. Each keeps a picture of the moment you lit it, and the old cinema shows them as a film.
import * as THREE from 'three';
import { patch } from './env.js';
import { skin } from './skin.js';
import { lanternGeo, brass } from './hero.js';
import { PLACES } from './landmarks.js';

export class Quest {
  constructor(scene, G, lm, ru, venue) {
    this.ru = ru;
    this.venue = venue;
    this.shots = {};
    this.found = new Set();
    this.play = 0;
    const beam = patch(
      new THREE.MeshBasicMaterial({
        color: '#ffb45a',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
      {
        key: 'beam',
        vHead: 'varying float vY; varying vec3 vNw;',
        vMain: 'vY=uv.y; vNw=normal;',
        fHead: 'varying float vY; varying vec3 vNw;',
        color:
          'float bf=abs(dot(normalize(vNw.xz),normalize(vFogW.xz))); diffuseColor.a*=(1.-vY)*(1.-vY)*smoothstep(0.,.025,vY)*bf*bf*bf*.34;',
      },
    );
    beam.defines = { USE_UV: '' };
    const body = lanternGeo(),
      metal = brass();
    this.R = PLACES.map((p) => {
      const e = p.id === 'rashid' ? venue.f : lm.at[p.id],
        v = new THREE.Vector3();
      for (const d of [5.5, 4.5, 6.5, 3.5, 8])
        for (const s of [0, 3, -3, 6, -6]) {
          if (v.y) continue;
          const x = e.x + e.nx * d - e.nz * s,
            z = e.z + e.nz * d + e.nx * s;
          if (G.at(x, z) === 0) {
            v.set(x, 1, z);
          }
        }
      if (!v.y) v.set(e.x + e.nx * 5, 1, e.z + e.nz * 5);
      G.collide(v, 0.6);
      v.y = 0;
      // the great lantern of the place: dark until its riddle is solved and the player lights it
      const g = new THREE.Group();
      g.position.copy(v);
      const r = new THREE.Group(),
        b = new THREE.Mesh(body, metal),
        c = new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 14, 10).scale(1, 1.5, 1),
          new THREE.MeshBasicMaterial({ color: '#17323a' }),
        );
      r.add(b, c);
      r.scale.setScalar(4.4);
      r.position.y = 2.7;
      g.add(r);
      const q = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 60, 18, 1, true).translate(0, 34.6, 0), beam);
      g.add(q);
      scene.add(g);
      return { p, g, r, c, beam: q, x: v.x, z: v.z, e };
    });
    this.cv = document.createElement('canvas');
    this.cv.width = 1024;
    this.cv.height = 432;
    this.c = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    venue.screen.material.map = this.tex;
    venue.screen.material.needsUpdate = true;
    this.idle();
  }
  left() {
    return this.R.filter((r) => !this.found.has(r.p.id));
  }
  nearest(p) {
    let b = null;
    for (const r of this.left()) {
      const d = Math.hypot(r.x - p.x, r.z - p.z);
      if (!b || d < b.d) b = { r, d };
    }
    return b;
  }
  update(t) {
    for (const r of this.R) {
      r.beam.visible = false;
      /* the light over the next place belongs to stroll.js */ r.r.rotation.y = t * 0.5;
      r.r.position.y = 2.7 + Math.sin(t * 1.4 + r.x) * 0.14;
    }
  }
  take(r) {
    this.found.add(r.p.id);
    r.beam.visible = false;
    r.c.material.color.set('#ffb14d').multiplyScalar(2.6);
    this.idle();
  }
  shot(id, src) {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 324;
    const W = src.width,
      H = src.height,
      k = Math.min(W / 768, H / 324),
      w = 768 * k,
      h = 324 * k;
    c.getContext('2d').drawImage(src, (W - w) / 2, (H - h) / 2, w, h, 0, 0, 768, 324);
    this.shots[id] = c;
  }
  text(t, y, s, col = '#fff3d6') {
    const c = this.c;
    c.font = `400 ${s}px "Secular One",Rubik,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = col;
    c.fillText(t, 512, y, 960);
  }
  idle() {
    const c = this.c,
      n = this.found.size;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#3a2440';
    if (skin.plain) {
      c.fillStyle = '#d9d6cd';
      c.fillRect(0, 0, 1024, 432);
      this.tex.needsUpdate = true;
      return;
    }
    c.fillRect(0, 0, 1024, 432);
    this.text(this.ru ? 'Город ещё спит' : 'The city still sleeps', 130, 78);
    this.text(this.ru ? `Большие фонари: ${n} из 7` : `Great lanterns: ${n} of 7`, 235, 50, '#ffc85a');
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.arc(512 + (i - 3) * 74, 330, 25, 0, 7);
      c.lineWidth = 7;
      c.strokeStyle = '#ffc85a';
      i < n ? ((c.fillStyle = '#ffc85a'), c.fill()) : c.stroke();
    }
    this.tex.needsUpdate = true;
  }
  // draws one moment of the film, returns true when it has run once
  film(dt) {
    if ((this.acc = (this.acc || 0) + dt) < 1 / 14) return false;
    this.play += this.acc;
    this.acc = 0;
    const c = this.c,
      L = 4.6,
      t = this.play,
      T = 3 + 7 * L + 5;
    let u = t % T;
    const j = () => (Math.random() - 0.5) * 2.4;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#17101a';
    c.fillRect(0, 0, 1024, 432);
    if (u < 3) {
      c.fillStyle = '#cdbfa6';
      c.fillRect(0, 0, 1024, 432);
      c.fillStyle = '#a8987f';
      c.beginPath();
      c.moveTo(512, 216);
      c.arc(512, 216, 700, -1.57, -1.57 + (u % 1) * 6.283);
      c.fill();
      c.strokeStyle = '#2b2036';
      c.lineWidth = 6;
      for (const r of [150, 175]) {
        c.beginPath();
        c.arc(512, 216, r, 0, 7);
        c.stroke();
      }
      this.text(String(3 - (u | 0)), 228, 230, '#2b2036');
    } else if (u < 3 + 7 * L) {
      u -= 3;
      const i = (u / L) | 0,
        k = (u % L) / L,
        p = PLACES[i],
        s = this.shots[p.id],
        z = 1.04 + k * 0.09;
      c.save();
      c.translate(512 + j(), 216 + j());
      c.scale(z, z);
      c.filter = 'sepia(.5) contrast(1.08) saturate(1.15)';
      if (s) c.drawImage(s, -512, -216, 1024, 432);
      c.filter = 'none';
      c.restore();
      const g = c.createLinearGradient(0, 270, 0, 432);
      g.addColorStop(0, '#0000');
      g.addColorStop(1, '#170a1ee6');
      c.fillStyle = g;
      c.fillRect(0, 270, 1024, 162);
      this.text(p[this.ru ? 'ru' : 'en'][0], 350, 52);
      this.text([p.past.y, p.past[this.ru ? 'ru' : 'en'][0]].filter(Boolean).join(' · '), 401, 28, '#ffc85a');
      c.fillStyle = `rgba(23,16,26,${Math.max(0, 1 - k * 9, k * 9 - 8)})`;
      c.fillRect(0, 0, 1024, 432);
    } else {
      this.text(this.ru ? 'Конец' : 'The End', 165, 110);
      this.text('סוף · النهاية', 275, 58, '#ffc85a');
    }
    c.fillStyle = '#fff';
    c.globalAlpha = 0.35;
    for (let i = 0; i < 5; i++) c.fillRect(Math.random() * 1024, Math.random() * 432, 2, 2 + Math.random() * 7);
    if (Math.random() < 0.35) c.fillRect(Math.random() * 1024, 0, 1, 432);
    c.globalAlpha = 1;
    this.tex.needsUpdate = true;
    return t > T - 5;
  }
}
