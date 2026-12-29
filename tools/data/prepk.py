# v4: takes the v3 world and replaces what was guessed with surveyed or photographed data.
#   trees   - canopy outlines of 2024 filled with crowns; kind from the 2016-17 survey; tint from the 2026 aerial photo
#   lamps   - the municipal register of lamp posts
#   signs   - licensed businesses with their registered name and use; house numbers
#   roofs   - aerial photo 2026
import json,math,collections,random,re
import numpy as np
from PIL import Image;Image.MAX_IMAGE_PIXELS=None
from scipy import ndimage as ND
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import prepared,contains_xy
random.seed(5);D='../data-jaffa/';J=lambda n:json.load(open(D+n+'.json'))
ox,oy=34.7583,32.0520;kx=111320*math.cos(math.radians(oy));ky=110950;P=lambda c:((c[0]-ox)*kx,-(c[1]-oy)*ky);q=lambda v:int(round(v*10))
w=json.load(open((__import__('os').environ.get('W3','../site-jaffa2/data'))+'/world.json'));B=[json.loads(l.strip().rstrip(',')) for l in open((__import__('os').environ.get('W3','../site-jaffa2/data'))+'/buildings.json') if l.strip() not in'[]']
x0,z0,x1,z1=[v/10 for v in w['area']]
pg=lambda r:Polygon([(r[i]/10,r[i+1]/10) for i in range(0,len(r),2)]).buffer(0)
# aerial photo resampled to the game's metres, 0.2 m per pixel
S=5;Wd,Hd=int((x1-x0)*S),int((z1-z0)*S);A=Image.open('../ortho/j20.jpg');AW,AH=A.size
m=lambda la:math.asinh(math.tan(math.radians(la)))
Y0,Y1=m(32.0578),m(32.0450);full=np.asarray(A.resize((Wd,Hd),Image.BOX)) # same corners; mercator is linear enough over 1.2 km (error under 5 cm)
from PIL import ImageDraw
def raster(ps):
    im=Image.new('L',(Wd,Hd));d=ImageDraw.Draw(im)
    for p in ps:
        for g in(p.geoms if hasattr(p,'geoms') else [p]):
            d.polygon([((a-x0)*S,(b-z0)*S) for a,b in g.exterior.coords],fill=1)
            for r in g.interiors:d.polygon([((a-x0)*S,(b-z0)*S) for a,b in r.coords],fill=0)
    return np.asarray(im).copy()
bpoly=[pg(b[6]) for b in B];blk=raster([b for b in bpoly if b.area>0]);side=raster([Polygon([(r[i]/10,r[i+1]/10) for i in range(0,len(r),2)],[[(h[i]/10,h[i+1]/10) for i in range(0,len(h),2)] for h in p[1:]]).buffer(0) for p in w['side'] for r in [p[0]]])
bed=raster([pg(p[0]) for p in w['bed']]);bed=ND.binary_dilation(bed,iterations=5)
free=(side>0)&(ND.binary_dilation(blk,iterations=3)==0)&~bed
dF,idx=ND.distance_transform_edt(~free,return_indices=True)
can=[Polygon([P(c) for c in max(x['geometry']['rings'],key=len)]).buffer(0) for x in J('m_canopy')];C=raster(can)>0
SP=[('פיקוס',0),('תאנה',5),('וושינגטוניה',1),('תמר',2),('דקל',1),('אשל',3),('זית',3),('סיגלון',4),('אזדרכת',4),('אלביציה',4),('סיסם',4),('צאלון',4),('מכנף',4),('פלפלון',3),('ברכיטון',5),('מילה',5),('מייש',5),('תות',5),('אלון',5),('קופניון',5),('ספיון',5),('ברוש',6),('הדר',7),('לגוסטרמיה',7)]
ps=[];ks=[]
for x in J('m_trees'):
    g=x.get('geometry')
    if not g or 'x' not in g:continue
    n=x['attributes']['tree_name'] or '';k=next((v for a,v in SP if a in n),5);a,b=P((g['x'],g['y']))
    if x0<a<x1 and z0<b<z1:ps.append((a,b));ks.append(k)
KR=[4.6,1.9,3.6,2.6,3.9,2.7,1.1,1.7];MX=[6.2,2.2,4,4,5.5,4.2,1.4,2.2]
T=[];cov=np.zeros_like(C);yy,xx=np.mgrid[-40:41,-40:41]
def stamp(x,z,r):
    i,j=int((z-z0)*S),int((x-x0)*S);R=int(r*S);a,b,c,d=max(0,i-R),min(Hd,i+R+1),max(0,j-R),min(Wd,j+R+1)
    if a>=b or c>=d:return
    Y,X=np.ogrid[a-i:b-i,c-j:d-j];cov[a:b,c:d]|=(X*X+Y*Y<=R*R)
