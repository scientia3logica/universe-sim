/* 결말의 입체 거미줄을 촘촘하게 다시 푸는 중력 계산 (입자-격자): 격자 512 × 512 × 128 (한 칸 0.98 Mpc), 입자 256 × 256 × 64. 식은 web.c와 같고, 두께 방향까지 고속 푸리에 변환을 씀
   이 파일을 웹어셈블리로 바꾼 것이 vol.js 안에 글자로 들어 있음:
   clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-dynamic -fvisibility=hidden -Wl,-z,stack-size=65536 -Wl,--max-memory=1073741824 -o vol.wasm vol.c */
typedef unsigned char u8;typedef unsigned short u16;typedef unsigned int u32;
#ifdef __wasm__
extern u8 __heap_base;static u32 hp=0;
#define EX __attribute__((visibility("default")))
static void*al(u32 n){if(!hp)hp=((u32)&__heap_base+63)&~63u;u32 p=hp;hp=(hp+n+63)&~63u;u32 have=__builtin_wasm_memory_size(0)*65536u;if(hp>have){if(__builtin_wasm_memory_grow(0,(hp-have+65535)/65536)==(unsigned long)-1)return 0;}return(void*)p;}
void*memset(void*a,int c,unsigned long n){u8*p=a;while(n--)*p++=(u8)c;return a;}
void*memcpy(void*a,const void*b,unsigned long n){u8*p=a;const u8*q=b;while(n--)*p++=*q++;return a;}
#else
#include <stdlib.h>
#include <string.h>
#define EX
static void*al(unsigned long n){void*p;return posix_memalign(&p,64,n+64)?0:p;}
#endif
#define R restrict
typedef float F;
#define PI 3.14159265358979323846
static double sin_(double x){/* |x| ≤ 2π */while(x>PI)x-=2*PI;while(x<-PI)x+=2*PI;double s=x,t=x;for(int i=1;i<14;i++){t*=-x*x/((2*i)*(2*i+1.));s+=t;}return s;}
static double cos_(double x){return sin_(x+PI/2>PI?x+PI/2-2*PI:x+PI/2);}
typedef struct{int n,b;u16*br;F*c,*s;}Plan;
static Plan plan(int n){Plan p;p.n=n;p.b=0;while((1<<p.b)<n)p.b++;p.br=al(n*2);p.c=al(n*4);p.s=al(n*4);for(int i=0;i<n;i++){int r=0;for(int j=0;j<p.b;j++)if(i>>j&1)r|=1<<(p.b-1-j);p.br[i]=r;p.c[i]=cos_(2*PI*i/n);p.s[i]=sin_(2*PI*i/n);}return p;}
/* m개의 줄(간격 1)을 한꺼번에, 원소 간격 st */
static void fft(F*re,F*im,long st,int m,const Plan*P,F dir){int n=P->n;const u16*br=P->br;const F*C=P->c,*S=P->s;
  for(int i=0;i<n;i++){int j=br[i];if(j>i){F*R a=re+i*st,*R b=re+j*st,*R c=im+i*st,*R d=im+j*st;for(int k=0;k<m;k++){F t=a[k];a[k]=b[k];b[k]=t;t=c[k];c[k]=d[k];d[k]=t;}}}
  int h=1;if(P->b&1){for(int i=0;i<n;i+=2){F*R a=re+i*st,*R b=a+st,*R c=im+i*st,*R d=c+st;for(int k=0;k<m;k++){F x=b[k],y=d[k];b[k]=a[k]-x;d[k]=c[k]-y;a[k]+=x;c[k]+=y;}}h=2;}
  for(;h<n;h*=4){int len=4*h,q=n/len;long hs=h*st;for(int j=0;j<h;j++){F c1=C[j*q],s1=-dir*S[j*q],c2=C[2*j*q],s2=-dir*S[2*j*q],c3=C[3*j*q],s3=-dir*S[3*j*q];
      for(int i=j;i<n;i+=len){F*R ar=re+i*st,*R br_=ar+hs,*R cr_=br_+hs,*R dr_=cr_+hs,*R ai=im+i*st,*R bi_=ai+hs,*R ci_=bi_+hs,*R di_=ci_+hs;
        for(int k=0;k<m;k++){F br0=br_[k],bi0=bi_[k],cr0=cr_[k],ci0=ci_[k],dr0=dr_[k],di0=di_[k],xr=br0*c2-bi0*s2,xi=br0*s2+bi0*c2,cr=cr0*c1-ci0*s1,ci=cr0*s1+ci0*c1,dr=dr0*c3-di0*s3,di=dr0*s3+di0*c3,pr=ar[k]+xr,pi=ai[k]+xi,mr=ar[k]-xr,mi=ai[k]-xi,qr=cr+dr,qi=ci+di,nr=dir*(ci-di),ni=dir*(dr-cr);
          ar[k]=pr+qr;ai[k]=pi+qi;cr_[k]=pr-qr;ci_[k]=pi-qi;br_[k]=mr+nr;bi_[k]=mi+ni;dr_[k]=mr-nr;di_[k]=mi-ni;}}}}}
