"""Blender 4.3. Run blender -b -t 4 -P valley.py. All placement units are metres."""
import bpy, math, random, os, sys
from mathutils import Vector, Matrix
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT=os.path.dirname(os.path.abspath(__file__))
rng=random.Random(714)
r=rng.random
steel='58666b'; ink='24323c'; zinc='aeb5ad'; white='e6e6d5'; dark='142029'; rust='bc451b'; orange='ff772a';sun='ffa931'; glass='315264';blue='98eafd';green='677874'
def rgb(c):return [((int(c[k:k+2],16)/255+.055)/1.055)**2.4 for k in (0,2,4)]
V=[];F=[];C=[]; objs=[]; uvs={}
def mesh(p,faces,c):
 i=len(V);V.extend((x,-z,y) for x,y,z in p)
 for f in faces:
  F.append(tuple(i+u for u in f));C.append(c)
def foliage_material():
 mat=bpy.data.materials.get('Spruce and grass')
 if mat:return mat
 mat=bpy.data.materials.new('Spruce and grass')
 mat.use_nodes=True
 graph=mat.node_tree
 def add(kind,x,y):
  o=graph.nodes.new(kind);o.location=(x,y);return o
 uv=add('ShaderNodeTexCoord',-1030,0)
 mask=add('ShaderNodeTexImage',-760,80)
 mask.image=bpy.data.images.load(os.path.join(ROOT,'sprigs.png'))
 mask.image.colorspace_settings.name='Non-Color'
 mask.image.pack()
 graph.links.new(uv.outputs['UV'],mask.inputs['Vector'])
 split=add('ShaderNodeSeparateXYZ',-750,-350)
 graph.links.new(uv.outputs['UV'],split.inputs[0])
 def math_node(mode,src,limit,x,y):
  op=add('ShaderNodeMath',x,y);op.operation=mode;graph.links.new(src,op.inputs[0])
  op.inputs[1].default_value=limit
  return op
 trunk=math_node('LESS_THAN',split.outputs[0],.0001,-505,-370)
 clip=math_node('GREATER_THAN',mask.outputs[0],.178,-458,-147)
 opacity=math_node('MAXIMUM',clip.outputs[0],1,-245,-195)
 graph.links.new(trunk.outputs[0],opacity.inputs[1])
 color=add('ShaderNodeVertexColor',-458,221);color.layer_name='Color'
 bsdf=graph.nodes.get('Principled BSDF')
 graph.links.new(color.outputs['Color'],bsdf.inputs['Base Color'])
 graph.links.new(opacity.outputs[0],bsdf.inputs['Alpha'])
 return mat
with open(os.path.join(ROOT,'industrial.py')) as definitions:
 exec(compile(definitions.read(),'industrial.py','exec'))
def save(name,x,z):
 m=bpy.data.meshes.new(name);m.from_pydata(V,[],F);m.update()
 if uvs:
  layer=m.uv_layers.new(name='Sprigs',do_init=False)
  for idx,coords in uvs.items():
   for i,uv in zip(m.polygons[idx].loop_indices,coords):layer.data[i].uv=uv
  uvs.clear()
 surface_data(m,name)
 # Geometry is authored in right handed Y-up coordinates.
 attr=m.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='CORNER')
 for f,c in zip(m.polygons,C):
  col=rgb(c)+[1]
  for i in f.loop_indices:attr.data[i].color=col
 mat=bpy.data.materials.get('Paint') or bpy.data.materials.new('Paint')
 if not mat.use_nodes:
  mat.use_nodes=True
  a=mat.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='Color'
  mat.node_tree.links.new(a.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 if name.startswith('Fir') or name=='Tuft':mat=foliage_material()
 m.materials.append(mat)
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.location=(x,-z,0);objs.append(o)
 V.clear();F.clear();C.clear()
def box(c,x,y,z,w,h,d,angle=0,axis='Z'):
 p=[]
 rot=Matrix.Rotation(angle,3,axis)
 for a,b,l in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
  p.append(rot@Vector((w*a/2,h*b/2,d*l/2))+Vector((x,y,z)))
 mesh(p,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)],c)
def beam(c,a,b,s,t=None):
 A,B=Vector(a),Vector(b);v=B-A;q=v.to_track_quat('Y','Z')
 p=[q@Vector((x*s/2,y*v.length/2,z*(t or s)/2))+(A+B)/2 for x,y,z in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
 mesh(p,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)],c)
def tube(c,x,y,z,a,b,h,n=12):
 P=[(x+radius*cos(i*2*pi/n),y+dy,z+radius*sin(i*2*pi/n)) for dy,radius in [(0,a),(h,b)] for i in range(n)]
 mesh(P,[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]+[tuple(range(n)),tuple(reversed(range(n,2*n)))],c)
