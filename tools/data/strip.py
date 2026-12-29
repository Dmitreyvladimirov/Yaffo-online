import json,math,sys
from math import cos,radians
from PIL import Image,ImageDraw;Image.MAX_IMAGE_PIXELS=None
from shapely.geometry import LineString
import numpy as np
from scipy import ndimage as N
ox,oy=34.7583,32.0520;kx=111320*cos(radians(oy));ky=110950
P=lambda c:((c[0]-ox)*kx,-(c[1]-oy)*ky)
x0,z0=P((34.7520,32.0578));x1,z1=P((34.7645,32.0450))
a=Image.open('../ortho/j20.jpg');W,H=a.size;A=np.asarray(a)
rails=[LineString([P(c) for c in r['geometry']['coordinates']]) for r in json.load(open('../data-jaffa/segment.json')) if r['subtype']=='rail' and r['class']=='light_rail']
from shapely.geometry import box
rails=[g for g in rails if g.intersection(box(x0,z0,x1,z1)).length>250]
xat=lambda l,z:next((p.x for p in [l.intersection(LineString([(-400,z),(600,z)]))] if p.geom_type=='Point'),None)
print(len(rails),[(round(z),[round(xat(l,z),1) if xat(l,z) is not None else None for l in rails]) for z in range(500,776,40)])
za,zb=float(sys.argv[1]),float(sys.argv[2]);k=float(sys.argv[3]);hw=float(sys.argv[4])
Z=np.arange(za,zb,1/k);X=np.arange(-hw,hw,1/k)
mid=np.array([np.mean([xat(l,z) for l in rails if xat(l,z) is not None] or [np.nan]) for z in np.arange(za,zb+1,2)]);M=np.interp(Z,np.arange(za,zb+1,2),mid)
gx=(M[:,None]+X[None]-x0)/(x1-x0)*W;gz=np.repeat(((Z-z0)/(z1-z0)*H)[:,None],len(X),1)
im=np.stack([N.map_coordinates(A[...,c],[gz,gx],order=1) for c in range(3)],-1);im=Image.fromarray(im.astype(np.uint8)).transpose(Image.ROTATE_90)
d=ImageDraw.Draw(im)
for o in range(int(-hw)+2,int(hw),2): y=(hw-o)*k; d.line([0,y,6 if o%10 else 16,y],fill=(255,0,0),width=1)
for o in range(-20,21,10): d.text((18,(hw-o)*k-5),str(o),fill=(255,255,0))
for z in range(int(math.ceil(za/10)*10),int(zb),10): d.line([(z-za)*k,im.size[1]-8,(z-za)*k,im.size[1]],fill=(255,0,0)); d.text(((z-za)*k,im.size[1]-20),str(z),fill=(255,255,0))
im.save(sys.argv[5]);print(im.size)
