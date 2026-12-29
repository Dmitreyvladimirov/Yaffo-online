// What you see through a shop window: a room with depth, goods by trade, a seller and customers.
// Every trade is one path-traced interior kept as three flat layers (room, counter, window display). The shader of the
// glass itself looks up where the view ray meets each layer, so an open shop adds no triangles and no draw calls.
import * as THREE from 'three';
import { kindOf } from './wares.js';
import { skin } from './skin.js';

// order of the tiles in img/shops/*.webp, 5 x 5. A window can name its trade: Front.pane(x, y, w, h, z, 10 + TRADES.indexOf('cafe'))
export const TRADES = [
  'fruit',
  'cafe',
  'restaurant',
  'bakery',
  'fish',
  'meat',
  'sweets',
  'gifts',
  'dress',
  'shoes',
  'gems',
  'carpet',
  'hair',
  'pharmacy',
  'garage',
  'furniture',
  'art',
  'books',
  'pets',
  'hardware',
  'office',
  'hookah',
  'lamps',
  'grocery',
  'fabric',
];
const FROM = {
  tea: 'cafe',
  soup: 'restaurant',
  potion: 'pharmacy',
  wood: 'furniture',
  bolt: 'hardware',
  quill: 'office',
};
const MORE = [
  ['hookah', /נרגיל|קליאן|שישה|טבק|hookah|shisha/i],
  ['lamps', /תאורה|מנורות|lighting/i],
  ['grocery', /מכולת|מכלת|מינימרקט|סופר|קיוסק|פיצוציה|^מזון$|market/i],
  ['fabric', /בדים|טקסטיל|וילונ|fabric/i],
  ['hair', /מספרה|מספרת/],
];
// the register calls some places just "shop": the inside of those is our guess, mixed so that neighbours differ
const GUESS = ['gifts', 'carpet', 'lamps', 'hookah', 'fabric', 'furniture', 'grocery', 'books'];
export const tradeOf = (s, i = 0) => {
  const m = MORE.find((q) => q[1].test(s[5]));
  if (m) return m[0];
  if (/^חנות$/.test(s[5])) return GUESS[(i * 5 + (s[6] % 7)) % GUESS.length];
  const k = kindOf(s);
  return k === 'gifts' && skin.plain ? 'hardware' : k && (FROM[k] || k);
}; // in the ordinary look the pavement in front of such a shop shows buckets and brooms

// the moving figures of the passers-by, also used behind the upper windows (main.js fills them in)
export const INSIDE = { uCast: { value: null }, uCastN: { value: new THREE.Vector2(0, 0) } };
const blank = () => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  t.needsUpdate = true;
  return t;
};
export const SHOPS = {
  uShopR: { value: blank() },
  uShopF: { value: blank() },
  uShopK: { value: blank() },
  uShopB: { value: new THREE.Vector4(0, 0, 1, 1) },
  uCast: INSIDE.uCast,
  uCastN: INSIDE.uCastN,
};
const CELL = 2,
  REACH = 8;
export function openShops(w, low) {
  // a map of the town, one texel per 2 m: which trade is nearest, and where its sign hangs
  const X = w.signs.map((s) => s[0] / 10),
    Z = w.signs.map((s) => s[1] / 10),
    x0 = Math.min(...X) - 12,
    z0 = Math.min(...Z) - 12,
    W = Math.ceil((Math.max(...X) + 12 - x0) / CELL),
    H = Math.ceil((Math.max(...Z) + 12 - z0) / CELL),
    D = new Uint8Array(W * H * 4),
    best = new Float32Array(W * H).fill(REACH);
  w.signs.forEach((s, n) => {
    const t = tradeOf(s, n),
      k = t ? TRADES.indexOf(t) + 1 : s[4] === 9 || s[4] === 7 ? 255 : 0;
    if (!k) return;
    const x = X[n],
      z = Z[n],
      i0 = Math.floor((x - x0 - REACH) / CELL),
      j0 = Math.floor((z - z0 - REACH) / CELL),
      nx = Math.sin(s[2]),
      nz = Math.cos(s[2]);
    for (let j = Math.max(0, j0); j <= Math.min(H - 1, j0 + REACH + 1); j++)
      for (let i = Math.max(0, i0); i <= Math.min(W - 1, i0 + REACH + 1); i++) {
        const cx = x0 + (i + 0.5) * CELL,
          cz = z0 + (j + 0.5) * CELL,
          dx = x - cx,
          dz = z - cz,
          off = Math.abs(dx * nx + dz * nz),
          d = Math.hypot(dx, dz) + off * 0.8,
          q = j * W + i;
        if (d >= best[q]) continue;
        best[q] = d;
        D.set([k, Math.round(128 + dx * 12), Math.round(128 + dz * 12), (n * 73) % 255], q * 4);
      }
  });
  const t = new THREE.DataTexture(D, W, H);
  t.needsUpdate = true;
  SHOPS.uShopK.value = t;
  SHOPS.uShopB.value.set(x0, z0, CELL, 0);
  for (const [u, f] of [
    ['uShopR', 'rooms'],
    ['uShopF', 'fronts'],
  ])
    new THREE.TextureLoader().load(`img/shops/${f}${low ? '-s' : ''}.webp`, (q) => {
      q.colorSpace = THREE.SRGBColorSpace;
      q.anisotropy = 1;
      q.minFilter = THREE.LinearMipmapLinearFilter;
      SHOPS[u].value = q;
    });
}

