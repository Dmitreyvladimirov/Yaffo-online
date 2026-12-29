// The map as an old chart: parchment, ink outlines, hatched houses, trees drawn one by one, places as small drawings.
// Used by the large map and by the round one. The light of the player's lamps shows on it as gold.
export const INK = {
  paper: '#e6d2a4',
  land: '#efdfb6',
  ink: '#2e1d10',
  soft: '#6b4a2b',
  red: '#8f2a1c',
  gold: '#d98a1e',
  green: '#5f6a35',
};
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const canvas = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
};
let tiles;
export const patterns = () =>
  (tiles ||= {
    paper: canvas(512, 512, (g, w) => {
      g.fillStyle = INK.paper;
      g.fillRect(0, 0, w, w);
      const r = rnd(11),
        wrap = (f) => {
          for (const x of [-w, 0, w])
            for (const y of [-w, 0, w]) {
              g.save();
              g.translate(x, y);
              f();
              g.restore();
            }
        };
      for (let i = 0; i < 46; i++) {
        const x = r() * w,
          y = r() * w,
          R = 30 + r() * 90,
          k = r() < 0.5,
          a = 0.05 + r() * 0.09;
        wrap(() => {
          const q = g.createRadialGradient(x, y, 0, x, y, R);
          q.addColorStop(0, `rgba(${k ? '120,72,28' : '255,244,214'},${a})`);
          q.addColorStop(1, 'rgba(150,100,50,0)');
          g.fillStyle = q;
          g.fillRect(x - R, y - R, R * 2, R * 2);
        });
      }
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = `rgba(80,45,15,${r() * 0.13})`;
        g.fillRect(r() * w, r() * w, 1 + r() * 2, 1);
      }
      for (let i = 0; i < 9; i++) {
        const x = r() * w,
          y = r() * w;
        g.fillStyle = 'rgba(70,38,12,.2)';
        g.beginPath();
        g.arc(x, y, 0.8 + r() * 2.2, 0, 7);
        g.fill();
      }
    }),
    hatch: canvas(48, 48, (g) => {
      g.strokeStyle = INK.ink;
      g.lineWidth = 0.9;
      const r = rnd(5);
      for (let i = -48; i < 48; i += 4.8) {
        g.globalAlpha = 0.3 + r() * 0.3;
        g.beginPath();
        g.moveTo(i, 48);
        g.lineTo(i + 48, 0);
        g.stroke();
      }
    }),
    tree: canvas(64, 64, (g) => {
      const r = rnd(3);
      for (const [x, y, s] of [
        [16, 18, 8],
        [46, 12, 6.5],
        [34, 40, 9],
        [8, 50, 6.5],
        [56, 48, 7],
      ]) {
        g.fillStyle = 'rgba(95,106,53,.4)';
        g.beginPath();
        g.arc(x, y, s, 0, 7);
        g.fill();
        g.strokeStyle = INK.green;
        g.lineWidth = 1.1;
        g.beginPath();
        for (let i = 0; i <= 9; i++) {
          const a = (i / 9) * 6.283,
            q = s * (0.86 + 0.2 * r());
          g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        g.stroke();
        g.beginPath();
        g.moveTo(x + s * 0.2, y + s * 0.6);
        g.lineTo(x + s * 0.9, y + s * 0.15);
        g.stroke();
      }
    }),
  });
