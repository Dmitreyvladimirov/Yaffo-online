# textures and meshes of the post office for the game; run with the site folder as argument
from PIL import Image
import numpy as np, json, base64, sys
H=sys.argv[1]; out={}
e=lambda a,t,k:base64.b64encode((np.array(a)*k).round().astype(t).tobytes()).decode()
for v in 'wd':
    a=np.asarray(Image.open(f'/tmp/bay2/{v}/c.png').convert('RGB')).astype('f4')/255; l=(a@np.array([.3,.59,.11],'f4'))[...,None]; a=l+(a-l)*.52; a=np.clip(a*1.06,0,1)
    Image.fromarray((a*255).astype('u1')).save(f'{H}/img/bay/post_{v}.webp',quality=84)
    r,g,b=Image.open(f'/tmp/bay2/{v}/n.png').convert('RGB').split(); Image.merge('RGB',(r,b,g)).save(f'{H}/img/bay/post_{v}n.webp',quality=86)
    d=json.load(open(f'/tmp/bay2/{v}/bay.json')); out[v]={k:dict(p=e(d[k]['p'],'<i2',1000),n=e(d[k]['n'],'i1',127),c=e(d[k]['c'],'u1',255)) for k in('wall','bars')}; out.update(W=d['W'],H=d['H'])
json.dump(out,open(H+'/data/bay.json','w'))
