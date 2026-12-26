"""Longlight: the whole township, tower and furnished homes in one model.
Runs in Blender (background) or with the bpy module. Reads a list of pictures to make:
  blender -b --factory-startup --python town.py -- jobs=list.json [gpu=1]
"""
import bpy,math,random,sys,json,os,time
from mathutils import Vector,Matrix
R=random.Random(7);HERE=os.path.dirname(os.path.abspath(__file__))
A=dict(a.split('=',1) for a in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;col=sc.collection;T00=time.time()
def tex(n,l,img,geo,scale,axes='xy',data=False):
    """A picture laid over a surface by its position, the same size everywhere."""
    mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3;l.new(geo.outputs['Position'],mp.inputs[0]);t=n.new('ShaderNodeTexImage');t.projection='BOX';t.projection_blend=.15
    im=bpy.data.images.load(os.path.join(HERE,img),check_existing=True)
    if data: im.colorspace_settings.name='Non-Color'
    t.image=im;l.new(mp.outputs[0],t.inputs[0]);return t

def mat(name,color=(.8,.8,.8),rough=.6,metal=0,noise=None,bump=0,emit=None,estr=0,build=None,haze=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;n=t.nodes;l=t.links;n.clear()
    out=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    gn=n.new('ShaderNodeNewGeometry');tcn=n.new('ShaderNodeTexCoord')
    class geo: outputs={'Position':tcn.outputs['Object'],'Random Per Island':gn.outputs['Random Per Island']}
    if emit: p.inputs['Emission Color'].default_value=(*emit,1);p.inputs['Emission Strength'].default_value=estr
    if noise:
        c2,scale,det=noise;x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=scale;x.inputs['Detail'].default_value=det
        l.new(geo.outputs['Position'],x.inputs['Vector']);r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.65
        r.color_ramp.elements[0].color=(*color,1);r.color_ramp.elements[1].color=(*c2,1);l.new(x.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color'])
        if bump:
            b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.1;l.new(x.outputs[0],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
    s=p.outputs[0]
    if build: s=build(n,l,p,geo) or s
    if haze:
        cd=n.new('ShaderNodeCameraData');f=n.new('ShaderNodeMath');f.operation='DIVIDE';f.inputs[1].default_value=-float(A.get('fog',2600));f.label='fog';l.new(cd.outputs['View Distance'],f.inputs[0])
        e=n.new('ShaderNodeMath');e.operation='EXPONENT';l.new(f.outputs[0],e.inputs[0]);i=n.new('ShaderNodeMath');i.operation='SUBTRACT';i.inputs[0].default_value=1;l.new(e.outputs[0],i.inputs[1])
        lp=n.new('ShaderNodeLightPath');q=n.new('ShaderNodeMath');q.operation='MULTIPLY';l.new(i.outputs[0],q.inputs[0]);l.new(lp.outputs['Is Camera Ray'],q.inputs[1])
        em=n.new('ShaderNodeEmission');em.inputs[0].default_value=(*HAZE,1);em.inputs[1].default_value=float(A.get('hz',.55));mx=n.new('ShaderNodeMixShader');l.new(q.outputs[0],mx.inputs[0]);l.new(s,mx.inputs[1]);l.new(em.outputs[0],mx.inputs[2]);s=mx.outputs[0]
    l.new(s,out.inputs[0]);return m
def glass(tint,op,gl=1):
    def b(n,l,p,geo):
        tr=n.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(*tint,1);g=n.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.02
        f=n.new('ShaderNodeFresnel');f.inputs[0].default_value=1.5;a=n.new('ShaderNodeMath');a.operation='ADD';a.use_clamp=True;a.inputs[1].default_value=op
        if 0: e_=n.new('ShaderNodeMath');e_.operation='MULTIPLY';e_.inputs[1].default_value=.22;l.new(f.outputs[0],e_.inputs[0]);l.new(e_.outputs[0],a.inputs[0])
        g2=n.new('ShaderNodeMath');g2.operation='MULTIPLY';g2.inputs[1].default_value=gl;l.new(f.outputs[0],g2.inputs[0]);l.new(g2.outputs[0],a.inputs[0])
        m=n.new('ShaderNodeMixShader');l.new(a.outputs[0],m.inputs[0]);l.new(tr.outputs[0],m.inputs[1]);l.new(g.outputs[0],m.inputs[2]);return m.outputs[0]
    return b
def leafb(c1,c2):
    def b(n,l,p,geo):
        o=n.new('ShaderNodeObjectInfo');g=n.new('ShaderNodeMath');g.operation='MULTIPLY_ADD';g.inputs[1].default_value=.55;l.new(o.outputs['Random'],g.inputs[0])
        k=n.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=.45;l.new(geo.outputs['Random Per Island'],k.inputs[0]);l.new(k.outputs[0],g.inputs[2])
        r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*c1,1);r.color_ramp.elements[1].color=(*c2,1);l.new(g.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color'])
        t=n.new('ShaderNodeBsdfTranslucent');l.new(r.outputs[0],t.inputs[0]);m=n.new('ShaderNodeMixShader');m.inputs[0].default_value=.35;l.new(p.outputs[0],m.inputs[1]);l.new(t.outputs[0],m.inputs[2]);return m.outputs[0]
    return b
def woodb(n,l,p,geo):
    mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(6,6,.5);l.new(geo.outputs['Position'],mp.inputs[0]);x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=2;x.inputs['Detail'].default_value=6;l.new(mp.outputs[0],x.inputs[0])
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(.115,.062,.034,1);r.color_ramp.elements[1].color=(.26,.150,.082,1);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7;l.new(x.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color'])
def wornb(base,dirt,amt,up=.05,rough=(.45,.9)):
    def b(n,l,p,geo):
        mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.7,1.7,.09);l.new(geo.outputs['Position'],mp.inputs[0]);x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=1.4;x.inputs['Detail'].default_value=9;l.new(mp.outputs[0],x.inputs[0])
        y=n.new('ShaderNodeTexNoise');y.inputs['Scale'].default_value=.6;y.inputs['Detail'].default_value=12;y.inputs['Roughness'].default_value=.7;l.new(geo.outputs['Position'],y.inputs[0])
        m=n.new('ShaderNodeMath');m.operation='MULTIPLY';l.new(x.outputs[0],m.inputs[0]);l.new(y.outputs[0],m.inputs[1]);r_=n.new('ShaderNodeMapRange');r_.inputs[1].default_value=.22;r_.inputs[2].default_value=.42;r_.inputs[4].default_value=amt;l.new(m.outputs[0],r_.inputs[0])
        c=n.new('ShaderNodeMix');c.data_type='RGBA';l.new(r_.outputs[0],c.inputs[0]);c.inputs[6].default_value=(*base,1);c.inputs[7].default_value=(*dirt,1);l.new(c.outputs[2],p.inputs['Base Color'])
        q=n.new('ShaderNodeMapRange');q.inputs[3].default_value=rough[0];q.inputs[4].default_value=rough[1];l.new(y.outputs[0],q.inputs[0]);l.new(q.outputs[0],p.inputs['Roughness'])
        z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=9;z.inputs['Detail'].default_value=8;l.new(geo.outputs['Position'],z.inputs[0]);bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=up;bp.inputs['Distance'].default_value=.05;l.new(z.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],p.inputs['Normal'])
    return b
def oakb(n,l,p,geo):
    """Oak boards: each one its own tone, with grain, small gaps and a worn satin finish."""
    br=n.new('ShaderNodeTexBrick');br.inputs['Scale'].default_value=1;br.offset=.37;br.inputs['Brick Width'].default_value=2.1;br.inputs['Row Height'].default_value=.18;br.inputs['Mortar Size'].default_value=.0016;br.inputs['Mortar Smooth'].default_value=.3;br.inputs['Color1'].default_value=(0,0,0,1);br.inputs['Color2'].default_value=(1,1,1,1);br.inputs['Mortar'].default_value=(.5,.5,.5,1);l.new(geo.outputs['Position'],br.inputs[0])
    ad=n.new('ShaderNodeVectorMath');ad.operation='MULTIPLY_ADD';l.new(br.outputs[0],ad.inputs[0]);ad.inputs[1].default_value=(37,19,0);l.new(geo.outputs['Position'],ad.inputs[2])
    mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.9,13,1);l.new(ad.outputs[0],mp.inputs[0]);x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=2.2;x.inputs['Detail'].default_value=11;x.inputs['Roughness'].default_value=.62;x.inputs['Distortion'].default_value=.9;l.new(mp.outputs[0],x.inputs[0])
    r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.28;e[0].color=(.23,.135,.072,1);e[1].position=.72;e[1].color=(.50,.345,.21,1);q=e.new(.5);q.color=(.385,.25,.145,1);l.new(x.outputs[0],r.inputs[0])
    h=n.new('ShaderNodeMapRange');h.inputs[3].default_value=.74;h.inputs[4].default_value=1.14;l.new(br.outputs[0],h.inputs[0]);m=n.new('ShaderNodeMix');m.data_type='RGBA';m.blend_type='MULTIPLY';m.inputs[0].default_value=1;l.new(r.outputs[0],m.inputs[6]);l.new(h.outputs[0],m.inputs[7])
    k=n.new('ShaderNodeMix');k.data_type='RGBA';l.new(br.outputs[1],k.inputs[0]);l.new(m.outputs[2],k.inputs[6]);k.inputs[7].default_value=(.07,.04,.022,1);l.new(k.outputs[2],p.inputs['Base Color'])
    g=n.new('ShaderNodeMapRange');g.inputs[3].default_value=.30;g.inputs[4].default_value=.50;l.new(x.outputs[0],g.inputs[0]);l.new(g.outputs[0],p.inputs['Roughness']);bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.16;bp.inputs['Distance'].default_value=.004;l.new(x.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],p.inputs['Normal'])
def clothb(c1,c2,sc_=420,rough=.92,sheen=.25,bump=.35):
    """Woven cloth: fine threads, soft tonal drift and a little edge sheen."""
    def f(n,l,p,geo):
        tc=n.new('ShaderNodeTexCoord');w=n.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=sc_/6.28;w.inputs['Distortion'].default_value=1.5;w.inputs['Detail'].default_value=2;l.new(geo.outputs['Position'],w.inputs[0]);w2=n.new('ShaderNodeTexWave');w2.bands_direction='Z';w2.inputs['Scale'].default_value=sc_/6.28;w2.inputs['Distortion'].default_value=1.5;l.new(geo.outputs['Position'],w2.inputs[0])
        a=n.new('ShaderNodeMath');a.operation='MAXIMUM';l.new(w.outputs[1],a.inputs[0]);l.new(w2.outputs[1],a.inputs[1]);x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=5;x.inputs['Detail'].default_value=9;l.new(geo.outputs['Position'],x.inputs[0])
        r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.3;e[1].position=.7;e[0].color=(*c1,1);e[1].color=(*c2,1);l.new(x.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=rough;p.inputs['Sheen Weight'].default_value=sheen
        bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.0016;l.new(a.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],p.inputs['Normal'])
    return f
def sheerb(n,l,p,geo):
    t=n.new('ShaderNodeBsdfTranslucent');t.inputs[0].default_value=(.86,.87,.87,1);d=n.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.84,.85,.85,1);m=n.new('ShaderNodeMixShader');m.inputs[0].default_value=.55;l.new(d.outputs[0],m.inputs[1]);l.new(t.outputs[0],m.inputs[2]);tr=n.new('ShaderNodeBsdfTransparent');q=n.new('ShaderNodeMixShader');q.inputs[0].default_value=.52;l.new(tr.outputs[0],q.inputs[1]);l.new(m.outputs[0],q.inputs[2]);return q.outputs[0]
