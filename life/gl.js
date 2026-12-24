/* 행성 그림(WebGL2, 두 언어가 함께 씀)
 시뮬레이션의 칸별 값(기온, 건조도, 숲과 플랑크톤의 양과 색)을 작은 그림 넉 장으로 올리면, 그래픽 칩이 세 단계로 행성을 그린다.
 ① 잡음 그림: 산맥, 해안선, 구름 무늬의 재료(처음 한 번)
 ② 겉면 그림: 지형, 바다 깊이, 눈과 얼음, 흙과 바위, 숲을 합친 세계 지도(시뮬레이션이 바뀔 때)
 ③ 화면: 둥근 행성 또는 펼친 지도에 햇빛, 바다의 반짝임, 흐르는 구름과 그림자, 대기의 산란을 얹는다(매 프레임)
 WebGL2를 못 쓰는 기기에서는 make()가 null을 돌려주고, ui.js가 예전 방식(2D 캔버스)으로 그린다. */
'use strict';
(function(){
const clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;
`;
const VS=HEAD+`in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
/* ① 잡음. 공 위의 3차원 점에서 계산하므로 날짜 변경선에 이음매가 없고 극지방이 뭉치지 않는다 */
const FS_NOISE=HEAD+`in vec2 v;out vec4 o;
float h3(vec3 p){uvec3 q=uvec3(ivec3(p)+ivec3(4096));uint n=q.x*374761393u+q.y*668265263u+q.z*2147483647u;n=(n^(n>>13u))*1274126177u;n^=n>>16u;return float(n&0xffffffu)/16777215.;}
float vn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 M=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float fbm(vec3 p,int n){float a=.5,s=0.,t=0.;for(int i=0;i<n;i++){s+=a*vn(p);t+=a;a*=.52;p=M*p*2.03+7.7;}return s/t;}
float rid(vec3 p,int n){float a=.5,s=0.,t=0.,w=1.;for(int i=0;i<n;i++){float r=1.-abs(vn(p)*2.-1.);r*=r;s+=a*r*w;t+=a;w=clamp(r*1.6,0.,1.);a*=.55;p=M*p*2.07+3.1;}return s/t;}
void main(){float la=(.5-v.y)*3.14159265,lo=v.x*6.2831853;vec3 d=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));
 vec3 q=d*2.1*vec3(1.,1.35,1.);vec3 w=vec3(fbm(q+11.,4),fbm(q+27.,4),fbm(q+43.,4))-.5;float cl=fbm(d*vec3(2.3,3.1,2.3)+w*2.9+5.,8);
 o=vec4(smoothstep(.2,.8,fbm(d*7.+3.,7)),rid(d*5.+9.,6),smoothstep(.22,.78,cl),smoothstep(.2,.8,fbm(d*2.4+w*.8+31.,4)));}`;
/* 가로세로로 끝없이 이어 붙는 잔무늬 한 장. 세 방향에서 비춰 섞으면(tri) 공의 어디에서나 고르게 보인다 */
const FS_TILE=HEAD+`in vec2 v;out vec4 o;
float h2(vec2 p,float s){uvec2 q=uvec2(ivec2(p)+ivec2(64));uint n=q.x*374761393u+q.y*668265263u+uint(s)*974634257u;n=(n^(n>>13u))*1274126177u;n^=n>>16u;return float(n&0xffffffu)/16777215.;}
float vt(vec2 x,float P,float s){vec2 i=floor(x),f=x-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,P),b=mod(i+1.,P);return mix(mix(h2(a,s),h2(vec2(b.x,a.y),s),f.x),mix(h2(vec2(a.x,b.y),s),h2(b,s),f.x),f.y);}
float ft(vec2 u,float P,float s,int n){float a=.5,r=0.,t=0.;for(int i=0;i<n;i++){r+=a*vt(u*P,P,s+float(i));t+=a;a*=.55;P*=2.;}return r/t;}
float rt(vec2 u,float P,float s,int n){float a=.5,r=0.,t=0.,w=1.;for(int i=0;i<n;i++){float q=1.-abs(vt(u*P,P,s+float(i))*2.-1.);q*=q;r+=a*q*w;t+=a;w=clamp(q*1.7,0.,1.);a*=.55;P*=2.;}return r/t;}
void main(){vec2 w=vec2(ft(v,4.,50.,4),ft(v,4.,60.,4))-.5;o=vec4(smoothstep(.2,.8,ft(v,6.,1.,6)),rt(v,5.,11.,5),smoothstep(.18,.82,ft(v+w*.22,4.,21.,7)),smoothstep(.2,.8,ft(v,22.,31.,4)));}`;
/* 부드러운 확대(3차 B-스플라인). 64×32칸 값을 마름모 얼룩 없이 늘린다 */
const CUB=`vec4 cub(sampler2D t,vec2 uv,vec2 sz){uv=uv*sz-.5;vec2 i=floor(uv),f=uv-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3,h0=(w1/g0-.5+i)/sz,h1=(w3/g1+1.5+i)/sz;
 return (texture(t,vec2(h0.x,h0.y))*g0.x+texture(t,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(t,vec2(h0.x,h1.y))*g0.x+texture(t,vec2(h1.x,h1.y))*g1.x)*g1.y;}
`;
/* ②-1 지형. 해안선이 바뀔 때만 굽는다: 높이(16비트)와 기울기, 그리고 겉면에 쓸 무늬 */
const FS_GEO=HEAD+`in vec2 v;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
uniform sampler2D geo,nz,tl;uniform vec2 sz,gsz;uniform float seed;
${CUB}
vec3 dir(vec2 u){float la=(.5-u.y)*3.14159265,lo=u.x*6.2831853+seed*6.;return vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));}
vec4 tri(vec3 d,float k){vec3 w=d*d;w*=w;w/=w.x+w.y+w.z;d*=k;return texture(tl,d.yz+.13)*w.x+texture(tl,d.xz+.47)*w.y+texture(tl,d.xy+.71)*w.z;}
vec4 N(vec2 u){return texture(nz,vec2(u.x+seed,u.y));}
/* 극지방에서는 지도의 한 줄이 한 점에 모이므로, 경도 방향으로 고르게 섞어 부챗살 무늬를 없앤다 */
float gh(vec2 u){float h=cub(geo,u,gsz).r,cl=sin(clamp(u.y,.002,.998)*3.14159265),k=smoothstep(.42,.12,cl);if(k>0.){float s=0.;for(int i=-7;i<=7;i++)s+=cub(geo,vec2(u.x+float(i)*.0021/max(cl,.03),u.y),gsz).r;h=mix(h,s/15.,k);}return h;}
float hgt(vec2 u){float h=gh(u);vec4 n=N(u),a=tri(dir(u),1.7);h+=(n.r-.5)*.42+(a.r-.5)*.26+(a.a-.5)*.05;float m=smoothstep(.12,2.4,h);h+=m*((n.g-.32)*1.35+(a.g-.42)*.95+(a.a-.5)*.12);if(h<0.)h+=smoothstep(0.,-2.5,h)*((n.g-.4)*.7+(a.g-.42)*.5);return h;}
void main(){vec2 u=v,e=1./sz;float h=hgt(u),hx=hgt(u+vec2(e.x,0.))-hgt(u-vec2(e.x,0.)),hy=hgt(u+vec2(0.,e.y))-hgt(u-vec2(0.,e.y)),cl=max(.14,sin(v.y*3.14159265));
 vec4 n=N(u),f=tri(dir(u),3.8);float q=clamp(h/16.+.5,0.,1.)*255.;vec2 sl=vec2(-hx/cl,hy);
 o0=vec4(floor(q)/255.,fract(q),clamp(sl*.5/(1.+length(sl)*.5)+.5,0.,1.));o1=vec4(n.r,n.a,f.r,f.a);}`;
/* ②-2 겉면. 시뮬레이션의 칸별 값으로 바다, 얼음, 흙, 숲의 색을 정한다 */
const FS_SURF=HEAD+`in vec2 v;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
uniform sampler2D g0,g1,d0,d1,d2;uniform vec2 csz;uniform float ox,evap,gre,relief,arid;
${CUB}
void main(){vec2 u=v;ivec2 px=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(g0,px,0),n=texelFetch(g1,px,0);float h=((floor(a.r*255.+.5)+a.g)/255.-.5)*16.;vec2 sl=a.zw*2.-1.;sl/=max(.02,1.-length(sl));sl*=relief;
 vec4 c=cub(d0,u,csz),lv=cub(d1,u,csz),ov=cub(d2,u,csz);
 float wat=evap>.5?0.:step(h,0.),Ts=c.r*100.,dry=clamp(c.g,0.,1.),T=Ts-6.5*max(h,0.)*(1.-wat)+(n.r-.5)*6.+(n.g-.5)*9.+(n.a-.5)*2.;
 vec3 nn=normalize(vec3(sl*(wat>.5?.10:1.),1.)),col;float spec=0.,veg=0.;
 if(wat>.5){float d=-h;
  col=mix(vec3(.17,.47,.50),vec3(.055,.225,.36),smoothstep(0.,.42,d));col=mix(col,vec3(.024,.098,.225),smoothstep(.3,3.2,d));
  col=mix(col,mix(vec3(.17,.40,.30),vec3(.052,.200,.155),smoothstep(0.,2.2,d)),gre);
  if(ov.r>.004){float k=clamp(ov.r*.55,0.,.62)*(.35+1.3*n.b)*(1.-.45*smoothstep(1.,4.,d));vec3 pc=ov.gba/ov.r;col=mix(col,pc*vec3(.60,.72,.66)+vec3(0.,.03,.02),clamp(k,0.,.66));}
  col*=.95+.10*n.a;spec=1.;
  float ic=clamp((271.4-T)/6.+(n.b-.45)*.9,0.,1.);ic=smoothstep(.10,.55,ic);
  if(ic>0.){float old=smoothstep(263.,247.,T),cr=(1.-smoothstep(.03,.20,abs(n.b-.5)))*(1.-.8*old);vec3 iw=mix(vec3(.70,.79,.85),vec3(.87,.91,.945),.3+.7*old);iw*=.94+.10*n.a;iw=mix(iw,vec3(.36,.52,.62),cr*.42);iw=mix(iw,vec3(.56,.41,.31),smoothstep(215.,175.,T)*((1.-smoothstep(.0,.035,abs(n.g-.46)))*.55+(1.-smoothstep(.0,.03,abs(n.r-.55)))*.35+.10*smoothstep(.5,.8,n.g)));/* 유로파처럼 두꺼운 얼음 껍데기에는 갈라진 줄이 길게 납니다 */col=mix(col,iw,ic);spec=mix(1.,.14,ic);nn=normalize(vec3((n.ba-.5)*.16*ic+nn.xy,1.));}
 }else{float slope=clamp(length(sl)*.42,0.,1.);
  vec3 rock=mix(vec3(.36,.335,.31),vec3(.47,.445,.42),n.b),dust=mix(vec3(.48,.45,.41),vec3(.40,.375,.345),n.r);
  vec3 sand=mix(vec3(.83,.70,.51),vec3(.735,.475,.30),smoothstep(.35,.75,n.r+.25*n.b-.1)),soil=mix(vec3(.43,.335,.245),vec3(.505,.355,.25),n.r);
  vec3 bare=mix(dust,mix(soil,sand,smoothstep(.25,.85,dry+.3*(n.r-.5))),ox);bare=mix(bare,vec3(.255,.245,.245),(1.-ox)*smoothstep(.55,.8,n.g)*.6);bare*=.93+.14*n.a;
  if(evap>.5&&h<0.)bare=mix(vec3(.74,.70,.62),vec3(.54,.46,.37),smoothstep(0.,3.,-h)*.8+.3*(n.r-.5));
  col=mix(bare,rock,clamp(slope*1.1+smoothstep(2.6,4.6,h)*.55-.22,0.,.8));
  if(lv.r>.003){vec3 vc=lv.gba/lv.r;float den=1.-exp(-lv.r*2.6);den*=smoothstep(1.12,.35,dry+(n.r-.5)*.6)*(1.-.75*smoothstep(3.,4.8,h))*smoothstep(257.,270.,T);
   float rich=clamp(c.b/1.1,0.,1.)*den;vec3 lf=mix(mix(vc,vec3(.62,.56,.34),.40)*1.10,vc*.62,smoothstep(.20,.85,rich+.45*(n.b-.5)+.25*(n.r-.5)));lf*=.84+.32*n.a;col=mix(col,lf,clamp(den*(.70+.6*n.b),0.,.96));veg=den;}
  if(h<.07&&h>0.)col=mix(col,sand*.95+.03,(1.-h/.07)*.35*(1.-veg));
  float sn=mix(smoothstep(267.5,259.,T-slope*5.),smoothstep(172.,160.,T),arid);/* 물이 거의 없는 행성에는 눈이 없고, 극지방에 드라이아이스 서리만 낍니다 */if(sn>0.){float th=smoothstep(258.,244.,T);vec3 s1=mix(vec3(.87,.90,.935),vec3(.935,.955,.98),th);s1*=.955+.06*n.a;col=mix(col,s1,sn*(1.-slope*.5*(1.-th)));spec=max(spec,sn*.10);nn=normalize(mix(nn,vec3(0.,0.,1.),sn*th*.45));}
  if(T>330.)col=mix(col,vec3(.60,.42,.29),smoothstep(330.,420.,T)*.5);
 }
 o0=vec4(clamp(col,0.,1.),spec);o1=vec4(nn.xy*.5+.5,clamp(h/16.+.5,0.,1.),veg);}`;
/* ③ 화면 */
const FS_VIEW=HEAD+`in vec2 v;out vec4 o;
uniform sampler2D surf,nor,nz,tl,d3,lay;uniform vec2 res,ctr,csz;uniform float R,rot,tilt,time,globe,lock,useLay,cover,seed,aD,hz,amb,cT,bg,cMap,city;uniform vec3 L,aC,hC,sC,cC;
${CUB}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 stars(vec2 px){vec3 c=vec3(.0040,.0062,.0140);vec2 q=px/res.y;float mw=texture(tl,q*vec2(.55,.8)+.2).b,m2=texture(tl,q*1.7+.6).b;float band=exp(-pow((q.y-.62+.35*(q.x-.6))*2.4,2.));c+=band*(.004+.030*mw*mw*(.4+m2))*vec3(.78,.84,1.);
 for(int k=0;k<2;k++){float s=k==0?21.:47.;vec2 g=q*s,i=floor(g),f=g-i-.5;float h=hash(i+float(k)*17.3);if(h>(k==0?.86:.76)){vec2 off=(vec2(hash(i+3.1),hash(i+7.7))-.5)*.7;float d=length(f-off)*res.y/s,b=pow(hash(i+1.9),6.)*1.1+.07;float tw=1.+.10*sin(time*2.+h*90.);vec3 tc=mix(vec3(1.,.80,.62),vec3(.72,.83,1.),hash(i+5.5));c+=tc*b*tw*(exp(-d*d*1.1)+.07*b*exp(-d*.6));}}return c;}
/* 구름: 위도마다 다른 바람에 밀리되 무늬가 끝없이 늘어나지 않도록, 두 벌을 번갈아 되감으며 섞는다 */
float cl1(vec2 u,vec2 fl,float ph,float cp){vec2 q=vec2(u.x+seed*1.7,u.y)-fl*ph;vec4 e=texture(tl,q*vec2(8.,4.)+.13);vec2 w=(e.rb-.5)*.012*cp;return texture(nz,q+w).b*.70+mix(.5,texture(tl,q*vec2(12.,6.)+(e.rb-.5)*.10+.41).b,cp)*.30;}
float craw(vec2 u){float la=(.5-u.y)*3.14159265,cp=smoothstep(.12,.42,cos(la)),wd=mix(-.55*exp(-pow(la/.42,2.))+.95*exp(-pow((abs(la)-.80)/.30,2.)),.25,lock);vec2 fl=vec2(wd*.045+.006,sin(la*2.)*.004);float t=time/34.,a=fract(t),b=fract(t+.5),w=abs(a*2.-1.);
 return mix(cl1(u,fl,a-.5,cp),cl1(u+vec2(.37,0.),fl,b-.5,cp),w);}
float dens(float c,float cv){float lo=.75-.50*cv;return smoothstep(lo,lo+.46-.10*min(cv,1.),c);}
vec3 shade(vec2 u,vec3 n,vec3 ea,vec3 no,vec2 gx,vec2 gy,float z,float day){
 vec3 col;vec3 Lv=L;float nl0=globe>.5?dot(n,Lv):1.;
 if(useLay>.5){vec3 t=textureGrad(lay,u,gx,gy).rgb;t*=t;float k=globe>.5?mix(.18,1.05,smoothstep(-.25,.75,nl0)):1.;return t*k;}
 vec4 s=textureGrad(surf,u,gx,gy),m=textureGrad(nor,u,gx,gy);vec2 t=(m.xy*2.-1.);vec3 al=s.rgb*s.rgb;
 vec3 nn=normalize(n+(ea*t.x+no*t.y)*1.0);float df=max(dot(nn,Lv),0.);if(globe<.5)df=mix(df/.72,1.,.25);
 float cm=0.,sh=0.,cr=0.,cv=0.;if(cover>.001){cv=cover*cub(d3,u,csz).r;cr=craw(u);cm=dens(cr,cv);vec2 lt=vec2(dot(ea,Lv),-dot(no,Lv))*vec2(.16,.32)*.014;sh=globe>.5?dens(craw(u+lt),cv):cm;}
 float tw=smoothstep(.22,-.02,nl0)*clamp(aD,0.,1.);vec3 sun=sC*mix(vec3(1.),vec3(1.12,.74,.50),tw*step(.5,globe)*.75);
 vec3 c=al*(sun*df*(globe>.5?1.62:1.22)*(1.-.50*sh*(1.-cm))+amb*vec3(.72,.86,1.12)*(.35+.65*day));
 if(s.a>.02&&globe>.5){vec3 hv=normalize(Lv+vec3(0.,0.,1.));vec2 wv=texture(tl,u*vec2(26.,13.)+time*.003).ra-.5;vec3 wn=normalize(n+(ea*wv.x+no*wv.y)*.055*s.a);float sp=max(dot(wn,hv),0.);c+=sun*s.a*(pow(sp,210.)*.80+pow(sp,30.)*.060)*step(0.,nl0)*(1.-sh);float fr=pow(1.-z,4.);c+=aC*fr*.22*day*s.a;}
 if(cover>.001&&cm>.003){float hg=cr*.7+.3*cm,lit=globe>.5?craw(u+vec2(dot(ea,Lv),-dot(no,Lv))*vec2(.5,1.)*.0055):cr,bump=clamp(.86+1.9*(cr-lit),.50,1.16)*(.80+.30*smoothstep(.35,1.,hg));vec3 cc=cC*cC*(sun*bump*(globe>.5?smoothstep(-.10,.60,nl0)*1.12:.90)+amb*vec3(.8,.9,1.1)*.6);c=mix(c,cc,pow(cm,1.15)*(globe>.5?.92:cMap));}
 if(city>.001){float ct=cub(d3,u,csz).g;if(ct>.004){float g=texture(tl,u*vec2(34.,17.)).a,k=smoothstep(.62,.95,g+ct*.35)*min(1.,ct*1.6)+ct*.10;float ng=globe>.5?smoothstep(.10,-.16,nl0):0.;c+=vec3(1.,.72,.36)*k*ng*city*.85*(1.-.7*cm)*step(s.a,.5);}}
 return c;}
void main(){vec2 px=vec2(v.x,1.-v.y)*res;vec3 c;float al=1.;
 if(globe>.5){vec2 q=(px-ctr)/R;q.y=-q.y;float r2=dot(q,q),r=sqrt(r2),aa=1.5/R;c=bg>.5?stars(px):vec3(0.);if(bg<.5)al=0.;
  if(r<1.+aa){float rr=min(r,.9995);vec2 k=r>0.?q*(rr/max(r,1e-5)):q;float z=sqrt(max(1e-5,1.-rr*rr));vec3 n=vec3(k,z);float sp=sin(tilt),cp=cos(tilt);vec3 ax=vec3(0.,cp,sp);float la=asin(clamp(dot(n,ax),-1.,1.)),lo=atan(n.x,n.z*cp-n.y*sp);
   vec2 u=vec2((lo+rot)/6.2831853+.5,.5-la/3.14159265),gx=dFdx(u),gy=dFdy(u);gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);gx.x=clamp(gx.x,-.02,.02);gy.x=clamp(gy.x,-.02,.02);vec3 ea=normalize(cross(ax,n)+vec3(1e-6,0.,0.)),no=cross(n,ea);
   float nl=dot(n,L),day=smoothstep(-.18,.32,nl);vec3 s=shade(u,n,ea,no,gx,gy,z,day);
   if(useLay<.5){float ed=pow(1.-z,1.9),dn=1.-exp(-aD*(.10+1.55*ed));s=mix(s,aC*sC*(day*.92+.012)*1.05,dn*(.30+.62*ed));if(hz>.001)s=mix(s,hC*hC*sC*(day*1.02+.015),hz*(.52+.46*ed));float tm=exp(-pow((nl+.01)/.09,2.))*clamp(aD,0.,1.3)*ed;s+=vec3(.90,.42,.18)*tm*.13;}
   float cov=smoothstep(1.+aa*.6,1.-aa*.6,r);c=mix(c,s,cov);al=max(al,cov);}
  if(r>.985&&useLay<.5){float h=.020+.022*clamp(aD,0.,2.),d=max(0.,r-1.);vec2 dir=q/max(r,1e-4);float nl=dot(vec3(dir,0.),L),day=smoothstep(-.42,.62,nl);float g=exp(-d/h)*clamp(aD*1.2,0.,1.25)*day*smoothstep(.985,1.004,r);vec3 ac=mix(aC,hC*hC*1.1,clamp(hz*1.2,0.,1.))*sC;c+=ac*g*.80;al=clamp(max(al,g*.9),0.,1.);}
 }else{vec2 u=vec2(px.x/res.x,px.y/res.y);vec2 gx=vec2(1./res.x,0.),gy=vec2(0.,1./res.y);float la=(.5-u.y)*3.14159265,lo=(u.x-.5)*6.2831853;c=shade(u,vec3(0.,0.,1.),vec3(1.,0.,0.),vec3(0.,1.,0.),gx,gy,1.,1.);
  if(useLay<.5){c=mix(c,aC*sC*.75,(1.-exp(-aD*.10))*.45);if(hz>.001)c=mix(c,hC*hC*sC*.8,hz*.34);}
  if(lock>.5){float cz=cos(la)*cos(lo);c*=mix(.20,1.06,smoothstep(-.22,.42,cz))*mix(vec3(.72,.84,1.22),vec3(1.),smoothstep(-.25,.35,cz));}}
 c=c*(1.+c*.16)/(1.+c*.62);c=sqrt(max(c,0.));c+=(hash(px+fract(time))-.5)/255.;o=vec4(c*al,al);}`;

function make(cv,opt){opt=opt||{};let gl=null;try{gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});}catch(e){}if(!gl)return null;
 const maxT=gl.getParameter(gl.MAX_TEXTURE_SIZE),soft=/swiftshader|llvmpipe|software/i.test(String((()=>{const x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'';})()));
 const prog=(fs)=>{const p=gl.createProgram(),sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);return o;};const a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,fs);gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);return {p,a,b,u:null};};
 // 세 프로그램의 컴파일을 한꺼번에 맡겨 두고 나중에 결과를 본다(기기가 여러 개를 동시에 컴파일할 수 있다)
 const PN=prog(FS_NOISE),PT=prog(FS_TILE),PG=prog(FS_GEO),PS=prog(FS_SURF),PV=prog(FS_VIEW);
 const ready=P=>{if(P.u)return P;if(!gl.getProgramParameter(P.p,gl.LINK_STATUS)){const m=(gl.getProgramInfoLog(P.p)||'')+'\n'+(gl.getShaderInfoLog(P.b)||'');throw new Error('셰이더: '+m);}P.u={};const n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(P.p,i);P.u[a.name]=gl.getUniformLocation(P.p,a.name);}return P;};
 const vb=gl.createBuffer(),va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const tex=(w,h,ifmt,fmt,type,data,mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(w)gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,data||null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);return {t,w,h};};
 const use=(P,T)=>{ready(P);gl.useProgram(P.p);let i=0;for(const k in T){if(P.u[k]==null){continue;}gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[k].t);gl.uniform1i(P.u[k],i++);}return P.u;};
 const fbo=(...T)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);T.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t.t,0));gl.drawBuffers(T.map((_,i)=>gl.COLOR_ATTACHMENT0+i));return f;};
 let noise=null,tile=null,surf,nor,sf,g0,g1,gf,geo,D=[],SW=0,SH=0,layT=null,lost=false,geoKey=null,seed=0,W0=0,H0=0,buf=null;
 const bake=(P,T,w,h)=>{const f=fbo(T);gl.viewport(0,0,w,h);use(P,{});gl.drawArrays(gl.TRIANGLES,0,3);gl.bindTexture(gl.TEXTURE_2D,T.t);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteFramebuffer(f);};
 function init(){noise=tex(1024,512,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,true);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);bake(PN,noise,1024,512);tile=tex(512,512,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,true);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);bake(PT,tile,512,512);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 const near=()=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);};
 function size(q){const w=Math.min(maxT,q);if(SW===w)return;SW=w;SH=w>>1;geoKey=null;if(surf){for(const x of [surf,nor,g0,g1])gl.deleteTexture(x.t);gl.deleteFramebuffer(sf);gl.deleteFramebuffer(gf);}
  const mk=m=>tex(SW,SH,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,m);surf=mk(true);nor=mk(true);g0=mk(false);near();g1=mk(false);near();sf=fbo(surf,nor);gf=fbo(g0,g1);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 const cellTex=(i,W,H,a)=>{if(D[i]&&D[i].w===W){gl.bindTexture(gl.TEXTURE_2D,D[i].t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RGBA,gl.FLOAT,a);}else D[i]=tex(W,H,gl.RGBA16F,gl.RGBA,gl.FLOAT,a);};
 // 극에 가까운 줄은 경도 방향으로 섞는다(칸 하나의 실제 너비가 좁아지는 만큼 넓게)
 const row=new Float32Array(4096),polar=(q,W,H)=>{for(let y=0;y<H;y++){const cl=Math.sin((y+0.5)/H*Math.PI);if(cl>0.42)continue;const R=Math.min(W>>1,Math.round((y===0||y===H-1?0.03:0.011)*W/cl));if(R<1)continue;const o=y*W*4;for(let k=0;k<4;k++){let s=0;for(let i=-R;i<=R;i++)s+=q[o+((i+W*2)%W)*4+k];for(let x=0;x<W;x++){row[x]=s/(2*R+1);s+=q[o+((x+R+1)%W)*4+k]-q[o+((x-R+W*2)%W)*4+k];}for(let x=0;x<W;x++)q[o+x*4+k]=row[x];}}};
 /* 시뮬레이션의 값을 올리고 겉면을 다시 굽는다. F = DRAW.fields(s) */
 function update(s,F,o){if(lost)return;o=o||{};size(o.size||1536);const X=F.tx,hi=s.hi;seed=(((s.cfg?s.cfg.seed:0)>>>0)%997)/997;gl.disable(gl.BLEND);
  if(geoKey!==X.km){geoKey=X.km;if(geo&&geo.w===hi.W){gl.bindTexture(gl.TEXTURE_2D,geo.t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,hi.W,hi.H,gl.RED,gl.FLOAT,X.km);}else{if(geo)gl.deleteTexture(geo.t);geo=tex(hi.W,hi.H,gl.R16F,gl.RED,gl.FLOAT,X.km);}
   gl.bindFramebuffer(gl.FRAMEBUFFER,gf);gl.viewport(0,0,SW,SH);const u=use(PG,{geo,nz:noise,tl:tile});gl.uniform2f(u.sz,SW,SH);gl.uniform2f(u.gsz,geo.w,geo.h);gl.uniform1f(u.seed,seed);gl.drawArrays(gl.TRIANGLES,0,3);}
  const W=s.W,H=s.H,N=W*H;if(!buf||buf[0].length!==N*4)buf=[0,1,2,3].map(()=>new Float32Array(N*4));const [a,b,c,d]=buf,C=s.cell;
  for(let i=0;i<N;i++){const j=i*4;a[j]=F.Tsl[i]/100;a[j+1]=C.ocean[i]?F.dryN[i]:C.arid[i];a[j+2]=C.npp[i];a[j+3]=0;for(let k=0;k<4;k++){const q=k?1/255:1;b[j+k]=F.vL[j+k]*q;c[j+k]=F.vO[j+k]*q;}d[j]=F.cld[i];d[j+1]=F.city?F.city[i]:0;d[j+2]=d[j+3]=0;}
  for(const q of buf)polar(q,W,H);
  cellTex(0,W,H,a);cellTex(1,W,H,b);cellTex(2,W,H,c);cellTex(3,W,H,d);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sf);gl.viewport(0,0,SW,SH);const u=use(PS,{g0,g1,d0:D[0],d1:D[1],d2:D[2]});
  gl.uniform2f(u.csz,W,H);gl.uniform1f(u.ox,F.ox);gl.uniform1f(u.evap,s.evap?1:0);gl.uniform1f(u.gre,F.gre);gl.uniform1f(u.arid,clamp((0.12-(s.P==null?1:s.P))/0.08,0,1));gl.uniform1f(u.relief,2.6*SW/1536);gl.drawArrays(gl.TRIANGLES,0,3);
  for(const t of [surf,nor]){gl.bindTexture(gl.TEXTURE_2D,t.t);gl.generateMipmap(gl.TEXTURE_2D);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);W0=W;H0=H;}
 function layer(src){if(lost)return;if(!layT)layT=tex(0);gl.bindTexture(gl.TEXTURE_2D,layT.t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);layT.w=src.width;}
 /* 한 프레임. o={W,H(픽셀), globe, cx,cy,R, rot,tilt(도), lock, time, A(대기: DRAW.air), lay, bg, L} */
 let last=null,shF=null,shT=null,shC=null,shB=null;
 function draw(o){if(lost||!surf)return false;if(cv.width!==o.W)cv.width=o.W;if(cv.height!==o.H)cv.height=o.H;last=o;return paint(o);}
 /* 화면에 올라간 그림은 다음 프레임이면 읽을 수 없으므로, 화면을 베껴 쓰는 쪽은 이것을 먼저 부른다 */
 cv.redraw=()=>{if(last)draw(last);};
 /* 평평한 세계 지도 한 장을 w×h 크기의 2D 캔버스로 돌려준다(타임랩스 기록, 시작 화면의 작은 지도) */
 function shot(w,h,A,o){if(lost||!surf)return null;if(!shT||shT.w!==w||shT.h!==h){if(shT){gl.deleteTexture(shT.t);gl.deleteFramebuffer(shF);}shT=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null);shF=fbo(shT);shB=new Uint8Array(w*h*4);shC=document.createElement('canvas');shC.width=w;shC.height=h;}
  gl.bindFramebuffer(gl.FRAMEBUFFER,shF);paint(Object.assign({W:w,H:h,time:0},o,{A,globe:false,lay:false}));gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,shB);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const x=shC.getContext('2d'),m=x.createImageData(w,h),r=w*4;for(let y=0;y<h;y++)m.data.set(shB.subarray((h-1-y)*r,(h-y)*r),y*r);x.putImageData(m,0,0);return shC;}
 function paint(o){const {W,H,A}=o;gl.viewport(0,0,W,H);gl.disable(gl.BLEND);const T={surf,nor,nz:noise,tl:tile,d3:D[3]};T.lay=o.lay&&layT?layT:noise;const u=use(PV,T),f=(k,v)=>gl.uniform1f(u[k],v);
  gl.uniform2f(u.res,W,H);gl.uniform2f(u.ctr,o.cx||0,o.cy||0);gl.uniform2f(u.csz,W0,H0);f('R',o.R||1);f('rot',(o.rot||0)*Math.PI/180);f('tilt',(o.tilt||0)*Math.PI/180);f('time',o.time||0);f('globe',o.globe?1:0);f('lock',o.lock?1:0);f('useLay',o.lay?1:0);f('cover',o.lay?0:A.cover);f('seed',seed);f('aD',A.d);f('hz',A.hz);f('amb',A.amb);f('bg',o.bg===false?0:1);f('cMap',o.cMap==null?.34:o.cMap);f('city',A.city||0);
  let l=o.L||(o.globe?[-.52,.36,.78]:[-.45,.52,.72]);if(o.globe&&o.lock){/* 조석 고정: 별은 늘 경도 0, 위도 0 위에 있다 */const lo=-(o.rot||0)*Math.PI/180,p=(o.tilt||0)*Math.PI/180;l=[Math.sin(lo),-Math.sin(p)*Math.cos(lo),Math.cos(p)*Math.cos(lo)];}const n=Math.hypot(l[0],l[1],l[2]);gl.uniform3f(u.L,l[0]/n,l[1]/n,l[2]/n);gl.uniform3fv(u.aC,A.c);gl.uniform3fv(u.hC,A.hc);gl.uniform3fv(u.sC,A.sun);gl.uniform3fv(u.cC,A.cc);gl.drawArrays(gl.TRIANGLES,0,3);return true;}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;if(opt.onlost)opt.onlost();});
 cv.addEventListener('webglcontextrestored',()=>{if(opt.onrestored)opt.onrestored();});
 try{init();ready(PG);ready(PS);ready(PV);}catch(e){console.error(e);return null;}
 return {gl,cv,soft,update,layer,draw,shot,get lost(){return lost;}};}
window.EVO_GL={make};
})();
