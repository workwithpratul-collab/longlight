// Rebuilds the picture between two renders. Each render is treated as a real
// surface (every pixel at its true distance), moved to the new camera, and drawn
// with depth. Where one can't see, the other fills in.
// gcc -O3 -march=native -ffast-math -shared -fPIC -o warp.so warp.c -lm -lpthread
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
typedef struct{const unsigned char*rgb,*up;const float*z;int W,H,S;float from[12],to[12],fk,tk,dz;float*zb;unsigned char*cb;}Job; // cam: pos, fwd, right, up
static inline float mn(float a,float b){return a<b?a:b;} static inline float mx(float a,float b){return a>b?a:b;}
static void*run(void*v){Job*j=v;int W=j->W,H=j->H,S=j->S,OW=W*S,OH=H*S;const float*A=j->from,*B=j->to;float*X=malloc(sizeof(float)*3*W*H),*iz=malloc(sizeof(float)*W*H);unsigned char*ok=malloc(W*H);
 for(int i=0;i<W*H;i++)iz[i]=1.f/mx(j->z[i],.05f);
 // drop background pixels touching a nearer edge: they carry a trace of the front object
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float m=0;for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){int q=y+b,p=x+a;if(q<0||q>=H||p<0||p>=W)continue;m=mx(m,iz[q*W+p]);}float me=iz[y*W+x];ok[y*W+x]=!(m>me*1.06f+2e-5f&&m-me>8e-6f+0.f);
   if(!ok[y*W+x]){ // steep but smooth surfaces (ground, facades) are fine
     float gx=x>0&&x<W-1?fabsf(iz[y*W+x-1]+iz[y*W+x+1]-2*me):1,gy=y>0&&y<H-1?fabsf(iz[(y-1)*W+x]+iz[(y+1)*W+x]-2*me):1;if(gx<.25f*(m-me)&&gy<.25f*(m-me))ok[y*W+x]=1;}}
 for(int y=0;y<H;y++){float vv=-(2*(y+.5f)/H-1)*j->fk*H/W;for(int x=0;x<W;x++){int i=y*W+x;float u=(2*(x+.5f)/W-1)*j->fk,z=j->z[i],P[3];for(int k=0;k<3;k++)P[k]=A[k]+(A[3+k]+A[6+k]*u+A[9+k]*vv)*z-B[k];if(j->up&&j->up[i])P[2]+=j->dz;
   float d=P[0]*B[3]+P[1]*B[4]+P[2]*B[5];float r=P[0]*B[6]+P[1]*B[7]+P[2]*B[8],q=P[0]*B[9]+P[1]*B[10]+P[2]*B[11];X[3*i+2]=d;if(d<.03f){ok[i]=0;continue;}X[3*i]=((r/d)/j->tk+1)*.5f*OW-.5f;X[3*i+1]=(-(q/d)*W/(j->tk*H)+1)*.5f*OH-.5f;}}
 for(int i=0;i<OW*OH;i++)j->zb[i]=1e9f;
 for(int y=0;y<H-1;y++)for(int x=0;x<W-1;x++){int c[4]={y*W+x,y*W+x+1,(y+1)*W+x,(y+1)*W+x+1};
  for(int t=0;t<2;t++){int a=t?c[1]:c[0],b=t?c[3]:c[1],d=t?c[2]:c[2];if(!ok[a]||!ok[b]||!ok[d])continue;if(j->up&&(j->up[a]!=j->up[b]||j->up[a]!=j->up[d]))continue;
   float m=mn(iz[a],mn(iz[b],iz[d])),M=mx(iz[a],mx(iz[b],iz[d]));if(M>m*1.05f+1.5e-5f){ // is this a jump, or a slope that carries on?
     float lim=0;int e=x>0?-1:1;float s1=fabsf(iz[a+e]-iz[a]),s2=y>0?fabsf(iz[a-W]-iz[a]):s1;lim=3*(s1+s2)+4e-6f;if(M-m>lim)continue;}
   float x0=X[3*a],y0=X[3*a+1],x1=X[3*b],y1=X[3*b+1],x2=X[3*d],y2=X[3*d+1];float ar=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabsf(ar)<1e-7f)continue;
   float lx=mn(x0,mn(x1,x2)),hx=mx(x0,mx(x1,x2)),ly=mn(y0,mn(y1,y2)),hy=mx(y0,mx(y1,y2));if(hx<0||hy<0||lx>OW-1||ly>OH-1||hx-lx>40||hy-ly>40)continue;int X0=(int)ceilf(mx(lx-.02f,0)),X1=(int)floorf(mn(hx+.02f,OW-1)),Y0=(int)ceilf(mx(ly-.02f,0)),Y1=(int)floorf(mn(hy+.02f,OH-1));float ia=1/ar;
   for(int py=Y0;py<=Y1;py++)for(int px=X0;px<=X1;px++){float w1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))*ia,w2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))*ia,w0=1-w1-w2;if(w0<-.01f||w1<-.01f||w2<-.01f)continue;float z=w0*X[3*a+2]+w1*X[3*b+2]+w2*X[3*d+2];int o=py*OW+px;if(z<j->zb[o]){j->zb[o]=z;for(int k=0;k<3;k++){float q=w0*j->rgb[3*a+k]+w1*j->rgb[3*b+k]+w2*j->rgb[3*d+k];j->cb[3*o+k]=q<0?0:q>255?255:(unsigned char)(q+.5f);}}}
  }}
 free(X);free(iz);free(ok);return 0;}