export const SHOP_CAST = 'uniform sampler2D uCast; uniform vec2 uCastN;';
export const SHOP_GLSL = `uniform sampler2D uShopR, uShopF, uShopK; uniform vec4 uShopB;
  // x trade (-1 no sign near, 254 shut), yz where the sign hangs, w seed
  vec4 shopAt(vec2 p){ vec2 c=floor((p-uShopB.xy)/uShopB.z); ivec2 i=ivec2(c), n=textureSize(uShopK,0); if(i.x<0||i.y<0||i.x>=n.x||i.y>=n.y) return vec4(-1.,p,.5); vec4 t=floor(texelFetch(uShopK,i,0)*255.+.5); if(t.x<.5) return vec4(-1.,p,.5); return vec4(t.x-1.,uShopB.xy+(c+.5)*uShopB.z+(t.yz-128.)/12.,t.w/255.); }
  // the pictures were taken from 6 m in front of the glass; f: 0 the counter layer, 1 the window display, in the two halves of one sheet
  vec2 shopUV(float k,vec2 p,float z){ float f=6./(6.+z); vec2 q=vec2(p.x*f/4.4+.5,(p.y-1.5)*f/3.+.5); return vec2((mod(k,5.)+clamp(q.x,.004,.996))/5.,1.-(floor(k/5.)+1.-clamp(q.y,.006,.994))/5.); }
  vec4 shopPic(sampler2D s,float k,vec2 p,float z,float px){ float f=6./(6.+z); float l=clamp(log2(max(px*f*float(textureSize(s,0).x)/22.,1.)),0.,4.5); return textureLod(s,shopUV(k,p,z),l); }
  void shopLay(inout vec3 c,float k,vec2 p,float z,float px,float half_){ if(abs(p.x)*6./(6.+z)>2.19||p.y<0.||p.y>3.) return; vec2 uv=shopUV(k,p,z); uv.x=(uv.x+half_)*.5; float f=6./(6.+z), l=clamp(log2(max(px*f*float(textureSize(uShopF,0).y)/15.,1.)),0.,4.5); vec4 m=textureLod(uShopF,uv,l); c=mix(c,m.rgb,smoothstep(.12,.88,m.a)); }
  void shopWho(inout vec3 c,vec2 p,float s,float px,float light){ float sg=fract(s*3.1)>.5?1.:-1.; p.x*=sg; if(uCastN.x<1.||abs(p.x)>.6||p.y>2.22||p.y<.02) return; float k=floor(fract(s*7.77)*uCastN.y*.999), a=uTime*6.5+s*31., F=uCastN.x-1., f=abs(mod(a,2.*F)-F), f0=min(floor(f),F-1.); vec2 q=vec2(p.x/1.245+.5,1.-(k+1.-p.y/2.25)/uCastN.y); float l=log2(max(px*85.,1.));
    vec4 m=mix(textureLod(uCast,vec2((f0+q.x)/uCastN.x,q.y),l),textureLod(uCast,vec2((f0+1.+q.x)/uCastN.x,q.y),l),f-f0); c=mix(c,m.rgb/max(m.a,.05)*light,smoothstep(.25,.7,m.a)); }
  // o: metres on the glass, x from the middle of the room to the right, y from the ground; d: the view ray per metre of depth
  vec3 shopIn(vec2 o,vec2 d,float h,float k,float s,float px,float dist){ if(textureSize(uShopR,0).x<9) return vec3(.12,.1,.08); float sy=max(1.,h/3.); o.y/=sy; d.y/=sy; o.x=clamp(o.x,-2.19,2.19); float g=px/max(dist,.5);
    float tx=((d.x>0.?2.2:-2.2)-o.x)/(d.x>0.?max(d.x,1e-3):min(d.x,-1e-3)), ty=((d.y>0.?3.:0.)-o.y)/(d.y>0.?max(d.y,1e-3):min(d.y,-1e-3)), t=max(0.,min(3.6,min(tx,ty)));
    vec3 c=shopPic(uShopR,k,o+d*t,t,px+g*t).rgb; if(dist>60.) return c; float a=fract(s*17.3), b=fract(s*41.7), e=fract(s*29.1); vec2 p;
    bool who=dist<26.; // people are drawn only near: they cost most
    p=o+d*2.45; if(who&&t>2.4) shopWho(c,p-vec2(mix(-.9,1.2,a)+.12*sin(uTime*.23+s*40.),0.),s,px+g*2.45,1.1);
    if(t>1.5) shopLay(c,k,o+d*1.8,1.8,px+g*1.8,0.);
    p=o+d*1.15; if(who&&b>.3&&t>1.1) shopWho(c,p-vec2(mix(-1.5,1.4,b)+.1*sin(uTime*.19+s*9.),0.),s+.37,px+g*1.15,1.05); if(who&&e>.6&&t>1.1) shopWho(c,p-vec2(mix(-1.5,1.4,b)+(b>.65?-.75:.75),0.),s+.71,px+g*1.15,1.05);
    shopLay(c,k,o+d*.4,.4,px,1.); return c; }
  // the same room behind all windows that share a sign; c: middle of this window, r: its right hand, w: its width
  vec3 shopView(float k,vec4 a,vec2 c,vec2 r,vec2 o,vec2 d,float w,float h,float px,float dist){ float s=max(1.,w/4.3), x=dot(c-a.yz,r), n=floor(x/4.4+.5), m=max(0.,2.18-w*.5/s); x=clamp(x-n*4.4,-m,m); return shopIn(vec2(x+o.x/s,o.y),vec2(d.x/s,d.y),h,k,fract(a.w+n*.381),px,dist); }
`;
