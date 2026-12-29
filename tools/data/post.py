# After prepk: the boulevard's middle strip as it is on the ground. Two rows of trees in planted beds along the tracks, between them a cycle path (east) and a walk (west).
# Offsets read off the straightened aerial photo of 2026.
import json,math,bisect
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
P='../w4/world.json';w=json.load(open(P));A=json.load(open('axis.json'));Z=[a[0] for a in A];q=lambda v:int(round(v*10))
def at(z,k):
    i=min(max(bisect.bisect(Z,z),1),len(Z)-1);a,b=A[i-1],A[i];return a[k]+(b[k]-a[k])*(z-a[0])/(b[0]-a[0])
pg=lambda r:Polygon([(r[i]/10,r[i+1]/10) for i in range(0,len(r),2)]).buffer(0)
side=unary_union([pg(p[0]).difference(unary_union([pg(h) for h in p[1:]])) if len(p)>1 else pg(p[0]) for p in w['side']]);plat=unary_union([pg(p[0]) for p in w['plat']]) if w['plat'] else Point(0,0)
E=lambda z:at(z,2)-3.05;W=lambda z:at(z,1)+2.8
def bike(z):
    k=max(0,1-abs(z-182)/45);k=min(1,k*1.8);return at(z,2)-5.4-2.2*k
row={0:[],1:[]};T=[];mv=dr=0
cand=[t for t in w['trees'] if Z[0]<t[1]/10<Z[-1] and at(t[1]/10,2)-at(t[1]/10,1)>11 and at(t[1]/10,1)+1<t[0]/10<at(t[1]/10,2)-1];ids=set(map(id,cand))
for t in sorted(cand,key=lambda t:-t[3]):
    x,z=t[0]/10,t[1]/10;o=[0,1] if abs(x-E(z))<abs(x-W(z)) else [1,0];ok=False
    for s in o:
        for d in(0,1.2,-1.2,2.4,-2.4):
            zz=z+d;X=(E,W)[s](zz);p=Point(X,zz)
            if all(abs(zz-u)>5.2 for u in row[s]) and side.contains(p.buffer(1)) and plat.distance(p)>1.2:ok=True;break
        if ok:break
    if not ok:dr+=1;continue
    row[s].append(zz);t=t[:];t[0],t[1]=q(X),q(zz)
    if t[2] not in(1,2):t[2]=0
    T.append(t);mv+=1
T=[t for t in w['trees'] if id(t) not in ids]+T;w['trees']=T;print('trees on the strip',mv,'dropped',dr,len(T),len(row[0]),len(row[1]))
def ribbon(f,a,b,za,zb):
    l=[z for z in range(int(za),int(zb)+1,3)];return Polygon([(f(z)+a,z) for z in l]+[(f(z)+b,z) for z in l[::-1]]).buffer(0)
flat=lambda p:[[q(v) for c in p.exterior.coords[:-1] for v in c]]+[[q(v) for c in r.coords[:-1] for v in c] for r in p.interiors]
pol=lambda g,m=1:[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>m]
strip=ribbon(lambda z:0,0,0,0,3);mid=Polygon([(at(z,1)+1,z) for z in range(-460,776,3)]+[(at(z,2)-1,z) for z in range(-460,776,3)][::-1]).buffer(0)
free=side.buffer(-.15).difference(plat)
path=ribbon(bike,-1.2,1.2,-336,775).intersection(side);w['cycle']=[c for c in w['cycle'] if pg(c[0]).intersection(mid).area<.3*pg(c[0]).area]+[flat(p) for p in pol(path.simplify(.05))]
w['curb']=[flat(p) for p in pol(ribbon(bike,-1.75,-1.2,-336,775).intersection(side).simplify(.05),.5)]
beds=[]
for f in(E,W):
    z=-440
    while z<770:
        n=11+((int(z)*7)%5);g=ribbon(f,-.95,.95,z,z+n).intersection(free)
        for p in pol(g,6):
            if p.area>.55*n*1.9:beds.append(p)
        z+=n+3.2
w['beds']=[flat(p.simplify(.05)) for p in beds];print('path',len(w['cycle']),'beds',len(beds))
rid=[];cur=[]
for z in range(-335,775,4):
    if side.contains(Point(bike(z),z)) or True:cur.append((q(bike(z)),q(z)))
w['bike']=[v for p in cur for v in p]
dash=[]
for z in range(-334,773,4):
    p=Point(bike(z),z)
    if side.buffer(-.8).contains(p):dash+=[[q(p.x),z*10,round(math.atan2(bike(z+2)-bike(z-2),4),3)]]
w['dash']=dash
json.dump(w,open(P,'w'),ensure_ascii=False,separators=(',',':'))