# Maintenance hangar. Negative Z is the forecourt.
box('70767a',0,-.23,0,32,.5,25)
mesh([(-15.47,11.17,11.5),(15.47,11.17,11.5),(0,14.33,11.5)],[(0,1,2)],ink)
box(steel,0,5.6,11.5,31,11.2,1)
for s in (-1,1):
 box('87918d',s*15,5.5,0,1,11,24)
 box('808d8b',s*11.75,5.3,-11.5,7.5,10.6,1)
 for i in range(24):
  box('6d7b79',s*15.54,5.7,i-11.5,.18,9.2,.21)
 for i in range(7):box('566160',s*(8.5+i),5,-12.03,.11,9,.13)
 for i in range(5):
  z=i*6-12
  box(ink,s*15,5.3,z,1.7,10.6,.44)
  box(zinc,s*15,2,z,2,4,.75)
  box(rust,s*15,3.6,z,2.07,.52,.84)
  beam(ink,(0,13.8,z),(s*15.8,10.4,z),.48)
  beam(steel,(s*11,11,z),(s*14.8,7,z),.38)
  box(blue,s*6,11.9,z,4,.1,.2)
 box(ink,s*8.05,5,-12.1,.87,10,.69)
 box(rust,s*8.05,5,-12.48,.5,9.8,.14)
 for y in range(6):box(sun,s*8.05,y*.59+.45,-12.6,.36,.32,.1,.44)
 for i in range(3):
  box(dark,s*(9.8+i*1.65),7.4,-12.1,1.54,1.85,.3)
  box(glass,s*(9.8+i*1.65),7.4,-12.28,1.4,1.61,.1)
 box(ink,s*7.8,12.38,0,16.5,.5,26,-s*.205)
 for i in range(17):box(steel,s*7.8,12.69,i*1.55-12.4,16.45,.16,.14,-s*.205)
 for i in range(3):
  box(ink,s*11,1.55,-12.15+i*.01,4.5,.12,.28) if i==0 else None
 box(sun,s*6,.05,0,.16,.025,22)
 box(dark,s*12,1.8,4,4.5,3.6,6)
 for i in range(8):box(steel,s*9.7,i*.37+.4,4,.08,.12,5.8)
box(ink,0,10.7,-12.2,30,2.6,.82)
box('495859',0,12.24,-12,18,1.3,.45)
box(steel,0,13.11,-12,9,.61,.47)
box(orange,0,9.44,-12.7,30,.15,.24)
for i in [-12,-6,0,6,12]:
 box(dark,i,9.23,-12.6,2.6,.27,.65)
 box(led,i,9.19,-13,2.34,.16,.1)
for i in range(6):box(steel,0,8.38+i*.15,-11.9,16,.12,.3)
for s in (-1,1):
 for i in range(6):
  box(white,s*4.5,.057,i*2.6-8,1.6,.03,.12)
save('Hangar',-26,0)
# Through truss, independently traversable deck.
box(ink,0,-.68,0,15,1.17,44)
box('565958',0,-.08,0,14.9,.16,44)
for s in [-1,1]:
 box(zinc,s*6.98,.2,0,.94,.42,44)
 box(white,s*5.55,.008,0,.13,.016,44)
 for y in [.68,1.26]:box(ink,s*6.87,y,0,.11,.15,44)
 for i in range(23):box(steel,s*6.87,.87,2*i-22,.12,1.17,.12)
 for z in [-18,18]:box('838582',s*5.75,-4,z,2.35,7.5,4)
 x=s*7.16
 for y in [.25,8.8]:
  box(rust,x,y,0,.62,.66,44)
  box('f7813b',x,y+.35,0,.78,.11,44)
 for i in range(9):
  z=-22+i*5.5
  box(rust,x,4.5,z,.5,8.6,.54)
  box(orange,x-s*.29,4.5,z,.1,8.6,.52)
  for y in [1,8.05]:box('9c3d20',x,y,z,.78,1.18,.91)
  if i<8:beam('d45622',(x,.8 if i%2 else 8.2,z),(x,8.2 if i%2 else .8,z+5.5),.45)
  if i%2==0:
   if s==1:box(rust,0,8.8,z,14.5,.62,.55)
   beam(rust,(x,6.7,z),(s*4.5,8.82,z),.37)
   box(sun,x*.93,1.55,z,.25,.43,.34)
for i in range(11):box(sun,0,.014,i*4-20,.16,.02,2.55)
save('Truss',8,0)
# Control tower, comms mast and auxiliary structures
box(steel,0,6,0,5,12,4.8)
for s in [-1,1]:
 box(ink,2.45*s,6.45,0,.52,12.9,5.1)
 for u in [-1,1]:
  beam(zinc,(s*3.4,.05,u*2.4),(s*2.46,9,u*2.4),.67)
  box(ink,s*3.5,.59,u*2.4,1,1.2,1)