def marbleb(n,l,p,geo):
    """Pale marble with soft grey veins."""
    x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=1.7;x.inputs['Detail'].default_value=12;x.inputs['Roughness'].default_value=.6;x.inputs['Distortion'].default_value=1.6;l.new(geo.outputs['Position'],x.inputs[0])
    r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.42;e[0].color=(.74,.75,.745,1);e[1].position=.60;e[1].color=(.78,.785,.78,1)
    for po,c in((.485,(.62,.64,.645)),(.503,(.36,.39,.41)),(.522,(.66,.675,.68))): q=e.new(po);q.color=(*c,1)
    l.new(x.outputs[0],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.14
def tileb(c,gw,gh,rough=.3):
    def f(n,l,p,geo):
        br=n.new('ShaderNodeTexBrick');br.offset=0;br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=gw;br.inputs['Row Height'].default_value=gh;br.inputs['Mortar Size'].default_value=.0025;br.inputs['Color1'].default_value=(*c,1);br.inputs['Color2'].default_value=(*[q*1.07 for q in c],1);br.inputs['Mortar'].default_value=(*[q*.62 for q in c],1);l.new(geo.outputs['Position'],br.inputs[0]);l.new(br.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=rough
    return f
def plasterb(c):
    def f(n,l,p,geo):
        p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.88;x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=60;x.inputs['Detail'].default_value=6;l.new(geo.outputs['Position'],x.inputs[0]);bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.05;bp.inputs['Distance'].default_value=.01;l.new(x.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],p.inputs['Normal'])
    return f
def rugb(c1,c2):
    def f(n,l,p,geo):
        x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=130;x.inputs['Detail'].default_value=3;l.new(geo.outputs['Position'],x.inputs[0]);w=n.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=1.9;w.inputs['Distortion'].default_value=2.2;w.inputs['Detail'].default_value=3;l.new(geo.outputs['Position'],w.inputs[0])
        r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.12;e[1].position=.2;e[0].color=(*c2,1);e[1].color=(*c1,1);l.new(w.outputs[1],r.inputs[0]);l.new(r.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=1;p.inputs['Sheen Weight'].default_value=.3;bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.9;bp.inputs['Distance'].default_value=.008;l.new(x.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],p.inputs['Normal'])
    return f
def artb(img):
    def f(n,l,p,geo):
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.join(HERE,img),check_existing=True);u=n.new('ShaderNodeUVMap');l.new(u.outputs[0],t.inputs[0]);l.new(t.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.7
    return f
def landb(n,l,p,geo):
    def nz(s,d):
        x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=s;x.inputs['Detail'].default_value=d;l.new(geo.outputs['Position'],x.inputs[0]);return x.outputs[0]
    def rp(f,a,b,c1,c2):
        r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=a;e[1].position=b;e[0].color=(*c1,1);e[1].color=(*c2,1);l.new(f,r.inputs[0]);return r.outputs[0]
    a=rp(nz(.011,8),.4,.6,(.05,.105,.022),(.105,.145,.036));b=rp(nz(.55,10),.40,.64,(.045,.09,.018),(.13,.145,.045))
    mp=n.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,.42);ln=n.new('ShaderNodeVectorMath');ln.operation='LENGTH';l.new(geo.outputs['Position'],ln.inputs[0])
    fa=n.new('ShaderNodeMapRange');fa.inputs[1].default_value=230;fa.inputs[2].default_value=520;l.new(ln.outputs['Value'],fa.inputs[0]);far=fa.outputs[0]
    def warp(sc_,am):
        w1=n.new('ShaderNodeTexNoise');w1.inputs['Scale'].default_value=sc_;w1.inputs['Detail'].default_value=2;l.new(geo.outputs['Position'],w1.inputs[0]);w2=n.new('ShaderNodeVectorMath');w2.operation='SUBTRACT';w2.inputs[1].default_value=(.5,.5,.5);l.new(w1.outputs['Color'],w2.inputs[0])
        w3=n.new('ShaderNodeVectorMath');w3.operation='SCALE';l.new(w2.outputs[0],w3.inputs[0]);w4=n.new('ShaderNodeMath');w4.operation='MULTIPLY';w4.inputs[1].default_value=am;l.new(far,w4.inputs[0]);l.new(w4.outputs[0],w3.inputs['Scale']);return w3.outputs[0]
    ad=n.new('ShaderNodeVectorMath');l.new(geo.outputs['Position'],ad.inputs[0]);l.new(warp(.0032,420),ad.inputs[1]);a2=n.new('ShaderNodeVectorMath');l.new(ad.outputs[0],a2.inputs[0]);l.new(warp(.016,46),a2.inputs[1]);l.new(a2.outputs[0],mp.inputs[0])
    br=n.new('ShaderNodeTexBrick');br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=74;br.inputs['Row Height'].default_value=46;br.inputs['Mortar Size'].default_value=1.3;br.inputs['Mortar'].default_value=(0,0,0,1);br.inputs['Color1'].default_value=(0,0,0,1);br.inputs['Color2'].default_value=(1,1,1,1);l.new(mp.outputs[0],br.inputs[0])
    fr=n.new('ShaderNodeValToRGB');fr.color_ramp.interpolation='CONSTANT';E_=fr.color_ramp.elements;E_[0].color=(.055,.135,.02,1);E_[1].position=.86;E_[1].color=(.15,.115,.06,1)
    for po,c in((.20,(.10,.18,.03)),(.36,(.035,.095,.016)),(.50,(.25,.215,.075)),(.58,(.085,.165,.025)),(.74,(.045,.12,.028))): z=E_.new(po);z.color=(*c,1)
    l.new(br.outputs[0],fr.inputs[0]);mm=n.new('ShaderNodeMix');mm.data_type='RGBA';l.new(br.outputs[1],mm.inputs[0]);l.new(fr.outputs[0],mm.inputs[6]);mm.inputs[7].default_value=(.05,.08,.022,1);fld=mm.outputs[2]
    b4=n.new('ShaderNodeTexBrick');b4.inputs['Scale'].default_value=1;b4.inputs['Brick Width'].default_value=31;b4.inputs['Row Height'].default_value=17;b4.inputs['Mortar Size'].default_value=.7;b4.inputs['Mortar'].default_value=(.45,.5,.35,1);b4.inputs['Color1'].default_value=(.62,.70,.55,1);b4.inputs['Color2'].default_value=(1.05,1,.95,1);l.new(mp.outputs[0],b4.inputs[0])
    m5=n.new('ShaderNodeMix');m5.data_type='RGBA';m5.blend_type='MULTIPLY';l.new(far,m5.inputs[0]);l.new(fld,m5.inputs[6]);l.new(b4.outputs[0],m5.inputs[7]);fld=m5.outputs[2]
    big=rp(nz(.0045,5),.38,.62,(.035,.085,.02),(.11,.14,.045));m6=n.new('ShaderNodeMix');m6.data_type='RGBA';q6=n.new('ShaderNodeMath');q6.operation='MULTIPLY';q6.inputs[1].default_value=.42;l.new(far,q6.inputs[0]);l.new(q6.outputs[0],m6.inputs[0]);l.new(fld,m6.inputs[6]);l.new(big,m6.inputs[7]);fld=m6.outputs[2]
    m0=n.new('ShaderNodeMix');m0.data_type='RGBA';m0.inputs[0].default_value=.9;l.new(a,m0.inputs[6]);l.new(fld,m0.inputs[7]);a=m0.outputs[2]
    m=n.new('ShaderNodeMix');m.data_type='RGBA';m.inputs[0].default_value=.18;l.new(a,m.inputs[6]);l.new(b,m.inputs[7]);l.new(m.outputs[2],p.inputs['Base Color'])
    bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.8;bp.inputs['Distance'].default_value=.4;l.new(nz(1.6,8),bp.inputs['Height']);l.new(bp.outputs[0],p.inputs['Normal'])
def waterb(n,l,p,geo):
    p.inputs['Base Color'].default_value=(.015,.17,.20,1);p.inputs['Roughness'].default_value=.03
    p.inputs['Emission Color'].default_value=(.02,.42,.5,1);p.inputs['Emission Strength'].default_value=0
    x=n.new('ShaderNodeTexNoise');x.inputs['Scale'].default_value=1.3;l.new(geo.outputs['Position'],x.inputs[0]);b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.12;b.inputs['Distance'].default_value=.1;l.new(x.outputs[0],b.inputs['Height']);l.new(b.outputs[0],p.inputs['Normal'])
M=dict(
 white=mat('white',build=wornb((.78,.78,.765),(.55,.53,.50),.16)),paint=[mat('car%d'%i,c,.22,.35) for i,c in enumerate([(.55,.55,.54),(.035,.04,.05),(.30,.025,.03),(.70,.69,.66),(.05,.09,.16)])],tyre=mat('tyre',(.02,.02,.02),.8),cglass=mat('cglass',(.015,.02,.025),.04),hl=mat('hl',(.8,.8,.75),.15),towel=mat('towel',(.55,.30,.17),.95),cloth=mat('cloth',(.16,.20,.25),.95),clay=mat('clay',(.36,.15,.08),.85),
 stone=mat('stone',(.44,.41,.37),.8,noise=((.33,.31,.28),1.6,10),bump=.2),
 wood=mat('wood',rough=.5,build=woodb), glass=mat('glass',build=glass((.72,.78,.78),.13)), rail=mat('rail',build=glass((.9,.95,.93),.03)),
 metal=mat('metal',(.05,.045,.04),.35,.8), dark=mat('dark',(.10,.09,.08),.7),
 room=mat('room',(.60,.55,.48),.9), glowroom=mat('glowroom',(.5,.36,.24),.9,emit=(1,.58,.27),estr=1),ceil=mat('ceil',(.8,.75,.68),.9), lamp=mat('lamp',emit=(1,.62,.28),estr=1),
 curtain=mat('curtain',build=clothb((.60,.585,.55),(.68,.665,.63),700,.95,.2,.2)),sheer=mat('sheer',build=sheerb), sofa=mat('sofa',(.09,.13,.16),.9),
 asphalt=mat('asphalt',build=wornb((.085,.082,.08),(.035,.034,.034),.75,.25,(.42,.95))), pave=mat('pave',build=wornb((.47,.455,.43),(.30,.29,.27),.45,.15,(.5,.9))), line=mat('line',(.7,.68,.62),.7),
 lawn=mat('lawn',(.045,.105,.018),.95,noise=((.075,.15,.03),.9,12),bump=.7), land=mat('land',rough=1,build=landb), hill=mat('hill',(.12,.13,.07),1),
 panel=mat('panel',(.012,.024,.045),.12,.3),
 oak=mat('oak',build=oakb),marble=mat('marble',build=marbleb),tilef=mat('tilef',build=tileb((.46,.465,.46),.6,.6,.32)),tilew=mat('tilew',build=tileb((.63,.65,.65),.3,.1,.14)),plaster=mat('plaster',build=plasterb((.80,.795,.775))),plaster2=mat('plaster2',build=plasterb((.42,.49,.525))),
 linen=mat('linen',build=clothb((.62,.59,.54),(.71,.68,.63),520,.95,.3,.5)),duvet=mat('duvet',build=clothb((.77,.775,.77),(.83,.835,.83),900,.95,.25,.15)),steel=mat('steel',build=clothb((.055,.125,.175),(.085,.17,.225),600,.85,.5,.3)),mist=mat('mist',build=clothb((.33,.42,.47),(.41,.50,.55),520,.92,.35,.4)),clayc=mat('clayc',build=clothb((.44,.20,.10),(.55,.28,.15),480,.95,.3,.5)),sand=mat('sand',build=clothb((.50,.41,.30),(.60,.51,.39),480,.95,.3,.5)),olive=mat('olive',build=clothb((.13,.16,.10),(.19,.22,.14),520,.92,.35,.4)),
 rug=mat('rug',build=rugb((.60,.575,.53),(.34,.40,.43))),rug2=mat('rug2',build=rugb((.20,.285,.335),(.44,.50,.53))),walnut=mat('walnut',rough=.38,build=woodb),brass=mat('brass',(.62,.44,.22),.26,1),chrome=mat('chrome',(.75,.76,.77),.12,1),shade=mat('shade',(.86,.80,.70),.9,emit=(1,.74,.46),estr=1),black=mat('black',(.018,.02,.022),.35),porcelain=mat('porcelain',(.84,.84,.83),.10),mirror=mat('mirror',(.88,.89,.89),.015,1),art=mat('art',build=artb('art1.jpg')),art2=mat('art2',build=artb('art2.jpg')),cabinet=mat('cabinet',(.60,.635,.64),.42),leather=mat('leather',(.26,.125,.06),.45,noise=((.33,.17,.085),6,8),bump=.12),orange=mat('orange',(.75,.30,.05),.5),lemon=mat('lemon',(.75,.58,.10),.5),cap=mat('cap',(.045,.082,.105),.8),glassh=mat('glassh',build=glass((.93,.95,.945),.0,.33)),core=mat('core',(.42,.45,.46),.85),
 bk0=mat('bk0',(.09,.17,.23),.8),bk1=mat('bk1',(.62,.60,.55),.8),bk2=mat('bk2',(.42,.20,.10),.8),bk3=mat('bk3',(.28,.36,.38),.8),bk4=mat('bk4',(.55,.45,.28),.8),fig=mat('fig',rough=.35,build=leafb((.03,.085,.015),(.08,.17,.035))),soil=mat('soil',(.05,.035,.025),1),
 water=mat('water',build=waterb), river=mat('river',(.035,.075,.07),.10,noise=((.05,.09,.075),.05,4),bump=.05),roof=mat('roof',(.33,.17,.11),.8),tile=mat('tile',(.30,.27,.24),.7), umb=mat('umb',(.80,.74,.66),.9), bark=mat('bark',(.13,.085,.05),.95,noise=((.08,.05,.03),4,6),bump=.5),
 ptrunk=mat('ptrunk',(.20,.165,.13),.95,noise=((.12,.095,.07),3,6),bump=.5),
 leaf=mat('leaf',rough=.55,build=leafb((.030,.078,.012),(.105,.175,.028))), dry=mat('dry',rough=.7,build=leafb((.032,.075,.013),(.115,.165,.032))), palm=mat('palm',rough=.45,build=leafb((.04,.09,.015),(.10,.16,.035))), blade=mat('blade',rough=.6,build=leafb((.05,.10,.018),(.13,.19,.04))),
)
G={};GRP=['world'];OBJ={}
def put(m,vs,fs):
    v,f=G.setdefault((GRP[0],m),([],[]));b=len(v);v+=vs;f+=[tuple(i+b for i in q) for q in fs]
class into:
    def __init__(s,g): s.g=g
    def __enter__(s): s.o=GRP[0];GRP[0]=s.g
    def __exit__(s,*a): GRP[0]=s.o
def link(o): col.objects.link(o);OBJ.setdefault(GRP[0],[]).append(o);return o

