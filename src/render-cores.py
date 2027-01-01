"""Original mechanical core display models, rendered as transparent images for the HQ UI."""
import bpy, math, os
from mathutils import Vector
from math import pi, sin, cos
OUT=os.environ.get("CORE_OUT","/tmp/frame-core-art")
os.makedirs(OUT,exist_ok=True)
def material(name, color, metal=.6, rough=.33, glow=0):
    mat=bpy.data.materials.new(name); mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if glow:
        p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=glow
    return mat
def assign(obj, mat, bevel=0, smooth=False):
    obj.data.materials.append(mat)
    if bevel:
        m=obj.modifiers.new("Machined edge","BEVEL");m.width=bevel;m.segments=3
        m=obj.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    if smooth:
        for p in obj.data.polygons:p.use_smooth=True
    return obj
def cylinder(name,r,depth,y,mat,n=64,x=0,z=0,bevel=.035):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=(x,y,z),rotation=(pi/2,0,0))
    o=bpy.context.object;o.name=name;return assign(o,mat,bevel,n>=32)
def ring(name,ro,ri,depth,y,mat,n=64,start=0,end=2*pi,bevel=.02):
    closed=end-start>2*pi-.0001
    count=n if closed else n+1
    verts=[]
    for a in [start+(end-start)*i/n for i in range(count)]:
        verts.extend([(ro*cos(a),y-depth/2,ro*sin(a)),(ri*cos(a),y-depth/2,ri*sin(a)),(ro*cos(a),y+depth/2,ro*sin(a)),(ri*cos(a),y+depth/2,ri*sin(a))])
    faces=[]
    for i in range(n):
        p=4*i;q=4*((i+1)%count)
        faces.extend([(p,q,q+1,p+1),(p+2,p+3,q+3,q+2),(p,p+2,q+2,q),(p+1,q+1,q+3,p+3)])
    if not closed:faces.extend([(0,1,3,2),(4*n,4*n+2,4*n+3,4*n+1)])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    return assign(obj,mat,bevel,n>=32)
def box(name,xyz,size,mat,bevel=.055,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz);o=bpy.context.object;o.name=name;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler[1]=angle;return assign(o,mat,bevel)
def radial_box(name,r,y,a,size,mat,bev=.025):
    return box(name,(r*cos(a),y,r*sin(a)),size,mat,bev,-a)
def screw(x,z,y,mat):
    cylinder('Recessed fastener',.067,.04,y,mat,n=12,x=x,z=z,bevel=.009)
    box('Screw slot',(x,y-.024,z),(.065,.008,.012),dark,.003,pi/4)
def lens(r,y,mat):
    cylinder('Optical reactor face',r,.075,y,mat,bevel=.025)
def setup():
    global dark,steel,edge,white,blue,light,amber,brass,glass,black
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    dark=material('Graphite ceramic',(.065,.085,.11),.65,.38)
    black=material('Black isolation',(.018,.027,.036),.25,.46)
    steel=material('Satin gunmetal',(.23,.31,.36),.82,.28)
    edge=material('Machined silver',(.63,.71,.77),.83,.24)
    white=material('Pale armor enamel',(.66,.74,.8),.52,.32)
    blue=material('Ion chamber',(.024,.36,.52),.46,.22,1.7)
    light=material('Cold plasma',(.18,.85,1),.12,.2,4.2)
    amber=material('Amber contact',(.95,.28,.045),.4,.27,1.8)
    brass=material('Copper busbar',(.43,.18,.06),.86,.32)
    glass=material('Inner energy face',(.035,.18,.24),.65,.15,0.65)
def standard():
    cylinder('Rear chassis',1.02,.58,.18,dark,n=12,bevel=.07)
    ring('Ribbed armor flange',1.20,.97,.22,-.04,white,n=12,bevel=.045)
    cylinder('Front isolation plate',1.04,.18,-.26,black,n=48)
    ring('Raised steel bezel',1.02,.71,.19,-.39,steel,bevel=.045)
    ring('Silver seal',.89,.76,.075,-.51,edge,bevel=.018)
    ring('Energy seal',.72,.65,.055,-.56,light,bevel=.011)
    lens(.64,-.53,glass)
    cylinder('Reactor center',.40,.105,-.59,blue,n=6,bevel=.04)
    cylinder('Ion wafer',.28,.055,-.66,light,n=6,bevel=.02)
    ring('Inner ring',.52,.46,.04,-.61,blue,bevel=.01)
    for i in range(6):
        a=2*pi*i/6+pi/6
        radial_box('Mechanical lock',1.06,-.16,a,(.32,.28,.28),steel,.035)
        screw(.93*cos(a),.93*sin(a),-.49,edge)
        radial_box('Field marker',.56,-.64,a,(.095,.026,.044),light,.004)
    for i,z in enumerate([-.12,0,.12]):
        box('Side wall vent',(1.01,.26,z),(.11,.29,.052),black,.012)
    box('Index connector',(0,.17,-1.13),(.48,.46,.18),dark,.04)
    for x in [-.13,0,.13]:box('Contact',(x,-.095,-1.21),(.06,.018,.09),brass,.008)
