import json,sys,numpy as np
from scipy.interpolate import PchipInterpolator as P
K=[ # t, camera, target, wide lens
(0,(-1750,-150,2440),(1100,-1240,2160)),(.12,(-1210,-440,2370),(150,-760,1790)),(.20,(-800,-600,1960),(-60,-240,500)),(.28,(-450,-560,1330),(0,-10,0)),(.40,(-300,-330,470),(0,-5,0)),
(.51,(-262,-92,92),(0,-6,6)),(.61,(-150,-14,19),(22,0,16)),(.71,(-78,-10.5,12.2),(24,12,18)),(.80,(-34,-20,15),(23,18,24)),(.90,(-31,-58,21),(16,14,22)),(1,None,None)]
END={'wide':((-37,-94,25),(8,10,18.5),31),'tall':((-38,-93,27),(12,14,15),25)}
def path(f):
    c,a,l=END[f];k=[(t,p or c,q or a) for t,p,q in K];t=[x[0] for x in k];cam=np.array([x[1] for x in k],float);at=np.array([x[2] for x in k],float)
    cz=P(t,np.log(cam[:,2]));cx=P(t,cam[:,:2]);ta=P(t,at)
    return lambda u:dict(cam=[*map(float,cx(u)),float(np.exp(cz(u)))],at=[*map(float,ta(u))],lens=l,fog=float(np.interp(u,[0,.27,.5,1],[16000,12000,6500,5500])),ev=float(np.interp(u,[0,.4,1],[.5,.45,.35])))
if __name__=='__main__':
    f,n,o=sys.argv[1],int(sys.argv[2]),sys.argv[3];g=path(f);json.dump([dict(g(i/(n-1)),out=f'{o}/{i:03d}') for i in range(n)],open(f'{o}/f.json','w'))
