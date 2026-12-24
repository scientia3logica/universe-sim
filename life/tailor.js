/* 유전체 맞춤: 설정(시작 전) 화면에서 도우미 버튼이나 도우미 카드 제목을 두 번 누르면 열린다.
   이 시뮬에서 만들 수 있는 생물 종류(엔진의 '지구에서 비슷한 생물' 분류와 같은 목록)를 버튼으로 보여 주고, 하나를 고르면 첫 생명 유전체를 그 생물로 바꾼다.
   위쪽 스위치: ① 문명 지능(문명이 생길 수 있는 수준의 뇌·사회성·몸집) ② 환경까지 최적화(이 생물에 맞게 항성·행성 조건을 찾아 바꿈).
   ui.js(또는 ui.en.js)의 window.EVO_TL 연결 고리를 쓴다. */
(function(){
'use strict';
const U=window.EVO_TL;if(!U)return;
const {E,GI,NG,$,esc,CH,openSheet,closeSheet,toast,save,changed,renderStage,goStep,hlpShow,HLP,STAR_PRE,PLANET_PRE,applyPlanetPreset,genomeFromPreset,starL,clamp}=U;
const TL_EN=window.EVO_LANG==='en';
const L=(ko,en)=>TL_EN?en:ko;

/* ---------- 생물 종류 ----------
   각 항목은 기본 유전체에 덮어쓸 형질 실제값. 엔진의 longDesc 분류(지구에서 비슷한 생물)가 이름과 같게 나오도록 맞춘 값이다. */
const AN={cell:1,multicell:0.8,aerobic:2,o2tol:0.7,photo:0,chemo:0,hetero:1,symmetry:2,repro:16|8,vasc:1,hgt:0,topt:293,ttol:20,depth:0.2,habitat:0,nfix:0,growth:0.5};
const LAND={habitat:0.9,dryTol:0.6,repro:32,saltopt:5,radres:0.6,vasc:2};
const PL={photo:1,chemo:0,hetero:0,oxygenic:1,pigment:670,cell:1,aerobic:2,o2tol:0.7,motility:0,hgt:0,topt:293,ttol:22,aggress:0};
const a=(...o)=>Object.assign({},...o);
const KINDS=[
 {g:'micro',id:'cyano',e:'🟢',ko:'시아노박테리아',en:'Cyanobacteria',dk:'물을 쪼개 산소를 내놓는 광합성 세균',de:'Photosynthetic bacteria that split water and release oxygen',v:{photo:0.9,chemo:0.02,hetero:0.08,oxygenic:1,pigment:680,aerobic:1,o2tol:0.55,topt:303,ttol:18,depth:0.12,radres:0.45,nfix:0.5,hgt:0.4}},
 {g:'micro',id:'purple',e:'🟣',ko:'홍색세균',en:'Purple bacteria',dk:'황화수소를 쓰는 원시 광합성 세균',de:'Primitive photosynthesis using hydrogen sulfide',v:{photo:0.9,chemo:0.05,hetero:0.05,oxygenic:0,pigment:850,depth:0.03,ttol:25,topt:305}},
 {g:'micro',id:'vent',e:'🌋',ko:'열수구 화학합성 세균',en:'Vent chemosynthetic microbe',dk:'심해 열수구의 화학 에너지로 사는 세균',de:'Lives on chemical energy at deep-sea vents',v:{photo:0.05,chemo:0.8,hetero:0.15,pigment:850,topt:330,ttol:18,depth:0.8,o2tol:0.1,nfix:0.2,hgt:0.5}},
 {g:'micro',id:'extremo',e:'🔥',ko:'극한 고세균',en:'Extremophile archaea',dk:'뜨겁고 짜고 산성인 곳에서도 사는 미생물',de:'Thrives where it is hot, salty and acidic',v:{photo:0,chemo:0.9,hetero:0.1,topt:355,ttol:25,phopt:2.5,saltopt:150,radres:0.95,dormancy:0.6,depth:0.85,armor:0.4,repro:1|4,dryTol:0.8,hgt:0.4}},
 {g:'micro',id:'rot',e:'🍂',ko:'부패 세균',en:'Decomposer bacteria',dk:'죽은 생물과 유기물을 분해',de:'Breaks down dead matter',v:{photo:0,chemo:0.05,hetero:0.95,aggress:0.1,motility:0.2}},
 {g:'micro',id:'predbac',e:'🎯',ko:'포식성 세균',en:'Predatory bacteria',dk:'다른 세균을 공격해 먹는 세균',de:'Bacteria that attack other bacteria',v:{photo:0,chemo:0,hetero:1,aggress:0.7,motility:0.6,sensing:0.2}},
 {g:'micro',id:'amoeba',e:'🫧',ko:'아메바·짚신벌레',en:'Amoeba / paramecium',dk:'먹이를 삼키는 단세포 진핵생물',de:'Single-celled eukaryote that engulfs prey',v:{cell:1,multicell:0,size:5e-5,photo:0,chemo:0,hetero:1,aggress:0.7,motility:0.6,sensing:0.2,aerobic:1,o2tol:0.5,hgt:0.05}},
 {g:'micro',id:'yeast',e:'🍞',ko:'효모·단세포 곰팡이',en:'Yeast',dk:'유기물을 분해하는 단세포 균류',de:'Single-celled fungus living on organic matter',v:{cell:1,multicell:0,size:8e-6,photo:0,chemo:0,hetero:1,aggress:0,motility:0,repro:2|4,aerobic:1,o2tol:0.5,hgt:0.05}},
 {g:'micro',id:'volvox',e:'🟩',ko:'볼복스(군체 조류)',en:'Volvox (colonial alga)',dk:'세포가 공처럼 모인 광합성 군체',de:'Photosynthetic cells forming a ball-shaped colony',v:{cell:1,multicell:0.3,size:5e-4,photo:0.9,hetero:0.1,chemo:0,oxygenic:1,pigment:680,motility:0.4,aerobic:1,o2tol:0.6,hgt:0.05}},
 {g:'plant',id:'seaweed',e:'🌿',ko:'바닷말(미역·녹조류)',en:'Seaweed / green algae',dk:'얕은 바다의 다세포 조류',de:'Multicellular algae of shallow seas',v:a(PL,{multicell:0.7,size:0.2,habitat:0,depth:0.08,repro:4|16,vasc:0,fecund:500})},
 {g:'plant',id:'kelp',e:'🌊',ko:'다시마(거대 해조류)',en:'Kelp',dk:'바닷속 숲을 이루는 거대 해조류',de:'Giant algae forming underwater forests',v:a(PL,{multicell:0.85,size:6,habitat:0,depth:0.1,repro:4|16,vasc:1,fecund:1000,maturity:0.3})},
 {g:'plant',id:'moss',e:'🍀',ko:'이끼',en:'Moss',dk:'메마름을 버티는 작은 육상 식물',de:'Small land plant that survives drying',v:a(PL,{multicell:0.7,size:0.01,habitat:0.75,dryTol:0.8,dormancy:0.6,repro:4|16,saltopt:5,radres:0.6,vasc:0})},
 {g:'plant',id:'grass',e:'🌾',ko:'풀·관목',en:'Grass / shrub',dk:'관다발이 있는 육상 식물',de:'Land plant with vascular tissue',v:a(PL,{multicell:0.85,size:0.4,habitat:0.9,dryTol:0.6,skeleton:1,vasc:2,repro:4|32,fecund:500,dispersal:0.7,saltopt:5,radres:0.6})},
 {g:'plant',id:'tree',e:'🌳',ko:'나무',en:'Tree',dk:'목질 줄기로 높이 자라는 식물',de:'Grows tall on a woody trunk',v:a(PL,{multicell:0.9,size:12,habitat:0.9,dryTol:0.6,skeleton:3,vasc:2,repro:4|32,fecund:1000,dispersal:0.7,maturity:0.15,saltopt:5,radres:0.6})},
 {g:'plant',id:'tubeworm',e:'🪸',ko:'열수구 관벌레 군체',en:'Vent tubeworm colony',dk:'공생 세균의 화학합성으로 사는 심해 군체',de:'Deep-sea colony fed by symbiotic chemosynthesis',v:{cell:1,multicell:0.85,size:0.3,chemo:0.85,photo:0,hetero:0.15,depth:0.9,topt:310,motility:0,symbio:0.9,aerobic:2,o2tol:0.7,vasc:1,skeleton:1,hgt:0}},
 {g:'sea',id:'sponge',e:'🧽',ko:'해면',en:'Sponge',dk:'물을 걸러 먹는 단순한 동물',de:'Simple animal that filters water',v:a(AN,{symmetry:0,motility:0.02,size:0.1,skeleton:0,vasc:0,aggress:0})},
 {g:'sea',id:'jelly',e:'🪼',ko:'해파리',en:'Jellyfish',dk:'독침으로 먹이를 잡는 방사 대칭 동물',de:'Radial animal catching prey with stingers',v:a(AN,{symmetry:1,motility:0.4,toxin:0.7,size:0.2,skeleton:1,aggress:0.4,multicell:0.6})},
 {g:'sea',id:'anemone',e:'⭐',ko:'말미잘·불가사리',en:'Anemone / starfish',dk:'바닥에 붙어 사는 방사 대칭 동물',de:'Radial animal living on the sea floor',v:a(AN,{symmetry:1,motility:0.1,size:0.1,aggress:0.3,skeleton:1})},
 {g:'sea',id:'polychaete',e:'〰️',ko:'갯지렁이',en:'Marine worm',dk:'물주머니 몸으로 바닥을 기는 벌레',de:'Worm with a fluid-filled body crawling the floor',v:a(AN,{skeleton:1,motility:0.4,size:0.05,aggress:0.2})},
 {g:'sea',id:'flatworm',e:'🎗️',ko:'편형동물·민달팽이',en:'Flatworm / slug',dk:'뼈도 껍질도 없는 납작한 동물',de:'Flat animal with no skeleton or shell',v:a(AN,{skeleton:0,motility:0.35,size:0.02,aggress:0.2})},
 {g:'sea',id:'clam',e:'🐚',ko:'조개·멍게',en:'Clam / sea squirt',dk:'단단한 껍데기 속에서 물을 걸러 먹음',de:'Filters water inside a hard shell',v:a(AN,{skeleton:0,motility:0.05,armor:0.85,size:0.08,aggress:0})},
 {g:'sea',id:'shrimp',e:'🦐',ko:'새우·삼엽충',en:'Shrimp / trilobite',dk:'외골격을 가진 바다 절지동물',de:'Sea arthropod with an exoskeleton',v:a(AN,{skeleton:2,aggress:0.2,size:0.05,motility:0.6,armor:0.4})},
 {g:'sea',id:'lobster',e:'🦞',ko:'바닷가재·투구게',en:'Lobster / horseshoe crab',dk:'집게로 사냥하는 갑각류',de:'Crustacean hunting with claws',v:a(AN,{skeleton:2,aggress:0.7,size:0.4,armor:0.7,motility:0.5,sensing:0.5})},
 {g:'sea',id:'fish',e:'🐟',ko:'물고기(초식 어류)',en:'Fish (grazing)',dk:'뼈가 있는 헤엄치는 바다 동물',de:'Swimming vertebrate',v:a(AN,{skeleton:3,aggress:0.2,size:0.3,motility:0.75,vasc:2,fecund:500,sensing:0.5})},
 {g:'sea',id:'shark',e:'🦈',ko:'상어·육식 어류',en:'Shark / predatory fish',dk:'바다의 큰 포식자',de:'Large predator of the sea',v:a(AN,{skeleton:3,aggress:0.85,size:3,motility:0.9,sensing:0.8,vasc:2,fecund:10})},
 {g:'sea',id:'octopus',e:'🐙',ko:'문어·돌고래',en:'Octopus / dolphin',dk:'바다의 영리한 동물',de:'Clever animal of the sea',v:a(AN,{neural:0.88,multicell:0.9,skeleton:0,camo:0.8,size:0.8,aggress:0.6,sensing:0.85,motility:0.8,vasc:2})},
 {g:'land',id:'mushroom',e:'🍄',ko:'버섯·곰팡이',en:'Mushroom / mold',dk:'죽은 생물을 분해해 빨아들이는 균류',de:'Fungus that breaks down dead matter and absorbs it',v:a(AN,{habitat:0.8,dryTol:0.5,motility:0.05,sensing:0.05,size:0.05,multicell:0.7,aggress:0,skeleton:0,vasc:0,symmetry:1,repro:4|16,saltopt:5,radres:0.5,fecund:1000,dispersal:0.6})},
 {g:'land',id:'snail',e:'🐌',ko:'달팽이',en:'Land snail',dk:'한쪽으로 감긴 껍데기를 이고 사는 동물',de:'Animal carrying a shell coiled to one side',v:a(AN,LAND,{symmetry:0,skeleton:2,motility:0.25,size:0.03,aggress:0.1,armor:0.5,repro:32|64})},
 {g:'land',id:'earthworm',e:'🪱',ko:'지렁이',en:'Earthworm',dk:'흙 속을 파고드는 벌레',de:'Burrows through soil',v:a(AN,LAND,{skeleton:1,motility:0.3,size:0.15,aggress:0,repro:32|64})},
 {g:'land',id:'insect',e:'🐜',ko:'곤충',en:'Insect',dk:'외골격을 가진 작은 육상 절지동물',de:'Small land arthropod with an exoskeleton',v:a(AN,LAND,{skeleton:2,size:0.015,aggress:0.2,motility:0.7,fecund:300,vasc:1})},
 {g:'land',id:'spider',e:'🕷️',ko:'거미·사마귀',en:'Spider / mantis',dk:'독으로 사냥하는 절지동물',de:'Arthropod hunting with venom',v:a(AN,LAND,{skeleton:2,aggress:0.8,size:0.03,toxin:0.6,motility:0.6,sensing:0.6,vasc:1})},
 {g:'land',id:'tortoise',e:'🐢',ko:'거북·이구아나',en:'Tortoise / iguana',dk:'변온성 초식 파충류',de:'Cold-blooded plant-eating reptile',v:a(AN,LAND,{skeleton:3,thermo:0,aggress:0.15,size:0.6,armor:0.8,motility:0.3,fecund:10,topt:303})},
 {g:'land',id:'croc',e:'🐊',ko:'도마뱀·악어',en:'Lizard / crocodile',dk:'변온성 육식 파충류',de:'Cold-blooded predatory reptile',v:a(AN,LAND,{skeleton:3,thermo:0,aggress:0.8,size:2,motility:0.6,sensing:0.6,fecund:20,topt:303})},
 {g:'land',id:'deer',e:'🦌',ko:'사슴·소',en:'Deer / cattle',dk:'무리 지어 풀을 뜯는 온혈 동물',de:'Warm-blooded grazer living in herds',v:a(AN,LAND,{skeleton:3,thermo:2,aggress:0.1,size:1.5,social:0.6,motility:0.7,sensing:0.6,fecund:1,parental:0.6})},
 {g:'land',id:'wolf',e:'🐺',ko:'늑대·고양잇과',en:'Wolf / big cat',dk:'온혈 육식 동물',de:'Warm-blooded predator',v:a(AN,LAND,{skeleton:3,thermo:2,aggress:0.85,size:1.2,social:0.7,sensing:0.8,motility:0.85,fecund:4,parental:0.6})},
 {g:'land',id:'primate',e:'🐒',ko:'영장류·까마귀',en:'Primate / crow',dk:'뇌가 발달한 육상 동물',de:'Land animal with a large brain',v:a(AN,LAND,{neural:0.88,multicell:0.9,skeleton:3,thermo:2,size:1,social:0.7,sensing:0.8,motility:0.7,parental:0.8,fecund:1,aggress:0.3})},
];
const GROUPS=[['micro',L('미생물','Microbes')],['plant',L('식물·조류·군체','Plants, algae & colonies')],['sea',L('바다 동물','Sea animals')],['land',L('육지 동물','Land animals')]];
/* 문명 지능: 엔진의 문명 조건(E.CIV_REQ: 신경 0.85·사회성 0.75·몸 1 cm 이상)을 넉넉히 넘긴다 */
function civify(v){const R=E.CIV_REQ||{neural:0.85,social:0.75,size:0.01};return Object.assign({},v,{cell:1,multicell:Math.max(v.multicell||0,0.9),neural:Math.max(0.92,R.neural+0.05),social:Math.max(v.social||0,R.social+0.1),sensing:Math.max(v.sensing||0,0.85),size:Math.max(v.size||0,Math.max(0.5,R.size)),parental:Math.max(v.parental||0,0.75),aerobic:2,vasc:2,o2tol:Math.max(v.o2tol||0,0.7)},(v.habitat||0)>0.55&&(v.skeleton||0)<2?{skeleton:3}:{});} // 뭍에서 큰 몸은 골격이 있어야 중력을 버틴다
const isMicro=k=>k.g==='micro';
function genomeOf(k,civ){return genomeFromPreset(civ&&!isMicro(k)?civify(k.v):k.v);}

/* ---------- 먹이가 되는 생산자와 함께 시작 ----------
   섭취형 생물(동물·분해자·포식 미생물)은 혼자 시작하면 먹을 것이 없어 굶어 죽는다(엔진 규칙). 그래서 여기서 고른 섭취형 생물이 첫 유전체로
   남아 있으면, 시작할 때 이 행성에 맞춘 원시 생산자(광합성 미생물)를 먼저 심고, 생산자가 퍼지면 가장 큰 생산자 개체군 절반을 고른 생물로 바꿔 '도착'시킨다.
   (우주 시뮬에서 가져온 지적 종을 위한 site-preload.js의 방식과 같다. 유전체를 손으로 바꾸면 이 동작은 꺼진다.) */
const SPK='evo-tailor-sp';
let SP=null;try{SP=JSON.parse(localStorage.getItem(SPK)||'null');}catch(e){}
const setSP=v=>{SP=v;try{if(v)localStorage.setItem(SPK,JSON.stringify(v));else localStorage.removeItem(SPK);}catch(e){}};
const needsEscort=g=>E.decode(g).hetero>=0.5;
const dnaOf=g=>{try{return E.toDNA(g);}catch(e){return '';}};
const isSP=cfg=>!!(SP&&cfg&&cfg.genome&&dnaOf(cfg.genome)===SP.dna);
const oDiag=E.diagnose,oInit=E.init,oStep=E.step;
const okOf=d=>d.via>0.6&&d.net>0.045&&d.viable>0.08;
function score(d){return Math.min(1,d.via)+4*clamp(d.net,-0.25,0.25)+d.viable;}
const prodCache=new Map();
function producerFor(cfg,d0){
 const key=JSON.stringify([cfg.star,cfg.planet]);if(prodCache.has(key))return prodCache.get(key);
 const s=d0.s,T=s.clim.Ts,aer=(+cfg.planet.o2||0)>1;
 const a0={photo:0.9,chemo:0.03,hetero:0.07,oxygenic:aer?1:0,aerobic:aer?1:0,o2tol:aer?0.7:0.15,pigment:E.bestPig(s.star.T,aer?1:0,2).l,topt:clamp(T+5,240,370),ttol:24,depth:0.12,radres:0.5,nfix:0.4,hgt:0.4,saltopt:clamp(+cfg.planet.salinity||35,0,250),phopt:clamp(+cfg.planet.ph||7,1,13)};
 const cands=[a0,Object.assign({},a0,{photo:0.3,chemo:0.65,hetero:0.05,depth:0.6,topt:clamp(T+20,250,370),ttol:30}),Object.assign({},a0,{photo:0.05,chemo:0.85,hetero:0.1,depth:0.8,pigment:850,topt:clamp(Math.max(T+35,300),250,380),ttol:25,dormancy:0.5})];
 let best=null;for(const v of cands){const g=genomeFromPreset(v);const d=oDiag(Object.assign({},cfg,{genome:g}));const sc=score(d);if(!best||sc>best.sc)best={g,d,sc};if(okOf(d))break;}
 if(prodCache.size>40)prodCache.clear();prodCache.set(key,best);return best;}
E.diagnose=function(cfg){const d=oDiag.apply(this,arguments);
 try{if(isSP(cfg)){const p=producerFor(cfg,d);const ok=okOf(p.d);
  d.tlEscort={ok,dp:p.d,note:L(`혼자서는 먹이가 없어서, 시작하면 이 행성에 맞춘 원시 생산자를 먼저 심고 생산자가 퍼지면 이 생물이 도착합니다(위 에너지 수지는 먹이가 없을 때의 값). 원시 생산자: ${ok?'살아남을 수 있습니다':'살아남기 어렵습니다'}.`,`On its own it has nothing to eat, so the simulation first plants a primordial producer suited to this planet and this organism arrives once the producers spread (the energy balance above is without food). Primordial producer: ${ok?'can survive':'struggles to survive'}.`)};}}catch(e){}
 return d;};
E.init=function(cfg,opts){
 if((opts&&opts.noLife)||!isSP(cfg))return oInit.apply(this,arguments);
 const p=producerFor(cfg,oDiag(cfg));const s=oInit.call(this,Object.assign({},cfg,{genome:p.g}),opts);
 try{if(s.species[0])E.rename(s,0,L('원시 생산자','Primordial producer'));s._tlSp={g:E.fromDNA(SP.dna),name:SP.name,n:0};}catch(e){}
 return s;};
E.step=function(s){const r=oStep.apply(this,arguments);const u=s&&s._tlSp;if(!u||u.done)return r;u.n++;
 const cap=(s.cfg&&s.cfg.sim&&s.cfg.sim.cap)||2200;
 // 생산자가 상한의 35%까지 퍼지면, 늦어도 150단계가 지나 생산자 개체군이 80개 이상이면 도착
 if(s.agents.length>=Math.max(300,cap*0.35)||(u.n>=150&&s.agents.length>=80)){u.done=true;
  try{const cnt={};s.agents.forEach(a=>{cnt[a.sp]=(cnt[a.sp]||0)+1;});const big=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x])[0];
   const t=E.editSpecies(s,+big,u.g,'split');
   if(t){const ev=s.events[s.events.length-1];if(ev&&/^\[(유전자 조작|Genetic engineering)\]/.test(ev.text)){s.events.pop();const i=s.newEv.indexOf(ev);if(i>=0)s.newEv.splice(i,1);}
    const C=s.cell;if(C&&E.decode(u.g).habitat>0.6){const land=[],coast=[];for(let c=0;c<C.ocean.length;c++)if(!C.ocean[c]){land.push(c);if(C.coast&&C.coast[c])coast.push(c);}const pool=coast.length?coast:land;if(pool.length)s.agents.forEach(a=>{if(a.sp===t.id&&C.ocean[a.c])a.c=pool[Math.floor(s.rng()*pool.length)];});}
    try{E.rename(s,t.id,u.name);}catch(e){}
    E.logEv(s,'birth',L(`${u.name} 도착 — 원시 생산자 위에 개체군 ${Math.floor(cnt[big]/2)}개가 자리 잡음`,`${u.name} arrives — ${Math.floor(cnt[big]/2)} populations settle on top of the primordial producers`));}}catch(e){}}
 return r;};