def tint(x,z,r):
    i,j=int((z-z0)*S),int((x-x0)*S);R=max(2,int(r*S*.7));p=full[max(0,i-R):i+R+1,max(0,j-R):j+R+1].reshape(-1,3).astype(float)
    if not len(p):return 0x808080,0
    L=p.mean(1);p=p[L>=np.percentile(L,45)];c=p.mean(0);lil=((p[:,2]>p[:,1]+3)&(p[:,0]>p[:,1])).mean()
    # hue of the photographed crown relative to an average crown, kept within a plausible range
    ref=np.array([95,103,80.]);t=np.clip(c/ref/(c.mean()/ref.mean()),.78,1.28)*np.clip(c.mean()/ref.mean(),.72,1.22)**.6
    v=np.clip(t*128,40,250).astype(int);return int(v[0])<<16|int(v[1])<<8|int(v[2]),lil
stat=collections.Counter()
def put(x,z,k,r,src):
    if not(x0+2<x<x1-2 and z0+2<z<z1-2):return False
    col,lil=tint(x,z,r)
    if src!='survey' and lil>.45 and 2<r:k=4;col=0xa890c8;stat['lilac']+=1
    i,j=int((z-z0)*S),int((x-x0)*S);stamp(x,z,r*1.05)
    if not free[i,j]:
        if dF[i,j]/S>max(1.2,r*.95):stat['no ground']+=1;return False
        i,j=idx[0][i,j],idx[1][i,j];x,z=x0+j/S,z0+i/S
    T.append([q(x),q(z),k,q(r),col]);stat[src]+=1;return True
# 1. surveyed trees keep their place and kind; the crown is as wide as the outline allows
D0=ND.distance_transform_edt(C)/S
for (x,z),k in zip(ps,ks):
    i,j=int((z-z0)*S),int((x-x0)*S);loc=D0[max(0,i-8):i+9,max(0,j-8):j+9];r=float(loc.max()) if loc.size else 0
    put(x,z,k,min(MX[k],max(.6*KR[k],r)),'survey')
# 2. the rest of every canopy outline is filled with the largest circles that fit
st=STRtree([Point(p) for p in ps]);bou=[LineString([(l[i]/10,l[i+1]/10) for i in range(0,len(l),2)]) for l in w['tram']]
fr=[k for k in ks if k in(0,3,4,5,7)]
for pas in range(9):
    dist=ND.distance_transform_edt(C&~cov)/S;mx=ND.maximum_filter(dist,size=17);pk=np.argwhere((dist==mx)&(dist>1.05));pk=sorted(pk.tolist(),key=lambda p:-dist[p[0],p[1]]);n=0
    for i,j in pk:
        if cov[i,j]:continue
        x,z=x0+j/S,z0+i/S;r=float(dist[i,j]);near=st.query_nearest(Point(x,z));k=ks[near[0]];dn=Point(x,z).distance(Point(ps[near[0]]));bl=min(l.distance(Point(x,z)) for l in bou)<16
        if bl and r>1.6:k=0
        elif dn>28 or k in(1,2,6):k=0 if r>3.8 else 7 if r<1.3 else random.choice(fr)
        r=min(MX[k],r*1.22);n+=put(x,z,k,r,'canopy') or 0
    print('pass',pas,'peaks',len(pk),'placed',n,'covered',round((cov&C).sum()/C.sum(),3))
    if not n:break
print(stat,collections.Counter(t[2] for t in T));w['trees']=T
# lamps: register of posts, with the kind of post
L=[]
for x in J('x_543'):
    g=x['geometry'];a,b=P((g['x'],g['y']));t=x['attributes'];k=t['t_sug'] or ''
    if x0<a<x1 and z0<b<z1 and 'קיר' not in k:L.append([q(a),q(b),1 if 'דקורטיבי' in k else 0,int(t['ms_panasim'] or 1)])
w['lamps']=L;print('lamps',len(L))
# businesses
ad=collections.defaultdict(list);HN=[]
for x in J('x_527'):
    t=x['attributes'];g=x['geometry'];a,b=P((g['x'],g['y']));ad[t['t_rechov'].strip(),str(t['ms_bayit']).strip()].append((a,b))
    if x0<a<x1 and z0<b<z1:HN.append((t['t_bayit_veknisa'].strip(),t['t_rechov'].strip(),a,b))