static void fxy(F*re,F*im,int n,int hz,const Plan*P,F dir){long w=(long)n*hz;int B=64;for(long c=0;c<w;c+=B)fft(re+c,im+c,w,w-c<B?w-c:B,P,dir);for(int x=0;x<n;x++)fft(re+x*w,im+x*w,hz,hz,P,dir);}
/* 두께 방향: 실수 nz개 = 복소수 nz/2개로 보고 변환한 뒤 풀어냄 (나이퀴스트 성분은 버림). 줄 BL개를 한꺼번에 */
#define BL 32
typedef struct{int nz,h;Plan P;F*c,*s,*br,*bi;}ZT;
static ZT ztab(int nz){ZT z;z.nz=nz;z.h=nz/2;z.P=plan(z.h);z.c=al(z.h*4);z.s=al(z.h*4);z.br=al(z.h*BL*4);z.bi=al(z.h*BL*4);for(int k=0;k<z.h;k++){z.c[k]=cos_(2*PI*k/nz);z.s[k]=sin_(2*PI*k/nz);}return z;}
static void zf(const F*r,F*re,F*im,long L,const ZT*Z){int nz=Z->nz,h=Z->h;F*br=Z->br,*bi=Z->bi;for(long l=0;l<L;l+=BL){for(int j=0;j<BL;j++){const F*a=r+(l+j)*nz;for(int k=0;k<h;k++){br[k*BL+j]=a[2*k];bi[k*BL+j]=a[2*k+1];}}fft(br,bi,BL,BL,&Z->P,1);
    for(int k=0;k<h;k++){const F*ar=br+k*BL,*ai=bi+k*BL,*cr=br+(k?h-k:0)*BL,*ci=bi+(k?h-k:0)*BL;F c=Z->c[k],s=-Z->s[k];for(int j=0;j<BL;j++){F xr=.5f*(ar[j]+cr[j]),xi=.5f*(ai[j]-ci[j]),yr=.5f*(ai[j]+ci[j]),yi=.5f*(cr[j]-ar[j]);long e=(l+j)*h+k;re[e]=xr+yr*c-yi*s;im[e]=xi+yr*s+yi*c;}}}}
static void zi(const F*re,const F*im,F*r,long L,const ZT*Z){int nz=Z->nz,h=Z->h;F*br=Z->br,*bi=Z->bi;for(long l=0;l<L;l+=BL){for(int k=0;k<h;k++){F c=Z->c[k],s=Z->s[k];for(int j=0;j<BL;j++){long e=(l+j)*h;F ar=re[e+k],ai=k?im[e+k]:0,cr=k?re[e+h-k]:0,ci=k?-im[e+h-k]:0,dr=ar-cr,di=ai-ci;br[k*BL+j]=ar+cr-(dr*s+di*c);bi[k*BL+j]=ai+ci+(dr*c-di*s);}}
    fft(br,bi,BL,BL,&Z->P,-1);for(int j=0;j<BL;j++){F*a=r+(l+j)*nz;for(int k=0;k<h;k++){a[2*k]=br[k*BL+j];a[2*k+1]=bi[k*BL+j];}}}}
