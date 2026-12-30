// 그리기: 색, 생물 모습·아이콘, 고해상도 행성 지도, 항성
'use strict';
(function(){
const E=window.EVO, D={};
const clamp=E.clamp;
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- 색 ---------- */
D.hsl=(h,s,l,a)=>a==null?`hsl(${h},${s}%,${l}%)`:`hsla(${h},${s}%,${l}%,${a})`;
D.wlRGB=function(l){let r=0,g=0,b=0;
 if(l<440){r=-(l-440)/60;b=1;}else if(l<490){g=(l-440)/50;b=1;}else if(l<510){g=1;b=-(l-510)/20;}else if(l<580){r=(l-510)/70;g=1;}else if(l<645){r=1;g=-(l-645)/65;}else r=1;
 let f=l<420?0.3+0.7*(l-380)/40:l>700?Math.max(0,0.3+0.7*(780-l)/80):1;f=clamp(f,0,1);
 return [r*f*255,g*f*255,b*f*255];};
D.wlName=l=>l<420?'violet':l<480?'blue':l<520?'cyan':l<565?'green':l<590?'yellow':l<625?'orange':l<700?'red':l<760?'deep red':'infrared';
D.bbRGB=function(T){T=clamp(T,1000,40000)/100;let r,g,b;
 if(T<=66){r=255;g=99.47*Math.log(T)-161.12;b=T<=19?0:138.52*Math.log(T-10)-305.04;}
 else{r=329.7*Math.pow(T-60,-0.1332);g=288.12*Math.pow(T-60,-0.0755);b=255;}
 return [clamp(r,0,255),clamp(g,0,255),clamp(b,0,255)];};
D.rgb=(a,al)=>al==null?`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`:`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${al})`;
function hslRGB(h,s,l){const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return [f(0)*255,f(8)*255,f(4)*255];}
D.hslRGB=hslRGB;
// 색소가 흡수하는 빛의 파장(nm)에 따른 눈에 보이는 색. 지구 색소의 실제 빛깔을 따른다: 카로티노이드(470) 주황, 푸코잔틴(510) 갈색, 피코에리트린(560) 빨강, 피코시아닌(620) 청록, 엽록소(680) 잎의 초록, 세균엽록소(800 이상) 자주~검정
const PIG=[[380,190,178,74],[430,204,166,54],[470,196,138,46],[510,146,104,48],[540,158,64,50],[565,154,46,72],[595,96,66,128],[620,36,108,124],[645,46,120,88],[668,62,118,54],[685,76,122,44],[715,66,104,40],[745,74,66,50],[790,88,46,74],[870,66,34,60],[950,44,25,42],[1100,28,19,32]];
D.plantRGB=function(l){let i=1;while(i<PIG.length-1&&l>PIG[i][0])i++;const a=PIG[i-1],b=PIG[i],t=clamp((l-a[0])/(b[0]-a[0]),0,1);return [lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)];};
const FUR=[[62,46,38],[104,68,44],[156,92,52],[190,150,98],[150,134,112],[112,108,106],[58,54,54]];// Hair is dead tissue, so only melanins colour it (black, brown, yellow, red). Scales and feathers can also be blue or green through pigment cells and interference, but purple is rare in vertebrates
D.bodyRGB=function(V){if(V.photo>0.45)return D.plantRGB(V.pigment);
 if(V.thermo_i===2&&V.skeleton_i===3&&!/rex|plateo|sauropod/.test(E.animalOf(V))){const t=clamp(V.hue/360,0,.9999)*6,i=Math.floor(t),c=FUR[i].map((v,k)=>lerp(v,FUR[i+1][k],t-i));return V.toxin>0.45?[44,40,42]:V.camo>0.5?c.map((v,k)=>lerp(v,[112,102,88][k],.4)):c;}
 let s=0.45,l=0.5;if(V.toxin>0.45){s=0.85;l=0.55;}if(V.camo>0.5){s=0.18;l=0.38;}
 if(V.chemo>0.5&&V.multicell<0.4){s=0.55;l=0.6;}
 if(V.skeleton_i===3&&V.multicell>0.42&&V.hue>235&&V.hue<335)s*=0.4;return hslRGB(V.hue,s,l);};
const shade=(c,k)=>k>0?c.map(v=>v+(255-v)*k):c.map(v=>v*(1+k));
D.shade=shade;

/* ---------- Creature pictures ----------
 creature3d.js draws them in 3D in a background worker. On devices without 3D, creature.js draws them instead.
 Small list pictures first show a dot in the body colour and are swapped in one by one as they are baked */
const _ic=new Map(),_icC=new Map(),_iq=new Map(),_ip=new Set();let _it=0,_is=0,_w0=0,_ig=0,_ik=0;
const no3d=()=>{const R=window.EVO_3D;if(R)return R.state===-1;if(R===null)return true;_w0=_w0||performance.now();return performance.now()-_w0>15000;};
const icGo=ms=>{clearTimeout(_it);_it=setTimeout(icWork,ms);};
// Backdrop of list pictures: hazy meadow and sky on land, water in the sea, microscope light for microbes
const icStop=V=>E.kindOf(V)==='micro'?[[0,'#4c736e'],[.55,'#2c4f4e'],[1,'#132a2c']]:V.habitat>E.LAND?[[0,'#a9b6b4'],[.5,'#8c9988'],[.68,'#68774a'],[1,'#3f4d26']]:[[0,'#5fa3ad'],[.5,'#2f7282'],[1,'#0f3643']];
D.iconBack=(x,V,l,t,w,h,r)=>{const g=x.createLinearGradient(0,t,0,t+h);for(const [a,b] of icStop(V))g.addColorStop(a,b);x.fillStyle=g;x.beginPath();if(r&&x.roundRect)x.roundRect(l,t,w,h,r);else if(r>=w/2)x.arc(l+w/2,t+h/2,r,0,7);else x.rect(l,t,w,h);x.fill();};
const icBack=(c,V)=>{const o=document.createElement('canvas'),x=o.getContext('2d');o.width=c.width;o.height=c.height;D.iconBack(x,V,0,0,c.width,c.height,0);x.drawImage(c,0,0);return o;};
const icDone=(k,c,V)=>{const u=V?icBack(c,V).toDataURL('image/jpeg',.88):c.toDataURL();_ic.set(k,u);_icC.set(k,c);if(_icC.size>240)_icC.delete(_icC.keys().next().value);document.querySelectorAll(`img[data-ic="${k}"]`).forEach(i=>{i.src=u;});if(!_is)_is=setTimeout(()=>{_is=0;if(D.onIcons)D.onIcons();},_iq.size||_ip.size?300:0);};
const icOld=(k,j)=>{const c=document.createElement('canvas');c.width=108;c.height=84;const x=c.getContext('2d');x.scale(1.5,1.5);try{EVO_ART.draw(x,j.V,72,56,j.seed,D,E.kindOf(j.V),{icon:1});}catch(e){return;}icDone(k,c);};
// Pick one: visible pictures first, then those a canvas asks for, then nearby ones. Far ones wait until they come near, and ones that left the page are dropped
const icNext=()=>{const H=innerHeight,at=new Map();document.querySelectorAll('img[data-ic]').forEach(i=>{const k=i.dataset.ic;if(!_iq.has(k))return;const r=i.getBoundingClientRect(),d=r.width?Math.max(0,-r.bottom,r.top-H):1e6;if(!(at.get(k)<=d))at.set(k,d);});
 let best=null,bd=H*1.2;for(const [k,j] of _iq){let d=at.get(k);if(d===undefined){if(!j.cv){if(++j.miss>8){_iq.delete(k);_ic.delete(k);}continue;}d=1e6;}j.miss=0;if(j.cv)d=Math.min(d,1);if(d<bd){bd=d;best=k;if(!d)break;}}return best;};
const icWork=()=>{_it=_ik=0;if(!_iq.size)return;const R=window.EVO_3D;
 if(no3d()){const t0=performance.now();for(const [k,j] of _iq){_iq.delete(k);icOld(k,j);if(performance.now()-t0>12)break;}if(_iq.size)icGo(24);return;}
 if(!R)return icGo(150);if(_ip.size>1)return;const k=icNext();if(!k)return icGo(600);
 const j=_iq.get(k),g=_ig;_iq.delete(k);_ip.add(k);const end=()=>{if(g!==_ig)return false;_ip.delete(k);icGo(0);return true;};
 R.icon(j.V,j.seed,E.kindOf(j.V),D,c=>{if(end())icDone(k,c,j.V);},()=>{if(end())icOld(k,j);});if(_iq.size&&_ip.size<2)icGo(0);};
if(typeof addEventListener==='function')addEventListener('scroll',()=>{if(_iq.size&&!_ik){_ik=1;icGo(80);}},{capture:true,passive:true});
D.iconAttr=function(key,V,seed,cv){let u=_ic.get(key);if(!u){u='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 56"><circle cx="36" cy="28" r="9" fill="${D.rgb(D.bodyRGB(V))}" opacity=".5"/></svg>`);_ic.set(key,u);if(!_ip.has(key))_iq.set(key,{V,seed,cv,miss:0});}if(_iq.has(key)&&!_ik){_ik=1;icGo(24);}return `src="${u}" data-ic="${key}"`;};
D.iconCv=function(key,V,seed){const c=_icC.get(key);if(!c&&!_ip.has(key)){const j=_iq.get(key);if(j)j.cv=1;else{_ic.delete(key);D.iconAttr(key,V,seed,1);}}return c||null;}; // Picture to stamp on a canvas. If it is not ready yet it joins the queue, and D.onIcons is called when it is
D.clearThumbs=()=>{_ic.clear();_icC.clear();_iq.clear();_ip.clear();_ig++;};
// Label at the lower left of a picture (on a dark pill so that it stays readable on bright backgrounds)
D.tag=function(ctx,H,t){ctx.save();ctx.font='12px IBM Plex Sans KR, sans-serif';const w=ctx.measureText(t).width+16;ctx.fillStyle='rgba(6,16,26,.62)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(8,H-30,w,22,11);else ctx.rect(8,H-30,w,22);ctx.fill();ctx.fillStyle='rgba(240,246,249,.96)';ctx.textBaseline='middle';ctx.fillText(t,16,H-18.5);ctx.restore();};
// after: writes text over the picture (called again whenever a new picture appears), opt.turn: drag to turn the body
D.creature=function(ctx,V,W,H,seed,after,opt){const cv=ctx.canvas,k=E.kindOf(V),old=()=>{ctx.clearRect(0,0,W,H);EVO_ART.draw(ctx,V,W,H,seed,D,k);},n=cv._cn=(cv._cn||0)+1;
 if(!no3d()){if(!window.EVO_3D){ctx.clearRect(0,0,W,H);if(after)after();setTimeout(()=>{if(cv.isConnected&&cv._cn===n)D.creature(ctx,V,W,H,seed,after,opt);},120);return;}if(EVO_3D.big(ctx,V,W,H,seed,k,D,after,opt,old))return;}
 old();if(after)after();};

/* ---------- 고해상도 지도 ---------- */
function ramp(stops,t){t=clamp(t,0,1);for(let i=1;i<stops.length;i++){if(t<=stops[i][0]){const a=stops[i-1],b=stops[i];const k=(t-a[0])/(b[0]-a[0]);return [lerp(a[1][0],b[1][0],k),lerp(a[1][1],b[1][1],k),lerp(a[1][2],b[1][2],k)];}}return stops[stops.length-1][1];}
function lut(stops,n){const o=new Uint8ClampedArray(n*3);for(let i=0;i<n;i++){const c=ramp(stops,i/(n-1));o[i*3]=c[0];o[i*3+1]=c[1];o[i*3+2]=c[2];}return o;}
const TEMP=[[0,[40,40,140]],[0.3,[60,120,220]],[0.45,[150,210,235]],[0.55,[240,235,190]],[0.7,[250,170,80]],[0.85,[220,70,50]],[1,[120,20,40]]];
D.tempRamp=TEMP;D.ramp=ramp;
const L_TEMP=lut(TEMP,256);
const L_OCEAN=lut([[0,[70,160,170]],[0.08,[40,120,150]],[0.35,[22,74,120]],[1,[7,24,56]]],256); // 0=얕음 → 1=깊음(5km)
const L_LAND=lut([[0,[232,238,244]],[0.2,[214,220,226]],[0.3,[150,148,138]],[0.45,[118,104,82]],[0.62,[140,116,82]],[0.78,[184,148,98]],[0.9,[176,110,72]],[1,[140,70,50]]],256); // T 220→380K
const L_LIGHT=lut([[0,[5,5,15]],[0.5,[150,110,30]],[1,[255,240,170]]],256);
const L_CHEM=lut([[0,[8,12,24]],[0.08,[24,34,54]],[0.45,[200,90,30]],[1,[255,220,120]]],256);
const L_UV=lut([[0,[8,6,20]],[0.4,[90,40,160]],[1,[230,150,255]]],256);
function prep(s){
 if(s._tx)return s._tx;
 const {W:HW,H:HH,e,sea}=s.hi;const n=HW*HH;
 const land=new Uint8Array(n),km=new Float32Array(n);
 for(let i=0;i<n;i++){const v=e[i];if(v>=sea){land[i]=1;km[i]=(v-sea)/Math.max(0.05,1-sea)*5;}else km[i]=-(sea-v)/Math.max(0.05,sea)*5;}
 return s._tx={land,km,sh:null,img:null};
}
/* 그림자, 해안선, 보간 표: 그래픽 칩 없이 지도를 굽거나 온도 같은 값을 색으로 칠할 때만 필요하다 */
function prepTex(s){
 const P=prep(s);if(P.sh)return P;
 const {W:HW,H:HH}=s.hi,n=HW*HH,{land,km}=P,sh=new Float32Array(n),edge=new Uint8Array(n);
 for(let y=0;y<HH;y++)for(let x=0;x<HW;x++){const i=y*HW+x;const xl=y*HW+(x-1+HW)%HW,xr=y*HW+(x+1)%HW,yu=Math.max(0,y-1)*HW+x,yd=Math.min(HH-1,y+1)*HW+x;
  const dx=km[xr]-km[xl],dy=km[yd]-km[yu];const k=land[i]?0.55:0.12;sh[i]=clamp(1+(-dx*0.7-dy*0.7)*k,0.55,1.4);
  if(land[i]!==land[xl]||land[i]!==land[xr]||land[i]!==land[yu]||land[i]!==land[yd])edge[i]=1;}
 // 바다 얼음과 눈의 가장자리가 자로 그은 듯 보이지 않게 하는 잔물결(°C)
 const nz=new Float32Array(n);{let z=11;const wave=(gw,gh,am)=>{const G=new Float32Array(gw*(gh+1));for(let i=0;i<G.length;i++){z=(Math.imul(z,1103515245)+12345)>>>0;G[i]=am*(z/4294967296-0.5);}
  for(let y=0;y<HH;y++){const fy=y/HH*gh,y0=Math.floor(fy),ty=fy-y0,uy=ty*ty*(3-2*ty),r0=y0*gw,r1=r0+gw;for(let x=0;x<HW;x++){const fx=x/HW*gw,x0=Math.floor(fx),tx=fx-x0,ux=tx*tx*(3-2*tx),x1=(x0+1)%gw;nz[y*HW+x]+=(G[r0+x0]*(1-ux)+G[r0+x1]*ux)*(1-uy)+(G[r1+x0]*(1-ux)+G[r1+x1]*ux)*uy;}}};wave(14,7,7);wave(37,19,6);wave(90,45,4);wave(190,95,2.5);}
 // 열 단위 쌍선형 보간 표
 const W=s.W,H=s.H;const cx0=new Int16Array(HW),cx1=new Int16Array(HW),wx=new Float32Array(HW),cy0=new Int16Array(HH),cy1=new Int16Array(HH),wy=new Float32Array(HH);
 for(let x=0;x<HW;x++){const f=(x+0.5)/HW*W-0.5;const f0=Math.floor(f);cx0[x]=(f0+W)%W;cx1[x]=(f0+1)%W;wx[x]=f-f0;}
 for(let y=0;y<HH;y++){const f=clamp((y+0.5)/HH*H-0.5,0,H-1.0001);const f0=Math.floor(f);cy0[y]=f0;cy1[y]=Math.min(H-1,f0+1);wy[y]=f-f0;}
 return Object.assign(P,{sh,edge,nz,cx0,cx1,wx,cy0,cy1,wy});
}
function blur4(arr,W,H){const t=new Float32Array(arr.length);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4;for(let dy=-1;dy<=1;dy++){const yy=Math.min(H-1,Math.max(0,y+dy));for(let dx=-1;dx<=1;dx++){const q=(yy*W+(x+dx+W)%W)*4;const w=(dx===0&&dy===0)?4:(dx===0||dy===0)?2:1;t[o]+=arr[q]*w;t[o+1]+=arr[q+1]*w;t[o+2]+=arr[q+2]*w;t[o+3]+=arr[q+3]*w;}}for(let k=0;k<4;k++)t[o+k]/=16;}arr.set(t);}
// 칸마다 광합성 생물의 양과 색을 더하고 부드럽게 번지게 한다
function vege(s,vL,vO){const W=s.W,H=s.H,C=s.cell;vL.fill(0);vO.fill(0);for(const a of s.agents){if(a.ph.wP<0.3)continue;const w=a.B*a.ph.wP;const rgb=a.rgbP||(a.rgbP=D.plantRGB(a.ph.V.pigment));const arr=C.ocean[a.c]?vO:vL;const o=a.c*4;arr[o]+=w;arr[o+1]+=rgb[0]*w;arr[o+2]+=rgb[1]*w;arr[o+3]+=rgb[2]*w;}
 blur4(vL,W,H);blur4(vL,W,H);blur4(vO,W,H);blur4(vO,W,H);}
/* ---------- 그래픽 칩(gl.js)에 넘길 칸별 값 ---------- */
const CITY=[0,0.03,0.08,0.35,0.7,0.85,0.85];let _F=null;
D.fields=function(s){const X=prep(s),N=s.W*s.H,C=s.cell,W=s.W,H=s.H;if(!_F||_F.n!==N)_F={n:N,Tsl:new Float32Array(N),vL:new Float32Array(N*4),vO:new Float32Array(N*4),dryN:new Float32Array(N),cld:new Float32Array(N),city:new Float32Array(N)};const F=_F;F.tx=X;
 vege(s,F.vL,F.vO);const PH=window.EVO_PHYS,rot=s.dayH||s.p.rot,lock=s.p.lock>0.5,Ts=s.clim.Ts;
 for(let c=0;c<N;c++){F.Tsl[c]=C.T[c]+6.5*Math.max(0,C.elev[c]);const oc=C.ocean[c],pr=s.evap?1500:PH.precip(C.lat[c],rot,Ts,C.T[c],oc?0:C.dist[c]===255?40:C.dist[c],s.oceanFrac,lock,C.q[c]/4);F.cld[c]=(oc?0.62:0.36)+(oc?0.5:0.78)*Math.min(1.1,pr/1300);}
 // 바다 칸의 건조도는 이웃한 뭍에서 가져온다(해안이 축축하게만 보이지 않도록)
 for(let c=0;c<N;c++)F.dryN[c]=C.ocean[c]?-1:C.arid[c];for(let k=0;k<3;k++)for(let c=0;c<N;c++){if(F.dryN[c]>=0)continue;const y=Math.floor(c/W),x=c%W;let a=0,n=0;for(const q of [y*W+(x+1)%W,y*W+(x+W-1)%W,y>0?c-W:c,y<H-1?c+W:c])if(F.dryN[q]>=0){a+=F.dryN[q];n++;}if(n)F.dryN[c]=a/n;}for(let c=0;c<N;c++)if(F.dryN[c]<0)F.dryN[c]=0.35;
 // 산소가 쌓이면 땅의 철이 녹슬어 붉어지고, 산소가 없던 바다는 떠 있는 철 알갱이 때문에 초록빛을 띤다
 const lo=Math.log10(Math.max(1e-9,s.atm.O2)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};F.ox=s.P<0.05||s.oceanFrac<0.1&&s.P<0.2?1:ss(-5.3,-2.7,lo);{const q=s.seaR;F.gre=0.75*(q?q.fS*(1-clamp(q.eux,0,1))*clamp(q.Fe,0,1):(1-ss(-5.5,-3.4,lo))*clamp((s.fe==null?50:s.fe)/50,0,1));}
 // 밤의 불빛: 시대가 앞설수록 밝다
 F.city.fill(0);if(s.civs&&s.civs.length&&s.civM)for(const a of s.agents){const v=a.civ&&s.civM[a.civ];if(v)F.city[a.c]=Math.min(1,F.city[a.c]+(CITY[v.stage]||0));}return F;};
/* 대기의 모습: 산란하는 양(d), 색(c), 유기물 안개(hz), 구름양과 색, 별빛의 색 */
D.air=function(s){const P=Math.max(0,s.P),A=s.atm,Ts=s.clim.Ts,lin=c=>c.map(v=>Math.pow(clamp(v/255,0,1),2)),bb=lin(D.bbRGB(s.star.T)),g=Math.max(bb[0],bb[1],bb[2]);const sun=bb.map(v=>1+(v/g-1)*0.62);
 const co=clamp(A.CO2/Math.max(1e-6,P),0,1),thick=clamp(Math.log10(P+1e-4)/2,0,1),dry=s.oceanFrac<0.05,venus=P>8&&Ts>430,steam=s.evap||Ts>345&&s.oceanFrac>0.05;
 let c=[0.17,0.40,0.98];const pale=[0.50,0.62,0.80],w=clamp(co*0.35+thick*0.5,0,0.85);c=c.map((v,i)=>v+(pale[i]-v)*w);if(dry&&P<0.2)c=[0.72,0.44,0.26];if(venus)c=[0.86,0.72,0.42];if(steam)c=[0.72,0.78,0.86];
 const r=A.CO2>0?A.CH4/A.CO2:0,hz=A.O2<1e-3?clamp((r-0.1)/0.4,0,1)*clamp(Math.log10(Math.max(A.CH4,1e-9)/2e-4)/0.7,0,1):0;
 const wet=clamp(s.oceanFrac/0.15,0,1),cover=venus?1.75:steam?1.45:clamp((s.live.cloud==null?0.6:s.live.cloud)*(0.12+0.88*wet)*clamp(P/0.15,0,1),0,1.3);
 /* Air for the 3D planet: how strongly a vertical column scatters red, green and blue light (0.046, 0.105, 0.255 for 1 bar on present Earth). It scales with the weight of the air (pressure ÷ gravity), and CO₂ scatters 1.46 times more per unit mass. H: height over which the air thins to 1/2.7, divided by the planet radius */
 const pb=s.pb||{g:1,R:1},m=P/Math.max(0.05,pb.g),mu=0.028+0.016*co,PH=window.EVO_PHYS,oz=PH&&PH.ozone?PH.ozone(A.O2):0,dust=dry&&P<0.2&&P>1e-3,tR=[0.046,0.105,0.255].map(v=>Math.min(30,v*m*(1+0.46*co))),tO=[0.022,0.036,0.004].map(v=>v*oz),tM=venus?1.5:dust?0.35:0.045*Math.min(1,Math.sqrt(m)),mC=venus?[0.95,0.86,0.62]:dust?[0.80,0.52,0.32]:[0.95,0.94,0.92],H=8.314*clamp(Ts,60,900)/(mu*9.81*Math.max(0.05,pb.g))/(6.371e6*pb.R);
 return {tR,tO,tM,mC,H,d:clamp(Math.pow(P,0.45),0,2.4),c,hz,hc:[0.90,0.60,0.30],sun,cc:venus?[0.96,0.88,0.68]:[0.965,0.975,0.99],cover,amb:0.045,city:s.civs&&s.civs.length?1:0};};
D.texture=function(s,layer,cv){
 const P=prepTex(s);const {W:HW,H:HH}=s.hi;const W=s.W,H=s.H,N=W*H,C=s.cell;
 if(cv.width!==HW||cv.height!==HH){cv.width=HW;cv.height=HH;}
 const ctx=cv.getContext('2d');if(!P.img||P.img.width!==HW)P.img=ctx.createImageData(HW,HH);const d=P.img.data;
 // 칸 단위 값
 const Tsl=new Float32Array(N),val=new Float32Array(N);
 const vL=new Float32Array(N*4),vO=new Float32Array(N*4); // [biomass,r,g,b]
 for(let c=0;c<N;c++)Tsl[c]=C.T[c]+6.5*Math.max(0,C.elev[c]);
 if(layer==='light')for(let c=0;c<N;c++)val[c]=C.light[c]/1.3;
 else if(layer==='chem')for(let c=0;c<N;c++)val[c]=C.chem[c]/1.2;
 if(layer==='terrain')vege(s,vL,vO);
 const evap=s.evap,uvL=s.rad.uv;
 const {land,km,sh,edge,nz,cx0,cx1,wx,cy0,cy1,wy}=P;
 const bil=(arr,a,b,c2,dd,tx,ty)=>(arr[a]*(1-tx)+arr[b]*tx)*(1-ty)+(arr[c2]*(1-tx)+arr[dd]*tx)*ty;
 for(let y=0;y<HH;y++){const r0=cy0[y]*W,r1=cy1[y]*W,ty=wy[y];
  for(let x=0;x<HW;x++){const i=y*HW+x,o=i*4;const a=r0+cx0[x],b=r0+cx1[x],c2=r1+cx0[x],dd=r1+cx1[x],tx=wx[x];
   const isL=land[i]||evap;const k=km[i];let R,G,B;
   const T=bil(Tsl,a,b,c2,dd,tx,ty)-(isL&&k>0?6.5*k:0);
   if(layer==='terrain'){
    if(!isL){const q=Math.min(255,(-k/5)*255|0)*3;R=L_OCEAN[q];G=L_OCEAN[q+1];B=L_OCEAN[q+2];
     const vb=vO[a*4]*(1-tx)*(1-ty)+vO[b*4]*tx*(1-ty)+vO[c2*4]*(1-tx)*ty+vO[dd*4]*tx*ty;
     if(vb>0.03){const kk=Math.min(0.42,vb/2.4);const cc=[a,b,c2,dd],ww=[(1-tx)*(1-ty),tx*(1-ty),(1-tx)*ty,tx*ty];let sr=0,sg=0,sb=0,sw=0;for(let j=0;j<4;j++){const m=vO[cc[j]*4];if(m>0){sr+=vO[cc[j]*4+1]*ww[j];sg+=vO[cc[j]*4+2]*ww[j];sb+=vO[cc[j]*4+3]*ww[j];sw+=m*ww[j];}}if(sw>0){R+=(sr/sw-R)*kk;G+=(sg/sw-G)*kk;B+=(sb/sw-B)*kk;}}
     if(T+nz[i]<273){const ic=clamp((273-T-nz[i])/3,0,1);R+=(212-R)*ic;G+=(228-G)*ic;B+=(238-B)*ic;}
     const f=sh[i];R*=f;G*=f;B*=f;}
    else{
     if(evap&&!land[i]){R=150;G=124;B=96;}
     else{const q=clamp((T-220)/160*255,0,255)|0;R=L_LAND[q*3];G=L_LAND[q*3+1];B=L_LAND[q*3+2];}
     const vb=vL[a*4]*(1-tx)*(1-ty)+vL[b*4]*tx*(1-ty)+vL[c2*4]*(1-tx)*ty+vL[dd*4]*tx*ty;
     if(vb>0.02){const kk=Math.min(0.85,vb/0.9);const cc=[a,b,c2,dd],ww=[(1-tx)*(1-ty),tx*(1-ty),(1-tx)*ty,tx*ty];let sr=0,sg=0,sb=0,sw=0;for(let j=0;j<4;j++){const m=vL[cc[j]*4];if(m>0){sr+=vL[cc[j]*4+1]*ww[j];sg+=vL[cc[j]*4+2]*ww[j];sb+=vL[cc[j]*4+3]*ww[j];sw+=m*ww[j];}}if(sw>0){R+=(sr/sw-R)*kk;G+=(sg/sw-G)*kk;B+=(sb/sw-B)*kk;}}
     if(T+nz[i]<265){const sn=clamp((265-T-nz[i])/6,0,1);R+=(240-R)*sn;G+=(244-G)*sn;B+=(248-B)*sn;}
     const f=sh[i];R*=f;G*=f;B*=f;}
   }else{
    let q;
    if(layer==='temp'){q=clamp((T-210)/160*255,0,255)|0;R=L_TEMP[q*3];G=L_TEMP[q*3+1];B=L_TEMP[q*3+2];}
    else if(layer==='light'){q=clamp(bil(val,a,b,c2,dd,tx,ty)*255,0,255)|0;R=L_LIGHT[q*3];G=L_LIGHT[q*3+1];B=L_LIGHT[q*3+2];}
    else if(layer==='chem'){q=clamp(bil(val,a,b,c2,dd,tx,ty)*255,0,255)|0;if(isL&&!evap)q=Math.min(q,40);R=L_CHEM[q*3];G=L_CHEM[q*3+1];B=L_CHEM[q*3+2];}
    else{q=clamp(uvL*(isL?1:0.2)/1.2*255,0,255)|0;R=L_UV[q*3];G=L_UV[q*3+1];B=L_UV[q*3+2];}
    const f=0.85+0.15*sh[i];R*=f;G*=f;B*=f;
    if(edge[i]){R*=0.55;G*=0.55;B*=0.55;}
   }
   d[o]=R;d[o+1]=G;d[o+2]=B;d[o+3]=255;}}
 ctx.putImageData(P.img,0,0);
 D.lastTex={s,layer,t:s.t,cv,at:performance.now()}; // 같은 장면을 다른 곳(타임랩스 기록)이 다시 굽지 않도록
 return cv;
};
D.agentRGB=function(a,s,mode){
 if(mode==='troph'){const p=a.ph;return [60*p.wP+255*p.wC+240*p.wH,220*p.wP+150*p.wC+70*p.wH,90*p.wP+40*p.wC+120*p.wH];}
 return hslRGB(s.species[a.sp].hue,0.62,0.66);
};
D.starGlow=function(ctx,x,y,r,T){const c=D.bbRGB(T);const g=ctx.createRadialGradient(x,y,0,x,y,r*3);g.addColorStop(0,D.rgb([255,255,255]));g.addColorStop(0.25,D.rgb(c));g.addColorStop(0.45,D.rgb(c,0.35));g.addColorStop(1,D.rgb(c,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,7);ctx.fill();};

window.DRAW=D;
})();