/* ---------- 환경 최적화 ----------
   생물의 최적 온도·염도·pH·호흡 방식에 맞춰 행성을 만들고, 표면 온도가 최적 온도에 오도록 궤도 거리를 이분 탐색한 뒤
   엔진의 생존 판정(E.diagnose)이 가장 좋은 별을 고른다. */
const PR=k=>{const p=U.PLANET_G.flatMap(g=>g.items).find(x=>x.k===k);return p?[p.min,p.max]:[0,1e9];};
function envFor(g){
 const V=E.decode(g);const tgt=V.topt-273.15;const land=V.habitat>0.55;
 const stars=V.photo>=0.5?[0,1,4,2]:[0,1];const needE=needsEscort(g);
 let best=null;
 for(const si of stars){
  const c={star:Object.assign({},U.cfg.star,STAR_PRE[si][1]),planet:Object.assign({},U.cfg.planet),sim:Object.assign({},U.cfg.sim),genome:g};
  c.star.flare=E.flareAuto(c.star.mass);
  applyPlanetPreset(c,PLANET_PRE[V.aerobic_i>=1?1:0][1]);
  const P=c.planet;P.lock=0;P.ecc=0.017;P.tilt=23.4;P.grow=0;
  P.ocean=land?(V.habitat>0.8?45:60):V.depth>0.6?92:80;
  P.salinity=clamp(V.saltopt,...PR('salinity'));P.ph=clamp(V.phopt,...PR('ph'));
  P.o2=V.aerobic_i===2?21:V.aerobic_i===1?5:0;if(V.aerobic_i===0)P.o2=Math.min(P.o2,V.o2tol*2);
  if(V.chemo>=0.4){P.volc=Math.max(P.volc,2);P.iron=Math.max(P.iron,50);}
  if(V.radres<0.5)P.mag=Math.max(P.mag,1.2);
  P.co2=Math.max(P.co2,0.3); // 광합성 재료(생산자에게도 필요). 늘어난 온실효과는 아래 궤도 탐색이 맞춘다
  const Lum=starL(c);let lo=0.25,hi=2.2;
  const c0=P.co2,set=S=>{P.co2=c0;P.a=clamp(Math.sqrt(Lum/S),0.01,30);const s=oDiag(c).s,z=E.settle(s);if(!z||z.ice>0.85)return s.evap?999:s.clim.Ts-273.15;P.co2=clamp(+(z.CO2/P.pres*100).toPrecision(3),0.01,60);return z.T-273.15;}; // 화산과 풍화가 비긴 뒤의 기온을 맞추고, CO₂도 그 값에서 시작합니다
  for(let it=0;it<8;it++){const S=(lo+hi)/2;if(set(S)<tgt)lo=S;else hi=S;}
  // 이분 탐색 끝 근처 몇 곳 중 판정이 가장 좋은 곳
  let bs=null;for(const f of [0.92,1,1.08]){set((lo+hi)/2*f);const dd=oDiag(c);const sc=needE?Math.min(1,dd.via)+score(producerFor(c,dd).d):score(dd);if(!bs||sc>bs.sc)bs={sc,a:P.a,co2:P.co2,d:dd};}
  P.a=bs.a;P.co2=bs.co2;
  if(!best||bs.sc>best.sc+0.02)best={sc:bs.sc,star:c.star,planet:Object.assign({},P),d:bs.d,si};}
 return best;}

