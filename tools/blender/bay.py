# One bay of the post office, modelled in Blender: a detailed version is photographed flat into textures, a light version goes into the game.
import bpy,bmesh,math,random,sys,numpy as np
from mathutils import Vector,noise
random.seed(5); OUT='/tmp/bay/'; import os; os.makedirs(OUT,exist_ok=True)
W,H=4.1,15.0; R0=1.15; SP=5.1; WN=[(s*1.0,y) for y in(8.25,11.55) for s in(-1,1)]; WW,WH=.98,1.95
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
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
def details(P,low):
    """the parts that stand out from the wall, same for both versions"""
    b=dict(seg=1 if low else 4)
    n=11; g=.0 if low else .018
    if low:
        P(ring(0,math.pi,R0,R0+.5,0,SP,18),-.13,.0,.05,PALE,'arch',**b)
        for s in(-1,1): P(rect(*(sorted((s*R0,s*(R0+.42)))[0],0.0,sorted((s*R0,s*(R0+.42)))[1],SP)),-.10,.0,.04,PALE,'jamb',**b)
    else:
        for i in range(n):
            a0,a1=math.pi*i/n,math.pi*(i+1)/n; k=i==n//2; P(ring(a0+g*.7,a1-g*.7,R0,R0+(.5 if not k else .62),0,SP),-.13-(.05 if k else random.uniform(0,.025)),.05,.035,tone(PALE,.09),'v',rough=.012,cuts=2,**b)
        for s in(-1,1):
            z=0;i=0
            while z<SP-.02:
                h=min(.46+random.uniform(-.03,.03),SP-z); w=.52 if i%2 else .36; x0,x1=sorted((s*R0,s*(R0+w))); P(rect(x0,z+g/2,x1,z+h-g/2),-.10-random.uniform(0,.02),.05,.03,tone(PALE,.1),'j',jit=.004,rough=.012,cuts=2,**b); z+=h;i+=1
    P([(-.17,SP+R0-.06),(.17,SP+R0-.06),(.25,SP+R0+.62),(-.25,SP+R0+.62)],-.27,.0,.06,PALE,'key',**b)
    for x,z in WN:
        for s in(-1,1): x0,x1=sorted((x+s*WW/2,x+s*(WW/2+.13))); P(rect(x0,z,x1,z+WH),-.07,.0,.025,PALE,'wj',**b)
        P([(x-WW/2-.2,z+WH),(x+WW/2+.2,z+WH),(x+WW/2+.13,z+WH+.3),(x,z+WH+.4),(x-WW/2-.13,z+WH+.3)],-.12,.0,.03,PALE,'wl',**b)
        P(rect(x-WW/2-.2,z-.17,x+WW/2+.2,z),-.24,.0,.04,PALE,'sill',**b)
        for s in(-1,1): P(rect(x+s*.42-.06,z-.42,x+s*.42+.06,z-.15),-.15,.0,.035,PALE,'br',**b)
def shutters(P,low):
    for i,(x,z) in enumerate(WN):
        for s in(-1,1):
            w=.36; c=x+s*(WW/2+.20); x0,x1=c-w/2,c+w/2
            if low: P(rect(x0,z+.03,x1,z+WH-.02),-.13,-.075,.012,TEAL,'sh',seg=1); continue
            for q in(rect(x0,z+.03,x0+.055,z+WH-.02),rect(x1-.055,z+.03,x1,z+WH-.02),rect(x0+.05,z+.03,x1-.05,z+.13),rect(x0+.05,z+WH-.12,x1-.05,z+WH-.02),rect(x0+.05,z+.95,x1-.05,z+1.04)): P(q,-.13,-.075,.012,tone(TEAL,.14,.01),'sh')
            y=z+.15
            while y<z+WH-.14:
                if not z+.90<y<z+1.03:
                    o=P(rect(x0+.05,y,x1-.05,y+.062),-.122,-.095,.008,tone(TEAL,.2,.012),'sl')
                    for v in o.data.vertices: v.co.y+=(v.co.z-y-.03)*.42
                y+=.068
def cornice(P,low):
    prof=lambda z0,pts:[(z0+z,-d) for z,d in pts]
    for z0,pts in ((7.12,[(0,.02),(.05,.10),(.10,.13),(.15,.13),(.18,.20),(.25,.25),(.31,.25),(.34,.18),(.36,.02)]),(10.95,[(0,.02),(.04,.08),(.12,.11),(.16,.10),(.18,.02)]),(14.2,[(0,.02),(.06,.10),(.14,.13),(.2,.22),(.30,.34),(.40,.40),(.50,.42),(.56,.42),(.60,.34),(.62,.02)])):
        bm=bmesh.new(); xs=np.linspace(-W/2,W/2,2 if low else 90); q=prof(z0,pts); g=[[bm.verts.new((x,d+(0 if low else noise.noise(Vector((x*5,z*7,3)))*.012),z+(0 if low else noise.noise(Vector((x*3,z*5,9)))*.008))) for z,d in q] for x in xs]
        for i in range(len(xs)-1):
            for j in range(len(q)-1): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
        m=bpy.data.meshes.new('cor'); bm.to_mesh(m); o=bpy.data.objects.new('cor',m); S.collection.objects.link(o); o['c']=PALE; [setattr(f,'use_smooth',True) for f in m.polygons]; P.L.append(o)
        if not low and z0>14:
            for i in range(8): x=-W/2+(i+.5)*W/8; hi(rect(x-.09,14.02,x+.09,14.3),-.22,0,.03,tone(PALE,.06),'dent')
