/* =====================================================================
   은하와 우주 거미줄 그림 만들기 (본체와 작업자 스레드가 같은 코드를 씀)
   은하: 원반을 바로 위에서 본 빛의 분포를 물리 모형으로 계산해 그림으로 만들고, 화면에서는 기울기·방향·회전만 바꿔 그림
     · 늙은 별: 지수 원반 exp(−r/Rd) + 나선 밀도파 · 젊은 별: 로그 나선팔 등줄기에 몰림 · 전리 수소: 팔 위의 분홍빛 매듭
     · 먼지: 팔 안쪽(오목한 쪽) 가장자리의 띠와 막대 앞쪽 가장자리. 파란빛을 더 많이 가림 (소광 비 B:V:R = 1.32:1:0.75)
     · 밝기: 천체 사진과 같은 asinh 늘이기 (Lupton 외 2004) → 밝은 중심과 어두운 바깥이 함께 보임
   ===================================================================== */
const GX=(()=>{
  const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,exp=Math.exp,cos=Math.cos,sin=Math.sin,abs=Math.abs;
  const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const RM=5.4; /* 그림의 반지름 (Rd 단위) */
  /* 상하좌우가 이어지는 256×256 무늬 표 (값 잡음을 다섯 크기로 겹침) */
  const NT=256;let NZ=null;
  function noise(){if(NZ)return NZ;const T=new Float32Array(NT*NT),R=rng(20241),f=x=>x*x*(3-2*x);let w=1;
    for(let p=8;p<=128;p*=2){const g=new Float32Array(p*p),q=NT/p;for(let i=0;i<p*p;i++)g[i]=R();
      for(let y=0;y<NT;y++){const j=y/q|0,v=f(y/q-j),j1=(j+1)%p;for(let x=0;x<NT;x++){const i=x/q|0,u=f(x/q-i),i1=(i+1)%p,a=g[j*p+i],b=g[j*p+i1],c=g[j1*p+i],d=g[j1*p+i1];T[y*NT+x]+=w*(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v);}}w*=0.55;}
    let m=0,s=0;for(const v of T)m+=v;m/=T.length;for(const v of T)s+=(v-m)*(v-m);s=Math.sqrt(s/T.length);for(let i=0;i<T.length;i++)T[i]=clamp(0.5+(T[i]-m)/s*0.2,0,1);return NZ=T;}
  /* 무늬 읽기: 한 바퀴 = 1 */
  function ns(u,v){const T=NZ;u=(u-Math.floor(u))*NT;v=(v-Math.floor(v))*NT;const i=u|0,j=v|0,a=u-i,b=v-j,i0=i&255,i1=(i+1)&255,J=(j&255)<<8,K=((j+1)&255)<<8,p=T[J+i0],q=T[J+i1],r=T[K+i0];return p+(q-p)*a+(r-p)*b+(p-q-r+T[K+i1])*a*b;}
  /* o: {seed, morph, arms, pitch, spin, bar, bt, sf(젊은 별빛 0~1.2), dust(0~1.6)} */
  function model(o){noise();const R=rng((o.seed^0x5bd1e995)|0),M={o,R};
    M.m=o.arms||2;M.dir=o.spin>0?-1:1; /* 나선팔은 회전 방향의 뒤쪽으로 끌림 (trailing) */
    M.k=1/Math.tan(clamp(o.pitch||0.3,0.12,0.7));M.u0=R()*7;M.v0=R();M.u1=R()*7;M.v1=R();
    M.fl=o.morph==='disk'?clamp(0.12+(M.m-2)*0.3+(R()-0.5)*0.8-(o.bar?0.2:0)+(o.bt<0.1?0.15:0),0,1):0; /* 0 = 뚜렷한 두 팔, 1 = 솜털 같은 짧은 팔 */
    M.ab=1.35;M.tb=M.dir*Math.log(o.bar?M.ab:1)*M.k;M.cb=cos(M.tb);M.sb=sin(M.tb);M.sf=clamp(o.sf,0,1.2);M.dust=clamp(o.dust,0,1.6);return M;}
  /* 한 점의 [늙은 별, 젊은 별, 전리 수소, 먼지 광학 깊이] */
  function at(M,x,y,out){
    const X=x,Y=y,wr=x*x+y*y,wk=0.34*wr/(1.5+wr);x+=wk*(ns(X*0.37+M.u0,Y*0.37+M.v0)-0.5);y+=wk*(ns(Y*0.37+M.u1,X*0.37+M.v1+0.5)-0.5); /* 난류가 나선 무늬를 휘저음 */
    const r=Math.hypot(x,y)+1e-4,th=Math.atan2(y,x),u=Math.log(r),mo=M.o.morph,{u0,v0,u1,v1,dir,sf}=M;let old=0.72*exp(-r),yng=0,hii=0,tau=0;
    if(mo==='E'){const q=ns(X*0.31+u0,Y*0.31+v0)-0.5;out[0]=exp(-7.67*(Math.pow(r*r+0.0016,0.125)-0.447))*(1+0.05*q);out[1]=out[2]=out[3]=0;return;}
    if(mo==='disk'){
      const vv=th-dir*u*M.k,V=vv/TAU,fl=M.fl,wob=(ns(u*0.5+u0,V+v0)-0.5)*2.6+(ns(u*1.3+u1,V*2+v1)-0.5)*1.1,ps=M.m*vv+wob*(0.5+0.5*fl); /* 팔의 위상: 0 = 등줄기 */
      const rin=M.o.bar?M.ab*0.85:0.45,en=1/(1+exp(-(r-rin)/0.13))/(1+exp((r-4.3)/0.45)),amp=clamp(0.35+1.5*(ns(u*0.8+u1+0.37,V*M.m+0.21)-0.28),0.15,1.35);
      const flk=clamp((0.62*ns(u*1.1+u0+0.5,V*4+v1)+0.38*ns(u*2.6+u1+0.8,V*9+v0)-0.47)*5,0,1.3); /* 솜털 팔: 회전 차이로 늘어난 얼룩 */
      const wy=(1-fl)*exp(3.4*(cos(ps+dir*0.12)-1))*amp+fl*flk,pat=clamp((0.55*ns(u*3.1+u1,V*7+v0)+0.45*ns(u*7.3+u0,V*17+v1)-0.3)*2.6,0.05,1.6),dk=exp(-r/1.55);
      old*=1+en*(0.42*(1-fl)*cos(ps)*amp+0.18*fl*(flk-0.4));
      yng=sf*dk*(en*(0.13+wy*(0.42+1.05*pat))+0.05);hii=sf*0.32*dk*en*wy*clamp(pat-0.7,0,1);
      const g2=ns(u*8.1+u1,V*13+v0+0.7),rg=1-abs(2*ns(u*3.3+u0+0.13,V*6+v1+0.4)-1),rh=1-abs(2*g2-1),sp=1-abs(2*ns(u*4.4-V*5+u1+0.3,V*5+u*2+v0)-1),fil=clamp(rg*rg*0.9+rh*rh*0.45-0.55,0,1.2);
      const wd=(1-fl)*exp(7*(cos(ps-dir*0.55)-1))*amp*(0.55+0.9*g2)+fl*fil*0.7*clamp(flk+0.3,0,1);
      tau=M.dust*exp(-Math.max(0,r-0.6)/2.1)*clamp((r-0.12)/0.25,0,1)*(en*(1.9*wd+0.55*Math.pow(sp,7)*(0.3+wy))+0.42*fil+0.10);
      if(M.o.bar){const bx=x*M.cb+y*M.sb,by=-x*M.sb+y*M.cb,a=M.ab,q=Math.pow(abs(bx/a),2.6)+(by/(a*0.36))**2;old=old*(1-0.35*exp(-q))+0.62*exp(-2.2*q);
        const yl=-dir*0.13*a*Math.sign(bx)*(1-0.55*abs(bx)/a),dl=exp(-(((by-yl)/(0.045*a))**2))*clamp((abs(bx)-0.12)/0.15,0,1)*clamp((a*1.02-abs(bx))/0.2,0,1);tau+=M.dust*1.25*dl*(0.6+0.7*g2);
        yng+=sf*0.5*exp(-(((r-a)/0.16)**2))*exp(-((by/(0.28*a))**2))*pat;}
      yng+=sf*0.16*exp(-(((r-0.2)/0.07)**2))*pat; /* 핵 둘레의 별 형성 고리 */
      { /* 가스와 먼지의 난류 무늬 (큰 덩어리에서 가는 실까지) */
        const n1=ns(X*0.71+v1,Y*0.71+u0),n2=M.s<0.012?ns(X*2.9-Y*1.1+u1,Y*2.9+X*1.1+v0):0.5,f1=1-abs(2*n1-1),f2=1-abs(2*n2-1),td=0.42+0.75*f1*f1+(M.s<0.012?0.75*f2*f2*f2-0.22:0);tau*=clamp(td,0.05,2);yng*=clamp(0.45+1.1*n1+(n2-0.5)*1.3,0.1,2);}
    }else if(mo==='S0'){const g1=ns(u*2+u0,th/TAU*3+v0);old*=1+0.10*exp(-(((r-2.1)/0.35)**2))+0.03*(g1-0.5);tau=M.dust*0.35*exp(-(((r-0.55)/0.12)**2))*g1;
      if(M.o.bar){const bx=x*M.cb+y*M.sb,by=-x*M.sb+y*M.cb;old+=0.4*exp(-2.2*(Math.pow(abs(bx/1.2),2.6)+(by/0.45)**2));}
    }else{ /* 불규칙·특이 은하: 치우친 막대와 얼룩진 별 형성. 무늬마다 방향을 돌려 반복이 보이지 않게 */
      const px=mo==='pec',a=x*0.085+u0,b=y*0.085+v0,n1=ns(a,b),n2=ns(a*1.6-b*0.9+0.4,b*1.6+a*0.9+0.2),n3=ns(a*3.4+b*2.1+0.1,b*3.4-a*2.1+0.6),n4=ns(a*7.9-b*5.7+0.3,b*7.9+a*5.7+0.8);
      const rw=Math.hypot((x+(n1-0.5)*(px?2.2:1.5))*0.92,(y+(n2-0.5)*(px?1.5:0.9))*1.12)+1e-4,c=cos(M.tb+0.5),s=sin(M.tb+0.5),bx=(x-0.25)*c+(y+0.15)*s,by=-(x-0.25)*s+(y+0.15)*c;
      old=0.75*exp(-rw*(px?0.95:1.15))*(0.88+0.24*n2)+(px?0.1:0.30)*exp(-2*(Math.pow(abs(bx/1.25),2.4)+(by/0.40)**2))*(0.8+0.4*n3);
      const pq=clamp((0.42*n2+0.34*n3+0.24*n4-0.36)*3.1,0,1.6),pat=pq*pq;yng=sf*exp(-rw/0.95)*(0.16+0.30*pat);hii=sf*0.16*exp(-rw)*clamp(pat-0.9,0,1);
      tau=M.dust*(px?1.7:0.5)*exp(-rw/1.5)*(Math.pow(1-abs(2*n3-1),5)+0.5*Math.pow(1-abs(2*n4-1),5));
      if(px){ /* 조석 꼬리: 스쳐 지나간 은하의 중력이 뽑아낸 긴 별 줄기 */
        const t2=th-dir*u*1.15+v0*TAU,tl=exp(10*(cos(t2)-1))+0.6*exp(14*(cos(t2-2.7)-1)),fo=clamp((r-0.8)/0.8,0,1)*clamp((5-r)/1.6,0,1);old+=0.075*tl*fo*exp(-(r-1)/2.6)*(0.6+0.8*n3);yng+=sf*0.07*tl*fo*exp(-(r-1)/2.4)*(0.3+pat);}}
    out[0]=old;out[1]=yng;out[2]=hii;out[3]=tau;}
  /* 별 형성 지역(성단과 전리 수소 구름): 밝기 분포 dN/dL ∝ L⁻² */
  function knots(M){if(M.kn)return M.kn;const R=rng((M.o.seed^0x9E3779B9)|0),dk=M.o.morph==='disk',n=M.sf<0.03?0:Math.round((dk?2600:2200)*Math.min(M.sf,1)),t=[0,0,0,0],K=[];
    for(let i=0,k=0;i<n&&k<n*20;k++){const r=-1.25*Math.log(Math.max(1e-6,R()*R())),th=R()*TAU;if(r>4.6||r<0.12)continue;const x=cos(th)*r,y=sin(th)*r;at(M,x,y,t);const w=dk?t[1]/(M.sf*exp(-r/1.55)):t[1]/(M.sf*exp(-r/1.1))*1.7;
      if(R()>w*w*0.6)continue;K.push([x,y,Math.min(1/Math.max(R(),1e-3),3+70*Math.min(w,1)**2),R(),R()]);i++;}
    return M.kn=K;}
  /* 그림 하나: N×N, 반폭 hw (Rd). 줄 단위로 나눠 계산할 수 있음.
     확대 그림은 화면에 보이는 그대로: 원반을 rot만큼 돌리고 iq로 기울인 뒤 (cu,cv)를 가운데에 둔 모습 */
  const job=(o,N,cu,cv,hw,ex,iq,rot)=>{const M=model(o);hw=hw||RM;M.s=2*hw/N;return{M,N,ex:ex||1,iq:iq||1,cu:cu||0,cv:cv||0,hw,c:cos(rot||0),s:sin(rot||0),j:0,F:new Float32Array(N*N*4)};};
  function rows(J,ms){const {M,N,cu,cv,hw,F,iq}=J,t=[0,0,0,0],s=2*hw/N,t0=ms?performance.now():0;
    while(J.j<N){const v=cv+((J.j+0.5)*s-hw)/iq;let o=J.j*N*4;for(let i=0;i<N;i++,o+=4){const u=cu-hw+(i+0.5)*s;if(u*u+v*v>RM*RM)continue;at(M,u*J.c+v*J.s,v*J.c-u*J.s,t);F[o]=t[0];F[o+1]=t[1];F[o+2]=t[2];F[o+3]=t[3];}J.j++;if(ms&&performance.now()-t0>ms)return false;}
    return true;}
  const fract=x=>x-Math.floor(x),hs=(i,j,k)=>fract(Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453);
  function finish(J){const {M,N,cu,cv,hw,F,ex,iq}=J,co=J.c,si=J.s,el=M.o.morph==='E',rb=0.22+1.1*(M.o.bt||0),bb=el?0:1.6*((M.o.bt||0)+0.08),s=2*hw/N,D=new Float32Array(N*N*3),dk=M.o.morph==='disk',X0=fract(M.u0);
    /* 화면의 둥근 점 하나. wv = 구름 무늬를 넣을 때의 자리 */
    const dot=(X,Y,ra,a,r,g,b,wv)=>{if(X<-ra||Y<-ra||X>N+ra||Y>N+ra)return;for(let j=Math.max(0,Math.ceil(Y-ra));j<=Math.min(N-1,Y+ra);j++)for(let i=Math.max(0,Math.ceil(X-ra));i<=Math.min(N-1,X+ra);i++){const u=1-((i-X)**2+(j-Y)**2)/(ra*ra);if(u>0){const q=(j*N+i)*3;let v=a*u*u;
      if(wv){const wx=wv[0]+(i-X)*s,wy=wv[1]+(j-Y)*s,n1=ns(wx*2.6+X0,wy*2.6),n2=ns(wx*7.1-wy*3.3,wy*7.1+wx*3.3+X0);v=a*u*clamp((0.6*n1+0.4*n2-0.40)*4.4+u*0.55-0.25,0,1.5);}D[q]+=v*r;D[q+1]+=v*g;D[q+2]+=v*b;}}};
    const deep=s<0.006,px=u=>(u-cu+hw)/s-0.5,py=v=>((v-cv)*iq+hw)/s-0.5;
    if(!el)for(const k of knots(M)){const L=k[2],rad=(0.012+0.0085*Math.pow(L,0.36))/s,X=px(k[0]*co-k[1]*si),Y=py(k[0]*si+k[1]*co),ra=Math.max(0.9,rad),pk=0.055*Math.pow(L,0.55)*Math.min(1,(rad/ra)**2+0.1);if(X<-9*ra||Y<-9*ra||X>N+9*ra||Y>N+9*ra)continue;
      if(!deep||M.o.real)dot(X,Y,ra,deep?pk*0.45:pk,0.70,0.84,1);else{const Q=rng((k[3]*1e9)|0),n=Math.min(70,6+L*2.2);for(let i=0;i<n;i++){const a=Q()*TAU,d=ra*0.75*Math.pow(Q(),1.4),l=Math.pow(Q(),3);dot(X+cos(a)*d,Y+sin(a)*d,0.85+1.5*l,0.10+0.5*l,0.70,0.85,1);}dot(X,Y,ra*0.9,pk*0.25,0.70,0.84,1);} /* 성단: 확대하면 낱별로 갈라짐 */
      if(k[3]<0.4)dot(X,Y,Math.max(1.1,ra*(1.5+k[4])*(deep?1.35:1)),pk*(0.35+0.5*k[4])*(deep?0.62:1),1,0.30,0.48,deep?k:null);} /* 젊은 곳만 분홍빛 수소 구름을 두름 */
    if(deep&&!M.o.real){ /* 많이 확대했을 때: 매끈한 빛이 별 하나하나로 갈라져 보임. 별 자리는 은하에 고정된 칸마다 정해져 있음 */
      const cl=Math.pow(2,Math.round(Math.log2(s*6))),i0=Math.floor((cu-hw)/cl),i1=Math.ceil((cu+hw)/cl),j0=Math.floor((cv-hw/iq)/cl),j1=Math.ceil((cv+hw/iq)/cl);
      for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)for(let k=0;k<3;k++){const u=(i+hs(i,j,k*3+1))*cl,v=(j+hs(i,j,k*3+2))*cl,X=px(u),Y=py(v),q=((Y|0)*N+(X|0))*4;if(X<0||Y<0||X>=N||Y>=N)continue;
        const a=el?2.2*Math.sqrt(F[q]):F[q]+bb*exp(-1.9*Math.hypot(u,v)/rb),b=F[q+1],h=hs(i,j,k*3+3);if(h>Math.sqrt(a+1.4*b)*1.5*Math.max(iq,0.35))continue;const c=hs(j,i,k+9),L=Math.min(0.045/Math.max(hs(j,i,k+5),0.012),3)*(0.4+0.6*Math.sqrt(a+b)),bl=c<1.6*b/(a+1.6*b);
        dot(X,Y,0.85+0.75*Math.sqrt(L),0.16*L,bl?0.66:1,bl?0.80:0.80+0.12*c,bl?1:0.55+0.3*c);}}
    const im=new Uint8ClampedArray(N*N*4),ds=new Uint8ClampedArray(N*N*4),B=el?420:26,nb=Math.asinh(B),R=rng(M.o.seed+N),GR=new Float32Array(4096),gs=clamp(s/0.02,0.25,1);for(let i=0;i<4096;i++){const u=R();GR[i]=1+((R()+R()+R()-1.5)*0.16+(u>0.985?0.55*R():0))*gs;} /* 별이 모여 생기는 자잘한 알갱이 */
    const e=t=>(0.32+0.68*exp(-t))*ex,mx=dk?0.5:0.25; /* 별의 3분의 1은 먼지층 앞쪽에 있어 가려지지 않음 */
    for(let j=0,o=0,q=0;j<N;j++){const v=cv+((j+0.5)*s-hw)/iq;for(let i=0;i<N;i++,o+=4,q+=3){const u=cu-hw+(i+0.5)*s,r2=u*u+v*v;im[o+3]=255;if(r2>RM*RM)continue;
      const r=Math.sqrt(r2),a=F[o],b=F[o+1],h=F[o+2],t=F[o+3],w=clamp((RM-0.05-r)/1.6,0,1),m=clamp((r-0.6)/3.2,0,1)*mx,g=GR[(i*73^j*151)+i*j&4095];
      const cr=((a+b*0.56+h)*e(t*0.75)+D[q]*(0.5+0.5*exp(-t*0.4)))*g,cg=((a*(0.84+0.08*m)+b*0.75+h*0.32)*e(t)+D[q+1]*(0.5+0.5*exp(-t*0.5)))*g,cb=((a*(0.66+0.18*m)+b+h*0.50)*e(t*1.32)+D[q+2]*(0.5+0.5*exp(-t*0.66)))*g;
      const L=(cr+cg+cb)/3+1e-9,k=Math.asinh(B*L)/(nb*L)*w*w*(3-2*w)*205;im[o]=cr*k;im[o+1]=cg*k;im[o+2]=cb*k;ds[o]=14;ds[o+1]=8;ds[o+2]=5;ds[o+3]=255*(1-exp(-t*1.1))*w;}}
    const O={im,ds,N};if(M.o.real&&!el&&hw===RM){ /* 별빛층(app.js의 LS)이 쓸 지도: 늙은 별과 젊은 별의 표면 밀도 (96×96칸), 성단의 자리와 밝기 */
      const n=96,W=O.wm=new Float32Array(n*n*2),t=[0,0,0,0],kn=knots(M),K=O.kn=new Float32Array(kn.length*3);for(let j=0,q=0;j<n;j++)for(let i=0;i<n;i++,q+=2){const x=((i+0.5)/n*2-1)*RM,y=((j+0.5)/n*2-1)*RM,r=Math.hypot(x,y);if(r>RM-0.05)continue;at(M,x,y,t);const w=clamp((RM-0.05-r)/1.2,0,1);W[q]=t[0]*w;W[q+1]=t[1]*w;}
      kn.forEach((k,i)=>{K[i*3]=k[0];K[i*3+1]=k[1];K[i*3+2]=k[2];});}
    return O;}
  const make=(o,N,cu,cv,hw,ex,iq,rot)=>{const J=job(o,N,cu,cv,hw,ex,iq,rot);rows(J,0);return finish(J);};
  /* 우주 거미줄: 입자 자리 → 밀도에 따라 폭을 바꿔 매끈하게 편 밀도 지도 (빽빽한 곳은 또렷하게, 빈 곳은 넓게).
     창: 왼쪽 위 (x0,y0), 한 변 win. win = box 이면 양 끝이 이어짐(주기 경계) */
  function web(X,Y,N,win,x0,y0,box,A0,m0,lgw,Wt){const n=A0?0:X.length,s=N/win,per=win>=box,A=A0||new Float32Array(N*N),mu=A0?m0:n/(box*box)/(s*s); /* A0, m0: 이미 만든 밀도 지도와 한 점의 평균. lgw: 색 범위를 맞출 화면 너비 */
    for(let p=0;p<n;p++){let x=X[p]-x0,y=Y[p]-y0;x-=box*Math.floor(x/box);y-=box*Math.floor(y/box);x=x*s-0.5;y=y*s-0.5;const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,w=Wt?Wt[p]:1;
      if(per){const i0=(i+N)%N,i1=(i+1)%N,j0=(j+N)%N*N,j1=(j+1)%N*N;A[j0+i0]+=w*(1-a)*(1-b);A[j0+i1]+=w*a*(1-b);A[j1+i0]+=w*(1-a)*b;A[j1+i1]+=w*a*b;}
      else if(i>=0&&j>=0&&i<N-1&&j<N-1){const q=j*N+i;A[q]+=w*(1-a)*(1-b);A[q+1]+=w*a*(1-b);A[q+N]+=w*(1-a)*b;A[q+N+1]+=w*a*b;}}
    const T=new Float32Array(N*N),v=new Float32Array(N),ix=per?i=>(i+4*N)%N:i=>i<0?0:i>=N?N-1:i;
    const blur=(S,D,r)=>{const w=1/(2*r+1),ia=new Int32Array(N),ib=new Int32Array(N);for(let i=0;i<N;i++){ia[i]=ix(i+r+1);ib[i]=ix(i-r);}
      for(let j=0;j<N;j++){let u=0;const o=j*N;for(let i=-r;i<=r;i++)u+=S[o+ix(i)];for(let i=0;i<N;i++){T[o+i]=u*w;u+=S[o+ia[i]]-S[o+ib[i]];}}
      v.fill(0);for(let j=-r;j<=r;j++){const o=ix(j)*N;for(let i=0;i<N;i++)v[i]+=T[o+i];}for(let j=0;j<N;j++){const o=j*N,p=ia[j]*N,q=ib[j]*N;for(let i=0;i<N;i++){D[o+i]=v[i]*w;v[i]+=T[p+i]-T[q+i];}}};
    const L=[A],nn=[0];let S=A;for(let r=1;r<=64&&r<N/8;r*=2){const E=new Float32Array(N*N),D=new Float32Array(N*N);blur(S,E,r);blur(E,D,r);L.push(D);S=D;const c=(2*r+1)**2*r/(r+1);nn.push(c);if(r>=8&&c*mu>60)break;}
    const im=new Uint8ClampedArray(N*N*4),K=L.length-1,lg=1/Math.log(1+90*Math.max(1,Math.pow(box/(lgw||win),A0?0.8:1.25)));nn[0]=2; /* 가까이 볼수록 밀도 차이가 크므로 색 범위를 넓힘 */
    for(let q=0,o=0;q<N*N;q++,o+=4){let e=L[K][q],w=1;for(let k=K-1;k>=0&&w>0.02;k--){w*=clamp((L[k||1][q]*nn[k]-3)/6,0,1);e+=(L[k][q]-e)*w;}
      const z=clamp(Math.log(1+e/mu*2.2)*lg,0,1.1),z2=z*z,z5=z2*z2*z; /* 색: 어두운 남색 → 보라 → 살구 → 흰색 (밀도의 로그) */
      im[o]=255*(0.10*z+0.62*z2+0.75*z5);im[o+1]=255*(0.09*z+0.22*z2+0.85*z5);im[o+2]=255*(0.42*z+0.52*z2);im[o+3]=255;}
    return im;}
  /* 성운과 성단 그림 (어두운 바탕에 더해 그림) */
  function neb(kind,N,seed){noise();const R=rng(seed*7919+3),im=new Uint8ClampedArray(N*N*4),c=N/2,X0=R()*9,Y0=R()*9,D=new Float32Array(N*N*3),dot=(X,Y,ra,a,r,g,b)=>{for(let j=Math.max(0,Math.ceil(Y-ra));j<=Math.min(N-1,Y+ra);j++)for(let i=Math.max(0,Math.ceil(X-ra));i<=Math.min(N-1,X+ra);i++){const u=1-((i-X)**2+(j-Y)**2)/(ra*ra);if(u>0){const q=(j*N+i)*3,v=a*u*u;D[q]+=v*r;D[q+1]+=v*g;D[q+2]+=v*b;}}},gs=()=>Math.sqrt(-2*Math.log(1-R()))*cos(TAU*R());
    if(kind==='oc')for(let i=0;i<70;i++){const l=Math.pow(R(),4),a=R()*TAU,r=c*0.62*Math.pow(R(),0.8);dot(c+cos(a)*r,c+sin(a)*r,1+2.6*l,0.35+0.9*l,R()<0.12?1:0.66,0.82,R()<0.1?0.6:1);}
    if(kind==='gc')for(let i=0;i<900;i++){const u=R(),r=c*0.16*Math.sqrt(1/Math.pow(1-u*0.965,1)-1),a=R()*TAU,l=Math.pow(R(),5),h=R();if(r<c*0.95)dot(c+cos(a)*r,c+sin(a)*r,0.9+1.3*l,0.20+0.8*l,h<0.12?0.72:1,h<0.12?0.85:0.84,h<0.12?1:0.62);}
    if(kind==='hii')for(let i=0;i<16;i++){const l=Math.pow(R(),3);dot(c+gs()*c*0.16,c+gs()*c*0.16,1.1+2.2*l,0.5+0.8*l,0.72,0.86,1);}
    if(kind==='pn')dot(c,c,2,1.2,0.85,0.94,1);
    for(let j=0,o=0,q=0;j<N;j++)for(let i=0;i<N;i++,o+=4,q+=3){const x=(i+0.5-c)/c,y=(j+0.5-c)/c,r=Math.hypot(x,y),ed=clamp((1-r)*4,0,1);let a=0,b=0,e=0;
      if(kind==='hii'){const n1=ns(x*0.10+X0,y*0.10+Y0),n2=ns(x*0.31-y*0.12+Y0,y*0.31+x*0.12+X0),n3=ns(x*0.83+y*0.4+X0,y*0.83-x*0.4+Y0),m=0.5*n1+0.32*n2+0.18*n3,v=exp(-r*r*2.6)*clamp((m-0.30)*3.6,0,1.6),dk=Math.pow(1-abs(2*n2-1),6)*0.75;const g=v*(1-dk),k=exp(-r*r*9);a=g*0.95+k*0.10;b=g*0.24+g*k*0.55+k*0.12;e=g*0.36+g*k*0.55+k*0.16;}
      else if(kind==='pn'){const th=Math.atan2(y,x),q2=(seed%3)*0.09,r1=r*(1+q2*cos(2*th+X0)),n=0.65+0.7*ns(th/TAU*2+X0,r*0.5+Y0),sh=exp(-(((r1-0.50)/0.10)**2)),ou=exp(-(((r1-0.66)/0.13)**2)),inn=exp(-((r1/0.42)**2));b=(sh*0.80+inn*0.34)*n;e=(sh*0.70+inn*0.42)*n;a=(ou*0.85+sh*0.22+inn*0.08)*n;b+=ou*0.16*n;e+=ou*0.18*n;}
      else if(kind==='snr'){const th=Math.atan2(y,x)/TAU,rr=r+(ns(th*2+X0,0.3)-0.5)*0.16,n=ns(th*5+X0,rr*0.9+Y0),n2=ns(th*11+Y0,rr*1.7+X0),f=Math.pow(1-abs(2*n-1),5)+0.7*Math.pow(1-abs(2*n2-1),6),sh=exp(-(((rr-0.72)/(rr>0.72?0.05:0.17))**2));const v=sh*(0.16+0.95*f),h=ns(th*1+Y0,0.7);a=v*(0.55+0.7*h)+0.05*exp(-r*r*3);b=v*(0.42+0.25*(1-h));e=v*(0.40+0.75*(1-h))+0.09*exp(-r*r*3);}
      else if(kind==='oc'){const n=ns(x*0.22+X0,y*0.22+Y0);e=0.16*n*exp(-r*r*3);a=e*0.45;b=e*0.7;}
      else{const v=0.30/(1+(r/0.10)**2);a=v;b=v*0.84;e=v*0.62;}
      im[o]=235*Math.min(1,(a*ed+D[q]));im[o+1]=235*Math.min(1,(b*ed+D[q+1]));im[o+2]=235*Math.min(1,(e*ed+D[q+2]));im[o+3]=255;}
    return im;}
  /* =====================================================================
     별과 행성의 표면 지도와 공 그리기
     지도: 정거원통 w×h. d = 색(RGB)+바다(A), c = 구름, m = 높낮이(산·분화구), e = 스스로 내는 빛 (용암·뜨거운 가스·도시 불빛)
     가스 행성의 색은 온도별 구름 종류를 따름 (Sudarsky 외 2000: 암모니아 → 물 → 구름 없음 → 알칼리 금속 → 규산염)
     ===================================================================== */
  const PM=new Uint8Array(1024);{const R=rng(77),p=[];for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=(R()*(i+1))|0,a=p[i];p[i]=p[j];p[j]=a;}for(let i=0;i<1024;i++)PM[i]=p[i&255];}
  const G3=new Float32Array(768);{const g=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];for(let i=0;i<256;i++){const q=g[PM[i]%12];G3[i*3]=q[0];G3[i*3+1]=q[1];G3[i*3+2]=q[2];}}
  /* 기울기 잡음 (−1…1쯤) */
  function gn(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10),a=PM[X&255]+(Y&255),b=PM[(X&255)+1]+(Y&255),zi=Z&255;
    const g=(h,x,y,z)=>{h=PM[h+zi]*3;return G3[h]*x+G3[h+1]*y+G3[h+2]*z;},k=(h,x,y,z)=>{h=PM[h+zi+1]*3;return G3[h]*x+G3[h+1]*y+G3[h+2]*z;};
    const A=PM[a],A1=PM[a+1],B=PM[b],B1=PM[b+1];
    const p=g(A,x,y,z),q=g(B,x-1,y,z),r=g(A1,x,y-1,z),s=g(B1,x-1,y-1,z),p2=k(A,x,y,z-1),q2=k(B,x-1,y,z-1),r2=k(A1,x,y-1,z-1),s2=k(B1,x-1,y-1,z-1);
    const l1=p+(q-p)*u,l2=r+(s-r)*u,l3=p2+(q2-p2)*u,l4=r2+(s2-r2)*u,m=l1+(l2-l1)*v;return m+(l3+(l4-l3)*v-m)*w;}
  function fb(x,y,z,o){let a=0,w=0.5;for(let i=0;i<o;i++){a+=gn(x,y,z)*w;x=x*2.03+1.7;y=y*2.03-3.1;z=z*2.03+5.3;w*=0.5;}return a;} /* 대략 −0.6…0.6 */
  const rdg=(x,y,z,o)=>{let a=0,w=0.5;for(let i=0;i<o;i++){a+=(1-abs(gn(x,y,z))*2)*w;x=x*2.1+4.2;y=y*2.1+1.3;z=z*2.1-2.2;w*=0.5;}return a;};
  const mx3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
  const rmp=(s,t)=>{if(t<=s[0][0])return s[0][1];for(let i=1;i<s.length;i++)if(t<=s[i][0])return mx3(s[i-1][1],s[i][1],(t-s[i-1][0])/(s[i][0]-s[i-1][0]));return s[s.length-1][1];};
  const h1=(i,s)=>{let n=Math.imul((i|0)+Math.imul(s|0,374761393),668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
  /* 충돌 분화구: 3차원 칸마다 하나씩. 돌려주는 값 = [높낮이, 밝기] */
  const CR=[0,0];function craters(x,y,z,f,s,dn){x*=f;y*=f;z*=f;const X=Math.floor(x-0.5),Y=Math.floor(y-0.5),Z=Math.floor(z-0.5);let hh=0,al=0;for(let i=0;i<8;i++){const a=X+(i&1),b=Y+(i>>1&1),c=Z+(i>>2),q=PM[PM[PM[(a+s)&255]+(b&255)]+(c&255)];if(q/255>dn)continue;
      const r=0.13+0.30*Math.pow(PM[q+17]/255,2.2),dx=x-a-0.5-(PM[q+33]/255-0.5)*0.3,dy=y-b-0.5-(PM[q+71]/255-0.5)*0.3,dz=z-c-0.5-(PM[q+97]/255-0.5)*0.3,d=Math.sqrt(dx*dx+dy*dy+dz*dz)/r;if(d>1.9)continue;
      hh+=(d<0.92?-0.85+0.95*d*d*d*d:0)+0.55*exp(-(((d-1)/0.13)**2))+(d>1?0.25*exp(-(d-1)*3):0);if(PM[q+140]<70)al+=exp(-d*d*0.8)*0.5+(d>1?0.25*exp(-(d-1)*2):0);}
    CR[0]=hh;CR[1]=al;return CR;}
  /* 실제 지구의 땅과 바다 (Natural Earth 1:50m, 공유 저작물 → 512×256칸, 줄마다 바다·땅 길이를 번갈아 적음) */
  let LAND=null;function land(){if(LAND)return LAND;const s='wAwAwAwAwAwAwAwAwAmDBCCBQpHkLbXhDpAjfhIDhTCDIBoVjaDDhCEiIjBFIBhKCjXjXKBCBEBUDiIhTBDBhBGHEBEhLIjVjSBEhEIiBBBhKDEPicMjSjKEMNBOJiFhMOjIICEjMjBDHHCFDGCREiJhQKBDjOHjLifEUEIOKiIhRGEEjRCjLiVGcDFBBQKiLhQDiGChPIjIiSFBBBFFCFDBGDJFCFDOiFjUKhHBDVifiXBBREHCDDHCIfhXjOIhGhChBLhSieGCCPECSfhWjLHhFhFhEHHEhKiPKhBChThVjKFhIhCCCifiPNMDFGCHDQehTjJFTBOhHBOGHSEhUiOTCCBEEJBFEEBOchRjKFSFDBFBCiFQEhUiNICPBEGGBDFFBQbhPjJGTFDBCGCiDOPhLDvcBcMBChNWJGEeUhJCDhfLhCFNJBNBjMdZcQDBDCBKXHGJKBPShOhbRhICJICjbLBCEBDGXhEEYDVEFCGBBEGEBBPSDBhGhZBBbSCPHEGCkHDMBCoXdVBGCBLCGCEBkRGoQhDGCFhCCEBkRHoOhGECDhCDkXIBEoGcDHGhEEkZACLoFODOImHBFCCBoTBZCleBCCBCJBRjICHFDELTRZLhEPERCmJCNBNjFEFCCMLTPdEhFRDmeCWjJLBQFCCUNiFQEnBBVjHNBEBCHHDXLhSBQSFmKCQGUjHWJJBWKiDSFmBFDCOJVZBiLXMeIiESFmAGBDMMTBCRBGEiHZLGCbDiEUFDGlTKFBBTaLDCQhfYMGDjBUHlSCGIEYaBCJWhfWOCGiUBMFDJGlLZEZhAECBXheWWiOBBDPBFIKlGYHZfDCDYheWViPGQCCHCBDDBlEZJYdDhAiCRWiOFQDDGGlHZKYaEhEiDOXiNGOEBFJlFaJaYCBBhGiIHbiIDCFOGMlDcJaWBhPiFEfiFFDENECBEEBlHaJaSChPCBiFEhAiDFFEMlcWGciDCDiFDhBiBFDHGmCBCSEeiJiDEhBiBFDIEmGSDfiKiDChCiBCFJDmEBCSDfiKjCDCiJIBmFCChUiKjBDCiJCHmGCDhTiMiVECGEBBiNmICDhTiOiQCFIHiJmLCBhViPiVIIiFmODBhViPiVNEiHmKEBhViPiWEBJCiIhXCREjaFChUiQiXCCiThNDEEPGjZhciQiZiVUBXFUHjZGBhWiPiRCEiYUDUHBFNGjZHChViPiOFCiaOCEETPLGjYIGhRiPiNiXSCDFFDRRLFjWJHhRiPiMiYSHCCEGOTJHjPNFhUiPiNiXRIBEGENGEJKIjMOBhYiPiLiaOLBFFEZFMIjLPBhXiPiIicOLCHFCGDhCEjBCKPChXiQiHicNEBHCICEFEhBGieDDBFRDhWiQiGidNMBKBFFEhAHibFBEERDhWiRiEieNWBGGChBHibKFPDhXiSiCifMTEIDFhAHicCCHENEhXiSiCjDGJBBIECJCGhBFjBGEKGhYiTiBjDCIObBDCDjZIEKGhYiUiAjDCFSSBQjXKEFLhYiUhfjEYfCDjXJEFKhaiXhajFYhFjYPIheiZhXjEchCjaMHiBiZhVjFhBJERjaNDiEiahTjFhEGHOjcMCiFiaDChNjGhGELEDCjdMCiFibCChNjGhICkRiTibCDhBFCBDjGiTCjHiSidCBZFCKDjEiUDjFiTieBCWTDjDiVEjEiTidDCUUEifiDCUEjCiUieDCTVDifiDDUFEBiaiVjACCSVDieiFDTKiaiVjACDRWCidiGDVGBCiYiWjADDPjWiHDUFCPiKDBiTjCCDOcBiYiIEUBGPiIDCiTjDBENjUiKEcOiGECiTjJMUGiaiKEdOiDGBiUjKLTBDFiXiMDeNfBfiffBiKMMDLDiViNDcPZHXBDjChBBiIMJFNEiTiNDcQBDUHVEBjDhCBiHNIFOECBiQiMEZVUJTFCjChCBiIMIFUFiMiMFYVSMRFDjCjMNDHTBBHiKiNFWXQORECjDjOVOCHBGBiHiOEVYPPRUDiSjQTjGiPESaOQSTDiSjTPjGiQFOdNRDBPSDiSjWCDNjAiQFNfKTCDPQDiTjcOieiREMhAJZQQCiTjdNieiTCJhEIZQQCiTkAJifiUBHhGIaQPFiQkDGifiZhJIaCBNQBCBiQkEFRBiNiWhNHaCDKRBCBBBiOkFEPCCBiMiVJChCHaCEJSCCCiNkGDMKiMiTFGhDGaCFHTFiOkGEKPBDBBiDidhDFbBIDRBEFiNkIDEBEGBOiEibhEFBBZBICRBFCCBiNkJGBCBWiEibhFCDBZCHBRBJDiMkLDCciBiahKDYDfGiMkNBDciBiZhKDZChBEiMkSciCiWhMCaDVBJDiNkShBheRFhfhMBcDTDJCiNkShDheMIheiCDFERFiXkShEheCShciEEDEPGiYkShFiWhXiFDDEOHiYkShGiWhViHECDNHiZkQhIiWhTiKECDKKiYkQhJiVhSiMFBCHCBKNBiKkPhKiUhSiLBCIGOCDDBDCiJkOhLiUhQiQGIMDBECEBiKjeBPhNiShQiRFIMDBKBDBCBiDkNhSiOhPiTFILDBCDKFCBhekNhTiNhOiUGBBFKEDEBJEEChbkNhUBBiLhMiWIFJDEPDDGhYkOhaiHhKiXHCBFHDCBCFCBECEBKhVkNhdiGhJiYGMBGBBDOBBPhSkMhfiGhHiaFTBCCSOJChGkNiBiDhHicDTBDBVMHBhIkNiBiDhHjABhGBFNCDFBhDkOiAiEhGieFCChGNLBhCkPiAiDhGjAJhENhOkPhfiFhFjFHNBSJCEPBdkQheiFhFjNECDECUEEDhNkQheiFhGjQCFCfEOBckRhciGhGjSBEBhCDhKkRhbiIhGkQBhVkShZiJhGjfCBCMBhVkShYiJhHkAJHChUkThWiJhILCjSJHDhUkThWiJhIKDjRKHDhUkUhViIhJKEjKECJIFhSkVhUiIhJJFjJQIGeBSkWhTiIhIIHjJSGGhRkYhRiIhIGIjJVEGfCOCkahOiJhGIHjIYCIhQkbhNiJhEJIjIhChMCCkchMiJhDLHjHhDhQkchMiKhBMHjGhGhOkchLiMfNGjEhKhNkchKiNfNGjBhOWBVkchKiOeMHifhQXBUkchJiPfKIidhTXBTkchIiQfLGiehVhJkchEiUfLGidhWhJkchBiYdMFiehXhIkchAiZbPEifhXhHkbhAiaajThYhGkbhAiaajShZhGkbhAibZjThYhGkbhAibYjUhYhGkbhAicXjVhYhFkahAieVjWhXhGkafifUjXhXhGkaejBTjYhWhGkadjCSjZhWhGkacjEQjaTFdhHkabjFOjcONahHkabjFNjdMQDBUhIkaajGJkBGWCCThJkZVCDnSEaBBShJkZWoWRhACIkYXoXQhBCHkYXoYOhDCGkXYoYOhDDCBCkXXobEBEhGGCkYRqOGDkXRqQEEkXQqSCFkXNBCpHFhCDBBGkXNpKFhBEIkWQpJEhAEJkWBBMpLDhAEKkYLqNFLkWNqLGMkWLqMGNkVLqNFOkVMqfkWNqdkVNqekUMmCBkdkVLmCCkckVKrBkVJrCkVBBHMEqSkXHrCkXEBDrBkXJrAkaIhKBpTkdDrAwAwAwAwAwAwAwAwAwAwAwAlMDqRlFBBBBDBCqRlFEqXlEEnYBiflCFlBJhYBCBBLEHOCFLhckeGlBOhFiVhTlADkchEQiehPlAEBBkUhJMjIEBhEkZEDIkHDGhLKjUfkVBEEBJjOBXhTHjcckVCEEBJiOBDCJVDCBCFhaEkISkWJBJiGBBCCKBjBEkLQjRHdCDFCJiGjQDkPOjNCFBJBCBeKiCjTCkROiLDhAaEGCWhfoFSiOCBDICDBNhahZBGoCVhehFPhWheoBZhTDBjOhboHZhMjShZoQZhJEDjDiAoVYfjZhFBRoaEDQhCjHBINBZJLpATXEKjHCCKGYKLoYbaEOjINCGCMMSBGoIchKjLOIILRoVcYBJjehFpAbhEjfVGFpFYhFkDIpcUMKBDGkJDqFPSCBvJCQQvAwAwAwAwAwAwAwA',A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',M=new Uint8Array(512*256),C={};for(let i=0;i<64;i++)C[A[i]]=i;
    let p=0,v=0;for(let i=0;i<s.length&&p<M.length;){let a=C[s[i++]];if(a>=32)a=(a-32)*32+C[s[i++]];if(v)M.fill(1,p,p+a);p+=a;v^=1;if(a&&p%512===0)v=0;}
    const F=new Float32Array(512*256);/* 살짝 번지게 해 해안의 얕은 바다와 부드러운 해안선을 얻음 */for(let j=0;j<256;j++)for(let i=0;i<512;i++){let q=0,n=0;for(let b=-1;b<=1;b++){const y=j+b;if(y<0||y>255)continue;for(let a=-1;a<=1;a++){const w=(a?1:2)*(b?1:2);q+=w*M[y*512+(i+a+512)%512];n+=w;}}F[j*512+i]=q/n;}return LAND=F;}
  function landAt(lon,lat){const F=land();let x=(lon/360+0.5)*512-0.5,y=(0.5-lat/180)*256-0.5;const i=Math.floor(x),j=clamp(Math.floor(y),0,254),a=x-i,b=clamp(y-j,0,1),i0=(i+512)%512,i1=(i+513)%512;return(F[j*512+i0]*(1-a)+F[j*512+i1]*a)*(1-b)+(F[j*512+512+i0]*(1-a)+F[j*512+512+i1]*a)*b;}
  const spots=(L,lon,lat)=>{let v=0;for(const s of L){let d=lon-s[0];if(d>180)d-=360;else if(d<-180)d+=360;const q=(d*cos(lat*0.01745)/s[2])**2+((lat-s[1])/s[3])**2;if(q<6)v+=s[4]*exp(-q);}return v;};
  const DES=[[10,23,28,9,1],[-8,22,12,8,.7],[47,23,11,9,1],[60,31,10,6,.8],[72,27,5,4,.6],[84,40,9,4,1],[105,42,11,4,.8],[62,43,12,5,.6],[132,-25,15,8,1],[21,-23,7,6,.7],[-69,-24,3,9,1],[-68,-45,4,7,.7],[-111,33,8,6,.9],[-116,41,6,4,.5],[45,7,5,5,.5]],
    MTN=[[84,32,14,4,1],[92,34,10,5,.9],[-71,-15,3,14,.9],[-70,-33,2,8,.9],[-108,42,7,9,.6],[-122,50,6,6,.5],[10,46,5,2,.6],[45,40,8,3,.5],[75,40,8,3,.7],[38,9,4,4,.5]],
    CITY=[[-74,41,6,4,1],[-85,40,11,6,.7],[-82,31,8,5,.5],[-97,32,6,5,.5],[-120,37,4,5,.6],[-99,20,5,3,.6],[-46,-23,6,4,.7],[-58,-34,4,3,.5],[2,49,9,6,.9],[12,48,10,7,.8],[25,50,12,7,.5],[37,56,6,4,.6],[-3,53,4,4,.8],[31,30,2,3,.9],[50,28,5,4,.6],[77,28,8,4,.9],[78,18,8,8,.7],[90,24,4,3,.8],[116,38,7,6,1],[120,31,5,5,1],[113,23,4,3,.9],[127,37,2,2,1],[137,36,5,3,1],[107,-7,5,2,.8],[101,14,4,4,.6],[121,15,2,3,.6],[6,7,6,3,.4],[28,-26,4,3,.5],[151,-33,3,3,.4],[145,-37,3,2,.4]],
    MARE=[[-16,33,17,15,1],[17,28,10,9,1],[31,8,13,9,1],[59,17,7,5,1],[51,-6,9,11,.8],[35,-15,6,6,.8],[-17,-20,12,10,.8],[-39,-24,7,6,.9],[-55,14,15,26,.9],[-24,8,10,8,.7],[0,56,38,4,.6],[-8,12,8,6,.4]],
    MARS=[[70,9,9,14,1],[-30,43,26,12,.8],[-15,-3,18,5,.7],[25,-5,14,4,.7],[-60,-25,30,8,.6],[130,-25,34,9,.8],[-160,-32,34,8,.7],[90,-60,30,9,.4],[-110,4,28,18,-.6],[70,-42,13,9,-.8],[25,20,20,12,-.4]];
  const JUP=[[-90,[118,112,108]],[-62,[140,131,121]],[-50,[174,160,142]],[-42,[182,164,142]],[-36,[208,192,168]],[-31,[176,150,126]],[-27,[222,206,182]],[-22,[226,210,186]],[-19,[172,124,96]],[-15,[190,150,118]],[-11,[164,116,88]],[-8,[180,132,100]],[-5,[228,210,182]],[0,[238,226,202]],[5,[230,214,186]],[8,[188,144,110]],[12,[158,108,80]],[17,[174,124,94]],[20,[228,216,194]],[25,[224,212,190]],[29,[178,138,104]],[32,[216,202,178]],[38,[182,154,128]],[43,[198,184,162]],[50,[170,158,142]],[65,[142,132,122]],[90,[126,118,112]]],
    SAT=[[-90,[158,150,124]],[-72,[188,172,128]],[-55,[208,188,142]],[-42,[220,202,156]],[-30,[212,190,142]],[-18,[232,214,168]],[-8,[226,206,158]],[0,[244,230,190]],[8,[236,218,172]],[16,[224,202,152]],[28,[232,214,168]],[40,[214,194,148]],[52,[206,188,146]],[68,[184,170,134]],[80,[160,156,136]],[90,[138,146,140]]];
  /* 띠 무늬: 씨앗마다 다른 띠의 폭과 밝기 */
  function belts(seed,A,B,n){const L=[],R=rng(seed);let y=-90,k=R()<0.5?0:1;while(y<90){const w=(150/n)*(0.35+R()*1.3)*(0.6+0.5*cos(y*0.0175));L.push([Math.min(y+w*0.25,90),mx3(k?A:B,k?B:A,R()*0.45)]);L.push([Math.min(y+w*0.75,90),mx3(k?A:B,k?B:A,R()*0.35)]);y+=w;k^=1;}return L;}
  const glowC=t=>rmp([[0,[0,0,0]],[0.18,[70,8,2]],[0.4,[205,52,10]],[0.65,[255,132,38]],[0.85,[255,206,120]],[1,[255,244,214]]],t);
  /* 가스 행성의 띠와 소용돌이 */
  function gasPar(o,R){const k=o.k,s=o.seed|0,T=o.T||130;let L,am=1,sw=1,spot=null;
    if(k==='jupiter'){L=JUP;spot=[-60,-22,9.5,5.6,[196,102,70]];}
    else if(k==='saturn'){L=SAT;am=0.45;sw=0.6;}
    else if(k==='uranus'){L=[[-90,[150,206,214]],[0,[168,218,224]],[45,[180,226,230]],[90,[202,236,238]]];am=0.08;sw=0.4;}
    else if(k==='neptune'){L=[[-90,[120,172,206]],[-60,[126,180,212]],[-20,[140,192,218]],[10,[132,184,214]],[50,[128,180,210]],[90,[118,170,204]]];am=0.14;sw=0.5;spot=[40,-21,9,5,[92,140,184]];}
    else if(k==='ice2'){const c=T<250?[[150,206,216],[176,222,228]]:T<450?[[196,214,226],[224,234,240]]:T<900?[[150,140,136],[182,170,160]]:[[112,94,86],[146,122,108]];L=belts(s,c[0],c[1],7);am=0.12;sw=0.45;} /* 작은 가스 행성: 연무에 덮여 무늬가 거의 없음 */
    else{const c=T<180?[[232,218,192],[150,100,70]]:T<360?[[240,243,246],[188,204,220]]:T<850?[[58,104,172],[34,68,128]]:T<1450?[[46,46,58],[26,26,36]]:[[150,140,130],[104,96,92]];L=belts(s,c[0],c[1],T<180?13:T<360?10:6);am=T<180?1:T<360?0.6:0.35;if(h1(s,3)<0.6&&T<360)spot=[R()*300-150,(R()<0.5?-1:1)*(14+R()*24),6+R()*6,3.5+R()*3,T<180?[188,104,74]:[214,222,232]];}
    return{L,am,sw,spot,T};}
  /* 표면 한 가지: o = {k: 종류, seed, …} → 점 함수 (x,y,z,경도°,위도°,out) */
  function surfFn(o,W){const k=o.k,s=o.seed|0,R=rng(s*7+13),sx=R()*50,sy=R()*50,sz=R()*50;
    const cloud=(x,y,z,la,cv)=>{const a=Math.abs(la),wx=fb(x*1.6+sx,y*1.6,z*1.6+3,3),wy=fb(x*1.6-4,y*1.6+sy,z*1.6,3),q=fb(x*2.6+wx*1.9+sz,y*4.4+wy*1.9,z*2.6+wx*1.3,6)+0.35*fb(x*11+wx*5,y*15+wy*5,z*11+sx,3);
      return clamp((q+cv+0.10*exp(-(((la-6)/8)**2))-0.16*exp(-(((a-24)/9)**2))+0.13*exp(-(((a-56)/14)**2)))*2.6,0,1);}; /* 적도 수렴대와 중위도 폭풍대는 구름이 많고, 아열대는 맑음 */
    if(k==='cmb'){const mx=W/9;return(x,y,z,lo,la,q)=>{const c=rmp(CMP,clamp(cmbT(x,y,z,s,mx)/300,-1,1));q[0]=c[0];q[1]=c[1];q[2]=c[2];};}
    if(k==='star'||k==='giant'){const [r,g,b]=o.col,sp=o.spot||0,gr=o.gran==null?1:o.gran;
      if(k==='giant'){const cv=o.cv==null?1:o.cv;return(x,y,z,lo,la,q)=>{const w=fb(x*1.3+sx,y*1.3,z*1.3,3),n=fb(x*2.3+w*1.6+sy,y*2.3+w,z*2.3+sz,4),m=rdg(x*3.1+w+sz,y*3.1,z*3.1+sx,3),v=0.94+(clamp(0.76+n*0.90+(m-0.5)*0.28,0.22,1.16)-0.94)*cv;q[0]=Math.min(255,r*(0.52+0.52*v));q[1]=Math.min(255,g*(0.18+0.86*v*v));q[2]=Math.min(255,b*(0.05+0.95*v*v*v));};}
      return(x,y,z,lo,la,q)=>{let v=1;if(gr>0){v+=gr*(0.055*fb(x*34,y*34,z*34+sx,2)*2+0.05*fb(x*9+sy,y*9,z*9,3)*2);} /* 쌀알 무늬와 초대형 쌀알 무늬 */
        if(sp>0){const a=Math.abs(la),band=exp(-(((a-(16+20*sp))/(9+22*sp))**2)),n=fb(x*5.2+sz,y*5.2+sx,z*5.2,2)+0.32*fb(x*19,y*19,z*19+sy,2),t=0.53-0.24*sp,qn=n*1.35*(0.55+0.45*band)+0.12*band*sp,u=ss(t-0.02,t+0.02,qn),um=ss(t+0.07,t+0.13,qn);v*=1-0.24*u-0.46*um;v+=0.05*band*ss(0.2,0.45,n)*(1-u);}
        q[0]=Math.min(255,r*v);q[1]=Math.min(255,g*(v<1?v*(0.93+0.07*v):v));q[2]=Math.min(255,b*(v<1?v*(0.82+0.18*v):v));};}
    if(k==='earth')return(x,y,z,lo,la,q)=>{const n1=fb(x*22,y*22,z*22,3),n2=fb(x*22+9,y*22,z*22+5,2),L=landAt(((lo+n1*2.2+540)%360)-180,clamp(la+n2*1.6,-90,90)),a=Math.abs(la),f=fb(x*7+3,y*7,z*7,5);
        const ice=la>0?ss(74,83,la+f*10):ss(62,70,-la+f*7),gl=spots([[-41,72,14,10,1.6]],lo,la);let c;const ld=ss(0.44,0.56,L);
        if(ld>0){const dz=clamp(spots(DES,lo,la)*1.1+f*0.5,0,1),mt=clamp(spots(MTN,lo,la)+f*0.4,0,1),bo=ss(46,60,a),tu=ss(62,72,a);let l=mx3([28,66,26],[66,84,40],clamp(0.45+f*1.4,0,1));if(a<13)l=mx3(l,[20,58,22],0.7);l=mx3(l,[44,66,42],bo);l=mx3(l,[112,106,86],tu*0.8);l=mx3(l,[204,172,122],dz);l=mx3(l,[122,102,78],mt*0.7);l=mx3(l,[240,244,250],clamp(ice+gl+(mt>0.85&&a>25?(mt-0.85)*4:0),0,1));c=l;}
        if(ld<1){const sh=ss(0.06,0.45,L),w=mx3([5,18,48],[16,66,104],sh*0.75),e=la>0?ss(77,84,la+f*8):ss(66,72,-la+f*6),wt=mx3(w,[226,236,246],e);c=c?mx3(wt,c,ld):wt;}
        q[0]=c[0];q[1]=c[1];q[2]=c[2];q[3]=255*(1-ld)*(1-ice);q[4]=255*cloud(x,y,z,la,-0.02);q[5]=128+ld*(f*26+spots(MTN,lo,la)*fb(x*18,y*18,z*18,3)*58);
        if(o.city){const cl=clamp(spots(CITY,lo,la),0,1.2)*ld,p=fb(x*70,y*70,z*70,2);const v=clamp((p+cl*0.34-0.33)*4.2,0,1)*Math.min(1,cl*1.8);q[6]=255*v;q[7]=196*v;q[8]=112*v;}};
    if(k==='terra'){ /* 바다와 대륙이 있는 암석 행성. sea = 바다 비율, veg = 식물 색, ice = 얼음이 시작되는 위도, sub = 항성을 늘 마주 보는 면 */
      const lv=o.sea==null?0.55:o.sea,vg=o.veg,dry=[168,138,98],rk=[122,104,84],cv=o.cv==null?0:o.cv,il=o.ice==null?72:o.ice,wc=o.sc||[5,20,50];
      return(x,y,z,lo,la,q)=>{const w=fb(x*1.2+sx,y*1.2+sy,z*1.2,3),e=fb(x*1.35+w*0.9+sz,y*1.35+w*0.6,z*1.35+sx,7)*1.15+0.5,ld=ss(lv-0.008,lv+0.012,e),a=o.sub?Math.acos(clamp(x,-1,1))*57.3:Math.abs(la),f=fb(x*8+sy,y*8,z*8,4),hh=(e-lv)/(1-lv+0.05);let c;
        if(ld>0){let l=mx3(dry,rk,clamp(0.4+f*1.6,0,1));if(vg){const wet=clamp(0.75-1.1*exp(-(((a-25)/10)**2))+f*1.1,0,1);l=mx3(l,vg,wet*0.9);}l=mx3(l,[128,112,94],ss(0.35,0.75,hh));l=mx3(l,[236,240,246],ss(0.72,0.95,hh+f*0.2));c=l;}
        if(ld<1){const w2=mx3(wc,[wc[0]+14,wc[1]+52,wc[2]+52],ss(lv-0.07,lv,e)*0.8);c=c?mx3(w2,c,ld):w2;}
        const ic=ss(il-5,il+4,a+f*14);c=mx3(c,[228,236,246],ic);q[0]=c[0];q[1]=c[1];q[2]=c[2];q[3]=255*(1-ld)*(1-ic);q[5]=128+ld*(1-ic*0.7)*(hh*70+f*26);
        let cl=cloud(x,y,z,o.sub?90-a:la,cv);if(o.sub)cl=clamp(cl*0.7+ss(48,18,a+f*22)*0.95,0,1)*(1-0.8*ss(75,110,a));q[4]=255*cl;
        if(o.city){const p=fb(x*52,y*52,z*52,2),v=clamp((p+0.30*ss(0.10,0.0,Math.abs(hh-0.10))-0.24)*3.6,0,1)*ld*(1-ic);q[6]=o.city[0]*v;q[7]=o.city[1]*v;q[8]=o.city[2]*v;}};}
    if(k==='rock'){ /* 대기가 없는 암석 행성과 위성: 분화구, 어두운 바다, 밝은 빗살 */
      const c0=o.c0||[118,108,98],c1=o.c1||[74,66,60],dn=o.cr==null?0.62:o.cr;
      return(x,y,z,lo,la,q)=>{const f=fb(x*2.1+sx,y*2.1+sy,z*2.1,5),g=fb(x*13,y*13+sz,z*13,3);let hh=f*0.5+g*0.35,al=0;for(const [F,W] of [[4.2,0.9],[9.5,0.5],[21,0.26],[43,0.12]]){const r=craters(x,y,z,F,s,dn);hh+=r[0]*W*0.6;al+=r[1]*W;}
        let m=clamp(0.42+f*1.5,0,1);if(o.moon)m=clamp(spots(MARE,lo,la)*1.5+f*0.7-0.12,0,1);const c=mx3(c0,c1,m),v=1+g*0.35+al*0.45;q[0]=Math.min(255,c[0]*v);q[1]=Math.min(255,c[1]*v);q[2]=Math.min(255,c[2]*v);q[3]=0;q[5]=clamp(128+hh*70*(1-m*0.4),0,255);};}
    if(k==='mars')return(x,y,z,lo,la,q)=>{const f=fb(x*3+sx,y*3,z*3,5),g=fb(x*15,y*15,z*15+sz,3),r=[craters(x,y,z,8,s,0.4)[0]],m2=craters(x,y,z,19,s,0.5)[0],m=clamp((o.real?spots(MARS,lo,la):f*1.6)+f*0.7+g*0.25,0,1);let c=mx3([204,142,98],[112,80,64],m);c=mx3(c,[226,176,134],clamp(-spots(MARS,lo,la)*0.6-f*0.6,0,0.7));
        const v=1+g*0.22,ic=Math.max(ss(80,84,la+f*7),ss(82,86,-la+f*6));let h=f*0.7+g*0.18+r[0]*0.20+m2*0.09;if(o.real){const vm=exp(-(((la+9+0.10*(lo+70)+f*9+g*4)/1.7)**2))*ss(-98,-84,lo)*ss(-34,-50,lo)*(0.7+g*0.8);h-=vm*1.0;c=mx3(c,[104,62,46],clamp(vm*0.5,0,1));for(const [p,l] of [[-134,19],[-120,-8],[-113,1],[-104,12]]){const d=Math.hypot((lo-p)*cos(la*0.01745),la-l);h+=2.2*exp(-((d/4.5)**2))-1.6*exp(-((d/0.9)**2));}}
        c=mx3([c[0]*v,c[1]*v,c[2]*v],[238,236,232],ic);q[0]=c[0];q[1]=c[1];q[2]=c[2];q[3]=0;q[4]=255*clamp((fb(x*3.4+sy,y*6,z*3.4,5)-0.30)*2,0,0.5);q[5]=clamp(128+h*44,0,255);};
    if(k==='ice')return(x,y,z,lo,la,q)=>{const f=fb(x*2.2+sx,y*2.2,z*2.2,5),w=fb(x*3,y*3+sy,z*3,3),l1=1-Math.min(1,abs(gn(x*3.1+w+sz,y*3.1+w,z*3.1))*22),l2=1-Math.min(1,abs(gn(x*6.3+w*2,y*6.3,z*6.3+sx))*16),r=craters(x,y,z,11,s,0.25),t=clamp(0.35+f*1.6,0,1)*(o.red==null?0.5:o.red);let c=mx3([222,230,238],[176,140,112],t);c=mx3(c,[150,104,80],Math.max(l1*0.55,l2*0.35)*(o.red==null?0.5:o.red)*1.4);
        q[0]=c[0]+r[1]*16;q[1]=c[1]+r[1]*16;q[2]=c[2]+r[1]*16;q[3]=40;q[5]=clamp(128+(f*0.5+r[0]*0.25-l1*0.16-l2*0.08)*60,0,255);};
    if(k==='venus')return(x,y,z,lo,la,q)=>{const a=la*0.01745,L=lo*0.01745+1.5*Math.abs(a)+o.seed,c0=cos(a),X=c0*cos(L),Z=c0*sin(L),w=fb(X*1.5+sx,y*2.5,Z*1.5,3),n=fb(X*2.2+w*1.4,y*7+w,Z*2.2+sz,6),v=clamp(0.5+n*0.9,0,1),c=mx3(o.c0||[196,164,112],o.c1||[242,228,196],v);q[0]=c[0];q[1]=c[1];q[2]=c[2];q[3]=0;q[5]=128;};
    if(k==='desert')return(x,y,z,lo,la,q)=>{const f=fb(x*2.4+sx,y*2.4,z*2.4,6),g=rdg(x*11+f*4,y*19,z*11+sz,2),r=craters(x,y,z,9,s,0.22),c=mx3([206,164,112],[132,92,64],clamp(0.45+f*1.5,0,1)),v=0.9+g*0.18;q[0]=c[0]*v;q[1]=c[1]*v;q[2]=c[2]*v;q[3]=0;q[4]=255*clamp((fb(x*3+sy,y*5,z*3,5)-0.22)*2,0,0.55);q[5]=clamp(128+(f*1.0+r[0]*0.3+(g-0.5)*0.2)*60,0,255);};
    if(k==='lava'){const hot=clamp(o.hot==null?0.5:o.hot,0,1);return(x,y,z,lo,la,q)=>{const w=fb(x*1.7+sx,y*1.7,z*1.7,3),f=fb(x*4+w,y*4,z*4+sz,5),cr=Math.pow(rdg(x*3.4+w*1.5,y*3.4+w,z*3.4+sy,4),7)*2.2,a=o.sub?ss(80,25,Math.acos(clamp(x,-1,1))*57.3+f*30):0.35,m=clamp(cr*(0.35+hot)+a*(0.55+hot*0.6)*(0.7+f),0,1),c=mx3([58,48,44],[30,24,24],clamp(0.5+f*1.4,0,1));
        q[0]=c[0];q[1]=c[1];q[2]=c[2];q[3]=0;q[5]=clamp(128+(f*0.8-m*0.6)*60,0,255);const e=glowC(clamp(m*(0.42+0.5*hot),0,1));q[6]=e[0];q[7]=e[1];q[8]=e[2];};}
    /* 가스 행성 */
    const {L,am,sw,spot,T}=gasPar(o,R);
    const hot=clamp((T-900)/1500,0,1);
    return(x,y,z,lo,la,q)=>{const jet=sin(la*0.21+s)*0.6,w=fb(x*2+sx,y*5,z*2+jet,3),w2=fb(x*5.5+w*2.4+sz,y*16+w*2,z*5.5+jet*2,5),w3=fb(x*14+w2*3,y*42+w2*3,z*14+sx,3);let l=la+(w*7+w2*6.5+w3*2.2)*sw*(1-0.5*ss(50,80,Math.abs(la))),c=rmp(L,clamp(l,-90,90)),v=1+(w2*0.20+w3*0.16)*am;
      if(spot){let d=lo-spot[0];if(d>180)d-=360;else if(d<-180)d+=360;const u=d*cos(la*0.01745)/spot[2],p=(la-spot[1])/spot[3],r=Math.hypot(u,p),t=Math.atan2(p,u);if(r<2.2){const sc=mx3(spot[4],[spot[4][0]*0.86,spot[4][1]*0.8,spot[4][2]*0.8],0.5+0.5*sin(r*9+t*1.0+w2*3));c=mx3(c,[Math.min(255,c[0]*1.1),Math.min(255,c[1]*1.1),Math.min(255,c[2]*1.1)],0.8*exp(-(((r-1.25)/0.22)**2)));c=mx3(c,sc,ss(1.12,0.86,r));}}
      if(k==='neptune'){const cl=ss(0.30,0.5,fb(x*3+sx,y*17,z*3,4))*0.5;c=mx3(c,[236,244,250],cl);}
      q[0]=c[0]*v;q[1]=c[1]*v;q[2]=c[2]*v;q[3]=0;q[5]=128;
      if(hot>0){const la2=la*0.01745,lh=(lo-28)*0.01745,m=o.sub?clamp(cos(la2)*cos(lh),0,1):0.5,h=clamp(Math.pow(hot,0.9)*(0.15+0.80*Math.pow(m,1.6))*(1+w2*0.6),0,1),e=glowC(h);q[6]=e[0];q[7]=e[1];q[8]=e[2];}};} /* 뜨거운 목성: 가장 뜨거운 곳이 바람에 밀려 항성 바로 아래에서 동쪽으로 치우침 (Knutson 외 2007) */
  const HASC={earth:1,terra:1,mars:1,desert:1},HASH={earth:1,terra:1,rock:1,mars:1,ice:1,desert:1,lava:1};
  function surfNew(o,w,h){const t={o,w,h,row:0,d:new Uint8ClampedArray(w*h*4)};if(HASC[o.k])t.c=new Uint8ClampedArray(w*h);if(HASH[o.k])t.m=new Uint8ClampedArray(w*h).fill(128);if(o.city||o.k==='lava'||(o.T||0)>900&&o.k!=='star'&&o.k!=='giant')t.e=new Uint8ClampedArray(w*h*4);return t;}
  function surfRows(t,j1){const f=t.f||(t.f=surfFn(t.o,t.w)),{w,h,d,c,e}=t,q=[0,0,0,0,0,128,0,0,0];for(;t.row<j1;t.row++){const j=t.row,la=90-(j+0.5)/h*180,a=la*Math.PI/180,cl=cos(a),y=sin(a);for(let i=0;i<w;i++){const lo=(i+0.5)/w*360,b=lo*Math.PI/180,p=j*w+i,o=p*4;q[3]=q[4]=q[6]=q[7]=q[8]=0;f(cl*cos(b),y,cl*sin(b),lo>180?lo-360:lo,la,q);d[o]=q[0];d[o+1]=q[1];d[o+2]=q[2];d[o+3]=q[3];if(c)c[p]=q[4];if(t.m)t.m[p]=q[5];if(e){e[o]=q[6];e[o+1]=q[7];e[o+2]=q[8];}}}return t;}
  const surf=(o,w,h)=>{const t=surfRows(surfNew(o,w,h),h);delete t.f;return t;};
  /* 공 그리기: 빛의 방향 L, 대기, 구름과 그 그림자, 바다 반짝임, 산과 분화구의 음영, 스스로 내는 빛 */
  const PAD=1.07,ORB={},ORL=new Map(),ORV=new Map();
  function orbLut(n){let U=ORB[n];if(U)return U;const N=n*n;U=ORB[n]={u:new Float32Array(N),v:new Float32Array(N),z:new Float32Array(N),a:new Float32Array(N)};for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const x=((i+0.5)/n*2-1)*PAD,y=(1-(j+0.5)/n*2)*PAD,r=Math.hypot(x,y),e=PAD*2/n;if(r>=1){U.z[k]=-r;U.a[k]=0;continue;}const z=Math.sqrt(1-r*r);U.z[k]=z;U.a[k]=clamp((1-r)/e,0,1);U.u[k]=Math.atan2(x,z)/TAU;U.v[k]=0.5-Math.asin(y)/Math.PI;}return U;}
  const keep=(M,k,v,n)=>{M.set(k,v);if(M.size>n)M.delete(M.keys().next().value);return v;};
  /* 표면의 세로 자리: 그림의 크기가 같으면 늘 같음 */
  function orbRow(n,W,H){const k=n+'|'+W;let q=ORV.get(k);if(q)return q;const U=orbLut(n),N=n*n;q={a:new Int32Array(N),b:new Int32Array(N),f:new Float32Array(N)};for(let i=0;i<N;i++){if(U.z[i]<=0)continue;const fv=U.v[i]*H-0.5;let j0=Math.floor(fv);const f=fv-j0;if(j0<0)j0=0;let j1=j0+1;if(j1>H-1){j1=H-1;if(j0>j1)j0=j1;}q.a[i]=j0*W;q.b[i]=j1*W;q.f[i]=f;}return keep(ORV,k,q,6);}
  /* 빛의 자리가 같으면 늘 같은 값: 기울기, 바다의 반짝임, 대기의 빛, 바깥 테두리 */
  function orbLit(n,L,atm){const q=x=>Math.round(x*400)/400,k=n+'|'+q(L[0])+'|'+q(L[1])+'|'+q(L[2])+(atm?'a':'');let G=ORL.get(k);if(G)return G;const U=orbLut(n),N=n*n,l=Math.hypot(L[0],L[1],L[2]+1)||1,hx=L[0]/l,hy=L[1]/l,hz=(L[2]+1)/l;
    G={df:new Float32Array(N),ka:new Float32Array(N),kb:new Float32Array(N),sp:new Float32Array(N),rm:new Float32Array(N),am:new Float32Array(N)};
    for(let j=0,k=0;j<n;j++){const y=(1-(j+0.5)/n*2)*PAD;for(let i=0;i<n;i++,k++){const nz=U.z[k],x=((i+0.5)/n*2-1)*PAD;
      if(nz<=0){const r=-nz,h=exp(-(r-1)/0.017)*clamp((PAD-r)/0.02,0,1);if(h>=0.01)G.rm[k]=h*clamp((x*L[0]+y*L[1])/r+0.16,0,1.1)*0.75;continue;}
      const df=x*L[0]+y*L[1]+nz*L[2],c=Math.sqrt(Math.max(1-y*y,1e-4)),sl=x/c,cl=nz/c,s=clamp(c*6-0.4,0,1)/9000,e=1-nz,li=clamp(df+0.22,0,1);G.df[k]=df;G.ka[k]=s*(cl*L[0]-sl*L[2])/c;G.kb[k]=-s*(-y*sl*L[0]+c*L[1]-y*cl*L[2]);
      if(df>0){const h=x*hx+y*hy+nz*hz;if(h>0.8){const q2=h*h,q4=q2*q2,q8=q4*q4,q16=q8*q8,q64=q16*q16*q16*q16;G.sp[k]=(150*q64*q64+34*q16)*Math.min(1,df*3);}}
      G.rm[k]=e*e*(0.25+0.75*e)*li*0.95+0.045*li;}}
    return keep(ORL,k,G,8);}
  /* 밝기표: 빛이 비스듬할수록 어둡고, 대기가 있으면 경계에서 붉은 노을이 짐 */
  const LTN=1024,LTT=[0,1].map(a=>{const t=new Float32Array((LTN+2)*3);for(let i=0;i<=LTN+1;i++){let lt=i/LTN*1.4-0.2,li;if(a){lt+=0.03;li=lt>0.12?lt:lt>-0.12?(lt+0.12)*(lt+0.12)/0.48:0;}else li=lt>0?lt:0;const s=li>0?Math.pow(li,0.62):0,tw=a?clamp(li/0.32,0,1):1;t[i*3]=s*1.03+0.012;t[i*3+1]=(s*1.03+0.012)*(0.80+0.20*tw);t[i*3+2]=(s*1.03+0.014)*(0.60+0.40*tw);}return t;});
  function orb(d,n,T,o,j0,j1){const U=orbLut(n),L=o.light,at=o.atm,rot=((o.rot||0)%1+1)%1,dim=o.dim==null?1:o.dim,dis=o.dissolve||0,W=T.w,H=T.h,D=T.d,Cc=o.cloud===false?null:T.c,rel=(o.relief==null?1:o.relief)*W,Hh=n>=48&&rel>0?T.m:null,E=T.e,cr=(((o.crot||0)%1+1)%1)*W,ek=o.glow==null?1:o.glow,A=o.atmK==null?1:o.atmK,limb=o.limb==null?0.5:o.limb,big=n>=128,k0=(j0||0)*n,N=(j1==null?n:j1)*n,Uz=U.z,Uu=U.u,Ua=U.a,R=orbRow(n,W,H),Ra=R.a,Rb=R.b,Rf=R.f;
    if(!L){for(let k=k0,p=k0*4;k<N;k++,p+=4){const nz=Uz[k];if(nz<=0){d[p+3]=0;if(at){const r=-nz,h=exp(-(r-1)/0.017)*clamp((PAD-r)/0.02,0,1)*0.45*A*dim;if(h>0.01){d[p]=at[0];d[p+1]=at[1];d[p+2]=at[2];d[p+3]=255*Math.min(1,h);}}continue;}
        let u=Uu[k]+rot;u-=Math.floor(u);const fu=u*W-0.5+W,i0=fu|0,au=fu-i0,x0=i0>=W?i0-W:i0,x1=x0+1>=W?0:x0+1,av=Rf[k],w11=au*av,w10=au-w11,w01=av-w11,w00=1-au-w01,b0=Ra[k]+x0<<2,b1=Ra[k]+x1<<2,b2=Rb[k]+x0<<2,b3=Rb[k]+x1<<2;
        let r=D[b0]*w00+D[b1]*w10+D[b2]*w01+D[b3]*w11,g=D[b0+1]*w00+D[b1+1]*w10+D[b2+1]*w01+D[b3+1]*w11,b=D[b0+2]*w00+D[b1+2]*w10+D[b2+2]*w01+D[b3+2]*w11;
        if(limb<0){const f=1-limb*(1-nz);r*=f;g*=f;b*=f;}
        else{const f=limb*(1-nz);r*=1-f*0.80;g*=1-f*1.02;b*=1-f*1.26;if(o.heat){r+=(255-r)*o.heat*0.3;g*=1-o.heat*0.3;b*=1-o.heat*0.6;}} /* 가장자리 어두워짐: 푸른빛일수록 심함 */
        let a=255*Ua[k];if(dis>0){const q=h1(k,7)*0.999;if(q<dis)a*=Math.max(0,1-(dis-q)*8);}d[p]=r*dim;d[p+1]=g*dim;d[p+2]=b*dim;d[p+3]=a;}return;}
    const G=orbLit(n,L,at),Gd=G.df,Ka=G.ka,Kb=G.kb,Sp=G.sp,Rm=G.rm,Q=LTT[at?1:0],a0=at?at[0]*A:0,a1=at?at[1]*A:0,a2=at?at[2]*A:0,city=!!(T.o&&T.o.city),nk=o.nightK||1,sx=Math.round(L[0]*W/170),sy=Math.round(L[1]*H/110)*W,mx=(H-1)*W,LK=LTN/1.4;
    for(let k=k0,p=k0*4;k<N;k++,p+=4){if(Uz[k]<=0){ /* 바깥: 옅은 대기의 빛 */const h=at?Rm[k]*A*dim:0;if(h>0.004){d[p]=at[0];d[p+1]=at[1];d[p+2]=at[2];d[p+3]=h<1?255*h:255;}else d[p+3]=0;continue;}
      const df=Gd[k];if(df<-0.3&&!E){d[p]=d[p+1]=d[p+2]=2*dim;d[p+3]=255*Ua[k];continue;}
      let u=Uu[k]+rot;u-=Math.floor(u);const fu=u*W-0.5+W,i0=fu|0,au=fu-i0,x0=i0>=W?i0-W:i0,x1=x0+1>=W?0:x0+1,av=Rf[k],j0=Ra[k],j1=Rb[k],w11=au*av,w10=au-w11,w01=av-w11,w00=1-au-w01,b0=j0+x0<<2,b1=j0+x1<<2,b2=j1+x0<<2,b3=j1+x1<<2;
      let r=D[b0]*w00+D[b1]*w10+D[b2]*w01+D[b3]*w11,g=D[b0+1]*w00+D[b1+1]*w10+D[b2+1]*w01+D[b3+1]*w11,b=D[b0+2]*w00+D[b1+2]*w10+D[b2+2]*w01+D[b3+2]*w11,lt=df,m=0;
      if(Hh&&df>-0.15){const h0=Hh[j0+x0],h1=Hh[j0+x1],h2=Hh[j1+x0],h3=Hh[j1+x1];lt-=rel*(((h1-h0)*(1-av)+(h3-h2)*av)*Ka[k]+((h2-h0)*(1-au)+(h3-h1)*au)*Kb[k]);}
      if(Cc){let e=fu+cr,c0=e|0;const f=e-c0;while(c0>=W)c0-=W;const c1=c0+1>=W?0:c0+1;m=((Cc[j0+c0]*(1-f)+Cc[j0+c1]*f)*(1-av)+(Cc[j1+c0]*(1-f)+Cc[j1+c1]*f)*av)/255;
        if(big&&m<0.98&&df>0){let s0=c0-sx;if(s0<0)s0+=W;else if(s0>=W)s0-=W;let s1=j0+sy;if(s1<0)s1=0;else if(s1>mx)s1=mx;const sh=1-Cc[s1+s0]*0.00149*(1-m);r*=sh;g*=sh;b*=sh;}
        if(m>0){r+=(246-r)*m;g+=(248-g)*m;b+=(252-b)*m;lt+=(df-lt)*m;}}
      let li=(lt+0.2)*LK;li=li<0?0:li>LTN?LTN:li;const q=(li|0)*3;r*=Q[q];g*=Q[q+1];b*=Q[q+2];
      const s=Sp[k];if(s>0.5){const oc=(D[b0+3]*w00+D[b1+3]*w10+D[b2+3]*w01+D[b3+3]*w11)*s*(1-m)/255;r+=oc;g+=oc*0.96;b+=oc*0.86;}
      if(at){const h=Rm[k];r+=a0*h;g+=a1*h;b+=a2*h;}
      if(E){let nf=ek;if(city){nf=1-(df+0.06)*7;nf=nf<0?0:(nf>1?1:nf)*(1-m*0.75)*nk;}if(nf>0){r+=(E[b0]*w00+E[b1]*w10+E[b2]*w01+E[b3]*w11)*nf;g+=(E[b0+1]*w00+E[b1+1]*w10+E[b2+1]*w01+E[b3+1]*w11)*nf;b+=(E[b0+2]*w00+E[b1+2]*w10+E[b2+2]*w01+E[b3+2]*w11)*nf;}}
      let a=255*Ua[k];if(dis>0){const q=h1(k,7)*0.999;if(q<dis)a*=Math.max(0,1-(dis-q)*8);}
      d[p]=r*dim;d[p+1]=g*dim;d[p+2]=b*dim;d[p+3]=a;}}
  /* 행성계 화면의 밤하늘: 그 별이 속한 은하의 원반이 띠로 보임 (은하수). 타원은하에는 띠가 없음 */
  function sky(w,h,seed,kind){const im=new Uint8ClampedArray(w*h*4),R=rng(seed*31+5),an=(R()-0.5)*1.1,ca=cos(an),sa=sin(an),X0=R()*40,Y0=R()*40,cx=(R()-0.5)*0.8,off=(R()-0.5)*0.22,E=kind==='E',irr=kind==='irr',dk=irr?0.3:1,am=irr?0.6:1;
    for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o+=4){const x=(i+0.5)/h-w/h/2,y=(j+0.5)/h-0.5,u=x*ca+y*sa,v0=-x*sa+y*ca-off;let r=4,g=5.5,b=9;
      if(E){const n1=fb(u*2.4+X0,v0*2.4,Y0,3),q=exp(-((u-cx)**2+v0*v0)*1.6)*(0.8+n1*0.5)*(0.85+0.3*R());r+=52*q;g+=43*q;b+=34*q;}
      else{const wx=fb(u*1.7+X0,v0*1.7,Y0,3),wy=fb(u*1.7+7,v0*1.7+X0,Y0+3,3),v=v0+wx*0.055,a=abs(v),bu=exp(-((u-cx)**2)*7),wd=0.060+0.075*bu,c1=fb(u*5.2+X0,v0*7.5+3,Y0,4),disc=exp(-Math.pow(a/wd,1.05)),halo=exp(-a/(wd*3.1)),
          L=(disc*(0.50+1.15*clamp(c1+0.42,0,1.2))+0.22*halo)*(0.52+0.95*bu)*am;
        /* 먼지: 은하면을 따라 이어지는 어두운 틈과 거기서 갈라져 나온 가지 */
        const d1=fb(u*3.0+wy*1.4+X0*2,v*9.5+wx*2.2,Y0+9,5),d2=fb(u*6.5+wx*2,v*13+wy*2,X0+5,4),rift=exp(-(((v+0.012+0.03*wy)/0.030)**2)),wing=exp(-((v/0.085)**2)),t=dk*Math.max(0,(rift*(1.15+3.4*d1)+wing*(d1*2.6+d2*1.5-0.42))*2.1),
          fr=0.16*L,gr=0.74+0.52*R(),br=(L-fr)*gr,p=R()<0.010+0.050*L?R()*R()*0.75*exp(-t*0.8):0;
        const W0=1,W1=0.90-0.05*bu,W2=0.86-0.22*bu;r+=118*(br*exp(-0.78*t)*W0+fr*0.95+p);g+=118*(br*exp(-1.0*t)*W1+fr*0.84+p*0.96);b+=118*(br*exp(-1.32*t)*W2+fr*0.78+p*0.98);
        const hz=clamp(fb(u*5+20,v*8+X0,Y0+7,3)*2.6-0.95,0,1)*exp(-((v/0.055)**2))*exp(-t*0.5)*am;r+=62*hz;g+=15*hz;b+=28*hz;}
      im[o]=r;im[o+1]=g;im[o+2]=b;im[o+3]=255;}
    return im;}

  /* =====================================================================
     블랙홀: 회전하지 않는 블랙홀(슈바르츠실트) 둘레에서 휘는 빛의 길을 화면의 점마다 거꾸로 따라감 (Luminet 1979와 같은 방법)
       빛의 길: d²u/dψ² = −u + 3Mu² (u = 1/r). 원반(6M 안정 궤도 ~ rout)을 만나는 자리를 세 번째 상까지 찾음
       밝기: 상대론적 얇은 원반의 복사 분포(Page & Thorne 1974) × g⁴, g = 도플러 효과와 중력 적색편이. 그림자 반지름 = 3√3 M
       돌려주는 값: 빛줄기마다 [화면 칸, ln r, 방위각, 각속도, 빨강, 초록, 파랑, 불투명도] 와 그림자 칸
     ===================================================================== */
  const bbC=T=>{T=clamp(T,900,30000)/100;const r=T<=66?255:329.7*Math.pow(T-60,-0.1332),g=T<=66?99.47*Math.log(T)-161.12:288.12*Math.pow(T-60,-0.0755),b=T>=66?255:T<=19?0:138.52*Math.log(T-10)-305.04;return[clamp(r,0,255)/255,clamp(g,0,255)/255,clamp(b,0,255)/255];};
  function bhMap(n,inc,bmax,rout,Tp){const H=[],S=new Uint8Array(n*n),si=sin(inc),ci=cos(inc),rin=6,q6=Math.sqrt(6),q3=Math.sqrt(3),flux=r=>{const x=Math.sqrt(r);return Math.max(0,(x-q6+q3/2*Math.log((x+q3)*(q6-q3)/((x-q3)*(q6+q3))))/((r-3)*r*r*x));};let fm=0;for(let r=6;r<rout;r+=0.05)fm=Math.max(fm,flux(r));
    const h=0.025,hits=[0,0,0];
    for(let j=0;j<n;j++)for(let i=0;i<n/2;i++){const X=((i+0.5)/n*2-1)*bmax,Y=(1-(j+0.5)/n*2)*bmax,b=Math.hypot(X,Y),sb=Y/b,cb=X/b;
      let p0=Math.atan2(ci,Math.abs(sb)*si);if(sb>0)p0=Math.PI-p0;let u=0,w=1/b,ps=0,nh=0,cap=false,nx=p0;hits[0]=hits[1]=hits[2]=0;
      for(let k=0;k<440&&nh<3;k++){const f=u=>-u+3*u*u,k1u=w,k1w=f(u),k2u=w+h/2*k1w,k2w=f(u+h/2*k1u),k3u=w+h/2*k2w,k3w=f(u+h/2*k2u),k4u=w+h*k3w,k4w=f(u+h*k3u),u1=u+h/6*(k1u+2*k2u+2*k3u+k4u),w1=w+h/6*(k1w+2*k2w+2*k3w+k4w);
        while(nh<3&&ps+h>=nx){const t=(nx-ps)/h,uu=u+(u1-u)*t;if(uu>0&&uu<0.5)hits[nh]=1/uu;nh++;nx+=Math.PI;}
        u=u1;w=w1;ps+=h;if(u>=0.5){cap=true;break;}if(u<0)break;}
      for(const mi of [0,1]){const I=mi?n-1-i:i,c=mi?-cb:cb,q=j*n+I;let A=0;if(cap||b<4.9)S[q]=1;
        for(let k=0;k<3;k++){const r=hits[k];if(!(r>rin*0.985&&r<rout*1.0))continue;const ps2=p0+k*Math.PI,x=cos(ps2)*si-sin(ps2)*sb*ci,y=sin(ps2)*c,om=Math.pow(r,-1.5),g=Math.sqrt(1-3/r)/(1+om*b*c*si),F=Math.pow(flux(Math.max(r,6.02))/fm,1),T=Tp*Math.pow(Math.max(F,1e-3),0.25)*g,I0=Math.pow(g,4)*Math.pow(F,0.72),e=clamp((r-rin)/0.5,0,1)*clamp((rout-r)/(rout*0.45),0,1),al=clamp(e*1.6,0,1);
          const c3=bbC(T);H.push(q,Math.log(r),Math.atan2(y,x),om,c3[0]*I0,Math.pow(c3[1],1.35)*I0,Math.pow(c3[2],1.5)*I0,al);A+=al;if(A>=0.995)break;}}}
    return{H:new Float32Array(H),S,n};}
  /* 한 장면 칠하기: 차등 회전하는 난류 무늬를 두 겹으로 겹쳐, 무늬가 끝없이 감기지 않게 함. 무늬는 (ln r, 방위각) 표에서 읽음 */
  const BTW=1024,BTH=256;let BTB=null;
  function bhTb(){if(BTB)return BTB;noise();const A=new Float32Array(BTW*BTH),B=new Float32Array(BTW*BTH),L=new Uint8ClampedArray(1026);for(let j=0,k=0;j<BTH;j++){const l=1.75+j/BTH*1.4;for(let i=0;i<BTW;i++,k++){const v=i/BTW;A[k]=0.6*ns(l*0.42,v)+0.4*ns(l*1.9+0.3,v*3);B[k]=0.6*ns(l*0.42+0.37,v+0.5)+0.4*ns(l*1.9+0.8,v*3+0.2);}}for(let i=0;i<1026;i++)L[i]=255*Math.pow(1-exp(-1.9*i/1024*4),0.85);return BTB={A,B,L};}
  function bhPaint(M,d,time,ex){const {H,S,n}=M,N=n*n,{A:TA,B:TB,L}=bhTb(),C=M.C||(M.C=new Float32Array(N*4));C.fill(0);const P=260,a1=time/P-Math.floor(time/P),a2=(a1+0.5)%1,w1=1-abs(2*a1-1),w2=1-w1,t1=(a1-0.5)*P,t2=(a2-0.5)*P,k=ex==null?1:ex;
    for(let i=0;i<H.length;i+=8){const q=H[i]*4,A=C[q+3];if(A>0.995)continue;let j=(H[i+1]-1.75)/1.4*BTH|0;j=(j<0?0:j>BTH-1?BTH-1:j)*BTW;const ph=H[i+2]/TAU,om=H[i+3]/TAU;let v1=ph-om*t1,v2=ph-om*t2;v1-=Math.floor(v1);v2-=Math.floor(v2);let m=0.22+(TA[j+(v1*BTW|0)]*w1+TB[j+(v2*BTW|0)]*w2-0.26)*2;m=m<0.16?0.16:m>1.9?1.9:m;let g=0.72+0.4*m;if(g>1)g=1;const al=H[i+7]*(1-A)*g,v=al*m*k;C[q]+=H[i+4]*v;C[q+1]+=H[i+5]*v;C[q+2]+=H[i+6]*v;C[q+3]=A+al;}
    for(let q=0,o=0;q<N;q++,o+=4){const c=C[o+3];if(S[q]){const z=c<1?c:1;if(z>0){const w=256/c,r=C[o]*w,g=C[o+1]*w,b=C[o+2]*w;d[o]=L[r<1024?r|0:1024]*z;d[o+1]=L[g<1024?g|0:1024]*z;d[o+2]=L[b<1024?b|0:1024]*z;}else d[o]=d[o+1]=d[o+2]=0;d[o+3]=255;continue;}
      if(c<=0.002){d[o+3]=0;continue;}const w=256/c,r=C[o]*w,g=C[o+1]*w,b=C[o+2]*w;d[o]=L[r<1024?r|0:1024];d[o+1]=L[g<1024?g|0:1024];d[o+2]=L[b<1024?b|0:1024];d[o+3]=c<1?255*c:255;}}

  /* =====================================================================
     입체 성운: 격자 상자 안에 가스 밀도를 만들고, 중심별에서 나온 자외선이 어디까지 닿는지 계산한 뒤, 빛이 먼지를 뚫고 나오는 길을 따라 더함
       전리된 가스는 밀도의 제곱에 비례해 빛남 (방출 측도). 자외선이 센 곳은 산소 이온의 청록빛, 그 바깥은 수소와 질소의 붉은빛 (전리 구조: Osterbrock & Ferland 2006)
       hii = 별 탄생 영역, pn = 행성상 성운, snr = 초신성 잔해 (게성운처럼 안쪽의 푸른 빛은 싱크로트론 복사), wr = 볼프–레이에별의 바람 거품
     ===================================================================== */
  function neb3(kind,w,h,seed,G){G=G||92;noise();const R=rng(seed*7331+11),N=G*G*G,D=new Float32Array(N*2),X0=R()*50,Y0=R()*50,Z0=R()*50,g2=2/G,hii=kind==='hii',S=hii?[0.06,-0.22,0.16]:[0,0,0];
    /* 1) 밀도 */
    for(let k=0,q=0;k<G;k++){const z=(k+0.5)*g2-1;for(let j=0;j<G;j++){const y=(j+0.5)*g2-1;for(let i=0;i<G;i++,q+=2){const x=(i+0.5)*g2-1,r=Math.sqrt(x*x+y*y+z*z);if(!hii&&r>1.2)continue;let d=0;
      if(hii){const wx=gn(x*1.2+X0,y*1.2,z*1.2),wy=gn(x*1.2,y*1.2+Y0,z*1.2),f=fb(x*1.9+wx*1.1+Z0,y*1.35+wy*1.1,z*1.9+X0,4),rs=Math.hypot(x-S[0],(y-S[1])*1.05,z-S[2]),cav=clamp((rs-0.16)/0.50,0,1),e=clamp((1.02-Math.max(abs(x)*0.9,abs(z)))*4,0,1);d=exp(10.5*f+2.4*y-1.95+0.8*(rs-0.5))*cav*cav*e;}
      else if(kind==='snr'){const f=rdg(x*2.0+X0,y*2.0,z*2.0+Z0,3),n=fb(x*1.2+Y0,y*1.2,z*1.2,2),rr=r/(0.80+0.30*n)/(0.95+0.18*abs(y)),sh=exp(-(((rr-0.78)/(rr>0.78?0.10:0.26))**2));d=sh*Math.pow(clamp((f-0.36)*1.9,0,1.3),3.2)*3.6+0.02*sh;}
      else if(kind==='pn'){const ca=0.878,sa=0.479,yy=y*ca-x*sa,xx=x*ca+y*sa,el=Math.sqrt((xx*xx+z*z)/0.27+(yy/0.72)**2),wst=0.55+1.1*exp(-((yy/0.26)**2)),n=fb(x*2.2+X0,y*2.2,z*2.2,3),ra=1/Math.max(r,0.05),kn=rdg(x*ra*4.2+X0,y*ra*4.2+Y0,z*ra*4.2+r*1.1,2);d=exp(-(((el-0.90)/0.15)**2))*wst*(0.8+1.5*n)+0.34*exp(-(((el-1.30)/0.27)**2))*Math.pow(clamp(kn-0.20,0,1)*1.5,2.4)*2.4+0.05*exp(-el*el);}
      else{const f=rdg(x*1.7+X0,y*1.7,z*1.7+Z0,3),n=fb(x*1.3+Y0,y*1.3,z*1.3,2),rr=Math.sqrt(x*x+(y/0.80)**2+(z/0.9)**2)/(0.86+0.22*n);d=exp(-(((rr-0.86)/(rr>0.86?0.05:0.17))**2))*(0.05+Math.pow(clamp((f-0.34)*1.9,0,1.3),3.4)*3.4);}
      D[q]=d>40?40:d<0?0:d;}}}
    /* 2) 중심별에서 본 자외선 광학 깊이 */
    const kp=hii?0.9:kind==='pn'?1.6:0;if(kp)for(let k=0,q=0;k<G;k++){const z=(k+0.5)*g2-1-S[2];for(let j=0;j<G;j++){const y=(j+0.5)*g2-1-S[1];for(let i=0;i<G;i++,q+=2){if(D[q]<0.004)continue;const x=(i+0.5)*g2-1-S[0],r=Math.sqrt(x*x+y*y+z*z),n=Math.max(1,r/g2/1.6|0);let t=0,ax=(S[0]+1)/g2,ay=(S[1]+1)/g2,az=(S[2]+1)/g2;const dx=x/n/g2,dy=y/n/g2,dz=z/n/g2;for(let m=1;m<n&&t<14;m++){ax+=dx;ay+=dy;az+=dz;t+=D[(((az|0)*G+(ay|0))*G+(ax|0))*2];}D[q+1]=t*kp*r/n*4.2;}}}
    /* 3) 눈 쪽으로 오는 빛을 앞에서 뒤로 더함. 격자보다 고운 결은 무늬 표에서 읽어 보탬 */
    const im=new Uint8ClampedArray(w*h*4),as=w/h,ex=hii?1.35:kind==='pn'?2.6:kind==='snr'?3.2:3.6,st=g2*1.15,TT=hii?new Float32Array(w*h):null,g3=1/g2,G2=G*2,GG=G*G*2,u0=X0/50,v0=Y0/50;
    for(let j=0,o=0,p=0;j<h;j++)for(let i=0;i<w;i++,o+=4,p++){const X=((i+0.5)/w*2-1)*(as>1?1:as),Y=((j+0.5)/h*2-1)*(as>1?1/as:1);let r=0,g=0,b=0,tr=1,tg=1,tb=1;const gx=(X+1)*g3-0.5,gy=(Y+1)*g3-0.5,ix=gx|0,iy=gy|0,a=gx-ix,c=gy-iy;if(gx<0||gy<0||ix>=G-1||iy>=G-1){im[o+3]=0;continue;}const w00=(1-a)*(1-c),w10=a*(1-c),w01=(1-a)*c,w11=a*c,B=(iy*G+ix)*2;
      for(let z=-1+h1(p,3)*st+g2;z<1-g2;z+=st){const gz=(z+1)*g3-0.5,iz=gz|0,f=gz-iz,q=B+iz*GG,Q=q+GG,e=1-f;let d=(D[q]*w00+D[q+2]*w10+D[q+G2]*w01+D[q+G2+2]*w11)*e+(D[Q]*w00+D[Q+2]*w10+D[Q+G2]*w01+D[Q+G2+2]*w11)*f;if(d<0.005&&!hii)continue;
        const u=(D[q+1]*w00+D[q+3]*w10+D[q+G2+1]*w01+D[q+G2+3]*w11)*e+(D[Q+1]*w00+D[Q+3]*w10+D[Q+G2+1]*w01+D[Q+G2+3]*w11)*f,tx=ns(X*0.62+z*0.41+u0,Y*0.62-z*0.33+v0);if(hii){const t2=ns(X*1.7-z*0.9+v0,Y*1.5+z*0.7+u0);d*=0.05+7.0*tx*tx*tx*(0.35+1.3*t2);}else d*=0.10+3.6*tx*tx;
        const dt=d*st;let a0,a1,a2;
        if(hii){const io=exp(-u),rx=X-S[0],ry=Y-S[1],rz=z-S[2],rs=rx*rx+ry*ry+rz*rz,nr=exp(-rs*2.4),em=Math.min(d,7)*dt*io*0.95,fr=u<4?u*exp(-u*0.6):0,df=st*0.30*io*(0.25+1.5*tx*tx*2),rf=dt*exp(-u*0.5)*0.020;a0=em*(0.92+0.6*fr)+df*(0.50-0.20*nr)+rf*0.8;a1=em*(0.30+0.28*fr+0.30*nr)+df*(0.17+0.60*nr)+rf*0.9;a2=em*(0.36+0.02*fr+0.34*nr)+df*(0.28+0.72*nr)+rf*1.2;}
        else if(kind==='pn'){const o3=clamp(1.25-u*1.9,0,1),em=dt*exp(-u*0.30);a0=em*(0.10+1.20*(1-o3));a1=em*(0.17+0.86*o3);a2=em*(0.20+0.68*o3);}
        else if(kind==='snr'){const q=clamp((ns(X*0.21+z*0.17+v0,Y*0.21-z*0.13+u0)-0.36)*3.4,0,1);a0=dt*(0.30+1.05*q);a1=dt*(0.36*q+0.78*(1-q));a2=dt*(0.16*q+0.86*(1-q));}
        else{const rr=Math.hypot(X,Y/0.8,z/0.9),o3=clamp((rr-0.76)*6,0,1)*0.85;a0=dt*(1.02*(1-o3*0.9)+0.05);a1=dt*(0.20+0.62*o3);a2=dt*(0.25+0.66*o3);}
        r+=a0*tr;g+=a1*tg;b+=a2*tb;if(hii){const e=dt*5.2*(1-0.80*exp(-u));tr*=exp(-e*0.78);tg*=exp(-e*1.05);tb*=exp(-e*1.35);if(tr<0.012)break;}}
      if(kind==='snr'){const n=fb(X*3+X0,Y*3+Y0,3,4),el=Math.hypot(X*1.05-Y*0.25,(Y+X*0.25)*1.25),v=exp(-el*el*3.2)*(0.22+0.20*n)+0.10*exp(-el*el*14);r+=v*0.46;g+=v*0.60;b+=v*1.0;}
      if(TT)TT[p]=tr;
      const f=v=>Math.pow(1-exp(-v*ex),0.82);let vr=f(r),vg=f(g),vb=f(b);const vg2=hii?1:clamp((1.0-Math.max(abs(X),abs(Y)))*7,0,1);vr*=vg2;vg*=vg2;vb*=vg2;
      const al=hii?clamp(1-(tr*0.25+tg*0.35+tb*0.4)*0.98,0,1):0,m=Math.max(vr,vg,vb,al,0.004);im[o]=255*vr/m;im[o+1]=255*vg/m;im[o+2]=255*vb/m;im[o+3]=255*m;}
    let sl=null;if(TT){ /* 갓 태어난 성단과 뒤쪽의 별: 먼지에 가린 별은 어둡고 붉음. [x, y, 크기, 밝기, 빨강, 초록, 파랑] */sl=[];const gs=()=>Math.sqrt(-2*Math.log(1-R()))*cos(TAU*R()),cx=((S[0]/(as>1?1:as))+1)/2,cy=((S[1]*(as>1?as:1))+1)/2,put=(x,y,z,a,c)=>{if(x>0&&y>0&&x<1&&y<1)sl.push(x,y,z,a*TT[(y*h|0)*w+(x*w|0)],c[0],c[1],c[2]);};
      for(let i=0;i<150;i++){const l=Math.pow(R(),3.2);put(cx+gs()*0.075,cy+gs()*0.10,0.6+1.6*l,0.35+0.65*l,[0.76,0.86,1]);}for(let i=0;i<420;i++){const l=Math.pow(R(),5),q=R();put(R(),R(),0.5+0.8*l,0.18+0.7*l,q<0.4?[1,0.80,0.60]:q<0.8?[1,0.95,0.9]:[0.76,0.86,1]);}sl=new Float32Array(sl);}
    return{im,w,h,sl};}
  /* 은하 그림의 밝기 분포에서 별을 n개 뽑음: [x, y, 종류(0 늙은 별, 1 젊은 별, 2 전리 수소)] (Rd 단위) */
  function samp(o,n){const M=model(o),out=new Float32Array(n*3),q=[0,0,0,0],R=rng((o.seed^0x3c6ef372)|0);let k=0,g=0;while(k<n&&g++<n*400){const r=RM*0.86*Math.sqrt(R()),a=TAU*R(),x=r*cos(a),y=r*sin(a),u=R();at(M,x,y,q);const s=q[0]*1.25+q[1]*0.9+q[2]*0.8;if(u*1.1>s)continue;const v=R()*s;out[k*3]=x;out[k*3+1]=y;out[k*3+2]=v<q[0]*1.25?0:v<q[0]*1.25+q[1]*0.9?1:2;k++;}return out.subarray(0,k*3).slice();}
  /* 우주배경복사의 온도 무늬: 크기마다 실제 파워 스펙트럼의 세기를 따름 (봉우리 = 약 1°, ℓ ≈ 220. Planck 2018) */
  const CMF=[2.3,4.6,9.2,18,34,52,76,122],CMW=[25,25,28,37,50,48,36,40],CMP=[[-1,[4,24,116]],[-0.6,[16,88,196]],[-0.3,[92,172,232]],[-0.09,[198,226,238]],[0,[238,236,222]],[0.1,[250,222,170]],[0.35,[250,158,62]],[0.65,[220,74,24]],[1,[128,12,12]]];
  function cmbT(x,y,z,s,mx){let v=0;for(let i=0;i<8;i++){const f=CMF[i];if(f>mx)break;v+=CMW[i]*gn(x*f+s+i*7.3,y*f+i*3.1,z*f-s);}return v/0.27;} /* μK */
  /* 은하단의 중력 렌즈: 화면의 점마다 빛이 꺾이기 전의 자리(β = θ − α)를 구해 뒤쪽 은하의 빛을 읽음. 렌즈 = 은하단(등온구 모양 헤일로 둘) + 구성 은하 */
  function lensPic(w,h,seed){const R=rng(seed*1237+5),im=new Uint8ClampedArray(w*h*4),as=w/h,gs=()=>Math.sqrt(-2*Math.log(1-R()))*cos(TAU*R()),L=[[0,0,0.40,0.045],[0.30,-0.10,0.085,0.03]],E=[];
    for(let i=0;i<34;i++){const c=i<1?[0,0]:i<2?[0.30,-0.10]:[gs()*0.42,gs()*0.27],l=i<1?1:i<2?0.55:0.05+0.4*Math.pow(R(),2.2);E.push([c[0],c[1],0.028+0.062*Math.sqrt(l),l,R()*TAU,0.62+0.35*R(),R()]);if(i>1&&i<14)L.push([c[0],c[1],0.022*Math.sqrt(l)*2,0.008]);}
    const B=[];for(let i=0;i<430;i++){const z=R(),q=R();B.push([(R()*2-1)*(as+0.25),(R()*2-1)*1.25,0.006+0.017*Math.pow(R(),2.2),0.35+0.9*R(),R()*TAU,0.25+0.7*R(),z,q<0.62?[0.62,0.78,1]:q<0.86?[1,0.86,0.70]:[1,0.62,0.46],R()<0.5?1:0]);}
    for(const [x,y,s] of [[0.035,0.028,0.030],[-0.075,0.055,0.024],[0.20,0.03,0.022],[-0.02,-0.13,0.020]])B.push([x,y,s,1.5,R()*TAU,0.45,0.9,[0.62,0.80,1],1]); /* 뒤쪽 은하가 렌즈 중심 가까이에 있으면 긴 호와 고리가 됨 */
    const cell=0.08,nx=Math.ceil(2*(as+0.4)/cell),ny=Math.ceil(2.9/cell),C=Array.from({length:nx*ny},()=>[]);for(const b of B){const r=b[2]*4.2;for(let j=Math.max(0,Math.floor((b[1]-r+1.45)/cell));j<=Math.min(ny-1,Math.floor((b[1]+r+1.45)/cell));j++)for(let i=Math.max(0,Math.floor((b[0]-r+as+0.4)/cell));i<=Math.min(nx-1,Math.floor((b[0]+r+as+0.4)/cell));i++)C[j*nx+i].push(b);b[9]=cos(b[4]);b[10]=sin(b[4]);}
    for(const e of E){e[7]=cos(e[4]);e[8]=sin(e[4]);}
    for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o+=4){let r=0,g=0,b=0;for(let sm=0;sm<2;sm++){const x=((i+0.25+0.5*sm)/w*2-1)*as,y=(j+0.25+0.5*sm)/h*2-1;let ax=0,ay=0;for(const q of L){const dx=x-q[0],dy=y-q[1],s=q[2]/Math.sqrt(dx*dx+dy*dy+q[3]*q[3]);ax+=dx*s;ay+=dy*s;}
          const ci=Math.floor((x-ax*0.8+as+0.4)/cell);for(const z of [0.62,1.0]){const bx=x-ax*z,by=y-ay*z,u=Math.floor((bx+as+0.4)/cell),v=Math.floor((by+1.45)/cell);if(u<0||v<0||u>=nx||v>=ny)continue;for(const q of C[v*nx+u]){if((q[6]>0.5?1.0:0.62)!==z)continue;const dx=bx-q[0],dy=by-q[1],p=(dx*q[9]+dy*q[10])/q[2],t=(-dx*q[10]+dy*q[9])/(q[2]*q[5]),rr=Math.sqrt(p*p+t*t);if(rr>4.2)continue;let I=q[3]*exp(-rr*1.35)*(1-rr/4.2);if(q[8])I*=1+0.55*sin(2*Math.atan2(t,p)-3.2*Math.log(rr+0.15))*clamp(rr*1.4-0.3,0,1);r+=I*q[7][0];g+=I*q[7][1];b+=I*q[7][2];}}
          for(const e of E){const dx=x-e[0],dy=y-e[1],p=dx*e[7]+dy*e[8],t=(-dx*e[8]+dy*e[7])/e[5],rr=Math.sqrt(p*p+t*t)/e[2];if(rr>9)continue;const I=(0.35+1.1*e[3])*exp(-3.6*(Math.pow(rr+0.004,0.38)-0.55))*0.42*clamp(1.6-rr/5.6,0,1);r+=I;g+=I*(0.84-0.06*e[6]);b+=I*(0.60-0.10*e[6]);}
          const d2=x*x*0.6+y*y*1.3,ic=0.10*exp(-Math.sqrt(d2)*3.4);r+=ic*1.1;g+=ic*0.86;b+=ic*0.70;}
      const f=v=>255*Math.pow(1-exp(-v*0.95),0.80);im[o]=f(r)+3;im[o+1]=f(g)+4;im[o+2]=f(b)+8;im[o+3]=255;}
    return{im,w,h};}
  /* 이어지는 흐림 무늬: 뜨거운 플라스마 */
  function turb(N,seed){const im=new Uint8ClampedArray(N*N*4),s=seed*3.7;for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o+=4){const a=i/N*TAU,b=j/N*TAU,k=0.62,x=cos(a)*k,y=sin(a)*k,z=cos(b)*k,w=sin(b)*k,q=fb(x*2+s,y*2+z*1.3,w*2+z,3),n=fb(x*3.1+q*1.6+s,y*3.1+w*2.2+q,z*3.1-w*1.1,5),r=rdg(x*4.1+q*2+w,y*4.1+z*2-q,w*4.1+s,3),v=clamp(0.42+n*0.95+(r-0.42)*0.55,0,1);im[o]=im[o+1]=im[o+2]=255*Math.pow(v,1.5);im[o+3]=255;}return{im,w:N,h:N};}

  /* 재이온화 지도: 자리마다 몇 번째로 이온화되는지의 순서 (0 = 가장 먼저). 둘레 R 안에서 별을 만들 만큼 무너진 물질의 비율
     (확장 프레스-셰흐터: erfc[(1.686 − δ_R)/√(2(σ²min − σ²_R))])이 문턱을 넘으면 그 자리가 이온화된다고 보는 반해석 방법 (Furlanetto 외 2004, 21cmFAST: Mesinger 외 2011).
     sm = 별을 만들 수 있는 가장 작은 헤일로의 σ. 돌려주는 값: q 순서, g 이웃과의 차이(경계를 매끈하게 그릴 때 씀), d 기체 밀도 (0~1) */
  function ionMap(X,Y,N,box,x0,y0,sm,Wt){const n=X.length,s=N/box,NN=N*N,A=new Float32Array(NN),T=new Float32Array(NN),E=new Float32Array(NN),D=new Float32Array(NN),F=new Float32Array(NN).fill(1e9),mu=n/NN,v=new Float32Array(N);
    for(let p=0;p<n;p++){let x=(X[p]-x0)*s-0.5,y=(Y[p]-y0)*s-0.5;x-=N*Math.floor(x/N);y-=N*Math.floor(y/N);const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,i0=i%N,i1=(i+1)%N,j0=j%N*N,j1=(j+1)%N*N,w=Wt?Wt[p]:1;A[j0+i0]+=w*(1-a)*(1-b);A[j0+i1]+=w*a*(1-b);A[j1+i0]+=w*(1-a)*b;A[j1+i1]+=w*a*b;}
    const bl=(S,O,r)=>{const w=1/(2*r+1),m=i=>(i+N)%N;for(let j=0;j<N;j++){const o=j*N;let u=0;for(let i=-r;i<=r;i++)u+=S[o+m(i)];for(let i=0;i<N;i++){T[o+i]=u*w;u+=S[o+m(i+r+1)]-S[o+m(i-r)];}}
      v.fill(0);for(let j=-r;j<=r;j++){const o=m(j)*N;for(let i=0;i<N;i++)v[i]+=T[o+i];}for(let j=0;j<N;j++){const o=j*N,p=m(j+r+1)*N,q=m(j-r)*N;for(let i=0;i<N;i++){O[o+i]=v[i]*w;v[i]+=T[p+i]-T[q+i];}}};
    let last=0;for(let R=44;R>1.6;R/=1.38){const r=Math.max(1,Math.round(R*s*0.62));if(r===last)continue;last=r;bl(A,E,r);bl(E,D,r);let q=0;for(let i=0;i<NN;i++){const d=D[i]/mu-1;q+=d*d;}q/=NN;const k=1/Math.sqrt(2*Math.max(sm*sm-q,0.05*sm*sm));for(let i=0;i<NN;i++){const f=(2.686-D[i]/mu)*k;if(f<F[i])F[i]=f;}}
    const rank=S=>{let a=1e9,b=-1e9;for(let i=0;i<NN;i++){const q=S[i];if(q<a)a=q;if(q>b)b=q;}const M=4096,H=new Float32Array(M+1),k=M/Math.max(b-a,1e-9);for(let i=0;i<NN;i++)H[Math.min(M-1,(S[i]-a)*k|0)+1]++;for(let i=0;i<M;i++)H[i+1]+=H[i];for(let i=0;i<NN;i++){const u=(S[i]-a)*k,j=Math.min(M-1,u|0);S[i]=(H[j]+(H[j+1]-H[j])*Math.min(1,u-j))/NN;}return S;};
    bl(F,E,1);const q=rank(Float32Array.from(E)),g=new Float32Array(NN),d=new Uint8Array(NN);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N;g[o+i]=Math.max(0.004,0.5*Math.hypot(q[o+(i+1)%N]-q[o+(i+N-1)%N],q[(j+1)%N*N+i]-q[(j+N-1)%N*N+i]));}
    bl(A,E,1);bl(E,D,1);let sg=0;for(let i=0;i<NN;i++){D[i]=Math.log(0.15+D[i]/mu);sg+=D[i];}sg/=NN;let vr=0;for(let i=0;i<NN;i++)vr+=(D[i]-sg)**2;vr=Math.sqrt(vr/NN)||1;for(let i=0;i<NN;i++)d[i]=255*clamp(0.38+0.23*(D[i]-sg)/vr,0,1);
    return{q,g,d,N};}
  /* 재결합 무렵, 빛과 물질이 한데 섞여 출렁이던 소리 파동의 얼룩. 관측된 온도 요동의 파워 스펙트럼(Planck 2018, D_ℓ)에서 뽑은 무작위 장으로, 한 변 box Mpc이고 양 끝이 이어짐.
     파동의 두 위상(a, b)을 따로 주므로 a·cosφ + b·sinφ 로 출렁이게 할 수 있음. rs = 기본 우주(144.4 Mpc)에 견준 소리 지평선의 크기 */
  const DLT=[[2,1000],[30,1000],[60,1400],[100,2250],[150,4000],[200,5550],[222,5740],[260,5300],[300,4000],[350,2500],[412,1700],[460,1950],[510,2450],[537,2580],[600,2150],[670,1800],[740,2200],[810,2530],[880,2200],[960,1250],[1016,1020],[1130,1230],[1220,950],[1310,800],[1420,810],[1520,640],[1680,390],[1800,390],[2000,235],[2500,85],[3000,35],[4200,8],[6000,0.6]];
  function patch(N,seed,box,rs){const R=rng(seed*131+17),M=Math.min(N/2-1,Math.round(box*0.052)),W=2*M+1,cr=new Float32Array(W*W),ci=new Float32Array(W*W),dl=l=>{if(l<=2)return 1000;for(let i=1;i<DLT.length;i++)if(l<DLT[i][0]){const a=DLT[i-1],b=DLT[i],u=(l-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*u;}return 0;};
    for(let j=-M;j<=M;j++)for(let i=-M;i<=M;i++){const n=Math.hypot(i,j),u=Math.sqrt(-2*Math.log(1-R())),p=R()*TAU,l=87150*(rs||1)/box*n;if(!n||n>M)continue;const a=Math.sqrt(dl(l)/(l*(l+1)))*u,o=(j+M)*W+i+M;cr[o]=a*cos(p);ci[o]=a*sin(p);}
    const co=new Float32Array(N),si=new Float32Array(N);for(let i=0;i<N;i++){co[i]=cos(TAU*i/N);si[i]=sin(TAU*i/N);}
    const gr=new Float32Array(W*N),gi=new Float32Array(W*N);for(let j=0;j<W;j++)for(let i=0;i<W;i++){const a=cr[j*W+i],b=ci[j*W+i];if(!a&&!b)continue;let k=0;const st=((i-M)%N+N)%N;for(let x=0;x<N;x++){gr[j*N+x]+=a*co[k]-b*si[k];gi[j*N+x]+=a*si[k]+b*co[k];k+=st;if(k>=N)k-=N;}}
    const A=new Float32Array(N*N),B=new Float32Array(N*N);let v=0;for(let y=0;y<N;y++)for(let j=0;j<W;j++){const k=((j-M)*y%N+N)%N,c=co[k],s=si[k],o=y*N,p=j*N;for(let x=0;x<N;x++){A[o+x]+=gr[p+x]*c-gi[p+x]*s;B[o+x]+=gr[p+x]*s+gi[p+x]*c;}}
    for(let i=0;i<N*N;i++)v+=A[i]*A[i]+B[i]*B[i];v=36/Math.sqrt(v/(2*N*N));const a=new Int8Array(N*N),b=new Int8Array(N*N);for(let i=0;i<N*N;i++){a[i]=clamp(Math.round(A[i]*v),-127,127);b[i]=clamp(Math.round(B[i]*v),-127,127);}return{a,b,N};}

  /* 작업자 스레드로 들어온 일 한 가지 */
  function run(m){if(m.k==='neb3')return neb3(m.kind,m.w,m.h,m.seed,m.G);if(m.k==='samp')return{p:samp(m.o,m.n)};if(m.k==='lens')return lensPic(m.w,m.h,m.seed);if(m.k==='turb')return turb(m.N,m.seed);if(m.k==='ion')return ionMap(m.X,m.Y,m.N,m.box,m.x0,m.y0,m.sm,m.Wt);if(m.k==='patch')return patch(m.N,m.seed,m.box,m.rs);if(m.k==='surf')return surf(m.o,m.w,m.h);if(m.k==='bh')return bhMap(m.n,m.inc,24,22,m.T);if(m.k==='sky')return{im:sky(m.w,m.h,m.seed,m.kind),w:m.w,h:m.h};if(m.k==='gal'){const t=performance.now(),r=make(m.o,m.N,m.cu,m.cv,m.hw,m.ex,m.iq,m.rot);r.ms=performance.now()-t;return r;}if(m.k==='web')return{im:web(m.X,m.Y,m.N,m.win,m.x0,m.y0,m.box,null,0,0,m.Wt)};
    if(m.k==='set')return{L:m.L.map(q=>q.neb?{im:neb(q.neb,q.N,q.seed),N:q.N}:make(q.o,q.N))};}
  /* 그래픽 칩으로 같은 표면을 만들 때(orb.js) 필요한 표와 값 */
  const bake=(L,a,b)=>{const d=new Uint8Array(4096);for(let i=0;i<1024;i++){const c=rmp(L,a+(b-a)*i/1023);d[i*4]=c[0];d[i*4+1]=c[1];d[i*4+2]=c[2];d[i*4+3]=255;}return d;};
  const gpu={PM,land,DES,MTN,CITY,MARE,MARS,CMF,CMW,par(o){const R=rng((o.seed|0)*7+13),S=[R()*50,R()*50,R()*50];if(o.k==='cmb')return{S,ramp:bake(CMP,-1,1),hot:0};if(['star','giant','earth','terra','rock','mars','ice','venus','desert','lava'].includes(o.k))return{S,hot:0};const g=gasPar(o,R);return{S,ramp:bake(g.L,-90,90),am:g.am,sw:g.sw,spot:g.spot,hot:clamp((g.T-900)/1500,0,1)};}};
  return{RM,clamp,rng,gpu,noise,ns,model,at,job,rows,finish,make,web,neb,run,surf,surfNew,surfRows,orb,PAD,sky,fb,bhPaint,geo:{gn,rdg,craters,landAt,spots,MTN,DES,MARS,MARE}}; /* geo: 1인칭 화면(walk.js)이 같은 지형을 쓰기 위한 것 */
})();