def box(m,x0,x1,y0,y1,z0,z1):
    put(m,[(x,y,z) for z in(z0,z1) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def rr(x0,x1,y0,y1,r,n=8):
    o=[]
    for cx,cy,a in((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)):
        o+=[(cx+r*math.cos(math.radians(a+90*i/n)),cy+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    return o
def prism(m,pts,z0,z1,cap=True):
    k=len(pts);put(m,[(x,y,z0) for x,y in pts]+[(x,y,z1) for x,y in pts],[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]+([tuple(range(k-1,-1,-1)),tuple(range(k,2*k))] if cap else []))
def ring(m,pts,z0,z1): prism(m,pts,z0,z1,False)
# ---- instanced plants
def mesh(name,v,f,mats,mi=None):
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);[me.materials.append(M[x] if isinstance(x,str) else x) for x in mats]
    if mi: me.polygons.foreach_set('material_index',mi)
    me.update();return me
def cyl(v,f,a,b,ra,rb,n=7):
    a,b=Vector(a),Vector(b);d=(b-a).normalized();u=d.orthogonal().normalized();w=d.cross(u);s=len(v)
    for c,r in((a,ra),(b,rb)): v+=[tuple(c+(u*math.cos(6.2832*i/n)+w*math.sin(6.2832*i/n))*r) for i in range(n)]
    f+=[(s+i,s+(i+1)%n,s+n+(i+1)%n,s+n+i) for i in range(n)]
def tree(seed,h,sp,leaves,ls,m):
    """A broad crown made of many separate leaf masses on real branches, with gaps of sky."""
    q=random.Random(seed);v,f=[],[];top=h*q.uniform(.24,.32);cyl(v,f,(0,0,-.3),(q.uniform(-.25,.25),q.uniform(-.2,.2),top),h*.036,h*.025);bl=[]
    for i in range(8):
        a=i*2.4+q.random();r=sp*q.uniform(.30,.62);z=h*q.uniform(.40,.78);c=Vector((r*math.cos(a),r*math.sin(a),z));cyl(v,f,(0,0,top*q.uniform(.75,1)),c,h*.015,h*.006,5)
        for k in range(4):
            d=c+Vector((q.gauss(0,.24)*sp,q.gauss(0,.24)*sp,q.uniform(-.05,.17)*h));cyl(v,f,c,d,h*.006,h*.002,4);bl.append((d,sp*q.uniform(.17,.33)))
    for k in range(5): bl.append((Vector((q.gauss(0,.16)*sp,q.gauss(0,.16)*sp,h*q.uniform(.78,.93))),sp*q.uniform(.2,.33)))
    nt=len(f)
    for i in range(leaves):
        c,r=q.choice(bl);d=Vector((q.gauss(0,1),q.gauss(0,1),q.gauss(.15,1))).normalized();p=c+Vector((d.x,d.y,d.z*.72))*r*(q.random()**.3)*q.uniform(.85,1.18)
        nrm=(d+Vector((q.gauss(0,.7),q.gauss(0,.7),q.gauss(.6,.6)))).normalized();u=nrm.orthogonal().normalized();u=Matrix.Rotation(q.random()*6.28,3,nrm)@u;w=nrm.cross(u);k=ls*q.uniform(.6,1.3);s=len(v)
        v+=[tuple(p-u*k),tuple(p-w*k*.42),tuple(p+u*k),tuple(p+w*k*.42)];f.append((s,s+1,s+2,s+3))
    return mesh('t%d'%seed,v,f,['bark',m],[0]*nt+[1]*leaves)
def palm(seed,h):
    q=random.Random(seed);v,f=[],[];cyl(v,f,(0,0,-.2),(.15,0,h*.5),.27,.2,10);cyl(v,f,(.15,0,h*.5),(.3,0,h),.2,.17,10);nt=len(f)
    for i in range(34):
        a=i*2.4;el=q.uniform(-.35,1.25);L=q.uniform(2.7,3.5);d=Vector((math.cos(a),math.sin(a),0));p=Vector((.3,0,h));sd=Vector((-d.y,d.x,0))
        for k in range(26):
            t=k/25;an=el-1.5*t;p=p+(d*math.cos(an)+Vector((0,0,1))*math.sin(an))*L/25;w=.95*math.sin(math.pi*min(1,.12+t*.9))
            for g in(-1,1):
                s=len(v);tip=p+sd*g*w+d*.22-Vector((0,0,.28*w));v+=[tuple(p-d*.075),tuple(p+d*.075),tuple(tip)];f.append((s,s+1,s+2))
    return mesh('p%d'%seed,v,f,['ptrunk','palm'],[0]*nt+[1]*(len(f)-nt))
def tuft(seed,n,s,hh):
    q=random.Random(seed);v,f=[],[]
    for i in range(n):
        x,y=q.uniform(-s,s),q.uniform(-s,s);a=q.random()*6.28;h=hh*q.uniform(.5,1.2);dx,dy=.012*math.cos(a),.012*math.sin(a);b=len(v);v+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+q.gauss(0,.35)*h,y+q.gauss(0,.35)*h,h)];f.append((b,b+1,b+2))
    return mesh('g%d'%seed,v,f,['blade'])
T=[tree(i,q[0],q[1],q[2],q[3],'leaf') for i,q in enumerate([(8,3.6,21000,.125),(9.8,4.0,25000,.13),(7,3.5,17000,.125),(11,4.4,26000,.14)])]
D=[tree(20+i,q[0],q[1],q[2],q[3],'dry') for i,q in enumerate([(6.5,3.7,11000,.20),(8.4,4.5,13000,.22),(4.6,3.0,8000,.18)])]
P=[palm(40+i,h) for i,h in enumerate((7.2,8.2,6.4))]
S=[tree(60+i,1.3,.75,2200,.075,'leaf') for i in range(3)]
GR=[tuft(80+i,3200,1.0,.13) for i in range(2)]
def loft(v,f,st,n=20,e=.38):
    b=len(v)
    for x,hw,z0,z1 in st:
        for i in range(n):
            a=6.2832*i/n;c,s_=math.cos(a),math.sin(a);v.append((x,hw*math.copysign(abs(c)**e,c),(z0+z1)/2+(z1-z0)/2*math.copysign(abs(s_)**e,s_)))
    k=len(st)
    f+=[(b+j*n+i,b+j*n+(i+1)%n,b+(j+1)*n+(i+1)%n,b+(j+1)*n+i) for j in range(k-1) for i in range(n)];f+=[tuple(b+i for i in range(n))[::-1],tuple(b+(k-1)*n+i for i in range(n))]
def car(p,suv):
    v,f,mi=[],[],[];h=.18 if suv else 0
    def seg(m,fn): a=len(f);fn();mi.extend([m]*(len(f)-a))
    seg(0,lambda:loft(v,f,[(-2.25,.62,.42,.80+h),(-2.16,.82,.30,.92+h),(-1.5,.90,.24,.97+h),(-.4,.91,.24,.96+h),(.75,.91,.24,.93+h),(1.5,.89,.24,.86+h),(2.05,.80,.28,.74+h),(2.24,.60,.36,.62+h)]))
    bk=-2.0 if suv else -1.75
    seg(1,lambda:loft(v,f,[(bk,.70,.85+h,.98+h),(bk+.45,.72,.85+h,1.38+h),(-.3,.73,.85+h,1.46+h),(.35,.71,.85+h,1.41+h),(1.15,.70,.8+h,.92+h)],20,.5))
    seg(0,lambda:loft(v,f,[(bk+.42,.64,1.36+h,1.41+h),(-.3,.66,1.43+h,1.49+h),(.3,.63,1.39+h,1.44+h)],20,.6))
    for x in(-1.38,1.36):
        for y in(-1,1): seg(2,lambda:cyl(v,f,(x,y*.70,.33),(x,y*.93,.33),.34,.34,18));seg(3,lambda:(cyl(v,f,(x,y*.90,.33),(x,y*.945,.33),.21,.20,12),f.append(tuple(range(len(v)-12,len(v))))))
    for y in(-.58,.58): seg(3,lambda:loft(v,f,[(2.02,.16,.56+h,.68+h),(2.21,.13,.55+h,.66+h)],8,.6)) if 0 else None
    me=mesh('car',v,f,[M['paint'][p],'cglass','tyre','metal'],mi);me.shade_smooth();return me
CAR=[car(i,i%2) for i in range(5)]
def park(x,y,deg,z=.05,i=None):
    o=bpy.data.objects.new('car',R2_.choice(CAR) if i is None else CAR[i]);o.location=(x,y,z);o.rotation_euler=(0,0,math.radians(deg));link(o)
R2_=random.Random(11)
def chair(x,y,z,a,m='cloth'):
    c,s_=math.cos(a),math.sin(a);q=lambda u,w:(x+u*c-w*s_,y+u*s_+w*c)
    prism(m,[q(-.32,-.32),q(.32,-.32),q(.32,.32),q(-.32,.32)],z+.30,z+.44);prism(m,[q(-.32,.24),q(.32,.24),q(.32,.34),q(-.32,.34)],z+.44,z+.86)
    for u,w in((-.28,-.28),(.28,-.28),(.28,.28),(-.28,.28)): px=q(u,w);box('wood',px[0]-.02,px[0]+.02,px[1]-.02,px[1]+.02,z,z+.3)
def pot(x,y,z,s_=1): prism('clay',[(x+.2*s_*math.cos(a*.785),y+.2*s_*math.sin(a*.785)) for a in range(8)],z,z+.38*s_)
def inst(me,x,y,z=0,s=1,sz=None):
    o=bpy.data.objects.new(me.name,me);o.location=(x,y,z);o.rotation_euler=(0,0,R.random()*6.28);o.scale=(s,s,sz or s*R.uniform(.9,1.12));link(o);return o
# ---- tower
X0,X1,Y0,Y1,FH=8,40,10,30,3.3;Z=.6
box('stone',4,44,6,34,-.5,Z)
def facade(a,b,fixed,axis,z0,z1,floor):
    # glazing with mullions, curtains and a warm room behind
    n=round((b-a)/2);st=(b-a)/n
    for i in range(n+1):
        c=a+i*st
        if axis=='x': box('metal',c-.04,c+.04,fixed-.07,fixed+.07,z0,z1)
        else: box('metal',fixed-.07,fixed+.07,c-.04,c+.04,z0,z1)
for k in range(12):
    GRP[0]='s%d'%k
    z0=Z+k*FH+(1.4 if k else 0);z1=Z+(k+1)*FH+1.4
    e=2.0+(.55 if k%3==1 else 0)  # gentle rhythm in the balcony line
    o=rr(X0-e,X1+e,Y0-e,Y1+e,3.4)
    prism('white',o,z1-.42,z1+.02);prism('wood',rr(X0-e+.25,X1+e-.25,Y0-e+.25,Y1+e-.25,3.2),z1-.46,z1-.42);prism('metal',rr(X0-e-.02,X1+e+.02,Y0-e-.02,Y1+e+.02,3.42),z1-.05,z1-.015,False);box('plaster',X0+.12,X1-.12,Y0+.12,Y1-.12,z1-.66,z1-.461)
    GRP[0]='r%d'%(k+1)
    if k<11: ring('rail',rr(X0-e+.12,X1+e-.12,Y0-e+.12,Y1+e-.12,3.3),z1+.02,z1+1.12);ring('metal',rr(X0-e+.10,X1+e-.10,Y0-e+.10,Y1+e-.10,3.3),z1+1.12,z1+1.15)
    GRP[0]='f%d'%k;zt=z1-.46
    for y in(Y0,Y1): put('glass',[(X0,y,z0),(X1,y,z0),(X1,y,zt),(X0,y,zt)],[(0,1,2,3)]);facade(X0,X1,y,'x',z0,zt,k)
    for x in(X0,X1): put('glass',[(x,Y0,z0),(x,Y1,z0),(x,Y1,zt),(x,Y0,zt)],[(0,1,2,3)]);facade(Y0,Y1,x,'y',z0,zt,k)
    box('glowroom' if R.random()<.0 else 'room',X0+5,X1-5,Y0+5,Y1-5,z0,zt)
    for s_ in range(4):
        for f_ in(Y0+4.93,Y1-4.93):
            if R.random()<.55: box('glowroom',X0+s_*8+.2,X0+s_*8+7.8,f_-.03,f_+.03,z0,zt)
    for f_,g_ in((Y0+.3,Y0+7),(Y0+7.2,Y0+13.3),(Y0+13.6,Y1-.3)):
        if R.random()<.6: box('glowroom',X0+4.9,X0+4.96,f_,g_,z0,zt)
    for c in(16,24,32):  # party walls
        box('room',c-.1,c+.1,Y0+.3,Y0+5,z0,zt);box('room',c-.1,c+.1,Y1-5,Y1-.3,z0,zt)
    for c in(17,23.5): box('room',X0+.3,X0+5,c-.1,c+.1,z0,zt);box('room',X1-5,X1-.3,c-.1,c+.1,z0,zt)
    for s in range(4):
        for t in range(2):
            x=X0+s*8+4;y=(Y0+2.6,Y1-2.6)[t]
            if R.random()<.6: box('lamp',x-1.5,x+1.5,y-.12,y+.12,zt-.14,zt-.06)
            if R.random()<.6: box('sofa',x-1.4,x+1,y-.4,y+.5,z0,z0+.7)
            for c in(x-3.7,x+R.choice((-1.9,2.1))):
                yy=(Y0+.3,Y1-.3)[t];
                if R.random()<.7: box('curtain',c,c+R.uniform(.7,1.6),yy-.05,yy+.05,z0,zt)
    for x in(X0+2.4,X1-2.4):
        for y in(13.5,20,27):
            if R.random()<.6: box('lamp',x-.12,x+.12,y-1.2,y+1.2,zt-.14,zt-.06)
    # timber screens and planters shift from floor to floor
    for j in range(3):
        c=X0+4+((k*5+j*11)%26)
        for i in range(9): box('wood',c+i*.26,c+i*.26+.09,Y0-1.25,Y0-1.05,z0+.02,zt)
    for j in range(2):
        c=Y0+2+((k*7+j*9)%15)
        for i in range(9): box('wood',X0-1.25,X0-1.05,c+i*.26,c+i*.26+.09,z0+.02,zt)
    if k:
        for j in range(5):
            x=X0+((k*3.7+j*6.9)%31);inst(R.choice(S),x,Y0-1.35,z0-.05,.55+.3*R.random())
        for j in range(3):
            y=Y0+((k*4.3+j*6.7)%19);inst(R.choice(S),X0-1.35,y,z0-.05,.55+.3*R.random())

GRP[0]='top';ZT=Z+12*FH+1.4
ring('white',rr(X0-1.6,X1+1.6,Y0-1.6,Y1+1.6,3),ZT,ZT+.9);ring('white',rr(X0-1.35,X1+1.35,Y0-1.35,Y1+1.35,2.8),ZT,ZT+.9)
box('stone',18,30,16,25,ZT,ZT+3.4);box('white',17,31,15,26,ZT+3.4,ZT+3.75);box('pave',X0,X1,Y0,Y1,ZT,ZT+.05)
for i in range(16): box('wood',9+i*.5,9.12+i*.5,12,20,ZT+2.7,ZT+2.95)
for x in(9,16.6):
    for y in(12,19.8): box('metal',x,x+.12,y,y+.12,ZT,ZT+2.75)
for i in range(16): inst(R.choice(S),R.choice((8.3,39.5)) if i%2 else R.uniform(9,39),R.uniform(11,29) if i%2 else R.choice((10.6,29.3)),ZT,1.2)
GRP[0]='world'
# porch
prism('white',rr(3,15,1.5,9,2.5),4.4,4.8);prism('wood',rr(3.2,14.8,1.7,8.8,2.4),4.35,4.4)
for x in(4.6,13): box('stone',x,x+.6,2.6,3.2,0,4.4)
box('lamp',6,12,4.8,5.0,4.28,4.34)
# ---- villas
cols=[-80,-64,-48,-26,-10,6,28,44,60];PL=[(x,y,(c*5+r*2)%3,y==-58) for r,y in enumerate((-58,-36)) for c,x in enumerate(cols)]+[(x,y,(c+r)%3,y<0) for r,y in enumerate((-4,24)) for c,x in enumerate((-80,-64,-48))]
def villa(x,y,ty,flip):
    box('lawn',x,x+14,y,y+20,0,.10)
    Y=lambda a,b:(y+20-b,y+20-a) if flip is False else (y+a,y+b)
    def b(m,a0,a1,b0,b1,z0,z1):
        q=Y(b0,b1);box(m,x+a0,x+a1,q[0],q[1],z0,z1)
    b('pave',8.6,12.8,0,7,.10,.14);b('pave',1.4,8,4.6,6.4,.1,.15)
    def win(a0,a1,f,z0,z1):  # front window with room
        q=Y(f,f+.05);yy=q[0] if flip else q[1]
        b('dark',a0-.08,a1+.08,f-.03,f+.02,z0-.08,z1+.08);b('glowroom',a0,a1,f-.035,f-.03,z0,z1)
        if R.random()<.75: b('lamp',a0+.3,a1-.3,f-.05,f-.04,z1-.22,z1-.14)
        b('curtain',a0,a0+.5,f-.06,f-.045,z0,z1)
        put('glass',[(x+a0,yy+(-.10 if flip else .10),z0),(x+a1,yy+(-.10 if flip else .10),z0),(x+a1,yy+(-.10 if flip else .10),z1),(x+a0,yy+(-.10 if flip else .10),z1)],[(0,1,2,3)])
        for c in(a0,(a0+a1)/2,a1): b('metal',c-.03,c+.03,f-.13,f-.02,z0,z1)
    def side(f0,f1,z0,z1):
        q=Y(f0,f1);box('metal',x+1.27,x+1.31,q[0]-.05,q[1]+.05,z0-.05,z1+.05);box('glowroom' if R.random()<.7 else 'room',x+1.25,x+1.27,q[0],q[1],z0,z1);put('glass',[(x+1.2,q[0],z0),(x+1.2,q[1],z0),(x+1.2,q[1],z1),(x+1.2,q[0],z1)],[(0,1,2,3)])
    w='white' if ty!=1 else 'stone'
    b(w,1.3,12.7,6.5,16.5,0,3.3);win(2,7.6,6.5,.5,2.9);b('wood',8.8,12.4,6.42,6.5,.1,2.7);side(8,13,.5,2.8)
    b('white',.8,13.2,5.3,17,3.3,3.62)
    if ty!=2:
        b('white' if ty==1 else 'stone',1.3,9.6,7.2,16.5,3.62,6.7);win(2,5.6,7.2,3.9,6.3);side(9,14,3.9,6.2)
        for i in range(12): b('wood',6.3+i*.26,6.4+i*.26,7.02,7.2,3.62,6.7)
        b('white',.7,10.4,5.9,17,6.7,7.0)
        b('pave',9.7,13,6,16.6,3.62,3.66);q=Y(5.45,5.5);box('rail',x+1,x+13,q[0],q[1],3.62,4.6)
        q=Y(10,10);inst(R.choice(S),x+12,q[0],3.6,.9)
        for a0,a1,b0,b1 in((.7,10.4,5.9,6.1),(.7,10.4,16.8,17),(.7,.9,6.1,16.8),(10.2,10.4,6.1,16.8)): b('white',a0,a1,b0,b1,7.0,7.35)
        b('pave',.9,10.2,6.1,16.8,7.0,7.03);b('stone',6.6,9.4,12.6,15.6,7.0,8.9);b('white',6.4,9.6,12.4,15.8,8.9,9.05)
        for i in range(3): b('panel',1.6+i*1.5,2.9+i*1.5,8,11.6,7.35,7.42)
        for i in range(11): b('wood',1.4+i*.42,1.5+i*.42,12.4,16.2,9.0 if 0 else 8.6,8.75)
        for a0,b0 in((1.4,12.4),(5.6,12.4),(1.4,16.1),(5.6,16.1)): b('metal',a0,a0+.1,b0,b0+.1,7,8.6)
    else:
        for a0,a1,b0,b1 in((.8,13.2,5.3,5.5),(.8,13.2,16.8,17),(.8,1,5.5,16.8),(13,13.2,5.5,16.8)): b('white',a0,a1,b0,b1,3.62,3.95)
        b('lawn',1.2,7.6,5.8,16.4,3.62,3.72);b('pave',7.6,12.8,5.6,16.6,3.62,3.66)
        for i in range(14): b('wood',8.2+i*.32,8.3+i*.32,9,14,6.1,6.25)
        for a0,b0 in((8.2,9),(12.4,9),(8.2,13.9),(12.4,13.9)): b('metal',a0,a0+.1,b0,b0+.1,3.62,6.1)
        b('umb',9,11.6,12.6,13.5,3.66,4.3)
        for i in range(8):
            q=Y(R.uniform(6.4,16),0);inst(R.choice(S),x+R.uniform(1.6,7.2),q[1] if 0 else (y+20-R.uniform(6.4,16) if flip is False else y+R.uniform(6.4,16)),3.68,R.uniform(.6,1.1))
    for i in range(9):
        q=Y(R.uniform(.8,3.8),0);inst(R.choice(S),x+.7+i*.85,q[0] if not flip else y+R.uniform(.7,3.6),.05,R.uniform(.5,1.05))
    for i in range(7):
        yy=y+1+i*2.8;inst(R.choice(S),x+.45,yy,.05,.8)
    q=y+17.8 if flip else y+2.2;inst(R.choice(T),x+R.uniform(3,11),q,0,R.uniform(.5,.72))
    if R.random()<.55: inst(R.choice(P),x+2,(y+2.6 if flip else y+17.4),0,R.uniform(.6,.75))
    if ty==0:
        q=Y(17,17);box('tile',x+2.6,x+10,y+(16.9 if flip else .5),y+(19.6 if flip else 3.1),.1,.16);box('water',x+3,x+9.6,y+(17.3 if flip else .9),y+(19.2 if flip else 2.7),.1,.165)
for p in PL: villa(*p)
# ---- the things people leave around
for k in range(1,12):
    GRP[0]='f%d'%k;z_=Z+k*FH+1.42
    for j in range(4):
        x=X0+3+j*7.6+R2_.uniform(-1,1)
        if R2_.random()<.75: chair(x,Y0-1.25,z_,R2_.uniform(2.6,3.6),R2_.choice(('cloth','umb','towel')));box('wood',x+.6,x+1.05,Y0-1.45,Y0-1.0,z_,z_+.42)
        if R2_.random()<.5: chair(x+1.7,Y0-1.25,z_,R2_.uniform(2.6,3.6),'cloth')
        if R2_.random()<.5: pot(x-1.3,Y0-1.3,z_)
        if R2_.random()<.18: box(R2_.choice(('towel','umb','cloth')),x-.5,x+.4,Y0-1.90,Y0-1.86,z_+.35,z_+1.16)
    for j in range(3):
        y=Y0+3+j*6.2
        if R2_.random()<.7: chair(X0-1.25,y,z_,R2_.uniform(1.2,1.9));pot(X0-1.3,y+1.5,z_)
GRP[0]='world'
for i,p in enumerate(PL):
    if R2_.random()<.72: park(p[0]+10.7,p[1]+(2.6 if p[3] else 17.4),90+R2_.choice((0,180)),.15)
    z_=3.66 if p[2]==2 else 7.03
    if p[2]!=2:
        yy=(lambda b_:p[1]+b_ if p[3] else p[1]+20-b_);chair(p[0]+2.4,yy(13.4),z_,1);chair(p[0]+4,yy(13.6),z_,2.4,'umb');prism('white',[(p[0]+8+.65*math.cos(a*.52),yy(11.2)+.65*math.sin(a*.52)) for a in range(12)],7.03,8.5)
    for j in range(3): pot(p[0]+1.8+j*.7,p[1]+(5 if p[3] else 15),.15,R2_.uniform(.8,1.3))
for x,y,d_ in((-60,-11.8,180),(-18,-8.2,0),(12,-11.9,180),(52,-8.1,0),(-31.2,30,90),(-29,-40,270),(24,-46,90),(36,38,0),(43,37.6,0),(48.2,10,90),(-112,-11.4,180)): park(x,y,d_)
for i in range(6): box(('towel','cloth','towel','umb','cloth','towel')[i],-23.4,-22.4,7.45+i*2.3,8.1+i*2.3,.5,.53)
for x in range(-70,82,24):
    box('wood',x,x+1.7,-4.35,-3.95,.5,.57);box('metal',x+.15,x+.22,-4.3,-4,.1,.5);box('metal',x+1.48,x+1.55,-4.3,-4,.1,.5);box('metal',x+2.3,x+2.65,-4.3,-3.95,.1,.85)
# ---- ground, roads, park
RN=[0]
def road(x0,x1,y0,y1):
    RN[0]+=1;box('asphalt',x0,x1,y0,y1,-.4,.036-.003*RN[0])
box('lawn',-84,84,-63,56,-.5,.0)
road(-88,86,-14,-6);road(-32.5,-27.5,-62,56);road(21.5,26.5,-62,-6);road(-86,84,-64.5,-59.6);road(4,50,36,42);road(46,51,-6,42);road(-140,-86,-13,-7)
for a in(-15.4,-6):
    for u,w_ in((-84,-32.5),(-27.5,21.5),(26.5,84)): box('pave',u,w_,a,a+1.4,0,.12)
for a in(-34,-27.5): box('pave',a,a+1.4,-59,-15.4,.0,.12);box('pave',a,a+1.4,-4.6,54,0,.12)
for i in range(29): box('line',-83+i*5.8,-80.4+i*5.8,-10.07,-9.93,.03,.041)
prism('pave',rr(-25,3,2,50,4),.0,.11);prism('lawn',rr(-24,-1,26,49,4),.05,.15)
prism('tile',rr(-20.6,-2.4,5.4,20.6,5),.05,.16);prism('water',rr(-20,-3,6,20,4.6,14),.05,.172)
for i in range(6):
    y=7.4+i*2.3;box('umb',-23.8,-21.9,y,y+.75,.38,.5);box('wood',-23.8,-21.9,y+.05,y+.7,.2,.38)
    if i%2==0:
        cylv,cylf=[],[];cyl(cylv,cylf,(-22.9,y+1.4,.1),(-22.9,y+1.4,2.5),.03,.03,6);put('metal',cylv,cylf)
        put('umb',[(-22.9,y+1.4,2.75)]+[(-22.9+1.5*math.cos(a*.785),y+1.4+1.5*math.sin(a*.785),2.3) for a in range(8)],[(0,a+1,(a+1)%8+1) for a in range(8)])
box('pave',4,52,-4.6,6,0,.1);box('lawn',14,44,-3.6,5.2,.05,.16);box('lawn',52,83,-4,55,0,.12)
for gx in range(-23,-1,2):
    for gy in range(27,49,2): inst(R.choice(GR),gx,gy,.14,1.05)
for gx in range(15,44,2):
    for gy in(-3,-1,1,3): inst(R.choice(GR),gx,gy,.15,1.05)
for p in PL:
    for i in range(6): inst(R.choice(GR),p[0]+1.2+i*1.25,p[1]+(1.2 if p[3] else 18.8),.09,1.05);inst(R.choice(GR),p[0]+1.2+i*1.25,p[1]+(3 if p[3] else 17),.09,1.05)
# boundary wall, stone with a cap
for a in((-84.4,84.4,-66,-65.6),(-84.4,84.4,56.6,57),(84,84.4,-66,57),(-84.4,-84,-66,-15),(-84.4,-84,-5,57)):
    box('stone',*a,-.5,1.5);box('white',a[0]-.08,a[1]+.08,a[2]-.08,a[3]+.08,1.5,1.62)
for y in(-16.4,-4.2): box('stone',-86,-83,y-.8,y+.8,0,4.2);box('white',-86.3,-82.7,y-1.1,y+1.1,4.2,4.5)
# trees inside
for x in range(-78,82,8): inst(R.choice(P),x,-16.1 if 0 else -14.75,.1,R.uniform(.85,1.05));inst(R.choice(P),x+4,-5.3,.1,R.uniform(.85,1.05))
for i in range(11): inst(R.choice(T),R.uniform(-22,-3),R.uniform(29,48),0,R.uniform(.8,1.15))
for p in((-24,4),(-24,22.5),(1,4),(1,14),(1,22)): inst(R.choice(P),*p,0,1.05)
for x in range(-80,84,6): inst(R.choice(T),x+R.uniform(-1,1),54.4,0,R.uniform(.8,1.15))
for y in range(-60,54,7): inst(R.choice(T),81.6,y,0,R.uniform(.8,1.15))
for i in range(16): inst(R.choice(T),R.uniform(54,79),R.uniform(0,50),0,R.uniform(.8,1.2))
for x in(16,23,30,37,43): inst(R.choice(T),x,-1.5+R.uniform(-1,2),0,R.uniform(.6,.85))
for i in range(60): inst(R.choice(S),R.uniform(4,44),R.choice((5.2,34.8)),.1,R.uniform(.8,1.3))
for x in range(-76,82,16):
    v,f=[],[];cyl(v,f,(x,-5.0,0),(x,-5.0,5),.06,.045,8);cyl(v,f,(x,-5,5),(x,-6.6,5.15),.04,.03,6);put('metal',v,f);box('lamp',x-.1,x+.1,-6.7,-6.1,5.06,5.11)
LIGHTS=[]
def pl(x,y,z,e,c=(1,.72,.45),rad=.25):
    d_=bpy.data.lights.new('l','POINT');d_.color=c;d_.shadow_soft_size=rad;o=bpy.data.objects.new('l',d_);o.visible_camera=False;o.visible_glossy=False;o.location=(x,y,z);link(o);LIGHTS.append((d_,e))
for x in range(-76,82,16): pl(x,-6.4,4.7,420)
for y in(-52,-36,8,26,44): pl(-30,y,4.7,360);
for y in(-52,-36,-22): pl(24,y,4.7,360)
for x in range(-76,82,22): pl(x,-61.5,4.7,320)
for q_ in((-16,9),(-11,14),(-7,18),(-16,17)): pl(*q_,1.6,45,(.25,.85,1),.9)
for q_ in((-20,30),(-9,38),(-15,44),(-5,30),(9,3.5),(20,1),(30,1),(40,1),(60,20),(66,36)): pl(*q_,.6,150)
for x_,y_,t_,fl in PL: pl(x_+10.6,(y_+3 if fl else y_+17),2.6,70);pl(x_+5,y_+10,8.4 if t_!=2 else 5.6,45)
# ---- land to the horizon
n=150;ext=7000;v,f=[],[]
from mathutils import noise as N
def hz(x,y):
    d=max(0,max(abs(x)-90,abs(y)-68));return -.06+min(1,d/160)*(N.noise(Vector((x*.004,y*.004,0)))*2.2+N.noise(Vector((x*.03,y*.03,3)))*.3)-min(1,d/60)*.3
g=lambda i:math.copysign(abs(2*i/n-1)**2.6,2*i/n-1)*ext
for j in range(n+1):
    for i in range(n+1): v.append((g(i),g(j),hz(g(i),g(j))))
f=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)]
me=mesh('land',v,f,['land']);me.shade_smooth();link(bpy.data.objects.new('land',me))
def ok(x,y): return not(abs(x)<89 and abs(y)<70 or(-190<x<-80 and -18<y<-2))
def fr_(u,v_): return (u*math.cos(-.42)-v_*math.sin(-.42),u*math.sin(-.42)+v_*math.cos(-.42))
def wild(x,y,s): 
    if ok(x,y): inst(R.choice(T+D),x,y,hz(x,y)-.1,s)