/* ---------- 창 ---------- */
const OPT_K='evo-tailor-opt';
let OPT={civ:false,env:false};try{Object.assign(OPT,JSON.parse(localStorage.getItem(OPT_K)||'{}'));}catch(e){}
const saveOpt=()=>{try{localStorage.setItem(OPT_K,JSON.stringify(OPT));}catch(e){}};
function tlOpen(){
 if(!$('setup')||$('setup').hidden)return; // 시작 전 설정 단계에서만
 if(U.tourI>=0)return;
 if(!$('sheetbg').hidden&&U.sheetLock)return;
 const ch=CH(U.cfg.sim.ch);
 const tgl=(id,on,t,d,dis)=>`<div class="row tlrow"><button type="button" class="tgl" id="${id}" aria-pressed="${on&&!dis}"${dis?' disabled':''}><span><b>${t}</b><small>${d}</small></span><i></i></button></div>`;
 openSheet(`<div class="dectag">${L('유전체 맞춤','Genome tailoring')}</div><h2 class="np">${L('첫 생명을 고르세요','Pick the first organism')}</h2>
 <p class="sdesc">${L('이 시뮬레이션에서 만들 수 있는 생물 종류입니다. 하나를 누르면 첫 생명의 유전체가 그 생물로 바뀝니다.','These are the kinds of life this simulation can build. Tap one to rewrite the first organism’s genome.')}</p>
 <div class="grp tlsw">
 ${tgl('tlCiv',OPT.civ,L('① 문명 지능','① Civilization-level intelligence'),L('문명이 생길 수 있는 수준의 뇌·사회성·몸집으로 맞춥니다(미생물 제외)','Brain, sociality and body size high enough for a civilization (not for microbes)'),!!ch)}
 ${tgl('tlEnv',OPT.env,L('② 환경까지 최적화','② Optimize the environment too'),L('이 생물이 살기 좋게 항성과 행성 조건(별 종류·궤도·대기·바다)을 자동으로 바꿉니다','Automatically changes the star and planet (star type, orbit, atmosphere, ocean) to suit this organism'),!!ch)}
 ${ch?`<p class="note tlw">${L('도전 과제 «'+esc(ch.n)+'» 중에는 항성·행성이 고정되고 원핵 단세포에서 출발하므로, 스위치는 꺼지고 고른 생물도 시작 상한(다세포성·몸 크기·육상성·신경 등)까지만 반영됩니다.','During the challenge “'+esc(ch.n)+'” the star and planet are fixed and life starts single-celled, so the switches are off and the chosen organism is kept under the starting caps.')}</p>`:''}
 </div>
 ${GROUPS.map(([gk,gn])=>`<h5>${gn}</h5><div class="tlgrid">${KINDS.filter(k=>k.g===gk).map(k=>`<button type="button" class="tlk" data-k="${k.id}"><span class="tle">${k.e}</span><b>${esc(L(k.ko,k.en))}</b><small>${esc(L(k.dk,k.de))}</small></button>`).join('')}</div>`).join('')}
 <p class="note" id="tlMsg" aria-live="polite"></p>`,
 sh=>{
  const bt=(id,key)=>{const b=sh.querySelector('#'+id);if(!b||b.disabled)return;b.onclick=()=>{OPT[key]=!OPT[key];saveOpt();b.setAttribute('aria-pressed',OPT[key]);};};
  bt('tlCiv','civ');bt('tlEnv','env');
  sh.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=KINDS.find(x=>x.id===b.dataset.k);if(!k)return;
   const civ=!ch&&OPT.civ&&!isMicro(k),env=!ch&&OPT.env;
   if(env){sh.querySelectorAll('.tlk').forEach(x=>x.disabled=true);b.classList.add('busy');$('tlMsg').textContent=L('이 생물에 맞는 별과 행성을 찾는 중…','Searching for a star and planet that suit it…');}
   setTimeout(()=>pick(k,civ,env),30);});
 });
}
function pick(k,civ,env){
 const g=genomeOf(k,civ);for(let i=0;i<NG;i++)g[i]=Math.round(g[i]*255)/255;E.normShare(g);
 let envRes=null;
 if(env){envRes=envFor(g);if(envRes){U.cfg.ext.star=0;U.cfg.ext.planet=0;Object.assign(U.cfg.star,envRes.star);Object.assign(U.cfg.planet,envRes.planet);}}
 // 도전 과제면 시작 상한까지 낮춘다(시작할 때와 같은 규칙)
 const c=CH(U.cfg.sim.ch);const capped=[];if(c)for(const kk in (c.lock||{})){const i=GI[kk];if(i==null)continue;if(E.toReal(i,g[i])>c.lock[kk]+1e-12){g[i]=E.toNorm(i,c.lock[kk]);capped.push(kk);}}
 if(capped.length)E.normShare(g);
 U.cfg.genome=g;
 setSP(needsEscort(g)?{dna:dnaOf(g),name:L(k.ko,k.en)}:null);
 save();closeSheet();
 if(U.step!==2)goStep(2);else renderStage();changed(true);
 let msg=L(k.ko,k.en)+(civ?L(' · 문명 지능',' · civilization intelligence'):'')+L('(으)로 유전체를 맞췄습니다',': genome set');
 const fd=E.diagnose({star:U.cfg.star,planet:U.cfg.planet,sim:Object.assign({},U.cfg.sim),genome:U.cfg.genome});
 const fok=fd.tlEscort?(fd.tlEscort.ok&&fd.via>0.6):okOf(fd);
 if(envRes){const Ts=fd.s.clim.Ts-273.15;msg+=L(` — 환경: ${STAR_PRE[envRes.si][0]}, 궤도 ${envRes.planet.a.toFixed(2)} AU, 평균 ${Ts.toFixed(0)}°C`,` — environment: ${STAR_PRE[envRes.si][0]}, orbit ${envRes.planet.a.toFixed(2)} AU, mean ${Ts.toFixed(0)}°C`);}
 if(fd.tlEscort)msg+=L(' · 원시 생산자와 함께 시작',' · starts with primordial producers');
 msg+=fok?L(' · 살아남을 수 있습니다',' · it can survive'):L(' · 생존이 어렵습니다(판정 칸 참고)',' · survival is hard (see the verdict)');
 if(capped.length)msg+=L(' — 도전 과제 시작 상한 적용',' — challenge starting caps applied');
 toast({kind:'good',text:msg,y:0});
}

