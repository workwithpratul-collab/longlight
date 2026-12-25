"""Depth-aware in-between frames, shared by the drop, the floor reveal and the walk inside."""
import sys;sys.path.insert(0,'..')
from post import *
from collections import OrderedDict
_C=OrderedDict()
def fwk(fr,W,H): return 18/fr['lens']*(1 if W>H else W/H)
def rays(W,H,k): return ((2*(np.arange(W)+.5)/W-1)*k).astype(f32)[None,:],(-(2*(np.arange(H)+.5)/H-1)*k*H/W).astype(f32)[:,None]
def world(fr,z,W,H):
    c,F,R,U=basis(fr);u,v=rays(W,H,fwk(fr,W,H));return [(c[i]+(F[i]+R[i]*u+U[i]*v)*z).astype(f32) for i in range(3)]
def proj(fr,P,W,H):
    c,F,R,U=basis(fr);k=fwk(fr,W,H);d=[P[i]-f32(c[i]) for i in range(3)];z=sum(d[i]*f32(F[i]) for i in range(3));zz=np.maximum(z,.01)
    x=sum(d[i]*f32(R[i]) for i in range(3))/zz;y=sum(d[i]*f32(U[i]) for i in range(3))/zz;return ((x/k+1)*.5*W-.5).astype(f32),((-y*W/(k*H)+1)*.5*H-.5).astype(f32),z
def key(fr,W=None,H=None,fog=1.):
    """A finished picture with its depth and which pixels belong to the lifted floors."""
    o=fr['out']
    if o not in _C:
        im,z,ix=load(LR+o.replace('out/','',1))
        if W and im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA);z=cv2.resize(z,(W,H),interpolation=cv2.INTER_NEAREST);ix=cv2.resize(ix,(W,H),interpolation=cv2.INTER_NEAREST) if ix is not None else None
        _C[o]=(finish(im,z,fr,fr['m'],fog=fog,ix=ix),np.minimum(z,60000).astype(f32),(ix.astype(np.int32)&1).astype(bool) if ix is not None else None)
        while len(_C)>3: _C.popitem(last=False)
    return _C[o]
import ctypes
_L=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'warp.so'));_p=lambda a,t:None if a is None else a.ctypes.data_as(ctypes.POINTER(t));_F=ctypes.c_float
def _cam(fr): return np.concatenate(basis(fr)).astype(f32)
def between(a,b,fr,t,W=None,H=None,S=2):
    """The picture between two renders. Things that rise with the lifted floors are moved by their own amount."""
    if t<1e-6: return key(a,W,H)[0]
    if t>1-1e-6: return key(b,W,H)[0]
    (ia,za,xa),(ib,zb,xb)=key(a,W,H),key(b,W,H);H,W=za.shape;lf=fr.get('lift',0);xa,xb=[None if x is None else x.astype(np.uint8) for x in(xa,xb)];ia,ib,za,zb=[np.ascontiguousarray(q) for q in(ia,ib,za,zb)];ca,cb,ct=_cam(a),_cam(b),_cam(fr);out=np.empty((H,W,3),np.uint8);u8,fl=ctypes.c_ubyte,_F
    _L.between(W,H,S,_p(ia,u8),_p(za,fl),_p(xa,u8),_p(ca,fl),_F(fwk(a,W,H)),_F(lf-a.get('lift',0)),_p(ib,u8),_p(zb,fl),_p(xb,u8),_p(cb,fl),_F(fwk(b,W,H)),_F(lf-b.get('lift',0)),_p(ct,fl),_F(fwk(fr,W,H)),_F(t),_p(out,u8));return out