for i in range(6200):                      # along field edges
    r_=95+3000*R.random()**1.9;a=R.random()*6.283;u,v_=r_*math.cos(a),r_*math.sin(a);v_=round(v_/46)*46+R.uniform(-1.5,1.5);x,y=fr_(u,v_)
    if N.noise(Vector((x*.012,y*.012,4)))>-.12: wild(x,y,R.uniform(.45,1.2)*(1+r_/6000))
for i in range(120):                        # groves
    r_=150+2600*R.random()**1.4;a=R.random()*6.283;cx_,cy_=r_*math.cos(a),r_*math.sin(a);q=R.uniform(14,42)
    for k_ in range(int(q*1.1)): wild(cx_+R.gauss(0,q*.6),cy_+R.gauss(0,q*.4),R.uniform(.7,1.35)*(1+r_/6000))
for i in range(260):                       # shade belt just outside the wall
    a=R.random()*6.283;r_=R.uniform(92,135);wild(r_*math.cos(a)*1.1,r_*math.sin(a)*.95,R.uniform(.6,1.1))
for i in range(1500):
    a=R.random()*6.28;r_=90+170*R.random();x,y=r_*math.cos(a),r_*math.sin(a)
    if ok(x,y): inst(R.choice(S),x,y,hz(x,y)-.05,R.uniform(.5,1.5))