/* 상태 */
static int NM,NZ,NP,PZ;static long N3,NC;static double box,cell;static Plan PM,PP;static ZT ZM,ZP;static F*RHO,*RE,*IM,*X,*Y,*Zp,*VX,*VY,*VZ;
EX F*p_x(void){return X;}EX F*p_y(void){return Y;}EX F*p_z(void){return Zp;}EX F*p_vx(void){return VX;}
/* 스펙트럼을 써 넣을 자리: RHO의 앞부분 (NC/2개씩) */
EX F*p_sr(void){return RHO;}EX F*p_si(void){return RHO+NC/2;}
EX int init(int nm,int nz,int np,int pz,double bx){NM=nm;NZ=nz;NP=np;PZ=pz;box=bx;cell=bx/nm;N3=(long)nm*nm*nz;NC=(long)np*np*pz;PM=plan(nm);PP=plan(np);ZM=ztab(nz);ZP=ztab(pz);
  X=al(NC*4);Y=al(NC*4);Zp=al(NC*4);VX=al(NC*4);VY=al(NC*4);VZ=al(NC*4);RHO=al(N3*4);RE=al(N3*4);IM=RE+N3/2;return RE!=0;}
/* 스펙트럼 SR, SI (입자 격자, kz = 0~PZ/2−1) → 젤도비치 변위 */
EX void start(double D0){int hz=PZ/2;double kf=2*PI/box,kz=2*PI/(cell*NZ);F*V[3]={VX,VY,VZ};const F*SR=RHO,*SI=RHO+NC/2;for(int c=0;c<3;c++){long p=0;for(int i=0;i<NP;i++)for(int j=0;j<NP;j++)for(int k=0;k<hz;k++,p++){double a=(i<=NP/2?i:i-NP)*kf,b=(j<=NP/2?j:j-NP)*kf,e=k*kz,k2=a*a+b*b+e*e;if(k2==0||i==NP/2||j==NP/2){RE[p]=IM[p]=0;continue;}double q=(c==0?a:c==1?b:e)/k2;RE[p]=-q*SI[p];IM[p]=q*SR[p];}
    fxy(RE,IM,NP,hz,&PP,-1);zi(RE,IM,V[c],(long)NP*NP,&ZP);}
  F ic=1/cell,s=(F)NM/NP,sz=(F)NZ/PZ;long p=0;for(int i=0;i<NP;i++)for(int j=0;j<NP;j++)for(int k=0;k<PZ;k++,p++){VX[p]*=ic;VY[p]*=ic;VZ[p]*=ic;X[p]=i*s+VX[p]*D0;Y[p]=j*s+VY[p]*D0;Zp[p]=k*sz+VZ[p]*D0;}}
