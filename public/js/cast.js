// The photographer: pictures of the people who walk here, for the windows of the houses and for the news.
import * as THREE from 'three';
import { lib } from './people.js';

/* ---------- the photographer: every sitter turns the head in steps finer than the eye can tell apart, one row of the picture each ---------- */
// wide brims and skullcaps: they tilt the head, everybody else bows
const HELD = new Set(['hasid', 'player', 'singer', 'litvak', 'mage']);
const TILT = new Set(['hasid', 'mage', 'litvak', 'dati', 'student', 'haredit', 'abaya']);
export function photos(renderer, scene, crowd, low) {
  const F = low ? 10 : 16,
    B = low ? 6 : 8,
    S = F + B,
    W = low ? 112 : 176, // F steps of turning the head, then B steps of a greeting
    H = (W * 5) / 4,
    seen = new Set(),
    who = crowd.a
      .map((o) => o.p)
      .filter((p) => !seen.has(p.cast) && seen.add(p.cast))
      .slice(0, low ? 6 : 16),
    N = who.length,
    rows = N,
    c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * rows;
  const g = c.getContext('2d'),
    tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tg = tmp.getContext('2d');
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }),
    px = new Uint8Array(W * H * 4),
    cam = new THREE.PerspectiveCamera(25, W / H, 0.1, 40),
    hid = scene.children.filter((o) => o.visible && !o.isLight),
    clear = renderer.getClearAlpha(),
    auto = renderer.shadowMap.autoUpdate,
    bg = scene.background,
    at = new THREE.Vector3(0, 400, 0);
  hid.forEach((o) => (o.visible = false));
  scene.background = null;
  renderer.setClearAlpha(0);
  renderer.shadowMap.autoUpdate = false;
  const im = new ImageData(W, H),
    id = {},
    lut = new Uint8ClampedArray(256),
    eyes = new Float32Array(S * N * 4),
    e3 = new THREE.Vector3(),
    bone = (q) => 'Bip01_' + q;
  const TONE = [
    ['#7a4a2a', '#1d0f0a'],
    ['#2f5a5c', '#0a191c'],
    ['#6b2a35', '#1c080c'],
    ['#4a5230', '#12160a'],
    ['#4d3a6b', '#110b1f'],
  ];
  who.forEach((p, n) => {
    id[p.cast] = n;
    const m = p.m,
      keep = [m.position.clone(), m.rotation.y, m.visible];
    m.visible = true;
    m.position.copy(at);
    const head = p.b[lib.bones.indexOf('Bip01_Head')],
      X = 0,
      Y = n * H;
    let gain = 0;
    p.pose(0.5, 0, false, true);
    p.pose(0.5, 0, false, true);
    const t0 = p.t,
      B_ = (q) => p.b[lib.bones.indexOf(bone(q))],
      E = [-1, 1].map((s) =>
        new THREE.Vector3(
          s * (p.name.includes('Female') ? 0.03 : 0.032),
          p.name.includes('Female') ? 1.613 : 1.686,
          p.name.includes('Female') ? 0.046 : 0.112,
        ).applyMatrix4(p.m.skeleton.boneInverses[lib.bones.indexOf('Bip01_Head')]),
      );
    for (let f = 0; f < S; f++) {
      const bow = f < F ? 0 : (f - F) / (B - 1),
        u = f < F ? f / (F - 1) : 0.5;
      p.t = t0 + u * 0.5 + bow * 0.16;
      p.pose(0, 0, false, true);
      m.rotation.y = -0.17 + u * 0.26;
      head.rotateX((u - 0.5) * 0.62);
      if (TILT.has(p.cast)) (head.rotateY(bow * 0.34), head.rotateZ(bow * 0.1));
      else (head.rotateZ(bow * 0.2), B_('Spine1')?.rotateZ(bow * 0.26));
      if (p.comp) {
        if (HELD.has(p.cast)) p.after(1);
        else p.comp.visible = false;
      }
      m.updateMatrixWorld(true);
      const v = head.getWorldPosition(new THREE.Vector3());
      if (!f)
        (cam.up.set(0, 1, 0), cam.position.set(at.x, v.y + 0.04, at.z + 2.05), cam.lookAt(at.x, v.y - 0.035, at.z));
      cam.updateMatrixWorld();
      E.forEach((q, i) => {
        e3.copy(q).applyMatrix4(head.matrixWorld).project(cam);
        eyes.set([e3.x / 2 + 0.5, e3.y / 2 + 0.5], (n * S + f) * 4 + i * 2);
      });
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      if (!gain) {
        const l = [];
        for (let i = 0; i < px.length; i += 28) if (px[i + 3] > 200) l.push(Math.max(px[i], px[i + 1], px[i + 2]));
        l.sort((a, b) => a - b);
        gain = Math.min(14, 0.6 / Math.max(0.02, (l[(l.length * 0.985) | 0] || 40) / 255));
        for (let i = 0; i < 256; i++) lut[i] = 255 * Math.min(1, (i / 255) * gain) ** 0.4545;
      }
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = ((H - 1 - y) * W + x) * 4,
            o = (y * W + x) * 4;
          for (let k = 0; k < 3; k++) im.data[o + k] = lut[px[i + k]];
          im.data[o + 3] = px[i + 3];
        }
      tg.putImageData(im, 0, 0);
      const x0 = X + f * W,
        q = g.createRadialGradient(x0 + W * 0.42, Y + H * 0.4, 4, x0 + W / 2, Y + H / 2, H * 0.72),
        t = TONE[n % 5];
      q.addColorStop(0, t[0]);
      q.addColorStop(1, t[1]);
      g.save();
      g.beginPath();
      g.rect(x0, Y, W, H);
      g.clip();
      g.fillStyle = q;
      g.fillRect(x0, Y, W, H);
      g.drawImage(tmp, x0, Y);
      const e = g.createRadialGradient(x0 + W / 2, Y + H * 0.45, H * 0.3, x0 + W / 2, Y + H / 2, H * 0.75);
      e.addColorStop(0, 'rgba(20,8,0,0)');
      e.addColorStop(1, 'rgba(20,8,0,.7)');
      g.fillStyle = e;
      g.fillRect(x0, Y, W, H);
      g.restore();
    }
    m.position.copy(keep[0]);
    m.rotation.y = keep[1];
    m.visible = keep[2];
  });
  renderer.setRenderTarget(null);
  rt.dispose();
  hid.forEach((o) => (o.visible = true));
  scene.background = bg;
  renderer.setClearAlpha(clear);
  renderer.shadowMap.autoUpdate = auto;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const et = new THREE.DataTexture(eyes, S, N, THREE.RGBAFormat, THREE.FloatType);
  et.needsUpdate = true;
  return { tex, eyes: et, id, F, B, S, N, rows, canvas: c };
}
// the same people at full length on a clear ground, talking or playing: they stand behind the windows
export function figures(renderer, scene, crowd, low, clock) {
  const F = low ? 8 : 14,
    H = low ? 128 : 192,
    W = Math.round(H * 0.5533),
    seen = new Set(),
    who = crowd.a
      .map((o) => o.p)
      .filter((p) => !seen.has(p.cast) && seen.add(p.cast))
      .slice(0, low ? 6 : 16),
    c = document.createElement('canvas');
  c.width = W * F;
  c.height = H * who.length;
  const g = c.getContext('2d'),
    rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }),
    px = new Uint8Array(W * H * 4),
    im = new ImageData(W, H),
    lut = new Uint8ClampedArray(256),
    at = new THREE.Vector3(0, 400, 0);
  const cam = new THREE.PerspectiveCamera((2 * Math.atan(1.125 / 7) * 180) / Math.PI, W / H, 0.1, 40),
    hid = scene.children.filter((o) => o.visible && !o.isLight),
    clear = renderer.getClearAlpha(),
    auto = renderer.shadowMap.autoUpdate,
    bg = scene.background,
    t0 = clock.value;
  cam.position.set(at.x, at.y + 1.125, at.z + 7);
  cam.lookAt(at.x, at.y + 1.125, at.z);
  hid.forEach((o) => (o.visible = false));
  scene.background = null;
  renderer.setClearAlpha(0);
  renderer.shadowMap.autoUpdate = false;
  who.forEach((p, n) => {
    const m = p.m,
      keep = [m.position.clone(), m.rotation.y, m.visible, m.scale.x, p.s.visible];
    m.visible = true;
    m.scale.setScalar(1);
    m.position.copy(at);
    m.rotation.y = (n % 2 ? 1 : -1) * 0.3;
    p.pose(0.5, 0, false, true);
    let gain = 0;
    for (let f = 0; f < F; f++) {
      clock.value += 0.13;
      p.pose(0.13, 0, false, true);
      p.after?.(1);
      p.s.visible = false;
      m.updateMatrixWorld(true);
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      if (!gain) {
        const l = [];
        for (let i = 0; i < px.length; i += 12) if (px[i + 3] > 200) l.push(Math.max(px[i], px[i + 1], px[i + 2]));
        l.sort((a, b) => a - b);
        gain = Math.min(14, 0.6 / Math.max(0.02, (l[(l.length * 0.97) | 0] || 40) / 255));
        for (let i = 0; i < 256; i++) lut[i] = 255 * Math.min(1, (i / 255) * gain) ** 0.4545;
      }
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = ((H - 1 - y) * W + x) * 4,
            o = (y * W + x) * 4;
          for (let k = 0; k < 3; k++) im.data[o + k] = lut[px[i + k]];
          im.data[o + 3] = px[i + 3];
        }
      g.putImageData(im, f * W, n * H);
    }
    m.position.copy(keep[0]);
    m.rotation.y = keep[1];
    m.visible = keep[2];
    m.scale.setScalar(keep[3]);
    p.s.visible = keep[4];
  });
  clock.value = t0;
  renderer.setRenderTarget(null);
  rt.dispose();
  hid.forEach((o) => (o.visible = true));
  scene.background = bg;
  renderer.setClearAlpha(clear);
  renderer.shadowMap.autoUpdate = auto;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.premultiplyAlpha = true;
  return { tex, F, N: who.length };
}