for i in range(5):box(dark,0,i*1.74+1,-2.44,4.75,.11,.1)
box(rust,0,8.7,0,5.63,1.3,5.27)
box(ink,0,11.5,0,9.5,.72,8.6)
box(zinc,0,12.2,0,8.4,.91,7.5)
box(glass,0,13.7,0,8.1,2.14,7.2)
for s in (-1,1):
 for i in range(-2,3):box(ink,i*2,13.7,s*3.64,.16,2.2,.14)
 for i in range(-2,3):box(ink,s*4.1,13.7,i*1.8,.18,2.2,.15)
box(ink,0,14.86,0,9.5,.41,8.6);box(rust,0,15.2,0,9.63,.38,8.75)
box(zinc,-1,15.82,0,4,.95,3)
tube(steel,-2,15,0,.16,.08,7)
tube(orange,-2,22,0,.18,.18,.44)
for i in range(5):box(zinc,-2,18+i*.83,0,2.4-i*.31,.08,.08)
tube(ink,2,15,0,.17,.06,4);tube(white,2,16,0,.36,.36,1.8)
save('Control',26,0)
for s in (-1,1):
 for u in (-1,1):beam(steel,(s*2,0,u*2),(s*.5,32,u*.5),.24)
 for j in range(8):
  y=j*4;w=2-j*.1875;l=w-.1875;c=white if j in (5,7) else rust
  for a in [-1,1]:
   beam(c,(s*w,y,a*w),(s*l,y+4,-a*l),.116)
   beam(c,(a*w,y,s*w),(-a*l,y+4,s*l),.116)
  box(steel,s*w,y,0,.18,.2,w*2);box(steel,0,y,s*w,w*2,.2,.18)
 box(steel,0,26,s*.85,9,.4,.31)
 for i in range(4):tube(ink,s*4,24+i*.42,0,.34,.34,.24)
tube(steel,0,32,0,.22,.072,6);tube(orange,0,38,0,.18,.18,.5)
save('Relay',36,0)
tube(steel,0,0,0,4.2,4.2,1,48);tube('c0bfae',0,1,0,4,4,13,64)
tube(white,0,14,0,4.2,2.3,1.3,48)
for y in [1,4,7,10,13.8]:tube(steel,0,y,0,4.1,4.1,.1,48)
tube(rust,0,11,0,4.04,4.04,1.4,64)
for s in (-1,1):box(ink,s*.45,7,4.19,.1,14,.13)
for i in range(32):box(steel,0,i*.44,4.19,.98,.06,.1)
save('Tank',49,0)
for n,c in enumerate(['a54c2e','466571','ae853f']):
 box(c,0,1.45,0,6,2.85,2.5)
 for s in [-1,1]:
  for i in range(18):box(c,i*.33-2.8,1.46,s*1.256,.134,2.68,.12)
  for i in [-1,1]:
   box(ink,s*2.94,1.45,i*1.22,.16,2.9,.16)
   box(steel,0,1.45+i*1.37,s*1.26,6,.13,.12)
   for j in [-.75,-.25,.25,.75]:box(zinc,s*3.03,1.44,j,.05,2.8,.05)
  box(white,2.05,2,s*1.34,1.1,.58,.04)
 save('Cargo'+str(n),25+n*8,10)
# Precast Jersey barrier with an angled lower section.
for s in [-1,1]:
 beam('a49f8f',(-2.3,.37,s*.39),(2.3,.37,s*.39),.18)
box('a49f8f',0,.162,0,4.6,.324,1)
for s in [-1,1]:
 mesh([(x,y,z*s) for x in [-2.3,2.3] for y,z in [(.31,.499),(.68,.28)]],[(0,2,3,1)],'a49f8f')
box('b6b3a5',0,.727,0,4.55,.95,.56)
for s in [-1,1]:
 box(steel,s*1.69,.22,0,.32,.28,1.02)
 box(ink,s*1.69,.22,0,.21,.15,1.032)
 box(iron,s*1.56,1.2,0,.46,.09,.33)
for j in [-1,1]:
 for i in range(7):box(ink if i%2 else 'e89222',i*.6-1.8,.91,j*.29,.43,.47,.03,.4)
for x in (-1.6,1.6):box(amber,x,1.28,0,.3,.14,.17)
save('Barrier',27,15)
tube(ink,0,0,0,.32,.11,9,8);tube(orange,0,1,0,.32,.27,1,8)
beam(steel,(0,9,0),(2,10,0),.24);box(ink,2.2,10,0,1.7,.35,.68);box(led,2.2,9.8,0,1.48,.12,.55)
save('Lamp',32,15)
hangar_trim()
more_trim()
# UV windows in the sprigs coverage atlas. Each tree is a tapered trunk
# with drooping branches, a horizontal spray and a tilted vertical spray.
def spray(p,c,u=0,v=0,w=.5,h=.5,steps=1):
 # Horizontal seams let the shader flex the card without detaching the base.
 a,b,d,e=map(Vector,p)
 for j in range(steps):
  low,high=j/steps,(j+1)/steps
  uvs[len(F)]=[(u,v+h*low),(u+w,v+h*low),(u+w,v+h*high),(u,v+h*high)]
  mesh([a.lerp(e,low),b.lerp(d,low),b.lerp(d,high),a.lerp(e,high)],[(0,1,2,3)],c)