import datetime
edges=[]  # every wall that looks on to open ground
for bi,b in enumerate(B):
    r=b[6];n=len(r)
    for i in range(0,n,2):
        k=(i+2)%n;ax,az,bx,bz=r[i]/10,r[i+1]/10,r[k]/10,r[k+1]/10;L=math.hypot(bx-ax,bz-az)
        if L<1.6:continue
        nx,nz=(bz-az)/L,-(bx-ax)/L;mx,mz=(ax+bx)/2+nx*1.6,(az+bz)/2+nz*1.6;i2,j2=int((mz-z0)*S),int((mx-x0)*S)
        if 0<=i2<Hd and 0<=j2<Wd and not blk[i2,j2]:edges.append((bi,ax,az,bx,bz,L,nx,nz))
et=STRtree([LineString([(e[1],e[2]),(e[3],e[4])]) for e in edges])
road=1-side
def street(e,d=0): # distance from the wall to the carriageway straight ahead
    x=e[1]+(e[3]-e[1])*.5;z=e[2]+(e[4]-e[2])*.5
    for t in range(2,16):
        i,j=int((z+e[7]*t-z0)*S),int((x+e[6]*t-x0)*S)
        if not(0<=i<Hd and 0<=j<Wd) or blk[i,j]:return 99
        if road[i,j]:return t
    return 60
SD=[street(e) for e in edges]
def wall(x,z,R=16): # best wall for an address point: near, long enough, facing a street
    c=et.query(Point(x,z).buffer(R));best=None
    for i in c:
        e=edges[i];t=((x-e[1])*(e[3]-e[1])+(z-e[2])*(e[4]-e[2]))/e[5]**2;t=max(0,min(1,t));d=math.hypot(e[1]+(e[3]-e[1])*t-x,e[2]+(e[4]-e[2])*t-z)
        s=d+(0 if SD[i]<14 else 9 if SD[i]==60 else 20)+max(0,4-e[5])*1.5
        if best is None or s<best[0]:best=(s,int(i),t*e[5])
    return best if best and best[0]<R else None
USE={'בתי קפה ומסעדות':('מסעדה',0),'מסחר קמעוני כללי':('חנות',1),'מסחר בביגוד וטקסטיל':('אופנה',2),'רהיטים נגרות':('נגרייה',3),'מוסך':('מוסך',3),'מסחר במזון':('מזון',4),'מסחר ברהיטים':('רהיטים',3),'מסחר בדברי אומנות':('גלריה',5),'חדר עבודה של אמן':('סטודיו',5),'מספרה':('מספרה',6),'מסחר בצרכי בניין וציוד טכני':('חומרי בניין',3),'כל בו לבית':('כלי בית',1),'קיוסקים':('קיוסק',4),'חנויות דגים ואיטליזים':('אטליז · דגים',4),'מכוני יופי':('מכון יופי',6),'מסחר במוצרי וצרכי חשמל':('חשמל',1),'חנות מכולת':('מכולת',4),'מסחר בנעליים':('נעליים',2),'משרד תיווך':('תיווך',7),'יצור דברי מאפה':('מאפייה',0),'מסחר בדברי מאפה':('מאפייה',0),'מסגריות':('מסגרייה',3),'מסחר בתכשיטים':('תכשיטים',2),'סופר מרקט':('סופרמרקט',4),'מסחר במוצרי קוסמטיקה':('קוסמטיקה',6),'בית דפוס':('דפוס',7),'מסחר בצעצועים ומתנות':('מתנות',1),'מסחר בשטיחים':('שטיחים',2),'מסחר בצרכי פנאי וספורט':('ספורט',1),'מרפדיות':('רפדייה',3),'חלקי חילוף ואביזרים לכלי תחבורה':('חלקי חילוף',3),'מזנונים':('מזנון',0),'מסחר בפירות וירקות':('פירות וירקות',4),'מסחר במשקאות':('משקאות',4),'שעונים וצורפים':('שענות',2),'סניף בנק':('בנק',7),'משרד לשירותים פיננסים':('',7),'חנות סגורה':('',9)}
HM=[('מספר',6),('יופי',6),('מסעד',0),('אוכל',0),('קפה',0),('מאפ',0),('מזנון',0),('אטליז',4),('בשר',4),('דגים',4),('מכל',4),('מזון',4),('מרכול',4),('קיוסק',4),('נגרי',3),('מוסך',3),('מסגר',3),('מתכת',3),('מרקחת',7)]
used=collections.defaultdict(list);SG=[];now=datetime.date(2026,12,28);seen=set();nm=0
def place(x,z,txt,cat,wd):
    b=wall(x,z)
    if not b:return False
    e=edges[b[1]];L=e[5];wd=min(wd,L-.3);t=max(wd/2,min(L-wd/2,b[2]))
    for k in range(24):
        o=t+(k+1)//2*.6*(1 if k%2 else -1)
        if o-wd/2>=0 and o+wd/2<=L and all(abs(o-u)>=(wd+v)/2+.1 for u,v in used[b[1]]):break
    else:return False
    used[b[1]].append((o,wd));bi=e[0];x=e[1]+(e[3]-e[1])*o/L;z=e[2]+(e[4]-e[2])*o/L
    SG.append([q(x),q(z),round(math.atan2(e[6],e[7]),3),q(wd),cat,txt,B[bi][0],round(math.atan2(e[6],e[7]),3)]);B[bi][5]|=1;return True
