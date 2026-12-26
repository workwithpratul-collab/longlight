"""Every picture the website needs, as lists for the laptop's graphics card."""
import sys,json,math,numpy as np;sys.path.insert(0,'..')
from path import path
from scipy.interpolate import PchipInterpolator as P
FH=3.3;Z=.6;ZF=lambda fl:Z+(fl-1)*FH+1.42 if fl>1 else Z+.02
LAND={'wide':dict(cam=[-37,-94,25],at=[8,10,18.5],lens=31),'tall':dict(cam=[-38,-93,27],at=[12,14,15],lens=25)}
def OVER(f,fl):
    z=ZF(fl)
    return dict(cam=[29,-19.5,z+45],at=[34,17.4,z],lens=31) if f=='wide' else dict(cam=[-9,20.3,z+42],at=[10.4,20.0,z],lens=25)
def ss(t): t=min(1,max(0,t));return t*t*t*(t*(6*t-15)+10)
def lift_path(f,fl):
    a,b=LAND[f],OVER(f,fl);z=ZF(fl)
    mid={'wide':[(.38,(-20,-66,z+15),(17,13,z+1)),(.72,(11,-37,z+35),(29,17.2,z))],'tall':[(.38,(-36,-52,z+19),(14,16,z+1)),(.72,(-27,-3,z+37),(14,19.6,z))]}[f]
    K=[(0,a['cam'],a['at'])]+mid+[(1,b['cam'],b['at'])];t=[k[0] for k in K];C=P(t,np.array([k[1] for k in K],float));T=P(t,np.array([k[2] for k in K],float))
    def g(u):
        e=ss(u)*.55+.45*(u*u*(3-2*u));return dict(cam=[*map(float,C(e))],at=[*map(float,T(e))],lens=a['lens'],lift=62*ss((u-.06)/.90)**1.05,fl=fl)
    return g
H1=lambda u,v:(8+u,10+v);H3=lambda u,v:(40-u,30-v)
def dive_path(f,home):
    fl=7;z=ZF(fl);o=OVER(f,fl);x,y=(H1 if home==701 else H3)(*SPOT[home]['living'][0]);tx,ty=(H1 if home==701 else H3)(*SPOT[home]['living'][1])
    if home==701: mid=[(.34,(25,2,z+25),(13,13.2,z+.5)),(.66,(18.8,17.6,z+8.5),(11.2,12.9,z+.8)),(.86,(14.0,15.6,z+2.7),(10.0,12.3,z+1.1))]
    else: mid=[(.34,(23,3,z+25),(35,24,z+.5)),(.66,(29.6,16.6,z+8.5),(36.6,26.6,z+.8)),(.86,(34.2,23.6,z+2.7),(37.8,28.0,z+1.1))]
    K=[(0,o['cam'],o['at'])]+mid+[(1,(x,y,z+1.52),(tx,ty,z+1.22))];t=[k[0] for k in K];C=P(t,np.array([k[1] for k in K],float));T=P(t,np.array([k[2] for k in K],float));L1=17. if f=='wide' else 15.
    def g(u):
        e=.5*ss(u)+.5*(u*u*(3-2*u));c=[*map(float,C(e))];h=c[2]-z;return dict(cam=c,at=[*map(float,T(e))],lens=float(o['lens']+(L1-o['lens'])*ss((e-.25)/.75)),lift=max(0.,h-1.52)*1.62*min(1,.35+.65*max(0,h-1.52)/3) if h<4.52 else (h-1.52)*1.62,fl=fl)
    return g

# --- turning the building: the landing view, swung round the middle of the tower
MID=(24.,20.)
def turned(f,deg):
    a=math.radians(deg);c,s=math.cos(a),math.sin(a)
    def r(p): x,y=p[0]-MID[0],p[1]-MID[1];return [MID[0]+x*c-y*s,MID[1]+x*s+y*c,p[2]]
    L=LAND[f];return dict(cam=r(L['cam']),at=r(L['at']),lens=L['lens'])
SKY={'wide':dict(cam=[-150,-265,205],at=[0,-13,2],lens=41),'tall':dict(cam=[-185,-45,165],at=[-5,-3,0],lens=25)}
CROP={'wide':(1.3,.56,.46),'tall':(1.7,.58,.46)}   # how the first screen frames the landing view: closer, on the tower
SR={'wide':(1920,1080),'tall':(1080,1920)};STEPS=72
def turns(f,m,spp=16,half=0):
    z,cx,cy=CROP[f];W,H=SR[f];L=max(W,H);o=[]
    for i in range(STEPS):
        t=turned(f,360*(i+half/2)/STEPS);t['lens']*=z;o.append(dict(t,shx=(cx-.5)*W/L*z,shy=(.5-cy)*H/L*z,m=m,i=i,out=f"out/turn/{f}/{m}{'h' if half else ''}/{i:02d}",w=W,h=H,spp=spp,noise=.06,depth=1,**({'ev':1.75} if m==1095 else {})))
    return o