#define CELL(x,y,z) int a=(int)x,b=(int)y,c=(int)z;F f=x-a,g=y-b,h=z-c;long a0=(long)(a&mx)*nyz,a1=(long)((a+1)&mx)*nyz,b0=(long)(b&mx)*NZ,b1=(long)((b+1)&mx)*NZ;int c0=c&mz,c1=(c+1)&mz;F F0=1-f,G0=1-g,H0=1-h;
static void deposit(void){int mx=NM-1,mz=NZ-1;long nyz=(long)NM*NZ;F ox=4*NM,oz=16*NZ;memset(RHO,0,N3*4);for(long p=0;p<NC;p++){F x=X[p]+ox,y=Y[p]+ox,z=Zp[p]+oz;CELL(x,y,z)RHO[a0+b0+c0]+=F0*G0*H0;RHO[a0+b0+c1]+=F0*G0*h;RHO[a0+b1+c0]+=F0*g*H0;RHO[a0+b1+c1]+=F0*g*h;RHO[a1+b0+c0]+=f*G0*H0;RHO[a1+b0+c1]+=f*G0*h;RHO[a1+b1+c0]+=f*g*H0;RHO[a1+b1+c1]+=f*g*h;}}
/* 밀도 → 퍼텐셜 φ = −∇⁻²δ (RHO에 담음) */
EX void grav(void){deposit();int hz=NZ/2;zf(RHO,RE,IM,(long)NM*NM,&ZM);fxy(RE,IM,NM,hz,&PM,1);double kf=2*PI/box,kz=2*PI/(cell*NZ);F nrm=1.0/NC;long p=0;for(int i=0;i<NM;i++){double a=(i<=NM/2?i:i-NM)*kf;for(int j=0;j<NM;j++){double b=(j<=NM/2?j:j-NM)*kf,ab=a*a+b*b;int ny=i==NM/2||j==NM/2;for(int k=0;k<hz;k++,p++){double e=k*kz,k2=ab+e*e;F q=k2==0||ny?0:-nrm/k2;RE[p]*=q;IM[p]*=q;}}}
  fxy(RE,IM,NM,hz,&PM,-1);zi(RE,IM,RHO,(long)NM*NM,&ZM);}
/* 네 점 차분으로 힘을 한 방향씩 (기억 장치를 아끼려고 스펙트럼 자리를 다시 씀) → 속도 */
EX void kick(double al_,double be_){F w1=-8/(12*cell),w2=1/(12*cell);int mx=NM-1,mz=NZ-1;long nyz=(long)NM*NZ;F*FF=RE;F ox=4*NM,oz=16*NZ,al=al_,be=be_;
  for(int q=0;q<3;q++){for(int i=0;i<NM;i++)for(int j=0;j<NM;j++){F*R t=FF+i*nyz+(long)j*NZ;const F*x0=RHO+i*nyz+(long)j*NZ;
      if(q==2){t[0]=w1*(x0[1]-x0[mz])+w2*(x0[2]-x0[mz-1]);t[1]=w1*(x0[2]-x0[0])+w2*(x0[3]-x0[mz]);for(int k=2;k<NZ-2;k++)t[k]=w1*(x0[k+1]-x0[k-1])+w2*(x0[k+2]-x0[k-2]);t[mz-1]=w1*(x0[mz]-x0[mz-2])+w2*(x0[0]-x0[mz-3]);t[mz]=w1*(x0[0]-x0[mz-1])+w2*(x0[1]-x0[mz-2]);continue;}
      #define PT(d) (q?RHO+i*nyz+(long)((j+(d))&mx)*NZ:RHO+(long)((i+(d))&mx)*nyz+(long)j*NZ)
      const F*a=PT(1),*b=PT(-1),*c=PT(2),*d=PT(-2);for(int k=0;k<NZ;k++)t[k]=w1*(a[k]-b[k])+w2*(c[k]-d[k]);}
    F*R V=q==0?VX:q==1?VY:VZ;for(long p=0;p<NC;p++){F x=X[p]+ox,y=Y[p]+ox,z=Zp[p]+oz;CELL(x,y,z)V[p]=al*V[p]+be*(F0*(G0*(H0*FF[a0+b0+c0]+h*FF[a0+b0+c1])+g*(H0*FF[a0+b1+c0]+h*FF[a0+b1+c1]))+f*(G0*(H0*FF[a1+b0+c0]+h*FF[a1+b0+c1])+g*(H0*FF[a1+b1+c0]+h*FF[a1+b1+c1])));}}}
EX void drift(double d){F h=d;for(long p=0;p<NC;p++){X[p]+=h*VX[p];Y[p]+=h*VY[p];Zp[p]+=h*VZ[p];}}
