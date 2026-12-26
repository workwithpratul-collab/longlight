"""Second pass for the bedroom windows: only the window part of each picture, turned to face the window."""
import json,copy;from film import *;from plan import *
J=[]
for h in(701,703):
    for fr in panos(h):
        r=fr['out'].split('/')[-1]
        if r.startswith('balcony'): f=copy.deepcopy(fr);f.update(border=[0,1,.16,.54],clearglass=1,out=f"out/panow/{h}/{r}",of=fr['out']);J.append(f)
        if not r.startswith('bed'): continue
        im,z,_=load(LR+fr['out'].replace('out/','',1));H,W=im.shape[:2];d,_=dirs(fr,W,H);w=(im[...,3]<60);ax,ay=float(d[0][w].mean()),float(d[1][w].mean())
        n=(np.sign(ax),0) if abs(ax)>abs(ay) else (0,np.sign(ay));f=copy.deepcopy(fr);f['at']=[f['cam'][0]+float(n[0]),f['cam'][1]+float(n[1]),f['cam'][2]];f['border']=[.28,.72,.2,.8];f['clearglass']=1;f['out']=f"out/panow/{h}/{r}";f['of']=fr['out'];J.append(f);print(r,h,round(ax,2),round(ay,2),n,w.mean())
if __name__=='__main__':
    O='/mnt/user-data/outputs/gpu/v3/';json.dump(J,open(O+'0375-glass-list.json','w'));json.dump({"script":"home.py","args":["jobs=F:/longlight/render/0375-glass-list.json","gpu=1"]},open(O+'0375-glass.json','w'))
