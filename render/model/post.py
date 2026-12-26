"""Finishing: puts the sky and distance haze behind the render, then grades it. Shared by every picture and film."""
import cv2,numpy as np,math,OpenEXR,json,os
f32=np.float32;LR=os.environ.get('LROOT','/tmp/L')+'/'
# minute: sky colours from the horizon up (0, 6, 20, 50 degrees), as screen colours R,G,B; haze distance in metres; glow towards the sun
SKY={410:([(247,205,170),(222,208,204),(150,182,208),(84,128,170)],5200,(255,196,120),.75),
440:([(243,222,200),(214,221,224),(143,184,217),(84,138,188)],6200,(255,214,150),.35),
540:([(228,234,235),(196,217,232),(136,182,219),(76,134,190)],8000,(255,240,214),.25),
630:([(224,233,238),(186,212,232),(122,173,216),(66,126,187)],9000,(255,246,230),.18),
720:([(224,233,238),(184,211,232),(118,170,215),(62,122,185)],9000,(255,246,230),.18),
900:([(236,233,225),(204,218,227),(140,182,214),(78,132,184)],8000,(255,236,200),.3),
1005:([(250,214,170),(232,214,196),(166,192,210),(92,136,176)],6200,(255,200,124),.55),
1030:([(250,196,138),(230,198,168),(142,168,190),(72,110,150)],5600,(255,170,86),.85),
1055:([(196,160,130),(150,156,166),(76,104,136),(32,56,88)],5200,(240,150,84),.7),
1095:([(52,70,84),(33,54,72),(18,38,57),(9,22,37)],5200,(120,96,70),.25)}
SUNP={m:(a,z) for m,a,z in json.load(open(os.path.join(os.path.dirname(__file__),'../sun.json')))}
PH=cv2.imread('/mnt/user-data/uploads/cbd608d5-image.png')[:400].astype(f32)
_w=PH.mean(2);_w=_w-cv2.GaussianBlur(_w,(0,0),34);WISP=np.clip(cv2.GaussianBlur(_w,(0,0),1.1),-14,16)
def _fbm(shape,seed,sx,sy):
    r=np.random.default_rng(seed);o=np.zeros(shape,f32);a=1
    for k in range(7):
        n=(max(2,int(sy*2**k)),max(2,int(sx*2**k)));o+=a*cv2.resize(np.tile(r.random((min(n[0],shape[0]),min(n[1],shape[1]))).astype(f32),(1,1)),shape[::-1],interpolation=cv2.INTER_CUBIC);a*=.56
    return (o-o.mean())/o.std()
CIR=_fbm((1536,1536),5,7,2.2);CIR2=_fbm((1536,1536),8,2,2)
def lerp(a,b,t): return a+(b-a)*t
def params(m):
    k=sorted(SKY);m=min(max(m,k[0]),k[-1]);i=max(j for j in range(len(k)) if k[j]<=m);j=min(i+1,len(k)-1);t=0 if i==j else(m-k[i])/(k[j]-k[i]);A,B=SKY[k[i]],SKY[k[j]];sa,sb=SUNP[k[i]],SUNP[k[j]]
    return np.array(A[0],f32)*(1-t)+np.array(B[0],f32)*t,lerp(A[1],B[1],t),np.array(A[2],f32)*(1-t)+np.array(B[2],f32)*t,lerp(A[3],B[3],t),lerp(sa[0],sb[0],t),lerp(sa[1],sb[1],t)
