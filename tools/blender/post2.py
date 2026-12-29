# One bay of the post office, modelled in Blender: a detailed version is photographed flat into textures, a light version goes into the game.
import bpy,bmesh,math,random,sys,numpy as np
from mathutils import Vector,noise
random.seed(5); DOOR='door' in sys.argv; OUT='/tmp/bay2/'+('d' if DOOR else 'w')+'/'; import os; os.makedirs(OUT,exist_ok=True)
W,H=4.78,15.6; R0=.98; SP=4.85; Z0=.32 if DOOR else 1.72; BASE=1.7; WN=[(0,7.75,1.15,2.1),(-1.12,12.05,.62,1.2),(1.12,12.05,.62,1.2)]; BAND=[(2.95,3.55),(4.55,5.15),(7.15,7.75),(9.0,9.45),(10.55,11.05),(11.45,11.95),(13.35,15.6)]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
GR=bpy.data.images.load('./work/pbr/grain.png'); GR.colorspace_settings.name='Non-Color'
def prism(poly,y0,y1,bev,col,name,seg=3,jit=0,rough=0.0,cuts=0):
    # poly: outline in x,z; the front is at y0 (towards the camera, negative)
    bm=bmesh.new(); f=[bm.verts.new((x+random.uniform(-jit,jit),y0,z+random.uniform(-jit,jit))) for x,z in poly]; b=[bm.verts.new((v.co.x,y1,v.co.z)) for v in f]; n=len(f)
    bm.faces.new(f); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new((f[i],b[i],b[(i+1)%n],f[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev:
        e=[e for e in bm.edges if any(abs(v.co.y-y0)<1e-5 for v in e.verts)]; bmesh.ops.bevel(bm,geom=e,offset=bev,segments=seg,profile=.6,affect='EDGES',clamp_overlap=True)
    if cuts:
        bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=cuts,use_grid_fill=True)
    if rough:
        for v in bm.verts:
            p=v.co*2.3+Vector((random.random()*0,0,0)); v.co+=noise.noise_vector(p*3+Vector((name.__hash__()%50,0,0)))*rough
    m=bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o=bpy.data.objects.new(name,m); S.collection.objects.link(o)
    for q in m.polygons: q.use_smooth=True
    o.color=(*col,1); o['c']=col; return o
def rect(x0,z0,x1,z1): return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
def tone(base,v=.1,h=.03): k=1+random.uniform(-v,v); return tuple(max(0,min(1,c*k+random.uniform(-h,h))) for c in base)
STONE=(.80,.66,.46); PALE=(.90,.79,.60); TEAL=(.055,.27,.28); WOOD=(.30,.13,.055)
def ring(a0,a1,r0,r1,cx,cz,n=4): return [(cx+math.cos(a0+(a1-a0)*i/n)*r1,cz+math.sin(a0+(a1-a0)*i/n)*r1) for i in range(n+1)]+[(cx+math.cos(a1+(a0-a1)*i/n)*r0,cz+math.sin(a1+(a0-a1)*i/n)*r0) for i in range(n+1)]
HI=[]
def hi(*a,**k): HI.append(prism(*a,**k)); return HI[-1]

SAND=(.60,.475,.315); WHITE=(.70,.655,.56); GREEN=(.03,.12,.10); STONE=SAND; TEAL=GREEN
def white(z): return z<BASE or any(a<=z<b for a,b in BAND)
def ring_col(z): return WHITE if white(z) else SAND
class Pw:
    def __init__(s,L): s.L=L
    def __call__(s,*a,**k): o=prism(*a,**k); s.L.append(o); return o
HI=[]
def hi(*a,**k): HI.append(prism(*a,**k)); return HI[-1]
def ledges(P,low):
    n=1 if low else 4
    # plinth, string course under the attic and the coping: quiet mouldings, as on the real house
    gap=[(-W/2,-R0-.06),(R0+.06,W/2)]
    for a,b in gap: P(rect(a,BASE-.12,b,BASE+.06),-.12,.0,.05,WHITE,'ledge',seg=n,**({} if low else dict(rough=.01,cuts=3)))
    for z0,z1,d in((11.78,11.98,.13),(15.42,15.6,.08)): P(rect(-W/2,z0,W/2,z1),-d,.0,.045,WHITE,'ledge',seg=n,**({} if low else dict(rough=.01,cuts=4)))
    for x,z,w,h in WN: P(rect(x-w/2-.07,z-.13,x+w/2+.07,z),-.11,.0,.035,WHITE,'sill',seg=n,**({} if low else dict(rough=.008,cuts=2)))
    if DOOR:
        P(rect(-R0,3.12,R0,3.5),.16,.42,.04,WHITE,'lint',seg=n)
ledges(Pw(HI),False)
# long thin stones of the arch, coloured in the same stripes as the wall
n=19
for i in range(n):
    a0,a1=math.pi*i/n,math.pi*(i+1)/n; m=(a0+a1)/2; hi(ring(a0+.006,a1-.006,R0,R0+.46,0,SP,3),-random.uniform(.0,.012),.12,.018,tone(ring_col(SP+math.sin(m)*(R0+.1)),.06,.01),'v',jit=.003,rough=.007,cuts=2)
def holes(z):
    h=[]
    if Z0<z<SP: h.append((-R0,R0))
    elif SP<=z<SP+R0+.3: w=math.sqrt(max(0,(R0+.3)**2-(z-SP)**2)); h.append((-w,w))
    for x,y,w,hh in WN:
        if y<z<y+hh: h.append((x-w/2,x+w/2))
    return sorted(h)
edges=sorted({0,BASE,H,Z0,SP}|{v for a,b in BAND for v in(a,b)}|{v for x,z,w,h in WN for v in(z,z+h)}); zs=[]
for a,b in zip(edges,edges[1:]):
    if b-a<.05: continue
    k=max(1,round((b-a)/.31)); zs+=[(a+(b-a)*i/k,a+(b-a)*(i+1)/k) for i in range(k)]
zs.append((SP-.0,SP)) if 0 else None
k=0
for z,z1 in zs:
    mid=(z+z1)/2; a=-W/2; segs=[]
    for p,q in holes(mid):
        if p>a: segs.append((a,p))
        a=max(a,q)
    segs.append((a,W/2)); base=mid<BASE
    for p,q in segs:
        if q-p<.04: continue
        hi(rect(p,z,q,z1),.035-(.07 if base else 0),.11,0,(.36,.29,.22),'mor')
        m=max(1,round((q-p)/random.uniform(.55,.78))); c=[p]+[p+(q-p)*((i+1)/m)+(random.uniform(-.09,.09) if i<m-1 else 0) for i in range(m)]
        for u,v in zip(c,c[1:]):
            L=u==-W/2; r=v==W/2; d=.07 if base else 0
            hi(rect(u+(0 if L else .004),z+.004,v-(0 if r else .004),z1-.004),-d-random.uniform(0,.012),.12,.018,tone(ring_col(mid),.085 if not white(mid) else .05,.010),'s%d'%k,jit=.003,rough=.010,cuts=2); k+=1
if DOOR: # panelled door and the blind arch above it
    for s in(-1,1):
        for q in range(4): z=Z0+.12+q*.68; hi(rect(s*.49-.36,z,s*.49+.36,z+.56),.30,.4,.05,tone((.36,.11,.05),.12),'dp',rough=.004,cuts=1)
        hi(rect(*sorted((s*.02,s*R0))[:1],Z0,sorted((s*.02,s*R0))[1],3.12),.34,.42,.01,(.26,.08,.04),'d')
    z=3.5
    while z<SP+R0:
        for x in range(-3,3): hi(rect(x*.5+.004+(.25 if int(z*3)%2 else 0),z+.004,x*.5+.496+(.25 if int(z*3)%2 else 0),z+.30),.30,.42,.02,tone(WHITE,.08),'bl',rough=.008,cuts=2)
        z+=.31
MC=(.36,.29,.22); hi(ring(0,math.pi,R0,R0+.47,0,SP,24),.045,.12,0,MC,'mor')
print('detailed parts',len(HI))
# materials for the flat photograph
def mat(kind,c):
    m=bpy.data.materials.new(kind); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); L.new(em.outputs[0],out.inputs[0])
    geo=N.new('ShaderNodeNewGeometry')
    if kind=='n':
        x=N.new('ShaderNodeVectorMath'); x.operation='MULTIPLY_ADD'; x.inputs[1].default_value=(.5,-.5,.5); x.inputs[2].default_value=(.5,.5,.5); L.new(geo.outputs['Normal'],x.inputs[0]); L.new(x.outputs[0],em.inputs[0]); return m
    ao=N.new('ShaderNodeAmbientOcclusion'); ao.samples=12; ao.inputs['Distance'].default_value=.3
    if kind=='a': L.new(ao.outputs['AO'],em.inputs[0]); return m
    # scanned grain (Poly Haven, CC0) over a quiet tone per block; dirt only where the joints are really occluded
    img=N.new('ShaderNodeTexImage'); img.image=GR; img.projection='FLAT'; mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.62,.62,.62); sw=N.new('ShaderNodeSeparateXYZ'); cb=N.new('ShaderNodeCombineXYZ')
    L.new(geo.outputs['Position'],sw.inputs[0]); L.new(sw.outputs[0],cb.inputs[0]); L.new(sw.outputs[2],cb.inputs[1])
    of=N.new('ShaderNodeVectorMath'); of.inputs[1].default_value=(c[0]*37%1,c[1]*53%1,0); L.new(cb.outputs[0],of.inputs[0]); L.new(of.outputs[0],mp.inputs[0]); L.new(mp.outputs[0],img.inputs[0])
    n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.55; n1.inputs['Detail'].default_value=6; L.new(geo.outputs['Position'],n1.inputs['Vector'])
    def mix(a,b,f,t='MIX'):
        q=N.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type=t
        for s,v in((q.inputs[6],a),(q.inputs[7],b)): (L.new(v,s) if hasattr(v,'links') else setattr(s,'default_value',(*v,1)))
        (L.new(f,q.inputs[0]) if hasattr(f,'links') else setattr(q.inputs[0],'default_value',f)); return q.outputs[2]
    base=mix(tuple(v*.92 for v in c),tuple(min(1,v*1.07) for v in c),n1.outputs[0]); col=mix(base,img.outputs[0],1.,'MULTIPLY')
    g2=N.new('ShaderNodeVectorMath'); g2.operation='SCALE'; g2.inputs['Scale'].default_value=2.; L.new(col,g2.inputs[0]); col=g2.outputs[0]
    dirt=N.new('ShaderNodeMapRange'); dirt.inputs[1].default_value=.6; dirt.inputs[2].default_value=.1; dirt.inputs[4].default_value=.7; L.new(ao.outputs['AO'],dirt.inputs[0]); col=mix(col,(.17,.13,.10),dirt.outputs[0]); L.new(col,em.inputs[0]); return m
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_adaptive_sampling=False; S.cycles.use_denoising=False; S.cycles.pixel_filter_type='BLACKMAN_HARRIS'; S.view_settings.view_transform='Raw'; S.render.film_transparent=False; S.world=bpy.data.worlds.new('w')
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=H; co=bpy.data.objects.new('c',cam); co.location=(0,-10,H/2); co.rotation_euler=(math.pi/2,0,0); S.collection.objects.link(co); S.camera=co
S.render.resolution_y=3072; S.render.resolution_x=941; S.render.image_settings.file_format='PNG'
if 'low' not in sys.argv:
    # join parts by colour to keep the scene light
    for kind,sp in(('n',6),('c',10)):
        S.cycles.samples=sp; cache={}
        for o in HI:
            key=tuple(o['c']) if kind=='c' else 0
            if key not in cache: cache[key]=mat(kind,key)
            o.data.materials.clear(); o.data.materials.append(cache[key])
        S.render.filepath=OUT+kind+'.png'; bpy.ops.render.render(write_still=True)