def flexible_trunk():
 n=8
 p=[]
 for j in range(7):
  q=j/6;radius=.25-.212*q
  p.extend((radius*cos(i*2*pi/n),-.86+11.21*q,radius*sin(i*2*pi/n)) for i in range(n))
 faces=[(j*n+i,j*n+i+n,j*n+(i+1)%n+n,j*n+(i+1)%n) for j in range(6) for i in range(n)]
 mesh(p,faces+[tuple(range(n)),tuple(reversed(range(6*n,7*n)))],'4f402f')
for k in range(3):
 flexible_trunk()
 tube('3f3328',0,-.38,0,.37,.185,1.4,12)
 n=17-k
 y0=[1.3,2.05,2.7][k]
 for j in range(n):
  t=j/n
  y=y0+(10.52-y0)*t
  f=(8 if j<12 else 6)
  a0=j*2.4+r()
  for i in range(f):
   a=a0+2*pi*(i+.4*r())/f
   R=(.65+.57*r())*((2.53-.22*k)*(1-t)**.73+.27)
   dy=R*(-.01-.43*r()+.48*t**2)+.12
   H=y+r()*.51; dx=cos(a);dz=sin(a)
   col=rng.choice(['355937','355b41','426040','376043','436542','435e36'])
   # The vertical plane hangs mostly below the branch axis.
   for w,b,h in [(.37,.13*(r()-.5),-.035),(.062,.28,-.02)]:
    pts=[]
    for s,l in [(-1,0),(1,0),(1,1),(-1,1)]:
     q=s*w*R
     pts.append((dx*l*R-dz*q,H+dy*l+R*(b*s+h),dz*l*R+dx*q))
    spray(pts,col)
 for j in range(3):
  a=j*pi/3;dx=.44*cos(a);dz=.44*sin(a)
  spray([(-dx,9.69,-dz),(dx,9.69,dz),(dx,11.34,dz),(-dx,11.34,-dz)],'47693d')
 save('Fir'+str(k),25+k*7,26)
for j in range(2):
 a=j*pi/2;dx=2.87*cos(a);dz=2.87*sin(a)
 spray([(-dx,-.22,-dz),(dx,-.22,dz),(dx,11.3,dz),(-dx,11.3,-dz)],'42653e',0,.5,.25,.5,3)
save('Fir3',46,26)
# Fractured stones with rounded shoulders, two scales of roughness and slanted bedding.
for k in range(3):
 f=14;P=[]
 for rr,y in [(.88,-.53),(1.04,.07),(.97,.45),(.77,.81),(.56,1.02),(.28,1.13)]:
  for j in range(f):
   a=j*2*pi/f;d=rr*(1+.084*sin(3*a+k+y)+.05*sin(a*5+y)+.056*(r()-.5))
   P.append((d*cos(a)+y*.22,y+.082*r()+.17*cos(a+k)*rr,d*sin(a)*(.92+k*.08)))
 tris=[]
 for i in range(5):
  for j in range(f):
   x=i*f+j;b=i*f+(j+1)%f
   tris.extend([(x,x+f,b),(b,x+f,b+f)])
 mesh(P,tris+[tuple(reversed(range(5*f,6*f)))],['73746f','787672','7c827e'][k])
 save('Stone'+str(k),27+k*6,33)
for i in range(3):
 a=i*pi/3+.22*r();x=.48*cos(a);z=.48*sin(a);h=.42+.23*r()
 spray([(-x,-.025,-z),(x,-.025,z),(x+.09,h,z),(-x+.09,h,-z)],'889144',.5,0,.5,.5,3)
save('Tuft',47,33)
# Road ironwork, continued on the opposite side of the highway.
box('30353a',0,.009,0,.44,.02,.9)
for j in range(14):box('646662',0,.026,j*.062-.40,.44,.03,.025)
for s in [-1,1]:box('7c7c73',s*.21,.026,0,.039,.03,.94)
save('Drain',48,34)
box('383734',0,.012,0,.17,.028,.18)
box('b7b6a8',0,.035,0,.144,.04,.12)
for s in [-1,1]:box('ffbd50',0,.033,s*.063,.106,.029,.018)
save('Stud',49,34)
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/Valley.blend',compress=True)
for o in objs:o.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=ROOT+'/Valley.glb',export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_normals=True,export_yup=True,export_animations=False)