clean=lambda t:re.sub(r'\s*(בע.{0,2}מ|רשתות|\(.*?\))\s*','',t.replace('"','').replace("''",'"')).strip(' "\'-.,')[:26]
for b in B:b[5]&=~1
for x in sorted(J('x_964'),key=lambda x:x['attributes']['taarich_kabalat_rishayon'],reverse=True):
    t=x['attributes'];n=clean(t['t_shem_esek'] or '')
    if len(n)<2 or t['taarich_tokef'][:10]<str(now) or re.fullmatch(r'[\d\s]+|ירושלים \d+.*',n) or (t['ms_koma'] or 0)!=0:continue
    a,z=P((x['geometry']['x'],x['geometry']['y']));k=(n,round(a/12),round(z/12))
    if k in seen or not(x0<a<x1 and z0<z<z1):continue
    seen.add(k);h=t['t_hesber_mahut_esek'];cat=next((v for u,v in HM if u in h),1);nm+=place(a,z,n,cat,min(4.6,1.3+.27*len(n)))
print('named signs',nm);nt=0
for x in J('x_925'):
    t=x['attributes'];u=USE.get(t['shimush']);
    if not u:continue
    a,z=P((x['geometry']['x'],x['geometry']['y']))
    if not(x0<a<x1 and z0<z<z1):continue
    if any(math.hypot(s[0]/10-a,s[1]/10-z)<4 for s in SG[:nm]) and u[1]!=9:continue
    nt+=place(a,z,u[0],u[1],2.6 if u[1]!=9 else 2.6)
print('use signs',nt,'shops',sum(b[5]&1 for b in B));w['signs']=SG
H=[];hs=set()
for n,s,a,z in HN:
    b=wall(a,z,14)
    if not b or (n,s) in hs:continue
    hs.add((n,s));e=edges[b[1]];o=max(.35,min(e[5]-.35,b[2]));H.append([q(e[1]+(e[3]-e[1])*o/e[5]),q(e[2]+(e[4]-e[2])*o/e[5]),round(math.atan2(e[6],e[7]),3),n])
w['nums']=H;print('house numbers',len(H))
st2=collections.Counter(b[2] for b in B)
dump=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open((__import__('os').environ.get('W4','../site-jaffa3/data'))+'/world.json','w').write('{\n'+',\n'.join(f'"{k}":{dump(v)}' for k,v in w.items())+'\n}')
open((__import__('os').environ.get('W4','../site-jaffa3/data'))+'/buildings.json','w').write('[\n'+',\n'.join(map(dump,B))+'\n]')
import os;os.makedirs((__import__('os').environ.get('W4IMG','../site-jaffa3/img/map'))+'',exist_ok=True)
# aerial photo for roofs and for the ground seen from afar: lifted a little, since the original is dark
im=A.resize((4096,4096),Image.LANCZOS);f=np.asarray(im).astype(np.float32)/255;g=np.clip(f**.82*1.12,0,1);im=Image.fromarray((g*255).astype(np.uint8));im.save((__import__('os').environ.get('W4IMG','../site-jaffa3/img/map'))+'/air.webp',quality=66,method=5);im.resize((2048,2048),Image.LANCZOS).save((__import__('os').environ.get('W4IMG','../site-jaffa3/img/map'))+'/air-s.webp',quality=70)
print({f:os.path.getsize((__import__('os').environ.get('W4IMG','../site-jaffa3/img/map'))+'/'+f) for f in os.listdir((__import__('os').environ.get('W4IMG','../site-jaffa3/img/map'))+'')})
print([s[5] for s in SG[:nm] if abs(s[0]/10-60)<60][:80])
