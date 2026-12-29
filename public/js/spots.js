// Real places on the way: a small card beside a shop that a dated open source confirms, with a plain link to Google Maps.
// Nothing is taken from Google: names come from the municipal licences (data/places.json, build/places.py). No key, no request until pressed.
// const s = new Spots(ru); s.update(pos, hide) every frame; G or the button opens the map in a new tab.
const T = {
  en: { go: 'Open in Google Maps', L: 'City licence valid to', O: 'Listed in open data,' },
  ru: { go: 'Открыть в Google Maps', L: 'Лицензия города действует до', O: 'Есть в открытых данных,' },
};
export const mapUrl = (p) =>
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent([p[3], p[6], 'תל אביב יפו'].filter(Boolean).join(', '));
export class Spots {
  constructor(ru) {
    this.t = T[ru ? 'ru' : 'en'];
    this.L = [];
    this.on = null;
    this.w = 0;
    const s = document.createElement('style');
    s.textContent =
      '#spot{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translate(-50%,12px);z-index:6;display:flex;gap:14px;align-items:center;max-width:min(92vw,520px);padding:10px 10px 10px 16px;border-radius:14px;background:rgba(18,22,26,.86);color:#f4f1ea;font:500 14px/1.35 Rubik,system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}#spot.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}#spot b{display:block;font-size:17px;font-weight:700}#spot small{color:#b9c0c4;font-size:12px}#spot a{flex:none;display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:10px;background:#f4f1ea;color:#15181b;text-decoration:none;font-weight:600}#spot a:focus-visible{outline:3px solid #7fc4dc;outline-offset:2px}@media(max-width:520px){#spot{left:12px;right:12px;bottom:auto;top:calc(64px + env(safe-area-inset-top));transform:none;max-width:none;justify-content:space-between}#spot.on{transform:none}#spot a{padding:0 12px}}@media(prefers-reduced-motion:reduce){#spot{transition:none}}';
    document.head.append(s);
    const e = (this.e = document.createElement('div'));
    e.id = 'spot';
    e.innerHTML = '<span><b dir="auto"></b><small></small></span><a target="_blank" rel="noopener noreferrer"></a>';
    document.body.append(e);
    this.a = e.lastChild;
    this.a.textContent = this.t.go;
    this.a.tabIndex = -1;
    e.addEventListener('pointerdown', (q) => q.stopPropagation());
    addEventListener('keydown', (q) => {
      if (q.code === 'KeyG' && this.on && !q.repeat && !q.ctrlKey && !q.metaKey) this.a.click();
    });
    this.ready = fetch('data/places.json')
      .then((r) => r.json())
      .then((l) => {
        this.L = l;
      })
      .catch(() => {});
  }
  update(p, hide) {
    if (this.w++ % 12) return;
    let b = null,
      d = 3.4;
    if (!hide && p.y < 1.5)
      for (const q of this.L) {
        const e = Math.hypot(q[0] + Math.sin(q[2]) * 1.6 - p.x, q[1] + Math.cos(q[2]) * 1.6 - p.z);
        if (e < d) {
          d = e;
          b = q;
        }
      }
    if (b === this.on) return;
    this.on = b;
    this.e.classList.toggle('on', !!b);
    this.a.tabIndex = b ? 0 : -1;
    if (!b) return;
    const y = b[5].split('-');
    this.e.querySelector('b').textContent = b[3];
    this.e.querySelector('small').textContent =
      `${this.t[b[4]]} ${b[4] === 'L' ? y[2] + '.' + y[1] + '.' + y[0] : y[1] + '.' + y[0]}`;
    this.a.href = mapUrl(b);
    this.a.title = 'G';
  }
}
