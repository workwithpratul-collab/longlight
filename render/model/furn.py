"""Builds the soft furniture once (real cloth simulation) and saves it as furn.blend."""
import bpy,math,random,os,sys
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;col=sc.collection
KEEP={}
def me_(n,v,f): m=bpy.data.meshes.new(n);m.from_pydata(v,[],f);m.update();return m
def ob(n,m): o=bpy.data.objects.new(n,m);col.objects.link(o);return o
def sel(o): bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def grid(n,w,d,nx,ny,z=0):
    v=[((i/nx-.5)*w,(j/ny-.5)*d,z) for j in range(ny+1) for i in range(nx+1)];f=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)];return ob(n,me_(n,v,f))
def bake(o,frames):
    m=o.modifiers.get('Cloth');m.point_cache.frame_end=frames;sc.frame_start=1;sc.frame_end=frames
    for i in range(1,frames+1): sc.frame_set(i)
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);r=bpy.data.meshes.new_from_object(e);return r
def keep(name,mesh,smooth=True):
    mesh.name=name;mesh.use_fake_user=True
    if smooth: mesh.shade_smooth()
    KEEP[name]=mesh;print('KEEP',name,len(mesh.polygons),[round(max(v.co[i] for v in mesh.vertices)-min(v.co[i] for v in mesh.vertices),3) for i in range(3)],flush=True)
def clear():
    for o in list(col.objects): bpy.data.objects.remove(o)
def puff(name,w,d,t,press,stiff=8,res=34,frames=34,shrink=-.02,seed=1):
    """Two sheets sewn round the edge and blown up, the way a cushion is filled."""
    clear();q=random.Random(seed);nx=res;ny=max(8,round(res*d/w));P=lambda i,j,z:((i/nx-.5)*w,(j/ny-.5)*d,z);v=[];ix={}
    for s in(0,1):
        for j in range(ny+1):
            for i in range(nx+1):
                edge=i in(0,nx) or j in(0,ny)
                if s and edge: ix[s,i,j]=ix[0,i,j];continue
                e=min(i,nx-i)/nx*w,min(j,ny-j)/ny*d;h=t*.25*min(1,min(e)/.05);ix[s,i,j]=len(v);v.append(P(i,j,(h if s else -h)+q.uniform(-.0008,.0008)*(not edge)))
    f=[]
    for s in(0,1):
        for j in range(ny):
            for i in range(nx): a=[ix[s,i,j],ix[s,i+1,j],ix[s,i+1,j+1],ix[s,i,j+1]];f.append(tuple(a if s else a[::-1]))
    o=ob(name,me_(name,v,f));sel(o);bpy.ops.object.modifier_add(type='CLOTH');m=o.modifiers['Cloth'];c=m.settings;c.quality=7;c.mass=.25;c.tension_stiffness=c.compression_stiffness=stiff*3;c.shear_stiffness=stiff;c.bending_stiffness=.35;c.use_pressure=True;c.uniform_pressure_force=press;c.shrink_min=shrink;c.effector_weights.gravity=0;m.collision_settings.use_collision=False
    r=bake(o,frames);b=ob('b',r);s=b.modifiers.new('s','SUBSURF');s.levels=1;r2=bpy.data.meshes.new_from_object(b.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    z=[a.co.z for a in r2.vertices];k=t/(max(z)-min(z))
    for a in r2.vertices: a.co.z*=k
    # a stitched seam where the sheets meet
    keep(name,r2)
puff('cushion',.52,.52,.17,6,seed=2);puff('cushion2',.60,.38,.15,6,seed=3);puff('pillow',.74,.48,.17,7,res=38,seed=4)
from mathutils import noise as NO
def slab(name,w,d,t,r,crown,seed,crease=.004):
    clear();n=34;o=ob(name,me_(name,*cube(n)));pw=.09
    for a in o.data.vertices:
        x,y,z=a.co;X=[abs(q) for q in(x,y,z)]
        # rounded box: keep to the faces, round only near the edges
        c=[math.copysign(max(0,abs(q)*h-r),q) for q,h in zip((x,y,z),(w/2,d/2,t/2))];v=Vector([q*h for q,h in zip((x,y,z),(w/2,d/2,t/2))]);e=v-Vector(c);v=Vector(c)+(e.normalized()*r if e.length>1e-6 else e)
        b=(1-abs(x)**2.6)*(1-abs(y)**2.6);v.z+=math.copysign(crown*b,z) if abs(z)>.05 else 0
        b2=(1-abs(z)**2);v.x+=math.copysign(.010*b2*(1-abs(y)**4),x)*(abs(x)>.6);v.y+=math.copysign(.010*b2*(1-abs(x)**4),y)*(abs(y)>.6)
        k=Vector((v.x*5+seed,v.y*5,v.z*4));v+=Vector((0,0,1))*NO.noise(k)*crease*2.2*(1 if z>0 else .2)+Vector((NO.noise(k*2.1),NO.noise(k*2.3+Vector((9,0,0))),NO.noise(k*3.1)))*crease;a.co=v
    r2=bpy.data.meshes.new_from_object(o);keep(name,r2)
def cube(n):
    v,f,ix=[],[],{}
    def g(p):
        k=tuple(round(q*1e5) for q in p)
        if k not in ix: ix[k]=len(v);v.append(p)
        return ix[k]
    c=lambda i:-1+2*i/n;s_=lambda i:math.sin(c(i)*math.pi/2*.92)/math.sin(math.pi/2*.92)
    for ax in range(3):
        for sg in(-1,1):
            for i in range(n):
                for j in range(n):
                    q=[]
                    for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1)): p=[0,0,0];p[ax]=sg;p[(ax+1)%3]=s_(a);p[(ax+2)%3]=s_(b);q.append(g(tuple(p)))
                    f.append(tuple(q if sg>0 else q[::-1]))
    return v,f
