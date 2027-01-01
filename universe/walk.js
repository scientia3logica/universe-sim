/* =====================================================================
   1인칭 탐험: 행성, 별, 밀집성의 표면을 직접 걷거나 날아다니는 화면 (WebGL2, 바깥 라이브러리 없음)
   이 파일은 "1인칭으로 가 보기"를 처음 누를 때만 받음. 시뮬레이션의 계산에는 손대지 않고, app.js가 넘겨준 그 순간의 값만 씀

   땅     : 반지름이 실제 크기인 구. 큰 지형은 3D 그림과 같은 지도(GX.surfFn의 바탕 무늬)에서, 그보다 작은 지형은
            100 km ~ 20 cm 무늬를 겹쳐 만듦. 산의 높이 한계 ∝ 1/g, 분화구의 깊이와 모양은 Pike 1977
   하늘   : 레일리 산란(기체 종류와 기둥 밀도로 계산) + 먼지·연무의 미 산란 + 오존 흡수.
            여러 번 산란한 빛은 에딩턴 근사의 복사 전달식을 높이마다 풀어서 구함 → 하늘색, 노을, 안개 색이 모두 결과로 나옴
   움직임 : 그 천체의 중력, 공기 저항, 반지름으로 푼 운동 방정식 (수평선 거리와 곡률도 그대로 보임)
   ===================================================================== */
const WALK=(()=>{
'use strict';
const {sin,cos,sqrt,abs,min,max,exp,log,floor,PI,hypot,pow,acos,asin,atan2,round,ceil,sign}=Math,TAU=PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],norm=a=>mul(a,1/(hypot(a[0],a[1],a[2])||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
/* 물리 상수 (SI) */
const C_={G:6.6743e-11,k:1.380649e-23,amu:1.66054e-27,Rg:8.314463,sig:5.670374e-8,AU:1.495978707e11,Rs:6.957e8,Re:6.371e6,Me:5.9722e24,Ms:1.98847e30,S0:1361,c:2.99792458e8,g0:9.80665,atm:101325};
/* ---------- 셰이더 조각 ---------- */
const G_HEAD='precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler3D;\n';
const G_FS=`void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,1.,1.);}`;
/* 정수 칸 번호 + 소수 자리로 읽는 기울기 잡음: 행성 반대편에서도 0.1 mm까지 어긋나지 않음 */
const G_NOISE=`
uint hs(ivec3 p,uint s){uint h=uint(p.x)*0x8da6b343u^uint(p.y)*0xd8163841u^uint(p.z)*0xcb1ab31fu^s*0x9e3779b9u;h^=h>>13;h*=0x5bd1e995u;h^=h>>15;h*=0x27d4eb2du;h^=h>>14;return h;}
vec3 hg(uint h){return vec3(h&1023u,(h>>10)&1023u,(h>>20)&1023u)*(2./1023.)-1.;}
vec4 nd(ivec3 I,vec3 x,uint s){vec3 i=floor(x),f=x-i;ivec3 c=I+ivec3(i);vec3 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
  vec3 ga=hg(hs(c,s)),gb=hg(hs(c+ivec3(1,0,0),s)),gc=hg(hs(c+ivec3(0,1,0),s)),gd=hg(hs(c+ivec3(1,1,0),s)),ge=hg(hs(c+ivec3(0,0,1),s)),gf=hg(hs(c+ivec3(1,0,1),s)),gg=hg(hs(c+ivec3(0,1,1),s)),gh=hg(hs(c+ivec3(1,1,1),s));
  float va=dot(ga,f),vb=dot(gb,f-vec3(1,0,0)),vc=dot(gc,f-vec3(0,1,0)),vd=dot(gd,f-vec3(1,1,0)),ve=dot(ge,f-vec3(0,0,1)),vf=dot(gf,f-vec3(1,0,1)),vg=dot(gg,f-vec3(0,1,1)),vh=dot(gh,f-1.);
  float k3=va-vb-vc+vd,k4=va-vc-ve+vg,k5=va-vb-ve+vf,k6=-va+vb+vc-vd+ve-vf-vg+vh;
  return vec4(va+u.x*(vb-va)+u.y*(vc-va)+u.z*(ve-va)+u.x*u.y*k3+u.y*u.z*k4+u.z*u.x*k5+k6*u.x*u.y*u.z,
    ga+u.x*(gb-ga)+u.y*(gc-ga)+u.z*(ge-ga)+u.x*u.y*(ga-gb-gc+gd)+u.y*u.z*(ga-gc-ge+gg)+u.z*u.x*(ga-gb-ge+gf)+(-ga+gb+gc-gd+ge-gf-gg+gh)*u.x*u.y*u.z
    +du*(vec3(vb,vc,ve)-va+u.yzx*vec3(k3,k4,k5)+u.zxy*vec3(k5,k3,k4)+u.yzx*u.zxy*k6));}
`;
/* 높이를 24비트로 나눠 담기 */
const G_PK=`float upk(vec4 c){return dot(c.rgb,vec3(16711680.,65280.,255.))/16777216.-.5;}
vec4 pk(float v,float a){v=clamp(v+.5,0.,.9999999);float x=v*16777215.;float r=floor(x/65536.);x-=r*65536.;float g=floor(x/256.);return vec4(r/255.,g/255.,(x-g*256.)/255.,a);}
`;
/* 땅의 층(클립맵): 카메라 둘레를 두 배씩 넓어지는 격자 여러 겹으로 덮음 */
const G_LV=G_PK+`
#define NL 14
uniform sampler2DArray tH;uniform vec4 uLv[NL];uniform vec4 uLw[NL]; /* (카메라의 칸 자리 x, y, 1/간격, 기준 높이) · (층 번호, 높이 범위, 쓸 수 있음, 간격) */
uniform float uTN,uCov,uSb;
float hLv(int i,vec2 q){vec4 w=uLw[i];vec2 p=clamp(q*uLv[i].z+uLv[i].xy-.5,vec2(0.),vec2(uTN-1.001));ivec2 a=ivec2(p);vec2 f=p-vec2(a);int l=int(w.x);
  float h0=upk(texelFetch(tH,ivec3(a,l),0)),h1=upk(texelFetch(tH,ivec3(a+ivec2(1,0),l),0)),h2=upk(texelFetch(tH,ivec3(a+ivec2(0,1),l),0)),h3=upk(texelFetch(tH,ivec3(a+ivec2(1,1),l),0));
  return mix(mix(h0,h1,f.x),mix(h2,h3,f.x),f.y)*w.y+uLv[i].w;}
bool inLv(int i,vec2 q){vec2 p=q*uLv[i].z+uLv[i].xy;return uLw[i].z>.5&&min(p.x,p.y)>2.&&max(p.x,p.y)<uTN-2.;}
/* 거리에 맞는 층 고르기: w = 다음(더 성긴) 층의 몫 */
int pick(vec2 q,float dst,out float w){float f=log2(max(dst/(uCov*uSb),1.));int i=min(int(f),NL-2);w=smoothstep(.55,1.,f-float(i));for(int k=0;k<NL;k++){if(i>=NL-1||inLv(i,q))break;i++;w=0.;}return i;}
float hAt(vec2 q,float dst){float w;int i=pick(q,dst,w);float h=hLv(i,q);if(w>0.&&i<NL-1&&inLv(i+1,q))h=mix(h,hLv(i+1,q),w);return h;}
`;
/* 대기: 투과율표와 다중 산란표를 읽음 */
const G_ATM=`
uniform sampler2D tTr,tMs,tAm;uniform vec4 uAt;uniform vec3 uBR,uBMs,uBMe,uBO,uBC,uGm;uniform vec2 uOz;uniform float uRp,uZ0; /* uRp = 대기 바닥의 반지름, uZ0 = 그 바닥의 높이(기준면에서) */ /* uAt = (맨 위 높이, 기체의 높이 눈금 H, 먼지의 H, 대기 있음) */
vec2 luv(float z,float m){return vec2((sign(m)*sqrt(abs(m))+.775)/1.775,sqrt(clamp((z-uZ0)/uAt.x,0.,1.)));}
vec3 Tr(float z,float m){return uAt.w<.5?vec3(1.):textureLod(tTr,luv(z,m),0.).rgb;}
vec3 Ms(float z,float m){return textureLod(tMs,luv(z,m),0.).rgb;}
vec3 dens(float z){return vec3(exp(-z/uAt.y),exp(-z/uAt.z),max(0.,1.-abs(z-uOz.x)/uOz.y));}
float pR(float c){return .0596831*(1.+c*c);}
vec3 pM(float c){vec3 g=uGm,g2=g*g;vec3 a=.1193662*(1.-g2)*(1.+c*c)/((2.+g2)*pow(max(1.+g2-2.*g*c,vec3(1e-4)),vec3(1.5)));return mix(a,vec3(.0795775),.06);}
/* 빛줄기를 따라 더함: h0 = 시작점의 높이, mu = 시작점에서 위쪽과 이루는 각의 코사인. 결과 A = 레일리+다중 산란, B = 미 산란(위상 함수를 곱하기 전), T = 투과율 */
void march(float h0,float mu,float t0,float t1,vec3 S,vec3 U,vec3 V,int N,float pw,out vec3 A,out vec3 B,out vec3 T){A=vec3(0.);B=vec3(0.);T=vec3(1.);h0-=uZ0;float r0=uRp+h0,fr=0.,muS=dot(U,S),vS=dot(V,S);
  for(int i=0;i<N;i++){float f1=pow((float(i)+1.)/float(N),pw),ds=(f1-fr)*(t1-t0),t=t0+(fr+f1)*.5*(t1-t0);fr=f1;float q=t*(2.*r0*mu+t),r=sqrt(max(r0*r0+q,0.)),z=max((h0*(r0+uRp)+q)/(r+uRp),0.);if(z>uAt.x)continue;
    vec3 d=dens(z),sR=uBR*d.x,sM=uBMs*d.y,sC=uBC*d.z,e=sR+sC+uBMe*d.y+uBO*d.z+1e-12;float m=clamp((r0*muS+t*vS)/r,-1.,1.);vec3 ts=Tr(z+uZ0,m),j=Ms(z+uZ0,m),at=exp(-e*ds),k=T*(1.-at)/e;
    A+=k*((sR*pR(vS)+sC*.0795775)*ts+(sR+sM+sC)*j);B+=k*sM*ts;T*=at;}}
`;
/* ---------- 땅의 높이 (층마다 한 장, 카메라가 움직일 때만 다시 계산) ----------
   종류: 0 바다와 대륙 · 1 사막 · 2 화성형 · 3 공기 없는 암석 · 4 얼음 · 5 금성형 · 6 용암 */
const KM=20;
const G_HEIGHT=G_HEAD+`
#define KM ${KM}
uniform ivec3 uI[KM];uniform vec3 uF[KM];uniform mat3 uA[KM];uniform vec4 uW[KM]; /* uW = (평지의 진폭, 산지의 진폭, 파장, 분화구 밀도) */
uniform int uKind,uK1,uTay;uniform vec3 uEA,uNA,uUA,uCn;uniform vec4 uC,uQ0,uQ1,uQ2;uniform float uS,uTN,uHref,uRange,uDt,uHg;uniform vec4 uP;uniform sampler2D uMac;out vec4 o;
`+G_NOISE+G_PK+`
vec4 ns(int k,vec3 D,uint s){vec4 v=nd(uI[k],uF[k]+uA[k]*D,s);return vec4(v.x,v.yzw*uA[k]);}
float band(int k){return smoothstep(2.,4.5,uW[k].z/uS);}
vec4 b3(float t){float u=1.-t;return vec4(u*u*u,3.*t*t*t-6.*t*t+4.,3.*u*u*u-6.*u*u+4.,t*t*t)/6.;}
vec2 mac(vec3 n){vec2 sz=vec2(textureSize(uMac,0)),p=vec2(atan(n.z,n.x)/6.2831853,.5-asin(clamp(n.y,-1.,1.))/3.14159265)*sz-.5,i=floor(p),f=p-i;vec4 x=b3(f.x),y=b3(f.y);vec2 g0=vec2(x.x+x.y,y.x+y.y),g1=1.-g0,h0=vec2(x.y,y.y)/g0-1.,h1=vec2(x.w,y.w)/g1+1.;
  vec2 a=(i+h0+.5)/sz,b=(i+h1+.5)/sz;return (textureLod(uMac,a,0.).rg*g0.x+textureLod(uMac,vec2(b.x,a.y),0.).rg*g1.x)*g0.y+(textureLod(uMac,vec2(a.x,b.y),0.).rg*g0.x+textureLod(uMac,b,0.).rg*g1.x)*g1.y;}
/* 충돌 분화구: 깊이 = 지름의 0.2배, 테두리 = 0.04배. 지름이 uDt(∝ 1/g)를 넘으면 바닥이 평평해지고 가운데 봉우리가 생김 */
vec2 crat(int k,vec3 D,vec3 U,uint sd,float dn,float old){vec3 x=uF[k]+uA[k]*D,up=normalize(uA[k]*U),b=floor(x-.5);float h=0.,a=0.,lam=uW[k].z;
  for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,i>>2);uint q=hs(uI[k]+ivec3(c),sd);if(float(q&255u)>dn*255.)continue;float u1=float((q>>8)&255u)/255.,ag=mix(float((q>>16)&255u)/255.,1.,old),r=.09+.31*pow(u1,2.6);uint q2=q*0x2c1b3c6du+77u;
    vec3 v=x-(c+.5+(vec3(q2&255u,(q2>>8)&255u,(q2>>16)&255u)/255.-.5)*.2);float rr=dot(v,up);if(abs(rr)>.5)continue;float d=length(v-up*rr)/r;if(d>2.)continue;
    float Rm=r*lam,Dm=2.*Rm,big=max(Dm/uDt,1.),dp=.4*pow(big,-.7),w=1.-smoothstep(1.3,2.,d),y=d<1.?.08-dp*(1.-d*d):.08/(d*d*d)*w;
    if(big>1.){float fl=.08-dp*.82;y=max(y,mix(y,fl,smoothstep(1.,1.6,big)));y+=smoothstep(1.2,2.,big)*dp*.45*exp(-d*d*42.);}
    float so=d<1.2?-.17*(1.-smoothstep(0.,1.15,d))+.03*smoothstep(.5,1.,d):.03*w;y=mix(y,so,ag*ag*.85+.05);h+=y*Rm;a+=(1.-smoothstep(0.,.35,ag))*(exp(-d*d*.9)*.6+(d>1.?.35*exp(-(d-1.)*2.2)*w:0.));}
  return vec2(h,a);}
/* 산맥: 능선이 날카롭고 골짜기가 완만한 무늬 (Musgrave의 능선 겹무늬 + 가파른 곳일수록 거칢) */
float gW,gS;vec3 gD,gG;
/* 물이 깎은 골짜기: 지금까지 쌓인 땅의 비탈을 따라 흘러내리는 줄무늬. 줄무늬가 다시 비탈을 바꾸므로 다음 크기의 골짜기가 거기서 가지를 침
   (비탈 방향 줄무늬로 침식을 흉내 내는 방법은 Clay John과 Rune Skovbo Johansen이 알린 것을 구면 위 3차원 칸으로 새로 쓴 것) */
vec2 gul(int k,vec3 D,vec3 dr,uint sd){vec3 x=uF[k]+uA[k]*D,b=floor(x),t=x-b,w=t*t*t*(t*(t*6.-15.)+10.),dq=normalize(uA[k]*dr);vec2 r=vec2(0.);for(int i=0;i<8;i++){ivec3 o=ivec3(i&1,(i>>1)&1,i>>2);vec3 f=vec3(o),q=mix(1.-w,w,f);float a=6.2831853*(1.35*dot(t-f,dq)+float(hs(uI[k]+ivec3(b)+o,sd)&1023u)/1024.);r+=q.x*q.y*q.z*vec2(cos(a),-sin(a));}return r/max(length(r),.35);}
vec3 gT; /* 지금까지 쌓인 비탈 */
float gst(int k,vec3 D,vec3 U,float bw,float lam,float ks,float k0,out float vy){vec3 s=gT-U*dot(gT,U);float sl=length(s);vec3 dr=cross(U,s)/(sl+1e-6);vec2 v=gul(k,D,dr,61u);float A=lam*bw*smoothstep(35.,480.,lam)*min(ks*sl+k0*smoothstep(0.,.03,sl),.052)*(1.-.85*smoothstep(.45,.95,sl));gT+=dr*(A*v.y*8.48/lam);vy=bw*(.5-.5*v.x)*smoothstep(0.,.03,sl);return A*(v.x-.5);}
float mnt(int k,vec4 n,vec3 U,int nr){vec3 g=(n.yzw-U*dot(n.yzw,U))*uW[k].z;gD+=g*(k<7?.5:.12);float st=min(length(gD),1.6);if(k<nr){float s=1.-min(abs(n.x)*2.3,1.);gG=n.yzw*(-5.75*s*n.x/sqrt(n.x*n.x+.008)*gW);s*=s;float v=(s*gW-.30*gS);gS=mix(gS,gW,.0)*.92;gW=clamp(s*gW*1.5+.22,0.,1.);return v*1.25;}float q=(.25+.75*st)*(.45+.55*gW);gG=n.yzw*q;return n.x*q;}
void main(){gW=1.;gS=1.;gD=vec3(0.);gT=vec3(0.);vec2 d=(floor(gl_FragCoord.xy)+.5-uTN*.5)*uS,XY=uC.xy+d;float R2=uC.w*uC.w;if(dot(XY,XY)>R2*.998){XY*=uC.w*.999/length(XY);d=XY-uC.xy;}
  float Z=sqrt(max(R2-dot(XY,XY),0.)),dz=-dot(d,2.*uC.xy+d)/(Z+uC.z);vec3 D=uEA*d.x+uNA*d.y+uUA*dz,U=normalize(uCn+D/uC.w);
  vec2 M=uTay==1?vec2(uQ0.x+dot(uQ0.yz,d)+uQ1.x*d.x*d.x+uQ1.y*d.x*d.y+uQ1.z*d.y*d.y,uQ2.x+dot(uQ2.yz,d)):mac(U);
  float e=M.x,m=clamp(M.y,0.,1.),aux=.5,hp=0.,hm=0.,cs=0.,cv=0.;vec3 ds=vec3(0.);
  if(uKind==4){ /* 얼음: 갈라진 틈에서 밀려 올라온 겹능선 */
    for(int k=0;k<uK1;k++){float bw=band(k);if(bw<=0.)break;vec4 n=ns(k,D,3u);float lam=uW[k].z;hp+=bw*uW[k].x*n.x;
      if(k<9&&(k&1)==0){vec4 q=ns(k,D,19u+uint(k));float gl=length(q.yzw-U*dot(q.yzw,U))*lam+.15,dd=abs(q.x)/gl*lam,wd=lam*.017+4.,z=dd/wd,A=min(wd*.16,uP.x);hm+=bw*A*(exp(-(z-1.1)*(z-1.1)*2.2)*1.5-exp(-z*z*3.)*.9);aux+=bw*exp(-z*z*.35)*.5;}}
    for(int k=2;k<uK1;k++){float bw=band(k);if(bw<=0.)break;vec2 c=crat(k,D,U,7u+uint(k),.10,.3);hm+=c.x*bw;}
    e+=hp+hm;}
  else if(uKind==3||uKind==2){ /* 분화구가 겹겹이 쌓인 땅 */
    for(int k=0;k<uK1;k++){float bw=band(k);if(bw<=0.)break;vec4 n=ns(k,D,1u);vec3 g=(n.yzw-U*dot(n.yzw,U))*uW[k].z;ds+=g;hp+=bw*uW[k].x*n.x;hm+=bw*uW[k].y*(uKind==3?n.x:mnt(k,n,U,6));if(uKind==2&&m>.05){gT+=bw*gG*uW[k].y;if(k>1&&k<11){float y;hm+=.85*smoothstep(.05,.25,m)*gst(k,D,U,bw,uW[k].z,.066,0.,y);}}}
    for(int k=0;k<uK1;k++){float bw=smoothstep(1.2,3.,uW[k].z*.2/uS);if(bw<=0.)break;if(uW[k].w<=0.)continue;vec2 c=crat(k,D,U,7u+uint(k),uW[k].w,uP.y);cs+=c.x*bw;cv+=c.y*bw*.8;}
    e+=hp*(1.-m)+hm*m+cs*mix(.35,1.,smoothstep(0.,.35,m)); /* 용암이 덮은 낮은 땅은 젊어서 분화구가 얕고 적음 */aux=clamp(.35+cv*.6+hp/max(uP.z,1.)*.15,0.,1.);
    if(uKind==2){float q=0.,w=.42;for(int k=1;k<9;k+=2){if(k>=uK1)break;q+=ns(k,D,23u).x*w*band(k);w*=.8;}aux=clamp(.45+q*1.1+cv*.15,0.,1.);}}
  else if(uKind==1){ /* 사막: 바람이 쌓은 모래 언덕과 바위 지대 */
    for(int k=0;k<uK1;k++){float bw=band(k);if(bw<=0.)break;vec4 n=ns(k,D,1u);vec3 g=(n.yzw-U*dot(n.yzw,U))*uW[k].z;ds+=g;hp+=bw*uW[k].x*n.x;hm+=bw*uW[k].y*mnt(k,n,U,7);if(m>.05){gT+=bw*gG*uW[k].y;if(k>1&&k<11){float y;hm+=.9*smoothstep(.05,.25,m)*gst(k,D,U,bw,uW[k].z,.066,.004,y);}}}
    float te=e+hm*m,st=uP.w*.16,q=te/st,fr=fract(q);te=mix(te,(floor(q)+smoothstep(.55,.95,fr))*st,.75*m);e=mix(te,e+hp,1.-m);
    float dm=(1.-smoothstep(.25,.5,m));
    for(int j=0;j<2;j++){int k=int(uP.x)+j*2;if(k>=uK1||dm<=0.)break;float bw=band(k),lam=uW[k].z;vec4 w0=ns(k,D,31u),n=ns(k,D+vec3(-U.z,0.,U.x)*lam*w0.x*.45,33u+uint(j));float r=1.-abs(n.x)*2.2;e+=bw*dm*uP.z*(j==0?1.:.16)*(r*r*.8+r*.2);}
    aux=clamp(.5+hp/max(uP.w,1.)*2.+.4*(m-.4),0.,1.);}
  else if(uKind==5){ /* 금성: 용암이 굳은 너른 벌판과 갈라진 판석 */
    for(int k=0;k<uK1;k++){float bw=band(k);if(bw<=0.)break;vec4 n=ns(k,D,1u);vec3 g=(n.yzw-U*dot(n.yzw,U))*uW[k].z;ds+=g;hp+=bw*uW[k].x*n.x;hm+=bw*uW[k].y*mnt(k,n,U,8);}
    e+=mix(hp,hm,m);float st=uP.x,q=e/st,fr=fract(q);if(uS<st*4.)e=mix(e,(floor(q)+smoothstep(.0,.35,fr))*st,.8*(1.-smoothstep(st*1.,st*4.,uS)));aux=clamp(.5+ds.x*.05+hp/uP.w,0.,1.);}
  else if(uKind==6){ /* 용암: 굳은 껍질과 달아오른 틈, 낮은 곳의 용암 호수 */
    for(int k=0;k<uK1;k++){float bw=band(k);if(bw<=0.)break;vec4 n=ns(k,D,1u);vec3 g=(n.yzw-U*dot(n.yzw,U))*uW[k].z;ds+=g;hp+=bw*uW[k].x*n.x;hm+=bw*uW[k].y*mnt(k,n,U,8);}
    float gl=0.;for(int j=0;j<5;j++){int k=int(uP.x)+j*2;if(k>=uK1)break;float bw=band(k);vec4 q=ns(k,D,51u+uint(j));float lam=uW[k].z,gg=length(q.yzw-U*dot(q.yzw,U))*lam+.2,dd=abs(q.x)/gg,wd=.012+.05*uP.y,wg=max(wd,.8*uS/lam);gl=max(gl,bw*exp(-dd*dd/(wg*wg))*pow(wd/wg,.4)*(1.-.12*float(j)));/* 눈금보다 가는 용암 줄기는 점으로 끊기지 않게 눈금만큼 넓히고 그만큼 어둡게 */hp-=bw*lam*.02*exp(-dd*dd/(wd*wd*6.));}
    float lk=(e+mix(hp,hm,m))-uP.z;e+=mix(hp,hm,m);if(lk<0.){float t=smoothstep(0.,-uP.w*.02,lk);e=mix(e,uP.z+lk*.02,t);gl=max(gl*.8,t*.92);}aux=clamp(gl,0.,1.);}
  else{ /* 대륙: 깎인 산맥, 언덕, 바닷가 */
    float vy=0.,hv=0.,pf=mix(.16,1.,smoothstep(.02,.16,m));gT=vec3(0.);for(int k=0;k<uK1;k++){float bw=band(k),lam=uW[k].z;if(bw<=0.)break;vec4 n=ns(k,D,1u);hp+=bw*uW[k].x*n.x;hm+=bw*uW[k].y*mnt(k,n,U,9);
      gT+=bw*mix(n.yzw*uW[k].x*pf,gG*uW[k].y,m);if(k>1&&k<12){float y;hv+=gst(k,D,U,bw,lam,mix(.042,.074,m),.0075,y);if(k<7)vy+=y;}}
    float sh=smoothstep(-40.,uP.x,e+hp);e+=mix(hp*mix(.35,1.,sh)*mix(.16,1.,smoothstep(.02,.16,m)),hm-uP.z,m*smoothstep(-200.,500.,e+hm*.3))+hv*smoothstep(10.,150.,M.x); /* 산지가 아닌 곳은 평평한 들판 */
    /* 바다에서 먼 땅은 골짜기가 바다 높이 아래로 파이지 않게 함 */
    if(M.x>20.){float f0=M.x*.22,k=40.+M.x*.15,q=clamp((e-f0)/k*.5+.5,0.,1.);e=mix(e,mix(f0,e,q)+k*q*(1.-q),smoothstep(20.,140.,M.x));}
    float c=uP.y;e=e*abs(e)/(abs(e)+c); /* 바닷가는 완만하게 */
    aux=clamp(.5+ns(min(uK1-1,5),D,47u).x*.42+ns(min(uK1-1,8),D,41u).x*.46*band(min(uK1-1,8))+ns(min(uK1-1,11),D,43u).x*.32*band(min(uK1-1,11))+(vy*.2-.35)*.16,0.,1.);}
  o=pk((e-uHref)/uRange,aux);}`;
/* ---------- 층마다 기울기, 색, 그림자 ---------- */
const G_UV=`vec2 llv(vec3 n){return vec2(atan(n.z,n.x)/6.2831853,.5-asin(clamp(n.y,-1.,1.))/3.14159265);}
vec4 b3(float t){float u=1.-t;return vec4(u*u*u,3.*t*t*t-6.*t*t+4.,3.*u*u*u-6.*u*u+4.,t*t*t)/6.;}
vec4 bic(sampler2D s,vec2 uv){vec2 sz=vec2(textureSize(s,0)),p=uv*sz-.5,i=floor(p),f=p-i;vec4 x=b3(f.x),y=b3(f.y);vec2 g0=vec2(x.x+x.y,y.x+y.y),g1=1.-g0,h0=vec2(x.y,y.y)/g0-1.,h1=vec2(x.w,y.w)/g1+1.,a=(i+h0+.5)/sz,b=(i+h1+.5)/sz;
  return (textureLod(s,a,0.)*g0.x+textureLod(s,vec2(b.x,a.y),0.)*g1.x)*g0.y+(textureLod(s,vec2(a.x,b.y),0.)*g0.x+textureLod(s,b,0.)*g1.x)*g1.y;}
`;
/* 숲의 짙기: ax = 땅의 잔무늬, vg = 식물의 양. 땅의 색을 정할 때도 같은 식을 씀 */
const G_FOR=`uniform float uFb;float forF(float ax,float vg){return (smoothstep(.50,.66,ax+uFb)*.93+.018)*smoothstep(.42,.85,vg);}
`;
const G_SHADE=G_HEAD+`uniform sampler2DArray tH;uniform sampler2D tCol;uniform int uL,uKind;uniform vec3 uEA,uNA,uUA,uCn;uniform vec4 uC,uSn;uniform float uS,uTN,uHref,uRange,uHasCol,uRed;uniform vec3 uC0,uC1,uC2;uniform vec4 uVg;uniform float uHm;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
`+G_PK+G_UV+G_FOR+`
vec4 T(ivec2 p){return texelFetch(tH,ivec3(clamp(p,ivec2(0),ivec2(int(uTN)-1)),uL),0);}
float H(ivec2 p){return upk(T(p))*uRange+uHref;}
float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(fract(sin(i*127.1)*4375.85),fract(sin((i+1.)*127.1)*4375.85),f);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 d=(vec2(p)+.5-uTN*.5)*uS,XY=uC.xy+d;float R2=uC.w*uC.w;if(dot(XY,XY)>R2*.998){XY*=uC.w*.999/length(XY);d=XY-uC.xy;}float Z=sqrt(max(R2-dot(XY,XY),0.)),dz=-dot(d,2.*uC.xy+d)/(Z+uC.z);vec3 U=normalize(uCn+(uEA*d.x+uNA*d.y+uUA*dz)/uC.w);
  vec4 c4=T(p);float h=upk(c4)*uRange+uHref,ax=c4.a,x1=H(p+ivec2(1,0)),x0=H(p-ivec2(1,0)),y1=H(p+ivec2(0,1)),y0=H(p-ivec2(0,1));vec2 g=vec2(x1-x0,y1-y0)/(2.*uS);
  float sl=length(g),cav=clamp((x1+x0+y1+y0-4.*h)/uS,-1.,1.),X2=H(p+ivec2(4,0))+H(p-ivec2(4,0))+H(p+ivec2(0,4))+H(p-ivec2(0,4)),cv2=clamp((X2-4.*h)/(uS*5.),-1.,1.);
  vec4 mm=uHasCol>.5?bic(tCol,llv(U)):vec4(uC0,0.);vec3 mc=mm.rgb,c=mc;float rk=smoothstep(.45,.8,sl),a=rk,vg=0.,fo=0.;
  if(uKind==3){c=mc*(.82+(ax-.35)*.85);c*=1.+.22*smoothstep(.35,.7,sl);a=clamp(rk+smoothstep(.5,.9,ax)*.6,0.,1.);}
  else if(uKind==2){vec3 dk=vec3(.105,.07,.055),st=mix(vec3(.30,.14,.075),vec3(.20,.10,.062),n1(h*.11+ax*3.)*.6+n1(h*.023)*.4);c=mix(mc,mix(mc,dk,.7),smoothstep(.55,.85,ax)*(1.-smoothstep(.55,.8,mc.b/max(mc.r,.01))));c=mix(c,st,rk*.8*(1.-smoothstep(.5,.8,mc.b)));}
  else if(uKind==1){vec3 sd=mix(mc,vec3(.60,.38,.20),.35),st=mix(mc*vec3(.75,.58,.5),mc*vec3(1.05,.92,.82),n1(h*.07+ax*2.)*.55+n1(h*.31)*.45);c=mix(sd*(.9+.2*ax),st,smoothstep(.38,.62,sl));a=smoothstep(.38,.62,sl);}
  else if(uKind==4){c=mix(mc,mc*vec3(.62,.42,.30),clamp((ax-.5)*1.6,0.,.75)*uRed);c=mix(c,vec3(.42,.60,.72),smoothstep(.5,1.1,sl)*.55);}
  else if(uKind==5){c=mix(uC1,uC2,clamp(ax+cav*.2,0.,1.));a=clamp(1.-abs(ax-.5)*1.4,0.,1.);}
  else if(uKind==6){c=mix(uC1,uC2,clamp(.5+cav*.5+(n1(h*.8)-.5)*.6,0.,1.));a=ax;}
  else{ /* 바다와 대륙: 흙, 식물, 바위, 모래, 눈 */
    float ml=dot(mc,vec3(.2126,.7152,.0722));    mc=mix(vec3(dot(mc,vec3(.3,.6,.1))),mc,.66)*1.3+vec3(.010,.010,.005)*(1.-smoothstep(.2,.5,mc.b));float al=max(h,0.),s2=uSn.w>.5?clamp(.5-.5*U.x,0.,1.):U.y*U.y,hl=uSn.x-uSn.y*s2-uSn.z*s2*s2,sn=smoothstep(hl,hl+350.,al+ax*300.);if(uVg.x<.5)sn*=mix(1.,smoothstep(.24,.50,ax-sl*.25),.86); /* 비와 눈이 적은 메마른 땅은 바람에 눈이 쓸려 군데군데 드러남 */
    /* 식물의 양: 지도에서 짙은 곳, 비탈이 아니고 눈과 모래가 없는 곳. 나무는 만년설보다 약 800 m 아래까지만 자람 */
    vg=uVg.x*(1.-smoothstep(.085,.17,ml))*(1.-smoothstep(.58,.95,sl))*(1.-sn)*smoothstep(3.,9.,h)*(1.-.65*smoothstep(hl-1100.,hl-500.,al));fo=forF(ax,vg);
    c=mix(mc,mc*mix(vec3(.72,.78,.62),vec3(1.38,1.18,.95),smoothstep(.25,.8,ax)),.85);
    if(uVg.x>.5)c=mix(c,uVg.yzw*dot(c,vec3(.33))/max(dot(uVg.yzw,vec3(.33)),1e-4)*vec3(1.08,1.,1.05),uHm*vg); /* 풀밭의 빛깔을 그 식물의 잎 빛깔에 맞춤 */
    if(uVg.x<.5){float ic=smoothstep(.72,.92,mc.b/max(mc.r,.01));c=mix(mc*.60*mix(vec3(.46,.43,.43),vec3(1.20,1.10,.98),smoothstep(.20,.74,ax)),mix(uC1,uC2,.30+.6*ax)*vec3(1.35,1.18,1.),ic);} /* 풀이 없는 땅: 어두운 자갈밭과 밝은 모래 */
    vec3 rc=mix(uC1,uC2,n1(h*.045+ax*2.)*.6+n1(h*.4)*.4);float s0=.42+.20*uVg.x*(1.-smoothstep(.10,.20,ml)),s1=s0+.32; /* 흙과 풀이 덮인 비탈은 35° 안팎까지 버티고, 메마른 비탈은 더 일찍 바위가 드러남 */c=mix(c,rc,smoothstep(s0,s1,sl+al*.00004));
    c=mix(c,vec3(.52,.42,.28),(1.-smoothstep(2.,9.,h))*(1.-rk)*(1.-smoothstep(.45,.7,mc.b)));c=mix(c,vec3(.80,.84,.90),sn*(1.-smoothstep(.65,1.05,sl)));a=smoothstep(s0,s1,sl);if(sn>.5)a*=.4;c=mix(c,mix(vec3(.052,.043,.026),uVg.yzw*(.34+.16*ax),smoothstep(3.,10.,uS)),fo*.86);if(h<0.)c=mix(c,vec3(.33,.30,.22),.6);}
  float ao=clamp(1.-cav*.16-cv2*.24,.55,1.18);c*=ao;
  g/=1.+abs(g);o0=vec4(g*.5+.5,clamp(h/(8.*uS)*.5+.5,0.,1.),floor(vg*3.+fract(52.9829189*fract(dot(vec2(p),vec2(.06711056,.00583715)))))/3.);o1=vec4(sqrt(clamp(c,0.,1.)),a);}`;
/* 해 쪽으로 곧은 빛줄기를 따라가며 산과 분화구 테두리에 가리는지 봄. 해의 겉보기 크기만큼 그림자 끝이 흐려짐 */
const G_SHADOW=G_HEAD+G_LV+`uniform int uL,uIL;uniform vec4 uC;uniform vec3 uSA;uniform vec2 uCam;uniform float uS,uRho,uRg;out vec4 o;
void main(){vec2 d=(floor(gl_FragCoord.xy)+.5-uTN*.5)*uS,XY=uC.xy+d,q=XY-uCam;float R=uC.w,z2=R*R-dot(XY,XY);if(z2<=0.){o=vec4(1.);return;}vec3 U=vec3(XY,sqrt(z2))/R;float sa=dot(uSA,U),ca2=max(1.-sa*sa,0.);
  float h=hLv(uIL,q)+uS*.06,sh=1.,t=uS*1.3;for(int i=0;i<24;i++){vec2 p=q+uSA.xy*t;float hr=h+t*sa+t*t*ca2/(2.*R);if(hr>uRg)break;float dc=length(p);float f=log2(max(dc/(uCov*uSb),1.));int l=max(uIL,int(f));for(int k=0;k<4;k++){if(l>=NL-1||inLv(l,p))break;l++;}if(!inLv(l,p))break;
    sh=min(sh,.5+.5*(hr-hLv(l,p))/(t*uRho+uS*.12));if(sh<=0.)break;t*=1.36;}
  sh=clamp(sh,0.,1.);o=vec4(sh*sh*(3.-2.*sh));}`;
/* ---------- 하늘 ---------- */
/* 하늘 지도: 가로 = 해와의 방위각 차이(0~180°), 세로 = 지평선에서 잰 높이(지평선 가까이 촘촘함) */
const G_LUT=G_HEAD+G_ATM+`uniform vec2 uSz;uniform vec4 uCm;uniform vec3 uS;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1; /* uCm = (카메라 높이, 지평선의 내려간 각) */
void main(){vec2 uv=(floor(gl_FragCoord.xy)+.5)/uSz;float az=(uv.x*uSz.x-.5)/(uSz.x-1.)*3.14159265,y=(uv.y*uSz.y-.5)/(uSz.y-1.)*2.-1.,eh=uCm.y,el=y>0.?eh+y*y*(1.5707963-eh):eh-y*y*(1.5707963+eh);
  float h0=uCm.x-uZ0,r0=uRp+h0,ce=cos(el),mu=sin(el),cs=length(uS.xy);vec3 sd=vec3(cs,0.,uS.z),V=vec3(ce*cos(az),ce*sin(az),mu);
  float rt=uRp+uAt.x,b2=r0*r0*(1.-mu*mu),dt=rt*rt-b2;o0=o1=vec4(0.,0.,0.,1.);if(dt<=0.)return;float t1=-r0*mu+sqrt(dt),t0=max(0.,-r0*mu-sqrt(dt));if(t1<=0.)return;if(h0<uAt.x)t0=0.;
  float dg=uRp*uRp-b2;if(mu<0.&&dg>0.)t1=min(t1,max(-r0*mu-sqrt(dg),0.));vec3 A,B,T;march(uCm.x,mu,t0,t1,sd,vec3(0,0,1),V,40,h0<uAt.x*.7?1.9:1.,A,B,T);o0=vec4(A,T.g);o1=vec4(B,T.r);}`;
const G_SKYFN=`uniform sampler2D tS0,tS1;uniform vec4 uCm;uniform vec3 uS;
vec2 suv(vec3 V){float el=asin(clamp(V.z,-1.,1.)),eh=uCm.y,az=acos(clamp(dot(normalize(V.xy+1e-6),normalize(uS.xy+1e-6)),-1.,1.)),y=el>eh?sqrt((el-eh)/(1.5707963-eh)):-sqrt((eh-el)/(1.5707963+eh));vec2 sz=vec2(textureSize(tS0,0));return vec2((az/3.14159265*(sz.x-1.)+.5)/sz.x,((y*.5+.5)*(sz.y-1.)+.5)/sz.y);}
vec3 skyL(vec3 V,vec3 E){vec2 u=suv(V);return E*(textureLod(tS0,u,0.).rgb+textureLod(tS1,u,0.).rgb*pM(dot(V,uS)));}
`;
/* 하늘 그리기: 해(가장자리가 어두운 둥근 면), 둘째 별, 고리, 위성, 은하수 */
const G_SKY=G_HEAD+G_ATM+G_SKYFN+`in vec2 vN;uniform mat3 uV;uniform vec2 uTan;uniform vec3 uE,uE2,uS2,uDisc,uDisc2;uniform vec4 uSr;uniform mat3 uIn;uniform sampler2D tMw,tRing;uniform float uMwK,uStarK;
uniform vec4 uRg,uRgN;uniform vec3 uRgC;uniform vec4 uMd[4];uniform vec4 uMc[4];uniform float uMn,uGl;uniform vec3 uGr;out vec4 o;
float hv(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float v3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(hv(i),hv(i+vec3(1,0,0)),f.x),mix(hv(i+vec3(0,1,0)),hv(i+vec3(1,1,0)),f.x),f.y),mix(mix(hv(i+vec3(0,0,1)),hv(i+vec3(1,0,1)),f.x),mix(hv(i+vec3(0,1,1)),hv(i+1.),f.x),f.y),f.z);}
float f3v(vec3 p){return v3(p)*.53+v3(p*2.1+1.3)*.27+v3(p*4.3+4.1)*.13+v3(p*8.9)*.07;}
float ld(float x){return x<1.?mix(uSr.z,1.,sqrt(1.-x*x)):0.;}
void main(){vec3 V=normalize(uV*vec3(vN*uTan,-1.));vec3 L=uAt.w>.5?skyL(V,uE):vec3(0.);if(uE2.r>0.&&uAt.w>.5){vec2 u=suv(V);L+=uE2*textureLod(tS0,u,0.).rgb;}
  float r0=uRp+uCm.x-uZ0,mu=V.z,b2=r0*r0*(1.-mu*mu);bool gnd=mu<0.&&b2<uRp*uRp;vec3 T=gnd?vec3(0.):Tr(min(uCm.x,uAt.x+uZ0),mu);if(uCm.x-uZ0>uAt.x&&mu>=0.)T=vec3(1.);
  vec3 bg=vec3(0.);float occ=1.;
  for(int i=0;i<int(uMn);i++){vec3 m=uMd[i].xyz;float ra=uMd[i].w,c=dot(V,m);if(c<=cos(ra*1.02))continue;vec3 x=V-m*c;float d=length(x)/sin(ra);float cov=1.-smoothstep(1.-.004/ra*uTan.y,1.+.004/ra*uTan.y,d);if(cov<=0.)continue;vec3 n=normalize(x/sin(ra)-m*sqrt(max(1.-d*d,0.)));float l=max(dot(n,uS),0.);vec3 al=uMc[i].rgb;n=n.x*cross(vec3(0.,0.,1.),m)+n.y*cross(m,cross(vec3(0.,0.,1.),m))+n.z*m;vec3 nn=vec3(dot(n,normalize(cross(vec3(0.,0.,1.),m)+1e-5)),dot(n,normalize(cross(m,cross(vec3(0.,0.,1.),m))+1e-5)),dot(n,-m));
    if(uMc[i].w<.5)al*=1.15-.5*smoothstep(.48,.62,f3v(nn*1.7+3.1))+.25*(f3v(nn*7.)-.5);
    else{float e=f3v(nn*1.6+1.7),ld=smoothstep(.50,.53,e);al=mix(vec3(.018,.045,.12),mix(vec3(.05,.085,.03),vec3(.30,.22,.12),smoothstep(.45,.6,f3v(nn*3.+9.))),ld);al=mix(al,vec3(.72),smoothstep(.80,.95,abs(nn.y)+.1*e));float c0=f3v(nn*vec3(2.2,4.2,2.2)+f3v(nn*2.7+5.)*1.8);al=mix(al,vec3(.78),smoothstep(.47,.66,c0)*.92);al+=vec3(.05,.10,.20)*pow(1.-sqrt(max(1.-d*d,0.)),2.5);}
    bg+=al*uE*l*.3183*cov;occ*=1.-cov;}
  if(uRg.x>0.){vec3 C=uRgC;float dn=dot(V,uRgN.xyz);if(abs(dn)>1e-5){float t=-dot(C,uRgN.xyz)/dn;if(t>0.&&!gnd){vec3 p=C+V*t;float r=length(p);float x=(r-uRg.x)/(uRg.y-uRg.x);if(x>0.&&x<1.){vec4 q=textureLod(tRing,vec2(x,.5),0.);float sp=dot(p,uS),sh=length(p-uS*sp),lit=sp<0.&&sh<1.?0.:1.;float sd=dot(uS,uRgN.xyz),same=sign(sd)*sign(dot(C,uRgN.xyz));float br=same>0.?1.:.35;float a=1.-exp(-q.a*2.4/max(abs(dn),.08));bg=mix(bg,q.rgb*uE*(.05+abs(sd)*1.3)*br*.3183*lit*1.4,a*occ);occ*=1.-a;}}}}
  float cs=dot(V,uS),an=acos(clamp(cs,-1.,1.));if(cs<.99999)an=acos(cs);else an=length(cross(V,uS));
  if(occ>.01){float px=uTan.y*.0022;float d=an/uSr.x;if(d<1.+px/uSr.x*2.)bg+=uDisc*ld(min(d,.9999))*(1.-smoothstep(1.-px/uSr.x,1.+px/uSr.x,d))*occ;
    if(uSr.w>0.){float a2=length(cross(V,uS2)),d2=dot(V,uS2)>0.?a2/uSr.w:9.;if(d2<1.3)bg+=uDisc2*ld(min(d2,.9999))*(1.-smoothstep(1.-px/uSr.w,1.+px/uSr.w,d2))*occ;}
    if(uMwK>0.){vec3 q=uIn*V;bg+=textureLod(tMw,vec2(atan(q.z,q.x)/6.2831853,.5-asin(clamp(q.y,-1.,1.))/3.14159265),0.).rgb*uMwK*occ;}}
  o=vec4(L+bg*T,1.);if(gnd)o.rgb+=uGr*T;}`;
const G_SKYV=`out vec2 vN;void main(){vN=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(vN,1.,1.);}`;
/* 별: 밝기는 등급, 색은 온도. 대기를 지나면 어두워짐 */
const G_STARV=G_HEAD+G_ATM+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat3 uIn2;uniform mat3 uV;uniform vec2 uTan;uniform vec4 uCm;uniform float uPx,uStarK;uniform vec2 uLens;out vec4 vC;
void main(){vec3 d=uIn2*aP.xyz;if(uLens.x>0.){float cp=d.z,ca=1.-(1.-cp)*(1.-uLens.x);if(ca<uLens.y){gl_Position=vec4(2.,2.,2.,1.);return;}float s0=max(length(d.xy),1e-6);d=vec3(d.xy/s0*sqrt(max(1.-ca*ca,0.)),ca);}
  vec3 v=d*uV;if(v.z>-.01){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 T=Tr(min(uCm.x,uAt.x+uZ0),d.z);if(uCm.x-uZ0>uAt.x)T=vec3(1.);float r0=uRp+uCm.x-uZ0;if(uLens.x<=0.&&d.z<0.&&r0*r0*(1.-d.z*d.z)<uRp*uRp)T=vec3(0.);
  gl_Position=vec4(v.xy/uTan,-v.z*.999999,-v.z);float s=clamp(1.3+aP.w*.55,1.2,4.2);gl_PointSize=s*uPx;vC=vec4(aC.rgb*T*uStarK*aC.a/(s*s),1.);}`;
const G_STARF=G_HEAD+`in vec4 vC;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;o=vec4(vC.rgb*exp(-r*3.2),0.);}`;
/* 은하수 지도 (한 번만 만듦) */
const G_MW=G_HEAD+`uniform vec2 uSz;uniform float uSeed,uTy;out vec4 o;`+G_NOISE+`
float f3(vec3 p,uint s,int n){float a=0.,w=.5;for(int i=0;i<n;i++){a+=nd(ivec3(0),p,s+uint(i)).x*w;p=p*2.07+3.1;w*=.52;}return a;}
void main(){vec2 uv=gl_FragCoord.xy/uSz;float l=uv.x*6.2831853,b=(.5-uv.y)*3.14159265;vec3 q=vec3(cos(b)*cos(l),sin(b),cos(b)*sin(l));vec3 ax=normalize(vec3(.35,.75,.55)+.4*sin(vec3(1.,2.,3.)*uSeed)),gx=normalize(cross(ax,vec3(.2,.1,.9))),gy=cross(ax,gx);vec3 p=vec3(dot(q,gx),dot(q,gy),dot(q,ax));uint s=uint(uSeed*7.)+3u;
  float w=f3(p*2.2,s,4),B=asin(clamp(p.z,-1.,1.))+w*.05,cc=p.x,bul=exp(-(1.-cc)*7.),wd=.085+.10*bul;float cl=f3(p*7.,s+9u,5),ds=exp(-pow(abs(B)/wd,1.15))*(.35+.65*smoothstep(-1.,1.,cc)+.9*bul)*(.75+cl*1.1),hal=exp(-abs(B)/(wd*3.5))*.16;
  float du=max(0.,exp(-pow((B+.01)/.042,2.))*(1.2+3.6*f3(p*5.5+7.,s+21u,6))+exp(-pow(B/.11,2.))*(f3(p*8.+1.,s+31u,5)*2.4-.25));vec3 c=(ds+hal)*vec3(1.,.90,.78)*mix(vec3(.82,.95,1.15),vec3(1.12,.95,.76),bul);
  if(uTy>1.5){c=vec3(1.,.86,.68)*(.12+.9*exp(-(1.-cc)*3.));du=0.;}else if(uTy>.5){c*=.5;c+=vec3(.7,.8,1.)*max(0.,f3(p*3.,s+3u,5))*.4;du*=.4;}c*=exp(-du*vec3(1.,1.35,1.8));o=vec4(max(c,0.),1.);}`;
/* ---------- 구름 ----------
   층마다 (바닥, 꼭대기, 덮인 정도, 1 m마다 흩어지는 정도)를 두고, 입체 잡음으로 만든 구름 속을 빛줄기를 따라 걸으며 더함.
   햇빛이 구름 안에서 흩어지는 것은 Wrenninge 외(2013)의 겹 근사, 구름 둘레의 산란광은 대기 계산의 결과를 그대로 씀 */
const G_CLN=G_HEAD+`uniform float uSz,uZs;out vec4 o;
uint h3(ivec3 p,uint s){uint h=uint(p.x)*0x8da6b343u^uint(p.y)*0xd8163841u^uint(p.z)*0xcb1ab31fu^s*0x9e3779b9u;h^=h>>13;h*=0x5bd1e995u;h^=h>>15;h*=0x27d4eb2du;h^=h>>14;return h;}
vec3 g3(uint h){return vec3(h&1023u,(h>>10)&1023u,(h>>20)&1023u)/1023.;}
float wor(vec3 u,int p,uint s){vec3 x=u*float(p),i=floor(x),f=x-i;float d=9.;for(int c=-1;c<=1;c++)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){ivec3 k=((ivec3(i)+ivec3(a,b,c))%p+p)%p;vec3 q=vec3(a,b,c)+g3(h3(k,s))-f;d=min(d,dot(q,q));}return 1.-min(sqrt(d),1.);}
float per(vec3 u,int p,uint s){vec3 x=u*float(p),i=floor(x),f=x-i,w=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){ivec3 c=ivec3(k&1,(k>>1)&1,k>>2);vec3 g=g3(h3(((ivec3(i)+c)%p+p)%p,s))*2.-1.;vec3 t=mix(1.-w,w,vec3(c));r+=dot(g,f-vec3(c))*t.x*t.y*t.z;}return r;}
void main(){vec3 u=vec3(gl_FragCoord.xy,uZs+.5)/uSz;float w=wor(u,4,1u)*.625+wor(u,8,2u)*.25+wor(u,16,3u)*.125,p=0.,a=.5;for(int i=0;i<4;i++){p+=per(u,4<<i,uint(9+i))*a;a*=.5;}p=clamp(p*.95+.5,0.,1.);
  float pw=clamp(mix(p,1.,w*.62)*1.45-.42,0.,1.),hf=wor(u,8,5u)*.55+wor(u,16,6u)*.3+wor(u,24,7u)*.15;o=vec4(pw,hf,p,1.);}`;
/* 구름의 짙기. 땅에서 그림자를 셀 때도 같은 식을 씀. q = 카메라에서 잰 자리(행성 축, m) */
const G_CLD=`
#define NC 3
uniform highp sampler3D tN3;uniform sampler2D tClM;uniform vec4 uCy[NC];uniform vec4 uCo[NC];uniform vec4 uCt[3];uniform vec3 uPc;uniform float uNc,uCm2,uFl,uRgC; /* uCt = (타일 안의 자리, 1/타일 크기) · uPc = 카메라의 방향(행성 축) · uCm2 = 구름 지도 있음 */
vec2 llc(vec3 n){return vec2(atan(n.z,n.x)/6.2831853,.5-asin(clamp(n.y,-1.,1.))/3.14159265);}
/* 구름 지도: 지도의 칸(약 40 km)이 드러나지 않게 잡음으로 자리를 비틀고, 칸보다 작은 결을 더함 */
float clm(vec3 n){vec3 p=n*uRgC;vec2 w=textureLod(tN3,p/7.3e5,0.).rg-vec2(.42,.55),w2=textureLod(tN3,p.zxy/1.31e5+.3,0.).rg-vec2(.42,.55);float g=textureLod(tClM,llc(n)+w*vec2(.0075,.013)+w2*vec2(.0016,.0030),0.).r;return clamp(g+(w.x*.55+w2.x*.75+w2.y*.35)*min(g*1.7,1.)*(1.2-g),0.,1.);}
/* 넓게 본 덮인 정도 */
float cvr(vec3 q,vec3 n,int i,float ft){float m=textureLod(tN3,q*uCt[0].w+uCt[0].xyz+float(i)*.37,clamp(log2(ft*uCt[0].w*64.),0.,5.)).r,c=uCy[i].z;float s=.16+.25*smoothstep(.0,.35,ft*uCt[0].w);
  if(uCm2>.5){float g=clm(n);c=clamp(g*1.25+c-.5,0.,1.);return clamp(c+(m-.55)*.9*(1.-abs(c*2.-1.))*1.2,0.,1.);}
  return clamp(mix(smoothstep(1.-c-s,1.-c+s,m),c,.18),0.,1.);}
float cld(vec3 q,vec3 n,float h,int i,float ft,bool hi){vec4 y=uCy[i];float hf=(h-y.x)/(y.y-y.x);if(hf<=0.||hf>=1.)return 0.;
  /* 멀리서 한 점이 구름 덩어리보다 넓으면 덮인 정도만큼 고르게 옅은 층으로 */
  float far=uCm2>.5?smoothstep(700.,5200.,ft):0.,ds=0.;if(far>0.){ds=-log(1.-.965*clm(n))*1.25/(y.w*(y.y-y.x))*smoothstep(0.,.12,hf)*(1.-smoothstep(.35,1.,hf));if(far>=1.)return ds;}
  float c=cvr(q,n,i,ft);if(c<.03)return ds*far;
  float l1=clamp(log2(ft*uCt[1].w*64.),0.,6.);vec4 a=textureLod(tN3,q*uCt[1].w+uCt[1].xyz+float(i)*.21,l1);
  float tp=mix(uCo[i].w,1.,c*c),pr=smoothstep(0.,.10,hf)*(1.-smoothstep(tp*.55,tp,hf)),v=a.r*pr,w=.10+.13*l1/3.,th=1.-c*.97;float d=smoothstep(th-w*.35,th+w*1.3,v);
  if(hi&&d>0.&&d<1.){float l2=clamp(log2(ft*uCt[2].w*64.),0.,6.),e=textureLod(tN3,q*uCt[2].w+uCt[2].xyz,l2).g;e=mix(e,1.-e,smoothstep(0.,.35,hf)*.0);d=clamp((d-e*.42*(1.-d))/(1.-e*.42*(1.-d)),0.,1.);}
  return mix(d*pr,ds,far);}
`;
/* 구름 속을 걷는 셰이더 (작은 화면에 그린 뒤 넓힘) */
const G_CLOUD=G_HEAD+G_ATM+G_CLD+`in vec2 vN;uniform sampler2D tZ;uniform mat3 uV,uPx;uniform vec2 uTan;uniform vec4 uCm;uniform vec3 uS,uE,uE2,uS2;uniform float uZk,uRg,uHasZ,uJ,uN,uPxA;uniform vec4 uCg[NC],uCq[NC];uniform vec3 uCe[NC];layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
float hgp(float c,float g){return .0795775*(1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-3),1.5);}
/* 높이 zb~zt인 껍질과 만나는 구간 */
bool shell(float h0,float mu,float zb,float zt,out float a,out float b){float r=uRg+h0,B=r*mu,c0=(h0-zb)*(r+uRg+zb),c1=(h0-zt)*(r+uRg+zt),d0=B*B-c0,d1=B*B-c1;if(d1<=0.)return false;float s1=sqrt(d1),s0=sqrt(max(d0,0.));
  if(h0<zb){a=-B+s0;b=-B+s1;return b>0.;}
  if(h0<=zt){a=0.;b=(mu<0.&&d0>0.)?-B-s0:-B+s1;return true;}
  a=-B-s1;b=(d0>0.)?-B-s0:-B+s1;return mu<0.&&a>0.;}
float hAtT(float h0,float mu,float t){float r=uRg+h0,q=t*(2.*r*mu+t);return (h0*(r+uRg)+q)/(sqrt(max(r*r+q,0.))+uRg);}
void main(){vec2 pn=vN;float zd=1.;if(uHasZ>.5){vec2 zs=vec2(textureSize(tZ,0));ivec2 c=clamp(ivec2(floor((vN*.5+.5)*zs-.25)),ivec2(0),ivec2(zs)-1);zd=texelFetch(tZ,c,0).r;pn=(vec2(c)+.5)/zs*2.-1.;} /* 깊이를 읽은 바로 그 점을 지나는 빛줄기로 셈 */
  vec3 V=normalize(uV*vec3(pn*uTan,-1.));float fw=1./length(vec3(pn*uTan,-1.)),far=1e12;if(zd<1.)far=(exp2(zd*2./uZk)-1.)/fw;
  o0=vec4(0.,0.,0.,1.);o1=vec4(20.,min(log2(far+1.),40.),0.,1.);vec3 Vp=uPx*V;float h0=uCm.x,mu=V.z;float A=1e12,B=0.;
  for(int i=0;i<NC;i++){if(float(i)>=uNc)break;float a,b;if(shell(h0,mu,uCy[i].x,uCy[i].y,a,b)){a=max(a,0.);if(b>a){A=min(A,a);B=max(B,b);}}}
  if(uHasZ>.5){float r=uRp+h0-uZ0,d=r*r*mu*mu-(h0-uZ0)*(r+uRp);if(mu<0.&&d>0.)B=min(B,-r*mu-sqrt(d));}
  float mx=uFl>.5?max(A,0.)+uRg*.10:max(A,0.)+uRg*.075;B=min(min(B,far),mx);if(A>=B)return;
  float cS=dot(V,uS),ph0=mix(hgp(cS,.78),hgp(cS,-.18),.28),ph1=mix(hgp(cS,.42),hgp(cS,-.1),.3),ph2=.0795775;vec3 L=vec3(0.);float T=1.,wt=0.,wd=0.;float len=B-A,near=(uCy[0].y-uCy[0].x)*.02,pw=clamp(log(len/near/uN*1.)/log(uN)+1.,1.,2.4);
  float tp=A;for(float i=0.;i<uN;i+=1.){float t1=A+len*pow((i+1.)/uN,pw),ds=t1-tp,t=tp+ds*uJ_;tp=t1;float h=hAtT(h0,mu,t);int k=-1;for(int j=0;j<NC;j++)if(float(j)<uNc&&h>uCy[j].x&&h<uCy[j].y)k=j;if(k<0)continue;
    vec3 q=Vp*t,n=normalize(uPc*(uRg+h0)+q);float ft=max(ds*.35,t*uPxA),d=cld(q,n,h,k,ft,true);if(d<=.002)continue;
    float sg=d*uCy[k].w,mS=clamp(dot(normalize(V*t+vec3(0.,0.,uRg+h0)),uS),-1.,1.),hf=(h-uCy[k].x)/(uCy[k].y-uCy[k].x);vec3 Ld=vec3(0.),J=Ms(h,mS);
    /* 해 쪽으로 가려진 두께 */
    float ta=0.,th=(uCy[k].y-uCy[k].x)*.07,x=0.;for(int j=0;j<5;j++){float s=th*(j==0?1.:exp2(float(j))*.75);x+=s*.5;vec3 w=V*(t)+uS*x;float hh=hAtT(h,mS,x);if(hh>uCy[k].y)break;vec3 qq=uPx*w;ta+=cld(qq,normalize(uPc*(uRg+h0)+qq),hh,k,max(s*.5,ft),j<2)*uCy[k].w*s;x+=s*.5;}
    vec3 ts=uE*Tr(h,mS);float pd=1.-.75*exp(-ta*2.2-.15);Ld=ts*(ph0*exp(-ta)*mix(1.,pd,.7)+ph1*.55*exp(-ta*.42)+ph2*.55*exp(-ta*.13))*3.1;
    if(uE2.r>0.)Ld+=uE2*.0795775*max(uS2.z+.1,0.)*.8;
    vec3 al=uCo[k].rgb,amb=uE*J*mix(.55,1.05,sqrt(hf));if(uCg[k].w>.5)al*=pow(textureLod(tClM,llc(n),0.).rgb,vec3(.78))*.94;vec3 S=al*(Ld+amb)+uCe[k]*pow(vec3(max(1.-uCq[k].w*hf,.2)),uCq[k].xyz);
    float ab=exp(-sg*ds);L+=S*(T*(1.-ab));wt+=T*(1.-ab);wd+=T*(1.-ab)*t;T*=ab;if(T<.012){T=0.;break;}}
  if(wt<=0.)return;float tm=wd/wt;vec3 a,b,c;march(h0,mu,0.,tm,uS,vec3(0,0,1),V,8,1.3,a,b,c);if(uAt.w<.5){a=b=vec3(0.);c=vec3(1.);}
  o0=vec4(L*c+uE*(a+b*pM(cS))*(1.-T),T);o1=vec4(log2(tm+1.),min(log2(far+1.),40.),0.,1.);}`.replace('uJ_','fract(uJ+52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))');
/* 앞 장면과 섞어 거친 점을 없앰 */
const G_CLT=G_HEAD+`uniform sampler2D tA,tB,tP;uniform mat3 uV,uPx,uV0,uPx0;uniform vec3 uMv;uniform vec2 uTan,uTan0,uPs;uniform float uK;layout(location=0) out vec4 o0;in vec2 vN;
void main(){vec2 u=vN*.5+.5;vec4 c=textureLod(tA,u,0.);o0=c;if(uK>=1.)return;float t=exp2(textureLod(tB,u,0.).r)-1.;vec3 V=uPx*normalize(uV*vec3(vN*uTan,-1.));vec3 q=(V*t+uMv)*uPx0*uV0;if(q.z>=0.)return;vec2 p=q.xy/-q.z/uTan0*.5+.5;if(min(p.x,p.y)<0.||max(p.x,p.y)>1.)return;
  vec4 lo=c,hi=c;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec4 s=textureLod(tA,u+vec2(i,j)*uPs,0.);lo=min(lo,s);hi=max(hi,s);}vec4 h=textureLod(tP,p,0.);vec4 m=(hi-lo)*.25;o0=mix(clamp(h,lo-m,hi+m),c,uK);}`;
/* 넓히면서 덧칠: 산 가장자리에서는 깊이가 비슷한 점만 씀 */
const G_CLC=G_HEAD+`uniform sampler2D tA,tB,tZ;uniform vec2 uTan,uPs;uniform float uZk,uHasZ;in vec2 vN;out vec4 o;
void main(){vec2 u=vN*.5+.5;float fw=1./length(vec3(vN*uTan,-1.)),far=40.;if(uHasZ>.5){float z=textureLod(tZ,u,0.).r;if(z<1.)far=log2((exp2(z*2./uZk)-1.)/fw+1.);}
  vec2 sz=vec2(textureSize(tA,0)),p=u*sz-.5,i=floor(p),f=p-i;vec4 s=vec4(0.);float w=0.;for(int k=0;k<4;k++){vec2 d=vec2(k&1,k>>1);ivec2 c=ivec2(clamp(i+d,vec2(0.),sz-1.));float b=(d.x>.5?f.x:1.-f.x)*(d.y>.5?f.y:1.-f.y),e=abs(texelFetch(tB,c,0).g-far);b=(b+1e-3)/(1e-2+e*e);s+=texelFetch(tA,c,0)*b;w+=b;}s/=w;o=vec4(s.rgb,s.a);}`;
/* ---------- 땅 그리기 ---------- */
const G_LANDV=G_HEAD+G_LV+G_ATM+`layout(location=0) in vec2 aG;uniform mat3 uV;uniform vec2 uTan;uniform vec3 uSL;uniform vec4 uMs2;uniform float uDl,uHc,uZk,uSea,uTime,uWav,uRg;uniform vec3 uEX,uEY,uS,uE;uniform vec2 uWk;
out vec3 vP,vU,vI,vT,vL,vA;out vec2 vQ;out float vH,vD;
void main(){float az=uMs2.x+aG.x*uMs2.y,d=uMs2.z*(exp(aG.y*uDl)-1.),th=d/uRg,sn=sin(th),s2=sin(th*.5);vec2 dr=vec2(cos(az),sin(az));vec3 U=vec3(dr*sn,cos(th)),D=vec3(dr*sn*uRg,-2.*uRg*s2*s2);vec2 q=vec2(dot(D,uEX),dot(D,uEY));
  float h=hAt(q,d);vH=h;if(uSea>.5&&h<0.){h=0.;if(d<900.){float a=1.-d/900.;h=uWav*a*(sin(dot(q,vec2(.8,.6))*uWk.x-uTime*uWk.y)+.6*sin(dot(q,vec2(-.35,.94))*uWk.x*1.7-uTime*uWk.y*1.304));}}
  vec3 P=D+U*h-vec3(0,0,uHc);vP=P;vU=U;vQ=q;float w=dot(P,-uV[2]);vec3 v=P*uV;vD=length(P);
  gl_Position=vec4(v.x/uTan.x,v.y/uTan.y,(log2(max(1e-6,1.+w))*uZk-1.)*w,w);
  float m=dot(U,uS);vL=uE*Tr(min(h,uAt.x+uZ0),dot(U,uSL));vA=uAt.w>.5?uE*texture(tAm,vec2((sign(m)*sqrt(abs(m))+.775)/1.775,.5)).rgb:vec3(0.);
  if(uAt.w>.5&&vD>.01){vec3 V=P/vD;float h0=uHc-uZ0,r0=uRp+h0,t0=0.;if(h0>uAt.x){float rt=uRp+uAt.x,b2=r0*r0*(1.-V.z*V.z),dt=rt*rt-b2;t0=dt>0.?max(0.,-r0*V.z-sqrt(dt)):vD;}
    vec3 A,B,T;march(uHc,V.z,min(t0,vD),vD,uS,vec3(0,0,1),V,9,1.35,A,B,T);vI=uE*(A+B*pM(dot(V,uS)));vT=T;}else{vI=vec3(0.);vT=vec3(1.);}}`;
const G_DET=`uniform sampler2DArray tD;uniform vec4 uTl[5];uniform vec4 uTk; /* 잔무늬: 크기가 다른 세 겹 · uTk = (평지 무늬, 바위 무늬, 세기, 바위 세기) */
vec4 det(vec2 q,vec2 gx,vec2 gy,float lay){vec4 a=textureGrad(tD,vec3(q*uTl[0].z+uTl[0].xy,lay),gx*uTl[0].z,gy*uTl[0].z),b=textureGrad(tD,vec3(vec2(q.y,-q.x)*uTl[1].z+uTl[1].xy,lay),vec2(gx.y,-gx.x)*uTl[1].z,vec2(gy.y,-gy.x)*uTl[1].z);a.xy=a.xy*2.-1.;b.xy=b.xy*2.-1.;b.xy=vec2(-b.y,b.x);return vec4(a.xy*.65+b.xy*.75,a.z*.5+b.z*.5,a.w*b.w*2.);}
/* 발밑 십여 m 안에서만 더하는 고운 겹 (한 장이 0.53 m). 결의 높이만큼 보는 방향으로 당겨 읽어 울퉁불퉁한 깊이가 느껴지게 함 */
vec4 fin(vec2 q,vec2 gx,vec2 gy,float lay,vec2 vh){float k=uTl[2].z;vec2 u=q*k+uTl[2].xy;if(uTl[2].w<.5)u+=vh*(textureGrad(tD,vec3(u,lay),gx*k,gy*k).z-.5)*.125;vec4 a=textureGrad(tD,vec3(u,lay),gx*k,gy*k);a.xy=a.xy*2.-1.;return a;}
`;
const G_LANDF=G_HEAD+G_LV+G_ATM+G_SKYFN+G_DET+G_CLD+G_FOR+`uniform sampler2DArray tN,tC,tSh;uniform vec3 uEX,uEY,uE,uGl;uniform vec4 uSe;uniform float uHc,uSea,uLS,uSpec,uTime,uRho,uAmb0,uEmK,uKindF,uWav,uShOn,uClS,uPxA,uRg;uniform mat3 uPx;uniform vec2 uWk;uniform vec3 uWc,uEU,uE2,uS2,uCn;uniform sampler2D tTs;uniform float uTsk;
in vec3 vP,vU,vI,vT,vL,vA;in vec2 vQ;in float vH,vD;out vec4 o;
vec4 sA(sampler2DArray t,int i,vec2 gx,vec2 gy){float k=uLv[i].z/uTN;return textureGrad(t,vec3((vQ*uLv[i].z+uLv[i].xy)/uTN,uLw[i].x),gx*k,gy*k);}
const mat2 RL=mat2(.8387,-.5446,.5446,.8387);
/* 하늘에서 크게 보이는 별(반지름 r)이 비추는 세기: 별의 일부만 비탈 너머로 떠 있어도 부드럽게 이어짐 */
float sLd(float m,float r){return m>=r?m:m<=-r?0.:(m+r)*(m+r)*.25/r;}
vec2 un(vec2 e){e=e*2.-1.;return e/max(1.-abs(e),.02);}
vec2 wv(vec2 q,vec2 d,float k,float w,float a,float ph){float p=dot(q,d)*k-uTime*w+ph;return d*k*a*cos(p);}
void main(){vec3 U=normalize(vU),V=normalize(vP);vec2 gx=dFdx(vQ),gy=dFdy(vQ);float w;int i=pick(vQ,length(vQ),w);vec4 n4=sA(tN,i,gx,gy),c4=sA(tC,i,gx,gy);float sh=uShOn>.5?sA(tSh,i,gx,gy).r:1.,sc=8./uLv[i].z;vec2 g=un(n4.xy);float hs=(n4.z*2.-1.)*sc;
  if(w>0.&&i<NL-1&&uLw[i+1].z>.5){vec4 a=sA(tN,i+1,gx,gy);c4=mix(c4,sA(tC,i+1,gx,gy),w);g=mix(g,un(a.xy),w);if(uShOn>.5)sh=mix(sh,sA(tSh,i+1,gx,gy).r,w);if(abs(n4.z-.5)>.48)hs=(a.z*2.-1.)*sc*2.;}
  if(abs(hs)>sc*.95)hs=vH;vec3 al=c4.rgb*c4.rgb;float rk=c4.a,spm=1.,m=dot(U,uS),glw=0.;bool sea=uSea>.5&&hs<0.;
  vec3 E=vL,N;float ho=1.,cs=1.;
  if(uClS>.5&&m>.02){ /* 구름 그림자: 해 쪽으로 구름 층의 가운데까지 가 봄 */vec4 y=uCy[0];float zc=mix(y.x,y.y,.28),tc=(zc-max(vH,0.))/max(m,.10);if(tc>0.){vec3 q=uPx*(vP+uS*tc);float d=cld(q,normalize(uPc*(uRg+uHc)+q),zc,0,max(vD*uPxA*2.,60.),false);cs=mix(1.,.16,1.-exp(-d*y.w*(y.y-y.x)*.35));E*=cs;}}
  if(sea){ /* 물: 물결의 빠르기 = √(gλ/2π) */
    float dp=-min(hs,vH*.0+hs),fa=1./(1.+vD*.004);vec2 s=vec2(0.);float k=uWk.x,wq=uWk.y,a=uWav;for(int j=0;j<9;j++){float an=float(j)*2.399+.4*sin(float(j)*3.1);float ft=clamp(1.-length(gx+gy)*k*.35,0.,1.);if(ft<=0.)break;s+=wv(vQ,vec2(cos(an*.5+.3),sin(an*.5+.3)),k,wq,a,float(j)*1.7)*ft;k*=1.52;wq*=1.2329;a*=.62;}
    g=s*.8;N=normalize(U-((uEX*g.x+uEY*g.y)-U*dot(uEX*g.x+uEY*g.y,U)));if(dot(N,-V)<.02)N=normalize(N-V*(.02-dot(N,-V)));vec3 R=reflect(V,N);R.z=abs(R.z)+.002;R=normalize(R);float ct=max(dot(N,-V),0.),fr=.02+.98*pow(1.-ct,5.);fr*=1./(1.+.6*clamp(length(gx+gy)*uWk.x*.05,0.,3.));
    vec3 dw=uWc*(E*max(m,0.)*sh+vA)*.3183,bt=al*(E*max(m,0.)*sh+vA)*.3183*exp(-max(-hs,0.)*vec3(.45,.09,.06)*2.2);float shl=exp(-max(-hs,0.)*.18);vec3 bd=dw*(1.-shl)+bt*shl;
    vec3 sk=uAt.w>.5?skyL(R,uE):vec3(0.);float ru=.012+.05*clamp(vD*.0004,0.,1.)+uRho*uRho,nh=max(dot(normalize(uS-V),N),0.),D=ru/(3.14159*pow(nh*nh*(ru-1.)+1.,2.));vec3 L=mix(bd,sk,fr)+E*sh*D*fr*.25*smoothstep(-.02,.05,m)*.9;float fm=(1.-smoothstep(0.,.5+uWav*1.5,-hs))*.5*(.6+.4*sin(vQ.x*3.+vQ.y*2.1+uTime))*exp(-vD*.0012);L=mix(L,(E*max(m,0.)*sh+vA)*.3183*.75,clamp(fm,0.,1.));o=vec4(L*vT+vI,1.);return;}
  if(uTsk>0.){vec2 u=vP.xy*uTsk+.5;if(min(u.x,u.y)>0.&&max(u.x,u.y)<1.)sh*=1.-textureLod(tTs,u,0.).r*.92*(1.-smoothstep(.40,.5,length(u-.5)));} /* 나무 그림자 */
  {float ly=uTk.x;if(ly>3.5&&ly<4.5)ly=min(al.r,al.b)>.42?3.:n4.w>.30?(vD<90.&&forF(texelFetch(tH,ivec3(ivec2(vQ*uLv[i].z+uLv[i].xy),int(uLw[i].x)),0).a,n4.w)>.30?6.:4.):0.; /* 풀이 있는 곳, 낙엽 깔린 숲, 맨흙, 눈 */float rq=rk*(uKindF==6.?0.:1.);vec4 d0=vec4(0.,0.,.5,.5),d1=d0; /* 섞일 일이 없는 무늬는 읽지 않음 */if(rq<.95||ly==uTk.y)d0=det(vQ,gx,gy,ly);if(ly==uTk.y)d1=d0;else if(rq>.03)d1=det(vQ,gx,gy,uTk.y);float bw=rq<=.03?0.:rq>=.95?1.:clamp((rq-.5)*3.+(d1.z-d0.z)*1.6+.5,0.,1.);vec2 dg=mix(d0.xy*uTk.z,d1.xy*uTk.w,bw);g+=dg;if(ly>5.5)al*=mix(vec3(.80,1.,.95),vec3(1.75,1.12,.62),smoothstep(.22,.62,d0.w)*(1.-bw))*1.5;float av=mix(d0.w,d1.w,bw),hz=mix(d0.z,d1.z,bw);al*=mix(1.,av*2.,.85);ho=mix(1.,smoothstep(.05,.5,hz),.45);
    float mv=textureGrad(tD,vec3(vQ*uTl[3].z+uTl[3].xy,2.),gx*uTl[3].z,gy*uTl[3].z).w;al*=.80+.40*mv; /* 30 m쯤의 얼룩: 무늬가 되풀이되는 티를 없앰 */
    float nf=1.-smoothstep(6.,17.,vD);if(nf>0.&&uTk.w>0.){vec2 vh=vec2(dot(V,uEX),dot(V,uEY))/min(-dot(V,U),-.30);vec4 f=vec4(0.);if(bw<.98)f+=(bw>.02?1.-bw:1.)*fin(vQ,gx,gy,ly,vh);if(bw>.02)f+=(bw<.98?bw:1.)*fin(vQ,gx,gy,uTk.y,vh);float gs=ly>5.5?.6:ly>3.5?.55:1.;g+=f.xy*mix(uTk.z,uTk.w,bw)*.95*nf*gs;al*=mix(1.,f.w*2.,.75*nf*gs);ho*=mix(1.,smoothstep(.12,.60,f.z),.55*nf*gs);}}
  vec3 gv=uEX*g.x+uEY*g.y;N=normalize(U-(gv-U*dot(gv,U)));float nl=sLd(dot(N,uSe.xyz),uSe.w),nv=max(dot(N,-V),.03);
  float df=max(nl,0.);if(uLS>0.){float cp=dot(uS,V),pa=(1.+.55*exp(-acos(clamp(-cp,-1.,1.))*5.))*(.72+.28*cp*cp);df=mix(df,df>0.?2.*nl/(nl+nv)*pa*.62*smoothstep(0.,.06,nl):0.,uLS);}
  
  vec3 il=E*df*sh*.3183,am=vA*(.55+.45*dot(N,U))*ho*.3183+uE*uAmb0*(max(m,0.)*.8+.0)*(.5+.5*dot(N,U))*.3183;
  if(uE2.r>0.)il+=uE2*max(dot(N,uS2),0.)*.3183;am+=vec3(.8,.9,1.1)*uGl.x*(.6+.4*dot(N,U));
  vec3 L=al*(il+am);if(uSpec>0.){vec3 H=normalize(uS-V);float nh=max(dot(N,H),0.),ru=.09,D=ru/(3.14159*pow(nh*nh*(ru-1.)+1.,2.)),f=.03+.97*pow(1.-max(dot(H,-V),0.),5.);L+=E*sh*max(nl,0.)*D*f*.25/max(nl+nv,.1)*uSpec*2.;if(uAt.w>.5){vec3 R=reflect(V,N);R.z=abs(R.z);L+=skyL(R,uE)*(.03+.5*pow(1.-nv,5.))*uSpec*.5*ho;}}
  if(uKindF==6.){float q=clamp(rk*1.1,0.,1.),fp=max(length(gx),length(gy)),kn=1.-smoothstep(.025,.16,fp),z=(textureGrad(tD,vec3(RL*vQ*uTl[4].z+uTl[4].xy,5.),RL*gx*uTl[4].z,RL*gy*uTl[4].z).z-.5)*mix(1.-smoothstep(.2,1.1,fp),.5,kn)+.5;if(kn>0.)z+=(det(vQ,gx,gy,5.).z-.5)*kn; /* 멀리서는 작은 무늬가 점으로 보이기 전에 돌려 놓은 61 m 무늬로 넘어감 */q=clamp(max(q*(.55+.9*smoothstep(.62,.40,z)),smoothstep(.47,.33,z)*.62),0.,1.);L+=uEU*pow(q,3.);}
  o=vec4(L*vT+vI,1.);}`;
/* ---------- 별의 표면 (광구) ----------
   쌀알 무늬: 크기 ≈ 10 × 압력 눈금 높이 (Freytag 외 1997), 밝기 = 그 온도의 흑체. 가장자리가 어두운 것(주연 감광)과 흑점의 온도도 온도 → 밝기로 셈.
   중성자별과 블랙홀: 휘어지는 빛의 길을 CPU에서 먼저 풀어 표(tGe)로 넘김 */
const G_SUN=G_HEAD+G_NOISE+`in vec2 vN;uniform mat3 uV,uPx;uniform vec2 uTan;uniform vec3 uPc;uniform float uH,uRg,uTg,uLg,uGrn,uPxA,uCps,uCo,uTm,uSg,uHk,uGlw;uniform ivec3 uI0,uI1;uniform vec3 uF0,uF1,uB0,uKx,uLd,uMg;uniform vec4 uSp[8],uPr[4];uniform sampler2D tGe,tMw;uniform float uNsp,uMwK,uDsk,uRsk,uQk;uniform vec3 uDn,uDx;out vec4 o;
float fbm(ivec3 I,vec3 x,uint s,int n){float a=0.,w=.5;for(int i=0;i<n;i++){a+=nd(I,x,s+uint(i)).x*w;x=x*2.+7.3;I*=2;w*=.5;}return a;}
/* 대류 세포: 가운데가 밝고 틈이 어두움. 세포는 태어나 움직이다 사라짐 */
vec3 cells(ivec3 I,vec3 x,float tm,uint s){vec3 b=floor(x),f=x-b;float d1=9.,d2=9.,id=0.;for(int c=-1;c<=1;c++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 k=vec3(i,j,c);uint h=hs(I+ivec3(b+k),s);vec3 r=vec3(h&1023u,(h>>10)&1023u,(h>>20)&1023u)/1023.;vec3 p=k+.5+.40*sin(tm*(.6+.8*r.yzx)+r*6.2831853)-f;float d=dot(p,p);if(d<d1){d2=d1;d1=d;id=r.x;}else if(d<d2)d2=d;}return vec3(sqrt(d1),sqrt(d2),id);}
/* 배경의 별 (휘어진 하늘에서 씀) */
vec3 stf(vec3 d){vec3 c=vec3(0.);for(int L=0;L<2;L++){float N=L==0?15.:44.;vec3 a=abs(d);float m=max(a.x,max(a.y,a.z));int ax=a.x==m?0:a.y==m?1:2;vec2 u=ax==0?d.yz/d.x:ax==1?d.xz/d.y:d.xy/d.z;float sg=ax==0?d.x:ax==1?d.y:d.z;vec2 g=(u*.5+.5)*N,i=floor(g);uint h=hs(ivec3(i,ax*2+(sg>0.?1:0)),uint(71+L));float r=float(h&1023u)/1023.;if(r>.33)continue;vec2 p=vec2((h>>10)&1023u,(h>>20)&1023u)/1023.*.7+.15,q=(g-i-p)/N*2.;float e=dot(q,q)/(uPxA*uPxA*2.6),mg=pow(r/.33,-1.15);float t=fract(r*91.7);vec3 cl=mix(vec3(1.25,.92,.66),vec3(.78,.90,1.28),t);c+=cl*min(mg,70.)*(L==0?.030:.006)*exp(-e);}return c;}
vec3 bgd(vec3 d){return textureLod(tMw,vec2(atan(d.z,d.x)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265),0.).rgb*uMwK+stf(d)*uMwK*60.;}
/* 온도 비 → 밝기 */
vec3 tb(float q){return uB0*pow(vec3(max(q,.05)),uKx);}
vec3 wrp(vec3 x){vec3 a=x*3.1;ivec3 j=uI0*3;return x+vec3(nd(uI0,x,91u).x,nd(uI0+7,x,92u).x,nd(uI0-5,x,93u).x)*.36+vec3(nd(j,a,94u).x,nd(j+3,a,95u).x,nd(j-9,a,96u).x)*.11;}
vec3 surf(vec3 q,vec3 n,float ft,float mu,vec3 Vp){float T=1.,k=1.-smoothstep(.22,.75,ft/uLg);
  /* 쌀알의 높낮이(크기의 약 7%)만큼 시선을 옮겨 솟은 모습을 냄 */
  if(uGrn>0.&&k>.3){vec3 vt=(Vp+n*mu)/max(mu,.16);for(int i=0;i<2;i++){vec3 c=cells(uI0,wrp(uF0+q/uLg),uTg,5u);float h=smoothstep(0.,.30,c.y-c.x)*(1.-.35*c.x);q+=vt*uLg*.075*(i==0?(1.-h):(.5-h)*.4)*k;}}
  vec3 x=uF0+q/uLg;
  if(uGrn>0.&&k>0.){float k2=1.-smoothstep(.02,.10,ft/uLg);vec3 c=cells(uI0,wrp(x),uTg,5u);float e=c.y-c.x,ln=smoothstep(.015,.26,e),up=1.-c.x*c.x*.9;float f=k2>0.?fbm(uI0*4,x*4.,31u,4)*k2:0.;
    float g=mix(-1.45,-.25+1.35*up+.8*(c.z-.5),ln)+f*(2.3-.7*ln);g+=.55*k2*(smoothstep(.10,.0,abs(e-.06+f*.10))-.35)*.45;T+=uGrn*g*k*mix(.45,1.,mu);}
  /* 더 큰 무늬 (초대형 쌀알) */
  T+=uGrn*.32*nd(uI1,uF1+q/(uLg*24.),17u).x*1.5;float um=0.,fc=0.;
  for(int i=0;i<8;i++){if(float(i)>=uNsp)break;vec3 d=q-uSp[i].xyz;float r=length(d)/uSp[i].w;if(r>2.6)continue;vec3 z=d/uSp[i].w;float w=nd(ivec3(i*7),z*2.3,55u).x*.30+nd(ivec3(i*7),z*6.,56u).x*.13;float a=r+w;
    /* 반그늘: 바깥으로 뻗은 가는 줄기 */
    vec3 t1=normalize(cross(n,vec3(.31,.9,.2))),t2=cross(n,t1);float an=atan(dot(d,t2),dot(d,t1)),fl=nd(ivec3(i*13),vec3(cos(an),sin(an),0.)*26.+vec3(0,0,r*2.2),57u).x*.6+nd(ivec3(i*13),vec3(cos(an),sin(an),0.)*61.+vec3(0,0,r*4.),58u).x*.4;
    float pn=1.-smoothstep(.93,1.03,a+fl*.10),ub=1.-smoothstep(.40,.47,a+fl*.10);float Tp=.905+fl*.085,Tu=.66+.05*nd(ivec3(3),z*9.,59u).x;T=mix(T,Tp,pn);T=mix(T,Tu,ub);um=max(um,pn);fc=max(fc,smoothstep(2.4,1.1,a)*(1.-pn));}
  T+=.035*fc*(1.-mu)*uGrn*8.*smoothstep(-.1,.35,nd(uI0,x*.6,77u).x);
  vec3 ld=1.-uLd*(1.-mu);return tb(T)*ld;}
void main(){vec3 V=normalize(uV*vec3(vN*uTan,-1.));float r=uRg+uH,mu=V.z;vec3 Vp=uPx*V,c=vec3(0.);
  if(uCps>0.){ /* 휘는 빛: 표 = (도착 각도 φ, 부딪힘 여부, 나가는 각의 코사인, 밝기 비) */
    float al=acos(clamp(mu,-1.,1.))/3.14159265;vec4 g=textureLod(tGe,vec2(al*(1.-1./512.)+.5/512.,.25),0.);vec3 th=normalize(Vp-uPc*mu+1e-9);vec3 d=uPc*cos(g.x)+th*sin(g.x);
    if(g.y>.5&&uQk>.5){ /* 벌거벗은 쿼크별: 빛을 거의 내지 않고 되비춤 */vec4 g2=textureLod(tGe,vec2(al*(1.-1./512.)+.5/512.,.75),0.);vec3 d2=uPc*cos(g2.x)+th*sin(g2.x);float m=nd(ivec3(0),d*2.2,3u).x;c=bgd(d2)*g2.w*(.80+.16*pow(1.-g.z,3.))*vec3(.94,.97,1.)+uB0*(.0045+.010*pow(1.-g.z,2.)+.004*max(m,0.))*g.w*vec3(.72,.80,1.25);}
    else if(g.y>.5&&uCps<1.5){vec3 q=d*uRg;float b=abs(dot(d,uMg)),T=pow(.30+.70*b*b*b,.25);float ft=max(uH,1.)*uPxA*2.5/max(g.z,.05);float m=nd(ivec3(0),q/2600.,3u).x*.16+nd(ivec3(0),q/300.,4u).x*.09*(1.-smoothstep(60.,220.,ft))+nd(ivec3(0),q/34.,5u).x*.06*(1.-smoothstep(7.,24.,ft))+nd(ivec3(0),q/4.,6u).x*.04*(1.-smoothstep(1.,3.,ft));
      vec3 e=cells(ivec3(0),q/900.+m*2.,1.,8u);float cr=1.-smoothstep(0.,.012+ft/900.,e.y-e.x);T*=1.+m-.075*cr*(.4+e.z);c=tb(T)*(1.-uLd*(1.-g.z))*g.w;}
    else if(g.y<.5)c=bgd(d)*g.w;
    if(uDsk>0.){ /* 강착 원반: 휘어진 길이 원반 면을 지나는 자리의 반지름을 표에서 읽음 */
      vec3 nr=cross(uPc,th);float a=dot(uPc,uDn),b=dot(th,uDn);float ph=atan(-a,b);if(ph<0.)ph+=3.14159265;vec3 acc=vec3(0.);float tr=1.;for(int k=0;k<3;k++){float f=ph+3.14159265*float(k);if(f>9.4)break;float R=1./max(textureLod(tGe,vec2(al*(1.-1./512.)+.5/512.,.5+.5*(f/9.42477796)),0.).r,1e-6);if(R<3.||R>uRsk||R>1e5)continue;vec3 p=uPc*cos(f)+th*sin(f);
        float v=sqrt(.5/(R-1.)),gm=1./sqrt(1.-v*v);vec3 u=normalize(cross(uDn,p));vec3 kd=normalize(th*cos(f)-uPc*sin(f));float D=sqrt(1.-1./R)/(gm*(1.+v*dot(u,kd)*.92));float an=atan(dot(p,uDx),dot(p,cross(uDn,uDx)));float tw=an+uTm*.12*pow(R,-1.5)*18.;float n=fbm(ivec3(0),vec3(cos(tw)*1.4,sin(tw)*1.4,log(R)*5.),21u,4)+.6*fbm(ivec3(0),vec3(cos(tw)*3.,sin(tw)*3.,log(R)*22.),27u,3);
        float I=pow(R,-3.)*(1.-sqrt(3./R)*.98)*130.*(1.+n*1.1)*smoothstep(uRsk,uRsk*.55,R);float al2=clamp(.92*smoothstep(3.,3.3,R)*smoothstep(uRsk,uRsk*.6,R)*(.75+n*.7),0.,1.);vec3 cc=mix(vec3(1.,.52,.22),vec3(.85,.93,1.15),clamp(D*1.05-.35+3./R*.5-.3,0.,1.));acc+=tr*cc*max(I,0.)*pow(max(D,0.),4.)*uDsk;tr*=1.-al2;}c=c*tr+acc;}
    o=vec4(c,1.);return;}
  float B=r*mu,c0=uH*(r+uRg),D=B*B-c0;bool hit=mu<0.&&D>0.;float t=1e20;
  if(hit){t=c0/(-B+sqrt(D));vec3 q=Vp*t,n=normalize(uPc*r+q);float m=clamp(-dot(V,normalize(vec3(0,0,r)+V*t)),0.,1.);c=surf(q,n,t*uPxA/max(sqrt(m),.05),m,Vp);}
  else{float zm=mu<0.?(uH*(r+uRg)-B*B)/(r*sqrt(1.-mu*mu)+uRg):uH,x=1.+max(zm,0.)/uRg;c=bgd(Vp);
    /* 코로나 (Baumbach의 밝기 식), 자기장을 따라 뻗은 줄기 */
    float pa=nd(ivec3(0),normalize(Vp-uPc*mu+1e-6)*4.5+uPc*2.,41u).x+.5*nd(ivec3(0),normalize(Vp-uPc*mu+1e-6)*11.+uPc*2.,42u).x;float cb=(.0532*pow(x,-2.5)+1.425*pow(x,-7.)+2.565*pow(x,-17.))*(mu<0.?1.:.35+.65*exp(-mu*2.));c+=uB0*uCo*cb*(1.+pa*.9)*vec3(1.,.98,.94);
    /* 채층의 붉은 테두리와 스피큘 */
    if(uSg>0.){float fm=mu<0.?.5+.5*smoothstep(0.,.03,-mu):.5/(1.+mu*40.);vec3 hp=Vp*max(-B,uSg*.5)+uPc*r;vec3 y=hp/uSg*.35;float sp=nd(ivec3(0),y*1.0+vec3(0,uTm*.02,0),44u).x*.5+nd(ivec3(0),y*2.7,45u).x*.5;float hh=uSg*(.75+sp*1.6);c+=uHk*fm*vec3(1.,.20,.24)*(exp(-max(zm,0.)/max(hh*.35,1.))*.55*smoothstep(hh*2.4,0.,zm));}}
  /* 홍염: 표면에서 솟은 고리 */
  if(uHk>0.)for(int i=0;i<4;i++){vec3 C=uPr[i].xyz;float hh=uPr[i].w;if(hh<=0.)continue;vec3 lc=C*uPx;vec2 dh=normalize(lc.xy);float dn=dot(V.xy,dh);if(dn<=0.)continue;float tt=dot(lc.xy,dh)/dn;if(tt>t||tt<=0.)continue;vec3 p=V*tt;float x=dot(p.xy-lc.xy,vec2(-dh.y,dh.x))/hh,y=(length(p+vec3(0,0,r))-uRg)/hh;if(abs(x)>1.6||y>1.7||y<-.05)continue;
    vec3 z=vec3(x,y,float(i)*3.7);float w1=fbm(ivec3(0),z*2.3+vec3(0,-uTm*.01,0),61u,4),w2=fbm(ivec3(0),z*6.,66u,3);float R=length(vec2(x*1.25,y))+w1*.42,l=exp(-pow((R-.80)/(.075+.05*w2+.06*y),2.)),fl=exp(-pow((x+w1*.5)/.20,2.))*smoothstep(.95,.2,y)*.35;float a=(l*(.55+.9*max(w2+.45,0.))+fl*max(w2+.3,0.))*smoothstep(-.04,.06,y);c+=uHk*vec3(1.,.24,.20)*a*(hit?.35:1.);}
  c+=uGlw*uB0*0.;o=vec4(c,1.);}`;
/* ---------- 가상의 천체 (웜홀, 화이트홀, 우주 끈): 빛의 길 ----------
   G_XSKY : 은하 안에서 본 하늘. 그 은하의 늙은 별, 젊은 별, 팽대부, 먼지의 입체 분포를 시선을 따라 더하고 먼지로 어둡게 함 (한 번만 만듦)
   G_XF   : 휘어진 하늘에서 별을 점으로 그리는 함수. 별의 넓이가 아니라 밝기가 배율만큼 커지는 것까지 셈
   G_WM   : 엘리스 웜홀 r² = ρ² + ℓ². 빛이 도는 각은 타원 적분 F(φ,k)로 정확히 풀림 (Morris & Thorne 1988, Tsukamoto 외 2012) */
const G_XSKY=G_HEAD+G_NOISE+`uniform vec2 uSz;uniform mat3 uGa;uniform vec4 uGx,uGy,uGz;uniform int uSi;out vec4 o;
#define uSd uint(uSi)

/* uGa = 은하 좌표(x 중심 쪽, z 원반에 수직) · uGx = (중심까지의 거리, 원반에서 떨어진 높이, 젊은 별의 몫, 먼지) · uGy = (종류 0 원반 1 불규칙 2 타원, 팽대부의 몫, 팔의 수, 팔이 감긴 정도 1/tan) · 길이 단위 = 원반의 눈금 길이 */
float vn(vec3 x,uint s){vec3 i=floor(x),f=x-i,u=f*f*f*(f*(f*6.-15.)+10.);ivec3 c=ivec3(i);float r[8];for(int k=0;k<8;k++){ivec3 d=ivec3(k&1,(k>>1)&1,k>>2);r[k]=dot(hg(hs(c+d,s)),f-vec3(d));}
  return mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y),mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y),u.z);}
/* 화면의 칸보다 잔 무늬는 더하지 않음 (nm = 넣을 수 있는 겹의 수) */
float fb(vec3 p,uint s,float nm){float a=0.,w=.55;for(int i=0;i<8;i++){float k=clamp(nm-float(i),0.,1.);if(k<=0.)break;a+=vn(p,s+uint(i))*w*k;p=p*2.03+vec3(3.1,1.7,5.3);w*=.56;}return a;}
void main(){vec2 uv=gl_FragCoord.xy/uSz;float l=uv.x*6.2831853,b=(.5-uv.y)*3.14159265;vec3 q=vec3(cos(b)*cos(l),sin(b),cos(b)*sin(l)),d=uGa*q,O=vec3(-uGx.x,0.,uGx.y),c=vec3(0.),T=vec3(1.);float px=6.2831853/uSz.x,sd=0.,jt=float(hs(ivec3(gl_FragCoord.xy,7),uSd)&1023u)/1023.;
  if(uGy.x>1.5){ /* 타원은하: 먼지가 거의 없고 중심으로 갈수록 매끈하게 밝아짐 (Hernquist 1990) */float s=.004*(1.+jt);for(int i=0;i<56;i++){vec3 P=O+d*s;float m=length(P*vec3(1.,1.12,1.45))+.012,ds=.10*m+.03*s+.004;c+=mix(vec3(1.,.70,.42),vec3(1.,.80,.58),smoothstep(0.,1.2,m))*.17/(m*pow(m+.62,3.))*ds;if(s<.5)sd+=ds/(m*pow(m+.55,3.));s+=ds;if(s>9.)break;}
    o=vec4(c*uGz.x,min(.35+sd*.9,2.));return;}
  float sf=uGx.z,du=uGx.w,irr=uGy.x,bt=uGy.y,zy=mix(.034,.075,irr),s=.006*(.5+jt),Lb=bt/(1.-bt)*23.*.5;
  for(int i=0;i<72;i++){vec3 P=O+d*s;float R=length(P.xy),z=abs(P.z),rc=length(P);float ds=clamp(.30*(z+.028)/max(abs(d.z),.07),.012,.22*(rc+.10));ds=min(ds,.22*s+.008);if(R>7.5&&P.x>0.||z>.62&&P.z*d.z>0.||s>9.||T.g<.004)break;
    vec3 M=O+d*(s+ds*.5);R=length(M.xy);z=abs(M.z);float nm=clamp(log2(.5/(max(s*px,1e-5)*13.)),0.,7.);
    float ar=1.;if(irr<.5){float a=atan(M.y,M.x),lr=log(R+.03),w=vn(vec3(M.xy*1.3,3.),uSd+40u)*1.5+vn(vec3(M.xy*3.7,1.),uSd+41u)*.55;ar=.5+.5*cos(uGy.z*(a+lr*uGy.w)+w+uGz.y);ar=.13+2.1*pow(ar,2.6);ar=mix(ar,.7,smoothstep(.30,.10,R));}
    else ar=.25+3.2*pow(max(0.,.5+1.1*vn(vec3(M.xy*2.1,M.z*3.),uSd+44u)),3.);
    float od=exp(-R)*exp(-z/.105),yd=exp(-R*.9)*exp(-z/zy),bu=0.;{float m=length(M*vec3(1.,1.25,1.7)*mix(1.,.6,irr));bu=Lb*exp(-m/.13)+.0012/(m*m+.03);}
    vec3 e=vec3(1.,.80,.57)*od*(1.-.42*min(sf,1.))*(.75+.25*ar)+vec3(1.,.74,.47)*bu;float k=0.;
    if(yd>.0015){float n1=fb(M*8.+vec3(0.,0.,M.z*9.),uSd+3u,min(nm+1.,5.)),n2=fb(M*13.+vec3(n1*1.6),uSd+17u,nm),cl=max(0.,.55+1.9*n1);
      e+=vec3(.52,.72,1.28)*yd*ar*sf*cl*cl*3.6;float h2=smoothstep(.22,.50,n1+.34*n2)*ar;e+=vec3(1.,.22,.34)*yd*sf*h2*4.2; /* 젊은 별 무리와 붉은 이온화 가스 */
      k=du*uGz.z*yd*exp(-R*.0)*(.25+.75*ar)*exp(5.2*n2-.75);}
    vec3 a=exp(-k*ds*vec3(.72,1.,1.42));c+=T*e*ds;T*=a;if(s<.45)sd+=od*ds;s+=ds;}
  o=vec4(c*uGz.x,clamp(sd*2.2,0.,2.));}`;
const G_XF=G_NOISE+`
vec2 ll(vec3 d){return vec2(atan(d.z,d.x)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
/* p = 하늘의 방향, er·ea = 시선을 안팎·옆으로 움직일 때 p가 움직이는 방향, J1·J2 = p가 그쪽으로 1만큼 움직일 때 화면에서 움직이는 칸 수, mu = 밝기 배율, dif = 그 자리의 번진 별빛, sk = (바탕 밝기, 별 밝기, 푸른 별의 몫, 씨앗) */
vec3 stars(vec3 p,vec3 er,vec3 ea,vec2 J1,vec2 J2,float mu,float den,vec3 dif,vec4 sk){vec3 c=vec3(0.);float fp=1./max(min(length(J1),length(J2)),1e-3);mu=min(mu,30.);vec3 a=abs(p);float m=max(a.x,max(a.y,a.z));int ax=a.x==m?0:a.y==m?1:2;vec2 u=ax==0?p.yz/p.x:ax==1?p.xz/p.y:p.xy/p.z;float sg=sign(ax==0?p.x:ax==1?p.y:p.z);
  for(int L=0;L<5;L++){float N=L==0?9.:L==1?24.:L==2?58.:L==3?130.:290.,wt=1.-smoothstep(.12,.40,fp*N*.5);if(wt<=0.)break;vec2 g=(u*.5+.5)*N,i=floor(g);uint h=hs(ivec3(i,ax*2+(sg>0.?1:0)),uint(sk.w)*97u+uint(L)*13u+5u);float r=float(h&1023u)/1023.,pk=L==4?.62:min(.17+.34*den,.80);if(r>pk)continue;float jw=L>2?.94:.70;
    vec2 j=(i+vec2((h>>10)&1023u,(h>>20)&1023u)/1023.*jw+.5-.5*jw)/N*2.-1.;vec3 s=normalize(ax==0?vec3(1.,j):ax==1?vec3(j.x,1.,j.y):vec3(j,1.))*sg,D=s-p;float f=pow(r/pk+.003,-1.05)*(L==0?.40:L==1?.060:L==2?.0135:L==3?.0042:.0)*mu,z;if(L==4){f=pow(r/pk+.02,-.9)*.30*dot(dif,vec3(.3,.5,.2))*mu;if(f<1e-4)break;}z=clamp(.60+.30*pow(f,.32),.62,1.9);vec2 q=(J1*dot(D,er)+J2*dot(D,ea))/z;float e=dot(q,q);if(e>9.)continue;
    float t=fract(r*417.3+float(L)*.37);vec3 cl=mix(mix(vec3(1.35,.78,.44),vec3(1.12,.97,.82),smoothstep(0.,.45,t)),vec3(.70,.85,1.38),smoothstep(.55-.45*sk.z,1.1-.45*sk.z,t));if(L==4)cl=mix(cl,dif/max(dot(dif,vec3(.333)),1e-5),.5);c+=cl*f*wt/(z*z)*exp(-e);}
  return c*sk.y;}
/* 먼 은하 하나: q = 원반을 바로 위에서 본 좌표 */
vec3 gal(vec2 q,vec4 g){float r=length(q);if(r>1.5)return vec3(0.);float a=atan(q.y,q.x),ar=pow(.5+.5*cos(2.*a+log(r+.03)*g.w*5.+g.w*7.),1.7),n=nd(ivec3(int(g.w*50.)),vec3(q*7.,1.),3u).x*.6+nd(ivec3(int(g.w*50.)),vec3(q*17.,1.),4u).x*.4,s=g.z,d=exp(-r*3.4)*smoothstep(1.5,1.,r);
  vec3 c=vec3(1.,.80,.56)*(1.5*exp(-r*r*70.)+.55*exp(-r*9.)+d*.30)+mix(vec3(1.,.82,.62),vec3(.55,.74,1.3),s)*d*(.20+1.7*ar*s*(1.+n*1.6))*smoothstep(.02,.22,r);return c*(1.-.45*s*smoothstep(.1,.45,-n+.12*ar)*smoothstep(.08,.2,r));}
/* 은하 밖의 하늘: 셀 수 없이 많은 먼 은하. 크게 보이는 것일수록 드물게 놓고, 화면의 한 칸보다 작은 것은 점으로 그림 */
vec3 gfld(vec3 p,vec3 er,vec3 ea,vec2 J1,vec2 J2,float mu,float sd){vec3 c=vec3(0.);float fp=1./max(min(length(J1),length(J2)),1e-3);mu=min(mu,30.);vec3 a=abs(p);float m=max(a.x,max(a.y,a.z));int ax=a.x==m?0:a.y==m?1:2;vec2 u=ax==0?p.yz/p.x:ax==1?p.xz/p.y:p.xy/p.z;float sg=sign(ax==0?p.x:ax==1?p.y:p.z);
  for(int L=0;L<3;L++){float N=L==0?7.:L==1?23.:76.,wt=1.-smoothstep(.15,.50,fp*N*.5);if(wt<=0.)break;vec2 g=(u*.5+.5)*N,i=floor(g);uint h=hs(ivec3(i,ax*2+(sg>0.?1:0)),uint(sd)*89u+uint(L)*17u+3u);float r=float(h&1023u)/1023.,pk=L==0?.34:L==1?.44:.50;if(r>pk)continue;
    float jw=L==0?.60:.92;vec2 j=(i+vec2((h>>10)&1023u,(h>>20)&1023u)/1023.*jw+.5-.5*jw)/N*2.-1.;vec3 s=normalize(ax==0?vec3(1.,j):ax==1?vec3(j.x,1.,j.y):vec3(j,1.))*sg,D=p-s;float t=fract(r*173.7+float(L)*.31),t2=fract(r*611.9+.13),R=(L==0?.0095:L==1?.0036:.00125)*pow(r/pk+.06,-.34),k=smoothstep(1.1,2.6,R/fp);
    vec3 cl=mix(vec3(1.25,.86,.58),vec3(.72,.88,1.28),smoothstep(.35,.8,t));if(k<1.){vec2 q=(J1*dot(D,er)+J2*dot(D,ea));float e=dot(q,q)/.62;if(e<9.)c+=cl*wt*(1.-k)*min(.85*R*R/(fp*fp)*(.12+1.5*t2*t2*t2),1.6)*exp(-e);}
    if(k>0.){vec3 U=normalize(cross(abs(s.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),s)),v=cross(s,U);float w=t2*3.1416,cr=cos(w),sr=sin(w),sf=smoothstep(.3,.75,t);vec2 q=vec2(dot(D,U),dot(D,v))/(R*1.25);q=vec2(cr*q.x+sr*q.y,(-sr*q.x+cr*q.y)/mix(.62,.24+.7*fract(t2*7.3),sf));if(dot(q,q)<2.4)c+=gal(q,vec4(0.,0.,sf,.55+.35*fract(t2*3.1)))*k*(.55+.5*fract(t*9.1));}}
  return c;}
/* 이름 있는 은하 하나 (가장 가까운 것): a = (방향, 보이는 반지름), b = (기울기, 놓인 각, 푸른 별의 몫, 무늬) */
vec3 gone(vec3 p,vec4 a,vec4 b){if(a.w<=0.)return vec3(0.);vec3 D=p-a.xyz,U=normalize(cross(vec3(0.,1.,0.),a.xyz)),v=cross(a.xyz,U);vec2 q=vec2(dot(D,U),dot(D,v))/a.w;float cr=cos(b.y),sr=sin(b.y);q=vec2(cr*q.x+sr*q.y,(-sr*q.x+cr*q.y)/b.x);return dot(p,a.xyz)>0.&&dot(q,q)<2.6?gal(q,b)*1.25:vec3(0.);}
vec3 skyM(sampler2D t,vec3 p,float fp,out float den){float W=float(textureSize(t,0).x);vec4 q=textureLod(t,ll(p),max(log2(fp*W/6.2831853),0.));den=q.a;return q.rgb;}
`;
const G_WM=G_HEAD+G_XF+`in vec2 vN;uniform mat3 uG;uniform vec2 uTan;uniform vec3 uN;uniform float uL,uPxA;uniform sampler2D tA,tB;uniform vec4 uKa,uKb,uS[8],uC[8];out vec4 o;
/* uG = 카메라의 방향 틀 · uN = 목의 중심에서 본 카메라의 방향 · uL = 목에서 잰 거리 ℓ/ρ (0보다 크면 A쪽, 작으면 B쪽) */
float RF(float x,float y,float z){for(int i=0;i<6;i++){float a=sqrt(x),b=sqrt(y),c=sqrt(z),l=a*b+b*c+c*a;x=(x+l)*.25;y=(y+l)*.25;z=(z+l)*.25;}float m=(x+y+z)/3.,X=1.-x/m,Y=1.-y/m,Z=-X-Y,e=X*Y-Z*Z,f=X*Y*Z;return(1.-e*.1+f/14.+e*e/24.-3.*e*f/44.)/sqrt(m);}
/* 목을 중심으로 빛이 도는 각 Φ */
float swp(float sa,float ca,float rc){float b=rc*sa;if(b<1.){float L=ca>0.?uL:-uL,s=1./rc,f=s*RF(max(1.-s*s,0.),1.-sa*sa,1.);if(L<0.)f=2.*RF(0.,1.-b*b,1.)-f;return b*f;}
  float k=1./(b*b),f=sa*RF(ca*ca,1.-1./(rc*rc),1.);return ca*uL>0.?f:2.*RF(0.,max(1.-k,1e-9),1.)-f;}
void main(){vec3 V=normalize(uG*vec3(vN*uTan,-1.));float rc=sqrt(1.+uL*uL),ca=clamp(dot(V,uN),-1.,1.);vec3 t=V-uN*ca;float sa=max(length(t),1e-5);t/=sa;float b=rc*sa,sd=b<1.?sign(ca):sign(uL),F=swp(sa,ca,rc);
  const float E=2e-3;float s2=sa*cos(E)+ca*sin(E),c2=ca*cos(E)-sa*sin(E),b2=rc*s2,sd2=b2<1.?sign(c2):sign(uL),F2;if(sd2==sd&&s2>0.)F2=swp(s2,c2,rc);else{s2=sa*cos(E)-ca*sin(E);c2=ca*cos(E)+sa*sin(E);b2=rc*s2;F2=2.*F-swp(max(s2,1e-6),c2,rc);b2=2.*b-b2;}
  float mr=(F2-F)/E,sF=sin(F),cF=cos(F),ma=sF/sa;vec3 p=uN*cF+t*sF,er=t*cF-uN*sF,ea=cross(uN,t),ea0=ea;if(abs(mr)<1e-3)mr=1e-3;if(abs(ma)<1e-3)ma=1e-3;vec3 c=vec3(0.);bool B=sd<0.;vec4 K=B?uKb:uKa;
  /* 점광원: 멀리 있는 별과 행성. 그 거리까지 온 빛줄기와의 어긋남을 화면의 거리로 바꿈 */
  for(int i=0;i<4;i++){int j=B?i+4:i;vec4 s=uS[j];if(s.w<=0.)continue;float be=min(b/s.w,.99),f=F-asin(be),sf=sin(f),cf=cos(f);vec3 ps=uN*cf+t*sf;if(dot(ps,s.xyz)<.8)continue;vec3 D=s.xyz-ps;float Mr=mr-(asin(min(b2/s.w,.99))-asin(be))/E,Ma=sf/sa;if(abs(Mr)<2e-3)Mr=2e-3;if(abs(Ma)<2e-3)Ma=2e-3;
    float cb=sqrt(1.-be*be),xr=dot(D,t*cf-uN*sf),xa=dot(D,ea),dr=xr*cb,ra=uC[j].a,hr=ra/s.w,rp=hr/uPxA,z=uC[j].r>40.?1.25:1.05;vec2 w=vec2(max(hr/(cb*abs(Mr)),z*uPxA),max(hr/abs(Ma),z*uPxA));vec2 y=vec2(xr/Mr,xa/Ma)/w;float e=dot(y,y),mu=min(1./abs(Mr*Ma),60.),fl=hr/(cb*abs(Mr))<z*uPxA||hr/abs(Ma)<z*uPxA?min(1.,mu*pow(max(hr/(z*uPxA),.35),2.)*3.):1.;
    c+=uC[j].rgb*fl*(rp*sqrt(mu)>1.5?(1.-smoothstep(.93,1.05,sqrt(e)))*(.45+.55*sqrt(max(1.-e,0.))):exp(-e*1.1));if(uC[j].r>40.)c+=uC[j].rgb*fl*2.2e-4/(.02+dot(vec2(xr/Mr,xa/Ma),vec2(xr/Mr,xa/Ma))*900.)*.05;}
  if(B){p.x=-p.x;er.x=-er.x;ea.x=-ea.x;}
  /* 화면의 칸 수로 바꾸는 값: 원근 때문에 가장자리에서 늘어나는 것까지 */
  vec3 el=(uN*sa-t*ca)*-1.;vec3 cr=uG[0],cu=uG[1],cf_=-uG[2];float zz=dot(V,cf_);vec2 vv=vec2(dot(V,cr),dot(V,cu))/zz;vec2 J1=(vec2(dot(el,cr),dot(el,cu))-vv*dot(el,cf_))/(zz*uPxA),J2=(vec2(dot(ea0,cr),dot(ea0,cu))-vv*dot(ea0,cf_))/(zz*uPxA);
  float den,fp=uPxA*max(min(abs(mr),abs(ma))*1.4,max(abs(mr),abs(ma))*.6);vec3 m=(B?skyM(tB,p,fp,den):skyM(tA,p,fp,den))*K.x;c+=m+stars(p,er,ea,J1/mr,J2/ma,1./max(abs(mr*ma),1e-3),den,m,K);
  /* 입구의 테두리: 하늘 전체의 상이 끝없이 겹쳐 모이는 곳이라 화면 한 칸 안에서 평균으로 섞음 */
  if(ca*uL<=0.){float w=1.-smoothstep(.5,2.2,abs(b-1.)/(rc*max(abs(ca),.05)*uPxA));if(w>0.){vec4 a=textureLod(tA,ll(p),7.),d=textureLod(tB,ll(p),7.);c=mix(c,(a.rgb*uKa.x+d.rgb*uKb.x)*.62,w);}}
  o=vec4(c,1.);}`;
/* 화이트홀: 바깥의 시공간은 같은 질량의 블랙홀과 같고, 시간을 뒤집은 것이라 물질은 탈출 속도 β = √(Rs/r)로 나오기만 함.
   광자의 진동수 비 g = (1 − Rs/r)/(1 − β cosψ). 지평선에서 나온 빛은 충돌 매개변수 b만으로 g = 2/(1 + b²)이 됨 → 가운데는 두 배로 푸르고 가장자리는 붉음.
   빛의 길은 u″ = −u + 1.5u²과 같은 a = −1.5h²x/|x|⁵로 따라가며, 나오는 플라스마의 빛을 더함. 무늬는 흐름과 함께 움직임(r^1.5 − 1.5ct가 일정) */
const G_WHV=G_HEAD+`in vec2 vN;uniform mat3 uG;uniform vec2 uTan;uniform vec3 uN;uniform float uL,uTm,uPow,uCo;uniform vec3 uCt;uniform int uNs;uniform highp sampler3D tN3;out vec4 o;
vec3 bbc(float T){T=clamp(T,900.,60000.);float a=exp(26160./T)-1.;return vec3(.667*a/(exp(23587./T)-1.),1.,2.107*a/(exp(30942./T)-1.));}
void main(){vec3 V=normalize(uG*vec3(vN*uTan,-1.));float rc=uL,fc=1.-1./rc,ca=clamp(dot(V,uN),-1.,1.);vec3 t=V-uN*ca;float sa=max(length(t),1e-5);t/=sa;float b=rc*sa/sqrt(fc);
  vec3 x=uN*rc,v=normalize(uN*ca*sqrt(fc)+t*sa),hv=cross(x,v);float h2=dot(hv,hv),T=1.,Ro=10.5;vec3 c=vec3(0.);bool hit=false;float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<uNs;i++){float r=length(x);if(r<1.04){hit=true;break;}bool ot=dot(x,v)>0.;if(ot&&r>Ro)break;float ds=clamp(.14*(r-.70),.05,1.5);if(!ot&&r>Ro)ds=max(ds,.5*(r-Ro)+.2);if(i==0)ds*=.4+.6*jt;
    v-=x*(.75*h2*ds/(r*r*r*r*r));vec3 x1=x+v*ds,m=(x+x1)*.5;float r1=length(x1);v-=x1*(.75*h2*ds/(r1*r1*r1*r1*r1));x=x1;float R=length(m);if(R>Ro||R<1.)continue;
    vec3 n=m/R;float f=1.-1./R,be=sqrt(1./R),sp=min(b*sqrt(f)/R,1.),cp=(dot(m,v)>0.?-1.:1.)*sqrt(1.-sp*sp),g=f/(sqrt(fc)*(1.-be*cp)),ch=.6667*R*sqrt(R),s=ch-uTm;
    vec2 n1=textureLod(tN3,n*.62+vec3(.13,.41,s*.050),0.).rg,n2=textureLod(tN3,n.yzx*1.75+vec3(n1.x*.10,.2,s*.13),0.).rg;
    float st=smoothstep(.44,.90,n1.r+(n2.g-.5)*.42),fi=smoothstep(.42,.86,n2.r),sh=pow(.5+.5*cos(s*1.15+n1.g*4.+n2.r*2.6),9.);
    float fo=(1.-smoothstep(Ro*.42,Ro,R))*mix(uCo,1.,smoothstep(1.2,4.6,R)),k=pow(R,-1.5)*(.022+2.9*st*st*(.10+1.5*fi*fi)+.90*sh*(.08+st*fi))*fo,a=1.-exp(-k*1.2*ds);
    /* 온도: 퍼지며 식음. ρ ∝ r^-1.5인 가스가 단열 팽창하면 T ∝ ρ^(2/3) ∝ 1/r */
    float Te=15500.*pow(R,-.95);vec3 e=bbc(Te*g)*pow(R,-.35)*3.4*pow(g,2.4);
    /* 식은 바깥쪽 가스는 이온이 전자와 다시 만나며 붉은빛(수소)과 청록빛(산소)을 냄 */
    e+=(vec3(1.,.16,.27)*fi+vec3(.10,.62,.75)*(1.-fi)*.55)*smoothstep(2.4,6.,R)*1.25*g;
    c+=T*a*e;T*=1.-a;if(T<.004)break;}
  if(hit){float g=2./(1.+b*b)/sqrt(fc);vec3 n=normalize(x);vec2 n1=textureLod(tN3,n*.62+vec3(.13,.41,(.667-uTm)*.050),0.).rg,n2=textureLod(tN3,n.yzx*2.1+vec3(.7,.2,(.667-uTm)*.13),0.).rg;c+=T*bbc(uCt.x*g)*pow(g,uCt.y)*uCt.z*(.30+1.25*n1.r*n2.r*2.);T=0.;}
  o=vec4(c*uPow,T);}`;
/* 작은 화면에 그린 플라스마를 부드럽게 넓혀 얹고, 휘어진 하늘을 그림 */
const G_WH=G_HEAD+G_XF+`in vec2 vN;uniform mat3 uG;uniform vec2 uTan,uPs;uniform vec3 uN;uniform float uL,uPxA;uniform sampler2D tA,tGe,tV;uniform vec4 uKa,uGo[2];uniform float uIg;out vec4 o;
void main(){vec3 V=normalize(uG*vec3(vN*uTan,-1.));float fc=1.-1./uL,ca=clamp(dot(V,uN),-1.,1.);vec3 t=V-uN*ca;float sa=max(length(t),1e-5);t/=sa;vec2 w=vN*.5+.5;vec4 v=textureLod(tV,w,0.)*.25;for(int i=0;i<4;i++){float a=float(i)*1.5708;v+=textureLod(tV,w+vec2(cos(a),sin(a))*uPs*1.4,0.)*.11+textureLod(tV,w+vec2(cos(a+.785),sin(a+.785))*uPs*2.1,0.)*.0775;}
  vec3 c=v.rgb;if(v.a>.004){float e=1.5/767.,u=acos(ca)/3.14159265;vec4 q=textureLod(tGe,vec2(u*(1.-1./768.)+.5/768.,.25),0.);if(q.y<.5){float q0=textureLod(tGe,vec2((u-e)*(1.-1./768.)+.5/768.,.25),0.).x,q1=textureLod(tGe,vec2((u+e)*(1.-1./768.)+.5/768.,.25),0.).x,F=q.x,sF=sin(F),cF=cos(F),mr=(q1-q0)/(2.*e*3.14159265),ma=sF/sa;if(abs(mr)<1e-3)mr=1e-3;if(abs(ma)<1e-3)ma=1e-3;vec3 p=uN*cF+t*sF,er=t*cF-uN*sF,ea=cross(uN,t),el=t*ca-uN*sa;
      vec3 cr=uG[0],cu=uG[1],cf=-uG[2];float zz=dot(V,cf);vec2 vv=vec2(dot(V,cr),dot(V,cu))/zz,J1=(vec2(dot(el,cr),dot(el,cu))-vv*dot(el,cf))/(zz*uPxA),J2=(vec2(dot(ea,cr),dot(ea,cu))-vv*dot(ea,cf))/(zz*uPxA);
      float den,fp=uPxA*max(min(abs(mr),abs(ma))*1.4,max(abs(mr),abs(ma))*.6);vec3 m=skyM(tA,p,fp,den)*uKa.x;float mu=1./max(abs(mr*ma),1e-3);vec3 g=uIg>0.?gfld(p,er,ea,J1/mr,J2/ma,mu,uKa.w)*uIg+gone(p,uGo[0],uGo[1]):m+stars(p,er,ea,J1/mr,J2/ma,mu,den,m,uKa);c+=v.a*g*min(1./(fc*fc),4.);}}
  o=vec4(c,1.);}`;
/* 우주 끈: 곧은 끈 둘레의 공간은 휘어 있지 않고, 한 조각(각도 δ = 8πGμ)을 도려내 붙인 원뿔임. 그래서 빛은 곧게 가지만 끈 뒤의 하늘이 양쪽으로 겹쳐 두 번 보임.
   펼친 평면에서 시선의 방위각이 ψ이면 하늘에서의 방위각은 (φ + ψ)·2π/(2π − δ) */
const G_CS=G_HEAD+G_XF+`in vec2 vN;uniform mat3 uG;uniform vec2 uTan;uniform vec3 uP;uniform float uPxA,uTm,uPh,uDl,uLine,uIg;uniform sampler2D tA;uniform vec4 uKa,uGa[7],uGb[7];out vec4 o;
void main(){vec3 V=normalize(uG*vec3(vN*uTan,-1.));float rh=max(length(uP.xz),1e-4);vec3 e=vec3(uP.x,0.,uP.z)/rh,a=vec3(e.z,0.,-e.x);float dr=dot(V,e),da=dot(V,a),s=max(length(V.xz),1e-5),psi=atan(da,dr),k=6.2831853/(6.2831853-uDl),F=(uPh+psi)*k;
  vec3 p=vec3(sin(F)*s,V.y,cos(F)*s),ea=vec3(cos(F),0.,-sin(F)),er=cross(ea,p);
  vec3 c0=uG[0],c1=uG[1],cf=-uG[2],la=(a*dr-e*da)/s,lr=cross(la,V);float zz=dot(V,cf);vec2 vv=vec2(dot(V,c0),dot(V,c1))/zz,J1=(vec2(dot(lr,c0),dot(lr,c1))-vv*dot(lr,cf))/(zz*uPxA),J2=(vec2(dot(la,c0),dot(la,c1))-vv*dot(la,cf))/(zz*uPxA);
  vec3 c;if(uIg>0.)c=gfld(p,er,ea,J1,J2/k,1./k,uKa.w)*uIg;else{float den;vec3 m=skyM(tA,p,uPxA*1.2,den)*uKa.x;c=m+stars(p,er,ea,J1,J2/k,1./k,den,m,uKa);}float per=6.2831853-uDl;
  for(int i=0;i<7;i++){vec4 g=uGa[i];if(g.w<=0.)continue;for(int j=-1;j<=1;j++){float d=g.y+float(j)*per-uPh;if(abs(d)>=3.64)continue;if(sign(d)!=sign(psi)&&dr<0.)continue;vec3 X=e*(g.x*cos(d)-rh)+a*(g.x*sin(d))+vec3(0.,g.z-uP.y,0.);float D=length(X);X/=D;float w=dot(V,X);if(w<.5)continue;vec3 y=V/w-X,u=normalize(cross(vec3(0.,1.,0.),X)),v=cross(X,u);vec2 q=vec2(dot(y,u),dot(y,v))*D/g.w;if(dot(q,q)>2.6)continue;vec4 h=uGb[i];float cr=cos(h.y),sr=sin(h.y);q=vec2(cr*q.x+sr*q.y,(-sr*q.x+cr*q.y)/h.x);c+=gal(q,h)*1.25;}}
  if(uLine>0.&&dr<0.){float sr=-rh*dr/(s*s),y=uP.y+sr*V.y,sm=rh*da/s;/* 끈의 작은 꼬임은 빛의 속도로 끈을 따라 움직임 */float w=(sin(y*1.7-uTm*1.7)+.6*sin(y*3.1+uTm*3.1+1.)+.35*sin(y*7.3-uTm*7.3))*.012+(sin(y*.31+uTm*.31)*.05);float q=(sm-w)/(sr*uPxA);c+=vec3(1.,.74,.30)*uLine*(2.6*exp(-q*q*1.3)+.17/(1.+q*q*.05))*exp(-abs(y-uP.y)*.02);}
  o=vec4(c,1.);}`;
/* 끈 고리: 남부–고토 끈의 정확한 해 r = ½[a(σ−ct) + b(σ+ct)], |a′| = |b′| = 1 (Kibble & Turok 1982, Turok 1984) */
const G_LPV=G_HEAD+`uniform mat3 uG;uniform vec2 uTan,uRs;uniform vec3 uP;uniform float uTm,uW,uNs;uniform vec2 uKp;out vec3 vC;out float vX;
vec3 A(float x){float k=uKp.x;return vec3((1.-k)*sin(x)+k/3.*sin(3.*x),-(1.-k)*cos(x)-k/3.*cos(3.*x),-2.*sqrt(k*(1.-k))*cos(x));}
vec3 B(float x){float c=cos(uKp.y),s=sin(uKp.y);return vec3(sin(x),-c*cos(x),-s*cos(x));}
vec3 A1(float x){float k=uKp.x;return vec3((1.-k)*cos(x)+k*cos(3.*x),(1.-k)*sin(x)+k*sin(3.*x),2.*sqrt(k*(1.-k))*sin(x));}
vec3 B1(float x){float c=cos(uKp.y),s=sin(uKp.y);return vec3(cos(x),c*sin(x),s*sin(x));}
vec3 vw(vec3 p){vec3 d=p-uP;return vec3(dot(d,uG[0]),dot(d,uG[1]),-dot(d,uG[2]));}
void main(){float N=uNs,ds=6.2831853/N*.5;int i=gl_VertexID/6,k=gl_VertexID%6;float en=k==1||k==4||k==5?1.:0.,sd=k==0||k==1||k==4?-1.:1.,sg=(float(i)+en)/N*6.2831853;
  vec3 p0=vw(.5*(A(sg-uTm)+B(sg+uTm))),a=vw(.5*(A(sg-ds-uTm)+B(sg-ds+uTm))),b=vw(.5*(A(sg+ds-uTm)+B(sg+ds+uTm)));vec3 vl=.5*(-A1(sg-uTm)+B1(sg+uTm));float v2=min(dot(vl,vl),.9999);
  if(p0.z<.05||a.z<.05||b.z<.05){gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vX=0.;return;}vec2 pa=a.xy/a.z/uTan*uRs,pb=b.xy/b.z/uTan*uRs,d=pb-pa;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);vec2 q=p0.xy/p0.z/uTan*uRs+vec2(-d.y,d.x)*sd*uW;gl_Position=vec4(q/uRs,0.,1.);vX=sd;
  /* 빠를수록 밝고 희게: 첨점에서는 순간적으로 빛의 속도에 이름 */float gm=1./sqrt(1.-v2);vC=mix(vec3(1.,.66,.24),vec3(1.,.95,.88),smoothstep(1.4,8.,gm))*(.85+.45*min(gm,14.));}`;
const G_LPF=G_HEAD+`in vec3 vC;in float vX;out vec4 o;void main(){float x=vX*vX;o=vec4(vC*(exp(-x*26.)*1.6+exp(-x*3.6)*.10*(1.-x)),0.);}`;
/* ---------- 바위 ----------
   칸마다 하나씩, 자리와 크기는 칸 번호에서 정해짐 (같은 자리에 다시 가면 같은 바위가 있음). 개수 분포 N(>D) ∝ D^-2.2 */
const G_ROCKC=G_HEAD+G_NOISE+G_LV+`layout(location=0) in vec3 aV;uniform ivec2 uCl;uniform vec4 uRk,uRn;uniform vec2 uQf;uniform mat2 uIq;uniform int uLay;uniform float uHc,uZk,uSea,uRg;uniform mat3 uV;uniform vec2 uTan;uniform sampler2DArray tN,tC,tSh; /* uRk = (칸 크기, 반 칸 수, 가장 작은, 가장 큰) · uRn = (밀도, 납작한 정도, 높이 묻힘, 물 위만) */
vec4 cs_;vec3 nb_;float sh_,sz_;vec3 Pb_;vec2 gr_;
bool rockP(out vec3 P,out vec3 lp){int n=int(uRk.y)*2+1;ivec2 c=ivec2(gl_InstanceID%n,gl_InstanceID/n)-int(uRk.y);uint h=hs(ivec3(uCl+c,uLay),77u),h2=hs(ivec3(uCl+c,uLay),78u);float cl=nd(ivec3(0),vec3(vec2((uCl+c)&ivec2(1023))*uRk.x*.021+.37,float(uLay)),5u).x;P=vec3(0.);lp=vec3(0.);
  if(float(h&1023u)/1023.>uRn.x*(1.+2.4*cl))return false;vec2 j=vec2((h>>10)&1023u,(h>>20)&1023u)/1023.;float u=(float(h2&4095u)+1.)/4096.,D=min(uRk.z*pow(u,-1./2.2),uRk.w);vec2 q=(vec2(c)+.1+.8*j-uQf)*uRk.x,xy=uIq*q;float ds=length(xy);if(ds>uRk.x*uRk.y*.96)return false;
  float w;int i=pick(q,ds,w);float hz=hLv(i,q);if(uSea>.5&&hz<.3)return false;vec2 tuv=(q*uLv[i].z+uLv[i].xy)/uTN;cs_=textureLod(tC,vec3(tuv,uLw[i].x),0.);vec2 g=textureLod(tN,vec3(tuv,uLw[i].x),1.).xy*2.-1.;gr_=g/max(1.-abs(g),.05);sh_=textureLod(tSh,vec3(tuv,uLw[i].x),0.).r;if(length(gr_)>1.1)return false;
  /* 여러 평면으로 깎인 돌 */
  vec3 d=normalize(aV);float r=1.25;for(int k=0;k<9;k++){uint a=hs(ivec3(int(h2>>4),k,3),9u);vec3 nn=normalize(hg_(a)+1e-3);float hk=.50+.45*float((a>>7)&255u)/255.,dt=dot(d,nn);if(dt>0.)r=min(r,hk/dt);}r*=1.+.10*nd(ivec3(int(h2>>9)&511),d*2.1,4u).x;
  float an=float((h2>>12)&1023u)/1023.*6.2831853;mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an));vec3 e=vec3(R*(d.xy*vec2(1.,.62+.38*float((h>>5)&31u)/31.)),d.z*uRn.y)*r;sz_=D*.5;lp=e;P=vec3(xy,-ds*ds/(2.*uRg)+hz-uHc);Pb_=P;P+=e*sz_+vec3(0,0,sz_*uRn.y*uRn.z);return true;}
vec4 prj(vec3 P,float b){float w=dot(P,-uV[2]);vec3 v=P*uV;return vec4(v.x/uTan.x,v.y/uTan.y,(log2(max(1e-6,1.+w))*uZk-1.)*w-b*w,w);}
`.replace('hg_(','hg(');
const G_ROCKV=G_ROCKC+`out vec3 vP,vC,vO;out float vS,vA0;void main(){vec3 P,lp;if(!rockP(P,lp)){gl_Position=vec4(2.,2.,2.,1.);vP=vC=vO=vec3(0.);vS=vA0=0.;return;}vP=P;vO=lp*sz_+vec3(float(gl_InstanceID)*1.7);vC=cs_.rgb*cs_.rgb;vS=sh_;vA0=clamp((lp.z/uRn.y+.75)*.9,.25,1.);gl_Position=prj(P,0.);}`;
const G_ROCKF=G_HEAD+G_ATM+`uniform sampler2DArray tD;uniform vec3 uS,uE,uAm,uSunT;uniform vec4 uRc;uniform float uHc,uLS,uSpec;in vec3 vP,vC,vO;in float vS,vA0;out vec4 o;
void main(){vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,vP)>0.)N=-N;vec3 V=normalize(vP);vec3 a=abs(N);vec2 u=a.z>.6?vO.xy:a.x>a.y?vO.yz:vO.xz;vec4 d=texture(tD,vec3(u*.9,2.)),d2=texture(tD,vec3(u*.23+.3,2.));vec2 g=(d.xy*2.-1.)*.55+(d2.xy*2.-1.)*.4;vec3 t=normalize(cross(N,vec3(.3,.2,.93))),b=cross(N,t);N=normalize(N-(t*g.x+b*g.y)*.55);
  vec3 al=mix(vC,uRc.rgb*(.7+.6*d2.w),uRc.a)*mix(1.,d.w*d2.w*4.,.65);float nl=max(dot(N,uS),0.),nv=max(dot(N,-V),.05);float df=nl;if(uLS>0.)df=mix(nl,nl>0.?1.35*nl/(nl+nv)*smoothstep(0.,.06,nl):0.,uLS);
  vec3 L=al*.3183*(uSunT*df*vS*vA0+uAm*(.55+.45*N.z)*vA0);if(uSpec>0.){vec3 H=normalize(uS-V);L+=uSunT*vS*nl*pow(max(dot(N,H),0.),40.)*.25*uSpec;}
  if(uAt.w>.5){vec3 A,B,T;float D=length(vP);march(uHc,V.z,0.,D,uS,vec3(0,0,1),V,2,1.,A,B,T);L=L*T+uE*(A+B*pM(dot(V,uS)));}o=vec4(L,1.);}`;
/* 땅에 드리운 바위 그림자: 해의 방향으로 땅의 기울기에 맞춰 눌러 그림 (겹쳐도 한 번만 어두워짐) */
const G_RSHV=G_ROCKC+`uniform vec3 uS,uSk;uniform mat2 uEq;out vec3 vK;void main(){vec3 P,lp;if(!rockP(P,lp)||sh_<.05){gl_Position=vec4(2.,2.,2.,1.);vK=vec3(1.);return;}vec2 g=uEq*gr_;float zp=Pb_.z+dot(g,P.xy-Pb_.xy);float s=(P.z-zp)/max(uS.z-dot(g,uS.xy),.03);s=max(s,0.);P-=uS*s;P.z+=.012+length(P)*.0006;vK=mix(vec3(1.),uSk,sh_);gl_Position=prj(P,2e-6);}`;
const G_RSHF=G_HEAD+`in vec3 vK;out vec4 o;void main(){o=vec4(vK,1.);}`;
/* 공 모양 그물 (정이십면체를 쪼갬) */
function ico(n){const t=(1+sqrt(5))/2;let v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let i=0;i<n;i++){const m={},g=[],mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(m[k]==null){m[k]=v.length;v.push(norm(add(v[a],v[b],1)));}return m[k];};for(const [a,b,c] of f){const x=mid(a,b),y=mid(b,c),z=mid(c,a);g.push([a,x,z],[b,y,x],[c,z,y],[x,y,z]);}f=g;}
  return{v:new Float32Array(v.flat()),i:new Uint16Array(f.flat())};}
function initRock(){Q.ico=[1,2].map(n=>{const m=ico(n),a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer(),e=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW);gl.bindVertexArray(null);return{a,n:m.i.length};});}
/* 네 겹: 가까운 돌, 중간 바위, 먼 큰 바위, 발밑의 잔돌 */
const RSET=[[2.2,11,.16,.55,1],[8,13,.45,2.2,1],[38,14,1.3,7,1],[.55,12,.022,.15,0]];
function rocks(view,au,lv,Hc){const c=W.c,k=c.rock,al=Hc-(S.gh||0);if(!k||al>900)return;const EX=S.EX,EY=S.EY,dt=EX[0]*EY[1]-EX[1]*EY[0],iq=[EY[1]/dt,-EY[0]/dt,-EX[1]/dt,EX[0]/dt],st=c.star,a=W.atm,E=st.rgb.map(x=>x*st.E),bs=S.sL,m=bs.d[2],t=(a?a.tr(max(Hc-W.z0,0),m):[1,1,1].map(x=>m>0?x:0)).map(x=>x*(bs.r>0&&!shOn()?0:1)),am=a?a.amb(m).map((x,i)=>x*E[i]):E.map(x=>x*.02*max(m,0)).map(x=>x+(c.night||1.2e-5)),sT=E.map((x,i)=>x*t[i]),sk=am.map((x,i)=>lerp(x*.85/(x+sT[i]*max(m,.02)+1e-12),1,clamp(bs.r/.12,0,1))); /* 크게 보이는 별의 그림자는 가장자리가 번져 옅어짐 */
  const set1=(q,i)=>{const s=q[0],X=S.xy[0]/s,Y=S.xy[1]/s,cx=floor(X),cy=floor(Y);set({uCl:[cx,cy],uQf:[X-cx,Y-cy],uRk:[s,Q.ph?round(q[1]*.8):q[1],q[2]*(k.s||1),q[3]*(k.s||1)],uRn:[i>2?min(k.d*(k.w?.8:2.4),.8):k.d*(k.w?k.w[i]:1),k.f||.72,k.b==null?.25:k.b,0],uIq:iq,uLay:i});const M=Q.ico[Q.ph?0:q[4]],n=(Q.ph?round(q[1]*.8):q[1])*2+1;gl.bindVertexArray(M.a);gl.drawElementsInstanced(gl.TRIANGLES,M.n,gl.UNSIGNED_SHORT,0,n*n);};
  const com={uHc:Hc,uZk:S.zk,uSea:W.land.sea?1:0,uRg:c.R,tN:GT.N,tC:GT.C,tSh:GT.S};
  RSET.forEach((q,i)=>{if(al>q[0]*q[1]*2.5)return;if(m>.03&&bs.r<.11&&max(...sT)>0&&(i<2||al<200)){gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.depthMask(false);use('rsh',lv);set(view);set(com);set({uSk:sk,uEq:[EX[0],EX[1],EY[0],EY[1]]});set1(q,i);gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.depthMask(true);}
    use('rock',au);set(lv);set(view);set(com);set({uS:bs.d,tD:GT.D,uE:E,uAm:am,uSunT:sT,uRc:k.c||[.2,.2,.2,.3],uLS:c.LS||0,uSpec:c.spec||0});set1(q,i);});}
/* ---------- 식물: 풀과 나무 ----------
   지도에서 식물의 빛깔이 짙은 곳에만 자람. 숲과 풀밭은 땅의 잔무늬(aux)로 갈리고, 멀리서는 같은 무늬가 땅의 색으로 이어짐.
   키 ∝ 1/중력: 물을 끌어올리는 한계(공동 현상)가 중력에 반비례하기 때문 (Koch 외 2004). 모양은 지구 식물을 본뜸 */
const G_PLC=G_HEAD+G_NOISE+G_LV+G_ATM+G_CLD+G_FOR+`uniform ivec2 uCl;uniform vec2 uQf;uniform mat2 uIq;uniform vec4 uPk,uPh;uniform float uBs,uHc,uZk,uRg,uFd,uGz,uTime,uClS,uTsk;uniform vec2 uGo;uniform mat3 uV,uPx;uniform vec2 uTan,uWd;uniform vec3 uS;uniform sampler2DArray tN,tC,tSh;uniform sampler2D tTs; /* uPk = (칸 크기, 반 칸 수, 가장 가까운, 가장 먼) · uPh = (키, 침엽수의 몫, 키의 흩어짐, 0) */
vec4 prj(vec3 P){float w=dot(P,-uV[2]);vec3 v=P*uV;return vec4(v.x/uTan.x,v.y/uTan.y,(log2(max(1e-6,1.+w))*uZk-1.)*w,w);}
vec2 q_,xy_;float ds_,hz_,H_,yw_,sh_,ax_,vg_,r1_,fd_;int v_,lv_;vec3 cl_;vec2 gr_;
/* 나무 그림자와 구름 그림자 */
float trS(vec3 P){if(uTsk<=0.)return 1.;vec2 u=P.xy*uTsk+.5;return min(u.x,u.y)>0.&&max(u.x,u.y)<1.?1.-textureLod(tTs,u,0.).r*.92:1.;}
float clS(vec3 P){float s=1.;if(uClS>.5&&uS.z>.02){vec4 y=uCy[0];float zc=mix(y.x,y.y,.28),tc=(zc-max(hz_,0.))/max(uS.z,.10);if(tc>0.){vec3 q=uPx*(P+uS*tc);float d=cld(q,normalize(uPc*(uRg+uHc)+q),zc,0,60.,false);s*=mix(1.,.16,1.-exp(-d*y.w*(y.y-y.x)*.35));}}return s;}
bool cell(int id,uint ly,float jt,out uint h,out uint h2){int n=int(uPk.y)*2+1;ivec2 c=ivec2(id%n,id/n)-int(uPk.y);h=hs(ivec3(uCl+c,int(ly)),177u);h2=hs(ivec3(uCl+c,int(ly)),178u);vec2 j=vec2((h>>10)&1023u,(h>>20)&1023u)/1023.;q_=(vec2(c)+.5+(j-.5)*jt-uQf)*uPk.x;xy_=uIq*q_;ds_=length(xy_);r1_=float(h2&1023u)/1023.;
  float sw=.86+.28*float((h2>>10)&255u)/255.;if(ds_<uPk.z*sw||ds_>=uPk.w*sw)return false;
  /* 화면 밖은 건너뜀 */
  if(uTan.x>999.)return true;float m=uPh.x*1.6+1.;vec3 a=vec3(xy_,-ds_*ds_/(2.*uRg)+uGz);float f=dot(a,-uV[2]);if(f<-m-ds_*.02||abs(dot(a,uV[0]))>max(f,0.)*uTan.x+m*1.5+ds_*.05)return false;return true;}
bool site(){float w;int i=pick(q_,ds_,w);hz_=hAt(q_,ds_);if(hz_<3.5)return false;vec2 t=q_*uLv[i].z+uLv[i].xy;lv_=int(uLw[i].x);ax_=texelFetch(tH,ivec3(ivec2(t),lv_),0).a;vec2 u=t/uTN;vec4 n4=textureLod(tN,vec3(u,uLw[i].x),1.);vg_=textureLod(tN,vec3(u,uLw[i].x),2.).a;gr_=n4.xy*2.-1.;gr_/=max(1.-abs(gr_),.05);sh_=textureLod(tSh,vec3(u,uLw[i].x),0.).r;vec4 c=textureLod(tC,vec3(u,uLw[i].x),1.);cl_=c.rgb*c.rgb;return true;}
bool tree(int id){uint h,h2;if(!cell(id,uBs>0.?33u:31u,.84,h,h2)||!site())return false;fd_=forF(ax_,vg_)*uFd;
  if(uBs>0.){float n=nd(ivec3(0),vec3(q_+uGo,1.)*.11,9u).x;if(float(h&1023u)/1023.>(.10*vg_+fd_*.62)*clamp(.75+1.9*n,.05,1.5)*uBs||length(gr_)>.95)return false;v_=float((h>>4)&255u)/255.<.5+.8*n?3:4;float r=float((h2>>18)&255u)/255.;H_=uPh.x*(v_==3?.55+1.25*r*r:.45+.55*r);yw_=float((h2>>4)&1023u)/1023.*6.2831853;return true;}
  if(float(h&1023u)/1023.>fd_||length(gr_)>.95)return false;
  float r=float((h2>>18)&255u)/255.;v_=float((h>>4)&255u)/255.<uPh.y?2:int((h2>>26)&1u);H_=uPh.x*(1.-uPh.z*.5+uPh.z*r*r*1.35)*(v_==2?1.25:1.);yw_=float((h2>>4)&1023u)/1023.*6.2831853;return true;}
`;
/* 잎과 줄기의 밝기: 앞면 반사 + 뒤에서 비친 빛 + 하늘빛 */
const G_LEAFL=`uniform vec3 uAm,uSunT,uLf;
vec3 leafL(vec3 N,vec3 V,vec3 al,float leaf,float ao,float sh){float nl=dot(N,uS),d=mix(max(nl,0.),clamp(nl*.62+.38,0.,1.)*.86,leaf),tr=leaf*(max(-nl,0.)*.35+.55*pow(max(dot(V,uS),0.),5.)*(.4+.6*max(-nl+.3,0.)));vec3 T=al*vec3(1.35,1.45,.55);return .3183*(uSunT*sh*(al*d+T*tr)*mix(.35,1.,ao)+uAm*al*(.55+.45*N.z)*mix(.25,1.,ao)*(1.+.25*leaf));}
`;
const G_TREEV=G_PLC+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aQ;uniform int uVar;uniform vec3 uE;out vec3 vP,vN,vC,vI,vT;out vec2 vU;out vec4 vA;
void main(){vP=vN=vC=vI=vec3(0.);vT=vec3(1.);vU=vec2(0.);vA=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);if(!tree(gl_InstanceID)||v_!=uVar)return;
  float c=cos(yw_),s=sin(yw_);mat2 R=mat2(c,s,-s,c);vec3 p=vec3(R*aP.xy,aP.z)*H_,N=vec3(R*aN.xy,aN.z);float fl=sin(uTime*1.3+yw_*7.+aP.z*2.)+.5*sin(uTime*2.9+yw_*3.);p.xy+=uWd*H_*(uBs>0.?.03:.007)*fl*aP.z*aP.z;if(aQ.w>.5)p+=vec3(uWd,.5)*.02*sin(uTime*5.+aP.x*40.+aP.y*33.+yw_)*aQ.w;
  vec3 B=vec3(xy_,-ds_*ds_/(2.*uRg)+hz_-uHc);vP=B+p;vN=N;vU=aQ.xy;float v=r1_;vC=vec3(.82+.36*v,.90+.2*fract(v*7.3),.8+.4*fract(v*3.1));vA=uBs>0.?vec4(aQ.z*mix(1.,.62,fd_),aQ.w,sh_*clS(B)*trS(B),float(uVar)):vec4(aQ.z*mix(1.,smoothstep(-.1,.62,aP.z),fd_*.85),aQ.w,sh_*clS(B)*mix(1.,smoothstep(-.1,.62,aP.z),fd_*.8),float(uVar)); /* 숲에서는 둘레의 나무가 아래쪽을 가림 */
  if(uAt.w>.5){float D=length(vP);vec3 V=vP/D,a,b,T;march(uHc,V.z,0.,D,uS,vec3(0,0,1),V,2,1.,a,b,T);vI=uE*(a+b*pM(dot(V,uS)));vT=T;}gl_Position=prj(vP);}`;
const G_TREEF=G_HEAD+G_LEAFL.replace('uniform vec3 uAm','uniform vec3 uS,uBk,uAm')+`uniform sampler2D tLf;in vec3 vP,vN,vC,vI,vT;in vec2 vU;in vec4 vA;out vec4 o;
float bk(vec2 p,float n){p.x*=n;vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=vec4(mod(i.x,n),mod(i.x+1.,n),i.y,i.y+1.);vec4 q=fract(sin(vec4(h.x,h.y,h.x,h.y)*127.1+vec4(h.z,h.z,h.w,h.w)*311.7+n)*43758.5453);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);} /* 세로로 갈라진 나무껍질 */
void main(){vec3 N=normalize(vN),V=normalize(vP),al;float lf=step(.5,vA.y);if(lf>.5){vec4 t=texture(tLf,vU);float l=max(0.,log2(max(length(dFdx(vU)),length(dFdy(vU)))*512.));if(t.a<clamp(.42-.07*l,.12,.42)||length(vP)<.5+1.1*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;N=normalize(N+vec3((t.xy*2.-1.)*.55,0.));al=uLf*vC*(.55+.9*t.z)*(vA.w>3.5?vec3(1.15,1.2,.9):vA.w>2.5?vec3(.85,.9,.85):vA.w>1.5?vec3(.62,.72,.95):vec3(1.));}else{float px=length(fwidth(vU*vec2(15.,5.5))),b=.62;al=uBk;if(px<1.1){float wx=vU.x+.035*bk(vec2(vU.x,vU.y*7.),6.),f=smoothstep(.02,.42,abs(bk(vec2(wx,vU.y*5.5),15.)-bk(vec2(wx+.37,vU.y*6.3+4.),13.))),f2=smoothstep(.0,.5,abs(bk(vec2(wx,vU.y*17.),40.)-.5)*2.),fi=bk(vec2(vU.x,vU.y*30.),90.),ms=smoothstep(.42,.78,bk(vec2(vU.x,vU.y*2.),5.)*.6+bk(vec2(vU.x,vU.y*11.),18.)*.4)*(1.-smoothstep(.15,1.5,vU.y))*.75;
    b=f*.72+f2*.18+fi*.10;b=mix(b,.62,smoothstep(.35,1.1,px));al=mix(uBk*(.24+1.22*b)*mix(vec3(1.),vec3(1.10,1.,.88),fi),uLf*(.55+.6*b),ms*(.35+.65*b));
    vec3 a1=dFdx(vP),b1=dFdy(vP),r1=cross(b1,N),r2=cross(N,a1);float dt=dot(a1,r1),hh=b*.028;vec3 gd=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);N=normalize(max(abs(dt),1e-9)*N-gd*(1.-smoothstep(.3,1.,px)));}}
  o=vec4(leafL(N,V,al,lf*(vA.w>1.5&&vA.w<2.5?.4:1.),vA.x,vA.z)*vT+vI,1.);}`;
/* 먼 나무: 미리 찍어 둔 그림(방향 8 × 높낮이 3)을 카메라 쪽으로 세운 네모에 붙임 */
const IEL=[0,.61,1.22];
const G_IMP=`vec2 tile(float az,float el,int v){float c=mod(floor(az/.78539816+.5),8.),r=el<.305?0.:el<.915?1.:2.;return vec2(c+(v==1?8.:0.),(v==2?3.:0.)+r);} /* 그림판: 16 × 6 칸 */
`;
const G_FARV=G_PLC+G_IMP+`uniform vec3 uE;out vec3 vP,vC,vI,vT;out vec2 vU;out vec3 vA;out float vh;
void main(){vh=float(gl_VertexID>>1);vP=vC=vI=vec3(0.);vT=vec3(1.);vU=vec2(0.);vA=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);if(!tree(gl_InstanceID))return;H_*=uPh.w*(uPh.w>1.?1.-smoothstep(.72,1.05,ds_/uPk.w):1.);vec3 B=vec3(xy_,-ds_*ds_/(2.*uRg)+hz_-uHc),C=B+vec3(0,0,H_*.5),D=normalize(C);
  vec3 R=normalize(cross(D,vec3(0,0,1))+vec3(1e-5,0.,0.)),U=cross(R,D);vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);vP=C+(R*(k.x-.5)+U*(k.y-.5))*H_*1.10;vec2 tl=tile(atan(D.y,D.x)-yw_,asin(-D.z),v_);vU=(tl+mix(vec2(.02),vec2(.98),k))/vec2(16.,6.);
  float v=r1_;vC=vec3(.82+.36*v,.90+.2*fract(v*7.3),.8+.4*fract(v*3.1));vA=vec3(sh_*clS(B),yw_,v_==2?-fd_-.001:fd_);if(uAt.w>.5){float d=length(C);vec3 a,b,T;march(uHc,D.z,0.,d,uS,vec3(0,0,1),D,3,1.,a,b,T);vI=uE*(a+b*pM(dot(D,uS)));vT=T;}gl_Position=prj(vP);}`;
const G_FARF=G_HEAD+G_LEAFL.replace('uniform vec3 uAm','uniform vec3 uS,uBk,uAm')+`uniform sampler2D tIa,tIn;in vec3 vP,vC,vI,vT;in vec2 vU;in vec3 vA;in float vh;out vec4 o;
void main(){vec4 a=texture(tIa,vU);if(a.a<.36)discard;a.rgb/=a.a;vec3 n=texture(tIn,vU).rgb/a.a*2.-1.;float c=cos(vA.y),s=sin(vA.y);vec3 N=normalize(vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z)+1e-4);vec3 al=mix(uBk*(.6+.8*a.r),uLf*vC*(.55+.9*a.r)*(vA.z<0.?vec3(.62,.72,.95):vec3(1.)),a.g);o=vec4(leafL(N,normalize(vP),al,a.g*(vA.z<0.?.4:1.),a.b*mix(1.,smoothstep(.0,.58,vh),abs(vA.z)*.85),vA.x*mix(1.,smoothstep(.0,.55,vh),abs(vA.z)*.8))*vT+vI,1.);}`;
/* 나무 그림을 찍는 셰이더 */
const G_BAKEV=G_HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aQ;uniform vec2 uAe;out vec3 vN;out vec2 vU;out vec2 vA;void main(){float ce=cos(uAe.y);vec3 D=vec3(cos(uAe.x)*ce,sin(uAe.x)*ce,-sin(uAe.y)),R=normalize(cross(D,vec3(0,0,1))),U=cross(R,D),p=aP-vec3(0,0,.5);vN=aN;vU=aQ.xy;vA=aQ.zw;gl_Position=vec4(vec2(dot(p,R),dot(p,U))*.96/.55,dot(p,D)*.6,1.);}`;
const G_BAKEF=G_HEAD+`uniform sampler2D tLf;in vec3 vN;in vec2 vU;in vec2 vA;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec3 N=normalize(vN);float s=.5;if(vA.y>.5){vec4 t=texture(tLf,vU);float l=max(0.,log2(max(length(dFdx(vU)),length(dFdy(vU)))*512.));if(t.a<clamp(.40-.07*l,.10,.40))discard;s=t.z;N=normalize(N+vec3((t.xy*2.-1.)*.4,0.));}o0=vec4(s,step(.5,vA.y),vA.x,1.);o1=vec4(N*.5+.5,1.);}`;
/* 나무 그림자 지도: 해의 방향에서 본 윤곽을 땅에 눕힘 (카메라 둘레를 위에서 본 그림) */
const G_TSV=G_PLC+G_IMP+`uniform float uTsc;out vec2 vU;out float vK;void main(){vU=vec2(0.);vK=0.;gl_Position=vec4(2.,2.,2.,1.);if(!tree(gl_InstanceID))return;H_*=uPh.w;vec3 D=-uS,R=normalize(cross(D,vec3(0,0,1))),U=cross(R,D);vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 p=vec3(0,0,H_*.5)+(R*(k.x-.5)+U*(k.y-.5))*H_*1.10;float z=max(uS.z,.12);vec2 g=xy_+p.xy-uS.xy*(p.z/z);vU=(tile(atan(D.y,D.x)-yw_,asin(clamp(uS.z,0.,1.)),v_)+mix(vec2(.02),vec2(.98),k))/vec2(16.,6.);vK=1.;gl_Position=vec4(g*uTsc*2.,0.,1.);}`;
const G_TSF=G_HEAD+`uniform sampler2D tIa;in vec2 vU;in float vK;out vec4 o;void main(){float a=textureLod(tIa,vU,1.).a;o=vec4(smoothstep(.2,.7,a)*vK);}`;
/* 풀: 포기마다 잎이 여러 장. 세 겹(가까울수록 촘촘함)이 서로 겹치며 이어짐 */
const G_GRSV=G_PLC+`layout(location=0) in vec4 aP;layout(location=1) in vec4 aB;uniform float uPxA,uFw;out vec3 vW;out vec4 vF;uniform vec3 uE,uAm,uSunT,uLf;
void main(){vW=vec3(0.);vF=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);uint h,h2;if(!cell(gl_InstanceID,57u,1.,h,h2))return;float ed=(1.-smoothstep(.62,1.,ds_/uPk.w))*(uPk.z>0.?smoothstep(1.,1.7,ds_/uPk.z):1.);if(ed<.04||!site())return;
  float n=nd(ivec3(0),vec3(q_+uGo,3.)*.13,7u).x,vg=smoothstep(.08,.35,vg_)*(1.-smoothstep(.45,.9,length(gr_)));if(float(h&1023u)/1023.>vg*(1.15+n)-.10)return;
  float H=uPh.x*(.45+.75*r1_*r1_+.9*max(n,-.25))*aB.z*mix(.15,1.,ed),t=aP.z,yw=float((h2>>4)&1023u)/1023.*6.2831853,c=cos(yw),s=sin(yw);mat2 R=mat2(c,s,-s,c);vec2 rt=R*aP.xy*uPk.x*1.3,dr=R*vec2(cos(aB.x),sin(aB.x)),sd=vec2(-dr.y,dr.x);
  float w=max(uPh.y*(1.-t*t*.94),ds_*uPxA*.5*(1.-t*.7)),be=aB.y*t*t;vec2 w0=uWd*(.10+.07*sin(uTime*2.1+dot(q_+uGo,vec2(.7,.5)))+.05*sin(uTime*5.3+float(h&63u))),wn=w0*t*t;
  bool fw=uFw>.5&&aB.w>.5&&float((h2>>14)&255u)/255.<.22*smoothstep(-.02,.35,n);
  vec3 B=vec3(xy_+rt,-ds_*ds_/(2.*uRg)+hz_+dot(gr_,inverse(uIq)*rt)-uHc),p=vec3(dr*be*H+wn*H+sd*aP.w*w,H*(t-.28*be*t));
  if(fw){float k=step(.4,t),e=step(.9,t);w=(e>.5?.012:.0016)+ds_*uPxA*(e>.5?.7:.35);p=vec3((dr*.12+w0*.6)*H*k+sd*aP.w*w,H*1.25*k+.020*e);}
  vec3 P=B+p,al=mix(cl_,uLf*dot(cl_,vec3(.33))/max(dot(uLf,vec3(.33)),1e-4),uPh.z)*mix(vec3(.80),vec3(2.15,2.10,1.55),t*t)*(.80+.40*fract(r1_*5.7+aB.x));{float dr=step(.86,fract(r1_*9.1+aB.x*3.7+aB.y*5.));al=mix(al,dot(al,vec3(.4,.5,.1))*vec3(1.55,1.18,.52),dr*.8*t);}
  float nl=max(dot(normalize(vec3(-(uIq*gr_),1.)),uS),0.),sh=sh_*clS(B)*trS(B),bk=pow(max(dot(normalize(P),uS),0.),4.)*.7*t,a=mix(.42,1.,t);vec3 li=.3183*(uSunT*sh*(nl*.85+.12+bk)*a+uAm*mix(.5,1.,t));vW=al*li;
  if(fw){float k=fract(r1_*13.7);vF=vec4((k<.45?vec3(.75,.74,.68):k<.8?vec3(.72,.52,.06):vec3(.36,.22,.58))*li*1.15,t);}
  if(uAt.w>.5){float D=length(P);vec3 V=P/D,x,y,T;march(uHc,V.z,0.,D,uS,vec3(0,0,1),V,1,1.,x,y,T);x=uE*(x+y*pM(dot(V,uS)));vW=vW*T+x;vF.rgb=vF.rgb*T+x;}gl_Position=prj(P);}`;
const G_GRSF=G_HEAD+`in vec3 vW;in vec4 vF;out vec4 o;void main(){o=vec4(vF.w>.52?vF.rgb:vW,1.);}`;
/* 잎 무늬: 왼쪽 = 넓은 잎 뭉치, 오른쪽 = 바늘잎 가지 */
const G_LEAFT=G_HEAD+`uniform vec2 uSz;out vec4 o;float hh(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/uSz;u.x*=2.;bool cn=u.x>1.;u=fract(u);vec4 r=vec4(.5,.5,.5,0.);
  if(!cn){ /* 잔가지 열한 개에 잎이 어긋나게 붙음 */
    for(int k=0;k<11;k++){float f=float(k),a=f*2.39996+hh(f+.3)*.8,R=.30+.15*hh(f+4.);vec2 d=vec2(cos(a),sin(a)),n=vec2(-d.y,d.x),b=vec2(.5)+d*.05*hh(f+8.)+n*(hh(f+2.)-.5)*.16,q=u-b;float t=dot(q,d),y=dot(q,n)-(hh(f+6.)-.5)*.5*t*t/R;if(t<-.06||t>R+.06||abs(y)>.09)continue;if(t>0.&&t<R&&abs(y)<.0035)r=vec4(.5,.5,.25,1.);
      for(int i=0;i<15;i++){float g=float(i),h=hh(f*17.+g),x0=(g+.5)/15.*R,sg=(i&1)==0?1.:-1.,an=sg*(.75+.5*h);vec2 c=vec2(cos(an),sin(an)),p=vec2(t-x0,y);vec2 x=vec2(dot(p,c),dot(p,vec2(-c.y,c.x)));float L=.030+.010*hh(f+g*3.1);x.x-=L*1.05;float w=L*.50*(1.-pow(abs(x.x/L),1.8))*(1.-.25*x.x/L);if(abs(x.x)<L&&abs(x.y)<w){float s=.42+.58*hh(f*5.+g*2.);r=vec4(.5+(x.y/w)*.28*-sin(a+an)+.30*(hh(f+g*5.)-.5),.5+(x.y/w)*.28*cos(a+an)+.30*(hh(f*3.+g)-.5),s*(.80+.20*smoothstep(0.,.14,abs(x.y/w))),1.);}}}}
  else{ /* 바늘잎 가지: 굵은 가지, 곁가지 열일곱, 거기서 다시 갈라진 잔가지마다 바늘잎이 솔처럼 붙음 */
    vec2 p=vec2(u.x,u.y-.5);float a=0.,s=0.;for(int i=0;i<17;i++){float f=float(i),x0=.02+f*.056,sg=(i&1)==0?1.:-1.,L=.43*(1.-x0*.80)*(.78+.32*hh(f));vec2 d=normalize(vec2(.80,sg)),q=p-vec2(x0,0.);float t=dot(q,d),y=dot(q,vec2(-d.y,d.x)),e=abs(y);if(t<-.02||t>L+.03||e>.12)continue;
      float fz=.55+.45*abs(fract(t*105.+hh(f)*9.)*2.-1.),w=.0105*fz;if(e<w&&t<L){a=1.;s=max(s,.34+.42*(e/w)*hh(f+2.));}
      float sp=.027,oz=y>0.?0.:.5,k=floor((t-e*.84)/sp-oz+.5),tk=(k+oz)*sp,l=.062*(1.-tk/L*.75)*(.65+.55*hh(f*31.+k));float al=(t-tk)*.643+e*.766,pr=abs((t-tk)*.766-e*.643);w=.0100*(.5+.5*abs(fract(al*115.+hh(k))*2.-1.))*(1.-.35*al/l);if(tk>0.&&tk<L&&al>0.&&al<l&&pr<w){a=1.;s=max(s,.36+.30*al/l+.30*(pr/w)*hh(k+f));}}
    float tw=abs(p.y);if(tw<.007&&p.x<.96){a=1.;s=.25;}r=vec4(.5,.5,s,a);}o=r;}`;
/* 나무 모양 만들기 (키 = 1). 꼭짓점 = 자리 3, 법선 3, 무늬 자리 2, 가려진 정도, 종류(0 줄기, 1 잎) */
function treeMesh(kind,seed,nc){const R=rng(seed),v=[],ix=[],quad=(p,a,b,n,u,ao)=>{const o=v.length/10;for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const q=add(add(p,a,s),b,t);v.push(...q,...n(q),u[0]+(s*.5+.5)*u[2],u[1]+(t*.5+.5)*u[3],ao(q),1);}ix.push(o,o+1,o+2,o+2,o+1,o+3);};
  const tube=(a,b,r0,r1,m)=>{const d=norm(add(b,a,-1)),up=abs(d[2])>.9,x=up?[1,0,0]:norm(cross(d,[0,0,1])),y=up?[0,1,0]:cross(d,x),o=v.length/10;for(let j=0;j<2;j++)for(let i=0;i<=m;i++){const t=i/m*TAU,n=add(mul(x,cos(t)),y,sin(t)),p=add(j?b:a,n,j?r1:r0);v.push(...p,...n,i/m,p[2]*3,.55+.3*j,0);}for(let i=0;i<m;i++){const p=o+i;ix.push(p,p+1,p+m+1,p+m+1,p+1,p+m+2);}};
  const dirR=()=>{const z=R()*2-1,a=R()*TAU,s=sqrt(1-z*z);return[s*cos(a),s*sin(a),z];};
  if(kind<2){const cz=kind?.66:.62,rx=kind?.25:.33,rz=kind?.33:.30,C=[0,0,cz],top=[(R()-.5)*.05,(R()-.5)*.05,cz-.06];{const sg=nc>60?9:7,bx=(R()-.5)*.022,by=(R()-.5)*.022,tp=[top[0],top[1],cz+rz*.62],pt=z=>{const f=clamp(z/tp[2],0,1);return[tp[0]*f+bx*sin(f*7),tp[1]*f+by*sin(f*6+1),z];};let z0=-.03;for(const [z,r0,r1,j] of [[.012,.046,.031,0],[.05,.031,.0235,0],[.20,.0235,.0195,0],[cz*.62,.0195,.0145,0],[cz,.0145,.009,1],[tp[2],.009,.002,1]]){tube(pt(z0),pt(z),r0,r1,j?5:sg);z0=z;}}const K=nc>60?10:7,cl=[];for(let i=0;i<K;i++){const f=(i+.5)/K,z=1-2*f,a=i*2.39996+R()*.7,s=sqrt(1-z*z),q=.60+.16*R();cl.push([s*cos(a)*rx*q,s*sin(a)*rx*q,cz+z*rz*q,.40+.18*R()]);}
    cl.push([0,0,cz+.02,.5]);for(const q of cl.slice(0,nc>60?8:6)){const z=cz*(.60+.38*R()),a=[top[0]*z/cz,top[1]*z/cz,z],b=[q[0]*.9,q[1]*.9,q[2]-.02],m=[a[0]+(b[0]-a[0])*.55,a[1]+(b[1]-a[1])*.55,a[2]+(b[2]-a[2])*.32];tube(a,m,.0095,.0062,5);tube(m,b,.0062,.002,4);}
    const per=max(5,round(nc/cl.length));for(const q of cl){const r=q[3]*rx*1.15,p0=[q[0],q[1],q[2]];for(let i=0;i<per;i++){let d=dirR();if(d[2]<-.5)d[2]*=-.6;d=norm(d);const p=add(p0,d,r*(.55+.45*R())),n0=norm(add(d,dirR(),.75)),t=norm(cross(n0,dirR())),b=cross(n0,t),s=(.105+.05*R())*(kind?.85:1);const rel=x=>[x[0]/rx,x[1]/rx,(x[2]-cz)/rz];
          quad(p,mul(t,s),mul(b,s),x=>norm(add(mul(norm(rel(x)),1.),d,.55)),[.004,.01,.492,.98],x=>clamp(.12+.95*ss(.25,1.12,hypot(...rel(x)))*(.72+.28*clamp((x[2]-cz)/rz+.4,0,1)),0,1));}}}
  else{tube([0,0,-.03],[0,0,.5],.017,.010,6);tube([0,0,.5],[0,0,.98],.010,.002,5);const J=nc>60?21:13,m=nc>60?6:5;for(let j=0;j<J;j++){const f=j/(J-1),z=.11+.855*f,r=.215*pow(1-f,.80)+.028;for(let i=0;i<m;i++){const a=(i+j*.37)*TAU/m+R()*.45,l=r*(.80+.40*R()),dn=-.42+.62*f,d=norm([cos(a),sin(a),dn]),sd=[-sin(a),cos(a),0],up=norm([cos(a)*.78,sin(a)*.78,.62]);
        /* 옆으로 퍼진 가지와 아래로 늘어진 잔가지 */
        for(let q=0;q<2;q++){const w=l*(q?.34:.50),ax=q?norm(add([0,0,1],d,-d[2])):sd,p=[d[0]*l*.5,d[1]*l*.5,z+d[2]*l*.5-(q?w*.45:0)],o=v.length/10;for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const e=add(add(p,d,s*l*.5),ax,t*w);if(!q)e[2]-=abs(t)*w*.16;v.push(...e,...norm(add(up,sd,q?0:t*.35)),.504+(s*.5+.5)*.492,.01+(t*.5+.5)*.98,clamp(.20+.88*(s>0?1:.12),0,1)*(q&&t<0?.8:1),1);}ix.push(o,o+1,o+2,o+2,o+1,o+3);}}}}
  return{v:new Float32Array(v),i:new Uint16Array(ix)};}
/* 덤불(3)과 고사리(4), 키 = 1. 잎 그림은 나무와 같은 것을 씀 */
function bushMesh(kind,seed,n){const R=rng(seed),v=[],ix=[],q=(p,a,b,N,u,ao)=>{const o=v.length/10;for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const e=add(add(p,a,s),b,t);v.push(...e,...norm(N),u[0]+(s*.5+.5)*u[2],u[1]+(t*.5+.5)*u[3],ao(e),1);}ix.push(o,o+1,o+2,o+2,o+1,o+3);};
  if(kind===3){const K=n>20?5:4,cl=[...Array(K)].map((_,k)=>{const a=k*2.4+R(),r=k?.20+.22*R():0;return[r*cos(a),r*sin(a),k?.22+.38*R():.52,.24+.16*R()];}),m=round(n/K);for(const c of cl)for(let i=0;i<m;i++){const z=1-(i+.5)/m*1.5,a=i*2.39996+R()*.8,s=sqrt(max(1-z*z,0)),r=c[3]*(.45+.75*R()),d=[s*cos(a),s*sin(a),z],p=[c[0]+d[0]*r,c[1]+d[1]*r,max(c[2]+d[2]*r,.06)],nn=norm(add(d,[R()-.5,R()-.5,R()-.5],1.3)),t=norm(cross(nn,[.3,.1,1])),b=norm(cross(nn,t)),w=.15+.09*R();q(p,mul(t,w),mul(b,w),add([p[0],p[1],p[2]-.2],[0,0,1],.35),[.004,.01,.492,.98],e=>clamp(.16+.9*clamp(e[2],0,1)*(.5+.5*hypot(e[0],e[1],e[2]-.3)*1.6),0,1));}}
  else{const m=n>20?11:8;for(let i=0;i<m;i++){const a=i*TAU/m+R()*.5,l=.75+.35*R(),D=[cos(a),sin(a),0],w=[-D[1]*.17,D[0]*.17,0];let p=[D[0]*.03,D[1]*.03,.02],an=1.15-.25*R();for(let k=0;k<3;k++){const d=norm(add(mul(D,cos(an)),[0,0,1],sin(an))),L=l*.36,c=add(p,d,L*.5),o=v.length/10,N=norm(add(mul(D,-sin(an)),[0,0,1],cos(an)+.4));for(const [s,t] of [[0,-1],[1,-1],[0,1],[1,1]]){const e=add(add(p,d,L*s),w,t);v.push(...e,...N,.506+(k+s)/3*.47,.02+(t*.5+.5)*.96,clamp(.25+.75*(k+s)/2,0,1),1);}ix.push(o,o+1,o+2,o+2,o+1,o+3);p=add(p,d,L);an-=.62+.2*R();}}}
  return{v:new Float32Array(v),i:new Uint16Array(ix)};}
function vaoOf(v,i,at,st){const a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer(),e=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);let o=0;at.forEach((n,k)=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,st*4,o*4);o+=n;});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.STATIC_DRAW);gl.bindVertexArray(null);return{a,n:i.length};}
function initPlant(){const ph=Q.ph,nc=ph?56:112;GT.Lf=tex(ph?512:1024,ph?256:512,'rgba8',{lv:8});FB.lf=fbo([GT.Lf]);to(FB.lf);use('leaft',{uSz:[GT.Lf.w,GT.Lf.h]});tri();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,GT.Lf.t);gl.generateMipmap(gl.TEXTURE_2D);
  Q.trees=[0,1,2].map(k=>{const m=treeMesh(k,911+k*7,nc);return vaoOf(m.v,m.i,[3,3,4],10);});Q.bush=[3,4].map(k=>{const m=bushMesh(k,331+k,ph?16:30);return vaoOf(m.v,m.i,[3,3,4],10);});
  /* 먼 나무로 쓸 그림 찍기 */
  const T=ph?96:160,w=T*16,h=T*6;GT.Ia=tex(w,h,'rgba8',{lv:4});GT.In=tex(w,h,'rgba8',{lv:4});const f=fbo([GT.Ia,GT.In]),rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  use('bake',{tLf:GT.Lf});for(let v=0;v<3;v++){gl.bindVertexArray(Q.trees[v].a);for(let r=0;r<3;r++)for(let c=0;c<8;c++){gl.viewport((c+(v===1?8:0))*T,((v===2?3:0)+r)*T,T,T);set({uAe:[c*TAU/8,IEL[r]]});gl.drawElements(gl.TRIANGLES,Q.trees[v].n,gl.UNSIGNED_SHORT,0);}}
  gl.disable(gl.DEPTH_TEST);gl.deleteRenderbuffer(rb);gl.deleteFramebuffer(f.f);for(const t of [GT.Ia,GT.In]){gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.generateMipmap(gl.TEXTURE_2D);}
  /* 풀 한 포기 */
  const R=rng(77),v=[],ix=[],nb=ph?9:14;for(let b=0;b<nb;b++){const x=R()-.5,y=R()-.5,a=R()*TAU,l=.25+R()*.80,hf=.60+R()*.60,o=v.length/8,fl=b===nb-1?1:0;for(const [t,s] of [[0,-1],[0,1],[.5,-1],[.5,1],[1,-1],[1,1]])v.push(x,y,t,s,a,l,hf,fl);ix.push(o,o+1,o+2,o+2,o+1,o+3,o+2,o+3,o+4,o+4,o+3,o+5);}Q.grass=vaoOf(new Float32Array(v),new Uint16Array(ix),[4,4],8);
  const ts=ph?512:1024;GT.Ts=tex(ts,ts,'r8');FB.ts=fbo([GT.Ts]);Q.tsR=ph?90:190;}
/* 칸 격자와 함께 쓰는 값 */
const laOf=n=>abs(asin(clamp(n[1],-1,1)))*180/PI;
/* 추운 곳일수록 침엽수가 많음. 지구에서는 적도의 우림과 북쪽 침엽수림이 빽빽하고(uFb = 숲의 넓이), 우림의 나무가 가장 큼 */
const plCf=()=>{const p=W.c.plant;if(p.cf0>0)return 1;return W.c.tidal?.25:clamp((W.c.key==='earth'?0:.10)+.95*ss(33,62,laOf(S.n)),0,1);},plFb=n=>{if(!W.c.plant||W.c.key!=='earth')return 0;const la=laOf(n);return .17*(1-ss(7,15,la))+.09*ss(50,58,la)*(1-ss(66,71,la))-.03*ss(13,18,la)*(1-ss(28,34,la));},plH=()=>W.c.plant.H*(W.c.key==='earth'?1+1.0*(1-ss(7,16,laOf(S.n)))-.25*ss(58,68,laOf(S.n)):1);
function plantU(view,lv,Hc){const EX=S.EX,EY=S.EY,dt=EX[0]*EY[1]-EX[1]*EY[0],c=W.c,wd=[.8,.6],p=c.plant;return{base:{...lv,...view,...(W.cl?cloudU(Hc):{tN3:GT.b3,tClM:GT.blk}),uClS:W.cl?1:0,uPx:[...S.T1,...S.T2,...S.n],uIq:[EY[1]/dt,-EY[0]/dt,-EX[1]/dt,EX[0]/dt],uHc:Hc,uZk:S.zk,uRg:c.R,uGz:(S.gh||0)-Hc,uFd:1,uWd:wd,tN:GT.N,tC:GT.C,tSh:GT.S,uGo:S.xy.map(x=>((x%2048)+2048)%2048),uFb:plFb(S.n)},
  grid(s,n,a,b){const X=S.xy[0]/s,Y=S.xy[1]/s,cx=floor(X),cy=floor(Y);return{uCl:[cx,cy],uQf:[X-cx,Y-cy],uPk:[s,n,a,b]};}};}
const TCELL=6.4;
/* 해의 방향에서 본 나무 그림자를 땅 그림 전에 그려 둠 */
function treeShadow(view,au,lv,Hc){const p=W.c.plant,al=Hc-(S.gh||0);S.tsk=0;p.cf=plCf();p.h=plH();if(!(p.H>0)||al>500||S.sun[2]<.03||!(W.c.star.E>0))return;const U=plantU(view,lv,Hc),r=Q.tsR;to(FB.ts);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);use('tsm',au);set(U.base);
  /* 그림자는 화면 밖의 나무에서도 들어오므로 가리개를 끔 (보는 방향의 폭을 크게) */
  set({...U.grid(TCELL,ceil(r*1.25/TCELL),0,r*1.25),uPh:[p.h,p.cf,.8,1],uTan:[1e4,1e4],tIa:GT.Ia,tTs:GT.blk,uTsk:0,uTsc:.5/r});const n=ceil(r*1.25/TCELL)*2+1;gl.bindVertexArray(vao0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n*n);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);S.tsk=.5/r;}
function plants(view,au,lv,Hc){const c=W.c,p=c.plant,al=Hc-(S.gh||0);if(!p||al>2500)return;const st=c.star,a=W.atm,E=st.rgb.map(x=>x*st.E),m=S.sun[2],t=a?a.tr(max(Hc-W.z0,0),m):[1,1,1].map(x=>m>0?x:0),am=(a?a.amb(m).map((x,i)=>x*E[i]):[0,0,0]).map(x=>x+(c.night||1.2e-5)*PI),U=plantU(view,lv,Hc),com={uE:E,uAm:am,uSunT:E.map((x,i)=>x*t[i]),uLf:p.leaf,uBk:p.bark,tTs:S.tsk?GT.Ts:GT.blk,uTsk:S.tsk||0,uTime:TW},ph=Q.ph,sw=ph?34:62;
  gl.disable(gl.CULL_FACE);
  if(p.H>0&&al<sw*1.2){use('tree',au);set(U.base);set(com);set({tLf:GT.Lf,uPh:[p.h,p.cf,.8,1]});const k=ceil(sw*1.15/TCELL)+1,n=2*k+1;set(U.grid(TCELL,k,0,sw));for(let v=0;v<3;v++){if(v===2?p.cf<=0:p.cf>=1)continue;set({uVar:v});const M=Q.trees[v];gl.bindVertexArray(M.a);gl.drawElementsInstanced(gl.TRIANGLES,M.n,gl.UNSIGNED_SHORT,0,n*n);}}
  /* 숲 바닥의 덤불과 고사리: 나무보다 늦게 나타났다고 보기 어려우므로 나무가 있는 곳에만 둠 */
  if(p.H>0&&al<30){const s=ph?2.1:1.7,r=ph?15:28,k=ceil(r*1.15/s)+1,n=2*k+1;use('tree',au);set(U.base);set(com);set({tLf:GT.Lf,uPh:[clamp(p.h*.055,.4,1.5),p.cf,.8,1],uBs:1});set(U.grid(s,k,.7,r));for(let v=0;v<2;v++){set({uVar:v+3});const M=Q.bush[v];gl.bindVertexArray(M.a);gl.drawElementsInstanced(gl.TRIANGLES,M.n,gl.UNSIGNED_SHORT,0,n*n);}set({uBs:0});}
  if(p.H>0){use('far',au);set(U.base);set(com);set({tIa:GT.Ia,tIn:GT.In});gl.bindVertexArray(vao0);const r1=ph?210:420,r2=ph?760:1700;for(const [s,a0,b0,k] of [[TCELL,al<sw*1.2?sw:0,r1,1],[TCELL*(ph?3:2.5),r1,r2,ph?1.5:1.35]]){const h=ceil(b0*1.15/s)+1,n=2*h+1;set(U.grid(s,h,a0,b0));set({uPh:[p.h,p.cf,.8,k]});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n*n);}}
  if(al<26){use('grs',au);set(U.base);set(com);set({uFw:p.flower?1:0,uPxA:2*view.uTan[1]/FB.sc.h});const M=Q.grass;gl.bindVertexArray(M.a);const q=.55+.45*Q.rs;for(const [s,a,b,h,w] of ph?[[.34,0,6,.22,.0052],[.80,3,17,.26,.010]]:[[.22,0,7.5,.22,.0040],[.46,3.8,20,.25,.0070],[1.15,11,48,.30,.013]]){const r=b*q,k=ceil(r/s)+1,n=2*k+1;set(U.grid(s,k,a*q,r));set({uPh:[h*p.gs,w,p.hm,0]});gl.drawElementsInstanced(gl.TRIANGLES,M.n,gl.UNSIGNED_SHORT,0,n*n);}}}
/* ---------- 마무리: 눈의 밝기 적응, 번짐, 색조 ---------- */
const G_DOWN=G_HEAD+`uniform sampler2D tX;uniform vec2 uPs;uniform float uFst;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*uPs;vec2 h=uPs*.5;vec3 a=textureLod(tX,u+h*vec2(-1,-1),0.).rgb,b=textureLod(tX,u+h*vec2(1,-1),0.).rgb,c=textureLod(tX,u+h*vec2(-1,1),0.).rgb,d=textureLod(tX,u+h,0.).rgb;
  if(uFst>0.){a=min(a,uFst);b=min(b,uFst);c=min(c,uFst);d=min(d,uFst);}o=vec4((a+b+c+d)*.25,1.);}`;
const G_UP=G_HEAD+`uniform sampler2D tX;uniform vec2 uPs,uTx;uniform float uK;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*uPs;vec3 c=textureLod(tX,u,0.).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2((i&1)*2-1,(i>>1)*2-1)*uTx;c+=textureLod(tX,u+d,0.).rgb*1.;c+=textureLod(tX,u+vec2(d.x,0.)*float(1-(i>>1))+vec2(0.,d.y)*float(i>>1),0.).rgb*2.;}o=vec4(c/16.*uK,1.);}`;
/* 노출: 화면의 평균 밝기에 천천히 맞춰짐 (밝은 곳에서 하늘만 올려다보면 별이 보이기 시작함) */
const G_EXPO=G_HEAD+`uniform sampler2D tX,tP;uniform float uRt,uLo,uHi,uKey,uLr,uLm;out vec4 o;void main(){float s=0.,w=0.;for(int j=0;j<8;j++)for(int i=0;i<12;i++){vec2 u=(vec2(i,j)+.5)/vec2(12.,8.);float g=exp(-dot(u-.5,u-.5)*2.6);vec3 c=textureLod(tX,u,0.).rgb;s+=pow(max(dot(c,vec3(.2126,.7152,.0722)),1e-9),.4)*g;w+=g;}float t=clamp(uKey/(pow(pow(s/w,2.5),uLm)*pow(uLr,1.-uLm)),uLo,uHi),p=texelFetch(tP,ivec2(0),0).r;o=vec4(uRt>=1.||p<=0.?t:exp(mix(log(p),log(t),uRt)),0.,0.,1.);}`;
const G_FIN=G_HEAD+`uniform sampler2D tX,tB,tE;uniform vec2 uPs;uniform float uTime,uVg,uFade,uBl;uniform vec3 uTint;out vec4 o;
/* 필름처럼 밝은 곳을 눌러 줌 (Uchimura 2017의 곡선). 색조가 틀어지지 않게 채널별 결과와 색을 지킨 결과를 섞음 */
vec3 gt(vec3 x){vec3 w0=1.-smoothstep(0.,.22,x),w2=step(.532,x),w1=1.-w0-w2,T=.22*pow(max(x,0.)/.22,vec3(1.30)),S=1.-.468*exp(-2.1368*(x-.532));return T*w0+x*w1+S*w2;}
vec3 tone(vec3 c){float n=max(max(c.r,c.g),max(c.b,1e-6)),g=gt(vec3(n)).x;vec3 h=mix(c/n*g,vec3(g),1.-exp(-max(n-.7,0.)*.22)),q=mix(h,gt(c),.5);float l=dot(q,vec3(.2126,.7152,.0722));q=max(l+(q-l)*1.08,0.);return mix(q*12.92,1.055*pow(q,vec3(1./2.4))-.055,step(.0031308,q));}
void main(){vec2 u=gl_FragCoord.xy*uPs;vec3 c=textureLod(tX,u,0.).rgb+textureLod(tB,u,0.).rgb*uBl;float e=texelFetch(tE,ivec2(0),0).r;c*=e*uTint;vec2 q=u-.5;c*=1.-uVg*dot(q,q)*1.1;c=tone(c);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c=clamp(c,0.,1.)*uFade;o=vec4(c+(n-.5)/255.,dot(c,vec3(.299,.587,.114)));}`;
/* 틈새의 그늘: 둘레의 깊이를 보고 하늘빛이 얼마나 가려지는지 어림함 (McGuire 외 2011의 방식). 반 크기로 계산하고 깊이를 보며 넓힘 */
const G_AO=G_HEAD+`uniform sampler2D tZ;uniform vec2 uPs,uTan;uniform float uZk,uN;out vec4 o;
vec3 Pi(ivec2 q){ivec2 m=textureSize(tZ,0);q=clamp(q,ivec2(0),m-1);float w=exp2(texelFetch(tZ,q,0).r*2./uZk)-1.;return vec3(((vec2(q)+.5)/vec2(m)*2.-1.)*uTan*w,w);}
vec3 P(vec2 u){return Pi(ivec2(u*vec2(textureSize(tZ,0))));}
void main(){ivec2 c0=ivec2(gl_FragCoord.xy)*2;vec2 u=(vec2(c0)+.5)/vec2(textureSize(tZ,0));float z=texelFetch(tZ,min(c0,textureSize(tZ,0)-1),0).r;if(z>=1.){o=vec4(1.,1e4,0.,1.);return;}vec3 p=Pi(c0);if(p.z>600.){o=vec4(1.,1e4,0.,1.);return;}
  vec3 a=Pi(c0+ivec2(2,0))-p,b=p-Pi(c0-ivec2(2,0)),c=Pi(c0+ivec2(0,2))-p,d=p-Pi(c0-ivec2(0,2));vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);n/=max(length(n),1e-9);if(n.z>0.)n=-n;
  float R=.22+.05*p.z,rs=R/(p.z*uTan.y*2.);rs=min(rs,.16);float ph=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
  for(float i=0.;i<uN;i++){float t=(i+.5)/uN,an=ph+i*2.39996;vec3 v=P(u+vec2(cos(an)*uPs.x/uPs.y,sin(an))*rs*t)-p;float vv=dot(v,v),vn=dot(v,n);s+=max(vn-.012*p.z*.12-.01*R,0.)/(vv+.02*R*R)*max(1.-vv/(R*R*1.6),0.)*R;}
  o=vec4(clamp(1.-s*1.55/uN,0.,1.),p.z,0.,1.);}`;
const G_AOC=G_HEAD+`uniform sampler2D tA,tZ;uniform vec2 uPs;uniform float uZk,uK;out vec4 o;void main(){ivec2 px=ivec2(gl_FragCoord.xy);float z=texelFetch(tZ,px,0).r;if(z>=1.){o=vec4(1.);return;}float w=exp2(z*2./uZk)-1.,s=0.,k=1e-4;if(w>600.){o=vec4(1.);return;}vec2 c=gl_FragCoord.xy*.5;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 a=texelFetch(tA,ivec2(c+vec2(i,j)*1.),0).rg;float g=1./(1.+abs(a.y-w)*24./(.05+w*.35));g*=g;s+=a.x*g;k+=g;}float a=mix(1.,s/k,uK*(1.-smoothstep(260.,600.,w)));o=vec4(vec3(a)*mix(vec3(1.),vec3(1.05,1.,.96),1.-a),1.);}`;
/* 햇살 줄기: 화면의 점에서 해 쪽으로 가며 하늘이 트인 몫을 셈. 빛의 양은 공기 중 먼지와 물방울이 앞쪽으로 흩는 만큼 */
const G_SHF=G_HEAD+`uniform sampler2D tZ;uniform vec2 uPs,uSp;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*uPs,d=(uSp-u);float l=length(d);d*=min(1.,.75/max(l,1e-4))/22.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,w=0.;for(int i=0;i<22;i++){vec2 q=u+d*(float(i)+j);float k=1.-float(i)/30.;if(min(q.x,q.y)<0.||max(q.x,q.y)>1.){s+=.5*k;w+=k;continue;}s+=step(1.,textureLod(tZ,q,0.).r)*k;w+=k;}o=vec4(s/w,0.,0.,1.);}`;
const G_SHC=G_HEAD+`uniform sampler2D tA,tZ;uniform vec2 uPs,uTan;uniform vec3 uC,uS,uGm;uniform mat3 uV;uniform float uZk,uD;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy*uPs;vec3 v=normalize(uV*vec3((u*2.-1.)*uTan,-1.));float z=textureLod(tZ,u,0.).r,w=z>=1.?uD*3.:exp2(z*2./uZk)-1.,c=max(dot(v,uS),0.);vec2 e=vec2(textureSize(tA,0));float a=0.;for(int i=0;i<4;i++)a+=textureLod(tA,u+(vec2(i&1,i>>1)*2.-1.)/e,0.).r*.25;a=a*a;float g=.72,p=.0796*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);o=vec4(uC*a*p*(1.-exp(-w/uD))*smoothstep(0.,.35,c),1.);}`;
/* 계단 현상 줄이기 (FXAA) */
const G_FXAA=G_HEAD+`uniform sampler2D tX;uniform vec2 uPs;uniform float uNo,uSh;uniform vec2 uPt;out vec4 o;
vec3 shp(vec3 m,vec2 u){if(uSh<=0.)return m;vec3 a=textureLod(tX,u+vec2(uPt.x,0.),0.).rgb,b=textureLod(tX,u-vec2(uPt.x,0.),0.).rgb,c=textureLod(tX,u+vec2(0.,uPt.y),0.).rgb,d=textureLod(tX,u-vec2(0.,uPt.y),0.).rgb,lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d))),w=sqrt(clamp(min(lo,1.-hi)/max(hi,1e-3),0.,1.))*uSh;return clamp(m+(m*4.-a-b-c-d)*w*.25,lo*.92,min(hi*1.06,1.));}
void main(){vec2 u=gl_FragCoord.xy*uPs;vec4 m=textureLod(tX,u,0.);float a=textureLod(tX,u+vec2(-1,-1)*uPs,0.).a,b=textureLod(tX,u+vec2(1,-1)*uPs,0.).a,c=textureLod(tX,u+vec2(-1,1)*uPs,0.).a,d=textureLod(tX,u+uPs,0.).a,lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));if(uNo>0.||hi-lo<max(.03,hi*.09)){o=vec4(shp(m.rgb,u),1.);return;}
  vec2 dr=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03125,.0078125),im=1./(min(abs(dr.x),abs(dr.y))+rd);dr=clamp(dr*im,-8.,8.)*uPs;vec4 A=.5*(textureLod(tX,u+dr*(1./3.-.5),0.)+textureLod(tX,u+dr*(2./3.-.5),0.)),B=A*.5+.25*(textureLod(tX,u-dr*.5,0.)+textureLod(tX,u+dr*.5,0.));o=vec4(shp(B.a<lo||B.a>hi?A.rgb:B.rgb,u),1.);}`;
/* ---------- WebGL 도우미 ---------- */
let gl=null,cv=null,P={},cur=null,unit=0,anis=null,vao0=null;
function mkSh(t,src){const s=gl.createShader(t);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);return s;}
function prog(name,vs,fs){const p=gl.createProgram(),a=mkSh(gl.VERTEX_SHADER,vs),b=mkSh(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);P[name]={name,p,a,b,u:null};}
function use(name,o){const q=P[name];if(!q.u){if(!gl.getProgramParameter(q.p,gl.LINK_STATUS))throw Error('shader '+name+': '+(gl.getShaderInfoLog(q.a)||'')+(gl.getShaderInfoLog(q.b)||'')+(gl.getProgramInfoLog(q.p)||''));
    q.u={};const n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const f=gl.getActiveUniform(q.p,i);q.u[f.name.replace(/\[0\]$/,'')]={l:gl.getUniformLocation(q.p,f.name),t:f.type,n:f.size};}}
  gl.useProgram(q.p);cur=q;unit=0;if(o)set(o);return q;}
function set(o){for(const k in o){const u=cur.u[k],v=o[k];if(!u||v==null)continue;const a=typeof v==='number'?[v]:v;switch(u.t){case gl.FLOAT:gl.uniform1fv(u.l,a);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,a);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,a);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,a);break;
    case gl.INT:case gl.BOOL:gl.uniform1iv(u.l,a);break;case gl.INT_VEC3:gl.uniform3iv(u.l,a);break;case gl.INT_VEC2:gl.uniform2iv(u.l,a);break;case gl.FLOAT_MAT2:gl.uniformMatrix2fv(u.l,false,a);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(u.l,false,a);break;
    default:gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(v.g,v.t);gl.uniform1i(u.l,unit++);}}}
const FM=()=>({rg8:[gl.RG8,gl.RG,gl.UNSIGNED_BYTE],rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],srgb:[gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE],r8:[gl.R8,gl.RED,gl.UNSIGNED_BYTE],n10:[gl.RGB10_A2,gl.RGBA,gl.UNSIGNED_INT_2_10_10_10_REV],h4:[gl.RGBA16F,gl.RGBA,gl.FLOAT],h2:[gl.RG16F,gl.RG,gl.FLOAT]});
/* 그림 만들기: lay가 있으면 여러 장 묶음 */
function tex(w,h,f,o){o=o||{};const F=FM()[f],g=o.d3?gl.TEXTURE_3D:o.lay?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D, /* lay3 */t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(g,t);
  if(o.data||o.src){gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(o.src)gl.texImage2D(g,0,F[0],F[1],F[2],o.src);else gl.texImage2D(g,0,F[0],w,h,0,F[1],F[2],o.data);if(o.mip)gl.generateMipmap(g);}
  else if(o.lay)gl.texStorage3D(g,o.lv||1,F[0],w,h,o.lay);else gl.texStorage2D(g,o.lv||1,F[0],w,h);
  const ln=o.near?gl.NEAREST:gl.LINEAR;gl.texParameteri(g,gl.TEXTURE_MIN_FILTER,o.mip||o.lv>1?gl.LINEAR_MIPMAP_LINEAR:ln);gl.texParameteri(g,gl.TEXTURE_MAG_FILTER,ln);gl.texParameteri(g,gl.TEXTURE_WRAP_S,o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(g,gl.TEXTURE_WRAP_T,o.rep===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
  if(o.d3)gl.texParameteri(g,gl.TEXTURE_WRAP_R,gl.REPEAT);if(anis&&!o.d3&&(o.mip||o.lv>1))gl.texParameterf(g,anis.TEXTURE_MAX_ANISOTROPY_EXT,min(8,gl.getParameter(anis.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return{t,g,w,h};}
function fbo(cs,dep){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);cs.forEach((c,i)=>{if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,c.t,0);});if(cs.length>1)gl.drawBuffers(cs.map((c,i)=>gl.COLOR_ATTACHMENT0+i));if(dep)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,dep.t,0);return{f,w:cs[0].w,h:cs[0].h,cs};}
function to(f,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,f?f.f:null);gl.viewport(0,0,w||(f?f.w:cv.width),h||(f?f.h:cv.height));}
function tri(){gl.bindVertexArray(vao0);gl.drawArrays(gl.TRIANGLES,0,3);}
const del=o=>{if(!o)return;if(o.t)gl.deleteTexture(o.t);else if(o.f)gl.deleteFramebuffer(o.f);};
/* ---------- 빛의 색: 흑체 복사 → 눈의 세 빛깔 (CIE 1931 근사: Wyman 외 2013) ---------- */
const gs2=(x,m,a,b)=>{const t=(x-m)*(x<m?a:b);return exp(-.5*t*t);};
function planckRGB(T){let X=0,Y=0,Z=0;for(let l=380;l<=780;l+=8){const B=1e16/(pow(l,5)*(exp(min(1.43878e7/(l*T),600))-1));X+=B*(.362*gs2(l,442,.0624,.0374)+1.056*gs2(l,599.8,.0264,.0323)-.065*gs2(l,501.1,.0490,.0382));Y+=B*(.821*gs2(l,568.8,.0213,.0247)+.286*gs2(l,530.9,.0613,.0322));Z+=B*(1.217*gs2(l,437,.0845,.0278)+.681*gs2(l,459,.0385,.0725));}
  return[max(3.2406*X-1.5372*Y-.4986*Z,Y*1e-4),max(-.9689*X+1.8758*Y+.0415*Z,Y*1e-4),max(.0557*X-.2040*Y+1.0570*Z,Y*1e-4),Y];}
const SUNRGB=planckRGB(5772);
/* 온도 T인 별의 빛: 지구에서 본 해의 밝기를 1로 (F = 지구가 받는 에너지에 견준 값). 붉은 별은 같은 에너지라도 눈에 보이는 빛이 적음 */
function starRGB(T,F){const c=planckRGB(T),k=F*pow(5772/T,4)/SUNRGB[3]*1.0;return[c[0]*k,c[1]*k,c[2]*k];}
/* 눈의 색 적응: 가장 센 빛의 색을 k만큼 흰색으로 받아들임 */
function adapt(c,k){const l=.2126*c[0]+.7152*c[1]+.0722*c[2]||1,q=c.map(x=>pow(max(x/l,1e-3),-k)),m=.2126*q[0]*c[0]/l+.7152*q[1]*c[1]/l+.0722*q[2]*c[2]/l;return q.map(x=>x/m);}

/* ---------- 대기 ----------
   기체의 레일리 산란 세기 (같은 수의 공기 분자에 견준 값, 굴절률로 계산) */
const RAYL={N2:1.0,O2:.88,CO2:2.5,CH4:2.2,H2:.227,He:.0144,H2O:.75,Ar:.93,CO:1.33,SO2:5.2,Na:1,SiO:3},MASS={N2:28.01,O2:32,CO2:44.01,CH4:16.04,H2:2.016,He:4.003,H2O:18.02,Ar:39.95,CO:28.01,SO2:64.07,Na:23,SiO:44.1};
const TAU_AIR=[.0464,.1085,.2648],N_AIR=C_.atm/(28.96*C_.amu*C_.g0); /* 지구 대기 한 기둥의 산란 두께 (680, 550, 440 nm)와 분자 수 */
function mkAtm(a,R,g,alb,rho,z0){ /* a = {P, T, mix:{기체: 몫}, dust:{tau,H,w:[],g:[]}, o3, cloud:{z,dz,tau:[산란],abs:[흡수]}} */
  if(!a||!(a.P>1))return null;let mu=0,ry=0;for(const k in a.mix){mu+=a.mix[k]*MASS[k];ry+=a.mix[k]*RAYL[k];}const H=C_.Rg*a.T/(mu*1e-3*g),N=a.P/(mu*C_.amu*g),dp=exp(-(z0||0)/H),bR=TAU_AIR.map(t=>t*N/N_AIR*ry/H*dp),rho0=a.P*mu*1e-3/(C_.Rg*a.T);
  const d=a.dust||{tau:0,H,w:[1,1,1],g:[.7,.7,.7]},Hd=max(d.H,1),bMe=[0,1,2].map(i=>d.tau*(d.c?d.c[i]:1)/Hd*exp(-(z0||0)/Hd)),bMs=bMe.map((x,i)=>x*d.w[i]),oz=a.cloud?[a.cloud.z,a.cloud.dz]:[25e3,15e3],bC=a.cloud?a.cloud.tau.map(t=>t/a.cloud.dz):[0,0,0],bO=a.cloud?a.cloud.abs.map(t=>t/a.cloud.dz):a.o3?[.65e-6,1.881e-6,.085e-6].map(x=>x*a.o3):[0,0,0];
  const top=max(H*min(11.5,max(6,log(max(bR[2],bMe[2])*H/2e-6))),a.cloud?oz[0]+oz[1]*1.2:0,a.o3?42e3:0,d.tau>0?Hd*9:0),NZ=56,NM=72,zs=[...Array(NZ)].map((_,i)=>top*pow(i/(NZ-1),2)),mus=[...Array(NM)].map((_,j)=>{const u=j/(NM-1)*1.775-.775;return clamp(sign(u)*u*u,-1,1);});
  const de=z=>[exp(-z/H),exp(-z/Hd),max(0,1-abs(z-oz[0])/oz[1])],ext=(z,c)=>{const q=de(z);return bR[c]*q[0]+bMe[c]*q[1]+(bC[c]+bO[c])*q[2];};
  const TR=new Float32Array(NZ*NM*4),MS=new Float32Array(NZ*NM*4),AM=new Float32Array(NM*4),Rt=R+top;
  for(let j=0;j<NM;j++)for(let i=0;i<NZ;i++){const z=min(zs[i],top*.9999),r0=R+z,m=mus[j],b2=r0*r0*(1-m*m),tm=-r0*m+sqrt(max(Rt*Rt-b2,0)),o=(i*NM+j)*4;let f=1;if(m<0){const b=sqrt(b2),tc=-r0*m;f=ss(0,1,.5+(b-R)/(2*max(tc*rho,1)));}
    const s=[0,0,0];if(f>0){const n=m<.12?56:28,pw=m<.12?1:1.8;let u0=0;for(let k=1;k<=n;k++){const u1=pow(k/n,pw),t=(u0+u1)/2*tm,dt=(u1-u0)*tm,q=t*(2*r0*m+t),zz=max((z*(r0+R)+q)/(sqrt(r0*r0+q)+R),0),e=de(zz);for(let c=0;c<3;c++)s[c]+=(bR[c]*e[0]+bMe[c]*e[1]+(bC[c]+bO[c])*e[2])*dt;u0=u1;}}
    for(let c=0;c<3;c++)TR[o+c]=f*exp(-min(s[c],80));TR[o+3]=1;}
  /* 여러 번 산란한 빛: 높이마다의 평균 세기 J를 에딩턴 근사로 품 (3중 대각 행렬) */
  const A=new Float64Array(NZ),B=new Float64Array(NZ),Cc=new Float64Array(NZ),Dd=new Float64Array(NZ),g4=4*PI/3;
  for(let j=0;j<NM;j++){const m=mus[j];for(let c=0;c<3;c++){const al=alb[c],Tz=i=>TR[(i*NM+j)*4+c];let pD=0,pG=0;
      for(let i=0;i<NZ;i++){const z=zs[i],w=(i<NZ-1?(zs[i+1]-z)/2:0)+(i>0?(z-zs[i-1])/2:0),e=de(z),bs=bR[c]*e[0]+bMs[c]*e[1]+bC[c]*e[2],ba=(bMe[c]-bMs[c])*e[1]+bO[c]*e[2],q=bs*Tz(i)*w,a0=4*PI*ba*w;let D=0,G=0;
        if(i<NZ-1){const z2=(z+zs[i+1])/2,e2=de(z2),b1=bR[c]*e2[0]+bC[c]*e2[2]+bO[c]*e2[2],b2=bMe[c]*e2[1],gs=d.g[c]*bMs[c]*e2[1],bt=max(b1+b2-gs,1e-12);D=g4/(bt*(zs[i+1]-z));G=m*gs*(Tz(i)+Tz(i+1))/2/bt;}
        A[i]=-pD;Cc[i]=-D;B[i]=D+pD+a0;Dd[i]=q+G-pG;if(i===0){B[i]+=2*PI*(1-al)/(1+al);Dd[i]+=2*al*max(m,0)*Tz(0)/(1+al);}if(i===NZ-1)B[i]+=2*PI;pD=D;pG=G;}
      for(let i=1;i<NZ;i++){const w=A[i]/B[i-1];B[i]-=w*Cc[i-1];Dd[i]-=w*Dd[i-1];}let J=0;for(let i=NZ-1;i>=0;i--){J=(Dd[i]-(i<NZ-1?Cc[i]*J:0))/B[i];MS[(i*NM+j)*4+c]=max(J,0);}
      const F0=2/(1+al)*(-(1-al)*PI*J+al*max(m,0)*Tz(0));AM[j*4+c]=max(PI*J-F0/2,0);}}
  return{P:a.P,T:a.T,H,mu,rho:rho0,bR,bMe,bMs,bC,bO,oz,gm:d.g,Hd,top,NZ,NM,TR,MS,AM,mus,tauR:bR.map(b=>b*H),
    amb(m){const u=clamp(((sign(m)*sqrt(abs(m))+.775)/1.775)*(NM-1),0,NM-1.001),i=u|0,f=u-i;return[0,1,2].map(c=>AM[i*4+c]*(1-f)+AM[i*4+4+c]*f);},
    tr(z,m){const u=clamp(((sign(m)*sqrt(abs(m))+.775)/1.775)*(NM-1),0,NM-1.001),v=clamp(sqrt(max(z,0)/top)*(NZ-1),0,NZ-1.001),i=u|0,k=v|0,f=u-i,h=v-k;return z>=top?(m<-sqrt(max(0,1-pow(R/(R+z),2)))?[0,0,0]:[1,1,1]):[0,1,2].map(c=>(TR[(k*NM+i)*4+c]*(1-f)+TR[(k*NM+i+1)*4+c]*f)*(1-h)+(TR[((k+1)*NM+i)*4+c]*(1-f)+TR[((k+1)*NM+i+1)*4+c]*f)*h);}};}
/* ---------- 큰 지형: 3D 그림의 지도와 같은 무늬에서 만든 높이(m)와 산지의 정도(0~1) ---------- */
/* 지구의 산맥과 고원: 경도, 위도, 동서 반너비와 남북 반너비(위도 1° = 111 km를 단위로), 평균 높이(m), 험한 정도(0~1) */
const ELEV=[[88,33.5,13,4.2,4500,.32],[75.2,35.7,3.4,2,4750,1],[78.5,31.2,2.6,1.4,4300,1],[83,29.2,2.8,1.2,4200,1],[87.5,28.3,2.8,1.1,4500,1],[92.5,28.6,3,1.2,4100,.95],[97,30,2.6,3,4000,.85],[72.5,37.5,3.4,2.6,3900,.9],[80,42,6.5,1.6,3700,.88],[89,48,5,2.2,1900,.6],[104,46.5,8,4,1300,.2],[98,37.5,5,1.6,3700,.6],[139,63,9,6,750,.45],[100,66,9,6,480,.22],[53,32,6,4,1400,.45],[48.5,34,3.5,1.6,1700,.6],[36,39,6,2,1150,.42],[43.5,40.2,3,1.6,1800,.55],[44,42.7,3.4,.8,1900,.95],[45,24,7,6,750,.12],[43.8,16,1.6,3,1900,.6],[77,17,3.4,5,520,.16],[102.5,26.5,4.5,3.6,1900,.55],[113,26,6,3.5,380,.32],[101,20,4,3.5,650,.42],[107,16,1.3,3.6,650,.45],[128.5,37.7,.9,2.2,430,.27],[126,41.6,2.5,1.4,900,.35],[138,36.2,2,1.2,950,.62],[142.6,43.4,1.3,1.1,500,.45],[159,56,1.4,3,850,.6],[141,-5.2,6,1.1,1900,.85],[101.2,-1,1,4,700,.5],[115,1.5,2.4,2.4,600,.42],
[7.2,45.6,1.4,1,1900,.80],[10.2,46.6,2,.8,1900,.72],[13.3,47.1,1.6,.7,1500,.62],[.6,42.6,1.9,.6,1400,.55],[-4,40.4,4,2.4,720,.24],[13.6,42.4,1.6,1.4,700,.42],[20.5,42.4,3,2.2,850,.45],[24.6,46.6,3,1.4,650,.40],[8.4,61.4,2.2,2.2,1050,.42],[17,67.2,2,2.6,750,.45],[-4.6,57,1.2,1,400,.34],[59.3,61,1.2,7,420,.34],[3,45,1.4,1,760,.3],[-18.5,64.8,2.4,1,600,.4],
[38.6,10.6,3.6,4,2350,.60],[34,-2,5,6,1250,.18],[37,-1.8,1.6,2,1150,.50],[24,-24,8,8,1050,.10],[29.2,-29,1.3,1.8,1900,.55],[-4.5,32.4,5,1.1,1400,.60],[6,23.3,2.4,1.8,1000,.45],[17.8,20.6,2,1.7,950,.5],[13,22,20,7,420,.05],[11,6.4,1.8,1.8,850,.4],[16.5,-13.5,3,3,1200,.12],[47,-19,1.3,4,950,.32],
[-78.4,-1,1.3,3,2900,.75],[-77,-9.6,1.5,3.6,3500,.85],[-71.5,-15,2,2.4,4000,.65],[-67.6,-19.5,2.6,3.4,3900,.42],[-68.3,-26,1.6,3.6,3800,.62],[-70,-32.6,1,2.8,3500,.90],[-71.2,-39,.9,4,1400,.62],[-73,-48,1,4,1200,.72],[-75.4,5,2,3,1700,.65],[-45,-17,6,6,720,.18],[-62,4.6,4,2,550,.24],[-69,-44,2.6,5,520,.10],[-106.4,39.3,2.2,2.6,2800,.55],[-110,44,2.8,2.5,2200,.55],[-116.4,51,1.9,3.4,1750,.65],[-111,36.6,2.6,2.4,1850,.30],[-116.6,39.6,2.8,3,1650,.40],[-118.9,37.4,.8,1.7,2300,.65],[-121.6,46,.8,3.4,1050,.58],[-126.5,53.5,1.8,3.4,1250,.68],[-150.5,62.9,3.6,.9,1800,1],[-140.3,60.6,2.2,.9,2000,1],[-152,68,6.5,.9,950,.5],[-135,63,4.5,3,900,.4],[-106,26.4,1.8,3.8,2000,.5],[-101,21,3.6,2.3,1950,.36],[-90,14.9,1.8,.8,1300,.55],[-102.5,40,3.4,7,1000,.04],[-80,37.6,1.6,3.4,560,.32],[-65,55,4.6,4,480,.18],[-70,69,3,3,650,.42],
[149.6,-30,1.6,8,620,.28],[148.4,-36.4,1.1,.9,1100,.42],[128,-25,9,6,380,.06],[170.4,-43.6,1.3,1,1200,.78],[176,-39.2,1,1,560,.4]];
/* 화성: 남북 경계의 위도(경도마다), 큰 화산(경도, 위도, 꼭대기 높이, 바닥 반지름(도), 분화구 반지름(도), 바닥 높이). 꼭대기 값은 지도의 칸(21 km)에 뭉개지는 몫을 더한 것 */
const MB=[[-180,0],[-150,4],[-130,12],[-110,34],[-90,38],[-75,30],[-60,20],[-45,9],[-30,11],[-15,27],[0,38],[20,41],[45,42],[60,38],[75,24],[90,11],[105,7],[120,2],[135,-2],[150,-6],[165,-5],[180,0]],VOLC=[[-133.8,18.65,24400,5.1,.68,1500],[-104.1,11.9,20200,3.9,.5,7000],[-113,1.5,16900,3.2,.75,6500],[-120.1,-8.4,20900,4,.95,7000],[147.2,25,15600,2.6,.12,1500]];
/* 두 방향 사이의 각(도) */
const ang=(x,y,z,lo,la)=>{const a=la*PI/180,b=lo*PI/180;return acos(clamp(x*cos(a)*cos(b)+y*sin(a)+z*cos(a)*sin(b),-1,1))*180/PI;};
function relief(o,W,H,w){const {fb,rng:rg,geo:g}=GX,k=o.k,s=o.seed|0,R=rg(s*7+13),sx=R()*50,sy=R()*50,sz=R()*50,D=new Float32Array(W*H*2),hs_=w.Hs;let f;
  const spots=g.spots,ss_=ss;
  if(k==='earth'){const L1=new Float32Array(W*H);for(let j=0,p=0;j<H;j++){const la=90-(j+.5)/H*180,a=la*PI/180,cl=cos(a),y=sin(a);for(let i=0;i<W;i++,p++){const lo=(i+.5)/W*360,b=lo*PI/180,x=cl*cos(b),z=cl*sin(b),n1=fb(x*22,y*22,z*22,3),n2=fb(x*22+9,y*22,z*22+5,2);L1[p]=g.landAt(((lo+n1*2.2+540)%360)-180,clamp(la+n2*1.6,-90,90));}}
    /* 해안에서 떨어진 정도: 땅 지도를 넓게 번지게 해 대륙붕과 해안 평야를 만듦 */
    const blur=(r,A1)=>{const B1=new Float32Array(W*H);for(let t=0;t<3;t++){for(let j=0;j<H;j++){let s=0;for(let i=-r;i<=r;i++)s+=A1[j*W+(i+W)%W];for(let i=0;i<W;i++){B1[j*W+i]=s/(2*r+1);s+=A1[j*W+(i+r+1)%W]-A1[j*W+(i-r+W)%W];}}const T=new Float32Array(W*H);for(let i=0;i<W;i++){let s=0;for(let j=-r;j<=r;j++)s+=B1[clamp(j,0,H-1)*W+i];for(let j=0;j<H;j++){T[j*W+i]=s/(2*r+1);s+=B1[clamp(j+r+1,0,H-1)*W+i]-B1[clamp(j-r,0,H-1)*W+i];}}A1=T;}return A1;},A1=blur(4,L1),N1=blur(1,L1);
    /* 산맥과 고원은 실제 평균 높이와 험한 정도를 옮긴 표(ELEV)로 정함 */
    f=(x,y,z,lo,la,q,p)=>{const L=L1[p],F=A1[p],F1=N1[p],v=fb(x*7+3,y*7,z*7,5),cl=cos(la*PI/180),ic=la<-62||spots([[-41,72,14,10,1.6]],lo,la)>.4?1:0;let h=0,m=0;
      for(const e of ELEV){let d=lo-e[0];if(d>180)d-=360;else if(d<-180)d+=360;const a=d*cl/e[2],b=(la-e[1])/e[3],r=a*a+b*b;if(r<2){const w=exp(-r*r);h+=pow(e[4]*w,4);m+=pow(e[5]*w,4);}}
      h=pow(h,.25)*(1+v*.30);m=pow(m,.25);const pl=(la<-62?(lo>-20&&lo<165?3700:1600):ic?2700:95)*(1+v*(ic?.25:1.1));
      q[0]=(L-.5)*60+(L>.5?ss_(.45,.95,F)*pl+ss_(.50,.86,F1)*(ic?0:h):-70*ss_(.55,.3,F)-3800*ss_(.36,.05,F)*(1+v*.4));q[1]=clamp(max(m,.01+.06*clamp(v*1.6+.25,0,1)),0,1)*ss_(.42,.80,F1)*(1-ic*.93);};}
  else if(k==='terra'){const lv=o.sea==null?.55:o.sea;f=(x,y,z,lo,la,q)=>{const a=fb(x*1.2+sx,y*1.2+sy,z*1.2,3),e=fb(x*1.35+a*.9+sz,y*1.35+a*.6,z*1.35+sx,7)*1.15+.5,v=fb(x*8+sy,y*8,z*8,4),h=(e-lv)/(1-lv+.05);q[0]=h>0?h*hs_*.42+v*hs_*.03*ss_(0,.15,h):-70*ss_(0,.05,-h)-3900*ss_(.03,.45,-h);q[1]=ss_(.16,.5,h+v*.35);};}
  else if(k==='rock'){const dn=o.cr==null?.62:o.cr,K=2400*pow(w.R/1.737e6,.3);f=(x,y,z,lo,la,q)=>{const v=fb(x*2.1+sx,y*2.1+sy,z*2.1,5),u=fb(x*13,y*13+sz,z*13,3);let h=v*.9+u*.3;for(const [F,W_] of [[4.2,.9],[9.5,.5],[21,.26]])h+=g.craters(x,y,z,F,s,dn)[0]*W_*.6;let m=clamp(.42+v*1.5,0,1);if(o.moon){m=clamp(spots(g.MARE,lo,la)*1.5+v*.7-.12,0,1);
        /* 달: 뒷면이 앞면보다 평균 1.9 km 높음. 남극·에이트켄 분지와 그 북동쪽의 가장 높은 땅 */const r=ang(x,y,z,-169,-53)/33,t=ang(x,y,z,-159,6)/20,b=-1900*x+h*K*1.2+4600*exp(-t*t)-6300*exp(-r*r*r*r);q[0]=b*(1-m)+(-2300+v*500)*m;q[1]=1-m;return;}q[0]=h*K*(1-m*.45)-m*K*.35;q[1]=1-m;};}
  else if(k==='mars')f=(x,y,z,lo,la,q)=>{const v=fb(x*3+sx,y*3,z*3,5),u=fb(x*15,y*15,z*15+sz,3),r=g.craters(x,y,z,8,s,.4)[0],r2=g.craters(x,y,z,19,s,.5)[0];let h=v*.7+u*.18+r*.20+r2*.09,m=ss_(.02,.4,v+u*.4);
      if(!o.real){q[0]=h*hs_*.33;q[1]=clamp(m,0,1);return;}
      /* 화성: 낮고 매끈한 북쪽 평원과 높고 거친 남쪽 고원(차이 약 5 km), 타르시스 고원과 화산, 헬라스 분지, 마리네리스 협곡. 높이는 화성 기준면에서 잰 값(m) */
      let i=1;while(i<MB.length-1&&MB[i][0]<lo)i++;const p=MB[i-1],n=MB[i],bd=lerp(p[1],n[1],ss(p[0],n[0],lo)),S_=1-ss(-5.5,5.5,la-bd+v*14+u*5);
      let H=lerp(-3700-1100*ss(20,70,la)+2300*ss(79,84,la),1300+1500*ss(-15,-75,la),S_)+h*lerp(500,1500,S_);
      const T=(ang(x,y,z,-104,-4)/31)**2;H+=5300*exp(-T);H+=5600*exp(-((ang(x,y,z,-110,40.5)/9)**2))+3300*exp(-((ang(x,y,z,147,25)/12)**2));
      for(const [lo0,la0,fl,r0,r1] of [[70,-43,-7000,11,21],[-43,-50,-2700,6,12],[88,12.5,-3700,7,12]]){const d=ang(x,y,z,lo0,la0)+v*4;H=lerp(H,fl+u*500,1-ss(r0,r1,d));H+=700*exp(-(((d-r1*1.18)/(r1*.25))**2));}
      const vm=exp(-(((la+9+.10*(lo+70)+v*9+u*4)/1.7)**2))*ss(-98,-84,lo)*ss(-34,-50,lo)*clamp(.85+u*.8,0,1);H=lerp(H,-4300,vm);m=max(m*lerp(.10,1,S_),vm*.5);
      for(const [lo0,la0,pk,r0,rc,bs] of VOLC){const d=ang(x,y,z,lo0,la0);if(d<r0){H=max(H,bs+(pk-bs)*pow(1-d/r0,.92))-2600*(1-ss(rc*.75,rc,d));m*=.06+.5*ss(r0*.86,r0,d);}}
      q[0]=H;q[1]=clamp(m,0,1);};
  else if(k==='ice')f=(x,y,z,lo,la,q)=>{const v=fb(x*2.2+sx,y*2.2,z*2.2,5),r=g.craters(x,y,z,11,s,.25)[0];q[0]=(v*.9+r*.15)*min(hs_*.16,1600);q[1]=ss_(.05,.35,v);};
  else if(k==='desert')f=(x,y,z,lo,la,q)=>{const v=fb(x*2.4+sx,y*2.4,z*2.4,6),r=g.craters(x,y,z,9,s,.22)[0];q[0]=(v*1.2+r*.18)*hs_*.3;q[1]=ss_(-.02,.3,v);};
  else if(k==='lava')f=(x,y,z,lo,la,q)=>{const a=fb(x*1.7+sx,y*1.7,z*1.7,3),v=fb(x*4+a,y*4,z*4+sz,5),c=pow(g.rdg(x*3.4+a*1.5,y*3.4+a,z*3.4+sy,4),7)*2.2;q[0]=(v*1.1-c*.35)*hs_*.22;q[1]=ss_(.05,.4,v);};
  else f=(x,y,z,lo,la,q)=>{const v=fb(x*1.8+sx,y*1.8+sy,z*1.8,5),u=fb(x*5+sz,y*5,z*5,4);q[0]=(v*1.1+max(0,v-.12)*3)*hs_*.22+u*hs_*.04;q[1]=ss_(.14,.36,v);};
  const q=[0,0],M={W,H,D,j:0,rows(j1){for(let j=M.j,p=j*W*2;j<j1&&j<H;j++){const la=90-(j+.5)/H*180,a=la*PI/180,cl=cos(a),y=sin(a);for(let i=0;i<W;i++,p+=2){const lo=(i+.5)/W*360,b=lo*PI/180;q[0]=q[1]=0;f(cl*cos(b),y,cl*sin(b),lo>180?lo-360:lo,la,q,p>>1);D[p]=q[0];D[p+1]=q[1];}}M.j=min(j1,H);return M.j>=H;}};
  return M;}
/* 부드러운 읽기 (3차 B-스플라인, 셰이더의 bic()와 같은 식) */
const bsp=t=>{const u=1-t;return[u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
function macAt(M,n){const {W,H,D}=M,l=hypot(n[0],n[1],n[2]),u=atan2(n[2],n[0])/TAU*W-.5,v=(.5-asin(clamp(n[1]/l,-1,1))/PI)*H-.5,i=floor(u),j=floor(v),a=bsp(u-i),b=bsp(v-j);let e=0,m=0;for(let y=0;y<4;y++){const J=clamp(j-1+y,0,H-1)*W;for(let x=0;x<4;x++){const p=(J+((i-1+x)%W+W)%W)*2,w=a[x]*b[y];e+=D[p]*w;m+=D[p+1]*w;}}return[e,m];}

/* ---------- 천체 하나의 땅: 종류별 거칠기 ---------- */
const KIND={terra:0,earth:0,desert:1,mars:2,rock:3,ice:4,venus:5,lava:6};
const NL=14,S0=.1;
const landHs=c=>min(9000*C_.g0/c.g,c.R*.03);
function mkLand(c,mac){const k=c.look.k,kd=KIND[k],R=c.R,g=c.g,w={kd,R,Hs:landHs(c),mac},Hs=w.Hs;
  const l0=2.4*TAU*R/1024,K=min(KM,ceil(log(l0/.22)/log(2))),r=rng(4177),rot=()=>{const u=r()*TAU,z=r()*2-1,a=r()*TAU,s=sqrt(1-z*z),x=s*cos(u),y=s*sin(u),C=cos(a),S=sin(a),t=1-C;return[t*x*x+C,t*x*y-S*z,t*x*z+S*y,t*x*y+S*z,t*y*y+C,t*y*z-S*x,t*x*z-S*y,t*y*z+S*x,t*z*z+C];};
  /* 표: 파장(m) → 기울기의 세기 (평지, 산지) */
  const T={0:[[1e5,.0025,.008],[3e4,.010,.040],[1e4,.018,.085],[2500,.035,.145],[500,.05,.125],[80,.045,.115],[12,.03,.10],[2,.035,.09],[.3,.05,.07]],1:[[2e4,.008,.06],[4e3,.012,.13],[500,.012,.12],[80,.006,.10],[12,.006,.08],[2,.012,.07],[.3,.02,.06]],2:[[2e4,.012,.14],[4e3,.018,.24],[500,.028,.22],[80,.030,.16],[12,.028,.11],[2,.035,.09],[.3,.05,.08]],
    3:[[2e4,.02,.07],[4e3,.03,.09],[500,.035,.08],[80,.035,.06],[12,.03,.045],[2,.03,.04],[.3,.04,.05]],4:[[2e4,.008,.02],[4e3,.014,.05],[500,.02,.08],[80,.03,.09],[12,.035,.08],[2,.03,.05],[.3,.03,.04]],5:[[2e4,.008,.04],[4e3,.012,.08],[500,.016,.08],[80,.02,.07],[12,.03,.06],[2,.05,.06],[.3,.04,.05]],6:[[2e4,.010,.10],[4e3,.016,.2],[500,.024,.2],[80,.03,.15],[12,.04,.10],[2,.05,.08],[.3,.05,.06]]}[kd];
  const at=(l,i)=>{const x=log(l);if(l>=T[0][0])return T[0][i];for(let j=1;j<T.length;j++)if(l>=T[j][0]){const a=log(T[j][0]),b=log(T[j-1][0]);return lerp(T[j][i],T[j-1][i],(x-a)/(b-a));}return T[T.length-1][i];};
  w.K=K;w.lam=[];w.rot=[];w.amp=[];let sum=0;for(let i=0;i<K;i++){const l=l0/pow(2,i);w.lam.push(l);w.rot.push(rot());const gf=pow(clamp(C_.g0/g,.3,2.4),kd===3||kd===2?0:clamp(log(l/500)/log(12),0,1)),ap=min(at(l,1)*l,Hs*.10),am=min(at(l,2)*l*gf,Hs*.30); /* 큰 산일수록 높이가 1/g에 비례하고, 작은 비탈의 기울기는 중력과 거의 무관함 */let cr=0;if(kd===3)cr=l<3?.35:.72;else if(kd===2)cr=l>2000?.34:l>60?.20:.07;w.amp.push([ap,am,l,cr]);sum+=am;}
  let lo=1e9,hi=-1e9;for(let i=0;i<w.mac.D.length;i+=2){const v=w.mac.D[i];if(v<lo)lo=v;if(v>hi)hi=v;}w.lo=lo;w.hi=hi+Hs*.35;w.rng=(hi-lo)+sum*2+(kd===3||kd===2?5000:1000);
  const ik=l=>clamp(round(log(l0/l)/log(2)),0,K-1);w.sea=kd===0;w.Dt=15000*1.62/g; /* 단순 분화구와 복합 분화구의 경계 지름 ∝ 1/g (달 15 km) */
  w.P=kd===0?[220,9,w.amp.slice(0,9).reduce((a,b)=>a+b[1],0)*.127,1]:kd===1?[ik(900),0,min(70*C_.g0/g,140),Hs*.35]:kd===2?[0,.55,200,Hs*.3]:kd===3?[0,.25,600,Hs*.3]:kd===4?[min(260,Hs*.03),0,0,0]:kd===5?[.35,0,0,Hs*.05]:[ik(700),clamp(c.look.hot==null?.5:c.look.hot,0,1),lo+(hi-lo)*(.18+.30*clamp(c.look.hot||.5,0,1)),Hs];
  return w;}
/* ---------- 발밑의 잔무늬 (이어 붙일 수 있는 그림 일곱 장) ---------- 0 자갈 섞인 흙 · 1 모래 물결 · 2 바위 · 3 눈과 얼음 · 4 풀밭 · 5 굳은 용암 · 6 낙엽 */
const G_TILE=G_HEAD+`uniform float uSz;uniform int uLy;out vec4 o;
uint h2(ivec2 p,uint s){uint h=uint(p.x)*0x8da6b343u^uint(p.y)*0xd8163841u^s*0x9e3779b9u;h^=h>>13;h*=0x5bd1e995u;h^=h>>15;h*=0x27d4eb2du;h^=h>>14;return h;}
float vn(vec2 p,int per,uint s){vec2 i=floor(p),f=p-i;ivec2 c=ivec2(i);f=f*f*f*(f*(f*6.-15.)+10.);
#define HV(a,b) float(h2(ivec2(((c.x+a)%per+per)%per,((c.y+b)%per+per)%per),s)&65535u)/65535.
  return mix(mix(HV(0,0),HV(1,0),f.x),mix(HV(0,1),HV(1,1),f.x),f.y)*2.-1.;}
float fb(vec2 u,int p,int n,uint s){float a=0.,w=.5;for(int i=0;i<n;i++){a+=vn(u*float(p),p,s+uint(i))*w;p*=2;w*=.5;}return a;}
/* 돌멩이: 칸마다 하나, 크기는 작은 것이 많음 */
vec2 wo(vec2 u,int p,uint s,out float id){vec2 x=u*float(p),i=floor(x),f=x-i;float d1=9.,d2=9.;id=0.;for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){ivec2 c=ivec2(i)+ivec2(a,b);uint h=h2(ivec2((c.x%p+p)%p,(c.y%p+p)%p),s);vec2 q=vec2(a,b)+vec2(h&1023u,(h>>10)&1023u)/1023.*.8+.1-f;float d=length(q);if(d<d1){d2=d1;d1=d;id=float(h>>20)/4095.;}else if(d<d2)d2=d;}return vec2(d1,d2);}
float peb(vec2 u,int p,uint s,float dn,float sz){float id;vec2 w=wo(u,p,s,id);if(id>dn)return 0.;float r=sz*(.35+.65*pow(id/dn,2.)),d=w.x/r;return d<1.?sqrt(1.-d*d*.85)*r:0.;}
float ht(vec2 u,out float v){float id;v=.5;
  if(uLy==0){float a=fb(u,12,6,1u)*.015,b=peb(u,26,11u,.14,.42)/26.*.9+peb(u,48,12u,.34,.44)/48.+peb(u,96,13u,.5,.46)/96.*1.1;v=.47+fb(u,16,5,5u)*.24+a*7.+b*8.;return a+b;}
  if(uLy==1){float w=fb(u,4,4,2u)*.055,y=(u.y+w+.02*sin(u.x*6.2831853))*14.,f=fract(y),r=f<.68?f/.68:(1.-f)/.32;r=r*r*(3.-2.*r);float g=fb(u,64,3,3u)*.0016;v=.5+r*.05+fb(u,40,4,6u)*.12;return r*.0125*(.7+.5*fb(u,3,2,8u))+g;}
  if(uLy==2){vec2 q=u+vec2(fb(u,4,4,7u),fb(u,4,4,8u))*.10;q=fract(q);float r=0.,w=.5;int p=4;for(int i=0;i<6;i++){float n=1.-abs(vn(q*float(p),p,30u+uint(i)))*2.2;r+=n*w;p*=2;w*=.52;}float bd=fb(vec2(u.x,fract(u.y+fb(u,3,4,9u)*.12)),3,2,12u),st=sin((u.y+fb(u,3,5,9u)*.10)*6.2831853*9.)*.5+.5;st=smoothstep(.2,.8,st);v=.5+r*.10+(st-.5)*.10+fb(u,24,4,5u)*.16;return r*.040+st*.012+fb(u,40,4,15u)*.004;}
  if(uLy==3){float a=fb(u,9,5,1u)*.010,g=fb(u,80,2,3u)*.0014;v=.5+fb(u,18,4,6u)*.05;return a+g;}
  if(uLy==4){ /* 위에서 내려다본 풀밭: 칸마다 잎 세 장이 서로를 덮음 */int N=uSz<300.?26:44;vec2 x=u*float(N);ivec2 c0=ivec2(floor(x));float hb=0.,sb=.24;for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){ivec2 c=c0+ivec2(a,b),w=((c%N)+N)%N;for(int k=0;k<3;k++){uint q=h2(w,200u+uint(k));float an=float(q&255u)/255.*6.2831853,L=1.+1.*float((q>>8)&255u)/255.,z=float((q>>16)&255u)/255.;
      vec2 r=x-vec2(c)-vec2(float((q>>24)&15u),float(q>>28))/15.,d=vec2(cos(an),sin(an));float t=dot(r,d)/L;if(t<=0.||t>=1.)continue;float e=abs(dot(r,vec2(-d.y,d.x))-.5*t*t*(z-.5)),wd=.105*(1.-t*.8);if(e<wd){float hh=z*.6+.4*t*(1.-.4*t);if(hh>hb){hb=hh;sb=.30+.30*z+.22*t-.07*e/wd;}}}}
    v=sb+fb(u,10,3,6u)*.12;return hb*.012;}
  if(uLy==6){int N=uSz<300.?15:22;vec2 x=u*float(N);ivec2 c0=ivec2(floor(x));float hb=0.,sb=.26+fb(u,40,3,6u)*.2;for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){ivec2 c=c0+ivec2(a,b),w=((c%N)+N)%N;for(int k=0;k<2;k++){uint q=h2(w,300u+uint(k));float an=float(q&255u)/255.*6.2831853,L=.55+.65*float((q>>8)&255u)/255.,z=float((q>>16)&255u)/255.;vec2 r=x-vec2(c)-vec2(float((q>>24)&15u),float(q>>28))/15.,d=vec2(cos(an),sin(an));float t=dot(r,d)/L,e=dot(r,vec2(-d.y,d.x))/L;if(abs(t)>=1.)continue;float wd=(.42+.10*sin(t*9.+z*20.))*(1.-t*t);if(abs(e)<wd){float hh=.25+z*.75+.18*e*e-.10*t*(z-.5);if(hh>hb){hb=hh;sb=.30+.42*fract(z*7.3)-.10*smoothstep(.05,.0,abs(e))-.05*step(.8,abs(e)/wd);}}}}v=sb;return hb*.010+fb(u,8,3,1u)*.004;}
  float a=fb(u,4,5,1u)*.02;vec2 q=u+vec2(fb(u,4,4,7u),fb(u,4,4,8u))*.09,w=wo(fract(q),6,31u,id);float cr=smoothstep(0.,.13,w.y-w.x),rp=sin((w.x*26.+fb(u,8,4,3u)*7.))*.0022;v=.5+(id-.5)*.12-(1.-cr)*.2+rp*18.;return a+(id*.03+rp)*cr-(1.-cr)*.01;}
void main(){vec2 u=gl_FragCoord.xy/uSz;float e=1./uSz,v,q,h=ht(u,v),hx=ht(fract(u+vec2(e,0)),q),hy=ht(fract(u+vec2(0,e)),q);vec2 s=vec2(hx-h,hy-h)/e;o=vec4(clamp(s*.5+.5,0.,1.),clamp(h*8.+.5,0.,1.),clamp(v,0.,1.));}`;
/* ---------- 엔진: 층, 카메라, 그리기 ---------- */
let W=null,S=null,Q=null,A=null,LV=[],GT={},FB={},probe=null,TM=0,TW=0,frameN=0;
const lSp=l=>S0*pow(2,l);
function quality(){const px=innerWidth*innerHeight,ph=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;return ph?{TN:256,NA:260,NR:260,tile:384,stars:4500,ph:1,maxPx:1.15e6}:{TN:512,NA:420,NR:360,tile:512,stars:9000,ph:0,maxPx:2.6e6};}
/* 필요한 셰이더만 만듦 (n = 땅, 구름, 별 표면) */
function initGL(n){vao0=gl.createVertexArray();anis=gl.getExtension('EXT_texture_filter_anisotropic');const a=(k,v,f)=>prog(k,v,f);
  if(n.land){a('height',G_FS,G_HEIGHT);a('shade',G_FS,G_SHADE);a('shadow',G_FS,G_SHADOW);a('land',G_LANDV,G_LANDF);a('tile',G_FS,G_TILE);if(n.rock){a('rock',G_ROCKV,G_ROCKF);a('rsh',G_RSHV,G_RSHF);}
    if(n.plant){a('leaft',G_FS,G_LEAFT);a('bake',G_BAKEV,G_BAKEF);a('tree',G_TREEV,G_TREEF);a('far',G_FARV,G_FARF);a('tsm',G_TSV,G_TSF);a('grs',G_GRSV,G_GRSF);}}
  if(n.exo)exoGL(n.exo,a);else if(n.star)a('sun',G_SKYV,G_SUN);else{a('lut',G_FS,G_LUT);a('sky',G_SKYV,G_SKY);a('star',G_STARV,G_STARF);}
  if(n.cl){a('cln',G_FS,G_CLN);a('cloud',G_SKYV,G_CLOUD);a('clt',G_SKYV,G_CLT);a('clc',G_SKYV,G_CLC);}
  if(!n.exo)a('mw',G_FS,G_MW);a('down',G_FS,G_DOWN);a('up',G_FS,G_UP);a('expo',G_FS,G_EXPO);a('fin',G_FS,G_FIN);a('fxaa',G_FS,G_FXAA);Q.lt=n.land?[['ao',G_AO],['aoc',G_AOC],...(n.plant&&n.air?[['shf',G_SHF],['shc',G_SHC]]:[])]:[];}
/* 틈새 그늘과 햇살 줄기의 셰이더는 첫 화면이 나온 뒤에 만들고, 준비되면 서서히 켬 (여는 시간이 늘지 않게) */
function lateGL(dt){const L=Q.lt;if(!L||!L.length||!(live||opts.test))return;if(!Q.lk){Q.lk=1;Q.lx=gl.getExtension('KHR_parallel_shader_compile');for(const [k,f] of L)prog(k,G_FS,f);if(!opts.test)return;}
  if(!Q.lr){Q.lw=(Q.lw||0)+1;if(opts.test||(Q.lx?L.every(([k])=>gl.getProgramParameter(P[k].p,Q.lx.COMPLETION_STATUS_KHR)):Q.lw>40)){Q.lr=1;Q.lf=opts.test?1:0;}return;}Q.lf=min(1,Q.lf+dt*1.5);}
/* 바뀌지 않는 그림과 격자 */
function initStatic(){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);if(W.land)initLand();if(W.c.rock)initRock();if(W.c.plant)initPlant();if(W.cl)initCloud();if(!W.c.sun){
  /* 별: 등급마다의 개수 N(<m) ∝ 10^(0.5 m) */
  const R=rng(911+(W.c.sky?W.c.sky.seed:0)),n=Q.stars,sp=new Float32Array(n*8);for(let i=0;i<n;i++){const z=R()*2-1,a=R()*TAU,q=sqrt(1-z*z),m=max(6.5+2*log(R()+1e-9)/2.302585,-1.4),c=planckRGB(3200+pow(R(),2.2)*17000),l=.2126*c[0]+.7152*c[1]+.0722*c[2];sp.set([q*cos(a),z,q*sin(a),clamp(3.2-m,0,5),c[0]/l,c[1]/l,c[2]/l,pow(10,-.4*m)],i*8);}
  Q.sv=gl.createVertexArray();gl.bindVertexArray(Q.sv);const bs=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bs);gl.bufferData(gl.ARRAY_BUFFER,sp,gl.STATIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);}gl.bindVertexArray(null);}
  if(!W.c.sun){GT.S0=tex(168,144,'h4');GT.S1=tex(168,144,'h4');FB.lut=fbo([GT.S0,GT.S1]);}GT.MW=tex(1024,512,'h4',{rep:2,lv:1});FB.mw=fbo([GT.MW]);to(FB.mw);const sk=W.c.sky||{seed:1,kind:'disk'};use('mw',{uSz:[1024,512],uSeed:sk.seed%97,uTy:sk.kind==='E'?2:sk.kind==='irr'?1:0});tri();GT.blk=tex(1,1,'rgba8',{data:new Uint8Array([0,0,0,255])});GT.b3=tex(1,1,'rg8',{d3:1,lay:1,lv:1});}
function initLand(){const N=Q.TN;Q.th=round(N*.09);Q.cov=N/2-Q.th-3;Q.sn=max(4,N>>5);
  GT.H=tex(N,N,'rgba8',{lay:NL,near:1});GT.N=tex(N,N,'n10',{lay:NL,lv:5});GT.C=tex(N,N,'rgba8',{lay:NL,lv:5});GT.S=tex(N,N,'r8',{lay:NL});GT.n0=tex(N,N,'n10',{lv:5});GT.c0=tex(N,N,'rgba8',{lv:5});FB.L=gl.createFramebuffer();FB.nc=fbo([GT.n0,GT.c0]);FB.mip=[1,2,3,4].map(m=>[GT.n0,GT.c0].map(t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.t,m);return f;}));FB.m0=[GT.n0,GT.c0].map(t=>fbo([t]).f);
  const tk=W.c.tile||[0,2],nd=new Set([tk[0],tk[1],2,...(tk[0]===4?[0,3]:[]),...(W.c.plant&&W.c.plant.H>0?[6]:[])]); const T=Q.ph&&nd.size>3?288:Q.tile,nl=7;GT.D=tex(T,T,'rgba8',{lay:nl,lv:floor(log(T)/log(2))+1,rep:1});gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);/* 이 천체의 땅이 쓰는 무늬만 만듦 */
  for(let i=0;i<nl;i++){if(!nd.has(i))continue;gl.bindFramebuffer(gl.FRAMEBUFFER,FB.L);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,GT.D.t,0,i);gl.viewport(0,0,T,T);use('tile',{uSz:T,uLy:i});tri();}gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,GT.D.t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  /* 방사형 격자: 가까울수록 촘촘함, 먼 고리부터 그림 */
  const na=Q.NA,nr=Q.NR,v=new Float32Array((na+1)*(nr+1)*2),ix=new Uint32Array(na*nr*6);let p=0;for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){v[p++]=i/na;v[p++]=j/nr;}p=0;for(let j=nr-1;j>=0;j--)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+na+1;ix[p++]=a;ix[p++]=a+1;ix[p++]=b;ix[p++]=b;ix[p++]=a+1;ix[p++]=b+1;}
  Q.vao=gl.createVertexArray();gl.bindVertexArray(Q.vao);const bv=gl.createBuffer(),bi=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bv);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);Q.nIx=ix.length;gl.bindVertexArray(null);}
/* 구름의 입체 잡음 (이어 붙일 수 있는 64³ 그림) */
function initCloud(){const n=64;GT.N3=tex(n,n,'rg8',{d3:1,lay:n,lv:7,rep:1});FB.L3=gl.createFramebuffer();for(let i=0;i<n;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,FB.L3);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,GT.N3.t,0,i);gl.viewport(0,0,n,n);use('cln',{uSz:n,uZs:i});tri();}gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_3D,GT.N3.t);gl.generateMipmap(gl.TEXTURE_3D);}
/* 천체마다 달라지는 그림 */
function initWorld(){const c=W.c,a=W.atm;const m=c.maps;if(c.ring)GT.Ring=tex(c.ring.n,1,'srgb',{data:c.ring.d,mip:1});if(m){const d=new Uint8Array(m.d.buffer.slice(0));GT.Col=tex(m.w,m.h,'srgb',{data:d,rep:2});if(m.e){const e=new Uint8Array(m.w*m.h*4);for(let i=0;i<e.length;i+=4){e[i]=m.e[i];e[i+1]=m.e[i+1];e[i+2]=m.e[i+2];e[i+3]=255;}GT.Em=tex(m.w,m.h,'srgb',{data:e,rep:2});}if(m.c&&W.cl){const e=new Uint8Array(m.w*m.h*4);for(let i=0;i<m.c.length;i++)e[i*4]=m.c[i];GT.ClM=tex(m.w,m.h,'rgba8',{data:e,rep:2,mip:1});}}
  if(W.land){const M=W.land.mac;GT.Mac=tex(M.W,M.H,'h2',{data:M.D,rep:2});}
  if(a){GT.Tr=tex(a.NM,a.NZ,'h4',{data:a.TR});GT.Ms=tex(a.NM,a.NZ,'h4',{data:a.MS});GT.Am=tex(a.NM,1,'h4',{data:a.AM});}else{GT.Tr=GT.Ms=GT.Am=GT.blk;}}
function atmU(){const a=W.atm;return a?{tTr:GT.Tr,tMs:GT.Ms,tAm:GT.Am,uAt:[a.top,a.H,a.Hd,1],uBR:a.bR,uBMs:a.bMs,uBMe:a.bMe,uBO:a.bO,uBC:a.bC,uOz:a.oz,uGm:a.gm,uRp:W.c.R+W.z0,uZ0:W.z0}:{tTr:GT.blk,tMs:GT.blk,tAm:GT.blk,uAt:[1,1,1,0],uBR:[0,0,0],uBMs:[0,0,0],uBMe:[0,0,0],uBO:[0,0,0],uBC:[0,0,0],uOz:[25e3,15e3],uGm:[0,0,0],uRp:W.c.R+W.z0,uZ0:W.z0};}
/* ---- 층 ---- */
function anchor(){A={n:S.n.slice(),E:S.T1.slice(),N:S.T2.slice()};for(const v of LV)v.ok=false;probe=null;}
const camXY=()=>[W.c.R*dot(S.n,A.E),W.c.R*dot(S.n,A.N)];
function genLevel(v,l,cx,cy){const L=W.land,R=L.R,N=Q.TN,s=lSp(l),Zc=sqrt(R*R-cx*cx-cy*cy),Cn=[0,1,2].map(i=>A.E[i]*cx+A.N[i]*cy+A.n[i]*Zc),K=min(L.K,max(1,ceil(log(L.lam[0]/(2*s))/log(2))+1)),I=new Int32Array(KM*3),F=new Float32Array(KM*3),M=new Float32Array(KM*9),Wm=new Float32Array(KM*4);
  for(let k=0;k<L.K;k++){const r=L.rot[k],lm=L.lam[k];for(let i=0;i<3;i++){const q=(r[i*3]*Cn[0]+r[i*3+1]*Cn[1]+r[i*3+2]*Cn[2])/lm,f=floor(q);I[k*3+i]=f;F[k*3+i]=q-f;for(let j=0;j<3;j++)M[k*9+j*3+i]=r[i*3+j]/lm;}const a=L.amp[k];Wm.set([a[0],a[1],a[2],a[3]],k*4);}
  const tm=TAU*R/L.mac.W,ty=N*s<.45*tm,mc=macAt(L.mac,Cn),u={uKind:L.kd,uK1:K,uTay:ty?1:0,uEA:A.E,uNA:A.N,uUA:A.n,uCn:mul(Cn,1/R),uC:[cx,cy,Zc,R],uS:s,uTN:N,uI:I,uF:F,uA:M,uW:Wm,uP:L.P,uDt:L.Dt,uMac:GT.Mac};
  if(ty){const d=N*s*.5,at=(x,y)=>{const X=cx+x,Y=cy+y,Z=sqrt(R*R-X*X-Y*Y);return macAt(L.mac,[0,1,2].map(i=>A.E[i]*X+A.N[i]*Y+A.n[i]*Z));},px=at(d,0),mx=at(-d,0),py=at(0,d),my=at(0,-d),pp=at(d,d),mm=at(-d,-d);u.uQ0=[mc[0],(px[0]-mx[0])/(2*d),(py[0]-my[0])/(2*d),0];const xx=(px[0]+mx[0]-2*mc[0])/(2*d*d),yy=(py[0]+my[0]-2*mc[0])/(2*d*d);u.uQ1=[xx,(pp[0]+mm[0]-2*mc[0]-2*(xx+yy)*d*d)/(2*d*d),yy,0];u.uQ2=[mc[1],(px[1]-mx[1])/(2*d),(py[1]-my[1])/(2*d),0];}
  const fine=N*s<2500&&S.gh!=null;v.l=l;v.cx=cx;v.cy=cy;v.s=s;v.href=fine?S.gh:mc[0];v.range=fine?3000:L.rng*2;u.uHref=v.href;u.uRange=v.range;
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(vao0);gl.bindFramebuffer(gl.FRAMEBUFFER,FB.L);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,GT.H.t,0,v.k);gl.viewport(0,0,N,N);use('height',u);gl.drawArrays(gl.TRIANGLES,0,3);
  const c=W.c;to(FB.nc);use('shade',{tH:GT.H,tCol:GT.Col||GT.blk,uL:v.k,uKind:L.kd,uEA:A.E,uNA:A.N,uUA:A.n,uCn:mul(Cn,1/R),uC:[cx,cy,Zc,R],uS:s,uTN:N,uHref:v.href,uRange:v.range,uHasCol:GT.Col&&!c.flat?1:0,uC0:c.c0||[.2,.2,.2],uC1:c.c1||[.12,.10,.085],uC2:c.c2||[.22,.19,.16],uSn:c.snow||[1e9,0,0,0],uRed:c.red==null?.5:c.red,uVg:c.plant?[1,...c.plant.leaf]:[0,0,0,0],uHm:c.plant?c.plant.hm:0,uFb:plFb(mul(Cn,1/R))});gl.drawArrays(gl.TRIANGLES,0,3);
  for(const t of [GT.n0,GT.c0]){gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.generateMipmap(gl.TEXTURE_2D);}
  [GT.N,GT.C].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t.t);for(let m=0;m<5;m++){gl.bindFramebuffer(gl.FRAMEBUFFER,m?FB.mip[m-1][i]:FB.m0[i]);gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY,m,0,0,v.k,0,0,N>>m,N>>m);}});
  v.ok=true;v.sun=null;}
function lvU(){const [X,Y]=S.xy,N=Q.TN,a=new Float32Array(NL*4),b=new Float32Array(NL*4);for(let i=0;i<NL;i++){const l=S.lb+i,v=LV[((l%NL)+NL)%NL],ok=v.ok&&v.l===l,o=i*4;a.set(ok?[(X-v.cx)/v.s+N/2,(Y-v.cy)/v.s+N/2,1/v.s,v.href]:[-1e6,-1e6,1/lSp(l),0],o);b.set([v.k,ok?v.range:1,ok?1:0,lSp(l)],o);}
  return{tH:GT.H,uLv:a,uLw:b,uTN:N,uCov:Q.cov,uSb:lSp(S.lb)};}
function shadowLevel(i,v){const sd=S.sunP,sA=[dot(sd,A.E),dot(sd,A.N),dot(sd,A.n)],Zc=sqrt(W.c.R**2-v.cx**2-v.cy**2);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(vao0);gl.bindFramebuffer(gl.FRAMEBUFFER,FB.L);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,GT.S.t,0,v.k);gl.viewport(0,0,Q.TN,Q.TN);use('shadow',lvU());set({uL:v.k,uIL:i,uC:[v.cx,v.cy,Zc,W.c.R],uSA:sA,uCam:S.xy,uS:v.s,uRho:max(W.c.star.rho,.004),uRg:W.land.hi+500});gl.drawArrays(gl.TRIANGLES,0,3);v.sun=sd.slice();}
/* 필요한 층을 골라 몇 장씩 새로 계산 */
function levels(budget){const R=W.c.R,N=Q.TN;if(!A||dot(S.n,A.n)<.94)anchor();S.xy=camXY();const hg=max(S.h+S.eye-(S.gh==null?W.land.lo:S.gh),.5),lm=max(NL-1,ceil(log(2.3*R/(N*S0))/log(2)));S.lm=lm;let lb=clamp(floor(log(max(hg*.0022/S0,1))/log(2)),0,max(0,lm-NL+1));S.lb=lb;
  let n=0;for(let l=min(lb+NL-1,lm);l>=lb&&n<budget;l--){const v=LV[l%NL],s=lSp(l),q=s*Q.sn;if(v.ok&&v.l===l&&max(abs(S.xy[0]-v.cx),abs(S.xy[1]-v.cy))<Q.th*s)continue;let cx=round(S.xy[0]/q)*q,cy=round(S.xy[1]/q)*q;const rr=hypot(cx,cy),mx=R*.5;if(rr>mx){cx*=mx/rr;cy*=mx/rr;}genLevel(v,l,cx,cy);n++;for(let m=lb;m<l;m++)LV[m%NL].sun=null;if(l===lb+1||l===lb&&!probe)readProbe(v,l===lb&&!probe);}
  if(!probe)for(const q of [lb+1,lb]){const v=LV[q%NL];if(v.ok&&v.l===q){readProbe(v,true);break;}}
  /* 그림자: 해가 움직인 만큼만 돌아가며 다시 계산 */
  if(shOn()){let k=n?max(1,2-n):2;if(budget>9)k=NL;const c=[];for(let i=0;i<NL;i++){const v=LV[(lb+i)%NL];if(!v.ok||v.l!==lb+i)continue;const d=v.sun?1-dot(v.sun,S.sunP):9;if(d>4e-7)c.push([d,i,v]);}c.sort((a,b)=>b[0]-a[0]);for(let i=0;i<min(k,c.length);i++)shadowLevel(c[i][1],c[i][2]);}
  return n;}
/* 발밑 높이: 층 하나의 가운데를 읽어 옴 (첫 번째만 기다리고, 그 뒤로는 기다리지 않음) */
let pend=null;
function readProbe(v,sync){const n=2*(Q.th+10),o=(Q.TN-n)>>1;gl.bindFramebuffer(gl.FRAMEBUFFER,FB.L);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,GT.H.t,0,v.k);const P={cx:v.cx,cy:v.cy,s:v.s,n,href:v.href,range:v.range,d:new Uint8Array(n*n*4)};
  if(sync||!probe){gl.readPixels(o,o,n,n,gl.RGBA,gl.UNSIGNED_BYTE,P.d);probe=P;return;}
  if(pend){gl.deleteSync(pend.f);gl.deleteBuffer(pend.b);}const b=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,b);gl.bufferData(gl.PIXEL_PACK_BUFFER,P.d.length,gl.STREAM_READ);gl.readPixels(o,o,n,n,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);pend={b,P,f:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),t:0};gl.flush();}
function pollProbe(){if(!pend)return;const r=gl.clientWaitSync(pend.f,0,0);if(r===gl.TIMEOUT_EXPIRED&&++pend.t<40)return;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pend.b);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,pend.P.d);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteSync(pend.f);gl.deleteBuffer(pend.b);probe=pend.P;pend=null;}
function ground(X,Y){const p=probe;if(!p)return S.gh||0;const x=clamp((X-p.cx)/p.s+p.n/2-.5,0,p.n-1.001),y=clamp((Y-p.cy)/p.s+p.n/2-.5,0,p.n-1.001),i=x|0,j=y|0,f=x-i,g=y-j,h=(a,b)=>{const o=(b*p.n+a)*4,d=p.d;return((d[o]*65536+d[o+1]*256+d[o+2])/16777216-.5)*p.range+p.href;};return(h(i,j)*(1-f)+h(i+1,j)*f)*(1-g)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*g;}
/* ---------- 한 장면 그리기 ---------- */
function resize(){const w=innerWidth,h=innerHeight,d=min(devicePixelRatio||1,2);let k=d*Q.rs;k=min(k,sqrt(Q.maxPx/(w*h)));const cw=max(2,round(w*d)),ch=max(2,round(h*d));if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}const sw=max(2,round(w*k)),sh=max(2,round(h*k));if(FB.sc&&FB.sc.w===sw&&FB.sc.h===sh)return;
  for(const k_ of ['X','Z','L','E0','E1','Ca','Cb','C0','C1','Ao','Sf'])if(GT[k_])del(GT[k_]);for(const f of [FB.sc2,FB.cl,FB.c0,FB.c1,FB.ao,FB.sf])del(f);for(const f of [FB.sc,FB.ldr,FB.sky,...(FB.bl||[]),...(FB.bu||[]),FB.e0,FB.e1])del(f);for(const t of GT.B||[])del(t);for(const t of GT.B2||[])del(t);
  GT.X=tex(sw,sh,'h4');GT.Z={t:gl.createTexture(),g:gl.TEXTURE_2D};gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,GT.Z.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH24_STENCIL8,sw,sh);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);FB.sc=fbo([GT.X],GT.Z);if(W.cl||W.land)FB.sc2=fbo([GT.X]);if(W.land){GT.Ao=tex(max(2,sw>>1),max(2,sh>>1),'h2',{near:1});FB.ao=fbo([GT.Ao]);if(W.atm){GT.Sf=tex(max(2,sw>>2),max(2,sh>>2),'r8');FB.sf=fbo([GT.Sf]);}}if(W.cl){const cw_=max(2,round(sw*Q.ck)),ch_=max(2,round(sh*Q.ck));for(const k_ of ['Ca','C0','C1'])GT[k_]=tex(cw_,ch_,'h4');GT.Cb=tex(cw_,ch_,'h2');FB.cl=fbo([GT.Ca,GT.Cb]);FB.c0=fbo([GT.C0]);FB.c1=fbo([GT.C1]);S.clN=0;}
  GT.L=tex(sw,sh,'rgba8');FB.ldr=fbo([GT.L]);GT.B=[];FB.bl=[];GT.B2=[];FB.bu=[];let x=sw,y=sh;for(let i=0;i<6;i++){x=max(2,x>>1);y=max(2,y>>1);GT.B.push(tex(x,y,'h4'));FB.bl.push(fbo([GT.B[i]]));GT.B2.push(tex(x,y,'h4'));FB.bu.push(fbo([GT.B2[i]]));}
  const old=S&&S.exp;GT.E0=tex(1,1,'h4',{data:new Float32Array([0,0,0,1]),near:1});GT.E1=tex(1,1,'h4',{data:new Float32Array([0,0,0,1]),near:1});FB.e0=fbo([GT.E0]);FB.e1=fbo([GT.E1]);S.expNew=2;}
function camera(){const cy=cos(S.yaw),sy=sin(S.yaw),cp=cos(S.pitch),sp=sin(S.pitch),f=[sy*cp,cy*cp,sp],R0=[cy,-sy,0],U0=cross(R0,f),cr=cos(S.roll||0),sr=sin(S.roll||0),r=add(mul(R0,cr),U0,-sr),u=add(mul(U0,cr),R0,sr),as=FB.sc.w/FB.sc.h,ty=tan2(S.fov*(1+(S.fw||0)))*(as<1?min(1.5,1/sqrt(as)):1),tx=ty*as;return{f,r,u,tx,ty,V:[...r,...u,-f[0],-f[1],-f[2]]};}
const tan2=x=>Math.tan(x/2);
/* 화면에 들어오는 방위각의 폭 */
function azSpan(c){let m=0;const nz=-c.f[2]>0&&(()=>{const d=[0,0,-1],w=dot(d,c.f),x=dot(d,c.r)/w/c.tx,y=dot(d,c.u)/w/c.ty;return w>0&&abs(x)<1.15&&abs(y)<1.15;})();if(nz)return TAU;for(let i=0;i<=8;i++)for(const [x,y] of [[i/4-1,-1],[i/4-1,1],[-1,i/4-1],[1,i/4-1]]){const d=[0,1,2].map(k=>c.f[k]+c.r[k]*x*c.tx+c.u[k]*y*c.ty),l=hypot(...d);if(d[2]/l>.62)continue;let a=abs(atan2(d[0],d[1])-S.yaw)%TAU;if(a>PI)a=TAU-a;m=max(m,a);}
  for(const q of [40,55,75,100,130,170,220])if(m*2*1.06<q*PI/180)return q*PI/180;return TAU;}
/* 하늘에서 크게 보이는 별: 지평선 위에 남은 부분의 가운데 방향 d, 그 부분의 반높이 r, 보이는 몫 v. 작은 별은 그대로 둠 */
const shOn=()=>W.c.star.E>0&&S.sun[2]>-(W.c.star.rho>.03?W.c.star.rho+.12:.12); /* 별이 졌어도 높은 봉우리에는 빛이 닿음 */
function bigSun(s,rh){if(!(rh>.03))return{d:s,r:0,v:1};const al=Math.asin(clamp(s[2],-1,1)),lo=max(al-rh,0),hi=max(al+rh,2e-4),m=(lo+hi)/2,k=cos(m)/max(hypot(s[0],s[1]),1e-6);return{d:[s[0]*k,s[1]*k,sin(m)],r:(hi-lo)/2,v:clamp(.5+.5*al/rh,0,1)};}
function draw(dt){if(W.c.exo)return drawExo(dt);if(W.c.sun)return drawStar(dt);const c=W.c,a=W.atm,st=c.star,R=c.R,s2=st.close||st.far,E2=s2?s2.rgb.map(x=>x*s2.E):[0,0,0],r2=s2?max(s2.rho,2.4e-3):0,cam=camera(),Hc=S.h+S.eye+(S.bz||0),E=st.rgb.map(x=>x*st.E),au=atmU();TM+=dt;TW+=dt*min(S.tk||1,TB);frameN++;
  {const m=S.sun[2],e=bigSun(S.sun,st.rho),mL=e.d[2],t=a?a.tr(max(Hc-W.z0,0),mL):e.v>0&&mL>0?[1,1,1]:[0,0,0],q=a?a.amb(m):[0,0,0],nL=e.r>0?e.v*max(mL,.2):max(m,.02);S.sL=e;let l=0;[.2126,.7152,.0722].forEach((k,i)=>l+=k*E[i]*(t[i]*nL+q[i]));S.lux=l;const ab=c.alb?dot([.2126,.7152,.0722],c.alb):.2;S.Lr=max(max(.2,min(ab*.8,.62))*l/PI,(c.night||1.2e-5)*.1,c.glowL||0,1e-9);S.bmax=st.rho>.03?clamp(4*S.Lr/st.rho**2,1e-3,1e4):0;}
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
  const z0=W.z0,cm=[Hc,-acos(clamp((R+z0)/(R+z0+max(Hc-z0,.01)),0,1)),0,0],lv=W.land?lvU():null;
  if(a){to(FB.lut);use('lut',au);set({uSz:[168,144],uCm:cm,uS:S.sun});tri();}
  to(FB.sc);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  const view={uV:cam.V,uTan:[cam.tx,cam.ty],uCm:cm,uS:S.sun,uE:E,uTime:TW};
  if(W.land){const L=W.land,gh=S.gh||0,hg=max(Hc-gh,.3),far=min(R*3.05,(acos(clamp(R/(R+max(Hc-L.lo,1)),0,1))+acos(R/(R+max(L.hi-L.lo,1))))*R*1.02+50),dm=hg*.35,sp=azSpan(cam),stp=sp/Q.NA,az=sp>6?0:floor((PI/2-S.yaw-sp/2)/stp)*stp,zk=2/log(1+far*1.3)*log(2);S.far=far;S.zk=zk;
    const EX=[dot(A.E,S.T1),dot(A.E,S.T2),dot(A.E,S.n)],EY=[dot(A.N,S.T1),dot(A.N,S.T2),dot(A.N,S.n)];S.EX=EX;S.EY=EY;if(c.plant){treeShadow(view,au,lv,Hc);to(FB.sc);gl.enable(gl.DEPTH_TEST);}const tl=[1.9,6.7,.53,29].flatMap(z=>[((S.xy[0]/z)%1+1)%1,((S.xy[1]/z)%1+1)%1,1/z,0]),k=TAU/18,wg=sqrt(c.g*k);tl[4]=((S.xy[1]/6.7)%1+1)%1;tl[5]=((-S.xy[0]/6.7)%1+1)%1;tl[11]=Q.ph?1:0;tl.push(((( .8387*S.xy[0]+.5446*S.xy[1])/61)%1+1)%1,(((-.5446*S.xy[0]+.8387*S.xy[1])/61)%1+1)%1,1/61,0);
    use('land',au);set(lv);set(view);const gm=c.gem||{};set({tN:GT.N,tC:GT.C,tSh:GT.S,tD:GT.D,tS0:a?GT.S0:GT.blk,tS1:a?GT.S1:GT.blk,uMs2:[az,sp,dm,0],uDl:log(1+far/dm),uHc:Hc,uRg:R,uZk:zk,uSea:L.sea?1:0,uWav:c.wave||.12,uEX:EX,uEY:EY,uWk:[k,wg],uTl:tl,uTk:c.tile||[0,2,.55,.8],uFb:c.plant?plFb(S.n):0,uLS:c.LS||0,uSpec:c.spec||0,uRho:st.rho,uAmb0:a?0:.02,uKindF:L.kd,uSL:S.sL.d,uSe:S.sL.r>0&&!shOn()?[0,0,-1,0]:[...S.sL.d,S.sL.r],uShOn:shOn()?1:0,...(W.cl?cloudU(Hc):{tN3:GT.b3,tClM:GT.blk}),uClS:W.cl?1:0,uPx:[...S.T1,...S.T2,...S.n],uPxA:2*cam.ty/FB.sc.h,uWc:c.waterC||[.006,.03,.05],uEU:c.glow||[0,0,0],uGl:[c.night||1.2e-5,0,0],uE2:E2,uS2:S.sun2||[0,0,1],tTs:c.plant&&S.tsk?GT.Ts:GT.blk,uTsk:c.plant&&S.tsk||0});
    gl.bindVertexArray(Q.vao);gl.drawElements(gl.TRIANGLES,Q.nIx,gl.UNSIGNED_INT,0);if(c.rock)rocks(view,au,lv,Hc);if(c.plant)plants(view,au,lv,Hc);lateGL(dt);if(Hc-gh<400&&Q.lf>0)aoPass(cam,zk);}
  /* 하늘 */
  const th=S.sid,ct=cos(th),sn=sin(th),ry=p=>[p[0]*ct-p[2]*sn,p[1],p[0]*sn+p[2]*ct],I=[...ry(S.T1),...ry(S.T2),...ry(S.n)],It=[I[0],I[3],I[6],I[1],I[4],I[7],I[2],I[5],I[8]];
  use('sky',au);set(view);const dk=1/(PI*max(st.rho,2.4e-3)**2)*1.25;set({tS0:a?GT.S0:GT.blk,tS1:a?GT.S1:GT.blk,uIn:I,tMw:GT.MW,uMwK:c.mw==null?2.2e-5:c.mw,uDisc:E.map(x=>x*dk),uSr:[max(st.rho,2.4e-3),0,.35,r2],uDisc2:s2?E2.map(x=>x*1.25/(PI*r2*r2)):[0,0,0],uS2:S.sun2||[0,0,1],uE2:E2,uRg:c.ring?c.ring.r:[0,0,0,0],uRgN:S.ringN||[0,0,1,0],uRgC:S.ringC||[0,0,0],tRing:GT.Ring||GT.blk,uMn:c.moons?1:0,uMd:[...(S.moonD||[0,0,1]),c.moons?c.moons[0].r:0,0,0,1,0,0,0,1,0,0,0,1,0],uMc:[...(c.moons?c.moons[0].c:[0,0,0,0]),0,0,0,0,0,0,0,0,0,0,0,0],uGr:c.abyss||[0,0,0]});tri();
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);use('star',au);set(view);set({uIn2:It,uPx:max(1,FB.sc.h/900),uStarK:c.starK==null?9e-3:c.starK,uLens:c.lens||[0,0]});gl.bindVertexArray(Q.sv);gl.drawArrays(gl.POINTS,0,Q.stars);gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
  if(W.cl)clouds(dt,cam,view,au,Hc,E,E2);if(W.land&&a)shafts(cam,view,E,Hc);
  post(dt,cam);}
function aoPass(cam,zk){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);to(FB.ao);use('ao',{tZ:GT.Z,uPs:[1/FB.ao.w,1/FB.ao.h],uTan:[cam.tx,cam.ty],uZk:zk,uN:Q.ph?6:12});tri();to(FB.sc2);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);use('aoc',{tA:GT.Ao,tZ:GT.Z,uPs:[1/FB.sc.w,1/FB.sc.h],uZk:zk,uK:.85*Q.lf});tri();gl.disable(gl.BLEND);gl.depthMask(true);to(FB.sc);gl.enable(gl.DEPTH_TEST);}
/* 햇살 줄기: 해가 화면 앞쪽에 있고 땅 가까이 있을 때만 */
function shafts(cam,view,E,Hc){const s=S.sun,w=dot(s,cam.f),a=W.atm;if(!(Q.lf>0)||!P.shf||w<.12||s[2]<.01||Hc-(S.gh||0)>300)return;const p=[dot(s,cam.r)/w/cam.tx*.5+.5,dot(s,cam.u)/w/cam.ty*.5+.5],t=a.tr(max(Hc-W.z0,0),s[2]),bM=max(...a.bMs),D=90,k=W.c.plant&&W.c.plant.H>0?clamp(bM*10*D,0,.035)*ss(.12,.45,w)*Q.lf:0;if(!(k>1e-4)||W.c.air.deck)return; /* 숲의 축축한 공기: 맑은 날 하늘의 열 배쯤 뿌옇다고 가정 */
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);to(FB.sf);use('shf',{tZ:GT.Z,uPs:[1/FB.sf.w,1/FB.sf.h],uSp:p});tri();to(FB.sc2);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use('shc',{tA:GT.Sf,tZ:GT.Z,uPs:[1/FB.sc.w,1/FB.sc.h],uTan:[cam.tx,cam.ty],uC:E.map((x,i)=>x*t[i]*k),uS:s,uV:cam.V,uZk:S.zk,uD:D});tri();gl.disable(gl.BLEND);gl.depthMask(true);}
function post(dt,cam){const X=W.c.px,w=FB.sc.w,h=FB.sc.h;let src=GT.X;for(let i=0;i<6;i++){to(FB.bl[i]);use('down',{tX:src,uPs:[1/FB.bl[i].w,1/FB.bl[i].h],uFst:i?0:!W.c.sun&&!W.c.exo&&S.bmax||1e4});tri();src=GT.B[i];}
  const e=S.ef=S.ef?0:1,E1=e?GT.E1:GT.E0,E0=e?GT.E0:GT.E1;to(e?FB.e1:FB.e0);use('expo',{tX:GT.B[4],tP:E0,uRt:S.expNew-->0?1:1-exp(-dt*1.6),uLo:1e-7,uHi:W.c.expMax||6000,uKey:X?X.key:W.c.air&&W.c.air.deck?.115:W.c.expKey||(W.c.sun?(W.c.cps>1?.15:W.c.gran>0&&W.c.T<9000?.62:.36):.19),uLr:S.Lr,uLm:X?X.lm:W.c.sun?(W.c.cps>1?.5:.35):.55});tri();if(S.expNew<0)S.expNew=0;
  let up=GT.B[5];for(let i=4;i>=0;i--){to(FB.bu[i]);use('up',{tX:up,uPs:[1/FB.bu[i].w,1/FB.bu[i].h],uTx:[1/FB.bl[i+1].w,1/FB.bl[i+1].h],uK:1});tri();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use('down',{tX:GT.B[i],uPs:[1/FB.bu[i].w,1/FB.bu[i].h],uFst:0});tri();gl.disable(gl.BLEND);up=GT.B2[i];}
  to(FB.ldr);use('fin',{tX:GT.X,tB:up,tE:E1,uPs:[1/w,1/h],uTime:TM,uVg:.35,uBl:X?X.bl:W.c.sun?(W.c.cps>1?.03:.06):W.c.glowT?.04:.012,uFade:S.fade==null?1:S.fade,uTint:W.tint});tri();
  to(null);use('fxaa',{tX:GT.L,uPs:[1/cv.width,1/cv.height],uPt:[1/w,1/h],uNo:X?1:0,uSh:W.land?.42:.25});tri();}
/* 구름: 작은 화면에 그려 앞 장면과 섞고, 깊이를 보며 넓혀 덧칠 */
const fr0=x=>x-floor(x);
function cloudU(Hc){const C=W.cl,r=W.c.R+Hc,w=TM*0+S.time*(C.wind||9);const wd=S.wd||[0,0,0];return{tN3:GT.N3,tClM:W.c.fluid?(GT.Col||GT.blk):(GT.ClM||GT.blk),uCy:C.y,uCo:C.o,uCt:C.tile.flatMap((t,k)=>[...S.n.map((x,i)=>fr0((x*r+wd[i]*w*(k>1?1.25:1))/t)),1/t]),uPc:S.n,uNc:C.n,uCm2:C.map,uFl:W.c.fluid?1:0,uCg:C.g,uCe:C.e,uCq:C.q,uRg:W.c.R,uRgC:W.c.R};}
function clouds(dt,cam,view,au,Hc,E,E2){const C=W.cl,Pc=mul(S.n,W.c.R+Hc),Px=[...S.T1,...S.T2,...S.n],pv=S.clP;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);
  to(FB.cl);use('cloud',au);set(view);set(cloudU(Hc));set({tZ:GT.Z,uHasZ:W.land?1:0,uZk:S.zk||1,uJ:fr0(frameN*.6180339),uN:C.steps,uPxA:2*cam.ty/FB.cl.h,uPx:Px,uE2:E2,uS2:S.sun2||[0,0,1]});tri();
  const o=S.clF=S.clF?0:1,D=o?FB.c1:FB.c0,H=o?GT.C0:GT.C1,N=o?GT.C1:GT.C0,far=pv?hypot(Pc[0]-pv.P[0],Pc[1]-pv.P[1],Pc[2]-pv.P[2]):1e9;S.clN=pv&&far<3e4*max(1,Hc/3e4)?(S.clN||0)+1:0;to(D);use('clt',{tA:GT.Ca,tB:GT.Cb,tP:H,uV:cam.V,uPx:Px,uV0:pv?pv.V:cam.V,uPx0:pv?pv.Px:Px,uMv:pv?[Pc[0]-pv.P[0],Pc[1]-pv.P[1],Pc[2]-pv.P[2]]:[0,0,0],uTan:[cam.tx,cam.ty],uTan0:pv?pv.T:[cam.tx,cam.ty],uPs:[1/FB.cl.w,1/FB.cl.h],uK:max(1/(1+S.clN),clamp(1-exp(-dt*5),.09,.4))});tri();S.clP={P:Pc,V:cam.V,Px,T:[cam.tx,cam.ty]};
  to(FB.sc2);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.SRC_ALPHA);use('clc',{tA:N,tB:GT.Cb,tZ:GT.Z,uTan:[cam.tx,cam.ty],uZk:S.zk||1,uHasZ:W.land?1:0});tri();gl.disable(gl.BLEND);gl.depthMask(true);}
/* ---------- 천체의 조건: app.js가 준 값(질량, 반지름, 온도, 별)에서 중력, 대기, 하늘에 필요한 값을 계산 ---------- */
let KO=true;const L=(ko,en)=>KO?ko:en;
/* 온실 효과 → 기압: 회색 대기 T⁴ = Tₑ⁴(1 + ¾τ)의 두께 τ를 지구(1기압)와 금성(92기압)에 맞춤 */
const tauG=(T,Te)=>max(0,4/3*(pow(T/Te,4)-1)),pOfTau=t=>C_.atm*pow(t/.84,.89);
/* 질소의 포화 증기압 (Pa): 차가우면 질소도 얼어붙어 기압이 이보다 높을 수 없음 */
const pN2=T=>12530*exp(830*(1/63.15-1/T));
/* 녹은 바위에서 나온 증기의 압력 (Pa, Miguel 외 2011의 그림을 어림) */
const pRock=T=>1e5*pow(10,6.2-22000/T);
function airOf(r){const k=r.look.k,T=r.T,Te=r.Teq,W_=[.95,.94,.92],G_=[.76,.76,.76],aer={tau:.09,H:1200,w:W_,g:G_},dustM={tau:.4,H:11000,w:[.97,.93,.76],g:[.63,.68,.74]},sulf={tau:.20,H:14e3*C_.g0/r.g*.9,w:[.99,.72,.05],g:[.1,.1,.1]}; /* 금성 아래쪽 공기의 황 증기는 푸른빛을 흡수함 */
  if(r.key==='mercury'||r.key==='moon')return null;
  if(r.key==='venus'&&k==='venus')return{P:9.2e6,T,mix:{CO2:.965,N2:.035},cloud:{z:58e3,dz:10e3,tau:[7,7,7],abs:[.02,.06,.4]},dust:sulf,src:'real',deck:1};
  if(r.key==='mars'&&k==='mars')return{P:636,T,mix:{CO2:.95,N2:.03,Ar:.02},dust:dustM,src:'real'};
  if(r.key==='earth'&&k==='earth')return{P:C_.atm,T,mix:{N2:.781,O2:.21,Ar:.009},dust:aer,o3:1,src:'real'};
  if(r.key==='earth'&&k==='terra')return r.age<2.15?{P:C_.atm,T,mix:{N2:.88,CO2:.10,CH4:.02},dust:{tau:.55,H:6000,w:[.97,.92,.72],g:[.65,.68,.72]},src:'past'}:{P:C_.atm,T,mix:r.age>5.65?{N2:.985,Ar:.012,O2:.003}:r.age>4?{N2:.785,O2:.205,Ar:.0095}:{N2:.96,O2:.02,CO2:.02},dust:aer,o3:r.age>5.65?.1:r.age>4?.95:.4,src:r.age>4.62?'future':'past'};
  const tg=tauG(T,Te),P=pOfTau(tg);
  if(k==='rock'||!r.atm)return k==='lava'&&pRock(T)>1?{P:pRock(T),T,mix:{Na:.6,SiO:.4},dust:{tau:0,H:1e4,w:W_,g:G_},src:'rock'}:null;
  if(k==='mars')return{P:clamp(636*pow(r.m/.107,2)/pow(r.r/.532,4),120,6000),T,mix:{CO2:.95,N2:.05},dust:Object.assign({},dustM,{tau:.35}),src:'guess'};
  if(k==='ice'){const p=min(1.5e5*r.m,pN2(T));if(p<.5)return null;return{P:p,T,mix:p>1e4?{N2:.95,CH4:.05}:{N2:.99,CH4:.01},dust:p>2e4&&T>80?{tau:2.6,H:42e3,c:[.75,1,1.35],w:[.985,.93,.70],g:[.60,.62,.66]}:{tau:.01,H:3e4,w:[1,.99,.97],g:[.5,.5,.5]},src:'vapor'};}
  if(k==='venus')return{P:max(P,4e5),T,mix:{CO2:.93,N2:.05,H2O:.02},cloud:{z:34e3*C_.g0/r.g,dz:9e3*C_.g0/r.g,tau:[5,5,5],abs:[.02,.05,.25]},dust:sulf,src:'guess',deck:1};
  if(k==='lava')return{P:max(P,1e5*r.g/C_.g0),T,mix:{CO2:.6,CO:.4},dust:{tau:.25,H:9000,w:[.95,.88,.78],g:[.7,.7,.7]},src:'guess'};
  if(k==='desert')return{P:clamp(P,3000,3e6),T,mix:{CO2:.6,N2:.4},dust:{tau:.30,H:3500,w:[.96,.91,.80],g:[.68,.70,.73]},src:'guess'};
  const O=r.life>=2&&r.age>2.2;return{P:clamp(P,2.5e4,2e7),T,mix:O?{N2:.78,O2:.21,Ar:.01}:P>2e5?{N2:.5,CO2:.5}:{N2:.93,CO2:.07},dust:aer,o3:O?1:0,src:'guess'};}
const GN={N2:['질소','nitrogen'],O2:['산소','oxygen'],CO2:['이산화탄소','carbon dioxide'],CH4:['메테인','methane'],H2:['수소','hydrogen'],He:['헬륨','helium'],H2O:['수증기','water vapour'],Ar:['아르곤','argon'],CO:['일산화탄소','carbon monoxide'],SO2:['이산화황','sulfur dioxide'],Na:['나트륨 증기','sodium vapour'],SiO:['일산화규소','silicon monoxide']};
const gas=k=>L(GN[k][0],GN[k][1]);
/* 종류마다의 바위: d = 밀도, f = 납작함, s = 크기, c = (색, 섞는 정도) */
const ROCKS={rock:{d:.34,c:[.17,.16,.15,.25]},mars:{d:.46,c:[.115,.075,.058,.62]},venus:{d:.5,f:.34,s:1.3,b:.1,c:[.10,.088,.078,.7]},ice:{d:.26,s:1.1,c:[.80,.86,.92,.55]},desert:{d:.10,w:[1,1,1.4],c:[.33,.20,.13,.6]},lava:{d:.42,f:.6,c:[.045,.040,.038,.8]},earth:{d:.055,s:.8,c:[.24,.23,.21,.8]},terra:{d:.085,s:.9,c:[.22,.20,.18,.75]}};
function bodyOf(r){const s=r.star,Gl=r.G||1,c={name:r.name,raw:r,sky:r.sky||{seed:1,kind:'disk'}};
  if(r.what==='exo')return exoOf(r,c);
  if(r.what==='star'&&r.kind!=='bd')return starOf(r,c);
  if(r.what==='star'){ /* 갈색왜성: 스스로 어둡게 빛나는 거대한 가스 공 */c.R=r.R*C_.Rs;c.g=C_.G*Gl*r.M*C_.Ms/(c.R*c.R);c.T=r.T;c.look={k:'bd',seed:r.seed||1};c.star={T:r.T,E:0,rho:.005,rgb:[1,1,1],name:''};c.day=(r.rot||8)*3600;c.om=c.omS=TAU/c.day;c.fluid=true;c.glowT=1;return fluid(c,r);}
  c.R=r.r*C_.Re;c.g=C_.g0*Gl*r.m/(r.r*r.r);r.g=c.g;c.look=r.look;c.T=r.T;const F=s.L/(r.a*r.a),au=C_.AU;
  c.star={T:s.T,E:s.dark?0:F,rgb:starRGB(clamp(s.T,1200,45000),1),rho:asin(min(s.R*C_.Rs/(r.a*au),.95)),name:s.name};
  if(r.comp&&r.comp.L>0){const q=r.comp,near=q.sep<r.a*.5,d=near?r.a:hypot(r.a,q.sep);c.star[near?'close':'far']={T:q.T,E:q.L/(d*d),rho:asin(min(q.R*C_.Rs/(d*au),.9)),sep:q.sep/r.a,rgb:starRGB(clamp(q.T,1200,45000),1),name:q.name};}
  const po=abs(r.per)*8766*3600,pr=r.tidal?po:(r.rot||24)*3600;c.om=TAU/pr;c.omS=r.tidal?0:TAU/pr-TAU/po;c.day=c.omS?TAU/c.omS:Infinity;c.tidal=r.tidal;c.Tss=394*pow(F,.25)*pow(1-(r.alb==null?.2:r.alb),.25);
  if(r.ring){c.ring=ringOf(r.ring);}
  c.fluid=['jupiter','saturn','uranus','neptune','gas','ice2'].includes(c.look.k);if(c.fluid)return fluid(c,r);
  c.key=r.key;if(r.key==='moon')c.moons=[{fix:[1,0,0],r:asin(C_.Re/3.844e8),c:[1,1,1,r.parent==='rock'?0:1]}];else if(r.key==='earth')c.moons=[{r:asin(1.7374e6/3.844e8),c:[.13,.125,.115,0]}];
  c.air=airOf(r);const k=c.look.k;c.alb={earth:[.13,.14,.10],terra:[.16,.15,.11],mars:[.30,.15,.08],rock:[.13,.12,.11],ice:[.72,.72,.72],desert:[.42,.28,.17],venus:[.12,.09,.07],lava:[.05,.045,.04]}[k];
  c.tile={earth:[4,2,.42,.8],terra:[c.look.veg?4:0,2,.45,.8],mars:[0,2,.55,.85],rock:[0,0,.5,.6],ice:[3,2,.5,.45],desert:[1,2,.8,.85],venus:[0,2,.6,.9],lava:[5,5,.9,.9]}[k];c.LS=c.air?(c.air.P<5e3?.35:0):.92;c.spec=k==='ice'?.9:0;c.flat=k==='venus'||k==='lava';c.rock=Object.assign({},ROCKS[k]);if(c.rock.s==null)c.rock.s=1;
  /* 식물: 지도에 식물이 있는 곳에만. 지구의 옛날에는 나무(약 3억 8천만 년 전부터), 꽃과 넓은 잎(약 1억 3천만 년 전부터), 풀밭(약 7천만 년 전부터)이 차례로 나타남 */
  if(k==='earth'||k==='terra'&&c.look.veg){const E=r.key==='earth',A=E?r.age:9,G=C_.g0/c.g,q=c.look.veg;c.plant={hm:k==='earth'?.62:.25,H:A<4.18?0:clamp(11*G,2.5,34),cf0:A<4.43?1:-1,gs:(A<4.49?.45:1)*clamp(sqrt(G),.6,1.7),flower:A>4.43,leaf:k==='earth'?[.050,.092,.025]:q.map(x=>pow(x/255,2.2)*1.3),bark:[.135,.115,.095]};}
  if(k==='rock'&&r.look.c0)c.rock.c=[...r.look.c0.map(x=>pow(x/255,2.2)*.8),.35];
  if(c.plant){c.c1=[.098,.092,.085];c.c2=[.205,.192,.175];} /* 회색빛 바위 */
  if(k==='venus'){c.c1=[.085,.075,.066];c.c2=[.19,.165,.145];}
  if(k==='lava'){c.c1=[.035,.031,.029];c.c2=[.085,.073,.065];const Tm=clamp((c.tidal?c.T*(c.look.sub?.80:.9):c.T)+60,1220,2900),q=planckRGB(Tm);c.glow=q.slice(0,3).map(x=>14720*x/SUNRGB[3]);c.glowL=.3*(.2126*c.glow[0]+.7152*c.glow[1]+.0722*c.glow[2]);c.Tm=Tm;} /* 녹은 바위의 밝기 = 그 온도의 흑체 (해의 표면 밝기에 견줌) */
  const Ga=.0058*c.g/C_.g0,Te=1.0462*c.T;c.snow=k==='earth'||k==='terra'?(c.tidal?[(c.T*1.09-273.15)/Ga,.19*c.T/Ga*2.2,0,1]:[(Te-273.15)/Ga,3160*c.T/288*C_.g0/c.g,1740*c.T/288*C_.g0/c.g,0]):[1e9,0,0,0];c.red=c.look.red==null?.5:c.look.red;
  c.wave=clamp(.10*pow(C_.g0/c.g,1)*(c.air?clamp(sqrt(c.air.P/C_.atm),.2,2):0),.01,.5);c.wet=(k==='earth'||k==='terra')&&c.T>235&&c.T<350;
  /* 기온: 별빛, 낮밤, 위도. 대기가 두꺼우면(식는 시간 = cₚP/4gσT³) 고르게 퍼짐 */
  const P=c.air?c.air.P:0,tr=1004*P/(4*c.g*C_.sig*pow(c.T,3)),tx=min(c.day===Infinity?1e99:abs(c.day)/TAU,P?c.R/30:1e99);c.fd=P?clamp(1/(1+.6*tr/tx),.03,.98):1;c.fl=P?1/(1+.6*tr/(c.R/30)):1;
  return c;}
/* 디딜 땅이 없는 행성 */
function fluid(c,r){const k=c.look.k,Te=r.Teq||r.T,real={jupiter:165,saturn:134,uranus:76,neptune:72}[k],T1=k==='bd'?r.T:real?real*(Te/{jupiter:110,saturn:81,uranus:58,neptune:47}[k]):Te*(Te<300?1.45:Te<1000?1.32:1.2),ig=k==='uranus'||k==='neptune'||k==='ice2',mu=ig?2.6:2.3;
  const F=c.F=fluidOf(c,T1,mu,ig),P0=F.Pz(F.z0)*1e5,Tx=F.H*mu*1e-3*c.g/C_.Rg;c.Tint=T1;
  /* 기체의 빛깔: 메테인은 붉은빛을, 나트륨과 칼륨 증기는 푸른빛과 노란빛을 흡수 */
  const hz=ig&&T1<140?{tau:3.4,H:F.H,c:[1,.15,.04],w:[.03,.35,.6],g:[0,0,0]}:T1>800?{tau:1.0,H:F.H,w:[.80,.84,.92],g:[.6,.6,.6]}:{tau:.55,H:F.H*.9,w:[.995,.965,.86],g:[.62,.65,.68]};
  c.air={P:P0*Tx/F.Tz(F.z0),T:Tx,mix:ig?{H2:.80,He:.16,CH4:.04}:{H2:.86,He:.14},dust:hz,src:real?'real':'guess'};c.alb=[.18,.20,.24];c.z0=F.z0;c.hmin=F.z0+(F.dk[0].z1-F.dk[0].z)*.10;c.hmax=3;const zt=F.dk[0].z1;c.ztop=zt;c.h1=max(zt+(zt-F.dk[0].z)*.35,F.zp(.22));c.h0=min(c.R*.6,4e7);const H=F.Ht;c.vfly=h=>H*.10+max(h-zt,0)*.5;
  c.starK=c.star.E<.05?1.5e-3:9e-3;const gb=Bb(F.Tz(F.z0));c.abyss=gb.map(x=>x*.8);if(c.glowT){const q=Bb(T1);c.glowL=.12*(.2126*q[0]+.7152*q[1]+.0722*q[2])+1e-6;}c.fd=.1;c.fl=.1;return c;}
/* 고리: 안쪽부터 바깥쪽까지의 밝기와 두께 */
const RP={1:[[1.24,.42,.40,.36,.08],[1.50,.44,.41,.36,.20],[1.53,.72,.64,.50,.75],[1.75,.84,.76,.62,.95],[1.94,.80,.72,.58,.92],[1.955,.4,.36,.3,.08],[2.02,.4,.36,.3,.10],[2.03,.70,.63,.50,.62],[2.20,.70,.63,.50,.58],[2.212,.4,.36,.3,.05],[2.222,.68,.62,.5,.55],[2.27,.62,.56,.46,.5],[2.28,.3,.3,.3,0]],2:[[1.3,.42,.38,.34,0],[1.45,.45,.41,.36,.16],[1.8,.5,.45,.4,.3],[2.1,.46,.42,.36,.2],[2.4,.4,.36,.3,0]],3:[[1.60,.2,.2,.2,0],[1.638,.2,.2,.2,.0],[1.642,.22,.22,.23,.35],[1.648,.2,.2,.2,0],[1.745,.2,.2,.2,0],[1.75,.22,.22,.23,.3],[1.756,.2,.2,.2,0],[1.99,.2,.2,.2,0],[2.0,.24,.24,.25,.75],[2.012,.2,.2,.2,0]]};
function ringOf(k){const L=RP[k]||RP[2],a=L[0][0],b=L[L.length-1][0],n=1024,d=new Uint8Array(n*4),R=rng(k*7+3);let w=0;for(let i=0;i<n;i++){const x=a+(b-a)*i/(n-1);let j=0;while(j<L.length-2&&L[j+1][0]<x)j++;const p=L[j],q=L[j+1],t=clamp((x-p[0])/(q[0]-p[0]||1),0,1);w=w*.72+(R()-.5)*.5;const v=k===3?1:1+w*.38;for(let c=0;c<3;c++)d[i*4+c]=clamp(255*pow(lerp(p[1+c],q[1+c],t),.95)*(.9+.1*v),0,255);d[i*4+3]=clamp(255*lerp(p[4],q[4],t)*v,0,255);}
  return{r:[a,b,0,0],d,n};}
/* 그 자리의 기온 (K): n = 위치, h = 높이, m = 해 높이의 사인 */
function tempAt(n,h,m){const c=W.c;if(c.sun)return c.T;if(c.fluid)return c.F.Tz(h);const s2=n[1]*n[1],Tm=c.T,air=c.air;let T4;if(c.tidal){const Tn=air?Tm*.62:40;T4=lerp(pow(Tm*(1.0+.09*n[0]*(n[0]>0?1:.55)),4),pow(c.Tss,4)*max(m,0)+pow(Tn,4),air?c.fd:1);}
  else{const base=pow(Tm*(1.0462-.0764*s2-.1042*s2*s2),4),cs=sqrt(max(1-s2,0)),eq=lerp(base,pow(Tm,4)*4/PI*cs,c.fl*.6);T4=air?lerp(eq,pow(c.Tss,4)*max(m,0)+pow(Tm*.80,4),c.fd):pow(c.Tss,4)*max(m,0)+pow(min(100,Tm*.6),4);}
  let T=pow(T4,.25);if(air){const G=.0062*c.g/C_.g0*(1004/1004);T=max(T-G*max(h,-2e4),T*.68);}return T;}
/* 사람의 몸으로 할 수 있는 일 */
const M_=70,CdA=.42; /* 배를 아래로 하고 떨어지는 사람: 지구에서 약 53 m/s */
const walkV=g=>1.4*(g<C_.g0?sqrt(g/C_.g0):sqrt(C_.g0/g)),runV=g=>g<C_.g0?4.2*pow(g/C_.g0,.3):max(4.2*(1-(g/C_.g0-1)/3.6),.15);
/* 뛰어오르는 빠르기: 다리가 0.4 m를 미는 동안 몸무게의 2.13배(지구에서 45 cm를 뛰는 힘)를 낸다고 봄 → v² = 2d(F/m − g) */
const jumpV=g=>sqrt(max(0,.8*(20.85-g)));
const vTerm=(g,rho)=>rho>1e-9?sqrt(2*M_*g/(rho*CdA)):Infinity;
/* ---------- 디딜 땅이 없는 천체: 가스 행성, 얼음 거대 행성, 갈색왜성 ----------
   온도와 압력: 대류층은 T = T₁·P^0.3 (T₁ = 1기압 높이의 온도), 그 위는 일정한 온도. 높이는 정역학 평형으로 셈.
   구름의 바닥: 그 높이의 온도가 응결 온도와 만나는 곳. 응결 곡선 10⁴/T = a − b·log₁₀P (Lodders & Fegley 2002; Visscher 외 2006, 2010; Morley 외 2012) */
const COND=[
  ['CH4',['메테인 얼음','methane ice'],125,8,[.93,.97,1.0],.42],
  ['H2S',['황화수소 얼음','hydrogen sulfide ice'],86,7,[.90,.92,.86],.62],
  ['NH3',['암모니아 얼음','ammonia ice'],68.02,6.31,[.96,.94,.90],.60],
  ['NH4SH',['황화수소암모늄','ammonium hydrosulfide'],48.9,4.15,[.80,.62,.46],.55],
  ['H2O',['물','water'],38.84,3.83,[.93,.94,.96],.50],
  ['KCl',['염화칼륨','potassium chloride'],12.479,.879,[.82,.82,.80],.45],
  ['Na2S',['황화나트륨','sodium sulfide'],10.045,.72,[.62,.44,.36],.60],
  ['MnS',['황화망가니즈','manganese sulfide'],7.447,.42,[.55,.56,.50],.45],
  ['SiO',['규산염(암석) 먼지','silicate (rock) dust'],6.26,.35,[.80,.76,.72],.66],
  ['Fe',['쇳물 방울','molten iron'],5.44,.48,[.42,.40,.40],.55]];
function fluidOf(c,T1,mu,ig){const g=c.g,kp=.30,cp=C_.Rg/(mu*1e-3*kp),G=g/cp,Tt=T1*.67,Pt=pow(Tt/T1,1/kp),zt=(T1-Tt)/G,Ht=C_.Rg*Tt/(mu*1e-3*g);
  const Tp=P=>max(Tt,T1*pow(P,kp)),zp=P=>P>Pt?(T1-T1*pow(P,kp))/G:zt+Ht*log(Pt/P),Pz=z=>z>zt?Pt*exp(-(z-zt)/Ht):pow(max((T1-G*z)/T1,1e-3),1/kp);
  const Pm=T1<450?20:T1<1000?12:6,z0=zp(Pm),dk=[];for(const q of COND){if(q[0]===(ig?'NH3':'H2S'))continue; /* 황화수소는 암모니아와 먼저 결합함: 암모니아가 더 많은 목성과 토성에는 황화수소 구름이 없고, 천왕성과 해왕성은 그 반대 */let P=0;for(let l=-2.2;l<log(Pm)/log(10);l+=.01){const p=pow(10,l);if(Tp(p)<1e4/(q[2]-q[3]*l))P=p;}
    if(P>.01&&P<Pm*.93){const H=C_.Rg*Tp(P)/(mu*1e-3*g),b=zp(P);dk.push({id:q[0],nm:q[1],P,T:Tp(P),z:b,z1:b+H*(q[0]==='H2O'?1.0:.78),al:q[4],cv:q[5]});}}
  dk.sort((a,b)=>b.z-a.z);
  /* 겹치지 않게 세 층까지 */
  const d=[];for(const q of dk){if(d.length>=3)break;const u=d[d.length-1];if(u){if(q.z1>u.z)q.z1=u.z-(u.z1-u.z)*.10;if(q.z1-q.z<(u.z1-u.z)*.25)continue;}d.push(q);}
  if(!d.length){const b=zp(.8),H=C_.Rg*Tp(.8)/(mu*1e-3*g);d.push({id:'',nm:['연무','haze'],P:.8,T:Tp(.8),z:b,z1:b+H*.7,al:[.9,.9,.9],cv:.5});}
  const rz=(Pz(z0)*T1/Tp(Pz(z0)));return{T1,Tt,Pt,zt,G,Ht,mu,Tp,zp,Pz,Pm,z0,Tz:z=>max(Tt,T1-G*z),dk:d,H:-z0/log(max(rz,1.5))*.78,cp};}
/* 구름 층을 셰이더에 넘길 꼴로 */
const Bb=T=>{if(T<750)return[0,0,0];const q=planckRGB(T);return q.slice(0,3).map(x=>14720*x/SUNRGB[3]);};
function cloudLayers(c,F){const y=[],o=[],g=[],e=[],q=[];F.dk.forEach((d,i)=>{const th=d.z1-d.z,tau=i?22:13,cvk=c.look.k==='uranus'?.35:c.look.k==='neptune'?.40:c.look.k==='ice2'?.72:d.cv;y.push(d.z,d.z1,cvk,tau*(c.glowT?.45:1)/(th*.34));o.push(...d.al.map((x,j)=>i?x*(.9-.12*i):x),.45);g.push(0,0,0,i<2&&!c.glowT?1:0);const b=Bb(d.T*1.02);e.push(...b.map(x=>x*.9));q.push(...[620,550,460].map(w=>1.43878e7/(w*d.T)),min(.30,1-F.Tz(d.z1)/d.T));}); /* 스스로 내는 빛: 층 안에서 위로 갈수록 차가워 빠르게 어두워짐 */
  while(y.length<12){y.push(1e9,1e9+1,0,0);o.push(1,1,1,1);g.push(0,0,0,0);e.push(0,0,0);q.push(1,1,1,0);}const H=F.dk[0].z1-F.dk[0].z;return{n:F.dk.length,y,o,g,e,q,tile:[H*26,H*4.2,H*.62],map:0,steps:Q.ph?44:64};}
/* 구름에서 되비친 빛은 구름의 빛깔을 띰: 지도의 평균 색으로 어림 */
function deckTint(c){const m=c.maps,k=c.look.k;if(!m||c.air.mix.CH4>.02)return[1,1,1];const d=new Uint8Array(m.d.buffer),q=[0,0,0];for(let i=0;i<d.length;i+=4*61)for(let j=0;j<3;j++)q[j]+=pow(d[i+j]/255,2.2);const l=.2126*q[0]+.7152*q[1]+.0722*q[2]||1;return q.map(x=>lerp(1,x/l,.9));}
/* 평균 구름의 두께만큼 아래쪽을 어둡게 (직접 오는 빛은 틈으로만, 흩어진 빛은 1/(1+¾(1−g)τ)) */
function underDecks(a,F,z0,tn){const NZ=a.NZ,NM=a.NM;for(let i=0;i<NZ;i++){const z=z0+a.top*pow(i/(NZ-1),2);let k=1,d=1;F.dk.forEach((q,n)=>{const f=clamp((q.z1-z)/(q.z1-q.z),0,1);if(f<=0)return;const cv=q.cv*.8,t=(n?22:13)*f;k*=1/(1+.75*.16*t*cv);d*=(1-cv)+cv*exp(-t*.6);});for(let j=0;j<NM;j++)for(let c=0;c<3;c++){const o=(i*NM+j)*4+c;a.MS[o]*=k*tn[c];a.TR[o]*=d;}}}
/* 지구형 행성의 구름: 물이 있으면 뭉게구름 (바닥 = 응결 고도 ≈ 125 m × 이슬점까지의 온도 차) */
function waterClouds(c){const H=W.atm.H/8430,z=1250*H,t=3600*H;return{n:1,y:[z,z+t,.45,.022/H, 1e9,1e9+1,0,0,1e9,1e9+1,0,0],o:[.99,.99,.99,.42,1,1,1,1,1,1,1,1],g:[0,0,0,0,0,0,0,0,0,0,0,0],e:[0,0,0,0,0,0,0,0,0],q:[1,1,1,0,1,1,1,0,1,1,1,0],tile:[62e3*H,9.6e3*H,1.5e3*H],map:c.maps&&c.maps.c?1:0,steps:Q.ph?34:52};}
/* ---------- 별, 백색왜성, 중성자별, 블랙홀 ---------- */
function starOf(r,c){const Gl=r.G||1,M=r.M*C_.Ms,T=r.T;c.T=T;c.star={E:0,rho:.005,rgb:[1,1,1],T,name:r.name};c.day=Infinity;c.omS=0;c.om=0;
  const Rs=2*C_.G*Gl*M/(C_.c*C_.c);c.Rs=Rs;c.M=M;c.kind=r.kind;c.sun=true;
  if(r.kind==='bh'){c.R=Rs;c.g=C_.G*Gl*M/(Rs*Rs);c.cps=2;c.uR=1;c.hmin=Rs*.03;c.hmax=60;c.h1=Rs*12;c.h0=Rs*40;c.disk=r.disk||0;c.B0=[1,1,1];return c;}
  c.R=r.R*C_.Rs;c.uR=Rs/c.R;c.g=C_.G*Gl*M/(c.R*c.R)/sqrt(max(1-c.uR,.05));const mu=r.kind==='ns'?.5:T>1e4?.62:1.28,H=c.Hp=C_.Rg*T/(mu*1e-3*c.g);
  const gi=c.R>12*C_.Rs,cv=r.kind==='star'?T<6900:r.kind==='wd'?T<18000&&T>3000:false;c.conv=cv;c.Lg=min(10*H,c.R*.42);c.gran=!cv?0:gi?.12:r.kind==='wd'?.05:clamp(.15*pow(T/5772,1.6),.06,.16);
  if(!cv)c.Lg=min(c.R*.02,max(10*H,c.R*2e-4));c.tg=c.Lg/(r.kind==='ns'?1e3:clamp(sqrt(c.Lg*c.g)*.0021*pow(T/5772,2),20,2e5)); /* 세포가 바뀌는 시간: 해에서 약 8분 */
  const q=planckRGB(clamp(T,700,2e6)),l=.2126*q[0]+.7152*q[1]+.0722*q[2];c.B0=q.slice(0,3).map(x=>x/l*(T<700?1e-5:1));c.vis=q[3]/SUNRGB[3];
  c.kx=[640,550,455].map(w=>{const x=1.43878e7/(w*T);return clamp(x*exp(x)/(exp(x)-1),1,12);});const u0=clamp(.62*pow(5772/T,.5),.12,.9);c.ld=[u0*.82,u0,min(u0*1.2,.95)];
  c.quark=r.kind==='ns'&&!!r.quark;if(c.quark)c.px={key:.12,lm:.55,bl:.035};if(r.kind==='ns'){c.cps=1;c.hmin=.4;c.hmax=30;c.h1=350;c.h0=c.R*3;}else{c.cps=0;c.hmin=c.Lg*(gi?.05:.035);c.hmax=6;c.h1=min(c.Lg*(cv?1.5:12),c.R*(gi?.16:.5));c.h0=c.R*2.4;}
  /* 색: 눈부신 빛을 필터로 줄여 보는 것이므로, 온도에 따른 색 차이를 조금 진하게 */c.B0=(b=>{const p=b.map((x,i)=>pow(max(x,1e-4),1.45)*lerp([1.16,.86,.34][i],1,ss(7000,11000,T))),m=.2126*p[0]+.7152*p[1]+.0722*p[2];return p.map(x=>x/m*(T<700?1e-5:1));})(c.B0.map(x=>x*(T<700?1e5:1)));
  /* 흑점 무리: 위도 8~30°에 짝을 지어 놓임 */
  const R=rng((r.seed||1)*131+7),sp=r.kind==='star'&&cv&&!gi?(r.spot==null?.1:r.spot):0,n=sp>0?clamp(round(2+sp*7),2,8):0,ba=clamp(.016+.09*sp*sp,.014,.10)*c.R;c.spots=[];for(let i=0;i<n;i+=2){const la=(R()<.5?-1:1)*(8+R()*(18+20*sp))*PI/180,lo=i?R()*TAU:.6,a=ba*(.65+.7*R()),ds=a*2.7/c.R;for(let k=0;k<2&&c.spots.length<n;k++){const b=la+(k?-.25*ds*sign(la):0),l=lo+(k?-ds:0)/cos(la);c.spots.push([[cos(b)*cos(l),sin(b),cos(b)*sin(l)],a*(k?.62:1)]);}}if(c.spots.length)c.h1=max(c.h1,min(c.spots[0][1]*.45,c.R*.03));
  /* 홍염 */
  c.prom=[];if(r.kind==='star'&&cv&&!gi)for(let i=0;i<4;i++){const s=c.spots[i%max(1,c.spots.length)],la=s?asin(s[0][1])+(R()-.5)*.5:(R()-.5)*1.2,lo=(s?atan2(s[0][2],s[0][0]):0)+(R()-.5)*1.0+(i?.35*(i%2?1:-1):0);c.prom.push([[cos(la)*cos(lo),sin(la),cos(la)*sin(lo)],c.R*(.035+R()*.06)]);}
  c.mag=norm([R()-.5,R()+.3,R()-.5]);c.corona=r.kind==='star'&&cv&&!gi?3e-3:r.kind==='star'?4e-4:0;c.chr=r.kind==='star'&&cv?(gi?.05:.22):0;return c;}
/* 휘는 빛의 길: 멈춰 떠 있는 사람이 위쪽과 α의 각도로 본 빛줄기를 거꾸로 따라감. u″ = −u + 1.5u² (Rs = 1) */
const GN_=768,GH=128;
function geoLUT(u0,uR,dsk,qk){const N=GN_,d=new Float32Array(N*(dsk?GH*2:2)*4),pm=dsk?3*PI:2.6*PI,row=dsk?GH:1;for(let i=0;i<N;i++){const al=clamp(i/(N-1)*PI,1e-4,PI-1e-4);let u=u0,p=-u0*sqrt(1-u0)/Math.tan(al),f=0,hit=0,mu=1,nx=0;const gk=j=>j/(GH-1)*9.42477796;
    for(let k=0;k<900;k++){if(dsk)while(nx<GH&&gk(nx)<=f+1e-9){d[((GH+nx)*N+i)*4]=max(u,0);nx++;}
      let h=min(.045,.09*max(u,.004)/max(abs(p),1e-6));if(u>.45)h=min(h,.02);if(dsk&&nx<GH)h=min(h,max(gk(nx)-f,1e-4));const F=x=>1.5*x*x-x,k1=p,l1=F(u),k2=p+h/2*l1,l2=F(u+h/2*k1),k3=p+h/2*l2,l3=F(u+h/2*k2),k4=p+h*l3,l4=F(u+h*k3),un=u+h/6*(k1+2*k2+2*k3+k4),pn=p+h/6*(l1+2*l2+2*l3+l4);
      if(un<=0){f+=h*u/(u-un);p=pn;u=0;break;}if(un>=uR){const q=(uR-u)/(un-u);f+=h*q;p=p+(pn-p)*q;hit=1;mu=abs(p)/sqrt(p*p+uR*uR*max(1-uR,1e-4));break;}u=un;p=pn;f+=h;if(f>pm&&!dsk||f>4*PI)break;}
    if(u>0&&!hit&&f>=pm)hit=uR>=1?1:0;if(dsk)while(nx<GH){d[((GH+nx)*N+i)*4]=hit?2:0;nx++;}const w=hit?pow((1-uR)/(1-u0),2):min(pow(1-u0,-2),60);for(let j=0;j<row;j++)d.set([f,hit,mu,w],(j*N+i)*4);if(!dsk)d.set([f,hit,mu,w],(N+i)*4);
    /* 거울 같은 표면(쿼크별): 되튕긴 빛이 하늘까지 가는 길을 이어서 셈 */if(qk&&hit){let q=uR,v=-abs(p);for(let k=0;k<900&&q>0;k++){const h=min(.045,.09*max(q,.004)/max(abs(v),1e-6)),F=x=>1.5*x*x-x,k1=v,l1=F(q),k2=v+h/2*l1,l2=F(q+h/2*k1),k3=v+h/2*l2,l3=F(q+h/2*k2),k4=v+h*l3,l4=F(q+h*k3),qn=q+h/6*(k1+2*k2+2*k3+k4),vn=v+h/6*(l1+2*l2+2*l3+l4);if(qn<=0){f+=h*q/(q-qn);q=0;break;}q=qn;v=vn;f+=h;}d.set([f,hit,mu,min(pow(1-u0,-2),60)],(N+i)*4);}}
  return d;}
function geoTex(){const c=W.c,u0=c.Rs/(c.R+S.h);if(GT.Ge&&abs(u0/W.gu-1)<4e-4)return;W.gu=u0;const ds=c.cps>1&&c.disk>0,d=geoLUT(min(u0,.985),min(c.uR,1),ds,c.quark);if(GT.Ge){gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,GT.Ge.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GN_,ds?GH*2:2,gl.RGBA,gl.FLOAT,d);}else GT.Ge=tex(GN_,ds?GH*2:2,'h4',{data:d});}
const fr1=x=>x-floor(x);
function splitP(p,l){const I=[],F=[];for(let i=0;i<3;i++){const q=p[i]/l,f=floor(q);I.push(f);F.push(q-f);}return[I,F];}
function drawStar(dt){const c=W.c,cam=camera(),r=c.R+S.h,Pc=mul(S.n,r);TM+=dt;frameN++;S.sv=(S.sv||0)+dt*S.tk;if(c.cps)geoTex();const [I0,F0]=splitP(Pc,c.Lg),[I1,F1]=splitP(Pc,c.Lg*24),sp=new Float32Array(32),pr=new Float32Array(16);(c.spots||[]).forEach((s,i)=>{for(let k=0;k<3;k++)sp[i*4+k]=s[0][k]*c.R-Pc[k];sp[i*4+3]=s[1];});(c.prom||[]).forEach((s,i)=>{for(let k=0;k<3;k++)pr[i*4+k]=s[0][k]*c.R-Pc[k];pr[i*4+3]=s[1];});
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);to(FB.sc);const dn=c.dn||[.10,.99,.06],nn=norm(dn),dx=norm(cross(nn,[1,.2,.3]));
  use('sun',{uV:cam.V,uTan:[cam.tx,cam.ty],uPx:[...S.T1,...S.T2,...S.n],uPc:S.n,uH:S.h,uRg:c.R,uTg:S.sv/(c.tg||1)*1.6,uLg:c.Lg||1e3,uGrn:c.gran||0,uPxA:2*cam.ty/FB.sc.h,uCps:c.cps||0,uCo:c.corona||0,uTm:c.cps>1?S.sv*C_.c/c.Rs*.05:S.sv/(c.tg||1)*30,uSg:c.chr?min(max(c.Hp*18,c.R*.0028),c.R*.008):0,uHk:c.chr||0,uGlw:0,uI0:I0,uI1:I1,uF0:F0,uF1:F1,uB0:c.B0,uKx:c.kx||[4,4,5],uLd:c.ld||[.4,.5,.6],uMg:c.mag||[0,1,0],uSp:sp,uPr:pr,tGe:GT.Ge||GT.blk,tMw:GT.MW,uNsp:(c.spots||[]).length,uMwK:c.kind==='bh'||c.quark?.5:2.4e-5,uQk:c.quark?1:0,uDsk:c.disk||0,uRsk:11,uDn:nn,uDx:dx});gl.bindVertexArray(vao0);gl.drawArrays(gl.TRIANGLES,0,3);
  S.lux=1;S.Lr=c.kind==='bh'?.05:c.quark?.5:1;post(dt,cam);}
/* ---------- 가상의 천체: 정의, 하늘 지도, 그리기 ----------
   길이의 단위: 웜홀 = 목 반지름 ρ, 화이트홀 = 지평선 반지름 Rs. S.l = 목에서 잰 거리(웜홀은 반대편에서 음수), S.n = 중심에서 본 방향, S.G = 카메라의 틀(오른쪽, 앞, 위) */
/* 카를손의 R_F와 그것으로 셈한 타원 적분: 셰이더와 같은 식 (이름표의 자리를 구할 때 씀) */
function RF_(x,y,z){for(let i=0;i<9;i++){const a=sqrt(x),b=sqrt(y),c=sqrt(z),l=a*b+b*c+c*a;x=(x+l)/4;y=(y+l)/4;z=(z+l)/4;}const m=(x+y+z)/3,X=1-x/m,Y=1-y/m,Z=-X-Y,e=X*Y-Z*Z,f=X*Y*Z;return(1-e*.1+f/14+e*e/24-3*e*f/44)/sqrt(m);}
function wmPhi(al,l){const rc=sqrt(1+l*l),sa=sin(al),ca=cos(al),b=rc*sa;if(b<1){const L=ca>0?l:-l,s=1/rc;let f=s*RF_(max(1-s*s,0),1-sa*sa,1);if(L<0)f=2*RF_(0,max(1-b*b,1e-14),1)-f;return b*f;}
  const f=sa*RF_(ca*ca,1-1/(rc*rc),1);return ca*l>0?f:2*RF_(0,max(1-1/(b*b),1e-14),1)-f;}
/* 카메라에서 (side 쪽, 방향 ns, 거리 rs)에 있는 것이 보이는 방향: 가장 곧은 길 하나만 */
function wmSee(ns,rs,side){const l=S.l,rc=sqrt(1+l*l),n=S.n,c=clamp(dot(n,ns),-1,1),Th=acos(c),t=norm(add(ns,n,-c)),ed=asin(1/rc),same=side*l>=0;let a=0,b=same?PI-ed-1e-9:ed-1e-9;const up=l>=0?1:-1,al=g=>same?(up>0?g:PI-g):(up>0?PI-g:g),f=g=>{const A=al(g);return wmPhi(A,l)-asin(min(rc*sin(A)/rs,1));};
  if(f(b)<Th)return null;for(let i=0;i<44;i++){const m=(a+b)/2;if(f(m)<Th)a=m;else b=m;}const A=al((a+b)/2);return add(mul(n,cos(A)),t,sin(A));}
const XKIND={disk:0,irr:1,E:2};
/* 은하 좌표의 틀: v = 중심이 보일 방향, 원반은 화면에서 비스듬히 */
function galFrame(v,off,tilt,roll){const u=norm(cross(v,abs(v[1])>.9?[1,0,0]:[0,1,0])),w=cross(u,v),gx=norm(add(add(mul(v,cos(off)),u,sin(off)*cos(roll)),w,sin(off)*sin(roll)));let ax=norm(add(mul(w,cos(tilt)),u,sin(tilt)));ax=norm(add(ax,gx,-dot(ax,gx)));const gy=cross(ax,gx);return[gx,gy,ax];}
/* 하늘 지도 한 장을 띠로 나눠 그림 (약한 그래픽 칩이 한 번에 오래 붙들리지 않게) */
async function skyMap(sk,F,p0,p1,my,msg){if(sk.kind==='void')return tex(2,1,'rgba8',{data:new Uint8Array(8)});const w=Q.sky||(Q.ph?1536:2048),h=w>>1,T=tex(w,h,'h4',{rep:2,lv:floor(log(w)/log(2))+1}),f=fbo([T]),ty=XKIND[sk.kind]==null?0:XKIND[sk.kind],K=8;
  const m=[F[0][0],F[1][0],F[2][0],F[0][1],F[1][1],F[2][1],F[0][2],F[1][2],F[2][2]],pi=sk.pitch||.32;
  for(let i=0;i<K;i++){to(f);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,floor(h*i/K),w,ceil(h/K)+1);use('xsky',{uSz:[w,h],uGa:m,uGx:[sk.R0,sk.z0,sk.sf,sk.du],uGy:[ty,clamp(sk.bt||.08,.02,.8),sk.arms||2,-(sk.spin||1)/Math.tan(pi)],uGz:[sk.gain||1,(sk.seed||1)*1.7,sk.k0||17,0],uSi:(sk.seed|0)*7+11});tri();gl.disable(gl.SCISSOR_TEST);if(msg)load(msg,lerp(p0,p1,(i+1)/K));gl.flush();await rest();if(my!==tok)return null;}
  gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,T.t);gl.generateMipmap(gl.TEXTURE_2D);del(f);return T;}

/* app.js가 준 값 → 보기에 필요한 값 */
function exoOf(r,c){c.exo=r.kind;c.star={E:0,rho:.005,rgb:[1,1,1],T:0,name:''};c.day=Infinity;c.om=c.omS=0;c.R=1;c.g=0;c.sides=r.sides||[];c.px={key:.16,lm:.12,bl:.05};
  if(r.kind==='wm'){c.rho=r.b*C_.AU;c.l0=5.2;c.l1=5.2;c.lnear=1.15;c.lfar=19;}
  if(r.kind==='wh'){const M=r.M*C_.Ms;c.M=M;c.Rs=c.rho=2*C_.G*(r.G||1)*M/(C_.c*C_.c);c.l0=13.5;c.lnear=1.6;c.lfar=34;c.lmin=1.12;c.px={key:.155,lm:.62,bl:.05};}
  if(r.kind==='cs'){c.rho=1;c.l0=r.loop?3.6:6;c.lnear=r.loop?1.7:2;c.lfar=r.loop?11:16;c.lmin=.25;c.dReal=8*PI*(r.gmu||1e-6);c.dBig=max(.42,min(c.dReal,1.5));c.px={key:.16,lm:.12,bl:.045};}
  return c;}
/* 두 하늘의 점광원: 쪽마다 별 하나(또는 둘)와 행성 몇 개. 거리는 가정한 값 (목 반지름의 약 30배) */
const AXS=[[1,0,0],[0,0,-1],[0,1,0]];
function exoSrc(){const c=W.c,S8=new Float32Array(32),C8=new Float32Array(32);c.pts=[];c.sides.forEach((q,k)=>{const st=q.star;if(!st)return;const R=rng((q.sky.seed||1)*131+k*7+5),ra=st.R*C_.Rs/c.rho,rs=max(30,ra*13);
    /* 처음 화면에서: 이쪽 별은 입구의 뒤쪽 옆에, 저쪽 별은 건너가면 앞쪽 옆에 */
    const d=k?norm([sin(.33)*cos(.5),sin(.33)*sin(.5),cos(.33)]):norm([-.40,.17,-1]),X=mul(d,rs),b=starRGB(clamp(st.T,1200,40000),1),put=(j,P,a,col,o)=>{const r=hypot(...P),n=mul(P,1/r),i=(k*4+j)*4;S8.set([n[0],n[1],n[2],r],i);C8.set([...col,a],i);c.pts.push(Object.assign({side:k?-1:1,n,r,a},o));};
    put(0,X,ra,b.map(x=>x*2200),{star:1,name:st.name,sub:st.sub});
    const u=norm(cross(d,[.2,1,.1])),v=cross(u,d);(q.planets||[]).slice(0,3).forEach((p,i)=>{const a=p.a*C_.AU/c.rho,s=clamp(a,1.2+i*1.7,4.2+i*3.6),f=R()*TAU,w=add(mul(u,cos(f)*s),v,sin(f)*s*.55),P=add(X,w,1);put(i+1,P,p.r*C_.Re/c.rho,(p.col||[.8,.85,1]).map(x=>x*3.2),{pl:p,name:p.name,sub:p.type,far:a>s*1.01||a<s*.99});});});
  c.uS=S8;c.uC=C8;}
function exoGL(k,a){a('xsky',G_FS,G_XSKY);if(k==='wm')a('xo',G_SKYV,G_WM);if(k==='wh'){a('xo',G_SKYV,G_WH);a('whv',G_SKYV,G_WHV);a('cln',G_FS,G_CLN);}if(k==='cs'){a('xo',G_SKYV,G_CS);a('lpc',G_LPV,G_LPF);}}
/* 하늘 지도를 만들고 처음 자리를 잡음 */
async function exoInit(my,T){const c=W.c;S.n=[0,0,1];S.G=AXS.map(x=>x.slice());S.l=c.l0;S.v=[0,0,0];GT.sky=[];gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  for(let k=0;k<2;k++){const q=c.sides[k];if(!q)continue;const sk=q.sky,R=rng((sk.seed||1)*977+k*31),v=k?[-S.n[0],S.n[1],S.n[2]]:mul(S.n,-1),F=sk.F||galFrame(v,(.42+R()*.25)*(R()<.5?-1:1),(.30+R()*.35)*(R()<.5?-1:1),R()*.5);const t=await skyMap(sk,F,lerp(.8,1,k/2),lerp(.8,1,(k+1)/2),my,T);if(!t||my!==tok)return false;GT.sky[k]=t;}
  if(!GT.sky[1])GT.sky[1]=GT.sky[0];if(c.exo==='wh'){initCloud();goneX();}if(c.exo==='cs')initCs();exoSrc();return true;}
const inG=v=>{const G=S.G;return[0,1,2].map(i=>G[0][i]*v[0]+G[1][i]*v[1]+G[2][i]*v[2]);};
function drawExo(dt){const c=W.c,cam=camera(),uG=[...inG(cam.r),...inG(cam.u),...inG(mul(cam.f,-1))],K=q=>[q.br==null?(c.exo==='wh'?.75:1.1):q.br,q.st==null?1:q.st,min(1,q.sky.sf||0),q.sky.seed%89];TM+=dt;frameN++;gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);to(FB.sc);
  if(c.exo==='wh')return drawWh(dt,cam,uG,K(c.sides[0]));if(c.exo==='cs')return drawCs(dt,cam,uG,K(c.sides[0]));
  const A0=c.sides[0],B0=c.sides[1]||A0;use('xo',{uG,uTan:[cam.tx,cam.ty],uN:S.n,uL:S.l,uPxA:2*cam.ty/FB.sc.h,tA:GT.sky[0],tB:GT.sky[1],uKa:K(A0),uKb:K(B0),uS:c.uS,uC:c.uC,uTm:TM});tri();
  S.lux=1;S.Lr=1;post(dt,cam);}

/* 은하 밖의 하늘인지: 0이면 은하 안 */
const igX=()=>{const q=W.c.sides[0];return q.sky.kind==='void'?(q.br==null?1:max(q.br,1e-4)):0;};
/* 은하 밖의 화이트홀: 가장 가까운 은하를 실제 크기와 거리로 */
function goneX(){const c=W.c,q=c.sides[0],g=q.near;c.gone=new Float32Array(8);if(!g||q.sky.kind!=='void')return;const R=rng((g.seed||1)*7+3),d=norm([-.50,.24,-1]),w=clamp(g.R/g.d,.012,.35);c.gone.set([...d,w,g.kind==='E'?.75:.35+R()*.5,R()*PI,clamp(g.sf,0,1),.55+R()*.35]);c.goneD=d;}
/* 휘는 빛의 표 (블랙홀과 같은 표) */
function geoWh(){const u0=1/S.l;if(GT.Ge&&abs(u0/W.gu-1)<1e-3)return;W.gu=u0;const d=W.gd=geoLUT(min(u0,.985),1,false);if(GT.Ge){gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,GT.Ge.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GN_,2,gl.RGBA,gl.FLOAT,d);}else GT.Ge=tex(GN_,2,'h4',{data:d});}
function drawWh(dt,cam,uG,K){const c=W.c;geoWh();S.fl=(S.fl||0)+dt*S.tk*1.15;const w=max(2,round(FB.sc.w*.5)),h=max(2,round(FB.sc.h*.5));if(!FB.vo||FB.vo.w!==w||FB.vo.h!==h){del(FB.vo);del(GT.Vo);GT.Vo=tex(w,h,'h4');FB.vo=fbo([GT.Vo]);}
  const u={uG,uTan:[cam.tx,cam.ty],uN:S.n,uL:S.l};to(FB.vo);use('whv',u);set({tN3:GT.N3,uTm:S.fl,uPow:c.raw.pow==null?1:c.raw.pow,uCo:.05,uCt:[9500,1.2,.85],uNs:Q.ph?52:68});tri();
  to(FB.sc);use('xo',u);set({uPxA:2*cam.ty/FB.sc.h,uPs:[1/w,1/h],tV:GT.Vo,tA:GT.sky[0],tGe:GT.Ge,uKa:K,uIg:igX(),uGo:c.gone||new Float32Array(8)});tri();S.lux=1;S.Lr=.22;post(dt,cam);}
/* 먼 곳의 방향 g가 휘어진 하늘에서 보이는 방향 (첫째 상) */
function whSee(g){const d=W.gd;if(!d)return null;const c=clamp(dot(S.n,g),-1,1),T=acos(c),t=norm(add(g,S.n,-c));let a=-1;for(let i=0;i<GN_;i++){if(d[i*4+1]>.5)continue;if(d[i*4]<T&&d[i*4]>=0)break;a=i;}if(a<0)return null;const A=a/(GN_-1)*PI;return add(mul(S.n,cos(A)),t,sin(A));}
/* 끈 뒤에 놓인 은하들: 하나는 처음 화면에서 끈의 바로 뒤에 */
function initCs(){const c=W.c,R=rng((c.raw.seed||1)*61+9),A_=new Float32Array(28),B_=new Float32Array(28),G=c.raw.gals||[],lp=c.raw.loop;c.gals=[];for(let i=0;i<7;i++){const fr=(.5+i/7+(i?(R()-.5)*.05:0))%1,d=i?14+R()*24:17,sz=(i?1.5+R()*2.2:3.3)*(lp?.8:1),y=i?(R()-.5)*d*.42:1.2,sf=G[i]?G[i].sf:.2+R()*.8;A_.set([d,0,y,lp&&!i?0:sz],i*4);B_.set([G[i]&&G[i].E?.62+R()*.3:.28+R()*.65,R()*PI,clamp(sf,0,1),.55+R()*.35],i*4);if(!(lp&&!i))c.gals.push({i,d,fr,ph:0,y,sz,name:G[i]&&G[i].name});}
  c.uGa=A_;c.uGb=B_;S.ph=0;S.dl=lp?0:c.dBig;S.real=false;}
function drawCs(dt,cam,uG,K){const c=W.c,P=mul(S.n,S.l),lp=c.raw.loop,a=atan2(P[0],P[2]);S.dl+=((lp?0:S.real?c.dReal:c.dBig)-S.dl)*(1-exp(-dt*2.2));if(S.pa!=null){let d=a-S.pa;d-=TAU*round(d/TAU);S.ph+=d;}else S.ph=a;S.pa=a;const per=TAU-S.dl;S.ph-=per*round(S.ph/per);for(const q of c.gals){q.ph=q.fr*per;c.uGa[q.i*4+1]=q.ph;}S.fl=(S.fl||0)+dt*(lp?.55:.8);
  use('xo',{uG,uTan:[cam.tx,cam.ty],uP:P,uPxA:2*cam.ty/FB.sc.h,uTm:S.fl,uPh:S.ph,uDl:S.dl,uLine:lp?0:1,tA:GT.sky[0],uKa:K,uIg:igX(),uGa:c.uGa,uGb:c.uGb});tri();
  if(lp){const nl=round(clamp(TAU/max(S.l-.6,.4)/cam.ty*FB.sc.h/2/3,240,900));gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use('lpc',{uG,uTan:[cam.tx,cam.ty],uRs:[FB.sc.w/2,FB.sc.h/2],uP:P,uTm:S.fl,uW:max(7,FB.sc.h/75),uKp:[.42,.9],uNs:nl});gl.bindVertexArray(vao0);gl.drawArrays(gl.TRIANGLES,0,nl*6);gl.disable(gl.BLEND);}
  S.lux=1;S.Lr=1;post(dt,cam);}
/* ---------- 움직임 ---------- */
const IN={mx:0,my:0,jx:0,jy:0,jr:0,up:0,dn:0,run:0,jump:0,yaw:0,pitch:0},KEY={};
/* 큰 원을 따라 나아감. 방향 틀(T1, T2)도 함께 옮겨 극에서도 어긋나지 않음 */
function advance(dx,dy,r){const d=hypot(dx,dy);if(d<1e-9)return;const a=d/r,ux=dx/d,uy=dy/d,s=sin(a),c=cos(a),t=add(mul(S.T1,ux),S.T2,uy),p=add(mul(S.T1,-uy),S.T2,ux),t2=add(mul(t,c),S.n,-s);
  S.n=norm(add(mul(S.n,c),t,s));let a1=add(mul(t2,ux),p,-uy),a2=add(mul(t2,uy),p,ux);a2=norm(add(a2,S.n,-dot(a2,S.n)));a1=add(a1,S.n,-dot(a1,S.n));S.T1=norm(add(a1,a2,-dot(a1,a2)));S.T2=a2;}
/* 태어난 자리에서 북쪽을 보게 놓음 */
function place(n){S.n=norm(n);const e=norm([-S.n[2],0,S.n[0]+1e-9]);S.T1=e;S.T2=norm(add([0,1,0],S.n,-S.n[1]));S.gh=null;S.v=[0,0,0];S.on=false;}
const heading=()=>((S.yaw-atan2(S.T1[1],S.T2[1]))%TAU+TAU)%TAU;
function sunNow(){if(W.c.exo)return;const c=W.c,l=S.sunLon,d=S.dec;S.sunP=[cos(d)*cos(l),sin(d),cos(d)*sin(l)];const loc=p=>[dot(p,S.T1),dot(p,S.T2),dot(p,S.n)];S.sun=loc(S.sunP);const f=c.star.far,cl=c.star.close;if(f||cl){const a=S.binA,q=cl?norm(add(S.sunP,[-sin(l)*cos(a),sin(a)*.12,cos(l)*cos(a)],cl.sep)):[cos(l+2.2)*cos(.3),sin(.3),sin(l+2.2)*cos(.3)];S.sun2=loc(q);}
  if(c.moons){const M=c.moons[0];const p=M.fix||(()=>{const a=S.sunLon+1.25-S.time*TAU/2551443;return[cos(a)*cos(.09),sin(.09),sin(a)*cos(.09)];})();S.moonD=loc(p);}
  if(c.ring){S.ringN=[...loc([0,1,0]),0];const k=(c.R+S.h+S.eye)/c.R;S.ringC=mul([0,0,1],k);}}
function clock(dt){const c=W.c,t=dt*S.tk;S.time+=t;S.sunLon-=c.omS*t;S.sid+=c.om*t;S.binA=(S.binA||0)+(c.star.close?t*TAU/(86400*12):0);}
/* ---------- 몸의 움직임 ----------
   걸음: 보폭은 동역학적 닮음 (Alexander 1976: 두 걸음의 길이 = 2.3 l (v²/gl)^0.3, l 다리 길이 0.92 m). 그래서 중력이 약한 달에서는 걸음이 느리고 길어짐.
   눈높이의 오르내림: 걷기는 뻗은 다리를 반지름으로 도는 호 (뒤집힌 진자), 뛰기는 발이 땅에서 떨어져 있는 동안의 포물선. 다리가 굽어 줄어드는 몫 0.7과 0.6은 가정 */
const LEG=.92,calm=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){return false;}};
function gait(dt,dh){const kb=S.kb||1,rt=dt/kb,v=S.on&&S.mode==='walk'?hypot(S.v[0],S.v[1]):0;
  if(S.on&&S.was){S.lag=clamp((S.lag||0)-dh,-.35,.35);}else if(S.on&&!S.was&&S.vz<-.4)S.dv=clamp(S.vz*.5,-2.4,0);S.was=S.on;
  S.lag=(S.lag||0)*exp(-rt*11); /* 작은 턱은 다리가 받아냄 */
  S.dv=(S.dv||0)-((S.dz||0)*190+(S.dv||0)*21)*rt;S.dz=(S.dz||0)+S.dv*rt; /* 내려앉을 때 무릎이 굽음 */
  let A=0,B=0;if(v>.12&&!S.calm){const Fr=v*v/(S.g*LEG),st=1.15*LEG*pow(Fr,.3),T=st/v,q=ss(.45,.8,Fr),w=.7*(LEG-sqrt(max(LEG*LEG-st*st/4,.35)));S.ph=((S.ph||0)+dt/T)%2;A=min(lerp(w,.6*S.g*T*T/8,q),.10);B=lerp(.022,.012,q);}
  {const f=clamp((4-kb)/3,0,1);A*=f;B*=f;} /* 빨리 감을 때 발걸음마다 화면이 떨리지 않게 */
  const k=1-exp(-rt*7);S.ba=(S.ba||0)+(A-(S.ba||0))*k;S.bb=(S.bb||0)+(B-(S.bb||0))*k;const a=PI*(S.ph||0);
  S.bz=clamp(S.lag+S.dz-S.ba*.5*cos(2*a),-.6,.5);S.bx=S.bb*sin(a);}
/* 둘러보기: 손가락이 움직인 만큼을 몇 장면에 나눠 부드럽게 돌리고, 손을 떼면 그때의 빠르기로 잠깐 미끄러짐 */
const LK={x:0,y:0,vx:0,vy:0,h:0,fl:0},lookOff=()=>{LK.x=LK.y=LK.vx=LK.vy=0;};
function look(dt){if(S.intro){lookOff();return;}const q=1-exp(-dt/.035);let ax=LK.x*q,ay=LK.y*q;LK.x-=ax;LK.y-=ay;
  if(LK.h){const e=1-exp(-dt/.05);LK.vx+=(ax/dt-LK.vx)*e;LK.vy+=(ay/dt-LK.vy)*e;}else{const e=LK.fl?exp(-dt/.14):0;if(LK.fl){ax+=LK.vx*dt*.8;ay+=LK.vy*dt*.8;}LK.vx*=e;LK.vy*=e;}
  S.yaw+=ax;S.pitch=clamp(S.pitch+ay,-1.54,1.54);
  /* 날 때는 도는 쪽으로 몸을 조금 기울이고, 빠를수록 시야를 조금 넓힘 */
  const fly=S.mode==='fly'&&!W.c.exo&&!W.c.cps&&!S.calm,v=fly||S.mode==='walk'?hypot(...S.v):0,f=fly?clamp(v/max(S.vm||1,1e-9),0,1):0,t1=clamp(ax/dt*.10*f,-.16,.16),t2=S.calm||W.c.exo?0:fly?(IN.run||IN.jr?.10:.03)*f:S.mode==='walk'?.05*ss(2,5,v):0;
  S.roll=(S.roll||0)+(t1-(S.roll||0))*(1-exp(-dt*4));S.fw=(S.fw||0)+(t2-(S.fw||0))*(1-exp(-dt*3));}
const seaFloor=h=>W.land&&W.land.sea?max(h,-1.35):h;
function move(dt){const c=W.c,g=S.g=c.g*pow(c.R/(c.R+S.h),2),r=c.R+S.h,sy=sin(S.yaw),cy=cos(S.yaw),V=S.v,a=W.atm,rho=S.rho=c.F?c.F.Pz(S.h)*1e5*c.F.mu*1e-3/(C_.Rg*c.F.Tz(S.h)):a?a.rho*exp(-(S.h)/a.H):0;let ix=IN.mx,iy=IN.my;const il=hypot(ix,iy);if(il>1){ix/=il;iy/=il;}
  if(S.intro){S.hc=null;intro(dt);return;}if(S.mode!=='fly')S.hc=null;
  S.gh=W.land?seaFloor(ground(...S.xy)):null;
  if(S.mode==='walk'){const h0=S.h,p=probe,e=2,sl=p?[(ground(S.xy[0]+e,S.xy[1])-ground(S.xy[0]-e,S.xy[1]))/(2*e),(ground(S.xy[0],S.xy[1]+e)-ground(S.xy[0],S.xy[1]-e))/(2*e)]:[0,0];S.sl=sl;
    const wade=W.land.sea&&S.gh<-.4?clamp(1+(S.gh+.4)*.8,.3,1):1,sp=(IN.run||IN.jr?runV(g):walkV(g))*wade;let tx=(sy*iy+cy*ix)*sp,ty=(cy*iy-sy*ix)*sp;
    if(S.on){const X=S.EX||[1,0,0],Y=S.EY||[0,1,0],up=(sl[0]*(X[0]*tx+X[1]*ty)+sl[1]*(Y[0]*tx+Y[1]*ty))/(hypot(tx,ty)||1);const k=clamp(1-max(up,0)*.85,.12,1);tx*=k;ty*=k;const am=min(.75*g,9)*dt,dx=tx-V[0],dy=ty-V[1],d=hypot(dx,dy);const q=d>am?am/d:1;V[0]+=dx*q;V[1]+=dy*q;
      if(IN.jump&&jumpV(g)>.3){V[2]=jumpV(g);S.on=false;S.jumpH=0;S.y0=S.h;}else V[2]=0;IN.jump=0;}
    else{IN.jump=0;V[2]-=g*dt;S.jumpH=max(S.jumpH||0,S.h-(S.y0||S.h));}
    if(rho>0){const v=hypot(...V),k=.5*rho*CdA/M_*v*dt,q=1/(1+k);V[0]*=S.on?1:q;V[1]*=S.on?1:q;V[2]*=q;}
    advance(V[0]*dt*c.R/r,V[1]*dt*c.R/r,c.R);S.h+=V[2]*dt;S.xy=camXY();const gh=seaFloor(ground(...S.xy));S.gh=gh;
    if(S.h<=gh||S.on&&S.h-gh<.4+hypot(V[0],V[1])*dt*1.2){if(!S.on&&V[2]<-6)land_(-V[2]);if(S.h<=gh&&!S.on)S.on=true;S.h=gh;S.vz=V[2];if(S.on)V[2]=0;}else S.on=false;gait(dt,S.h-h0);}
  else if(S.mode==='fall'){ /* 땅이 없는 천체에서 떨어지기: 중력과 공기 저항만 */const n=max(1,min(60,ceil(S.tk))),h=dt*S.tk/n;for(let i=0;i<n;i++){const ro=c.F?c.F.Pz(S.h)*1e5*c.F.mu*1e-3/(C_.Rg*c.F.Tz(S.h)):0,v=hypot(...V),q=1/(1+.5*ro*CdA/M_*v*h);V[2]-=S.g*h;for(let k=0;k<3;k++)V[k]*=q;S.h+=V[2]*h;if(S.h<c.hmin){S.h=c.hmin;V[2]=0;S.mode='fly';modeUI();deep();break;}}advance(V[0]*dt*S.tk*c.R/r,V[1]*dt*S.tk*c.R/r,c.R);}
  else{ /* 날기: 이동 키는 보는 쪽의 수평 방향으로만, 높이는 올라가기·내려가기로만 바뀜. 산이 가로막으면 넘어간 뒤 원래 고도(S.hc)로 돌아옴 */
    const kb=S.kb||1,al=max(S.h-(S.gh==null?0:S.gh),0),vm=S.vm=(c.vfly?c.vfly(S.h):clamp(6+al*.9,8,c.R*(c.cps?.5:.12)))*(IN.run||IN.jr?min(5,8/kb):1),ud=IN.up-IN.dn,t=[(sy*iy+cy*ix)*vm,(cy*iy-sy*ix)*vm,ud*.8*vm],q=1-exp(-dt*(il||ud?4.2:4.6));S.on=S.was=false;gait(dt*kb,0);for(let i=0;i<3;i++)V[i]+=(t[i]-V[i])*q;
    advance(V[0]*dt*kb*c.R/r,V[1]*dt*kb*c.R/r,c.R);S.h=min(S.h+V[2]*dt*kb,c.R*(c.hmax||4));if(S.hc==null||ud||abs(V[2])>.02*vm)S.hc=S.h;else if(S.h>S.hc)S.h=max(S.hc,S.h-min((S.h-S.hc)*1.2,.35*vm)*dt*kb);
    S.xy=A?camXY():[0,0];if(W.land){const gh=seaFloor(ground(...S.xy));S.gh=gh;const fl=max(gh,W.land.sea?0:-1e9)+.2;if(S.h<fl){S.lag=clamp((S.lag||0)-(fl-S.h),-.35,.35);S.h=fl;if(V[2]<0)V[2]=0;if(ud<0)S.hc=fl;}}else if(S.h<c.hmin){S.h=S.hc=c.hmin;V[2]=max(V[2],0);deep();}S.on=false;}}
/* 더 내려갈 수 없는 곳 */
function deep(){const c=W.c,now=TM;if(now-(S.dpT||-99)<9)return;S.dpT=now;say(c.fluid?(c.look.k==='bd'||c.F.T1>700?L('여기보다 아래는 어떤 탐사선도 버틸 수 없이 뜨거워요 ('+degC(c.F.Tz(S.h))+')','No probe could survive the heat below this point ('+degC(c.F.Tz(S.h))+')'):L('이 깊이(약 '+nf(c.F.Pz(S.h),0)+'기압)에서는 탐사선도 버티지 못해요. 갈릴레오 탐사선은 목성의 약 22기압에서 신호가 끊겼어요','Probes do not survive below this depth (about '+nf(c.F.Pz(S.h),0)+' atm). The Galileo probe fell silent at about 22 atm inside Jupiter')):c.cps>1?L('사건의 지평선 바로 바깥이에요. 여기서 멈춰 있으려면 무한에 가까운 추진력이 필요하고, 안으로 들어가면 되돌아올 수 없어요','You are just outside the event horizon. Hovering here needs almost unlimited thrust, and there is no way back from inside'):c.cps?L('표면에 닿기 직전이에요','You are just above the surface'):L('광구예요. 디딜 땅은 없고, 더 내려가면 점점 뜨겁고 짙은 플라스마가 이어져요','This is the photosphere. There is no ground, only hotter and denser plasma below'),8);}
function land_(v){const h=v*v/(2*C_.g0);if(h>2.2)say(L('내려앉은 빠르기 '+v.toFixed(1)+' m/s: 지구에서 '+h.toFixed(0)+' m 높이에서 떨어진 것과 같은 충격이에요','Touched down at '+v.toFixed(1)+' m/s: the same impact as a '+h.toFixed(0)+' m fall on Earth'));}
const c0min=()=>W.land?-1e9:W.c.hmin;
/* 착륙: 멀리서 다가가 내려앉음 */
function intro(dt){const q=S.intro;q.t+=dt/q.T;const u=clamp(q.t,0,1),e=u*u*(3-2*u),b0=q.b0||0,h=b0+exp(lerp(log(q.h0),log(q.h1),e));place2(q.n,-(h-b0)*1.1*(1-ss(.8,1,u)),q.yaw);S.gh=q.gh;S.xy=A?camXY():[0,0];S.h=(q.gh||0)*ss(.55,.95,u)+h;S.pitch=lerp(q.p0,q.p1,ss(.25,1,u));S.h=max(S.h,c0min());if(u>=1){S.intro=null;S.v=[0,0,0];S.mode=q.mode;if(q.done)q.done();}}
function place2(n,b,yaw){const v=S.v,g=S.gh;place(n);S.gh=g;S.yaw=yaw;advance(sin(yaw)*b,cos(yaw)*b,W.c.R);S.v=v;}
/* 내릴 곳 고르기: 볼거리가 있고 평평한 땅 */
function pickSite(seed,home){const c=W.c,LN=W.land,R=rng(seed*7919+17);let best=null,bs=-1e9;if(!LN){if(c.spots&&c.spots.length&&home){const s=c.spots[0],t=norm(cross(s[0],[0,1,0]));return norm(add(add(s[0],t,-s[1]*1.5/c.R),[0,1,0],-s[1]*.9/c.R*sign(s[0][1])));}const la=c.ring?(R()<.5?-1:1)*(.30+R()*.25):(R()-.5)*1.1,lo=R()*TAU;if(c.tidal){const a=.5+R()*.75,b=R()*TAU;return[cos(a),sin(a)*sin(b)*.7,sin(a)*cos(b)];}return[cos(la)*cos(lo),sin(la),cos(la)*sin(lo)];}
  for(let i=0;i<260;i++){let n;if(c.key==='moon'){const x=.42+R()*.16,b=R()*TAU,q=sqrt(1-x*x);n=[x,q*sin(b),q*cos(b)];}else if(c.tidal){const dk=c.look.k==='lava',a=dk?PI/2+c.star.rho*(c.glowL*3e4<c.star.E?1.1:.4)+.03+R()*.05:.55+R()*.75,b=R()*TAU;n=[cos(a),sin(a)*sin(b),sin(a)*cos(b)];}else{const y=(R()-.5)*1.5,q=sqrt(max(0,1-y*y)),l=R()*TAU;n=[q*cos(l),y,q*sin(l)];}
    const m=macAt(LN.mac,n);let s=R()*.35-abs(m[1]-.38)*.9;if(LN.sea){if(m[0]<25)continue;s-=max(0,m[0]-900)/900;let near=0;for(let k=0;k<6;k++){const a=k*TAU/6,p=norm([n[0]+cos(a)*.02,n[1]+sin(a)*.02,n[2]+sin(a+1)*.02]);if(macAt(LN.mac,p)[0]<0)near=1;}s+=near*.55;if(c.plant){s-=abs(n[1])*.35;const q=mapAt(c.maps,n),y=.2126*pow(q[0]/255,2.2)+.7152*pow(q[1]/255,2.2)+.0722*pow(q[2]/255,2.2);s+=(1-ss(.075,.16,y))*1.3;if(m[0]<70)s-=.8;}}
    if(W.cl&&c.maps&&c.maps.c){const M=c.maps,q=cloudMap(M,n);s-=abs(q-.42)*.8;}if(c.look.k==='lava')s+=m[0]>LN.P[2]?0:-1;if(s>bs){bs=s;best=n;}}
  return best||[1,0,0];}
/* l층(간격 0.1·2^l m)을 읽어 둘레에서 가장 평평한 마른 땅으로 옮김. 없으면 false */
function flatten(l){const v=LV[l%NL];if(!v.ok||v.l!==l)return false;const n=min(Q.TN,256),o=(Q.TN-n)>>1,d=new Uint8Array(n*n*4);gl.bindFramebuffer(gl.FRAMEBUFFER,FB.L);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,GT.H.t,0,v.k);gl.readPixels(o,o,n,n,gl.RGBA,gl.UNSIGNED_BYTE,d);const H=new Float32Array(n*n);for(let i=0;i<n*n;i++)H[i]=((d[i*4]*65536+d[i*4+1]*256+d[i*4+2])/16777216-.5)*v.range+v.href;
  let b=1e9,bi=0,bj=0;const m=n/2,sea=W.land.sea,pl=W.c.plant;for(let j=8;j<n-8;j+=2)for(let i=8;i<n-8;i+=2){const h=H[j*n+i];if(sea&&h<(pl?16:4))continue;const s1=hypot(H[j*n+i+3]-H[j*n+i-3],H[(j+3)*n+i]-H[(j-3)*n+i])/(6*v.s),s2=hypot(H[j*n+i+8]-H[j*n+i-8],H[(j+8)*n+i]-H[(j-8)*n+i])/(16*v.s),k=s1+s2*.6-clamp((h-H[m*n+m])/400,-.2,.25)*(sea?.3:1)+hypot(i-m,j-m)/n*.25+(sea?ss(40,400,h)*.3:0)+(pl?abs(d[(j*n+i)*4+3]/255-.475+plFb(S.n))*1.6:0);if(k<b){b=k;bi=i;bj=j;}}
  if(b>1e8)return false;const X=v.cx+(bi+.5-m)*v.s,Y=v.cy+(bj+.5-m)*v.s,Z=sqrt(W.c.R**2-X*X-Y*Y);S.n=norm([0,1,2].map(i=>A.E[i]*X+A.N[i]*Y+A.n[i]*Z));return true;}
/* 그 자리의 지도 색 (sRGB) */
function mapAt(M,n){const i=floor(fr0(atan2(n[2],n[0])/TAU)*M.w)%M.w,j=clamp(floor((.5-asin(clamp(n[1],-1,1))/PI)*M.h),0,M.h-1),o=(j*M.w+i)*4,d=M.b8||(M.b8=new Uint8Array(M.d.buffer));return[d[o],d[o+1],d[o+2]];}
/* 그 자리의 구름 양 (구름 지도에서) */
function cloudMap(M,n){const i=floor(fr0(atan2(n[2],n[0])/TAU)*M.w)%M.w,j=clamp(floor((.5-asin(clamp(n[1],-1,1))/PI)*M.h),0,M.h-1);return M.c[j*M.w+i]/255;}
/* ---------- 가상의 천체 둘레에서 움직이기 ----------
   3D 보기 = 중심을 바라보며 둘레를 도는 카메라, 1인칭 = 앞을 향해 날아가는 카메라. 둘 다 같은 자리와 방향 틀(S.n, S.l, S.G)을 씀 */
const rotP=(v,a,b,g)=>{const p=dot(v,a),q=dot(v,b),c=cos(g)-1,s=sin(g);return add(add(v,a,c*p-s*q),b,c*q+s*p);};
const isWm=()=>W.c.exo==='wm',radX=()=>isWm()?sqrt(1+S.l*S.l):S.l;
/* d만큼 나아감 (측지선). 옆으로 dφ 돌 때 방향 틀은 (1 − dr/dℓ)dφ만큼 따라 돌아서, 목을 지나 반대편으로 나가도 어긋나지 않음 */
function goX(d){const n=S.n,dl=dot(d,n),t=add(d,n,-dl),dt=hypot(...t),r=radX(),rp=isWm()?S.l/r:1;if(dt>1e-12){const u=mul(t,1/dt),a=dt/r,g=(1-rp)*a;S.n=norm(add(mul(n,cos(a)),u,sin(a)));if(abs(g)>1e-12)S.G=S.G.map(v=>rotP(v,n,u,g));}S.l+=dl;}
/* 틀을 바르게 펴기: 앞 = f, 위는 지금의 위에 가깝게 */
function setG(f,up){f=norm(f);let u=add(up,f,-dot(up,f));if(hypot(...u)<1e-4)u=cross([1,0,0],f);u=norm(u);S.G=[cross(f,u),f,u];}
/* 지금 보는 방향을 틀로 삼음 */
function rebase(){lookOff();const c=camera(),f=inG(c.f),u=inG(c.u);setG(f,u);S.yaw=S.pitch=0;}
const toCore=()=>mul(S.n,isWm()&&S.l<0?1:-1);
const spdX=()=>isWm()?.42+.42*abs(S.l):W.c.exo==='cs'?.5+.35*S.l:.22+.42*(S.l-1);
/* 화면을 끎: true를 돌려주면 1인칭의 둘러보기를 하지 않음 */
function dragX(dx,dy){S.idle=0;if(!S.orb)return false;const k=.0052;S.ow=[lerp(S.ow[0],dx*k*60,.5),lerp(S.ow[1],dy*k*60,.5)];spinX(dx*k,dy*k);return true;}
function spinX(ax,ay){const n=S.n,G=S.G;if(ax){const b=mul(G[0],-1);S.G=G.map(v=>rotP(v,n,b,ax));S.n=norm(rotP(n,n,b,ax));}if(ay&&W.c.exo==='cs'&&!W.c.raw.loop&&abs(S.n[1]+S.G[2][1]*ay)>.55&&S.n[1]*S.G[2][1]*ay>0)ay=0;if(ay){const m=S.n,b=S.G[2];const H=S.G.map(v=>rotP(v,m,b,ay));S.n=norm(rotP(m,m,b,ay));S.G=H;}}
function zoomX(k){S.idle=0;if(!S.orb)return false;const c=W.c,sd=S.lt<0?-1:1;S.lt=sd*clamp(abs(S.lt)*k,c.lnear,c.lfar);return true;}
function moveX(dt){const c=W.c;if(S.introX){const q=S.introX;q.t+=dt/q.T;const u=clamp(q.t,0,1),e=1-pow(1-u,3);S.l=lerp(q.a,q.b,e);S.lt=S.l;if(S.orb)spinX(q.w*dt*(1-u*.7),0);if(u>=1||(abs(IN.mx)+abs(IN.my)>.2&&!S.orb))S.introX=null;return;}
  if(S.auto){autoX(dt);return;}
  if(S.orb){S.idle=(S.idle||0)+dt;const h=S.held?0:1;S.ow[0]*=exp(-dt*(S.held?14:2.6));S.ow[1]*=exp(-dt*(S.held?14:2.6));if(h)spinX(S.ow[0]*dt,S.ow[1]*dt);if(S.idle>2.5)spinX(.05*dt*min(1,(S.idle-2.5)*.6)*(W.c.exo==='cs'&&!W.c.raw.loop?cos((S.idle-2.5)*.22):1),0);S.l+=(S.lt-S.l)*(1-exp(-dt*7));
    if(S.turn>0){S.turn=max(0,S.turn-dt);const f=toCore(),k=1-exp(-dt*7);setG(add(mul(S.G[1],1-k),f,k),S.G[2]);if(S.turn===0)setG(f,S.G[2]);}else setG(toCore(),S.G[2]);S.v=[0,0,0];return;}
  let ix=IN.mx,iy=IN.my;const il=hypot(ix,iy);if(il>1){ix/=il;iy/=il;}const cy=cos(S.yaw),sy=sin(S.yaw),cp=cos(S.pitch),sp=sin(S.pitch),f=[sy*cp,cy*cp,sp],r=[cy,-sy,0],u=cross(r,f),vm=spdX()*(IN.run||IN.jr?2.6:1),up=(IN.up-IN.dn)*.8,q=1-exp(-dt*(il||up?4:4.4));
  for(let i=0;i<3;i++)S.v[i]+=((f[i]*iy+r[i]*ix+u[i]*up)*vm-S.v[i])*q;const l0=S.l,d=mul(inG(S.v),dt),m=max(1,min(24,ceil(hypot(...d)/.05)));for(let i=0;i<m;i++)goX(i?mul(inG(S.v),dt/m):mul(d,1/m));bodyX(dt);
  if(isWm()){if((l0>0)!==(S.l>0))crossed(S.l>0?0:1);if(abs(S.l)>c.lfar){S.l=c.lfar*sign(S.l);if(TM-(S.farT||-99)>9){S.farT=TM;say(L('여기까지예요. 더 멀어지면 입구가 점처럼 작아 보이지 않아요','This is as far as you can go: any farther and the mouth shrinks to a dot'),4);}}}
  else if(S.l>c.lfar)S.l=c.lfar;S.lt=S.l;setG(S.G[1],S.G[2]);}
/* 목을 지남 */
function crossed(k){if(S.side===k)return;S.side=k;const q=W.c.sides[k],lt=W.c.raw.lt;S.trips=(S.trips||0)+1;bannerX(L(q.gal+'에 도착했어요','You have arrived in '+q.gal),isFinite(lt)&&lt>0?(W.c.same?L('같은 은하의 반대편이에요. ','The far side of the same galaxy. '):'')+L('그냥 갔다면 빛의 속도로도 '+yrs(lt)+' 걸리는 거리예요','Even light would take '+yrs(lt)+' to get here the ordinary way'):L('반대편 입구로 나왔어요','You came out of the other mouth'));if(opts.onSide)opts.onSide(k);uiX();}
const yrs=y=>y<1e4?nf(y,0)+L('년',' years'):big(y)+L(' 년',' years');
/* 저절로 지나가기: 앞을 목 쪽으로 돌리고, 가까울수록 천천히 */
function crossX(){if(S.auto||!isWm())return;S.introX=null;rebase();S.orb=false;S.turn=0;S.auto={t:0,sd:S.l>=0?1:-1,end:W.c.l1};S.v=[0,0,0];uiX();}
function autoX(dt){if(S.auto.k==='wh')return autoWh(dt);const q=S.auto,l=S.l*q.sd,a=abs(l);q.t+=dt;if(abs(IN.mx)+abs(IN.my)>.35&&q.t>.4){S.auto=null;uiX();return;}
  const F=mul(S.n,-q.sd),k=1-exp(-dt*3.2*min(1,q.t/.7));setG(add(mul(S.G[1],1-k),F,k),S.G[2]);if(!S.held){const e=exp(-dt*1.6);S.yaw*=e;S.pitch*=e;}
  const v=(.40+.40*a)*ss(0,1.8,q.t)*(l<0?1-.985*ss(q.end-2.6,q.end,a):1),n=max(1,ceil(v*dt/.05));for(let i=0;i<n;i++){const l0=S.l;S.l-=q.sd*v*dt/n;if((l0>0)!==(S.l>0))crossed(S.l>0?0:1);}S.v=[0,v,0];S.lt=S.l;if(l<0&&(a>q.end-.06||v<.02)){S.auto=null;uiX();}}
/* 3D 보기 ↔ 1인칭 */
function viewX(){if(S.auto)return;S.introX=null;rebase();S.orb=!S.orb;S.v=[0,0,0];S.ow=[0,0];if(S.orb){S.turn=.9;S.lt=(S.l<0?-1:1)*clamp(abs(S.l),W.c.lnear,W.c.lfar);}uiX();}
/* 화이트홀: 쏟아져 나오는 흐름에 밀려남. 지평선은 과거에 있어 어떤 힘으로도 안으로 들어갈 수 없음 */
function bodyX(dt){const c=W.c;if(c.exo==='cs'){if(S.l<c.lmin)S.l=c.lmin;return;}if(c.exo!=='wh')return;const r=S.l,p=.30/pow(r,1.5)+.008/pow(max(r-1,.02),2);S.l=max(c.lmin,r+min(p,3)*dt);if(S.l<c.lmin+.10&&TM-(S.noT||-99)>10&&dot(inG(S.v),S.n)<-.05){S.noT=TM;noWay();}}
const noWay=()=>say(L('여기서부터는 어떤 방법으로도 더 들어갈 수 없어요. 화이트홀의 지평선은 과거에 있어서, 빛조차 밖으로 나오기만 하고 들어가지 못해요','You cannot go any farther, by any means. A white hole’s horizon lies in the past: even light only comes out of it and can never go in'),9);
/* 들어가 보기: 끝까지 다가갔다가 밀려 나옴 */
function tryIn(){if(S.auto)return;S.introX=null;rebase();S.orb=false;S.turn=0;S.auto={k:'wh',t:0,ph:0};S.v=[0,0,0];uiX();}
function autoWh(dt){const q=S.auto,c=W.c;q.t+=dt;if(abs(IN.mx)+abs(IN.my)>.35&&q.t>.4){S.auto=null;uiX();return;}const k=1-exp(-dt*3.2*min(1,q.t/.7));setG(add(mul(S.G[1],1-k),mul(S.n,-1),k),S.G[2]);if(!S.held){const e=exp(-dt*1.6);S.yaw*=e;S.pitch*=e;}
  if(!q.ph){const v=(.10+.62*(S.l-1.13))*ss(0,1.6,q.t);S.l-=v*dt;if(S.l<1.24){q.ph=1;q.t=0;noWay();}}else if(q.ph===1){S.l+=(1.17-S.l)*(1-exp(-dt*1.2));if(q.t>3.2){q.ph=2;q.t=0;}}else{S.l+=(.35+1.15*(S.l-1))*ss(0,.8,q.t)*(1-ss(7.5,9.6,S.l))*dt;if(S.l>9.3||q.t>9){S.auto=null;uiX();}}S.lt=S.l;}
/* ---------- 지금 있는 곳의 이름 (한국어, 영어, 경도, 위도, 반지름°). 지구, 화성, 달만 ---------- */
const PLN={earth:[['히말라야산맥','the Himalayas',84,29,6],['티베트고원','the Tibetan Plateau',88,34,9],['카라코람산맥','the Karakoram',75.5,35.8,4],['톈산산맥','the Tian Shan',80,42,6],['고비 사막','the Gobi Desert',105,43,9],['서시베리아 평원','the West Siberian Plain',74,61,10],['시베리아 동부','eastern Siberia',125,63,16],['동유럽 평원','the East European Plain',40,55,13],['우랄산맥','the Urals',59.5,60,4],['중앙아시아 초원','the Central Asian steppe',65,47,9],['한반도','the Korean Peninsula',127.5,37.5,4],['만주 평원','Manchuria',125,45,6],['중국 남부','southern China',111,26,9],['화베이평원','the North China Plain',115,36,5],['일본','Japan',138,37,5],['인도차이나반도','Indochina',102,17,8],['인도','India',78,21,10],['보르네오섬','Borneo',114,1,5],['수마트라섬','Sumatra',101,-1,5],['뉴기니섬','New Guinea',141,-5,7],['이란고원','the Iranian Plateau',54,32,8],['아라비아 사막','the Arabian Desert',46,23,10],['아나톨리아고원','Anatolia',34,39,6],['캅카스산맥','the Caucasus',44,42.5,3],['알프스산맥','the Alps',10,46.5,3.5],['서유럽 평원','the West European Plain',5,50,7],['이베리아반도','Iberia',-4,40.5,5],['발칸반도','the Balkans',21,43,5],['스칸디나비아반도','Scandinavia',14,63,8],['영국','Great Britain',-2,53.5,4],['사하라 사막','the Sahara',10,24,20],['사헬 초원','the Sahel',12,13,11],['콩고 분지','the Congo Basin',22,-1,9],['서아프리카 숲','the West African forest',-4,8,8],['에티오피아고원','the Ethiopian Highlands',39,10,5],['동아프리카고원','the East African Plateau',35,-3,6],['남아프리카고원','the Southern African Plateau',24,-27,9],['앙골라·잠비아고원','the Angola–Zambia plateau',22,-13,9],['마다가스카르섬','Madagascar',47,-19,6],['아마존 분지','the Amazon Basin',-62,-5,13],['안데스산맥','the Andes',-78,-2,5],['안데스산맥','the Andes',-75,-11,5],['안데스산맥','the Andes',-69,-18,6],['안데스산맥','the Andes',-68.5,-26,5],['안데스산맥','the Andes',-70,-33,4],['안데스산맥','the Andes',-72,-42,6],['브라질고원','the Brazilian Highlands',-46,-16,10],['팜파스 초원','the Pampas',-62,-35,6],['파타고니아','Patagonia',-69,-46,6],['기아나고지','the Guiana Highlands',-62,5,5],['로키산맥','the Rocky Mountains',-106.5,39.5,4.5],['로키산맥','the Rocky Mountains',-111,45,5],['로키산맥','the Rocky Mountains',-117,52,5],['북아메리카 대평원','the Great Plains',-100,42,9],['미국 동부','the eastern United States',-83,37,8],['캐나다 순상지','the Canadian Shield',-85,53,14],['알래스카','Alaska',-152,65,8],['그레이트베이슨','the Great Basin',-116.5,39.5,4],['멕시코고원','the Mexican Plateau',-102,23,6],['중앙아메리카','Central America',-87,14,5],['그린란드 빙상','the Greenland Ice Sheet',-41,73,13],['남극 대륙','Antarctica',0,-90,28],['오스트레일리아 내륙','the Australian interior',130,-24,13],['오스트레일리아 동부','eastern Australia',148,-28,8],['뉴질랜드','New Zealand',173,-41,5]],
mars:[['올림푸스산','Olympus Mons',-133.8,18.65,6],['아스크레우스산','Ascraeus Mons',-104.1,11.9,4.5],['파보니스산','Pavonis Mons',-113,1.5,4],['아르시아산','Arsia Mons',-120.1,-8.4,4.5],['엘리시움산','Elysium Mons',147.2,25,4],['엘리시움 평원','Elysium Planitia',150,3,10],['마리네리스 협곡','Valles Marineris',-60,-12,6],['마리네리스 협곡','Valles Marineris',-71,-10,6],['마리네리스 협곡','Valles Marineris',-84,-8,6],['헬라스 분지','Hellas Planitia',70,-43,18],['아르기레 분지','Argyre Planitia',-43,-50,10],['이시디스 평원','Isidis Planitia',88,12.5,10],['유토피아 평원','Utopia Planitia',115,46,22],['아키달리아 평원','Acidalia Planitia',-22,47,16],['크리세 평원','Chryse Planitia',-40,27,10],['아마조니스 평원','Amazonis Planitia',-163,25,16],['아르카디아 평원','Arcadia Planitia',-175,47,14],['대시르티스','Syrtis Major',69,9,9],['아라비아 대지','Arabia Terra',5,22,20],['자오선 평원','Meridiani Planum',-4,-1,8],['타르시스고원','the Tharsis plateau',-105,0,22],['노아키스 대지','Noachis Terra',5,-45,25],['시레눔 대지','Terra Sirenum',-150,-40,22],['킴메리아 대지','Terra Cimmeria',145,-35,22],['티레나 대지','Tyrrhena Terra',90,-15,18],['보레알리스 대평원','Vastitas Borealis',40,68,24],['북극 얼음','the north polar cap',0,90,9],['남극 얼음','the south polar cap',0,-90,6]],
moon:[['비의 바다','Mare Imbrium',-16,33,18],['맑음의 바다','Mare Serenitatis',17.5,28,11],['고요의 바다 (아폴로 11호가 내린 곳)','Mare Tranquillitatis (where Apollo 11 landed)',31,8.5,14],['위난의 바다','Mare Crisium',59,17,9],['풍요의 바다','Mare Fecunditatis',51,-8,13],['감로주의 바다','Mare Nectaris',35,-15,6],['구름의 바다','Mare Nubium',-17,-21,12],['습기의 바다','Mare Humorum',-39,-24,7],['폭풍의 대양','Oceanus Procellarum',-57,18,22],['추위의 바다','Mare Frigoris',0,56,12],['섬의 바다','Mare Insularum',-31,7,9],['증기의 바다','Mare Vaporum',3.6,13,5],['남극·에이트켄 분지','the South Pole–Aitken basin',-169,-53,35],['뒷면의 고지','the far-side highlands',180,10,60],['앞면 남쪽의 고지','the southern near-side highlands',5,-45,28]]};
const nll=n=>[atan2(n[2],n[0])*180/PI,asin(clamp(n[1],-1,1))*180/PI];
function placeName(){const l=PLN[W.c.key];if(!l||W.c.key==='earth'&&W.c.look.k!=='earth')return'';let b=1,r=null;for(const p of l){if(S.gh<500&&W.c.key==='earth'&&/산맥|고원/.test(p[0])||S.gh<1500&&/산$/.test(p[0]))continue;const d=ang(S.n[0],S.n[1],S.n[2],p[2],p[3])/p[4];if(d<b){b=d;r=p;}}return r?L(r[0],r[1]):'';}
const llTxt=()=>{const [o,a]=nll(S.n),d=x=>nf(abs(x),abs(x)<10?1:0)+'°';return KO?(a>=0?'북위 ':'남위 ')+d(a)+', '+(W.c.tidal?'별이 머리 위에 오는 곳에서 '+(o>=0?'동쪽 ':'서쪽 '):o>=0?'동경 ':'서경 ')+d(o):d(a)+(a>=0?' N, ':' S, ')+d(o)+(o>=0?' E':' W')+(W.c.tidal?' of the point under the star':'');};
function whereRows(F){const c=W.c,n=placeName(),real=c.key==='earth'&&c.look.k==='earth'||c.key==='mars'&&c.look.real||c.key==='moon';F.push([L('지금 있는 곳','Location'),(n?n+' · ':'')+llTxt()]);if(S.gh!=null){const h=S.gh;F.push([L('땅의 높이','Ground elevation'),(W.land.sea?(h<0?L('바다 위 (물의 깊이 '+len(-h)+')','over water ('+len(-h)+' deep)'):L('해발 '+len(h),len(h)+' above sea level')):L('기준면보다 '+len(abs(h))+(h<0?' 낮음':' 높음'),len(abs(h))+(h<0?' below':' above')+' the reference level'))+(real?L('. 큰 지형의 높이는 실제에 맞추고, 가까이 보이는 언덕과 골짜기는 꾸민 것','. Large-scale relief follows reality; nearby hills and valleys are invented'):'')]);}}
/* ---------- 조건 표시 ---------- */
const nf=(v,d)=>v.toLocaleString(KO?'ko-KR':'en-US',{maximumFractionDigits:d==null?(abs(v)<1?3:abs(v)<10?2:abs(v)<100?1:0):d});
const len=m=>abs(m)<1?nf(m*100,0)+' cm':abs(m)<1000?nf(m,abs(m)<10?1:0)+' m':abs(m)<1e8||!KO&&abs(m)<1e12?nf(m/1000,abs(m)<1e4?1:0)+' km':KO?abs(m)<1e11?nf(m/1e7,abs(m)<1e9?1:0)+'만 km':nf(m/1e11,abs(m)<1e13?2:0)+'억 km':nf(m/1e9,0)+' million km';
const pres=p=>p<1?L('사실상 진공','practically a vacuum'):p<100?nf(p,1)+' Pa':p<5e6?nf(p/C_.atm,p<1e4?4:2)+L('기압',' atm'):nf(p/C_.atm,0)+L('기압',' atm');
const dur=s=>{s=abs(s);return s<90?nf(s,1)+L('초',' s'):s<5400?nf(s/60,1)+L('분',' min'):s<172800?nf(s/3600,1)+L('시간',' h'):s<3.2e7?nf(s/86400,1)+L('일',' days'):nf(s/3.156e7,1)+L('년',' years');};
const degC=T=>nf(round(T-273.15)+0,0)+' °C';
/* 맨몸으로 나가면 */
const xE=q=>abs(q-1)<.006?L('지구와 같음','same as Earth'):L('지구의 '+nf(q)+'배',nf(q)+'× Earth');
function survive(P,T,mix){const o2=mix&&mix.O2?P*mix.O2:0,co2=mix&&mix.CO2?P*mix.CO2:0;
  if(P>5e6)return L('기압이 몸을 짓누르고 열과 함께 곧바로 목숨을 잃음','the pressure and heat are fatal at once');
  if(T>420)return L('열 때문에 몇 초에서 몇 분 안에 목숨을 잃음','the heat is fatal within seconds to minutes');
  if(P<6300)return L('숨을 쉴 수 없고 몸속의 물이 체온에서 끓기 시작함. 약 10~15초 뒤 의식을 잃음','no breath, and body water starts to boil; you black out in about 10–15 s');
  if(o2<9000)return co2>8000?L('산소가 없고 이산화탄소가 짙어 1분 안에 의식을 잃음','no oxygen and dense CO₂: unconscious within a minute'):L('산소가 없어 15~20초 뒤 의식을 잃음','no oxygen: you black out after 15–20 s');
  if(T>330)return L('숨은 쉴 수 있지만 더위로 몇 시간을 버티기 어려움','breathable, but the heat is deadly within hours');if(T<243)return L('숨은 쉴 수 있지만 옷 없이는 1시간을 버티기 어려움','breathable, but without clothing you would not last an hour');
  return o2>5e4?L('산소가 너무 많아 오래 있으면 폐가 상함','too much oxygen: harmful to the lungs over time'):L('숨을 쉬고 걸어 다닐 수 있음','you can breathe and walk around');}
function skyWhy(){const a=W.atm,c=W.c;if(!a||a.P<20)return L('공기가 거의 없어 낮에도 하늘이 검음','almost no air, so the sky is black even by day');if(c.air.deck)return L('짙은 구름과 두꺼운 공기가 푸른빛을 먼저 걸러 내 주황빛만 바닥에 닿음','thick cloud and dense air filter out blue first, so mostly orange light reaches the ground');
  const tr=a.tauR[1],tm=a.bMe[1]*a.Hd;if(tm>tr*3&&c.air.dust.w[2]<.85)return L('떠 있는 먼지와 연무가 푸른빛을 흡수해 누렇고, 해 둘레만 푸르스름함','airborne dust and haze absorb blue, so the sky is butterscotch, bluish only around the sun');if(tr>1.2)return L('공기가 두꺼워 여러 번 흩어진 빛이 하늘을 희뿌옇게 만듦','the thick air scatters light many times and whitens the sky');
  return c.star.T<4300?L('공기 분자가 짧은 파장을 더 흩뜨리지만, 붉은 별빛에는 푸른빛이 적어 하늘이 덜 푸름','air scatters short wavelengths most, but this red star emits little blue, so the sky is paler'):L('공기 분자가 푸른빛을 더 많이 흩뜨림 (레일리 산란)','air molecules scatter blue light the most (Rayleigh scattering)');}
const row=(F,k,v)=>{if(v)F.push([k,v]);};
/* 별빛이나 뜨거운 표면 가까이에서 받는 열 (W/m²) */
const flux=q=>q>1e15?sciN(q)+' W/m²':q>1e6?nf(q/1e6,q<1e8?1:0)+' MW/m²':nf(q/1e3,1)+' kW/m²';
const sciN=x=>{const e=floor(log(x)/log(10)+1e-9);return nf(x/pow(10,e),1)+'×10'+String(e).replace(/./g,d=>d==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);};
const big=x=>x<1e5?nf(x,x<100?1:0):KO?(x<1e8?nf(x/1e4,x<1e5?1:0)+'만':x<1e12?nf(x/1e8,x<1e9?1:0)+'억':x<1e16?nf(x/1e12,1)+'조':sciN(x)):(x<1e6?nf(x,0):x<1e9?nf(x/1e6,1)+' million':x<1e12?nf(x/1e9,1)+' billion':sciN(x));
/* '○배' (만, 억 단위 뒤에는 띄어 씀) */
const bx=x=>big(x)+(KO?(x>=1e5?' 배':'배'):'×');
const spd=v=>v>.1*C_.c?L('빛의 '+nf(v/C_.c*100,1)+'%',nf(v/C_.c*100,1)+'% of light speed'):v>1e3?nf(v/1e3,v<1e5?1:0)+' km/s':nf(v,0)+' m/s';
function sunFacts(){const c=W.c,F=[],g=S.g||c.g,r=c.R+S.h,k=c.kind;
  if(k==='bh'){const x=r/c.Rs,td=1/sqrt(1-1/x),ts=r*C_.c*0+C_.c*C_.c*c.Rs*2/(r*r*r)/1; /* 조석 = 2GM/r³·L = c²Rs/r³·L */const td2=C_.c*C_.c*c.Rs/(r*r*r)*2,tg=td2/C_.g0,rt=pow(C_.c*C_.c*c.Rs*2/(10*C_.g0),1/3),tf=2/3*c.Rs/C_.c; /* rt = 머리와 발(2 m)의 중력 차이가 지구 중력의 10배가 되는 곳 · tf = 멀리서 떨어진 사람이 지평선에서 중심까지 가는 시간 = ⅔Rs/c. rt에서 중심까지 남은 시간은 질량과 상관없이 ⅔√(L/10g) ≈ 0.1초 */
    row(F,L('표면','Surface'),L('없음. 사건의 지평선은 물질이 아니라 되돌아올 수 없는 경계임','none: the event horizon is a point of no return, not matter'));
    row(F,L('질량','Mass'),L('태양의 '+bx(c.M/C_.Ms),bx(c.M/C_.Ms)+' the Sun'));row(F,L('지평선의 반지름','Horizon radius'),len(c.Rs));row(F,L('중심까지','Distance'),L('지평선 반지름의 '+nf(x,2)+'배',nf(x,2)+'× the horizon radius'));
    row(F,L('시간의 느려짐','Time dilation'),L('여기서 1시간이 지나는 동안 먼 곳에서는 '+dur(3600*td)+'이 지남','for every hour here, '+dur(3600*td)+' pass far away'));
    const hg=C_.c*C_.c*c.Rs/(2*r*r)*td/C_.g0;row(F,L('제자리에 떠 있으려면','To hover here'),L('지구 중력의 '+bx(hg)+'로 계속 밀어야 함'+(hg>30?'. 그 힘에 눌려 바로 죽음':hg>6?'. 몸이 오래 버티지 못함':''),'a constant push of '+big(hg)+' g'+(hg>30?', which would crush you at once':hg>6?', more than a body can bear for long':'')));
    row(F,L('그냥 떨어지면','In free fall'),L('무중력이라 눌리지 않음. 아래의 잡아 늘이는 힘만 받음','weightless; only the stretching below acts on you'));
    row(F,L('몸을 잡아 늘이는 힘 (머리와 발이 받는 중력의 차이)','Stretching (gravity at your feet minus your head)'),tg<.02?L('지구 중력의 약 '+big(+(1/tg).toPrecision(2))+'분의 1이라 느끼지 못함. 사람이 튼튼해서가 아니라, 무거운 블랙홀일수록 지평선이 중심에서 멀어 차이가 작기 때문임','about 1/'+big(+(1/tg).toPrecision(2))+' g, too weak to feel: the heavier the black hole, the farther its horizon lies from the centre'):L('지구 중력의 '+bx(tg)+(tg>10?' (몸이 찢김)':tg>1?' (매우 고통스러움)':' (견딜 수 있음)'),big(tg)+' g'+(tg>10?' (torn apart)':tg>1?' (very painful)':' (bearable)')));
    row(F,L('몸이 찢기는 곳','Where you are torn apart'),rt<c.Rs?L('지평선 안쪽. 지평선을 지나 약 '+dur(tf)+' 뒤 중심에 닿는데, 그 0.1초 전에 찢김','inside the horizon: about 0.1 s before you hit the centre, which is '+dur(tf)+' after crossing'):L('중심에서 약 '+len(rt)+', 지평선 반지름의 '+nf(rt/c.Rs)+'배 거리'+(r<rt?'. 이미 그보다 안쪽임':''),'about '+len(rt)+' from the centre, '+nf(rt/c.Rs)+'× the horizon radius'+(r<rt?': you are already inside it':'')));
    row(F,L('보이는 모습','What you see'),L('별빛이 휘어 검은 원 둘레에 고리를 만들고, 가까이 갈수록 하늘이 머리 위의 좁은 창으로 몰림','starlight bends into a ring around the dark disc; closer in, the whole sky shrinks into a window overhead'));
    if(c.disk)row(F,L('원반','Disc'),L('다가오는 쪽이 더 밝음 (도플러 효과). 뒤쪽 원반의 빛이 휘어 위아래로 보임','the approaching side is brighter (Doppler); light from the far side is bent above and below'));return F;}
  row(F,L('표면','Surface'),c.quark?L('위, 아래, 기묘 쿼크가 뒤섞인 물질이 스스로 뭉친 것. 원자핵도 껍질도 없음 (가설)','self-bound matter of up, down and strange quarks, with no nuclei and no crust (hypothetical)'):k==='ns'?L('원자핵이 촘촘히 짜인 고체 껍질. 거의 완벽하게 매끄러움 (가장 높은 산도 1 cm 아래)','a solid crust of packed nuclei, almost perfectly smooth (mountains under 1 cm)'):k==='wd'?L('두께 수십 m의 얇은 기체 층 아래에 결정처럼 굳은 속이 있음','a gas layer tens of metres thick over a crystallising interior'):L('디딜 땅이 없음. 여기는 빛이 빠져나오는 높이인 광구임','no ground: this is the photosphere, where light escapes'));
  row(F,L('온도','Temperature'),nf(c.T,0)+' K');row(F,L('중력','Gravity'),L('지구의 '+bx(g/C_.g0),bx(g/C_.g0)+' Earth'));row(F,L('70 kg인 사람','A 70 kg person'),L('지구에서 '+(70*g/C_.g0>1e4?big(70*g/C_.g0/1e3)+' 톤':nf(70*g/C_.g0,0)+' kg')+'의 무게로 느낌','feels like '+(70*g/C_.g0>1e4?big(70*g/C_.g0/1e3)+' tonnes':nf(70*g/C_.g0,0)+' kg')+' on Earth'));
  row(F,L('반지름','Radius'),len(c.R)+(k==='star'?L(' (태양의 '+nf(c.R/C_.Rs)+'배)',' ('+nf(c.R/C_.Rs)+'× the Sun)'):''));
  const w=.5*(1-sqrt(max(0,1-pow(c.R/r,2))));if(!c.quark)row(F,L('쏟아지는 열','Heat here'),flux(C_.sig*pow(c.T,4)*w*2));
  if(k==='star'||k==='wd')row(F,L('기체의 밀도','Gas density'),k==='star'?L('광구에서는 지구 공기보다 훨씬 옅음 (태양은 약 6,000분의 1)','far thinner than air at this level (about 1/6,000 for the Sun)'):L('표면 바로 아래부터 빠르게 짙어짐','rises steeply just below the surface'));
  if(c.gran>0)row(F,L('쌀알 무늬','Granulation'),L('끓어오르는 가스 덩어리 하나의 크기가 약 '+len(c.Lg)+(c.R>1e10?'. 별 전체에 몇 개에서 몇백 개뿐임':''),'each boiling cell is about '+len(c.Lg)+' wide')+L('. 명암은 알아보기 쉽게 조금 강조함','; contrast slightly enhanced'));else if(k==='star'||k==='wd')row(F,L('쌀알 무늬','Granulation'),L('바깥층이 대류하지 않아 거의 고르게 빛남','the outer layer does not convect, so it glows almost evenly'));
  if(c.spots&&c.spots.length)row(F,L('흑점','Starspots'),L('둘레보다 '+nf(c.T*.33,0)+' K쯤 차가워 어둡게 보임','about '+nf(c.T*.33,0)+' K cooler than their surroundings'));
  const ve=sqrt(2*C_.G*(c.raw.G||1)*c.M/r);row(F,L('벗어나는 속도','Escape speed'),spd(k==='ns'?C_.c*sqrt(c.Rs/r):ve));
  if(k==='ns'){row(F,L('1 m 높이에서 떨어지면','Falling from 1 m'),L('100만분의 '+nf(sqrt(2/c.g)*1e6,1)+'초 만에 '+spd(sqrt(2*c.g))+'로 부딪힘','you hit at '+spd(sqrt(2*c.g))+' after '+nf(sqrt(2/c.g)*1e6,1)+' µs'));row(F,L('휘는 빛','Bent light'),L('중력이 빛을 휘어 지평선 너머까지 보이고, 땅이 그릇처럼 솟아 보임','gravity bends light so you see past the horizon and the ground curves up like a bowl'));}
  if(!c.quark)row(F,L('화면의 밝기','Brightness'),c.vis>1e-4?L('맨눈으로는 볼 수 없어 '+big(max(1,c.vis*1.6e9/300))+'분의 1로 줄인 필터를 거친 모습','shown through a filter that dims it '+big(max(1,c.vis*1.6e9/300))+' times'):L('너무 식어 눈에 보이는 빛을 거의 내지 않음','too cool to glow visibly'));
  if(c.corona)row(F,L('코로나와 홍염','Corona, prominences'),L('실제로는 표면의 100만분의 1에서 100분의 1 밝기라, 보이도록 밝게 그림','really 10⁻⁶ to 10⁻² as bright as the surface; brightened here to be visible'));
  if(c.quark){row(F,L('거울처럼 보이는 까닭','Why it looks like a mirror'),L('벌거벗은 쿼크 표면은 약 20 MeV보다 약한 빛을 거의 내지 못한다고 계산됨. 빛을 내지 못하는 표면은 그만큼 되비추므로(키르히호프 법칙) 둘레의 별하늘이 비치는 모습으로 그림. 이 모습은 추정임','a bare quark surface is calculated to emit almost no light below about 20 MeV. A surface that cannot emit must reflect (Kirchhoff’s law), so the starry sky is mirrored here. This look is an inference'));row(F,L('실제로 있나','Does it exist?'),L('확인된 적 없음. 기묘 물질이 보통 원자핵보다 안정하다는 가설(Bodmer 1971, Witten 1984)이 맞을 때만 가능함','never confirmed; possible only if strange matter is more stable than ordinary nuclei (Bodmer 1971, Witten 1984)'));}else if(k==='ns')row(F,L('무늬','Surface pattern'),L('실제 모습은 관측된 적이 없어 상상으로 그림. 자극이 더 뜨거운 것은 이론값','never observed, so imagined; the hotter magnetic poles follow theory'));
  row(F,L('맨몸으로 나가면','Without a ship'),L('순식간에 증발함. 구경하기 위한 가상의 비행임','instant vaporisation: this is an imaginary flight'));return F;}
function fluidFacts(){const c=W.c,F=[],q=c.F,P=q.Pz(S.h),T=q.Tz(S.h),g=S.g||c.g;
  row(F,L('표면','Surface'),L('디딜 땅이 없음. 아래로 갈수록 뜨겁고 짙은 기체가 이어짐','no ground, only hotter and denser gas below'));row(F,L('중력','Gravity'),nf(g)+' m/s² · '+L('지구의 '+nf(g/C_.g0)+'배',nf(g/C_.g0)+'× Earth'));row(F,L('70 kg인 사람','A 70 kg person'),L('지구에서 '+nf(70*g/C_.g0,0)+' kg의 무게로 느낌','feels like '+nf(70*g/C_.g0,0)+' kg on Earth'));
  row(F,L('여기의 온도','Temperature here'),degC(T)+' ('+nf(T,0)+' K)');row(F,L('여기의 압력','Pressure here'),pres(P*1e5)+' · '+Object.entries(c.air.mix).filter(x=>x[1]>=.02).map(x=>gas(x[0])+' '+nf(x[1]*100,0)+'%').join(', '));
  row(F,L('구름층 (응결 온도로 계산)','Cloud decks (from condensation)'),q.dk.map(d=>L(d.nm[0],d.nm[1])+' '+nf(d.P,1)+L('기압, ',' atm, ')+(d.T<900?degC(d.T):nf(d.T,0)+' K')).join(' · '));
  const ro=P*1e5*q.mu*1e-3/(C_.Rg*T),vt=vTerm(g,ro);row(F,L('떨어질 때 최고 속도','Terminal velocity'),vt<2e4?nf(vt,0)+' m/s':L('공기가 너무 옅어 계속 빨라짐','too thin to slow you'));row(F,L('소리의 빠르기','Speed of sound'),nf(sqrt(1.42*C_.Rg/(q.mu*1e-3)*T),0)+' m/s');
  row(F,L('떠 있는 방법','Staying aloft'),L('가장 가벼운 기체인 수소 속이라 보통 기구는 뜨지 않음. 둘레보다 뜨거운 수소 기구라야 뜸','the air itself is hydrogen, so only a hot-hydrogen balloon can float'));
  const st=c.star;if(st.E>0)row(F,st.name||L('별','Star'),L('겉보기 크기 '+nf(st.rho/.00465)+'배, 받는 빛 '+nf(st.E)+'배 (지구의 해와 비교)',nf(st.rho/.00465)+'× the size and '+nf(st.E)+'× the light of the Sun from Earth'));row(F,L('해가 뜨고 다시 뜰 때까지','Sunrise to sunrise'),st.E>0?(c.day===Infinity?L('없음: 늘 같은 면이 별을 향함','none: one side always faces the star'):dur(c.day)):'');
  if(c.F.T1>700)row(F,L('붉은 빛','The glow'),L('기체가 뜨거워 스스로 빛을 냄','the gas is hot enough to glow by itself'));row(F,L('맨몸으로 나가면','Without a suit'),survive(P*1e5,T,{}));return F;}
function facts(){if(W.c.exo)return exoFacts();if(W.c.sun)return sunFacts();if(W.c.fluid)return fluidFacts();const c=W.c,r=c.raw,g=S.g||c.g,gk=c.g/C_.g0,F=[],P=W.atm?c.air.P*exp(-S.h/W.atm.H):0,T=tempAt(S.n,S.h,S.sun[2]);
  whereRows(F);F.push([L('중력','Gravity'),nf(g)+' m/s² · '+xE(g/C_.g0)]);
  F.push([L('70 kg인 사람','A 70 kg person'),L('지구에서 '+nf(70*g/C_.g0,g/C_.g0<.1?1:0)+' kg의 무게로 느낌','feels like '+nf(70*g/C_.g0,g/C_.g0<.1?1:0)+' kg on Earth')]);
  const v=jumpV(c.g);F.push([L('제자리 뛰기','Standing jump'),v>.3?L('높이 '+len(v*v/(2*c.g))+', '+nf(2*v/c.g,1)+'초 동안 떠 있음',len(v*v/(2*c.g))+' high, '+nf(2*v/c.g,1)+' s in the air'):L('중력이 세서 뛰어오를 수 없음','impossible in this gravity')]);
  if(gk>3.5)F.push([L('서 있기','Standing'),L('훈련한 사람도 약 4.6배까지만 걸을 수 있음','even trained people can walk only up to about 4.6 g')]);
  F.push([L('지금 여기의 기온','Temperature here'),degC(T)+' ('+nf(T,0)+' K)']);
  F.push([L('기압','Pressure'),pres(P)+(c.air?' · '+Object.entries(c.air.mix).filter(q=>q[1]>=.009).slice(0,3).map(q=>gas(q[0])+' '+nf(q[1]*100,0)+'%').join(', '):'')]);
  if(c.air&&c.air.src!=='real')F.push([L('대기의 근거','Air: basis'),{guess:L('온실 효과의 크기에서 거꾸로 어림한 값','estimated backwards from the greenhouse warming'),vapor:L('질소가 얼어붙는 온도(증기압)로 정한 값','set by the freezing (vapour pressure) of nitrogen'),rock:L('녹은 바위에서 나온 증기','vapour from molten rock'),past:L('그 시대 지구의 추정값 (지질 기록)','estimate for Earth at that age (geological record)'),future:L('미래 지구의 추정값. 산소는 약 10억 년 뒤에 크게 줄어들 것으로 예측됨 (Ozaki & Reinhard 2021)','estimate for the future Earth; oxygen is predicted to collapse in about 1 billion years (Ozaki & Reinhard 2021)')}[c.air.src]]);
  if(P>200){const vt=vTerm(c.g,W.atm.rho),R_=C_.Rg/(W.atm.mu*1e-3);F.push([L('떨어질 때 최고 속도','Terminal velocity'),nf(vt,0)+' m/s'+(vt<14?L(' (지구에서 '+nf(vt*vt/(2*C_.g0),1)+' m 높이에서 뛰어내린 것과 같음)',' (like jumping from '+nf(vt*vt/(2*C_.g0),1)+' m on Earth)'):'')]);F.push([L('소리의 빠르기','Speed of sound'),nf(sqrt(1.35*R_*T),0)+' m/s']);
    const pw=pow(90*c.g,1.5)*sqrt(2/(W.atm.rho*5))*.06;F.push([L('팔에 날개를 달면','With strap-on wings'),pw<250?L('사람 힘으로 날 수 있음 (약 '+nf(pw,0)+' W)','you could fly by muscle power (about '+nf(pw,0)+' W)'):L('날 수 없음 (약 '+nf(pw,0)+' W가 필요함)','you cannot fly (about '+nf(pw,0)+' W needed)')]);}
  F.push([L('하늘색','Sky colour'),skyWhy()]);
  const st=c.star;if(st.E>0)F.push([st.name||L('별','Star'),L('겉보기 크기 '+nf(st.rho/.00465)+'배, 받는 빛 '+nf(st.E)+'배 (지구의 해와 비교)',nf(st.rho/.00465)+'× the size and '+nf(st.E)+'× the light of the Sun from Earth')]);
  F.push([L('해가 뜨고 다시 뜰 때까지','Sunrise to sunrise'),c.day===Infinity?L('없음: 늘 같은 면이 별을 향함','none: one side always faces the star'):dur(c.day)+(c.day<0?L(' (서쪽에서 뜸)',' (rises in the west)'):'')]);
  if(c.plant&&c.key!=='earth')F.push([L('풀과 나무','Plants'),L('색은 별빛의 색에 맞춘 가설(Kiang 외 2007), 나무의 키는 물을 끌어올리는 한계(1/중력)로 정함. 생김새는 지구 식물을 본뜬 상상','colour follows a hypothesis based on the star’s light (Kiang et al. 2007) and tree height follows the water-lifting limit (1/gravity); their shapes are imagined from Earth plants')]);
  F.push([L('지평선까지','Horizon'),len(sqrt(2*c.R*max(S.h+S.eye-(S.gh||0),.5)))]);
  F.push([L('맨몸으로 나가면','Without a suit'),survive(P,T,c.air&&c.air.mix)]);return F;}
/* ---------- 화면 ---------- */
const CSS=`.wk{position:fixed;inset:0;z-index:70;background:#000;color:#eef2fb;font:400 13px/1.5 "IBM Plex Sans KR",system-ui,sans-serif;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.wk canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;outline:none}.wk canvas:active{cursor:grabbing}
.wk button{font:inherit;color:#e8edf9;background:rgba(14,18,30,.58);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:8px 12px;min-height:38px;cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.wk button:hover{background:rgba(34,42,64,.72)}.wk button:focus-visible{outline:2px solid #9cc2ff;outline-offset:2px}.wk button.on{background:rgba(38,78,150,.82);border-color:rgba(170,205,255,.75);color:#fff}.wk::before{content:'';position:absolute;left:0;right:0;top:0;height:120px;background:linear-gradient(rgba(4,8,18,.42),rgba(4,8,18,0));z-index:1;pointer-events:none}.wk::after{content:'';position:absolute;left:0;right:0;bottom:0;height:84px;background:linear-gradient(rgba(4,8,18,0),rgba(4,8,18,.5));z-index:1;pointer-events:none}.wk>*:not(canvas){z-index:2}
.wkHd{position:absolute;left:max(14px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));max-width:min(330px,calc(100vw - 28px));pointer-events:none;text-shadow:0 1px 8px rgba(0,0,0,.75)}
.wkHd b{display:block;font-size:17px;font-weight:600;letter-spacing:.01em;padding-right:88px}.wkHd span{color:#c9d3e8;font-size:12.5px}
.wkFx{pointer-events:auto;margin-top:8px;background:rgba(9,12,22,.62);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px 12px;max-height:min(56vh,520px);overflow:auto;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);touch-action:pan-y;text-shadow:none}
.wkFx[hidden]{display:none}.wkLs{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 46px);display:flex;flex-direction:column;gap:6px;margin:0;z-index:2;min-width:170px}.wkLs button{display:flex;flex:none;flex-direction:column;align-items:flex-start;text-align:left;padding:7px 11px;line-height:1.35}.wkLs button b{font-weight:500}.wkLs button i{font-size:11px}.wkFx div{display:flex;flex-direction:column;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.08)}.wkFx div:last-child{border:0}.wkFx i{font-style:normal;font-size:11.5px;color:#9fb0cf}.wkFx em{font-style:normal;color:#f1f5ff}
.wkTp{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;max-width:62vw}
.wkSt{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:14px;font-variant-numeric:tabular-nums;color:#e6ecfa;text-shadow:0 1px 6px #000;white-space:nowrap;pointer-events:none;font-size:12.5px}
.wkSt b{font-weight:500}.wkHt{position:absolute;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 26px);transform:translateX(-50%);color:#b9c5dd;font-size:12px;text-shadow:0 1px 6px #000;white-space:nowrap;pointer-events:none;transition:opacity 1s}
.wkBt{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:calc(max(12px,env(safe-area-inset-bottom)) + 30px);display:grid;grid-template-columns:auto auto;gap:9px;justify-items:end}
.wkBt button{min-width:68px;min-height:52px;border-radius:14px}.wkJ{position:absolute;width:116px;height:116px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);background:rgba(20,26,44,.28);transform:translate(-50%,-50%);pointer-events:none}.wkJ i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px;border-radius:50%;background:rgba(235,242,255,.55)}.wkJ.idle{opacity:.55}
.wkJ.run{border-color:rgba(255,205,120,.95)}.wkJ.run i{background:rgba(255,214,140,.8)}.wkJ span{position:absolute;left:50%;top:-24px;transform:translateX(-50%);white-space:nowrap;font-size:11.5px;color:#eef2fb;text-shadow:0 1px 5px #000}
.wkMs{position:absolute;left:50%;top:22%;transform:translateX(-50%);max-width:min(560px,88vw);text-align:center;background:rgba(9,12,22,.66);border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:9px 14px;opacity:0;transition:opacity .4s;pointer-events:none}.wkMs.on{opacity:1}
.wkLd{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#04060d;transition:opacity .8s;text-align:center;padding:20px}.wkLd.off{opacity:0;pointer-events:none}.wkLd div{width:min(300px,70vw);height:3px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.wkLd div i{display:block;height:100%;width:0;background:#9cc2ff;transition:width .25s}
.wkLb{position:absolute;inset:0;overflow:hidden;pointer-events:none}.wkLb span{position:absolute;left:0;top:0;white-space:nowrap;font-size:12px;line-height:1.3;color:#dfe8fb;text-shadow:0 0 5px #000,0 1px 3px #000;opacity:.92}.wkLb span i{font-style:normal;color:#a9b7d3;font-size:11px;margin-left:5px}.wkLb span.gt{color:#ffe3ad;font-weight:500}
.wkGo{position:absolute;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 32px);transform:translateX(-50%);display:flex;gap:9px;justify-content:center;flex-wrap:wrap;width:max-content;max-width:min(560px,calc(100vw - 24px))}.wkGo button{border-radius:999px;padding:10px 20px;min-height:44px;font-weight:500}.wkGo button.pr{background:rgba(44,92,186,.86);border-color:rgba(178,208,255,.65);color:#fff}.wkGo button.pr:hover{background:rgba(58,110,214,.92)}.wkGo button[hidden]{display:none}
.wkBn{position:absolute;left:50%;top:24%;transform:translateX(-50%);width:min(680px,90vw);text-align:center;opacity:0;transition:opacity .9s;pointer-events:none;text-shadow:0 2px 18px rgba(0,0,0,.95),0 1px 4px #000}.wkBn.on{opacity:1}.wkFx{transition:opacity .4s}@media(max-width:1000px){.wk.bnOn .wkFx{opacity:0;pointer-events:none}}.wkBn b{display:block;font-size:clamp(21px,3.2vw,32px);font-weight:600;letter-spacing:.01em;line-height:1.3}.wkBn span{display:block;margin-top:6px;font-size:14px;color:#dbe5fa}
.wk.xo .wkHd b{padding-right:0}.wk.xo .wkMs{top:auto;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 104px)}.wk>.wkLb{z-index:1}.wk.orb .wkJ,.wk.orb .wkBt{display:none!important}@media (pointer:fine){.wk.xo .wkGo{bottom:calc(max(12px,env(safe-area-inset-bottom)) + 54px)}}
@media (max-width:760px) and (min-height:481px){.wk.xo:not(.orb) .wkGo{bottom:calc(max(12px,env(safe-area-inset-bottom)) + 176px)}.wk.xo .wkBn{top:30%}.wk.xo:not(.orb) .wkMs{bottom:calc(max(12px,env(safe-area-inset-bottom)) + 236px)}}
@media (max-width:760px){.wkLs{top:auto;right:98px;top:max(12px,env(safe-area-inset-top));max-height:70vh}.wkHd b{font-size:15.5px;padding-right:0}.wkHd{max-width:calc(100vw - 100px)}.wkTp{flex-direction:column;align-items:flex-end;max-width:40vw}.wkTp button{min-width:74px;padding:7px 10px;font-size:12.5px}.wkSt{gap:10px;font-size:11.5px}.wkHt{display:none}.wkFx{max-height:46vh;max-width:calc(100vw - 112px)}.wk.en .wkFx{max-width:calc(100vw - 134px)}.wk.en .wkLs{right:120px}}
@media (max-height:480px){.wkBt{grid-template-columns:auto auto auto;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 24px)}.wkBt button{min-height:44px}.wkTp{flex-direction:row;max-width:62vw}.wkFx{max-height:56vh}}
@media (pointer:fine){.wkBt{display:none}}@media (pointer:coarse){.wkHt{display:none}}@media (pointer:coarse) and (max-height:700px) and (min-width:761px){.wkFx:not(.wkLs){max-height:min(56vh,calc(100vh - 292px))}}`;
let root=null,E_={},opts={},raf=0,last=0,live=false,avg=.016,slow=0,fast=0,msgT=0,hudT=0,tok=0;
const mk=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;if(p)p.appendChild(e);return e;},esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
function say(t,s){if(!root)return;E_.ms.textContent=t;E_.ms.classList.add('on');clearTimeout(msgT);msgT=setTimeout(()=>E_.ms.classList.remove('on'),(s||5)*1000);}
function buildUI(r){if(!document.getElementById('wkCss')){const s=mk('style','',document.head,CSS);s.id='wkCss';}const X=r.what==='exo';root=mk('div',(KO?'wk':'wk en')+(X?' xo':''),document.body);root.setAttribute('role','dialog');root.setAttribute('aria-label',L('1인칭 탐험','First-person view'));cv=mk('canvas','',root);cv.tabIndex=0;
  const h=E_.hd=mk('div','wkHd',root,'<b>'+esc(r.name)+'</b><span>'+esc(r.sub||'')+'</span>');E_.fx=mk('div','wkFx',h);E_.fx.hidden=true;
  const t=mk('div','wkTp',root),b=(id,x,p,f)=>{const e=E_[id]=mk('button','',p,x);e.type='button';e.addEventListener('click',()=>{f();if(cv)cv.focus({preventScroll:true});});return e;};
  b('info',L('조건','Conditions'),t,()=>{E_.fx.hidden=!E_.fx.hidden;E_.info.classList.toggle('on',!E_.fx.hidden);hudT=0;});if(X)b('view',L('1인칭으로','First person'),t,viewX);b('time',L('시간 ×1','Time ×1'),t,cycleTime);b('site',L('다른 곳','New place'),t,()=>reland());if(X)E_.time.style.display=E_.site.style.display='none';if(opts.list&&opts.list.length>1)b('ls',L('다른 천체','Other worlds'),t,listUI);b('x',L('닫기','Close'),t,()=>close());
  const g=mk('div','wkBt',root),hold=(id,x,k)=>{const e=E_[id]=mk('button','',g,x);e.type='button';const on=v=>ev=>{ev.preventDefault();if(k==='run'){if(v){IN.run=IN.run?0:1;e.classList.toggle('on',!!IN.run);}return;}IN[k]=v;if(k==='up'&&v)IN.jump=1;e.classList.toggle('on',!!v);};e.addEventListener('pointerdown',on(1));for(const n of ['pointerup','pointercancel','pointerleave'])e.addEventListener(n,on(0));return e;};
  E_.mode=mk('button','',g,'');E_.mode.type='button';E_.mode.addEventListener('click',toggleMode);hold('up','','up');hold('runB',L('빠르게','Fast'),'run');hold('dn',L('내려가기','Down'),'dn');if(X){E_.lb=mk('div','wkLb',root);E_.go=mk('div','wkGo',root);E_.bn=mk('div','wkBn',root);E_.bn.setAttribute('role','status');E_.mode.style.display='none';}E_.st=mk('div','wkSt',root);E_.ht=mk('div','wkHt',root);E_.ms=mk('div','wkMs',root);E_.ms.setAttribute('role','status');E_.j=mk('div','wkJ',root,'<i></i><span>'+(r.what==='exo'?L('끌어서 날기 · 멀리 끌면 빠르게','drag to fly · farther = faster'):L('끌어서 이동 · 멀리 끌면 빠르게','drag to move · farther = faster'))+'</span>');joyHome();
  E_.ld=mk('div','wkLd',root,'<span></span><div><i></i></div>');E_.lx=mk('button','',E_.ld,L('취소','Cancel'));E_.lx.addEventListener('click',()=>close());}
/* 조이스틱을 쓰지 않을 때의 자리 (손가락으로 쓰는 기기에서만 보임) */
const touchy=()=>matchMedia('(pointer:coarse)').matches;
function joyHome(){if(!E_.j)return;E_.j.style.cssText=touchy()?'left:max(88px,calc(env(safe-area-inset-left) + 88px));bottom:calc(max(12px,env(safe-area-inset-bottom)) + 40px);transform:translateX(-50%)':'display:none';E_.j.classList.add('idle');E_.j.firstChild.style.transform='';}
function load(t,p){if(!E_.ld)return;E_.ld.firstChild.textContent=t;E_.ld.querySelector('i').style.width=(p*100).toFixed(0)+'%';}
/* 같은 별 둘레의 다른 천체로 옮겨 가기 */
function listUI(){if(E_.lp){E_.lp.remove();E_.lp=null;E_.ls.classList.remove('on');return;}const p=E_.lp=mk('div','wkFx wkLs',root);E_.ls.classList.add('on');opts.list.forEach(q=>{const e=mk('button','',p,'<b>'+esc(q.name)+'</b><i>'+esc(q.sub||'')+'</i>');e.type='button';if(q.name===W.c.raw.name)e.classList.add('on');e.addEventListener('click',()=>{const go=opts.go,r=q.raw();if(!r||!go)return;close();go(r);});});}
function modeUI(){const w=S.mode==='walk',c=W.c,nl=!W.land;E_.mode.textContent=nl?(S.mode==='fall'?L('날기','Fly'):L('떨어지기','Fall')):w?L('날기','Fly'):L('걷기','Walk');E_.mode.style.display=W.land||!c.cps?'':'none';E_.up.textContent=w?L('점프','Jump'):L('올라가기','Up');E_.dn.style.display=w?'none':'';E_.site.style.display=c.cps?'none':'';
  E_.ht.textContent=(w?L('W A S D 걷기 · 끌기 둘러보기 · 스페이스 점프 · Shift 달리기 · F 날기','W A S D walk · drag to look · Space jump · Shift run · F fly'):L('W A S D 날기 · 끌기 둘러보기 · 스페이스 위로 · C 아래로 · Shift 빠르게','W A S D fly · drag to look · Space up · C down · Shift fast')+(W.land?L(' · F 걷기',' · F walk'):c.cps?'':L(' · F 떨어지기',' · F fall')))+L(' · T 시간 · Esc 닫기',' · T time · Esc close');}
function toggleMode(){if(S.intro||W.c.exo)return;if(!W.land){if(W.c.cps)return;S.mode=S.mode==='fall'?'fly':'fall';if(S.mode==='fall'){S.v=[0,0,0];say(W.c.fluid?L('이 행성의 중력과 공기 저항대로 떨어져요. 시간을 빠르게 하면 더 깊이 내려가요','Falling under this planet’s gravity and drag. Speed up time to go deeper'):L('별의 중력대로 떨어져요','Falling under the star’s gravity'),5);}modeUI();return;}if(S.mode==='walk'){S.mode='fly';S.v=[S.v[0],S.v[1],3];}else{S.mode='walk';S.on=false;S.y0=S.h;if(S.h-(S.gh||0)>30)say(L('날개를 접었어요. 이 천체의 중력과 공기 저항대로 떨어집니다','Falling freely under this body’s own gravity and air drag'),4);}modeUI();}
const TB=5,TK=()=>{const c=W.c,d=c.sun?(c.cps?3600:7200):abs(isFinite(c.day)?c.day:TAU/c.om),q=max(60,round(d/120/10)*10);return[1,TB,60,q>90?q:600];};
const c_sun=()=>W.c.sun;
function cycleTime(){const l=TK(),n=l.length,k=S.tk=l[S.ti=((S.ti||0)+1)%n],b=W.c.cps?L('날기는 '+min(k,TB)+'배 빨라짐','flying is '+min(k,TB)+'× faster'):c_sun()||W.c.fluid?L('떨어지는 것도 '+nf(k,0)+'배 빠름','falling is '+nf(k,0)+'× faster too'):k<=TB?L('점프, 낙하, 걷기, 날기도 '+k+'배 빠름','jumping, falling, walking and flying are '+k+'× faster too'):L('점프와 낙하도 '+nf(k,0)+'배, 걷기와 날기는 '+TB+'배까지만 빨라짐','jumping and falling are '+nf(k,0)+'× faster too, walking and flying only '+TB+'×');
  E_.time.textContent=L('시간 ×','Time ×')+nf(k,0);E_.time.classList.toggle('on',S.ti>0);say(!S.ti?L('실제 빠르기로 흐름','Real time'):(S.ti<n-1||c_sun()?k===60?L('1분을 1초에 보기','One minute per second'):L('시간이 '+nf(k,0)+'배로 흐름','Time runs '+nf(k,0)+'× faster'):isFinite(W.c.day)?L('하루를 2분에 보기','One day in two minutes'):L('별은 늘 같은 자리에 있고, 밤하늘만 돎','The star stays put; only the background stars turn'))+' · '+b,S.ti?5:3);}
function binds(){const pts=new Map();let joy=null;const jz=()=>min(innerWidth*.46,420);
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});if(S&&S.intro&&S.intro.t<.97&&S.intro.t>.05){S.intro.t=max(S.intro.t,.9);}cv.setPointerCapture(e.pointerId);const tch=e.pointerType!=='mouse';if(S&&W&&W.c.exo){S.held=1;S.idle=0;}if(tch&&!joy&&!(S&&S.orb)&&e.clientX<jz()&&e.clientY>innerHeight*.28){joy={id:e.pointerId,x:e.clientX,y:e.clientY};E_.j.classList.remove('idle');E_.j.lastChild.textContent='';E_.j.style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px';return;}pts.set(e.pointerId,[e.clientX,e.clientY]);});
  cv.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let x=(e.clientX-joy.x)/46,y=(e.clientY-joy.y)/46;const l=hypot(x,y);IN.jr=l>1.9?1:IN.jr&&l>1.55?1:0;E_.j.classList.toggle('run',!!IN.jr);if(l>1){x/=l;y/=l;}{const d=min(l,1),m=d<.08?0:(d-.08)/.92/max(d,1e-6);IN.jx=x*m;IN.jy=-y*m;}E_.j.firstChild.style.transform='translate('+x*34+'px,'+y*34+'px)';return;}const p=pts.get(e.pointerId);if(!p||!S)return;if(S.orb){const o=[...pts.entries()].find(q=>q[0]!==e.pointerId);if(o){const d0=hypot(p[0]-o[1][0],p[1]-o[1][1]),d1=hypot(e.clientX-o[1][0],e.clientY-o[1][1]);if(d0>8&&d1>8)zoomX(d0/d1);dragX((e.clientX-p[0])*.5,(e.clientY-p[1])*.5);}else dragX(e.clientX-p[0],e.clientY-p[1]);p[0]=e.clientX;p[1]=e.clientY;return;}const k=(e.pointerType==='mouse'?.0032:.0056)*(S.fov/1.05);LK.h=1;LK.fl=e.pointerType!=='mouse';LK.x-=(e.clientX-p[0])*k;LK.y+=(e.clientY-p[1])*k;p[0]=e.clientX;p[1]=e.clientY;});
  const up=e=>{if(joy&&e.pointerId===joy.id){joy=null;IN.jx=IN.jy=IN.jr=0;E_.j.classList.remove('run');joyHome();}pts.delete(e.pointerId);if(!pts.size){LK.h=0;if(S)S.held=0;}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('wheel',e=>{e.preventDefault();if(S&&S.orb){zoomX(exp(e.deltaY*.0011));return;}if(S)S.fov=clamp(S.fov*exp(e.deltaY*.0008),.25,1.35);},{passive:false});root.addEventListener('contextmenu',e=>e.preventDefault()); /* 단추를 길게 눌러도 브라우저 메뉴가 뜨지 않게 */
  const kd=e=>{if(!live&&e.code!=='Escape')return;const k=e.code;if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}if(e.target&&e.target.tagName==='BUTTON'&&(k==='Space'||k==='Enter'||k==='Tab')||k==='Tab')return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(!KEY[k]&&W&&W.c.exo){if(k==='KeyF')viewX();if(k==='KeyE')goBtnX();if(k==='KeyI')E_.info.click();}else if(!KEY[k]){if(k==='Space')IN.jump=1;if(k==='KeyF')toggleMode();if(k==='KeyT')cycleTime();if(k==='KeyR')reland();if(k==='KeyI')E_.info.click();}KEY[k]=1;e.stopImmediatePropagation();if(/Arrow|Space|Key/.test(k))e.preventDefault();},ku=e=>{KEY[e.code]=0;if(live)e.stopImmediatePropagation();},bl=()=>{for(const k in KEY)KEY[k]=0;};
  addEventListener('keydown',kd,true);addEventListener('keyup',ku,true);addEventListener('blur',bl);root._un=()=>{removeEventListener('keydown',kd,true);removeEventListener('keyup',ku,true);removeEventListener('blur',bl);bl();};}
function input(){const k=KEY,x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),y=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0);IN.mx=x+(IN.jx||0);IN.my=y+(IN.jy||0);if('Space' in k&&E_.up&&!E_.up.classList.contains('on'))IN.up=k.Space?1:0;if('KeyC' in k&&!E_.dn.classList.contains('on'))IN.dn=k.KeyC?1:0;if('ShiftLeft' in k||'ShiftRight' in k)IN.run=k.ShiftLeft||k.ShiftRight?1:(E_.runB.classList.contains('on')?1:0);}
function facs(){if(!E_.fx.hidden){const x=facts().map(f=>'<div><i>'+esc(f[0])+'</i><em>'+esc(f[1])+'</em></div>').join('');if(E_.fx.dataset.h!==x){E_.fx.innerHTML=x;E_.fx.dataset.h=x;}}}
function hud(now){if(W.c.exo)labX();if(now-hudT<240)return;hudT=now;if(W.c.exo)return hudX();const c=W.c,alt=S.h-(S.gh==null?(c.z1||0):S.gh),v=hypot(...S.v),m=S.sun[2],el=asin(clamp(m,-1,1))*180/PI;let t='';if(isFinite(c.day)&&c.day){const lon=atan2(S.n[2],S.n[0]),h=((12+sign(c.day)*(lon-S.sunLon)/TAU*24)%24+24)%24,hh=floor(h),mm=floor((h-hh)*60);t=KO?(hh<12?'오전 ':'오후 ')+(hh%12||12)+':'+String(mm).padStart(2,'0'):(hh%12||12)+':'+String(mm).padStart(2,'0')+(hh<12?' am':' pm');}else if(c.star&&c.star.E>0)t=m>.02?L('늘 낮인 곳','permanent day'):m<-.02?L('늘 밤인 곳','permanent night'):L('낮과 밤의 경계','day–night border');
  const sp=v<300?nf(v*3.6,v<2.8?1:0)+' km/h':nf(v/1000,v<1e4?2:0)+' km/s',q=[(W.land?(alt<.05?L('땅 위','on the ground'):S.mode==='fly'?L('고도 ','altitude ')+(S.h<-.5?'−':'')+len(abs(S.h)):L('높이 ','height ')+len(alt)):hudAlt()),sp];if(W.land&&S.mode==='fly')q.splice(1,0,L('땅에서 '+len(alt),len(alt)+' above ground'));if(t)q.push(t);if(c.star&&c.star.E>0&&innerWidth>560)q.push(el>0?L('별의 높이 ','star at ')+nf(el,0)+'°':L('별이 진 뒤','star below horizon'));const hd=heading()*180/PI,nm=KO?['북쪽','북동쪽','동쪽','남동쪽','남쪽','남서쪽','서쪽','북서쪽']:['N','NE','E','SE','S','SW','W','NW'];if(!(c.cps>1))q.push(nm[round(hd/45)%8]+' '+nf(hd,0)%360+'°');E_.st.innerHTML=q.map(x=>'<b>'+esc(x)+'</b>').join('');
  facs();}
const hudAlt=()=>{const c=W.c;return c.fluid?L('1기압 높이에서 ','')+(S.h>=0?L('위로 ','')+len(S.h)+L('',' above 1 atm'):L('아래로 ','')+len(-S.h)+L('',' below 1 atm'))+' · '+pres(c.F.Pz(S.h)*1e5)+' · '+(c.F.Tz(S.h)<900?degC(c.F.Tz(S.h)):nf(c.F.Tz(S.h),0)+' K'):c.cps>1?L('지평선 반지름의 ','')+nf((c.R+S.h)/c.Rs,2)+L('배 거리','× the horizon radius'):L('높이 ','altitude ')+len(S.h);};
function tick(now){if(!live)return;raf=requestAnimationFrame(tick);const real=(now-last)/1000||0,dt=min(.05,real);last=now;avg=avg*.95+min(.25,real)*.05;input();look(max(dt,1e-3));step(dt);sway(()=>draw(dt));hud(now);
  if(avg>.036||avg>.0245&&Q.rs>.66){if(++slow>(avg>.036?22:40)&&Q.rs>.42){Q.rs=max(avg>.036?.42:.66,Q.rs*.87);slow=0;resize();}fast=0;}else if(avg<.0185){if(++fast>240&&Q.rs<1){Q.rs=min(1,Q.rs*1.12);fast=0;resize();}slow=0;}else slow=fast=0;}
/* 걸을 때 몸이 디딘 발 쪽으로 옮겨 가는 만큼 눈을 옆으로 옮겨 그리고 제자리로 돌려놓음 */
function sway(f){const b=S.bx||0;if(!W.land||abs(b)<1e-4||S.intro){f();return;}const k=[S.n,S.T1,S.T2,S.xy];advance(cos(S.yaw)*b,-sin(S.yaw)*b,W.c.R);S.xy=camXY();f();[S.n,S.T1,S.T2,S.xy]=k;}
/* 시간을 빠르게 할 때의 몸: 떠 있는 동안(점프, 낙하)은 중력이 정하므로 시간과 똑같은 배수로, 제 힘으로 움직이는 것(걷기, 달리기, 날기)은 조종할 수 있게 TB배까지만. S.kb = 지금 몸의 배수 */
function body(dt){const n=S.intro?1:min(4,ceil(dt/.017));S.kb=1;if(S.intro||S.mode==='fall'||S.tk<=1){for(let i=0;i<n;i++)move(dt/n);return;}
  if(S.mode==='fly'){S.kb=min(S.tk,TB);for(let i=0;i<n;i++)move(dt/n);return;}
  let t=dt,i=0;while(t>1e-7&&i++<140&&S.mode==='walk'){const k=S.kb=S.on?min(S.tk,TB):S.tk,h=min(t*k,S.on?.02:max(.017,t*k/90));move(h);t-=h/k;}}
function step(dt){if(W.c.exo){moveX(dt);return;}body(dt);clock(dt);sunNow();if(W.land){pollProbe();levels(avg>.022?1:Q.ph?2:3);}}
/* 새 자리에 내리기 */
function reland(){if(S.intro||W.c.cps||W.c.exo)return;S.seed=(S.seed||0)+1;land(S.seed,true);}
function land(seed,again){if(!W.land)return hover(seed,again);const c=W.c,n=c.site&&!seed?c.site:pickSite(seed+(c.raw.seed||0));place(n);A=null;setSun(seed);sunNow();S.h=0;S.eye=1.65;for(let i=0;i<3;i++){levels(99);S.gh=ground(...S.xy);S.h=S.gh;probe=null;}const re=()=>{levels(99);probe=null;levels(99);S.xy=camXY();S.gh=ground(...S.xy);};if(W.land.sea&&S.gh<(c.plant?16:4))for(const l of [8,10,12])if(flatten(l)){re();break;}flatten(5);re();const t=S.n.slice();
  S.yaw=pickYaw();S.wd=norm(cross([0,1,0],S.n));S.clP=null;S.intro={t:0,T:again?4.5:7.5,n:t,yaw:S.yaw,gh:S.gh,h0:min(c.R*.45,2.6e6),h1:.02,p0:-1.0,p1:c.key==='moon'?.16:-.045,mode:'walk',done(){S.on=true;modeUI();}};S.mode='walk';S.expNew=2;modeUI();}
/* 땅이 없는 천체: 구름 위나 광구 위에 떠 있음 */
function hover(seed,again){const c=W.c,n=pickSite(seed+(c.raw.seed||0),!seed);S.clP=null;place(c.cps>1?[cos(.21)*cos(.7),sin(.21),cos(.21)*sin(.7)]:n);A={n:S.n.slice(),E:S.T1.slice(),N:S.T2.slice()};if(!c.sun)setSun(seed);else{S.sunLon=0;S.dec=0;}S.h=c.h1;S.eye=0;sunNow();S.wd=norm(cross([0,1,0],S.n));
  if(c.sun){const s=c.spots&&c.spots[0];if(s){const d=add(s[0],S.n,-dot(s[0],S.n));S.yaw=atan2(dot(d,S.T1),dot(d,S.T2));}else S.yaw=c.cps>1?0:.6;}else{const s=atan2(S.sun[0],S.sun[1]);S.yaw=c.ring?(S.n[1]>0?PI:0)+.30:s+1.05;}
  const b0=c.fluid?c.ztop:0;S.mode='fly';S.intro={t:0,T:again?4.5:7.5,n:S.n.slice(),yaw:S.yaw,gh:0,b0,h0:c.h0,h1:c.h1-b0,p0:-1.0,p1:c.cps>1?-1.40:c.sun?(c.R>12*C_.Rs?-.5:-.24):c.ring?.13:-.10,mode:'fly',done(){modeUI();}};S.expNew=2;modeUI();}
/* 해가 하늘 중간쯤에 있는 아침이나 오후로 맞춤 */
function setSun(seed){const c=W.c;if(c.tidal){S.sunLon=0;S.dec=0;return;}S.dec=.18*((seed%3)-1)+.06;const lon=atan2(S.n[2],S.n[0]),k=(seed%2?1:-1)*(c.look.k==='lava'?PI/2+.06:.80+.18*((seed*7)%3));S.sunLon=lon+k*(c.day<0?-1:1);}
function pickYaw(){if(W.c.key==='moon'&&S.moonD)return atan2(S.moonD[0],S.moonD[1])+.12;const s=atan2(S.sun[0],S.sun[1]);let b=0,bv=-1e9;const h0=ground(...S.xy),LN=W.land;for(let i=0;i<24;i++){const y=i/24*TAU,d=[8e3,2e4,4.5e4];let v=0;for(const q of d){const p=norm(add(add(S.n,S.T1,sin(y)*q/W.c.R),S.T2,cos(y)*q/W.c.R)),m=macAt(LN.mac,p);v+=m[1]*1.2+clamp((m[0]-h0)/2500,-.3,1);if(LN.sea&&m[0]<0)v+=.5;}const da=abs(((y-s+PI*3)%TAU)-PI);v+=da>.7&&da<2.2?.9:0;if(v>bv){bv=v;b=y;}}return b;}
/* ---------- 가상의 천체: 조건 표시와 단추 ---------- */
const auX=m=>{const a=m/C_.AU;return a>=.1&&a<1e4?nf(a,a<10?2:a<100?1:0)+' AU':len(m);};
function wmFacts(){const c=W.c,r=c.raw,F=[],k=S.l>0?0:1,q=c.sides[k],o=c.sides[1-k]||q,rh=c.rho,d=abs(S.l)*rh,den=C_.c*C_.c/(8*PI*C_.G*(r.G||1)*rh*rh)/1e3;
  row(F,L('지금 있는 곳','You are in'),q.gal+(q.type?' ('+q.type+')':''));
  row(F,L('입구 안에 보이는 것','Inside the mouth'),L(o.gal+(o.type?' ('+o.type+')':'')+'에서 본 하늘 전체. 입구는 구멍이 아니라 공 모양이라 어느 쪽에서 다가가도 들어갈 수 있음','the whole sky as seen from '+o.gal+(o.type?' ('+o.type+')':'')+'. The mouth is a sphere, not a hole, so you can enter it from any side'));
  row(F,L('목 반지름','Throat radius'),auX(rh)+(rh/C_.Rs>3?L(' (태양 반지름의 '+bx(rh/C_.Rs)+')',' ('+bx(rh/C_.Rs)+' the Sun’s radius)'):''));row(F,L('목까지','To the throat'),auX(d));
  if(isFinite(r.lt)&&r.lt>0)row(F,L('두 입구 사이','Between the two mouths'),L('바깥으로 돌아가면 빛의 속도로 '+yrs(r.lt)+', 웜홀로 지나면 약 '+dur(2*rh/C_.c),'light needs '+yrs(r.lt)+' the long way round, but about '+dur(2*rh/C_.c)+' through the wormhole'));
  row(F,L('입구를 두른 고리','Ring around the mouth'),L('입구 바로 뒤에 있는 별빛이 사방으로 휘어 돌아와 고리로 보임. 별 하나가 두 번 이상 보이기도 함','light from stars right behind the mouth bends around it on every side and forms a ring; one star can appear two or more times'));
  row(F,L('중력','Gravity'),L('0. 계산에 쓴 웜홀(엘리스 웜홀)은 공간만 휘고 시간은 휘지 않아, 끌어당기지 않음','zero: the wormhole used here (Ellis wormhole) curves space but not time, so it does not pull you'));
  {const t=.75*C_.c*C_.c*1/(rh*rh)/C_.g0*2*.444;row(F,L('지나갈 때 몸이 받는 힘','Force on your body in transit'),L('빛의 절반 속도로 지나도 머리와 발이 받는 힘의 차이가 지구 중력의 '+(t<1e-3?sciN(t):nf(t))+'배뿐임','even at half the speed of light, the head-to-foot difference is only '+(t<1e-3?sciN(t):nf(t))+' g'));}
  row(F,L('목을 열어 두려면','To hold it open'),L('음의 에너지를 띤 이색 물질이 필요함. 목에서의 밀도로는 물의 약 −'+big(den)+'배','exotic matter with negative energy: about −'+big(den)+' times the density of water at the throat'));
  if(r.dTau)row(F,L('두 입구의 시계 차이','Clock difference of the mouths'),yrs(abs(r.dTau)));
  if(q.star)row(F,L('가까이 있는 별','Nearby star'),(()=>{const p=c.pts.find(p=>p.star&&p.side===(k?-1:1)),d=auX((p?p.r:30)*rh),z=c.pts.some(p=>p.far&&p.side===(k?-1:1));return L((q.star.made?'이 은하의 나이와 중원소 양에 맞춰 만든 별 ':'이 우주에 실제로 있는 별 ')+q.star.name+(q.star.sub?' ('+q.star.sub+')':'')+'. 입구에서의 거리(약 '+d+')'+(z?'와 행성들의 간격은':'는')+' 구경하기 좋게 정한 값임',q.star.name+(q.star.sub?' ('+q.star.sub+')':'')+(q.star.made?', a star made to fit the age and metal content of this galaxy':', a star of this simulated universe')+'; its distance from the mouth (about '+d+')'+(z?' and the spacing of its planets are':' is')+' chosen for the view');})());
  row(F,L('화면의 빠르기','Speed shown'),L('실제로는 빛보다 빨리 움직일 수 없음. 구경하기 좋게 '+big(max(1,spdX()*rh/C_.c))+'배쯤 빨리 감은 것임','nothing can really outrun light; this view is sped up about '+big(max(1,spdX()*rh/C_.c))+' times'));
  row(F,L('실제로 있나','Does it exist?'),L('관측된 적 없음. 일반상대성이론의 식은 허용하지만 이색 물질이 그만큼 모일 수 있는지는 모름','never observed. General relativity allows it, but nobody knows whether enough exotic matter can exist'));return F;}
function exoFacts(){return isWm()?wmFacts():W.c.exo==='wh'?whFacts():csFacts();}
/* 화면 위의 이름표 */
function seeX(v){const f=S.cam;if(!f)return null;const z=dot(v,f.F);if(z<.08)return null;return[(dot(v,f.R)/z/f.tx*.5+.5)*innerWidth,(.5-dot(v,f.U)/z/f.ty*.5)*innerHeight];}
function labX(){const c=W.c,L_=E_.lb;if(!L_||!S.cam)return;const cm=camera(),f=S.cam={R:inG(cm.r),U:inG(cm.u),F:inG(cm.f),tx:cm.tx,ty:cm.ty};const out=[],fx=E_.fx.hidden?null:E_.fx.getBoundingClientRect();const bn=E_.bn&&E_.bn.classList.contains('on')?E_.bn.getBoundingClientRect():null;if(isWm()){const sd=S.l>0?1:-1,k=sd>0?0:1,o=c.sides[1-k],p=seeX(toCore()),ra=asin(1/radX()),R=Math.tan(min(ra,1.3))/f.ty*innerHeight/2;
    if(p&&o&&R<innerHeight*.40)out.push([p[0],p[1]+R+20,o.gal+L('로 이어진 입구',': through here'),'','gt',1]);
    for(const s of c.pts){if(s.side!==sd)continue;const v=wmSee(s.n,s.r,s.side);if(!v)continue;const q=seeX(v);if(q)out.push([q[0],q[1]+15,s.name,s.sub||'','',s.star?0:2]);}}
  else if(c.exo==='cs'&&!c.raw.loop){const P=mul(S.n,S.l),rh=hypot(P[0],P[2])||1e-4,e=[P[0]/rh,0,P[2]/rh],a=[e[2],0,-e[0]],per=TAU-S.dl;for(const q of c.gals)if(q.name){const m=[];for(let j=-1;j<=1;j++){const d=q.ph+j*per-S.ph;if(abs(d)<PI)m.push(d);}m.sort((x,y)=>x-y);m.forEach((d,i)=>{const X=[0,1,2].map(k=>e[k]*(q.d*cos(d)-rh)+a[k]*q.d*sin(d)+(k===1?q.y-P[1]:0)),D=hypot(...X),s=seeX(mul(X,1/D));if(s)out.push([s[0],s[1]+q.sz/D/S.cam.ty*innerHeight*.30+12,q.name,m.length>1?L((i?'둘째':'첫째')+' 상','image '+(i+1)):'','',m.length>1?0:3]);});}}
  else if(c.exo==='wh'&&c.goneD&&c.sides[0].near){const v=whSee(c.goneD),q=v&&seeX(v);if(q)out.push([q[0],q[1]+c.gone[3]/f.ty*innerHeight*.30+14,c.sides[0].near.name,'','',0]);}
  out.sort((a,b)=>a[5]-b[5]);const put=[];let i=0;for(const q of out){const w=q[2].length*(KO?12:7)+(q[3]?q[3].length*(KO?10.5:6)+6:0)+8;let x=clamp(q[0]-w/2,4,innerWidth-w-4),y=q[1];if(q[0]<-20||q[0]>innerWidth+20||y<54||y>innerHeight-(abs(q[0]-innerWidth/2)<170?116:46)||fx&&x<fx.right+4&&x+w>fx.left&&y<fx.bottom+12&&y>fx.top-12)continue;if(bn&&x<bn.right+6&&x+w>bn.left-6&&y<bn.bottom+12&&y>bn.top-12)continue;if(put.some(b=>x<b[0]+b[2]&&x+w>b[0]&&abs(y-b[1])<17)){y+=17;if(put.some(b=>x<b[0]+b[2]&&x+w>b[0]&&abs(y-b[1])<17))continue;}put.push([x,y,w]);let e=L_.children[i];if(!e)e=mk('span','',L_);const h=esc(q[2])+(q[3]?'<i>'+esc(q[3])+'</i>':'');if(e.dataset.h!==h){e.innerHTML=h;e.dataset.h=h;}if(e.className!==q[4])e.className=q[4];e.style.transform='translate('+x.toFixed(1)+'px,'+(y-8).toFixed(1)+'px)';e.style.display='';i++;}
  for(;i<L_.children.length;i++)L_.children[i].style.display='none';}
function hudX(){const c=W.c,q=[];if(isWm()){const k=S.l>0?0:1;q.push(c.sides[k].gal,L('목까지 ','throat ')+auX(abs(S.l)*c.rho),L('목 반지름의 '+nf(abs(S.l),1)+'배',nf(abs(S.l),1)+'× throat radius'));}else q.push(...hudW());E_.st.innerHTML=q.map(x=>'<b>'+esc(x)+'</b>').join('');facs();}
/* 가운데 아래의 큰 단추 */
function uiX(){if(!E_.go)return;const c=W.c,o=S.orb;root.classList.toggle('orb',!!o);E_.view.textContent=o?L('1인칭으로','First person'):L('3D로 보기','3D view');E_.view.disabled=!!S.auto;E_.up.textContent=L('위로','Up');E_.dn.textContent=L('아래로','Down');E_.dn.style.display='';
  E_.ht.textContent=(o?L('끌기 돌려 보기 · 휠 가까이, 멀리 · F 1인칭','drag to turn · wheel to zoom · F first person'):L('W A S D 날기 · 끌기 둘러보기 · 스페이스 위로 · C 아래로 · Shift 빠르게 · F 3D로 보기','W A S D fly · drag to look · Space up · C down · Shift fast · F 3D view'))+(isWm()?L(' · E 웜홀 지나가기',' · E go through'):W.c.exo==='wh'?L(' · E 들어가 보기',' · E try to go in'):'')+L(' · Esc 닫기',' · Esc close');
  const B=[];if(isWm()){const k=S.l>0?0:1,q=c.sides[k],pl=(q.planets||[]).find(p=>p.raw&&p.best)||(q.planets||[]).find(p=>p.raw);if(S.auto)B.push([L('멈추기','Stop'),'',()=>{S.auto=null;S.v=[0,0,0];uiX();}]);else{if(k===1&&pl)B.push([L(pl.name+'에 내리기','Land on '+pl.name),'pr',()=>landX(pl)]);B.push([k?L('웜홀로 되돌아가기','Go back through'):L('웜홀로 들어가기','Enter the wormhole'),k&&pl?'':'pr',crossX,1]);}}
  else B.push(...btnW());E_.go.textContent='';for(const [t,cl,f,m] of B){const e=mk('button',cl,E_.go);e.type='button';e.textContent=t;if(m)e.dataset.m=1;e.addEventListener('click',()=>{f();if(cv)cv.focus({preventScroll:true});});}}
function goBtnX(){const b=E_.go&&(E_.go.querySelector('[data-m]')||E_.go.querySelector('button'));if(b)b.click();}
/* 다른 쪽 은하의 행성에 내림 */
function landX(p){const go=opts.go,r=p.raw&&p.raw();if(!r||!go)return;close();go(r);}
let bnT=0;function bannerX(a,b){if(!E_.bn)return;E_.ms.classList.remove('on');E_.bn.innerHTML='<b>'+esc(a)+'</b><span>'+esc(b)+'</span>';E_.bn.classList.add('on');root.classList.add('bnOn');clearTimeout(bnT);bnT=setTimeout(()=>{if(E_.bn){E_.bn.classList.remove('on');root.classList.remove('bnOn');}},6500);}
/* 처음 자리: 멀리서 다가옴 */
function hoverX(){const c=W.c;S.side=0;S.ow=[0,0];S.idle=0;S.orb=opts.view==='3d';S.yaw=S.pitch=0;S.lt=c.l0;S.introX={t:0,T:4.2,a:c.l0*2.1,b:c.l0,w:.16};S.l=S.introX.a;S.cam={R:[1,0,0],U:[0,1,0],F:[0,0,-1],tx:1,ty:1};S.fov=1.05;if(c.exo==='cs')spinX(S.orb?-.437:0,0);uiX();}
/* 화면의 1초 = 1.15 Rs/c. 실제로 Rs/c는 rs/c초 */
const flowX=rs=>{const k=1.15*rs/C_.c*(S.tk||1);return k>1.6?['보다 '+bx(k)+' 빠르게 감아 보여 줌','sped up '+big(+k.toPrecision(2))+' times']:k<.6?['보다 '+bx(1/k)+' 느리게 보여 줌','slowed down '+big(+(1/k).toPrecision(2))+' times']:['와 거의 같음','at nearly its real speed'];};
function whFacts(){const c=W.c,r=c.raw,F=[],x=S.l,rs=c.Rs,R=x*rs,f=1-1/x,q=c.sides[0],M=c.M/C_.Ms,g=C_.G*(r.G||1)*c.M/(R*R)/sqrt(f)/C_.g0,td=2*C_.G*(r.G||1)*c.M/(R*R*R)*2/C_.g0;
  row(F,L('있는 곳','Location'),whereX(q));
  row(F,L('질량','Mass'),M>1e-3?L('태양의 '+bx(M),bx(M)+' the Sun'):sciN(c.M)+' kg');row(F,L('지평선의 반지름','Horizon radius'),rs<.01?nf(rs*1e3,2)+' mm':len(rs));row(F,L('중심까지','Distance'),L('지평선 반지름의 '+nf(x,2)+'배',nf(x,2)+'× the horizon radius'));
  row(F,L('안으로 들어갈 수 있나','Can you go in?'),L('불가능함. 블랙홀의 시간을 거꾸로 돌린 것이라, 지평선에서 나오는 길만 있고 들어가는 길이 없음','impossible: it is a black hole run backwards in time, so paths only lead out of the horizon, never in'));
  row(F,L('가운데의 밝은 원','The bright disc'),L('같은 질량의 블랙홀이라면 검은 그림자가 있을 자리. 지평선에서 나온 빛이라 가운데는 진동수가 2배로 높아져 푸르고, 가장자리는 4분의 1로 낮아져 붉고 어두움','where a black hole of the same mass would show its dark shadow. This light left the horizon: at the centre its frequency is doubled (bluer), at the rim it drops to a quarter (redder and dimmer)'));
  row(F,L('나오는 물질의 빠르기 (여기서)','Outflow speed here'),spd(C_.c/sqrt(x))+L(' (탈출 속도로 나온다고 가정)',' (assumed equal to escape speed)'));
  row(F,L('중력','Gravity'),L('밀어내지 않고 끌어당김. 제자리에 떠 있으려면 지구 중력의 '+bx(g)+'가 필요함. 나를 밀어내는 것은 쏟아져 나오는 물질과 빛임','it still pulls, it does not push: hovering here takes '+big(g)+' g. What pushes you away is the matter and light pouring out'));
  row(F,L('몸을 잡아 늘이는 힘','Stretching'),td<.02?L('지구 중력의 약 '+big(+(1/td).toPrecision(2))+'분의 1이라 느끼지 못함','about 1/'+big(+(1/td).toPrecision(2))+' g, too weak to feel'):L('지구 중력의 '+bx(td)+(td>10?' (몸이 찢김)':''),big(td)+' g'+(td>10?' (torn apart)':'')));
  row(F,L('시간의 느려짐','Time dilation'),L('여기서 1시간이 지나는 동안 먼 곳에서는 '+dur(3600/sqrt(f))+'이 지남','for every hour here, '+dur(3600/sqrt(f))+' pass far away'));
  if(r.L>0){const T=pow(r.L*1e-7/(4*PI*rs*rs*C_.sig),.25);row(F,L('내뿜는 빛','Power output'),L('태양의 '+bx(r.L/3.828e33)+' (질량을 수명 동안 고르게 내보낸다고 어림)',bx(r.L/3.828e33)+' the Sun (its mass spread evenly over its lifetime)'));row(F,L('그 빛의 온도','Temperature of that light'),L('약 '+big(+T.toPrecision(2))+' K: 실제로는 눈에 안 보이는 '+(T>3e7?'감마선':T>3e5?'엑스선':'자외선')+'이 대부분이라, 화면에서는 보이는 색으로 낮춰 그림','about '+big(+T.toPrecision(2))+' K, mostly invisible '+(T>3e7?'gamma rays':T>3e5?'X-rays':'ultraviolet')+'; shifted into visible colours here'));}
  if(r.left)row(F,L('앞으로 남은 시간','Time left'),r.left);
  skyF(F);row(F,L('무늬와 흐름','Pattern and flow'),L('빛의 휨과 색의 변화는 식으로 계산했고, 물질의 무늬는 상상한 것임. 흐르는 빠르기는 실제'+flowX(rs)[0],'light bending and colour shifts are computed; the texture is imagined. The flow is shown '+flowX(rs)[1]));
  row(F,L('실제로 있나','Does it exist?'),L('관측된 적 없음. 일반상대성이론의 식에는 나타나지만, 저절로 생기는 과정이 알려지지 않았고 생겨도 불안정해 곧 블랙홀로 무너진다고 봄 (Eardley 1974)','never observed. It appears in the equations of general relativity, but no process is known to make one, and it would be unstable, soon collapsing into a black hole (Eardley 1974)'));return F;}
/* 은하의 안인지 밖인지 */
const kpcX=d=>d>=1e3?nf(d/1e3,d<1e4?1:0)+' Mpc ('+L('약 '+big(+(d*3261.6).toPrecision(2))+'광년',big(+(d*3261.6).toPrecision(2))+' light-years')+')':nf(d,d<10?1:0)+' kpc ('+L('약 '+big(+(d*3261.6).toPrecision(2))+'광년',big(+(d*3261.6).toPrecision(2))+' light-years')+')';
const whereX=q=>q.near?L('은하와 은하 사이의 빈 공간. 가장 가까운 은하는 '+kpcX(q.near.d)+' 떨어진 '+q.near.name,'empty space between galaxies; the nearest one, '+q.near.name+', is '+kpcX(q.near.d)+' away'):q.gal?q.gal+(q.type?' ('+q.type+')':''):L('은하와 은하 사이의 빈 공간','empty space between galaxies');
const skyF=F=>{const q=W.c.sides[0];if(q.sky.kind==='void')row(F,L('뒤에 보이는 점들','The specks behind'),L('먼 은하들. 맨눈으로는 보이지 않을 만큼 어두워서, 오래 찍은 사진처럼 밝고 조금 크게 그림','distant galaxies, too faint for the eye: drawn bright and slightly enlarged, as in a long exposure'));else if(q.br!=null&&q.br<.05)row(F,L('하늘이 검은 까닭','Why the sky is black'),L('이 시대에는 별이 거의 다 꺼졌음','in this era almost every star has burned out'));};
const arcX=a=>{const s=a*206264.8;return s>=3600?nf(s/3600,1)+'°':s>=1?nf(s,s<10?2:0)+L('초각','″'):s>=1e-3?nf(s*1e3,1)+L('밀리초각',' mas'):nf(s*1e6,s*1e6<10?2:0)+L('마이크로초각',' μas');};
function csFacts(){const c=W.c,r=c.raw,F=[],g=r.gmu||1e-6,mu=g*1.3466e27/(r.G||1);
  if(r.loop){row(F,L('무엇인가','What it is'),L('긴 우주 끈이 스스로 꼬여 교차하면서 끊어져 나온 고리','a loop cut off when a long cosmic string crossed itself'));if(r.len)row(F,L('둘레','Length'),r.len);if(r.T)row(F,L('한 번 출렁이는 시간 (둘레 ÷ 2c)','Oscillation period (length ÷ 2c)'),r.T);
    row(F,L('움직임','Motion'),L('끈의 운동 방정식(남부–고토)의 정확한 해를 그대로 그림. 실제로는 훨씬 느리게 보일 움직임을 빨리 감은 것','an exact solution of the string (Nambu–Goto) equations, sped up enormously'));
    row(F,L('하얗게 번쩍이는 끝','White flashes'),L('첨점: 끈의 한 점이 순간적으로 빛의 속도에 닿는 곳. 여기서 중력파가 한 방향으로 터져 나온다고 예측됨','cusps: points that momentarily reach the speed of light, predicted to fire off beamed bursts of gravitational waves'));
    row(F,L('중력','Gravity'),L('곧은 끈과 달리, 고리는 멀리서 보면 같은 질량의 보통 물체처럼 끌어당김','unlike a straight string, a loop attracts from afar like any object of the same mass'));
    row(F,L('1 m의 질량','Mass per metre'),sciN(mu)+' kg');row(F,L('어떻게 사라지나','How it ends'),r.left||L('중력파로 에너지를 잃으며 점점 줄어듦','it shrinks as it radiates gravitational waves'));}
  else{row(F,L('무엇인가','What it is'),L('우주 초기에 힘들이 갈라질 때 남았을지 모르는, 원자핵보다 가는 에너지의 줄','a thread of energy thinner than an atomic nucleus, possibly left over from the early universe'));
    row(F,L('은하가 둘로 보이는 까닭','Why galaxies look doubled'),L('끈 둘레의 공간은 한 조각을 도려내 붙인 원뿔 모양이라, 끈 뒤의 빛이 양쪽으로 돌아 함께 도착함','space around the string is a cone with a slice cut out, so light from behind arrives around both sides'));
    row(F,L('도려낸 각도 (8πGμ)','Missing angle (8πGμ)'),L('실제 '+arcX(c.dReal)+(S.real?'. 지금은 실제 크기라 눈으로는 구분되지 않음':'. 화면에서는 약 '+bx(+(c.dBig/c.dReal).toPrecision(2))+'로 과장해 '+nf(c.dBig*180/PI,0)+'°로 그림'),'really '+arcX(c.dReal)+(S.real?'; shown at true size now, too small to notice':'; exaggerated about '+big(+(c.dBig/c.dReal).toPrecision(2))+'× to '+nf(c.dBig*180/PI,0)+'° here')));
    row(F,L('1 m의 질량','Mass per metre'),sciN(mu)+' kg'+L(' (지구 질량의 '+(mu/C_.Me<1e-3?sciN(mu/C_.Me):nf(mu/C_.Me))+'배)',' ('+(mu/C_.Me<1e-3?sciN(mu/C_.Me):nf(mu/C_.Me))+' Earth masses)'));
    row(F,L('중력','Gravity'),L('이렇게 무거운데도 곧은 끈은 가만히 있는 물체를 끌어당기지 않음. 끈의 당기는 힘(장력)이 질량의 효과를 정확히 지움','despite that mass, a straight string does not attract things at rest: its tension exactly cancels the effect of its mass'));
    if(r.v)row(F,L('끈의 빠르기','Speed of the string'),spd(r.v*C_.c));row(F,L('금빛 선','The golden line'),L('끈은 빛을 내지 않아 보이지 않음. 자리를 알려 주는 표시임','a marker only: the string itself gives off no light'));}
  if(c.sides[0].near)row(F,L('있는 곳','Location'),whereX(c.sides[0]));if(!r.loop&&c.gals.some(g=>g.name))row(F,L('이름이 붙은 은하','The named galaxies'),L('이 우주에서 이곳에 가까운 실제 은하들. 끈과의 거리와 보이는 크기는 구경하기 좋게 정함','real galaxies of this universe near this place; their distance behind the string and apparent size are chosen for the view'));skyF(F);row(F,L('실제로 있나','Does it exist?'),L('관측된 적 없음. 우주배경복사와 펄서 관측으로 Gμ/c²이 약 1000만분의 1보다 작아야 한다는 것만 알려짐 (이 우주는 '+sciN(g)+')','never observed. The CMB and pulsar timing only tell us that Gμ/c² must be below about 10⁻⁷ (this universe uses '+sciN(g)+')'));return F;}
const hudW=()=>{const x=S.l;if(W.c.exo==='cs')return W.c.raw.loop?[L('끈 고리','String loop')]:[L('우주 끈','Cosmic string'),S.real?L('벌어진 각: 실제 크기','angle: true size'):L('벌어진 각: 과장','angle: exaggerated')];return[L('지평선 반지름의 '+nf(x,2)+'배 거리',nf(x,2)+'× the horizon radius'),L('나오는 물질 ','outflow ')+spd(C_.c/sqrt(x))];};
const btnW=()=>S.auto?[[L('멈추기','Stop'),'',()=>{S.auto=null;S.v=[0,0,0];uiX();}]]:W.c.exo==='wh'?[[L('안으로 들어가 보기','Try to go in'),'pr',tryIn,1]]:W.c.raw.loop?[]:[[S.real?L('크게 과장해서 보기','Exaggerate the angle'):L('실제 크기로 보기','Show true size'),S.real?'pr':'',realX,1]];
function realX(){S.real=!S.real;say(S.real?L('실제로 벌어진 각은 '+arcX(W.c.dReal)+'라서 눈으로는 구분되지 않아요. 큰 망원경으로 은하의 상이 둘로 보여야 알아챌 수 있어요','The real angle is '+arcX(W.c.dReal)+', far too small for the eye. Only a big telescope could notice the doubled galaxy'):L('은하가 끈의 양쪽에 두 번 보이도록 각도를 크게 했어요','The angle is enlarged again so that you can see the galaxy twice'),7);uiX();}
/* ---------- 열고 닫기 ---------- */
const rest=()=>new Promise(r=>setTimeout(r,0));
async function rows(t,H,p0,p1,msg,my){let j=0;while(j<H){const e=performance.now();while(j<H&&performance.now()-e<14){j+=4;t(min(j,H));}load(msg,p0+(p1-p0)*j/H);await rest();if(my!==tok)return false;}return true;}
async function open(raw,o){if(root)return;opts=o||{};KO=opts.lang!=='en';const my=++tok;for(const k in IN)IN[k]=0;LK.h=0;lookOff();TM=TW=0;frameN=0;buildUI(raw);binds();
  const fail=t=>{E_.ld.firstChild.textContent=t;E_.ld.querySelector('div').style.display='none';E_.lx.textContent=L('닫기','Close');};
  gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:!!opts.test,powerPreference:'high-performance'});if(!gl){fail(L('이 기기나 브라우저는 3D 화면(WebGL2)을 지원하지 않아 열 수 없어요.','This device or browser does not support WebGL2, which this view needs.'));return;}
  const e1=gl.getExtension('EXT_color_buffer_float'),e2=gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');if(!e1&&!e2){fail(L('이 기기의 그래픽 칩이 필요한 기능을 지원하지 않아 열 수 없어요.','This device’s graphics chip lacks a feature this view needs.'));return;}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(live){live=false;cancelAnimationFrame(raf);E_.ld.classList.remove('off');fail(L('그래픽 메모리가 모자라 화면이 멈췄어요. 닫고 다시 열어 주세요.','The graphics context was lost. Close this view and open it again.'));}});
  try{const T=raw.what==='exo'?L('빛이 휘는 길을 계산하는 중…','Tracing bent light…'):raw.what==='star'?L('별 가까이 다가가는 중…','Approaching the star…'):L('내릴 곳을 만드는 중…','Preparing the landing site…');load(T,.03);await rest();if(my!==tok)return;Q=Object.assign(quality(),{rs:1},opts.q||{});Q.ck=Q.ck||(Q.ph?.34:.5);const c=bodyOf(raw);W={c};GT={};FB={};LV=[...Array(NL)].map((_,k)=>({k,ok:false,l:-1}));A=null;probe=null;pend=null;
    const cl=c.fluid||c.wet;initGL({exo:c.exo,land:!c.exo&&!c.fluid&&!c.sun,star:c.sun,cl,rock:c.rock,plant:c.plant,air:c.air});
    if(c.exo){W.z0=0;W.tint=[1,1,1];}else if(!c.sun){if(!c.flat&&!c.glowT){const w=Q.ph?512:1024,m=GX.surfNew(c.look,w,w>>1);if(!await rows(j=>GX.surfRows(m,j),w>>1,.05,.45,T,my))return;c.maps=m;}
      if(!c.fluid){const M=relief(c.look,1024,512,{Hs:landHs(c),R:c.R});if(!await rows(j=>M.rows(j),512,.45,.75,T,my))return;W.land=mkLand(c,M);}
      W.z0=c.fluid?c.z0:W.land.sea?0:W.land.lo;W.atm=c.air?mkAtm(c.air,c.R+W.z0,c.g,c.alb,max(c.star.rho,.003),c.fluid?0:W.z0):null;if(c.fluid){underDecks(W.atm,c.F,W.z0,deckTint(c));W.cl=cloudLayers(c,c.F);}else if(c.wet&&W.atm)W.cl=waterClouds(c);
      const q=c.star.E>0?c.star.rgb:c.glowT?planckRGB(c.F.T1).slice(0,3):[1,1,1],m=.7,a=c.star.E>0?W.atm:null,z=c.air&&c.air.deck?3000:c.fluid?c.ztop-W.z0:0,t=a?(c.fluid?[1,1,1]:a.tr(z-W.z0*(c.fluid?0:1),m)):[1,1,1],b=a&&!c.fluid?a.amb(m):[0,0,0];W.tint=adapt(q.map((x,i)=>x*(t[i]*m+b[i])),c.air&&c.air.deck?.10:c.glowT?.3:.55);}
    else{W.z0=0;W.tint=[1,1,1];}
    load(T,.8);await rest();if(my!==tok)return;
    const kx=gl.getExtension('KHR_parallel_shader_compile');if(kx)for(let i=0;i<400;i++){let d=0,n=0;for(const k in P){n++;if(gl.getProgramParameter(P[k].p,kx.COMPLETION_STATUS_KHR))d++;}load(T,.8+.15*d/n);if(d===n)break;await new Promise(r=>setTimeout(r,30));if(my!==tok)return;}
    S={h:0,eye:1.65,yaw:0,pitch:0,fov:1.05,gh:null,sid:0,sunLon:0,dec:0,time:0,tk:1,ti:0,v:[0,0,0],calm:calm(),expNew:2,seed:0,mode:'walk',xy:[0,0]};if(c.exo){GT.blk=tex(1,1,'rgba8',{data:new Uint8Array([0,0,0,255])});if(!await exoInit(my,T))return;resize();hoverX();}else{S.sunP=[1,0,0];place([1,0,0]);initStatic();initWorld();resize();land(0,false);}
    load(T,1);await rest();if(my!==tok)return;
    /* 첫 화면을 그래픽 칩이 다 그린 뒤에 불러오기 표시를 걷음 */
    if(!opts.manual){step(.001);draw(.001);const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(let i=0;f&&i<1600;i++){await new Promise(r=>setTimeout(r,25));if(my!==tok)return;if(gl.getSyncParameter(f,gl.SYNC_STATUS)===gl.SIGNALED)break;}if(f)gl.deleteSync(f);}
    live=!opts.manual;last=performance.now();if(live){raf=requestAnimationFrame(tick);addEventListener('resize',onRs);}E_.ld.classList.add('off');setTimeout(()=>{if(E_.ht)E_.ht.style.opacity=0;},16000);if(innerWidth>760){E_.fx.hidden=false;E_.info.classList.add('on');}
  }catch(e){console.error(e);if(my===tok)fail(L('화면을 만들지 못했어요. 닫고 다시 열어 주세요.','The view could not be created. Close it and try again.'));}}
const onRs=()=>{if(live)resize();};
function close(){tok++;live=false;cancelAnimationFrame(raf);removeEventListener('resize',onRs);clearTimeout(msgT);if(root){if(root._un)root._un();root.remove();root=null;}if(gl){const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();}gl=null;cv=null;P={};GT={};FB={};W=S=Q=A=null;LV=[];probe=null;pend=null;E_={};const f=opts.onClose;opts={};if(f)f();}
return{open,close,get on(){return!!root;},_dbg:{skyMap:(s,F)=>skyMap(s,F,0,1,tok,""),galFrame,get S(){return S;},get W(){return W;},get Q(){return Q;},get gl(){return gl;},get IN(){return IN;},get GT(){return GT;},get LV(){return LV;},step,draw,moveX,crossX,viewX,labX,uiX,levels,ground,camXY,place,land,sunNow,facts,hud,resize,camera,reland,toggleMode,skip(){if(S.intro){S.intro.t=1;S.intro.T=1e9;move(.001);}},settle(){for(let i=0;i<3;i++){sunNow();if(W.land){levels(99);S.xy=camXY();S.gh=ground(...S.xy);}}},bodyOf,fluidOf,starOf,mkAtm,geoLUT}};
})();
