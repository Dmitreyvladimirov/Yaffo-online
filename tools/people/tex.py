# One texture per person: body on the left, head top right, hair cards bottom right.
from PIL import Image, ImageFilter, ImageDraw, ImageChops
import numpy as np, glob, os, random, sys
A='/tmp/dl/rb/f/Assets/Avatars/Adults/';O='./work/site/img/people/';os.makedirs(O,exist_ok=True)
def one(c):
    t=lambda k:(glob.glob(A+c+'/Textures/*'+k+'.tga') or [None])[0]
    hero=c=='Male_Adult_01';S=1024 if hero else 512
    b=Image.open(t('body_color')).convert('RGB').resize((1024,1024),Image.LANCZOS)
    if hero:b=shirt(b)
    b=b.resize((S,S),Image.LANCZOS);h=Image.open(t('head_color')).convert('RGB').resize((S//2,S//2),Image.LANCZOS)
    im=Image.new('RGBA',(S*3//2,S),(0,0,0,255));im.paste(b,(0,0));im.paste(h,(S,0))
    if t('opacity_color'):
        o=Image.open(t('opacity_color')).convert('RGBA');a=np.array(o.resize((S//2,S//2),Image.LANCZOS));m=a[...,3]>100
        mean=a[m][:,:3].mean(0).astype(np.uint8);a[~m,:3]=mean;im.paste(Image.fromarray(a),(S,S//2))
    im.save(O+c+'.webp',quality=86,method=4,exact=True)
    if hero:
        q=Image.new('RGB',(S*3//2,S),(128,128,255));q.paste(Image.open(t('body_normal')).convert('RGB').resize((S,S)),(0,0));q.paste(Image.open(t('head_normal')).convert('RGB').resize((S//2,S//2)),(S,0));q.save(O+c+'_n.webp',quality=84)
def shirt(b):
    # keep the folds of the scanned shirt, replace its stripes with the floral print
    k=1024/700;a=np.asarray(b).astype(np.float32);lum=a.mean(2)
    f=Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(3));sh=np.asarray(f).astype(np.float32)/205
    p=Image.new('RGB',(2048,2048),'#ee4a7f');d=ImageDraw.Draw(p);r=random.Random(5);import math
    def flower(x,y,R,col,ang,mid):
        for i in range(5):
            w=ang+i*2*math.pi/5;pts=[]
            for j in range(24):
                q=j/24*2*math.pi;u=R*.55+math.cos(q)*R*.5;v=math.sin(q)*R*.3;pts.append((x+u*math.cos(w)-v*math.sin(w),y+u*math.sin(w)+v*math.cos(w)))
            d.polygon(pts,fill=col)
        d.ellipse((x-R*.17,y-R*.17,x+R*.17,y+R*.17),fill=mid)
    for i in range(260):
        x,y,w,l=r.random()*2048,r.random()*2048,r.random()*6.3,60+r.random()*50;q=[]
        for j in range(20):
            s=j/19;q.append((s,math.sin(s*math.pi)*.2))
        q+=[(s,-v) for s,v in q[::-1]];d.polygon([(x+l*(s*math.cos(w)-v*math.sin(w)),y+l*(s*math.sin(w)+v*math.cos(w))) for s,v in q],fill=r.choice(['#12807f','#0f6a70','#c22a63']))
    for i in range(190): flower(r.random()*2048,r.random()*2048,46+r.random()*30,r.choice(['#ffd9a0','#fff1de','#ff9a4f','#fff1de']),r.random()*6,r.choice(['#ff9a2f','#d92f62']))
    p=np.asarray(p.resize((1024,1024),Image.LANCZOS)).astype(np.float32);m=Image.new('L',(1024,1024),0);d=ImageDraw.Draw(m)
    for q in ((205,0,455,571),(0,288,209,409),(455,288,700,409)): d.rectangle([v*k for v in q],fill=255)
    d.ellipse([v*k for v in (318,283,386,342)],fill=0)
    m=np.asarray(m)[...,None]/255.;out=a*(1-m)+np.clip(p*np.clip(sh,.25,1.12)[...,None],0,255)*m
    # teal shoes, lighter shorts
    s=Image.new('L',(1024,1024),0);d=ImageDraw.Draw(s)
    for q in ((138,470,282,700),(388,470,532,700)): d.rectangle([v*k for v in q],fill=255)
    sat=(a.max(2)-a.min(2));sk=(sat>34);s=(np.asarray(s)>0)&~sk&(lum<150);out[s]=np.clip(a[s]*1.0*np.array([.45,1.5,1.5])+np.array([0,42,40]),0,255)
    z=np.zeros((1024,1024),bool);z[:int(168*k),:int(205*k)]=1;z[:int(168*k),int(460*k):]=1;out[z]=np.clip(a[z]*1.22+18,0,255)
    return Image.fromarray(out.astype(np.uint8))
from concurrent.futures import ProcessPoolExecutor
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:list(e.map(one,'Female_Adult_10 Male_Adult_19 Male_Adult_21 Male_Adult_15 Male_Adult_05 Medical_Male_03 Business_Female_01'.split()))
