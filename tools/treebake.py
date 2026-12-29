import asyncio,base64,http.server,threading,functools,shutil
from playwright.async_api import async_playwright
from PIL import Image,ImageFilter
S='./work/site-jaffa3';NM='./public/vendor/three/';shutil.copy('treebake.html',S+'/treebake.html')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8190),functools.partial(H,directory=S)).serve_forever,daemon=True).start()
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page(viewport=dict(width=2048,height=1024))
        g.on('console',lambda m:print(m.text[:500]) if m.type=='error' else None);g.on('pageerror',lambda e:print('ERR',e))
        async def r(rt):
            u=rt.request.url
            await (rt.fulfill(path=NM+u.split('three@0.180.0/')[1],content_type='text/javascript') if 'three@' in u else rt.continue_())
        await g.route('**/*',r);await g.goto('http://127.0.0.1:8190/treebake.html');await g.wait_for_function('window.raw',timeout=120000);print(await g.evaluate('tris'))
        im=Image.frombytes('RGBA',(2048,1024),base64.b64decode(await g.evaluate('raw'))).transpose(Image.FLIP_TOP_BOTTOM)
        # bleed colour into the empty pixels so that edges stay green
        a=im.split()[3];rgb=im.convert('RGB');sm=Image.composite(rgb,Image.new('RGB',im.size,(58,74,42)),a.point(lambda v:255 if v>20 else 0));bl=sm.filter(ImageFilter.GaussianBlur(3));o=Image.composite(rgb,bl,a.point(lambda v:255 if v>20 else 0));o.putalpha(a.point(lambda v:min(255,v*2)))
        o.save(S+'/img/trees/far.webp',quality=84,exact=True,method=6);bg=Image.new('RGBA',im.size,(170,196,220,255));bg.alpha_composite(o);bg.convert('RGB').save('/tmp/far.jpg',quality=88);await b.close()
asyncio.run(m())
import os;os.remove(S+'/treebake.html')
