// Volumetric clouds between z0 and z1, raymarched for one camera. stdin: params, out: RGBA float
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
#define N 128
static float V[N][N][N],D[N][N][N];static float cam[3],F[3],Rr[3],U[3],lens,sun[3],Z0,Z1,cover,fade;static int W,H;static float*O;
static unsigned h3(int x,int y,int z,int s){unsigned h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float r3(int x,int y,int z,int s){return (h3(x,y,z,s)&0xffffff)/16777215.f;}
static float sm(float t){return t*t*(3-2*t);}
static float vn(float x,float y,float z,int P,int s){int a=(int)floorf(x),b=(int)floorf(y),c=(int)floorf(z);float u=sm(x-a),v=sm(y-b),w=sm(z-c),r=0;
 for(int i=0;i<8;i++){int p=((a+(i&1))%P+P)%P,q=((b+((i>>1)&1))%P+P)%P,t=((c+(i>>2))%P+P)%P;r+=r3(p,q,t,s)*((i&1)?u:1-u)*((i&2)?v:1-v)*((i&4)?w:1-w);}return r;}
static float wo(float x,float y,float z,int P,int s){int a=(int)floorf(x),b=(int)floorf(y),c=(int)floorf(z);float m=9;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){int p=((a+i)%P+P)%P,q=((b+j)%P+P)%P,t=((c+k)%P+P)%P;float dx=a+i+r3(p,q,t,s)-x,dy=b+j+r3(p,q,t,s+1)-y,dz=c+k+r3(p,q,t,s+2)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}m=1-sqrtf(m);return m<0?0:m;}
static void*bake(void*q){int o=(int)(long)q;for(int k=o;k<N;k+=2)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=i/(float)N,y=j/(float)N,z=k/(float)N;
 float w=.6f*wo(x*4,y*4,z*4,4,1)+.27f*wo(x*9,y*9,z*9,9,7)+.13f*wo(x*18,y*18,z*18,18,13),p=.5f*vn(x*4,y*4,z*4,4,21)+.3f*vn(x*8,y*8,z*8,8,22)+.2f*vn(x*16,y*16,z*16,16,23);
 V[k][j][i]=.62f*w+.38f*p;D[k][j][i]=.6f*wo(x*8,y*8,z*8,8,31)+.28f*wo(x*17,y*17,z*17,17,37)+.12f*wo(x*34,y*34,z*34,34,41);}return 0;}
static float tx(float T[N][N][N],float x,float y,float z){x*=N;y*=N;z*=N;int a=(int)floorf(x),b=(int)floorf(y),c=(int)floorf(z);float u=x-a,v=y-b,w=z-c;int a1=(a+1)&(N-1),b1=(b+1)&(N-1),c1=(c+1)&(N-1);a&=N-1;b&=N-1;c&=N-1;
 float p=(T[c][b][a]*(1-u)+T[c][b][a1]*u)*(1-v)+(T[c][b1][a]*(1-u)+T[c][b1][a1]*u)*v,q=(T[c1][b][a]*(1-u)+T[c1][b][a1]*u)*(1-v)+(T[c1][b1][a]*(1-u)+T[c1][b1][a1]*u)*v;return p*(1-w)+q*w;}
static float dens(float x,float y,float z,int fine){if(z<Z0){ /* loose scraps hanging under the layer, only around the path down */
  if(z<900)return 0;float px=x+950,py=y+545,tt=(px*470-py*25)/(470*470+625.f);tt=tt<0?0:tt>1.6f?1.6f:tt;px-=470*tt;py+=25*tt;float g=expf(-(px*px+py*py)/(330.f*330.f));if(g<.05f)return 0;
  float hi=(2260-cam[2])/330;hi=hi<0?0:hi>1?1:hi;if(hi<=0)return 0;float e=sm(fminf(1,(z-900)/260))*.9f*sm(hi),w=tx(V,x/430+.21f,y/430+.4f,z/300),d=(w-.555f)*e*fminf(1,g*2);if(d<=0)return 0;if(fine){float q=tx(D,x/150,y/150,z/120);d-=(1-q)*.10f;if(d<=0)return 0;if(fine>1){float q2=tx(D,x/46,y/46,z/44);d-=(1-q2)*.045f;if(d<=0)return 0;}}return fminf(1,d*8)*.024f;}
 float h=(z-Z0)/(Z1-Z0);if(h<=0||h>=1)return 0;
 float big=tx(V,x/7600,y/7600,.37f),mid=tx(V,x/2900,y/2900,.71f);float px=x+950,py=y+545,tt=(px*470-py*25)/(470*470+625.f);tt=tt<0?0:tt>1.15f?1.15f:tt;px-=470*tt;py+=25*tt;float gap=expf(-(px*px+py*py)/(250.f*250.f));
 float top0=.22f+1.9f*fmaxf(0,mid-.32f)+2.2f*fmaxf(0,big-.40f);float top=top0>1?1:top0;if(gap>.04f&&top<1)top=1;if(h>top)return 0;float q=h/top;
 float sh=sm(fminf(1,q/.10f))*(1-powf(q,3.2f)); float c=cover+.62f*(big-.42f)+.42f*(mid-.40f)-.62f*gap*(.85f+.9f*(mid-.4f));
 float n=tx(V,x/1050,y/1050,z/900);float d=(n-(1-c))*sh+.05f*(sh-1);if(gap>.04f){float w=tx(V,x/640+.31f,y/640+.17f,z/460),e=sm(fminf(1,h/.2f))*sm(fminf(1,(1-h)/.25f));d=fmaxf(d,(w-.505f)*e*fminf(1,gap*2.2f)*.9f);}if(d<=0)return 0;
 if(fine){float e=tx(D,x/300+.03f*n,y/300,z/260);d-=(1-e)*.20f*(1-fminf(1,d*2.6f));if(d<=0)return 0;if(fine>1){float e2=tx(D,x/74,y/74,z/70);d-=(1-e2)*.075f*(1-fminf(1,d*4));if(d<=0)return 0;}}
 return fminf(1,d*6.5f)*.026f;}
