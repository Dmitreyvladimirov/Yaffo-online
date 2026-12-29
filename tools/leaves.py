# Leaf atlas for the tree species of the municipal survey: drawn sprigs, one 512 cell each. 2048x1024, RGBA
import random,math,colorsys
from PIL import Image,ImageDraw,ImageFilter
random.seed(4);S=3
def leaf(d,x,y,a,L,W,col,prof='ell',rib=True,curl=.12):
    n=14;c,s=math.cos(a),math.sin(a);up=[];dn=[];mid=[]
    for i in range(n+1):
        t=i/n
        w={'ell':math.sin(math.pi*t**.82)**.85*(1-.25*t),'lance':math.sin(math.pi*t**.7)**.9,'ov':math.sin(math.pi*t**.62)**.8*(1-.35*t)}[prof]*W/2
        b=curl*L*math.sin(math.pi*t)*(1 if math.cos(a)>0 else -1)
        u=t*L;px=x+c*u-s*b;py=y+s*u+c*b;mid.append((px,py));up.append((px-s*w,py+c*w));dn.append((px+s*w,py-c*w))
    k=lambda f:tuple(max(0,min(255,int(v*f))) for v in col)+(255,)
    d.polygon(up+mid[::-1],fill=k(1.12));d.polygon(dn+mid[::-1],fill=k(.86))
    if rib:d.line(mid,fill=k(1.38),width=max(1,int(L*.018)))