# ---------- detailed version
class Pw:
    def __init__(s,L): s.L=L
    def __call__(s,*a,**k): o=prism(*a,**k); s.L.append(o); return o
PH=Pw(HI); details(PH,False); shutters(PH,False); cornice(PH,False)
def holes(z0,z1):
    h=[]; z=(z0+z1)/2
    if z<SP: h.append((-R0-.02,R0+.02))
    elif z<SP+R0+.1: w=math.sqrt(max(0,(R0+.12)**2-(z-SP)**2)); h.append((-w,w))
    for x,y in WN:
        if y-.02<z<y+WH+.02: h.append((x-WW/2,x+WW/2))
    return sorted(h)
z=0;k=0
while z<H:
    h=min(random.choice((.38,.42,.46)),H-z)
    if H-z-h<.2: h=H-z
    x=-W/2; cur=[]; e=[]; off=random.uniform(.2,.7)
    segs=[]; a=-W/2
    for p,q in holes(z,z+h):
        if p>a: segs.append((a,p)); 
        a=max(a,q)
    segs.append((a,W/2))
    for p,q in segs:
        if q-p<.05: continue
        n=max(1,round((q-p)/random.uniform(.68,.95))); c=[p]+[p+(q-p)*((i+1)/n)+(random.uniform(-.13,.13) if i<n-1 else 0) for i in range(n)]
        for u,v in zip(c,c[1:]):
            L=p==-W/2 and u==p; r=v==W/2
            hi(rect(u+(.0 if L else .008),z+.008,v-(.0 if r else .008),z+h-.008),-random.uniform(.0,.028),.12,.03,tone(STONE,.17,.035),'s%d'%k,jit=.006,rough=.02,cuts=3); k+=1
    z+=h
mortar=hi(rect(-W/2,0,W/2,H),.035,.1,0,(.46,.36,.26),'mortar')
print('detailed parts',len(HI))
# materials for the flat photograph
def mat(kind,c):
    m=bpy.data.materials.new(kind); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); L.new(em.outputs[0],out.inputs[0])
    geo=N.new('ShaderNodeNewGeometry')
    if kind=='n':
        x=N.new('ShaderNodeVectorMath'); x.operation='MULTIPLY_ADD'; x.inputs[1].default_value=(.5,-.5,.5); x.inputs[2].default_value=(.5,.5,.5); L.new(geo.outputs['Normal'],x.inputs[0]); L.new(x.outputs[0],em.inputs[0]); return m
    ao=N.new('ShaderNodeAmbientOcclusion'); ao.samples=12; ao.inputs['Distance'].default_value=.3
    if kind=='a': L.new(ao.outputs['AO'],em.inputs[0]); return m
    # hand-painted look: broad brush patches, worn light edges, warm dirt in the joints
    n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=1.6; n1.inputs['Detail'].default_value=2; n1.inputs['Distortion'].default_value=1.6
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=5; n2.inputs['Detail'].default_value=2; n2.inputs['Distortion'].default_value=.8
    for n in(n1,n2): L.new(geo.outputs['Position'],n.inputs['Vector'])
    def mix(a,b,f,t='MIX'):
        q=N.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type=t
        for s,v in((q.inputs[6],a),(q.inputs[7],b)): (L.new(v,s) if hasattr(v,'links') else setattr(s,'default_value',(*v,1)))
        (L.new(f,q.inputs[0]) if hasattr(f,'links') else setattr(q.inputs[0],'default_value',f)); return q.outputs[2]
    def ramp(v,a,b): r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=a; r.inputs[2].default_value=b; r.interpolation_type='SMOOTHSTEP'; L.new(v,r.inputs[0]); return r.outputs[0]
    col=mix(tuple(v*.80 for v in c),tuple(min(1,v*1.16) for v in c),ramp(n1.outputs[0],.35,.65)); col=mix(col,tuple(min(1,v*1.3+.03) for v in c),ramp(n2.outputs[0],.60,.95)); 
    pt=N.new('ShaderNodeAttribute'); pt.attribute_name='edge'
    ea=N.new('ShaderNodeAmbientOcclusion'); ea.samples=12; ea.inside=True; ea.inputs['Distance'].default_value=.05; ed=N.new('ShaderNodeMapRange'); ed.inputs[1].default_value=.95; ed.inputs[2].default_value=.45; L.new(ea.outputs['AO'],ed.inputs[0])
    col=mix(col,tuple(min(1,v*1.35+.08) for v in c),ed.outputs[0]); dirt=N.new('ShaderNodeMapRange'); dirt.inputs[1].default_value=.75; dirt.inputs[2].default_value=.2; L.new(ao.outputs['AO'],dirt.inputs[0]); col=mix(col,(.20,.115,.085),dirt.outputs[0]); L.new(col,em.inputs[0]); return m
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.use_denoising=False; S.cycles.pixel_filter_type='BLACKMAN_HARRIS'; S.view_settings.view_transform='Raw'; S.render.film_transparent=False; S.world=bpy.data.worlds.new('w')
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=H; co=bpy.data.objects.new('c',cam); co.location=(0,-10,H/2); co.rotation_euler=(math.pi/2,0,0); S.collection.objects.link(co); S.camera=co
S.render.resolution_y=2048; S.render.resolution_x=560; S.render.image_settings.file_format='PNG'
if 'low' not in sys.argv:
    # join parts by colour to keep the scene light
    for kind,sp in(('n',12),('c',20)):
        S.cycles.samples=sp; cache={}
        for o in HI:
            key=tuple(o['c']) if kind=='c' else 0
            if key not in cache: cache[key]=mat(kind,key)
            o.data.materials.clear(); o.data.materials.append(cache[key])
        S.render.filepath=OUT+kind+'.png'; bpy.ops.render.render(write_still=True)
