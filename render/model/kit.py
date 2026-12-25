"""Turns the free furniture downloads into one file, each as a single mesh sitting on the floor at the origin."""
import bpy,os
from mathutils import Matrix,Vector
D='/tmp/assets/';bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
for name,f,skip in(('armchair','SheenChair',('label',)),('sofavelvet','GlamVelvetSofa',()),('plantpot','DiffuseTransmissionPlant',('fire','path','chase')),('flowers','GlassVaseFlowers',('Flowers2','GlassTransmission')),('olives','IridescentDishWithOlives',('Cover','Camera')),('carx','CarConcept',())):
    b=set(sc.objects)
    try: bpy.ops.import_scene.gltf(filepath=D+f+'.glb')
    except Exception as e: print('FAIL',f,str(e)[-200:]);continue
    n=[o for o in sc.objects if o not in b];bpy.context.view_layer.update();ms=[]
    for o in n:
        if o.type=='MESH' and not any(s in o.name for s in skip): ms.append(o)
    for o in ms:
        mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw;o.data=o.data.copy()
    bpy.context.view_layer.update()
    for o in ms: o.data.transform(o.matrix_world);o.matrix_world=Matrix.Identity(4)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0];bpy.ops.object.join();o=ms[0];me=o.data
    lo=[min(v.co[i] for v in me.vertices) for i in range(3)];hi=[max(v.co[i] for v in me.vertices) for i in range(3)]
    me.transform(Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2])));me.name=name;me.use_fake_user=True;print('KIT',name,[round(b-a,2) for a,b in zip(lo,hi)],len(me.polygons),[m.name for m in me.materials],flush=True)
    for x in n:
        try: bpy.data.objects.remove(x)
        except ReferenceError: pass
for i in bpy.data.images:
    if max(i.size)>1024: k=1024/max(i.size);i.scale(int(i.size[0]*k),int(i.size[1]*k))
    if i.size[0]:
        i.file_format='JPEG' if i.depth<32 else 'PNG'
        try: i.pack()
        except Exception as e: print(i.name,e)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('kit.blend'),compress=True);print(os.path.getsize('kit.blend'))