def hsv(h,s,v):return tuple(int(255*q) for q in colorsys.hsv_to_rgb(h,s,v))
def cell(f,w=512,h=512):
    im=Image.new('RGBA',(w*S,h*S),(0,0,0,0));f(ImageDraw.Draw(im),w*S,h*S)
    im=im.resize((w,h),Image.LANCZOS);px=im.convert('RGB');a=im.split()[3]
    # bleed leaf colour outwards so that edges never turn dark
    base=Image.new('RGB',(w,h),tuple(int(sum(c[0]*c[1][i] for c in im.convert('RGB').resize((1,1)).getcolors())) for i in range(3)))
    acc=im.copy()
    for r in(2,5,12,30):
        b=im.filter(ImageFilter.GaussianBlur(r));ba=b.split()[3].point(lambda v:255 if v>2 else 0);un=b.convert('RGB')
        # unpremultiply is not needed: PIL blurs straight colour, so normalise by alpha
        bg=Image.new('RGBA',(w,h));bp=b.load()
        o=Image.new('RGB',(w,h));op=o.load()
        for y in range(h):
            for x in range(w):
                q=bp[x,y]
                if q[3]>2:f2=255/q[3];op[x,y]=(min(255,int(q[0]*f2)),min(255,int(q[1]*f2)),min(255,int(q[2]*f2)))
        if r==2:layers=[]
        layers.append((o,ba))
    out=Image.new('RGB',(w,h),layers[-1][0].resize((1,1),Image.BOX,(w//3,h//3,2*w//3,2*h//3)).getpixel((0,0)))
    for o,ba in layers[::-1]:out.paste(o,(0,0),ba)
    out.paste(px,(0,0),a.point(lambda v:255 if v>200 else 0));out.putalpha(a);return out
def sprig(n,L,W,hs,prof,twigs=5,ang=(35,70),curl=.12,sp=.92):
    def f(d,w,h):
        tw=[]
        for k in range(twigs):
            a0=-math.pi/2+(k-(twigs-1)/2)*(2.0/max(1,twigs-1))*.62 if twigs>1 else -math.pi/2;ln=h*sp*(.9-.16*abs(k-(twigs-1)/2)/max(1,twigs/2))
            pts=[];x,y,a=w/2,h*.99,a0
            for i in range(26):pts.append((x,y,a));x+=math.cos(a)*ln/27;y+=math.sin(a)*ln/27;a+=random.uniform(-.05,.05)+(-math.pi/2-a)*.012
            tw.append(pts)
        random.shuffle(tw)
        for li,pts in enumerate(tw):
            d.line([p[:2] for p in pts],fill=(96,80,62,255),width=int(w*.006),joint='curve');sh=.68+.32*li/max(1,twigs-1)
            for i in range(n):
                u=.16+.84*i/n;p=pts[min(25,int(u*25))];s=1 if i%2 else -1;a=p[2]+s*math.radians(random.uniform(*ang))*(1-.55*u);l=L*S*random.uniform(.78,1.1)*(1.05-.35*u)
                h0,s0,v0=hs;leaf(d,p[0],p[1],a,l,l*W,hsv(h0+random.uniform(-.018,.018),s0*random.uniform(.85,1.1),min(1,v0*sh*random.uniform(.8,1.2))),prof,L>24,curl)
    return f
def feather(hs,flower=None,br=9,lf=(15,5.4)):
    def f(d,w,h):
        for k in range(br):
            a=-math.pi/2+(k-(br-1)/2)*.235;ln=h*.92*(1-.045*abs(k-(br-1)/2));x,y=w/2,h*.99;sh=random.uniform(.7,1.05)
            for i in range(44):
                x+=math.cos(a)*ln/45;y+=math.sin(a)*ln/45;a+=random.uniform(-.03,.03);t=i/44
                if i>5:
                    for s in(-1,1):
                        l=lf[0]*S*(.5+math.sin(math.pi*t**.7)*.9);leaf(d,x,y,a+s*1.05,l,lf[1]*S,hsv(hs[0]+random.uniform(-.02,.02),hs[1],min(1,hs[2]*sh*random.uniform(.8,1.15))),'lance',False,.05)
    return f
def fan(d,w,h): # Washingtonia: a palmate leaf, split to half, with threads
    n=46;ox,oy=w/2,h*.62
    d.line([(w/2,h),(ox,oy)],fill=(120,128,70,255),width=int(w*.02))
    for q in(0,1):
        for i in range(n):
            a=math.pi*1.5+(i-(n-1)/2)/(n-1)*math.radians(262);l=h*(.6-.13*abs((i-(n-1)/2)/(n/2))**2)*random.uniform(.9,1.02)*(1 if q else .93);wd=w*.036
            c,s=math.cos(a),math.sin(a);v=random.uniform(.78,1.1)*(1 if q else .72);col=hsv(.255+random.uniform(-.012,.012),.52,.52*v)
            tip=(ox+c*l,oy+s*l+ (l*.13*abs(c)));m=(ox+c*l*.55,oy+s*l*.55)
            for sg,k in((1,1.12),(-1,.84)):
                cc=tuple(int(min(255,z*k)) for z in col)+(255,);d.polygon([(ox,oy),(m[0]-s*wd*.5*sg,m[1]+c*wd*.5*sg),tip,m],fill=cc)
def frond(d,w,h): # date palm: stiff grey-green leaflets along a rachis, base at the left
    y0=h/2
    for lay in(0,1):
        for i in range(92):
            t=i/91;x=w*(.05+.9*t);l=h*.5*(.42+.62*math.sin(math.pi*min(1,.12+t*.8)))*random.uniform(.9,1.05)
            for s in(-1,1):
                a=s*math.radians(58-30*t+random.uniform(-5,5));leaf(d,x,y0,a,l*(1 if lay else .92),h*.026,hsv(.24+random.uniform(-.015,.015),.36,(.56 if lay else .4)*random.uniform(.85,1.12)),'lance',False,.03)
    d.polygon([(0,y0-h*.018),(0,y0+h*.018),(w*.97,y0)],fill=(150,146,92,255))
def cyp(d,w,h):
    for k in range(120):
        t=random.random();y=h*(.98-.9*t);x=w/2+random.uniform(-1,1)*w*.3*(1-t*.75)
        a=-math.pi/2+(x-w/2)/w*1.6+random.uniform(-.2,.2)
        for i in range(12):leaf(d,x+math.cos(a)*i*7*S,y+math.sin(a)*i*7*S,a+(.6 if i%2 else -.6),12*S,5*S,hsv(.33+random.uniform(-.02,.02),.42,random.uniform(.26,.46)),'lance',False,0)
A=Image.new('RGBA',(2048,1024))
cells=[(cell(sprig(15,86,.46,(.27,.62,.42),'ell',5)),(0,0)),(cell(sprig(22,62,.2,(.22,.26,.56),'lance',6,(25,50))),(512,0)),(cell(feather((.255,.5,.5))),(1024,0)),(cell(sprig(11,104,.62,(.25,.56,.5),'ov',4,(40,80),.08)),(1536,0)),
 (cell(fan),(0,512)),(cell(cyp),(512,512)),(cell(frond,1024,512),(1024,512))]
for c,p in cells:A.paste(c,p)
A.save('../site-jaffa3/img/trees/leaves.webp',quality=86,exact=True,method=6)
b=Image.new('RGBA',A.size,(196,214,232,255));b.alpha_composite(A);b.convert('RGB').resize((1400,700)).save('/tmp/leaves.jpg')
