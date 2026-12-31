"""Industrial surface tags, ambient accessibility and removable detail meshes.
Called by valley.py in its asset creation context. Units are metres, Y points up.
"""
from mathutils.bvhtree import BVHTree

safety='e9a32d';amber='ffac35';led='dbf5ff';redlamp='ff3e22'
pipe='90999b'; iron='37434a';concrete='99988b';panel='67767a'
# First UV component encodes surface response. Second holds local ambient visibility.
def finish(c):
 if c==glass:return 2
 if c in [amber,led,redlamp,blue]:return 3
 if c in [zinc,steel,pipe,'646662','7c7c73']:return 1
 if c in ['70767a','a49f8f','b6b3a5','838582',concrete]:return 4
 if c in ['c0bfae',white]:return 5
 if c in ['d45622','9c3d20',rust,orange,safety,sun]:return 6
 if c in [panel,'87918d','808d8b']:return 7
 return 0
def surface_data(m,name):
 if name.startswith(('Fir','Stone')) or name=='Tuft':return
 layer=m.uv_layers.new(name='Finish',do_init=False)
 world=BVHTree.FromPolygons(V,F)
 directions=[Vector((cos(i*2.39996)*math.sqrt(1-z*z),sin(i*2.39996)*math.sqrt(1-z*z),z)) for i in range(24) for z in [(i+.5)/12-1]]
 for f,c in zip(m.polygons,C):
  n=f.normal.copy()
  rays=[(d,w) for d in directions if (w:=n.dot(d))>.03]
  total=sum(w for d,w in rays) or 1
  k=finish(c)
  for loop in f.loop_indices:
   v=m.vertices[m.loops[loop].vertex_index].co
   orig=v.lerp(f.center,.028)+n*.014
   occ=0
   for d,w in rays:
    dist=world.ray_cast(orig,d,2.35)[3]
    if dist is not None:occ+=w*(1-dist/2.35)**2
   layer.data[loop].uv=(k/8,max(.32,1-.84*occ/total))
# Flanges, couplings and curved pipe runs.
def rod(c,a,b,r,n=9):
 p=Vector(a);q=Vector(b);ax=(q-p).normalized()
 side=ax.orthogonal().normalized()*r;up=ax.cross(side)
 pts=[origin+side*cos(i*2*pi/n)+up*sin(i*2*pi/n) for origin in (p,q) for i in range(n)]
 mesh(pts,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,n*2))],c)
def run(c,points,r):
 for a,b in zip(points,points[1:]):rod(c,a,b,r)
 for a in points[1:-1]:
  box(iron,*a,r*2.18,r*2.18,r*2.18)
def grill(x,y,z,w,h):
 box(iron,x,y,z,w+.18,h+.2,.21)
 box(dark,x,y,z-.112,w,h,.09)
 for j in range(8):box(pipe,x,y+h*((j+.5)/8-.5),z-.22,w-.06,.045,.18,.42,'X')
def fan(x,y,z):
 box(iron,x,y,z,2.49,2.49,.42)
 box(pipe,x,y,z-.19,2.35,2.35,.18)
 rod(dark,(x,y,z-.33),(x,y,z-.28),1.05,24)
 for j in range(8):
  a=j*pi/4
  box(steel,x+sin(a)*.55,y+cos(a)*.55,z-.36,.27,.81,.04,-a+.34)
 rod(pipe,(x,y,z-.44),(x,y,z-.35),.22,12)
 for j in range(14):
  d=(j-6.5)*.145
  box(iron,x+d,y,z-.46,.028,2*math.sqrt(1.03-d*d),.05)
 for q in [-1,1]:box(iron,x,y+q*.36,z-.476,2.02,.045,.04)