// Pictures taken beforehand (build/test/portraits.mjs writes data/cast/): the camera work above took seconds of every start.
// The windows and frames are empty until load() brings the pictures, after the game has opened. When the cast has changed since the
// pictures were taken, or #live is in the address, they are taken on the spot as before.
export function portraits(renderer, scene, crowd, low, clock, skin, put) {
  const seen = new Set(),
    who = crowd.a
      .map((o) => o.p.cast)
      .filter((k) => !seen.has(k) && seen.add(k))
      .slice(0, low ? 6 : 16),
    F = low ? 10 : 16,
    B = low ? 6 : 8,
    S = F + B,
    N = who.length,
    name = `data/cast/${skin.name}-${low ? 'low' : 'high'}`;
  if (/live/.test(location.hash)) {
    const fig = figures(renderer, scene, crowd, low, clock),
      film = photos(renderer, scene, crowd, low);
    put(fig);
    return { film, fig, who, load() {} };
  }
  const c = document.createElement('canvas');
  c.width = c.height = 4;
  const g = c.getContext('2d');
  g.fillStyle = '#1a120c';
  g.fillRect(0, 0, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const eyes = new THREE.DataTexture(new Float32Array(S * N * 4).fill(-9), S, N, THREE.RGBAFormat, THREE.FloatType);
  eyes.needsUpdate = true;
  const film = { tex, eyes, id: Object.fromEntries(who.map((k, i) => [k, i])), F, B, S, N, rows: N, canvas: c };
  const load = async () => {
    try {
      const d = await (await fetch(name + '.json')).json();
      if (d.who.join() !== who.join()) throw Error('the cast has changed, take the portraits again');
      const pic = async (n) => {
        const b = await (await fetch(`${name}-${n}.webp`)).blob();
        return createImageBitmap(b, {
          imageOrientation: 'flipY',
          premultiplyAlpha: n === 'figures' ? 'premultiply' : 'none',
        });
      };
      const ft = new THREE.Texture(await pic('figures'));
      ft.flipY = false;
      ft.colorSpace = THREE.SRGBColorSpace;
      ft.needsUpdate = true;
      renderer.initTexture(ft);
      put({ tex: ft, F: d.F, N: d.N });
      if (skin.plain) return;
      const im = await pic('film');
      tex.dispose();
      tex.image = im;
      tex.flipY = false;
      tex.needsUpdate = true;
      renderer.initTexture(tex);
      eyes.image.data.set(d.eyes);
      eyes.needsUpdate = true;
    } catch (e) {
      console.warn('portraits', e.message);
    }
  };
  return { film, who, load };
}