def compact():
    box('Central power cell',(0,.04,0),(1.30,.72,2.17),dark,.16)
    box('Rear ceramic spine',(0,.24,0),(1.04,.60,1.90),black,.11)
    for sign in [-1,1]:
        box('Machined side rail',(sign*.70,-.04,0),(.27,.72,1.80),steel,.065)
        for z in [-.67,.67]:
            box('Armor end clamp',(sign*.62,-.15,z),(.40,.65,.34),white,.07,-sign*.14)
        for i,z in enumerate([-.42,-.21,0,.21,.42]):
            box('Heat sink fin',(sign*.81,.11,z),(.14,.48,.070),edge,.016)
    box('Central recessed channel',(0,-.375,0),(.87,.13,1.67),black,.10)
    box('Energy capsule casing',(0,-.46,0),(.72,.16,1.35),steel,.09)
    box('Twin rails window',(0,-.55,0),(.56,.08,1.18),glass,.07)
    for x in [-.13,.13]:
        box('Ion conduit',(x,-.61,0),(.15,.065,.96),light,.04)
        for z in [-.39,.39]:box('Ceramic restraint',(x,-.66,z),(.205,.05,.08),dark,.012)
    for z in [-.93,.93]:
        box('End terminal',(0,-.32,z),(.97,.29,.25),edge,.05)
        box('Terminal insert',(0,-.49,z),(.63,.075,.09),black,.015)
        for x in [-.20,0,.20]:box('Power cell contacts',(x,-.54,z),(.12,.035,.04),brass,.005)
        for x in [-.51,.51]:screw(x,z,-.46,steel)
    for z in [-.32,0,.32]:box('Side status emitter',(.52,-.37,z),(.065,.03,.11),blue,.008)
def enhanced():
    cylinder('Hex core chassis',1.15,.69,.18,dark,n=6,bevel=.075)
    ring('Hex armored skeleton',1.32,.95,.28,-.10,steel,n=6,bevel=.045)
    cylinder('Inner reactor block',1.03,.26,-.28,black,n=12)
    for i in range(6):
        a=2*pi*i/6
        ring('Segmented armor vane',1.25,.91,.24,-.41,white,n=8,start=a-.38,end=a+.38,bevel=.035)
        ring('Copper inset',1.05,.96,.052,-.56,brass,n=8,start=a-.31,end=a+.31,bevel=.014)
        radial_box('Cooling bridge',1.26,-.15,a,(.39,.48,.20),dark,.04)
        radial_box('Amber indicator',1.14,-.555,a,(.12,.035,.20),amber,.012)
        screw(1.08*cos(a+.21),1.08*sin(a+.21),-.57,edge)
    ring('Focal field race',.91,.73,.24,-.46,edge,n=48,bevel=.035)
    for i in range(12):
        a=i*pi/6;ring('Field channel',.82,.75,.047,-.60,blue,n=5,start=a-.17,end=a+.17,bevel=.006)
    lens(.69,-.55,glass)
    # The central glowing plasma sits recessed behind a segmented triangular containment crown.
    cylinder('Core energy chamber',.57,.17,-.59,blue,n=6,bevel=.08)
    cylinder('Inner focal element',.32,.15,-.73,light,n=6,bevel=.05)
    ring('Triangular containment hoop',.61,.48,.09,-.74,steel,n=3,bevel=.025)
    for i in range(3):
        a=2*pi*i/3
        radial_box('Field coupler',.68,-.70,a,(.22,.11,.13),edge,.025)
        radial_box('Field slit',.68,-.77,a,(.12,.025,.06),light,.008)
    for i in range(6):
        a=i*pi/3
        radial_box('Rear cooling assembly',1.12,.38,a,(.22,.34,.27),brass,.035)
def area(name,loc,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
def render(id,fn):
    setup();fn()
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=56;s.cycles.use_denoising=False
    s.render.resolution_x=500;s.render.resolution_y=500;s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
    s.world.color=(.18,.18,.18)
    area('Large frontal softbox',(-3.4,-5,4.5),850,4,(.91,.96,1))
    area('Steel edge fill',(4,-3,1.4),650,3.5,(.62,.81,1))
    area('Warm rear rim',(2,3,4),1100,3,(1,.65,.42))
    area('Soft lower bounce',(-2,-2,-3),170,3,(.57,.74,1))
    bpy.ops.object.camera_add(location=(3.0,-8.9,2.85));cam=bpy.context.object
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=3.23;s.camera=cam
    s.view_settings.view_transform='AgX'
    s.render.filepath=os.path.join(OUT,id+'.png')
    bpy.ops.render.render(write_still=True)
for id,fn in [('standard',standard),('compact',compact),('enhanced',enhanced)]:render(id,fn)