/* ---------- 두 번 누르기 감지(설정 화면만): 도우미 버튼, 도우미 카드 제목 ----------
   카드 머리는 누르는 순간 포인터를 붙잡아(끌기) click이 머리 전체로 가므로, 누른 곳이 제목이었는지는 pointerdown에서 기억한다 */
let last={t:0,kind:'',open:null},downTitle=false;
const onSetup=()=>$('setup')&&!$('setup').hidden;
document.addEventListener('pointerdown',e=>{downTitle=!!(e.target.closest&&e.target.closest('#hlpH b,#hlpH .hlpd'));},true);
document.addEventListener('click',e=>{if(!e.target.closest||!onSetup())return;
 const btn=e.target.closest('.bHelp');const kind=btn?'btn':(downTitle&&e.target.closest('#hlpH'))?'title':'';
 if(!kind)return;const now=performance.now();
 if(last.kind===kind&&now-last.t<450){const was=last.open;last={t:0,kind:'',open:null};
  // 도우미 버튼은 두 번 눌리며 켜졌다 꺼지므로, 이 click 처리가 끝난 뒤 처음 상태로 되돌린다
  if(kind==='btn'&&was!=null)setTimeout(()=>{if(HLP.open!==was)hlpShow(was);},0);
  setTimeout(tlOpen,10);return;}
 last={t:now,kind,open:HLP.open};},true);