v,f=[],[];k=220
def spline(pts,n=40):
    o=[]
    for i in range(len(pts)-1):
        p0,p1,p2,p3=[Vector(pts[max(0,min(len(pts)-1,j))]) for j in(i-1,i,i+1,i+2)]
        for k_ in range(n):
            u=k_/n;o.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
    return o+[Vector(pts[-1])]
def strip(m,pts,w_,dz):
    P_=spline(pts);v=[];
    for i,p in enumerate(P_):
        d_=(P_[min(i+1,len(P_)-1)]-P_[max(i-1,0)]).normalized();q=Vector((-d_.y,d_.x));ww=w_(i) if callable(w_) else w_
        for s_ in(-1,1): a_=p+q*s_*ww/2;v.append((a_.x,a_.y,hz(a_.x,a_.y)+dz))
    put(m,v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(P_)-1)]);return P_
RV=strip('river',[(-2600,1500),(-1500,700),(-820,420),(-430,-60),(-330,-420),(80,-640),(620,-560),(1200,-900),(2600,-1300)],lambda i:44+16*math.sin(i*.09),.75)
RB=[p for p in RV]
R1=strip('asphalt',[(-138,-10),(-210,-12),(-300,60),(-430,250),(-560,620),(-700,1300),(-900,2600)],7.5,.55)
R2=strip('asphalt',[(-2600,-250),(-1300,140),(-560,200),(-395,205),(-100,330),(420,420),(1100,300),(2600,700)],9.5,.6)
R3=strip('pave',[(420,420),(520,120),(640,-160),(900,-420)],5,.55)
import bisect
def near(o,P_,d2): return any((o.location.x-p.x)**2+(o.location.y-p.y)**2<d2 for p in P_[::3])
KILL=[]
for o in list(col.objects):
    if o.data and o.name[:1] in 'tg' and o.location.length>125:
        if near(o,RV,34**2) or near(o,R1,9**2) or near(o,R2,10**2) or near(o,R3,8**2): KILL.append(o)
KS=set(KILL)
for q_ in OBJ: OBJ[q_]=[o for o in OBJ[q_] if o not in KS]
for o in KILL: bpy.data.objects.remove(o)
R=random.Random(77)
for P_,lo,hi,k_ in((RV,36,60,700),):
    for i in range(k_):
        p=R.choice(P_)
        if p.length>1700: continue
        a_=R.uniform(0,6.28);d_=R.uniform(lo,hi);x,y=p.x+d_*math.cos(a_),p.y+d_*math.sin(a_)
        if min((x-q.x)**2+(y-q.y)**2 for q in RV[::4])>33**2: inst(R.choice(T+D),x,y,hz(x,y),R.uniform(.6,1.2))
for vx,vy,c_ in((-300,470,60),(330,520,55),(700,-90,45),(-250,-720,40),(-60,900,50)):   # villages
    for i in range(c_):
        x,y=vx+R.gauss(0,55),vy+R.gauss(0,38);w1,w2,h_=R.uniform(4,8),R.uniform(4,7),R.uniform(2.8,5.5);z_=hz(x,y)
        if min((x-q.x)**2+(y-q.y)**2 for q in R2[::4])<14**2: continue
        a_=R.choice((.3,.42,.5))+R.choice((0,1.57));cs,sn=math.cos(a_),math.sin(a_);c4=[(-w1,-w2),(w1,-w2),(w1,w2),(-w1,w2)];rp_=lambda q:(x+(q[0]*cs-q[1]*sn)*.6,y+(q[0]*sn+q[1]*cs)*.6)
        bx=[rp_(q) for q in c4];prism(R.choice(('white','umb','stone')),bx,z_-1,z_+h_);prism(R.choice(('roof','roof','pave')),[rp_((q[0]*1.1,q[1]*1.1)) for q in c4],z_+h_,z_+h_+.3)
        if i%2: inst(R.choice(T),x+R.uniform(-9,9),y+R.uniform(-9,9),z_,R.uniform(.7,1.2))
# ================= the furnished floor, modelled on floor 7 and moved to whichever floor is opened
L3=dict(walls=[(6.5,6.65,0,4.4),(6.5,6.65,6,10),(9.8,9.95,0,4.6),(13,13.15,0,4.6),(7.6,9.8,4.5,4.65),(10.9,13,4.5,4.65),(14.1,16,4.5,4.65),(6.5,12.6,6,6.15),(9.5,9.65,6.1,10),(12.5,12.65,6,10)],beds=[(6.65,9.8,1.7,'1'),(9.95,13,1.7,'1'),(13.15,15.9,1.4,'2')],baths=[(6.65,9.5),(9.65,12.5)])
L2=dict(walls=[(6.8,6.95,0,4.4),(6.8,6.95,6,10),(11.3,11.45,0,4.6),(8,11.3,4.5,4.65),(12.5,16,4.5,4.65),(6.8,12.6,6,6.15),(9.7,9.85,6.1,10),(12.5,12.65,6,10)],beds=[(6.95,11.3,1.7,'1'),(11.45,15.9,1.7,'1')],baths=[(6.95,9.7),(9.85,12.5)])
Zf=Z+6*FH+1.42;HW=2.62
LIB={}
for fn in('furn.blend','kit.blend'):
    with bpy.data.libraries.load(os.path.join(HERE,fn),link=False) as (a_,b_): b_.meshes=list(a_.meshes)
    for x in b_.meshes: LIB[x.name.split('.')[0]]=x
if os.path.exists(os.path.join(HERE,'car.blend')):
    with bpy.data.libraries.load(os.path.join(HERE,'car.blend'),link=False) as (a_,b_): b_.meshes=list(a_.meshes)
    for x in b_.meshes: LIB[x.name.split('.')[0]]=x
def tint(mesh_,word,c,rough=None):
    for m_ in mesh_.materials:
        if m_ and word in m_.name and m_.use_nodes:
            for p in m_.node_tree.nodes:
                if p.type=='BSDF_PRINCIPLED':
                    i=p.inputs['Base Color']
                    for k in list(i.links): m_.node_tree.links.remove(k)
                    i.default_value=(*c,1)
                    if rough is not None: p.inputs['Roughness'].default_value=rough
tint(LIB['armchair'],'fabric',(.50,.24,.115));tint(LIB['sofavelvet'],'fabric',(.10,.21,.285))
def fig(seed):
    """A tall indoor fig: a few stems and big, curved, veined leaves."""
    q=random.Random(seed);v,f,mi=[],[],[]
    for s_ in range(3):
        a=q.random()*6.28;b=Vector((.05*math.cos(a),.05*math.sin(a),.3));H_=q.uniform(1.15,1.6);t=b+Vector((q.gauss(0,.10),q.gauss(0,.10),H_-.3));n0=len(f);cyl(v,f,b,t,.013,.007,7);mi+=[0]*(len(f)-n0)
        for i in range(17):
            k=.25+.75*i/16;p=b.lerp(t,k);a=i*2.4+s_;L_=q.uniform(.24,.36)*(1.1-.25*k);el=q.uniform(.15,.95)*k+.05;d=Vector((math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el)));sd=d.cross(Vector((0,0,1))).normalized();n0=len(f);b0=len(v);p=p+d*.05
            for j in range(9):
                u=j/8;w=L_*.36*math.sin(math.pi*min(1,.06+u**.8*.94))**.75;c=p+d*L_*u-Vector((0,0,1))*L_*.42*u*u
                for x_,lift in((-1,.10),(-.5,.035),(0,0),(.5,.035),(1,.10)): v.append(tuple(c+sd*x_*w+Vector((0,0,lift*w*1.6+.006*math.sin(u*26)*abs(x_)))))
            f+=[(b0+j*5+i_,b0+j*5+i_+1,b0+j*5+i_+6,b0+j*5+i_+5) for j in range(8) for i_ in range(4)];mi+=[1]*(len(f)-n0)
    me=mesh('fig%d'%seed,v,f,['bark','fig'],mi);me.shade_smooth();return me
FIG=[fig(1),fig(2),fig(3)]
CM={}
def lib(name,m=None):
    if m is None: return LIB[name]
    if(name,m) not in CM: x=LIB[name].copy();x.materials.clear();x.materials.append(M[m]);CM[name,m]=x
    return CM[name,m]