void between(int W,int H,int S,const unsigned char*ia,const float*za,const unsigned char*ua,const float*ca,float ka,float da,const unsigned char*ib,const float*zb_,const unsigned char*ub,const float*cb_,float kb,float db,const float*to,float kt,float t,unsigned char*out){
 int N=W*S*H*S;Job a={ia,ua,za,W,H,S},b={ib,ub,zb_,W,H,S};memcpy(a.from,ca,48);memcpy(b.from,cb_,48);memcpy(a.to,to,48);memcpy(b.to,to,48);a.fk=ka;b.fk=kb;a.tk=b.tk=kt;a.dz=da;b.dz=db;a.zb=malloc(4L*N);b.zb=malloc(4L*N);a.cb=malloc(3L*N);b.cb=malloc(3L*N);
 pthread_t h;pthread_create(&h,0,run,&a);run(&b);pthread_join(h,0);float w=t*t*(3-2*t);int OW=W*S,OH=H*S;float*z=a.zb;unsigned char*c=a.cb;
 for(int i=0;i<N;i++){float p=a.zb[i],q=b.zb[i];if(q>1e8f)continue;if(p>1e8f){z[i]=q;memcpy(c+3*i,b.cb+3*i,3);continue;}
  if(fabsf(p-q)<.035f*mn(p,q)+.12f||(p>3000&&q>3000)){for(int k=0;k<3;k++)c[3*i+k]=(unsigned char)(c[3*i+k]*(1-w)+b.cb[3*i+k]*w+.5f);z[i]=p*(1-w)+q*w;}else if(q<p){z[i]=q;memcpy(c+3*i,b.cb+3*i,3);}}
 // anything neither could see takes the colour of the farthest neighbour, step by step
 int left=1;for(int it=0;it<90&&left;it++){left=0;memcpy(b.zb,z,4L*N);for(int y=0;y<OH;y++)for(int x=0;x<OW;x++){int i=y*OW+x;if(b.zb[i]<1e8f)continue;float far=-1;int fr=-1;for(int d=0;d<8;d++){static const int dx[8]={1,-1,0,0,1,1,-1,-1},dy[8]={0,0,1,-1,1,-1,1,-1};int p=x+dx[d],q=y+dy[d];if(p<0||q<0||p>=OW||q>=OH)continue;float v=b.zb[q*OW+p];if(v<1e8f&&v>far){far=v;fr=q*OW+p;}}if(fr<0){left=1;continue;}z[i]=far;memcpy(c+3*i,c+3*fr,3);}}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int k=0;k<3;k++){int s=0;for(int q=0;q<S;q++)for(int p=0;p<S;p++)s+=c[3*((y*S+q)*OW+x*S+p)+k];out[3*(y*W+x)+k]=(s+S*S/2)/(S*S);}
 free(a.zb);free(b.zb);free(a.cb);free(b.cb);}
