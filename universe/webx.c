/* 거미줄 확대 계산: 보고 있는 곳(한 변 46.9 Mpc)을 한 칸 0.092 Mpc 격자로 다시 풂 (2단계 입자-격자, TreePM과 같은 힘 나누기)
   먼 힘: 전체 판(500 Mpc, 한 칸 0.98 Mpc)을 나란히 다시 풀어 얻은 힘의 부드러운 부분 × exp(−k²r_s²)
   가까운 힘: 확대한 곳의 격자에서 얻은 힘 × (1 − exp(−k²r_s²)), r_s = 1.25 Mpc
   web.js의 거미줄과 같은 처음 요동에 더 짧은 파동(파장 약 2 Mpc 아래)을 같은 파워 스펙트럼으로 더함
   clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-dynamic -fvisibility=hidden -Wl,-z,stack-size=65536 -Wl,--max-memory=1073741824 -o webx.wasm webx.c */
#include "web.c"
static double exp_(double x){if(x<-80)return 0;int n=(int)(x*1.4426950408889634+(x<0?-.5:.5));double r=x-n*.6931471805599453,t=1,s=1;for(int i=1;i<14;i++){t*=r/i;s+=t;}double p=1,b=n<0?.5:2;for(int m=n<0?-n:n;m;m>>=1){if(m&1)p*=b;b*=b;}return s*p;}
static int n,nz,np,pz;static long M3,MC;static double L,cx,cz,lb,rs=1.25;static Plan Pn,Pp;static ZT Zn,Zp_;static F*rho,*re,*im,*ff,*x,*y,*zc,*vx,*vy,*vz,*nr,*amp,*sre,*sim,*img;static F*WB,*WC;static double qx0,qy0;
EX F*z_noise(void){return nr;}EX F*z_amp(void){return amp;}EX F*z_img(void){return img;}EX F*z_x(void){return x;}EX F*z_y(void){return y;}EX F*z_z(void){return zc;}EX F*z_vx(void){return vx;}EX F*z_vy(void){return vy;}
/* lb: 확대한 곳의 한 변 (전체 판의 칸 수) */
EX int zinit(int n_,int nz_,int np_,int pz_,double lb_,int mapN){n=n_;nz=nz_;np=np_;pz=pz_;lb=lb_;L=lb*cell;cx=L/n;cz=cell*NZ/nz;M3=(long)n*n*nz;MC=(long)np*np*pz;Pn=plan(n);Pp=plan(np);Zn=ztab(nz);Zp_=ztab(pz);
  rho=al(M3*4);re=al(M3*2);im=al(M3*2);ff=al(M3*16);x=al(MC*4);y=al(MC*4);zc=al(MC*4);vx=al(MC*4);vy=al(MC*4);vz=al(MC*4);nr=al(MC*4);amp=al(MC*2);sre=al(N3*2);sim=al(N3*2);WB=al((long)NM*4+NZ*4+64);img=al((long)mapN*mapN*4);return img!=0;}