HL=[]
Q=random.Random(5)
def face(u,v,tu,tv): return math.atan2(tu-u,-(tv-v))
def home(corner,Ly,kind):
    fx=1 if corner in(1,4) else -1;fy=1 if corner in(1,2) else -1;ox=X0 if fx>0 else X1;oy=Y0 if fy>0 else Y1
    P=lambda u,v:(ox+fx*u,oy+fy*v);W0=Ly['walls'][0][1];wx=Ly['walls'][0][0]
    BASE=Matrix.Translation((ox,oy,Zf))@Matrix.Diagonal((fx,fy,1,1))
    def quad(m,vs,fs): put(m,[(*P(x,y),Zf+z) for x,y,z in vs],[q[::-1] for q in fs] if fx*fy<0 else fs)
    class F:
        """A small workspace: x across, y back, so furniture can be built once and turned."""
        def __init__(s,u,v,r=0): s.u,s.v,s.c,s.s,s.r=u,v,math.cos(r),math.sin(r),r
        def at(s,x,y): return(s.u+x*s.c-y*s.s,s.v+x*s.s+y*s.c)
        def box(s,m,x0,x1,y0,y1,z0,z1): quad(m,[(*s.at(x,y),z) for z in(z0,z1) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
        def lathe(s,m,x,y,prof,n=28):
            vs,fs=[],[]
            for r_,z in prof: vs+=[(*s.at(x+r_*math.cos(6.2832*i/n),y+r_*math.sin(6.2832*i/n)),z) for i in range(n)]
            k=len(prof);fs=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(k-1) for i in range(n)];fs+=[tuple(range(n))[::-1],tuple(range((k-1)*n,k*n))];quad(m,vs,fs)
        def disc(s,m,x,y,r_,z0,z1,n=28): s.lathe(m,x,y,[(r_,z0),(r_,z1)],n)
        def rod(s,m,a,b,r_=.01,n=8):
            v,f=[],[];cyl(v,f,(*s.at(a[0],a[1]),a[2]),(*s.at(b[0],b[1]),b[2]),r_,r_,n);quad(m,v,f)
        def leg(s,m,x,y,z1,sx=0,sy=0,r0=.011,r1=.018):
            v,f=[],[];cyl(v,f,(*s.at(x+sx,y+sy),0),(*s.at(x,y),z1),r0,r1,10);quad(m,v,f)
        def thing(s,name,x,y,z=0,r=0,m=None,k=1,mesh_=None):
            o=bpy.data.objects.new(name,mesh_ or lib(name,m));u,v=s.at(x,y);o.matrix_world=BASE@Matrix.Translation((u,v,z))@Matrix.Rotation(s.r+r,4,'Z')@(Matrix.Diagonal((*k,1)) if isinstance(k,tuple) else Matrix.Scale(k,4));link(o);return o
        def tilt(s,name,x,y,z,rx,rz,m,k=1):
            o=bpy.data.objects.new(name,lib(name,m));u,v=s.at(x,y);o.matrix_world=BASE@Matrix.Translation((u,v,z))@Matrix.Rotation(s.r+rz,4,'Z')@Matrix.Rotation(rx,4,'X')@(Matrix.Diagonal((*k,1)) if isinstance(k,tuple) else Matrix.Scale(k,4));link(o);return o
    O=F(0,0)
    b=O.box;disc=O.disc
    def light(u,v,z,e,rad=.12):
        sp=z>2;d_=bpy.data.lights.new('h','SPOT' if sp else 'POINT');d_.color=(1,.76,.52)
        if sp: d_.spot_size=2.5;d_.spot_blend=1;e*=1.6
        d_.shadow_soft_size=rad;o=bpy.data.objects.new('h',d_);o.visible_camera=False;o.visible_glossy=False;o.location=(*P(u,v),Zf+z);link(o);HL.append((d_,e))
    def art(m,u0,u1,v,z0,z1,axis):       # a framed canvas on a wall
        d=.035
        if axis=='v+': co=[(u0,v,z0),(u1,v,z0),(u1,v,z1),(u0,v,z1)]
        else: co=[(v,u0,z0),(v,u1,z0),(v,u1,z1),(v,u0,z1)]
        me=mesh('art',[(*P(x,y),Zf+z) for x,y,z in co],[(0,1,2,3)],[m]);uv=me.uv_layers.new(name='UVMap')
        for i,c in enumerate(((0,0),(1,0),(1,1),(0,1))): uv.data[i].uv=c
        link(bpy.data.objects.new('art',me))
    # --- shell of the home
    b('oak',0,16,0,10,-.03,.012);b('metal',-.06,16.03,-.07,0,-.02,.03);b('metal',-.07,0,-.06,10,-.02,.03)
    W_=[('plaster',)+w for w in Ly['walls']]+[('plaster',13,16,9.9,10-.001*corner),('plaster',0,12.99,9.9,10-.001*corner),('plaster',15.9,16-.001*corner,0,7)]
    for i,(m,u0,u1,v0,v1) in enumerate(W_): b(m,u0,u1,v0,v1,0,HW-.0006*i);b('cap',u0-.004,u1+.004,v0-.004,v1+.004,HW-.0006*i+.0005,HW+.012+.0007*i)
    b('core',13,15.99,7,9.89,0,HW);b('cap',12.99,16,6.99,9.9,HW+.001,HW+.02);b('chrome',14.0,14.69,6.975,7.0,0,2.15);b('chrome',14.71,15.4,6.975,7.0,0,2.15);b('metal',13.9,13.97,6.96,7.0,0,2.22);b('metal',15.43,15.5,6.96,7.0,0,2.22);b('metal',13.9,15.5,6.96,7.0,2.16,2.22)
    for u0,u1,v0,v1 in Ly['walls']: b('cabinet',u0-.012,u1+.012,v0-.012,v1+.012,.012,.085)
    # doors: frames in the openings, a leaf standing open, closed ones to the bathrooms
    dr=[(a,a+.95,4.5,4.65) for a,*_ in Ly['beds']]
    for i,(a,c,v0,v1) in enumerate(dr):
        b('walnut',a,a+.05,v0-.02,v1+.02,0,2.16);b('walnut',c-.05,c,v0-.02,v1+.02,0,2.16);b('walnut',a+.04,c-.04,v0-.018,v1+.018,2.1,2.158);b('plaster',a,c,v0,v1,2.16,HW-.02)
        d=F(a+.07,4.5,-1.45);d.box('cabinet',0,.84,-.02,.02,.02,2.09);d.rod('brass',(.76,-.05,1.0),(.66,-.05,1.0),.009);d.rod('brass',(.76,.05,1.0),(.66,.05,1.0),.009)
    for a,c in Ly['baths']:
        q=(a+c)/2-.3 if a<9 else a+.35
        for s_,vv in((-1,5.985),(1,6.165)): b('walnut',q-.05,q+.9,vv-.012,vv+.012,.012,2.16);b('cabinet',q,q+.85,vv-.012+.012*s_,vv+.012+.012*s_,.02,2.1);O.rod('brass',(q+.78,vv+.055*s_,1),(q+.68,vv+.055*s_,1),.009)
    # --- living room
    rg='rug' if kind==3 else 'rug2';b(rg+'@.8',1.55,wx-.75,.62,4.25,.012,.03)
    fab='linen' if kind==3 else 'mist'
    sw=3.0;S_=F(wx-.60,2.30,-math.pi/2)
    S_.box(fab+'@4',-sw/2,sw/2,-.42,.50,.10,.33);S_.box(fab+'@5',-sw/2,sw/2,.26,.52,.10,.66)
    for s_ in(-1,1): S_.box(fab+'@5',*sorted((s_*sw/2,s_*(sw/2-.19))),-.44,.50,.10,.56)
    cw=(sw-.38)/3
    for i in range(3):
        x=-sw/2+.19+cw*(i+.5);S_.thing('seat',x,-.10,.425,0,fab,(cw/.880,.95,1.0));S_.tilt('back',x,.20,.70,1.30,Q.uniform(-.03,.03),fab,(cw/.90,.95,.86))
    S_.box(fab+'@4',-sw/2,-sw/2+1.0,-1.28,-.40,.10,.33);S_.thing('seat',-sw/2+.51,-.88,.425,1.5708,fab,(1.05,1.15,1.0))
    for x in(-sw/2+.1,sw/2-.1):
        for y in(-.34,.42): S_.disc('walnut',x,y,.022,0,.11,10)
    S_.disc('walnut',-sw/2+.1,-1.2,.022,0,.11,10);S_.disc('walnut',-sw/2+.9,-1.2,.022,0,.11,10)
    cs=('steel','sand','clayc','duvet') if kind==3 else('sand','steel','duvet','clayc')
    for x,m,rz,nm in((-1.12,cs[0],.25,'cushion'),(-.72,cs[1],-.2,'cushion2'),(1.08,cs[2],-.3,'cushion'),(.72,cs[3],.15,'cushion2')): S_.tilt(nm,x,.06,.655 if nm=='cushion' else .60,1.12,rz,m,.92)
    S_.thing('throwarm',sw/2-.10,-.02,-.055,math.pi,cs[0] if kind==2 else 'sand',(1,1.0,1))
    cu,cv=wx-2.45,2.25
    C_=F(cu,cv);C_.lathe('walnut',0,0,[(.10,0),(.12,.02),(.10,.05),(.09,.29),(.14,.315)]);C_.lathe('walnut',0,0,[(.50,.315),(.53,.325),(.53,.345),(.51,.352)],48)
    C_.lathe('black',-.52,.62,[(.16,0),(.16,.012),(.014,.02),(.014,.40),(.05,.405)]);C_.lathe('marble',-.52,.62,[(.27,.405),(.285,.41),(.285,.425),(.27,.43)],40)
    for i,(m,w_,h_,r_) in enumerate((('bk1',.30,.035,.2),('bk0',.27,.028,.32),('bk2',.22,.022,.1))): z_=.352+sum((.035,.028,.022)[:i]);k=F(*C_.at(.16,-.12),r_);k.box(m+'@.2',-w_/2,w_/2,-.11,.11,z_,z_+h_);k.box('duvet@.1',-w_/2+.004,w_/2+.003,-.106,.106,z_+.004,z_+h_-.004)
    C_.thing('olives',-.18,.18,.352,0,None,.62);C_.thing('flowers',-.55,.66,.43,0,None,1.15);C_.lathe('porcelain',.24,.24,[(.028,.352),(.038,.36),(.04,.43),(.037,.43),(.034,.365),(.001,.362)],20)
    if kind==3:
        for(u,v,nm) in((1.95,3.55,'lounge'),(1.75,1.35,'armchair')):
            r_=face(u,v,cu+.2,cv)
            if nm=='armchair': F(u,v,r_).thing('armchair',0,0,.028,math.pi*0)
            else:
                c=F(u,v,r_);c.thing('lounge',0,0,0,0,'mist')
                for x,y in((-.27,-.24),(.27,-.24),(.25,.20),(-.25,.20)): c.leg('walnut',x,y,.36,(.05 if x>0 else -.05),(.05 if y>0 else -.05))
        F(2.75,4.02).lathe('leather',0,0,[(.20,.03),(.27,.06),(.30,.16),(.29,.26),(.24,.33),(.12,.355),(.02,.35),(.001,.345)],40)
    else:
        F(1.72,2.35,math.pi/2).thing('sofavelvet',0,0,.028,0);F(2.9,4.0).lathe('leather',0,0,[(.20,.03),(.27,.06),(.30,.16),(.29,.26),(.24,.33),(.12,.355),(.02,.35),(.001,.345)],40)
    # floor lamp with a long arm, big fig tree, art, media sideboard
    lu,lv=wx-.33,.42;O.lathe('brass',lu,lv,[(.15,0),(.15,.018),(.012,.024),(.012,1.62),(.02,1.64)]);O.rod('brass',(lu,lv,1.63),(lu-.42,lv+.30,1.70),.008);O.lathe('shade',lu-.42,lv+.30,[(.10,1.70),(.19,1.48)],36);light(lu-.42,lv+.3,1.55,16,.1)
    def pot2(u,v,r_,h_,m): O.lathe(m,u,v,[(r_*.72,0),(r_*.94,h_*.45),(r_,h_),(r_*.9,h_),(r_*.86,h_*.86),(.001,h_*.86)],36);O.disc('soil',u,v,r_*.86,h_*.80,h_*.865,24)
    pot2(.62,.66,.22,.42,'porcelain');O.thing('fig',.62,.66,.08,.4,None,1.12,FIG[0]);O.thing('plantpot',wx-.30,4.05 if kind==3 else 4.1,0,1.2,None,.80)
    art('art',1.35,3.35,wx-.03,1.22,2.12,'u');b('walnut@.3',wx-.028,wx-.001,1.32,3.38,1.19,2.15)
    q0,q1=6.3,8.85;b('walnut@.4',wx-.47,wx-.02,q0,q1,.16,.62)
    for i in range(4): a=q0+.02+i*(q1-q0-.04)/4;b('walnut@.2',wx-.488,wx-.47,a+.003,a+(q1-q0-.04)/4-.003,.175,.605)
    for v in(q0+.12,q1-.12):
        for u in(wx-.42,wx-.07): disc('black',u,v,.014,0,.16,10)
    v=q0+.22
    for i in range(11): w_=Q.uniform(.02,.045);h_=Q.uniform(.19,.27);b('bk%d@.15'%Q.randrange(5),wx-.33,wx-.13,v,v+w_,.62,.62+h_);v+=w_+.002
    O.lathe('porcelain',wx-.24,8.45,[(.05,.62),(.11,.70),(.12,.80),(.05,.93),(.045,1.0),(.055,1.02),(.04,1.0),(.03,.9)],32);O.lathe('clay',wx-.26,8.16,[(.04,.62),(.075,.68),(.07,.76),(.03,.82),(.035,.84),(.02,.82)],28)
    art('art2',7.15,8.0,wx-.03,1.05,2.1,'u');b('walnut@.3',wx-.027,wx-.001,7.12,8.03,1.02,2.13)
    # --- dining
    D_=F(2.65,5.95);b(('rug2' if kind==3 else 'rug')+'@.8',1.15,4.15,4.85,7.05,.012,.026)
    D_.box('walnut@.8',-1.12,1.12,-.50,.50,.715,.75)
    for x in(-.82,.82): D_.box('walnut@.6',x-.03,x+.03,-.36,.36,0,.715)
    D_.box('walnut@.4',-.80,.80,-.03,.03,.60,.70)
    dc='steel' if kind==3 else 'sand'
    for x in(-.74,0,.74):
        for y in(-1,1):
            c=F(*D_.at(x+Q.uniform(-.03,.03),y*(.62+Q.uniform(0,.08))),(0 if y>0 else math.pi)+Q.uniform(-.08,.08));c.thing('dining',0,0,0,0,dc)
            for a_,e_ in((-.17,-.15),(.17,-.15),(.16,.16),(-.16,.16)): c.leg('walnut',a_,e_,.445,.045*(1 if a_>0 else -1),.045*(1 if e_>0 else -1),.009,.016)
            D_.lathe('porcelain',x,y*.30,[(.07,.75),(.13,.766),(.135,.77),(.128,.768),(.07,.756),(.001,.756)],32);D_.lathe('glassw',x+.19,y*.20,[(.026,.75),(.031,.84),(.030,.84),(.025,.755),(.001,.754)],18);D_.box('duvet@.1',x-.20,x-.15,y*.30-.09,y*.30+.09,.75,.754)
    D_.lathe('clay',0,0,[(.06,.75),(.10,.79),(.085,.88),(.045,.94),(.05,.96),(.035,.94)],30)
    o=D_.thing('fig',0,0,.62,0,None,.42,FIG[2])
    D_.lathe('porcelain',-.42,.02,[(.05,.75),(.15,.80),(.155,.805),(.14,.80),(.05,.757),(.001,.757)],32)
    for i,(x,y) in enumerate(((-.45,.0),(-.38,.05),(-.40,-.05),(-.41,.01))): D_.lathe('orange' if i%2 else 'lemon',x,y,[(.012,.765+.05*(i==3)),(.036,.785+.05*(i==3)),(.036,.81+.05*(i==3)),(.012,.832+.05*(i==3))],16)
    # --- kitchen along the inner wall, with an island
    K1=4.92;b('cabinet@.3',.36,K1,9.30,9.89,.10,.86);b('black',.40,K1-.04,9.36,9.8,0,.10);n_=8;dw=(K1-.36)/n_
    for i in range(n_):
        a=.36+i*dw
        if i in(2,5):
            for z0,z1 in((.105,.36),(.365,.62),(.625,.853)): b('cabinet@.2',a+.002,a+dw-.002,9.278,9.299,z0,z1);O.rod('brass',(a+dw/2-.09,9.255,z1-.05),(a+dw/2+.09,9.255,z1-.05),.006)
        else: b('cabinet@.2',a+.002,a+dw-.002,9.278,9.299,.105,.853);x=a+(dw-.06 if i%2 else .06);O.rod('brass',(x,9.255,.55),(x,9.255,.78),.006)
    b('marble@.2',.34,K1+.01,9.25,9.89,.861,.90);b('tilew',.35,K1,9.878,9.898,.90,1.52)
    b('cabinet@.3',.36,3.94,9.56,9.89,1.52,2.32)
    for i in range(6): a=.36+i*(3.94-.36)/6;b('cabinet@.2',a+.002,a+(3.94-.36)/6-.002,9.54,9.559,1.525,2.315)
    b('strip',.45,3.85,9.62,9.64,1.512,1.518);light(1.3,9.55,1.42,4,.05);light(3.1,9.55,1.42,4,.05)
    b('chrome@.3',4.0,K1,9.50,9.89,1.60,1.68);b('chrome@.2',4.3,4.62,9.66,9.89,1.68,2.60)
    b('black@.2',4.12,4.78,9.36,9.80,.901,.908);b('chrome@.2',1.20,1.86,9.40,9.80,.893,.9035);b('black',1.23,1.83,9.43,9.77,.9036,.904)
    O.rod('chrome',(1.53,9.83,.90),(1.53,9.83,1.20),.013);
    for i in range(8): a0,a1=math.pi*i/8,math.pi*(i+1)/8;O.rod('chrome',(1.53,9.75+.08*math.cos(a0),1.20+.08*math.sin(a0)),(1.53,9.75+.08*math.cos(a1),1.20+.08*math.sin(a1)),.012)
    b('chrome@.4',K1+.03,K1+.72,9.24,9.89,.02,2.32);b('black',K1+.375,K1+.38,9.236,9.24,.04,2.3);O.rod('black',(K1+.34,9.20,.9),(K1+.34,9.20,1.6),.009);O.rod('black',(K1+.415,9.20,.9),(K1+.415,9.20,1.6),.009);b('cabinet@.3',K1+.75,min(wx-.02,K1+1.4),9.26,9.89,.02,2.32);b('black@.2',K1+.79,min(wx-.05,K1+1.36),9.245,9.26,1.0,1.56)
    b('walnut@.4',1.45,4.2,7.95,8.62,.08,.87);b('black',1.52,4.13,8.0,8.55,0,.08)
    for i in range(26): b('walnut@.15',1.462+i*.1053,1.462+i*.1053+.085,7.93,7.95,.09,.865)
    b('marble@.3',1.38,4.27,7.62,8.68,.871,.912)
    for u in(1.95,2.83,3.71):
        c=F(u,7.50,math.pi+Q.uniform(-.15,.15));c.thing('stool',0,0,0,0,'leather')
        for a_,e_ in((-.13,-.12),(.13,-.12),(.13,.13),(-.13,.13)): c.leg('black',a_,e_,.655,.06*(1 if a_>0 else -1),.06*(1 if e_>0 else -1),.009,.011)
        for a_,e_ in(((-.17,-.16),(.17,-.16)),((.17,-.16),(.17,.17)),((.17,.17),(-.17,.17)),((-.17,.17),(-.17,-.16))): c.rod('black',(*a_,.24),(*e_,.24),.007)
    O.lathe('walnut',3.45,8.20,[(.06,.912),(.17,.95),(.18,.985),(.165,.985),(.05,.925),(.001,.925)],36)
    for i,(x,y) in enumerate(((3.40,8.18),(3.49,8.24),(3.47,8.15),(3.44,8.21))): O.lathe('lemon' if i%2 else 'orange',x,y,[(.012,.93+.045*(i==3)),(.038,.95+.045*(i==3)),(.038,.975+.045*(i==3)),(.012,.998+.045*(i==3))],16)
    O.thing('flowers',2.0,8.25,.912,.5,None,1.5);b('walnut@.3',2.45,2.88,8.05,8.33,.912,.935);b('bk2@.2',.62,.66,9.6,9.8,.90,1.12);b('bk1@.2',.665,.70,9.6,9.8,.90,1.16)
    O.lathe('porcelain',2.35,9.62,[(.05,.90),(.06,.92),(.06,1.06),(.05,1.08),(.02,1.09)],24);O.lathe('clay',2.52,9.62,[(.04,.90),(.05,.92),(.05,1.0),(.04,1.02),(.015,1.03)],24);b('chrome@.4',3.1,3.42,9.60,9.82,.90,1.10)
    # --- bedrooms
    for i,(a,c,bw,bn) in enumerate(Ly['beds']):
        mid=(a+c)/2+(.12 if c-a<4 else .0);T_=F(mid,2.92)
        b(('rug2' if i%2 else 'rug')+'@.8',mid-bw/2-.42,mid+bw/2+.42,1.25,3.05,.012,.028)
        T_.box('walnut@.6',-bw/2-.03,bw/2+.03,-1.03,1.04,.09,.24);T_.box('duvet@6',-bw/2+.01,bw/2-.01,-1.0,1.02,.24,.51)
        fabh=('mist','sand','linen')[i%3];n_=max(6,round((bw+.5)/.18));w_=(bw+.5)/n_
        for k in range(n_): T_.box(fabh+'@4',-bw/2-.25+k*w_,-bw/2-.25+(k+1)*w_-.004,1.06,1.16,.10,1.18)
        T_.thing('duvet'+bn,0,0,.0,0,'duvet');T_.thing('throw'+bn,0,0,.0,0,('steel','clayc','mist')[i%3])
        for s_ in(-1,1):
            T_.tilt('pillow',s_*bw*.245,.80,.66,.42,s_*.05,'duvet',(1,1,.95));T_.tilt('pillow',s_*bw*.245,.62,.70,.62,-s_*.06,'linen',(.95,.92,.9))
        T_.tilt('cushion',.02,.44,.72,.75,.1,('steel','clayc','mist')[i%3],.9)
        for s_ in(-1,1):
            x=s_*(bw/2+.33)
            if a+.02<mid+x-.2 and mid+x+.2<c-.02:
                T_.box('walnut@.4',x-.21,x+.21,.68,1.06,.18,.46);T_.box('walnut@.2',x-.20,x+.20,.665,.68,.19,.45);T_.disc('black',x-.17,.72,.01,0,.18,8);T_.disc('black',x+.17,.72,.01,0,.18,8);T_.disc('black',x-.17,1.0,.01,0,.18,8);T_.disc('black',x+.17,1.0,.01,0,.18,8)
                T_.lathe('porcelain',x,.90,[(.05,.46),(.075,.50),(.07,.58),(.02,.63)],28);T_.lathe('shade',x,.90,[(.15,.62),(.11,.82)],32);q=T_.at(x,.88);light(q[0],q[1],.72,7,.08)
                if s_<0: T_.box('bk0@.15',x-.14,x+.02,.72,.84,.46,.485);T_.box('bk1@.15',x-.13,x+.03,.73,.83,.485,.505)
        # wardrobe on one side wall, dresser or desk near the window
        if c-a>4:
            b('cabinet@.3',c-.60,c-.002,1.95,3.75,.02,2.34);e_=.60
            for k in range(3): b('cabinet@.2',c-.62,c-.601,1.952+k*e_,1.952+(k+1)*e_-.004,.03,2.33);O.rod('brass',(c-.642,1.95+(k+.88)*e_,.9),(c-.642,1.95+(k+.88)*e_,1.35),.006)
        else:
            b('walnut@.4',c-.44,c-.02,.95,2.25,.14,.74);b('black',c-.40,c-.06,1.02,2.18,0,.14)
            for k in range(3):
                for h in range(2): b('walnut@.2',c-.458,c-.44,.955+k*.433,.955+(k+1)*.433-.005,.15+h*.295,.15+(h+1)*.295-.006)
            O.lathe('porcelain',c-.22,1.15,[(.04,.74),(.09,.80),(.10,.88),(.05,.99),(.045,1.04),(.03,1.0)],28);b('bk%d@.15'%(i+1),c-.36,c-.12,1.75,2.05,.74,.775);b('bk%d@.15'%((i+3)%5),c-.35,c-.13,1.77,2.03,.775,.80)
            vs=[(c-.03,1.6+.36*math.cos(6.2832*k/48),1.45+.36*math.sin(6.2832*k/48)) for k in range(48)];quad('mirror',vs,[tuple(range(48))]);[O.rod('brass',vs[k],vs[(k+1)%48],.010) for k in range(48)]
        b('walnut@.3',a+.02,a+.52,.62,1.72,.72,.75);b('black@.1',a+.04,a+.08,.64,.68,0,.72);b('black@.1',a+.46,a+.50,.64,.68,0,.72);b('black@.1',a+.04,a+.08,1.66,1.70,0,.72);b('black@.1',a+.46,a+.50,1.66,1.70,0,.72)
        k=F(a+.80,1.18,face(a+.80,1.18,a,1.18));k.thing('dining',0,0,0,0,'leather')
        for x,y in((-.17,-.15),(.17,-.15),(.16,.16),(-.16,.16)): k.leg('black',x,y,.445,.04*(1 if x>0 else -1),.04*(1 if y>0 else -1),.008,.011)
        O.lathe('brass',a+.18,.82,[(.07,.75),(.07,.762),(.008,.768),(.008,1.12)],24);O.lathe('shade',a+.18,.82,[(.11,1.04),(.07,1.18)],30);light(a+.2,.84,1.08,4,.06);b('bk%d@.15'%(i+1),a+.12,a+.32,1.12,1.40,.75,.775);b('bk%d@.15'%(i+2),a+.13,a+.30,1.14,1.38,.775,.795)
        art('art2' if i!=1 else 'art',.75,1.6 if i!=1 else 1.75,a+.022,1.28,2.18 if i!=1 else 1.85,'u');b('walnut@.3',a+.001,a+.018,.72,1.63 if i!=1 else 1.78,1.25,2.21 if i!=1 else 1.88)
        pot2(c-.36,.42,.15,.30,('clay','porcelain','clay')[i%3]);O.thing('fig',c-.36,.42,.02,1.2*i,None,.80,FIG[(i+1)%3])
    # --- bathrooms
    for i,(a,c) in enumerate(Ly['baths']):
        b('tilef',a,c,6.15,9.9,-.0,.020);b('tileb',a,c,9.885,9.901,0,HW-.03);b('tileb',a-.001,a+.014,6.16,9.89,0,1.2);b('tileb',c-.014,c+.001,6.16,9.89,0,1.2)
        n=44;vs,fs=[],[]     # a bath with a rolled rim
        for hu,hv,z in((.62,.27,.0),(.74,.33,.10),(.80,.375,.42),(.82,.395,.555),(.815,.39,.575),(.79,.365,.575),(.775,.35,.55),(.72,.30,.30),(.60,.22,.17),(.2,.08,.155)):
            for k in range(n): t=6.2832*k/n;ct,st=math.cos(t),math.sin(t);vs.append((a+1.0+hu*math.copysign(abs(ct)**.72,ct),9.28+hv*math.copysign(abs(st)**.8,st),z+.02))
        for j in range(9): fs+=[(j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k) for k in range(n)]
        fs.append(tuple(range(9*n,10*n)));quad('porcelain',vs,fs)
        O.rod('chrome',(a+1.98,9.28,.02),(a+1.98,9.28,.82),.012);O.rod('chrome',(a+1.98,9.28,.82),(a+1.75,9.28,.80),.012)
        b('walnut@.4',c-.52,c-.015,6.95,8.35,.36,.80);b('marble@.3',c-.55,c-.012,6.92,8.38,.801,.835)
        for k in range(2): b('walnut@.2',c-.538,c-.521,6.955+k*.70,7.645+k*.70,.37,.795)
        O.lathe('porcelain',c-.29,7.65,[(.08,.835),(.17,.88),(.20,.96),(.19,.962),(.155,.89),(.05,.85),(.001,.85)],40);O.rod('brass',(c-.06,7.65,.835),(c-.06,7.65,1.08),.012);O.rod('brass',(c-.06,7.65,1.08),(c-.22,7.65,1.06),.011)
        b('mirror',c-.03,c-.022,7.02,8.28,1.12,2.05);b('strip',c-.022,c-.016,7.0,7.015,1.12,2.05);b('strip',c-.022,c-.016,8.285,8.30,1.12,2.05);light(c-.35,7.65,1.75,26,.1)
        for k,(m,h) in enumerate((('porcelain',.14),('clay',.10),('glassw',.16))): O.lathe(m,c-.16-.07*(k%2),8.05+.09*k,[(.03,.835),(.036,.85),(.034,.835+h),(.015,.85+h)],20)
        W=F(a+.02,6.85,-math.pi/2)  # toilet, wall hung
        vs,fs=[],[]
        for hu,hv,z,y in((.10,.12,.16,.16),(.15,.20,.26,.24),(.185,.265,.36,.29),(.19,.275,.40,.295),(.185,.27,.42,.295),(.18,.265,.44,.295)):
            for k in range(28): t=6.2832*k/28;vs.append((*W.at(hu*math.cos(t),y+hv*math.sin(t)),z))
        for j in range(5): fs+=[(j*28+k,j*28+(k+1)%28,(j+1)*28+(k+1)%28,(j+1)*28+k) for k in range(28)]
        fs.append(tuple(range(5*28,6*28)));quad('porcelain',vs,fs);b('chrome@.1',a+.014,a+.022,6.74,6.96,1.02,1.16)
        O.rod('chrome',(a+.06,7.7,1.25),(a+.06,8.35,1.25),.011);quad('steel' if i else 'duvet',[(a+.06+x_+.004*math.sin(k_*1.3)*(1-z_/1.3),7.78+.49*k_/14,z_) for x_,zz in((-.020,(.72,.95,1.262)),(.020,(1.262,.85,.55))) for z_ in zz for k_ in range(15)],[(r_*15+k_,r_*15+k_+1,(r_+1)*15+k_+1,(r_+1)*15+k_) for r_ in range(5) for k_ in range(14)])
        O.lathe('walnut',a+.45,8.05,[(.15,.02),(.17,.04),(.17,.44),(.18,.46),(.18,.48)],36);light((a+c)/2,8.3,2.3,46,.12);light((a+c)/2,7.0,2.3,30,.12)
        O.thing('plantpot',c-.30,9.45,.02,i*2,None,.62)
    # --- hall
    b('walnut@.4',12.72,12.98,6.22,6.95,.0,.85) if kind==3 else None;art('art2',7.4+(.1 if kind==2 else 0),8.05,4.66,1.2,1.95,'v+') if kind==3 else None
    # --- window frames, sheers and curtains
    n=8
    for i in range(n+1): u=16*i/n if i<n else 15.94;b('metal@.2',u-.0,u+.05,-.055,.045,.03,HW+.05)
    for i in range(6): v=min(9.95,10*i/5);b('metal@.2',-.055,.045,v,v+.05,.03,HW+.05)
    b('metal@.2',-.05,16,-.05,.04,HW-.03,HW+.05);b('metal@.2',-.05,.04,-.05,10,HW-.03,HW+.05)
    quad('glassh',[(0,0,.03),(16,0,.03),(16,0,HW),(0,0,HW)],[(0,1,2,3)]);quad('glassh',[(0,0,.03),(0,10,.03),(0,10,HW),(0,0,HW)],[(0,1,2,3)])
    def drape(m,along,c0,c1,off,amp=.045,pitch=.13,seed=0):
        vs=[];n_=max(8,int((c1-c0)/.012));q=random.Random(seed);ph=[q.uniform(-.5,.5) for _ in range(60)];rows=(.018,.5,1.3,2.1,HW-.05)
        for r_,z in enumerate(rows):
            for i in range(n_+1):
                t=c0+(c1-c0)*i/n_;k=(t-c0)/pitch;j=int(k)%60;fl=1.18-.36*z/HW;w_=math.sin(6.2832*k+ph[j]*.9*(1-z/HW)+.15*math.sin(k*1.7))*amp*fl+.01*math.sin(k*2.3+z);vs.append((t+.012*math.cos(12.566*k)*fl,off+w_,z) if along=='u' else (off+w_,t+.012*math.cos(12.566*k)*fl,z))
        st=n_+1;quad(m,vs,[(r_*st+i,r_*st+i+1,(r_+1)*st+i+1,(r_+1)*st+i) for r_ in range(len(rows)-1) for i in range(n_)])
    rooms=[(a,c) for a,c,*_ in Ly['beds']]
    for i,(a,c) in enumerate(rooms): drape('curtain~','u',a+.03,a+.45,.15,seed=i);drape('curtain~','u',c-.42,c-.03,.15,seed=i+5);drape('sheer~','u',a+.40,a+.95,.09,.025,.10,seed=i+9)
    drape('curtain~','u',wx-.50,wx-.03,.15,seed=20);drape('sheer~','u',wx-1.05,wx-.45,.09,.025,.10,seed=21);drape('curtain~','v',8.55,9.2,.15,seed=22);drape('sheer~','v',7.6,8.6,.09,.025,.10,seed=23);drape('curtain~','v',4.45,4.85,.15,seed=24)
    # --- the balcony
    def outdoor(u,v,r_,m='mist'):
        c=F(u,v,r_);c.thing('outdoor',0,0,0,0,m)
        for x,y in((-.25,-.24),(.25,-.24),(.23,.20),(-.23,.20)): c.leg('walnut',x,y,.34,.05*(1 if x>0 else -1),.05*(1 if y>0 else -1))
    for u in(2.2,8.6): outdoor(u,-1.05,face(u,-1.05,u+.5,-3));outdoor(u+1.35,-1.05,face(u+1.35,-1.05,u+.6,-3));O.lathe('black',u+.68,-1.05,[(.14,0),(.14,.01),(.012,.018),(.012,.42)]);O.lathe('marble',u+.68,-1.05,[(.22,.42),(.23,.43),(.22,.44)],36);O.lathe('porcelain',u+.62,-1.02,[(.028,.44),(.038,.45),(.04,.52),(.036,.52),(.001,.455)],18)
    outdoor(-1.05,2.2,face(-1.05,2.2,-3,2.7));outdoor(-1.05,3.5,face(-1.05,3.5,-3,3.2))
    for i,(u,v,k) in enumerate(((-1.25,.35,1.0),(-1.3,5.9,.9),(5.5,-1.35,.9),(12.7,-1.3,1.0),(-1.25,8.6,.8),(14.6,-1.35,.8))): pot2(u,v,.26*k,.46*k,('clay','porcelain')[i%2]);(O.thing('sh',u,v,.38*k,i,None,.60*k,S[i%3]) if i%3 else O.thing('fg',u,v,.10*k,i,None,.95*k,FIG[i%3]))
    # --- what hangs from the ceiling goes up with it
    with into('ceil'):
        c0=HW-.02
        def down(u,v): O.lathe('chrome',u,v,[(.052,c0-.004),(.052,c0+.03)],20);O.disc('lamp',u,v,.040,c0-.006,c0-.002,20)
        for u in(1.0,3.0,5.2):
            for v in(1.2,3.3,7.0): down(u,v)
        for a,c in rooms:
            for u in(a+.8,c-.9): down(u,1.0);down(u,3.0)
        for a,c in Ly['baths']: down((a+c)/2-.6,7.2);down((a+c)/2+.5,8.8)
        for u in range(8,16,2): down(u,5.3)
        for u in(2.0,2.82,3.64):  # pendants over the island
            O.rod('black',(u,8.15,1.92),(u,8.15,c0),.003);O.lathe('brass',u,8.15,[(.018,1.98),(.022,1.90),(.10,1.80),(.13,1.72),(.125,1.72),(.09,1.79),(.02,1.88)],32);O.lathe('shade',u,8.15,[(.02,1.73),(.045,1.76),(.045,1.80),(.02,1.83)],18)
        O.rod('black',(2.05,5.95,1.72),(2.05,5.95,c0),.003);O.rod('black',(3.25,5.95,1.72),(3.25,5.95,c0),.003);b('brass@.4',1.75,3.55,5.92,5.98,1.68,1.72);b('shade',1.78,3.52,5.93,5.97,1.672,1.68)
        b('plaster',0,16,-.0,.55,c0+.015,c0+.02);b('strip',.35,wx-.2,.565,.58,c0+.015,c0+.028)
    for u,v,e_ in((1.6,2.3,20),(4.6,2.3,20),(2.65,5.9,16),(2.8,8.1,18),(9.2,5.3,10),(13,5.6,10)): light(u,v,2.25,e_,.15)
    for a,c in rooms: light((a+c)/2,2.2,2.3,14,.15)
GRP[0]='home'
M['tileb']=mat('tileb',build=tileb((.20,.30,.35),.22,.075,.12))
M['glassw']=M['rail'];M['strip']=mat('strip',emit=(1,.80,.58),estr=1)
e=2.0;prism('balc',rr(X0-1.98,X1+1.98,Y0-1.98,Y1+1.98,3.35),Zf-.012,Zf-.002);M['balc']=mat('balc',build=tileb((.50,.51,.505),.9,.9,.45))
for c_,l_,k_ in((1,L3,3),(2,L3,3),(3,L2,2),(4,L2,2)): home(c_,l_,k_)
GRP[0]='world'

# ---- cars: a proper model for the ones near the drive and tower
if 'carx' in LIB:
    paints=[(.62,.63,.63),(.03,.04,.05),(.10,.20,.28),(.30,.32,.33)];CX=[]
    for i,c in enumerate(paints):
        me=LIB['carx'].copy()
        for k,m_ in enumerate(list(me.materials)):
            if m_ and 'Paint' in m_.name: m2=m_.copy();me.materials[k]=m2
        tint(me,'Paint',c,.3);CX.append(me)
    n_=0
    for o in OBJ['world']:
        if o.data in CAR:
            n_+=1
            if n_%2: o.data=CX[(n_//2)%4];o.rotation_euler.z-=math.pi/2
# ---- turn the collected shapes into objects, one per group and material
for(gr,m),(v,f) in G.items():
    if not f: continue
    GRP[0]=gr;nm=m.split('@')[0].split('~')[0];me=mesh(gr+'_'+m,v,f,[nm]);o=bpy.data.objects.new(gr+'_'+m,me);link(o)
    if '@' in m: q=o.modifiers.new('b','BEVEL');q.width=float(m.split('@')[1])/100;q.segments=4 if q.width>.02 else 2;q.limit_method='ANGLE';q.angle_limit=.6;me.shade_smooth();q.harden_normals=False
    elif '~' in m or gr in('home','ceil'):
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=.6)
    elif gr!='world': 
        pass
for o in OBJ['world']:
    if o.name.split('_')[-1] in('glass','rail'): o.pass_index=2
EMP={}
for q in OBJ:
    if q=='world': continue
    e=bpy.data.objects.new('E_'+q,None);col.objects.link(e);EMP[q]=e
    for o in OBJ[q]: o.parent=e
def state(fl,lift):
    """Opens floor fl (0 = closed) and raises everything above it by lift metres."""
    k0=fl-1;dz=0 if not fl else((fl-7)*FH if fl>1 else -(Zf-Z-.02))
    for q in OBJ:
        if q=='world': continue
        t=q.rstrip('0123456789');k=int(q[len(t):]) if q!=t else 99
        up=fl and((t=='s' and k>=k0) or(t=='f' and k>k0) or(t=='r' and k>k0) or t=='top')
        hide=(t in('home','ceil') and not fl) or(t=='f' and fl and k==k0)
        EMP[q].location=(0,0,(dz+(lift if q=='ceil' else 0)) if q in('home','ceil') else(lift if up else 0))
        for o in OBJ[q]:
            if o.hide_render!=hide: o.hide_render=hide
            o.pass_index=(1 if(up or q=='ceil') else 0)+(2 if o.name.split('_')[-1] in('glass','glassh','rail','glassw') else 0)
# ---- sky light, sun, camera
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;n=t.nodes;L=t.links;sk=n.new('ShaderNodeTexSky');types=[e.identifier for e in sk.bl_rna.properties['sky_type'].enum_items]
sk.sky_type='MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else types[0];sk.sun_disc=False
for a_,v_ in(('air_density',1.2),('aerosol_density',1.4),('dust_density',1.4),('altitude',300)):
    if hasattr(sk,a_): setattr(sk,a_,v_)
bg=n['Background'];L.new(sk.outputs[0],bg.inputs[0]);tc=n.new('ShaderNodeTexCoord');se=n.new('ShaderNodeSeparateXYZ');L.new(tc.outputs['Generated'],se.inputs[0]);gr=n.new('ShaderNodeValToRGB');e=gr.color_ramp.elements;e[1].position=.42;x=e.new(.10);x=e.new(.22);L.new(se.outputs[2],gr.inputs[0]);b2=n.new('ShaderNodeBackground');L.new(gr.outputs[0],b2.inputs[0]);ad=n.new('ShaderNodeAddShader');L.new(bg.outputs[0],ad.inputs[0]);L.new(b2.outputs[0],ad.inputs[1]);L.new(ad.outputs[0],n['World Output'].inputs[0])
sd=bpy.data.lights.new('sun','SUN');sd.angle=math.radians(.6);so=bpy.data.objects.new('sun',sd);col.objects.link(so)
# minute: height and direction of the sun, its strength, sky, exposure, lamps, rooms, sun colour, outside lamps, soft fill (strength, 4 colours from horizon up), home lamps
WARMF=[(1,.70,.45),(.80,.72,.66),(.42,.55,.70),(.14,.28,.50)];DAYF=[(.75,.84,.92),(.55,.70,.86),(.30,.50,.78),(.12,.28,.60)];EVEF=[(1,.66,.34),(.85,.66,.46),(.40,.50,.62),(.14,.27,.46)];NGHT=[(.30,.25,.20),(.11,.15,.22),(.035,.06,.115),(.012,.022,.05)]
HR={410:(1.77,116.0,3.2,.30,.62,6,.28,(1,.62,.38),.25,.35,WARMF,.5),
440:(7.96,119.0,6.6,.36,.62,3,.10,(1,.79,.57),0,.10,WARMF,.25),
540:(26.9,132.5,4.9,.26,.10,2,.06,(1,.92,.82),0,.05,DAYF,.12),
630:(39.9,151.8,4.6,.24,.0,2,.05,(1,.95,.88),0,.04,DAYF,.10),
720:(45.3,179.0,4.5,.24,-.03,2,.05,(1,.96,.90),0,.04,DAYF,.10),
900:(27.9,226.5,4.9,.25,.08,2,.06,(1,.90,.77),0,.05,DAYF,.12),
1005:(8.14,240.9,6.4,.30,.38,6,.20,(1,.70,.42),0,.10,EVEF,.4),
1030:(2.99,243.4,4.6,.30,.60,9,.34,(1,.56,.30),.20,.25,EVEF,.7),
1055:(-2.27,245.7,0,.24,1.15,12,.62,(1,.5,.3),1.2,.5,EVEF,.85),
1095:(-10.9,248.9,0,.0,1.45,14,.80,(1,.5,.3),2.1,1.7,NGHT,1)}
def estr(name,v):
    for x in M[name].node_tree.nodes:
        if x.type=='BSDF_PRINCIPLED': x.inputs['Emission Strength'].default_value=v
INEV={410:1.6,440:1.95,540:2.05,630:2.05,720:2.05,900:1.85,1005:.62,1030:1.1,1055:1.25,1095:1.35}
TEMP={410:6000,440:6900,540:7000,630:7000,720:7000,900:6800,1005:6000,1030:5600,1055:5600,1095:5600}
NOW=[None]
def hour(m,ev=None,inside=False):
    a,z,se_,sk_,e_,la,ro,sc_,gl,fi,F_,hl=HR[m];sc.view_settings.exposure=(INEV[m] if inside else e_) if ev is None else ev;sc.view_settings.use_white_balance=True;sc.view_settings.white_balance_temperature=TEMP[m]+(1100 if inside and 420<m<1000 else 0);sc.view_settings.white_balance_tint=8
    if NOW[0]==(m,inside): return
    NOW[0]=(m,inside);sk.sun_elevation=math.radians(max(a,-6));sk.sun_rotation=math.radians(z);bg.inputs[1].default_value=sk_;b2.inputs[1].default_value=fi
    e=gr.color_ramp.elements
    for i in range(4): e[i].color=(*F_[i],1)
    sd.energy=se_;sd.color=sc_;so.hide_render=se_<=0;d=Vector((math.sin(math.radians(z))*math.cos(math.radians(a)),math.cos(math.radians(z))*math.cos(math.radians(a)),math.sin(math.radians(a))));so.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    estr('lamp',la*(2.2 if inside else 1));estr('glowroom',ro);estr('shade',.4+5.5*hl);estr('strip',.6+7*hl);estr('water',.26*min(gl,1))
    for l_,x in LIGHTS: l_.energy=x*gl
    for l_,x in HL: l_.energy=x*(max(hl,.45) if inside else hl if hl>.2 else 0)
cam=bpy.data.cameras.new('c');cam.clip_end=60000;cam.clip_start=.05;co=bpy.data.objects.new('c',cam);col.objects.link(co);sc.camera=co
sc.render.engine='CYCLES';cy=sc.cycles
if A.get('gpu'):
    pf=bpy.context.preferences.addons['cycles'].preferences
    for kind in('OPTIX','CUDA'):
        try:
            pf.compute_device_type=kind;pf.get_devices();got=[d for d in pf.devices if d.type==kind]
            if got:
                for d in pf.devices: d.use=d.type==kind
                print('GPU',kind,[d.name for d in got],flush=True);cy.device='GPU';break
        except Exception as e: print('no',kind,e,flush=True)
cy.use_adaptive_sampling=True;cy.use_denoising=True
try: cy.denoiser='OPENIMAGEDENOISE';cy.denoising_use_gpu=bool(A.get('gpu'))
except Exception: pass
cy.sample_clamp_indirect=4;cy.use_light_tree=True;cy.transparent_max_bounces=14;cy.caustics_reflective=False;cy.caustics_refractive=False
sc.render.film_transparent=True;sc.view_settings.view_transform='AgX'
for lk in('AgX - Medium High Contrast','Medium High Contrast'):
    try: sc.view_settings.look=lk;break
    except Exception: pass
sc.render.use_persistent_data=True;vl=sc.view_layers[0];vl.use_pass_z=True;vl.use_pass_object_index=True;st=sc.render.image_settings
print('BUILT',round(time.time()-T00,1),'s',sum(len(x.data.polygons) for x in col.objects if x.type=='MESH' and x.name.count('_')) ,flush=True)
base=os.path.dirname(os.path.abspath(A['jobs']))
def stopped():   # a file named STOP that says "stop" pauses the work after the current picture
    p=os.path.join(HERE,'STOP')
    return os.path.exists(p) and open(p).read().strip()=='stop'
for fr in json.load(open(A['jobs'])):
    out=fr['out'] if os.path.isabs(fr['out']) else os.path.join(base,fr['out'])
    if os.path.exists(out+'.png') or stopped(): continue
    os.makedirs(os.path.dirname(out),exist_ok=True);t0=time.time();ins=bool(fr.get('inside'));state(fr.get('fl',0),fr.get('lift',0));hour(fr['m'],fr.get('ev'),ins)
    co.location=fr['cam'];co.rotation_euler=(Vector(fr['at'])-Vector(fr['cam'])).to_track_quat('-Z','Y').to_euler();sc.render.resolution_x,sc.render.resolution_y=fr['w'],fr['h']
    if fr.get('pano'):
        cam.type='PANO';p_=cam if hasattr(cam,'panorama_type') else cam.cycles;p_.panorama_type='EQUIRECTANGULAR'
    else: cam.type='PERSP';cam.lens=fr['lens'];cam.shift_x=fr.get('shx',0);cam.shift_y=fr.get('shy',0)
    r_=sc.render;b_=fr.get('border');r_.use_border=bool(b_);r_.use_crop_to_border=False
    if b_: r_.border_min_x,r_.border_max_x,r_.border_min_y,r_.border_max_y=b_
    if fr.get('clearglass'):   # window glass reflects gently at every angle, also when seen from the room side
        for t_,f_ in [(M[k].node_tree,q) for k in('glassh','rail') for q in M[k].node_tree.nodes if q.type=='FRESNEL' and not q.inputs[0].is_linked]: g_=t_.nodes.new('ShaderNodeNewGeometry');k_=t_.nodes.new('ShaderNodeMath');k_.operation='MULTIPLY_ADD';k_.inputs[1].default_value=-.83333;k_.inputs[2].default_value=1.5;t_.links.new(g_.outputs['Backfacing'],k_.inputs[0]);t_.links.new(k_.outputs[0],f_.inputs[0])
    vl.pass_alpha_threshold=.5 if fr.get('pano') else 0;cy.samples=fr.get('spp',32);cy.adaptive_threshold=fr.get('noise',.03);cy.max_bounces=10 if ins else 7;cy.diffuse_bounces=6 if ins else 3;cy.glossy_bounces=4;bpy.ops.render.render();im=bpy.data.images['Render Result']
    if fr.get('depth'): st.media_type='MULTI_LAYER_IMAGE';st.file_format='OPEN_EXR_MULTILAYER';st.exr_codec='DWAA';st.color_depth='16';im.save_render(out+'.exr',scene=sc)
    st.media_type='IMAGE';st.file_format='PNG';st.color_mode='RGBA';st.color_depth='8';im.save_render(out+'.tmp.png',scene=sc);os.replace(out+'.tmp.png',out+'.png');print('FRAME',fr['out'],round(time.time()-t0,1),flush=True)
print('DONE',flush=True)
# ---- hand over: the finished files of this list in a few plain archives
import zipfile
nm=os.path.basename(A['jobs'])[:-10] if A['jobs'].endswith('-list.json') else None
if nm:
    od=os.path.join(base,'out');fs=[]
    for fr in json.load(open(A['jobs'])):
        p_=os.path.join(base,fr['out']);fs+=[p_+x for x in('.png','.exr') if os.path.exists(p_+x)]
    k=0;size=0;z_=None
    for p_ in fs:
        if z_ is None or size>300e6:
            if z_: z_.close()
            z_=zipfile.ZipFile(os.path.join(od,'%s-%d.zip'%(nm,k)),'w',zipfile.ZIP_STORED);k+=1;size=0
        z_.write(p_,os.path.relpath(p_,od));size+=os.path.getsize(p_)
    if z_: z_.close()
    open(os.path.join(od,nm+'.ready'),'w').write(str(k));print('PACKED',nm,k,flush=True)
