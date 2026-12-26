"""Turns finished renders into the website's pictures and films."""
import sys,subprocess;from film import *;from plan import *
EASE=lambda n:(lambda x:x+.38*np.sin(2*np.pi*x)/(2*np.pi))(np.linspace(0,1,n))   # quicker away and quicker to rest
PUB='/home/claude/longlight/public/'
def save(p,im,q=84): os.makedirs(os.path.dirname(PUB+p),exist_ok=True);cv2.imwrite(PUB+p,im,[cv2.IMWRITE_WEBP_QUALITY,q]);print(p,os.path.getsize(PUB+p)//1024,'KB',flush=True)
class Reel:
    def __init__(s,p,W,H,fps=30,crf=23,mx='9M'):
        os.makedirs(os.path.dirname(PUB+p),exist_ok=True);s.p=p;s.pr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf',str(crf),'-maxrate',mx,'-bufsize','16M','-g','30','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',PUB+p],stdin=subprocess.PIPE)
    def add(s,im): s.pr.stdin.write(im.tobytes())
    def close(s): s.pr.stdin.close();s.pr.wait();print(s.p,os.path.getsize(PUB+s.p)//1024,'KB',flush=True)
def day_(f):
    for fr in day(f):
        o=PUB+f"day/{f}/{fr['m']}.webp";src=LR+fr['out'].replace('out/','',1)
        if os.path.exists(src+'.exr') and not os.path.exists(o): im,z,_=load(src);save(f"day/{f}/{fr['m']}.webp",finish(im,z,fr,fr['m']),82)
def opened_(f):
    import glob
    for fl in range(1,13):
        for fr in opened(f,fl,(440,630,1005,1095)):
            src=LR+fr['out'].replace('out/','',1);o=f"open/{f}/{fl:02d}-{fr['m']}.webp"
            if fr['m']==440 and not os.path.exists(src+'.png'): src=LR+f'lift/{f}/{fl:02d}/10'   # the lift film ends on this very view
            if os.path.exists(src+'.png') and not os.path.exists(PUB+o): im,_,_=load(src);save(o,finish(im,None,fr,fr['m']),82)
def keyed(keys,g,ts,W,H,m,p,back=True,last=None):
    fr_=[];T=[k['t'] for k in keys]
    for t in ts:
        i=min(max(int(np.searchsorted(T,t,'right'))-1,0),len(keys)-2);a,b=keys[i],keys[i+1];fr_.append(between(a,b,dict(g(t),m=m),(t-a['t'])/(b['t']-a['t'])))
    r=Reel(p+'.mp4',W,H);[r.add(x) for x in fr_];r.close()
    if back: r=Reel(p+'-back.mp4',W,H);[r.add(x) for x in fr_[::-1]];r.close()
def lift_(f):
    for fl in range(1,13):
        K_=lifts(f,fl);p=f'film/lift/{f}/{fl:02d}'
        if os.path.exists(PUB+p+'-back.mp4') or not all(os.path.exists(LR+k['out'].replace('out/','',1)+'.png') for k in K_): continue
        keyed(K_,lift_path(f,fl),EASE(72),K_[0]['w'],K_[0]['h'],440,p)
def dive_(f):
    for h in(701,703):
        K_=dive(f,h);p=f'film/walk-{h}-{f}'
        if os.path.exists(PUB+p+'-back.mp4') or not all(os.path.exists(LR+k['out'].replace('out/','',1)+'.png') for k in K_): continue
        keyed(K_,dive_path(f,h),EASE(102),K_[0]['w'],K_[0]['h'],K_[0]['m'],p)
SIDES=[((1,0,0),(0,-1,0),(0,0,-1)),((-1,0,0),(0,1,0),(0,0,-1)),((0,1,0),(1,0,0),(0,0,-1)),((0,-1,0),(-1,0,0),(0,0,-1)),((0,0,1),(1,0,0),(0,1,0)),((0,0,-1),(1,0,0),(0,-1,0))]
def brighten(a,z,m,name):
    """Opens up dim rooms the way an eye would, leaving the view outside alone."""
    if 'balcony' in name: return a
    near=(z<9)&(a.max(2)<235);M=float(np.median(a[...,1][near]))/255;g=float(np.clip(np.log(.40 if m>=1080 else .47)/np.log(M),.52,1));print(name,'middle tone %.2f, curve %.2f'%(M,g))
    if g>.97: return a
    k=cv2.GaussianBlur(np.clip((13-z)/4,0,1).astype(f32),(0,0),1.5)[...,None];lit=cv2.LUT(a,lut(lambda x:x**g-.055*np.sin(2*np.pi*x**g))).astype(f32);w=(1-g)/.48;Y=lit.mean(2,keepdims=True);lit=(Y+(lit-Y)*(1+(.12 if m>=1080 else .02)*w))*np.array([1-(.10 if m>=1080 else .03)*w,1-.03*w,1+.07*w],f32);return np.clip(a*(1-k)+lit*k,0,255).astype(np.uint8)
def pano_():
    for h in(701,703):
        for fr in panos(h):
            src=LR+fr['out'].replace('out/','',1);o='pano/'+fr['out'].split('pano/')[1]
            if not os.path.exists(src+'.exr') or os.path.exists(PUB+o+'/5.webp'): continue
            im,z,_=load(src);full=brighten(finish(im,z,fr,fr['m'],fog=1),z,fr['m'],o);H,W=full.shape[:2];full=cv2.copyMakeBorder(full,0,0,8,8,cv2.BORDER_WRAP);zz=cv2.copyMakeBorder(cv2.erode(z,np.ones((3,3))),0,0,8,8,cv2.BORDER_WRAP);c,F,R_,U=basis(fr)
            def look(n,i,interp,src_,S):
                O_,Rt,D_=[np.array(q,float) for q in SIDES[i]];g_=(2*(np.arange(S)+.5)/S-1) if interp!='grid' else np.linspace(-1,1,S);s_,t_=np.meshgrid(g_,g_);d=[O_[k]+Rt[k]*s_+D_[k]*t_ for k in range(3)];L=np.sqrt(sum(q*q for q in d));x=sum(d[k]*R_[k] for k in range(3))/L;y=sum(d[k]*F[k] for k in range(3))/L;u=np.arcsin(np.clip(sum(d[k]*U[k] for k in range(3))/L,-1,1));lo=np.arctan2(x,y);return cv2.remap(src_,((lo/(2*np.pi)+.5)*W-.5+8).astype(f32),((.5-u/np.pi)*H-.5).astype(f32),cv2.INTER_NEAREST if interp=='grid' else cv2.INTER_LANCZOS4 if S>=1280 else cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
            dd=[]
            for i in range(6): save(f'{o}/{i}.webp',look(0,i,'c',full,1440),80);dd.append(look(0,i,'grid',zz,49))
            d=np.vstack(dd);e=np.clip(np.log(np.clip(d,.3,40)/.3)/np.log(40/.3)*255,0,255).astype(np.uint8);cv2.imwrite(PUB+o+'/distance.png',e)
def drop_(f):
    from drop2 import Film,at,SEC
    if os.path.exists(PUB+f'film/drop-{f}.mp4'): return
    W,H=(1920,1080) if f=='wide' else (900,1600);F_=Film(f,W,H,960 if f=='wide' else 540,540 if f=='wide' else 960);r=Reel(f'film/drop-{f}.mp4',W,H,30,22,'11M');N=int(SEC*30)
    for i in range(N+1):
        x=F_.frame(at(i/30))
        if i==0: save(f'film/drop-{f}.webp',x,86)
        r.add(x)
    r.close()
def order(n=144):
    """Which pictures of the turn arrive first: a few all the way round, then the ones between."""
    o=[]
    for step in(24,12,6,3,1): o+=[i for i in range(0,n,step) if i not in o]
    return o
def turn_(f):
    """The building from 144 sides. Small pictures travel in one file for turning; sharp ones load where it stops."""
    import struct
    from concurrent.futures import ThreadPoolExecutor
    S=(1280,720) if f=='wide' else (608,1080)
    for m in(440,720,1005,1095):
        pack=PUB+f'turn/{f}/{m}.bin';A,B=turns(f,m),turns(f,m,16,1);K=[x for p in zip(A,B) for x in p];src=lambda k:LR+k['out'].replace('out/','',1)
        if os.path.exists(pack) or not all(os.path.exists(src(k)+'.png') and os.path.exists(src(k)+'.exr') for k in K): continue
        os.makedirs(PUB+f'turn/{f}/{m}',exist_ok=True)
        def one(i):
            k=K[i];im,z,ix=load(src(k));im=finish(im,z,dict(k,pano_sky=1),m);i%2 or cv2.imwrite(PUB+f'turn/{f}/{m}/{i}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,70]);s=cv2.resize(im,S,interpolation=cv2.INTER_AREA);return cv2.imencode('.webp',s,[cv2.IMWRITE_WEBP_QUALITY,68])[1].tobytes()
        with ThreadPoolExecutor(2) as ex: D=list(ex.map(one,range(144)))
        o=order();open(pack,'wb').write(struct.pack('<145I',144,*[len(D[i]) for i in o])+b''.join(D[i] for i in o));print(pack[len(PUB):],os.path.getsize(pack)//1024,'KB',flush=True)
def rise_(f):
    """The camera climbs from the tower to the whole township."""
    K_=[k for k in rise(f) if 'rise' in k['out']];p=f'film/rise-{f}'
    if os.path.exists(LR+f'day/sky-{f}.exr') and not os.path.exists(PUB+f'day/sky-{f}.webp'): fr=rise(f)[-1];im,z,_=load(LR+f'day/sky-{f}');save(f'day/sky-{f}.webp',finish(im,z,fr,540),84)
    if os.path.exists(PUB+p+'.mp4') or not all(os.path.exists(LR+k['out'].replace('out/','',1)+'.png') for k in K_): return
    keyed(K_,rise_path(f),EASE(96),*SO[f],540,p,back=False);c=cv2.VideoCapture(PUB+p+'.mp4');save(p+'.webp',c.read()[1],80)
def aerial_():
    fr=dict(cam=[-150,-265,205],at=[4,0,8],lens=31,m=630);im,z,ix=load(LR+'day/aerial');save('day/aerial.webp',finish(im,z,fr,630),84)
if __name__=='__main__':
    for w in sys.argv[1:]:
        k,_,f=w.partition(':')
        dict(turn=turn_,rise=rise_,day=day_,open=opened_,lift=lift_,dive=dive_,drop=drop_,pano=lambda _:pano_(),aerial=lambda _:aerial_())[k](f)
