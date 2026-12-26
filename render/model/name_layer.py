"""Cuts the near clouds out of the first frame, so the name can stand among them."""
import cv2,numpy as np
f32=np.float32
def cut(shape,hz,lo,hi,k):
    im=cv2.imread(f'/tmp/first-{shape}.png').astype(f32);H,W=im.shape[:2];l=cv2.GaussianBlur(im@np.array([.2,.5,.3],f32),(0,0),W/420)/255
    loc=cv2.GaussianBlur(l,(0,0),W/22);y=((np.arange(H)/H-hz)[:,None]).astype(f32)
    t=(y-lo)/(hi-lo)+(l-loc)*k;a=np.clip((t-.35)/.30,0,1);a=a*a*(3-2*a);a=cv2.GaussianBlur(a.astype(f32),(0,0),W/900)
    a[y[:,0]<.004]=0;o=np.dstack([im,a*255]).clip(0,255).astype(np.uint8)
    cv2.imwrite(f'/home/claude/longlight/public/film/clouds-{shape}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,82]);return im,a
if __name__=='__main__':
    a,m=cut('wide',.372,.02,.19,2.2);b,n=cut('tall',.443,.02,.13,2.2)
