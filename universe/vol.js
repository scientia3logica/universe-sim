/* =====================================================================
   결말 3D의 입체 우주 거미줄: 암흑 시대의 안개 → 재이온화의 거품 → 오늘날의 거미줄 → 대붕괴·대파열
   이 파일은 "이 우주의 일생"을 처음 열 때만 받음. 시뮬레이션의 계산에는 손대지 않음

   계산(core, 작업자 스레드): 500 × 500 × 125 Mpc 판에 입자 약 177만 개(192 × 192 × 48)를 놓고 본 화면의 거미줄(PHYS.webGen)과
     같은 방법으로 중력 계산. 가운데 층(두께 15.6 Mpc)의 처음 요동은 본 화면이 쓴 요동과 똑같게 맞춤 (구속 실현: Hoffman & Ribak 1991)
     → 이번 우주의 지도를 위아래로 이어 붙인 입체. 은하는 본 화면에서 제가 자라난 그 물질을 따라감
   그리기(view, WebGL2): 밀도 덩어리를 빛줄기마다 훑어 더함. 판을 이 우주의 공간 모양(닫힌 = 구면 · 평탄 = 평면 · 열린 = 말안장)을 따라 휘게 함
   ===================================================================== */
const VOL=(()=>{
'use strict';
/* ---------- 계산: 작업자 스레드와 시험에서 같은 함수를 씀 ----------
   o: {N, Nz, box, web(본 화면 거미줄의 부탁), seed, D0, st:[{D, k:'R'|'P'|'E', max, sm}], cap, gal(은하가 붙은 입자의 번호)}
   post(m): {k:'L'} 처음 요동 · {k:'R'} 재이온화 무렵 · {k:'Q'} 이온화되는 차례 · {k:'P'} 오늘날 · {k:'E'} 마지막 */
function core(PHYS,o,post){
  const TAU=2*Math.PI,{N,Nz,box:L}=o,M=Nz>>1,cell=L/N,T=cell*Nz,NN=N*N,N3=NN*Nz,H=NN*M,BL=32;
  /* 길이가 2의 거듭제곱이거나 그 세 배인 푸리에 변환 (여러 줄을 한꺼번에) */
  const plan=n=>{if(n%3)return{n,p:PHYS.fftPlan(n)};const q=n/3,c=new Float64Array(n),s=new Float64Array(n);for(let i=0;i<n;i++){c[i]=Math.cos(TAU*i/n);s[i]=Math.sin(TAU*i/n);}return{n,q,c,s,p:PHYS.fftPlan(q),A:new Float32Array(n*128),B:new Float32Array(n*128)};};
  const fft=(re,im,off,st,m,P,dir)=>{if(!P.q){PHYS.fftMany(re,im,off,st,m,P.p,dir);return;}const {q,c,s,A,B}=P,h3=Math.sqrt(0.75);
    for(let r=0;r<3;r++)for(let j=0;j<q;j++){let a=off+(3*j+r)*st,d=(r*q+j)*m;for(let k=0;k<m;k++,a++,d++){A[d]=re[a];B[d]=im[a];}}
    for(let r=0;r<3;r++)PHYS.fftMany(A,B,r*q*m,m,m,P.p,dir);
    for(let j=0;j<q;j++){const c1=c[j],s1=-dir*s[j],c2=c[2*j],s2=-dir*s[2*j];let d0=j*m,d1=(q+j)*m,d2=(2*q+j)*m,a=off+j*st,b=a+q*st,e=b+q*st;
      for(let k=0;k<m;k++,d0++,d1++,d2++,a++,b++,e++){const br=A[d1]*c1-B[d1]*s1,bi=A[d1]*s1+B[d1]*c1,cr=A[d2]*c2-B[d2]*s2,ci=A[d2]*s2+B[d2]*c2,tr=br+cr,ti=bi+ci,ur=A[d0]-0.5*tr,ui=B[d0]-0.5*ti,vr=dir*h3*(bi-ci),vi=-dir*h3*(br-cr);
        re[a]=A[d0]+tr;im[a]=B[d0]+ti;re[b]=ur+vr;im[b]=ui+vi;re[e]=ur-vr;im[e]=ui-vi;}}};
  const PN=plan(N),PM=plan(M),br=new Float32Array(M*BL),bi=new Float32Array(M*BL),tc=new Float64Array(M),ts=new Float64Array(M);for(let k=0;k<M;k++){tc[k]=Math.cos(TAU*k/Nz);ts[k]=Math.sin(TAU*k/Nz);}
  const xy=(re,im,d)=>{const w=N*M;for(let c=0;c<w;c+=128)fft(re,im,c,w,Math.min(128,w-c),PN,d);for(let x=0;x<N;x++)fft(re,im,x*w,M,M,PN,d);};
  /* 실수 격자 [x][y][z] ↔ 반쪽 스펙트럼 [kx][ky][kz = 0 ~ M−1] (kz의 나이퀴스트 성분은 버림) */
  const fwd=(r,re,im)=>{for(let l=0;l<NN;l+=BL){for(let j=0;j<BL;j++){let p=(l+j)*Nz;for(let k=0,q=j;k<M;k++,q+=BL){br[q]=r[p++];bi[q]=r[p++];}}fft(br,bi,0,BL,BL,PM,1);
      for(let j=0;j<BL;j++){const e=(l+j)*M;for(let k=0;k<M;k++){const a=k*BL+j,b=(k?M-k:0)*BL+j,xr=0.5*(br[a]+br[b]),xi=0.5*(bi[a]-bi[b]),yr=0.5*(bi[a]+bi[b]),yi=0.5*(br[b]-br[a]),c=tc[k],s=-ts[k];re[e+k]=xr+yr*c-yi*s;im[e+k]=xi+yr*s+yi*c;}}}
    xy(re,im,1);};
  const inv=(re,im,r)=>{xy(re,im,-1);for(let l=0;l<NN;l+=BL){for(let j=0;j<BL;j++){const e=(l+j)*M;for(let k=0;k<M;k++){const a=e+k,ar=re[a],ai=k?im[a]:0,br1=k?re[e+M-k]:0,bi1=k?-im[e+M-k]:0,dr=ar-br1,di=ai-bi1,c=tc[k],s=ts[k];br[k*BL+j]=ar+br1-(dr*s+di*c);bi[k*BL+j]=ai+bi1+(dr*c-di*s);}}
      fft(br,bi,0,BL,BL,PM,-1);for(let j=0;j<BL;j++){let p=(l+j)*Nz;for(let k=0,q=j;k<M;k++,q+=BL){r[p++]=br[q];r[p++]=bi[q];}}}};
  /* ① 백색 잡음 × √P(k). 판의 두께가 유한하므로 kz 쪽은 창함수로 평균한 세기를 씀 (PHYS.webGen과 같은 방법) */
  let sd=o.seed|0;const rand=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^(sd>>>15),1|sd);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
  const rho=new Float32Array(N3),re=new Float32Array(H),im=new Float32Array(H),hr=new Float32Array(H),hi=new Float32Array(H),kf=TAU/L,kz=TAU/T;
  for(let i=0;i<N3;i+=2){const u=Math.sqrt(-2*Math.log(1-rand())),v=TAU*rand();rho[i]=u*Math.cos(v);rho[i+1]=u*Math.sin(v);}fwd(rho,re,im);
  const [t0,td,lp]=o.web.tab,mt=lp.length-1,P=k=>{const x=(Math.log(k)-t0)/td,i=Math.min(mt-1,Math.max(0,Math.floor(x)));return Math.exp(lp[i]+(lp[i+1]-lp[i])*(x-i));};
  const kx=new Float64Array(N);for(let i=0;i<N;i++)kx[i]=(i<=N/2?i:i-N)*kf;
  const NL=120,l0=Math.log(kf*0.9),dl=(Math.log(0.75*N*kf)-l0)/NL,amp=1/Math.sqrt(N3*L*L*T),tb=[];
  for(let q=0;q<M;q++){const w=[],c=q*kz;for(let i=0;i<=NL;i++){const kp=Math.exp(l0+i*dl);let s=0,n=0;for(let j=-40;j<=40;j++){const u=j/40*6*Math.PI/T,x=u*T/2,W=Math.abs(x)<1e-6?1:Math.pow(Math.sin(x)/x,2),k=Math.hypot(kp,c+u);s+=W*P(k);n+=W;}w.push(Math.sqrt(s/n)*amp);}tb.push(w);}
  const am=(kp,q)=>{if(!(kp>0))kp=Math.exp(l0);const x=(Math.log(kp)-l0)/dl,i=Math.min(NL-1,Math.max(0,Math.floor(x))),w=tb[q];return w[i]+(w[i+1]-w[i])*Math.max(0,x-i);};
  /* ② 가운데 층의 요동을 본 화면의 것에 맞춤: 층의 평균 Σ W(kz)·δ(k)가 본 화면의 값과 같아지도록, 세기에 비례해 고르게 나눠 고침 */
  const W0=PHYS.webRun(Object.assign({},o.web,{k0:1})),NR=W0.nx,Ts=500/NR*W0.nz,ws=[];for(let q=0;q<M;q++){const x=q*kz*Ts/2;ws.push(x<1e-6?1:Math.sin(x)/x);}
  const cr=new Float32Array(NN),ci=new Float32Array(NN),A=new Float64Array(M),neg=i=>i?N-i:0;
  for(let i=0,p=0;i<N;i++)for(let j=0;j<N;j++){const kp=Math.hypot(kx[i],kx[j]);for(let q=0;q<M;q++,p++){const a=i||j||q?am(kp,q):0;re[p]*=a;im[p]*=a;}}
  for(let i=0,e=0;i<N;i++)for(let j=0;j<N;j++,e++){const p=e*M,n=(neg(i)*N+neg(j))*M,a=((i<=N/2?i:i-N)+NR)%NR,b=((j<=N/2?j:j-N)+NR)%NR,r=(a*NR+b)*4;let sr=re[p],si=im[p];for(let q=1;q<M;q++){sr+=ws[q]*(re[p+q]+re[n+q]);si+=ws[q]*(im[p+q]-im[n+q]);}cr[e]=W0.re[r]-sr;ci[e]=W0.im[r]-si;}
  for(let i=0,e=0;i<N;i++)for(let j=0;j<N;j++,e++){if(!e||i===N/2||j===N/2)continue;const kp=Math.hypot(kx[i],kx[j]);let s=0;for(let q=0;q<M;q++){const a=am(kp,q);A[q]=a*a*ws[q];s+=(q?2:1)*A[q]*ws[q];}for(let q=0,p=e*M;q<M;q++,p++){re[p]+=A[q]/s*cr[e];im[p]+=A[q]/s*ci[e];}}
  re[0]=im[0]=0;
  /* ③ 처음 요동(D = 1의 선형 밀도장). 화면에는 로그 정규 분포로 바꿔 요동만 크게 키워 그림 */
  const st8=(O,n)=>{let s=0;for(let i=0;i<n;i+=7)s+=O[i];return s/Math.ceil(n/7)/255;};
  {const R=1.1*cell;for(let i=0,p=0;i<N;i++)for(let j=0;j<N;j++){const ij=kx[i]*kx[i]+kx[j]*kx[j];for(let q=0;q<M;q++,p++){const w=Math.exp(-0.5*(ij+q*q*kz*kz)*R*R);hr[p]=re[p]*w;hi[p]=im[p]*w;}}inv(hr,hi,rho);let s=0;for(let i=0;i<N3;i++)s+=rho[i]*rho[i];s=Math.sqrt(s/N3)||1;
    const O=new Uint8Array(N3),lm=255/Math.log(161);for(let i=0;i<N3;i++)O[i]=Math.min(255,Math.log(1+4*Math.exp(0.42*rho[i]/s-0.088))*lm+0.5);post({k:'L',d:O,n:N,nz:Nz,m:st8(O,N3)},[O.buffer]);}
  /* ④ 중력 계산: 시간 변수는 성장 인자 D. 젤도비치 해를 지키는 드리프트-킥-드리프트 (PHYS.webGen과 같은 식) */
  const FX=new Float32Array(N3),FY=new Float32Array(N3),FZ=new Float32Array(N3);
  const force=nr=>{for(let c=0;c<3;c++){for(let i=0,p=0;i<N;i++)for(let j=0;j<N;j++){const a=kx[i],b=kx[j],ij=a*a+b*b,ny=i===N/2||j===N/2;for(let q=0;q<M;q++,p++){const e=q*kz,k2=ij+e*e;if(k2===0||ny){hr[p]=hi[p]=0;continue;}const f=(c===0?a:c===1?b:e)*nr/k2;hr[p]=-f*im[p];hi[p]=f*re[p];}}inv(hr,hi,c===0?FX:c===1?FY:FZ);}};
  force(1);const X=new Float32Array(N3),Y=new Float32Array(N3),Z=new Float32Array(N3),vx=new Float32Array(N3),vy=new Float32Array(N3),vz=new Float32Array(N3),ic=1/cell;let D=o.D0;
  for(let p=0;p<N3;p++){vx[p]=FX[p]*ic;vy[p]=FY[p]*ic;vz[p]=FZ[p]*ic;X[p]=vx[p]*D;Y[p]=vy[p]*D;Z[p]=vz[p]*D;} /* X, Y, Z = 처음 자리에서 옮겨 간 거리 (격자 칸) */
  const mkW=(n,k)=>{const w=new Uint16Array(n*(2*k+1)+2);for(let i=0;i<w.length;i++)w[i]=i%n;return w;},K=8,WX=mkW(N,K),WZ=mkW(Nz,K),BX=K*N,BZ=K*Nz,mxs=BX-2,mzs=BZ-2,lim=(v,m)=>v>m?m:v<-m?-m:v;
  const dep=()=>{rho.fill(0);for(let i=0,p=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<Nz;k++,p++){const x=X[p]+i+BX,y=Y[p]+j+BX,z=Z[p]+k+BZ,a=x|0,b=y|0,c=z|0,f=x-a,g=y-b,h=z-c,a0=WX[a]*N,a1=WX[a+1]*N,b0=WX[b],b1=WX[b+1],c0=WZ[c],c1=WZ[c+1],i0=(a0+b0)*Nz,i1=(a0+b1)*Nz,i2=(a1+b0)*Nz,i3=(a1+b1)*Nz,F=1-f,G=1-g,q=1-h,w0=F*G,w1=F*g,w2=f*G,w3=f*g;
      rho[i0+c0]+=w0*q;rho[i0+c1]+=w0*h;rho[i1+c0]+=w1*q;rho[i1+c1]+=w1*h;rho[i2+c0]+=w2*q;rho[i2+c1]+=w2*h;rho[i3+c0]+=w3*q;rho[i3+c1]+=w3*h;}};
  const step=d1=>{const d0=D,h=0.5*(d1-d0),dm=0.5*(d0+d1);for(let p=0;p<N3;p++){X[p]+=h*vx[p];Y[p]+=h*vy[p];Z[p]+=h*vz[p];}dep();fwd(rho,re,im);force(1/N3);const al=Math.pow(d0/d1,1.5),be=(1-al)*ic/dm;
    for(let i=0,p=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<Nz;k++,p++){const x=X[p]+i+BX,y=Y[p]+j+BX,z=Z[p]+k+BZ,a=x|0,b=y|0,c=z|0,f=x-a,g=y-b,q=z-c,a0=WX[a]*N,a1=WX[a+1]*N,b0=WX[b],b1=WX[b+1],c0=WZ[c],c1=WZ[c+1],j0=(a0+b0)*Nz,j1=(a0+b1)*Nz,j2=(a1+b0)*Nz,j3=(a1+b1)*Nz,F=1-f,G=1-g,Q=1-q,
      u0=F*G,u1=F*g,u2=f*G,u3=f*g,w0=u0*Q,w1=u0*q,w2=u1*Q,w3=u1*q,w4=u2*Q,w5=u2*q,w6=u3*Q,w7=u3*q,i0=j0+c0,i1=j0+c1,i2=j1+c0,i3=j1+c1,i4=j2+c0,i5=j2+c1,i6=j3+c0,i7=j3+c1;
      const ux=al*vx[p]+be*(FX[i0]*w0+FX[i1]*w1+FX[i2]*w2+FX[i3]*w3+FX[i4]*w4+FX[i5]*w5+FX[i6]*w6+FX[i7]*w7),uy=al*vy[p]+be*(FY[i0]*w0+FY[i1]*w1+FY[i2]*w2+FY[i3]*w3+FY[i4]*w4+FY[i5]*w5+FY[i6]*w6+FY[i7]*w7),uz=al*vz[p]+be*(FZ[i0]*w0+FZ[i1]*w1+FZ[i2]*w2+FZ[i3]*w3+FZ[i4]*w4+FZ[i5]*w5+FZ[i6]*w6+FZ[i7]*w7);
      vx[p]=ux;vy[p]=uy;vz[p]=uz;X[p]=lim(X[p]+h*ux,mxs);Y[p]=lim(Y[p]+h*uy,mxs);Z[p]=lim(Z[p]+h*uz,mzs);}D=d1;};
  /* ⑤ 밀도 덩어리: 이웃한 입자 사이를 이어 (한 입자마다 8점) 두 배 촘촘한 격자에 담음 → 성긴 곳은 넓게, 빽빽한 곳은 촘촘하게 고름 → 로그 눈금 8비트 */
  const Mx=2*N,Mz=2*Nz;
  function fine(){const R=new Uint16Array(Mx*Mx*Mz),VX=mkW(Mx,K),VZ=mkW(Mz,K),ax=K*Mx+0.5,az=K*Mz+0.5,put=(x,y,z)=>{R[(VX[x|0]*Mx+VX[y|0])*Mz+VZ[z|0]]++;};
    for(let i=0;i<N;i++){const i0=i*N,i1=(i+1<N?i+1:0)*N,bx=2*i+ax;for(let j=0;j<N;j++){const j1=j+1<N?j+1:0,a=(i0+j)*Nz,b=(i0+j1)*Nz,c=(i1+j)*Nz,d=(i1+j1)*Nz,by=2*j+ax;for(let k=0;k<Nz;k++){const k1=k+1<Nz?k+1:0,bz=2*k+az,
        x0=X[a+k],x1=X[a+k1],x2=X[b+k],x3=X[b+k1],x4=X[c+k],x5=X[c+k1],x6=X[d+k],x7=X[d+k1],y0=Y[a+k],y1=Y[a+k1],y2=Y[b+k],y3=Y[b+k1],y4=Y[c+k],y5=Y[c+k1],y6=Y[d+k],y7=Y[d+k1],z0=Z[a+k],z1=Z[a+k1],z2=Z[b+k],z3=Z[b+k1],z4=Z[c+k],z5=Z[c+k1],z6=Z[d+k],z7=Z[d+k1];
        put(bx+2*x0,by+2*y0,bz+2*z0);put(bx+x0+x1,by+y0+y1,bz+1+z0+z1);put(bx+x0+x2,by+1+y0+y2,bz+z0+z2);put(bx+0.5*(x0+x1+x2+x3),by+1+0.5*(y0+y1+y2+y3),bz+1+0.5*(z0+z1+z2+z3));put(bx+1+x0+x4,by+y0+y4,bz+z0+z4);put(bx+1+0.5*(x0+x1+x4+x5),by+0.5*(y0+y1+y4+y5),bz+1+0.5*(z0+z1+z4+z5));
        put(bx+1+0.5*(x0+x2+x4+x6),by+1+0.5*(y0+y2+y4+y6),bz+0.5*(z0+z2+z4+z6));put(bx+1+0.25*(x0+x1+x2+x3+x4+x5+x6+x7),by+1+0.25*(y0+y1+y2+y3+y4+y5+y6+y7),bz+1+0.25*(z0+z1+z2+z3+z4+z5+z6+z7));}}}
    return R;}
  function pack(R,max){const r0=0.25,lm=255/Math.log(1+max/r0),P2=Mx*Mz,C2=N*Nz,up=(i,n)=>i+1<n?i+1:0,dn=(i,n)=>i?i-1:n-1;
    let c=new Float32Array(N3);for(let x=0,p=0;x<N;x++)for(let y=0;y<N;y++)for(let z=0;z<Nz;z++,p++){const a=(2*x*Mx+2*y)*Mz+2*z,b=a+Mz,d=a+P2,e=d+Mz;c[p]=0.125*(R[a]+R[a+1]+R[b]+R[b+1]+R[d]+R[d+1]+R[e]+R[e+1]);}
    const t3=new Float32Array(N3),bl=s=>{for(let q=0;q<N3;q+=Nz)for(let z=0;z<Nz;z++)t3[q+z]=0.25*s[q+dn(z,Nz)]+0.5*s[q+z]+0.25*s[q+up(z,Nz)];
      for(let x=0;x<N;x++)for(let y=0;y<N;y++){const q=(x*N+y)*Nz,a=(x*N+dn(y,N))*Nz,b=(x*N+up(y,N))*Nz;for(let z=0;z<Nz;z++)s[q+z]=0.25*t3[a+z]+0.5*t3[q+z]+0.25*t3[b+z];}
      for(let x=0;x<N;x++){const q=x*C2,a=dn(x,N)*C2,b=up(x,N)*C2;for(let i=0;i<C2;i++)t3[q+i]=0.25*s[a+i]+0.5*s[q+i]+0.25*s[b+i];}s.set(t3);};bl(c);bl(c);
    const O=new Uint8Array(Mx*P2),G=[0,1,2].map(()=>new Float32Array(P2)),t=new Float32Array(P2),cp=new Float32Array(C2),cz=new Float32Array(Nz);
    const load=(x,g)=>{const o0=x*P2;for(let q=0;q<P2;q+=Mz)for(let z=0,s=o0+q;z<Mz;z++)t[q+z]=0.25*R[s+dn(z,Mz)]+0.5*R[s+z]+0.25*R[s+up(z,Mz)];for(let y=0;y<Mx;y++){const q=y*Mz,a=dn(y,Mx)*Mz,b=up(y,Mx)*Mz;for(let z=0;z<Mz;z++)g[q+z]=0.25*t[a+z]+0.5*t[q+z]+0.25*t[b+z];}};
    load(Mx-1,G[2]);load(0,G[0]);let sum=0;
    for(let x=0;x<Mx;x++){load(up(x,Mx),G[(x+1)%3]);const g0=G[(x+2)%3],g1=G[x%3],g2=G[(x+1)%3],i=x>>1,j=x&1?up(i,N):dn(i,N);for(let k=0;k<C2;k++)cp[k]=0.75*c[i*C2+k]+0.25*c[j*C2+k];
      for(let y=0;y<Mx;y++){const a=(y>>1)*Nz,b=(y&1?up(y>>1,N):dn(y>>1,N))*Nz;for(let z=0;z<Nz;z++)cz[z]=0.75*cp[a+z]+0.25*cp[b+z];const q=y*Mz,e=x*P2+q;
        for(let z=0;z<Mz;z++){const u=z>>1,cc=0.75*cz[u]+0.25*cz[z&1?up(u,Nz):dn(u,Nz)],f=0.25*g0[q+z]+0.5*g1[q+z]+0.25*g2[q+z];let w=(cc-0.45)/1.6;w=w<0?0:w>1?1:w;const v=Math.log(1+(cc+(f-cc)*w)/r0)*lm+0.5;sum+=O[e+z]=v>255?255:v;}}}
    /* 네 칸마다의 최댓값: 빈 곳을 성큼성큼 건너뛸 때 씀 (둘레 두 칸까지 봄) */
    const Ax=Mx>>2,Az=Mz>>2,m1=new Uint8Array(Mx*Mx*Az),m2=new Uint8Array(Mx*Ax*Az),X4=new Uint8Array(Ax*Ax*Az);
    for(let l=0;l<Mx*Mx;l++)for(let k=0;k<Az;k++){let m=0;for(let d=-2;d<6;d++){const v=O[l*Mz+(4*k+d+Mz)%Mz];if(v>m)m=v;}m1[l*Az+k]=m;}
    for(let x=0;x<Mx;x++)for(let y=0;y<Ax;y++)for(let d=-2;d<6;d++){const s=(x*Mx+(4*y+d+Mx)%Mx)*Az,e=(x*Ax+y)*Az;for(let k=0;k<Az;k++)if(m1[s+k]>m2[e+k])m2[e+k]=m1[s+k];}
    for(let x=0;x<Ax;x++)for(let d=-2;d<6;d++){const s=((4*x+d+Mx)%Mx)*Ax*Az,e=x*Ax*Az;for(let k=0;k<Ax*Az;k++)if(m2[s+k]>X4[e+k])X4[e+k]=m2[s+k];}
    return{d:O,x:X4,n:Mx,nz:Mz,m:sum/O.length/255,mz:st8(O,O.length)};}
  /* ⑥ 은하: 본 화면에서 붙어 있던 입자의 처음 자리(256 × 256 × 8 격자)를 찾아, 이 계산에서 그 자리의 물질이 옮겨 간 곳에 놓음 (Mpc, z는 가운데 층에서의 높이) */
  const GL=o.gal||[],gp=new Float32Array(GL.length*3);for(let i=0;i<GL.length;i++){const n=W0.pick[GL[i]],s=500/NR;gp[i*3]=Math.floor(n/(NR*8))*s;gp[i*3+1]=(Math.floor(n/8)%NR)*s;gp[i*3+2]=(n%8-3.5)*s;}
  const gals=()=>{const O=new Float32Array(gp.length);for(let g=0;g<gp.length;g+=3){const x=gp[g]*ic,y=gp[g+1]*ic,z=gp[g+2]*ic+Nz,a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),f=x-a,e=y-b,h=z-c;let sx=0,sy=0,sz=0;for(let q=0;q<8;q++){const u=q&1,v=q>>1&1,w=q>>2,p=(((a+u)%N)*N+(b+v)%N)*Nz+(c+w)%Nz,W=(u?f:1-f)*(v?e:1-e)*(w?h:1-h);sx+=W*X[p];sy+=W*Y[p];sz+=W*Z[p];}
      O[g]=gp[g]+sx*cell;O[g+1]=gp[g+1]+sy*cell;const zz=gp[g+2]+sz*cell;O[g+2]=zz-T*Math.round(zz/T);}return O;};
  /* ⑦ 재이온화 차례: 둘레 R 안에서 별을 만들 만큼 무너진 물질의 비율이 문턱을 넘는 순서 (0 = 가장 먼저). 본 화면(GX.ionMap)의 3차원판 */
  function ion(sm){const E=new Float32Array(N3),T3=new Float32Array(N3),F=new Float32Array(N3).fill(1e9),V=new Float32Array(N3),C2=N*Nz;
    const box=(S,O,n,st,m,nb,sb,r)=>{const w=1/(2*r+1),v=new Float32Array(m),md=i=>((i%n)+n)%n;for(let b=0;b<nb;b++){const o0=b*sb;v.fill(0);for(let i=-r;i<=r;i++){const q=o0+md(i)*st;for(let k=0;k<m;k++)v[k]+=S[q+k];}for(let i=0;i<n;i++){const q=o0+i*st,a=o0+md(i+r+1)*st,c=o0+md(i-r)*st;for(let k=0;k<m;k++){O[q+k]=v[k]*w;v[k]+=S[a+k]-S[c+k];}}}};
    const boxZ=(S,O,r)=>{const w=1/(2*r+1),md=i=>((i%Nz)+Nz)%Nz;for(let q=0;q<N3;q+=Nz){let u=0;for(let i=-r;i<=r;i++)u+=S[q+md(i)];for(let i=0;i<Nz;i++){O[q+i]=u*w;u+=S[q+md(i+r+1)]-S[q+md(i-r)];}}};
    const b3=(S,O,r)=>{boxZ(S,O,r);box(O,T3,N,Nz,Nz,N,C2,r);box(T3,O,N,C2,C2,1,0,r);};let last=0;
    for(let R=44;R>1.6;R/=1.38){const r=Math.round(R/cell*0.62);if(r<1||r===last)continue;last=r;b3(rho,E,r);b3(E,V,r);let q=0;for(let i=0;i<N3;i++){const d=V[i]-1;q+=d*d;}q/=N3;const k=1/Math.sqrt(2*Math.max(sm*sm-q,0.05*sm*sm));for(let i=0;i<N3;i++){const f=(2.686-V[i])*k;if(f<F[i])F[i]=f;}}
    b3(F,E,1);let a=1e9,b=-1e9;for(let i=0;i<N3;i++){const q=E[i];if(q<a)a=q;if(q>b)b=q;}const n=8192,h=new Float32Array(n+1),k=n/Math.max(b-a,1e-9);for(let i=0;i<N3;i++)h[Math.min(n-1,(E[i]-a)*k|0)+1]++;for(let i=0;i<n;i++)h[i+1]+=h[i];
    const O=new Uint8Array(N3);for(let i=0;i<N3;i++){const u=(E[i]-a)*k,j=Math.min(n-1,u|0);O[i]=255*(h[j]+(h[j+1]-h[j])*Math.min(1,u-j))/N3+0.5;}return O;}
  for(const s of o.st){if(s.D>D*1.001){const n=Math.max(1,Math.ceil((s.D-D)/o.dD-0.05)),d0=D;for(let i=1;i<=n;i++)step(d0+(s.D-d0)*i/n);}
    const v=pack(fine(),s.max),g=gals();v.k=s.k;v.g=g;v.D=D;post(v,[v.d.buffer,v.x.buffer,g.buffer]);if(s.k==='R'&&s.sm){dep();const q=ion(s.sm*D);post({k:'Q',d:q,n:N,nz:Nz},[q.buffer]);}
    if(o.probe)o.probe(s,{X,Y,Z,N,Nz,cell,rho,dep});}
}
/* ---------- 작업자 스레드 ---------- */
/* src = phys.js의 원문. 만들어지는 대로 cb에 넘기고, 다 끝나면 {k:'end'}, 못 하면 {k:'fail'} */
function start(src,o,cb){let w=null,url='',on=true;const stop=()=>{if(!on)return;on=false;try{if(w)w.terminate();URL.revokeObjectURL(url);}catch(e){}};
  try{url=URL.createObjectURL(new Blob([src+'\nconst core='+core.toString()+';\nonmessage=e=>{core(PHYS,e.data,(m,t)=>postMessage(m,t));postMessage({k:"end"});};'],{type:'text/javascript'}));w=new Worker(url);}catch(e){on=false;return null;}
  w.onmessage=e=>{if(!on)return;if(e.data.k==='end')stop();cb(e.data);};w.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();if(!on)return;stop();cb({k:'fail'});};w.postMessage(o);return{stop};}
