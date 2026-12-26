"""Lays the re-rendered window parts over the room pictures (see glass.py)."""
from glass import J;from film import *;import OpenEXR,shutil
def roll(a,k): return np.roll(a,k,1)
for f in J:
    p=LR+f['out'].replace('out/','',1);q=LR+f['of'].replace('out/','',1)
    if not os.path.exists(p+'.png') or os.path.exists(q+'-old.png'): continue
    im,z,_=load(q);n,zn,_=load(p);H,W=im.shape[:2]
    a0=np.array(f['at'])-np.array(f['cam']);import plan
    of=[r for h in(701,703) for r in plan.panos(h) if r['out']==f['of']][0];a1=np.array(of['at'])-np.array(of['cam'])
    turn=np.arctan2(a0[0],a0[1])-np.arctan2(a1[0],a1[1]);k=int(round(turn/(2*np.pi)*W));x0,x1,y0,y1=f['border'];m=np.zeros((H,W),f32);e=26
    X0,X1=(-99,W+99) if x0==0 else (int(x0*W)+e*2,int(x1*W)-e*2);m[int((1-y1)*H)+e*2:int((1-y0)*H)-e*2,max(X0,0):min(X1,W)]=1
    m=cv2.GaussianBlur(m,(0,0),e/2.2,borderType=cv2.BORDER_REPLICATE)
    n,zn,m=[roll(v,k) for v in(n,zn,m)];b=n[...,3]<256
    out=im.astype(f32)*(1-m[...,None])+n.astype(f32)*m[...,None];zo=np.where(m>.5,zn,z)
    shutil.move(q+'.png',q+'-old.png');shutil.move(q+'.exr',q+'-old.exr');cv2.imwrite(q+'.png',np.clip(out+.5,0,255).astype(np.uint8));OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION},{'Depth.Z':zo.astype(np.float32)}).write(q+'.exr');print(q,'turned',k)
