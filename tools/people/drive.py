import asyncio,sys,http.server,threading,functools,json
from playwright.async_api import async_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def translate_path(s,p):
        p=p.split('?')[0]
        return '/tmp/dl/rb/f'+p[3:] if p.startswith('/rb/') else super().translate_path(p)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8141),functools.partial(H,directory='./work/build/people'));threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page();pg.on('pageerror',lambda e:print('ERR',str(e)[:600]));pg.on('console',lambda m:print('LOG',m.text[:400]) if m.type=='error' and 'load resource' not in m.text else None)
        await pg.goto('http://127.0.0.1:8141/conv.html');await pg.wait_for_function('window.ready')
        r=await pg.evaluate(open(sys.argv[1]).read())
        if isinstance(r,dict) and 'files' in r:
            import base64
            for n,d in r.pop('files').items(): open(n,'wb').write(base64.b64decode(d))
        print(json.dumps(r,indent=0)[:9000]);await b.close()
asyncio.run(main())