// outlines in metres, prepared once
const path = (polys) => {
  const p = new Path2D();
  for (const q of polys)
    for (const r of q) {
      for (let i = 0; i < r.length; i += 2) i ? p.lineTo(r[i] / 10, r[i + 1] / 10) : p.moveTo(r[0] / 10, r[1] / 10);
      p.closePath();
    }
  return p;
};
export const prepare = (w, B) => ({
  side: path(w.side),
  parks: path(w.parks),
  house: path(B.map((b) => [b[6]])),
  tram: w.tram.map((l) => {
    const p = new Path2D();
    for (let i = 0; i < l.length; i += 2) i ? p.lineTo(l[i] / 10, l[i + 1] / 10) : p.moveTo(l[0] / 10, l[1] / 10);
    return p;
  }),
});
// draws the land; g already works in metres, k = pixels per metre
export function land(g, P, k, [ax, az, bx, bz]) {
  const T = patterns(),
    pat = (t, s) => {
      const p = g.createPattern(t, 'repeat');
      p.setTransform(new DOMMatrix().scale(s / k));
      return p;
    };
  g.fillStyle = INK.land;
  g.globalAlpha = 0.55;
  g.fillRect(ax, az, bx - ax, bz - az);
  g.globalAlpha = 1; // streets stay the lightest
  g.fillStyle = 'rgba(178,132,74,.2)';
  g.fill(P.side, 'evenodd');
  g.strokeStyle = INK.soft;
  g.lineWidth = 0.7 / k;
  g.globalAlpha = 0.5;
  g.stroke(P.side);
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(120,130,70,.16)';
  g.fill(P.parks, 'evenodd');
  g.fillStyle = pat(T.tree, Math.max(0.5, Math.min(1, k / 2.2)));
  g.fill(P.parks, 'evenodd');
  // houses: a wash, slanting strokes, a firm outline and a second one as shade to the south-east
  g.save();
  g.translate(1.6 / k, 1.8 / k);
  g.strokeStyle = INK.ink;
  g.globalAlpha = 0.55;
  g.lineWidth = 1.5 / k;
  g.stroke(P.house);
  g.restore();
  g.fillStyle = '#d3b27c';
  g.fill(P.house, 'evenodd');
  g.fillStyle = pat(T.hatch, k > 1.2 ? 1 : 0.7);
  g.fill(P.house, 'evenodd');
  g.strokeStyle = INK.ink;
  g.lineWidth = (k > 3 ? 1.5 : 1) / k;
  g.stroke(P.house);
  for (const p of P.tram) {
    g.strokeStyle = INK.red;
    g.lineWidth = Math.max(1.5, 5 / k > 1.5 ? 4.6 / k : 1.5);
    g.setLineDash([1 / k, 5 / k]);
    g.stroke(p);
    g.setLineDash([]);
    g.lineWidth = 1.2 / k;
    g.stroke(p);
  }
}
// small drawings for the places; the origin is the foot of the building, s = height in pixels
export function icon(g, id, x, y, s, done) {
  g.save();
  g.translate(x, y);
  g.scale(s / 40, s / 40);
  g.lineWidth = 1.7;
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = INK.ink;
  const F = done ? '#ffcf6e' : '#f7e9c6',
    box = (a, b, c, d, f = F) => {
      g.fillStyle = f;
      g.beginPath();
      g.rect(a, b, c, d);
      g.fill();
      g.stroke();
    },
    tri = (...p) => {
      g.fillStyle = F;
      g.beginPath();
      p.forEach((q) => g.lineTo(...q));
      g.closePath();
      g.fill();
      g.stroke();
    },
    arch = (a, b, r, h) => {
      g.fillStyle = done ? '#e07c1a' : '#6b4a2b';
      g.beginPath();
      g.moveTo(a - r, b);
      g.lineTo(a - r, b - h);
      g.arc(a, b - h, r, Math.PI, 0);
      g.lineTo(a + r, b);
      g.closePath();
      g.fill();
    };
  if (done) {
    const q = g.createRadialGradient(0, -16, 2, 0, -16, 46);
    q.addColorStop(0, 'rgba(255,170,50,.75)');
    q.addColorStop(1, 'rgba(255,170,50,0)');
    g.fillStyle = q;
    g.fillRect(-46, -62, 92, 92);
  }
  if (id === 'clock') {
    box(-9, -16, 18, 16);
    box(-7, -33, 14, 17);
    g.fillStyle = '#fff6da';
    g.beginPath();
    g.arc(0, -25, 4.6, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, -28);
    g.lineTo(0, -25);
    g.lineTo(2.4, -24);
    g.stroke();
    tri([-8, -33], [0, -45], [8, -33]);
    arch(0, 0, 3.6, 5);
  } else if (id === 'post') {
    box(-20, -24, 40, 24);
    box(-20, -27, 40, 3);
    for (const a of [-13, -4.5, 4.5, 13]) arch(a, 0, 2.8, 9);
    for (const a of [-13, -4.5, 4.5, 13]) box(a - 1.6, -21, 3.2, 4.5, '#6b4a2b');
  } else if (id === 'alhambra') {
    box(-17, -24, 34, 24);
    box(-5, -38, 10, 38);
    for (const a of [-2, 2]) {
      g.beginPath();
      g.moveTo(a, -35);
      g.lineTo(a, -12);
      g.stroke();
    }
    arch(0, 0, 3.4, 5);
    arch(-11, 0, 2.6, 6);
    arch(11, 0, 2.6, 6);
  } else if (id === 'rashid' || id === 'nabil') {
    box(-18, -25, 36, 25);
    box(-20, -14, 40, 4, done ? '#e07c1a' : '#8f2a1c');
    for (const a of [-12, 0, 12]) arch(a, 0, 3, 5);
    g.beginPath();
    g.moveTo(0, -31);
    g.lineTo(-7, -25);
    g.moveTo(0, -31);
    g.lineTo(7, -25);
    g.stroke();
    g.fillStyle = F;
    g.beginPath();
    g.arc(0, -31, 3.4, 0, 7);
    g.fill();
    g.stroke();
  } else if (id === 'market') {
    tri([-16, -8], [0, -24], [16, -8]);
    box(-12, -8, 24, 8);
    g.beginPath();
    g.arc(-8, 4, 5, 3.4, 6);
    g.arc(8, 4, 5, 3.4, 6);
    g.stroke();
  } else if (id === 'beacon') {
    g.beginPath();
    g.moveTo(-4, 0);
    g.lineTo(0, -9);
    g.lineTo(4, 0);
    g.stroke();
    g.fillStyle = F;
    g.beginPath();
    g.moveTo(-10, -16);
    g.quadraticCurveTo(0, -4, 10, -16);
    g.closePath();
    g.fill();
    g.stroke();
    if (done) {
      g.fillStyle = '#e07c1a';
      g.beginPath();
      g.moveTo(-6, -17);
      g.quadraticCurveTo(-7, -26, 0, -33);
      g.quadraticCurveTo(7, -26, 6, -17);
      g.closePath();
      g.fill();
      g.stroke();
    }
  } else if (id === 'stop') {
    g.fillStyle = INK.red;
    g.beginPath();
    g.arc(0, 0, 9, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#f7e9c6';
    g.fillRect(-4.5, -5, 9, 8);
    g.fillStyle = INK.red;
    g.fillRect(-3, -3.5, 2.4, 3);
    g.fillRect(0.6, -3.5, 2.4, 3);
  } else {
    box(-14, -26, 28, 26);
    tri([-16, -26], [0, -36], [16, -26]);
    for (const a of [-8, 0, 8]) arch(a, -14, 2.2, 3);
    arch(0, 0, 3.2, 5);
  }
  g.restore();
}
// a pair of shoe prints; a = heading, 0 is up
export function feet(g, x, y, a, s, alpha, col = INK.ink) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.globalAlpha = Math.max(0, Math.min(1, alpha));
  g.fillStyle = col;
  for (const q of [-1, 1]) {
    const X = q * s * 0.42,
      Y = q * s * 0.38;
    g.beginPath();
    g.ellipse(X, Y - s * 0.2, s * 0.27, s * 0.46, q * 0.12, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(X * 0.95, Y + s * 0.5, s * 0.2, s * 0.2, 0, 0, 7);
    g.fill();
  }
  g.restore();
}
export function rose(g, x, y, r, a = 0, north = 'N') {
  // compass rose, a = turn of the map
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = INK.ink;
  g.lineWidth = 1;
  g.beginPath();
  g.arc(0, 0, r * 0.62, 0, 7);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r * 0.57, 0, 7);
  g.stroke();
  for (let i = 0; i < 16; i++) {
    g.save();
    g.rotate((i * Math.PI) / 8);
    const l = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.72 : r * 0.5,
      w = l * (i % 4 ? 0.1 : 0.13);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(s * w, -l * 0.26);
      g.lineTo(0, -l);
      g.closePath();
      g.fillStyle = s > 0 ? (i ? INK.ink : INK.red) : '#f3e3bd';
      g.fill();
      g.stroke();
    }
    g.restore();
  }
  g.fillStyle = INK.red;
  g.font = `400 ${r * 0.36}px "Yeseva One",Georgia,serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(north, 0, -r * 1.22);
  g.restore();
}
// the land for the round map, two pixels per metre
export function chart(w, B, area) {
  const [ax, az, bx, bz] = area,
    k = 2,
    P = prepare(w, B);
  return canvas(Math.ceil((bx - ax) * k), Math.ceil((bz - az) * k), (g, W, H) => {
    g.fillStyle = g.createPattern(patterns().paper, 'repeat');
    g.fillRect(0, 0, W, H);
    g.setTransform(k, 0, 0, k, -ax * k, -az * k);
    land(g, P, k, area);
  });
}