def hangar_trim():
 # Fascia, knee braces, end caps, flashing and the sliding door rails.
 for s in (-1,1):
  beam(pipe,(s*.03,14.2,-13.07),(s*15.91,10.89,-13.07),.18,.24)
  beam(iron,(s*.03,13.93,-13.06),(s*15.91,10.62,-13.06),.3,.22)
  for i in range(9):
   x=1.4+1.55*i
   top=13.8-x*.205
   if top>12.1:box(steel,x*s,(top+11.94)*.5,-12.42,1.49,top-11.94,.14)
  for x in [8.64,14.67]:
   box(iron,x*s,4.91,-12.32,.38,9.67,.59)
   box(pipe,x*s,4.91,-12.63,.19,9.67,.08)
   box(concrete,x*s,1.08,-12.45,.72,2.16,.75)
   box(rust,x*s,1.84,-12.48,.74,.32,.77)
   for y in [2.25,5.75,8.6]:
    box(ink,x*s,y,-12.69,.42,.31,.1)
    for dx in [-.115,.115]:rod(pipe,(x*s+dx,y,-12.79),(x*s+dx,y,-12.68),.041,6)
  # Recessed service lights.
  box(dark,s*7.62,5.75,-12.55,.23,4.94,.13)
  for y in [4.15,5.84,7.53]:
   box(led,s*7.62,y,-12.64,.088,1.39,.062)
  for y in [6.29,8.45]:
   box(ink,s*11.65,y,-12.31,5.72,.16,.7)
   box(pipe,s*11.65,y+.085,-12.37,5.77,.055,.75)
  for x in [9.8,11.45,13.10]:
   box(iron,s*x,7.4,-12.38,.065,1.68,.08)
   box(iron,s*x,7.73,-12.38,1.49,.055,.08)
  for i in range(4):
   y=9.92+i*.54
   box(steel,s*11.3,y,-12.69,6.51,.05,.12)
  grill(10.47*s,10.71,-12.81,3.61,1.22)
  # Exterior downpipes behind the front column.
  for j in range(2):
   x=s*(15.64+j*.41)
   run(pipe,[(x,.14,-12.6),(x,8.74,-12.6),(x-s*.51,9.49,-12.6),(x-s*.51,10.72,-12.6)],.125)
   for h in [1.1,4.5,7.88]:tube(ink,x,h,-12.6,.16,.16,.16)
  for z in [-8,-4,0,4,8]:
   box(steel,s*12.45,4,z,3.6,2.82,.32)
   box(iron,s*12.42,4,z-.17,3.42,2.68,.11)
   for j in range(4):box(pipe,s*12.41,3.05+j*.6,z-.26,3.4,.08,.13)
   box(led,s*5.61,10.34,z,3.64,.13,.19)
  for j in range(5):
   z=-8+j*4
   box(iron,s*14.58,7.7,z,.39,1.1,4)
   box(safety,s*14.32,7.43,z,.12,.16,4)
   box(led,s*14.31,7.96,z,.09,.08,2.91)
  box(ink,s*7.6,1.9,10.74,.27,3.8,.25)
  for z in [-9,-5,-1,3,7]:
   box(iron,s*6.72,.052,z,.6,.035,2.91)
   for j in range(11):box(pipe,s*6.72,.079,z-1.25+j*.25,.51,.034,.1)
  for j in range(4):
   x=s*(8.78+j*1.74)
   tube(ink,x,0,-13.18,.24,.22,.22)
   tube(safety,x,.19,-13.18,.13,.13,1.14)
   for y in [.69,1.02]:tube(ink,x,y,-13.18,.136,.136,.17)
   tube(pipe,x,1.33,-13.18,.14,.1,.11)
 # Cargo door, access panels and ventilation stacks.
 box(ink,-11.42,2.18,-12.4,3.76,4.36,.29)
 box(panel,-11.42,2.1,-12.58,3.31,4.05,.12)
 for s in (-1,1):
  box(iron,-11.42+s*.85,2.89,-12.72,1.29,.98,.14)
  box(glass,-11.42+s*.85,2.89,-12.8,1.1,.82,.04)
  box(pipe,-11.42+s*.18,1.55,-12.81,.064,.61,.12)
 box(ink,-11.42,2.04,-12.685,.061,4.05,.036)
 box(iron,-11.42,4.49,-12.76,4.43,.22,1.56)
 box(led,-11.42,4.325,-13.09,1.57,.08,.25)
 for x in [10.34,12.95]:fan(x,4.34,-12.48);grill(x,1.99,-12.42,2.06,1.18)
 for i in [0,1]:
  y=5.75+i*.24
  run(pipe,[(14.26,.15,-12.87),(14.26,y,-12.87),(9.08,y,-12.87),(9.08,1.6,-12.87)],.073)
 for x,z,h in [(10.1,-4.5,4.26),(11.34,-4.5,3.48),(-12.2,3.,2.2)]:
  tube(iron,x,11.82,z,.73,.6,.8)
  tube(pipe,x,12.31,z,.391,.36,h,16)
  for y in [.49,h-.35]:tube(rust,x,12.32+y,z,.425,.425,.27,16)
  tube(ink,x,12.32+h,z,.5,.5,.18,16)
  tube(amber,x,12.52+h,z,.1,.1,.2,8)
 # Recessed sign housing and overhang above the roller door.
 box(dark,0,10.74,-12.8,14.45,2.21,.4)
 for y in [9.68,11.82]:box(pipe,0,y,-13,14.7,.13,.24)
 for s in [-1,1]:
  box(orange,s*7.04,10.75,-13.02,.17,1.98,.16)
  box(iron,s*8.03,8.74,-12.99,.71,.63,.63)
  tube(amber,s*8.03,9.045,-12.99,.2,.19,.23)
  beam(steel,(s*8,8.26,-12.45),(s*8,9.31,-13.89),.13)
 box(steel,0,9.47,-13.24,17.11,.19,2.2)
 box(ink,0,9.28,-14.29,17.13,.24,.18)
 for i in range(5):box(led,i*3.36-6.72,9.23,-14.41,2.3,.092,.08)
 for i in range(4):box(steel,0,8.45+i*.17,-12.41,15.08,.128,.115)
 # Servicing crane and lit rear bulkhead.
 box(safety,0,8.21,3.9,28.38,.92,.84)
 for h in [7.71,8.72]:box(iron,0,h,3.9,28.43,.16,1.08)
 box(ink,4.05,8.1,3.9,3.6,1.55,1.64)
 box(rust,4.05,8.1,3.02,3.26,1.24,.17)
 for x in [3.44,4.54]:rod(iron,(x,7.7,3.9),(x,6.47,3.9),.076)
 box(safety,3.99,6.28,3.9,1.61,.45,.7)
 for i in range(11):box(iron,i*2.7-13.5,5.5,10.68,.31,11,.43)
 for h in [1.02,5.92,9.6]:
  box(ink,0,h,10.55,28,.31,.4)
 for x in [-9,-3,3,9]:
  box(steel,x,4.06,10.35,5.46,6.27,.64)
  grill(x,4,9.9,4.91,4.76)
  box(led,x,7.28,9.93,4.53,.19,.49)
 # Gable closure, beam stiffeners, and a line of small clerestory windows.
 mesh([(0,14.31,11.63),(15.5,11.17,11.63),(-15.5,11.17,11.63)],[(0,1,2)],panel)
 for j in range(-4,5):
  x=j*2.27
  box(steel,x,11.4,10.82,2.19,.96,.26)
  box(glass,x,11.4,10.64,2,.78,.13)
  box(iron,x,11.4,10.52,.08,.79,.09)
 for j in range(-9,10):
  x=j*1.42
  box(iron,x,8.16,3.429,.075,.86,.17)
  for y in [7.89,8.45]:box(zinc,x,y,3.32,.11,.11,.11)
 for q in [-1,1]:
  for i in range(4):
   x=4.05+q*(.3+i*.26)
   box(safety,x,8.16,2.918,.155,.81,.062,-.39)
  for x in [7.48,14.14]:
   for z in [-10,-5,0,5,10]:
    box(steel,q*x,9.31,z,.16,.32,4.9)
    if x==7.48:box(led,q*x,9.12,z,.11,.056,3.24)
  for z in [-10.1,-7.1,-4.1,-1.1,1.9,4.9,7.9]:
   box(safety,q*6.16,.069,z,.21,.035,.85,.42,'Y')
   box(iron,q*6.67,.048,z,.73,.031,1.3)
 for z in [-9.7,-9.2,7.8,8.3]:
  box(safety,0,.05,z,8,.029,.128)
 for j in range(6):
  z=j*2.91-8.42
  for s in [-1,1]:
   # Flush service floor joints stop short of the wheel lanes.
   box(iron,s*2.07,.031,z,4.08,.008,.036)
   box(iron,s*.036,.031,z+1.395,.021,.008,2.83)
 save('HangarKit',-26,0)