/* ---------- 그리기 (WebGL2) ----------
   화면의 점마다 빛줄기를 판 속으로 보내, 지나는 곳의 밀도를 빛과 가림으로 바꿔 더함. 길이의 단위 = 보여 주는 영역의 반지름 */
const VERT=`#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const FRAG=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
uniform sampler3D tA,tB,tQ,tX,tY; /* 밀도 두 시대(A → B), 이온화되는 차례, X·Y = A·B를 네 칸마다 묶은 최댓값 */
uniform sampler2D tL;             /* 밀도 → 빛과 가림. 줄 0·1 = A·B의 빛깔, 줄 2 = 중성 수소 안개 */
uniform vec4 uR,uC,uG,uH,uO,uM,uI,uS,uJ;
/* uR: 화면 가운데 x·y, 초점 거리(px), 카메라까지의 거리 · uC: 도는 각과 내려다보는 각의 cos·sin
   uG: 휜 정도(닫힌 θ, 열린 k), 눈금, 구 중심의 깊이, 구의 반지름 · uH: 판의 반 두께, 가장자리 시작, 가장자리의 들쭉날쭉함, 모양(0 평탄 1 닫힌 2 열린)
   uO: 영역 가운데의 자리 x·y(상자 = 1), 반지름/상자, 반지름/두께 · uM: A → B 섞기, 밝기, 가림, 이온화된 비율 · uI: 안개, 거품 경계의 빛, 멀수록 어둡게, 평균 밀도의 눈금
   uS: 촘촘한 걸음, 성큼 걸음, 화면마다 다른 흔들림, A의 대비 · uJ: B의 대비 */
out vec4 o;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/* 휜 공간의 한 점 → 판 위의 자리 x·y와 판에서의 높이 */
vec3 loc(vec3 p){
  if(uH.w<.5)return p;
  if(uH.w<1.5){p.z+=uG.z;float r=length(p),s=length(p.xy);return vec3(p.xy*(atan(s,p.z)/(uG.x*max(s,1e-5))),(r-uG.w)/uG.y);}
  p/=uG.y;return vec3(p.xy,(p.z-.5*uG.x*(p.x*p.x-p.y*p.y))/sqrt(1.+uG.x*uG.x*dot(p.xy,p.xy)));}
vec2 sph(vec3 a,vec3 b,float r){float B=dot(a,b),h=B*B-dot(a,a)+r*r;if(h<=0.)return vec2(1.,-1.);h=sqrt(h);return vec2(-B-h,-B+h);}
void main(){
  o=vec4(0.,0.,0.,1.);
  vec2 q=(gl_FragCoord.xy-uR.xy)/uR.z;float c=uC.x,s=uC.y,ce=uC.z,se=uC.w;
  vec3 a=vec3(0.,-uR.w*ce,uR.w*se),b=normalize(vec3(q.x,ce+q.y*se,-se+q.y*ce));
  a=vec3(a.x*c+a.y*s,a.y*c-a.x*s,a.z);b=vec3(b.x*c+b.y*s,b.y*c-b.x*s,b.z);
  float H=uH.x;const float rm=1.05;vec2 t;
  if(uH.w<.5){vec2 z=(vec2(H,-H)-a.z)/(abs(b.z)<1e-5?-1e-5:b.z);float A=dot(b.xy,b.xy),B=dot(a.xy,b.xy),h=B*B-A*(dot(a.xy,a.xy)-rm*rm);if(h<=0.)return;h=sqrt(h);t=vec2(max(min(z.x,z.y),(-B-h)/A),min(max(z.x,z.y),(-B+h)/A));}
  else if(uH.w<1.5)t=sph(a+vec3(0.,0.,uG.z),b,uG.w+H*uG.y);
  else t=sph(a,b,uG.y*length(vec2(rm,.5*uG.x+H)));
  t.x=max(t.x,.05);if(t.y<=t.x)return;
  float d=t.x+uS.x*fract(ign(gl_FragCoord.xy)+uS.z),T=1.,near=uR.w-1.;vec3 acc=vec3(0.);vec3 xs=vec3(textureSize(tX,0));
  for(int i=0;i<230;i++){
    if(d>t.y||T<.02)break;
    vec3 p=loc(a+b*d);float ah=abs(p.z),ro=length(p.xy);
    if(ah>H){d+=max(uS.x,(ah-H)*uG.y*.75);continue;}
    if(ro>rm){d+=max(uS.y,(ro-rm)*uG.y*.5);continue;}
    vec3 u=vec3(p.z*uO.w+.5,uO.yx+p.yx*uO.z);ivec3 e=ivec3(fract(u)*xs);
    float mx=texelFetch(tX,e,0).r;if(uM.x>0.)mx=mix(mx,texelFetch(tY,e,0).r,uM.x);
    float ds=mix(uS.y,uS.x,smoothstep(.22,.46,mx)),w=0.;
    if(uI.x>0.){w=texture(tQ,u).r-uM.w;ds=mix(ds,uS.x,1.-smoothstep(.08,.16,abs(w)));}
    float lf=.42-texture(tX,u).r,fh=1.-smoothstep(.55,1.,ah/H),ed=(1.-smoothstep(uH.y,1.,ro+uH.z*lf))*(1.-smoothstep(.96,rm,ro))*(1.-smoothstep(.45,1.,ah/H+uH.z*2.2*lf))*fh*fh; /* 가장자리는 들쭉날쭉하게, 그러나 판의 끝에서는 반드시 0으로 (빽빽한 은하단이 칼로 자른 듯 끊기지 않게) */
    float kp=uH.w>.5&&uH.w<1.5?smoothstep(1.7,2.5,ro*uG.x):0.;ed*=1.-.4*kp; /* 구의 반대쪽 극에서는 지도가 한 점으로 모여 무늬가 길게 늘어나므로, 평균 밀도의 고른 빛으로 바꿈 (은하의 자리는 그대로) */
    if(ed>.003&&mx>.06){
      float v=mix(.3+(texture(tA,u).r-.3)*uS.w,uI.w,kp);vec4 L=texture(tL,vec2(v,.1666667));
      if(uM.x>0.){float y=mix(.3+(texture(tB,u).r-.3)*uJ.x,uI.w,kp);L=mix(L,texture(tL,vec2(y,.5)),uM.x);v=mix(v,y,uM.x);}
      if(uI.x>0.){float m=smoothstep(-1.,1.,w/.055);L=mix(L,texture(tL,vec2(v,.8333333))*uI.x,m);L.rgb+=vec3(.32,.56,1.)*(4.*m*(1.-m)*uI.y*(.15+1.4*v));}
      acc+=T*L.rgb*(ed*exp(-uI.z*(d-near))*uM.y*ds);T*=exp(-L.a*ed*uM.z*ds);}
    d+=ds;}
  o.rgb=1.-exp(-acc)+(ign(gl_FragCoord.xy+17.)-.5)/255.;
}`;
function view(){const cv=document.createElement('canvas');cv.width=cv.height=16;let gl=null,dead=false;
  try{gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:true});}catch(e){}if(!gl)return null;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();dead=true;});
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x;},P=gl.createProgram(),fs=sh(gl.FRAGMENT_SHADER,FRAG);gl.attachShader(P,sh(gl.VERTEX_SHADER,VERT));gl.attachShader(P,fs);gl.linkProgram(P);
  if(!gl.getProgramParameter(P,gl.LINK_STATUS)){console.warn('vol.js:',gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(P));return null;}
  const U={},UN=['uR','uC','uG','uH','uO','uM','uI','uS','uJ'],TN=['A','B','Q','X','Y'],T={},VA=gl.createVertexArray();for(const n of UN)U[n]=gl.getUniformLocation(P,n);gl.useProgram(P);TN.forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(P,'t'+k),i));gl.uniform1i(gl.getUniformLocation(P,'tL'),5);
  const par=(k,w)=>{for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,w],[gl.TEXTURE_WRAP_T,w]])gl.texParameteri(k,a,b);if(k===gl.TEXTURE_3D)gl.texParameteri(k,gl.TEXTURE_WRAP_R,w);};
  /* 덩어리 하나를 그래픽 메모리로. 배열의 차례 [x][y][z] → 그림의 (가로, 세로, 깊이) = (z, y, x) */
  const put=(n,d,m,mz)=>{if(!T[n])T[n]=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,T[n]);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);par(gl.TEXTURE_3D,gl.REPEAT);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,mz,m,m,0,gl.RED,gl.UNSIGNED_BYTE,d);};
  let lk='';const lut=(key,F)=>{if(lk===key)return;lk=key;const d=new Float32Array(256*3*4);F.forEach((f,j)=>{for(let i=0;i<256;i++)d.set(f(i/255),(j*256+i)*4);});if(!T.lut)T.lut=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,T.lut);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,256,3,0,gl.RGBA,gl.FLOAT,d);par(gl.TEXTURE_2D,gl.CLAMP_TO_EDGE);};
  const draw=o=>{if(dead||gl.isContextLost())return false;gl.viewport(0,0,o.w,o.h);gl.useProgram(P);gl.bindVertexArray(VA);gl.disable(gl.BLEND);
    TN.forEach((k,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_3D,T[o[k]]||T[o[k==='Y'?'X':'A']]);});gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,T.lut);for(const n of UN)gl.uniform4f(U[n],...o[n]);gl.drawArrays(gl.TRIANGLES,0,3);return true;};
  /* 그리기가 끝날 때까지 걸린 시간 (ms): 해상도를 고를 때 한 번 잼 */
  const wait=()=>{const b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);};
  const free=()=>{dead=true;for(const k in T){gl.deleteTexture(T[k]);delete T[k];}const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();cv.width=cv.height=1;};
  return{cv,put,lut,draw,wait,free,has:n=>!!T[n],get dead(){return dead||gl.isContextLost();},max:gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)};}
