/* =====================================================================
   별과 행성을 그래픽 칩으로 그림 (WebGL2)
     surf: 표면 지도. gx.js의 surfFn과 같은 식(같은 순열표, 같은 기울기 잡음)을 셰이더로 옮긴 것이라 같은 씨앗이면 같은 행성이 나옴
     draw: 공 하나. gx.js의 orb와 같은 빛 계산(기울기 음영, 구름 그림자, 바다의 반짝임, 대기의 빛, 도시 불빛)
   지도는 먼저 512×256 한 장을 바로 만들어 쓰고, 더 큰 지도는 가로줄 몇 개씩 여러 프레임에 나눠 만들어 화면이 끊기지 않게 함.
   WebGL2가 없거나 그래픽 칩을 잃으면 on이 false가 되고, app.js는 예전처럼 CPU(gx.js)로 그림
   ===================================================================== */
const ORBGL=(()=>{
  let gl=null,cv=null,on=false,tried=false,cs=0,big=0,bigT=0,VA=null,FB=null,SP=null,par=null,ani=null,maxA=1,job=null,fence=null,rows=48,fT=0,lost=()=>{};
  const PG=new Map(),TX={},Q=[];
  const f1=x=>{const s=String(+x);return /[.e]/.test(s)?s:s+'.';},v3=a=>'vec3('+a.map(f1).join(',')+')';
  const VERT='#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';
  /* ---------- 잡음과 무늬의 재료 ---------- */
  const LIB=()=>`#version 300 es
precision highp float;precision highp int;precision highp usampler2D;precision highp sampler2D;
uniform usampler2D tP,tG;uniform sampler2D tL,tR;uniform vec2 uW;uniform vec3 S;uniform vec4 P[6];
layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;layout(location=2) out vec4 oE;
const float TAU=6.28318530718;
float gr(uint i,vec3 p){vec2 q=i<4u?p.xy:i<8u?p.xz:p.yz;return ((i&1u)==0u?q.x:-q.x)+((i&2u)==0u?q.y:-q.y);}
float gn(vec3 p){vec3 fl=floor(p);ivec3 I=ivec3(fl);p-=fl;vec3 q=p-1.,w=p*p*p*(p*(p*6.-15.)+10.);uvec4 h=texelFetch(tP,I.xy&255,0);uint z=uint(I.z&255);
  uvec2 a=texelFetch(tG,ivec2(int((h.x+z)&255u),0),0).xy,b=texelFetch(tG,ivec2(int((h.z+z)&255u),0),0).xy,c=texelFetch(tG,ivec2(int((h.y+z)&255u),0),0).xy,d=texelFetch(tG,ivec2(int((h.w+z)&255u),0),0).xy;
  float l1=mix(gr(a.x,p),gr(b.x,vec3(q.x,p.y,p.z)),w.x),l2=mix(gr(c.x,vec3(p.x,q.y,p.z)),gr(d.x,vec3(q.x,q.y,p.z)),w.x),l3=mix(gr(a.y,vec3(p.x,p.y,q.z)),gr(b.y,vec3(q.x,p.y,q.z)),w.x),l4=mix(gr(c.y,vec3(p.x,q.y,q.z)),gr(d.y,q),w.x);
  return mix(mix(l1,l2,w.y),mix(l3,l4,w.y),w.z);}
float fb(vec3 p,int o){float a=0.,w=.5;for(int i=0;i<o;i++){a+=gn(p)*w;p=p*2.03+vec3(1.7,-3.1,5.3);w*=.5;}return a;}
float rdg(vec3 p,int o){float a=0.,w=.5;for(int i=0;i<o;i++){a+=(1.-abs(gn(p))*2.)*w;p=p*2.1+vec3(4.2,1.3,-2.2);w*=.5;}return a;}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float sq(float x){return x*x;}
uint pm(int i){return texelFetch(tG,ivec2(i&255,0),0).z;}
vec2 craters(vec3 p,float f,int s,float dn){p*=f;ivec3 B=ivec3(floor(p-.5));float hh=0.,al=0.;for(int i=0;i<8;i++){ivec3 c=B+ivec3(i&1,(i>>1)&1,i>>2);int q=int(pm(int(pm(int(pm(c.x+s))+(c.y&255)))+(c.z&255)));if(float(q)/255.>dn)continue;
  float r=.13+.30*pow(float(pm(q+17))/255.,2.2);vec3 e=p-vec3(c)-.5-(vec3(float(pm(q+33)),float(pm(q+71)),float(pm(q+97)))/255.-.5)*.3;float d=length(e)/r;if(d>1.9)continue;
  hh+=(d<.92?-.85+.95*d*d*d*d:0.)+.55*exp(-sq((d-1.)/.13))+(d>1.?.25*exp(-(d-1.)*3.):0.);if(pm(q+140)<70u)al+=exp(-d*d*.8)*.5+(d>1.?.25*exp(-(d-1.)*2.):0.);}return vec2(hh,al);}
float cloud(vec3 p,float la,float cv){float a=abs(la),wx=fb(p*1.6+vec3(S.x,0.,3.),3),wy=fb(p*1.6+vec3(-4.,S.y,0.),3),q=fb(vec3(p.x*2.6+wx*1.9+S.z,p.y*4.4+wy*1.9,p.z*2.6+wx*1.3),6)+.35*fb(vec3(p.x*11.+wx*5.,p.y*15.+wy*5.,p.z*11.+S.x),3);
  return clamp((q+cv+.10*exp(-sq((la-6.)/8.))-.16*exp(-sq((a-24.)/9.))+.13*exp(-sq((a-56.)/14.)))*2.6,0.,1.);}
vec3 glowC(float t){return (t<=0.?vec3(0.):t<=.18?mix(vec3(0.),vec3(70.,8.,2.),t/.18):t<=.4?mix(vec3(70.,8.,2.),vec3(205.,52.,10.),(t-.18)/.22):t<=.65?mix(vec3(205.,52.,10.),vec3(255.,132.,38.),(t-.4)/.25):t<=.85?mix(vec3(255.,132.,38.),vec3(255.,206.,120.),(t-.65)/.2):mix(vec3(255.,206.,120.),vec3(255.,244.,214.),min((t-.85)/.15,1.)));}
float sp1(vec4 s,float k,vec2 g){float d=g.x-s.x;d=d>180.?d-360.:d<-180.?d+360.:d;float q=sq(d*cos(g.y*.01745)/s.z)+sq((g.y-s.y)/s.w);return q<6.?k*exp(-q):0.;}
`;
  const SL=(n,L)=>'float '+n+'(vec2 g){return '+L.map(s=>'sp1(vec4('+s.slice(0,4).map(f1).join(',')+'),'+f1(s[4])+',g)').join('+')+';}\n';
  /* ---------- 표면의 종류마다 하나씩 (p = 구면의 점, g = 경도와 위도, 도) ----------
     c = 색, wa = 바다, cl = 구름, h = 높낮이(0~255), em = 스스로 내는 빛 */
  const BODY={
    cmb:G=>'const float CF[8]=float[8]('+G.CMF.map(f1).join(',')+');const float CW[8]=float[8]('+G.CMW.map(f1).join(',')+');\n#define MAIN float v=0.;for(int i=0;i<8;i++){float f=CF[i];if(f>uW.x/9.)break;v+=CW[i]*gn(vec3(p.x*f+P[0].x+float(i)*7.3,p.y*f+float(i)*3.1,p.z*f-P[0].x));}c=255.*texture(tR,vec2((clamp(v/81.,-1.,1.)*.5+.5)*(1023./1024.)+.5/1024.,.5)).rgb;\n',
    giant:()=>'#define MAIN float w=fb(p*1.3+vec3(S.x,0.,0.),3),n=fb(vec3(p.x*2.3+w*1.6+S.y,p.y*2.3+w,p.z*2.3+S.z),4),m=rdg(vec3(p.x*3.1+w+S.z,p.y*3.1,p.z*3.1+S.x),3),v=.94+(clamp(.76+n*.90+(m-.5)*.28,.22,1.16)-.94)*P[1].x;c=P[0].xyz*vec3(.52+.52*v,.18+.86*v*v,.05+.95*v*v*v);\n',
    star:()=>`#define MAIN float v=1.,sp=P[0].w,gr=P[1].x;if(gr>0.)v+=gr*(.055*fb(p*34.+vec3(0.,0.,S.x),2)*2.+.05*fb(p*9.+vec3(S.y,0.,0.),3)*2.);if(sp>0.){float a=abs(g.y),band=exp(-sq((a-(16.+20.*sp))/(9.+22.*sp))),n=fb(p*5.2+vec3(S.z,S.x,0.),2)+.32*fb(p*19.+vec3(0.,0.,S.y),2),t=.53-.24*sp,qn=n*1.35*(.55+.45*band)+.12*band*sp,u=ss(t-.02,t+.02,qn),um=ss(t+.07,t+.13,qn);v*=1.-.24*u-.46*um;v+=.05*band*ss(.2,.45,n)*(1.-u);}c=P[0].xyz*vec3(v,v<1.?v*(.93+.07*v):v,v<1.?v*(.82+.18*v):v);
`,
    earth:G=>SL('DES',G.DES)+SL('MTN',G.MTN)+SL('CITY',G.CITY)+`
#define MAIN float n1=fb(p*22.,3),n2=fb(p*22.+vec3(9.,0.,5.),2);vec2 q=vec2(g.x+n1*2.2,clamp(g.y+n2*1.6,-90.,90.));float L=texture(tL,vec2(q.x/360.+.5,.5-q.y/180.)).r,a=abs(g.y),f=fb(p*7.+vec3(3.,0.,0.),5),ice=g.y>0.?ss(74.,83.,g.y+f*10.):ss(62.,70.,-g.y+f*7.),gl=sp1(vec4(-41.,72.,14.,10.),1.6,g),ld=ss(.44,.56,L),mn=MTN(g);\\
  float dz=clamp(DES(g)*1.1+f*.5,0.,1.),mt=clamp(mn+f*.4,0.,1.),bo=ss(46.,60.,a),tu=ss(62.,72.,a);vec3 l=mix(vec3(28.,66.,26.),vec3(66.,84.,40.),clamp(.45+f*1.4,0.,1.));if(a<13.)l=mix(l,vec3(20.,58.,22.),.7);l=mix(l,vec3(44.,66.,42.),bo);l=mix(l,vec3(112.,106.,86.),tu*.8);l=mix(l,vec3(204.,172.,122.),dz);l=mix(l,vec3(122.,102.,78.),mt*.7);l=mix(l,vec3(240.,244.,250.),clamp(ice+gl+(mt>.85&&a>25.?(mt-.85)*4.:0.),0.,1.));\\
  vec3 w=mix(vec3(5.,18.,48.),vec3(16.,66.,104.),ss(.06,.45,L)*.75);w=mix(w,vec3(226.,236.,246.),g.y>0.?ss(77.,84.,g.y+f*8.):ss(66.,72.,-g.y+f*6.));c=mix(w,l,ld);wa=(1.-ld)*(1.-ice);cl=cloud(p,g.y,-.02);h=128.+ld*(f*26.+mn*fb(p*18.,3)*58.);\\
  if(P[0].w>0.){float ct=clamp(CITY(g),0.,1.2)*ld,v=clamp((fb(p*70.,2)+ct*.34-.33)*4.2,0.,1.)*min(1.,ct*1.8);em=vec3(255.,196.,112.)*v;}
`,
    /* P0 = 바다 비율, 구름, 얼음 위도, 한쪽 면 · P1 = 식물 색(w: 있음) · P2 = 바다 색 · P3 = 도시 불빛(w: 있음) */
    terra:()=>`#define MAIN float lv=P[0].x,w=fb(p*1.2+vec3(S.x,S.y,0.),3),e=fb(vec3(p.x*1.35+w*.9+S.z,p.y*1.35+w*.6,p.z*1.35+S.x),7)*1.15+.5,ld=ss(lv-.008,lv+.012,e),a=P[0].w>0.?acos(clamp(p.x,-1.,1.))*57.3:abs(g.y),f=fb(p*8.+vec3(S.y,0.,0.),4),hh=(e-lv)/(1.-lv+.05);\\
  vec3 l=mix(vec3(168.,138.,98.),vec3(122.,104.,84.),clamp(.4+f*1.6,0.,1.));if(P[1].w>0.)l=mix(l,P[1].xyz,clamp(.75-1.1*exp(-sq((a-25.)/10.))+f*1.1,0.,1.)*.9);l=mix(l,vec3(128.,112.,94.),ss(.35,.75,hh));l=mix(l,vec3(236.,240.,246.),ss(.72,.95,hh+f*.2));\\
  vec3 w2=mix(P[2].xyz,P[2].xyz+vec3(14.,52.,52.),ss(lv-.07,lv,e)*.8);c=mix(w2,l,ld);float ic=ss(P[0].z-5.,P[0].z+4.,a+f*14.);c=mix(c,vec3(228.,236.,246.),ic);wa=(1.-ld)*(1.-ic);h=128.+ld*(1.-ic*.7)*(hh*70.+f*26.);\\
  cl=cloud(p,P[0].w>0.?90.-a:g.y,P[0].y);if(P[0].w>0.)cl=clamp(cl*.7+ss(48.,18.,a+f*22.)*.95,0.,1.)*(1.-.8*ss(75.,110.,a));\\
  if(P[3].w>0.)em=P[3].xyz*clamp((fb(p*52.,2)+.30*ss(.10,0.,abs(hh-.10))-.24)*3.6,0.,1.)*ld*(1.-ic);
`,
    /* P0 = 밝은 색(w: 분화구 비율), P1 = 어두운 색(w: 달) */
    rock:G=>SL('MARE',G.MARE)+`
#define MAIN float f=fb(p*2.1+vec3(S.xy,0.),5),k=fb(p*13.+vec3(0.,S.z,0.),3),hh=f*.5+k*.35,al=0.;int s=int(P[2].x);vec2 r=craters(p,4.2,s,P[0].w);hh+=r.x*.54;al+=r.y*.9;r=craters(p,9.5,s,P[0].w);hh+=r.x*.3;al+=r.y*.5;r=craters(p,21.,s,P[0].w);hh+=r.x*.156;al+=r.y*.26;r=craters(p,43.,s,P[0].w);hh+=r.x*.072;al+=r.y*.12;if(uW.x>1500.){r=craters(p,90.,s,P[0].w);hh+=r.x*.034;al+=r.y*.05;}\\
  float m=P[1].w>0.?clamp(MARE(g)*1.5+f*.7-.12,0.,1.):clamp(.42+f*1.5,0.,1.);c=mix(P[0].xyz,P[1].xyz,m)*(1.+k*.35+al*.45);h=128.+hh*70.*(1.-m*.4);
`,
    /* P0.w = 진짜 화성 */
    mars:G=>SL('MAR',G.MARS)+`
#define MAIN float f=fb(p*3.+vec3(S.x,0.,0.),5),k=fb(p*15.+vec3(0.,0.,S.z),3),mr=MAR(g);int s=int(P[2].x);float r0=craters(p,8.,s,.4).x,m2=craters(p,19.,s,.5).x,m=clamp((P[0].w>0.?mr:f*1.6)+f*.7+k*.25,0.,1.);c=mix(vec3(204.,142.,98.),vec3(112.,80.,64.),m);c=mix(c,vec3(226.,176.,134.),clamp(-mr*.6-f*.6,0.,.7));\\
  float v=1.+k*.22,ic=max(ss(80.,84.,g.y+f*7.),ss(82.,86.,-g.y+f*6.)),q=f*.7+k*.18+r0*.20+m2*.09;if(P[0].w>0.){float vm=exp(-sq((g.y+9.+.10*(g.x+70.)+f*9.+k*4.)/1.7))*ss(-98.,-84.,g.x)*ss(-34.,-50.,g.x)*(.7+k*.8);q-=vm;c=mix(c,vec3(104.,62.,46.),clamp(vm*.5,0.,1.));\\
    for(int i=0;i<4;i++){vec2 e=i==0?vec2(-134.,19.):i==1?vec2(-120.,-8.):i==2?vec2(-113.,1.):vec2(-104.,12.);float d=length(vec2((g.x-e.x)*cos(g.y*.01745),g.y-e.y));q+=2.2*exp(-sq(d/4.5))-1.6*exp(-sq(d/.9));}}\\
  c=mix(c*v,vec3(238.,236.,232.),ic);cl=clamp((fb(vec3(p.x*3.4+S.y,p.y*6.,p.z*3.4),5)-.30)*2.,0.,.5);h=128.+q*44.;
`,
    ice:()=>`#define MAIN float f=fb(p*2.2+vec3(S.x,0.,0.),5),w=fb(p*3.+vec3(0.,S.y,0.),3),l1=1.-min(1.,abs(gn(vec3(p.x*3.1+w+S.z,p.y*3.1+w,p.z*3.1))*22.)),l2=1.-min(1.,abs(gn(vec3(p.x*6.3+w*2.,p.y*6.3,p.z*6.3+S.x))*16.)),rd=P[0].x,t=clamp(.35+f*1.6,0.,1.)*rd;vec2 r=craters(p,11.,int(P[2].x),.25);\\
  c=mix(vec3(222.,230.,238.),vec3(176.,140.,112.),t);c=mix(c,vec3(150.,104.,80.),max(l1*.55,l2*.35)*rd*1.4)+r.y*16.;wa=40./255.;h=128.+(f*.5+r.x*.25-l1*.16-l2*.08)*60.;
`,
    venus:()=>`#define MAIN float a=g.y*.01745,L=g.x*.01745+1.5*abs(a)+P[2].x,k=cos(a),X=k*cos(L),Z=k*sin(L),w=fb(vec3(X*1.5+S.x,p.y*2.5,Z*1.5),3),n=fb(vec3(X*2.2+w*1.4,p.y*7.+w,Z*2.2+S.z),6);c=mix(P[0].xyz,P[1].xyz,clamp(.5+n*.9,0.,1.));
`,
    desert:()=>`#define MAIN float f=fb(p*2.4+vec3(S.x,0.,0.),6),k=rdg(vec3(p.x*11.+f*4.,p.y*19.,p.z*11.+S.z),2);vec2 r=craters(p,9.,int(P[2].x),.22);c=mix(vec3(206.,164.,112.),vec3(132.,92.,64.),clamp(.45+f*1.5,0.,1.))*(.9+k*.18);cl=clamp((fb(vec3(p.x*3.+S.y,p.y*5.,p.z*3.),5)-.22)*2.,0.,.55);h=128.+(f+r.x*.3+(k-.5)*.2)*60.;
`,
    lava:()=>`#define MAIN float hot=P[0].x,w=fb(p*1.7+vec3(S.x,0.,0.),3),f=fb(vec3(p.x*4.+w,p.y*4.,p.z*4.+S.z),5),cr=pow(max(rdg(vec3(p.x*3.4+w*1.5,p.y*3.4+w,p.z*3.4+S.y),4),0.),7.)*2.2,a=P[0].w>0.?ss(80.,25.,acos(clamp(p.x,-1.,1.))*57.3+f*30.):.35,m=clamp(cr*(.35+hot)+a*(.55+hot*.6)*(.7+f),0.,1.);\\
  c=mix(vec3(58.,48.,44.),vec3(30.,24.,24.),clamp(.5+f*1.4,0.,1.));h=128.+(f*.8-m*.6)*60.;em=glowC(clamp(m*(.42+.5*hot),0.,1.));
`,
    /* 가스 행성. P0 = 띠의 세기, 바람, 뜨거운 정도, 한쪽 면 · P1 = 소용돌이 자리와 크기 · P2 = 씨앗, 해왕성 · P3 = 소용돌이 색(w: 있음) */
    gas:()=>`vec3 belt(float l){return 255.*texture(tR,vec2((clamp(l,-90.,90.)/180.+.5)*(1023./1024.)+.5/1024.,.5)).rgb;}
#define MAIN float la=g.y,jet=sin(la*.21+P[2].x)*.6,w=fb(vec3(p.x*2.+S.x,p.y*5.,p.z*2.+jet),3),w2=fb(vec3(p.x*5.5+w*2.4+S.z,p.y*16.+w*2.,p.z*5.5+jet*2.),5),w3=fb(vec3(p.x*14.+w2*3.,p.y*42.+w2*3.,p.z*14.+S.x),3),l=la+(w*7.+w2*6.5+w3*2.2)*P[0].y*(1.-.5*ss(50.,80.,abs(la))),v=1.+(w2*.20+w3*.16)*P[0].x;c=belt(l);\\
  if(P[3].w>0.){float d=g.x-P[1].x;d=d>180.?d-360.:d<-180.?d+360.:d;float u=d*cos(la*.01745)/P[1].z,q=(la-P[1].y)/P[1].w,r=length(vec2(u,q));if(r<2.2){vec3 k=P[3].xyz*mix(vec3(1.),vec3(.86,.8,.8),.5+.5*sin(r*9.+atan(q,u)+w2*3.));c=mix(c,min(vec3(255.),c*1.1),.8*exp(-sq((r-1.25)/.22)));c=mix(c,k,ss(1.12,.86,r));}}\\
  if(P[2].y>0.)c=mix(c,vec3(236.,244.,250.),ss(.30,.5,fb(vec3(p.x*3.+S.x,p.y*17.,p.z*3.),4))*.5);c*=v;\\
  if(P[0].z>0.){float m=P[0].w>0.?clamp(cos(la*.01745)*cos((g.x-28.)*.01745),0.,1.):.5;em=glowC(clamp(pow(P[0].z,.9)*(.15+.80*pow(m,1.6))*(1.+w2*.6),0.,1.));}
`};
  /* 기울기는 높낮이의 미분을 그래픽 칩이 바로 구해 담음 (8비트 높낮이의 차이로 구하면 계단이 보임) */
  const TAIL=`void main(){float la_=90.-gl_FragCoord.y/uW.y*180.,lo_=gl_FragCoord.x/uW.x*360.,a_=la_*TAU/360.,b_=lo_*TAU/360.;vec3 p=vec3(cos(a_)*cos(b_),sin(a_),cos(a_)*sin(b_)),c=vec3(0.),em=vec3(0.);vec2 g=vec2(lo_>180.?lo_-360.:lo_,la_);float wa=0.,cl=0.,h=128.;
{MAIN}
float su=dFdx(h)*uW.x/9000.,sv=2.*dFdy(h)*uW.y/9000.;oA=vec4(c/255.,wa);oB=vec4(cl,su/(1.+abs(su))*.5+.5,sv/(1.+abs(sv))*.5+.5,1.);oE=vec4(em/255.,1.);}`;
  const GK=k=>BODY[k]?k:'gas';
  /* ---------- 공 ---------- */
  const SPH=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D tA,tB,tE;uniform vec4 uN,uL,uK,uM,uC;uniform vec3 uX;out vec4 o;const float TAU=6.28318530718,PAD=1.07;
/* uN = 그림의 크기, 자전, 구름의 돎, 기울기 세기 · uL = 빛의 방향(w: 있음) · uK = 가장자리 어두워짐, 열, 사라짐, 밝기 · uM = 구름 있음, 스스로 내는 빛(1 있음, 2 도시), 도시 불빛, 빛의 세기 · uC = 대기의 색(w: 세기) */
float h1(int i,int s){int n=(i+s*374761393)*668265263;n=(n^(n>>13))*1274126177;return float(uint(n^(n>>16)))/4294967296.;}
void main(){vec2 p=(gl_FragCoord.xy/uN.x*2.-1.)*PAD;float r=length(p),z=sqrt(max(1.-r*r,1e-5)),px=PAD*2./uN.x,dim=uK.w,A=uC.w;vec2 pc=r<.9999?p:p/r*.9999;vec2 uv=vec2(atan(pc.x,z)/TAU+uN.y,.5-asin(pc.y)/(TAU*.5));
  vec4 D=texture(tA,uv);vec4 G=texture(tB,uv);vec3 E=texture(tE,uv).rgb;float cm=uM.x>0.?texture(tB,uv+vec2(uN.z,0.)).x:0.;vec3 L=uL.xyz;
  float lit=clamp((p.x*L.x+p.y*L.y)/max(r,1e-3)+.16,0.,1.1),hal=exp(-max(r-1.,0.)/.017)*clamp((PAD-r)/.02,0.,1.)*(uL.w>0.?lit*.75:.45)*A*dim;vec4 rim=A>0.&&hal>.004?vec4(uC.rgb,1.)*min(hal,1.):vec4(0.);
  float al=clamp((1.-r)/px+.5,0.,1.);if(al<=0.){o=rim;return;}
  vec3 c=D.rgb;float dis=1.;if(uK.z>0.){float q=h1(int(gl_FragCoord.x)+int(gl_FragCoord.y)*int(uN.x),7)*.999;if(q<uK.z)dis=max(0.,1.-(uK.z-q)*8.);}
  if(uL.w<=0.){if(uK.x<0.)c*=1.-uK.x*(1.-z);else{float f=uK.x*(1.-z);c*=vec3(1.-f*.80,1.-f*1.02,1.-f*1.26);if(uK.y>0.){c.r+=(1.-c.r)*uK.y*.3;c.g*=1.-uK.y*.3;c.b*=1.-uK.y*.6;}}c*=dim;}
  else{float df=p.x*L.x+p.y*L.y+z*L.z,lt=df,k=sqrt(max(1.-pc.y*pc.y,1e-4)),sl=pc.x/k,cl=z/k,s=clamp(k*6.-.4,0.,1.);vec2 g=G.yz*2.-1.;g/=max(1.-abs(g),.02);
    lt-=uN.w*(g.x*s*(cl*L.x-sl*L.z)/k-g.y*s*(-pc.y*sl*L.x+k*L.y-pc.y*cl*L.z));
    if(uM.x>0.){float sh=texture(tB,uv+vec2(uN.z-L.x/170.,L.y/110.)).x;c*=1.-(df>0.?sh*.38*(1.-cm):0.);c=mix(c,vec3(.965,.973,.988),cm);lt=mix(lt,df,cm);}
    bool at=A>0.;float li=at?(lt+.03>.12?lt+.03:lt+.03>-.12?(lt+.15)*(lt+.15)/.48:0.):max(lt,0.),q=li>0.?pow(li,.62):0.,tw=at?clamp(li/.32,0.,1.):1.;c*=vec3(q*1.03+.012,(q*1.03+.012)*(.80+.20*tw),(q*1.03+.014)*(.60+.40*tw));
    vec3 hv=normalize(L+vec3(0.,0.,1.));float hh=max(dot(vec3(p,z),hv),0.);if(df>0.&&D.a>.004){float h16=pow(hh,16.),h128=pow(hh,128.);c+=vec3(1.,.96,.86)*(D.a*(1.-cm)*(150.*h128+34.*h16)*min(1.,df*3.)/255.);}
    float la=clamp(df+.22,0.,1.),e=1.-z;if(at)c+=uC.rgb*A*(e*e*(.25+.75*e)*la*.95+.045*la);
    if(uM.y>0.){float nf=uM.w;if(uM.y>1.5)nf=clamp(1.-(df+.06)*7.,0.,1.)*(1.-cm*.75)*uM.z;c+=E*nf;}c*=dim;}
  c=clamp(c,0.,1.);float a=al*dis;o=vec4(c*a,a)+rim*(1.-al);}`;
  const cmp=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x;};
  function prog(fs){const p=gl.createProgram(),a=cmp(gl.VERTEX_SHADER,VERT),b=cmp(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);return{p,b,ok:0,U:null};}
  /* 셰이더는 뒤에서 번역되게 두고, 끝났을 때만 씀. 0 = 아직, 1 = 됨, -1 = 못 씀 */
  function ready(g,force){if(g.ok)return g.ok;if(par&&!force&&!gl.getProgramParameter(g.p,par.COMPLETION_STATUS_KHR))return 0;if(!gl.getProgramParameter(g.p,gl.LINK_STATUS)){if(!gl.isContextLost())console.warn('orb.js:',gl.getShaderInfoLog(g.b)||gl.getProgramInfoLog(g.p));return g.ok=-1;}
    g.U=n=>g[n]===undefined?(g[n]=gl.getUniformLocation(g.p,n)):g[n];return g.ok=1;}
  const tex=(f,w,h,ty,fm,d,lin,rp)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,f,w,h,0,fm,ty,d);const q=gl.TEXTURE_2D;gl.texParameteri(q,gl.TEXTURE_MIN_FILTER,lin?gl.LINEAR:gl.NEAREST);gl.texParameteri(q,gl.TEXTURE_MAG_FILTER,lin?gl.LINEAR:gl.NEAREST);gl.texParameteri(q,gl.TEXTURE_WRAP_S,rp?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(q,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;};
  function init(){if(tried)return on;tried=true;const G=GX.gpu;if(!G)return false;cv=document.createElement('canvas');cv.width=cv.height=cs=64;
    try{gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!(window.ORB_SOFT)});}catch(e){}if(!gl)return false;
    if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048||gl.getParameter(gl.MAX_DRAW_BUFFERS)<3)return false;
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();on=false;lost();});par=gl.getExtension('KHR_parallel_shader_compile');ani=gl.getExtension('EXT_texture_filter_anisotropic');if(ani)maxA=Math.min(8,gl.getParameter(ani.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
    VA=gl.createVertexArray();gl.bindVertexArray(VA);gl.disable(gl.DITHER);const p=i=>G.PM[i&255],P2=new Uint8Array(256*256*4),G2=new Uint8Array(256*4);
    for(let y=0,o=0;y<256;y++)for(let x=0;x<256;x++,o+=4){const a=p(x)+y,b=p(x+1)+y;P2[o]=p(a);P2[o+1]=p(a+1);P2[o+2]=p(b);P2[o+3]=p(b+1);}for(let i=0;i<256;i++){G2[i*4]=p(p(i))%12;G2[i*4+1]=p(p(i+1))%12;G2[i*4+2]=p(i);}
    TX.P=tex(gl.RGBA8UI,256,256,gl.UNSIGNED_BYTE,gl.RGBA_INTEGER,P2);TX.G=tex(gl.RGBA8UI,256,1,gl.UNSIGNED_BYTE,gl.RGBA_INTEGER,G2);TX.Z=tex(gl.RGBA8,1,1,gl.UNSIGNED_BYTE,gl.RGBA,new Uint8Array(4),true);
    FB=gl.createFramebuffer();SP=prog(SPH);on=true;return true;}
  const pgOf=k=>{let g=PG.get(k);if(!g)PG.set(k,g=prog(LIB()+BODY[k](GX.gpu)+TAIL.replace('{MAIN}','MAIN')));return g;};
  /* 표면 하나에 필요한 값 */
  function uni(o){const k=GK(o.k),q=GX.gpu.par(o),P=[...Array(6)].map(()=>[0,0,0,0]),b=o.sub?1:0;
    if(k==='star'||k==='giant'){P[0]=[...o.col,o.spot||0];P[1][0]=k==='giant'?(o.cv==null?1:o.cv):o.gran==null?1:o.gran;}
    else if(k==='cmb')P[0][0]=o.seed|0;else if(k==='earth')P[0][3]=o.city?1:0;
    else if(k==='terra'){P[0]=[o.sea==null?.55:o.sea,o.cv||0,o.ice==null?72:o.ice,b];if(o.veg)P[1]=[...o.veg,1];P[2]=[...(o.sc||[5,20,50]),0];if(o.city)P[3]=[...o.city,1];}
    else if(k==='rock'){P[0]=[...(o.c0||[118,108,98]),o.cr==null?.62:o.cr];P[1]=[...(o.c1||[74,66,60]),o.moon?1:0];P[2][0]=o.seed|0;}
    else if(k==='mars'){P[0][3]=o.real?1:0;P[2][0]=o.seed|0;}else if(k==='ice'){P[0][0]=o.red==null?.5:o.red;P[2][0]=o.seed|0;}
    else if(k==='venus'){P[0]=[...(o.c0||[196,164,112]),0];P[1]=[...(o.c1||[242,228,196]),0];P[2][0]=o.seed||0;}else if(k==='desert')P[2][0]=o.seed|0;
    else if(k==='lava')P[0]=[Math.min(1,Math.max(0,o.hot==null?.5:o.hot)),0,0,b];
    else{P[0]=[q.am,q.sw,q.hot,b];if(q.spot){P[1]=q.spot.slice(0,4);P[3]=[...q.spot[4],1];}P[2]=[o.seed|0,o.k==='neptune'?1:0,0,0];}
    return{k,S:q.S,P,ramp:q.ramp,e:k==='lava'||!!o.city||q.hot>0,c:['earth','terra','mars','desert'].includes(k),m:!['cmb','star','giant','venus','gas'].includes(k)};}
  const free=t=>{if(!t||!gl)return;for(const q of [t.A,t.B,t.E])if(q)gl.deleteTexture(q);t.A=t.B=t.E=null;};
  function target(u,w,h){const mk=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(w))+1,gl.RGBA8,w,h);const q=gl.TEXTURE_2D;gl.texParameteri(q,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(q,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(q,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(q,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(ani&&maxA>1)gl.texParameterf(q,ani.TEXTURE_MAX_ANISOTROPY_EXT,maxA);return t;};
    return{gl:1,w,h,A:mk(),B:u.c||u.m?mk():null,E:u.e?mk():null,c:u.c,m:u.m,e:u.e,city:u.city};}
  const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);};
  /* 가로줄 y0부터 y1까지 계산 */
  function strip(J,y0,y1){const g=J.g,u=J.u,t=J.t;gl.bindVertexArray(VA);gl.bindFramebuffer(gl.FRAMEBUFFER,FB);const at=[];[t.A,t.B,t.E].forEach((q,i)=>{gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,q,0);at.push(q?gl.COLOR_ATTACHMENT0+i:gl.NONE);});gl.drawBuffers(at);
    gl.viewport(0,0,t.w,t.h);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,y0,t.w,y1-y0);gl.disable(gl.BLEND);gl.useProgram(g.p);if(u.k==='earth'&&!TX.L)TX.L=tex(gl.R8,512,256,gl.UNSIGNED_BYTE,gl.RED,Uint8Array.from(GX.gpu.land(),x=>x*255),true,true);if(u.ramp&&!J.R)J.R=tex(gl.RGBA8,1024,1,gl.UNSIGNED_BYTE,gl.RGBA,u.ramp,true);bind(0,TX.P);bind(1,TX.G);bind(2,TX.L||TX.Z);bind(3,J.R||TX.Z);
    ['tP','tG','tL','tR'].forEach((n,i)=>gl.uniform1i(g.U(n),i));gl.uniform2f(g.U('uW'),t.w,t.h);gl.uniform3f(g.U('S'),...u.S);gl.uniform4fv(g.U('P'),new Float32Array(u.P.flat()));gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
    [0,1,2].forEach(i=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,null,0));gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  const mips=t=>{for(const q of [t.A,t.B,t.E])if(q){bind(0,q);gl.generateMipmap(gl.TEXTURE_2D);}};
  return{init,get on(){return on;},set lost(f){lost=f;},
    /* 셰이더를 미리 번역해 둠. 모두 끝났으면 true */
    warm(L){if(!init())return true;let a=!!ready(SP);for(const k of new Set(L.map(GK)))a=!!ready(pgOf(k))&&a;return a;},
    /* 작은 지도 한 장을 바로. 셰이더가 아직이면 null */
    quick(o){if(!on||ready(SP)<1)return null;const u=uni(o);u.city=!!o.city;const g=pgOf(u.k);if(ready(g)<1)return null;const J={g,u,t:target(u,512,256)};strip(J,0,256);if(J.R)gl.deleteTexture(J.R);mips(J.t);return J.t;},
    /* 큰 지도 부탁: tick이 조금씩 계산하고 끝나면 cb. p가 클수록 먼저 */
    ask(key,o,w,p,cb){const q=Q.find(x=>x.key===key)||(job&&job.key===key?job:null);if(q){q.p=p;q.seen=performance.now();if(w>q.w&&q!==job)q.w=w;return;}Q.push({key,o,w,p,cb,seen:performance.now()});},
    get busy(){return on&&(!!job||Q.length>0);},
    tick(){if(!on||(!job&&!Q.length))return;const now=performance.now();if(fence){const s=gl.clientWaitSync(fence,0,0);if(s===gl.TIMEOUT_EXPIRED)return;gl.deleteSync(fence);fence=null;const d=now-fT;rows=d<24?Math.min(256,rows*1.5):d>60?Math.max(8,rows*.6):rows;}
      if(!job){for(let i=Q.length-1;i>=0;i--)if(now-Q[i].seen>3e3)Q.splice(i,1);if(!Q.length)return;let b=0;for(let i=1;i<Q.length;i++)if(Q[i].p>Q[b].p)b=i;job=Q.splice(b,1)[0];job.u=uni(job.o);job.u.city=!!job.o.city;job.g=pgOf(job.u.k);job.y=0;}
      if(!job.t){const k=ready(job.g);if(k<0){job=null;return;}if(!k)return;job.t=target(job.u,job.w,job.w>>1);}
      const n=Math.min(job.t.h,job.y+Math.max(2,Math.round(rows*(2048/job.w)/2)*2));strip(job,job.y,n);job.y=n;if(n>=job.t.h){mips(job.t);const J=job;job=null;if(J.R)gl.deleteTexture(J.R);J.cb(J.t);}fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();fT=now;},
    free,
    /* 공 하나를 n×n으로 그려 돌려줌: 그림은 왼쪽 아래 구석에 있음 */
    draw(T,n,o){if(!on||!T.A||ready(SP)<1)return null;const now=performance.now();if(n+2>cs||(cs>256&&now-bigT>2500&&big<cs*.6)){cs=Math.max(64,Math.ceil((Math.max(n,now-bigT>2500?big:0)+2)/64)*64);cv.width=cv.height=cs;big=n;bigT=now;}if(n>big*.9){big=Math.max(big,n);bigT=now;}
      const g=SP,L=o.light,A=o.atm,l=L?Math.hypot(L[0],L[1],L[2])||1:1,fr=x=>((x||0)%1+1)%1;gl.bindVertexArray(VA);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,n+2,n+2);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.viewport(0,0,n,n);gl.scissor(0,0,n,n);gl.disable(gl.BLEND);gl.useProgram(g.p);bind(0,T.A);bind(1,T.B||TX.Z);bind(2,T.E||TX.Z);
      gl.uniform1i(g.U('tA'),0);gl.uniform1i(g.U('tB'),1);gl.uniform1i(g.U('tE'),2);gl.uniform4f(g.U('uN'),n,fr(o.rot),fr(o.crot),T.m&&n>=48?(o.relief==null?1:o.relief)*(T.w<1000?.5:1):0);if(L)gl.uniform4f(g.U('uL'),L[0]/l,L[1]/l,L[2]/l,1);else gl.uniform4f(g.U('uL'),0,0,1,0);
      gl.uniform4f(g.U('uK'),o.limb==null?.5:o.limb,o.heat||0,o.dissolve||0,o.dim==null?1:o.dim);gl.uniform4f(g.U('uM'),T.c&&o.cloud!==false?1:0,T.E?(T.city?2:1):0,o.nightK||1,o.glow==null?1:o.glow);if(A)gl.uniform4f(g.U('uC'),A[0]/255,A[1]/255,A[2]/255,o.atmK==null?1:o.atmK);else gl.uniform4f(g.U('uC'),0,0,0,0);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);return cv;},
    read(T){const t={w:T.w,h:T.h};gl.bindFramebuffer(gl.FRAMEBUFFER,FB);for(const k of ['A','B','E'])if(T[k]){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,T[k],0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);t[k]=new Uint8Array(T.w*T.h*4);gl.readPixels(0,0,T.w,T.h,gl.RGBA,gl.UNSIGNED_BYTE,t[k]);}gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return t;}};
})();
