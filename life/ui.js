// 화면 v2: 설정 단계 + 시뮬레이션 관측 + 종 상세·조작 + 튜토리얼
'use strict';
{
const E=window.EVO,D=window.DRAW,G=E.GENES,NG=E.NG,GI=E.GI;const LANG=E.LANG,EN=LANG==='en';
const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=E.clamp;
const DPR=()=>Math.min(2,window.devicePixelRatio||1);
const fx=(v,d)=>Number(v).toFixed(d);
const fpct=v=>v<0.001?fx(v,5):v<0.01?fx(v,4):v<1?fx(v,3):v<10?fx(v,2):fx(v,1);
function fmtGyr(v){if(EN)return v<1?fx(v*1000,v<0.1?1:0)+' Myr':fx(v,v<10?2:1)+' Gyr';return v<0.1?Math.round(v*1000)/100+'억 년':(v*10<10?fx(v*10,1):Math.round(v*10))+'억 년';}

/* ================= 설정 정의 (x: 상호작용) ================= */
const STAR_P=[
 {k:'mass',n:'질량',min:0.08,max:8,log:1,d:'태양 질량(M☉) 기준',f:v=>fx(v,v<1?2:1)+' M☉',x:[['star.age0','무거울수록 수명이 짧아 생명이 진화할 시간이 부족합니다'],['pigment','별 온도 → 빛의 색 → 유리한 광합성 색소'],['planet.a','광도에 따라 생명 가능 지대 거리가 달라집니다'],['star.flare','가벼운 적색왜성은 플레어가 잦습니다'],['planet.lock','가벼운 별 가까이에선 조석 고정이 흔합니다']]},
 {k:'age0',n:'생명이 시작될 때 별의 나이',min:0.01,max:14,log:1,d:'젊은 별은 더 어둡고(태양은 처음에 지금의 약 70%), 늙을수록 밝아집니다',f:v=>fmtGyr(v),x:[['star.mass','수명보다 늦으면 이미 거성이 되어 있습니다'],['planet.co2','별이 밝아지면 행성이 뜨거워집니다 — 풍화가 CO₂를 줄여 일부 상쇄']]},
 {k:'metal',n:'금속 함량 [Fe/H]',min:-1,max:0.5,d:'무거운 원소 비율(로그, 태양=0)',f:v=>(v>=0?'+':'')+fx(v,2),x:[['chemo','열수구 화학에너지↑']]},
 {k:'flare',n:'플레어 활동',min:0,max:1,d:'갑작스러운 자외선·입자 폭발. 질량을 바꾸면 자동으로 맞춰집니다',f:v=>Math.round(v*100)+'%',x:[['planet.mag','자기장이 막아 줍니다'],['radres','방사선 내성이 필요'],['planet.pres','대기를 조금씩 깎아냅니다']]},
];
const PLANET_G=[
 {g:'궤도와 자전',items:[
  {k:'a',n:'궤도 반지름',min:0.01,max:30,log:1,d:'항성과의 평균 거리(지구=1 AU). 받는 빛은 거리의 제곱에 반비례',f:v=>fx(v,v<0.1?3:2)+' AU',x:[['star.mass','별 광도에 따라 받는 빛이 다릅니다'],['planet.lock','가까우면 조석 고정'],['planet.co2','온실효과와 함께 표면 온도를 정합니다']]},
  {k:'ecc',n:'궤도 이심률',min:0,max:0.8,d:'0은 원, 클수록 찌그러진 타원',f:v=>fx(v,3),x:[['ttol','일 년 내 온도 변화↑ → 넓은 내성 필요']]},
  {k:'lock',n:'조석 고정',tog:1,d:'항상 한쪽 면만 별을 향합니다. 낮 쪽은 뜨겁고 밤 쪽은 얼어붙습니다',x:[['planet.pres','두꺼운 대기가 밤 쪽으로 열을 나릅니다'],['topt','낮·밤 경계(명암 경계)가 살기 좋습니다']]},
  {k:'tilt',n:'자전축 기울기',min:0,max:90,d:'계절의 세기. 0°는 계절이 없고, 90°는 극지방이 반년씩 낮과 밤',f:v=>fx(v,1)+'°',x:[['ttol','계절 변화↑ → 넓은 내성 필요'],['thermo','항온성이 유리해집니다']]},
  {k:'rot',n:'자전 주기(하루 길이)',min:2,max:5000,log:1,d:'하루가 길수록 낮과 밤의 온도 차가 커집니다',f:v=>v<48?fx(v,1)+' 시간':fx(v/24,1)+' 일',x:[['ttol','하루가 길면 일교차↑']]},
 ]},
 {g:'행성 본체',items:[
  {k:'mass',n:'질량',min:0.05,max:15,log:1,d:'지구 질량(M⊕) 기준',f:v=>fx(v,2)+' M⊕',x:[['planet.pres','무거우면 대기를 잘 붙잡습니다'],['skeleton','중력↑ → 육상 생물에 강한 골격 필요']]},
  {k:'mag',n:'자기장 세기',min:0,max:5,d:'지구=1. 항성풍·우주선을 막습니다',f:v=>fx(v,2)+'×',x:[['radres','입자 방사선 차단'],['planet.pres','대기 유출을 막습니다']]},
  {k:'volc',n:'화산·지각 활동',min:0,max:3,d:'열수구 화학에너지와 CO₂ 방출의 근원',f:v=>fx(v,2)+'×',x:[['planet.co2','CO₂ 공급 → 온난화'],['chemo','열수구 에너지'],['planet.o2','환원성 기체가 산소를 소모합니다']]},
  {k:'moon',n:'위성 조석 세기',min:0,max:3,d:'큰 위성이 일으키는 밀물·썰물의 세기(지구=1, 갓 생긴 달은 더 가까워 2 이상). 넓은 조간대가 생겨 물에서 뭍으로 올라가기 쉬워지고, 위성이 자전축의 흔들림을 잡아 계절이 안정됩니다',f:v=>fx(v,2)+'×',x:[['habitat','조간대가 넓을수록 해안에서 반쯤만 적응해도 삽니다'],['ttol','위성이 약하면 자전축이 요동쳐 계절 변화↑'],['planet.tilt','자전축 기울기를 붙잡아 줍니다']]},
 ]},
 {g:'대기',items:[
  {k:'pres',n:'지표 기압',min:0.001,max:200,log:1,d:'모든 기체를 합친 총 기압(지구=1 bar). 아래 기체 비율은 이 총량을 나눠 가지며, 각 기체의 부분 압력 = 비율 × 총 기압',f:v=>(v<0.01?v.toExponential(1):v<10?fx(v,2):fx(v,0))+' bar',x:[['planet.co2','기압이 높을수록 온실효과↑'],['radres','두꺼운 대기가 방사선을 막습니다'],['photo','너무 두꺼우면 빛이 줄어듭니다'],['planet.ocean','기압이 물의 끓는점을 정합니다']]},
  {k:'co2',n:'이산화탄소',min:0.0001,max:100,log:1,d:'대표 온실기체이자 광합성 재료. 오른쪽 값은 비율 · 부분 압력',f:v=>fpct(v)+'% · '+gasP(v),x:[['photo','광합성 재료'],['planet.volc','화산이 공급하고 암석 풍화가 흡수'],['planet.ocean','너무 뜨거우면 바다가 증발(폭주 온실)']]},
  {k:'ch4',n:'메탄',min:0.00001,max:10,log:1,d:'강한 온실기체',f:v=>fpct(v)+'% · '+gasP(v),x:[['planet.o2','산소가 메탄을 파괴'],['chemo','혐기성 화학합성 생물이 메탄을 만듭니다']]},
  {k:'o2',n:'산소',min:0,max:40,d:'현재 지구 21%(0.21 bar). 원시 행성은 거의 0',f:v=>fx(v,v<1?2:1)+'% · '+gasP(v),x:[['aerobic','산소 호흡의 연료'],['o2tol','혐기성 생물에겐 독'],['radres','오존층 → 자외선↓'],['size','큰 동물의 조건']]},
  {k:'cloud',n:'구름양',min:0,max:1,d:'빛을 반사해 행성을 식힙니다',f:v=>Math.round(v*100)+'%',x:[['planet.a','받는 빛을 반사해 온도↓'],['photo','지표의 빛↓']]},
 ]},
 {g:'바다',items:[
  {k:'ocean',n:'바다 면적',min:0,max:100,d:'시작할 때 바다가 덮은 넓이. 0이면 사막 행성, 100이면 대륙이 없는 바다 행성',f:v=>Math.round(v)+'%',x:[['habitat','육지가 있어야 육상 진출'],['planet.co2','육지가 넓으면 풍화로 CO₂↓']]},
  {k:'grow',n:'대륙 성장',min:0,max:60,d:'40억 년 동안 바다 위로 새로 드러나는 땅의 넓이(행성 넓이 기준). 지구는 약 24%p입니다. 처음에는 땅이 몇 %뿐이었고 약 25억 년 전에 크게 늘었습니다. 0이면 바다 넓이가 그대로입니다',f:v=>v<0.5?'없음':'+'+Math.round(v)+'%p',x:[['habitat','땅이 드러나야 뭍에 오를 자리가 생깁니다'],['planet.co2','땅이 늘면 풍화가 빨라져 CO₂↓']]},
  {k:'salinity',n:'염도',min:0,max:250,d:'지구 바다 35‰',f:v=>Math.round(v)+'‰',x:[['saltopt','최적 염도와 맞아야 합니다']]},
  {k:'ph',n:'바다 pH',min:1,max:13,d:'7이 중성',f:v=>fx(v,1),x:[['phopt','최적 pH와 맞아야 합니다'],['planet.volc','(사건) 대분화가 바다를 산성화']]},
  {k:'iron',n:'녹은 철(Fe²⁺)',min:0.0001,max:1000,log:1,d:'산소가 없던 원시 바다엔 철이 녹아 있었습니다(약 50 µM, 현재 바다는 1 nM 미만). 철을 산화시키는 미생물의 먹이가 되고, 광합성 산소를 먼저 흡수해 줄무늬 철광층으로 가라앉힙니다 — 철이 바닥나야 대기에 산소가 쌓입니다',f:v=>v<0.01?fx(v*1000,2)+' nM':v<10?fx(v,2)+' µM':fx(v,0)+' µM',x:[['chemo','철 산화 화학합성의 에너지원'],['planet.o2','산소를 흡수해 대산화 사건을 늦춥니다'],['oxygenic','산소 발생형 광합성이 철을 녹슬게 합니다']]},
  {k:'phos',n:'인산염(영양염)',min:0.01,max:20,log:1,d:'DNA·ATP에 꼭 필요한 인(P)의 농도(현재 바다 평균 약 2 µM). 바다 생산자의 성장 상한을 정합니다. 너무 많으면 녹조가 번성했다가 썩으며 바다의 산소를 빼앗습니다(부영양화)',f:v=>fx(v,v<1?2:1)+' µM',x:[['photo','광합성 생산자의 성장 상한'],['nfix','인이 충분해야 질소 고정의 이득이 커집니다'],['planet.o2','과하면 부영양화 → 해양 황화 위험↑']]},
 ]},
];
const PLANET_P=PLANET_G.flatMap(g=>g.items);
function fmtYr(y){if(y<1e4)return Math.round(y).toLocaleString()+'년';if(y<1e8)return fx(y/1e4,y<1e5?1:0)+'만 년';if(y<1e12)return fmtGyr(y/1e9);if(y<1e16)return fx(y/1e12,y<1e13?1:0)+'조 년';return '1경 년 이상';}
const TLX={rotSame:' · 공전 주기와 같음',
 forced:(T,A,P)=>`<b>자동으로 고정됨</b> — 이 거리에서는 별의 조석력이 자전을 약 ${T} 만에 멈춰 세웁니다. 행성 나이 ${A}보다 훨씬 짧으니 이미 고정되어 있어야 합니다. 하루 길이는 공전 주기(${P})와 같습니다.`,
 never:(T,A,L)=>`<b>고정될 수 없음</b> — 자전이 멈추기까지 약 ${T}이 걸려 행성 나이 ${A}보다 훨씬 깁니다. 고정하려면 별에 더 가까이 두세요.${L?` 시뮬레이션 중 별 나이가 ${L}를 넘으면 그때 고정됩니다.`:''}`,
 free:(T,A,L)=>`<b>직접 고를 수 있음</b> — 자전이 멈추기까지 약 ${T}로 행성 나이 ${A}와 비슷합니다. 실제 결과는 행성 내부와 바다·대기의 마찰에 따라 크게 달라 과학적으로도 열려 있습니다.${L?` 고정하지 않으면 별 나이가 ${L}를 넘을 때 고정됩니다.`:''}`};
function tidalSync(){const p=cfg.planet;if(!p||!(p.a>0)||!(p.mass>0))return null;const r=E.tidalLock(cfg.star,p);
 if(r.zone==='forced')p.lock=1;else if(r.zone==='never')p.lock=0;if(p.lock>0.5)p.rot=r.Porb;tidalUI(r);return r;}
function tidalUI(r){const row=$('p_planet_lock');if(!row)return;const on=cfg.planet.lock>0.5;const b=row.querySelector('[data-tog="lock"]');if(b){b.setAttribute('aria-pressed',on);b.disabled=r.zone!=='free';}
 const rp=PLANET_P.find(x=>x.k==='rot'),ri=$('planet_i_rot'),ro=$('planet_o_rot'),rn=document.querySelector('#p_planet_rot input[data-nx]');
 if(ri){ri.disabled=on;ri.value=toN(effP(rp,'planet'),cfg.planet.rot);}if(ro)ro.textContent=rp.f(cfg.planet.rot)+(on?TLX.rotSame:'');if(rn){rn.disabled=on;if(on)rn.value=numStr(cfg.planet.rot);}
 let n=row.querySelector('.tlnote');if(!n){n=document.createElement('p');n.className='tlnote';row.appendChild(n);}
 const T=fmtYr(r.t),A=fmtYr(r.age),L=r.t*10<14e9?fmtYr(r.t*10):'';n.className='tlnote '+r.zone;
 n.innerHTML=r.zone==='forced'?TLX.forced(T,A,rp.f(r.Porb)):r.zone==='never'?TLX.never(T,A,L):TLX.free(T,A,on?'':L);}
const SIM_P=[
 {k:'tick',n:'한 단계의 시간',min:1e4,max:3e6,log:1,d:'단계마다 이만큼 시간이 흐릅니다. 지구의 역사와 맞춰 본 값은 100만 년입니다. 더 짧게 하면 같은 빠르기로 더 촘촘하게 계산합니다. 300만 년은 빨리 보기용입니다. 진화가 10~20% 늦어지고 종 수는 두 배쯤 많게 나옵니다',f:v=>E.fmtYears(v)},
 {k:'seeds',n:'처음 개체군 수',min:1,max:60,int:1,d:'같은 유전체로 시작하는 개체군(점) 수',f:v=>Math.round(v)+'개'},
 {k:'start',n:'처음 나타날 장소',sel:[['auto','가장 살기 좋은 곳'],['vent','해저 열수구'],['shallow','얕은 바다'],['deep','깊은 바다'],['land','육지']],d:'고른 지형 중에서 첫 생명에게 가장 맞는 곳에 놓습니다'},
 {k:'cap',n:'최대 개체군 수',min:500,max:5000,int:1,d:'동시에 존재할 수 있는 점의 상한. 높으면 기기가 느려질 수 있습니다',f:v=>Math.round(v)+'개'},
 {k:'impact',n:'큰 소행성 충돌 빈도',min:0,max:5,d:'공룡을 멸종시킨 지름 10 km급 이상이 1억 년당 떨어지는 평균 횟수(지금 지구 = 약 1). 작은 것은 더 자주 떨어지고(5 km 이상은 5배), 별이 태어난 지 10억 년이 안 된 젊은 행성계에서는 최대 8배까지 잦습니다',f:v=>fx(v,2)+'회/1억 년',x:[['planet.pres','두꺼운 대기는 작은 소행성만 부수고 태웁니다(지구 대기는 약 50 m, 금성 대기는 약 1.5 km 미만). 수 km 이상은 막지 못합니다']]},
 {k:'inter',n:'선택 사건 빈도',min:0,max:3,d:'가끔 시뮬레이션이 멈추고 상황과 선택지가 나타납니다. 고른 선택에 따라 행성과 생물의 조건이 바뀝니다(0이면 끔)',f:v=>v<0.01?'끔':fx(v,2)+'×'},
 {k:'civ',n:'문명을 향한 진화',tog:1,d:'켜면 이 세계에서는 진화 끝에 반드시 문명이 생깁니다. 처음에는 자연 진화에 맡겨 두고, 늦어지면 한 계통의 뇌와 사회성이 세대를 거치며 자라고 산소가 쌓이도록 돕습니다. 태양 같은 별이면 늦어도 약 42억 년, 수명이 짧은 별이면 그보다 일찍 문명이 섭니다. 생명이 살기 힘든 행성에서는 작은 피난처 문명이 될 수 있습니다. 끄면 문명이 생길지는 우연에 달려 있습니다. 도전 과제에서는 꺼집니다.'},
 {k:'power',n:'신의 힘 제한',tog:1,d:'켜면 사건 일으키기·유전자 조작·선택지 개입에 "신의 힘"이 듭니다. 힘은 1억 년마다 10씩 차오르고 업적을 달성하면 더 생깁니다(최대 200). 끄면 제한 없이 개입합니다. 도전 과제에서는 항상 켜집니다.'},
 {k:'events',n:'자연 사건 빈도',min:0,max:3,d:'화산 대분화·감마선 폭발·빙하기·전염병 등 자연 사건의 빈도 배율(0이면 끔)',f:v=>fx(v,2)+'×'},
 {k:'evo',n:'진화 속도 배율',min:0.2,max:5,log:1,d:'돌연변이 크기·빈도에 곱하는 값',f:v=>fx(v,2)+'×'},
 {k:'spec',n:'새 종으로 보는 유전 거리',min:0.05,max:0.3,d:'작을수록 종이 잘게 나뉩니다',f:v=>fx(v,3)},
 {k:'autoSeed',n:'번성 가능한 시드 자동 찾기',tog:1,d:'시작하기 전에 처음 1억~1.5억 년을 미리 돌려 보고, 첫 생명이 자리를 잡는 시드로 시작합니다. 시드는 8개까지 시험하고, 모두 실패하면 이유와 함께 경고합니다. 끄면 아래 시드를 그대로 씁니다.'},
 {k:'seed',n:'무작위 시드',num:1,d:'같은 시드와 설정이면 같은 지형과 같은 역사가 재현됩니다'},
];
const STAR_PRE=[['태양형 G2V',{mass:1,age0:0.6,metal:0}],['주황 왜성 K',{mass:0.75,age0:1,metal:0}],['적색 왜성 M',{mass:0.15,age0:1,metal:0}],['초저온 왜성(트라피스트-1형)',{mass:0.09,age0:2,metal:0.04}],['황백색 F형',{mass:1.3,age0:0.5,metal:0}],['백색 A형',{mass:2,age0:0.1,metal:0}],['청백색 B형',{mass:4,age0:0.02,metal:0}]];
const PLANET_PRE=[
 ['원시 지구형',{S:0.7535,ecc:0.017,mass:1,tilt:23.4,rot:12.1,lock:0,ocean:95,grow:24,salinity:35,ph:7,pres:1,co2:12,ch4:0.12,o2:0,mag:1,volc:1,cloud:0.6,moon:3.8,iron:50,phos:2}],
 ['현재 지구형',{S:1,age:4.57,ecc:0.017,mass:1,tilt:23.4,rot:24,lock:0,ocean:71,salinity:35,ph:8.1,pres:1,co2:0.042,ch4:0.00018,o2:21,mag:1,volc:1,cloud:0.6,moon:1,iron:0.0005,phos:2}],
 ['조석 고정 바다 행성',{S:0.9,ecc:0.01,mass:1.1,tilt:0,rot:200,lock:1,ocean:90,salinity:30,ph:7,pres:1.5,co2:1,ch4:0.03,o2:0,mag:0.6,volc:1.3,cloud:0.5,moon:0,iron:30,phos:1.5}],
 ['슈퍼지구',{S:0.85,ecc:0.05,mass:5,tilt:15,rot:30,lock:0,ocean:60,salinity:40,ph:7.2,pres:4,co2:0.3,ch4:0.03,o2:0,mag:2,volc:2,cloud:0.55,moon:0.5,iron:60,phos:2.5}],
 ['사막 행성',{S:1.05,ecc:0.08,mass:0.8,tilt:25,rot:28,lock:0,ocean:12,salinity:120,ph:7.5,pres:0.7,co2:1,ch4:0.01,o2:0,mag:0.8,volc:1,cloud:0.3,moon:0.3,iron:5,phos:3}],
 ['얼음 바다 위성형',{S:0.12,ecc:0.01,mass:0.3,tilt:3,rot:85,lock:0,ocean:100,salinity:20,ph:8,pres:0.2,co2:0.5,ch4:0.02,o2:0,mag:0.5,volc:2.6,cloud:0.2,moon:0,iron:20,phos:0.5}],
 ['금성형(가혹)',{S:1.9,ecc:0.007,mass:0.82,tilt:2.6,rot:2800,lock:0,ocean:30,salinity:35,ph:6,pres:92,co2:96.5,ch4:0.001,o2:0,mag:0,volc:1.5,cloud:0.9,moon:0,iron:1,phos:1}],
 ['화성형(가혹)',{S:0.43,ecc:0.093,mass:0.107,tilt:25,rot:24.6,lock:0,ocean:15,salinity:60,ph:7,pres:0.006,co2:95,ch4:0.00001,o2:0.1,mag:0,volc:0.3,cloud:0.1,moon:0.01,iron:10,phos:2}],
];
const GENOME_PRE=[
 ['원시 바다 미생물',{}],
 ['LUCA형 열수구 미생물',{photo:0.05,chemo:0.8,hetero:0.15,pigment:850,topt:330,ttol:18,depth:0.8,o2tol:0.1,nfix:0.2,hgt:0.5}],
 ['시아노박테리아형',{photo:0.9,chemo:0.02,hetero:0.08,oxygenic:1,pigment:680,aerobic:1,o2tol:0.55,topt:303,ttol:18,depth:0.12,radres:0.45,nfix:0.5,hgt:0.4}],
 ['극한 미생물',{photo:0,chemo:0.8,hetero:0.2,topt:365,ttol:25,phopt:2.5,saltopt:90,radres:0.95,dormancy:0.85,depth:0.7,armor:0.4,repro:1|4,dryTol:0.8,hgt:0.4}],
 ['원시 동물형',{photo:0,chemo:0,hetero:1,cell:1,multicell:0.75,size:2e-3,motility:0.65,sensing:0.45,neural:0.3,aerobic:2,o2tol:0.7,aggress:0.45,repro:16|8,symmetry:2,skeleton:1,fecund:200,topt:295,depth:0.3,hue:200,vasc:1,migrate:0.2,hgt:0}],
 ['육상 식물형',{photo:1,chemo:0,hetero:0.05,oxygenic:1,pigment:670,cell:1,multicell:0.85,size:0.4,skeleton:3,habitat:0.85,aerobic:2,o2tol:0.7,topt:293,ttol:25,saltopt:5,radres:0.6,dispersal:0.7,repro:4|32,fecund:500,motility:0,symmetry:1,vasc:2,dryTol:0.6,hgt:0}],
 ['무작위 유전체',null],
];
/* 도전 과제: 시작 유전체 상한(원핵 단세포 출발), 고정 시뮬 설정, 편집 폭 제한 — 프리셋·기본 셋업·설정 조작으로 바로 깨는 꼼수를 막는다 */
const CH_LOCK={cell:0,multicell:0.2,size:2e-5,habitat:0.05,neural:0.05,thermo:0,skeleton:0,vasc:0};
const CH_SIM={civ:0,tick:1e6,seeds:12,cap:2200,impact:1,events:1,inter:1,power:1,evo:1,spec:0.12};
const CH_GN={'cell': '세포 구조', 'multicell': '다세포성', 'size': '몸 크기', 'habitat': '육상성', 'neural': '신경', 'thermo': '항온성', 'skeleton': '골격', 'vasc': '순환계', 'oxygenic': '광합성 방식'};
const CHALLENGES=[
 {id:'first',n:'첫걸음',lv:1,star:0,planet:'원시 지구형',limit:38e8,type:'reach',lock:Object.assign({oxygenic:0},CH_LOCK),goal:s=>!!s.ms.multi,g:'38억 년 안에 다세포 생물 탄생',d:'태양 같은 별, 원시 지구 같은 행성. 원핵 단세포·비산소 광합성에서 출발해 진핵세포와 다세포를 서둘러 진화시켜야 합니다. 힌트: 세대를 짧게 하고 돌연변이율을 높이고, 인공 선택으로 다세포성과 몸 크기를 끌어올리세요.'},
 {id:'desert',n:'사막의 기적',lv:2,star:0,planet:'사막 행성',limit:15e8,type:'reach',lock:CH_LOCK,goal:s=>s.alive.length>=70,g:'15억 년 안에 살아있는 종 70종',d:'바다가 12%뿐인 짠 행성. 기본 미생물은 곧바로 멸종합니다. 힌트: 높은 염도·건조·넓은 온도 내성을 함께 갖추고, 햇빛과 물만으로 사는 산소 발생형 광합성을 쓰면 먹이가 넉넉해집니다.'},
 {id:'ice',n:'얼음 밑의 생명',lv:2,star:0,planet:'얼음 바다 위성형',limit:30e8,type:'hold',lock:CH_LOCK,goal:s=>s.alive.length>=30,g:'30억 년 뒤에도 살아있는 종 30종 이상',d:'햇빛이 약해 바다 표면이 얼어붙은 위성. 열수구가 유일한 오아시스인데, 위성이 식으면서 그 에너지마저 조금씩 줄어듭니다. 산소가 없어 진핵세포는 나올 수 없으니 세균과 고세균만으로 다양성을 지켜야 합니다. 힌트: 깊은 물의 화학합성, 그리고 진화 속도.'},
 {id:'red',n:'붉은 태양의 정원',lv:3,star:2,planet:'조석 고정 바다 행성',limit:40e8,po:{ocean:70,volc:0.6,iron:10,phos:2.5}/* 뭍이 넓고 화산이 약해야 붉은 별 아래에서도 산소가 쌓인다 */,type:'reach',lock:Object.assign({},CH_LOCK,{habitat:0.2}),goal:s=>!!(s.ms.lplant||s.ms.lanim),g:'40억 년 안에 육상 식물이나 육상 동물 탄생',d:'어둡고 붉은 적색왜성, 한쪽만 낮인 행성. 플레어가 잦고 물속엔 빛이 부족해 산소가 아주 느리게 쌓입니다. 그래서 기본 프리셋보다 뭍이 넓고(30%) 화산이 약한 행성을 골랐습니다. 바다 생물에서 출발합니다(육상성 20% 이하). 힌트: 붉은 별빛에 맞는 색소와 방사선 대비로 자리를 잡고, 여러 세포로 된 조류나 동물이 나오면 육상성과 건조 내성을 인공 선택과 편집으로 끌어올리세요.'},
 {id:'giant',n:'거인의 행성',lv:3,star:0,planet:'슈퍼지구',limit:45e8,po:{S:0.76,co2:1.4}/* 40억 년 동안 16~23°C에 머무는 궤도 */,type:'reach',lock:CH_LOCK,goal:s=>!!s.ms.big,g:'45억 년 안에 몸길이 1 m 생물',d:'중력이 지구의 2배가 넘는 슈퍼지구. 큰 몸에는 튼튼한 골격과 산소가 필요합니다. 힌트: 내골격과 호기성 호흡.'},
 {id:'stars',n:'별을 향하여',lv:5,star:0,planet:'원시 지구형',limit:52e8,po:{phos:3},type:'reach',lock:Object.assign({oxygenic:0},CH_LOCK),goal:s=>!!s.civWin,g:'52억 년 안에 항성 간 문명',d:'지적이고 사회적인 종을 키워 문명을 세우고, 붕괴를 피해 다른 별까지 보내야 합니다. 바다의 인이 원시 지구의 1.5배라 먹이가 넉넉한 행성입니다. 힌트: 문명의 선택이 생사를 가릅니다.'},
 {id:'mind',n:'지성을 향해',lv:4,star:0,planet:'원시 지구형',limit:48e8,po:{phos:3}/* 먹이가 넉넉해야 큰 뇌를 먹여 살린다 */,type:'reach',lock:Object.assign({oxygenic:0},CH_LOCK),goal:s=>!!s.ms.smart,g:'48억 년 안에 지적 생명체',d:'산소, 진핵세포, 다세포, 큰 뇌까지 모든 단계를 원핵 단세포에서부터 거쳐야 합니다. 바다의 인이 원시 지구의 1.5배라 먹이가 넉넉한 행성입니다. 힌트: 동물이 나타나면(22억~30억 년 무렵) 사회성과 항온성부터 키우세요. 뇌는 에너지를 많이 쓰므로, 몸이 따뜻하고 무리를 지어 서로 배우는 동물이라야 큰 뇌를 먹여 살립니다. 그다음 가장 영리한 계통의 신경계를 인공 선택하세요. 복잡한 몸(다세포성)과 35 cm가 넘는 몸길이도 필요합니다.'},
];
const CH=id=>CHALLENGES.find(c=>c.id===id);
function genomeFromPreset(v){const base={};G.forEach(g=>base[g.k]=g.def);return E.genomeFromReal(Object.assign(base,v));}

/* ---------- 상태 ---------- */
const LSK='evo-life-sim-v2',TOURK='evo-life-tour-seen';
let cfg=defaultCfg();
function defaultCfg(){const c={star:Object.assign({flare:E.flareAuto(1)},STAR_PRE[0][1]),planet:{},sim:{civ:0,tick:1e6,seeds:12,start:'auto',cap:2200,impact:1,events:1,inter:1,power:1,autoSeed:1,ch:'',evo:1,spec:0.12,seed:Math.floor(Math.random()*1e6)},genome:genomeFromPreset(GENOME_PRE[0][1])};applyPlanetPreset(c,PLANET_PRE[0][1]);return c;}
function starL(c){return E.starAt(E.starBase(c.star.mass,c.star.metal),c.star.age0).L;}
function applyPlanetPreset(c,v){const o=Object.assign({grow:0},v);delete o.S;delete o.age;Object.assign(c.planet,o);{const b=E.starBase(c.star.mass,c.star.metal),d=STAR_PRE.find(z=>z[1].mass===c.star.mass);if(v.age){if(v.age<0.9*b.tau)c.star.age0=v.age;}else if(d&&c.star.age0===4.57)c.star.age0=d[1].age0;}/* 지금의 지구는 별이 태어난 지 45.7억 년 된 행성입니다. 젊은 별 곁의 행성은 속이 뜨거워 화산이 CO₂를 두 배 넘게 내놓습니다 */{const t=['co2','ch4','o2'].reduce((a,k)=>a+(+c.planet[k]||0),0);if(t>100)for(const k of ['co2','ch4','o2'])c.planet[k]*=100/t;}c.planet.a=clamp(E.presetDist(E.starAt(E.starBase(c.star.mass,c.star.metal),c.star.age0),v,c.star),0.01,30);}
cfg.ext={star:0,planet:0,gene:0};
try{const raw=localStorage.getItem(LSK);if(raw){const o=JSON.parse(raw);const g=E.fromDNA(o.dna);if(g&&o.star&&o.planet&&o.sim){const q=o.planet;let nowE=0;if(q.grow==null){q.grow=0;if(q.ocean===82&&q.co2===6&&q.rot===16&&q.iron===50&&q.volc===1.5&&!o.sim.ch){q.ocean=95;q.grow=24;q.co2=12;q.rot=12.1;q.cloud=0.6;q.moon=3.8;q.volc=1;}else if(q.ocean===71&&q.co2===0.042&&q.rot===24&&q.volc===1&&o.star.mass===1&&o.star.age0===0.6&&!o.sim.ch)nowE=1;if(o.sim.ch)nowE=2;}/* 대륙이 자라지 않던 옛 기본 설정을 그대로 쓰던 사람은 새 기본 설정으로 옮깁니다 */if(!o.sim.ch&&q.grow===24&&q.ocean===95&&q.co2===12&&q.rot===12.1&&q.volc===1.5)q.volc=1;/* 행성 속의 열이 식는 것을 엔진이 따로 셈하므로, 옛 기본값 1.5는 이제 1입니다 */cfg={star:Object.assign(cfg.star,o.star),planet:Object.assign(cfg.planet,o.planet),sim:Object.assign(cfg.sim,o.sim,{tick:Math.min(3e6,+o.sim.tick||1e6)}),ext:Object.assign({star:0,planet:0,gene:0},o.ext||{}),genome:g};if(nowE===1)applyPlanetPreset(cfg,PLANET_PRE[1][1]);else if(nowE===2)applyChallenge(cfg.sim.ch);/* 옛 "현재 지구형"은 6억 년 된 별 곁에 있었습니다. 지금의 태양 나이로 옮깁니다 */}}}catch(e){}
E.setGeneExt(cfg.ext.gene);
{const t=['co2','ch4','o2'].reduce((a,k)=>a+(+cfg.planet[k]||0),0);if(t>100)for(const k of ['co2','ch4','o2'])cfg.planet[k]*=100/t;}
function applyChallenge(id){const c=CH(id);if(!c){cfg.sim.ch='';return;}cfg.sim.ch=id;cfg.ext.star=0;cfg.ext.planet=0;Object.assign(cfg.star,STAR_PRE[c.star][1]);cfg.star.flare=E.flareAuto(cfg.star.mass);applyPlanetPreset(cfg,Object.assign({},PLANET_PRE.find(x=>x[0]===c.planet)[1],c.po));Object.assign(cfg.sim,CH_SIM);}
/* 도전 규칙 적용: 시뮬 설정 고정 + 시작 유전체를 상한까지 낮춤. 바뀐 형질 이름 목록을 돌려준다 */
function chEnforce(){const c=CH(cfg.sim.ch);if(!c)return [];Object.assign(cfg.sim,CH_SIM);const g=cfg.genome,ch=[];for(const k in (c.lock||{})){const i=GI[k];if(i==null)continue;const r=E.toReal(i,g[i]);if(r>c.lock[k]+1e-12){g[i]=E.toNorm(i,c.lock[k]);ch.push(CH_GN[k]||k);}}if(ch.length){E.normShare(g);save();}return ch;}
/* 도전 중 직접 편집: 연속 형질은 ±0.1(정규화), 버튼 형질은 한 칸까지만 */
function chEditClamp(ref,g){if(!CH(S.cfg.ch))return g;const o=new Float32Array(g);for(let i=0;i<NG;i++){const ge=G[i];if(ge.opt){const n=ge.opt.length-1;const k0=Math.round(ref[i]*n);let k1=Math.round(o[i]*n);k1=Math.max(k0-1,Math.min(k0+1,k1));o[i]=k1/n;}else if(ge.type==='cont')o[i]=Math.max(ref[i]-0.1,Math.min(ref[i]+0.1,o[i]));}return E.normShare(o);}
function renderModes(){const el=$('modes');if(!el)return;const c=CH(cfg.sim.ch);
 el.innerHTML=`<div class="chips"><button type="button" class="chip${!c?' on':''}" data-mode="">자유 실험</button>${CHALLENGES.map(x=>`<button type="button" class="chip${c&&c.id===x.id?' on':''}" data-mode="${x.id}">${esc(x.n)} <span class="lv">${'★'.repeat(x.lv)}</span></button>`).join('')}</div><p class="chdesc">${c?`<b>도전: ${esc(c.g)}</b> — ${esc(c.d)} 항성·행성은 고정되고, 유전체 설계와 선택으로 도전합니다. 도전 과제 공통 규칙: 원핵 단세포(다세포성·몸 크기·육상성·신경·골격·항온 등은 낮게)에서 출발하고, 시뮬레이션 설정(진화 속도·사건 빈도·종 구분 등)은 표준값으로 고정되며, 유전자 직접 편집은 한 번에 조금씩만 바뀝니다.`:'항성·행성·유전체를 마음대로 정하는 실험 모드입니다. 위의 도전 과제를 고르면 목표와 제한 시간이 생깁니다.'}</p>`;
 el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{applyChallenge(b.dataset.mode);save();renderModes();renderStage();});}
function save(){try{localStorage.setItem(LSK,JSON.stringify({star:cfg.star,planet:cfg.planet,sim:cfg.sim,ext:cfg.ext,dna:E.toDNA(cfg.genome)}));}catch(e){}}
const lsGet=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};const lsSet=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

/* ---------- 상호작용 칩 ---------- */
function targetLabel(key){const [ns,k]=key.includes('.')?key.split('.'):['gene',key];
 if(ns==='star'){const p=STAR_P.find(x=>x.k===k);return ['항성',p?p.n:k];}
 if(ns==='planet'){const p=PLANET_P.find(x=>x.k===k);return ['행성',p?p.n:k];}
 const g=G[GI[k]];return ['유전자',g?g.n:k];}
function xChips(x,nav){if(!x||!x.length)return '';return `<div class="xs">${x.map(([t,txt])=>{const [ns,n]=targetLabel(t);return nav?`<button type="button" class="xc" data-go="${t}"><b>↔ ${esc(ns)} · ${esc(n)}</b> ${esc(txt)}</button>`:`<span class="xc"><b>↔ ${esc(ns)} · ${esc(n)}</b> ${esc(txt)}</span>`;}).join('')}</div>`;}
function bindXChips(root){root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goTarget(b.dataset.go));}
function goTarget(key){const [ns,k]=key.includes('.')?key.split('.'):['gene',key];const st=ns==='star'?0:ns==='planet'?1:2;const id=ns==='gene'?'g_'+k:'p_'+ns+'_'+k;
 const go=()=>{const el=$(id);if(!el)return;const dt=el.closest('details');if(dt&&!dt.open){dt.open=true;gsecOpen[dt.dataset.sec]=1;gsecSave();}el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('hl');setTimeout(()=>el.classList.remove('hl'),1600);};
 if(st!==step){goStep(st,true);requestAnimationFrame(()=>requestAnimationFrame(go));}else go();}

/* ---------- 극한 환경 잠금해제 ---------- */
const PX_STAR={mass:[0.075,150],age0:[0.001,14],metal:[-3,1]};
const PX_PLANET={a:[0.003,1000],ecc:[0,0.97],tilt:[0,180],rot:[1,1e5],mass:[0.01,100],mag:[0,50],volc:[0,10],pres:[1e-5,2000],co2:[1e-5,100],ch4:[1e-7,100],o2:[0,100],salinity:[0,400],ph:[0,14],moon:[0,20],iron:[1e-6,1e5],phos:[1e-4,1000]};
const PUNIT={star:{mass:'M☉',age0:'×10억 년',metal:'dex',flare:'0–1'},planet:{a:'AU',ecc:'',tilt:'°',rot:'시간',mass:'M⊕',mag:'×지구',volc:'×지구',pres:'bar',co2:'%',ch4:'%',o2:'%',cloud:'0–1',ocean:'%',grow:'%p',salinity:'‰',ph:'pH',moon:'×지구',iron:'µM',phos:'µM'}};
const XNS={star:'star',planet:'planet'};
const xOn=ns=>!!(cfg.ext&&cfg.ext[ns]);
const _effC={};
function effP(p,ns){const X=ns==='star'?PX_STAR:ns==='planet'?PX_PLANET:null;if(!X||!X[p.k]||!xOn(ns))return p;const key=ns+p.k;if(!_effC[key])_effC[key]=Object.assign({},p,{min:X[p.k][0],max:X[p.k][1],nmin:p.min,nmax:p.max});return _effC[key];}
const numStr=v=>{if(!Number.isFinite(v))return '';const a=Math.abs(v);if(a!==0&&(a<1e-3||a>=1e6))return v.toExponential(3).replace(/\.?0+e/,'e');return String(+v.toPrecision(5));};
const isX=(p,v)=>p.nmin!=null&&(v<p.nmin-1e-12||v>p.nmax+1e-12);
function xlBox(ns){return `<label class="xlk" title="정상 범위를 넘는 값을 직접 입력할 수 있게 합니다"><input type="checkbox" data-xl="${ns}"${xOn(ns)?' checked':''}> 극한 환경 잠금해제</label>`;}
function bindXl(root){root.querySelectorAll('[data-xl]').forEach(cb=>cb.onchange=()=>{const ns=cb.dataset.xl;if(cb.checked){cb.checked=false;askXl(()=>setXl(ns,true));}else setXl(ns,false);});}
function askXl(ok){if(lsGet('evo-xl-noask')==='1'){ok();return;}
 openSheet(`<div class="dectag">극한 환경 잠금해제</div><h2 class="np failt">경고</h2><p class="sdesc">극한 환경에서는 비정상적인 환경 및 유전체가 생성될 수 있습니다.</p><p class="note">값의 범위만 넓어지고, 계산은 그대로 과학 법칙을 따릅니다. 예를 들어 물이 끓는 온도를 좋아하는 유전자를 만들 수는 있어도, 단백질이 망가지는 온도에서는 여전히 살 수 없습니다. 아주 무거운 별은 수백만 년 만에 초신성으로 터지고, 너무 가까운 행성은 별에 삼켜집니다.</p>
 <div class="xlbtns"><button class="btn pri" id="xlOk">확인</button><button class="btn" id="xlNo">취소</button></div><button type="button" class="lk xlnever" id="xlNever">다시 띄우지 않기</button>`,
 sh=>{sh.querySelector('#xlOk').onclick=()=>{closeSheet();ok();};sh.querySelector('#xlNo').onclick=()=>closeSheet();sh.querySelector('#xlNever').onclick=()=>{lsSet('evo-xl-noask','1');closeSheet();ok();};});}
function setXl(ns,on){cfg.ext=cfg.ext||{star:0,planet:0,gene:0};
 if(ns==='gene'){const real=G.map((ge,i)=>E.toReal(i,cfg.genome[i]));E.setGeneExt(on);let clipped=[];G.forEach((ge,i)=>{if(E.GX[ge.k]){const v=clamp(real[i],ge.min,ge.max);if(Math.abs(v-real[i])>1e-12*Math.max(1,Math.abs(real[i])))clipped.push(ge.n);cfg.genome[i]=E.toNorm(i,v);}});cfg.ext.gene=on?1:0;
  if(clipped.length)toast({kind:'ms',y:0,text:'정상 범위로 되돌린 유전자: '+clipped.join(', ')});}
 else{const list=ns==='star'?STAR_P:PLANET_P,obj=cfg[ns],X=ns==='star'?PX_STAR:PX_PLANET;cfg.ext[ns]=on?1:0;const clipped=[];
  if(!on)for(const p of list)if(X[p.k]&&typeof obj[p.k]==='number'){const v=clamp(obj[p.k],p.min,p.max);if(v!==obj[p.k]){clipped.push(p.n);obj[p.k]=v;}}
  if(clipped.length)toast({kind:'ms',y:0,text:'정상 범위로 되돌린 값: '+clipped.join(', ')});}
 save();renderStage();changed();}
function bindNumX(root,list,obj,ns,after){root.querySelectorAll('input[data-nx]').forEach(el=>{if(el.dataset.ns!==ns)return;const p0=list.find(x=>x.k===el.dataset.nx);if(!p0)return;
 el.addEventListener('change',()=>{const p=effP(p0,ns);let v=parseFloat(String(el.value).replace(/,/g,''));if(!Number.isFinite(v)){el.value=numStr(obj[p.k]);return;}v=clamp(v,p.min,p.max);if(p.int)v=Math.round(v);obj[p.k]=v;el.value=numStr(v);
  const sl=$(`${ns}_i_${p.k}`);if(sl)sl.value=toN(p,v);const o=$(`${ns}_o_${p.k}`);if(o)o.textContent=p.f(v);xMark(p,ns,v);after(p.k);});});}
function xMark(p,ns,v){const row=$(`p_${ns}_${p.k}`);if(row)row.classList.toggle('xv',isX(p,v));const nx=row&&row.querySelector('input[data-nx]');if(nx&&document.activeElement!==nx)nx.value=numStr(v);}


/* ---------- 대기 조성: 총 기압 × 비율, 비율의 합은 늘 100% ----------
   CO₂·CH₄·O₂는 사용자가 정하고, 나머지(1 − 합)는 질소 같은 완충 기체가 채웁니다.
   한 기체를 올려 합이 100%를 넘으면 다른 두 기체를 같은 비율로 줄입니다(서로의 비는 유지). */
const GASK=['co2','ch4','o2'];
const gasP=v=>fmtP(Math.max(0,v)/100*((cfg&&cfg.planet&&cfg.planet.pres)||1));
function gasLim(k){const p=effP(PLANET_P.find(x=>x.k===k),'planet');return [p.min,p.max];}
function normGas(pl,keep){
 const sum=()=>GASK.reduce((a,k)=>a+(+pl[k]||0),0);if(sum()<=100)return false;
 const others=GASK.filter(k=>k!==keep),so=others.reduce((a,k)=>a+pl[k],0);
 if(keep){const room=Math.max(0,100-pl[keep]);const f=so>0?Math.min(1,room/so):0;for(const k of others)pl[k]=Math.max(gasLim(k)[0],pl[k]*f);
  const s2=others.reduce((a,k)=>a+pl[k],0);if(pl[keep]+s2>100)pl[keep]=Math.max(gasLim(keep)[0],100-s2);}
 else{const f=100/sum();for(const k of GASK)pl[k]=Math.max(gasLim(k)[0],pl[k]*f);}
 return true;}
function gasRowHTML(){const n=Math.max(0,100-GASK.reduce((a,k)=>a+cfg.planet[k],0));
 return `<div class="row" id="p_planet_n2"><div class="rl"><label>질소 등 나머지 (자동)</label><output id="planet_o_n2">${esc((n<1e-3?'0':fpct(n))+'% · '+gasP(n))}</output></div><div class="gasbar" aria-hidden="true">${['co2','ch4','o2'].map((k,i)=>`<i style="width:${Math.min(100,cfg.planet[k])}%;background:${['#ffb36b','#c9a7ff','#6cc6ff'][i]}"></i>`).join('')}<i style="flex:1;background:rgba(150,190,210,.28)"></i></div><small>CO₂·메탄·산소를 뺀 나머지는 질소(N₂) 같은 반응성 낮은 기체로 채워 합이 늘 100%입니다. 한 기체를 늘려 합이 100%를 넘으면 다른 두 기체를 비율대로 줄입니다.</small></div>`;}
function gasSync(changedK){
 if(GASK.includes(changedK))normGas(cfg.planet,changedK);
 for(const k of [...GASK,'pres']){const p=effP(PLANET_P.find(x=>x.k===k),'planet'),v=cfg.planet[k];
  if(k!==changedK){const sl=$('planet_i_'+k);if(sl)sl.value=toN(p,v);if(p.nmin!=null)xMark(p,'planet',v);}
  const o=$('planet_o_'+k);if(o)o.textContent=p.f(v);}
 const r=$('p_planet_n2');if(r)r.outerHTML=gasRowHTML();}
/* ---------- 파라미터 행 ---------- */
const toN=(p,v)=>p.log?(Math.log(v)-Math.log(p.min))/(Math.log(p.max)-Math.log(p.min)):(v-p.min)/(p.max-p.min);
const fromN=(p,t)=>{let v=p.log?Math.exp(Math.log(p.min)+t*(Math.log(p.max)-Math.log(p.min))):p.min+t*(p.max-p.min);if(p.int)v=Math.round(v);return v;};
function paramRow(p,obj,ns,nav){
 p=effP(p,ns);const xo=(ns==='star'||ns==='planet')&&xOn(ns);
 const id=`p_${ns}_${p.k}`,ii=`${ns}_i_${p.k}`,oo=`${ns}_o_${p.k}`;const xs=xChips(p.x,nav);
 if(p.tog)return `<div class="row" id="${id}"><button class="tgl" type="button" data-tog="${p.k}" aria-pressed="${obj[p.k]>0.5}"${ns==='sim'&&(p.k==='power'||p.k==='civ')&&cfg.sim.ch?' disabled':''}><span><span style="font-weight:500">${esc(p.n)}</span><small>${esc(p.d)}</small></span><i></i></button>${xs}</div>`;
 if(p.sel)return `<div class="row" id="${id}"><div class="rl"><label for="${ii}">${esc(p.n)}</label></div><select id="${ii}" data-sel="${p.k}">${p.sel.map(([v,t])=>`<option value="${v}"${obj[p.k]===v?' selected':''}>${esc(t)}</option>`).join('')}</select><small>${esc(p.d)}</small></div>`;
 if(p.num)return `<div class="row" id="${id}"><div class="rl"><label for="${ii}">${esc(p.n)}</label></div><input class="inp mono" id="${ii}" data-num="${p.k}" inputmode="numeric" value="${obj[p.k]}"><small>${esc(p.d)}</small></div>`;
 return `<div class="row${xo&&isX(p,obj[p.k])?' xv':''}" id="${id}"><div class="rl"><label for="${ii}">${esc(p.n)}<span class="xbadge">극한 값</span></label>${xo?`<span class="nxw"><input class="nx mono" data-nx="${p.k}" data-ns="${ns}" inputmode="decimal" value="${numStr(obj[p.k])}" aria-label="${esc(p.n)} 직접 입력"><em>${esc((PUNIT[ns]||{})[p.k]||'')}</em></span>`:''}<output id="${oo}">${esc(p.f(obj[p.k]))}</output></div><input type="range" id="${ii}" data-k="${p.k}" min="0" max="1" step="0.001" value="${toN(p,obj[p.k])}"><small>${esc(p.d)}</small>${xs}</div>`;
}
function bindParams(root,list,obj,after,ns){
 root.querySelectorAll('input[data-k]').forEach(el=>{const p0=list.find(x=>x.k===el.dataset.k);if(!p0||el.id!==`${ns}_i_${p0.k}`)return;el.addEventListener('input',()=>{const p=effP(p0,ns);obj[p.k]=fromN(p,+el.value);const o=$(`${ns}_o_${p.k}`);if(o)o.textContent=p.f(obj[p.k]);if(p.nmin!=null)xMark(p,ns,obj[p.k]);after(p.k);});});
 if(ns==='star'||ns==='planet')bindNumX(root,list,obj,ns,after);
 root.querySelectorAll('[data-tog]').forEach(el=>{const k=el.dataset.tog;if(!list.find(x=>x.k===k))return;el.addEventListener('click',()=>{obj[k]=obj[k]>0.5?0:1;el.setAttribute('aria-pressed',obj[k]>0.5);after(k);});});
 root.querySelectorAll('[data-sel]').forEach(el=>{const k=el.dataset.sel;if(!list.find(x=>x.k===k))return;el.addEventListener('change',()=>{obj[k]=el.value;after(k);});});
 root.querySelectorAll('[data-num]').forEach(el=>{const k=el.dataset.num;if(!list.find(x=>x.k===k))return;el.addEventListener('change',()=>{const v=parseInt(el.value,10);obj[k]=isFinite(v)?Math.abs(v):1;el.value=obj[k];after(k);});});
}

/* ---------- 유전자 표시·편집 ---------- */
const CATC={m:'var(--m)',t:'var(--t)',b:'var(--b)',r:'var(--r)',e:'var(--e)'};
const CATCx={m:'#4fe3b0',t:'#6cc6ff',b:'#ffb36b',r:'#ff86c8',e:'#c9a7ff'};
const SHC=['rgb(60,220,90)','rgb(255,150,40)','rgb(240,70,120)'];
function shareOf(g,i){let s=0;for(const j of E.SHARE)s+=g[j];return s>0?g[i]/s:1/3;}
function fmtGene(i,v,g){const ge=G[i];
 if(ge.share&&g)return Math.round(shareOf(g,i)*100)+'%';
 if(ge.opt)return ge.opt[Math.round(v)]||'';
 if(ge.mask){const n=E.REPRO.filter((_,b)=>(v>>b)&1);return n.length>2?n.length+'가지':n.join('·');}
 switch(ge.k){
  case 'size':return v<1e-3?fx(v*1e6,v<1e-5?1:0)+' µm':v<1e-2?fx(v*1e3,1)+' mm':v<1?fx(v*100,1)+' cm':fx(v,v<10?2:1)+' m';
  case 'topt':return fx(v-273.15,0)+'°C';
  case 'ttol':return '±'+fx(v,0)+'°C';
  case 'pigment':return fx(v,0)+' nm '+D.wlName(v);
  case 'fecund':return Math.round(v).toLocaleString()+'마리';
  case 'mutrate':return v.toExponential(1);
  case 'hue':return fx(v,0)+'°';
  case 'saltopt':return fx(v,0)+'‰';
  case 'phopt':return fx(v,1);
  case 'depth':return Math.round(v*100)+'% · 약 '+fx(E.depthM(v),v<0.3?1:0)+' m';
  default:return Math.round(v*100)+'%';
 }}
function maskDesc(m){return E.REPRO.map((n,b)=>(m>>b)&1?`<span><b>${esc(n)}</b> ${esc(E.REPRO_D[b])}</span>`:'').join('');}
function shareBarHTML(pre,g){return `<div class="sharebar" id="${pre}shareRow"><div class="sbar">${E.SHARE.map((i,k)=>`<i id="${pre}sb${k}" style="background:${SHC[k]};width:${shareOf(g,i)*100}%"></i>`).join('')}</div><div class="slab">${E.SHARE.map((i,k)=>`<span><i style="background:${SHC[k]}"></i>${G[i].n} <b id="${pre}sbt${k}">${Math.round(shareOf(g,i)*100)}%</b></span>`).join('')}</div><small>세 영양 방식은 항상 합쳐서 100%입니다. 하나를 올리면 나머지가 비율대로 줄어듭니다.</small></div>`;}
/* 형질 묶음(접기·펼치기) */
const GSEC={m:[['energy','에너지원',['photo','chemo','hetero']],['photo2','광합성 방식',['oxygenic','pigment']],['resp','호흡과 산소',['aerobic','o2tol']],['grow','성장과 저장',['growth','storage']],['nutr','영양소 확보',['nfix']]],
 t:[['temp','온도',['topt','ttol']],['chem','물의 화학',['phopt','saltopt']],['place','사는 곳',['depth','habitat']],['extreme','극한 버티기',['radres','dormancy','dryTol']]],
 b:[['sizecell','크기와 세포',['size','cell','multicell','vasc']],['frame','몸의 틀',['skeleton','armor','symmetry']],['sense','움직임·감각·뇌',['motility','sensing','neural']],['look','체온과 색',['thermo','hue']]],
 r:[['repro','번식 방식',['repro']],['young','자손 전략',['fecund','parental','maturity']],['evo','진화와 퍼짐',['mutrate','hgt','dispersal']]],
 e:[['eat','먹고 먹히기',['aggress','toxin','camo']],['rel','관계',['social','symbio']],['season','계절 대응',['migrate']]]};
let gsecOpen={energy:1};try{const v=JSON.parse(localStorage.getItem('evo-gsec')||'null');if(v)gsecOpen=v;}catch(e){}
const gsecSave=()=>{try{localStorage.setItem('evo-gsec',JSON.stringify(gsecOpen));}catch(e){}};
/* 형질 하나가 실제로 바꾸는 것: 그 형질을 기준값(최솟값·첫 선택지)으로 둔 몸과 지금 몸의 표현형을 비교합니다 */
const EFM=[['cost','유지비',p=>p.cost,-1,'rel'],['gainMul','에너지 획득',p=>p.gainMul,1,'rel'],['mito','산소 호흡 효율',p=>p.mito,1,'rel'],['repro','번식률',p=>p.repro,1,'rel'],['genY','세대 길이',p=>p.genY,-1,'x'],
 ['Bmax','에너지 저장 한도',p=>p.Bmax,1,'rel'],['forage','먹이 찾기',p=>p.forage,1,'rel'],['atk','공격력',p=>p.atk,1,'abs'],['def','방어력',p=>p.def,1,'abs'],['move','이동 속도',p=>p.move,1,'rel'],
 ['disp','퍼지는 능력',p=>p.disp,1,'abs'],['ttol','견디는 온도 폭',p=>p.ttol,1,'deg'],['sigma','돌연변이 폭',p=>p.sigma,1,'rel'],['mutLoad','돌연변이 부담',p=>p.mutLoad,-1,'abs'],['infant','새끼 사망',p=>p.infant,-1,'pp'],
 ['offFrac','자손에게 주는 몫',p=>p.offFrac,0,'rel'],['dorm','휴면(재난 버티기)',p=>p.dorm,1,'abs'],['tall','키(빛 경쟁)',p=>p.tall,1,'abs'],['homeo','몸속 항상성',p=>p.homeo,1,'abs'],['disease','질병 취약도',p=>p.disease,-1,'rel'],['mDef','구조 부족 부담',p=>p.mDef,-1,'abs'],['nfixG','질소 자급',p=>p.nfixG,1,'abs'],['o2cap','몸속 산소 공급',p=>p.o2cap,1,'rel'],['dry','건조 견딤',p=>p.dry,1,'abs'],['hgtP','유전자 교환',p=>p.hgtP,1,'abs'],['migr','계절 피하기',p=>p.migr,1,'abs']];
const ENVN={nfix:'산소가 적고 질소(N₂)가 많은 대기에서 생산자 에너지 최대 +30%',dryTol:'바다에서 먼 내륙의 건조 피해↓',vasc:'큰 몸의 산소 부족↓, 식물은 키(빛 경쟁)↑',hgt:'같은 곳 다른 종에게서 유전자를 받아 적응이 빨라짐',migrate:'계절 온도 변화를 최대 60% 덜 겪음',photo:'빛이 많을수록 얻는 에너지↑ (별빛·수심에 따라 다름)',chemo:'열수구·화산 근처에서만 에너지를 얻음',hetero:'먹을 생물·유기물이 있어야 함',oxygenic:'물만 있으면 되고, 산소를 내놓아 대기를 바꿈',pigment:'별빛 색과 맞을수록 광합성 효율↑',
 aerobic:'산소가 많으면 에너지 최대 약 2.4배, 산소가 없으면 0.2배',o2tol:'산소가 많은 대기에서 산소 독성↓',topt:'사는 곳 온도와 가까울수록 생존↑ (직접 비용 없음)',phopt:'사는 곳 pH와 가까울수록 생존↑ (직접 비용 없음)',saltopt:'사는 곳 염도와 가까울수록 생존↑ (직접 비용 없음)',
 radres:'자외선·방사선 피해↓',depth:'선호 수심 — 빛과 열수구에 얼마나 가까운지를 정함',habitat:'육지에서 살 수 있음, 대신 물속에서는 불리',size:'큰 몸은 산소와 골격이 필요',cell:'진핵형은 다세포·포식·미토콘드리아의 조건',
 skeleton:'육지에서 몸을 받침(중력)',symmetry:'돌아다니는 동물은 좌우 대칭일 때 가장 빠르고 먹이를 잘 찾음. 다른 모양도 살 수 있지만 몸이 클수록 느려서 불리함',hue:'겉모습만 바뀜 (생존 영향 없음)',aggress:'다른 생물을 사냥하는 성향',symbio:'영양 방식이 다른 이웃이 있으면 에너지 최대 +30%',social:'무리 방어·협동, 문명의 조건',toxin:'포식자에게 먹히기 어려움',camo:'포식자 눈에 덜 띔'};
function gfxCtx(pre){return {cfg:pre==='ed_'&&S?S.cfg:cfg.sim};}
function geneEff(g,i,ctx){const ge=G[i];const g1=E.normShare(new Float32Array(g));const g0=new Float32Array(g1);let base;
 if(ge.opt){if(E.toReal(i,g1[i])===0)return {same:`"${ge.opt[0]}"(기준)`};g0[i]=E.toNorm(i,0);base=`"${ge.opt[0]}"일 때보다`;}
 else if(ge.mask){if(E.toReal(i,g1[i])===1)return {same:'분열만 하는 기준'};g0[i]=E.toNorm(i,1);base='분열만 할 때보다';}
 else{if(g1[i]<0.004)return {same:'최솟값'};if(ge.share){const others=E.SHARE.filter(j=>j!==i);let o=0;for(const j of others)o+=g0[j];g0[i]=0;others.forEach(j=>g0[j]=o>1e-6?g0[j]/o:0.5);}else g0[i]=0;base=`최솟값(${fmtGene(i,E.toReal(i,0),g0)})일 때보다`;}
 let p1,p0;try{p1=E.pheno(g1,ctx);p0=E.pheno(E.normShare(g0),ctx);}catch(e){return null;}
 const it=[];for(const [k,n,f,dir,mode] of EFM){const a=f(p0),b=f(p1);if(!Number.isFinite(a)||!Number.isFinite(b))continue;const d=b-a;let txt=null,mag=0;
  if(mode==='rel'){if(Math.abs(a)>1e-9){const r=d/Math.abs(a)*100;if(Math.abs(r)>=1){txt=(r>0?'+':'−')+(Math.abs(r)<10?fx(Math.abs(r),1):Math.round(Math.abs(r)))+'%';mag=Math.abs(r)/100;}}else if(Math.abs(d)>0.005){txt='+'+fx(d,2);mag=Math.abs(d);}}
  else if(mode==='x'){const r=b/Math.max(1e-12,a);if(r>1.1||r<0.91){txt=r>=1?'×'+(r<10?fx(r,1):Math.round(r).toLocaleString()):'÷'+(1/r<10?fx(1/r,1):Math.round(1/r).toLocaleString());mag=Math.abs(Math.log(r));}}
  else if(mode==='deg'){if(Math.abs(d)>=0.5){txt=(d>0?'+':'−')+fx(Math.abs(d),0)+'°C';mag=Math.abs(d)/30;}}
  else if(mode==='pp'){if(Math.abs(d)>=0.005){txt=(d>0?'+':'−')+fx(Math.abs(d)*100,1)+'%p';mag=Math.abs(d)*3;}}
  else{if(Math.abs(d)>=0.01){txt=(d>0?'+':'−')+fx(Math.abs(d),2);mag=Math.abs(d);}}
  if(txt)it.push({n,txt,cls:dir===0?'nu':(d*dir>0?'up':'dn'),mag,k,d});}
 it.sort((x,y)=>(x.k==='cost'?-1:0)-(y.k==='cost'?-1:0)||y.mag-x.mag);
 // 다른 형질 때문에 효과가 막힌 경우(모형의 조건을 그대로 알려 줍니다)
 let lim=null;const V=p1.V,k=ge.k;
 if(k==='neural'&&V.neural>p1.neural+0.01){const cs=0.25+0.235*(p1.ls+3);lim=`지금은 신경 ${Math.round(V.neural*100)}% 중 ${Math.round(p1.neural*100)}%만 쓰입니다(쓰이는 만큼만 유지비가 듦). `+(cs<=p1.multi?'뉴런의 수는 몸 크기를 따르므로 몸이 더 커야 합니다(85%를 다 쓰려면 약 36 cm).':`신경은 다세포성만큼만 작동하므로 다세포성${p1.euk?'이':'과 진핵형 세포가'} 먼저 필요합니다.`);}
 if((k==='neural'||k==='social'||k==='thermo')&&!lim&&p1.brC0>0&&p1.neural>0.02){const b=E.brainStar(p1);if(Math.abs(b-p1.neural)>0.08)lim=`이 몸이 먹여 살릴 수 있는 뇌는 약 ${Math.round(b*100)}%입니다. 세대가 지나면 신경 복잡도가 그 근처로 ${b<p1.neural?'줄어듭니다. 사회성이나 항온성이 높으면 더 큰 뇌를 유지합니다':'늘어납니다'}.`;}
 if(k==='multicell'&&!p1.euk&&V.multicell>0.35)lim='원핵형 세포는 다세포성이 35%까지만 작동합니다. 진핵형 세포가 필요합니다.';
 if(k==='thermo'&&V.thermo>p1.thermo+0.01)lim=`체온 조절은 몸이 클수록 잘 됩니다 — 지금 몸 크기로는 ${Math.round(p1.thermo/Math.max(1e-6,V.thermo)*100)}%만 작동합니다(뭍에서는 약 4 cm, 물속에서는 약 1 m부터 완전히 작동).`;
 if(k==='aggress'&&p1.wH<0.05)lim='섭취 비중이 거의 없어 포식성이 쓰이지 않습니다.';
 return {base,it,lim,dc:p1.cost-p0.cost,cost:p1.cost};}
function gfxHTML(g,i,ctx){const r=geneEff(g,i,ctx);const ev=ENVN[G[i].k];if(!r)return '';
 if(r.same)return `<span class="gb">${esc(r.same)} — 직접 비용·효과 없음</span>${ev?`<span class="ge">${esc(ev)}</span>`:''}`;
 const dn=r.it.filter(x=>x.cls==='dn'),up=r.it.filter(x=>x.cls!=='dn');
 return `<span class="gb">${esc(r.base)}</span>${dn.length?`<span class="gl2">손해</span>${dn.slice(0,5).map(x=>`<span class="dn">${esc(x.n)} ${x.txt}</span>`).join('')}`:''}${up.length?`<span class="gl2">이득</span>${up.slice(0,5).map(x=>`<span class="${x.cls}">${esc(x.n)} ${x.txt}</span>`).join('')}`:''}${r.lim?`<span class="gw">⚠ ${esc(r.lim)}</span>`:''}${!r.it.length&&!r.lim?'<span class="gb">계산상 직접 바뀌는 수치 없음</span>':''}${ev?`<span class="ge">${esc(ev)}</span>`:''}`;}
function secSum(g,keys,ctx){let dc=0,cost=0;const vals=keys.map(k=>{const i=GI[k];const r=geneEff(g,i,ctx);if(r&&!r.same){dc+=r.dc;cost=r.cost;}return `${G[i].n} ${fmtGene(i,E.toReal(i,E.normShare(new Float32Array(g))[i]),g)}`;});
 const pc=cost>0?dc/cost*100:0;return {txt:vals.join(' · '),pc};}
function gfxRefresh(root,g,pre){const ctx=gfxCtx(pre);root.querySelectorAll(`[data-gfx^="${pre}:"]`).forEach(el=>{const i=+el.dataset.gfx.split(':')[1];el.innerHTML=gfxHTML(g,i,ctx);});
 root.querySelectorAll(`[data-gsum^="${pre}:"]`).forEach(el=>{const id=el.dataset.gsum.split(':')[1];let keys=null;for(const c in GSEC)for(const sec of GSEC[c])if(sec[0]===id)keys=sec[2];if(!keys)return;const s=secSum(g,keys,ctx);
  el.innerHTML=`<span class="gst">${esc(s.txt)}</span>${Math.abs(s.pc)>=1?`<span class="gsc ${s.pc>0?'dn':'up'}">유지비의 ${Math.round(Math.abs(s.pc))}%${s.pc>0?'':' 절약'}</span>`:''}`;});}

function gNum(ge,g){const i=ge.i;if(ge.share)return shareOf(g,i)*100;const v=E.toReal(i,g[i]);return ge.min==null?v*100:v;}
function gUnit(ge){return ge.min==null?'%':(ge.u||'');}
function gIsX(ge,g){if(!E.GX[ge.k])return false;const v=E.toReal(ge.i,g[ge.i]);return v<ge.min0*(1-1e-9)-1e-12||v>ge.max0*(1+1e-9)+1e-12;}
function geneRowHTML(ge,g,pre,nav){
 const i=ge.i,cur=E.toReal(i,g[i]);let ctl;const xo=E.geneExt&&!ge.opt&&!ge.mask;
 if(ge.opt)ctl=`<div class="seg" data-gopt="${i}" role="group" aria-label="${esc(ge.n)}">${ge.opt.map((o,k)=>`<button type="button" data-v="${k}" class="${k===cur?'on':''}" aria-pressed="${k===cur}">${esc(o)}</button>`).join('')}</div>`;
 else if(ge.mask)ctl=`<div class="seg multi" data-gmask="${i}" role="group" aria-label="${esc(ge.n)}">${ge.mask.map((o,b)=>`<button type="button" data-b="${b}" class="${(cur>>b)&1?'on':''}" aria-pressed="${!!((cur>>b)&1)}">${esc(o)}</button>`).join('')}</div><div class="mdesc" id="${pre}md">${maskDesc(cur)}</div>`;
 else ctl=`<input type="range" id="${pre}gi_${i}" data-gi="${i}" min="0" max="1" step="${1/255}" value="${ge.share?shareOf(g,i):g[i]}">`;
 return `<div class="row${xo&&gIsX(ge,g)?' xv':''}" id="${pre}g_${ge.k}"><div class="rl"><label${ge.type==='cont'?` for="${pre}gi_${i}"`:''}>${esc(ge.n)}${ge.k==='hue'?` <span class="sw" id="${pre}hueSw" style="background:${D.hsl(cur,60,55)}"></span>`:''}<span class="xbadge">극한 값</span></label>${xo?`<span class="nxw"><input class="nx mono" id="${pre}gnx_${i}" data-gnx="${i}" inputmode="decimal" value="${numStr(gNum(ge,g))}" aria-label="${esc(ge.n)} 직접 입력"><em>${esc(gUnit(ge))}</em></span>`:''}<output id="${pre}go_${i}">${esc(fmtGene(i,cur,g))}</output></div>${ctl}<small>${esc(ge.d)}</small><div class="gfx" data-gfx="${pre}:${i}">${gfxHTML(g,i,gfxCtx(pre))}</div>${xChips(ge.x,nav)}</div>`;
}
function geneEditorHTML(g,pre,nav){const ctx=gfxCtx(pre);return `<div class="gall"><button type="button" class="btn sm" data-gall="1">모두 펼치기</button><button type="button" class="btn sm" data-gall="0">모두 접기</button><span class="mut">각 형질 아래 작은 글씨: 그 값 때문에 무엇이 얼마나 줄고 느는지</span></div>`+Object.keys(E.CATS).map(c=>`<div class="grp" id="${pre}cat_${c}"><h3><i style="background:${CATC[c]}"></i>${E.CATS[c]}</h3>${GSEC[c].map(([id,n,keys])=>{const sm=secSum(g,keys,ctx);return `<details class="gsec" data-sec="${id}"${gsecOpen[id]?' open':''}><summary><b>${n}</b><span class="gsum" data-gsum="${pre}:${id}"><span class="gst">${esc(sm.txt)}</span>${Math.abs(sm.pc)>=1?`<span class="gsc ${sm.pc>0?'dn':'up'}">유지비의 ${Math.round(Math.abs(sm.pc))}%${sm.pc>0?'':' 절약'}</span>`:''}</span></summary>${id==='energy'?shareBarHTML(pre,g):''}${keys.map(k=>geneRowHTML(G[GI[k]],g,pre,nav)).join('')}</details>`;}).join('')}</div>`).join('');}
function bindGeneEditor(root,g,pre,onCh0){
 const onCh=i=>{onCh0(i);gfxRefresh(root,g,pre);};
 root.querySelectorAll('details.gsec').forEach(d=>d.addEventListener('toggle',()=>{gsecOpen[d.dataset.sec]=d.open?1:0;gsecSave();}));
 root.querySelectorAll('[data-gall]').forEach(b=>b.onclick=()=>{const v=b.dataset.gall==='1';root.querySelectorAll('details.gsec').forEach(d=>{d.open=v;gsecOpen[d.dataset.sec]=v?1:0;});gsecSave();});
 const upd=i=>{const o=$(pre+'go_'+i);if(o)o.textContent=fmtGene(i,E.toReal(i,g[i]),g);const nx=$(pre+'gnx_'+i);if(nx&&document.activeElement!==nx)nx.value=numStr(gNum(G[i],g));const row=$(pre+'g_'+G[i].k);if(row&&E.geneExt)row.classList.toggle('xv',gIsX(G[i],g));};
 root.querySelectorAll('input[data-gnx]').forEach(el=>{if(!el.id.startsWith(pre+'gnx_'))return;el.addEventListener('change',()=>{const i=+el.dataset.gnx,ge=G[i];let v=parseFloat(String(el.value).replace(/,/g,''));const sl=$(pre+'gi_'+i);if(!Number.isFinite(v)||!sl){el.value=numStr(gNum(ge,g));return;}
  let t;if(ge.share)t=clamp(v/100,0,1);else if(ge.min==null)t=clamp(v/100,0,1);else t=E.toNorm(i,clamp(v,ge.min,ge.max));sl.value=t;sl.dispatchEvent(new Event('input'));el.value=numStr(gNum(ge,g));});});
 const updShare=()=>{E.SHARE.forEach((i,k)=>{const v=shareOf(g,i);const b=$(pre+'sb'+k),t=$(pre+'sbt'+k),sl=$(pre+'gi_'+i);if(b)b.style.width=v*100+'%';if(t)t.textContent=Math.round(v*100)+'%';if(sl&&document.activeElement!==sl)sl.value=v;upd(i);});};
 root.querySelectorAll(`input[data-gi]`).forEach(el=>{if(!el.id.startsWith(pre+'gi_'))return;el.addEventListener('input',()=>{const i=+el.dataset.gi;const v=+el.value;
  if(G[i].share){const others=E.SHARE.filter(j=>j!==i);let o=0;for(const j of others)o+=g[j];let tot=0;for(const j of E.SHARE)tot+=g[j];const rest=1-v;
   g[i]=v;if(o<1e-6)others.forEach(j=>g[j]=rest/2);else others.forEach(j=>g[j]=g[j]/o*rest);
   updShare();}
  else{g[i]=Math.round(v*255)/255;upd(i);if(G[i].k==='hue'){const sw=$(pre+'hueSw');if(sw)sw.style.background=D.hsl(E.toReal(i,g[i]),60,55);}}
  onCh(i);});});
 root.querySelectorAll('[data-gopt]').forEach(box=>{const i=+box.dataset.gopt;if(!box.closest('#'+(pre?pre+'cat_':'cat_')+G[i].c))return;box.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=+b.dataset.v;g[i]=E.toNorm(i,k);box.querySelectorAll('button').forEach(x=>{const on=+x.dataset.v===k;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});upd(i);onCh(i);});});
 root.querySelectorAll('[data-gmask]').forEach(box=>{const i=+box.dataset.gmask;if(!box.closest('#'+(pre?pre+'cat_':'cat_')+G[i].c))return;box.querySelectorAll('button').forEach(b=>b.onclick=()=>{let m=E.toReal(i,g[i]);const bit=1<<+b.dataset.b;const nm=m^bit;if(!nm){b.classList.add('shake');setTimeout(()=>b.classList.remove('shake'),400);return;}
  g[i]=E.toNorm(i,nm);box.querySelectorAll('button').forEach(x=>{const on=!!((nm>>+x.dataset.b)&1);x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});const md=$(pre+'md');if(md)md.innerHTML=maskDesc(nm);upd(i);onCh(i);});});
}
function dnaHTML(g){const s=E.toDNA(g);let h='';for(let i=0;i<NG;i++)h+=`<span data-gi="${i}" style="color:${CATC[G[i].c]}" title="${esc(G[i].n)}">${s.substr(i*4,4)}</span>${i%8===7?' ':''}`;return h;}

/* ================= 설정 화면 ================= */
const STEPS=['항성','행성','유전체','시뮬레이션'];
let step=0,diag=null,diagT=0,prevRAF=0,globeRot=0;
function renderSteps(){$('steps').innerHTML=STEPS.map((n,i)=>`<button type="button" data-step="${i}" class="${i===step?'on':''}" aria-current="${i===step?'step':'false'}"><b>${i+1}</b>${n}</button>`).join('');
 $('steps').querySelectorAll('button').forEach(b=>b.onclick=()=>goStep(+b.dataset.step));
 $('bPrev').style.visibility=step?'visible':'hidden';$('bNext').hidden=step===3;}
function goStep(i,noScroll){step=i;renderSteps();renderStage();if(!noScroll)window.scrollTo({top:0});}
$('bPrev').onclick=()=>goStep(Math.max(0,step-1));
$('bNext').onclick=()=>goStep(Math.min(3,step+1));
$('bGo').onclick=()=>startSim();
$('bTour').onclick=()=>askTour(true);
function chipsHTML(list,cls){return `<div class="chips">${list.map((p,i)=>`<button type="button" class="chip" data-${cls}="${i}">${esc(p[0])}</button>`).join('')}</div>`;}
function renderStage(){
 cancelAnimationFrame(prevRAF);
 const P=$('prev'),C=$('ctrls');C.classList.remove('locked');
 if(step===0){
  P.innerHTML=`<div class="fig" style="aspect-ratio:16/10"><canvas id="cvStar"></canvas></div><div class="stats" id="stStar"></div><p class="note">스펙트럼의 초록 세로선은 지금 유전체의 광합성 색소가 흡수하는 파장, 아래 초록 띠는 물이 액체로 있을 수 있는 생명 가능 지대입니다.</p>`;
  C.innerHTML=`<div class="grp" id="grpStarPre"><h3>항성 종류</h3><p>프리셋을 고른 뒤 세부 값을 조정하세요. ↔ 표시는 그 값과 연결된 다른 요인입니다(누르면 이동).</p>${chipsHTML(STAR_PRE,'sp')}</div><div class="grp"><h3>항성 성질 ${xlBox('star')}</h3>${STAR_P.map(p=>paramRow(p,cfg.star,'star',true)).join('')}</div>`;
  C.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{Object.assign(cfg.star,STAR_PRE[+b.dataset.sp][1]);cfg.star.flare=E.flareAuto(cfg.star.mass);renderStage();changed();});
  bindXl(C);lockIfChallenge(C);
  bindParams(C,STAR_P,cfg.star,k=>{if(k==='mass'){cfg.star.flare=E.flareAuto(cfg.star.mass);$('star_i_flare').value=cfg.star.flare;$('star_o_flare').textContent=STAR_P[3].f(cfg.star.flare);}changed();},'star');
 }else if(step===1){
  P.innerHTML=`<div class="fig" style="aspect-ratio:1/1;max-width:420px;align-self:center;width:100%"><canvas id="cvGlobe"></canvas></div><div class="legend"><span><i style="background:#2a6f96"></i>바다</span><span><i style="background:#d6e6ef"></i>얼음·눈</span><span><i style="background:#8d7656"></i>육지(더울수록 황토색, 추울수록 회색)</span></div><div class="stats" id="stPlanet"></div><div id="climNote" class="note"></div>`;
  C.innerHTML=`<div class="grp"><h3>행성 종류 ${xlBox('planet')}</h3><p>프리셋은 지금 고른 항성에 맞춰 거리를 자동 조정합니다.</p>${chipsHTML(PLANET_PRE,'pp')}</div>`+
   PLANET_G.map((g,gi)=>`<div class="grp" id="grpPl${gi}"><h3>${g.g}</h3>${gi===0?'<button class="btn sm" type="button" id="bHZ" style="margin:4px 0 2px">생명 가능 지대 한가운데로</button>':''}${g.items.map(p=>paramRow(p,cfg.planet,'planet',true)+(p.k==='o2'?gasRowHTML():'')).join('')}</div>`).join('');
  C.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{applyPlanetPreset(cfg,PLANET_PRE[+b.dataset.pp][1]);renderStage();changed();});
  $('bHZ').onclick=()=>{cfg.planet.a=clamp(Math.sqrt(starL(cfg)/0.85),0.01,30);renderStage();changed();};
  bindParams(C,PLANET_P,cfg.planet,k=>{if(k==='pres'||GASK.includes(k))gasSync(k);changed();},'planet');bindXl(C);
  lockIfChallenge(C);tidalSync();
 }else if(step===2){
  P.innerHTML=`<canvas class="crea" id="cvCrea" style="margin:0"></canvas><div id="phTxt"></div><div id="verd"></div><div class="dnabox"><div class="dnah"><span>유전체 코드 · 176 염기 (유전자 하나 = 염기 4개 = 256단계)</span><span style="display:flex;gap:6px"><button class="btn sm" type="button" id="bCopy">복사</button><button class="btn sm" type="button" id="bPaste">붙여넣기</button></span></div><div class="dna" id="dna"></div><div id="pasteBox" hidden style="margin-top:8px"><textarea class="inp mono" id="pasteTa" rows="3" placeholder="ACGT로 된 176자 유전체 코드" style="font-size:13px"></textarea><div style="display:flex;gap:6px;margin-top:6px;align-items:center"><button class="btn sm pri" type="button" id="bApply">적용</button><span class="note" id="pasteMsg"></span></div></div></div><div class="legend">${Object.entries(E.CATS).map(([k,n])=>`<span><i style="background:${CATC[k]}"></i>${n}</span>`).join('')}</div>`;
  const cats=Object.keys(E.CATS);
  C.innerHTML=`<div class="grp"><h3>유전체 프리셋 ${xlBox('gene')}</h3><p>출발점을 고르고 아래에서 형질을 하나하나 바꾸세요. 비율로 정할 수 없는 형질(세포 구조·호흡·골격·생식 방식 등)은 버튼으로 고릅니다.</p>${chipsHTML(GENOME_PRE,'gp')}<div class="chips" style="margin-top:10px">${cats.map(c=>`<button type="button" class="chip" data-jump="${c}"><span class="sw" style="background:${CATC[c]}"></span>${E.CATS[c]}</button>`).join('')}</div></div>`+geneEditorHTML(cfg.genome,'',true);
  C.querySelectorAll('[data-gp]').forEach(b=>b.onclick=()=>{const v=GENOME_PRE[+b.dataset.gp][1];if(v===null){const r=E.mulberry(Date.now()&0xffffff);cfg.genome=E.normShare(new Float32Array(NG).map(()=>Math.round(r()*255)/255));}else cfg.genome=genomeFromPreset(v);renderStage();changed();});
  C.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>$('cat_'+b.dataset.jump).scrollIntoView({behavior:'smooth',block:'start'}));
  bindGeneEditor(C,cfg.genome,'',()=>{$('dna').innerHTML=dnaHTML(cfg.genome);changed();});bindXl(C);
  $('dna').innerHTML=dnaHTML(cfg.genome);
  $('dna').onclick=e=>{const sp=e.target.closest('[data-gi]');if(!sp)return;goTarget(G[+sp.dataset.gi].k);};
  $('bCopy').onclick=()=>copyText(E.toDNA(cfg.genome),$('bCopy'));
  $('bPaste').onclick=()=>{$('pasteBox').hidden=!$('pasteBox').hidden;};
  $('bApply').onclick=()=>{const g=E.fromDNA($('pasteTa').value);if(!g){$('pasteMsg').textContent='A·C·G·T 글자가 176개 있어야 합니다(예전 156글자 코드도 읽고, 새 형질은 기본값으로 채웁니다).';return;}cfg.genome=g;renderStage();changed();};
 }else{
  P.innerHTML=`<div class="fig" style="aspect-ratio:2/1"><canvas id="cvSum"></canvas></div><div id="verd"></div><div class="stats" id="stSum"></div>`;
  C.innerHTML=`<div class="grp" id="grpSim"><h3>시뮬레이션 설정</h3>${SIM_P.map(p=>paramRow(p,cfg.sim,'sim',false)).join('')}</div><div class="grp"><h3>점 하나는 무엇인가요?</h3><p style="font-size:14px;color:var(--ink)">지도 위 점 하나는 개체 하나가 아니라 같은 유전형을 공유하는 <b>개체군</b>입니다. 개체군은 에너지를 모으고, 돌연변이를 지닌 새 개체군을 퍼뜨리고, 환경이 맞지 않으면 사라집니다. 유전 거리가 충분히 벌어지면 새 종이 됩니다.</p></div>`;
  bindParams(C,SIM_P,cfg.sim,()=>changed(),'sim');
  if(CH(cfg.sim.ch)){Object.assign(cfg.sim,CH_SIM);$('grpSim').insertAdjacentHTML('afterbegin','<p class="note"><b>도전 과제 중에는 시뮬레이션 설정이 표준값으로 고정됩니다(처음 나타날 장소만 고를 수 있음).</b></p>');Object.keys(CH_SIM).forEach(k=>C.querySelectorAll('#sim_i_'+k+',[id^="sim_"][id$="_'+k+'"]').forEach(x=>{if(x.tagName==='INPUT'||x.tagName==='SELECT'||x.tagName==='BUTTON')x.disabled=true;}));}
 }
 bindXChips(C);
 changed(true);
}
function lockIfChallenge(C){const c=CH(cfg.sim.ch);C.classList.toggle('locked',!!c);if(!c)return;C.insertAdjacentHTML('afterbegin',`<div class="lockmsg"><span>도전 과제 <b>${esc(c.n)}</b> 진행 중 — 항성·행성 조건은 고정됩니다.</span><button class="btn sm" type="button" id="bUnlock">자유 실험으로 바꾸기</button></div>`);$('bUnlock').onclick=()=>{applyChallenge('');save();renderModes();renderStage();};}
function changed(now){tidalSync();save();clearTimeout(diagT);diagT=setTimeout(updatePreview,now?0:140);updateFootSum();}
function updateFootSum(){const b=E.starBase(cfg.star.mass,cfg.star.metal);$('fsum').textContent=`${E.specType(b.T)} · ${fx(cfg.planet.a,2)} AU · ${fx(cfg.planet.mass,2)} M⊕ · ${E.describe(E.decode(cfg.genome))}`;}
function updatePreview(){
 if($('setup').hidden)return;
 diag=E.diagnose({star:cfg.star,planet:cfg.planet,sim:Object.assign({},cfg.sim),genome:cfg.genome});
 const s=diag.s;
 if(step===0)drawStarPrev(s);else if(step===1){drawPlanetStats(s);startGlobePrev(s);}else if(step===2){drawCreaturePrev();verdict();}else{drawSumPrev(s);verdict();}
}
const climateTxt=s=>fx(s.clim.Ts-273.15,1)+'°C';
function stHTML(a){return a.map(([k,v])=>`<div class="st"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');}
function fit(cv){const r=cv.getBoundingClientRect();const d=DPR();const W=Math.max(10,Math.round(r.width)),H=Math.max(10,Math.round(r.height));if(cv.width!==W*d||cv.height!==H*d){cv.width=W*d;cv.height=H*d;}const ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return {ctx,W,H};}
function drawStarPrev(s){
 const cv=$('cvStar');if(!cv)return;const {ctx,W,H}=fit(cv);
 const st=s.star,b=s.starB;ctx.fillStyle='#02050a';ctx.fillRect(0,0,W,H);
 const sr=clamp(10+Math.log10(st.R*10+1)*22,8,60);const sx=Math.min(W*0.16,80),sy=H*0.33;
 D.starGlow(ctx,sx,sy,sr*0.7,st.T);
 const x0=Math.min(W*0.34,sx+sr*2),x1=W-12,y0=14,y1=H*0.6;const sp=E.photonSpec(st.T);
 for(let i=0;i<72;i++){const l=380+i*10;const xa=x0+(i/72)*(x1-x0),xb=x0+((i+1)/72)*(x1-x0);const h=sp[i]*(y1-y0-10);const c=l<=750?D.wlRGB(l):[70,30,30];ctx.fillStyle=D.rgb(c,l<=750?0.85:0.55);ctx.fillRect(xa,y1-h,xb-xa+0.6,h);}
 ctx.strokeStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.moveTo(x0,y1+0.5);ctx.lineTo(x1,y1+0.5);ctx.stroke();
 ctx.fillStyle='#8fa2b0';ctx.font='11px IBM Plex Mono, monospace';ctx.textAlign='center';
 for(const l of [400,550,700,850,1000]){ctx.fillText(l,x0+(l-380)/720*(x1-x0),y1+13);}
 ctx.textAlign='left';ctx.fillText('광자 수 / 파장(nm)',x0,y0+2);
 const pig=E.decode(cfg.genome).pigment;const px=x0+(pig-380)/720*(x1-x0);ctx.strokeStyle='#4fe3b0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,y0+8);ctx.lineTo(px,y1);ctx.stroke();ctx.lineWidth=1;
 const ay=H*0.84,ax0=12,ax1=W-12;const lx=a=>ax0+(Math.log10(a)+2)/(Math.log10(30)+2)*(ax1-ax0);
 const L=st.L,[hi,ho]=E.hz(st);
 ctx.fillStyle='rgba(79,227,176,.3)';ctx.fillRect(lx(clamp(hi,0.01,30)),ay-12,Math.max(3,lx(clamp(ho,0.01,30))-lx(clamp(hi,0.01,30))),24);
 ctx.strokeStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.moveTo(ax0,ay);ctx.lineTo(ax1,ay);ctx.stroke();
 ctx.fillStyle='#8fa2b0';for(const a of [0.01,0.1,1,10]){ctx.textAlign=a===0.01?'left':'center';ctx.fillText(a+' AU',a===0.01?ax0:lx(a),ay+24);}
 ctx.textAlign='center';const pa=lx(clamp(cfg.planet.a,0.01,30));ctx.fillStyle='#e6eef3';ctx.beginPath();ctx.arc(pa,ay,5,0,7);ctx.fill();ctx.fillText('행성',pa,ay-16);
 $('stStar').innerHTML=stHTML([['분광형',E.specType(b.T)],['광도(지금)',fx(st.L,st.L<0.01?4:st.L<10?3:0)+' L☉'],['표면 온도',Math.round(st.T).toLocaleString()+' K'],['반지름',fx(st.R,2)+' R☉'],['빛이 가장 센 파장',Math.round(2.898e6/st.T)+' nm '+D.wlName(2.898e6/st.T)],['주계열 수명',fmtGyr(b.tau)],['생명 가능 지대',fx(hi,hi<0.1?3:2)+'–'+fx(ho,ho<0.1?3:2)+' AU'],['자외선(태양=1)',fx(E.uvRel(st.T),2)],['지금 단계',st.phase]]);
 if(st.phase!=='주계열'){const w=st.sn?`이 별은 생명이 시작되기 전에 이미 초신성으로 터져 ${st.phase}이(가) 되었습니다. 생명이 시작될 때 별의 나이를 수명(${fmtGyr(b.tau)})보다 짧게 하세요.`:st.phase==='백색왜성'?`이 별은 이미 연료를 다 쓰고 백색왜성이 되었습니다. 생명이 시작될 때 별의 나이를 수명(${fmtGyr(b.tau)})보다 짧게 하세요.`:`이 별은 이미 주계열을 벗어나 ${st.phase} 단계입니다.`;$('stStar').insertAdjacentHTML('beforeend',`<p class="note" style="color:var(--warn);grid-column:1/-1">${w}</p>`);}
}
function drawPlanetStats(s){
 const pb=s.pb,c=s.clim,L=s.star.L,[hi,ho]=E.hz(s.star),a=cfg.planet.a;
 const hz=a<hi?'안쪽(너무 뜨거움)':a>ho?'바깥(너무 추움)':'생명 가능 지대 안';const sumG=cfg.planet.co2+cfg.planet.ch4+cfg.planet.o2;
 $('stPlanet').innerHTML=stHTML([['표면 평균 기온',climateTxt(s)],['온실효과 없을 때',fx(c.Teq-273.15,0)+'°C'],['받는 빛(지구=1)',fx(s.S,2)],['위치',hz],['반지름',fx(pb.R,2)+' R⊕'],['표면 중력',fx(pb.g,2)+' g'],['물의 끓는점',fx(c.Tb-273.15,0)+'°C'],['얼음 덮인 면적',Math.round(c.ice*100)+'%'],['반사율(알베도)',fx(c.A,2)],['지표 자외선',fx(s.rad.uv,2)]]);
 let n='';
 if(s.evap)n+='<b style="color:var(--bad)">너무 뜨거워 바다가 끓어 증발합니다(폭주 온실).</b> ';
 else if(c.Ts<250&&cfg.planet.ocean>0)n+='표면 바다가 대부분 얼어 있습니다. 생명은 얼음 아래 열수구에서 버틸 수 있습니다. ';
 const z=E.settle(s);n+=s.evap?'물이 사라지면 풍화도 멈춰서, 화산이 내놓는 CO₂가 계속 쌓입니다.':'시작 후에는 화산의 CO₂ 방출과 암석 풍화가 균형을 이루며 기후를 조절합니다.';
 if(z)n+=z.ice>0.85||z.T<263?' 이 설정은 너무 추워서 행성이 얼어붙은 채로 지내기 쉽습니다.':z.cyc?' 이 설정은 행성이 얼어붙었다 녹기를 되풀이하기 쉽습니다. 화산 활동을 키우거나 별에 가까이 두면 따뜻해집니다.':` 이 설정이면 기온이 약 ${fx(z.T-273.15,0)}°C로 맞춰집니다. 화산이 셀수록, 뭍이 좁을수록 더워지고, 식물이 뭍을 덮으면 몇 도 내려갑니다.`;
 $('climNote').innerHTML=n;
}
function startGlobePrev(s){
 const cv=$('cvGlobe');if(!cv)return;cancelAnimationFrame(prevRAF);const gl=glr();let td=null;
 if(gl){gl.update(s,D.fields(s),{size:1024});glOwner=s;const A=D.air(s);const loop=()=>{if(!$('cvGlobe')||$('setup').hidden||glOwner!==s||gl.lost)return;const {ctx,W,H}=fit(cv);if(W>20){globeRot+=0.25;const k=cv.width/W;
   if(gl.draw({W:cv.width,H:cv.height,globe:1,cx:cv.width/2,cy:cv.height/2,R:Math.min(W,H)*0.42*k,rot:cfg.planet.lock>0.5?55:globeRot,tilt:18,lock:cfg.planet.lock>0.5,time:performance.now()/1000,A}))ctx.drawImage(gl.cv,0,0,W,H);}prevRAF=requestAnimationFrame(loop);};loop();return;}
 {const tex=document.createElement('canvas');D.texture(s,'terrain',tex);td=tex.getContext('2d').getImageData(0,0,tex.width,tex.height);}
 const loop=()=>{if(!$('cvGlobe')||$('setup').hidden)return;const {ctx,W,H}=fit(cv);ctx.fillStyle='#02050a';ctx.fillRect(0,0,W,H);stars(ctx,W,H,3);
  globeRot+=0.25;drawGlobe(ctx,td,W/2,H/2,Math.min(W,H)*0.42,cfg.planet.lock>0.5?55:globeRot,18,s,cfg.planet.lock>0.5);prevRAF=requestAnimationFrame(loop);};
 loop();
}
function stars(ctx,W,H,seed){let r=seed*99991;const rn=()=>{r=(r*16807)%2147483647;return r/2147483647;};ctx.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<90;i++){ctx.globalAlpha=0.15+rn()*0.6;ctx.fillRect(rn()*W,rn()*H,1,1);}ctx.globalAlpha=1;}

/* ---------- 구체 렌더링 ----------
   그래픽 칩(gl.js)이 있으면 그쪽에서 그리고, 없거나 멈추면 아래의 drawGlobe로 그립니다 */
let GLR=null,glOff=!window.EVO_GL,glOwner=null;
function glr(){if(GLR&&!GLR.lost)return GLR;if(glOff)return null;const c=document.createElement('canvas');GLR=window.EVO_GL.make(c,{onlost(){glOff=true;glOwner=null;bgKey='';lastTexT=-1;if(mapBg===c)mapBg=mkBg(c);}});if(GLR&&GLR.soft&&!window.EVO_SOFTGL)GLR=null;/* 그래픽 칩 없이 흉내만 내는 기기에서는 2D 방식이 더 빠릅니다 */if(!GLR)glOff=true;return GLR;}
let gCache=null;
function drawGlobe(ctx,td,cx,cy,R,rot,tiltDeg,s,lock,q,reuse){
 const d=DPR();const Rp=Math.max(10,Math.min(360,Math.round(R*d*(q||1))));const size=Rp*2;
 if(!gCache||gCache.Rp!==Rp||gCache.tilt!==tiltDeg){
  const n=size*size,lat=new Float32Array(n),dl=new Float32Array(n),sh=new Float32Array(n),ok=new Uint8Array(n);const p0=tiltDeg*Math.PI/180;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x;const X=(x-Rp+0.5)/Rp,Y=(Rp-y-0.5)/Rp;const rho=Math.sqrt(X*X+Y*Y);if(rho>=1)continue;ok[i]=1;const c=Math.asin(rho);
   const la=rho<1e-9?p0:Math.asin(Math.cos(c)*Math.sin(p0)+Y*Math.sin(c)*Math.cos(p0)/rho);const lo=Math.atan2(X*Math.sin(c),rho*Math.cos(c)*Math.cos(p0)-Y*Math.sin(c)*Math.sin(p0));
   lat[i]=la*180/Math.PI;dl[i]=lo*180/Math.PI;const Z=Math.sqrt(1-rho*rho);sh[i]=Math.max(0,-0.45*X+0.35*Y+0.82*Z);}
  gCache={Rp,tilt:tiltDeg,lat,dl,sh,ok,size,img:new ImageData(size,size)};}
 const g=gCache,dd=g.img.data,src=td.data,tw=td.width,th=td.height;
 if(!(reuse&&g.cv&&g.cv.width===size&&g.drawn))for(let i=0;i<size*size;i++){const o=i*4;if(!g.ok[i]){dd[o+3]=0;continue;}
  const lon=g.dl[i]+rot;let u=((lon+180)/360)%1;if(u<0)u+=1;const sx=Math.min(tw-1,u*tw|0),sy=Math.min(th-1,(90-g.lat[i])/180*th|0);const si=(sy*tw+sx)*4;
  let b;if(lock){const la=g.lat[i]*Math.PI/180,lo2=lon*Math.PI/180;b=0.12+0.8*Math.max(0,Math.cos(la)*Math.cos(lo2))+0.1*g.sh[i];}else b=0.28+0.82*g.sh[i];
  dd[o]=Math.min(255,src[si]*b);dd[o+1]=Math.min(255,src[si+1]*b);dd[o+2]=Math.min(255,src[si+2]*b);dd[o+3]=255;}
 const tmp=g.cv||(g.cv=document.createElement('canvas'));if(!(reuse&&tmp.width===size&&g.drawn)){if(tmp.width!==size)tmp.width=size;if(tmp.height!==size)tmp.height=size;tmp.getContext('2d').putImageData(g.img,0,0);g.drawn=1;}
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(tmp,cx-R,cy-R,R*2,R*2);
 const P=s?s.P:1;const ag=ctx.createRadialGradient(cx,cy,R*0.96,cx,cy,R*1.12);const ac=s&&s.atm.O2>0.05?'120,180,255':'200,170,130';ag.addColorStop(0,`rgba(${ac},${clamp(0.15+0.1*Math.log10(P+1),0.05,0.5)})`);ag.addColorStop(1,`rgba(${ac},0)`);ctx.fillStyle=ag;ctx.beginPath();ctx.arc(cx,cy,R*1.12,0,7);ctx.fill();ctx.restore();
}
function projGlobe(lat,lon,rot,tiltDeg){const p0=tiltDeg*Math.PI/180,la=lat*Math.PI/180,dl=(lon-rot)*Math.PI/180;return [Math.cos(la)*Math.sin(dl),Math.cos(p0)*Math.sin(la)-Math.sin(p0)*Math.cos(la)*Math.cos(dl),Math.sin(p0)*Math.sin(la)+Math.cos(p0)*Math.cos(la)*Math.cos(dl)];}

function drawCreaturePrev(){const cv=$('cvCrea');if(!cv)return;const {ctx,W,H}=fit(cv);const V=E.decode(cfg.genome);const say=()=>{D.tag(ctx,H,'크기 '+fmtGene(GI.size,V.size));};
 D.creature(ctx,V,W,H,7,say,{turn:1});
 const ph=diag.ph;const ld=E.longDesc(V);$('phTxt').innerHTML=`<div style="font-size:17px;font-weight:600">${esc(E.describe(V))}</div><p class="note" style="margin:4px 0 0">${esc(ld.text)} ${ld.odd?`지구에는 없는 몸: ${esc(ld.odd)}. 사는 모습이 비슷한 생물`:'지구에서 비슷한 생물'}: ${esc(ld.analog)}.</p><div class="note">세대 ${fmtGen(ph.genY)} · 유지비 ${fx(ph.cost*100,1)}%/단계</div>`;}
function fmtGen(y){return y<1/365?fx(y*8760,1)+'시간':y<1?fx(y*365,1)+'일':fx(y,1)+'년';}
function verdict(){
 const el=$('verd');if(!el)return;const d=diag;const parts=Object.entries(d.parts).filter(([k,v])=>v>0.05).sort((a,b)=>b[1]-a[1]).slice(0,3);
 let cls,title;const esc2=d.tlEscort;const ok=esc2?(esc2.ok&&d.via>0.6):d.via>0.6&&d.net>0.045;
 if(d.s.evap){cls='bad';title='이 행성은 바다가 끓고 있어 생존이 불가능합니다';}
 else if(ok&&(esc2||d.viable>0.08)){cls='ok';title='살아남을 수 있습니다';}else if(d.via>0.25&&d.net>-0.01){cls='warn';title='아슬아슬합니다';}else{cls='bad';title='금방 멸종할 가능성이 큽니다';}
 const ps=parts.length?'주요 부담: '+parts.map(([k])=>E.SNAMES[k]+(k==='temp'?` (최적 ${fmtGene(GI.topt,d.ph.V.topt)}, 그곳 ${fx(d.s.cell.T[d.best]-273.15,0)}°C)`:'')).join(', '):'환경 스트레스 없음';
 const tips=[];const V=d.ph.V,ph=d.ph;
 if(d.net<0.01&&ph.wP>0.25){const tb=E.pigTables(d.s.star.T),oc=d.s.cell.ocean[d.best],ox=V.oxygenic_i,bp=E.bestPig(d.s.star.T,ox,oc?ph.zi:null),bv=bp.v,cur=(oc?tb.aq[ph.pig*E.ZL+ph.zi]:tb.land[ph.pig])*E.pigU(V.pigment,ox);if(bv>cur*1.3)tips.push(`이 별빛과 수심에는 색소 파장 약 ${Math.round(bp.l)} nm가 유리합니다(효율 ${Math.round(cur*100)}% → ${Math.round(bv*100)}%).`);if(oc&&V.depth>0.3)tips.push('얕은 곳으로 올라오면 빛을 더 받습니다.');}
 if(d.parts.temp>0.3)tips.push(`그곳 온도(${fx(d.s.cell.T[d.best]-273.15,0)}°C)에 맞게 최적 온도나 내성 폭을 조정해 보세요.`);
 if(d.net<0.01&&ph.wC>0.3&&V.depth<0.5)tips.push('화학합성은 깊은 열수구 근처(수심 선호 ↑)에서 잘 됩니다.');
 if(d.parts.o2need>0.2)tips.push('큰 몸은 호기성 호흡과 대기 산소가 필요합니다. 산소가 없는 행성이라면 작게 시작하세요.');
 if(d.parts.oxy>0.2)tips.push('산소가 독이 됩니다. 산소 독성 내성을 높이거나 호흡 방식을 바꾸세요.');
 if(d.parts.rad>0.2)tips.push('자외선·방사선이 강합니다. 방사선 내성·외피를 높이거나 더 깊이 살게 하세요.');
 if(d.parts.size>0.2)tips.push('몸이 크면 진핵형 세포와 다세포성이 필요합니다.');
 if(d.net<0.01&&!tips.length&&!esc2)tips.push(`얻는 에너지가 유지비(${fx(ph.cost*100,1)}%/단계)를 못 따라갑니다. 비싼 형질을 낮추거나 영양 방식 비율을 바꿔 보세요.`);
 el.innerHTML=`<div class="verdict ${cls}"><b>${title}</b>가장 좋은 곳: ${esc(d.place)} · 살 수 있는 면적 ${Math.round(d.viable*100)}% · 에너지 수지 ${d.net>0?'흑자':'적자'} (${d.net>=0?'+':''}${fx(d.net*100,1)}%/단계)<br><span class="mut">${esc(ps)}</span>${tips.length?'<br>'+tips.map(t=>'· '+esc(t)).join('<br>'):''}${esc2?'<br>🌱 '+esc(esc2.note):''}</div>`;
}
function drawSumPrev(s){const cv=$('cvSum');if(!cv)return;const {ctx,W,H}=fit(cv);const gl=glr();let tex=null;if(gl&&W>20){if(glOwner!==s){gl.update(s,D.fields(s),{size:1024});glOwner=s;}tex=gl.shot(cv.width,cv.height,D.air(s),{lock:s.p.lock>0.5});}if(!tex){tex=document.createElement('canvas');D.texture(s,'terrain',tex);}ctx.imageSmoothingEnabled=true;ctx.drawImage(tex,0,0,W,H);
 const c=diag.best;const x=((c%s.W)+0.5)/s.W*W,y=(Math.floor(c/s.W)+0.5)/s.H*H;ctx.strokeStyle='#4fe3b0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.stroke();ctx.fillStyle='#4fe3b0';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();
 const b=s.starB;$('stSum').innerHTML=stHTML([['항성',E.specType(b.T)+' · '+fx(s.star.L,3)+' L☉'],['남은 수명',fmtGyr(Math.max(0,b.tau-cfg.star.age0))],['표면 기온',climateTxt(s)],['기압',fx(s.P,2)+' bar'],['첫 생명',E.describe(E.decode(cfg.genome))],['시작점',diag.place]]);}
function copyText(t,btn){const done=m=>{if(btn){const o=btn.textContent;btn.textContent=m;setTimeout(()=>btn.textContent=o,1400);}};
 const fb=()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy');}catch(e){}ta.remove();done(ok?'복사됨':'복사 실패');};
 try{navigator.clipboard.writeText(t).then(()=>done('복사됨'),fb);}catch(e){fb();}}

/* ================= 시뮬레이션 ================= */
let S=null,running=false,acc=0,speedIdx=6,layer='terrain',viewGlobe=false,colorMode='species',hiSp=-1,tab='species',lastPanel=0,texCv=null,texData=null,lastTexT=-1,lastTexTime=0,rot=0,rotOff=55,overShown=false,yrsRate=0,lastRateT=0,lastRateY=0,firstG=null,dragging=null,dustA=0,loopOn=false;
let spSort='n-',spFilt='all',spQuery='',treeMode='sum';
const SPEEDS=[0.05,0.1,0.2,0.35,0.5,1,2,3,5,8,12,20,40];
function startSim(skipSearch){
 const chFix=chEnforce();if(chFix.length)setTimeout(()=>toast({kind:'ms',text:'도전 조건에 맞춰 시작 유전체를 조정했습니다: '+chFix.join(', '),y:0}),400);
 tidalSync();save();if(cfg.sim.autoSeed&&tourI<0&&!skipSearch){seedSearch();return;}S=E.init({star:cfg.star,planet:cfg.planet,sim:Object.assign({},cfg.sim),genome:cfg.genome});S.noInteract=tourI>=0;if(window.__GSTART)window.__GSTART(S);decShown=false;
 firstG=E.normShare(new Float32Array(cfg.genome));anims=[];D.clearThumbs();gCache=null;overShown=false;hiSp=-1;acc=0;lastTexT=-1;dustA=0;
 $('setup').hidden=true;$('sim').hidden=false;cancelAnimationFrame(prevRAF);
 buildSimUI();running=true;updPlay();window.scrollTo({top:0});
 if(!loopOn){loopOn=true;requestAnimationFrame(frame);}
}
$('bSetup').onclick=()=>{running=false;updPlay();$('sim').hidden=true;$('setup').hidden=false;goStep(step);};
$('bRestart').onclick=()=>{cfg.sim.seed=(cfg.sim.seed+1)%1e7;running=false;startSim();if(!cfg.sim.autoSeed)toast({kind:'ms',text:'같은 조건, 새 무작위 시드('+cfg.sim.seed+')로 다시 시작',y:0});};
function seedSearch(){
 const base=cfg.sim.seed,N=8,GOOD=E.SEED_OK,T=E.seedTicks(cfg.sim.tick),res=[];let i=0,s=null,sd=0; // 개체군이 GOOD개 넘게 늘면 자리를 잡은 것으로 보고 더 찾지 않습니다
 const c={star:cfg.star,planet:cfg.planet,sim:Object.assign({},cfg.sim),genome:cfg.genome};
 openSheet(`<div class="dectag">시드 찾기</div><h2 class="np">번성할 수 있는 시드를 찾는 중</h2><p class="sdesc" id="ssTxt">시드마다 처음 ${E.fmtYears(T*cfg.sim.tick)}을 미리 돌려 첫 생명이 자리를 잡는지 시험합니다. 자리를 잡으면 바로 시작합니다.</p><div class="bar" style="height:9px"><b id="ssBar" style="width:0%;background:var(--acc)"></b></div><div class="sslist" id="ssList"></div>`,null,true);
 const put=r=>{res.push(r);i++;s=null;const l=$('ssList');if(l)l.innerHTML=res.map(x=>`<span class="${x.n>=12?'ok':x.n>0?'warn':'bad'}">시드 ${x.seed} · ${x.n?'개체군 '+x.n:'멸종'}</span>`).join('');};
 // 화면이 멈추지 않도록 조금씩 나누어 돌립니다
 const next=()=>{const t0=performance.now();do{if(!s){if(i>=N||res.length&&res[res.length-1].n>=GOOD){done();return;}sd=(base+i*7919)%1e7;try{s=E.init(Object.assign({},c,{sim:Object.assign({},c.sim,{seed:sd})}));s.noInteract=true;}catch(e){put({seed:sd,n:0,sp:0,dead:String(e)});continue;}}
   E.step(s);s.pending=null;if(s.over||s.t>=T||s.t>=10&&s.agents.length>=GOOD)put({seed:sd,n:s.agents.length,sp:s.alive.length,t:s.t,dead:s.over?s.over.text:null});}while(performance.now()-t0<24);
  const b=$('ssBar');if(b)b.style.width=(s?Math.max(s.t/T,Math.min(1,s.agents.length/GOOD))*100:100)+'%';setTimeout(next,0);};
 setTimeout(next,40);
 function done(){res.sort((a,b)=>b.n-a.n||b.sp-a.sp);const best=res[0];const yrs=E.fmtYears(T*cfg.sim.tick);
  if(best.n>=Math.max(12,cfg.sim.seeds)){cfg.sim.seed=best.seed;save();sheetLock=false;closeSheet();startSim(true);toast({kind:'ms',text:`시드 ${best.seed}번에서 첫 생명이 자리를 잡아(${E.fmtYears((best.t||T)*cfg.sim.tick)} 뒤 개체군 ${best.n}개) 이 시드로 시작합니다`,y:0});return;}
  const d=E.diagnose(c);const parts=Object.entries(d.parts).filter(([k,v])=>v>0.05).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>E.SNAMES[k]);
  const causes=[...new Set(res.filter(x=>x.dead).map(x=>x.dead.replace(/^.*주요 사인: /,'')))];
  const weak=best.n>0;
  sheetLock=false;openSheet(`<div class="dectag">시드 찾기 결과</div><h2 class="np ${weak?'wint':'failt'}">${weak?'살아남지만 위태롭습니다':'이 생명체는 이 환경에서 살아남기 어렵습니다'}</h2>
  <p class="sdesc">시드 ${N}개를 시험했습니다. ${weak?`가장 나은 시드(${best.seed})에서도 ${yrs} 뒤 개체군이 ${best.n}개뿐입니다.`:`모든 시드에서 ${yrs} 안에 멸종했습니다.`}</p>
  <dl class="kv">${causes.length?`<dt>멸종 원인</dt><dd>${esc(causes.join(', '))}</dd>`:''}<dt>환경 부담</dt><dd>${esc(parts.join(', ')||'뚜렷하지 않음')}</dd><dt>에너지 수지</dt><dd>${d.net>0?'흑자':'적자'} (${d.net>=0?'+':''}${fx(d.net*100,1)}%/단계)</dd><dt>살 수 있는 면적</dt><dd>${Math.round(d.viable*100)}%</dd></dl>
  <p class="note">유전체 단계의 판정 칸에 고칠 방향이 자세히 나옵니다.</p>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" id="ssGenome">유전체 고치기</button><button class="btn" id="ssPlanet">행성 고치기</button><button class="btn" id="ssGo">${weak?'그래도 시작('+best.seed+'번)':'그래도 시작'}</button></div>`,
  sh=>{sh.querySelector('#ssGenome').onclick=()=>{closeSheet();goStep(2);};sh.querySelector('#ssPlanet').onclick=()=>{closeSheet();goStep(1);};sh.querySelector('#ssGo').onclick=()=>{closeSheet();cfg.sim.seed=best.seed;save();startSim(true);};});
  if(!$('setup').hidden)return;$('sim').hidden=true;$('setup').hidden=false;}
}
$('bTour2').onclick=()=>askTour(true);
$('bGloss').onclick=()=>showGloss();
$('kpis').onclick=e=>{const b=e.target.closest('[data-kpi]');if(b)kpiInfo(b.dataset.kpi);};
$('play').onclick=()=>{if(S&&S.over)return;running=!running;updPlay();};
$('stepB').onclick=()=>{if(S&&!S.over){E.step(S);afterSteps();}};
$('speed').oninput=()=>{speedIdx=+$('speed').value;updSpd();};
function updPlay(){$('play').textContent=running?'❚❚ 정지':'▶ 재생';}
function updSpd(){$('spdT').textContent=yrsRate>0&&running?'≈ '+E.fmtYears(yrsRate)+'/초':'×'+SPEEDS[speedIdx];}
const LAYERS=[['terrain','지형·식생'],['temp','온도'],['light','빛'],['chem','화학에너지'],['uv','자외선']];
function buildSimUI(){
 $('mapbar').innerHTML=LAYERS.map(([k,n])=>`<button class="chip${k===layer?' on':''}" data-ly="${k}">${n}</button>`).join('')+`<span style="flex:1"></span><button class="chip${colorMode==='troph'?' on':''}" id="bCol">${colorMode==='troph'?'점: 영양 방식':'점: 종(계통)'}</button><button class="chip${viewGlobe?' on':''}" id="bGlobe">${viewGlobe?'평면 지도':'구체 보기'}</button>`;
 $('mapbar').querySelectorAll('[data-ly]').forEach(b=>b.onclick=()=>{layer=b.dataset.ly;lastTexT=-1;buildSimUI();});
 $('bGlobe').onclick=()=>{viewGlobe=!viewGlobe;buildSimUI();};
 $('bCol').onclick=()=>{colorMode=colorMode==='troph'?'species':'troph';buildSimUI();};
 $('mlegend').innerHTML=(colorMode==='troph'?'<span><i style="background:rgb(60,220,90)"></i>광합성</span><span><i style="background:rgb(255,150,40)"></i>화학합성</span><span><i style="background:rgb(240,70,120)"></i>섭취·포식</span>':'<span>점 색 = 종(가까운 친척일수록 비슷한 색)</span>')+'<span>점 크기 = 몸 크기 · 지도를 누르면 그곳 정보</span>'+(hiSp>=0?`<button class="chip" id="bUnhi" style="min-height:30px;padding:3px 10px">강조 해제</button>`:'');
 const u=$('bUnhi');if(u)u.onclick=()=>{hiSp=-1;buildSimUI();};
 const TABS=[['species','종'],['fav','즐겨찾기'],['tree','계통수'],['charts','기록'],['eco','생태계'],['fb','피드백'],['events','사건'],['civ','문명'],['goals','목표'],['planet','행성·항성'],['act','개입'],['about','원리']];
 $('tabs').innerHTML=TABS.map(([k,n])=>`<button class="tab${k===tab?' on':''}" role="tab" aria-selected="${k===tab}" data-tab="${k}">${n}</button>`).join('');
 $('tabs').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
 $('speed').value=speedIdx;updSpd();renderHUD();renderPanel(true);
}
function setTab(t){tab=t;$('tabs').querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('on',b.dataset.tab===t);b.setAttribute('aria-selected',b.dataset.tab===t);});renderPanel(true);}
function sndMood(){if(!window.SND)return;if(!S||$('sim').hidden){SND.setMood('home');return;}const T=S.clim.Ts-273.15,tp=S.tip;let m;
 if(S.over||!S.agents.length)m='void';else if(S.civ)m='civ';else if(S.clim.ice>0.6)m='ice';else if(T>55)m='hot';
 else if((tp.eux&&tp.eux.on)||(tp.col&&tp.col.on)||(tp.soil&&tp.soil.state==='desert')||(S.lastMass!=null&&S.t-S.lastMass<40))m='crisis';
 else if(S.ms.smart)m='smart';else if(S.ms.lplant||S.ms.lanim)m='land';else if(S.ms.multi)m='complex';else if(S.ms.goe)m='oxygen';else m='primordial';SND.setMood(m);}
let sndSp=-1,sndAl=-1,sndPend=false,sndOver=false,sndMT=0;
function frame(){
 perfTick(performance.now());
 if(window.SND){const nw=performance.now();if(nw-sndMT>1000){sndMT=nw;sndMood();}SND.tick();}
 if(S&&!$('sim').hidden){
  if(running&&!S.over&&!S.pending&&!window.__GVIEW){acc+=SPEEDS[speedIdx];let n=0;const t0=performance.now();const bud=PQ.sim[PERF.lv];/* 느린 기기에서 계산 한 번이 한 프레임보다 길면, 계산 프레임 사이에 그리기만 하는 프레임을 끼워 화면과 터치 반응을 지킵니다 */const skip=PERF.lv>=2&&PERF.simMs>24&&PERF.frame-PERF.simF<2;if(!skip){while(acc>=1&&performance.now()-t0<bud){E.step(S);acc-=1;n++;if(S.over||S.pending)break;}if(n){PERF.simMs=(performance.now()-t0)/n;PERF.simF=PERF.frame;}}if(acc>2)acc=Math.min(acc,SPEEDS[speedIdx]+1);if(n)afterSteps();}
  const now=performance.now();if(now-lastRateT>1000){yrsRate=(S.years-lastRateY)/((now-lastRateT)/1000);lastRateT=now;lastRateY=S.years;updSpd();}
  drawMap();
 }
 requestAnimationFrame(frame);
}
/* 단체 실행(../group.js): 팀원 쪽에서는 이 호출을 기록하고, 관전 틀에서는 같은 자리에서 다시 부릅니다 */
function afterSteps(){const R=window.__GREC;if(R&&R.a)return R.a(afterSteps0);afterSteps0();}
function afterSteps0(){
 if(window.EVO_FAV)try{EVO_FAV.after(S.newEv);}catch(e){console.error(e);}
 if(window.SND){if(sndSp>=0&&S.species.length>sndSp&&S.species.length-sndSp<20)SND.sfx('spec');if(sndAl>=0&&S.alive.length<sndAl&&sndAl-S.alive.length<5&&S.species.length===sndSp)SND.sfx('ext');sndSp=S.species.length;sndAl=S.alive.length;
  if(S.pending&&!sndPend)SND.sfx('decide',true);sndPend=!!S.pending;if(S.over&&!sndOver)SND.sfx('fade',true);sndOver=!!S.over;for(const e of S.newEv)SND.ev(e);}
 if(S.newEv.length){const ev=S.newEv.slice();for(const e of ev)if(e.kind!=='event'&&e.kind!=='birth'&&e.kind!=='era')toast(e);S.newEv.length=0;checkExplain(ev);}
 const now=performance.now();if(now-lastPanel>PQ.panel[PERF.lv]){lastPanel=now;renderHUD();renderPanel(false);}
 checkChallenge();
 if(window.TL)try{TL.after(S);}catch(e){console.error(e);}
 if(S.pending&&!decShown&&tourI<0&&!S.over&&$('sheetbg').hidden){if(window.__GVIEW)window.__GVIEW.pending(S);else showDecision();}
 if(S.over&&!overShown){overShown=true;running=false;updPlay();renderHUD();renderPanel(true);if(tourI<0)showEnding();}
}
/* ---------- 적응형 품질 ----------
   프레임 간격의 이동 평균(ema)으로 기기 부담을 잽니다. 느리면 한 단계씩 올려
   ① 시뮬 계산 예산 ② 지형 그림 갱신 간격 ③ 패널 갱신 간격 ④ 구체 다시 그리기를 줄이고,
   그래도 느릴 때만(3단계부터) 지도 캔버스의 픽셀 밀도를 조금 낮춥니다. 빨라지면 천천히 되돌립니다. */
const PERF={ema:16,lv:0,hiT:0,loT:0,last:0,frame:0,simMs:0,simF:0};window.EVO_PERF=PERF;
const PQ={sim:[13,11,9,7],tex:[350,600,900,1200],panel:[600,900,1200,1600],globeQ:[1,1,0.85,0.75],globeSkip:[1,2,2,3],dpr:[2,2,2,1.5]};
function perfTick(now){if(PERF.last&&!document.hidden){const dt=Math.min(250,now-PERF.last);PERF.ema+=(dt-PERF.ema)*0.06;
 if(PERF.ema>36){PERF.hiT+=dt;PERF.loT=0;if(PERF.hiT>1500&&PERF.lv<3){PERF.lv++;PERF.hiT=0;}}
 else if(PERF.ema<21){PERF.loT+=dt;PERF.hiT=0;if(PERF.loT>5000&&PERF.lv>0){PERF.lv--;PERF.loT=0;}}
 else{PERF.hiT=Math.max(0,PERF.hiT-dt);PERF.loT=0;}}
 PERF.last=now;PERF.frame++;}
/* ---------- 지도 ----------
   두 겹: 뒤 캔버스(mapbg)에는 지형 그림·별 배경처럼 가끔만 바뀌는 것을, 앞 캔버스(map)에는 매 프레임 움직이는 점과 효과만 그립니다 */
const mapSz={w:0,h:0};let mapBg=null,bgKey='',texVer=0,airNow=null,texFresh=false;const CALM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
// 평평한 세계 지도 그림이 필요한 곳(종의 분포 지도 등)에서 부른다. 그래픽 칩으로 그리는 동안에는 필요할 때만 굽는다
function flatTex(){if(!texCv)texCv=document.createElement('canvas');if(!texFresh||!texCv.width||texCv.width<400){D.texture(S,layer,texCv);texFresh=true;}return texCv;}
{const cv=$('map');if(window.ResizeObserver)new ResizeObserver(en=>{const r=en[en.length-1].contentRect;mapSz.w=r.width;mapSz.h=r.height;}).observe(cv);
 mapBg=mkBg(null);}
function mkBg(old,c){c=c||document.createElement('canvas');c.id='mapbg';c.setAttribute('aria-hidden','true');const m=$('map');if(old&&old.parentNode)old.replaceWith(c);else m.parentNode.insertBefore(c,m);return c;}
function fitMapC(cv,d){if(!mapSz.w){const r=cv.getBoundingClientRect();mapSz.w=r.width;mapSz.h=r.height;}const W=Math.max(10,Math.round(mapSz.w)),H=Math.max(10,Math.round(mapSz.h));const pw=Math.round(W*d),ph=Math.round(H*d);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}const ctx=cv.getContext('2d');ctx.setTransform(pw/W,0,0,ph/H,0,0);return {ctx,W,H};}
function drawMap(){
 const cv=$('map');const d=Math.min(DPR(),PQ.dpr[PERF.lv]);const {ctx,W,H}=fitMapC(cv,d);
 if(!texCv)texCv=document.createElement('canvas');
 const now=performance.now();
 const G3=glr();if(G3&&mapBg!==G3.cv)mapBg=mkBg(mapBg,G3.cv);
 if(lastTexT<0||(G3&&glOwner!==S)||(S.t!==lastTexT&&now-lastTexTime>(running?PQ.tex[PERF.lv]:60))){if(G3){if(layer==='terrain'){G3.update(S,D.fields(S),{size:PERF.lv>1?1024:W*d>1100?2048:1536});airNow=D.air(S);}else{if(glOwner!==S)G3.update(S,D.fields(S),{size:1024});D.texture(S,layer,texCv);G3.layer(texCv);airNow=D.air(S);}glOwner=S;texFresh=layer!=='terrain';}else{D.texture(S,layer,texCv);texFresh=true;}texData=null;lastTexT=S.t;lastTexTime=now;texVer++;}
 // 뒤 캔버스: 바뀔 때만 다시 그립니다
 if(G3){const lk=S.p.lock>0.5,pw=Math.round(W*d),ph=Math.round(H*d),k=texVer+'|'+pw+'|'+ph+'|'+(viewGlobe?1:0)+'|'+layer;
  if(viewGlobe||k!==bgKey||(layer==='terrain'&&!CALM&&PERF.lv<3&&PERF.frame%(PERF.lv?3:2)===0)){bgKey=k;const R=Math.min(W,H)*0.46;
   if(viewGlobe&&!dragging&&!lk)rot+=running?0.3:0.1;G3.draw({W:pw,H:ph,globe:viewGlobe,cx:pw/2,cy:ph/2,R:R*pw/W,rot:lk?rotOff:rot,tilt:18,lock:lk,time:CALM?0:now/1000,A:airNow,lay:layer!=='terrain'});}}
 else{const key=texVer+'|'+W+'|'+H+'|'+d+'|'+(viewGlobe?1:0)+'|'+(S.p.lock>0.5?1:0);
 if(key!==bgKey){bgKey=key;const b=fitMapC(mapBg,d),bx=b.ctx;bx.fillStyle='#01040a';bx.fillRect(0,0,W,H);
  if(!viewGlobe){bx.imageSmoothingEnabled=true;bx.imageSmoothingQuality='high';bx.drawImage(texCv,0,0,W,H);
   if(S.p.lock>0.5){const g=bx.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(0,0,10,.55)');g.addColorStop(0.25,'rgba(0,0,10,0)');g.addColorStop(0.75,'rgba(0,0,10,0)');g.addColorStop(1,'rgba(0,0,10,.55)');bx.fillStyle=g;bx.fillRect(0,0,W,H);}}
  else stars(bx,W,H,5);}}
 ctx.clearRect(0,0,W,H);
 const A=S.agents,sw=S.W,sh=S.H;
 dustA+=(S.fx.dust*0.3-dustA)*0.04;
 dotBegin(W);
 if(!viewGlobe){
  const cw=W/sw,ch=H/sh;
  for(const a of A){glide(a,sw);dot(ctx,a,a.dx*cw,a.dy*ch,W);}
 }else{
  const R=Math.min(W,H)*0.46,cx=W/2,cy=H/2;
  if(!G3){if(!texData)texData=texCv.getContext('2d').getImageData(0,0,texCv.width,texCv.height);
  if(!dragging&&S.p.lock<0.5)rot+=running?0.3:0.1;
  const rr=S.p.lock>0.5?rotOff:rot;const sk=PQ.globeSkip[PERF.lv];const reuse=!dragging&&sk>1&&PERF.frame%sk!==0&&globeTexVer===texVer;globeTexVer=texVer;
  if(!dragging&&S.p.lock<0.5&&reuse){/* 다시 그리지 않는 프레임엔 회전도 멈춰 점과 어긋나지 않게 */rot-=running?0.3:0.1;}
  drawGlobe(ctx,texData,cx,cy,R,S.p.lock>0.5?rotOff:rot,18,S,S.p.lock>0.5,PQ.globeQ[PERF.lv],reuse);}
  const r2=S.p.lock>0.5?rotOff:rot;
  for(const a of A){glide(a,sw);const la=90-a.dy/sh*180,lo=a.dx/sw*360-180;const pr=projGlobe(la,lo,r2,18);if(pr[2]<=0.02)continue;dot(ctx,a,cx+pr[0]*R,cy-pr[1]*R,W);}
 }
 dotFlush(ctx);
 if(dustA>0.01){ctx.fillStyle=`rgba(70,52,34,${dustA.toFixed(3)})`;ctx.fillRect(0,0,W,H);}
 CU.overlay(ctx,S,W,H,(la,lo)=>{if(!viewGlobe)return [(lo+180)/360*W,(90-la)/180*H];const p=projGlobe(la,lo,S.p.lock>0.5?rotOff:rot,18),R=Math.min(W,H)*0.46;return p[2]<=0.05?null:[W/2+p[0]*R,H/2-p[1]*R];},!viewGlobe);
 drawAnims(ctx,W,H);
}
const CU=window.EVO_CIVUI;
let globeTexVer=-1;
function glide(a,sw){const tx=(a.c%sw)+0.15+a.jx*0.7,ty=Math.floor(a.c/sw)+0.15+a.jy*0.7;if(a.dx==null||Math.abs(tx-a.dx)>sw/2){a.dx=tx;a.dy=ty;}else{a.dx+=(tx-a.dx)*0.16;a.dy+=(ty-a.dy)*0.16;}a.fa=Math.min(1,(a.fa||0)+0.06);}
let anims=[],bannerT=0;
function animPos(c,W,H){const sw=S.W,sh=S.H;if(!viewGlobe)return [((c%sw)+0.5)/sw*W,(Math.floor(c/sw)+0.5)/sh*H];const R=Math.min(W,H)*0.46;const pr=projGlobe(S.cell.lat[c],S.cell.lon[c],S.p.lock>0.5?rotOff:rot,18);if(pr[2]<=0.05)return null;return [W/2+pr[0]*R,H/2-pr[1]*R];}
function drawAnims(ctx,W,H){const now=performance.now();
 while(S.anim.length){const a=S.anim.shift();if(a.k==='era'){showBanner(a.txt,a.re);continue;}a.t0=now;anims.push(a);}
 anims=anims.filter(a=>{const t=(now-a.t0)/1000;
  if(a.k==='impact'){if(t>3)return false;const p=animPos(a.c,W,H);if(!p)return t<3;const [x,y]=p;
   if(t<0.7){const k=t/0.7;const sx=x+W*0.3*(1-k),sy=y-H*0.6*(1-k);const g=ctx.createLinearGradient(sx+W*0.08,sy-H*0.16,sx,sy);g.addColorStop(0,'rgba(255,220,160,0)');g.addColorStop(1,'rgba(255,240,210,.95)');ctx.strokeStyle=g;ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx+W*0.08,sy-H*0.16);ctx.lineTo(sx,sy);ctx.stroke();ctx.fillStyle='#fff6e0';ctx.beginPath();ctx.arc(sx,sy,3.5,0,7);ctx.fill();}
   else{const k=(t-0.7)/2.3;const R=W*0.03+W*0.22*Math.sqrt(k);ctx.strokeStyle=`rgba(255,200,140,${(0.7*(1-k)).toFixed(3)})`;ctx.lineWidth=2+4*(1-k);ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.stroke();
    const g=ctx.createRadialGradient(x,y,0,x,y,W*0.06+W*0.08*k);g.addColorStop(0,`rgba(255,170,90,${(0.55*(1-k)).toFixed(3)})`);g.addColorStop(1,'rgba(120,70,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,W*0.06+W*0.08*k,0,7);ctx.fill();}
   return true;}
  if(a.k==='volc'){if(t>3)return false;const p=animPos(a.c,W,H);if(!p)return true;const [x,y]=p;const al=Math.sin(Math.PI*t/3)*0.6;const r=W*0.025*(1+0.25*Math.sin(t*6));const g=ctx.createRadialGradient(x,y,0,x,y,r*2.2);g.addColorStop(0,`rgba(255,120,40,${al.toFixed(3)})`);g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*2.2,0,7);ctx.fill();return true;}
  if(a.k==='glow'){if(t>2.8)return false;const al=Math.sin(Math.PI*t/2.8)*0.22;const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75);g.addColorStop(0,`rgba(${a.col},0)`);g.addColorStop(1,`rgba(${a.col},${al.toFixed(3)})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);return true;}
  return false;});}
function showBanner(txt,re){const b=$('banner');if(!b)return;if(window.SND)SND.sfx(re?'era2':'era');b.innerHTML=`<small>${re?'다시 찾아온 시대':'새 시대'}</small>${esc(txt)}`;b.classList.toggle('re',!!re);b.classList.remove('show');void b.offsetWidth;b.classList.add('show');clearTimeout(bannerT);bannerT=setTimeout(()=>b.classList.remove('show'),re?1800:3600);}
/* 점 그리기: 색이 같은 점을 한 경로로 모아 한 번에 채웁니다(수천 번의 fill 호출 → 종 수만큼). 문명 빛무리는 미리 구운 그림을 찍습니다 */
const dotB=new Map();let dotHi=[],dotGlow=[];const glowSpr=new Map();
function dotBegin(W){for(const v of dotB.values())v.length=0;dotHi.length=0;dotGlow.length=0;}
function glowSprite(st,r,rgb){const k=st+'|'+r.toFixed(2)+'|'+rgb;let c=glowSpr.get(k);if(c)return c;if(glowSpr.size>80)glowSpr.clear();const d=2,R=Math.ceil(r*2.2*d)+1;c=document.createElement('canvas');c.width=c.height=R*2;const x=c.getContext('2d');const g=x.createRadialGradient(R,R,0,R,R,r*2.2*d);g.addColorStop(0,`rgba(${rgb},${(0.35+0.08*st).toFixed(2)})`);g.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=g;x.fillRect(0,0,R*2,R*2);glowSpr.set(k,c);return c;}
function dot(ctx,a,x,y,W){const cv=a.civ&&S.civM&&S.civM[a.civ];if(cv&&(cv.stage>=1||S.civs.length>1))dotGlow.push(x,y,cv);const veg=a.ph.wP>0.5&&a.ph.multi>0.42,sz=(0.95+(a.ph.ls+6)/7.5*(veg?1.5:2.3))*(W<500?0.8:1);let c=a.rgb;if(!c||a.rgbMode!==colorMode){c=a.rgb=D.agentRGB(a,S,colorMode);a.rgbMode=colorMode;}
 const al=(hiSp>=0?(a.sp===hiSp?1:0.12):veg?0.6:0.95)*(a.fa==null?1:a.fa);const q=Math.round(al*40);if(a._fsC!==c||a._fsQ!==q){a._fs=D.rgb(c,q/40);a._fsC=c;a._fsQ=q;}
 let b=dotB.get(a._fs);if(!b){b=[];dotB.set(a._fs,b);}b.push(x,y,sz);if(hiSp===a.sp)dotHi.push(x,y,sz);}
function dotFlush(ctx){
 for(let i=0;i<dotGlow.length;i+=3){const c=dotGlow[i+2],r=(2.5+c.stage*1.3)*(mapSz.w<500?0.8:1),R=r*2.2;ctx.drawImage(glowSprite(c.stage,r,CU.col(c).join()),dotGlow[i]-R,dotGlow[i+1]-R,R*2,R*2);}
 if(hiSp<0){ctx.fillStyle='rgba(3,8,12,.3)';ctx.beginPath();for(const b of dotB.values())for(let i=0;i<b.length;i+=3){const x=b[i],y=b[i+1]+.2,r=b[i+2]+.5;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.2832);}ctx.fill();}
 for(const [fs,b] of dotB){if(!b.length){if(dotB.size>600)dotB.delete(fs);continue;}ctx.fillStyle=fs;ctx.beginPath();for(let i=0;i<b.length;i+=3){const x=b[i],y=b[i+1],r=b[i+2];ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.2832);}ctx.fill();}
 if(dotHi.length){ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<dotHi.length;i+=3){const x=dotHi[i],y=dotHi[i+1],r=dotHi[i+2];ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.2832);}ctx.stroke();}}
{const cv=$('map');let down=null;
 cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,r:rot,ro:rotOff};if(viewGlobe){dragging=down;cv.setPointerCapture(e.pointerId);}});
 cv.addEventListener('pointermove',e=>{if(dragging&&viewGlobe){const dx=e.clientX-dragging.x;if(S.p.lock>0.5)rotOff=dragging.ro-dx*0.5;else rot=dragging.r-dx*0.5;}});
 for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,()=>{dragging=null;});
 // 정보 창은 손을 뗄 때(pointerup)가 아니라 click 에서 엽니다. 먼저 열면 뒤따라온 click 이 막 나타난 창 바깥 배경에 떨어져 창이 곧바로 닫힙니다
 cv.addEventListener('click',e=>{const moved=down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>12;if(moved||!S)return;const r=cv.getBoundingClientRect();const x=e.clientX-r.left,y=e.clientY-r.top;let c=-1;
  if(!viewGlobe){const cx=Math.floor(x/r.width*S.W),cy=Math.floor(y/r.height*S.H);c=clamp(cy,0,S.H-1)*S.W+((cx%S.W)+S.W)%S.W;}
  else{const R=Math.min(r.width,r.height)*0.46;const X=(x-r.width/2)/R,Y=-(y-r.height/2)/R;const rho=Math.hypot(X,Y);if(rho<1){const p0=18*Math.PI/180,cc=Math.asin(rho);const la=Math.asin(Math.cos(cc)*Math.sin(p0)+(rho?Y*Math.sin(cc)*Math.cos(p0)/rho:0));const lo=Math.atan2(X*Math.sin(cc),rho*Math.cos(cc)*Math.cos(p0)-Y*Math.sin(cc)*Math.sin(p0))*180/Math.PI+(S.p.lock>0.5?rotOff:rot);
   const L=la*180/Math.PI;const LO=((lo+180)%360+360)%360;c=clamp(Math.floor((90-L)/180*S.H),0,S.H-1)*S.W+Math.floor(LO/360*S.W)%S.W;}}
  if(c>=0)showCell(c);});
}
/* ---------- HUD ---------- */
function renderHUD(){
 if(!S)return;$('hTime').textContent=E.fmtYears(S.years);
const st=S.star;$('hSub').innerHTML=(S.civ?`<b class="civc">${esc(S.civ.name)} ${Math.round(S.years-S.civ.born).toLocaleString()}년째 · ${esc(E.CIV_ST[S.civ.stage].n)}</b>${S.civs.length>1?` 외 ${S.civs.length-1}개 문명`:''}${S.civ.landTry?LT_BADGE:''} · `:'')+`생명 탄생 후 · 항성 <b>${esc(st.phase)}</b> 나이 ${fmtGyr(S.starAge)} · 광도 ${fx(st.L,st.L<0.1?4:2)} L☉`;
 $('hEra').textContent=S.era?'시대 · '+S.era:'';
 const c=CH(S.cfg.ch);const hg=$('hGoal');if(c){hg.hidden=false;hg.innerHTML=S.chRes?(S.chRes.res==='win'?`<b>도전 성공</b> · ${esc(c.n)}`:`<b class="bad">도전 실패</b> · ${esc(c.n)}`):`<b>도전 · ${esc(c.n)}</b> ${esc(c.g)} · 남은 시간 ${E.fmtYears(Math.max(0,c.limit-S.years))}`;}else hg.hidden=true;
 {const F=S.fx,el=$('hFx');const on=Object.keys(E.FXN).filter(k=>F[k]>0.03);const T=S.tip,tp=[T.cold&&T.cold.on&&'눈덩이 행성',T.hot&&T.hot.on&&'폭주 온실',T.eux.on&&'해양 황화',T.col.on&&'생태계 붕괴',T.soil.state==='desert'&&'사막화'].filter(Boolean);const zz=S.zm&&S.dt<S.cfg.tick*0.5?`<span class="fxc">⏱ 천천히 보는 중 · 한 걸음 ${E.fmtYears(S.dt)}</span>`:'';el.innerHTML=zz+tp.map(t=>`<span class="fxc tip">⚠ ${t} 상태</span>`).join('')+on.map(k=>`<span class="fxc ${E.FXN[k][1]}">${esc(E.FXN[k][0])} ${Math.round(F[k]*100)}% · ${E.fmtYears(E.fxLeft(k,F[k]))}</span>`).join('');el.hidden=!on.length&&!tp.length&&!zz;}
 const T=S.clim.Ts-273.15;const k=[...(S.civ?[['문명',E.CIV_ST[S.civ.stage].n]]:[]),...(S.cfg.power?[['신의 힘',Math.floor(S.power)+' / '+E.POWER_MAX]]:[]),['점수',S.score.toLocaleString()],['개체군',S.agents.length.toLocaleString()],['살아있는 종',S.alive.length],['표면 기온',fx(T,1)+'°C'],['산소',fmtP(S.atm.O2)],['CO₂',fmtP(S.atm.CO2)],['기압',fx(S.P,2)+' bar']];
 const kk={'문명':'civ','신의 힘':'power','점수':'score','개체군':'n','살아있는 종':'sp','표면 기온':'T','산소':'O2','CO₂':'CO2','기압':'P'};
 $('kpis').innerHTML=k.map(([a,b])=>{const c=kk[a],e=earthCmp(c);return `<button type="button" class="kpi" data-kpi="${c}" aria-label="${a} 설명"><small>${a}${trend(c)}</small><b>${b}</b>${e?`<em>${e}</em>`:''}</button>`;}).join('');
 renderNar();
}
function fmtP(p){return p<1e-6?'≈0':p<0.001?fx(p*1e6,0)+' µbar':p<0.1?fx(p*1000,1)+' mbar':fx(p,2)+' bar';}
/* ---------- 패널 ---------- */
function renderPanel(force){
 if(!S)return;const P=$('pane');
 if(tab==='species')paneSpecies(P,force);
 else if(tab==='fav'){if(window.EVO_FAV)EVO_FAV.pane(P,force);}
 else if(tab==='tree'){if(force||running)paneTree(P,force);}
 else if(tab==='charts'){if(force||running)paneCharts(P,force);}
 else if(tab==='eco'){if(force||running)paneEco(P,force);}
 else if(tab==='fb'){if(window.EVO_FB&&(force||running))EVO_FB.pane(P,force);}
 else if(tab==='events')paneEvents(P);
 else if(tab==='planet')panePlanet(P,force);
 else if(tab==='act'){if(force)paneAct(P);else updSelList();}
 else if(tab==='about'){if(force)paneAbout(P);}
 else if(tab==='goals')paneGoals(P);
 else if(tab==='civ')paneCiv(P);
 if(tab==='act'&&!force)updCosts();
 if(force&&tab!=='charts'&&tab!=='species'&&tab!=='fav')try{glossify(P);}catch(e){}
}
const spV=sp=>sp._V||(sp._V=E.look(sp));
function spIcon(sp){return D.iconAttr(sp.id+'_'+(sp.ver||0),spV(sp),sp.id*31+7);}
function spMean(sp){const q=E.spMean(S,sp.id)[sp.id];return q?q.g:new Float32Array(sp.now||sp.ref);} // 지금 살아 있는 무리의 평균 유전체


const KINDN={micro:'미생물',plant:'식물형',fungus:'균류형',animal:'동물형',colony:'군체'};
const civsOf=id=>((S&&S.civs)||[]).filter(c=>c.spCnt&&c.spCnt[id]).sort((a,b)=>b.spCnt[id]-a.spCnt[id]); // 이 종이 구성원인 문명들
const landTryOf=id=>civsOf(id).some(c=>c.landTry);
const LT_BADGE=`<span class="ltry" style="display:inline-block;font-size:11.5px;font-weight:600;padding:1px 7px;border-radius:999px;border:1px solid rgba(79,227,176,.55);background:rgba(79,227,176,.12);color:#7fe8c4;margin-left:6px;vertical-align:middle;white-space:nowrap" title="농업 혁명 단계의 수중 문명이 뭍에 맞게 형질을 바꾸는 중입니다">🏝️ 육상 진화 시도</span>`;
function spRow(sp,tot,extra){const alive=sp.died<0;
 return `<button class="sprow" data-sp="${sp.id}"><img ${spIcon(sp)} alt=""><span style="min-width:0;flex:1"><span class="nm"><span class="sw" style="background:${D.hsl(sp.hue,75,62)}"></span>${window.EVO_FAV&&EVO_FAV.is(sp.id)?'<span class="fvs" aria-hidden="true">★</span>':''}${esc(E.spName(sp))}${landTryOf(sp.id)?LT_BADGE:''}</span><span class="ds">${esc(sp.desc)} · ${alive?E.fmtYears(Math.max(0,S.years-sp.bornY))+'째':'멸종'}</span></span><span class="ct">${extra!=null?extra:alive?`<b>${sp.n}</b>${tot?fx(sp.n/tot*100,sp.n/tot<0.1?1:0)+'%':''}`:`<b>${sp.peak}</b>최대`}</span></button>`;}
function bindSp(P){P.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));}
const SORTS=[['n-','개체군 많은 순'],['n+','개체군 적은 순'],['born-','최근 출현 순'],['born+','오래된 출현 순'],['size-','몸 큰 순'],['size+','몸 작은 순'],['name','이름순']];
const FILTS=[['all','전체'],['micro','미생물'],['plant','식물형'],['fungus','균류형'],['animal','동물형'],['colony','군체'],['land','육상'],['water','수생']];
function paneSpecies(P,force){
 if(force||!$('spList')){
  P.innerHTML=`<h4 id="spHead"></h4><div class="spctl"><select id="spSort" aria-label="정렬">${SORTS.map(([k,n])=>`<option value="${k}"${k===spSort?' selected':''}>${n}</option>`).join('')}</select><input class="inp" id="spQ" placeholder="이름 검색" value="${esc(spQuery)}"></div><div class="chips" id="spF" style="margin:8px 0">${FILTS.map(([k,n])=>`<button class="chip${k===spFilt?' on':''}" data-f="${k}">${n}</button>`).join('')}</div><div id="spList"></div><div id="spExt"></div>`;
  $('spSort').onchange=()=>{spSort=$('spSort').value;paneSpecies(P,false);};
  $('spQ').oninput=()=>{spQuery=$('spQ').value;paneSpecies(P,false);};
  $('spF').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{spFilt=b.dataset.f;$('spF').querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));paneSpecies(P,false);});
 }
 const tot=S.agents.length;let al=S.alive.map(i=>S.species[i]);
 const q=spQuery.trim().toLowerCase();
 al=al.filter(sp=>{const V=spV(sp);if(q&&!E.spName(sp).toLowerCase().includes(q)&&!sp.desc.includes(q))return false;if(spFilt==='all')return true;if(spFilt==='land')return V.habitat>E.LAND;if(spFilt==='water')return V.habitat<=E.LAND;return sp.kind===spFilt;});
 const cmp={'n-':(a,b)=>b.n-a.n,'n+':(a,b)=>a.n-b.n,'born-':(a,b)=>b.born-a.born,'born+':(a,b)=>a.born-b.born,'size-':(a,b)=>spV(b).size-spV(a).size,'size+':(a,b)=>spV(a).size-spV(b).size,'name':(a,b)=>E.spName(a).localeCompare(E.spName(b))}[spSort];
 al.sort(cmp);
 $('spHead').textContent=`살아있는 종 ${S.alive.length} · 표시 ${al.length} · 지금까지 출현 ${S.species.length} · 멸종 ${S.species.length-S.alive.length}`;
 const show=al.slice(0,300);
 $('spList').innerHTML=show.map(sp=>spRow(sp,tot)).join('')+(al.length>300?`<p class="note">앞의 300종만 표시합니다. 필터나 검색으로 좁혀 보세요.</p>`:'')+(!S.alive.length?'<p class="note">생명이 모두 사라졌습니다.</p>':!al.length?'<p class="note">조건에 맞는 종이 없습니다.</p>':'');
 const bigExt=S.species.filter(s=>s.died>=0&&s.peak>=Math.max(8,tot*0.05)).sort((a,b)=>b.died-a.died).slice(0,6);
 $('spExt').innerHTML=bigExt.length?`<h4>최근 멸종한 주요 종</h4>${bigExt.map(sp=>spRow(sp,0)).join('')}`:'';
 bindSp(P);
}
/* 계통수 */
let treeRows=[];
function treeModel(mode){
 const sp=S.species;let base;
 if(mode==='alive')base=S.alive.slice();else base=sp.filter(s=>s.peak>=2||s.died<0).sort((a,b)=>b.peak-a.peak).slice(0,150).map(s=>s.id);
 const imp=new Set(base);const keep=new Set();
 for(const id of base){let x=id;while(x>=0&&!keep.has(x)){keep.add(x);x=sp[x].parent;}}
 const N={};for(const id of keep){const s=sp[id];N[id]={id,parent:s.parent,start:s.born,born:s.born,end:s.died>=0?s.died:S.t,kids:[],imp:imp.has(id),anc:0};}
 for(const id of keep){const p=N[id].parent;if(p>=0&&N[p])N[p].kids.push(id);}
 let ch=true;while(ch){ch=false;for(const k in N){const nd=N[k];if(!nd||nd.imp||nd.kids.length!==1||nd.parent<0||!N[nd.parent])continue;const c=N[nd.kids[0]];c.start=Math.min(c.start,nd.start);c.anc+=1+nd.anc;c.parent=nd.parent;const pk=N[nd.parent].kids;pk[pk.indexOf(nd.id)]=c.id;delete N[k];ch=true;}}
 let root=null;for(const k in N)if(N[k].parent<0||!N[N[k].parent]){root=N[k];break;}
 // 뿌리가 중요하지 않고 자식이 하나면 접기
 while(root&&!root.imp&&root.kids.length===1){const c=N[root.kids[0]];c.start=Math.min(c.start,root.start);c.anc+=1;delete N[root.id];c.parent=-1;root=c;}
 const rows=[];const place=id=>{const nd=N[id];const ks=nd.kids.slice().sort((a,b)=>N[a].start-N[b].start);const half=Math.floor(ks.length/2);for(let i=0;i<half;i++)place(ks[i]);nd.row=rows.length;rows.push(id);for(let i=half;i<ks.length;i++)place(ks[i]);};
 if(root)place(root.id);
 return {N,rows};
}
/* 한눈에 보기: 살아 있는 종들을 가지 스물몇 개로 묶고, 가지마다 가장 흔한 종의 그림을 붙입니다. 생김새가 섞인 가지부터 갈라서, 세균부터 나무와 동물까지 한 화면에 이어집니다 */
function treeSum(max){const {N,rows}=treeModel('alive'),sp=S.species;if(!rows.length)return null;for(const k in N)N[k].kids.sort((a,b)=>N[a].start-N[b].start);
 const mem=(id,i,o)=>{const nd=N[id];if(sp[id].died<0)o.push(id);for(let k=i;k<nd.kids.length;k++)mem(nd.kids[k],0,o);return o;};
 const mk=(id,i,t)=>{const m=mem(id,i,[]);if(!m.length)return null;let best=m[0];for(const x of m)if(sp[x].n>sp[best].n)best=x;const nd=N[id];let sc=-1;if(m.length>1&&i<nd.kids.length){const c=new Set(m.map(x=>sp[x].desc)).size;sc=(c-1)*S.t+m.length*0.15*(S.t-N[nd.kids[i]].start);}return {id,i,t,m,rep:best,sc};};
 let root=null;{const r=rows.find(id=>N[id].parent<0||!N[N[id].parent]);root=mk(r,0,N[r].start);}if(!root)return null;const leaf=[root];
 for(let g=0;leaf.length<max&&g<400;g++){let b=-1;for(let k=0;k<leaf.length;k++)if(leaf[k].sc>=0&&(b<0||leaf[k].sc>leaf[b].sc))b=k;if(b<0)break;const L=leaf[b],kid=N[L.id].kids[L.i],t=N[kid].start,a=mk(kid,0,t),r=mk(L.id,L.i+1,t);
  if(!a||!r){const o=a||r;o.t=L.t;Object.assign(L,o);continue;}L.a=a;L.b=r;L.ts=t;leaf.splice(b,1,a,r);}
 return {root,leaf};}
function drawSum(cv){const T=treeSum(innerWidth<600?22:28);treeRows=[];const rh=44,n=T?T.leaf.length:0,Hh=Math.max(140,n*rh+44);cv.style.height=Hh+'px';const {ctx,W,H}=fit(cv);const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,'#04080f');g.addColorStop(1,'#0a1722');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(!T){ctx.fillStyle='#8fa2b0';ctx.font='13px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText('표시할 종이 없습니다',W/2,60);return;}
 const lab=Math.min(300,W*0.52),x1=W-lab,t0=T.root.ts!=null?T.root.ts-(S.t-T.root.ts)*0.04:0,span=Math.max(1,S.t-t0),X=t=>x1-(x1-14)*Math.pow(Math.max(0,S.t-t)/span,0.6);
 ctx.font='10.5px IBM Plex Mono, monospace';let edge=-9;for(const f of [1,0.55,0.25,0.06]){const x=X(S.t-span*f),t=E.fmtYears(span*f*S.cfg.tick)+' 전',w=ctx.measureText(t).width,l=f===1?x-6:x-w/2;ctx.strokeStyle='rgba(255,255,255,.05)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H-18);ctx.stroke();if(l<edge+10||l+w>x1+20)continue;edge=l+w;ctx.fillStyle='#8fa2b0';ctx.textAlign='left';ctx.fillText(t,l,H-5);}ctx.fillStyle='#8fa2b0';ctx.textAlign='center';ctx.fillText('지금',x1+25,H-5);
 let row=0;const put=q=>{if(q.a){put(q.a.m.length<=q.b.m.length?q.a:q.b);put(q.a.m.length<=q.b.m.length?q.b:q.a);q.y=(q.a.y+q.b.y)/2;}else q.y=12+rh*(row+++0.5);};put(T.root);
 const wid=q=>1.2+Math.log2(1+q.m.length)*0.75,hue=q=>D.hsl(sp1(q).hue,52,60),sp1=q=>S.species[q.rep];
 const line=(q,px,py)=>{const x=q.a?X(q.ts):x1-4,r=Math.min(10,Math.abs(q.y-py)/2,Math.max(0,x-px));ctx.strokeStyle=hue(q);ctx.lineWidth=wid(q);ctx.lineCap='round';ctx.beginPath();if(px!=null){const d=q.y>py?1:-1;ctx.moveTo(px,py);ctx.lineTo(px,q.y-d*r);ctx.quadraticCurveTo(px,q.y,px+r,q.y);}else ctx.moveTo(6,q.y);ctx.lineTo(x,q.y);ctx.stroke();if(q.a){line(q.a,x,q.y);line(q.b,x,q.y);ctx.fillStyle='#dfe8ee';ctx.beginPath();ctx.arc(x,q.y,2.1,0,7);ctx.fill();}};line(T.root,null,0);
 const cut=(t,w)=>{if(ctx.measureText(t).width<=w)return t;while(t.length>2&&ctx.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…';};ctx.textAlign='left';
 for(const q of T.leaf){const s=sp1(q),y=q.y,ic=D.iconCv(s.id+'_'+(s.ver||0),spV(s),s.id*31+7),tx=x1+56,tw=W-tx-6;if(ic){D.iconBack(ctx,spV(s),x1+1,y-19,48,37.3,7);ctx.drawImage(ic,x1+1,y-19,48,37.3);}else{ctx.fillStyle=hue(q);ctx.beginPath();ctx.arc(x1+25,y,5,0,7);ctx.fill();}
  ctx.fillStyle='#e6eef3';ctx.font='12.5px IBM Plex Sans KR, sans-serif';ctx.fillText(cut(s.desc,tw),tx,y-3);ctx.fillStyle='#8fa2b0';ctx.font='11px IBM Plex Sans KR, sans-serif';ctx.fillText(cut(q.m.length>1?E.spName(s).split(' ')[0]+' 등 '+q.m.length+'종':E.spName(s),tw),tx,y+12);treeRows.push({id:s.id,y});}}
function paneTree(P,force){
 if(force||!$('cvTree')){P.innerHTML=`<div class="seg" id="trMode" style="margin-bottom:8px"><button type="button" data-m="sum" class="${treeMode==='sum'?'on':''}">한눈에 보기</button><button type="button" data-m="alive" class="${treeMode==='alive'?'on':''}">살아있는 종 전체</button><button type="button" data-m="all" class="${treeMode==='all'?'on':''}">멸종한 종까지</button></div><p class="note" style="margin:0 0 8px" id="trNote"></p><div style="position:relative;width:100%"><canvas id="cvTree" style="width:100%;display:block"></canvas></div>`;
  $('trMode').querySelectorAll('button').forEach(b=>b.onclick=()=>{treeMode=b.dataset.m;paneTree(P,true);});
  $('cvTree').onclick=e=>{const r=e.target.getBoundingClientRect();const y=e.clientY-r.top;let best=null,bd=1e9;for(const t of treeRows){const d=Math.abs(t.y-y);if(d<bd){bd=d;best=t;}}if(best&&bd<(treeMode==='sum'?22:12))showSpecies(best.id);};}
 if(treeMode==='sum'){$('trNote').textContent='지금 살아 있는 종을 생김새가 다른 가지로 묶은 생명의 나무입니다. 갈라지는 점은 두 무리의 마지막 공통 조상이 살던 때이고, 선이 굵을수록 종이 많습니다. 시간 눈금은 최근일수록 넓게 폈습니다. 그림을 누르면 그 종을 봅니다.';drawSum($('cvTree'));return;}
 $('trNote').textContent=treeMode==='alive'?'지금 살아있는 종만 남기고, 그 조상들로 이어 그렸습니다. 굵은 선은 그 종이 존재한 기간, 점선은 중간 조상들을 거쳐 온 계보, 세로선은 갈라진 순간입니다. 선을 누르면 그 종을 봅니다.':'번성했던 상위 150종과 그 조상입니다. 회색 선은 멸종한 종입니다. 중간 조상이 하나뿐인 구간은 점선으로 접었습니다.';
 const {N,rows}=treeModel(treeMode);const sp=S.species;
 const cv=$('cvTree');const rh=treeMode==='alive'?(rows.length>120?12:22):(rows.length>100?11:16);const Hh=Math.max(140,rows.length*rh+34);cv.style.height=Hh+'px';
 const {ctx,W,H}=fit(cv);ctx.fillStyle='#050c14';ctx.fillRect(0,0,W,H);
 const labelW=treeMode==='alive'?Math.min(220,W*0.42):0;const t1=Math.max(1,S.t);const X=t=>10+t/t1*(W-20-labelW);const Y=r=>16+r*rh;
 ctx.strokeStyle='rgba(255,255,255,.06)';ctx.fillStyle='#8fa2b0';ctx.font='10.5px IBM Plex Mono, monospace';
 for(let k=0;k<=4;k++){const x=X(t1*k/4);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H-14);ctx.stroke();ctx.textAlign=k===0?'left':k===4?'right':'center';ctx.fillText(E.fmtYears(S.years*k/4),x,H-3);}
 treeRows=[];
 for(const id of rows){const nd=N[id],s=sp[id];const y=Y(nd.row);const alive=s.died<0;const xs=X(nd.start),xb=X(nd.born),xe=X(nd.end);
  if(nd.parent>=0&&N[nd.parent]){ctx.strokeStyle=alive?D.hsl(s.hue,55,50,0.7):'rgba(140,150,160,.4)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(xs,Y(N[nd.parent].row));ctx.lineTo(xs,y);ctx.stroke();}
  if(xb>xs+1){ctx.setLineDash([3,3]);ctx.strokeStyle='rgba(160,170,180,.45)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(xs,y);ctx.lineTo(xb,y);ctx.stroke();ctx.setLineDash([]);}
  ctx.strokeStyle=alive?D.hsl(s.hue,80,62):'rgba(150,160,170,.55)';ctx.lineWidth=alive?Math.min(rh*0.45,2.5+Math.log2(s.n+1)*0.5):1.4;ctx.beginPath();ctx.moveTo(xb,y);ctx.lineTo(Math.max(xb+1.5,xe),y);ctx.stroke();
  if(alive){ctx.fillStyle=D.hsl(s.hue,80,70);ctx.beginPath();ctx.arc(xe,y,Math.min(3.5,rh/2.5),0,7);ctx.fill();}
  if(treeMode==='alive'&&alive&&rh>=12){ctx.fillStyle='#e6eef3';ctx.font=`italic ${rh>=20?12.5:10.5}px IBM Plex Sans KR, sans-serif`;ctx.textAlign='left';const nm=E.spName(s);ctx.fillText(nm.length>22?nm.slice(0,21)+'…':nm,xe+8,y+4);
   if(rh>=20){const w=ctx.measureText(nm.length>22?nm.slice(0,21)+'…':nm).width;ctx.font='11px IBM Plex Mono, monospace';ctx.fillStyle='#8fa2b0';ctx.fillText(String(s.n),xe+14+w,y+4);}}
  else if(treeMode==='all'&&nd.kids.length===0&&s.peak>=Math.max(10,S.agents.length*0.03)&&xe<W-90){ctx.fillStyle=alive?'#e6eef3':'#8fa2b0';ctx.font='italic 10.5px IBM Plex Sans KR, sans-serif';ctx.textAlign='left';ctx.fillText(E.spName(s).slice(0,18),xe+5,y+3.5);}
  treeRows.push({id,y});}
 if(!rows.length){ctx.fillStyle='#8fa2b0';ctx.font='13px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText('표시할 종이 없습니다',W/2,60);}
}
/* 기록 그래프 */
const pctF=v=>fx(v,v<10?1:0)+'%';
const MET=[
 {k:'T',n:'표면 기온',g:'환경',f:r=>r.T-273.15,fmt:v=>fx(v,1)+'°C'},
 {k:'O2',n:'산소',g:'환경',f:r=>Math.max(1e-7,r.O2),log:1,fmt:v=>fmtP(v)},
 {k:'CO2',n:'이산화탄소',g:'환경',f:r=>Math.max(1e-7,r.CO2),log:1,fmt:v=>fmtP(v)},
 {k:'CH4',n:'메탄',g:'환경',f:r=>Math.max(1e-7,r.CH4),log:1,fmt:v=>fmtP(v)},
 {k:'P',n:'기압',g:'환경',f:r=>r.P,fmt:v=>fx(v,2)+' bar'},
 {k:'L',n:'항성 광도',g:'환경',f:r=>r.L,fmt:v=>fx(v,3)+' L☉'},
 {k:'n',n:'개체군 수',g:'생물',f:r=>r.n,fmt:v=>Math.round(v)},
 {k:'sp',n:'종 수',g:'생물',f:r=>r.sp,fmt:v=>Math.round(v)},
 {k:'bio',n:'총 생물량',g:'생물',f:r=>r.bio,fmt:v=>fx(v,0)},
 {k:'land',n:'육지 개체군 비율',g:'생물',f:r=>r.land*100,fmt:pctF},
 {k:'fP',n:'광합성 생물량 비율',g:'생물',f:r=>r.fP*100,fmt:pctF},
 {k:'fC',n:'화학합성 생물량 비율',g:'생물',f:r=>r.fC*100,fmt:pctF},
 {k:'fH',n:'섭취(소비자) 생물량 비율',g:'생물',f:r=>r.fH*100,fmt:pctF},
 {k:'stab',n:'생태계 안정성',g:'생태계',f:r=>r.stab*100,fmt:v=>fx(v,0)+'점'},
 {k:'H',n:'다양성 지수(섀넌 H)',g:'생태계',f:r=>r.H,fmt:v=>fx(v,2)},
 {k:'J',n:'균등도',g:'생태계',f:r=>r.J*100,fmt:pctF},
 {k:'mTL',n:'평균 영양 단계',g:'생태계',f:r=>r.mTL,fmt:v=>fx(v,2)},
 {k:'xTL',n:'최고 영양 단계(먹이사슬 길이)',g:'생태계',f:r=>r.xTL,fmt:v=>fx(v,2)},
 {k:'conn',n:'먹이 관계 밀도(종당)',g:'생태계',f:r=>r.conn,fmt:v=>fx(v,2)},
 {k:'prd',n:'소비자(초식·육식) 생물량 비율',g:'생태계',f:r=>r.prd*100,fmt:pctF},
 {k:'dec',n:'분해자 생물량 비율',g:'생태계',f:r=>r.dec*100,fmt:pctF},
 {k:'rec',n:'영양분 재순환율',g:'생태계',f:r=>r.rec*100,fmt:pctF},
 {k:'hum',n:'토양 발달(육지 평균)',g:'생태계',f:r=>r.hum*100,fmt:pctF},
 {k:'res',n:'생태계 회복력',g:'생태계',f:r=>r.res*100,fmt:v=>fx(v,0)+'점'},
 {k:'eux',n:'해양 산소 부족 지수',g:'생태계',f:r=>r.eux,fmt:v=>fx(v,2)},
 ...G.filter(g=>!g.mask).map(ge=>{const i=ge.i,k=ge.opt?ge.opt.length-1:0;return ge.opt?{k:'g'+i,n:ge.n,g:'형질 · '+E.CATS[ge.c],gi:i,f:r=>r.mean[i]*k,fmt:v=>ge.opt[Math.round(clamp(v,0,k))]+' 쪽 ('+fx(v/k*100,0)+'%)'}:
  {k:'g'+i,n:ge.n,g:'형질 · '+E.CATS[ge.c],gi:i,log:ge.log,f:r=>E.toReal(i,r.mean[i]),band:r=>[E.toReal(i,clamp(r.mean[i]-r.sd[i],0,1)),E.toReal(i,clamp(r.mean[i]+r.sd[i],0,1))],fmt:v=>fmtGene(i,v)};})];
const METK={};MET.forEach(m=>METK[m.k]=m);
const CMPC=['#ffd27a','#6cc6ff','#ff86c8'];
const CMPQ=[['생물 다양성 · 몸 크기 · 신경 복잡도',['H','g'+GI.size,'g'+GI.neural]],['산소 · 몸 크기 · 다세포성',['O2','g'+GI.size,'g'+GI.multicell]],['기온 · CO₂ · 종 수',['T','CO2','sp']],['포식자 · 먹이사슬 · 다양성',['prd','xTL','H']],['신경 · 사회성 · 몸 크기',['g'+GI.neural,'g'+GI.social,'g'+GI.size]],['광도 · 기온 · 광합성',['L','T','fP']],['안정성 · 다양성 · 대멸종',['stab','sp','n']],['회복력 · 재순환 · 종 수',['res','rec','sp']],['토양 · CO₂ · 기온',['hum','CO2','T']],['산소 부족 · 산소 · 기온',['eux','O2','T']]];
let cmpSel=['H','g'+GI.size,'g'+GI.neural],cmpMode='over',cmpHov=-1;
try{const v=JSON.parse(localStorage.getItem('evo-cmp')||'null');if(v&&v.sel)cmpSel=v.sel.map(k=>k&&METK[k]?k:'');if(v&&v.mode)cmpMode=v.mode;}catch(e){}
const saveCmp=()=>{try{localStorage.setItem('evo-cmp',JSON.stringify({sel:cmpSel,mode:cmpMode}));}catch(e){}};
function metOpts(sel,none){const gs=[];MET.forEach(m=>{if(!gs.includes(m.g))gs.push(m.g);});
 return (none?`<option value="">— 없음 —</option>`:'')+gs.map(g=>`<optgroup label="${esc(g)}">${MET.filter(m=>m.g===g).map(m=>`<option value="${m.k}"${m.k===sel?' selected':''}>${esc(m.n)}</option>`).join('')}</optgroup>`).join('');}
function paneCharts(P,force){
 if(force||!$('cmpBox')){
  P.innerHTML=`<h4>비교 그래프 — 최대 3개를 시간에 따라</h4>
  <div class="cmpsel">${[0,1,2].map(j=>`<label class="cmpslot" style="--c:${CMPC[j]}"><i></i><select data-cs="${j}" aria-label="비교 항목 ${j+1}">${metOpts(cmpSel[j],j>0)}</select></label>`).join('')}</div>
  <div class="cmpq">${CMPQ.map((q,i)=>`<button type="button" class="chip" data-cq="${i}">${esc(q[0])}</button>`).join('')}</div>
  <div class="seg" id="cmpMode"><button type="button" data-m="over" class="${cmpMode==='over'?'on':''}">한 그래프에 겹쳐 보기</button><button type="button" data-m="split" class="${cmpMode==='split'?'on':''}">따로 보기(실제 눈금)</button></div>
  <div id="cmpBox" style="margin-top:8px"></div><div class="cmpread" id="cmpRead"></div><p class="note" id="cmpNote"></p>
  <h4>표면 평균 기온</h4><div class="chart"><canvas id="chT"></canvas></div>
  <h4>대기 — <span style="color:#6cc6ff">산소</span> · <span style="color:#ffb36b">이산화탄소</span> · <span style="color:#c9a7ff">메탄</span> (로그 눈금)</h4><div class="chart"><canvas id="chA"></canvas></div>
  <h4>생물 — <span style="color:#4fe3b0">개체군 수</span> · <span style="color:#ff86c8">종 수</span>(오른쪽 눈금)</h4><div class="chart"><canvas id="chN"></canvas></div>
  <h4>영양 방식 구성(생물량 비율) — <span style="color:${SHC[0]}">광합성</span> · <span style="color:${SHC[1]}">화학합성</span> · <span style="color:${SHC[2]}">섭취</span></h4><div class="chart"><canvas id="chF"></canvas></div>`;
  P.querySelectorAll('[data-cs]').forEach(el=>el.onchange=()=>{cmpSel[+el.dataset.cs]=el.value;saveCmp();cmpBuild();cmpDraw();});
  P.querySelectorAll('[data-cq]').forEach(b=>b.onclick=()=>{cmpSel=CMPQ[+b.dataset.cq][1].slice();saveCmp();P.querySelectorAll('[data-cs]').forEach((el,j)=>el.value=cmpSel[j]||'');cmpBuild();cmpDraw();});
  P.querySelectorAll('#cmpMode button').forEach(b=>b.onclick=()=>{cmpMode=b.dataset.m;saveCmp();P.querySelectorAll('#cmpMode button').forEach(x=>x.classList.toggle('on',x===b));cmpBuild();cmpDraw();});
  cmpBuild();}
 const h=S.hist;if(h.length<2)return;
 cmpDraw();
 line($('chT'),[{d:h.map(r=>[r.y,r.T-273.15]),c:'#ffd27a'}],{fmt:v=>fx(v,0)+'°'});
 line($('chA'),[{d:h.map(r=>[r.y,Math.max(1e-7,r.O2)]),c:'#6cc6ff'},{d:h.map(r=>[r.y,Math.max(1e-7,r.CO2)]),c:'#ffb36b'},{d:h.map(r=>[r.y,Math.max(1e-7,r.CH4)]),c:'#c9a7ff'}],{log:1,fmt:v=>fmtP(v)});
 line($('chN'),[{d:h.map(r=>[r.y,r.n]),c:'#4fe3b0'},{d:h.map(r=>[r.y,r.sp]),c:'#ff86c8',right:1}],{fmt:v=>Math.round(v)});
 stack($('chF'),h,[['fP',SHC[0]],['fC',SHC[1]],['fH',SHC[2]]]);
}
const cmpList=()=>{const out=[];cmpSel.forEach((k,j)=>{if(k&&METK[k]&&!out.some(o=>o.m.k===k))out.push({m:METK[k],c:CMPC[j]});});return out;};
function cmpBuild(){const B=$('cmpBox');if(!B)return;cmpHov=-1;const L=cmpList();
 B.innerHTML=cmpMode==='over'?`<div class="chart" style="height:210px"><canvas id="cvCmp0"></canvas></div>`:L.map((o,j)=>`<div class="cmpttl" style="color:${o.c}">${esc(o.m.n)}</div><div class="chart" style="height:118px"><canvas id="cvCmp${j}"></canvas></div>`).join('');
 B.querySelectorAll('canvas').forEach(cv=>{const pick=ev=>{const h=S.hist;if(h.length<2)return;const r=cv.getBoundingClientRect();const pl=58,pr=8;const f=clamp((ev.clientX-r.left-pl)/Math.max(1,r.width-pl-pr),0,1);const y=h[0].y+f*(h[h.length-1].y-h[0].y);let lo=0,hi=h.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(h[m].y<y)lo=m;else hi=m;}cmpHov=Math.abs(h[lo].y-y)<Math.abs(h[hi].y-y)?lo:hi;cmpDraw();};
  cv.addEventListener('pointerdown',pick);cv.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'||ev.buttons)pick(ev);});cv.style.touchAction='pan-y';});}
function cmpVals(m,h){return h.map(r=>{const v=m.f(r);return Number.isFinite(v)?v:NaN;});}
function cmpDraw(){const h=S.hist;if(!$('cmpBox')||h.length<2)return;const L=cmpList();const hi=cmpHov>=0&&cmpHov<h.length?cmpHov:-1;
 if(cmpMode==='over'){const cv=$('cvCmp0');if(!cv)return;const {ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);const pl=58,pr=8,pt=8,pb=18;const x0=h[0].y,x1=h[h.length-1].y;const X=x=>pl+(x-x0)/Math.max(1,x1-x0)*(W-pl-pr);const Yn=v=>pt+(1-v)*(H-pt-pb);
  ctx.strokeStyle='rgba(255,255,255,.08)';ctx.fillStyle='#8fa2b0';ctx.font='10.5px IBM Plex Mono, monospace';ctx.textAlign='right';
  [['최대',0],['',0.5],['최소',1]].forEach(([t,k])=>{const y=pt+k*(H-pt-pb);ctx.beginPath();ctx.moveTo(pl,y);ctx.lineTo(W-pr,y);ctx.stroke();if(t)ctx.fillText(t,pl-4,y+3);});
  ctx.textAlign='left';ctx.fillText(E.fmtYears(x0),pl,H-4);ctx.textAlign='right';ctx.fillText(E.fmtYears(x1),W-pr,H-4);
  for(const o of L){const vs=cmpVals(o.m,h),tf=o.m.log?v=>Math.log10(v):v=>v;let lo=Infinity,hv=-Infinity;for(const v of vs)if(!isNaN(v)){const t=tf(v);if(t<lo)lo=t;if(t>hv)hv=t;}if(lo===Infinity)continue;if(hv-lo<1e-9){lo-=0.5;hv+=0.5;}
   ctx.strokeStyle=o.c;ctx.lineWidth=1.8;ctx.beginPath();let pen=false;vs.forEach((v,j)=>{if(isNaN(v)){pen=false;return;}const x=X(h[j].y),y=Yn((tf(v)-lo)/(hv-lo));pen?ctx.lineTo(x,y):ctx.moveTo(x,y);pen=true;});ctx.stroke();
   if(hi>=0&&!isNaN(vs[hi])){ctx.fillStyle=o.c;ctx.beginPath();ctx.arc(X(h[hi].y),Yn((tf(vs[hi])-lo)/(hv-lo)),3.5,0,7);ctx.fill();}}
  if(hi>=0)cursor(ctx,X(h[hi].y),pt,H-pb);}
 else L.forEach((o,j)=>{const cv=$('cvCmp'+j);if(!cv)return;const vs=cmpVals(o.m,h);const d=[],band=[];vs.forEach((v,k)=>{if(!isNaN(v)){d.push([h[k].y,v]);if(o.m.band)band.push(o.m.band(h[k]));}});if(d.length<2)return;
  line(cv,[{d,c:o.c,band:o.m.band?band:null}],{log:o.m.log,fmt:o.m.fmt});
  if(hi>=0){const {ctx,W,H}=fit2(cv);const x0=h[0].y,x1=h[h.length-1].y;cursor(ctx,58+(h[hi].y-x0)/Math.max(1,x1-x0)*(W-66),6,H-18);}});
 // 읽기 칸: 고른 시점(없으면 지금)의 값과 처음 대비 변화
 const k=hi>=0?hi:h.length-1;const r=h[k];
 $('cmpRead').innerHTML=`<b>${hi>=0?esc(E.fmtYears(r.y)):'지금 · '+esc(E.fmtYears(r.y))}</b>`+L.map(o=>{const v=o.m.f(r);return `<span style="--c:${o.c}"><i></i>${esc(o.m.n)} <b>${Number.isFinite(v)?esc(String(o.m.fmt(v))):'—'}</b></span>`;}).join('')+(hi<0?'<em>그래프를 누르면 그 시점의 값을 읽습니다</em>':'');
 // 함께 움직임: 피어슨 상관계수
 const notes=[];for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const ra=corr(cmpVals(L[a].m,h).map(v=>L[a].m.log?Math.log10(v):v),cmpVals(L[b].m,h).map(v=>L[b].m.log?Math.log10(v):v));if(ra===null)continue;
  const w=Math.abs(ra)>0.7?'강하게':Math.abs(ra)>0.4?'어느 정도':Math.abs(ra)>0.2?'약하게':null;notes.push(`${esc(L[a].m.n)} ↔ ${esc(L[b].m.n)}: r = ${fx(ra,2)} — ${w?(ra>0?'같은 방향으로 ':'반대 방향으로 ')+w+' 함께 움직였습니다':'뚜렷한 관계가 없습니다'}`);}
 $('cmpNote').innerHTML=(cmpMode==='over'?'겹쳐 보기는 단위가 다른 값들을 비교하려고 각 선을 자기 최소~최대 사이로 늘려 그립니다(산소·CO₂·메탄은 로그 눈금). 실제 값은 아래 읽기 칸이나 "따로 보기"에서 확인하세요.<br>':'')+(notes.length?'<b>상관계수 r</b>(−1~1, 1이면 완전히 같이 오르내림): <br>'+notes.join('<br>')+'<br><span class="mut">함께 움직였다고 해서 하나가 다른 하나의 원인이라는 뜻은 아닙니다. 둘 다 제3의 요인(예: 시간, 별의 밝기)을 따라갈 수도 있습니다.</span>':'');
}
function fit2(cv){const r=cv.getBoundingClientRect(),d=DPR();const ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return {ctx,W:Math.round(r.width),H:Math.round(r.height)};}
function cursor(ctx,x,y0,y1){ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.setLineDash([3,3]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();ctx.restore();}
function corr(a,b){let n=0,sa=0,sb=0;for(let i=0;i<a.length;i++)if(Number.isFinite(a[i])&&Number.isFinite(b[i])){n++;sa+=a[i];sb+=b[i];}if(n<6)return null;const ma=sa/n,mb=sb/n;let cab=0,caa=0,cbb=0;for(let i=0;i<a.length;i++)if(Number.isFinite(a[i])&&Number.isFinite(b[i])){const x=a[i]-ma,y=b[i]-mb;cab+=x*y;caa+=x*x;cbb+=y*y;}return caa>0&&cbb>0?cab/Math.sqrt(caa*cbb):null;}
/* 생태계 */
const TLN=['','생산자','1차 소비자','2차 소비자','3차 소비자','4차 이상'];
let pyrMode='bio';try{if(localStorage.getItem('evo-pyr')==='flw')pyrMode='flw';}catch(_){} // 피라미드는 한 번에 하나만 보여 줍니다
function paneEco(P,force){const e=S.eco;
 if(!e||!e.S){P.innerHTML='<p class="note">아직 분석할 생태계가 없습니다. 잠시 진행한 뒤 다시 보세요.</p>';return;}
 if(force||!$('cvWeb')){
  P.innerHTML=`<div class="ecok" id="ecoK"></div>
  <h4>먹이 그물</h4><p class="note" style="margin-top:0">위로 갈수록 높은 영양 단계이고, 왼쪽은 바다, 오른쪽은 뭍입니다. 원이 클수록 생물량이 많고, 선이 굵을수록 최근에 많이 먹었습니다(아래 종 → 위 종, 아주 적게 먹은 것은 생략). 원을 누르면 종 정보가 나옵니다.</p>
  <div class="fig" style="aspect-ratio:${innerWidth<600?1:4/3};max-height:480px"><canvas id="cvWeb"></canvas></div><div class="ecoleg">${Object.entries(E.ROLES).map(([k,[n,c]])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}<span><i class="key"></i>핵심종</span></div>
  <h4>생태 피라미드</h4><div class="seg" id="pyrMode" role="group" aria-label="생태 피라미드" style="margin:0 0 8px">${[['bio','생물량','지금 살아 있는 양'],['flw','에너지','최근에 흐른 양']].map(([m,n,d])=>`<button type="button" data-m="${m}">${n} <small>${d}</small></button>`).join('')}</div><div data-pyr="bio" id="ecoPyr"></div>
  <div data-pyr="flw"><div id="ecoFlw"></div><p class="note">막대 옆 숫자는 생산자가 만든 에너지를 100%로 본 값입니다. 먹을 때마다 에너지의 대부분이 열로 빠져나가고 일부만 다음 단계로 넘어갑니다(이 모델에서는 보통 약 20%, 실제 생태계는 평균 약 10%이고 곳에 따라 1~50%까지 다양합니다). 그래서 먹이사슬은 보통 4~5단계를 넘기 어렵습니다.</p></div>
  <h4>기능 그룹 — 누가 어떤 일을 하나</h4><div id="ecoGrp"></div>
  <h4>서식 공간</h4><div id="ecoHab"></div>
  <h4>핵심종</h4><div id="ecoKey"></div>
  <h4>생태계 진단</h4><ul class="ecodx" id="ecoDx"></ul>
  <details class="det"><summary>지표가 뜻하는 것</summary><div class="note" style="line-height:1.65">
  <p><b>영양 단계</b> — 먹이사슬에서의 높이. 생산자 1, 생산자를 먹으면 2, 그걸 먹으면 3… 여러 먹이를 먹으면 먹은 양으로 평균 내므로 2.4처럼 소수가 됩니다. 분해자는 죽은 유기물(1단계 취급)을 먹으므로 약 2입니다.</p>
  <p><b>섀넌 다양성 지수 H</b> = −Σ pᵢ·ln pᵢ (pᵢ는 종 i의 개체군 비율). 종이 많고 고르게 퍼질수록 커집니다. e^H는 "실효 종 수" — 모든 종이 똑같이 흔하다면 몇 종에 해당하는지를 뜻합니다.</p>
  <p><b>균등도 J</b> = H / ln S. 1에 가까우면 모든 종이 비슷하게 흔하고, 0에 가까우면 한두 종이 독차지합니다.</p>
  <p><b>먹이 관계 밀도</b> — 종 하나가 평균 몇 개의 먹이 관계로 이어져 있는지. 촘촘할수록 한 먹이가 사라져도 다른 먹이로 버틸 수 있습니다.</p>
  <p><b>핵심종</b> — 생물량은 적은데 먹이 관계로 많은 종과 이어진 종. 사라지면 몸집에 비해 훨씬 큰 연쇄 반응이 일어납니다(예: 해달이 사라지면 성게가 늘고 다시마 숲이 무너집니다).</p>
  <p><b>생태계 안정성</b> — 같은 일을 하는 종이 여럿일수록(기능 중복성), 종들이 고르게 퍼질수록, 먹이 관계가 촘촘할수록 높게 매긴 점수입니다. 높을수록 사건이 닥쳐도 생태계 기능(생산·분해·포식)이 유지될 가능성이 큽니다.</p></div></details>`;
  {const show=()=>{P.querySelectorAll('#pyrMode button').forEach(x=>{const on=x.dataset.m===pyrMode;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});P.querySelectorAll('[data-pyr]').forEach(x=>{x.hidden=x.dataset.pyr!==pyrMode;});};
   P.querySelectorAll('#pyrMode button').forEach(x=>{x.onclick=()=>{pyrMode=x.dataset.m;try{localStorage.setItem('evo-pyr',pyrMode);}catch(_){}show();};});show();}
  const cv=$('cvWeb');cv.onclick=ev=>{const r=cv.getBoundingClientRect();const x=ev.clientX-r.left,y=ev.clientY-r.top;let best=null,bd=1e9;for(const nd of webNodes){if(!nd.m.n)continue;const d=Math.hypot(nd.x-x,nd.y-y);if(d<Math.max(16,nd.r+6)&&d<bd){bd=d;best=nd;}}if(best)showSpecies(best.id);};}
 const st=e.stab,grade=st>0.75?['매우 안정','#4fe3b0']:st>0.55?['안정','#9ff0c8']:st>0.35?['보통','#ffd27a']:st>0.18?['불안정','#ffb36b']:['매우 불안정','#ff7a6b'];
 $('ecoK').innerHTML=[['생태계 안정성',`<b style="color:${grade[1]}">${Math.round(st*100)}점</b> <small>${grade[0]}</small>`,st],['다양성 H',`<b>${fx(e.H,2)}</b> <small>실효 ${fx(Math.exp(e.H),0)}종</small>`,Math.min(1,e.H/4.5)],['균등도',`<b>${Math.round(e.J*100)}%</b>`,e.J],['먹이사슬 길이',`<b>${fx(e.xTL,1)}</b> <small>단계</small>`,Math.min(1,(e.xTL-1)/3.5)],['먹이 관계 밀도',`<b>${fx(e.conn,1)}</b> <small>종당</small>`,Math.min(1,e.conn/4)],['평균 영양 단계',`<b>${fx(e.mTL,2)}</b>`,Math.min(1,(e.mTL-1)/2)]].map(([t,v,f])=>`<div class="ek"><small>${t}</small><div>${v}</div><div class="bar"><b style="width:${Math.round(clamp(f,0,1)*100)}%"></b></div></div>`).join('');
 drawWeb(e);
 // 피라미드: 소수 영양 단계는 위아래 정수 단계로 나눠 담습니다
 const lv=[0,0,0,0,0,0];let mix=0;for(const m of e.list){if(m.wH>0.2&&m.wH<0.8){mix+=m.bio;continue;}const t=clamp(m.TL,1,5),f=Math.floor(t),w=t-f;lv[f]+=m.bio*(1-w);if(f<5)lv[f+1]+=m.bio*w;}
 const PC=['','#7ddc6a','#6cc6ff','#c9a7ff','#ff6b8a','#ff6b8a'],pct=f=>f<0.001&&f>0?'<0.1':fx(f*100,f<0.1?1:0),bar=(l,c,v,mx,f)=>`<div class="pyr"><span class="pl">${l}</span><div class="pb"><b style="width:${v>0?Math.max(0.6,v/mx*100):0}%;background:${c}"></b></div><span class="pv">${pct(f)}%</span></div>`;
 const top=a=>{let k=2;for(let i=3;i<6;i++)if(a[i]>0)k=i;return [5,4,3,2,1].filter(i=>i<=k);},lab=i=>`${i}단계 · ${TLN[i]}`;
 const mx=Math.max(mix,...lv)||1,row=top(lv).map(i=>bar(lab(i),PC[i],lv[i],mx,lv[i]/e.totB));if(mix>0)row.splice(-1,0,bar('혼합영양',E.ROLES.mix[1],mix,mx,mix/e.totB));
 $('ecoPyr').innerHTML=row.join('')+'<p class="note">2단계에는 분해자도 들어갑니다. <b>혼합영양</b>은 광합성·화학합성도 하고 먹기도 하는 생물이라 한 단계에 넣을 수 없어 따로 표시합니다(먹어서 얻는 비중 20~80%). 먹이 그물과 기능 그룹에서는 비중이 더 큰 쪽으로 분류합니다.</p>'+(lv[2]>lv[1]*1.2&&lv[2]>mix?'<p class="note" style="color:var(--warn)">지금은 소비자·분해자의 생물량이 생산자보다 많은 <b>뒤집힌 피라미드</b>입니다. 살아 있는 양은 월급이 아니라 통장 잔고와 같아서, 생산자가 적어도 양분을 빨리 만들면 뒤집힐 수 있습니다(지구 바다도 그렇습니다). 에너지가 실제로 얼마나 흐르는지는 <b>에너지</b> 버튼을 눌러 확인하세요.</p>':mix>=mx?'<p class="note">지금은 <b>혼합영양 생물</b>이 가장 많습니다. 스스로 양분을 만들면서 먹기도 하므로, 피라미드가 뒤집힌 것과는 다릅니다.</p>':'');
 const F=S.flw;$('ecoFlw').innerHTML=F&&F.lv[1]>0?top(F.lv).map(i=>bar(lab(i),PC[i],F.lv[i],Math.max(...F.lv),F.lv[i]/F.lv[1])).join('')+(F.lv[2]>0?'<p class="note">2단계로 들어온 에너지 가운데 <b>'+Math.round(100*F.det/F.lv[2])+'%</b>는 살아 있는 먹이가 아니라 죽은 유기물에서 왔습니다.'+(F.lv[2]>F.lv[1]?' 지금은 2단계가 생산자보다 많은 에너지를 쓰고 있습니다. 그동안 쌓인 죽은 유기물을 꺼내 쓰는 것이라 오래가지 못합니다.':'')+'</p>':''):'<p class="note">아직 흐름 기록이 없습니다. 시간을 조금 진행하면 나타납니다.</p>';
 const RD={prodP:'햇빛으로 양분을 만들어 생태계 전체에 에너지를 공급합니다',prodC:'열수구·암석의 화학물질로 양분을 만듭니다. 햇빛 없는 곳의 기초',mix:'스스로 만들기도 하고 먹기도 합니다. 환경 변화에 유연합니다',dec:'먹이의 절반 넘게를 죽은 유기물에서 얻는 생물. 영양분을 되돌리는 물질 순환의 마지막 고리입니다',cons:'살아 있는 생산자와 미생물을 주로 먹습니다. 에너지를 위 단계로 옮깁니다',top:'영양 단계 2.5 이상. 먹이의 절반 넘게를 다른 소비자에게서 얻습니다. 먹잇감의 수를 조절해 한 종의 독주를 막습니다'};
 $('ecoGrp').innerHTML=Object.entries(E.ROLES).map(([k,[n,c]])=>`<div class="fgrp"><div class="gh"><i style="background:${c}"></i><b>${n}</b><span class="mut">${e.nr[k]}종 · 생물량 ${fx(e.fr[k]*100,e.fr[k]<0.1?1:0)}%</span></div><div class="bar"><b style="width:${Math.round(e.fr[k]*100)}%;background:${c}"></b></div><small>${RD[k]}</small></div>`).join('');
 const hb=e.hab;$('ecoHab').innerHTML=`<div class="habbar"><b style="width:${hb.deep*100}%;background:#2b5f9e"></b><b style="width:${hb.shallow*100}%;background:#5fb4d9"></b><b style="width:${hb.land*100}%;background:#b39a5e"></b></div><div class="ecoleg"><span><i style="background:#2b5f9e"></i>깊은 바다 ${Math.round(hb.deep*100)}%</span><span><i style="background:#5fb4d9"></i>얕은 바다 ${Math.round(hb.shallow*100)}%</span><span><i style="background:#b39a5e"></i>육지 ${Math.round(hb.land*100)}%</span></div>`;
 $('ecoKey').innerHTML=e.key.length?e.key.map(id=>{const m=e.sp[id],sp=S.species[id];return `<button class="lk keyb" data-sp="${id}"><b>${esc(E.spName(sp))}</b> <span class="mut">${E.ROLES[m.role][0]} · 영양 단계 ${fx(m.TL,1)} · 먹이 ${m.prey}종 / 천적 ${m.preds}종 · 생물량 ${fx(m.bio/e.totB*100,1)}%</span></button>`;}).join('')+'<p class="note">이 종이 사라지면 이어진 종들이 연쇄적으로 흔들립니다. 종 정보의 "조작" 탭에서 보호하거나 강화할 수 있습니다.</p>':'<p class="note">아직 먹이 관계가 충분히 얽히지 않아 핵심종이 없습니다.</p>';
 $('ecoKey').querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));
 $('ecoDx').innerHTML=ecoDiag(e).map(([k,t])=>`<li class="${k}">${t}</li>`).join('');
}
function ecoDiag(e){const d=[];const top=e.list.slice().sort((a,b)=>b.bio-a.bio)[0];let prod=0;for(const m of e.list)prod+=m.bio*(m.wP+m.wC);prod/=e.totB;
 if(top&&top.bio/e.totB>0.6)d.push(['bad',`한 종(${esc(E.spName(S.species[top.id]))})이 생물량의 ${Math.round(top.bio/e.totB*100)}%를 차지합니다. 이 종에 맞는 질병·환경 변화가 오면 생태계 전체가 무너질 수 있습니다.`]);
 if(prod<0.3)d.push(['bad','생산자가 적어 에너지 기반이 약합니다. 먹이사슬 위쪽이 굶주리기 쉽습니다.']);
 if(e.nr.dec===0)d.push(['warn','전문 분해자가 없습니다. 죽은 유기물은 혼합영양 생물이 처리하지만, 분해자가 생기면 물질 순환이 빨라집니다.']);
 if(e.fg.top+e.fg.cons<0.02)d.push(['warn','포식자가 거의 없어 먹이사슬이 짧습니다. 포식은 군비 경쟁(갑옷·속도·감각)을 일으켜 복잡한 몸의 진화를 이끕니다.']);
 else if(e.fg.top>0.25)d.push(['warn','포식자 비중이 높습니다. 먹잇감이 줄면 포식자도 함께 급감할 수 있습니다.']);
 if(e.xTL>=3.2)d.push(['good',`먹이사슬이 ${fx(e.xTL,1)}단계까지 이어졌습니다. 에너지 효율을 생각하면 매우 발달한 생태계입니다.`]);
 if(e.J>0.75&&e.S>=15)d.push(['good','종들이 고르게 퍼져 있어 한 종의 몰락이 전체로 번지기 어렵습니다.']);
 const red=Object.entries(e.nr).filter(([k,v])=>v===1&&e.fg[k]>0.05).map(([k])=>E.ROLES[k][0]);
 if(red.length)d.push(['warn',`${red.join(', ')} 역할을 한 종이 혼자 맡고 있습니다. 그 종이 사라지면 그 기능 자체가 사라집니다.`]);
 if(e.hab.land<0.01&&S.oceanFrac<0.97)d.push(['warn','아직 육지가 거의 비어 있습니다. 육지에 오르려면 서식지·건조 내성·자외선 저항이 필요합니다.']);
 const T=S.tip;if(T.cold&&T.cold.on)d.push(['bad','행성이 눈덩이 상태입니다. 바다가 얼음에 덮여 빛이 닿지 않아 생물 대부분이 살 곳을 잃었습니다.']);if(T.hot&&T.hot.on)d.push(['bad','폭주 온실로 바다가 사라졌습니다. 되돌릴 수 없습니다.']);if(T.eux.on)d.push(['bad','바다가 황화 상태입니다. 산소가 필요한 바다 생물이 크게 고통받고, 황화수소가 땅 위 생물에게도 번집니다.']);if(T.col.on)d.push(['bad','생태계가 붕괴 상태입니다. 영양분 순환이 끊겨 생산력이 20% 줄어 있습니다.']);if(T.soil.state==='desert')d.push(['bad','육지가 사막화되었습니다. 흙이 사라져 식물이 절반의 힘밖에 못 냅니다.']);
 if(!d.length)d.push(['good','뚜렷한 약점이 보이지 않습니다.']);return d;}
let webNodes=[];
function drawWeb(e){const cv=$('cvWeb');if(!cv)return;const {ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);
 // 바다 생물은 왼쪽, 뭍 생물은 오른쪽에 놓고, 양쪽에서 하는 일마다 생물량이 많은 종을 고릅니다
 const on={};for(const a of S.agents){const q=on[a.sp]||(on[a.sp]=[0,0]);q[S.cell.ocean[a.c]?0:1]++;}
 const isL=n=>{const q=on[n.id];return !!q&&q[1]>q[0];},keyS=new Set(e.key),ate={};for(const l of e.links)if(l[0]!==l[1]){ate[l[0]]=(ate[l[0]]||0)+l[2];ate[l[1]]=(ate[l[1]]||0)+l[2];}const rk=m=>m.bio/e.totB+0.5*(ate[m.id]||0)/(e.fsum||1)/* 많이 있거나, 먹고 먹히는 양이 많은 종 */,by=e.list.slice().sort((a,b)=>rk(b)-rk(a)),two=by.some(isL)&&by.some(m=>!isL(m)),qt=two?{prodP:3,prodC:1,mix:1,dec:2,cons:3,top:2}:{prodP:6,prodC:1,mix:2,dec:4,cons:5,top:4},cnt={};
 const nodes=by.filter(m=>{const k=m.role+(isL(m)?'L':'S');cnt[k]=(cnt[k]||0)+1;return cnt[k]<=qt[m.role]||keyS.has(m.id);}).sort((a,b)=>b.bio-a.bio),tops=nodes.filter(m=>m.role==='top'),nl=nodes.filter(isL).length,ns=nodes.length-nl,links=e.links.slice();for(const m of nodes)if(m.dt>0&&m.wH>=0.4)links.push([isL(m)?'dL':'dS',m.id,m.dt]);const dead=id=>id==='dL'||id==='dS',xs=!nl?W:!ns?0:W*clamp(ns/nodes.length,0.3,0.7);
 const zone=(x0,x1,c,t)=>{const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(${c},.12)`);g.addColorStop(1,`rgba(${c},.34)`);ctx.fillStyle=g;ctx.fillRect(x0,0,x1-x0,H);ctx.fillStyle='rgba(200,214,224,.55)';ctx.font='11px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText(t,(x0+x1)/2,14);};
 if(ns)zone(0,xs,'26,92,140','바다');if(nl)zone(xs,W,'74,92,44','뭍');
 const tlo=Math.min(...nodes.map(n=>n.TL)),thi=Math.max(...nodes.map(n=>n.TL));const tmin=tlo-0.1,tmax=Math.max(tlo+0.45,thi+0.1);const pt=34,pb=36;const Y=t=>pt+(1-(t-tmin)/(tmax-tmin))*(H-pt-pb);
 ctx.font='10px IBM Plex Mono, monospace';ctx.fillStyle='rgba(143,162,176,.7)';ctx.textAlign='left';ctx.strokeStyle='rgba(255,255,255,.06)';
 const stp=tmax-tmin>2?1:0.5;for(let t=Math.ceil(tmin/stp)*stp;t<=tmax;t+=stp){const y=Y(t);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();ctx.fillText((t%1?fx(t,1):t)+'단계',4,y-3);}
 // 아래 단계부터 놓고, 위 단계는 제 먹이 가까이에 놓아 선이 덜 꼬이게 합니다
 const pos={},eat={};for(const l of links)(eat[l[1]]||(eat[l[1]]=[])).push(l);webNodes=[];
 const bins={};for(const n of nodes){const b=Math.round(n.TL*3)*2+(isL(n)?1:0);(bins[b]||(bins[b]=[])).push(n);}for(const [id,k] of [['dS',ns],['dL',nl]])if(k&&links.some(l=>l[0]===id)){const b=6+(id==='dL'?1:0);(bins[b]||(bins[b]=[])).push({id,TL:1,bio:0,role:'det'});}/* 죽은 유기물도 먹이입니다 */
 for(const b of Object.keys(bins).map(Number).sort((a,c)=>a-c)){const ld=b%2,x0=ld?xs:0,w=ld?W-xs:xs,arr=bins[b].map(n=>{let s=0,v=0;for(const l of eat[n.id]||[])if(pos[l[0]]){s+=l[2];v+=l[2]*pos[l[0]].x;}return [n,s>0?v/s:dead(n.id)?x0+w*(ld?0.99:0.01):x0+w*((n.id*0.618)%1)];}).sort((a,c)=>a[1]-c[1]);
  arr.forEach(([n],i)=>{const y=Y(n.TL),nd={id:n.id,m:n,x:x0+w*(0.06+0.88*(i+0.5)/arr.length)+((b>>1)%2&&arr.length>1?w*0.03:0),y,y0:y,x0,x1:x0+w,r:9+Math.sqrt(n.bio/e.totB)*Math.min(32,W*0.06)};pos[n.id]=nd;webNodes.push(nd);});}
 // 겹치지 않게 살살 밀어냅니다(세로는 제 영양 단계 근처에, 가로는 제 사는 곳에 머뭅니다)
 for(let it=0;it<90;it++){for(let i=0;i<webNodes.length;i++)for(let j=i+1;j<webNodes.length;j++){const a=webNodes[i],c=webNodes[j];let dx=c.x-a.x,dy=c.y-a.y;const d=Math.hypot(dx,dy)||0.01,need=a.r+c.r+9;if(d<need){const f=(need-d)/2/d;dx*=f;dy*=f;a.x-=dx;c.x+=dx;a.y-=dy*0.6;c.y+=dy*0.6;}}
  for(const n of webNodes){n.x=clamp(n.x,n.x0+n.r+4,Math.max(n.x0+n.r+4,n.x1-n.r-4));n.y=clamp(n.y,Math.max(n.r+18,n.y0-H*0.08),Math.min(H-pb+8,n.y0+H*0.08));}}
 const labS=[...nodes.filter(isL).slice(0,3),...nodes.filter(n=>!isL(n)).slice(0,3)].map(n=>n.id);for(const id of e.key.concat(tops.map(t=>t.id)))if(!labS.includes(id))labS.push(id);
 // 한 종이 먹는 것 가운데 아주 적은 몫은 선을 그리지 않습니다
 const all=links.filter(l=>pos[l[0]]&&pos[l[1]]&&l[0]!==l[1]),sum={},mxl={};for(const l of all){sum[l[1]]=(sum[l[1]]||0)+l[2];mxl[l[1]]=Math.max(mxl[l[1]]||0,l[2]);}
 const ls=all.filter(l=>l[2]>=sum[l[1]]*0.08||l[2]===mxl[l[1]]).sort((a,b)=>a[2]-b[2]),fm=Math.max(1e-9,...ls.map(l=>l[2]));
 for(const [a,b,f] of ls){const A=pos[a],B=pos[b],w=0.6+3*Math.sqrt(f/fm);ctx.strokeStyle=`rgba(255,${B.m.role==='top'?130:205},${B.m.role==='top'?145:140},${0.16+0.42*Math.sqrt(f/fm)})`;ctx.lineWidth=w;
  const mx=(A.x+B.x)/2+(A.y-B.y)*0.15,my=(A.y+B.y)/2,ang=Math.atan2(B.y-my,B.x-mx),ex=B.x-Math.cos(ang)*(B.r+2),ey=B.y-Math.sin(ang)*(B.r+2);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.quadraticCurveTo(mx,my,ex-Math.cos(ang)*4,ey-Math.sin(ang)*4);ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-Math.cos(ang-0.42)*7,ey-Math.sin(ang-0.42)*7);ctx.lineTo(ex-Math.cos(ang+0.42)*7,ey-Math.sin(ang+0.42)*7);ctx.fill();}
 for(const n of webNodes){if(dead(n.id)){ctx.fillStyle='#1b140d';ctx.strokeStyle='#8d6b4a';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(n.x,n.y,n.r,0,7);ctx.fill();ctx.stroke();for(let i=0;i<9;i++){const a=i*2.4,d=n.r*0.62*Math.sqrt(i/9);ctx.fillStyle=['#8d6b4a','#6d5236','#a58a5e'][i%3];ctx.beginPath();ctx.ellipse(n.x+Math.cos(a)*d,n.y+2+Math.sin(a)*d*0.6,2.6,1.5,a,0,7);ctx.fill();}continue;}
  const sp=S.species[n.id],c=E.ROLES[n.m.role][1],k=keyS.has(n.id);
  if(k){ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.setLineDash([3,2.6]);ctx.beginPath();ctx.arc(n.x,n.y,n.r+3,0,7);ctx.stroke();ctx.setLineDash([]);}
  const ic=D.iconCv(sp.id+'_'+(sp.ver||0),spV(sp),sp.id*31+7);D.iconBack(ctx,spV(sp),n.x-n.r,n.y-n.r,n.r*2,n.r*2,n.r);ctx.save();ctx.globalAlpha=ic?0.2:0.4;ctx.fillStyle=c;ctx.fill();ctx.globalAlpha=1;ctx.clip();if(ic){const w=n.r*2.15,h=w*56/72;ctx.drawImage(ic,n.x-w/2,n.y-h/2,w,h);}ctx.restore();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(n.x,n.y,n.r,0,7);ctx.stroke();}
 // 이름은 아래, 위, 오른쪽, 왼쪽 가운데 비어 있는 자리에 적습니다
 ctx.font='10.5px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';const put=[],hit=(r,q)=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1];
 for(const id of ['dS','dL'].concat(labS)){const n=pos[id];if(!n)continue;const sp=S.species[id],nm=!sp?'죽은 유기물':sp.custom||sp.name.replace(/^(\S)\S*\s+/,'$1. '),t=nm.length>15?nm.slice(0,14)+'…':nm,w=ctx.measureText(t).width/2+3,kr=n.r+(keyS.has(id)?3:0);let best=null,bs=1e9;
  for(const [x,y] of [[n.x,n.y+kr+11],[n.x,n.y-kr-5],[n.x+kr+w+1,n.y+3.5],[n.x-kr-w-1,n.y+3.5],[n.x+w*0.7,n.y+kr+11],[n.x-w*0.7,n.y+kr+11]]){const cx=clamp(x,w+1,W-w-1),r=[cx-w,y-9,cx+w,y+3];let q=(r[1]<16||r[3]>H)?9:0;for(const p of put)if(hit(r,p))q+=6;for(const m of webNodes)if(m!==n&&hit(r,[m.x-m.r,m.y-m.r,m.x+m.r,m.y+m.r]))q+=3;if(q<bs){bs=q;best=[cx,y,r];}if(!q)break;}
  if(bs>=(sp&&!keyS.has(id)?3:6))continue;put.push(best[2]);ctx.lineWidth=3;ctx.strokeStyle='rgba(2,5,10,.85)';ctx.strokeText(t,best[0],best[1]);ctx.fillStyle='#e6eef3';ctx.fillText(t,best[0],best[1]);}
 if(!ls.length){ctx.fillStyle='#8fa2b0';ctx.font='12.5px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText('아직 포식 관계가 없습니다 — 모두 스스로 양분을 만들거나 분해해 먹습니다',W/2,H-6);}
}
D.onIcons=()=>{if(tab==='eco'&&S&&S.eco)drawWeb(S.eco);else if(tab==='tree'&&treeMode==='sum'&&S&&$('cvTree'))drawSum($('cvTree'));};
function line(cv,series,o){if(!cv)return;const {ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);const pl=58,pr=series.some(s=>s.right)?40:8,pt=6,pb=18;
 const xs=series[0].d;const x0=o.x0!=null?o.x0:xs[0][0],x1=o.x1!=null?o.x1:(xs[xs.length-1][0]||1);const X=x=>pl+(x-x0)/Math.max(1,x1-x0)*(W-pl-pr);
 const rng=arr=>{let lo=Infinity,hi=-Infinity;for(const v of arr){if(v<lo)lo=v;if(v>hi)hi=v;}if(lo===hi){lo-=1;hi+=1;}return [lo,hi];};
 const L=series.filter(s=>!s.right),R=series.filter(s=>s.right);const tf=o.log?v=>Math.log10(Math.max(v,1e-12)):v=>v;
 const vals=[];for(const s of (o.full?o.full.filter(s=>!s.right):L)){for(const p of s.d)vals.push(tf(p[1]));if(s.band)for(const b of s.band){vals.push(tf(b[0]));vals.push(tf(b[1]));}}
 let [lo,hi]=rng(vals);if(!o.log){const pad=(hi-lo)*0.08;const nn=lo>=0;lo-=pad;hi+=pad;if(nn&&lo<0)lo=0;}
 const Y=v=>pt+(1-(tf(v)-lo)/(hi-lo))*(H-pt-pb);
 ctx.strokeStyle='rgba(255,255,255,.08)';ctx.fillStyle='#8fa2b0';ctx.font='10.5px IBM Plex Mono, monospace';ctx.textAlign='right';
 for(let k=0;k<=3;k++){const tv=lo+(hi-lo)*k/3;const v=o.log?Math.pow(10,tv):tv;const y=pt+(1-k/3)*(H-pt-pb);ctx.beginPath();ctx.moveTo(pl,y);ctx.lineTo(W-pr,y);ctx.stroke();ctx.fillText(String(o.fmt(v)).slice(0,10),pl-4,y+3);}
 ctx.textAlign='left';ctx.fillText(E.fmtYears(x0),pl,H-4);ctx.textAlign='right';ctx.fillText(E.fmtYears(x1),W-pr,H-4);
 for(const s of L){if(s.band){ctx.fillStyle=s.c+'33';ctx.beginPath();s.d.forEach((p,j)=>{const x=X(p[0]),y=Y(s.band[j][1]);j?ctx.lineTo(x,y):ctx.moveTo(x,y);});for(let j=s.d.length-1;j>=0;j--)ctx.lineTo(X(s.d[j][0]),Y(s.band[j][0]));ctx.fill();}
  ctx.strokeStyle=s.c;ctx.lineWidth=1.6;ctx.beginPath();s.d.forEach((p,j)=>{const x=X(p[0]),y=Y(p[1]);j?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
 if(R.length){let [l2,h2]=rng((o.full?o.full.filter(s=>s.right):R).flatMap(s=>s.d.map(p=>p[1])));l2=Math.min(0,l2);const Y2=v=>pt+(1-(v-l2)/(h2-l2))*(H-pt-pb);ctx.textAlign='left';ctx.fillStyle='#ff86c8';for(let k=0;k<=3;k++){const v=l2+(h2-l2)*k/3;ctx.fillText(Math.round(v),W-pr+4,pt+(1-k/3)*(H-pt-pb)+3);}
  for(const s of R){ctx.strokeStyle=s.c;ctx.lineWidth=1.6;ctx.beginPath();s.d.forEach((p,j)=>{const x=X(p[0]),y=Y2(p[1]);j?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}}
}
function stack(cv,h,keys,xr){if(!cv)return;const {ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);const pl=58,pr=8,pt=6,pb=18;const x0=xr?xr[0]:h[0].y,x1=xr?xr[1]:h[h.length-1].y;const X=x=>pl+(x-x0)/Math.max(1,x1-x0)*(W-pl-pr);const Y=v=>pt+(1-v)*(H-pt-pb);
 const base=h.map(()=>0);
 for(const [k,c] of keys){ctx.fillStyle=c;ctx.globalAlpha=0.8;ctx.beginPath();h.forEach((r,j)=>{const x=X(r.y),y=Y(base[j]+r[k]);j?ctx.lineTo(x,y):ctx.moveTo(x,y);});for(let j=h.length-1;j>=0;j--)ctx.lineTo(X(h[j].y),Y(base[j]));ctx.fill();h.forEach((r,j)=>base[j]+=r[k]);}
 ctx.globalAlpha=1;ctx.fillStyle='#8fa2b0';ctx.font='10.5px IBM Plex Mono, monospace';ctx.textAlign='right';ctx.fillText('100%',pl-4,pt+8);ctx.fillText('0%',pl-4,H-pb);ctx.textAlign='left';ctx.fillText(E.fmtYears(x0),pl,H-4);ctx.textAlign='right';ctx.fillText(E.fmtYears(x1),W-pr,H-4);}
function paneEvents(P){const ev=S.events.slice().reverse();P.innerHTML=`<h4>사건 기록 ${ev.length}건</h4><ul class="ev">${ev.map(e=>`<li class="${e.kind}"><span class="tm">${esc(E.fmtYears(e.y))}</span><span>${esc(e.text)}</span></li>`).join('')}</ul>`;}
function panePlanet(P,force){
 if(force||!$('cvOrb'))P.innerHTML=`<div class="fig" style="aspect-ratio:2/1;margin-bottom:10px"><canvas id="cvOrb"></canvas></div><dl class="kv" id="pkv"></dl><div id="seaP"></div><h4>지금 지표 자외선과 방사선</h4><p class="note" id="radN"></p><h4>진행 중인 사건 효과</h4><p class="note" id="fxN"></p>`;
 const cv=$('cvOrb');const {ctx,W,H}=fit(cv);ctx.fillStyle='#02050a';ctx.fillRect(0,0,W,H);stars(ctx,W,H,9);
 const st=S.star,L=st.L,[hi,ho]=E.hz(st),a=S.p.a;
 const maxA=Math.max(a*1.4,ho*1.15,0.02);const cx=W*0.5,cy=H*0.5;const sc=Math.min(W*0.46,H*0.9)/maxA;
 ctx.fillStyle='rgba(79,227,176,.16)';ctx.beginPath();ctx.ellipse(cx,cy,ho*sc,ho*sc*0.42,0,0,Math.PI*2);ctx.moveTo(cx+hi*sc,cy);ctx.ellipse(cx,cy,hi*sc,hi*sc*0.42,0,0,Math.PI*2);ctx.fill('evenodd');
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(cx,cy,a*sc,a*sc*0.42,0,0,Math.PI*2);ctx.stroke();
 D.starGlow(ctx,cx,cy,Math.max(4,Math.min(H*0.3,st.R*0.00465*sc)),st.T);
 const ang=S.years/1e6*0.7;ctx.fillStyle='#9fd3ff';ctx.beginPath();ctx.arc(cx+Math.cos(ang)*a*sc,cy+Math.sin(ang)*a*sc*0.42,4,0,7);ctx.fill();
 ctx.fillStyle='#8fa2b0';ctx.font='11px IBM Plex Sans KR, sans-serif';ctx.fillText('초록 띠: 생명 가능 지대',8,H-8);
 const c=S.clim;const kv=[['항성 단계',st.phase],['항성 나이',fmtGyr(S.starAge)+' / 수명 '+fmtGyr(S.starB.tau)],['광도',fx(L,L<0.1?4:3)+' L☉'],['표면 온도',Math.round(st.T).toLocaleString()+' K'],['받는 빛(지구=1)',fx(S.S,3)],['표면 평균 기온',fx(c.Ts-273.15,1)+'°C'],['얼음 면적',Math.round(c.ice*100)+'%'],['반사율',fx(c.A,2)],['바다',S.evap?'증발함':Math.round(S.oceanFrac*100)+'%'],['기압',fx(S.P,3)+' bar'],['질소',fmtP(S.atm.N2)],['산소',fmtP(S.atm.O2)],['이산화탄소',fmtP(S.atm.CO2)],['메탄',fmtP(S.atm.CH4)],['수증기(평균)',fmtP(S.atm.H2O+(S.evap?0:2.45e-3*S.pb.g*Math.sqrt(Math.min(1,S.oceanFrac/0.5))*Math.exp(5420*(1/288-1/c.Ts))))],['자기장 차폐',Math.round(S.rad.mshield*100)+'%']];
 $('pkv').innerHTML=kv.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
 $('radN').textContent=`지표 자외선 ${fx(S.rad.uv,2)} (원시 지구 ≈ 0.5, 현재 지구 ≈ 0.002). 산소가 오존층을 만들면 크게 줄어 육상 진출이 쉬워집니다. 입자 방사선 ${fx(S.rad.part,3)}.`;
 const F=S.fx,fl=Object.keys(E.FXN).filter(k=>F[k]>0.01).map(k=>`${E.FXN[k][0]} ${Math.round(F[k]*100)}% (약 ${E.fmtYears(E.fxLeft(k,F[k]))} 남음)`);
 $('fxN').textContent=fl.length?fl.join(' · '):'없음';
 if(window.EVO_SEA)EVO_SEA.pane($('seaP'),S,force);
}
const LIVE=[{k:'volc',n:'화산·지각 활동',min:0,max:3,f:v=>fx(v,2)+'×',d:'CO₂ 방출과 열수구 에너지'},{k:'mag',n:'자기장',min:0,max:5,f:v=>fx(v,2)+'×',d:'방사선 차폐, 대기 보존'},{k:'cloud',n:'구름양',min:0,max:1,f:v=>Math.round(v*100)+'%',d:'반사율과 지표의 빛'}];
function paneCiv(P){
 const c=CU.cur(S),R=E.CIV_REQ;
 if(!c){const cand=E.civCandidate(S);const bar=(v,need,lbl,fmt)=>{const k=Math.min(1,v/need);return `<div class="creq"><span>${lbl}</span><div class="bar"><b style="width:${k*100}%;background:${k>=1?'var(--acc)':'var(--star)'}"></b></div><em>${fmt}</em></div>`;};
  const hist=CU.hist(S);
  P.innerHTML=S.civWin?`<div class="ccard"><div class="dectag">${esc(E.fmtYears(S.civWin.y))}</div><h3 style="margin:2px 0 4px;font-size:20px">${esc(S.civWin.name||'문명')}이(가) 별들로 떠났습니다</h3><p class="note" style="margin:0">이 행성에서 태어난 문명이 항성 간 문명이 되었습니다. 남은 생물들의 진화는 계속됩니다.</p></div>${hist}`:`${CU.guide(S)}<h4>아직 문명이 없습니다</h4><p class="note">지능(신경 복잡도)과 사회성을 모두 높이 갖춘 다세포 진핵 동물이 나타나면 문명이 세워집니다. 지구에서는 생명 탄생 후 약 38억 년이 걸렸습니다.</p>
  ${cand?`<div class="ccard"><div class="dectag">가장 가까운 후보</div><button class="lk" data-sp="${cand.sp.id}">${esc(E.spName(cand.sp))}</button> <span class="mut">${esc(cand.sp.desc)}</span>
  ${bar(cand.V.neural,R.neural,'신경 복잡도',Math.round(cand.V.neural*100)+'% / '+R.neural*100+'%')}${bar(cand.V.social,R.social,'사회성',Math.round(cand.V.social*100)+'% / '+R.social*100+'%')}
  ${bar(Math.log10(cand.V.size/1e-6),Math.log10(R.size/1e-6),'몸 크기',fmtGene(GI.size,cand.V.size)+' / 1 cm')}${bar(cand.sp.n,R.n,'개체군 수',cand.sp.n+' / '+R.n)}
  ${bar(cand.V.cell_i&&cand.V.multicell>0.5?1:0,1,'다세포 진핵',cand.V.cell_i&&cand.V.multicell>0.5?'충족':'미충족')}</div>
  <p class="note">조작 탭의 인공 선택으로 신경 복잡도·사회성을 끌어올릴 수도 있습니다.</p>`:''}
  <h4>문명이 생긴 뒤에는</h4><p class="note">시간 흐름이 자동으로 1단계 = 500년으로 늦춰지고, 수렵·채집 → 농업 → 고대 → 산업 → 정보 → 우주 → 항성 간 문명으로 나아갑니다. 단계마다 선택이 주어지고, 전쟁·기후 변화·핵전쟁으로 무너질 수도 있습니다. 물속 문명은 불을 쓸 수 없어 농업 단계에서 멈추지만 그동안 '육상 진화 시도'로 몸이 뭍에 맞게 바뀌어 갑니다. 농업 단계의 문명은 무너져도 수렵·채집으로 후퇴하지 않고 버틸 수 있습니다. 대기 산소가 0.1 bar보다 적으면 불이 잘 붙지 않아 금속 시대로 갈 수 없습니다. 문명이 넓게 퍼지면 바다나 먼 거리를 사이에 두고 여러 문명으로 갈라지고(최대 8개), 관계도에 따라 교전·단절·적대·중립·우호·동맹을 오갑니다. 약한 문명은 피보호국이나 괴뢰국이 되었다가 합병되거나 독립하기도 합니다.</p>
  ${hist}`;
  P.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));return;}
 const sp=S.species[c.sp],now=c.spNow!=null?S.species[c.spNow]:null;const rk=c.risk||{war:0,clim:0,nuke:0};const pk=x=>Math.min(99,Math.round((1-Math.exp(-x))*100));
 P.innerHTML=`${CU.list(S)}<div class="ccard"><div class="dectag">${esc(E.fmtYears(c.born))}에 탄생 · ${Math.round(S.years-c.born).toLocaleString()}년째</div><h3 style="margin:2px 0 4px;font-size:20px"><i style="display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;background:${CU.rgb(c)}"></i>${esc(c.name)}</h3>${CU.parentOf(S,c)}<div>세운 종: <button class="lk" data-sp="${c.sp}">${esc(E.spName(sp))}${sp.died>=0?' †':''}</button>${c.aquatic?' <span class="mut">(수중 문명)</span>':''}${c.landTry?LT_BADGE:''}</div>${now&&now!==sp?`<div>지금 이끄는 종: <button class="lk" data-sp="${now.id}">${esc(E.spName(now))}</button> <span class="mut">(세운 종의 후손)</span></div>${sp.died>=0?'<p class="note" style="margin:4px 0 0">세운 종이 멸종으로 나오는 것은 문명이 사라져서가 아니라, 구성원이 세대를 거치며 진화해 새 종으로 갈라졌기 때문입니다(유사 멸종). 계통은 끊기지 않고 후손 종이 문명을 이어 갑니다.</p>':''}`:''}</div>
 ${c.landTry?`<div class="verdict ok" style="margin-top:8px"><b>🏝️ 육상 진화 시도</b>육상 적응 <b style="display:inline;font-size:inherit">${Math.round((c.hab||0)*100)}%</b> / 50% · 육지에 사는 문명 개체군 <b style="display:inline;font-size:inherit">${Math.round((c.landFrac||0)*100)}%</b> / 50%<br><span class="mut">문명 종의 육상 적응·건조 내성·방사선 내성이 저절로 높아지고, 바닷물 염도 선호가 낮아지며, 체내수정과 내골격이 생깁니다. 구성원은 물가의 밭을 따라 조금씩 뭍으로 옮겨 가고, 정착하기 전에는 다음 단계로 넘어가지 않습니다. 두 값이 모두 50%를 넘으면 육지에 정착한 것으로 보고 이 표시는 사라집니다.</span></div>`:''}
 <div class="cst">${E.CIV_ST.map((st,i)=>`<div class="${i<c.stage?'done':i===c.stage?'on':''}"><b>${esc(st.n)}</b><small>${esc(st.d)}</small></div>`).join('')}</div>
 ${c.block?`<div class="verdict warn"><b>정체</b>${esc(c.block)}</div>`:''}
 <dl class="kv" style="margin-top:10px"><dt>문명 개체군</dt><dd>${c.pop||0}개 (최대 ${c.peak||0})</dd><dt>온실가스 배출</dt><dd>${c.co2rate?(c.co2rate*1e6/S.P).toFixed(1)+' ppm/100년':'없음'}${c.emit!==1?' · 배출 '+c.emit+'배':''}</dd><dt>문명 탄생 뒤 기온 변화</dt><dd>${(S.clim.Ts-c.T0>=0?'+':'')+fx(S.clim.Ts-c.T0,1)}°C</dd><dt>행성 방어</dt><dd>${c.defense?'자연 소행성의 '+Math.round(c.defense*100)+'%를 막음':'없음'}</dd><dt>핵무기</dt><dd>${c.nukes?'보유':'없음'}</dd><dt>붕괴 횟수</dt><dd>${c.collapses}${c.held?` · 후퇴 없이 버팀 ${c.held}번`:''}</dd></dl>
 ${CU.diplo(S,c)}
 <h4>1000년 안에 무너질 위험</h4><div class="risk"><span>${S.civs&&S.civs.length>1?'내전':'전쟁'} <b>${pk(rk.war)}%</b></span><span>기후·기근 <b>${pk(rk.clim)}%</b></span><span>핵전쟁 <b>${pk(rk.nuke)}%</b></span></div>
 <p class="note">공격성이 높은 종일수록 전쟁이 잦고, 기온이 문명 탄생 때보다 2°C 넘게 오르면 기후 위험이 커집니다.</p>
 <h4>연대기</h4><ul class="ev">${c.log.slice().reverse().map(e=>`<li class="civ"><span class="tm">+${Math.round(e.y-c.born).toLocaleString()}년</span><span>${esc(e.txt)}</span></li>`).join('')}</ul>${CU.hist(S)}`;
 CU.bind(P,S,()=>{renderPanel(true);renderHUD();updCosts();});
 P.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));
}
/* 숲속의 담 이스터에그: 5.5초 동안 검은 화면에 명대사가 주마등처럼 흐릿하게 스쳐 갑니다 */
const DAM_LINES=["빛을 비추러 갈게. 너는 가족들과 함께 포근한 집에서 빵을 구우며 살아.", "너의 모든 앞날에 평온함만이 가득하기를", "명랑한 숲의 신. 세상을 떠안게 된 가여운 나의 구원자.", "언제나 어린아이일 줄 알았던 이들은 나를 두고 어른이 되어간다. 살기 위해 어른인 척 하는 어린아이가 아닌 진짜 어른이.", "우리도 실은 어린 나이였고 어떻게 흐르는지 모르는 시간은 우리를 어른으로 이끌지 못했다.", "이름을 지어주면... 잊을 수 없을 테니까...", "새벽엔, 별이 참 예쁘더라", "고마워, 미쉬", "숲과 미쉬와 너는 나에겐 새로운 세상이었어. 부디 너에게도 우리와의 추억이 그럴 수 있기를. 새로운 세상에서 작은 행복으로 남을 수 있기를.", "나는 지금 숲에서 살고 있다.", "좋아한다는 말은 뭐랄까... 너무 가볍잖아.", "키도 많이 컸고, 그때보다 많이 자랐어. 레나랑 플로는 맨날 날 연약한 어린애로만 아는데, 이제 마냥 그런 애 아니야! 튼튼해..", "이번엔 왠지... 깊은 잠을 잘것 같다", "코나, 그래서 난 지금 너랑 같이 있는 게 다행이란 생각이 들어. 태어나서 처음으로 살아있는 이유를 알 것만 같아.", "미안해..", "난 죽지 않아."];
function damFx(){const old=document.getElementById('damfx');if(old)old.remove();const was=running;running=false;updPlay();
 const rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!document.getElementById('damfxcss')){const st=document.createElement('style');st.id='damfxcss';st.textContent='@keyframes damSpin{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(75deg)}}@keyframes damFlick{0%,100%{opacity:1}7%{opacity:.86}9%{opacity:1}31%{opacity:.93}48%{opacity:1}63%{opacity:.88}66%{opacity:1}82%{opacity:.94}}@keyframes damFlash{0%{opacity:.55}100%{opacity:0}}@keyframes damBloom{0%{opacity:0}35%{opacity:.22}100%{opacity:0}}';document.head.appendChild(st);}
 const o=document.createElement('div');o.id='damfx';o.setAttribute('role','presentation');
 o.style.cssText='position:fixed;inset:0;z-index:9999;background:#000;overflow:hidden;opacity:0;transition:opacity .4s ease;pointer-events:auto;cursor:default';
 // 주마등(5.5초): 회전하는 등불 빛살 + 반딧불 + 깜빡이는 옛 필름 같은 화면 위로, 대사가 0.15~3.9초 사이에 차례로 떠올라 약 1.4초씩 머물다 사라집니다.
 // 동시에 보이는 대사끼리 겹치지 않도록 8개의 띠에 번갈아 놓습니다
 const n=DAM_LINES.length,t0=150,slot=3750/Math.max(1,n-1);let h='';
 h+='<div style="position:absolute;left:50%;top:50%;width:170vmax;height:170vmax;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,226,160,0) 0deg,rgba(255,226,160,.07) 7deg,rgba(255,226,160,0) 14deg,rgba(0,0,0,0) 30deg);filter:blur(10px);-webkit-mask:radial-gradient(circle,transparent 0,#000 9%,rgba(0,0,0,.55) 30%,transparent 62%);mask:radial-gradient(circle,transparent 0,#000 9%,rgba(0,0,0,.55) 30%,transparent 62%);transform:translate(-50%,-50%);'+(rm?'':'animation:damSpin 5.5s linear forwards')+'"></div>';
 h+='<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(255,214,150,.10),transparent 45%)"></div><canvas id="damCv" style="position:absolute;inset:0;width:100%;height:100%"></canvas>';
 h+='<div id="damL" style="position:absolute;inset:0;'+(rm?'':'animation:damFlick 1.3s steps(1) infinite')+'">';
 DAM_LINES.forEach((t,i)=>{const top=5+((i*3)%8)*10.8,dir=i%2?-1:1,sx=rm?0:dir*6;h+='<div class="dl" style="position:absolute;left:6vw;right:6vw;top:'+top+'%;text-align:center;font:600 clamp(13px,1.9vw,21px)/1.3 var(--sans);color:#eef6e8;letter-spacing:.01em;filter:blur(4px);text-shadow:0 0 14px rgba(255,226,160,.35);opacity:0;transform:translateX('+sx+'vw) scale(1.07);transition:opacity .45s ease,filter .5s ease,transform '+(rm?0:2.2)+'s cubic-bezier(.2,.6,.4,1);text-wrap:balance;word-break:keep-all" data-d="'+Math.round(t0+i*slot)+'" data-x="'+(-sx)+'">'+esc(t)+'</div>';});
 h+='</div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.85) 100%);pointer-events:none"></div>';
 h+='<div style="position:absolute;inset:0;background:#fff;opacity:0;'+(rm?'':'animation:damFlash .6s ease-out .05s')+'"></div><div id="damB" style="position:absolute;inset:0;background:radial-gradient(circle at 50% 88%,rgba(210,255,215,.9),transparent 60%);opacity:0"></div>';
 h+='<div style="position:absolute;left:0;right:0;bottom:5%;text-align:center;font:600 clamp(15px,2.2vw,20px) var(--sans);color:rgba(200,245,205,0);text-shadow:0 0 18px rgba(200,255,210,0);transition:color .8s ease,text-shadow .8s ease" id="damT">{ 숲의 신 탄생 }</div>';
 o.innerHTML=h;document.body.appendChild(o);requestAnimationFrame(()=>{o.style.opacity='1';});
 if(window.SND&&SND.dam)try{SND.dam(n);}catch(e){}
 // 반딧불·꽃가루: 아래에서 위로 천천히 떠오르며 깜빡입니다
 const cv=o.querySelector('#damCv'),cx=cv.getContext('2d'),dp=Math.min(2,window.devicePixelRatio||1);cv.width=innerWidth*dp;cv.height=innerHeight*dp;
 const P=Array.from({length:rm?0:70},()=>({x:Math.random(),y:Math.random()*1.1,r:(0.6+Math.random()*1.8)*dp,v:0.02+Math.random()*0.06,w:Math.random()*6.28,f:1+Math.random()*3,g:Math.random()<0.7}));
 const tS=performance.now();let raf=0;const fr=now=>{const t=(now-tS)/1000,W=cv.width,H=cv.height;cx.clearRect(0,0,W,H);
  for(const p of P){const y=((p.y-p.v*t)%1.1+1.1)%1.1,x=p.x+Math.sin(t*0.8+p.w)*0.012,a=0.25+0.55*Math.max(0,Math.sin(t*p.f+p.w));const X=x*W,Y=y*H,R=p.r*4;
   const gr=cx.createRadialGradient(X,Y,0,X,Y,R);gr.addColorStop(0,p.g?'rgba(214,255,170,'+a+')':'rgba(255,224,160,'+a+')');gr.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=gr;cx.beginPath();cx.arc(X,Y,R,0,7);cx.fill();}
  if(document.body.contains(o))raf=requestAnimationFrame(fr);};if(P.length)raf=requestAnimationFrame(fr);
 o.querySelectorAll('.dl').forEach(el=>{setTimeout(()=>{el.style.opacity='.55';el.style.filter='blur(.6px)';el.style.transform='translateX('+el.dataset.x+'vw) scale(1)';setTimeout(()=>{el.style.opacity='0';el.style.filter='blur(5px)';},1400);},+el.dataset.d);});
 setTimeout(()=>{const t=document.getElementById('damT');if(t){t.style.color='rgba(200,245,205,.75)';t.style.textShadow='0 0 18px rgba(200,255,210,.6)';}const b=document.getElementById('damB');if(b&&!rm)b.style.animation='damBloom 1.8s ease-out forwards';},3700);
 setTimeout(()=>{o.style.opacity='0';setTimeout(()=>{cancelAnimationFrame(raf);o.remove();running=was;updPlay();renderPanel(true);},400);},5100);}
function damGoal(P){if(!S||!S.ms.damgod)return;const d=S.dam,sp=d&&S.species[d.sp],alive=E.damAlive(S);
 P.insertAdjacentHTML('beforeend','<h4>비밀 마일스톤</h4><div class="achs"><div class="ach done" style="border-color:#7ddc6a;background:rgba(20,40,24,.6)"><b>{ 숲의 신 탄생 }</b><small>뭍의 식물 종에게 숲의 이름을 붙였습니다</small><small>'+(alive?esc("@@ — 살아 있는 동안 사막화·해양 황화·생태계 붕괴를 막습니다".replace('@@',E.spName(sp))):esc("숲의 신은 사라졌습니다. 다시 깨우려면 뭍의 식물 종에게 그 이름을 붙이세요"))+'</small><span>'+E.fmtYears(S.ms.damgod.y)+'</span></div></div>');}
function damHelp(out){if(!S||!E.damAlive(S))return;const rk=E.tipRisk(S),TN={"soil":"사막화","eux":"해양 황화","col":"생태계 붕괴"};
 for(const k of ['eux','col','soil'])if(rk[k].held){for(let i=out.length-1;i>=0;i--)if(out[i].id==='t_risk_'+k)out.splice(i,1);out.push({id:'t_dam_'+k,lv:'warn',t:"@@: 숲의 신 담이 막는 중".replace('@@',TN[k]),x:"원래라면 이미 티핑포인트를 넘었을 수치입니다. 담이 멸종하거나 이름이 바뀌면 곧바로 넘어갈 수 있으니 원인을 줄여 두세요.",b:[["피드백 탭",()=>hlpTab('fb')],["개입 탭",()=>hlpTab('act')]]});}}
function paneGoals(P){paneGoals0(P);damGoal(P);}
function paneGoals0(P){
 const c=CH(S.cfg.ch);const sc=S.score;const nxt=E.RANKS.find(r=>r[0]>sc);const done=E.ACH.filter(a=>S.ach[a.k]).length;
 P.innerHTML=`<h4 style="margin-top:0">진화 로드맵</h4>${roadHTML()}${c?`<div class="chcard ${S.chRes?S.chRes.res:''}"><div class="dectag">도전 과제 ${'★'.repeat(c.lv)}</div><b>${esc(c.n)}</b><div>${esc(c.g)}</div><div class="mut">${S.chRes?(S.chRes.res==='win'?'성공 — '+E.fmtYears(S.chRes.y):'실패 — '+E.fmtYears(S.chRes.y)):'남은 시간 '+E.fmtYears(Math.max(0,c.limit-S.years))}</div></div>`:''}
 <div class="score"><div><small>점수</small><b>${sc.toLocaleString()}</b></div><div><small>칭호</small><b>${esc(E.rankOf(sc))}</b></div><div><small>업적</small><b>${done} / ${E.ACH.length}</b></div></div>
 ${nxt?`<div class="bar" style="margin:8px 0 2px"><b style="width:${Math.min(100,sc/nxt[0]*100)}%;background:var(--acc)"></b></div><p class="note">다음 칭호 "${esc(nxt[1])}"까지 ${nxt[0]-sc}점</p>`:''}
 ${S.cfg.power?`<p class="note">신의 힘 ${Math.floor(S.power)} / ${E.POWER_MAX} — 1억 년마다 10씩 차오르고, 업적을 달성하면 점수의 절반만큼 더 생깁니다. 사건 일으키기, 유전자 조작, 선택지 개입에 씁니다.</p>`:'<p class="note">신의 힘 제한이 꺼져 있어 자유롭게 개입할 수 있습니다.</p>'}
 <h4>업적</h4><div class="achs">${E.ACH.map(a=>{const d=S.ach[a.k];return `<div class="ach${d?' done':''}"><b>${esc(a.n)}</b><small>${esc(a.d)}</small><span>${d?E.fmtYears(d.y):'+'+a.pts+'점'}</span></div>`;}).join('')}</div>`;
}
function updCosts(){const P=$('pane');if(!P||!S)return;P.querySelectorAll('[data-a]').forEach(b=>{const ev=E.EV[b.dataset.a],nd=ev&&ev.need?ev.need(S):null;b.disabled=!E.canSpend(S,E.EVCOST[b.dataset.a]||0)||!!nd;const em=b.querySelector('.need');if(em&&em.textContent!==(nd||''))em.textContent=nd||'';});const bi=$('bInter');if(bi)bi.disabled=!E.canSpend(S,E.COST.interCall);}
const costTag=c=>S&&S.cfg.power&&c?`<span class="cost">힘 ${c}</span>`:'';
function paneAct(P){
 const hide=new Set(E.EV_HIDE||[]),all=Object.keys(E.EV).filter(k=>!hide.has(k)),keys=all.filter(k=>!E.EV[k].civ),ck=all.filter(k=>E.EV[k].civ);
 const actB=k=>`<button class="act ${E.EV[k].kind}" data-a="${k}"><b>${esc(E.EV[k].n)}${costTag(E.EVCOST[k])}</b><small>${esc(E.EV[k].d)}</small><em class="need" data-need="${k}"></em></button>`;
 P.innerHTML=`<h4>사건 일으키기</h4><div class="acts">${keys.map(actB).join('')}</div>
 <h4>문명 개입</h4><p class="note">문명이 생긴 뒤에만 쓸 수 있습니다. 초록은 문명을 돕고, 빨강은 시련을 줍니다.${S.civs.length>1?` 지금 대상: <b>${esc(S.civ.name)}</b> (문명 탭에서 다른 문명을 고를 수 있습니다)`:''}</p><div class="acts">${ck.map(actB).join('')}</div>
 <h4>선택 사건</h4><div class="acts"><button class="act choice" id="bInter"><b>선택 사건 일으키기${costTag(E.COST.interCall)}</b><small>지금 상황에 맞는 결정 상황을 하나 불러옵니다</small></button></div>
 <h4>행성 환경 실시간 조절</h4><div class="grp" style="padding:4px 12px">${LIVE.map(p=>paramRow(p,S.live,'live',false)).join('')}</div>
 <h4>진행 중인 인공 선택</h4><div id="selList"></div><p class="note">종을 누른 뒤 '조작' 탭에서 유전자를 직접 고치거나 인공 선택을 걸 수 있습니다. 개입 기록은 사건 탭에 파란색으로 남습니다.</p>`;
 P.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(S.over)return;{const ev=E.EV[b.dataset.a],nd=ev.need&&ev.need(S);if(nd){toast({kind:'bad',text:nd,y:S.years});return;}}if(!E.spend(S,E.EVCOST[b.dataset.a]||0)){noPower();return;}E.trigger(S,b.dataset.a,true);lastTexT=-1;afterSteps();renderHUD();updCosts();});
 $('bInter').onclick=()=>{if(S.over||S.pending)return;if(!E.spend(S,E.COST.interCall)){noPower();return;}const nb=S.noInteract;S.noInteract=false;E.interCheck(S,true);S.noInteract=nb;if(S.pending)showDecision();};
 bindParams(P,LIVE,S.live,()=>{E.updateClimate(S);lastTexT=-1;},'live');updSelList();updCosts();
}
function noPower(){toast({kind:'bad',text:'신의 힘이 부족합니다. 시간이 지나거나 업적을 달성하면 차오릅니다.',y:S.years});}
function updSelList(){const el=$('selList');if(!el)return;const on=S.sel.filter(x=>x.on);el.innerHTML=on.length?on.map(se=>`<div class="selrow"><span><b>${esc(E.spName(S.species[se.root]))}</b> 계통 · ${esc(G[se.gi].n)} ${se.dir>0?'↑':'↓'} · 세기 ${fx(se.str,1)} · 계통 평균 ${esc(fmtGene(se.gi,E.toReal(se.gi,se.mean||0)))}</span><button class="btn sm" data-stop="${se.id}">중지</button></div>`).join(''):'<p class="note">없음</p>';
 el.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{E.stopSelection(S,+b.dataset.stop);updSelList();});}
function paneAbout(P){P.innerHTML=`<div class="about">
<button class="btn" id="bTour3" style="margin-bottom:12px">튜토리얼 다시 보기</button>
<h4>무엇을 계산하나요</h4>
<p><b>항성</b> — 질량에서 광도(대략 L ∝ M⁴), 반지름, 표면 온도, 수명(≈ 100억 년 × M/L)을 구합니다. 나이를 먹으면 서서히 밝아지고, 수명이 다하면 적색거성으로 부풀었다가 백색왜성이 됩니다.</p>
<p><b>기후</b> — 받는 빛과 반사율로 평형 온도를 구하고, CO₂·메탄·기압에 따른 온실효과를 더합니다. 얼음이 늘면 더 반사해 더 추워지는 되먹임(눈덩이 행성)과 바다가 끓는 폭주 온실이 들어 있습니다. 위도별 일사량은 자전축 기울기와 이심률로 계산하고, 조석 고정 행성은 낮·밤 반구로 나눕니다.</p>
<p><b>탄소·산소 순환</b> — 화산은 CO₂를 내놓고, 따뜻할수록 빨라지는 암석 풍화가 CO₂를 흡수해 기후를 조절합니다. 산소 발생형 광합성이 산소를 쌓고, 화산 기체·산소 호흡이 소모합니다. 산소가 쌓이면 오존층이 자외선을 막고 메탄을 파괴합니다.</p>
<p><b>생물</b> — 점 하나는 같은 유전형의 개체군입니다. 각 칸의 빛·화학에너지·유기물을 나눠 먹고, 온도·pH·염도·자외선·산소·중력이 맞지 않으면 스트레스를 받아 죽기 쉬워집니다. 에너지가 충분하면 돌연변이를 지닌 새 개체군을 퍼뜨립니다. 연속 형질은 조금씩, 버튼형 형질(세포 구조·호흡·골격·생식 방식 등)은 드물게 통째로 바뀝니다.</p>
<p><b>생식</b> — 이분법은 작은 생물에게 빠르고, 포자는 멀리 퍼지며 휴면을 돕고, 체외수정은 물이 있어야 하며, 체내수정은 새끼 생존율을 높입니다. 유성생식은 짝이 있어야 하지만 밀집했을 때 질병에 강하고 좋은 변이를 합칩니다.</p>
<p><b>광합성 색소</b> — 흑체 스펙트럼에서 색소의 흡수띠에 들어오는 광자 수를 계산합니다. 물은 붉은빛과 적외선을 빨리 흡수하므로 깊이 사는 광합성 생물은 파란빛·초록빛 쪽 색소가 유리합니다.</p>
<p><b>문명</b> — 신경 복잡도 85%, 사회성 75% 이상인 다세포 진핵 동물(개체군 5개 이상)이 나타나면 문명이 세워집니다. 뉴런의 수는 몸 크기를 따르므로 그만한 뇌를 가지려면 몸이 약 36 cm는 되어야 합니다. 시간이 1단계 = 500년으로 늦춰지고 수렵·채집부터 항성 간 문명까지 나아갑니다. 불을 쓰려면 육지와 0.1 bar 이상의 산소가 필요합니다. 산업 이후에는 CO₂를 내뿜어 기후를 바꾸고, 전쟁·기후 재앙·핵전쟁으로 무너질 수 있으며, 우주 시대에는 소행성을 막아 냅니다.</p>
<p><b>극한 환경 잠금해제</b> — 항성·행성·유전체 설정 칸 제목 옆의 체크로 켭니다. 켜면 정상 범위를 넘는 값을 슬라이더나 숫자 칸으로 직접 넣을 수 있습니다(예: 별 질량 0.075~150 M☉, 기압 최대 2,000 bar, 최적 온도 150~600 K). 범위만 넓어질 뿐 계산은 그대로라, 8 M☉보다 무거운 별은 초신성으로 터지고, 별 표면보다 안쪽 행성은 증발하며, 약 147°C를 넘으면 단백질이 버티지 못합니다. 돌연변이율이 너무 높으면 유전 정보가 무너지는 오류 문턱도 적용됩니다.</p>
<p><b>진화 도우미</b> — 설정 화면과 시뮬레이션 화면의 <b>도우미</b> 버튼으로 부르는 작은 조언 카드입니다. 설정 중에는 생존을 막는 원인과 고칠 칸으로 가는 버튼을, 관찰 중에는 다음 볼거리(빨리 가기 버튼), 티핑포인트 경고, 개체군 급감 원인 등을 알려 줍니다. 머리를 끌어 옮기고(빈 곳을 두 번 누르면 제자리), —로 접고, 조언마다 ×로 숨길 수 있습니다.</p>
<p><b>유전체 맞춤</b> — 시작 전 설정 화면에서 <b>도우미</b> 버튼이나 도우미 카드의 제목을 두 번 누르면 열립니다. 이 시뮬레이션에서 만들 수 있는 생물 종류(미생물·해초·풀·나무·해파리·물고기·곤충·늑대·영장류 등 38가지)가 버튼으로 나오고, 하나를 고르면 첫 생명의 유전체가 그 생물로 바뀝니다. 위쪽 스위치 ① <b>문명 지능</b>은 문명이 생길 수 있는 수준의 뇌·사회성·몸집으로 맞추고(미생물 제외), ② <b>환경까지 최적화</b>는 이 생물이 살기 좋게 별 종류·궤도·대기·바다를 자동으로 바꿉니다. 동물이나 분해자처럼 다른 생물을 먹고 사는 생물은 혼자서는 굶으므로, 시작하면 원시 생산자를 먼저 심고 생산자가 퍼지면 그 생물이 도착합니다(유전체를 손으로 바꾸면 이 동작은 꺼집니다). 도전 과제 중에는 스위치가 꺼지고 시작 상한이 적용됩니다.</p>
<p><b>이해를 돕는 도구</b> — 밑줄 친 낱말은 눌러서 뜻을 봅니다(위쪽 <b>용어 사전</b>에 전체 목록). 위쪽 지표 칸은 지구와 비교한 값과 최근 추세를 보여 주고, 누르면 왜 변했는지 알려 줍니다. <b>이 행성은 지금</b> 칸은 상태와 다음 단계를 쉬운 말로 요약하고, 목표 탭의 <b>진화 로드맵</b>은 다음 단계까지의 진행도와 필요한 조건을 보여 줍니다. 대산화·대멸종·티핑포인트 같은 중요한 순간에는 자동으로 멈추고 설명합니다(아래 막대의 체크로 끌 수 있음).</p>
<p><b>사건 효과의 지속</b> — 사건이 남기는 효과는 실제 규모에 맞춘 시간 동안 서서히 약해집니다. 소행성의 먼지 겨울은 약 15년, 오존층 파괴는 약 30년, 바다 산성화와 온난화는 약 20만 년, 빙하기는 약 200만 년, 영양분 풍부와 진화의 대폭발은 약 2천만 년입니다. 한 단계보다 짧은 재난은 그 단계에서 한꺼번에 충격을 줍니다. 화면 위쪽에 진행 중인 효과와 남은 시간이 표시됩니다.</p>
<p><b>시드 자동 찾기</b> — 같은 생물이라도 지형과 우연에 따라 처음에 살아남는지가 달라집니다. 시작 전에 처음 1억~1.5억 년을 미리 돌려 보고 첫 생명이 자리를 잡는 시드로 시작합니다(최대 8개까지 시험). 시뮬레이션은 결정적이어서 미리 돌린 결과가 실제 시작과 똑같이 재현됩니다.</p>
<p><b>선택 사건</b> — 가끔 시뮬레이션이 멈추고 소행성 접근, 한 종의 독주, 산소 급증, 혹독한 냉각, 운석 속 미생물, 지성의 갈림길 같은 상황이 나타납니다. 각 선택지 아래에 예상되는 결과가 적혀 있고, 고른 쪽이 실제로 대기·기후·유전자·개체군에 반영됩니다. 결정은 사건 탭에 보라색으로 남습니다.</p>
<p><b>종</b> — 유전체가 그 종의 기준 유전체에서 일정 거리 이상 벌어지면 새 종으로 기록하고 조상과 연결해 계통수를 만듭니다.</p>
<h4>한계</h4><p>실제 행성 과학과 진화 생물학의 핵심 원리를 단순화한 교육용 모형입니다. 수치는 대략적인 규모를 맞춘 것이며, 결과는 예측이 아니라 "이런 조건이면 이런 일이 일어날 수 있습니다"는 사고 실험으로 보아 주세요.</p></div>`;
 $('bTour3').onclick=()=>askTour(true);}

/* ---------- 시트 ---------- */
let sheetLock=false;
function openSheet(html,bind,lock){sheetLock=!!lock;$('sheet').innerHTML=(lock?'':`<button class="x" aria-label="닫기">×</button>`)+html;$('sheetbg').hidden=false;const x=$('sheet').querySelector('.x');if(x)x.onclick=closeSheet;if(bind)bind($('sheet'));$('sheet').scrollTop=0;try{glossify($('sheet'));}catch(e){}}
function closeSheet(){if(sheetLock)return;$('sheetbg').hidden=true;const p=$('gpop');if(p)p.hidden=true;}
$('sheetbg').addEventListener('click',e=>{if(e.target===$('sheetbg'))closeSheet();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheetbg').hidden)closeSheet();if(e.key===' '&&!$('sim').hidden&&$('sheetbg').hidden&&e.target===document.body){e.preventDefault();$('play').click();}});
let spTab='over',editG=null,editFor=-1;
function showSpecies(id,keepTab){
 const sp=S.species[id];if(!keepTab)spTab='over';const g=spMean(sp);const V=E.look(sp,g);const alive=sp.died<0;const ld=E.longDesc(V);
 if(editFor!==id){editG=new Float32Array(g);editFor=id;}
 const TB=[['over','개요'],['traits','형질'],['dna','유전체'],['edit','조작']];
 openSheet(`<div class="shh"><img ${spIcon(sp)} alt="" class="shicon"><div style="min-width:0;flex:1"><h2 id="spTitle">${esc(E.spName(sp))} <button class="ren" id="bRen" aria-label="이름 바꾸기">✎</button></h2><div class="ds">${esc(sp.desc)} · ${KINDN[sp.kind]}${landTryOf(id)?LT_BADGE:''}</div>${window.EVO_FAV?EVO_FAV.btn(id):''}</div></div>
 <div id="renBox" hidden class="renbox"><input class="inp" id="renIn" maxlength="40" value="${esc(E.spName(sp))}"><button class="btn sm pri" id="renOk">저장</button><button class="btn sm" id="renReset">원래 학명</button></div>
 <div class="tabs in" id="spTabs">${TB.map(([k,n])=>`<button class="tab${k===spTab?' on':''}" data-st="${k}">${n}</button>`).join('')}</div><div id="spBody"></div>`,
 sh=>{
  sh.querySelector('#renIn').addEventListener('input',()=>{const m=$('renMsg');if(m)m.remove();});sh.querySelector('#bRen').onclick=()=>{$('renBox').hidden=!$('renBox').hidden;$('renIn').focus();};
  sh.querySelector('#renOk').onclick=()=>{const r=E.rename(S,id,$('renIn').value);if(r==='blocked'){let m=$('renMsg');if(!m){m=document.createElement('p');m.id='renMsg';m.setAttribute('role','alert');m.style.cssText='margin:4px 0 0;font-size:13px;color:var(--warn)';$('renBox').insertAdjacentElement('afterend',m);}m.textContent="이 이름은 육상 식물에만 쓸 수 있습니다";$('renIn').focus();return;}showSpecies(id,true);renderPanel(true);if(r==='dam')damFx();};
  sh.querySelector('#renReset').onclick=()=>{E.rename(S,id,'');showSpecies(id,true);renderPanel(true);};
  sh.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{spTab=b.dataset.st;sh.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('on',x===b));body();});
  if(window.EVO_FAV)EVO_FAV.bindSheet(sh,id);
  body();
  function body(){const B=$('spBody');
   if(spTab==='over'){
    const kids=S.species.filter(s=>s.parent===id);const ak=kids.filter(s=>s.died<0);
    const lin=[];let x=sp;while(x&&lin.length<10){lin.push(x);x=x.parent>=0?S.species[x.parent]:null;}
    const rel=(o)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>{const s=S.species[+k];return `<button class="lk" data-sp="${k}">${esc(E.spName(s))}${s.died>=0?' †':''} <span class="mut">${v}</span></button>`;}).join('')||'<span class="mut">없음</span>';
    const mem=S.agents.filter(a=>a.sp===id);let oc=0,lmin=90,lmax=-90,tsum=0;for(const a of mem){if(S.cell.ocean[a.c])oc++;const la=S.cell.lat[a.c];if(la<lmin)lmin=la;if(la>lmax)lmax=la;tsum+=S.cell.T[a.c];}
    const ph=E.pheno(g,S);
    B.innerHTML=`<p class="sdesc">${esc(ld.text)}<br>${ld.odd?`<b style="color:var(--acc)">지구에는 없는 몸:</b> ${esc(ld.odd)}<br><span class="mut">사는 모습이 비슷한 생물:</span>`:'<span class="mut">지구에서 비슷한 생물:</span>'} ${esc(ld.analog)}</p>
    <details class="det"><summary>자세한 모습 보기</summary><canvas class="crea" id="cvSp"></canvas></details>
    <dl class="kv"><dt>상태</dt><dd>${alive?`생존 · 개체군 ${sp.n}개 (최대 ${sp.peak})`:`멸종 · ${E.fmtYears(sp.diedY)} (최대 ${sp.peak})`}</dd>${(()=>{const M=civsOf(id),F=S.civs.find(c=>c.sp===id);return M.length?`<dt>문명</dt><dd>${M.map(c=>`${esc(c.name)} 구성원 · 개체군 ${c.spCnt[id]}개${id===c.sp?' · 세운 종':''}${c.landTry?' · 육상 진화 시도 중':''}`).join('<br>')}</dd>`:F?`<dt>문명</dt><dd>${esc(F.name)}을(를) 세운 종 · 구성원이 새 종으로 갈라져 지금은 후손 종이 문명을 이어 갑니다</dd>`:'';})()}${alive&&S.eco&&S.eco.sp[id]?`<dt>생태적 역할</dt><dd>${E.ROLES[S.eco.sp[id].role][0]} · 영양 단계 ${fx(S.eco.sp[id].TL,1)}${S.eco.key.includes(id)?' · <b style="color:var(--acc)">핵심종</b>':''}</dd>`:''}${sp.di&&V.hetero>0.2?`<dt>먹은 것</dt><dd>${[['죽은 유기물',0],['식물·조류',1],['다른 생물',2]].map(([n,i])=>[n,Math.round(sp.di[i]*100)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>`<span style="white-space:nowrap">${x[0]} ${x[1]}%</span>`).join(' · ')}</dd>`:''}<dt>출현</dt><dd>${E.fmtYears(sp.bornY)}${alive?' · '+E.fmtYears(S.years-sp.bornY)+'째':''}</dd><dt>세대 길이</dt><dd>${fmtGen(ph.genY)}</dd><dt>최초 생명과의 유전 거리</dt><dd>${fx(E.gdist(g,firstG),3)}</dd><dt>갈라져 나온 종</dt><dd>${kids.length}종 (생존 ${ak.length})</dd>${mem.length?`<dt>서식지</dt><dd>바다 ${Math.round(oc/mem.length*100)}% · 육지 ${100-Math.round(oc/mem.length*100)}%</dd><dt>위도 범위</dt><dd>${fx(lmin,0)}° ~ ${fx(lmax,0)}°</dd><dt>사는 곳 평균 기온</dt><dd>${fx(tsum/mem.length-273.15,1)}°C</dd>`:''}</dl>
    ${alive?`<h5>분포</h5><div class="fig" style="aspect-ratio:2/1"><canvas id="cvDist"></canvas></div>`:''}
    <h5>개체군 추이</h5><div class="chart" style="height:120px"><canvas id="cvSpH"></canvas></div>
    <h5>먹는 종(사냥 횟수)</h5><div class="lin">${rel(sp.eats)}</div><h5>이 종을 먹는 종</h5><div class="lin">${rel(sp.eatenBy)}</div>
    <h5>조상 계보</h5><div class="lin">${lin.map((s,i)=>`${i?'<span class="mut">←</span>':''}<button class="lk" data-sp="${s.id}"${s.id===id?' style="border-color:var(--acc)"':''}>${esc(E.spName(s))}</button>`).join('')}${x?'<span class="mut">← …</span>':''}</div>
    ${ak.length?`<h5>살아있는 직계 후손</h5><div class="lin">${ak.slice(0,12).map(s=>`<button class="lk" data-sp="${s.id}">${esc(E.spName(s))} <span class="mut">${s.n}</span></button>`).join('')}</div>`:''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 2px">${alive?'<button class="btn sm" id="bHi">지도에서 강조</button>':''}</div>`;
    B.querySelector('details').addEventListener('toggle',e=>{if(e.target.open){const cv=$('cvSp');const {ctx,W,H}=fit(cv);D.creature(ctx,V,W,H,id*31+7,()=>{D.tag(ctx,H,'크기 '+fmtGene(GI.size,V.size));},{turn:1});}});
    if(alive)requestAnimationFrame(()=>{const cv=$('cvDist');if(!cv)return;const {ctx,W,H}=fit(cv);ctx.drawImage(mapShot(Math.round(W*2),Math.round(H*2),0.1)||flatTex(),0,0,W,H);ctx.fillStyle='rgba(2,5,10,.45)';ctx.fillRect(0,0,W,H);for(const [R,al] of [[5.5,0.28],[2.4,1]]){ctx.fillStyle=D.hsl(sp.hue,90,68);ctx.globalAlpha=al;for(const a of mem){ctx.beginPath();ctx.arc(((a.c%S.W)+0.2+a.jx*0.6)/S.W*W,(Math.floor(a.c/S.W)+0.2+a.jy*0.6)/S.H*H,R,0,7);ctx.fill();}}ctx.globalAlpha=1;});
    requestAnimationFrame(()=>{const cv=$('cvSpH');if(!cv)return;const d=[];for(let i=0;i<sp.h.length;i+=2)d.push([sp.h[i],sp.h[i+1]]);if(!alive&&d.length)d.push([sp.diedY,0]);if(d.length<2){d.unshift([sp.bornY,0]);if(d.length<2)d.push([S.years,sp.n]);}line(cv,[{d,c:D.hsl(sp.hue,80,62)}],{fmt:v=>Math.round(v)});});
    const hb=B.querySelector('#bHi');if(hb)hb.onclick=()=>{hiSp=id;closeSheet();buildSimUI();};
    B.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));
   }else if(spTab==='traits'){
    let rows='';for(const c of Object.keys(E.CATS)){rows+=`<tr class="cat"><td colspan="3">${E.CATS[c]}</td></tr>`;for(const ge of G.filter(q=>q.c===c)){const v=ge.share?shareOf(g,ge.i):g[ge.i],f=ge.share?shareOf(firstG,ge.i):firstG[ge.i];
     const bar=ge.type==='cont'?`<div class="bar"><b style="width:${Math.max(2,v*100)}%;background:${CATCx[c]};opacity:.75"></b><i style="left:calc(${f*100}% - 1px)" title="최초 생명"></i></div>`:`<span class="mut" style="font-size:12px">처음: ${esc(fmtGene(ge.i,E.toReal(ge.i,firstG[ge.i]),firstG))}</span>`;
     rows+=`<tr><td class="n">${esc(ge.n)}</td><td class="d">${bar}</td><td class="v">${esc(fmtGene(ge.i,E.toReal(ge.i,g[ge.i]),g))}</td></tr>`;}}
    B.innerHTML=`<p class="note">막대 = 이 종의 평균, 흰 눈금 = 최초 생명. 버튼형 형질은 개체군 다수가 가진 값입니다.</p><table class="tt">${rows}</table>`;
   }else if(spTab==='dna'){
    B.innerHTML=`<p class="note">이 종 개체군들의 평균 유전체입니다. 코드를 복사해 설정 화면에 붙여넣으면 이 생물로 새 행성을 시작할 수 있습니다.</p><div class="dnabox"><div class="dna">${dnaHTML(g)}</div></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="bCp">DNA 복사</button><button class="btn sm" id="bUse">이 유전체로 새 행성 시작</button></div>`;
    B.querySelector('#bCp').onclick=e=>copyText(E.toDNA(g),e.target);
    B.querySelector('#bUse').onclick=()=>{cfg.genome=new Float32Array(g);for(let i=0;i<NG;i++)cfg.genome[i]=Math.round(cfg.genome[i]*255)/255;E.normShare(cfg.genome);save();closeSheet();running=false;updPlay();$('sim').hidden=true;$('setup').hidden=false;goStep(2);};
   }else{
    if(!alive){B.innerHTML='<p class="note">멸종한 종은 조작할 수 없습니다.</p>';return;}
    const sels=S.sel.filter(se=>se.on&&se.root===id);
    B.innerHTML=`<div class="grp" style="margin-bottom:12px"><h3>인공 선택</h3><p>고른 형질이 계통 평균보다 높은(또는 낮은) 개체군에 에너지를 더 줍니다. 품종 개량처럼 세대를 거치며 그 방향으로 진화합니다. 후손 종에게도 이어집니다.</p>
     <div class="rl" style="margin-top:6px"><label for="selG">형질</label></div><select id="selG">${G.filter(x=>x.type==='cont'&&!x.share).map(x=>`<option value="${x.i}">${esc(E.CATS[x.c])} · ${esc(x.n)}</option>`).join('')}</select>
     <div class="seg" id="selDir" style="margin-top:8px"><button type="button" data-d="1" class="on">높은 쪽 우대 ↑</button><button type="button" data-d="-1">낮은 쪽 우대 ↓</button></div>
     <div class="rl" style="margin-top:8px"><label for="selS">선택 세기</label><output id="selSo">0.6</output></div><input type="range" id="selS" min="0.1" max="1" step="0.05" value="0.6">
     <button class="btn pri" id="selGo" style="margin-top:6px">인공 선택 시작${costTag(E.COST.select)}</button>
     ${sels.length?`<div style="margin-top:10px">${sels.map(se=>`<div class="selrow"><span>${esc(G[se.gi].n)} ${se.dir>0?'↑':'↓'} · 세기 ${fx(se.str,2)}</span><button class="btn sm" data-stop="${se.id}">중지</button></div>`).join('')}</div>`:''}</div>
     <div class="grp" style="margin-bottom:10px"><h3>유전자 직접 편집</h3><p>${CH(S.cfg.ch)?'<b>도전 과제 중에는 한 번에 조금씩만 바뀝니다(연속 형질 ±10%, 버튼 형질 한 칸).</b> ':''}아래 값을 바꾼 뒤 적용하세요. "전체에 적용"은 이 종의 모든 개체군을 바꾸고, "절반을 새 종으로"는 절반만 바꿔 새 종으로 갈라 비교 실험을 할 수 있습니다.</p>
     <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn pri sm" id="edAll">이 종 전체에 적용${costTag(E.COST.editAll)}</button><button class="btn sm" id="edSplit">절반을 새 종으로 분리${costTag(E.COST.editSplit)}</button><button class="btn sm" id="edReset">편집 되돌리기</button></div><p class="note" id="edMsg"></p></div>
     <div id="edBox">${geneEditorHTML(editG,'ed_',false)}</div>`;
    let dir=1;B.querySelectorAll('#selDir button').forEach(b=>b.onclick=()=>{dir=+b.dataset.d;B.querySelectorAll('#selDir button').forEach(x=>x.classList.toggle('on',x===b));});
    $('selS').oninput=()=>$('selSo').textContent=(+$('selS').value).toFixed(2);
    $('selGo').onclick=()=>{if(!E.spend(S,E.COST.select)){noPower();return;}renderHUD();E.addSelection(S,id,+$('selG').value,dir,+$('selS').value);body();updSelList();};
    B.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{E.stopSelection(S,+b.dataset.stop);body();updSelList();});
    bindGeneEditor($('edBox'),editG,'ed_',()=>{$('edMsg').textContent='편집 중 — 적용을 눌러야 반영됩니다. 유전 거리 '+fx(E.gdist(editG,g),3);});
    const apply=mode=>{if(!E.spend(S,mode==='split'?E.COST.editSplit:E.COST.editAll)){noPower();return;}renderHUD();const t=E.editSpecies(S,id,chEditClamp(sp.ref,editG),mode);if(!t)return;sp.ver=(sp.ver||0)+1;sp._V=null;t._V=null;t.ver=(t.ver||0)+1;editFor=-1;lastTexT=-1;afterSteps();renderPanel(true);showSpecies(mode==='split'?t.id:id,false);toast({kind:'ms',text:mode==='split'?'새 종으로 분리했습니다':'유전체를 다시 썼습니다',y:S.years});};
    $('edAll').onclick=()=>apply('all');$('edSplit').onclick=()=>apply('split');$('edReset').onclick=()=>{editFor=-1;showSpecies(id,true);};
   }
  }
 });
}
function showCell(c){
 const C=S.cell;const here=S.agents.filter(a=>a.c===c);const cnt={};for(const a of here)cnt[a.sp]=(cnt[a.sp]||0)+1;
 const sps=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]).slice(0,8).map(i=>S.species[i]);
 const oc=C.ocean[c];const lat=C.lat[c],lon=C.lon[c];
 openSheet(`<h2 class="np">${esc(E.placeName(S,c))}</h2><div class="ds">위도 ${fx(Math.abs(lat),0)}°${lat>=0?'N':'S'} · 경도 ${fx(Math.abs(lon),0)}°${lon>=0?'E':'W'}</div>
 <dl class="kv" style="margin-top:12px"><dt>${oc?'수면 온도':'지표 온도'}</dt><dd>${fx(C.T[c]-273.15,1)}°C (연교차 ±${fx(C.rng[c]/2,0)})</dd>${oc?`<dt>깊은 물 온도</dt><dd>${fx(C.Tdeep[c]-273.15,1)}°C${C.chem[c]>0.3?' · 열수구 굴뚝 둘레는 350°C까지 층층이':''}</dd><dt>수심</dt><dd>${fx(-C.elev[c],1)} km${C.ice[c]?' · 얼음 덮임':''}</dd>`:`<dt>고도</dt><dd>${fx(C.elev[c],1)} km</dd><dt>토양 pH</dt><dd>${fx(C.soil[c],1)}</dd><dt>토양 발달</dt><dd>${Math.round(C.hum[c]*100)}% ${C.hum[c]>0.4?'(성숙한 흙)':C.hum[c]>0.1?'(얇은 흙)':'(맨땅·바위)'}</dd>`}<dt>빛(지구 적도≈1)</dt><dd>${fx(C.light[c],2)}</dd><dt>화학에너지</dt><dd>${fx(C.chem[c],2)}</dd><dt>유기물(사체)</dt><dd>${fx(C.D[c],2)}</dd><dt>개체군</dt><dd>${here.length}개</dd></dl>
 <h5>여기 사는 종</h5>${sps.length?sps.map(sp=>spRow(sp,0,`<b>${cnt[sp.id]}</b>이곳`)).join(''):'<p class="note">아무도 살지 않습니다.</p>'}`,sh=>bindSp(sh));
}
function checkChallenge(){const c=CH(S.cfg.ch);if(!c||S.chRes)return;let res=null;
 if(S.over)res='fail';else if(c.type==='reach'){if(c.goal(S))res='win';else if(S.years>=c.limit)res='fail';}else if(S.years>=c.limit)res=c.goal(S)?'win':'fail';
 if(!res)return;S.chRes={res,y:S.years};if(res==='win'){S.score+=150;E.logEv(S,'ach','도전 성공 — '+c.n+' (+150점)');}else E.logEv(S,'bad','도전 실패 — '+c.n);S.newEv.length=0;
 if(!S.over&&tourI<0&&!window.__GVIEW){running=false;updPlay();showChallengeResult();}}
function showChallengeResult(){const c=CH(S.cfg.ch),r=S.chRes;const win=r.res==='win';
 openSheet(`<div class="dectag">도전 과제 ${'★'.repeat(c.lv)}</div><h2 class="np${win?' wint':' failt'}">${win?'도전 성공!':'도전 실패'}</h2><p class="sdesc"><b>${esc(c.n)}</b> — ${esc(c.g)}<br>${win?E.fmtYears(r.y)+' 만에 해냈습니다.':'제한 시간 '+E.fmtYears(c.limit)+' 안에 목표에 닿지 못했습니다.'}</p>
 <div class="score"><div><small>점수</small><b>${S.score.toLocaleString()}</b></div><div><small>칭호</small><b>${esc(E.rankOf(S.score))}</b></div><div><small>업적</small><b>${Object.keys(S.ach).length} / ${E.ACH.length}</b></div></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="cKeep">계속 관측</button><button class="btn" id="cAgain">같은 도전 다시</button><button class="btn pri" id="cOther">다른 도전 고르기</button></div>`,
 sh=>{sh.querySelector('#cKeep').onclick=()=>{closeSheet();running=true;updPlay();};sh.querySelector('#cAgain').onclick=()=>{closeSheet();$('bRestart').click();};sh.querySelector('#cOther').onclick=()=>{closeSheet();$('bSetup').click();window.scrollTo({top:0});};});}
let decShown=false,decWasRunning=false;
function showDecision(){const p=S.pending;decShown=true;$('toast').innerHTML='';decWasRunning=running;running=false;updPlay();
 openSheet(`<div class="dectag">결정의 순간 · ${esc(E.fmtYears(p.y))}</div><h2 class="np">${esc(p.t)}</h2><p class="sdesc">${esc(p.text)}</p><div class="decs">${E.IEV[p.key].ch.map((c,i)=>`<button type="button" class="dec" data-i="${i}"${c.cost&&!E.canSpend(S,c.cost)?' disabled':''}><b>${esc(c.l)}${costTag(c.cost)}${c.p?`<span class="prob">성공 ${Math.round(c.p*100)}%</span>`:''}</b><small>${esc(c.d)}</small></button>`).join('')}${S.cfg.power?`<p class="note">지금 신의 힘 ${Math.floor(S.power)}</p>`:''}</div><label class="decoff"><input type="checkbox" id="decOff"> 앞으로 선택 사건 끄기 <span class="mut">(시뮬레이션 설정에서 다시 켤 수 있음)</span></label>`,
 sh=>sh.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;const lab=p.ch[i].l;if($('decOff').checked){S.cfg.inter=0;cfg.sim.inter=0;save();}const txt=E.resolve(S,i);if(txt===null){noPower();return;}sheetLock=false;decShown=false;lastTexT=-1;S.newEv.length=0;
  const out=S.lastOutcome||{ok:true};renderHUD();renderPanel(true);
  openSheet(`<div class="dectag">${out.ok?'결과':'뜻밖의 결과'}</div><h2 class="np${out.ok?'':' failt'}">${esc(lab)}</h2><p class="sdesc">${esc(txt)}</p><button class="btn pri" id="decGo">계속</button>`,s2=>{s2.querySelector('#decGo').onclick=()=>{sheetLock=false;closeSheet();running=decWasRunning&&!S.over;updPlay();};},true);}),true);}
function showEnding(){
 const o=S.over;const ms=Object.keys(S.ms).length;const peakSp=S.hist.reduce((m,h)=>Math.max(m,h.sp),0),peakN=S.hist.reduce((m,h)=>Math.max(m,h.n),0);
 const big=S.events.filter(e=>e.kind==='big'||e.kind==='ms');
 openSheet(`<h2 class="np">${o.kind==='engulf'?'행성의 최후':'생명의 끝'}</h2><div class="ds" style="color:var(--bad)">${esc(o.text)}</div>
 <dl class="kv" style="margin-top:12px"><dt>생명이 이어진 시간</dt><dd>${E.fmtYears(S.years)}</dd><dt>출현한 종</dt><dd>${S.species.length}종</dd><dt>동시에 살았던 최대 종 수</dt><dd>${peakSp}종</dd><dt>최대 개체군</dt><dd>${peakN}개</dd>${S.civ||S.civHist?`<dt>문명</dt><dd>${S.civWin?'항성 간 문명 달성':S.civ?esc(S.civ.name)+' · '+esc(E.CIV_ST[S.civ.stage].n)+(S.civs.length>1?` 외 ${S.civs.length-1}개`:''):'모두 사라짐'}</dd>`:''}<dt>도달한 이정표</dt><dd>${ms}개</dd><dt>점수 · 칭호</dt><dd>${S.score.toLocaleString()} · ${esc(E.rankOf(S.score))}</dd><dt>업적</dt><dd>${Object.keys(S.ach).length} / ${E.ACH.length}</dd>${S.chRes?`<dt>도전 과제</dt><dd>${esc(CH(S.cfg.ch).n)} ${S.chRes.res==='win'?'성공':'실패'}</dd>`:''}</dl>
 ${big.length?`<h5>주요 이정표</h5><ul class="ev">${big.map(e=>`<li class="${e.kind}"><span class="tm">${esc(E.fmtYears(e.y))}</span><span>${esc(e.text)}</span></li>`).join('')}</ul>`:''}
 <div class="endbtns"><button class="btn" id="eTL">기록 타임랩스</button><button class="btn pri" id="eSet">다른 환경으로 새 생명체 생성하기</button></div>`,
 sh=>{sh.querySelector('#eTL').onclick=()=>{closeSheet();if(window.TL)TL.open(showEnding);};sh.querySelector('#eSet').onclick=()=>{closeSheet();$('bSetup').click();};});
}
function toast(e){const box=$('toast');const el=document.createElement('div');el.className='tst'+(e.kind==='bad'?' bad':e.kind==='star'?' star':e.kind==='good'?' good':e.kind==='choice'?' choice':e.kind==='ach'?' ach':e.kind==='civ'?' civ':e.kind==='tip'?' tip':'');el.innerHTML=`<small>${esc(E.fmtYears(e.y))}</small>${esc(e.text)}`;box.appendChild(el);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.remove(),e.kind==='big'?3800:2500);}

/* ================= 이해 돕기: 용어 사전 · 지구 비교 · 해설 · 로드맵 · 중요한 순간 ================= */
const GLOSS={
 '광합성':'빛 에너지로 물·CO₂에서 양분(당)을 만드는 일. 물을 쪼개는 방식은 부산물로 산소를 내놓습니다.',
 '화학합성':'빛 대신 황화수소·수소·철 같은 화학물질의 에너지로 양분을 만드는 일. 햇빛이 닿지 않는 열수구 생태계의 기초.',
 '혼합영양':'스스로 양분을 만들기도 하고 다른 생물이나 유기물을 먹기도 하는 생활 방식.',
 '진핵세포':'핵과 미토콘드리아 같은 세포 소기관을 가진 크고 복잡한 세포. 원래 따로 살던 세균을 품어 들인 공생에서 생겼습니다.',
 '원핵':'핵이 없는 작고 단순한 세포(세균·고세균). 지구 생명 역사의 절반 이상은 원핵생물만의 세상이었습니다.',
 '미토콘드리아':'산소로 양분을 태워 에너지를 크게 얻는 세포 속 발전소. 산소 호흡은 무산소 대사보다 약 15배 많은 에너지를 냅니다.',
 '다세포':'여러 세포가 역할을 나눠 한 몸을 이루는 것. 몸이 커지고 복잡해지는 길이 열립니다.',
 '유성생식':'두 부모의 유전자를 섞어 자손을 만드는 번식. 느리지만 다양한 조합이 생겨 병원체·환경 변화에 강합니다.',
 '무성생식':'혼자서 자기 복제로 번식하는 것. 빠르지만 자손이 모두 비슷해 한 번에 무너지기 쉽습니다.',
 '돌연변이':'유전자가 복제될 때 생기는 무작위 변화. 대부분 해롭거나 중립이고, 드물게 이로운 것이 자연선택으로 퍼집니다.',
 '자연선택':'환경에 더 잘 맞는 개체가 더 많이 살아남아 자손을 남기면서, 그 형질이 세대를 거쳐 퍼지는 과정.',
 '종분화':'한 종이 유전적으로 충분히 달라져 두 종으로 갈라지는 것. 이 시뮬레이션에서는 유전적 거리가 문턱을 넘으면 새 종이 됩니다.',
 '개체군':'이 시뮬레이션에서 지도의 점 하나. 같은 유전자를 가진 생물 무리를 뜻합니다.',
 '생물량':'살아 있는 생물의 총량(질량). 개체 수보다 생태계의 에너지 흐름을 더 잘 보여 줍니다.',
 '영양 단계':'먹이사슬에서의 높이. 생산자 1, 생산자를 먹으면 2, 그걸 먹으면 3. 단계마다 에너지의 약 10%만 위로 넘어갑니다.',
 '먹이 그물':'누가 누구를 먹는지 이은 관계 전체. 사슬이 아니라 그물처럼 얽혀 있습니다.',
 '분해자':'죽은 생물을 분해해 영양분을 흙과 물로 되돌리는 생물(세균·곰팡이 등).',
 '핵심종':'수는 적어도 먹이 관계로 많은 종과 이어져, 사라지면 생태계 전체가 크게 흔들리는 종.',
 '포식자':'다른 생물을 사냥해 먹는 생물. 포식은 갑옷·속도·감각의 군비 경쟁을 일으켜 복잡한 몸의 진화를 이끕니다.',
 '온실효과':'대기 중 CO₂·메탄·수증기가 지표에서 나가는 열(적외선)을 붙잡아 행성을 데우는 현상. 없으면 지구는 약 −18°C.',
 '알베도':'빛을 반사하는 비율. 얼음·구름은 높고(밝음) 바다·숲은 낮습니다(어두움). 얼음이 늘면 더 반사해 더 추워집니다.',
 '풍화':'암석이 빗물·CO₂와 반응해 녹는 것. CO₂를 바다로 옮겨 묻으므로, 따뜻할수록 빨라져 행성을 식히는 자연 온도조절기가 됩니다.',
 '오존층':'산소에서 만들어지는 오존(O₃) 층. 자외선을 막아 육지 생활을 가능하게 합니다. 산소가 쌓여야 생깁니다.',
 '자외선':'별빛 중 파장이 짧고 에너지가 큰 빛. DNA를 망가뜨려, 오존층이 없으면 육지와 얕은 물이 위험합니다.',
 '대산화 사건':'산소 광합성으로 대기에 산소가 처음 크게 쌓인 사건. 지구에서는 약 24억 년 전.',
 '티핑포인트':'넘으면 변화가 스스로를 키워 다른 상태로 굴러떨어지는 문턱.',
 '이력 현상':'같은 조건이라도 지나온 길에 따라 상태가 다른 현상. 한 번 넘어가면 조건을 되돌려도 쉽게 돌아오지 않습니다.',
 '되먹임':'결과가 다시 원인에 영향을 주는 고리. 변화를 줄이면 음의 되먹임(균형), 키우면 양의 되먹임(폭주).',
 '서식 가능 영역':'별에서 적당히 떨어져 행성 표면에 액체 물이 있을 수 있는 거리의 범위.',
 '조석 고정':'행성이 늘 같은 면을 별에 향하는 상태(달이 지구에 늘 같은 면을 보이듯). 낮쪽은 영원한 낮, 밤쪽은 영원한 밤.',
 '적색왜성':'태양보다 작고 어두운 붉은 별. 수천억 년을 살지만 젊을 때 강한 플레어를 뿜습니다.',
 '항온':'바깥 온도와 상관없이 체온을 스스로 일정하게 유지하는 것. 에너지가 많이 들지만 추운 곳·밤에도 활동할 수 있습니다.',
 '대멸종':'짧은 기간에 생물의 큰 부분이 사라지는 사건. 지구에는 큰 대멸종이 다섯 번 있었습니다.',
 '열수구':'해저에서 뜨거운 광물질 물이 솟는 곳. 화학합성 생물이 햇빛 없이 삽니다. 생명이 처음 생긴 곳의 유력한 후보.',
 '눈덩이 행성':'바다까지 거의 전부 얼어붙은 상태. 얼음이 빛을 반사해 스스로 유지되며, 화산 CO₂가 충분히 쌓여야 녹습니다.',
 '황화수소':'썩은 달걀 냄새가 나는 독성 기체. 산소 없는 바다에서 황산염 환원균이 만듭니다.',
 '섀넌 다양성':'종이 얼마나 많고 고르게 퍼져 있는지를 하나의 수로 나타낸 지표.',
 '상관계수':'두 값이 함께 오르내리는 정도(−1~1). 1이면 완전히 같이, −1이면 정반대로 움직입니다. 원인과 결과를 뜻하지는 않습니다.',
 '규산염':'지각을 이루는 흔한 암석 광물. 풍화되면 CO₂를 붙잡아 바다 밑 석회암으로 묻습니다.',
 '지구 대비':'지구의 현재 값(기온 15°C, 산소 0.21 bar, CO₂ 0.42 mbar, 기압 1 bar)과 비교한 값.'
};
const GKEYS=Object.keys(GLOSS).sort((a,b)=>b.length-a.length);
const GRE=new RegExp(EN?'\\b('+GKEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\b':'('+GKEYS.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')',EN?'i':'');
const GLOOK={};GKEYS.forEach(k=>GLOOK[k.toLowerCase()]=k);
const GSKIP=new Set(['BUTTON','SELECT','OPTION','TEXTAREA','INPUT','SCRIPT','STYLE','CANVAS','LABEL','A','H2','SUMMARY']);
function glossify(root){if(!root||!S&&root.id==='pane')return;const used=new Set([...root.querySelectorAll('.gl')].map(x=>x.dataset.g));const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){let p=n.parentNode;while(p&&p!==root){if(GSKIP.has(p.nodeName)||p.classList&&(p.classList.contains('gl')||p.classList.contains('nogl')))return NodeFilter.FILTER_REJECT;p=p.parentNode;}return GRE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP;}});
 const nodes=[];let n;while((n=w.nextNode()))nodes.push(n);
 for(const t of nodes){let txt=t.nodeValue;const frag=document.createDocumentFragment();let changed=false;
  while(true){const m=txt.match(GRE);if(!m)break;const k=GLOOK[m[1].toLowerCase()]||m[1];const i=m.index+(m[0].length-m[1].length);const mt=m[1];if(used.has(k)){frag.appendChild(document.createTextNode(txt.slice(0,i+mt.length)));txt=txt.slice(i+mt.length);continue;}
   used.add(k);changed=true;frag.appendChild(document.createTextNode(txt.slice(0,i)));const sp=document.createElement('span');sp.className='gl';sp.tabIndex=0;sp.dataset.g=k;sp.textContent=mt;frag.appendChild(sp);txt=txt.slice(i+mt.length);}
  if(!changed)continue;frag.appendChild(document.createTextNode(txt));t.parentNode.replaceChild(frag,t);}}
function glPop(el){const k=el.dataset.g,pop=$('gpop');pop.innerHTML=`<b>${esc(k)}</b><p>${esc(GLOSS[k])}</p><button type="button" class="lk" id="gpAll">용어 사전 전체 보기</button>`;pop.hidden=false;
 const r=el.getBoundingClientRect(),W=Math.min(300,window.innerWidth-16);pop.style.width=W+'px';let x=r.left+r.width/2-W/2;x=clamp(x,8,window.innerWidth-W-8);pop.style.left=x+'px';
 const below=r.bottom+8,ph=pop.offsetHeight;pop.style.top=(below+ph>window.innerHeight-8?Math.max(8,r.top-ph-8):below)+'px';$('gpAll').onclick=()=>{pop.hidden=true;showGloss(k);};}
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('.gl');const pop=$('gpop');if(g){e.stopPropagation();e.preventDefault();glPop(g);return;}if(pop&&!pop.hidden&&!pop.contains(e.target))pop.hidden=true;},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('gl'))glPop(e.target);if(e.key==='Escape'){const p=$('gpop');if(p)p.hidden=true;}});
function showGloss(focus){openSheet(`<h2 class="np">용어 사전</h2><p class="sdesc">밑줄 친 낱말은 어디서든 눌러서 뜻을 볼 수 있습니다.</p><input type="search" id="gq" placeholder="낱말 찾기" aria-label="낱말 찾기" style="width:100%;margin:8px 0"><dl class="gloss nogl" id="gl">${Object.keys(GLOSS).sort((a,b)=>a.localeCompare(b,'ko')).map(k=>`<div data-k="${esc(k)}"${k===focus?' class="hl"':''}><dt>${esc(k)}</dt><dd>${esc(GLOSS[k])}</dd></div>`).join('')}</dl>`,
 sh=>{const q=sh.querySelector('#gq');q.oninput=()=>{const v=q.value.trim();sh.querySelectorAll('#gl>div').forEach(d=>d.hidden=v&&!(d.dataset.k.includes(v)||d.textContent.includes(v)));};if(focus){const el=sh.querySelector('.hl');if(el)setTimeout(()=>el.scrollIntoView({block:'center'}),30);}});}
/* 지구와 비교, 변화 추세 */
const EARTH={T:15,O2:0.21,CO2:0.00042,P:1.013};
function earthCmp(k){if(!S)return '';if(EN){if(k==='T'){const d=S.clim.Ts-273.15-EARTH.T;return Math.abs(d)<1?'≈ Earth':(d>0?'+':'−')+fx(Math.abs(d),0)+'° vs Earth';}if(k==='O2'){const r=S.atm.O2/EARTH.O2;return r<0.001?'<0.1% of Earth':fx(r*100,r<0.1?1:0)+'% of Earth';}if(k==='CO2'){const r=S.atm.CO2/EARTH.CO2;return r<0.5?fx(r*100,0)+'% of Earth':(r<10?fx(r,1):fx(r,0))+'× Earth';}if(k==='P'){const r=S.P/EARTH.P;return fx(r,r<10?2:0)+'× Earth';}return '';}if(k==='T'){const d=S.clim.Ts-273.15-EARTH.T;return Math.abs(d)<1?'지구와 비슷':'지구 '+(d>0?'+':'−')+fx(Math.abs(d),0)+'°';}
 if(k==='O2'){const r=S.atm.O2/EARTH.O2;return r<0.001?'지구의 0.1% 미만':r<0.1?'지구의 '+fx(r*100,1)+'%':'지구의 '+fx(r*100,0)+'%';}
 if(k==='CO2'){const r=S.atm.CO2/EARTH.CO2;return r<0.5?'지구의 '+fx(r*100,0)+'%':'지구의 '+(r<10?fx(r,1):fx(r,0))+'배';}
 if(k==='P'){const r=S.P/EARTH.P;return '지구의 '+fx(r,r<10?2:0)+'배';}return '';}
function histAgo(dy){const h=S.hist;if(!h.length)return null;const y=S.years-dy;let lo=0;for(let i=h.length-1;i>=0;i--)if(h[i].y<=y){lo=i;break;}return h[lo];}
function trend(k){const h=S.hist;if(h.length<3)return '';const a=histAgo(1e8),b=h[h.length-1];if(!a||a===b)return '';const f={T:r=>r.T,O2:r=>Math.log10(Math.max(1e-7,r.O2)),CO2:r=>Math.log10(Math.max(1e-7,r.CO2)),P:r=>r.P,n:r=>r.n,sp:r=>r.sp}[k];if(!f)return '';
 const d=f(b)-f(a),th={T:1.5,O2:0.08,CO2:0.08,P:0.05*Math.max(0.2,b.P),n:0.12*Math.max(20,a.n),sp:0.12*Math.max(8,a.sp)}[k];return d>th?'<i class="tu">▲</i>':d<-th?'<i class="td">▼</i>':'';}
function drivers(k,dy){const a=histAgo(dy),b=S.hist[S.hist.length-1];const out=[];if(!a||!b||a===b)return out;const F=S.fx;
 const ratio=(x,y)=>Math.max(1e-9,y)/Math.max(1e-9,x);
 if(k==='T'){const rc=ratio(a.CO2,b.CO2),rm=ratio(a.CH4,b.CH4),rl=b.L/a.L;
  if(rc>1.3)out.push(['up',`CO₂가 ${fx(rc,1)}배로 늘어 온실효과가 커졌습니다`]);if(rc<0.77)out.push(['down',`CO₂가 ${fx(1/rc,1)}분의 1로 줄어 온실효과가 약해졌습니다`]);
  if(rm>1.5&&b.CH4>1e-5)out.push(['up',`메탄이 ${fx(rm,1)}배로 늘었습니다(메탄은 CO₂보다 훨씬 강한 온실기체)`]);if(rm<0.5&&a.CH4>1e-5)out.push(['down','메탄이 크게 줄었습니다(산소가 메탄을 분해)']);
  if(rl>1.01)out.push(['up',`별이 ${fx((rl-1)*100,1)}% 밝아졌습니다(별은 나이 들수록 밝아집니다)`]);if(rl<0.99)out.push(['down',`별이 ${fx((1-rl)*100,1)}% 어두워졌습니다`]);
  if(F.dust>0.05)out.push(['down','충돌 먼지가 햇빛을 가리고 있습니다']);if(F.cold>0.05)out.push(['down','빙하기 냉각이 진행 중입니다']);if(F.heat>0.05)out.push(['up','온난화 사건의 효과가 남아 있습니다']);if(S.clim.ice>0.4)out.push(['down',`얼음이 표면의 ${Math.round(S.clim.ice*100)}%를 덮어 햇빛을 반사합니다(알베도)`]);}
 if(k==='O2'){if(b.fP-a.fP>0.08)out.push(['up',`광합성 생물이 늘었습니다(생물량의 ${Math.round(a.fP*100)}% → ${Math.round(b.fP*100)}%)`]);if(a.fP-b.fP>0.08)out.push(['down','광합성 생물이 줄었습니다']);
  if(S.tip.goe.done&&S.tip.goe.y>S.years-dy)out.push(['up','대산화 사건 이후 산소를 먹던 화산 기체를 산소가 이기기 시작했습니다']);if(S.tip.eux.on)out.push(['down','해양 황화 — 황화수소가 산소를 빼앗고 있습니다']);if(b.land-a.land>0.05)out.push(['up','육지 식물이 늘었습니다(묻힌 유기물이 산소를 남깁니다)']);
  if(!out.length&&b.fP<0.05)out.push(['flat','산소를 만드는 광합성 생물이 거의 없습니다']);}
 if(k==='CO2'){if(b.hum-a.hum>0.1)out.push(['down','토양이 발달해 암석 풍화가 빨라졌습니다(CO₂를 바다로 묻음)']);if(b.T-a.T>3)out.push(['down','기온이 올라 풍화가 빨라졌습니다(자연 온도조절기)']);if(a.T-b.T>3)out.push(['up','기온이 내려 풍화가 느려졌습니다 — 화산 CO₂가 쌓입니다']);if(b.fP+b.fC-(a.fP+a.fC)>0.1)out.push(['down','양분을 만드는 생물이 늘어 CO₂를 더 흡수합니다']);}
 if(k==='n'||k==='sp'){for(const e of S.events)if(e.y>S.years-dy&&(e.kind==='bad'||e.key==='mass'||e.kind==='tip'))out.push(['down',e.text.split(' — ')[0]]);
  if(b.sp>a.sp*1.2)out.push(['up','새 종이 갈라져 나오는 중입니다(빈 생태적 자리를 채웁니다)']);if(b.n>=S.cfg.cap*0.95)out.push(['flat','개체군이 수용 한계에 닿아 경쟁으로 교체되고 있습니다']);}
 return out.slice(0,5);}
const KPIINFO={
 T:['표면 기온','행성 전체 표면의 연평균 기온입니다. 별빛의 양, 반사율(알베도), 온실기체가 정합니다.','기온을 바꾸려면 개입 탭의 사건(메탄 분출·빙하기 등)을 쓰거나, 장기적으로는 생물이 CO₂·메탄을 바꾸게 하세요.'],
 O2:['산소','대기 중 산소의 양(부분 압력)입니다. 산소 광합성으로 생기고, 화산 기체·암석 산화·호흡이 소비합니다. 산소가 많아야 큰 몸과 빠른 대사가 가능합니다.','산소를 늘리려면 산소 발생형 광합성 생물이 번성해야 합니다. 개입 탭의 "산소 급증"도 있습니다.'],
 CO2:['이산화탄소','대표적인 온실기체입니다. 화산이 내뿜고, 암석 풍화와 광합성이 없앱니다. 많으면 따뜻해지고 적으면 추워집니다.','장기적으로는 기온과 풍화가 CO₂를 스스로 조절합니다(따뜻하면 풍화가 빨라져 CO₂가 줍니다).'],
 P:['기압','대기의 총 압력입니다. 두꺼운 대기는 열을 잘 가두고, 작은 운석을 태워 없앱니다.','기압은 행성 설정에서 정하며 시뮬레이션 중에는 천천히만 변합니다.'],
 n:['개체군 수','지도의 점 수입니다. 점 하나는 같은 유전자를 가진 생물 무리입니다. 설정한 최대치에 닿으면 덜 적합한 무리가 밀려납니다.','개체군이 줄어드는 이유는 생태계 탭의 진단과 종 정보의 생존 압박에서 볼 수 있습니다.'],
 sp:['살아있는 종','유전적으로 충분히 달라진 무리를 서로 다른 종으로 셉니다. 환경이 다양하고 안정적일수록 종이 많아집니다.','종 탭에서 모든 종을 보고, 계통수 탭에서 갈라져 나온 과정을 볼 수 있습니다.'],
 power:['신의 힘','개입(사건·유전자 조작·선택)에 쓰는 자원입니다. 1억 년마다 10씩 차오르고 업적을 달성하면 더 생깁니다.','시뮬레이션 설정에서 제한을 끌 수 있습니다.'],
 score:['점수','진화 단계·업적·도전 과제로 얻는 점수입니다. 목표 탭에서 칭호와 업적을 볼 수 있습니다.',''],
 civ:['문명','지적이고 사회적인 종이 세운 문명의 발전 단계입니다.','문명 탭에서 자세히 볼 수 있습니다.']};
function kpiInfo(k){const I=KPIINFO[k];if(!I)return;const ser={T:[r=>r.T-273.15,v=>fx(v,0)+'°',0],O2:[r=>Math.max(1e-7,r.O2),fmtP,1],CO2:[r=>Math.max(1e-7,r.CO2),fmtP,1],P:[r=>r.P,v=>fx(v,2),0],n:[r=>r.n,v=>Math.round(v),0],sp:[r=>r.sp,v=>Math.round(v),0]}[k];
 const ec=earthCmp(k);const d1=drivers(k,1e8),d10=drivers(k,1e9);const dd=d1.length?d1:d10;
 openSheet(`<div class="dectag">지표 설명</div><h2 class="np">${I[0]}</h2><p class="sdesc">${I[1]}</p>${ec?`<p><b>지금</b> ${esc($('kpis').querySelector(`[data-kpi="${k}"] b`)?.textContent||'')} · ${ec}</p>`:''}
 ${ser?`<div class="chart" style="height:130px"><canvas id="kpiCh"></canvas></div>`:''}
 ${ser?`<h4>왜 변했나 (${d1.length?'최근 1억 년':'최근 10억 년'})</h4>${dd.length?`<ul class="drv">${dd.map(([t,x])=>`<li class="${t}">${esc(x)}</li>`).join('')}</ul>`:'<p class="note">뚜렷한 변화가 없습니다.</p>'}`:''}
 ${I[2]?`<p class="note">${I[2]}</p>`:''}`,sh=>{if(ser&&S.hist.length>1){const cv=sh.querySelector('#kpiCh');requestAnimationFrame(()=>line(cv,[{d:S.hist.map(r=>[r.y,ser[0](r)]),c:'#4fe3b0'}],{log:ser[2],fmt:ser[1]}));}glossify(sh);});}
/* 진화 로드맵 */
function roadmap(){const A=S.agents,n=Math.max(1,A.length),th=Math.max(3,n*0.01),X=E.INNOV;const mx={oxy:0,multi:0,pred:0,land:0,big:0,endo:0,smart:0,civ:0};let euk=0,sex=0,alga=0,lp=0,la=0;
 for(const a of A){const p=a.ph,V=p.V,on=!S.cell.ocean[a.c]&&V.habitat>E.LAND&&p.multi>0.5;if(p.euk)euk++;if(p.sex)sex++;if(p.euk&&p.wP>0.4)alga++;if(on&&p.wP>0.5)lp++;else if(on&&p.wP<0.3)la++;mx.oxy=Math.max(mx.oxy,p.wP*V.oxygenic/0.4);
  const sz=clamp((Math.log10(Math.max(1e-7,V.size))+6)/6,0,1);mx.multi=Math.max(mx.multi,p.euk?Math.min(1,p.multi/0.5)*(V.size>1e-4?1:0.9):Math.min(0.3,p.multi));mx.pred=Math.max(mx.pred,p.pred/0.4);
  mx.land=Math.max(mx.land,V.habitat/E.LAND*(S.cell.ocean[a.c]?0.95:1));mx.big=Math.max(mx.big,sz);mx.endo=Math.max(mx.endo,p.thermo/0.6);
  const sm=Math.min(1,p.neural/0.85)*Math.min(1,(Math.log10(Math.max(1e-7,V.size))+6)/4);mx.smart=Math.max(mx.smart,sm);mx.civ=Math.max(mx.civ,Math.min(sm,V.social/E.CIV_REQ.social));}
 const cx=S.cx||[0,0],body=clamp(cx[0]/X.body,0,1),weed=clamp(cx[1]/X.weed,0,1),plant=clamp(cx[1]/X.plant,0,1),legs=clamp(cx[0]/X.land,0,1),warm=clamp(cx[0]/X.warm,0,1),pc=v=>Math.round(v*100)+'%';
 const O2=S.atm.O2,lowO2=O2<0.03,uv=S.rad.uv;const o2w=lowO2?` 지금 산소가 ${fmtP(O2)}로 부족합니다 — 큰 몸은 약 30 mbar 이상에서 잘 삽니다.`:'';
 return [
  ['oxy','산소 광합성',(S.oxp||0)>=X.oxy?Math.max(0.95,mx.oxy):0.95*clamp((S.oxp||0)/X.oxy,0,1),`물을 쪼개는 광합성에는 서로 다른 두 광계와 망간 촉매가 모두 필요합니다. 광합성 세균에서 드문 혁신이 차례로 쌓여야 하고(지금 ${pc(clamp((S.oxp||0)/X.oxy,0,1))}), 다 쌓이는 데 지구만 한 생물권에서 평균 약 10억 년이 걸립니다. 유전체에서 "산소 발생형"을 고르면 처음부터 갖고 시작합니다.`,'지구에서는 약 27억~30억 년 전 남세균이 시작했습니다.'],
  ['tip_goe','대산화 사건',S.tip.goe.done?1:clamp((Math.log10(Math.max(1e-7,O2))+7)/(Math.log10(0.001)+7),0,1),`산소가 1 mbar를 넘으면 일어납니다(지금 ${fmtP(O2)}). 화산 기체가 산소를 먹으므로 화산이 강하면 늦어집니다.`,'산소가 쌓이고 오존층이 생겨 이후 모든 복잡한 생명의 토대가 됩니다.'],
  ['euk','진핵세포',euk?Math.min(1,0.9+0.1*euk/th):0.9*clamp((S.eup||0)/X.euk,0,1),`핵을 가진 세포는 세균끼리의 드문 공생으로 생깁니다. 드문 단계 ${X.euk}개가 차례로 이루어져야 합니다(지금 ${Math.min(X.euk,S.eup||0)}개). 종 정보의 조작 탭에서 세포 구조를 "진핵"으로 바꿔 줄 수도 있습니다.`+(O2<0.0015?' 산소가 1.5 mbar를 넘으면 열 배 넘게 빨라집니다.':''),'지구에서는 약 18억~22억 년 전.'],
  ['plastid','조류 (엽록체)',alga?1:euk?0.5:0,'세포를 통째로 삼켜 먹는 진핵세포가 뭍가에서 남세균을 삼킨 뒤 소화하지 않고 살려 두어야 합니다. 우연에 달린 사건입니다.','조류와 육상 식물이 모두 이 공생에서 갈라져 나왔습니다. 지구에서는 약 16억~21억 년 전.'],
  ['sex','유성생식',Math.min(1,sex/n/0.01),'번식 방식에 "유성"이 있는 생물이 퍼져야 합니다. 핵을 가진 세포와 거의 함께 나타나고, 환경이 자주 바뀌거나 병원체가 많을수록 유리합니다.','유전자 조합을 섞어 진화 속도를 높입니다. 지금 사는 모든 진핵생물의 공통 조상도 이미 유성생식을 했습니다.'],
  ['multi','다세포 생물',body>=1||weed>=1?Math.max(0.9,mx.multi):0.9*Math.max(body,weed),`진핵세포가 여럿 모인 덩어리는 쉽게 생기지만, 세포마다 다른 일을 맡기려면 붙고 신호하고 유전자를 켜고 끄는 혁신이 차례로 쌓여야 합니다(바닷말 ${pc(weed)}, 동물 ${pc(body)}).`+o2w,'지구에서는 여러 세포로 된 조류가 약 10억~16억 년 전, 동물이 약 6억 년 전에 나왔습니다.'],
  ['pred','포식자',mx.pred,'섭취 비중과 공격성이 높은 생물이 생겨야 합니다. 먹잇감이 충분히 많아야 포식이 이득입니다.','포식은 갑옷·속도·감각의 군비 경쟁을 불러옵니다(캄브리아기 대폭발).'],
  ['land','육지 진출 (미생물)',mx.land,'서식지 유전자가 육지 쪽(0.42 이상)이고 건조·자외선을 견뎌야 합니다.'+(uv>0.6?` 지금 자외선이 강합니다(오존층 부족) — 산소가 더 쌓여야 합니다.`:''),'지구에서는 약 32억 년 전 미생물이 이미 뭍에 살았습니다.'],
  ['lplant','육상 식물',lp?Math.min(1,0.9+0.1*lp/th):0.9*plant,`바닷말 다음 단계입니다. 물을 지키는 겉껍질, 마르지 않는 홀씨, 물을 나르는 관을 만드는 유전자가 갖춰져야 합니다(지금 ${pc(plant)}).`,'지구에서는 약 4억 7천만 년 전. 풍화를 빠르게 하고 산소를 지금 수준으로 올렸습니다.'],
  ['lanim','뭍의 동물',la?Math.min(1,0.9+0.1*la/5):0.65*legs+(lp?0.25:0),`몸의 설계도 다음 단계입니다. 공기로 숨 쉬는 기관, 마르지 않는 살갗, 몸무게를 받치는 다리가 갖춰져야 물가를 떠납니다(지금 ${pc(legs)}). 뭍에 먹을 식물이 있어야 자리 잡습니다.`,'지구에서는 약 4억 2천만 년 전 노래기 같은 절지동물이 먼저 자리 잡았습니다.'],
  ['big','몸길이 1 m',mx.big,'몸 크기 유전자가 커지고 다세포·골격이 받쳐 줘야 합니다.'+o2w,'큰 몸은 산소를 몸속 깊이 보내야 해서 산소 농도에 크게 좌우됩니다.'],
  ['endo','항온 동물',warm<1?0.85*warm:Math.max(0.85,mx.endo),`털이나 깃털, 네 칸 심장, 콧속의 열 교환 구조가 갖춰져야 합니다(지금 ${pc(warm)}). 몸이 뭍에서는 약 4 cm, 물속에서는 약 1 m를 넘어야 열을 지킬 수 있습니다. 에너지가 몇 배로 들지만, 추울수록 사냥과 도망에서 앞서 유리해집니다.`,'추운 곳과 밤에도 활동할 수 있게 됩니다. 지구에서는 약 2억 3천만 년 전에 나왔습니다.'],
  ['smart','지적 생명체',mx.smart,'신경 복잡도가 0.85 이상인 개체군이 3개 이상 있어야 합니다. 뉴런의 수는 몸 크기를 따르므로 몸이 약 36 cm는 되어야 합니다. 뇌는 에너지를 많이 쓰므로, 몸이 따뜻하고 무리를 지어 서로 배우는 동물이라야 이만한 뇌를 먹여 살립니다.','뇌는 몸무게의 2%로 에너지의 20%를 씁니다.'],
  ['civ','문명',S.civ||S.civHist&&S.civHist.length?1:mx.civ,`지적 생명체가 사회성 ${E.CIV_REQ.social} 이상을 갖추면 문명이 생깁니다. 불을 쓰려면 육지에 살고 산소가 100 mbar 이상이어야 합니다.`,'협동과 언어가 지식을 쌓게 합니다.']];}
// 이룬 때를 돌려줍니다(아직이면 null)
function msDone(k){if(S.ms[k])return S.ms[k];if(k==='tip_goe'&&S.tip.goe.done)return {y:S.tip.goe.y};if(k==='plastid'&&S.plast!=null)return {y:S.plast};if(k==='civ'&&(S.civ||S.civHist&&S.civHist.length))return {y:S.civ?S.civ.born:S.civHist[0].born};return null;}
function roadHTML(){const R=roadmap();let nextShown=false;return `<div class="road">${R.map(([k,n,pv,hint,why])=>{const d=msDone(k);const nx=!d&&!nextShown;if(nx)nextShown=true;
 return `<div class="rd${d?' done':''}${nx?' next':''}"><div class="gh"><span class="rdot">${d?'✓':''}</span><b>${n}</b><span class="mut">${d?(d.y>1e4?E.fmtYears(d.y):'처음부터'):Math.round(clamp(pv,0,1)*100)+'%'}</span></div>${d?'':`<div class="bar"><b style="width:${Math.round(clamp(pv,0,1)*100)}%"></b></div>`}${nx||(!d&&pv>0.5)?`<small>${esc(hint)}</small>`:''}${nx?`<small class="mut">${esc(why)}</small>`:''}</div>`;}).join('')}</div><p class="note">%는 가장 앞선 개체군이 조건에 얼마나 다가갔는지입니다. 진화는 정해진 순서가 없어서 순서가 바뀌거나 영영 일어나지 않을 수도 있습니다.</p>`;}
/* 해설: 지금 이 행성은 */
let narT=0,narOpen=true;try{narOpen=localStorage.getItem('evo-nar')!=='0';}catch(e){}
function narrate(){const T=S.clim.Ts-273.15,ice=S.clim.ice,O2=S.atm.O2,A=S.agents;const out=[];
 const tw=T<-10?'얼어붙은':T<5?'추운':T<30?'온화한':T<50?'더운':'뜨거운';
 out.push(`표면 평균 ${fx(T,0)}°C의 ${tw} 행성${ice>0.15?`, 얼음이 표면의 ${Math.round(ice*100)}%를 덮고 있습니다`:'입니다'}. 산소는 ${O2<1e-4?'거의 없습니다(초기 지구처럼)':O2<0.01?'아주 조금 있습니다':O2<0.1?'지구의 절반이 안 됩니다':O2<0.3?'지구만큼 풍부합니다':'지구보다 많습니다'}.`);
 if(!A.length){out.push('생명이 모두 사라졌습니다.');return out;}
 const k={micro:0,plant:0,fungus:0,animal:0,colony:0};for(const id of S.alive)k[S.species[id].kind]++;const h=S.hist[S.hist.length-1];
 const kinds=[[k.micro,'미생물'],[k.colony,'군체'],[k.plant,'식물형'],[k.fungus,'균류형'],[k.animal,'동물형']].filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).map(x=>`${x[1]} ${x[0]}`).join(' · ');
 out.push(`생명은 ${S.alive.length}종(${kinds})이고, ${h&&h.land>0.05?`개체군의 ${Math.round(h.land*100)}%가 뭍에 삽니다`:h&&h.land>0?`거의 모두 물속에 살고 뭍에는 개체군의 ${h.land<0.01?'1%도 안 되는 무리만':Math.round(h.land*100)+'%만'} 있습니다`:'아직 물속에서만 삽니다'}.`);
 // 가장 큰 생존 압박
 const parts={},m=Math.min(120,A.length);for(let i=0;i<m;i++){const a=A[Math.floor(i*A.length/m)];const p={};E.stressAt(a.ph,S,a.c,p);for(const q in p)parts[q]=(parts[q]||0)+p[q]/m;}
 const top=Object.entries(parts).filter(([q,v])=>v>0.08&&E.SNAMES[q]).sort((a,b)=>b[1]-a[1])[0];if(top)out.push(`지금 생물을 가장 괴롭히는 것은 <b>${esc(E.SNAMES[top[0]])}</b>입니다.`);
 const dT=drivers('T',1e8);const a0=histAgo(1e8);if(a0&&h&&Math.abs(h.T-a0.T)>2&&dT.length)out.push(`최근 1억 년 동안 기온이 ${fx(Math.abs(h.T-a0.T),0)}°C ${h.T>a0.T?'올랐습니다':'내렸습니다'} — ${esc(dT[0][1])}.`);
 const R=roadmap();for(const [kk,n,pv,hint] of R){if(!msDone(kk)){out.push(`<span class="nxt">다음 단계 · ${n} ${Math.round(clamp(pv,0,1)*100)}%</span> ${esc(hint.split('. ')[0])}.`);break;}}
 return out;}
let narY=-1;function renderNar(force){const el=$('hNar');if(!el||!S)return;const now=performance.now();if(!force&&(now-narT<1500||S.years===narY))return;narY=S.years;narT=now;
 el.classList.toggle('closed',!narOpen);const L=narrate();const nb0=el.querySelector('.narb'),nsc=nb0?nb0.scrollTop:0;
 el.innerHTML=`<button type="button" class="nart" id="narT" aria-expanded="${narOpen}">이 행성은 지금 <span>${narOpen?'접기 ▴':'펼치기 ▾'}</span></button>${narOpen?`<div class="narb">${L.map(x=>`<p>${x}</p>`).join('')}</div>`:''}`;
 $('narT').onclick=()=>{narOpen=!narOpen;try{localStorage.setItem('evo-nar',narOpen?'1':'0');}catch(e){}renderNar(true);};if(narOpen){const nb=el.querySelector('.narb');glossify(nb);nb.scrollTop=nsc;}}
/* 중요한 순간: 자동으로 멈추고 설명 */
let autoPause=true;try{autoPause=localStorage.getItem('evo-autopause')!=='0';}catch(e){}
const EXPL={
 oxy:['산소 광합성의 시작','물을 쪼개 양분을 만들고 산소를 내놓는 생물이 퍼지기 시작했습니다.','지금까지의 광합성은 황화수소나 철을 썼지만, 물은 어디에나 있어서 이 방식이 훨씬 크게 번성할 수 있습니다. 이 생물들이 내놓은 산소가 결국 대기를 바꿉니다.','기록 탭에서 "산소" 그래프를 켜 두고 산소가 쌓이는 과정을 지켜보세요.'],
 tip_goe:['대산화 사건','대기 산소가 문턱을 넘었습니다. 이제 산소는 스스로 불어납니다.','산소를 먹어 치우던 화산 기체보다 산소가 많아지자 오존층이 생겨 산소가 더 오래 남습니다(양의 되먹임). 메탄이 산소와 반응해 사라지면서 온실효과가 약해져 행성이 식을 수 있습니다. 지구에서는 약 24억 년 전에 일어났고 이어서 긴 빙하기(휴로니안)가 왔습니다.','산소 호흡을 하는 생물이 유리해집니다. 빙하기에 대비해 기온을 지켜보세요.'],
 euk:['진핵세포의 등장','핵과 미토콘드리아를 가진 크고 복잡한 세포가 나타났습니다.','한 세포가 다른 세균을 삼켰는데 소화하지 않고 함께 살게 된 공생에서 시작됐습니다. 산소 호흡을 하는 미토콘드리아는 에너지를 크게 늘려 줘서, 이후 다세포 생물로 가는 길이 열립니다.','종 탭에서 진핵세포 종을 찾아보세요. 다음 단계는 다세포성입니다.'],
 multi:['다세포 생물의 등장','여러 세포가 역할을 나눠 한 몸을 이루는 생물이 나타났습니다.','세포가 분업하면 몸이 커지고 복잡한 기관이 생길 수 있습니다. 대신 큰 몸에는 산소가 많이 필요합니다.','산소 수준을 확인하세요. 몸 크기와 산소를 기록 탭에서 함께 비교해 보면 관계가 보입니다.'],
 pred:['최초의 포식자','다른 생물을 사냥해 먹는 생물이 나타났습니다.','먹고 먹히는 관계가 생기면 갑옷·속도·감각을 둘러싼 군비 경쟁이 시작됩니다. 지구의 캄브리아기 대폭발도 포식자의 등장과 깊이 관련 있습니다.','생태계 탭의 먹이 그물에서 누가 누구를 먹는지 볼 수 있습니다.'],
 land:['육지 진출','생명이 물 밖으로 올라왔습니다.','가장 먼저 오르는 것은 눈에 보이지 않는 미생물입니다. 지구에서도 약 32억 년 전 강가의 흙에 미생물이 얇은 막을 이루고 살았습니다. 뭍은 햇빛이 많고 경쟁자가 없지만, 마르고 자외선이 강합니다. 식물과 동물이 오르려면 훨씬 많은 준비가 더 필요합니다.','목표 탭의 로드맵에서 육상 식물까지 남은 단계를 확인하세요.'],
 plastid:['엽록체의 탄생','진핵세포가 삼킨 남세균을 소화하지 않고 몸 안에 살려 두었습니다.','광합성을 하는 진핵생물, 곧 조류와 식물은 모두 이런 공생에서 나왔습니다. 조류는 남세균보다 크고 뭉쳐서 빨리 가라앉아 유기물을 깊은 바다에 많이 묻고, 그만큼 산소가 대기에 남습니다.','기록 탭에서 산소가 다시 오르기 시작하는지 지켜보세요.'],
 lplant:['육상 식물','초록 식물이 땅을 덮기 시작했습니다.','물을 지키는 겉껍질과 물을 나르는 관을 갖춘 식물이 뿌리로 바위를 부숴 흙을 만듭니다. 풍화가 빨라져 CO₂가 줄고, 잘 썩지 않는 줄기가 땅에 묻히며 산소가 지금 수준까지 오릅니다. 지구에서는 약 4억 7천만 년 전의 일입니다.','생태계 탭의 "토양–식생"과 기록 탭의 산소·CO₂를 함께 보세요.'],
 lanim:['뭍의 동물','동물이 물을 떠나 뭍에 자리 잡았습니다.','먹을 식물과 흙이 생긴 뒤에야 동물이 올라올 수 있습니다. 물 밖에서는 몸이 마르지 않게 막고 무게를 받쳐야 합니다. 지구에서는 노래기 같은 절지동물이 약 4억 2천만 년 전에 먼저 자리 잡았고, 네발동물이 그 뒤를 따랐습니다.','종 탭에서 "육상"과 "동물형"을 눌러 보세요.'],
 big:['대형 생물의 등장','몸길이 1 m가 넘는 생물이 나타났습니다.','큰 몸은 포식자에게 강하고 에너지를 아껴 쓰지만(몸이 클수록 단위 무게당 대사가 느림), 번식이 느리고 대멸종에 약합니다.',''],
 smart:['지적 생명체의 등장','고도의 신경계를 가진 생물이 나타났습니다.','뇌는 에너지를 많이 먹지만 먹이를 더 잘 찾고 위험을 피하게 합니다. 사회성까지 갖추면 문명으로 이어질 수 있습니다.','목표 탭의 로드맵에서 문명까지 남은 조건을 확인하세요.'],
 civ:['문명의 탄생','지적이고 사회적인 종이 불을 다루고 문명을 세웠습니다.','이제 시간이 수천 년 단위로 흐릅니다. 문명은 기후를 바꾸고 전쟁·붕괴의 위험을 안고 있습니다.','문명 탭에서 발전 단계와 위험을 확인하세요.'],
 civ_multi:['여러 문명의 시대','한 행성에 두 개 이상의 문명이 함께 살게 되었습니다.','문명이 넓게 퍼지면 바다와 먼 거리가 말과 풍습을 갈라놓아 따로 독립합니다. 서로 만난 문명들은 우호를 맺어 기술을 나누고 동맹이 되기도 하지만, 국경이 길고 공격성이 높으면 전쟁으로 번집니다.','문명 탭에서 문명마다의 외교 관계를 볼 수 있습니다. 지도의 선은 빨강이 교전, 초록이 동맹, 파랑 점선이 우호, 주황 점이 단절, 굵은 보라가 종속 관계입니다.'],
 civ_sub:['종속국의 등장','한 문명이 다른 문명 아래에 들어갔습니다.','피보호국은 스스로 다스리면서 종주국의 보호를 받습니다. 괴뢰국은 외교와 전쟁을 종주국이 정하고 조공을 바칩니다. 종속국의 기술은 모두 종주국에 넘어가서, 종속국의 시대가 앞서면 종주국도 따라갑니다. 종주국은 기술을 나눠 주지 않을 수도 있습니다. 시간이 지나면 피보호국이 괴뢰국으로, 괴뢰국이 합병으로 이어질 수 있고, 종주국이 약해지거나 사이가 나빠지면 독립하거나 독립 전쟁이 벌어집니다.','문명 탭의 목록에서 종속국은 종주국 바로 아래에 나오고, 접거나 펼 수 있습니다.'],
 civ_war:['문명 사이의 전쟁','사이가 나빠진 두 문명이 싸우기 시작했습니다.','인구와 기술, 동맹의 힘이 약한 쪽이 더 많은 개체군과 국경의 땅을 잃습니다. 차이가 크면 합병되거나 괴뢰국·피보호국이 되고, 핵무기를 가진 문명끼리는 함께 무너질 수도 있습니다.','개입 탭의 "평화 조약"으로 고른 문명의 전쟁을 끝낼 수 있습니다.'],
 tip_hot:['폭주 온실','바다가 모두 사라졌습니다.','더워지면 수증기가 늘고, 수증기가 열을 가둬 더 더워지는 양의 되먹임입니다. 들어오는 햇빛이 행성이 내보낼 수 있는 열의 한계를 넘으면 바다가 끓을 때까지 멈추지 않습니다. 물이 자외선에 쪼개져 우주로 달아나므로 되돌릴 수 없습니다. 금성이 겪었다고 추정하는 일입니다.','다음에는 피드백 탭에서 폭주 온실까지 남은 햇빛을 지켜보다가, 온실기체를 줄이거나 구름을 늘려 보세요.'],
 snow:['티핑포인트: 눈덩이 행성','표면 대부분이 얼어붙었습니다.','얼음이 햇빛을 반사해 더 추워지는 양의 되먹임이 문턱을 넘었습니다. 처음 밝기로 돌아와도 녹지 않습니다. 풍화가 멈춘 사이 화산 CO₂가 수백만 년 동안 쌓여야 녹습니다. 지구도 약 7억 년 전에 이런 시기를 겪었습니다.','개입 탭의 "메탄 분출"이나 "온난화" 사건으로 녹이는 것을 도울 수 있습니다.'],
 mass:['대멸종','짧은 시간에 동물의 지역 집단이 절반 넘게 사라졌습니다.','대멸종은 비극이지만 빈자리를 남겨, 살아남은 생물들이 빠르게 다양해지는 계기가 됩니다(공룡이 사라진 뒤 포유류처럼).','사건 탭에서 원인을 확인하고, 생태계 탭에서 회복력을 지켜보세요.'],
 tip_green:['육지 녹화','식물과 토양이 서로를 키우는 체계가 자리 잡았습니다.','식물이 흙을 만들고 흙이 식물을 키우는 양의 되먹임입니다. 뿌리가 암석 풍화를 빠르게 해 CO₂가 줄고 행성이 식습니다.','기록 탭에서 "토양 · CO₂ · 기온" 조합을 눌러 보세요.'],
 tip_desert:['사막화','식생이 무너지자 흙이 씻겨 나갔습니다.','흙이 없으면 식물이 절반의 힘밖에 못 내 다시 자리 잡기 어렵습니다. 조건이 문턱보다 훨씬 좋아져야 회복됩니다(이력 현상).','온화한 기후나 영양분 대방출 같은 이로운 사건이 회복을 돕습니다.'],
 tip_eux:['해양 황화','바다가 산소를 잃고 황화수소로 가득 찼습니다.','황산염 환원균이 만든 황화수소가 산소를 더 빼앗아 스스로 지속됩니다. 산소 호흡을 하는 바다 생물이 크게 고통받습니다. 페름기 말 대멸종의 유력한 원인입니다.','산소를 늘리고 온난화를 줄이면 회복이 빨라집니다.'],
 tip_col:['생태계 붕괴','기능 그룹이 무너져 영양분 순환이 끊겼습니다.','분해자와 생산자가 줄면 영양분이 순환하지 못해 다시 생산자가 줄어듭니다. 회복에는 수천만 년이 걸릴 수 있습니다.','생산자·분해자를 살리는 개입이 회복을 앞당깁니다.']};
function showExplain(e){const X=EXPL[e.key];if(!X)return;S.seenKey=S.seenKey||{};S.seenKey[e.key]=1;
 openSheet(`<div class="dectag">중요한 순간 · ${esc(E.fmtYears(e.y))}</div><h2 class="np">${X[0]}</h2><p class="sdesc">${X[1]}</p><h4>왜 중요할까</h4><p>${X[2]}</p>${X[3]?`<h4>해볼 것</h4><p>${X[3]}</p>`:''}
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center"><button class="btn pri" id="exGo">계속 보기</button><label class="chk"><input type="checkbox" id="exOff"> 이런 순간에 멈추지 않기</label></div>`,
 sh=>{glossify(sh);sh.querySelector('#exGo').onclick=()=>{if(sh.querySelector('#exOff').checked)setAutoPause(false);closeSheet();running=true;updPlay();};});}
function setAutoPause(v){autoPause=v;try{localStorage.setItem('evo-autopause',v?'1':'0');}catch(e){}for(const id of ['apT','apT2']){const c=$(id);if(c)c.checked=v;}}
$('apT').checked=autoPause;$('apT2').checked=autoPause;$('apT').onchange=()=>setAutoPause($('apT').checked);$('apT2').onchange=()=>setAutoPause($('apT2').checked);
function checkExplain(evs){if(!autoPause||window.__GVIEW||window.__GNOPAUSE||tourI>=0||!S||!$('sheetbg').hidden)return;S.seenKey=S.seenKey||{};for(const e of evs)if(e.key&&EXPL[e.key]&&!S.seenKey[e.key]){running=false;updPlay();renderHUD();renderNar(true);showExplain(e);return;}}
{const _r=renderStage;renderStage=function(){_r.apply(this,arguments);try{glossify($('stage'));}catch(e){}};}

/* ================= 진화 도우미(헬퍼): 소환하는 작은 조언 카드 ================= */
const HLP={open:false,min:false,sig:'',dis:new Set(),ff:null,pos:null};
try{const v=JSON.parse(localStorage.getItem('evo-hlp')||'null');if(v){HLP.pos=v.pos||null;HLP.min=!!v.min;}}catch(e){}
const hlpSave=()=>{try{localStorage.setItem('evo-hlp',JSON.stringify({pos:HLP.pos,min:HLP.min}));}catch(e){}};
const STRESS_GENE={temp:'topt',ph:'phopt',salt:'saltopt',rad:'radres',oxy:'o2tol',o2need:'size',grav:'skeleton',hab:'habitat',size:'cell'};
function gName(k){return G[GI[k]]?G[GI[k]].n:k;}
function hlpGo(k){if(!$('setup').hidden){goTarget(k);}}
function hlpTab(t){setTab(t);const sd=$('side');if(sd&&window.innerWidth<1000)sd.scrollIntoView({behavior:'smooth',block:'start'});}
function hlpFF(k,name){if(!S)return;HLP.ff={k,name,prev:speedIdx,until:S.years+3e9};speedIdx=SPEEDS.length-1;$('speed').value=speedIdx;running=true;updPlay();updSpd();HLP.sig='';hlpTick();}
function ffDone(){const f=HLP.ff;if(!f||!S)return;const reached=msDone(f.k);
 if(reached||S.years>f.until||S.over||!S.agents.length){speedIdx=f.prev;$('speed').value=speedIdx;updSpd();HLP.ff=null;if(!reached&&S.agents.length)toast({kind:'ms',y:S.years,text:`${f.name}까지 30억 년을 빨리 돌렸지만 아직 일어나지 않았습니다 — 진화는 정해진 순서가 없습니다`});HLP.sig='';}}
/* 설정 화면 조언 */
function hlpSetup(){const out=[];const st=cfg.star,pl=cfg.planet,sm=cfg.sim;const d=typeof diag!=='undefined'?diag:null;
 const life=d&&d.s&&d.s.starB?Math.max(0,d.s.starB.tau-st.age0)*1e9:10*Math.pow(st.mass,-2.5)*1e9;
 if(d&&d.s&&d.s.star.phase!=='주계열'){const b=d.s.starB;out.push({id:'s_dead',lv:'bad',st:0,t:d.s.star.sn?'별이 이미 초신성으로 터졌습니다':'별이 이미 주계열을 벗어났습니다',x:`생명이 시작될 때의 별 나이(${fmtGyr(st.age0)})가 이 별의 수명(${fmtGyr(b.tau)})보다 깁니다. 나이를 줄이세요.`,b:[['별 나이로',()=>hlpGo('star.age0')]]});}
 else if(life<4e9)out.push({id:'s_life',lv:'warn',st:0,t:'별의 수명이 짧습니다',x:`질량 ${fx(st.mass,1)} M☉ 별은 앞으로 약 ${E.fmtYears(life)} 뒤에 수명을 다합니다. 지구에서 복잡한 생명이 나오기까지 약 40억 년이 걸렸습니다.`,b:[['별 질량으로',()=>hlpGo('star.mass')]]});
 if(st.flare>0.5)out.push({id:'s_flare',lv:'warn',st:0,t:'플레어가 강한 별입니다',x:'갑작스러운 자외선·입자 폭발이 잦습니다. 방사선 내성을 높이거나, 물이 방사선을 막는 깊은 물에서 시작하게 하세요. 자기장과 두꺼운 대기도 도움이 됩니다.',b:[['방사선 내성으로',()=>hlpGo('radres')],['행성 자기장으로',()=>hlpGo('planet.mag')]]});
 if(st.mass<0.5&&!pl.lock)out.push({id:'s_lock',lv:'info',st:0,t:'어두운 별 가까이는 조석 고정되기 쉽습니다',x:'작은 별의 서식 가능 영역은 아주 가까워서, 실제로는 행성이 한쪽 면만 별을 향하게 됩니다. 행성 단계에서 조석 고정을 켜면 더 현실적입니다.',b:[['조석 고정으로',()=>hlpGo('planet.lock')]]});
 if(pl.ocean<=0)out.push({id:'p_ocean',lv:'bad',st:1,t:'바다가 없습니다',x:'생명은 액체 물에서 시작합니다. 바다 면적을 조금이라도 늘리세요.',b:[['바다 면적으로',()=>hlpGo('planet.ocean')]]});
 if(d&&d.s){const Ts=d.s.clim.Ts-273.15;
  if(d.s.evap)out.push({id:'p_evap',lv:'bad',st:1,t:'바다가 끓고 있습니다',x:`표면이 너무 뜨거워 물이 증발합니다(폭주 온실). 별에서 더 멀리 두거나 CO₂를 줄이세요.`,b:[['궤도 반지름으로',()=>hlpGo('planet.a')],['CO₂로',()=>hlpGo('planet.co2')]]});
  else if(Ts>70)out.push({id:'p_hot',lv:'warn',st:1,t:`표면 평균 ${fx(Ts,0)}°C로 뜨겁습니다`,x:'고온성 미생물은 살 수 있지만 진핵세포는 약 60°C를 넘으면 살기 어렵습니다. 궤도를 멀리 하거나 온실기체를 줄이면 복잡한 생명에게 유리합니다.',b:[['궤도 반지름으로',()=>hlpGo('planet.a')]]});
  else if(Ts<-15)out.push({id:'p_cold',lv:'warn',st:1,t:`표면 평균 ${fx(Ts,0)}°C로 얼어붙기 쉽습니다`,x:'얼음은 햇빛을 반사해 더 추워지게 합니다(알베도 되먹임). 별에 가깝게 두거나 CO₂·메탄을 늘리세요.',b:[['궤도 반지름으로',()=>hlpGo('planet.a')],['CO₂로',()=>hlpGo('planet.co2')]]});
  if(pl.pres<0.05)out.push({id:'p_pres',lv:'warn',st:1,t:'대기가 아주 얇습니다',x:'기압이 낮으면 물이 쉽게 끓고 운석과 방사선을 막지 못합니다.',b:[['기압으로',()=>hlpGo('planet.pres')]]});
  // 유전체
  const parts=Object.entries(d.parts).filter(([k,v])=>v>0.15&&STRESS_GENE[k]).sort((a,b)=>b[1]-a[1]);
  const ok=(d.via>0.6&&d.net>0.045&&d.viable>0.08)||!!(d.tlEscort&&d.tlEscort.ok&&d.via>0.6);
  if(parts.length&&!ok){const [k]=parts[0];const gk=STRESS_GENE[k];let x=`첫 생물에게 가장 큰 부담은 ${E.SNAMES[k]}입니다.`;
   if(k==='temp')x+=` 가장 살기 좋은 곳의 온도는 ${fx(d.s.cell.T[d.best]-273.15,0)}°C인데, 최적 온도는 ${fmtGene(GI.topt,d.ph.V.topt)}입니다.`;
   out.push({id:'g_'+k,lv:'bad',st:2,t:`부담: ${E.SNAMES[k]}`,x:x+` "${gName(gk)}" 유전자를 조정해 보세요.`,b:[[`${gName(gk)}(으)로`,()=>hlpGo(gk)]]});}
  if(d.net<0&&!d.tlEscort){const V=d.ph.V,ph=d.ph;let x='얻는 에너지보다 쓰는 에너지가 많습니다.',bt=[['광합성 비중으로',()=>hlpGo('photo')]];
   if(ph.wP>0.4&&V.depth>0.6){x+=' 깊은 물을 좋아하는데 광합성 비중이 높습니다 — 빛은 깊이 들어가지 못합니다.';bt=[['수심 선호로',()=>hlpGo('depth')],['화학합성 비중으로',()=>hlpGo('chemo')]];}
   else if(ph.wC>0.4&&V.depth<0.4){x+=' 화학합성은 깊은 해저 열수구 근처에서 잘 됩니다.';bt=[['수심 선호로',()=>hlpGo('depth')]];}
   else if(ph.wP>0.4)x+=' 이 별빛에 맞는 색소 파장을 고르면 광합성 효율이 오릅니다.',bt.push(['색소 파장으로',()=>hlpGo('pigment')]);
   out.push({id:'g_energy',lv:'bad',st:2,t:'에너지 적자',x,b:bt});}
  if(ok)out.push({id:'g_ok',lv:'good',st:2,t:'첫 생물이 살아남을 수 있습니다',x:sm.autoSeed?'시작할 때 미리 돌려 보고, 첫 생명이 자리를 잡는 시드로 시작합니다.':'시드 자동 찾기가 꺼져 있어, 지형과 운에 따라 처음에 멸종할 수도 있습니다.',b:[]});
  if(d.ph.V.size>0.01)out.push({id:'g_big',lv:'warn',st:2,t:'처음부터 몸이 큽니다',x:'초기 행성에는 산소가 거의 없어 큰 몸은 숨을 쉬기 어렵습니다. 지구의 첫 생명은 수 µm의 미생물이었습니다.',b:[['몸 크기로',()=>hlpGo('size')]]});
  if(d.ph.V.neural>0.4)out.push({id:'g_neur',lv:'info',st:2,t:'처음부터 신경이 복잡합니다',x:'신경은 유지비가 커서 먹이가 적은 초기에는 손해입니다. 자연선택이 줄여 버릴 가능성이 큽니다.',b:[['신경 복잡도로',()=>hlpGo('neural')]]});}
 if(!sm.autoSeed)out.push({id:'m_seed',lv:'warn',st:3,t:'시드 자동 찾기가 꺼져 있습니다',x:'켜 두면 시작 전에 미리 돌려 보고 첫 생명이 번성하는 시드로 시작합니다.',b:[]});
 if(sm.tick>1.55e6)out.push({id:'m_tick',lv:'warn',st:3,t:'한 단계가 깁니다',x:'150만 년을 넘으면 진화가 실제보다 늦어지고 종 수가 많게 나오며, 대멸종 뒤의 회복 같은 짧은 일을 놓칩니다. 지구의 역사와 맞춰 본 값은 100만 년입니다.',b:[]});
 if(sm.cap<900)out.push({id:'m_cap',lv:'info',st:3,t:'최대 개체군 수가 적습니다',x:'개체군이 적으면 종 다양성과 복잡한 진화가 줄어듭니다. 대신 빠릅니다.',b:[]});
 const TIPS=['별 고르기: 태양보다 무거운 별은 밝지만 빨리 죽고, 가벼운 별은 오래 살지만 어둡고 플레어가 강합니다. 위쪽 프리셋으로 여러 별을 바로 골라 볼 수 있습니다.','행성 고르기: 기온을 가장 크게 좌우하는 것은 궤도 반지름, 그다음은 CO₂ 같은 온실기체입니다. 값을 바꾸면 아래 요약에서 표면 기온이 바로 바뀝니다.','첫 생물 설계: 처음 생물은 작고 단순할수록 살아남기 쉽습니다. 판정 칸이 생존 가능성과 고칠 방향을 알려 줍니다. 복잡한 형질은 진화에 맡겨 보세요.','시뮬레이션 설정: 한 단계 시간이 짧을수록 정밀하지만 느립니다. 처음에는 기본값을 추천합니다.'];
 out.push({id:'tip_'+step,lv:'info',st:step,t:['항성 단계','행성 단계','유전체 단계','시뮬레이션 단계'][step]+' 팁',x:TIPS[step],b:[]});
 // 지금 보고 있는 단계의 조언을 먼저
 out.sort((a,b)=>(a.id.startsWith('tip_')?1:0)-(b.id.startsWith('tip_')?1:0)||(a.st===step?0:1)-(b.st===step?0:1)||LVO[a.lv]-LVO[b.lv]);return out;}
const LVO={bad:0,warn:1,tip:1,good:2,info:3};
/* 시뮬레이션 화면 조언 */
function hlpSim(){const o=hlpSim0();damHelp(o);return o;}
function hlpSim0(){const out=[];if(!S)return out;const T=S.tip,F=S.fx;
 if(S.over||!S.agents.length){out.push({id:'x_dead',lv:'bad',t:'생명이 모두 사라졌습니다',x:S.over&&S.over.text?S.over.text:'개체군이 남지 않았습니다.',b:[['다시 시작',()=>$('bRestart').click()],['설정 고치기',()=>$('bSetup').click()]]});return out;}
 if(S.pending)out.push({id:'x_dec',lv:'info',t:'결정을 기다리고 있습니다',x:'선택을 마쳐야 시간이 다시 흐릅니다.',b:[]});
 else if(!running&&$('sheetbg').hidden)out.push({id:'x_pause',lv:'info',t:'멈춰 있습니다',x:'재생을 누르거나 +1로 한 단계씩 볼 수 있습니다.',b:[['재생',()=>{running=true;updPlay();}]]});
 if(HLP.ff)out.push({id:'x_ff',lv:'info',t:`${HLP.ff.name}까지 빨리 가는 중`,x:'최고 속도로 돌리고 있습니다. 일어나면 원래 속도로 돌아갑니다.',b:[['그만',()=>{HLP.ff.until=-1;ffDone();}]]});
 // 급감
 const h=S.hist,b0=h[h.length-1],a0=histAgo(5e7);
 if(a0&&b0&&a0!==b0&&b0.n<a0.n*0.6&&a0.n>40){const parts={},m=Math.min(80,S.agents.length);for(let i=0;i<m;i++){const a=S.agents[Math.floor(i*S.agents.length/m)];const p={};E.stressAt(a.ph,S,a.c,p);for(const q in p)parts[q]=(parts[q]||0)+p[q]/m;}
  const top=Object.entries(parts).filter(([q])=>E.SNAMES[q]).sort((x,y)=>y[1]-x[1])[0];
  out.push({id:'x_crash',lv:'bad',t:'개체군이 빠르게 줄고 있습니다',x:`최근 5천만 년 동안 ${Math.round((1-b0.n/a0.n)*100)}% 줄었습니다.${top?` 가장 큰 압박은 ${E.SNAMES[top[0]]}입니다.`:''}`,b:[['생태계 탭',()=>hlpTab('eco')],['개입 탭',()=>hlpTab('act')]]});}
 // 티핑포인트
 const rk=E.tipRisk(S),TN={cold:'눈덩이 행성',hot:'폭주 온실',soil:'사막화',eux:'해양 황화',col:'생태계 붕괴'};
 for(const k of ['hot','cold','eux','col','soil']){const r=rk[k];if(r.on)out.push({id:'t_on_'+k,lv:'tip',t:`${TN[k]} 상태입니다`,x:{cold:'얼음이 햇빛을 반사해 스스로 유지됩니다. 화산 CO₂가 쌓이면 녹지만 오래 걸립니다. 메탄 분출이나 온난화 사건으로 도울 수 있습니다.',hot:'바다가 끓어 사라졌고, 물이 우주로 달아나 되돌릴 수 없습니다.',eux:'산소를 늘리고 온난화·영양분 유입을 줄이면 회복이 빨라집니다. 넘어간 문턱보다 훨씬 좋은 조건이 필요합니다.',col:'생산자와 분해자를 살리면 영양분 순환이 다시 이어집니다. 회복력은 수천만 년에 걸쳐 천천히 돌아옵니다.',soil:'온화한 기후나 영양분 대방출 같은 이로운 사건이 식물이 다시 자리 잡도록 돕습니다.'}[k],b:[['피드백 탭',()=>hlpTab('fb')],['개입 탭',()=>hlpTab('act')]]});
  else if(r.v>0.6)out.push({id:'t_risk_'+k,lv:'warn',t:`${TN[k]} 티핑포인트에 다가가는 중 (${Math.round(Math.min(1,r.v)*100)}%)`,x:({cold:'얼음이 스스로 번지기 직전입니다. 온실기체를 늘리면 멀어집니다. ',hot:'수증기가 스스로 열을 가두기 직전입니다. 온실기체를 줄이거나 구름을 늘리면 멀어집니다. '}[k]||'')+'넘으면 스스로 굴러가 되돌리기 어렵습니다. 피드백 탭의 그림에서 지금 위치를 볼 수 있습니다.',b:[['피드백 탭',()=>hlpTab('fb')]]});}
 if(S.clim.ice>0.8&&!rk.cold.on)out.push({id:'x_snow',lv:'warn',t:'행성이 거의 얼어붙었습니다',x:'얼음이 햇빛을 반사해 스스로 유지됩니다. 화산 CO₂가 쌓이면 녹지만 수백만 년이 걸립니다. 메탄 분출이나 온난화 사건으로 도울 수 있습니다.',b:[['개입 탭',()=>hlpTab('act')]]});
 else if(S.clim.Ts-273.15>60)out.push({id:'x_hot',lv:'warn',t:'행성이 매우 뜨겁습니다',x:`표면 평균 ${fx(S.clim.Ts-273.15,0)}°C. 별이 나이 들며 밝아지는 중일 수 있습니다. 빙하기·냉각 사건이나 온도 내성 강화가 도움이 됩니다.`,b:[['개입 탭',()=>hlpTab('act')]]});
 for(const k of ['dust','cold','heat','anox','acid','uv']){if(F[k]>0.3){out.push({id:'f_'+k,lv:'info',t:`${E.FXN[k][0]} 진행 중`,x:`세기 ${Math.round(F[k]*100)}% · 약 ${E.fmtYears(E.fxLeft(k,F[k]))} 뒤 사라집니다. 화면 위쪽 칩에서도 볼 수 있습니다.`,b:[]});break;}}
 // 다음 볼거리
 const R=roadmap();for(const [k,n,pv,hint] of R){if(msDone(k))continue;
  out.push({id:'n_'+k,lv:'info',t:`다음 볼거리: ${n} (${Math.min(90,Math.floor(clamp(pv,0,1)*10)*10)}%)`,x:hint,b:HLP.ff?[['로드맵',()=>hlpTab('goals')]]:[['거기까지 빨리 가기',()=>hlpFF(k,n)],['로드맵',()=>hlpTab('goals')]]});break;}
 if(S.civ){const c=S.civ;out.push({id:'c_civ',lv:'info',t:`${c.name} · ${E.CIV_ST[c.stage].n}${S.civs.length>1?` 외 ${S.civs.length-1}개 문명`:''}`,x:'문명은 기후를 바꾸고 전쟁·붕괴의 위험을 안고 있습니다. 중요한 선택은 결정 창으로 물어봅니다.',b:[['문명 탭',()=>hlpTab('civ')]]});}
 if(S.cfg.power&&S.power>=E.POWER_MAX-0.5)out.push({id:'x_pow',lv:'info',t:'신의 힘이 가득 찼습니다',x:`${E.POWER_MAX} / ${E.POWER_MAX} — 가득 차면 더 쌓이지 않습니다. 이로운 사건이나 유전자 조작에 써 보세요.`,b:[['개입 탭',()=>hlpTab('act')]]});
 const c=CH(S.cfg.ch);if(c&&!S.chRes){const left=c.limit-S.years;if(left<c.limit*0.25)out.push({id:'x_ch',lv:'warn',t:`도전 과제 남은 시간 ${E.fmtYears(Math.max(0,left))}`,x:c.g,b:[['목표 탭',()=>hlpTab('goals')]]});}
 out.sort((a,b)=>LVO[a.lv]-LVO[b.lv]);return out;}
function hlpTick(){ffDone();const el=$('hlp');if(!el||HLP.drag)return;if(!HLP.open||tourI>=0){el.hidden=true;return;}el.hidden=false;
 const onSetup=!$('setup').hidden;const list=(onSetup?hlpSetup():hlpSim());
 const ids=new Set(list.map(a=>a.id));for(const d of [...HLP.dis])if(!ids.has(d))HLP.dis.delete(d);
 const show=list.filter(a=>!HLP.dis.has(a.id)).slice(0,3);
 const sig=(onSetup?'s':'m')+HLP.min+show.map(a=>a.id+a.t+a.x).join('|');if(sig===HLP.sig)return;HLP.sig=sig;
 el.classList.toggle('min',HLP.min);
 el.innerHTML=`<div class="hlph" id="hlpH" title="끌어서 옮기기 · 설정 화면에서 제목을 두 번 누르면 유전체 맞춤 · 빈 곳을 두 번 누르면 제자리로"><span class="hlpd"></span><b>진화 도우미</b><span class="mut">${onSetup?'설정 조언':'관찰 조언'}${HLP.min&&show.length?` · ${show.length}`:''}</span><button type="button" class="hlpbt" id="hlpMin" aria-label="${HLP.min?'펼치기':'접기'}">${HLP.min?'＋':'—'}</button><button type="button" class="hlpbt" id="hlpX" aria-label="도우미 닫기">×</button></div>
 ${HLP.min?'':`<div class="hlpb">${show.length?show.map(a=>`<div class="hi ${a.lv}" data-id="${a.id}"><div class="hit"><b>${esc(a.t)}</b><button type="button" class="hx" data-x="${a.id}" aria-label="이 조언 숨기기">×</button></div><p>${esc(a.x)}</p>${a.b&&a.b.length?`<div class="hib">${a.b.map((bb,i)=>`<button type="button" class="btn sm" data-b="${a.id}:${i}">${esc(bb[0])}</button>`).join('')}</div>`:''}</div>`).join(''):'<p class="mut" style="margin:4px 0">지금은 특별히 알려 줄 것이 없습니다. 상황이 바뀌면 조용히 알려 드릴게요.</p>'}</div>`}`;
 const map={};show.forEach(a=>map[a.id]=a);
 el.querySelectorAll('[data-b]').forEach(bt=>bt.onclick=()=>{const [id,i]=bt.dataset.b.split(':');const a=map[id];if(a&&a.b[+i])a.b[+i][1]();HLP.sig='';setTimeout(hlpTick,50);});
 el.querySelectorAll('[data-x]').forEach(bt=>bt.onclick=()=>{HLP.dis.add(bt.dataset.x);HLP.sig='';hlpTick();});
 $('hlpMin').onclick=()=>{HLP.min=!HLP.min;hlpSave();HLP.sig='';hlpTick();};$('hlpX').onclick=()=>hlpShow(false);
 try{glossify(el.querySelector('.hlpb'));}catch(e){}
 hlpPlace();hlpDrag();}
function hlpPlace(){const el=$('hlp');if(!el)return;if(HLP.pos){const w=el.offsetWidth,h=el.offsetHeight;el.style.left=clamp(HLP.pos.x,4,window.innerWidth-w-4)+'px';el.style.top=clamp(HLP.pos.y,4,window.innerHeight-Math.min(h,60)-4)+'px';el.style.bottom='auto';}else{el.style.left='';el.style.top='';el.style.bottom='';}}
function hlpDrag(){const hd=$('hlpH'),el=$('hlp');if(!hd)return;let st=null;
 hd.onpointerdown=e=>{if(e.target.closest('button'))return;const r=el.getBoundingClientRect();st={dx:e.clientX-r.left,dy:e.clientY-r.top,id:e.pointerId,moved:false};HLP.drag=true;hd.setPointerCapture(e.pointerId);};
 hd.onpointermove=e=>{if(!st)return;const x=e.clientX-st.dx,y=e.clientY-st.dy;if(Math.abs(x-el.offsetLeft)+Math.abs(y-el.offsetTop)>2)st.moved=true;HLP.pos={x,y};hlpPlace();};
 hd.onpointerup=hd.onpointercancel=()=>{if(st&&st.moved)hlpSave();st=null;HLP.drag=false;};
 hd.ondblclick=e=>{if(e.target.closest('button'))return;HLP.pos=null;hlpSave();hlpPlace();};}
function hlpShow(v){HLP.open=v==null?!HLP.open:v;HLP.sig='';document.querySelectorAll('.bHelp').forEach(b=>b.classList.toggle('on',HLP.open));if(HLP.open&&HLP.min){HLP.min=false;hlpSave();}hlpTick();}
document.querySelectorAll('.bHelp').forEach(b=>b.onclick=()=>hlpShow());
setInterval(hlpTick,1000);window.addEventListener('resize',hlpPlace);

/* ================= 튜토리얼 ================= */
let tourI=-1,tourTimer=0,tourSaved=null;
const TUT_CFG=()=>{const c=defaultCfg();c.sim.seed=2026;c.sim.evo=1.6;c.sim.events=1;c.sim.impact=0.4;c.genome=genomeFromPreset(GENOME_PRE[0][1]);return c;};
let tourSp=null;const TOP_SP=()=>S.alive.map(i=>S.species[i]).sort((a,b)=>b.n-a.n)[0],TOUR_SP=()=>tourSp&&S&&S.species[tourSp.id]===tourSp?tourSp:(tourSp=TOP_SP());
const TOUR=[
 /* ── 0부 · 시작 ── */
 {page:'setup',pre:()=>goStep(0),sel:null,t:'생명 진화 시뮬레이션에 오신 것을 환영합니다',h:'모항성과 행성을 직접 고르고, 최초 생명체의 유전체를 써 넣은 뒤, 수십억 년 동안 어떻게 진화하는지 관측하는 시뮬레이션입니다.<br><br>이 튜토리얼은 <b>예시 행성</b>(태양형 별 + 원시 지구형 행성 + 원시 바다 미생물)을 만들어 <b>① 설정 네 단계 → ② 관측 화면 → ③ 옆 패널의 탭들 → ④ 엔딩</b> 순서로 한 곳씩 짚습니다. 노란 테두리가 지금 설명하는 곳이고, 그 안은 직접 눌러 봐도 됩니다.<br><br>지금 설정은 잠시 보관했다가 끝날 때 되돌릴 수 있습니다.'},
 {page:'setup',pre:()=>goStep(0),sel:'#modes',t:'자유 실험과 도전 과제',h:'<b>자유 실험</b>은 항성·행성·유전체를 마음대로 정하는 모드입니다. 옆의 <b>도전 과제 7개</b>는 목표와 제한 시간이 있고, ★ 개수가 난이도입니다. 첫걸음(30억 년 안에 다세포 생물)부터 별을 향하여(50억 년 안에 항성 간 문명)까지 있습니다.<br><br>도전 중에는 항성·행성이 고정되고, 원핵 단세포에서 출발하며, 시뮬레이션 설정은 표준값으로 잠기고, 유전자 직접 편집도 한 번에 조금씩만 됩니다. 남은 시간과 성공·실패는 관측 화면의 <b>목표</b> 탭에 나옵니다.'},
 {page:'setup',pre:()=>goStep(0),sel:'#bHelp',t:'도우미와 유전체 맞춤',h:'<b>도우미</b>를 누르면 작은 조언 카드가 뜹니다. 설정 중에는 첫 생명이 살아남지 못할 이유와, 고쳐야 할 칸으로 바로 가는 버튼을 알려 줍니다. 카드는 머리를 끌어 옮기고 —로 접습니다(튜토리얼 중에는 잠시 숨겨집니다).<br><br>설정 화면에서 <b>도우미 버튼(또는 카드 제목)을 두 번 누르면</b> <b>유전체 맞춤</b> 창이 열립니다. 풀·나무·해초·물고기·곤충·늑대·영장류처럼 이 시뮬레이션에서 만들 수 있는 생물 36가지 중 하나를 고르면 첫 생명이 그 생물이 됩니다. 위쪽 스위치 ① <b>문명 지능</b>은 문명이 생길 만큼 뇌·사회성·몸집을 올리고, ② <b>환경까지 최적화</b>는 그 생물이 살기 좋게 별·궤도·대기·바다를 바꿉니다. 동물처럼 남을 먹고 사는 생물은 원시 생산자가 먼저 퍼진 뒤에 도착합니다.'},
 {page:'setup',pre:()=>goStep(0),sel:'#steps',t:'설정은 네 단계',h:'<b>항성 → 행성 → 유전체 → 시뮬레이션</b> 순서로 정합니다. 위쪽 탭이나 아래 <b>이전·다음</b>으로 오가고, 어느 단계에서든 <b>생명 탄생</b>을 누르면 바로 시작합니다. 아래 가운데에는 지금 설정의 요약이 나오고, 설정은 이 브라우저에 자동 저장됩니다.'},
 /* ── 1단계 · 항성 ── */
 {page:'setup',pre:()=>goStep(0),sel:'#grpStarPre',t:'1단계 · 항성 고르기',h:'프리셋 7개(태양형 G2V, 주황 왜성 K, 적색 왜성 M, 초저온 왜성, 황백색 F형, 백색 A형, 청백색 B형)로 별의 종류를 고릅니다.<br><br>별의 <b>질량</b>이 거의 모든 것을 정합니다. 광도는 대략 L ∝ M⁴라서 질량이 2배면 약 16배 밝고, 수명(≈ 100억 년 × M/L)은 그만큼 짧아집니다. 청백색 B형은 수천만 년 만에 죽어 진화할 시간이 부족하고, 적색왜성은 수천억 년을 살지만 어둡고 붉으며 플레어가 잦습니다.'},
 {page:'setup',pre:()=>goStep(0),sel:'#ctrls > .grp:nth-child(2)',t:'항성의 네 가지 성질',h:'<b>질량</b>, <b>생명이 시작될 때 별의 나이</b>(젊은 별은 어둡고 늙을수록 밝아집니다. 태양도 처음엔 지금의 약 70%였습니다), <b>금속 함량 [Fe/H]</b>(무거운 원소가 많을수록 열수구의 화학에너지가 늘어납니다), <b>플레어 활동</b>(갑작스러운 자외선·입자 폭발. 질량을 바꾸면 자동으로 맞춰집니다)입니다.<br><br>제목 옆 <b>극한 환경 잠금해제</b>를 켜면 정상 범위를 넘는 값(예: 별 질량 0.075~150 M☉)을 슬라이더나 숫자 칸에 직접 넣을 수 있습니다. 범위만 넓어지고 계산은 그대로라서, 8 M☉보다 무거운 별은 초신성으로 터집니다. 행성·유전체 단계에도 같은 체크가 있습니다.'},
 {page:'setup',pre:()=>goStep(0),sel:'#prev',t:'별빛 스펙트럼과 생명 가능 지대',h:'위 그림은 별빛의 <b>색깔별 광자 수</b>입니다. 초록 세로선이 첫 생명의 광합성 색소가 흡수하는 파장인데, 별빛이 센 곳과 맞을수록 광합성 효율이 높습니다. 그래서 붉은 별 둘레에서는 적외선 쪽 색소가 유리합니다.<br><br>아래 띠는 거리(AU)이고, 초록 구간이 물이 액체로 있을 수 있는 <b>생명 가능 지대</b>, 흰 점이 행성입니다.'},
 {page:'setup',pre:()=>goStep(0),sel:'#p_star_mass',t:'요인 사이의 상호작용',h:'레버 아래 <b>↔ 칩</b>은 그 값과 서로 영향을 주고받는 다른 요인입니다. 예를 들어 별의 질량은 수명, 유리한 색소, 생명 가능 지대 거리, 플레어, 조석 고정과 얽혀 있습니다.<br><br>칩을 누르면 그 요인이 있는 곳으로 바로 이동합니다. 행성·유전자 설정에도 모두 있습니다.'},
 /* ── 2단계 · 행성 ── */
 {page:'setup',pre:()=>goStep(1),sel:'#prev',t:'2단계 · 행성 빚기',h:'돌아가는 행성이 지금 설정의 모습입니다. 바다·대륙·얼음이 보이고, 아래 수치에서 평균 기온, 끓는점, 얼음 면적, 자외선을 확인할 수 있습니다. 값을 바꾸면 곧바로 다시 그려집니다.'},
 {page:'setup',pre:()=>goStep(1),sel:'#ctrls > .grp:first-child',t:'행성 프리셋',h:'원시 지구형, 현재 지구형, 조석 고정 바다 행성, 슈퍼지구, 사막 행성, 얼음 바다 위성형, 금성형·화성형(가혹)의 8가지입니다. 프리셋은 지금 고른 별에 맞춰 거리를 자동으로 조정해서, 받는 빛이 그 행성다운 값이 되게 합니다.<br><br>고른 뒤에는 아래 네 묶음(궤도와 자전 · 행성 본체 · 대기 · 바다)에서 하나씩 바꿉니다.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl0',t:'궤도와 자전',h:'<b>궤도 반지름</b>이 받는 빛을 정합니다(거리의 제곱에 반비례). <b>생명 가능 지대 한가운데로</b> 버튼은 고른 별에 맞는 거리로 옮겨 줍니다. <b>이심률</b>이 크면 1년 동안 기온 차가 커지고, <b>자전축 기울기</b>는 계절을, <b>자전 주기</b>는 낮과 밤의 기온 차를 정합니다.<br><br>가벼운 별 가까이에서는 <b>조석 고정</b>이 되어 한쪽은 영원한 낮, 반대쪽은 영원한 밤이 되고, 그 경계(명암 경계선)가 살기 좋은 띠가 됩니다.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl1',t:'행성 본체',h:'<b>질량</b>은 중력을 정합니다. 중력이 크면 큰 육상 생물에게 튼튼한 골격이 필요하고, 대기를 붙잡는 힘도 커집니다. <b>자기장</b>은 별의 입자 방사선을 막아 대기를 지켜 주고, <b>화산·지각 활동</b>은 CO₂를 내놓으며 열수구 화학에너지를 만듭니다.<br><br><b>위성 조석 세기</b>는 밀물·썰물로 넓은 갯벌(조간대)을 만들어 물에서 뭍으로 올라가기 쉽게 하고, 자전축도 붙잡아 줍니다. 위성이 약하면 축이 흔들려 계절 차이가 커집니다.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl2',t:'대기: 총 기압 × 비율',h:'<b>지표 기압</b>은 기체 전체의 양이고, CO₂·메탄·산소는 그 총량을 나눠 갖는 <b>비율</b>입니다. 나머지는 질소가 자동으로 채워서 합이 늘 100%입니다. 각 기체 옆에 "21% · 0.21 bar"처럼 비율과 <b>부분 압력</b>(= 비율 × 총 기압)이 함께 나옵니다. 생물이 실제로 겪는 것은 부분 압력이라, 기압만 두 배로 올리면 산소 비율은 그대로여도 산소의 양은 두 배가 됩니다.<br><br>CO₂·메탄은 온실효과로 행성을 데웁니다. 시작한 뒤에는 화산이 CO₂를 내놓고 암석 풍화가 흡수해 기후가 스스로 조절되며, 산소가 쌓이면 메탄이 파괴되어 행성이 식기도 합니다. <b>구름양</b>은 빛을 반사해 행성을 식히지만 바닥에 닿는 빛도 줄입니다.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl3',t:'바다',h:'<b>바다 면적</b>, <b>염도</b>, <b>바다 pH</b>는 첫 생명의 최적 염도·pH와 맞아야 합니다.<br><br><b>녹은 철(Fe²⁺)</b>은 철을 먹는 화학합성 미생물의 에너지원이면서, 광합성이 내놓은 산소를 먼저 흡수해 줄무늬 철광층으로 가라앉힙니다. 그래서 바다의 철이 바닥나야 대기에 산소가 쌓이기 시작합니다(그 순간이 사건 기록에 남습니다). <b>인산염</b>은 생산자가 얼마나 자랄 수 있는지의 상한을 정하고, 너무 많으면 바다가 썩어 황화수소로 차는 \'해양 황화\' 위험이 커집니다.'},
 /* ── 3단계 · 유전체 ── */
 {page:'setup',pre:()=>goStep(2),sel:'#prev',t:'3단계 · 최초의 생명',h:'유전체에서 바로 그려진 생물의 모습과 설명입니다. 그 아래 판정 칸은 이 생물이 이 행성에서 <b>살아남을 수 있는지</b> 미리 계산해 줍니다. 위험하면 무엇을 고치면 좋을지 구체적으로 알려 줍니다.'},
 {page:'setup',pre:()=>goStep(2),sel:'#ctrls > .grp:first-child',t:'유전체 프리셋과 다섯 분류',h:'출발점 7가지(원시 바다 미생물, LUCA형 열수구 미생물, 시아노박테리아형, 극한 미생물, 원시 동물형, 육상 식물형, 무작위 유전체)를 고를 수 있습니다. 아래 색깔 칩은 형질 44개를 나눈 다섯 분류(대사·생화학, 환경 내성, 신체 구조, 생식·생활사, 행동·생태)로, 누르면 그 묶음으로 이동합니다.<br><br>각 형질 아래 작은 글씨는 그 값 때문에 유지비·에너지 획득 등이 <b>얼마나 줄고 느는지</b>를 보여 줍니다. 판정 칸과 함께 보면서 고치세요.'},
 {page:'setup',pre:()=>goStep(2),sel:'#shareRow',t:'영양 방식은 합쳐서 100%',h:'광합성·화학합성·섭취는 에너지를 얻는 세 가지 방법입니다. 항상 <b>합쳐서 100%</b>가 되도록 묶여 있어서, 하나를 올리면 나머지가 비율대로 줄어듭니다. 섭취만 하는 생물은 먹을 것이 없어 혼자서는 살아남지 못합니다.'},
 {page:'setup',pre:()=>goStep(2),sel:'#g_repro',t:'버튼으로 고르는 형질',h:'세포 구조, 호흡 방식, 골격, 체온 조절, 체형, <b>순환·수송계</b>(없음/개방/폐쇄)처럼 비율로 정할 수 없는 형질은 버튼으로 하나를 고릅니다. 순환계는 큰 몸 구석까지 산소를 보내 주고, 식물에게는 관다발이 되어 키를 키워 줍니다.<br><br><b>생식 방식</b>은 여러 개를 함께 고를 수 있습니다(예: 이분법 + 체외수정). 진화 중에는 이런 형질이 드물게 통째로 바뀝니다.'},
 {page:'setup',pre:()=>goStep(2),sel:'#g_nfix',t:'새로 생긴 형질',h:'<b>질소 고정</b>: 공기 중 질소로 스스로 양분을 만듭니다. 에너지가 많이 들고, 산소가 많으면 효소가 망가집니다.<br><b>건조 내성</b>: 바다에서 먼 메마른 대륙 안쪽에서 버팁니다.<br><b>수평 유전자 전달</b>: 같은 곳에 사는 다른 종의 유전자를 받아들입니다(주로 세균).<br><b>계절 이동</b>: 계절에 따른 기온 변화를 덜 겪습니다.<br><br>모두 다른 형질처럼 효과 설명과 ↔ 칩이 붙어 있습니다.'},
 {page:'setup',pre:()=>goStep(2),sel:'.dnabox',t:'유전체 코드',h:'모든 형질은 <b>A·C·G·T 176글자</b>로 기록됩니다. 유전자 하나가 염기 4개(256단계)입니다. 레버를 움직이면 코드가 바뀌고, 글자를 누르면 해당 유전자로 이동합니다. <b>복사·붙여넣기</b>로 생물을 저장하거나 공유할 수 있습니다(예전 156글자 코드도 읽고, 새 형질은 기본값으로 채웁니다).'},
 /* ── 4단계 · 시뮬레이션 ── */
 {page:'setup',pre:()=>goStep(3),sel:'#grpSim',t:'4단계 · 시뮬레이션 설정',h:'한 단계의 시간, 처음 개체군 수와 <b>처음 나타날 장소</b>(가장 살기 좋은 곳·열수구·얕은 바다·깊은 바다·육지), 최대 개체군 수, 소행성 충돌·자연 사건(화산 대분화·감마선 폭발·빙하기·전염병 등)·<b>선택 사건</b>의 빈도, 진화 속도, 새 종으로 볼 유전 거리, 무작위 시드를 정합니다. 같은 시드와 설정이면 같은 역사가 그대로 재현됩니다.<br><br>예시에서는 진화를 조금 빠르게(1.6배) 해 두었습니다.'},
 {page:'setup',pre:()=>goStep(3),sel:'#p_sim_power',t:'신의 힘과 시드 자동 찾기',h:'<b>신의 힘 제한</b>을 켜면 사건 일으키기·유전자 조작·선택지 개입에 힘이 듭니다. 힘은 1억 년마다 10씩 차오르고 업적으로도 생깁니다(최대 200). 끄면 제한 없이 개입합니다.<br><br>이 칸 아래의 <b>번성 가능한 시드 자동 찾기</b>를 켜 두면, 시작 전에 처음 1억~1.5억 년을 미리 돌려 보고 첫 생명이 자리를 잡는 시드로 시작합니다. 시드는 8개까지 시험하고, 모두 실패하면 이유와 함께 경고합니다.'},
 {page:'setup',pre:()=>goStep(3),sel:null,t:'우주 시뮬에서 행성 가져오기',h:'평행우주 시뮬레이션에서 행성을 누르면 정보 창 아래에 <b>이 조건으로 항성/행성 생성</b> 버튼이 있습니다(지금 생명이 사는 행성은 <b>🧬 생명 거주 행성을 생명 시뮬로 가져가기</b>). 누르면 이 화면이 열리고, 그 별의 질량·금속 함량·수명과 지난 나이, 행성의 궤도·질량·자전·바다·위성·표면 온도가 1·2단계에 들어갑니다. 표면 온도가 우주 시뮬과 같아지도록 CO₂도 맞춰집니다.<br><br>지적 생명이 살던 행성이면 그 종족의 특징(체격·눈·피부·대사·사회 구조 등)이 첫 유전체가 되고, 원시 생산자가 먼저 퍼진 뒤 그 종이 도착합니다. 가져왔다는 안내 카드가 뜨니 읽어 본 뒤 원하는 대로 더 고치면 됩니다. 언어 선택 화면과 관측 화면의 <b>⌂ 홈</b> 버튼을 누르면 첫 화면에서 우주 시뮬을 다시 고를 수 있습니다.'},
 {page:'setup',pre:()=>goStep(3),sel:'#bGo',t:'생명 탄생',h:'<b>다음</b>을 누르면 예시 행성에서 생명이 태어나고 관측 화면으로 넘어갑니다.',next:()=>{if(!S||$('sim').hidden)startSim();}},
 /* ── 관측 화면 ── */
 {page:'sim',sel:'.hud',t:'시간·항성·시대',h:'큰 숫자가 생명 탄생 후 흐른 시간입니다. 아래 줄은 모항성의 단계·나이·광도입니다. 별은 늙을수록 밝아지고, 수명이 다하면 적색거성이 되어 행성을 끝낼 수 있습니다.<br><br>그 아래에는 지금의 <b>시대</b>가 나오고, 도전 과제 중이면 목표와 남은 시간도 표시됩니다.'},
 {page:'sim',sel:'.hud > div:last-child',t:'위쪽 버튼들',h:'<b>설정으로</b>: 멈추고 설정 화면으로 돌아갑니다. <b>다시 시작</b>: 같은 설정으로 처음부터 다시 합니다. 그 밖에 <b>도우미</b>, <b>용어 사전</b>(밑줄 친 낱말 전체 목록), <b>소리</b>(행성 상태에 따라 바뀌는 배경 음악·효과음과 음량), <b>중요 순간 멈춤</b>, <b>튜토리얼</b>이 있습니다.<br><br>생명이 끝나거나 문명이 별로 떠나면 여기에 <b>기록 타임랩스</b> 버튼이 생깁니다.'},
 {page:'sim',sel:'#kpis',t:'행성의 상태',h:'개체군 수, 종 수, 평균 기온, 대기의 산소·CO₂·기압입니다. 아래 작은 글씨는 <b>지구와 비교한 값</b>, ▲▼는 최근 1억 년의 추세입니다. 칸을 누르면 뜻과 함께 <b>왜 변했는지</b>를 알려 줍니다.'},
 {page:'sim',sel:'#hNar',t:'이 행성은 지금',h:'지금 행성과 생명이 어떤 상태인지, 생물을 가장 괴롭히는 것은 무엇인지, 다음 진화 단계까지 무엇이 필요한지를 쉬운 말로 요약합니다. 밑줄 친 낱말은 눌러서 뜻을 볼 수 있습니다.'},
 {page:'sim',sel:'#bHelp2',t:'관측 중의 도우미',h:'관측 중에 <b>도우미</b>를 켜면 왼쪽 아래 카드가 지금 상황에 맞는 조언을 줍니다. 다음 볼거리(대산화·다세포·상륙 등)까지 <b>빨리 가기</b> 버튼, 티핑포인트 경고, 개체군이 갑자기 줄어든 원인, 지금 볼 만한 탭으로 가는 버튼이 나옵니다. 조언마다 ×로 숨길 수 있습니다.'},
 {page:'sim',sel:'#mapw',t:'행성 지도',h:'점 하나가 같은 유전형의 <b>개체군</b>입니다. 색은 종(친척일수록 비슷한 색), 크기는 몸 크기입니다. 광합성 생물이 많은 곳은 바다·땅이 그 색소 색으로 물듭니다. 지도를 누르면 그곳의 온도·빛·화학에너지와 사는 종이 나옵니다.<br><br>사건이 남긴 효과(먼지 겨울, 빙하기 등)는 지도 위쪽에 남은 시간과 함께 표시되고, 시대가 바뀌면 "새 시대" 띠가, 즐겨찾기한 종에 일이 생기면 2초짜리 알림이 지도 위에 뜹니다.'},
 {page:'sim',sel:'#mapbar',t:'지도 층과 구체',h:'지형·식생, 온도, 빛, 화학에너지, 자외선 층으로 바꿔 볼 수 있습니다. "점: 영양 방식"은 광합성(초록)·화학합성(주황)·섭취(분홍)로 칠하고, "구체 보기"는 행성을 돌려 볼 수 있게 합니다(끌어서 회전).'},
 {page:'sim',sel:'.ctl',t:'재생·속도·중요한 순간',h:'재생/정지, 한 단계씩 진행(+1), 속도를 조절합니다. 오른쪽에 1초에 흐르는 시간이 표시됩니다. 빈 곳에서 스페이스 키로도 멈출 수 있습니다.<br><br><b>중요한 순간 멈춤</b>을 켜 두면 대산화·대멸종·티핑포인트 같은 순간에 자동으로 멈추고 무슨 일인지 설명합니다.'},
 /* ── 옆 패널 ── */
 {page:'sim',pre:()=>setTab('species'),sel:'#side',t:'종 목록',h:'살아있는 모든 종이 나옵니다. <b>개체군 수·출현 시간·몸 크기·이름</b>으로 오름/내림차순 정렬하고, 미생물·식물형·균류형·동물형·군체 등으로 걸러 보고, 이름으로 검색할 수 있습니다. 즐겨찾기한 종에는 ★가 붙습니다.',wait:()=>S.alive.length>=3,wt:'종이 갈라지기를 기다리는 중… (시뮬레이션이 진행됩니다)'},
 {page:'sim',pre:()=>{tourSp=null;const top=TOUR_SP();if(top)showSpecies(top.id);},sel:'#sheet',t:'종 상세 ① 개요',h:'종을 누르면 이 창이 열립니다. <b>개요</b>에는 어떤 생물인지 설명, 지구의 비슷한 생물, 분포 지도(<b>지도에서 강조</b> 버튼), 개체군 추이, 먹이 관계, 계보가 있습니다. <b>형질</b> 탭에서 44개 형질의 값을, <b>유전체</b> 탭에서 DNA 코드를 봅니다. 유전체 탭의 <b>이 유전체로 새 행성 시작</b>은 이 종을 첫 생명으로 삼아 새로 설정합니다.<br><br>이름 옆 ✎로 <b>이름을 바꿀 수</b> 있습니다.'},
 {page:'sim',pre:()=>{const top=TOUR_SP();if(top)showSpecies(top.id);},sel:'#bFav',t:'종 즐겨찾기 ☆',h:'<b>☆ 즐겨찾기</b>를 눌러 보세요. 즐겨찾기한 종에서 새 종이 갈라지거나, 멸종하거나, 그 종이 나오는 사건이 생기면 지도 위쪽에 2초 동안 크게 알려 줍니다(한 번에 3개, 좁은 화면은 2개). 즐겨찾기는 이번 시뮬 동안만 유지됩니다.'},
 {page:'sim',pre:()=>{const top=TOUR_SP();if(top){showSpecies(top.id);const b=document.querySelector('#spTabs [data-st="edit"]');if(b)b.click();}},sel:'#sheet',t:'종 상세 ② 조작',h:'<b>조작</b> 탭에서는 이 종에 직접 손을 댑니다.<br>· <b>유전자 직접 편집</b>: 레버로 형질을 고친 뒤 <b>이 종 전체에 적용</b>(신의 힘 40)하거나 <b>절반을 새 종으로 분리</b>(30)해 비교 실험을 합니다. 적용하기 전에는 원래와의 유전 거리만 미리 보여 줍니다.<br>· <b>인공 선택</b>(25): 형질 하나와 방향(↑/↓), 세기를 정하면 그 계통이 세대마다 그쪽으로 밀립니다. 진행 중인 선택은 개입 탭에서 멈출 수 있습니다.<br><br>도전 과제 중에는 한 번에 조금씩만 바뀝니다.'},
 {page:'sim',pre:()=>{closeSheet();setTab('fav');},sel:'#side',t:'즐겨찾기 탭',h:'즐겨찾기한 종의 목록(× 로 해제)과 그 종들의 최근 사건이 모여 있습니다. 종을 누르면 상세 창이 열립니다.<br><br>첫 생명처럼 새 종이 아주 많이 갈라지는 종을 즐겨찾기하면 알림이 자주 뜰 수 있습니다.'},
 {page:'sim',pre:()=>{closeSheet();setTab('tree');},sel:'#side',t:'계통수',h:'가로축이 시간입니다. <b>살아있는 종의 계통</b>은 지금 사는 종들이 어떻게 갈라져 왔는지만 보여 주고, <b>전체 계통</b>은 멸종한 종(회색)까지 보여 줍니다. 선을 누르면 그 종이 열립니다.'},
 {page:'sim',pre:()=>setTab('charts'),sel:'#side',t:'기록 그래프',h:'환경·생물·생태계 지표와 모든 형질 중 최대 3개를 골라 시간에 따라 한 그래프에서 비교합니다. 그래프를 누르면 그 시점의 값을 읽고, 두 지표가 얼마나 함께 움직였는지(상관계수)도 알려 줍니다.'},
 {page:'sim',pre:()=>setTab('eco'),sel:'#side',t:'생태계',h:'먹이 그물, 생태 피라미드, 기능 그룹, 서식 공간, 핵심종, 진단이 있습니다. 생태계가 얼마나 안정한지도 점수로 보여 줍니다.'},
 {page:'sim',pre:()=>setTab('fb'),sel:'#side',t:'피드백',h:'위에는 넘으면 되돌리기 어려운 <b>양의 되먹임</b> 5가지(온도·대산화·사막화·해양 황화·생태계 붕괴), 아래에는 스스로 균형을 잡는 <b>음의 되먹임</b> 4가지가 있습니다. 그림의 흰 점이 지금 위치이고, 화살표 옆 숫자가 문턱입니다.'},
 {page:'sim',pre:()=>setTab('events'),sel:'#side',t:'사건 기록',h:'지금까지 일어난 모든 일을 최근 순으로 봅니다. 이정표(대산화·다세포·상륙 등), 재난과 멸종, 문명의 일이 색으로 구분되고, <b>내가 한 개입은 파란색</b>, <b>선택 사건의 결정은 보라색</b>으로 남습니다.'},
 {page:'sim',pre:()=>setTab('civ'),sel:'#side',t:'문명',h:'아직 문명이 없으면 <b>가장 가까운 후보</b> 종과 문명 조건까지의 진행 막대(신경 복잡도 85%, 사회성 75%, 몸 크기 1 cm, 개체군 5개, 다세포 진핵)가 나옵니다. 지구에서는 생명 탄생 후 약 38억 년이 걸렸습니다.<br><br>문명이 생기면 시간이 1단계 = 500년으로 늦춰지고 수렵·채집 → 농업 혁명 → 고대 문명 → 산업 혁명 → 정보 시대 → 우주 시대 → 항성 간 문명으로 나아갑니다. 단계마다 선택이 주어지고, 1000년 안에 무너질 위험(전쟁·기후·핵전쟁)과 연대기가 나옵니다. 불을 쓰려면 육지와 0.1 bar 이상의 산소가 필요해서, 물속 문명은 \'육상 진화 시도\'로 몸을 뭍에 맞게 바꿔 가며 올라옵니다.<br><br>널리 퍼진 문명은 여러 문명으로 갈라져 교전부터 동맹까지 여섯 단계의 외교를 벌이고, 피보호국·괴뢰국·합병으로 얽힙니다. 설정의 시뮬레이션 단계에서 <b>문명을 향한 진화</b>를 켜면 그 세계에는 반드시 문명이 생깁니다.'},
 {page:'sim',pre:()=>setTab('goals'),sel:'#side',t:'목표 · 로드맵 · 업적 · 신의 힘',h:'<b>진화 로드맵</b>은 산소·진핵세포·다세포·포식·상륙·큰 몸·항온·지성 같은 다음 단계까지의 진행도와 필요한 조건을 보여 줍니다. 도전 과제 중이면 목표 카드와 남은 시간도 여기 있습니다.<br><br>업적 '+E.ACH.length+'가지를 달성하면 점수와 칭호가 올라갑니다(떠도는 관찰자 → 생명의 창조주). <b>신의 힘</b>은 개입에 드는 자원으로, 1억 년마다 10씩 차오르고 업적을 달성하면 점수의 절반만큼 더 생깁니다(최대 200). 선택 사건의 적극적인 선택지에도 힘이 들고, 일부는 <b>실패할 확률</b>이 있습니다.'},
 {page:'sim',pre:()=>setTab('planet'),sel:'#side',t:'행성·항성',h:'궤도 그림(초록 띠 = 지금의 생명 가능 지대)과 함께 항성의 단계·나이·수명·광도, 받는 빛, 기온, 얼음 면적, 반사율, 바다, 기압과 기체별 부분 압력, 자기장 차폐가 나옵니다. 별이 늙어 밝아지면 생명 가능 지대가 바깥으로 밀려나는 것이 보입니다.<br><br>아래에는 지표 자외선·방사선과 <b>진행 중인 사건 효과</b>(남은 시간 포함)가 있습니다.'},
 {page:'sim',pre:()=>setTab('act'),sel:'#side',t:'개입 ① 사건 일으키기',h:'소행성 대충돌, 범람 현무암, 메탄 하이드레이트 분출, 감마선 폭발, 자기장 역전, 빙하기, 해양 무산소, 전염병 같은 시련과, 영양분 대방출, 온화한 기후, 진화의 대폭발, 오존층·자기장 강화, 온실가스 급감, 산소 주입 같은 도움을 직접 일으킵니다.<br><br>버튼마다 드는 신의 힘이 적혀 있고, 조건이 맞지 않으면 이유가 표시됩니다. 자연 사건은 이와 별도로 저절로 일어납니다.'},
 {page:'sim',pre:()=>setTab('act'),sel:'#side',t:'개입 ② 문명·선택 사건·실시간 조절',h:'<b>문명 개입</b>은 문명이 생긴 뒤에만 씁니다. 초록은 돕고(기술 전수, 평화 조약: 3천 년 동안 전쟁 위험 1/5, 청정 에너지 전환) 빨강은 시련을 줍니다(세계 대전, 문명 팬데믹, 자원 남획).<br><br><b>선택 사건 일으키기</b>는 지금 상황에 맞는 결정 상황을 불러옵니다. 선택 사건이 오면 시뮬레이션이 멈추고 선택지마다 예상 결과가 나오며, 고른 쪽이 실제로 대기·기후·유전자·개체군에 반영됩니다.<br><br>맨 아래에서 <b>화산 활동·자기장·구름양</b>을 실시간으로 바꾸고, <b>진행 중인 인공 선택</b>을 보거나 멈춥니다.'},
 {page:'sim',pre:()=>setTab('about'),sel:'#side',t:'원리',h:'항성·기후·탄소와 산소 순환·생물·생식·광합성 색소·문명을 어떻게 계산하는지, 극한 환경 잠금해제, 도우미와 유전체 맞춤, 선택 사건, 시드 자동 찾기, 모형의 한계까지 정리되어 있습니다. 맨 위 버튼으로 <b>튜토리얼을 다시 볼</b> 수 있습니다.'},
 {page:'sim',pre:()=>{closeSheet();setTab('species');},sel:null,t:'엔딩과 기록 타임랩스',h:'이야기는 이렇게 끝납니다.<br>· 문명이 다른 별로 이주하면 <b>행성을 성공적으로 일궈냈습니다</b> 창이 뜹니다. <b>시뮬레이션 계속하기</b>로 남은 생물의 진화를 더 볼 수 있습니다.<br>· 모든 생명이 사라지면 <b>생명의 끝</b>, 늙은 별이 적색거성으로 부풀어 행성을 삼키면 <b>행성의 최후</b> 창이 뜹니다. 생명이 이어진 시간, 출현한 종, 최대 종 수, 점수·업적, 주요 이정표가 정리됩니다.<br><br><b>기록 타임랩스</b>는 화면을 넷으로 나눠 행성 지도, 기록 그래프, 생태계, 문명을 처음부터 끝까지 다시 보여 줍니다(재생 위치·속도 조절). <b>다른 환경으로 새 생명체 생성하기</b>를 누르면 설정 화면으로 돌아갑니다.'},
 {page:'sim',sel:null,t:'여럿이 함께 · 단체 실행',h:'시작 화면의 <b>👥 단체 실행</b>으로 여럿이 함께 할 수 있습니다. 한 명이 <b>관리/관전자(MS) 코드</b>(영어 대문자 + 숫자 5자리)를 만들고, 팀원은 그 코드와 닉네임으로 들어옵니다. MS가 <b>시뮬 설정 시작</b>을 누르면 팀원은 각자 항성 → 행성 → 유전체 → 시뮬레이션 단계를 자유롭게 오가며 정하고, <b>생명 탄생</b> 자리의 <b>조정 완료</b>를 누릅니다. 모두 완료하면 함께 시작하고, MS가 강제로 시작할 수도 있습니다.<br><br>MS는 모든 행성을 <b>분할 화면</b>으로 지켜보고, 한 명을 누르면 그 행성의 모든 탭과 <b>기록 타임랩스</b>(지난 진화 다시 보기)를 쓸 수 있습니다. 그동안 그 팀원의 재생·속도는 MS가 정하고, MS는 개입·유전자 조작을 할 수 없습니다. 진행이 길면 MS가 <b>모두 지금 끝내기</b>로 끝낼 수 있고, 모든 행성이 끝나면 종 수·산소·기온 등을 비교하는 <b>그룹 통계</b>를 열거나 <b>새 게임</b>을 시작합니다.'},
 {page:'sim',sel:null,final:true,t:'이제 직접 해 보세요',h:'추천 실험:<br>· 도우미를 두 번 눌러 유전체 맞춤에서 늑대 + 문명 지능 + 환경 최적화로 시작하기<br>· 시아노박테리아형으로 시작해 바다의 철이 바닥나고 대산화가 오는 순간 보기<br>· 적색왜성 + 조석 고정 행성에서 생명이 어디에 모이는지<br>· 한 종을 즐겨찾기하고 인공 선택으로 크게 키워 보기<br>· 도전 과제 "첫걸음"부터 차례로 깨 보기<br>· 같은 설정에서 시드만 바꿔 역사가 얼마나 달라지는지<br><br>튜토리얼은 "원리" 탭이나 위쪽 <b>튜토리얼</b> 버튼으로 다시 볼 수 있습니다.'},
];
function askTour(again){
 openSheet(`<h2 class="np">${again?'튜토리얼을 시작할까요?':'처음이신가요?'}</h2><p class="sdesc" style="margin-top:10px">예시 행성을 하나 만들어 설정부터 관측, 종 조작까지 ${TOUR.length}단계로 함께 살펴봅니다. 언제든 끝낼 수 있습니다.${S&&!$('sim').hidden?' 지금 진행 중인 시뮬레이션은 예시 행성으로 바뀝니다.':''}</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn pri" id="tYes">예, 예시 행성으로 배울게요</button><button class="btn" id="tNo">${again?'아니오':'아니오, 바로 시작'}</button></div>`,sh=>{
  sh.querySelector('#tYes').onclick=()=>{closeSheet();tourStart();};sh.querySelector('#tNo').onclick=()=>{closeSheet();lsSet(TOURK,'1');};});
}
function tourStart(){lsSet(TOURK,'1');tourSaved={star:Object.assign({},cfg.star),planet:Object.assign({},cfg.planet),sim:Object.assign({},cfg.sim),genome:new Float32Array(cfg.genome)};
 cfg=TUT_CFG();running=false;$('sim').hidden=true;$('setup').hidden=false;S=null;tourI=0;$('coach').hidden=false;tourShow();clearInterval(tourTimer);tourTimer=setInterval(tourPlace,250);}
function tourEnd(mode){clearInterval(tourTimer);$('coach').hidden=true;tourI=-1;
 if(mode==='stay'&&tourSaved){cfg=tourSaved;save();goStep(step);return;}
 if(mode==='own'&&tourSaved){cfg=tourSaved;save();running=false;updPlay();closeSheet();$('sim').hidden=true;$('setup').hidden=false;goStep(0);}
 else if(mode==='keep'){if(S)S.noInteract=false;running=true;updPlay();}}
function tourShow(){const st=TOUR[tourI];
 if(st.page==='sim'&&(!S||$('sim').hidden))startSim();
 if(st.page==='sim'){running=true;updPlay();}
 if(st.pre)st.pre();
 setTimeout(()=>{const el=st.sel&&document.querySelector(st.sel);if(el)el.scrollIntoView({behavior:'smooth',block:window.innerWidth<700?'start':'center'});tourRender();tourPlace();},60);}
function tourRender(){const st=TOUR[tourI];const waiting=st.wait&&!st.wait();const card=$('coachCard');
 card.innerHTML=`<div class="coTop"><span>튜토리얼 ${tourI+1} / ${TOUR.length}</span><button type="button" data-c="end">끝내기</button></div><h3>${st.t}</h3><p>${st.h}</p>${waiting?`<div class="coWait">${st.wt}</div>`:''}
 ${st.final?`<div class="coBtns"><button class="btn" data-c="keep">예시 계속 보기</button><button class="btn pri" data-c="own">내 행성 만들기</button></div>`:`<div class="coBtns">${tourI?'<button class="btn" data-c="prev">이전</button>':''}<button class="btn pri" data-c="next"${waiting?' disabled':''}>${waiting?'잠시만요':'다음'}</button></div>`}`;
 card.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c;
  if(c==='next'){if(st.next)st.next();tourI++;tourShow();}
  else if(c==='prev'){tourI--;if(TOUR[tourI].page==='setup'&&!$('sim').hidden){running=false;updPlay();closeSheet();$('sim').hidden=true;$('setup').hidden=false;}tourShow();}
  else if(c==='end'){tourEnd(S&&!$('sim').hidden?'keep':'stay');}
  else tourEnd(c);});
 st._waiting=waiting;}
function tourPlace(){if(tourI<0)return;const st=TOUR[tourI];if(st.wait&&st._waiting&&st.wait())tourRender();
 const hole=$('coachHole');const el=st.sel&&document.querySelector(st.sel);
 if(!el||!el.getClientRects().length){hole.style.display='none';$('coach').classList.add('dim');return;}
 $('coach').classList.remove('dim');const r=el.getBoundingClientRect();const pad=6;
 hole.style.display='block';hole.style.left=(r.left-pad)+'px';hole.style.top=(r.top-pad)+'px';hole.style.width=(r.width+pad*2)+'px';hole.style.height=(Math.min(r.height,window.innerHeight)+pad*2)+'px';}

/* 크기 변화 */
let rzT=0;window.addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{gCache=null;if(!$('setup').hidden)updatePreview();else renderPanel(true);},150);});

/* 시작 */
renderSteps();renderModes();renderStage();
if(window.EVO_TOUR){lsSet(TOURK,'1');setTimeout(()=>tourStart(),200);}else if(window.EVO_TOUR===undefined&&!lsGet(TOURK))setTimeout(()=>askTour(false),400);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&window.SND)SND.sfx('click');},true);
function sndIcon(){const b=$('bSnd');if(!b||!window.SND)return;b.innerHTML=(SND.pref.on?'🔊':'🔇')+' 소리';b.setAttribute('aria-pressed',SND.pref.on);}
function showSnd(){if(!window.SND)return;const p=SND.pref;
 openSheet(`<h2>소리</h2><p class="sdesc">배경 음악은 행성의 상태에 따라 바뀝니다 — 원시 바다, 산소의 시대, 다세포 생물, 육상 생물, 지성, 문명, 눈덩이 행성, 위기, 생명이 사라진 행성. 사건마다 효과음도 납니다. 모든 소리는 브라우저에서 실시간으로 합성됩니다.</p>
 <label class="chk" style="margin:12px 0"><input type="checkbox" id="sndOn" ${p.on?'checked':''}> 소리 켜기</label>
 <div class="sndsl"><span>배경 음악</span><input type="range" min="0" max="100" value="${Math.round(p.music*100)}" data-snd="music" aria-label="배경 음악 음량"><b>${Math.round(p.music*100)}</b></div>
 <div class="sndsl"><span>효과음</span><input type="range" min="0" max="100" value="${Math.round(p.sfx*100)}" data-snd="sfx" aria-label="효과음 음량"><b>${Math.round(p.sfx*100)}</b></div>`,sh=>{
  sh.querySelector('#sndOn').onchange=e=>{SND.set('on',e.target.checked);sndIcon();};
  sh.querySelectorAll('[data-snd]').forEach(r=>{r.oninput=()=>{SND.set(r.dataset.snd,+r.value/100);r.nextElementSibling.textContent=r.value;};r.onchange=()=>{if(r.dataset.snd==='sfx')SND.sfx('good',true);};});});}
if($('bSnd')){$('bSnd').onclick=showSnd;sndIcon();}
/* 단체 실행(../group.js)이 쓰는 연결 고리 */
window.__GRPL={get S(){return S;},get running(){return running;},set running(v){running=!!v;updPlay();},get speedIdx(){return speedIdx;},set speedIdx(v){speedIdx=Math.max(0,Math.min(SPEEDS.length-1,v|0));$('speed').value=speedIdx;updSpd();},SPEEDS,
 get cfg(){return cfg;},get step(){return step;},get tourI(){return tourI;},startSim,goStep,afterSteps:afterSteps0,toast,openSheet,closeSheet,unlockSheet(){sheetLock=false;},renderHUD,renderPanel,buildSimUI,updPlay,setTab,STAR_P,PLANET_G,STEPS};
if(window.__GRP_READY)window.__GRP_READY(window.__GRPL);
/* 타임랩스(timelapse.js)가 쓰는 연결 고리 */
/* 지금 행성의 평평한 지도 한 장(구름은 옅게). 그래픽 칩으로 그리지 않을 때는 null */
function mapShot(w,h,cl){const g=S&&glr();if(!g)return null;if(glOwner!==S||layer!=='terrain')g.update(S,D.fields(S),{size:1024});glOwner=S;const A=D.air(S);A.cover*=cl==null?0.55:cl;return g.shot(w,h,A,{lock:S.p.lock>0.5,cMap:0.2});}
window.EVO_UI={mapShot,get S(){return S;},get running(){return running;},set running(v){running=!!v;updPlay();},get tourI(){return tourI;},
 openSheet,closeSheet,unlockSheet(){sheetLock=false;},renderPanel,renderHUD,toast,showEnding,paneEco,paneFb:(P,f)=>{if(window.EVO_FB)EVO_FB.pane(P,f);},paneTree,paneCiv,line,stack,MET,SHC,fmtP,fx,esc,
 withView(v,fn){const o=S,tm=treeMode,cc=E.civCandidate;S=v;treeMode='alive';if('cand' in v)E.civCandidate=()=>v.cand;try{return fn();}finally{S=o;treeMode=tm;E.civCandidate=cc;}}};
/* 유전체 맞춤(tailor.js)이 쓰는 연결 고리 */
/* 즐겨찾기(favs.js)가 쓰는 연결 고리 */
window.EVO_FV={fit,fmtP,clamp,get S(){return S;},get tab(){return tab;},E,esc,fx,spRow,bindSp,showSpecies,toast,renderPanel,setTab};
window.EVO_TL={get cfg(){return cfg;},get S(){return S;},get step(){return step;},get tourI(){return tourI;},get sheetLock(){return sheetLock;},get editFor(){return editFor;},set editFor(v){editFor=v;},set lastTexT(v){lastTexT=v;},
 E,G,GI,NG,$,esc,fmtGene,CH,chEditClamp,spMean,costTag,glossify,openSheet,closeSheet,toast,save,changed,renderStage,goStep,noPower,renderHUD,renderPanel,afterSteps,hlpShow,HLP,STAR_PRE,PLANET_PRE,GENOME_PRE,applyPlanetPreset,genomeFromPreset,starL,PLANET_G,STAR_P,clamp};
}
