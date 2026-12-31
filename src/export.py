# Run with Blender: blender -b Frame-Overdrive-Factions-01.blend --python src/export.py
import bpy as b, struct, gzip, json
from pathlib import Path
sc=b.context.scene
p=Path(__file__).resolve().parent
s=json.loads((p/'skeleton.json').read_text())
s['groups']=[]
def get(prefix):return next(c for c in sc.collection.children if c.name.startswith(prefix))
base,steel,zkit,xkit=[get(x) for x in ('00 |','01 |','02 |','03 |')]
kits=sorted([c for c in sc.collection.children if c.get('Faction')=='FrameX' and c.name[:2].isdigit() and int(c.name[:2])>=4],key=lambda c:int(c.name[:2]))
assert len(kits)==11
for kit in (base,steel,zkit,xkit,*kits):kit.hide_viewport=False
b.context.view_layer.update();d=b.context.evaluated_depsgraph_get()
def bone(o):
 p=o
 while p and (p.type=='MESH' or p.name.startswith('Shell carrier')):p=p.parent
 name=p.name
 if name.startswith('UNIT'):return 'Hips'
 if name.startswith('Head'):return 'Head'
 if name=='Spine':return name
 return {'Shoulder':'UpperArm','Elbow':'Forearm','Wrist':'Hand','Hip':'Thigh','Knee':'Shin','Ankle':'Foot','Floating pauldron':'Guard'}[name.split(' | ')[1]]+'.'+name[0]

troops=sorted([c for c in sc.collection.children if c.get('Role')=='Infantry'],key=lambda c:c.name)
assert len(troops)==12
for t in troops:t.hide_viewport=False
b.context.view_layer.update()
def export(filename,collections):
 buf=bytearray();mapping=[]
 for c in collections:
  vertices={};ids=[];joints=[]
  for obj in c.all_objects:
   if obj.type!='MESH':continue
   joint=bone(obj);ev=obj.evaluated_get(d);m=ev.data;M=ev.matrix_world;N=M.inverted().transposed().to_3x3()
   m.calc_loop_triangles()
   points=[M@v.co for v in m.vertices];normals=[(N@n.vector).normalized() for n in m.corner_normals]
   mats=[int(s.material.name[:2]) for s in ev.material_slots]
   for t in m.loop_triangles:
    for v,l in zip(t.vertices,t.loops):
     x,y,z=points[v];i,j,k=normals[l]
     key=tuple(round(w*8000) for w in (x,z,-y))+tuple(round(w*32760) for w in (i,k,-j))+(mats[t.material_index],)
     if key not in vertices:
      if not joints or joints[-1][0]!=joint:joints.append([joint,len(vertices)])
      vertices[key]=len(vertices)
     ids.append(vertices[key])
  mapping.append(joints);buf+=struct.pack('<II',len(vertices),len(ids))
  for v in vertices:buf+=struct.pack('<7h',*v)
  buf+=struct.pack('<%dI'%len(ids),*ids)
  print(c.name,len(vertices),len(ids)//3)
 (p/filename).write_bytes(gzip.compress(buf))
 return mapping

# Infantry reuse the same three rigid joints across all twelve families.
bindings=export('infantry.gz',[part for t in troops for part in t.children])
assert bindings==[[['Head',0]],[['Guard.L',0]],[['Guard.R',0]]]*12
import sys
if '--infantry-only' not in sys.argv:
 for filename,collections in [('steel.gz',[base,*steel.children]),('framez.gz',list(zkit.children)),('sovereign-x.gz',list(xkit.children)),*[(k['Set name'].lower()+'.gz',list(k.children)) for k in kits]]:
  s['groups']+=export(filename,collections)
 assert len(s['groups'])==183
 (p/'skeleton.json').write_text(json.dumps(s,separators=(',',':')))
