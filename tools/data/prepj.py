# Raw open data -> compact world files. Units: decimetres, x east, z south, origin 34.7745E 32.0672N
import json,random,math,collections
from math import cos,radians,hypot
from shapely.geometry import Polygon,MultiPolygon,Point,LineString,MultiLineString,box
from shapely.ops import unary_union,substring
from shapely.strtree import STRtree
random.seed(7)
D='../data-jaffa/';J=lambda n:json.load(open(D+n+'.json'))
ox,oy=34.7583,32.0520;kx=111320*cos(radians(oy));ky=110950
P=lambda c:((c[0]-ox)*kx,-(c[1]-oy)*ky)
q=lambda v:int(round(v*10))
flat=lambda cs:[q(v) for c in cs for v in c[:2]]
polys=lambda g:[g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
pj=lambda g,a=1,s=.08:[[flat(p.exterior.coords[:-1])]+[flat(r.coords[:-1]) for r in p.interiors if Polygon(r).area>.6] for p in polys(g.simplify(s)) if p.area>a]
x0,z0=P((34.7520,32.0578));x1,z1=P((34.7645,32.0450));AREA=box(x0,z0,x1,z1)
name=lambda r:(r.get('names') or {}).get('primary') or ''
GONE={1552,2066,4646,9795} # still in the register, gone on the aerial photo of 2026: huts on the middle strip of the boulevard
def en(r):
    for k,v in ((r.get('names') or {}).get('common') or []):
        if k=='en':return v
    return ''
# streets
W=dict(secondary=9.5,tertiary=6.4,residential=6.2,unclassified=6,living_street=5,service=3.6)
rails=[];roads=[];walk=[];cyc=[];ped=[];names=[];roth=[];edges=[]
for r in J('segment'):
    if r['subtype']=='rail' and r['class']=='light_rail':
        g=LineString([P(c) for c in r['geometry']['coordinates']]).intersection(AREA)
        g=max(g.geoms,key=lambda k:k.length) if hasattr(g,'geoms') else g
        rails.append(g)
    if r['subtype']!='road' or r['geometry']['type']!='LineString':continue
    fl=[f for x in(r.get('road_flags') or []) for f in x['values']]
    if 'is_tunnel' in fl or any((x['value'] or 0)<0 for x in(r.get('level_rules') or [])):continue
    L=LineString([P(c) for c in r['geometry']['coordinates']]);c=r['class']
    if c in W:
        R=name(r)=='שדרות ירושלים' and c!='service'
        w=6.0 if R else W[c]
        roads.append((L,w,c));
        if R:roth.append(L)
        if name(r) and c!='service':names.append([name(r),en(r),flat(L.simplify(1).coords)])
        if c in('tertiary','secondary','residential'):
            back=any(a['access_type']=='denied' and (a.get('when') or {}).get('heading')=='backward' for a in(r.get('access_restrictions') or []))
            cs=sorted(r['connectors'],key=lambda k:k['at'])
            for a,b in zip(cs,cs[1:]):
                if b['at']-a['at']<1e-6:continue
                s=substring(L,a['at'],b['at'],normalized=True)
                if R:s=('R',s)
                if (s[1] if R else s).length>1:edges.append([a['connector_id'],b['connector_id'],s,w,back,c])
    elif c in('footway','path'):walk.append(L)
    elif c=='pedestrian':ped.append(L);walk.append(L)
    elif c=='cycleway':cyc.append(L)
# OpenStreetMap draws both tracks up to 3.5 m too close to each other: here they are moved to where the municipal aerial photo of 2026
# shows them. Offsets in metres from the middle between the two OSM tracks, read off a straightened photo (kerbs and rails) at each z.
import bisect
NORTH=-545
OFF={'e':[(-545,2.6),(-530,2.7),(-505,3.6),(-460,5.85),(-432,6.7),(-335,6.2),(-300,6.25),(-192,6.15),(-86,6.3),(42,6.6),(110,6.4),(262,5.45),(310,5.45),(386,5.25),(435,5.05),(505,4.3),(540,4.4),(590,5.4),(637,6.6),(690,7.7),(720,8.0),(776,8.1)],
     'w':[(-545,-2.6),(-530,-2.8),(-505,-3.9),(-460,-6.45),(-432,-6.85),(-335,-8.5),(-192,-9.0),(-86,-9.1),(42,-8.2),(110,-8.4),(175,-8.25),(262,-8.05),(386,-8.7),(540,-8.5),(600,-7.9),(637,-7.5),(690,-5.9),(720,-5.5),(776,-6.7)]}
def lerp(t,z):
    k=min(max(bisect.bisect([a for a,_ in t],z),1),len(t)-1);(a,u),(b,v)=t[k-1],t[k];f=min(1,max(0,(z-a)/(b-a)));return u+(v-u)*f
long=[l for l in rails if l.length>400];xat=lambda l,z:next((p.x for p in [l.intersection(LineString([(-400,z),(600,z)]))] if p.geom_type=='Point'),None)
mids=[(z,sum(xat(l,z) for l in long)/2) for z in range(-545,776,5) if all(xat(l,z) is not None for l in long)]
json.dump([[z,x+lerp(OFF['w'],z),x+lerp(OFF['e'],z)] for z,x in mids],open('axis.json','w'))
east=max(long,key=lambda l:xat(l,0))
def track(l):
    c=list(l.coords);n=[p for p in c if p[1]<NORTH-12];t=OFF['e' if l is east else 'w'];m=[(x+lerp(t,z),z) for z,x in mids];m.append((m[-1][0]+(m[-1][0]-m[-2][0])/(m[-1][1]-m[-2][1])*(z1-m[-1][1]),z1));m=LineString(m).simplify(.04).coords[:]
    return LineString((n+m) if c[0][1]<c[-1][1] else (m[::-1]+n))
def lane(l): # carriageways of the boulevard run along the outer kerb of the track
    o=[]
    for i in range(int(l.length//4)+2):
        p=l.interpolate(min(l.length,i*4))
        if mids[0][0]<p.y<mids[-1][0]:
            m=lerp(mids,p.y);d=p.x-m
            if abs(d)<14:o.append((m+(lerp(OFF['e'],p.y)+3.9 if d>0 else lerp(OFF['w'],p.y)-3.9),p.y));continue
        o.append((p.x,p.y))
    return LineString(o).simplify(.05)
rails=[track(l) if l in long else l for l in rails];ro=set(map(id,roth))
new={id(l):lane(l) for l in roth if l.length>30};roads=[(new.get(id(l),l),3.6 if id(l) in new else w,c) for l,w,c in roads]
roth=[new.get(id(l),l) for l in roth]
road=unary_union([l.buffer(w/2,cap_style=1,quad_segs=4) for l,w,c in roads]).intersection(AREA)
RL=unary_union([l.intersection(AREA) for l in roth]+rails)
bed=unary_union([l.buffer(1.75,cap_style=2) for l in rails]).buffer(.6).buffer(-.6);road=road.union(bed)
# buildings
places=[P(p['geometry']['coordinates']) for p in J('place') if any(k in str(p.get('categories') or p.get('taxonomy') or '') for k in('restaurant','cafe','coffee','bar','shop','store','bakery','food','salon','market','boutique','ice_cream'))]
pt=STRtree([Point(p) for p in places])
her=[Polygon([P(c) for c in max(x['geometry']['rings'],key=len)]).buffer(0) for x in J('m_heritage')];ht=STRtree(her)
B=[];bp=[];ENTER=5249
HH={35628:15.6,5249:12.5,4869:18.2,36846:13.5}
num=lambda v:float(v) if v not in(None,'',' ') else 0
for x in J('m_build'):
    t=x['attributes']
    p=max((Polygon([P(c) for c in r]).buffer(0) for r in x['geometry']['rings']),key=lambda g:g.area)
    p=max(polys(p.simplify(.12)),key=lambda g:g.area,default=None)
    if t['oid_mivne'] in GONE:continue
    if p is None or p.area<9 or t['t_sug_mivne'] in('מבנה ארעי',):continue
    if any((p.intersection(bp[i]).area>.5*p.area) for i in (STRtree(bp).query(p) if len(bp)<1 else [])):continue
    f=int(num(t['ms_komot']));y=int(num(t['year']));g=num(t['gova_simplex_2019'])
    h=min(max(g,f*2.9),f*4+1.5) if f else min(g or 4,60)
    if f==1 and p.area>350:h=min(g,num(t['dsm_max']) or g,14)
    h=HH.get(t['oid_mivne'],h)
    h=max(h,2.8);f=max(1,f or round(h/3.3))
    s=4 if f>=11 and (y>=1985 or y==0) else 0 if (0<y<=1935 or (y==0 and f<=2)) and f<=3 else 1 if 1931<=y<=1948 else 2 if 1949<=y<=1971 else 3 if y>=1972 else random.choice([1,1,2])
    c=p.buffer(-.2).representative_point() if p.area<20 else p.centroid
    pil=1 if t['t_amudim'] in('כן','קיימת קומה מפולשת') and f>=3 and p.area>80 else 0
    shop=0 if pil else int(len(pt.query(p.buffer(5),predicate='intersects'))>0)
    hr=int(any(her[i].contains(c) for i in ht.query(c)))
    if t['oid_mivne']==ENTER:pil=0;shop=1;EP=p
    ring=Polygon(p.exterior) 
    ring=ring if ring.exterior.is_ccw else Polygon(list(ring.exterior.coords)[::-1])
    B.append([t['oid_mivne'],s,y,f,q(h),shop|pil<<1|hr<<2,flat(ring.exterior.coords[:-1])]);bp.append(p)
bt=STRtree(bp);allb=unary_union(bp)
road=road.difference(allb.buffer(.6)).buffer(-.3).buffer(.3)
# boulevard median
med=MultiPolygon();
parks=unary_union([Polygon([P(c) for c in (g['coordinates'][0])]).buffer(0) for g in [r['geometry'] for r in J('land_use') if r['class'] in('park','garden','grass','playground','dog_park')] if g['type']=='Polygon']).difference(road).difference(allb).intersection(AREA)
walkway=unary_union([l.buffer(1.6) for l in walk]).difference(road).difference(allb.buffer(.2))
cycle=unary_union([l.buffer(1.0) for l in cyc]).difference(road).difference(allb.buffer(.2)).intersection(AREA)
bouw=med # paved promenade core, planted edges
# crossings
rl=[l for l,w,c in roads if c!='service'];rt=STRtree(rl);rw=[w for l,w,c in roads if c!='service']
cr=[];bench=[];stops=[];sig=[]
for r in J('infrastructure'):
    if r['geometry']['type']!='Point':continue
    x,z=P(r['geometry']['coordinates']);pp=Point(x,z)
    if r['class']=='crossing':
        i=int(rt.nearest(pp));l=rl[i]
        if l.distance(pp)>3:continue
        d=l.project(pp);a=l.interpolate(max(0,d-1));b=l.interpolate(min(l.length,d+1))
        cr.append([q(x),q(z),round(math.atan2(b.y-a.y,b.x-a.x),2),q(rw[i])])
    elif r['class']=='bench':bench.append([q(x),q(z)])
    elif r['class']=='bus_stop':stops.append([q(x),q(z)])
    elif r['class']=='traffic_signals':sig.append([q(x),q(z)])
# trees
SP={'פיקוס':0,'אשל':4 and 5,'וושינגטוניה':1,'תמר':1,'דקל':1,'צאלון':2,'ברוש':3,'סיגלון':4}
T=[];cell=collections.defaultdict(list)
def ok(x,z,d):
    a,b=int(x//6),int(z//6)
    return all(hypot(x-u,z-v)>=d for i in(-1,0,1) for k in(-1,0,1) for u,v in cell[a+i,b+k])
RB=road.buffer(.5);from shapely import prepared;prb=prepared.prep(RB);pab=prepared.prep(allb.buffer(.5));par=prepared.prep(AREA)
def add(x,z,sp,r,d=2.5):
    pp=Point(x,z)
    if not par.contains(pp) or pab.contains(pp):return
    if prb.contains(pp):
        n=RB.boundary.interpolate(RB.boundary.project(pp));
        if n.distance(pp)>3.5:return
        x,z=n.x+(n.x-x)*.1,n.y+(n.y-z)*.1
        if pab.contains(Point(x,z)):return
    if not ok(x,z,d):return
    cell[int(x//6),int(z//6)].append((x,z));T.append([q(x),q(z),sp,q(r)])
can=[Polygon([P(c) for c in max(x['geometry']['rings'],key=len)]).buffer(0) for x in J('m_canopy')];ct=STRtree(can);used=set()
for x in J('m_trees'):
    g=x.get('geometry')
    if not g or 'x' not in g:continue
    a,b=P((g['x'],g['y']));n=x['attributes']['tree_name'] or ''
    sp=next((v for k,v in SP.items() if k in n),5);hit=[i for i in ct.query(Point(a,b),predicate='intersects')]
    r=min(5.5,max(1.8,math.sqrt(can[hit[0]].area/math.pi))) if hit else 2.6
    if hit and can[hit[0]].area<90:used.add(int(hit[0]))
    add(a,b,sp,r)
ns=len(T)
for i,c in enumerate(can):
    if i in used or c.area<5:continue
    if c.area<75:p=c.representative_point();nb=RL.distance(p)<24;add(p.x,p.y,(1 if c.area<34 else 0) if nb else random.choice([0,5,5,5,3,2]) if c.area>20 else random.choice([5,5,1]),(random.uniform(2.6,3.5) if nb and c.area<34 else 0) or max(1.5,math.sqrt(c.area/math.pi)),3)
    else:
        a,b,e,f=c.bounds;pc=prepared.prep(c);u=a+3
        while u<e:
            v=b+3
            while v<f:
                m,n=u+random.uniform(-2,2),v+random.uniform(-2,2)
                if pc.contains(Point(m,n)):add(m,n,random.choice([0,0,5,5,2]),random.uniform(3,4.4),5)
                v+=7
            u+=7
nc=len(T)
# stylised extras on the boulevard edge: palms and lamps
lamps=[];np=0
for m in med.geoms:
    e=m.buffer(-.9)
    for g in polys(e):
        b=g.exterior;d=6
        while d<b.length:
            p=b.interpolate(d);k=int(d/11)
            if k%2==0:lamps.append([q(p.x),q(p.y)])
            elif ok(p.x,p.y,2.0):cell[int(p.x//6),int(p.y//6)].append((p.x,p.y));T.append([q(p.x),q(p.y),1,q(random.uniform(3.1,3.9))]);np+=1
            d+=11
rb=road.boundary;pmed=prepared.prep(bed.buffer(1.2))
for l,w,c in roads:
    if c=='service':continue
    d=12
    while d<l.length:
        a=l.interpolate(d);b=l.interpolate(min(l.length,d+1));k=hypot(b.x-a.x,b.y-a.y) or 1
        s=1 if int(d/32)%2 else -1;x=a.x-(b.y-a.y)/k*(w/2+.8)*s;z=a.y+(b.x-a.x)/k*(w/2+.8)*s;pp=Point(x,z)
        if not(pmed.contains(pp) or pab.contains(pp) or prb.contains(pp)) and par.contains(pp):lamps.append([q(x),q(z)])
        d+=32
# pedestrian lines and lane dashes
wl=[l for l in walk if l.length>12 and l.distance(RL)<90]
for l,w,c in roads:
    if c!='service' and l.length>25 and l.distance(RL)<90:
        for s in(1,-1):
            o=l.offset_curve(s*(w/2+1.5))
            for g in(o.geoms if hasattr(o,'geoms') else [o]):
                if g.length>20:wl.append(g)
spw=[]
bad=unary_union([allb.buffer(.5)])
for l in wl:
    g=l.intersection(AREA.buffer(-5)).difference(bad)
    for s in(g.geoms if hasattr(g,'geoms') else [g]):
        if s.geom_type=='LineString' and s.length>14:spw.append(flat(s.simplify(.3).coords))
cid={};E=[]
for a,b,s,w,ow,c in edges:
    if isinstance(s,tuple):s=lane(s[1]);w=3.6
    if s.distance(RL)>330 or not AREA.contains(s):continue
    E.append([cid.setdefault(a,len(cid)),cid.setdefault(b,len(cid)),int(ow),q(w),flat(s.simplify(.15).coords)])
far=[]
for x in J('m_far'):
    p=Polygon([P(c) for c in max(x['geometry']['rings'],key=len)]).buffer(0)
    if p.is_empty or AREA.contains(p.centroid):continue
    p=max(polys(p.simplify(1)),key=lambda g:g.area);t=x['attributes'];f=int(num(t['ms_komot']))
    p=p if p.exterior.is_ccw else Polygon(list(p.exterior.coords)[::-1])
    far.append([q(max(num(t['gova_simplex_2019']),f*3.3)),flat(p.exterior.coords[:-1])])
side=AREA.difference(road)
plat=[]
for x in J('infrastructure'):
    if x['class']=='platform' and x['subtype']=='transit':
        g=x['geometry'];p=Polygon([P(c) for c in g['coordinates'][0]]) if g['type']=='Polygon' else LineString([P(c) for c in g['coordinates']]).buffer(1.5,cap_style=2) if g['type']=='LineString' else None
        if p is not None and p.distance(bed)<4:
            p=p.buffer(0).difference(bed.buffer(-.35)).intersection(AREA)
            if p.area>20:plat.append(p);print('platform',round(p.area),[round(v) for v in p.centroid.coords[0]])
plat=unary_union(plat)
stopsT=[]
for x in J('infrastructure'):
    if x['class']=='railway_station' and x['geometry']['type']=='Point':
        a=P(x['geometry']['coordinates'])
        if Point(a).distance(bed)<12 and AREA.contains(Point(a)):stopsT.append([name(x),en(x),q(a[0]),q(a[1])]);print(stopsT[-1])
tram=[flat(l.coords) for l in rails];print('rails',[round(l.length) for l in rails])
w=dict(area=[q(v) for v in(x0,z0,x1,z1)],enter=ENTER,side=pj(side.union(plat),1,.1),median=[],spine=[flat(g.simplify(3).coords) for g in (RL.geoms if hasattr(RL,'geoms') else [RL])],bed=pj(bed,5),plat=pj(plat,5),tram=tram,tstops=stopsT,prom=[],parks=pj(parks,20),walk=pj(walkway,4,.15),cycle=pj(cycle,3,.12),cross=cr,bench=bench,stops=stops,signals=sig,trees=T,lamps=lamps,paths=spw,edges=E,names=names,far=far)
import os
OUT=os.environ.get('OUT','../site-jaffa/data');os.makedirs(OUT,exist_ok=True)
dump=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open(OUT+'/buildings.json','w').write('[\n'+',\n'.join(map(dump,B))+'\n]')
open(OUT+'/world.json','w').write('{\n'+',\n'.join(f'"{k}":{dump(v)}' for k,v in w.items())+'\n}')
print({k:len(v) for k,v in w.items() if isinstance(v,list)},'bld',len(B),collections.Counter(b[1] for b in B),'surveyed',ns,'canopy',nc-ns,'palms added',np)
print('shops',sum(b[5]&1 for b in B),'pilotis',sum(b[5]>>1&1 for b in B),'heritage',sum(b[5]>>2 for b in B),[b for b in B if b[0]==ENTER])
print([round(v) for v in RL.bounds])
