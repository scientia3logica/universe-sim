/* 우주 거미줄의 촘촘한 중력 계산 (입자-격자). phys.js의 webGen과 같은 식을 더 촘촘한 격자에서 풂. 바깥 라이브러리를 쓰지 않음
   이 파일을 웹어셈블리로 바꾼 것이 web.js 안에 글자로 들어 있음:
   clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-dynamic -fvisibility=hidden -Wl,-z,stack-size=65536 -Wl,--max-memory=1073741824 -o web.wasm web.c */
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
typedef struct{int nz;F*C,*S;}ZT;
static ZT ztab(int nz){ZT z;z.nz=nz;int h=nz/2;z.C=al(nz*h*4+64);z.S=al(nz*h*4+64);for(int j=0;j<nz;j++)for(int k=0;k<h;k++){z.C[j*h+k]=cos_(2*PI*((j*k)%nz)/nz);z.S[j*h+k]=sin_(2*PI*((j*k)%nz)/nz);}return z;}
static void zf(const F*r,F*re,F*im,long L,const ZT*Z){int nz=Z->nz,h=nz/2;const F*C=Z->C,*S=Z->S;for(long l=0;l<L;l++){const F*a=r+l*nz;F*R x=re+l*h,*R y=im+l*h;F p[32],q[32];for(int k=0;k<h;k++){p[k]=a[0]+(k&1?-a[h]:a[h]);q[k]=0;}for(int j=1;j<h;j++){F s=a[j]+a[nz-j],d=a[j]-a[nz-j];const F*c=C+j*h,*e=S+j*h;for(int k=0;k<h;k++){p[k]+=s*c[k];q[k]-=d*e[k];}}for(int k=0;k<h;k++){x[k]=p[k];y[k]=q[k];}}}
static void zi(const F*re,const F*im,F*r,long L,const ZT*Z){int nz=Z->nz,h=nz/2;const F*C=Z->C,*S=Z->S;for(long l=0;l<L;l++){const F*x=re+l*h,*y=im+l*h;F*a=r+l*nz;F e[32],o[32],n2=x[0];for(int j=0;j<h;j++){e[j]=x[0];o[j]=0;}for(int k=1;k<h;k++){F p=2*x[k],q=2*y[k];const F*c=C+k*h,*s=S+k*h;/* cos(2πjk/nz)는 j, k를 바꿔도 같음 */for(int j=0;j<h;j++){e[j]+=p*c[j];o[j]-=q*s[j];}n2+=k&1?-p:p;}a[0]=e[0];a[h]=n2;for(int j=1;j<h;j++){a[j]=e[j]+o[j];a[nz-j]=e[j]-o[j];}}}
/* 상태 */
static int NM,NZ,NP,PZ;static long N3,NC;static double box,cell;static Plan PM,PP;static ZT ZM,ZP;static F*RHO,*RE,*IM,*FF,*X,*Y,*Zp,*VX,*VY,*VZ,*SR,*SI;static double D;static u16*OX,*OY;
EX F*p_sr(void){return SR;}EX F*p_si(void){return SI;}EX u16*p_ox(void){return OX;}EX u16*p_oy(void){return OY;}EX F*p_x(void){return X;}EX F*p_y(void){return Y;}
EX int init(int nm,int nz,int np,int pz,double bx){NM=nm;NZ=nz;NP=np;PZ=pz;box=bx;cell=bx/nm;N3=(long)nm*nm*nz;NC=(long)np*np*pz;PM=plan(nm);PP=plan(np);ZM=ztab(nz);ZP=ztab(pz);
  RHO=al(N3*4);RE=al(N3*2);IM=al(N3*2);FF=al(N3*16);X=al(NC*4);Y=al(NC*4);Zp=al(NC*4);VX=al(NC*4);VY=al(NC*4);VZ=al(NC*4);SR=al(NC*2);SI=al(NC*2);OX=al(NC*2);OY=al(NC*2);return OY!=0;}
/* 처음 자리: 스펙트럼 SR, SI (입자 격자, kz = 0~PZ/2−1) → 젤도비치 변위. HR, HI = RE, IM의 앞부분을 빌려 씀 */
EX void start(double D0){int hz=PZ/2;double kf=2*PI/box,kz=2*PI/(cell*NZ);F*V[3]={VX,VY,VZ};for(int c=0;c<3;c++){long p=0;for(int i=0;i<NP;i++)for(int j=0;j<NP;j++)for(int k=0;k<hz;k++,p++){double a=(i<=NP/2?i:i-NP)*kf,b=(j<=NP/2?j:j-NP)*kf,e=k*kz,k2=a*a+b*b+e*e;if(k2==0||i==NP/2||j==NP/2){RE[p]=IM[p]=0;continue;}double q=(c==0?a:c==1?b:e)/k2;RE[p]=-q*SI[p];IM[p]=q*SR[p];}
    fxy(RE,IM,NP,hz,&PP,-1);zi(RE,IM,V[c],(long)NP*NP,&ZP);}
  F ic=1/cell,s=(F)NM/NP,sz=(F)NZ/PZ;long p=0;D=D0;for(int i=0;i<NP;i++)for(int j=0;j<NP;j++)for(int k=0;k<PZ;k++,p++){VX[p]*=ic;VY[p]*=ic;VZ[p]*=ic;X[p]=i*s+VX[p]*D;Y[p]=j*s+VY[p]*D;Zp[p]=k*sz+VZ[p]*D;}}