RT=[i/22 for i in range(23)]
def rise_path(f):
    a,b=LAND[f],SKY[f];m={'wide':((-80,-165,92),(5,2,12)),'tall':((-112,-88,92),(4,6,9))}[f]
    K=[(0,a['cam'],a['at']),(.45,*m),(1,b['cam'],b['at'])];t=[k[0] for k in K];C=P(t,np.array([k[1] for k in K],float));T=P(t,np.array([k[2] for k in K],float))
    def g(u):
        e=.5*ss(u)+.5*(u*u*(3-2*u));return dict(cam=[*map(float,C(e))],at=[*map(float,T(e))],lens=float(a['lens']+(b['lens']-a['lens'])*ss(u)))
    return g
def rise(f): return [dict(rise_path(f)(t),t=t,m=540,out=f'out/rise/{f}/{i:02d}',w=SO[f][0],h=SO[f][1],spp=16,noise=.06,depth=1) for i,t in enumerate(RT)]+[dict(SKY[f],m=540,out=f'out/day/sky-{f}',w=SB[f][0],h=SB[f][1],spp=32,depth=1)]
SPOT={701:{'living':((4.45,4.55),(1.3,.9)),'kitchen':((4.95,7.05),(1.6,8.6)),'bed1':((8.75,1.15),(7.9,4)),'bed2':((11.95,1.15),(11.2,4)),'bed3':((14.95,1.15),(14.3,4)),'bath':((8.35,7.75),(7.4,9.6)),'balcony':((.15,-1.0),(-6,-5))},
703:{'living':((4.55,4.55),(1.3,.9)),'kitchen':((5.1,7.05),(1.6,8.6)),'bed1':((9.9,1.1),(8.6,4)),'bed2':((14.4,1.1),(13.2,4)),'bath':((8.65,7.75),(7.6,9.6)),'balcony':((.15,-1.0),(-6,-5))}}
HOURS={701:{'living':(1005,540,1095),'kitchen':(900,),'bed1':(1005,),'bed2':(720,),'bed3':(540,),'bath':(1055,),'balcony':(1030,)},703:{'living':(440,1005,1095),'kitchen':(540,),'bed1':(440,),'bed2':(540,),'bath':(1055,),'balcony':(440,)}}
DROPU=[i/48 for i in range(0,22,2)]+[i/96 for i in range(44,97)]
SZ={'wide':(1600,900),'tall':(900,1600)};SB={'wide':(2560,1440),'tall':(1080,1920)};SO={'wide':(1920,1080),'tall':(1080,1920)}
LT=[0,.12,.22,.31,.40,.49,.58,.67,.77,.88,1.];DT=[0,.14,.25,.295,.34,.38,.42,.46,.50,.535,.57,.605,.64,.675,.71,.745,.78,.815,.85,.885,.92,1.]
def drop(f,spp=20):
    g=path(f);return [dict(g(u),u=u,m=440,out=f'out/drop2/{f}/{round(u*96):03d}',w=SO[f][0] if f=='wide' else 900,h=SO[f][1] if f=='wide' else 1600,spp=spp,noise=.05,depth=1) for u in DROPU]
def day(f): return [dict(LAND[f],m=m,out=f'out/day/{f}/{m}',w=SB[f][0],h=SB[f][1],spp=36,depth=1) for m in(440,1005,1095,630,1055,540,900,1030,410,720)]
def lifts(f,fl): return [dict(lift_path(f,fl)(t),t=t,m=440,out=f'out/lift/{f}/{fl:02d}/{i:02d}',w=SZ[f][0],h=SZ[f][1],spp=16,noise=.06,depth=1) for i,t in enumerate(LT)]
def opened(f,fl,hours): return [dict(OVER(f,fl),fl=fl,lift=62,m=m,out=f'out/open/{f}/{fl:02d}-{m}',w=SO[f][0],h=SO[f][1],spp=24,noise=.05,ev={440:.62,630:-.22,1005:.85,1095:2.0}[m]) for m in hours]
def dive(f,home): return [dict(dive_path(f,home)(t),t=t,m=1005 if home==701 else 440,inside=0,out=f'out/dive/{f}/{home}/t{round(t*1000):04d}',w=SZ[f][0],h=SZ[f][1],spp=24,noise=.05,depth=1) for i,t in enumerate(DT)]
def panos(home,rooms=None,only=None):
    o=[];q=H1 if home==701 else H3;z=ZF(7)
    for r,(p,t) in SPOT[home].items():
        for m in HOURS[home][r]:
            if (rooms and r not in rooms) or (only and m not in only): continue
            x,y=q(*p);tx,ty=q(*t);o.append(dict(cam=[x,y,z+1.52],at=[tx,ty,z+1.52],lens=18,pano=1,inside=1,fl=7,lift=0,m=m,out=f'out/pano/{home}/{r}-{m}',w=4096,h=2048,spp=24,noise=.07,depth=1,**({'ev':{1030:.75,440:.75}[m]} if r=='balcony' else {})))
    return o
if __name__=='__main__': print(sum(len(x) for x in(drop('wide'),drop('tall'),day('wide'),day('tall'),panos(701),panos(703))))