for o in HI: bpy.data.objects.remove(o)
LO=[]; ledges(Pw(LO),True); bm=bmesh.new(); arc=[(math.cos(a)*R0,SP+math.sin(a)*R0) for a in np.linspace(0,math.pi,25)]
ho=[[(R0,Z0)]+arc+[(-R0,Z0)]]+[rect(x-w/2,z,x+w/2,z+h) for x,z,w,h in WN]
from mathutils.geometry import tessellate_polygon
outer=[(-W/2,0),(W/2,0),(W/2,H),(-W/2,H)]; loops=[outer]+ho; pts=[p for l in loops for p in l]; tri=tessellate_polygon([[Vector((x,z,0)) for x,z in l] for l in loops]); vs=[bm.verts.new((x,0,z)) for x,z in pts]
for t in tri: bm.faces.new([vs[i] for i in t])
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
if sum(f.normal.y*f.calc_area() for f in bm.faces)>0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
for l in ho:
    for i in range(len(l)):
        a,b=l[i],l[(i+1)%len(l)]; bm.faces.new([bm.verts.new(v) for v in((a[0],0,a[1]),(b[0],0,b[1]),(b[0],.42,b[1]),(a[0],.42,a[1]))])
if DOOR: bm.faces.new([bm.verts.new(v) for v in((-R0,.33,Z0),(R0,.33,Z0),(R0,.33,SP+R0),(-R0,.33,SP+R0))])
m=bpy.data.meshes.new('wall'); bm.to_mesh(m); wall=bpy.data.objects.new('wall',m); S.collection.objects.link(wall); LO.append(wall)
# plinth: the wall below stands forward
for a,b in((-W/2,-R0),(R0,W/2)): 
    o=prism(rect(a,0,b,BASE-.05),-.07,.0,.02,WHITE,'pl',seg=1); LO.append(o)