#define CELL(x,y,z) int a=(int)x,b=(int)y,c=(int)z;F f=x-a,g=y-b,h=z-c;long a0=(long)(a&mx)*nyz,a1=(long)((a+1)&mx)*nyz,b0=(long)(b&mx)*NZ,b1=(long)((b+1)&mx)*NZ;int c0=c&mz,c1=(c+1)&mz;F F0=1-f,G0=1-g,H0=1-h;
static void deposit(void){int mx=NM-1,mz=NZ-1;long nyz=(long)NM*NZ;F ox=4*NM,oz=16*NZ;memset(RHO,0,N3*4);for(long p=0;p<NC;p++){F x=X[p]+ox,y=Y[p]+ox,z=Zp[p]+oz;CELL(x,y,z)RHO[a0+b0+c0]+=F0*G0*H0;RHO[a0+b0+c1]+=F0*G0*h;RHO[a0+b1+c0]+=F0*g*H0;RHO[a0+b1+c1]+=F0*g*h;RHO[a1+b0+c0]+=f*G0*H0;RHO[a1+b0+c1]+=f*G0*h;RHO[a1+b1+c0]+=f*g*H0;RHO[a1+b1+c1]+=f*g*h;}}
/* 밀도 → 퍼텐셜 φ = −∇⁻²δ → 네 점 차분으로 힘 (FastPM의 기본 방식, Feng 외 2016) */
static void solve(void){int hz=NZ/2;zf(RHO,RE,IM,(long)NM*NM,&ZM);fxy(RE,IM,NM,hz,&PM,1);double kf=2*PI/box,kz=2*PI/(cell*NZ);F nrm=1.0/NC;long p=0;for(int i=0;i<NM;i++){double a=(i<=NM/2?i:i-NM)*kf;for(int j=0;j<NM;j++){double b=(j<=NM/2?j:j-NM)*kf,ab=a*a+b*b;int ny=i==NM/2||j==NM/2;for(int k=0;k<hz;k++,p++){double e=k*kz,k2=ab+e*e;F q=k2==0||ny?0:-nrm/k2;RE[p]*=q;IM[p]*=q;}}}
  fxy(RE,IM,NM,hz,&PM,-1);zi(RE,IM,RHO,(long)NM*NM,&ZM);
  F w1=-8/(12*cell),w2=1/(12*cell);int mx=NM-1,mz=NZ-1;long nyz=(long)NM*NZ;for(int i=0;i<NM;i++){const F*x1=RHO+(long)((i+1)&mx)*nyz,*x2=RHO+(long)((i+2)&mx)*nyz,*xm=RHO+(long)((i-1)&mx)*nyz,*xn=RHO+(long)((i-2)&mx)*nyz,*x0=RHO+(long)i*nyz;
    for(int j=0;j<NM;j++){const F*y1=x0+((j+1)&mx)*NZ,*y2=x0+((j+2)&mx)*NZ,*ym=x0+((j-1)&mx)*NZ,*yn=x0+((j-2)&mx)*NZ,*z=x0+j*NZ;long o=(long)j*NZ;F*R f=FF+(i*nyz+o)*4;for(int k=0;k<NZ;k++){f[4*k]=w1*(x1[o+k]-xm[o+k])+w2*(x2[o+k]-xn[o+k]);f[4*k+1]=w1*(y1[k]-ym[k])+w2*(y2[k]-yn[k]);f[4*k+2]=w1*(z[(k+1)&mz]-z[(k-1)&mz])+w2*(z[(k+2)&mz]-z[(k-2)&mz]);f[4*k+3]=0;}}}}
typedef float v4 __attribute__((vector_size(16),aligned(4)));
EX void drift(double d){F h=d;for(long p=0;p<NC;p++){X[p]+=h*VX[p];Y[p]+=h*VY[p];Zp[p]+=h*VZ[p];}}
EX void grav(void){deposit();solve();}
EX void kick(double al_,double be_){F al=al_,be=be_;int mx=NM-1,mz=NZ-1;long nyz=(long)NM*NZ;F ox=4*NM,oz=16*NZ;for(long p=0;p<NC;p++){F x=X[p]+ox,y=Y[p]+ox,z=Zp[p]+oz;CELL(x,y,z)
    #define FV(i) (*(const v4*)(FF+(i)*4))
    v4 s=FV(a0+b0+c0)*(F0*G0*H0)+FV(a0+b0+c1)*(F0*G0*h)+FV(a0+b1+c0)*(F0*g*H0)+FV(a0+b1+c1)*(F0*g*h)+FV(a1+b0+c0)*(f*G0*H0)+FV(a1+b0+c1)*(f*G0*h)+FV(a1+b1+c0)*(f*g*H0)+FV(a1+b1+c1)*(f*g*h);
    VX[p]=al*VX[p]+be*s[0];VY[p]=al*VY[p]+be*s[1];VZ[p]=al*VZ[p]+be*s[2];}}
/* 저장: 자리를 상자의 1/65536(7.6 kpc) 눈금으로 */
EX void save(void){double q=65536.0/NM;for(long p=0;p<NC;p++){OX[p]=(u16)(int)((X[p]+4*NM)*q);OY[p]=(u16)(int)((Y[p]+4*NM)*q);}}