slab('seat',.862,.80,.19,.045,.022,3);slab('back',.90,.52,.20,.08,.04,11,.0035)
def box(n,x0,x1,y0,y1,z0,z1,bev=.03,sub=0):
    o=ob(n,me_(n,[(x,y,z) for z in(z0,z1) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]));m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=4;return o
def drape(name,w,d,x,y,z,colliders,nx,ny,frames=70,thick=.012,bend=1.2,mass=.35,seed=1,rot=0,sub=1):
    q=random.Random(seed);o=grid(name,w,d,nx,ny)
    for a in o.data.vertices: a.co.z+=.006*math.sin(a.co.x*7+seed)+.006*math.sin(a.co.y*5.3+a.co.x*3)+q.uniform(-.002,.002)
    o.location=(x,y,z);o.rotation_euler.z=rot;bpy.context.view_layer.update();o.data.transform(o.matrix_world);o.location=(0,0,0);o.rotation_euler.z=0
    for c in colliders: 
        sel(c);bpy.ops.object.modifier_add(type='COLLISION');c.collision.thickness_outer=.012;c.collision.cloth_friction=22
    sel(o);bpy.ops.object.modifier_add(type='CLOTH');m=o.modifiers['Cloth'];c=m.settings;c.quality=9;c.mass=mass;c.tension_stiffness=c.compression_stiffness=20;c.shear_stiffness=8;c.bending_stiffness=bend;c.air_damping=2;m.collision_settings.collision_quality=4;m.collision_settings.distance_min=.012;m.collision_settings.use_self_collision=True;m.collision_settings.self_distance_min=.01
    r=bake(o,frames);b=ob('b',r);s=b.modifiers.new('t','SOLIDIFY');s.thickness=thick;s.offset=1;s=b.modifiers.new('s','SUBSURF');s.levels=sub;r2=bpy.data.meshes.new_from_object(b.evaluated_get(bpy.context.evaluated_depsgraph_get()));return r2
# bed 1.7 x 2.05: head towards +y, mattress top at .52. The cover hangs over both sides and the foot.
for nm,W in(('1',1.7),('2',1.4)):
    clear();mt=box('m',-W/2,W/2,-1.02,1.02,.0,.52,.07);fl=box('f',-3,3,-3,3,-.1,.0,.001)
    r=drape('duvet'+nm,W+.62,1.95,0,-.30,.60,[mt,fl],62,52,60,.045,6,.5,int(nm));keep('duvet'+nm,r)
    clear();mt=box('m',-W/2-.05,W/2+.05,-1.08,1.02,.0,.565,.09);fl=box('f',-3,3,-3,3,-.1,.0,.001)
    r=drape('throw'+nm,W+.75,.72,.03,-.62,.68,[mt,fl],80,26,60,.014,1.1,.3,int(nm)+4,.045);keep('throw'+nm,r)