if not DOOR: LO.append(prism(rect(-R0-.01,0,R0+.01,Z0-.02),-.07,.0,.02,WHITE,'pl',seg=1))
BA=[]; P=Pw(BA)
def frame(x0,z0,x1,z1,t,y,c):
    for q in(rect(x0,z0,x0+t,z1),rect(x1-t,z0,x1,z1),rect(x0,z0,x1,z0+t),rect(x0,z1-t,x1,z1)): P(q,y,y+.05,.008,c,'bar',seg=1)
if not DOOR:
    # forged grille: fine uprights, rings between them, a fan in the arch
    for i in range(-3,4): x=i*.24; P(rect(x-.013,Z0,x+.013,SP+math.sqrt(max(0,.9-x*x))),.17,.20,.004,GREEN,'bar',seg=1)
    for z in(Z0+.12,Z0+1.0,Z0+2.05,SP): P(rect(-R0,z-.018,R0,z+.018),.165,.205,.005,GREEN,'bar',seg=1)
    for z in(Z0+.56,Z0+1.52,Z0+2.55):
        for i in range(-3,3): P(ring(0,math.pi,.075,.10,i*.24+.12,z,7),.17,.20,0,GREEN,'bar',seg=1); P(ring(math.pi,2*math.pi,.075,.10,i*.24+.12,z,7),.17,.20,0,GREEN,'bar',seg=1)
    for r in(.36,.66): P(ring(0,math.pi,r,r+.03,0,SP,14),.165,.205,0,GREEN,'bar',seg=1)
    # wooden sash behind it
    C=(.10,.05,.03)
    for x in(-.33,.33): P(rect(x-.03,Z0,x+.03,SP+.9),.31,.36,.006,C,'bar',seg=1)
    for z in(Z0+.05,Z0+1.4,SP): P(rect(-R0,z-.035,R0,z+.035),.31,.36,.006,C,'bar',seg=1)
    P(ring(0,math.pi,R0-.08,R0,0,SP,20),.29,.37,0,C,'bar',seg=1)
    for s in(-1,1): P(rect(min(s*R0,s*(R0-.08)),Z0,max(s*R0,s*(R0-.08)),SP),.29,.37,0,C,'bar',seg=1)
