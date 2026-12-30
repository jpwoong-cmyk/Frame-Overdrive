import bpy as b,struct,gzip
base,steel,racing,cobalt,studio=b.context.scene.collection.children
for kit in [steel,racing,cobalt]:
 kit.hide_viewport=False
 assert len(kit.children)==13
b.context.view_layer.update()
for path,collections in [('steel.gz',[base,*steel.children]),('extra.gz',[*racing.children,*cobalt.children])]:
 d=b.context.evaluated_depsgraph_get()
 buf=bytearray()
 for c in collections:
  vertices={};ids=[]
  for obj in c.all_objects:
   if obj.type!='MESH':continue
   ev=obj.evaluated_get(d);m=ev.data;M=ev.matrix_world;N=M.inverted().transposed().to_3x3()
   m.calc_loop_triangles()
   points=[M@v.co for v in m.vertices]
   normals=[(N@n.vector).normalized() for n in m.corner_normals]
   mats=[int(s.material.name[:2]) for s in ev.material_slots]
   for t in m.loop_triangles:
    for v,l in zip(t.vertices,t.loops):
     x,y,z=points[v];i,j,k=normals[l]
     key=tuple(round(w*8000) for w in (x,z,-y))+tuple(round(w*32760) for w in (i,k,-j))+(mats[t.material_index],)
     ids.append(vertices.setdefault(key,len(vertices)))
  print(c.name,len(vertices),len(ids)//3)
  buf+=struct.pack('<II',len(vertices),len(ids))
  for v in vertices:buf+=struct.pack('<7h',*v)
  buf+=struct.pack('<%dI'%len(ids),*ids)
 open(path,'wb').write(gzip.compress(buf))
