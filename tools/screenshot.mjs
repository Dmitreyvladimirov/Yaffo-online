import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [, , jobsF, W = 1100, H = 620, mob = '', lang = 'en-US'] = process.argv,
  SITE = process.env.SITE || process.env.HOME + '/w/site',
  NM = './public/vendor/three/',
  TY = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp' };
const srv = http
  .createServer((q, r) => {
    const f = path.join(SITE, q.url.split('?')[0]);
    fs.readFile(f, (e, d) => {
      r.writeHead(e ? 404 : 200, { 'content-type': TY[path.extname(f)] || 'text/plain' });
      r.end(d);
    });
  })
  .listen(0);
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const c = await b.newContext({
    viewport: { width: +W, height: +H },
    locale: lang,
    ...(mob ? { hasTouch: true, isMobile: true } : {}),
  }),
  p = await c.newPage();
p.setDefaultTimeout(300000);
p.on(
  'console',
  (m) =>
    ['error', 'warning'].includes(m.type()) &&
    !/ERR_FAILED/.test(m.text()) &&
    console.log('LOG', m.text().slice(0, 1500)),
);
p.on('pageerror', (e) => console.log('ERR', e.stack?.slice(0, 900)));
// NANPOW=1: a negative base gives NaN in pow(), as on Apple graphics
if (process.env.NANPOW)
  await p.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype,
      o = P.shaderSource;
    P.shaderSource = function (sh, src) {
      if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER)
        src = src.replace(
          'precision highp int;',
          (m) =>
            m +
            '\nfloat PW(float a,float b){return a<0.?uintBitsToFloat(0x7fc00000u):pow(a,b);} vec3 PW(vec3 a,vec3 b){return vec3(PW(a.x,b.x),PW(a.y,b.y),PW(a.z,b.z));} vec4 PW(vec4 a,vec4 b){return vec4(PW(a.xyz,b.xyz),PW(a.w,b.w));}\n#define pow PW\n',
        );
      return o.call(this, sh, src);
    };
  });
await p.route('**/*', (r) => {
  const u = r.request().url();
  if (u.includes('/npm/three@'))
    return r.fulfill({ path: NM + u.split('three@0.180.0/')[1], contentType: 'text/javascript' });
  return u.includes('127.0.0.1') || /fonts\.g/.test(u) ? r.continue() : r.abort();
});
let t = Date.now();
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html#test${process.env.WORLD || ''}`);
await p.waitForFunction(() => window.game || /Could/.test(document.getElementById('go').textContent));
console.log('boot', Date.now() - t, await p.innerText('#go'));
const run = (g, n, dt = 0.033) => {
  for (let i = 0; i < n; i++) g.step(dt);
  g.camera(0.05);
  g.camera(1);
};
for (const [n, js] of JSON.parse(fs.readFileSync(jobsF))) {
  t = Date.now();
  const r = await p
    .evaluate(
      `(async()=>{const g=window.game,run=(n,dt=.033)=>{for(let i=0;i<n;i++){g.step(dt);g.camera(dt)}};${js}})()`,
    )
    .catch((e) => 'FAIL ' + e.message.slice(0, 700));
  if (typeof r === 'string' && r.startsWith('data:'))
    fs.writeFileSync(process.env.OUT || `/tmp/${n.slice(1)}.jpg`, Buffer.from(r.split(',')[1], 'base64'));
  else if (r !== undefined) console.log(n, JSON.stringify(r));
  if (n[0] !== '-') {
    await p.evaluate(() => {
      game.one();
    });
    await p.screenshot({ path: `/tmp/${n}.jpg`, type: 'jpeg', quality: 86 });
  }
  console.log(n, Date.now() - t, 'ms');
}
await b.close();
srv.close();