def more_trim():
 # Tanks with service walkways, riser, sight gauge, manhole and flange studs.
 for h in [13.9,14.46,15.04]:
  for j in range(24):
   a=j*pi/12;b=a+pi/12
   rod(safety if h>14 else iron,(4.26*sin(a),h,4.26*cos(a)),(4.26*sin(b),h,4.26*cos(b)),.05 if h>14 else .11,6)
   if h==13.9:box(steel,4.26*sin(a),14.48,4.26*cos(a),.068,1.19,.068)
 for i,x in enumerate([-2.4,-1.72]):
  z=math.sqrt(16-x*x)+.36
  run(pipe,[(x,.4,z+1.2),(x,.66,z),(x,14.48,z),(x,15.85,z-1.15),(x,15.85,1.37),(x,14.7,1.37)],.17)
  for y in [1.2,2.6,4.45,7.66,10.67,12.87]:
   tube(iron,x,y,z,.228,.228,.139)
   if y==2.6:
    rod(rust,(x,y,z),(x,y,z+.38),.246,10)
    box(orange,x,y,z+.43,.87,.062,.061)
 tube(iron,0,15.32,0,.98,.96,.45,22)
 tube(pipe,0,15.79,0,1.14,1.14,.11,24)
 tube(steel,.84,15.59,-1.74,.23,.21,1.64)
 tube(ink,.84,17.23,-1.74,.41,.41,.11)
 for h in [1.12,1.98,6.96,12.46]:
  box(steel,0,h,4.23,1.11,.09,.4)
 rod(ink,(-4.21,1.96,0),(-3.93,1.96,0),1.01,24)
 rod(pipe,(-4.32,1.96,0),(-4.2,1.96,0),.89,24)
 for i in range(12):
  a=i*pi/6;y=1.96+.764*sin(a);z=.764*cos(a)
  rod(iron,(-4.42,y,z),(-4.29,y,z),.083,6)
 save('TankKit',49,0)
 # Observation tower girders, wraparound rail and vent hood.
 for s in [-1,1]:
  for y in [11.95,12.43,12.87]:
   for i in range(2):
    if i:box(safety,s*4.7,y,0,.056,.062,8.55)
    else:box(safety,0,y,s*4.24,9.47,.062,.062)
  for j in range(9):
   box(iron,(j-4)*1.142,12.34,s*4.24,.069,1.17,.069)
   box(iron,s*4.7,12.34,(j-4)*1.026,.069,1.17,.069)
  for i in [-1,1]:
   beam(iron,(s*4.48,11.31,i*3.88),(s*2.55,8.42,i*2.42),.225)
   box(led,s*3.62,11.11,i*3.14,1.79,.112,.33)
  for h in [.46,4.3,7.61]:
   box(pipe,s*2.69,h,0,.18,.2,5.36)
  for j in range(5):box(iron,0,j*1.6+.8,s*2.55,5.05,.08,.18)
  for i in range(6):box(panel,s*2.58,4.06,i*.73-1.83,.115,7.96,.675)
  for q in (1,2):
   x=s*(1.87+.31*q)
   run(pipe,[(x,.1,2.88),(x,8.15,2.88),(x,8.15,2.43)],.095)
  box(redlamp,s*4.48,15.68,3.98,.17,.28,.17)
 grill(0,5,-2.66,3.43,2.44)
 fan(0,4.7,2.94)
 save('ControlKit',26,0)
 # Riveted bridge gussets and cross-bracing.
 for s in [-1,1]:
  for i in range(9):
   z=-22+5.5*i
   for y in [.88,8.23]:
    box('8c3920',s*7.16,y,z,1.02,1.27,1.1)
    for q in [-1,1]:
     for h in [-.41,.41]:
      box(pipe,s*7.68,y+h,z+q*.33,.088,.117,.13)
      if i==0 or i==8:box(pipe,s*7.16+q*.32,y+h,z+s*.573,.118,.122,.104)
   if i<8:
    beam(iron,(s*7.41,1 if i%2 else 8,z),(s*7.41,8 if i%2 else 1,z+5.5),.12)
    box(steel,7.16*s,8.63,z+2.73,.83,.108,5.42)
  for z in [-22,22]:
   box(iron,s*6.89,1.45,z,.79,2.74,1.24)
   for j in range(5):box(safety,s*6.89,1.96-.335*j,z+.65*(1 if z>0 else -1),.59,.159,.077,.32,'Z')
   tube(amber,s*6.89,2.84,z,.195,.19,.307)
 for z in [-22,-11,0,11,22]:
  box(iron,0,8.49,z,13,.113,.74)
  for x in [-4,4]:box(led,x,8.4,z,2.24,.076,.38)
 save('TrussKit',8,0)
 # Containers share a single set of locking rods and corner castings.
 for s in [-1,1]:
  for side in [-1,1]:
   for h in [.2,2.7]:
    box(steel,s*2.92,h,side*1.226,.34,.32,.29)
    box(ink,s*2.92,h,side*1.381,.154,.134,.041)
   for j in range(3):box(ink,s*3.068,j*.9+.49,side*1.09,.067,.22,.31)
   for z in [.24,.82]:
    rod(pipe,(s*3.08,.18,z*side),(s*3.08,2.72,z*side),.046,7)
    for h in [.28,1.24,2.55]:box(steel,s*3.15,h,z*side,.081,.12,.143)
   box(zinc,s*3.146,1.05,.52*side,.083,.066,.78)
   for x in [-2.34,2.34]:
    box(iron,x,2.46,s*1.341,.28,.32,.04)
    box(safety,x,2.46,s*1.374,.18,.21,.04,.16)
  for j in range(4):box(ink,2.03,2.18-j*.112,s*1.365,.82 if j!=3 else .54,.05,.012)
 save('CargoKit',25,10)
