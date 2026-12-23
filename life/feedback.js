/* 피드백 탭: 위에는 양의 되먹임(티핑포인트), 아래에는 음의 되먹임(스스로 균형 잡기).
   생태계 탭에서 갈라져 나왔고, 기록 타임랩스도 이 화면을 씁니다. ui.js(또는 ui.en.js)의 window.EVO_FV 연결 고리를 쓴다. */
(function(){
'use strict';
const U=window.EVO_FV;if(!U)return;
const {E,esc,fx,fit,fmtP,clamp}=U;
const EN=window.EVO_LANG==='en';
const L=(ko,en)=>EN?en:ko;
const SANS='IBM Plex Sans KR, sans-serif',GOOD='#4fe3b0',BAD='#ff7a6b',COLD='#7cc0ff',IRR='#c9a7ff',DIM='rgba(255,255,255,.5)';
const Cd=t=>Math.round(t-273.15)+0+'°C',pc=m=>fx(Math.max(m,0.001)*100,m<0.1?1:0)+'%',P0=x=>Math.round(x*100)+'%';

/* ---------- 그림 공통 ---------- */
function board(cv,c0,c1){const {ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);const pl=8,X=x=>pl+x*(W-2*pl),Y=y=>21+(1-y)*(H-41);
 const bg=ctx.createLinearGradient(0,0,W,0);bg.addColorStop(0,c0+'33');bg.addColorStop(0.35,c0+'08');bg.addColorStop(0.65,c1+'08');bg.addColorStop(1,c1+'38');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 const g={ctx,W,H,X,Y};
 g.line=(f,a,b,c,w,dash)=>{ctx.strokeStyle=c;ctx.lineWidth=w||2.2;ctx.setLineDash(dash||[]);ctx.beginPath();for(let i=0;i<=60;i++){const x=a+(b-a)*i/60;i?ctx.lineTo(X(x),Y(f(x))):ctx.moveTo(X(x),Y(f(x)));}ctx.stroke();ctx.setLineDash([]);};
 g.arrow=(x,a,b,c)=>{const s=b>a?1:-1,ya=Y(a)-4*s,yb=Y(b)+8*s;ctx.strokeStyle=ctx.fillStyle=c;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(X(x),ya);ctx.lineTo(X(x),yb);ctx.stroke();ctx.beginPath();ctx.moveTo(X(x)-3.5,yb);ctx.lineTo(X(x)+3.5,yb);ctx.lineTo(X(x),yb-6*s);ctx.fill();};
 g.text=(t,px,py,al,c,font)=>{if(!t)return;ctx.font=font||'10.5px '+SANS;ctx.textAlign=al;ctx.fillStyle=c;ctx.fillText(t,px,py);};
 g.top=(a,b,c,ca,cb,cc)=>{const f='600 10.5px '+SANS;g.text(a,pl,12,'left',ca,f);g.text(b,W/2,12,'center',cb,f);g.text(c,W-pl,12,'right',cc,f);};
 g.axis=(a,b)=>{const f='9.5px '+SANS;g.text(a,pl,H-4,'left',DIM,f);g.text(b,W-pl,H-4,'right',DIM,f);};
 g.dot=(x,y,t,below)=>{const px=X(x),py=Y(y);ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px,py,5,0,7);ctx.fill();ctx.stroke();if(!t)return;
  ctx.font='600 11.5px '+SANS;const w=ctx.measureText(t).width,tx=clamp(px,pl+w/2,W-pl-w/2),ty=below?py+17:py-9;ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(2,5,10,.85)';ctx.strokeText(t,tx,ty);ctx.fillText(t,tx,ty);};
 return g;}

/* ---------- 양의 되먹임 그림 ---------- */
// 온도: 가로는 햇빛(왼쪽이 어두움), 세로는 기온. 아래 가지 = 눈덩이, 가운데 = 온화한 바다, 위 = 폭주 온실
function drawTemp(cv,o){const g=board(cv,'#6eb4ff',BAD),{ctx,X,Y}=g,xc=0.27,xm=0.5,xh=0.73,xb=0.6;
 const mid=x=>{const u=(x-xc)/(xh-xc);return 0.5+(u-0.5)*0.1-0.09*Math.pow(1-u,6)+0.09*Math.pow(u,6);},lo=x=>0.04+0.05*x/xm+0.05*Math.pow(x/xm,6),hi=x=>0.9+0.06*(x-xb)/(1-xb);
 if(o.off)ctx.globalAlpha=0.35;
 g.line(lo,0,xm,COLD);g.line(mid,xc,xh,GOOD);g.line(hi,xb,1,BAD);
 g.arrow(xc,mid(xc),lo(xc),COLD);g.arrow(xm,lo(xm),mid(xm),'rgba(255,255,255,.4)');g.arrow(xh,mid(xh),hi(xh),BAD);
 g.top(L('눈덩이 행성','Snowball'),L('온화한 바다','Mild ocean'),L('폭주 온실','Runaway'),COLD,GOOD,'#ff9a8d');
 if(!o.on){g.text(o.pc,X(xc)-7,Y(0.27),'right',COLD);g.text(o.ph,X(xh)+7,Y(0.68),'left','#ff9a8d');}if(o.on<0)g.text(o.pu,X(xm)+7,Y(0.25),'left','rgba(255,255,255,.75)');
 g.axis(L('← 햇빛·온실기체 감소','← less sun / greenhouse gas'),L('햇빛·온실기체 증가 →','more sun / greenhouse gas →'));ctx.globalAlpha=1;if(o.off)return;
 const a=o.mc==null?0.6:o.mc,b=o.mh==null?1.5:o.mh; // 두 문턱까지 남은 햇빛의 비율로 자리를 정합니다
 const x=o.on>0?0.9:o.on<0?(o.up==null?0.04:clamp(xm-o.up*0.6,0.04,xm)):xc+(xh-xc)*clamp(a/Math.max(1e-6,a+b),0,1);g.dot(x,(o.on>0?hi:o.on<0?lo:mid)(x),o.now,o.on>0);}
// 나머지: 위 가지 = 좋은 상태, 아래 가지 = 넘어간 상태. xT = 넘어가는 문턱, xR = 되돌아오는 문턱
function drawFold(cv,o){const c1=o.irr?IRR:BAD,g=board(cv,GOOD,c1),{ctx,X,Y}=g;
 const up=x=>0.93-0.2*Math.pow(x/o.xT,3),dn=x=>0.06+0.2*Math.pow((1-x)/(1-o.xR),3);
 if(o.off)ctx.globalAlpha=0.4;
 g.line(up,0,o.xT,GOOD);g.line(dn,o.xR,1,c1);
 if(!o.irr){ctx.setLineDash([3,3]);ctx.strokeStyle='rgba(255,255,255,.3)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X(o.xT),Y(up(o.xT)));ctx.bezierCurveTo(X(o.xT),Y(0.5),X(o.xR),Y(0.5),X(o.xR),Y(dn(o.xR)));ctx.stroke();ctx.setLineDash([]);
  g.arrow(o.xR,dn(o.xR),up(o.xR),'rgba(255,255,255,.45)');g.text(o.tR,X(o.xR)-6,Y(0.36),'right','rgba(255,255,255,.7)');}
 g.arrow(o.xT,up(o.xT),dn(o.xT),c1);g.text(o.tT,X(o.xT)+7,Y(0.5),'left',c1);
 g.top(o.lab[0],'',o.lab[1],GOOD,'',c1);g.axis(o.ax[0],o.ax[1]);ctx.globalAlpha=1;if(o.off)return;
 const x=o.on?clamp(o.x,o.xR,1):clamp(o.x,0,o.xT);g.dot(x,(o.on?dn:up)(x),o.now,!o.on);}

/* ---------- 음의 되먹임 그림 ---------- */
function drawPred(cv,o){const g=board(cv,GOOD,'#ffb36b'),{ctx,X,Y}=g,N=12,f=x=>{const n=x*N;return 0.9*n*n/(n*n+9);};if(o.off)ctx.globalAlpha=0.4;
 g.line(()=>0.45,0,3/N,'rgba(255,255,255,.25)',1,[3,3]);g.line(f,0,1,'#ffb36b');g.arrow(3/N,0.45,0.02,'rgba(255,255,255,.35)');g.text(L('3무리면 절반','half at 3 groups'),X(3/N)+7,Y(0.12),'left','rgba(255,255,255,.7)');
 g.top(L('드묾: 숨어서 늘어남 →','Rare: hides, grows →'),'',L('← 흔함: 먹혀서 줄어듦','← Common: eaten, shrinks'),GOOD,'','#ffb36b');g.axis(L('먹이 종의 무리 수 0','prey groups 0'),L('12무리 이상','12 or more'));ctx.globalAlpha=1;if(o.off)return;
 const q=clamp(1-o.refuge,0,0.985),x=clamp(3*Math.sqrt(q/(1-q))/N,0,1);g.dot(x,f(x),L('사냥 성공 ×','hunt success ×')+fx(q,2),f(x)>0.62);}
function drawJC(cv,o){const g=board(cv,GOOD,'#ffb36b'),{ctx,X,Y}=g,f=x=>0.04+0.85*Math.max(0,x-0.15)/0.85;if(o.off)ctx.globalAlpha=0.4;
 g.line(f,0,0.15,GOOD);g.line(f,0.15,1,'#ffb36b');ctx.strokeStyle='rgba(255,255,255,.35)';ctx.setLineDash([3,3]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X(0.15),Y(0));ctx.lineTo(X(0.15),Y(0.9));ctx.stroke();ctx.setLineDash([]);
 g.text(L('15%부터 병이 퍼짐','disease starts at 15%'),X(0.15)+6,Y(0.72),'left','rgba(255,255,255,.7)');
 g.top(L('드묾: 병 없음','Rare: no disease'),'',L('← 흔함: 병·천적으로 줄어듦','← Common: disease cuts it back'),GOOD,'','#ffb36b');g.axis(L('가장 흔한 종의 비율 0%','share of the top species 0%'),'100%');ctx.globalAlpha=1;if(o.off)return;
 const x=clamp(o.sh,0,1);g.dot(x,f(x),P0(x),x>0.8);}
function drawRec(cv,o){const g=board(cv,'#ffb36b',GOOD),{X,Y}=g,f=x=>0.12+0.72*x;
 g.line(()=>0.48,0,1,'rgba(255,255,255,.25)',1,[3,3]);g.text(L('생산력 ×1','productivity ×1'),g.W-8,Y(0.48)+12,'right','rgba(255,255,255,.6)');g.line(f,0,1,GOOD);
 g.text('×0.8',X(0),Y(f(0))+13,'left','#ffb36b');g.text('×1.2',X(1),Y(f(1))+13,'right',GOOD);
 g.top(L('분해자 부족: 묻힘','Few decomposers: buried'),'',L('분해자 충분: 되돌아옴','Enough: nutrients return'),'#ffb36b','',GOOD);g.axis(L('재순환 0%','recycling 0%'),'100%');
 const x=clamp(o.rec,0,1);g.dot(x,f(x),P0(x));}
// 풍화는 약 10°C마다 e배 빨라집니다. 화산이 내는 양과 만나는 기온이 균형점입니다
function drawWea(cv,o){const g=board(cv,COLD,'#ffb36b'),{ctx,X,Y}=g,R=22,f=x=>{const r=o.wr*Math.exp((x-0.5)*2*R/10);return 0.04+0.88*r/(1+r);};if(o.off)ctx.globalAlpha=0.4;
 g.line(()=>0.48,0,1,BAD,1.6,[4,3]);g.line(f,0,1,GOOD);g.text(L('화산이 내는 CO₂','CO₂ from volcanoes'),X(0),Y(0.48)-5,'left','#ff9a8d');g.text(L('풍화로 묻히는 CO₂','CO₂ buried by weathering'),X(1),Y(0.48)+13,'right',GOOD);
 g.top(L('추움: CO₂가 쌓여 더워짐 →','Cold: CO₂ builds up, warms →'),'',L('← 더움: CO₂가 묻혀 식음','← Hot: CO₂ buried, cools'),COLD,'','#ffb36b');ctx.globalAlpha=1;if(o.off)return;
 g.axis(Cd(o.T-R),Cd(o.T+R));const xe=0.5-10*Math.log(o.wr)/(2*R);
 if(Math.abs(xe-0.5)>0.05&&xe>0.03&&xe<0.97){ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(X(xe),Y(0.48),4,0,7);ctx.stroke();}
 g.dot(0.5,f(0.5),Cd(o.T),f(0.5)<0.45);}

/* ---------- 카드 내용 ---------- */
function positives(){const S=U.S,T=S.tip,rk=E.tipRisk(S),so=T.soil,eu=T.eux,co=T.col,tc=T.cold,th=T.hot,out=[];
 const st=(r,pre)=>pre?[L('대기','Standby'),'mut']:r.on?[L('넘어감','Crossed'),'bad']:r.v>0.85?[L('위험','Danger'),'bad']:r.v>0.6?[L('주의','Caution'),'warn']:[L('안전','Safe'),'good'];
 if(tc&&th){const mc=E.tipMargin(tc),mh=E.tipMargin(th,1),up=tc.melt>0?Math.max(0,tc.melt/tc.now-1):null,off=!tc.ok&&!tc.on&&!th.on;
  const hot=rk.hot.v>rk.cold.v,v=Math.max(rk.hot.v,rk.cold.v);
  const b=th.on?[L('폭주 온실 · 되돌릴 수 없음','Runaway · irreversible'),'tip']:tc.on?[L('눈덩이 상태','Snowball state'),'bad']:off?[L('대기','Standby'),'mut']:v>0.6?[(hot?L('더운 쪽 ','Hot side: '):L('추운 쪽 ','Cold side: '))+(v>0.85?L('위험','danger'):L('주의','caution')),v>0.85?'bad':'warn']:[L('안전','Safe'),'good'];
  const val=th.on?[L('폭주 온실로 넘어가 바다가 모두 사라졌습니다.','It crossed into a runaway greenhouse and the oceans are gone.')]:off?[L('바다가 없어서 어느 쪽으로도 넘어가지 않습니다.','No ocean, so it cannot cross on either side.')]:[
   tc.on?(up==null?L('← 얼어붙음: 햇빛이 2.5배로 늘어도 녹지 않습니다.','← Frozen: would not melt even with 2.5 times the sunlight.'):L(`← 얼어붙음: 햇빛이 ${pc(up)} 늘거나 온실기체가 그만큼 쌓여야 녹습니다.`,`← Frozen: melts only if sunlight rises ${pc(up)} or greenhouse gases build up to match.`))
    :mc==null?L('← 눈덩이: 햇빛이 60% 줄어도 얼지 않습니다.','← Snowball: would not freeze even with 60% less sunlight.'):L(`← 눈덩이: 햇빛이 ${pc(mc)} 줄면 넘어갑니다 (문턱 약 ${Cd(tc.T)}).`,`← Snowball: crosses if sunlight drops ${pc(mc)} (threshold about ${Cd(tc.T)}).`),
   mh==null?L('→ 폭주 온실: 햇빛이 2.5배가 되어도 끓지 않습니다.','→ Runaway: would not boil even with 2.5 times the sunlight.'):L(`→ 폭주 온실: 햇빛이 ${pc(mh)} 늘면 넘어갑니다 (문턱 약 ${Cd(th.T)}).`,`→ Runaway: crosses if sunlight rises ${pc(mh)} (threshold about ${Cd(th.T)}).`),
   ...(th.moist>0.01?[L(`→ 바다가 새는 중입니다 (잃은 물 ${P0(Math.min(1,th.moist))}).`,`→ The ocean is leaking away (${P0(Math.min(1,th.moist))} of the water lost).`)]:[])];
  out.push({n:L('온도 (눈덩이 행성 ↔ 폭주 온실)','Temperature (snowball ↔ runaway greenhouse)'),b,val,draw:drawTemp,o:{mc,mh,up,on:th.on?1:tc.on?-1:0,off,now:Cd(tc.Ts),pc:mc==null?'':'−'+pc(mc),ph:mh==null?'':'+'+pc(mh),pu:up==null?'':'+'+pc(up)},
   loops:[L('추워짐 → 얼음이 늘어남 → 햇빛을 더 반사함 → 더 추워짐','Colder → more ice → more sunlight reflected → colder still'),L('더워짐 → 수증기가 늘어남 → 열을 더 가둠 → 더 더워짐','Warmer → more water vapour → more heat trapped → warmer still')],
   d:L('눈덩이는 처음 밝기로 돌아와도 녹지 않고, 화산 CO₂가 수백만 년 넘게 쌓여야 녹습니다. 지구도 약 7억 년 전에 겪었습니다. 폭주 온실은 바다가 끓을 때까지 멈추지 않고 되돌릴 수 없습니다. 금성이 이렇게 물을 잃었다는 설명이 유력합니다. 햇빛 여유는 지금 대기가 그대로일 때의 값입니다.','A snowball does not melt when sunlight returns to its old level; volcanic CO₂ has to build up for millions of years first. Earth went through this about 700 million years ago. A runaway greenhouse does not stop until the oceans boil, and there is no way back. This is the leading explanation for how Venus lost its water. The sunlight margins assume the present atmosphere.')});}
 out.push({n:L('대산화 사건','Great Oxidation Event'),b:T.goe.done?[L('넘어감 · 되돌릴 수 없음','Crossed · irreversible'),'tip']:st(rk.goe,false),val:[T.goe.done?(T.goe.y!=null?L(`${E.fmtYears(T.goe.y)}에 일어났습니다. 지금 산소는 ${fmtP(S.atm.O2)}입니다.`,`Happened at ${E.fmtYears(T.goe.y)}. Oxygen is now ${fmtP(S.atm.O2)}.`):L(`처음부터 산소가 있는 대기입니다 (${fmtP(S.atm.O2)}).`,`The air had oxygen from the start (${fmtP(S.atm.O2)}).`)):L(`산소 ${fmtP(S.atm.O2)}, 문턱은 1 mbar입니다.`,`Oxygen is ${fmtP(S.atm.O2)}; the threshold is 1 mbar.`)],
  draw:drawFold,o:{irr:1,xT:0.62,xR:0,x:T.goe.done?0.85:Math.min(0.6,S.atm.O2/E.TIP.goe*0.62),on:T.goe.done,lab:[L('환원 대기','Reducing air'),L('산화 대기','Oxidizing air')],tT:'1 mbar',ax:[L('← 산소가 먹혀 없어짐','← oxygen used up'),L('산소가 쌓임 →','oxygen builds up →')],now:fmtP(S.atm.O2)},
  loops:[L('산소가 쌓임 → 오존층이 생김 → 산소가 더 오래 남음 → 산소가 더 쌓임','Oxygen builds up → an ozone layer forms → oxygen lasts longer → more builds up')],
  d:L('광합성 산소가 화산 기체 같은 환원성 물질이 감당할 수 있는 양을 넘으면 일어납니다. 메탄이 사라져 행성이 식습니다. 지구에서는 약 24억 년 전에 일어났고, 이후 산소 없는 대기로 돌아간 적이 없습니다.','It happens once photosynthetic oxygen exceeds what reducing substances such as volcanic gases can absorb. Methane disappears and the planet cools. On Earth this was about 2.4 billion years ago, and the air has never gone back to being oxygen-free.')});
 out.push({n:L('토양–식생 (녹화 ↔ 사막화)','Soil–vegetation (greening ↔ desertification)'),b:st(rk.soil,so.state==='none'),val:[so.state==='none'?L(`토양 발달 ${P0(S.humMean)}. 아직 녹지 체계가 없습니다.`,`Soil development ${P0(S.humMean)}. No green system yet.`):so.state==='desert'?L(`녹지 ${P0(so.gf)}. 최고치(${P0(so.peak)})의 80%를 넘어야 되살아납니다.`,`Green cover ${P0(so.gf)}. It recovers only above 80% of its peak (${P0(so.peak)}).`):L(`녹지 ${P0(so.gf)}. 최고치(${P0(so.peak)})의 45% 아래로 줄면 넘어갑니다.`,`Green cover ${P0(so.gf)}. It crosses below 45% of its peak (${P0(so.peak)}).`)],
  draw:drawFold,o:{xT:0.55,xR:0.2,x:1-so.gf/Math.max(1e-6,so.peak),on:so.state==='desert',off:so.state==='none',lab:[L('녹지','Green'),L('사막','Desert')],tT:L('최고치의 45%','45% of peak'),tR:'80%',ax:[L('← 식생이 늘어남','← more vegetation'),L('식생이 줄어듦 →','less vegetation →')],now:P0(so.gf)},
  loops:[L('식생이 줄어듦 → 비가 흙을 씻어 냄 → 뿌리내리기 어려워짐 → 식생이 더 줄어듦','Vegetation thins → rain washes soil away → plants struggle to root → it thins further')],
  d:L('식물은 흙을 만들고 흙은 식물을 키웁니다. 맨땅에서는 식물이 절반의 힘밖에 못 내 다시 자리 잡기 어렵습니다. 사하라가 약 5천 년 전 초원에서 사막으로 빠르게 바뀐 것이 대표적인 예입니다.','Plants make soil and soil grows plants. On bare ground plants work at only half strength and struggle to return. The Sahara\u2019s rapid change from grassland to desert about 5,000 years ago is a classic example.')});
 out.push({n:L('해양 황화','Ocean euxinia'),b:st(rk.eux,!eu.armed),val:[!eu.armed?L(`산소가 적은 시대라 깊은 바다는 원래 무산소입니다(정상). 대기 산소가 50 mbar를 넘으면 감시를 시작합니다 (지금 ${fmtP(S.atm.O2)}).`,`In a low-oxygen era the deep ocean is naturally anoxic (normal). Monitoring starts once oxygen exceeds 50 mbar (now ${fmtP(S.atm.O2)}).`):eu.on?L(`산소 부족 지수 ${fx(eu.D,2)}. 0.5 아래로 내려와야 회복됩니다.`,`Oxygen-deficit index ${fx(eu.D,2)}. It recovers only below 0.5.`):L(`산소 부족 지수 ${fx(eu.D,2)}. 1을 넘으면 넘어갑니다.`,`Oxygen-deficit index ${fx(eu.D,2)}. It crosses above 1.`)],
  draw:drawFold,o:{xT:1/1.6,xR:0.5/1.6,x:eu.D/1.6,on:eu.on,off:!eu.armed,lab:[L('산소 바다','Oxic ocean'),L('황화 바다','Euxinic ocean')],tT:L('지수 1','index 1'),tR:'0.5',ax:[L('← 산소가 넉넉함','← plenty of oxygen'),L('산소가 부족함 →','oxygen runs short →')],now:fx(eu.D,2)},
  loops:[L('산소가 부족해짐 → 황산염 환원균이 늘어남 → 황화수소가 산소를 빼앗음 → 산소가 더 부족해짐','Oxygen runs short → sulfate-reducing bacteria spread → hydrogen sulfide takes oxygen → even less oxygen')],
  d:L('영양분이 넘치고 수온이 빨리 오르면 바닷속 산소 소비가 공급을 넘습니다. 페름기 말 대멸종(약 2.5억 년 전)의 유력한 원인 중 하나입니다.','When nutrients overflow and the water warms quickly, oxygen use in the sea outpaces supply. It is one of the leading causes of the end-Permian mass extinction (about 250 million years ago).')});
 const cr=Math.round(co.R*100);
 out.push({n:L('생태계 붕괴','Ecosystem collapse'),b:st(rk.col,!co.armed),val:[!co.armed?L(`생태계가 아직 성숙하지 않았습니다 (회복력 ${cr}점, 50점이 되면 감시 시작).`,`The ecosystem is not mature yet (resilience ${cr}; monitoring starts at 50).`):co.on?L(`회복력 ${cr}점. 45점을 넘어야 회복됩니다.`,`Resilience ${cr}. It recovers only above 45.`):L(`회복력 ${cr}점. 20점 아래로 떨어지면 무너집니다.`,`Resilience ${cr}. It collapses below 20.`)],
  draw:drawFold,o:{xT:0.8,xR:0.55,x:1-co.R,on:co.on,off:!co.armed,lab:[L('건강','Healthy'),L('붕괴','Collapsed')],tT:L('20점','20'),tR:L('45점','45'),ax:[L('← 회복력이 높음','← high resilience'),L('회복력이 낮음 →','low resilience →')],now:L(cr+'점',''+cr)},
  loops:[L('종이 사라짐 → 분해·생산이 줄어듦 → 영양분 순환이 끊김 → 종이 더 사라짐','Species vanish → less production and decay → the nutrient cycle breaks → more species vanish')],
  d:L('바닥나면 생산력이 20% 줄고, 회복력은 아주 천천히(수천만 년) 돌아옵니다. 대멸종 뒤 생태계가 회복되는 데 1천만 년 가까이 걸렸던 것과 같습니다.','When it bottoms out, productivity falls 20%, and resilience returns only very slowly (tens of millions of years). Real ecosystems took nearly 10 million years to recover after mass extinctions.')});
 return out;}
function negatives(){const S=U.S,g=S.reg,T=S.tip,e=S.eco,top=e&&e.list?e.list.reduce((a,b)=>!a||b.n>a.n?b:a,null):null,sh=top?top.n/Math.max(1,S.agents.length):0,ns=e&&e.list?e.list.length:0;
 const pred=!!(e&&e.links&&e.links.length),gone=!!(T.hot&&T.hot.on)||S.oceanFrac<=0.02,wr=clamp(g.wr||1,0.02,50),idle=[L('쉬는 중','Idle'),'mut'],works=[L('작동 중','Working'),'good'];
 return [{n:L('포식–피식 조절','Predator–prey regulation'),b:pred?works:idle,val:[pred?L(`먹이가 드물어서 사냥이 평균 ${P0(g.refuge)} 어려워졌습니다.`,`Prey scarcity makes hunting ${P0(g.refuge)} harder on average.`):L('아직 포식이 없습니다.','There is no predation yet.')],draw:drawPred,o:{refuge:g.refuge,off:!pred},
   loops:[L('먹이가 줄어듦 → 드문 먹이는 찾기 어려워짐 → 포식자가 굶주림 → 먹이가 회복됨','Prey declines → rare prey are hard to find → predators starve → prey recovers')],
   d:L('포식자는 흔한 먹이를 주로 먹고, 드문 먹이는 찾기 어렵습니다(홀링 3형 반응). 그래서 포식자가 먹이를 완전히 없애기 어렵습니다.','Predators mostly eat common prey and have trouble finding rare prey (Holling type III response), so they can hardly wipe out their prey.')},
  {n:L('흔한 종 견제','Checking common species'),b:ns>=3?(sh>0.15?works:idle):idle,val:[L(`가장 흔한 종이 ${P0(sh)}를 차지합니다. 병으로 한 단계마다 평균 ${fx(g.jc*100,2)}%가 더 죽습니다.`,`The top species holds ${P0(sh)}. Disease kills an extra ${fx(g.jc*100,2)}% per step on average.`)],draw:drawJC,o:{sh,off:ns<3},
   loops:[L('한 종이 너무 흔해짐 → 전용 병원체·천적이 퍼짐 → 그 종이 줄어듦 → 다른 종이 자리를 얻음','One species gets too common → its pathogens and enemies spread → it declines → others gain room')],
   d:L('종이 셋 이상일 때, 전체의 15%를 넘게 차지하는 종은 넘는 만큼 병으로 더 죽습니다(얀젠–코넬 효과). 열대우림에 수많은 나무 종이 공존하는 이유 중 하나입니다.','With three or more species, any species above 15% of the total suffers extra disease in proportion to the excess (Janzen–Connell effect). It is one reason countless tree species coexist in rainforests.')},
  {n:L('영양분 재순환','Nutrient recycling'),b:ns?works:idle,val:[L(`죽은 유기물의 ${P0(g.rec)}가 되돌아와 생산력이 ×${fx(g.nut*(T.col.on?0.8:1),2)}입니다.`,`${P0(g.rec)} of dead matter is returned, so productivity is ×${fx(g.nut*(T.col.on?0.8:1),2)}.`)],draw:drawRec,o:{rec:g.rec},
   loops:[L('생산자가 늘어남 → 죽은 유기물이 쌓임 → 분해자가 영양분을 되돌림 → 생산자가 그만큼만 더 자람','Producers increase → dead matter piles up → decomposers return nutrients → producers grow only that much more')],
   d:L('재순환이 높을수록 생산자가 쓸 인·질소가 많아집니다. 분해자가 사라지면 영양분이 묻혀 버립니다.','The more is recycled, the more phosphorus and nitrogen producers can use. Without decomposers, nutrients get buried.')},
  {n:L('풍화 온도조절','Weathering thermostat'),b:gone?idle:works,val:[gone?L('바다가 없어 CO₂를 묻을 수 없습니다.','With no ocean, CO₂ cannot be buried.'):L(`풍화가 화산 CO₂의 ${fx(wr*100,0)}%를 묻고 있습니다. 토양이 풍화를 ×${fx(g.bw,2)} 빠르게 합니다.`,`Weathering buries ${fx(wr*100,0)}% of the CO₂ supplied. Soil speeds it up ×${fx(g.bw,2)}.`)],draw:drawWea,o:{wr,T:T.cold&&T.cold.Ts||S.clim.Ts,off:gone},
   loops:[L('행성이 따뜻해짐 → 비·뿌리가 암석을 더 빨리 녹임 → CO₂가 바다에 묻힘 → 행성이 식음','The planet warms → rain and roots dissolve rock faster → CO₂ is buried in the sea → the planet cools')],
   d:L('두 선이 만나는 곳이 기온의 균형점입니다. 수십만~수백만 년에 걸쳐 작동하는 지구의 온도조절기입니다. 데본기 숲이 퍼진 뒤에는 풍화가 빨라져 CO₂가 크게 줄고 빙하기가 왔습니다.','The two lines meet at the balance temperature. This is Earth\u2019s thermostat, working over hundreds of thousands to millions of years. After Devonian forests spread, faster weathering cut CO₂ sharply and an ice age followed.')}];}

/* ---------- 화면 ---------- */
const NOTE=L('<p><b>음의 되먹임과 양의 되먹임</b> — 온도조절기처럼 "너무 뜨거우면 끕니다"는 고리가 음의 되먹임(균형), 마이크 하울링처럼 "커질수록 더 커집니다"는 고리가 양의 되먹임(티핑)입니다. 실제 생태계는 둘이 함께 작동합니다.</p><p><b>이력 현상</b> — 상태가 지금 조건뿐 아니라 지나온 길에도 달려 있는 현상. 그림에서 위쪽 길(좋은 상태)은 오른쪽 문턱에서 끊기고, 아래쪽 길(나쁜 상태)은 왼쪽 문턱까지 이어집니다. 그래서 같은 조건이라도 어느 길에 있느냐에 따라 상태가 다르고, 한 번 떨어지면 조건을 문턱 조금 아래로 되돌리는 것만으로는 회복되지 않습니다.</p>',
 '<p><b>Negative and positive feedback</b> — a loop like a thermostat ("too hot, switch off") is negative feedback (balance); a loop like microphone howl ("the bigger it gets, the bigger it grows") is positive feedback (tipping). Real ecosystems run on both.</p><p><b>Hysteresis</b> — when the state depends not only on current conditions but on the path taken. In the diagram, the upper path (good state) breaks off at the right threshold and the lower path (bad state) continues to the left threshold. So under the same conditions the state differs by path, and once fallen, easing conditions just below the threshold is not enough to recover.</p>');
const card=(o,s,i)=>`<div class="fbc"><div class="gh"><span class="sgn ${s?'pos':'neg'}">${s?'+':'−'}</span><b>${o.n}</b><span class="tbad ${o.b[1]}">${o.b[0]}</span></div><canvas class="fbg" data-i="${i}" role="img" aria-label="${esc(o.n+': '+o.val.join(' '))}" width="10" height="10"></canvas>${o.val.map(v=>`<div class="fbv">${esc(v)}</div>`).join('')}${o.loops.map(l=>`<div class="loop">${l.split(' → ').map(x=>`<span>${esc(x)}</span>`).join('<i>→</i>')}<i>${s?'↻':'⇄'}</i></div>`).join('')}<small>${o.d}</small></div>`;
function pane(P,force){const S=U.S;if(!S||!S.tip||!S.reg){P.innerHTML='';return;}
 if(force||!P.querySelector('.fbPos')){
  P.innerHTML=`<details class="fbk" data-fb="tip" open><summary>${L('양의 되먹임 — 티핑포인트','Positive feedback — tipping points')}</summary><p class="note" style="margin-top:0">${L('문턱을 넘으면 변화가 스스로를 키워 다른 상태로 굴러떨어집니다. 되돌아오려면 넘어간 문턱보다 훨씬 좋은 조건이 필요합니다(이력 현상). 흰 점이 지금 위치입니다.','Past a threshold, change feeds on itself and the system tumbles into another state. Getting back needs conditions far better than the threshold that was crossed (hysteresis). The white dot is the current position.')}</p><div class="fbPos"></div></details>
  <details class="fbk" data-fb="bal" open><summary>${L('음의 되먹임 — 스스로 균형 잡기','Negative feedback — self-balancing')}</summary><p class="note" style="margin-top:0">${L('한쪽으로 치우치면 거꾸로 밀어내는 고리입니다. 흔들려도 원래 상태로 돌아오게 합니다. 흰 점이 지금 위치입니다.','Loops that push back when things lean one way, bringing the system back after a disturbance. The white dot is the current position.')}</p><div class="fbNeg"></div></details>
  <details class="det"><summary>${L('되먹임과 이력 현상이란','What feedback and hysteresis mean')}</summary><div class="note" style="line-height:1.65">${NOTE}</div></details>`;
  let fo={};try{fo=JSON.parse(localStorage.getItem('evo-fb')||'{}')||{};}catch(_){}
  P.querySelectorAll('details.fbk').forEach(d=>{if(fo[d.dataset.fb]===0)d.open=false;d.ontoggle=()=>{fo[d.dataset.fb]=d.open?1:0;try{localStorage.setItem('evo-fb',JSON.stringify(fo));}catch(_){}if(d.open&&P._fb)P._fb();};});}
 const A=[['.fbPos',positives(),1],['.fbNeg',negatives(),0]];
 for(const [q,l,s] of A)P.querySelector(q).innerHTML=l.map((o,i)=>card(o,s,i)).join('');
 (P._fb=()=>{for(const [q,l] of A){const b=P.querySelector(q);if(b&&b.closest('details').open)l.forEach((o,i)=>o.draw(b.querySelector(`[data-i="${i}"]`),o.o));}})();}
window.EVO_FB={pane};
})();