# throw over a sofa arm
clear();a=box('a',-.14,.14,-.5,.5,0,.62,.05);s=box('s',.14,1.2,-.5,.5,0,.46,.05);fl=box('f',-2,2,-2,2,-.1,0,.001)
keep('throwarm',drape('t',1.25,.62,.05,0,.72,[a,s,fl],56,28,70,.012,.7,.3,9,.12))
# a towel over a rail
clear();v,f=[],[];n=16
for x in(-.4,.4): v+=[(x,.018*math.cos(6.2832*i/n),.8+.018*math.sin(6.2832*i/n)) for i in range(n)]
rl=ob('r',me_('r',v,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]))
keep('towel',drape('t',.5,1.1,0,.03,.84,[rl],26,56,60,.012,.6,.3,3))
clear()
# curved shells: one continuous seat and back, as in moulded chairs
def shell(name,prof,w,curl,thick,nx=22,taper=(1,1)):
    pts=[]
    P=[Vector(p) for p in prof]
    for i in range(len(P)-1):
        p0,p1,p2,p3=[P[max(0,min(len(P)-1,j))] for j in(i-1,i,i+1,i+2)]
        for k in range(10): u=k/10;pts.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
    pts.append(P[-1]);v=[];n=len(pts)
    def on(t):
        k=max(0,min(.99999,t))*(n-1);a=int(k);b=pts[a].lerp(pts[a+1],k-a);d=(pts[min(a+1,n-1)]-pts[max(a-1,0)]).lerp(pts[min(a+2,n-1)]-pts[a],k-a).normalized();return b,Vector((-d.y,d.x))
    for j in range(n):
        for i in range(nx+1):
            s=math.sin((2*i/nx-1)*math.pi/2*.97)/math.sin(math.pi/2*.97);t0=.045*abs(s)**4;t1=1-.17*abs(s)**4.5;t=t0+(t1-t0)*j/(n-1);p,N=on(t);W=w*(taper[0]+(taper[1]-taper[0])*t);c=curl(min(t,.8))*abs(s)**2.2*(1 if t<.6 else 1-.5*((t-.6)/.4)**1.2);v.append((s*W/2,p.x+N.x*c,p.y+N.y*c))
    f=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(n-1) for i in range(nx)]
    o=ob(name,me_(name,v,f));m=o.modifiers.new('t','SOLIDIFY');m.thickness=thick;m.offset=0;m=o.modifiers.new('b','BEVEL');m.width=thick*.35;m.segments=3;m.limit_method='ANGLE';m=o.modifiers.new('s','SUBSURF');m.levels=1
    r=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));keep(name,r);clear()
# (y,z) from the front lip, back is +y
shell('dining',[(-.24,.44),(-.20,.465),(0,.455),(.15,.45),(.215,.50),(.245,.62),(.275,.80),(.285,.83)],.50,lambda t:.035+.07*max(0,t-.45),.035,taper=(1,.92))
shell('lounge',[(-.38,.38),(-.33,.415),(0,.36),(.22,.34),(.31,.42),(.38,.62),(.47,.86),(.48,.89)],.78,lambda t:.05+.13*math.sin(math.pi*min(1,max(0,t-.1)/.9))**1.2,.085,taper=(1,.86))
shell('stool',[(-.18,.655),(-.15,.67),(0,.66),(.12,.66),(.17,.70),(.19,.80),(.195,.82)],.42,lambda t:.03+.05*t,.035,taper=(1,.9))
shell('outdoor',[(-.36,.36),(-.32,.39),(0,.34),(.22,.33),(.30,.40),(.38,.62),(.44,.80),(.45,.82)],.68,lambda t:.04+.05*t,.05,taper=(1,.92))
for m in list(bpy.data.meshes):
    if m not in list(KEEP.values()): bpy.data.meshes.remove(m)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('furn.blend'),compress=True);print('saved',os.path.getsize('furn.blend'))
