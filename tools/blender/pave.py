# Seamless worn paving, 4 x 4 metres, photographed from above into colour and normal textures.
import re,sys
src=open('post.py').read(); head=src[:src.index("def ring(")]; mats=src[src.index("# materials for the flat photograph"):src.index("for o in HI: bpy.data.objects.remove(o)")]
exec(head.replace("'d' if DOOR else 'w'","'pave'")); HI=[]; os.makedirs('/tmp/bay/pave',exist_ok=True); W=H=4.0
rows=8; h=H/rows; random.seed(11)
def add(x0,z0,x1,z1,d,c,seed):
    for ox in(-W,0,W):
        for oz in(-H,0,H):
            if x1+ox<-W/2-.1 or x0+ox>W/2+.1 or z1+oz<-.1 or z0+oz>H+.1: continue
            random.seed(seed); o=prism(rect(x0+.008,z0+.008,x1-.008,z1-.008),-d,.1,.022,c,'p',jit=.007,seg=3)
            for v in o.data.vertices: q=v.co; v.co.y+=noise.noise(Vector((q.x*2.1+seed*7,q.z*2.1,0)))*.012
            for v in o.data.vertices: v.co.x+=ox; v.co.z+=oz
            HI.append(o)
s=0
for r in range(rows):
    n=6; off=(r%2)*.33+random.uniform(-.05,.05); cuts=sorted(off+W*i/n+random.uniform(-.09,.09) for i in range(n)); 
    for i in range(n):
        s+=1; random.seed(1000+s); a=cuts[i]; b=cuts[i+1] if i+1<n else cuts[0]+W; add(a-W/2,r*h,b-W/2,(r+1)*h,random.uniform(0,.02),tone((.56,.50,.43),.13,.02),s)
HI.append(prism(rect(-W,-1,W,H+1),.035,.1,0,(.25,.21,.18),'m'))
exec(mats.replace("(0,-10,H/2)","(0,-10,H/2)").replace("S.render.resolution_y=2048; S.render.resolution_x=628","S.render.resolution_y=1024; S.render.resolution_x=1024"))