static inline F cub(F a,F b,F c,F d,F t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
static F samp(const F*V,int i,int j,F fx,F fy,int k,F fz){F s[4];for(int c=0;c<4;c++){int kk=(k+c-1)&(PZ-1);F r[4];for(int a=0;a<4;a++){long o=(long)((i+a-1)&(NP-1))*NP;
    #define SV(b) V[(o+((j+(b))&(NP-1)))*PZ+kk]
    r[a]=cub(SV(-1),SV(0),SV(1),SV(2),fy);}s[c]=cub(r[0],r[1],r[2],r[3],fx);}return cub(s[0],s[1],s[2],s[3],fz);}
/* 처음 자리. qx, qy: 확대할 곳의 라그랑주 모서리 (전체 판의 칸, 정수). start(D0)를 먼저 불러 전체 판의 변위(VX…)를 만든 뒤에 부름 */
EX void zstart(int qx,int qy,double D0){qx0=qx;qy0=qy;double d=lb/np,dz=(double)NZ/pz;int hz=pz/2;double kf=2*PI/L,kz=2*PI/(cell*NZ),kb=PI/cell*.9999,kbz=(PZ/2-.5)*kz;F ic=1/cell;
  zf(nr,re,im,(long)np*np,&Zp_);fxy(re,im,np,hz,&Pp,1);long p=0;for(int i=0;i<np;i++)for(int j=0;j<np;j++)for(int k=0;k<hz;k++,p++){double a=(i<=np/2?i:i-np)*kf,b=(j<=np/2?j:j-np)*kf,e=k*kz;int old=(a<0?-a:a)<kb&&(b<0?-b:b)<kb&&e<kbz;F w=old||i==np/2||j==np/2?0:amp[p]/MC;sre[p]=re[p]*w;sim[p]=im[p]*w;}
  F*V[3]={vx,vy,vz},*W[3]={VX,VY,VZ};for(int c=0;c<3;c++){p=0;for(int i=0;i<np;i++)for(int j=0;j<np;j++)for(int k=0;k<hz;k++,p++){double a=(i<=np/2?i:i-np)*kf,b=(j<=np/2?j:j-np)*kf,e=k*kz,k2=a*a+b*b+e*e;if(k2==0){re[p]=im[p]=0;continue;}F q=(c==0?a:c==1?b:e)/k2;re[p]=-q*sim[p];im[p]=q*sre[p];}
    fxy(re,im,np,hz,&Pp,-1);zi(re,im,V[c],(long)np*np,&Zp_);p=0;for(int i=0;i<np;i++){double X0=qx+i*d;int I=(int)X0;if(I>X0)I--;F fx=X0-I;for(int j=0;j<np;j++){double Y0=qy+j*d;int J=(int)Y0;if(J>Y0)J--;F fy=Y0-J;for(int k=0;k<pz;k++,p++){double z0=k*dz*PZ/NZ;int Kk=(int)z0;V[c][p]=V[c][p]*ic+samp(W[c],I,J,fx,fy,Kk,z0-Kk);}}}}
  p=0;for(int i=0;i<np;i++)for(int j=0;j<np;j++)for(int k=0;k<pz;k++,p++){x[p]=qx+i*d+vx[p]*D0;y[p]=qy+j*d+vy[p]*D0;zc[p]=k*dz+vz[p]*D0;}
  /* 먼 힘의 창: exp(−k²r_s²) ÷ (격자에 나누고 읽을 때의 뭉갬)². 축마다 따로 곱할 수 있음 */
  double kF=2*PI/box;WC=WB+NM;for(int i=0;i<NM;i++){double a=(i<=NM/2?i:i-NM)*kF,h=a*cell/2,s=h?sin_(h)/h:1;s*=s;WB[i]=exp_(-a*a*rs*rs)/(s*s);}for(int k=0;k<NZ/2;k++){double a=k*kz,h=a*cell/2,s=h?sin_(h)/h:1;s*=s;WC[k]=exp_(-a*a*rs*rs)/(s*s);}}
static void grad(const F*P,F*f_,int N,int Z,double c,double c3){F w1=-8/(12*c),w2=1/(12*c),u1=-8/(12*c3),u2=1/(12*c3);int mx=N-1,mz=Z-1;long nyz=(long)N*Z;for(int i=0;i<N;i++){const F*x1=P+(long)((i+1)&mx)*nyz,*x2=P+(long)((i+2)&mx)*nyz,*xm=P+(long)((i-1)&mx)*nyz,*xn=P+(long)((i-2)&mx)*nyz,*x0=P+(long)i*nyz;
    for(int j=0;j<N;j++){const F*y1=x0+((j+1)&mx)*Z,*y2=x0+((j+2)&mx)*Z,*ym=x0+((j-1)&mx)*Z,*yn=x0+((j-2)&mx)*Z,*z=x0+j*Z;long o=(long)j*Z;F*R f=f_+(i*nyz+o)*4;for(int k=0;k<Z;k++){f[4*k]=w1*(x1[o+k]-xm[o+k])+w2*(x2[o+k]-xn[o+k]);f[4*k+1]=w1*(y1[k]-ym[k])+w2*(y2[k]-yn[k]);f[4*k+2]=u1*(z[(k+1)&mz]-z[(k-1)&mz])+u2*(z[(k+2)&mz]-z[(k-2)&mz]);f[4*k+3]=0;}}}}
/* 전체 판: 밀도 → 스펙트럼을 남기고, full이면 제 힘까지 (FF) */
static void bk(void){int hz=NZ/2;deposit();zf(RHO,sre,sim,(long)NM*NM,&ZM);fxy(sre,sim,NM,hz,&PM,1);}
static void bf(int far){int hz=NZ/2;double kf=2*PI/box,kz=2*PI/(cell*NZ);F nrm=1.0/NC;long p=0;for(int i=0;i<NM;i++){double a=(i<=NM/2?i:i-NM)*kf;for(int j=0;j<NM;j++){double b=(j<=NM/2?j:j-NM)*kf,ab=a*a+b*b;int ny=i==NM/2||j==NM/2;F wj=WB[i]*WB[j];for(int k=0;k<hz;k++,p++){double e=k*kz,k2=ab+e*e;F q=k2==0||ny?0:-nrm/k2;if(far)q*=wj*WC[k];RE[p]=sre[p]*q;IM[p]=sim[p]*q;}}}
  fxy(RE,IM,NM,hz,&PM,-1);zi(RE,IM,RHO,(long)NM*NM,&ZM);grad(RHO,FF,NM,NZ,cell,cell);}
/* 확대한 곳의 가까운 힘 */
static void near_(void){int mx=n-1,mz=nz-1;long nyz=(long)n*nz;F s=n/lb,sz=(F)nz/NZ,ox=64*n,oz=16*nz;memset(rho,0,M3*4);
  for(long p=0;p<MC;p++){F X_=(x[p]-(F)qx0)*s+ox,Y_=(y[p]-(F)qy0)*s+ox,Z_=zc[p]*sz+oz;int a=(int)X_,b=(int)Y_,c=(int)Z_;F f=X_-a,g=Y_-b,h=Z_-c;long a0=(a&mx)*nyz,a1=((a+1)&mx)*nyz,b0=(long)(b&mx)*nz,b1=(long)((b+1)&mx)*nz;int c0=c&mz,c1=(c+1)&mz;F F0=1-f,G0=1-g,H0=1-h;rho[a0+b0+c0]+=F0*G0*H0;rho[a0+b0+c1]+=F0*G0*h;rho[a0+b1+c0]+=F0*g*H0;rho[a0+b1+c1]+=F0*g*h;rho[a1+b0+c0]+=f*G0*H0;rho[a1+b0+c1]+=f*G0*h;rho[a1+b1+c0]+=f*g*H0;rho[a1+b1+c1]+=f*g*h;}
  int hz=nz/2;zf(rho,re,im,(long)n*n,&Zn);fxy(re,im,n,hz,&Pn,1);double kf=2*PI/L,kz=2*PI/(cell*NZ);F nrm=1.0/MC;
  F gx[1024],gz[64];for(int i=0;i<n;i++){double a=(i<=n/2?i:i-n)*kf;gx[i]=exp_(-a*a*rs*rs);}for(int k=0;k<hz;k++)gz[k]=exp_(-k*k*kz*kz*rs*rs);
  long p=0;for(int i=0;i<n;i++){double a=(i<=n/2?i:i-n)*kf;for(int j=0;j<n;j++){double b=(j<=n/2?j:j-n)*kf,ab=a*a+b*b;int ny=i==n/2||j==n/2;F gg=gx[i]*gx[j];for(int k=0;k<hz;k++,p++){double e=k*kz,k2=ab+e*e;F q=k2==0||ny?0:-nrm/k2*(1-gg*gz[k]);re[p]*=q;im[p]*=q;}}}
  fxy(re,im,n,hz,&Pn,-1);zi(re,im,rho,(long)n*n,&Zn);grad(rho,ff,n,nz,cx,cz);}
static void kc(const F*G,int N,int Z,F s,F sz,F x0,F y0,F al,F be){int mx=N-1,mz=Z-1;long nyz=(long)N*Z;F ox=64*N,oz=16*Z;for(long p=0;p<MC;p++){F X_=(x[p]-x0)*s+ox,Y_=(y[p]-y0)*s+ox,Z_=zc[p]*sz+oz;int a=(int)X_,b=(int)Y_,c=(int)Z_;F f=X_-a,g=Y_-b,h=Z_-c;long a0=(a&mx)*nyz,a1=((a+1)&mx)*nyz,b0=(long)(b&mx)*Z,b1=(long)((b+1)&mx)*Z;int c0=c&mz,c1=(c+1)&mz;F F0=1-f,G0=1-g,H0=1-h;
    #define GV(i) (*(const v4*)(G+(i)*4))
    v4 w=GV(a0+b0+c0)*(F0*G0*H0)+GV(a0+b0+c1)*(F0*G0*h)+GV(a0+b1+c0)*(F0*g*H0)+GV(a0+b1+c1)*(F0*g*h)+GV(a1+b0+c0)*(f*G0*H0)+GV(a1+b0+c1)*(f*G0*h)+GV(a1+b1+c0)*(f*g*H0)+GV(a1+b1+c1)*(f*g*h);
    vx[p]=al*vx[p]+be*w[0];vy[p]=al*vy[p]+be*w[1];vz[p]=al*vz[p]+be*w[2];}}
EX void zdrift(double d){F h=d;for(long p=0;p<MC;p++){x[p]+=h*vx[p];y[p]+=h*vy[p];zc[p]+=h*vz[p];}}
/* 힘 한 번: 전체 판이 지금 자리에서. own이면 전체 판의 입자도 밀기 (abB, beB) */
EX void zgrav(int own,double alB,double beB,double alC,double beC){bk();if(own){bf(0);kick(alB,beB);}bf(1);kc(FF,NM,NZ,1,1,0,0,alC,beC);near_();kc(ff,n,nz,n/lb,(F)nz/NZ,qx0,qy0,1,beC);}
/* 지도: 이웃한 입자 넷이 만드는 얇은 막을 s×s로 나눠 뿌림 (Abel, Hahn & Kaehler 2012의 생각). 입자의 알갱이가 보이지 않고 겹치는 곳의 날카로운 주름이 살아남. x0, y0, win: 전체 판의 칸 */
EX void zmap(int N,double x0,double y0,double win,int s,double dD){memset(img,0,(long)N*N*4);F q=N/win,dd=dD,w=1,X0=x0,Y0=y0,LB=lb;for(int i=0;i<np;i++){int i1=(i+1)%np;F sx=i1?0:LB;for(int j=0;j<np;j++){int j1=(j+1)%np;F sy=j1?0:LB;long a=((long)i*np+j)*pz,b=((long)i1*np+j)*pz,c=((long)i*np+j1)*pz,e=((long)i1*np+j1)*pz;
    for(int k=0;k<pz;k++){F ax=x[a+k]+dd*vx[a+k],ay=y[a+k]+dd*vy[a+k],bx=x[b+k]+dd*vx[b+k]+sx-ax,by=y[b+k]+dd*vy[b+k]-ay,qx=x[c+k]+dd*vx[c+k]-ax,qy=y[c+k]+dd*vy[c+k]+sy-ay,ex=x[e+k]+dd*vx[e+k]+sx-ax-bx-qx,ey=y[e+k]+dd*vy[e+k]+sy-ay-by-qy;ax-=X0;ay-=Y0;
      for(int u=0;u<s;u++)for(int v=0;v<s;v++){F U=(u+.5f)/s,V=(v+.5f)/s,px=(ax+U*bx+V*qx+U*V*ex)*q-.5f,py=(ay+U*by+V*qy+U*V*ey)*q-.5f;if(!(px>=0&&py>=0&&px<N-1.01f&&py<N-1.01f))continue;int I=(int)px,J=(int)py;F f=px-I,g=py-J;F*A=img+(long)J*N+I;A[0]+=w*(1-f)*(1-g);A[1]+=w*f*(1-g);A[N]+=w*(1-f)*g;A[N+1]+=w*f*g;}}}}}
/* 멀리: 2차원 푸리에 변환 */
static Plan Pf;static F*fa;static int Nf;
EX F*f_init(int N){Nf=N;Pf=plan(N);fa=al((long)N*N*8);return fa;}
EX void f_run(double dir){long N=Nf;F*a=fa,*b=fa+N*N;for(long c=0;c<N;c+=64)fft(a+c,b+c,N,N-c<64?N-c:64,&Pf,dir);
  /* 줄 방향: 64줄씩 옆으로 돌려 한꺼번에 */
  static F ta[64*4096],tb[64*4096];for(long r=0;r<N;r+=64){long m=N-r<64?N-r:64;for(long k=0;k<m;k++){const F*p=a+(r+k)*N,*q=b+(r+k)*N;for(long j=0;j<N;j++){ta[j*m+k]=p[j];tb[j*m+k]=q[j];}}fft(ta,tb,m,m,&Pf,dir);for(long k=0;k<m;k++){F*p=a+(r+k)*N,*q=b+(r+k)*N;for(long j=0;j<N;j++){p[j]=ta[j*m+k];q[j]=tb[j*m+k];}}}}
/* 멀리: 판을 두께 방향으로 고르다고 보고 2차원으로 푸는 중력 (자리 단위: 칸) */
static F*px_,*py_,*ux,*uy;
EX F*f_x(void){return px_;}EX F*f_y(void){return py_;}EX F*f_u(void){return ux;}EX F*f_v(void){return uy;}
EX int f_pm(void){long N=Nf;if(uy)return 1;px_=al(N*N*4);py_=al(N*N*4);ux=al(N*N*4);uy=al(N*N*4);return uy!=0;}
static void fdrift(F h){long N=(long)Nf*Nf;for(long p=0;p<N;p++){px_[p]+=h*ux[p];py_[p]+=h*uy[p];}}
EX void f_step(double h,double al_,double be_){long N=Nf,NN=N*N;int m=N-1;F*a=fa,*b=fa+NN,of=16*N;F al=al_,be=be_;fdrift(h);memset(a,0,NN*8);
  for(long p=0;p<NN;p++){F x=px_[p]+of,y=py_[p]+of;int i=(int)x,j=(int)y;F f=x-i,g=y-j;long i0=(i&m)*N,i1=((i+1)&m)*N;int j0=j&m,j1=(j+1)&m;a[i0+j0]+=(1-f)*(1-g);a[i0+j1]+=(1-f)*g;a[i1+j0]+=f*(1-g);a[i1+j1]+=f*g;}
  f_run(1);double kf=2*PI/N;F nm=1.0/NN;for(long i=0,p=0;i<N;i++){F A=(i<N/2?i:i-N)*kf;for(long j=0;j<N;j++,p++){F B=(j<N/2?j:j-N)*kf,k2=A*A+B*B;if(k2==0||i==N/2||j==N/2){a[p]=b[p]=0;continue;}F w=nm/k2,r=a[p]*w,q=b[p]*w;a[p]=-A*q-B*r;b[p]=A*r-B*q;}}
  f_run(-1);for(long p=0;p<NN;p++){F x=px_[p]+of,y=py_[p]+of;int i=(int)x,j=(int)y;F f=x-i,g=y-j;long i0=(i&m)*N,i1=((i+1)&m)*N;int j0=j&m,j1=(j+1)&m;F w0=(1-f)*(1-g),w1=(1-f)*g,w2=f*(1-g),w3=f*g;ux[p]=al*ux[p]+be*(w0*a[i0+j0]+w1*a[i0+j1]+w2*a[i1+j0]+w3*a[i1+j1]);uy[p]=al*uy[p]+be*(w0*b[i0+j0]+w1*b[i0+j1]+w2*b[i1+j0]+w3*b[i1+j1]);}
  fdrift(h);}