def _tile(q,on): q=np.mod(q,2) if on else np.mod(q,1);return ((1-np.abs(1-q)) if on else q)*1535   # mirrored tiles have no visible joins
def sky(d,m,clouds=1.,round_=False):
    """Screen colour (B,G,R float) of the sky for unit directions d=(x,y,z)."""
    C,_,G,gk,sa,sz=params(m);x,y,z=[q.astype(f32) for q in d];el=np.degrees(np.arcsin(np.clip(z,-1,1)));e=np.maximum(el,0);out=np.empty(el.shape+(3,),f32)
    st=(0,6,20,50)
    for k in range(3): out[...,2-k]=np.interp(e,st,C[:,k])
    a,b=math.radians(sa),math.radians(sz);S=(math.sin(b)*math.cos(a),math.cos(b)*math.cos(a),math.sin(a));mu=np.clip(x*S[0]+y*S[1]+z*S[2],-1,1);ang=np.degrees(np.arccos(mu))
    g=gk*(np.exp(-(ang/30)**1.2)*.8)*np.exp(-e/26);g=g[...,None];out=out*(1-g)+G[::-1]*g
    if sa>-1.2: disc=np.exp(-(ang/2.2)**2)*(1.0 if sa<20 else .8)+.45*np.exp(-ang/6);disc=np.clip(disc,0,1)[...,None];out=out*(1-disc)+np.array([228,246,255],f32)*disc
    if clouds>0:   # high thin cloud on a flat layer, so it stretches properly towards the horizon
        t=1/np.maximum(z,.035);u=_tile(x*t*.052+.31,round_).astype(f32);v=_tile(y*t*.052+.17,round_).astype(f32)
        c=cv2.remap(CIR,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP);q=cv2.remap(CIR2,_tile(x*t*.021+.6,round_).astype(f32),_tile(y*t*.021+.2,round_).astype(f32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
        c=np.clip((c+.75*q-.35)/2.3,0,1)**1.35*np.clip((el-2.2)/9,0,1)*np.clip(1.25-el/80,0,1)*.85*clouds
        lit=np.array([236,242,247],f32) if sa>15 else np.array([190,220,250],f32)*np.clip((sa+14)/16,.18,1)
        if sa<=15: lit=lit*(1-.0)+G[::-1]*0
        c=c[...,None]*(1 if sa>-5 else .35);out=out*(1-c)+lit*c
    return out
def basis(fr):
    c=np.array(fr['cam'],np.float64);F=np.array(fr['at'])-c;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);return c,F,R,np.cross(R,F)
def dirs(fr,W,H):
    if fr.get('pano'):     # Blender's equirect looks along the camera axis in the middle
        c,F,R,U=basis(fr);lo=((np.arange(W)+.5)/W-.5)*2*np.pi;la=(.5-(np.arange(H)+.5)/H)*np.pi;lo,la=np.meshgrid(lo,la);k=(np.cos(la)*np.sin(lo),np.sin(la),np.cos(la)*np.cos(lo));return [(R[i]*k[0]+U[i]*k[1]+F[i]*k[2]).astype(f32) for i in range(3)],None
    c,F,R,U=basis(fr);kx=18/fr['lens']*(1 if W>=H else W/H);sx,sy=fr.get('shx',0),fr.get('shy',0);L=max(W,H)
    u=(2*(np.arange(W)+.5)/W-1)*kx+sx*36/fr['lens'];v=-(2*(np.arange(H)+.5)/H-1)*kx*H/W+sy*36/fr['lens'];u,v=np.meshgrid(u,v);d=[F[i]+R[i]*u+U[i]*v for i in range(3)];n=np.sqrt(sum(q*q for q in d));return [(q/n).astype(f32) for q in d],n.astype(f32)
def load(p):
    im=cv2.imread(p+'.png',-1);z=ix=None
    if os.path.exists(p+'.exr'):
        for q in OpenEXR.File(p+'.exr',separate_channels=True).parts:
            for k,v in q.channels.items():
                if 'Depth' in k: z=np.where(np.isfinite(v.pixels),v.pixels,65000).astype(f32)
                if 'IndexOB' in k or 'Index' in k: ix=v.pixels.astype(f32)
    return im,z,ix
def lut(fn): return (np.clip(fn(np.arange(256)/255.),0,1)*255+.5).astype(np.uint8)
def grade(a,m,glow=.10,sat=1.04,con=.05):
    h,w=a.shape[:2];s=cv2.resize(a,(max(2,w//4),max(2,h//4)),interpolation=cv2.INTER_AREA);_,b=cv2.threshold(s,206,255,cv2.THRESH_TOZERO);b=cv2.resize(cv2.GaussianBlur(b,(0,0),max(2,w/260)),(w,h));a=cv2.addWeighted(a,1,b,glow,0)
    a=cv2.LUT(a,lut(lambda x:x+con*np.sin(2*np.pi*(x-.5))+.018*(1-x)**3));v=cv2.cvtColor(a,cv2.COLOR_BGR2HSV);h_=v[...,0].astype(f32);gr=np.clip(1-np.abs(h_-58)/26,0,1);v[...,1]=np.clip(v[...,1]*(sat-.20*gr),0,255).astype(np.uint8);v[...,0]=np.clip(h_-7*gr,0,179).astype(np.uint8);v[...,2]=np.clip(v[...,2]*(1+.10*gr),0,255).astype(np.uint8);return cv2.cvtColor(v,cv2.COLOR_HSV2BGR)
def haze_col(fr,m,D): return None
def finish(im,z,fr,m,fog=1.,clouds=1.,do_grade=True,ix=None):
    """im: straight-alpha BGRA uint8 as saved by Blender."""
    H,W=im.shape[:2]
    d,n=dirs(fr,W,H);S=sky(d,m,clouds,bool(fr.get('pano') or fr.get('pano_sky')));al=im[...,3:].astype(f32)/255;o=im[...,:3].astype(f32)
    if z is not None and fog>0:
        hd=[d[0],d[1],np.full_like(d[2],.03)];HZ=sky(hd,m,0);dist=z if n is None else z*n
        if ix is not None: g=(ix>1.5)&(z<22);gd=np.where(d[2]<-1e-3,fr['cam'][2]/np.maximum(-d[2],1e-3),0);dist=np.where(g,np.maximum(dist,np.minimum(gd,60000)),dist)
        k=(1-np.exp(-(np.minimum(dist,60000)/(params(m)[1]*fog))**1.15))[...,None]*.94;o=o*(1-k)+HZ*k
    if do_grade: o=grade(np.clip(o,0,255).astype(np.uint8),m).astype(f32)
    o=np.clip(o*al+S*(1-al),0,255).astype(np.uint8);
    if fr.get('pano') or fr.get('inside'):   # stray sparkles where the sky shows through window glass
        a_=cv2.medianBlur(im[...,3],9);reg=cv2.erode((a_<140).astype(np.uint8),np.ones((3,3)))>0;q=cv2.medianBlur(o,9);o[reg]=np.where(np.abs(o[reg].astype(int)-q[reg]).max(1,keepdims=True)>5,q[reg],o[reg])
    b=cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA);return cv2.addWeighted(o,.95,cv2.resize(cv2.GaussianBlur(b,(0,0),W/120),(W,H)),.05,0)