for o in HI: bpy.data.objects.remove(o)
# ---------- light version for the game
LO=[]; PL=Pw(LO); details(PL,True); shutters(PL,True); cornice(PL,True)
bm=bmesh.new(); arc=[(math.cos(a)*R0,SP+math.sin(a)*R0) for a in np.linspace(0,math.pi,19)]; ho=[[(R0,0)]+arc+[(-R0,0)]]+[rect(x-WW/2,z,x+WW/2,z+WH) for x,z in WN]
# wall outline runs around the arch, windows are holes
from mathutils.geometry import tessellate_polygon
outer=[(-W/2,0)]+[(-R0,0)]+arc[::-1]+[(R0,0)]+[(W/2,0),(W/2,H),(-W/2,H)]
loops=[outer]+[r for r in ho[1:]]; pts=[p for l in loops for p in l]; tri=tessellate_polygon([[Vector((x,z,0)) for x,z in l] for l in loops]); vs=[bm.verts.new((x,0,z)) for x,z in pts]
for t in tri: bm.faces.new([vs[i] for i in t])
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
if bm.faces and sum(f.normal.y*f.calc_area() for f in bm.faces)>0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
D=.42
for l,cl in((ho[0],False),*((h,True) for h in ho[1:])):
    n=len(l)
    for i in range(n if cl else n-1):
        a,b=l[i],l[(i+1)%n]; bm.faces.new([bm.verts.new(v) for v in((a[0],0,a[1]),(b[0],0,b[1]),(b[0],D,b[1]),(a[0],D,a[1]))])
m=bpy.data.meshes.new('wall'); bm.to_mesh(m); wall=bpy.data.objects.new('wall',m); S.collection.objects.link(wall); LO.append(wall)
def bars(P):
    y0,y1=.26,.34; C=(.15,.085,.05)
    for x in(-.58,0,.58): P(rect(x-.035,0,x+.035,SP+math.sqrt(max(0,R0*R0-x*x))),y0,y1,.01,C,'bar',seg=1)
    for z in(.9,1.95,3.0,4.05,SP): P(rect(-R0,z-.03,R0,z+.03),y0,y1,.01,C,'bar',seg=1)
    P(ring(0,math.pi,.5,.56,0,SP,12),y0,y1,.01,C,'bar',seg=1); P(ring(0,math.pi,R0-.09,R0,0,SP,18),y0-.02,y1,.01,C,'bar',seg=1)
    for s in(-1,1): P(rect(*((s*R0-(.09 if s>0 else 0)),0,(s*R0+(0 if s>0 else .09)),SP)),y0-.02,y1,.01,C,'bar',seg=1)
    P(rect(-R0,0,R0,.55),y0-.03,y1,.02,C,'bar',seg=1)
    for x,z in WN:
        P(rect(x-.03,z,x+.03,z+WH),y0-.06,y1-.06,.008,TEAL,'b2',seg=1)
        for q in(z+.65,z+1.3): P(rect(x-WW/2,q-.02,x+WW/2,q+.02),y0-.06,y1-.06,.008,TEAL,'b2',seg=1)
        for s in(-1,1): P(rect(*sorted((x+s*WW/2,x+s*(WW/2-.06)))[:1],z,sorted((x+s*WW/2,x+s*(WW/2-.06)))[1],z+WH),y0-.08,y1-.06,.008,TEAL,'b2',seg=1)
        for q in(z,z+WH-.06): P(rect(x-WW/2,q,x+WW/2,q+.06),y0-.08,y1-.06,.008,TEAL,'b2',seg=1)
BA=[]; bars(Pw(BA))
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