for x,z,w,h in WN:
    frame(x-w/2,z,x+w/2,z+h,.055,.22,GREEN); P(rect(x-.02,z,x+.02,z+h),.23,.27,.005,GREEN,'bar',seg=1)
    for q in((1/3,2/3) if h>2 else (.5,)): P(rect(x-w/2,z+h*q-.015,x+w/2,z+h*q+.015),.23,.27,.005,GREEN,'bar',seg=1)
import json
def dump(L,flat):
    P=[];N=[];C=[]
    for o in L:
        me=o.data; me.calc_loop_triangles(); cn=me.corner_normals; c=o.get('c') or STONE
        for t in me.loop_triangles:
            if o.name.startswith(('bar','b2')) and t.normal.y>.5: continue
            if not o.name.startswith('wall') and t.normal.y>.9: continue
            for l,v in zip(t.loops,t.vertices): q=me.vertices[v].co; n=cn[l].vector if not o.name.startswith('wall') else t.normal; P+=[round(q.x,3),round(q.z,3),round(-q.y,3)]; N+=[round(n.x,2),round(n.z,2),round(-n.y,2)]; C+=[round(k,3) for k in c] if flat else []
    return dict(p=P,n=N,c=C)
json.dump(dict(W=W,H=H,wall=dump(LO,0),bars=dump(BA,1)),open(OUT+'bay.json','w'),separators=(',',':')); d=json.load(open(OUT+'bay.json')); print('tris',len(d['wall']['p'])//9,len(d['bars']['p'])//9)
