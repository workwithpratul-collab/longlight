"""The opening: one unbroken drop from above the clouds to the tower."""
import subprocess,bisect;from film import *;from plan import drop,path;from scipy.interpolate import PchipInterpolator as PI
SA,SZ_=math.radians(7.96),math.radians(119);SUN=(math.sin(SZ_)*math.cos(SA),math.cos(SZ_)*math.cos(SA),math.sin(SA))
REFS={'wide':'/mnt/user-data/uploads/cbd608d5-image.png'};PL=np.ascontiguousarray(cv2.imread(REFS['wide'])[:,:,:3]).astype(f32);ph,pw=PL.shape[:2];YH=.483;SX=.786
_b=cv2.GaussianBlur(PL[:60],(0,0),60,sigmaY=8);_b=cv2.GaussianBlur(PL[:60],(0,0),260,sigmaY=10,borderType=cv2.BORDER_REPLICATE);_a=np.clip(1-np.arange(60)/60,0,1)[:,None,None].astype(f32);_a=_a*_a*(3-2*_a);PL[:60]=PL[:60]*(1-_a)+_b*_a
_B,_G,_R=PL[...,0],PL[...,1],PL[...,2];_m=np.clip((_B-_G+4)/14,0,1)*np.clip((_R-_G+8)/10,0,1);PL[...,1]=np.clip(_G+_m*np.maximum(_R-_G+5,0)*.95,0,255);PL[...,2]=np.clip(_R-_m*4,0,255)   # no lilac in the high sky
HIGH=np.array([222,190,152],f32);CAL='/tmp/cal3.npy';LW=np.array([.114,.587,.299],f32)
def _lut(x0,x1):
    z=PL[int(.53*ph):,int(x0*pw):int(x1*pw)].reshape(-1,3);l=z@LW;e=np.percentile(l,np.linspace(0,100,33));cx,cc=[],[];o=np.zeros((256,3),f32)
    for a,b in zip(e,e[1:]): m=(l>=a)&(l<=b);cx.append(l[m].mean());cc.append(z[m].mean(0))
    cx=[0]+cx+[255];cc=[cc[0]*.72]+cc+[np.array([250,250,253],f32)]
    for k in range(3): o[:,k]=np.interp(np.arange(256),cx,[c[k] for c in cc])
    return o
COOL,WARM=_lut(0,.5),_lut(.72,1);ca,cb=np.load(CAL)
def photo_sky(fr,W,H):
    d,_=dirs(fr,W,H);el=np.arcsin(np.clip(d[2],-1,1));az=np.arctan2(d[0],d[1])-SZ_;az=(az+np.pi)%(2*np.pi)-np.pi;k=pw/math.radians(66);x=SX*pw+az*k;y=YH*ph-el*k;lim=.462*ph;y=np.where(y>lim-40,lim-40*np.exp(-(np.maximum(y,lim-40)-lim+40)/40),y);o=cv2.remap(PL,np.clip(x,2,pw-3).astype(f32),np.clip(y,2,ph-3).astype(f32),cv2.INTER_CUBIC);t=np.clip(-y/(.42*ph),0,1).astype(f32)[...,None];t=t*(2-t);return o*(1-t)+HIGH*t   # above the photo the blue simply deepens
class Film:
    def __init__(s,shape,W,H,cw,ch):
        s.D=drop(shape);s.U=[d['u'] for d in s.D];s.g=path(shape);s.W,s.H,s.cw,s.ch=W,H,cw,ch;s.pr=subprocess.Popen(['./cloud3'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True);s.raw=f'/tmp/dr_{shape}_{os.getpid()}.raw'
    def clouds(s,fr):
        s.pr.stdin.write(f"{s.cw} {s.ch} {' '.join(map(str,fr['cam']+fr['at']))} {fr['lens']} {SUN[0]} {SUN[1]} {SUN[2]} 1420 2120 .60 1 {s.raw}\n");s.pr.stdin.flush();s.pr.stdout.readline();a=np.fromfile(s.raw,f32).reshape(s.ch,s.cw,4);a=cv2.merge([cv2.medianBlur(q,3) for q in cv2.split(a)]);return cv2.resize(cv2.GaussianBlur(a,(0,0),.6),(s.W,s.H),interpolation=cv2.INTER_CUBIC)
    def frame(s,u):
        W,H=s.W,s.H;fr=dict(s.g(u),m=440);z=fr['cam'][2];i=min(max(bisect.bisect_right(s.U,u)-1,0),len(s.D)-2);t=(u-s.U[i])/(s.U[i+1]-s.U[i]);a,b=s.D[i],s.D[i+1];im=between(a,b,fr,t,W,H).astype(f32)
        if z<700: return im.astype(np.uint8)
        dz=key(a if t<.5 else b,W,H)[1];d=np.minimum(dz,60000)*1.05
        # air between the cloud layer and the ground: thick just under the layer, then it opens
        k=min(1,max(0,(z-1150)/700));kk=min(1,max(0,(z-1950)/330));kk=kk*kk*(3-2*kk);deep=np.array([176,150,116],f32)+np.array([44,56,66],f32)*min(1,max(0,(2330-z)/300));deep=deep*(1-kk)+np.array([134,104,64],f32)*kk;far=(1-np.exp(-(d/((5600-3000*k)*(1-kk)+650*kk))**1.3))[...,None]*(.25+.75*k)*min(1,k*4);im=im*(1-far)+deep*far
        ab=min(1,max(0,(z-1500)/400))
        if ab>0: m=cv2.GaussianBlur((dz>50000).astype(f32),(0,0),1)[...,None]*ab;im=im*(1-m)+photo_sky(fr,W,H)*m if m.max()>0 else im
        c=s.clouds(fr);al=np.clip(c[...,3:],0,1);r=np.maximum(c[...,:3],0)/np.maximum(al,1e-3);r=np.clip(1-np.exp(-r*1.12),0,1)**(1/1.55)
        l=r@np.array([.299,.587,.114],f32);L=np.interp(l,np.maximum.accumulate(ca+np.arange(65)*1e-6),cb).astype(f32);ins=min(1,max(0,(2330-z)/260));L=L+(1-L/255)*150*ins
        dd,_=dirs(fr,W,H);mu=sum(dd[q]*SUN[q] for q in range(3));w=np.clip((mu-.72)/.26,0,1)[...,None]**1.5;i_=np.clip(L,0,254.9);k_=i_.astype(np.int32);f=(i_-k_)[...,None];T=lambda T_:T_[k_]*(1-f)+T_[k_+1]*f;tone=T(COOL)*(1-w)+T(WARM)*w
        al=al*min(1,(z-700)/250);return np.clip(im*(1-al)+tone*al,0,255).astype(np.uint8)
# timing: the approved 7 seconds, with the approach to the building 1.5 seconds longer
_T=PI([0,.14,.30,.44,.56,.70,.84,1],[0,.045,.135,.235,.36,.56,.80,1])
SEC=8.5
def at(sec):
    """Seconds into the drop -> place on the path. After the clouds (4.0 s) the remaining 3 s are stretched to 4.5 s."""
    p=PI([0,4.0,5.6,7.2,8.5],[0,4.0/7,.70+.02,.90,1.0]);q=float(p(min(sec,SEC)));return float(_T(q)) 
if __name__=='__main__':
    F_=Film('wide',640,360,480,270);r=[]
    for sc in [float(x) for x in sys.argv[1].split(',')]: r.append(F_.frame(at(sc)))
    n=4;cv2.imwrite('/tmp/m.jpg',np.vstack([np.hstack(r[i:i+n]) for i in range(0,len(r),n)]))