// 설정 화면에서 카드 제목을 두 번 누르면 '제자리로' 대신 유전체 맞춤(제목 밖 머리 부분은 그대로 제자리로)
document.addEventListener('dblclick',e=>{if(onSetup()&&e.target.closest&&e.target.closest('#hlpH b,#hlpH .hlpd'))e.stopPropagation();},true);
{const b=$('bHelp');if(b)b.title=L('누르면 진화 도우미 · 두 번 누르면 유전체 맞춤','Tap: evolution helper · double-tap: genome tailoring');}

const st=document.createElement('style');
st.textContent=`.bHelp{touch-action:manipulation}
.tlsw{padding:4px 14px;margin:6px 0 4px}.tlrow{padding:9px 0}.tlrow .tgl span{display:flex;flex-direction:column;gap:1px}.tlrow .tgl b{font-weight:600;font-size:14.5px}.tlrow .tgl small{color:var(--muted);font-size:12.5px;line-height:1.45}
.tlrow .tgl[disabled]{opacity:.5;cursor:not-allowed}
.tlgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.tlk{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;border:1px solid var(--line);background:rgba(255,255,255,.03);border-radius:10px;padding:8px 10px;min-height:64px}
.tlk:hover{border-color:var(--acc)}.tlk:disabled{opacity:.45;cursor:wait}.tlk.busy{opacity:1;border-color:var(--acc);background:rgba(79,227,176,.08)}
.tlk .tle{font-size:20px;line-height:1.1}.tlk b{font-size:13.5px;font-weight:600}.tlk small{font-size:11.5px;color:var(--muted);line-height:1.35}
.tlw{color:var(--warn)}`;
document.head.appendChild(st);
window.EVO_TAILOR={open:tlOpen,kinds:KINDS,genomeOf,envFor};
})();
