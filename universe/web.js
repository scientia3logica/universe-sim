/* =====================================================================
   촘촘한 우주 거미줄: 본 화면의 거미줄(phys.js webRun, 한 칸 1.95 Mpc)과 똑같은 처음 요동에서 출발해, 한 칸 0.98 Mpc 격자와 입자 약 210만 개로 다시 계산함
   이 파일은 우주를 시작한 뒤에 받아 다른 스레드에서 돌므로 처음 불러오는 시간과 화면에는 부담을 주지 않음. 계산이 끝나면 은하의 길과 지도를 이것으로 바꿔 끼움

   · 기본 격자에 있던 파동은 그대로 두고, 그보다 짧은 파동(파장 약 4 Mpc 아래)만 같은 파워 스펙트럼에서 새로 뽑아 더함 → 큰 구조와 은하 목록은 그대로이고 필라멘트와 매듭이 또렷해짐
   · 계산은 web.c(C 언어)를 웹어셈블리로 바꾼 것(PHYS.WB64, 기본 거미줄과 같은 계산기). 512 × 512 × 16 격자, 입자 512 × 512 × 8
   ===================================================================== */
const WEBF=(()=>{
'use strict';
/* 작업자 스레드와 시험에서 같은 함수를 씀. o = S.webO (webRun의 부탁), dec = 지도에 남길 입자의 솎는 비율(1 = 모두, 2 = 절반) */
function core(PHYS,GX){
  const BOX=500,NF=512,NM=512,NZ=16,PZ=8,NB=256,h=PZ/2,TAU=2*Math.PI;let SN=null,ZL=PZ,SW=null,SV=0;
  /* 처음 요동: 기본 격자의 파동 + 더 짧은 파동 */
  function spec(o,SR,SI){const b=PHYS.webRun(Object.assign({},o,{k0:1})),kf=TAU/BOX,T=BOX/NB*8,V=BOX*BOX*T,[l0,dl,lp]=o.tab,m=lp.length-1,P=k=>{const x=(Math.log(k)-l0)/dl,i=Math.min(m-1,Math.max(0,Math.floor(x)));return Math.exp(lp[i]+(lp[i+1]-lp[i])*(x-i));};
    /* 얇은 판(두께 T)이므로 두께 창함수로 평균한 세기를 씀 (webGen과 같음) */
    const NL=60,a0=Math.log(kf*NB/2*0.95),da=(Math.log(kf*NF/2*1.45)-a0)/NL,A=[];for(let q=0;q<h;q++){const w=new Float64Array(NL+1),c=q*TAU/T;for(let i=0;i<=NL;i++){const kp=Math.exp(a0+i*da);let s=0,n=0;for(let j=-60;j<=60;j++){const u=j/60*6*Math.PI/T,x=u*T/2,W=Math.abs(x)<1e-6?1:Math.pow(Math.sin(x)/x,2);s+=W*P(Math.hypot(kp,c+u));n+=W;}w[i]=Math.sqrt(s/n/(2*V));}A.push(w);}
    let s=(o.seed^0x3C6EF372)|0;const rand=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
    const H=NF/2,Hb=NB/2,fr=i=>i<=H?i:i-NF;
    for(let i=0,p=0;i<NF;i++){const a=fr(i);for(let j=0;j<NF;j++){const c=fr(j),old=Math.abs(a)<Hb&&Math.abs(c)<Hb,nq=i===H||j===H;
        const x=old||nq?0:(0.5*Math.log((a*a+c*c)*kf*kf)-a0)/da,e=Math.min(NL-1,Math.max(0,Math.floor(x))),f=Math.max(0,x-e);
        for(let k=0;k<h;k++,p++){if(nq){SR[p]=SI[p]=0;continue;}
          if(old){const g=((a+NB)%NB)*NB+(c+NB)%NB,q=g*h+k;if(k){SR[p]=b.re[q];SI[p]=b.im[q];}else{SR[p]=b.sp.tr[g];SI[p]=b.sp.ti[g];} /* 판 안의 이동 (phys.js webSplit) */continue;}
          if(k===0){const p2=(((NF-i)%NF)*NF+(NF-j)%NF)*h;if(p2<p){SR[p]=SR[p2];SI[p]=-SI[p2];continue;}} /* k_z = 0 면에서는 k와 −k의 파동이 서로 켤레 */
          const u=Math.sqrt(-2*Math.log(1-rand()))*(A[k][e]+(A[k][e+1]-A[k][e])*f),v=TAU*rand();SR[p]=u*Math.cos(v);SI[p]=u*Math.sin(v);}}}
    SW=b.sp.s;SV=b.sp.sv;b.pick.sp=b.sp;return b.pick;}
  function run(o,dec){const t0=performance.now(),s=atob(PHYS.WB64),bin=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bin[i]=s.charCodeAt(i);
    const M=new WebAssembly.Instance(new WebAssembly.Module(bin),{}).exports;if(!M.init(NM,NZ,NF,PZ,BOX))throw new Error('memory');const NC=NF*NF*PZ,F=(p,n)=>new Float32Array(M.memory.buffer,p,n);
    const pick=spec(o,F(M.p_sr(),NC/2),F(M.p_si(),NC/2)),cell=BOX/NM,D=o.Dout,n=pick.length,id=new Uint32Array(n);
    for(let i=0;i<n;i++){const p=pick[i],a=p>>11,b=p>>3&255;id[i]=(2*a*NF+2*b)*PZ+(p&7);} /* 기본 격자의 입자 → 같은 자리에서 떠나는 촘촘한 격자의 입자 */
    const m=NC/dec,sub=dec>1?new Uint32Array(m):null;ZL=PZ/dec;if(sub)for(let i=0;i<m;i++)sub[i]=i*dec; /* 깊이 방향의 층을 솎음 */
    const xs=[],ys=[],save=()=>{const X=F(M.p_x(),NC),Y=F(M.p_y(),NC),x=new Float32Array(n),y=new Float32Array(n);for(let i=0;i<n;i++){x[i]=X[id[i]]*cell;y[i]=Y[id[i]]*cell;}xs.push(x);ys.push(y);
      M.save();const U=new Uint16Array(M.memory.buffer,M.p_ox(),NC),W=new Uint16Array(M.memory.buffer,M.p_oy(),NC);if(!sub){SN.push([U.slice(),W.slice()]);return;}const u=new Uint16Array(m),w=new Uint16Array(m);for(let i=0;i<m;i++){u[i]=U[sub[i]];w[i]=W[sub[i]];}SN.push([u,w]);};
    SN=[];M.start(D[0]);save();
    for(let i=1;i<D.length;i++){const a=D[i-1],b=D[i],hf=0.5*(b-a),al=Math.pow(a/b,1.5);M.drift(hf);M.grav();M.kick(al,(1-al)/cell/(0.5*(a+b)));M.drift(hf);save();}
    for(const v of [xs,ys])for(const a of v)for(let i=0;i<n;i+=997)if(!isFinite(a[i]))throw new Error('nan');
    return{k:'run',xs,ys,n:m,ms:performance.now()-t0};}
  /* 지도: 두 단계 사이를 이은 자리에서 밀도 그림을 만듦. 자리는 상자의 1/65536(7.6 kpc) 눈금이라 뺄셈만으로 상자의 양 끝이 이어짐.
     처음에 이웃하던 입자 넷이 만드는 얇은 막을 잘게 나눠 뿌림 (Abel, Hahn & Kaehler 2012) → 입자의 알갱이와 격자무늬가 없고, 막이 접힌 곳의 날카로운 필라멘트가 그대로 드러남 */
  function map(m){const t0=performance.now(),[xa,ya]=SN[m.wi],[xb,yb]=SN[m.wi+1],N=m.N,win=m.win,w=m.wf,k=N/65536*BOX/win,A=new Float32Array(N*N),per=win>=BOX,Q=65536/BOX,
      n=NF*NF,PX=new Float32Array(n),PY=new Float32Array(n),fx=(m.fx-m.x0)*Q,fy=(m.fy-m.y0)*Q,sb=Math.max(1,Math.min(12,Math.ceil(BOX/NF*N/win*0.97))),hf=per?0:(BOX-win)/2*Q,lim=N-1.01,wrp=65536*k,WT=new Float32Array(n);
    /* 입자의 무게: 판의 위아래에서 드나든 물질 (phys.js webSplit) */
    {const E=new Float32Array(NB*NB),m1=NB-1;for(let i=0;i<E.length;i++)E[i]=PHYS.webW(SW[i],m.D,SV);for(let i=0;i<NF;i++){const a=i>>1,a1=i&1?a+1&m1:a;for(let j=0;j<NF;j++){const c=j>>1,c1=j&1?c+1&m1:c;WT[i*NF+j]=0.25*(E[a*NB+c]+E[a1*NB+c]+E[a*NB+c1]+E[a1*NB+c1]);}}}
    for(let l=0;l<ZL;l++){for(let i=0,p=l;i<n;i++,p+=ZL){let x=xa[p]+((xb[p]-xa[p])<<16>>16)*w+fx+hf,y=ya[p]+((yb[p]-ya[p])<<16>>16)*w+fy+hf;x-=65536*Math.floor(x/65536);y-=65536*Math.floor(y/65536);PX[i]=(x-hf)*k;PY[i]=(y-hf)*k;}
      const H=wrp/2,mg=6/win*N;for(let i=0;i<NF;i++){const i1=(i+1&NF-1)*NF,i0=i*NF;for(let j=0;j<NF;j++){const j1=j+1&NF-1,p=i0+j,ax=PX[p],ay=PY[p];if(!per&&(ax<-mg||ay<-mg||ax>N+mg||ay>N+mg))continue;
        let bx=PX[i1+j]-ax,by=PY[i1+j]-ay,cx=PX[i0+j1]-ax,cy=PY[i0+j1]-ay,ex=PX[i1+j1]-ax,ey=PY[i1+j1]-ay;if(bx>H)bx-=wrp;else if(bx<-H)bx+=wrp;if(by>H)by-=wrp;else if(by<-H)by+=wrp;if(cx>H)cx-=wrp;else if(cx<-H)cx+=wrp;if(cy>H)cy-=wrp;else if(cy<-H)cy+=wrp;if(ex>H)ex-=wrp;else if(ex<-H)ex+=wrp;if(ey>H)ey-=wrp;else if(ey<-H)ey+=wrp;ex-=bx+cx;ey-=by+cy;
        const w0=WT[p],w1=WT[i1+j],w2=WT[i0+j1],w3=WT[i1+j1];for(let u=0;u<sb;u++){const g=(u+0.5)/sb,wa=w0+g*(w1-w0),wb=w2+g*(w3-w2)-wa;for(let v=0;v<sb;v++){const h=(v+0.5)/sb,ww=wa+h*wb;let x=ax+g*bx+h*cx+g*h*ex-0.5,y=ay+g*by+h*cy+g*h*ey-0.5;
          if(per){if(x<0)x+=N;else if(x>=N)x-=N;if(y<0)y+=N;else if(y>=N)y-=N;const I=x|0,J=y|0,a=x-I,b=y-J,I1=I+1===N?0:I+1,J0=J*N,J1=J+1===N?0:J0+N;A[J0+I]+=ww*(1-a)*(1-b);A[J0+I1]+=ww*a*(1-b);A[J1+I]+=ww*(1-a)*b;A[J1+I1]+=ww*a*b;}
          else if(x>=0&&y>=0&&x<lim&&y<lim){const I=x|0,J=y|0,a=x-I,b=y-J,q=J*N+I;A[q]+=ww*(1-a)*(1-b);A[q+1]+=ww*a*(1-b);A[q+N]+=ww*(1-a)*b;A[q+N+1]+=ww*a*b;}}}}}}
    return{k:'map',im:GX.web(null,null,N,win,0,0,BOX,A,n*ZL*sb*sb/(BOX*BOX)*(win/N)*(win/N)),ms:performance.now()-t0};}
  return{run,map,spec,get snaps(){return SN;}};}
/* 본체 쪽: 작업자를 만들고 부탁을 보냄. 한 번에 한 가지씩 */
function start(phys,gx,o,dec,ok,no){let w,url,cb=null,on=false;const end=()=>{try{w.terminate();URL.revokeObjectURL(url);}catch(e){}w=null;};
  try{url=URL.createObjectURL(new Blob([phys+'\n'+gx+'\nconst C=('+core.toString()+')(PHYS,GX);onmessage=e=>{const m=e.data,r=m.k==="run"?C.run(m.o,m.dec):C.map(m);postMessage(r,m.k==="run"?r.xs.concat(r.ys).map(a=>a.buffer):[r.im.buffer]);};'],{type:'text/javascript'}));w=new Worker(url);
    w.onmessage=e=>{if(e.data.k==='run'){on=true;ok(e.data);return;}const c=cb;cb=null;if(c)c(e.data);};
    w.onerror=e=>{if(e&&e.preventDefault)e.preventDefault();end();const o1=on;on=false;cb=null;no(o1);};w.postMessage({k:'run',o,dec});}catch(e){end();no(false);}
  return{get ready(){return!!w&&on&&!cb;},get alive(){return!!w;},map(m,f){cb=f;w.postMessage(Object.assign({k:'map'},m));},end};}
return{start,core};
})();