/* 밀도 v(로그 눈금 0 ~ 1) → [빛 빨강, 초록, 파랑, 가림]. 색은 눈으로 본 색이 아니라 물질의 밀도를 나타낸 색 */
const st=(a,b,x)=>{x=x<a?0:x>b?1:(x-a)/(b-a);return x*x*(3-2*x);};
const LOOK={
  /* 암흑 시대: 중성 수소의 21 cm 신호를 불씨 색으로 (w = 갓 식어 스스로 붉게 빛나던 정도) */
  lin:w=>v=>{const h=st(.10,.34,v)*.16+.015+.16*w,a=st(.32,.60,v)*5,b=st(.50,.85,v)*20;return[h+a+b,.18*h+.25*a+.38*b+.03*w,.12*h+.12*a+.16*b,.3*h+1.4*a+3*b];},
  ember:v=>{const h=st(.10,.34,v)*.16+.015,a=st(.33,.50,v)*5,b=st(.43,.62,v)*40,c=st(.55,.80,v)*110;return[h+a+b+c,.18*h+.26*a+.44*b+.74*c,.12*h+.12*a+.16*b+.42*c,.3*h+1.4*a+5*b+9*c];},
  /* 재이온화: 이온화된 곳(푸른빛 거미줄과 별이 태어나는 매듭)과 아직 중성인 안개 */
  ion:v=>{const h=st(.10,.36,v)*.10+.006,a=st(.33,.52,v)*3.2,b=st(.43,.66,v)*52,d=st(.60,.90,v)*200;return[.06*h+.14*a+.46*b+.9*d,.28*h+.38*a+.70*b+.96*d,h+a+b+d,.1*h+.3*a+2*b+5*d];},
  fog:v=>{const h=st(.10,.34,v)*.20+.03,a=st(.32,.48,v)*6,b=st(.43,.62,v)*34;return[h+a+b,.20*h+.27*a+.46*b,.14*h+.14*a+.18*b,.4*h+2.6*a+6*b];},
  /* 오늘날: 빈터(거의 검음) → 벽과 필라멘트(보라) → 은하단(희고 따뜻한 빛) */
  now:v=>{const h=st(.05,.24,v)*.55,a=st(.18,.38,v)*4.5,b=st(.36,.60,v)*26,c=st(.55,.80,v)*90,d=st(.72,1,v)*190;return[.012+.10*h+.16*a+.60*b+c+d,.018+.12*h+.15*a+.27*b+.62*c+.94*d,.050+.42*h+.62*a+.92*b+.34*c+.84*d,.15*a+1.2*b+4*c+8*d];},
  /* 대붕괴: 배경 복사에 달아오름 (k = 0 ~ 1). 보랏빛 거미줄 → 붉은빛 → 희게 달아오른 빛 */
  hot:k=>{const m=st(0,.45,k),q=k*k,N=LOOK.now;return v=>{const h=st(.05,.24,v)*(.6+2.2*k)+.3*q,a=st(.18,.38,v)*(4.5+5*k),b=st(.36,.60,v)*26,c=st(.55,.80,v)*90,d=st(.72,1,v)*190,n=N(v),r=[h+a+b+c+d,(.20+.30*q)*h+(.24+.34*q)*a+(.40+.30*q)*b+.72*c+.94*d,(.12+.28*q)*h+(.13+.33*q)*a+(.18+.34*q)*b+.45*c+.84*d,n[3]];for(let i=0;i<3;i++)r[i]=n[i]+(r[i]-n[i])*m;return r;};}};
return{core,start,view,LOOK};
})();
if(typeof module!=='undefined'&&typeof window==='undefined')module.exports=VOL;