static float hg(float c,float g){return (1-g*g)/(12.566f*powf(1+g*g-2*g*c,1.5f));}
static void*rows(void*q){int o=(int)(long)q;float asp=W>H?1.f:(float)W/H,fw=18.f/lens*(W>H?1:asp);
 for(int y=o;y<H;y+=2)for(int x=0;x<W;x++){float*p=O+4*(y*W+x);float u=(2*(x+.5f)/W-1)*fw,v=-(2*(y+.5f)/H-1)*fw*H/W,d[3],l=0;for(int i=0;i<3;i++){d[i]=F[i]+Rr[i]*u+U[i]*v;l+=d[i]*d[i];}l=1/sqrtf(l);for(int i=0;i<3;i++)d[i]*=l;
  float t0,t1;if(fabsf(d[2])<1e-4f)d[2]=-1e-4f;float a=(900-cam[2])/d[2],b=(Z1-cam[2])/d[2];t0=fmaxf(0,fminf(a,b));t1=fminf(42000,fmaxf(a,b));p[0]=p[1]=p[2]=p[3]=0;if(t1<=t0)continue;
  float T=1,C[3]={0,0,0},mu=d[0]*sun[0]+d[1]*sun[1]+d[2]*sun[2],ph=.72f*hg(mu,.55f)+.28f*hg(mu,-.2f)+.035f,j=r3(x,y,3,5);float t=t0+j*14,wz=0,wt=0;
  while(t<t1&&T>.012f){float st=fmaxf(7,t*.0085f);float P[3]={cam[0]+d[0]*t,cam[1]+d[1]*t,cam[2]+d[2]*t};float r=dens(P[0],P[1],P[2],t<1500?2:t<16000);
   if(r>0){float s=0,q=26;for(int k=0;k<6;k++){float g=q*(k+.5f);s+=dens(P[0]+sun[0]*g*(1+k*.35f),P[1]+sun[1]*g*(1+k*.35f),P[2]+sun[2]*g*(1+k*.35f)+0,0)*q*(1+k*.7f);}
    float be=expf(-s*.80f)+.34f*expf(-s*.20f)+.11f*expf(-s*.045f),pw=1-.50f*expf(-r*130),h=(P[2]-Z0)/(Z1-Z0),am=.16f+.95f*h*h+.22f*h;float dT=expf(-r*st),k=T*(1-dT);float L=be*pw*(ph*9.f+.62f);
    float gm=powf(fmaxf(0,mu),10),hz=1-expf(-t/17000);float c[3]={1.00f*L+.17f*am,.86f*L+.33f*am,.76f*L+.52f*am},HZ[3]={.60f+.75f*gm,.70f+.35f*gm,.86f-.10f*gm};for(int i=0;i<3;i++)C[i]+=k*(c[i]*(1-hz)+HZ[i]*hz);wz+=k*t;wt+=k;T*=dT;t+=st;}
   else t+=st*1.7f;}
  float A=(1-T)*fade;for(int i=0;i<3;i++)p[i]=C[i]*fade;p[3]=A;}return 0;}
int main(){pthread_t th[2];for(long i=0;i<2;i++)pthread_create(th+i,0,bake,(void*)i);for(int i=0;i<2;i++)pthread_join(th[i],0);float at[3];char out[300];
 while(scanf("%d %d %f %f %f %f %f %f %f %f %f %f %f %f %f %f %299s",&W,&H,cam,cam+1,cam+2,at,at+1,at+2,&lens,sun,sun+1,sun+2,&Z0,&Z1,&cover,&fade,out)==17){
  float l=0;for(int i=0;i<3;i++){F[i]=at[i]-cam[i];l+=F[i]*F[i];}l=sqrtf(l);for(int i=0;i<3;i++)F[i]/=l;float q=sqrtf(F[0]*F[0]+F[1]*F[1]);Rr[0]=F[1]/q;Rr[1]=-F[0]/q;Rr[2]=0;U[0]=Rr[1]*F[2]-Rr[2]*F[1];U[1]=Rr[2]*F[0]-Rr[0]*F[2];U[2]=Rr[0]*F[1]-Rr[1]*F[0];
  O=malloc(16L*W*H);for(long i=0;i<2;i++)pthread_create(th+i,0,rows,(void*)i);for(int i=0;i<2;i++)pthread_join(th[i],0);FILE*f=fopen(out,"wb");fwrite(O,16,W*H,f);fclose(f);free(O);printf("%s\n",out);fflush(stdout);}}
