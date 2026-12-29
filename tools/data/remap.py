# The city renumbers its buildings from time to time: keep our ids (and our records) wherever the same outline stands on the same spot.
import json,math
A=json.load(open('./work/site/data/buildings.json'));P='../w4/buildings.json';B=json.load(open(P));W='../w4/world.json';w=json.load(open(W));O=json.load(open('./work/site/data/world.json'))
c=lambda b:(sum(b[6][::2])/len(b[6])*2/10,sum(b[6][1::2])/len(b[6])*2/10)
g={}
for b in A:
    x,z=c(b);g.setdefault((int(x//10),int(z//10)),[]).append((x,z,b))
used=set();m={};out=[];old={b[0] for b in A}
for b in B:
    x,z=c(b);k=[(math.hypot(x-u,z-v),i,q) for i in range(int(x//10)-1,int(x//10)+2) for j in range(int(z//10)-1,int(z//10)+2) for (u,v,q) in g.get((i,j),[]) if q[0] not in used]
    k=min(k,key=lambda t:t[0]) if k else None
    if k and k[0]<1.6:used.add(k[2][0]);n=k[2][:];n[5]=n[5]&~1|b[5]&1
    else:n=b[:];n[0]=b[0]+(100000 if b[0] in old else 0);n[0]=n[0] if b[0]!=5249 else 105249
    m[b[0]]=n[0];out.append(n)
lost=[(b[0],[round(v) for v in c(b)]) for b in A if b[0] not in used];print('kept',len(used),'new',len(out)-len(used),'lost',lost[:20],len(lost))
for s in w['signs']:s[6]=m[s[6]]
ts={t[0]:t for t in O['tstops']};w['tstops']=[ts.get(t[0],t) for t in w['tstops']];print(w['tstops'])
json.dump(out,open(P,'w'),separators=(',',':'));json.dump(w,open(W,'w'),ensure_ascii=False,separators=(',',':'))
print([b[0] for b in out].count(25523),[b[:6] for b in out if b[0] in(1399,25523,38484,35628,5249,4869,7013,25078)])
kx=111320*math.cos(math.radians(32.052))
def near(x,z,r=14): return sorted([(round(math.hypot(c(b)[0]-x,c(b)[1]-z)),b[0],b[1:5],[round(v) for v in c(b)]) for b in out])[:5]
print('mosque',near(-14,558));print('villa',near(35,700));print('80,84',near(-12,541),near(-15,573))
