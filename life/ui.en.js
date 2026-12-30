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
function fmtGyr(v){if(EN)return v<1?fx(v*1000,v<0.1?1:0)+' Myr':fx(v,v<10?2:1)+' Gyr';return v<0.1?Math.round(v*1000)/100+' ×10⁸ yr':(v*10<10?fx(v*10,1):Math.round(v*10))+' ×10⁸ yr';}

/* ================= 설정 정의 (x: 상호작용) ================= */
const STAR_P=[
 {k:'mass',n:'Mass',min:0.08,max:8,log:1,d:'In solar masses (M☉)',f:v=>fx(v,v<1?2:1)+' M☉',x:[['star.age0','Heavier stars live shorter, leaving too little time for life to evolve'],['pigment','Star temperature → light color → favored photosynthetic pigment'],['planet.a','Luminosity sets the distance of the habitable zone'],['star.flare','Light red dwarfs flare often'],['planet.lock','Tidal locking is common close to light stars']]},
 {k:'age0',n:'Age of the star when life begins',min:0.01,max:14,log:1,d:'Young stars are dimmer (the Sun started at about 70% of today) and brighten with age',f:v=>fmtGyr(v),x:[['star.mass','Past its lifetime, it has already become a giant'],['planet.co2','A brightening star heats the planet — weathering lowers CO₂ and partly compensates']]},
 {k:'metal',n:'Metallicity [Fe/H]',min:-1,max:0.5,d:'Fraction of heavy elements (log scale, Sun = 0)',f:v=>(v>=0?'+':'')+fx(v,2),x:[['chemo','More chemical energy at vents']]},
 {k:'flare',n:'Flare activity',min:0,max:1,d:'Sudden bursts of UV and particles. Adjusts automatically when you change the mass',f:v=>Math.round(v*100)+'%',x:[['planet.mag','The magnetic field shields against it'],['radres','Needs radiation resistance'],['planet.pres','Slowly strips away the atmosphere']]},
];
const PLANET_G=[
 {g:'Orbit and rotation',items:[
  {k:'a',n:'Orbital radius',min:0.01,max:30,log:1,d:'Mean distance from the star (Earth = 1 AU). Received light falls with the square of distance',f:v=>fx(v,v<0.1?3:2)+' AU',x:[['star.mass','Received light depends on the star\'s luminosity'],['planet.lock','Close in means tidal locking'],['planet.co2','Sets surface temperature together with the greenhouse effect']]},
  {k:'ecc',n:'Orbital eccentricity',min:0,max:0.8,d:'0 is a circle; larger means a more stretched ellipse',f:v=>fx(v,3),x:[['ttol','Larger yearly temperature swings → wider tolerance needed']]},
  {k:'lock',n:'Tidal locking',tog:1,d:'Always faces the star with the same side. The day side is hot and the night side frozen',x:[['planet.pres','A thick atmosphere carries heat to the night side'],['topt','The day–night boundary (terminator) is habitable']]},
  {k:'tilt',n:'Axial tilt',min:0,max:90,d:'Strength of the seasons. 0° means no seasons; 90° gives poles half a year of day and half of night',f:v=>fx(v,1)+'°',x:[['ttol','Stronger seasons → wider tolerance needed'],['thermo','Favors warm-bloodedness']]},
  {k:'rot',n:'Rotation period (day length)',min:2,max:5000,log:1,d:'The longer the day, the bigger the day–night temperature difference',f:v=>v<48?fx(v,1)+' h':fx(v/24,1)+' days',x:[['ttol','Long days mean large daily temperature swings']]},
 ]},
 {g:'Planet body',items:[
  {k:'mass',n:'Mass',min:0.05,max:15,log:1,d:'In Earth masses (M⊕)',f:v=>fx(v,2)+' M⊕',x:[['planet.pres','Heavier planets hold on to their atmosphere better'],['skeleton','Stronger gravity → land life needs stronger skeletons']]},
  {k:'mag',n:'Magnetic field strength',min:0,max:5,d:'Earth = 1. Shields against stellar wind and cosmic rays',f:v=>fx(v,2)+'×',x:[['radres','Blocks particle radiation'],['planet.pres','Prevents atmospheric escape']]},
  {k:'volc',n:'Volcanism & tectonics',min:0,max:3,d:'Source of vent chemical energy and CO₂ outgassing',f:v=>fx(v,2)+'×',x:[['planet.co2','Supplies CO₂ → warming'],['chemo','Vent energy'],['planet.o2','Reducing gases consume oxygen']]},
  {k:'moon',n:'Moon tidal strength',min:0,max:3,d:'Strength of the tides raised by a large moon (Earth = 1; the young Moon was closer, 2 or more). Broad intertidal zones make the move from water to land easier, and the moon damps the wobble of the axis so seasons stay stable',f:v=>fx(v,2)+'×',x:[['habitat','Wider intertidal zones let half-adapted life survive on coasts'],['ttol','With a weak moon the axis wobbles → larger seasonal swings'],['planet.tilt','Holds the axial tilt steady']]},
 ]},
 {g:'Atmosphere',items:[
  {k:'pres',n:'Surface pressure',min:0.001,max:200,log:1,d:'Total pressure of all gases combined (Earth = 1 bar). The gas fractions below share this total; each gas\'s partial pressure = fraction × total pressure',f:v=>(v<0.01?v.toExponential(1):v<10?fx(v,2):fx(v,0))+' bar',x:[['planet.co2','Higher pressure strengthens the greenhouse effect'],['radres','A thick atmosphere blocks radiation'],['photo','Too thick and less light gets through'],['planet.ocean','Pressure sets the boiling point of water']]},
  {k:'co2',n:'Carbon dioxide',min:0.0001,max:100,log:1,d:'The main greenhouse gas and raw material for photosynthesis. Value shown as fraction · partial pressure',f:v=>fpct(v)+'% · '+gasP(v),x:[['photo','Raw material for photosynthesis'],['planet.volc','Supplied by volcanoes, removed by rock weathering'],['planet.ocean','Too hot and the oceans evaporate (runaway greenhouse)']]},
  {k:'ch4',n:'Methane',min:0.00001,max:10,log:1,d:'A strong greenhouse gas',f:v=>fpct(v)+'% · '+gasP(v),x:[['planet.o2','Oxygen destroys methane'],['chemo','Anaerobic chemosynthesizers produce methane']]},
  {k:'o2',n:'Oxygen',min:0,max:40,d:'Present-day Earth 21% (0.21 bar). Primordial planets have almost none',f:v=>fx(v,v<1?2:1)+'% · '+gasP(v),x:[['aerobic','Fuel for aerobic respiration'],['o2tol','Toxic to anaerobes'],['radres','Ozone layer → less UV'],['size','A requirement for large animals']]},
  {k:'cloud',n:'Cloud cover',min:0,max:1,d:'Reflects light and cools the planet',f:v=>Math.round(v*100)+'%',x:[['planet.a','Reflects incoming light, lowering temperature'],['photo','Less light at the surface']]},
 ]},
 {g:'Ocean',items:[
  {k:'ocean',n:'Ocean coverage',min:0,max:100,d:'Area covered by ocean at the start. 0 is a desert planet; 100 is an ocean world with no continents',f:v=>Math.round(v)+'%',x:[['habitat','Needs land to move onto land'],['planet.co2','More land means more weathering and less CO₂']]},
  {k:'grow',n:'Continental growth',min:0,max:60,d:'New land that rises above the sea over 4 billion years (share of the planet’s area). Earth is about 24 points: only a few percent was land at first, and most of today’s land emerged around 2.5 billion years ago. At 0 the ocean area stays the same',f:v=>v<0.5?'none':'+'+Math.round(v)+' pts',x:[['habitat','Land must emerge before life can move onto it'],['planet.co2','More land speeds up weathering and lowers CO₂']]},
  {k:'salinity',n:'Salinity',min:0,max:250,d:'Earth\'s ocean is 35‰',f:v=>Math.round(v)+'‰',x:[['saltopt','Must match the optimal salinity']]},
  {k:'ph',n:'Ocean pH',min:1,max:13,d:'7 is neutral',f:v=>fx(v,1),x:[['phopt','Must match the optimal pH'],['planet.volc','(Event) major eruptions acidify the ocean']]},
  {k:'iron',n:'Dissolved iron (Fe²⁺)',min:0.0001,max:1000,log:1,d:'The oxygen-free early ocean held dissolved iron (about 50 µM; today below 1 nM). It feeds iron-oxidizing microbes and absorbs photosynthetic oxygen first, sinking as banded iron formations — oxygen builds up in the air only once the iron runs out',f:v=>v<0.01?fx(v*1000,2)+' nM':v<10?fx(v,2)+' µM':fx(v,0)+' µM',x:[['chemo','Energy source for iron-oxidizing chemosynthesis'],['planet.o2','Absorbs oxygen and delays the Great Oxidation'],['oxygenic','Oxygenic photosynthesis rusts the iron']]},
  {k:'phos',n:'Phosphate (nutrient)',min:0.01,max:20,log:1,d:'Concentration of phosphorus (P), essential for DNA and ATP (today\'s ocean averages about 2 µM). Sets the growth ceiling of ocean producers. Too much feeds algal blooms that rot and strip the sea of oxygen (eutrophication)',f:v=>fx(v,v<1?2:1)+' µM',x:[['photo','Growth ceiling of photosynthetic producers'],['nfix','Nitrogen fixation pays off more when phosphorus is plentiful'],['planet.o2','Too much → eutrophication → higher euxinia risk']]},
 ]},
];
const PLANET_P=PLANET_G.flatMap(g=>g.items);
function fmtYr(y){if(y<1e6)return Math.round(y).toLocaleString()+' yr';if(y<1e9)return fx(y/1e6,y<1e7?1:0)+' Myr';if(y<1e12)return fmtGyr(y/1e9);if(y<1e16)return fx(y/1e12,y<1e13?1:0)+' trillion yr';return 'over 10 quadrillion yr';}
const TLX={rotSame:' · same as the orbit',
 forced:(T,A,P)=>`<b>Locked automatically</b> — at this distance the star's tides stop the spin in about ${T}, far less than the planet's age of ${A}, so it must already be locked. A day lasts one orbit (${P}).`,
 never:(T,A,L)=>`<b>Cannot be locked</b> — stopping the spin would take about ${T}, far longer than the planet's age of ${A}. Move it closer to the star to lock it.${L?` It will lock during the simulation once the star is older than ${L}.`:''}`,
 free:(T,A,L)=>`<b>Your choice</b> — stopping the spin takes about ${T}, close to the planet's age of ${A}. The real outcome depends strongly on the interior and on ocean and atmospheric friction, so science leaves it open.${L?` If left unlocked, it locks once the star is older than ${L}.`:''}`};
function tidalSync(){const p=cfg.planet;if(!p||!(p.a>0)||!(p.mass>0))return null;const r=E.tidalLock(cfg.star,p);
 if(r.zone==='forced')p.lock=1;else if(r.zone==='never')p.lock=0;if(p.lock>0.5)p.rot=r.Porb;tidalUI(r);return r;}
function tidalUI(r){const row=$('p_planet_lock');if(!row)return;const on=cfg.planet.lock>0.5;const b=row.querySelector('[data-tog="lock"]');if(b){b.setAttribute('aria-pressed',on);b.disabled=r.zone!=='free';}
 const rp=PLANET_P.find(x=>x.k==='rot'),ri=$('planet_i_rot'),ro=$('planet_o_rot'),rn=document.querySelector('#p_planet_rot input[data-nx]');
 if(ri){ri.disabled=on;ri.value=toN(effP(rp,'planet'),cfg.planet.rot);}if(ro)ro.textContent=rp.f(cfg.planet.rot)+(on?TLX.rotSame:'');if(rn){rn.disabled=on;if(on)rn.value=numStr(cfg.planet.rot);}
 let n=row.querySelector('.tlnote');if(!n){n=document.createElement('p');n.className='tlnote';row.appendChild(n);}
 const T=fmtYr(r.t),A=fmtYr(r.age),L=r.t*10<14e9?fmtYr(r.t*10):'';n.className='tlnote '+r.zone;
 n.innerHTML=r.zone==='forced'?TLX.forced(T,A,rp.f(r.Porb)):r.zone==='never'?TLX.never(T,A,L):TLX.free(T,A,on?'':L);}
const SIM_P=[
 {k:'tick',n:'Time per step',min:1e4,max:3e6,log:1,d:'This much time passes each step. The simulation is checked against Earth’s history at 1 Myr per step. Shorter steps keep the same pace and calculate in finer detail. 3 Myr is for a quick look: evolution runs 10–20% late and species counts come out about twice as high',f:v=>E.fmtYears(v)},
 {k:'seeds',n:'Starting populations',min:1,max:60,int:1,d:'Number of populations (dots) starting with the same genome',f:v=>Math.round(v)+''},
 {k:'start',n:'Starting location',sel:[['auto','Most habitable spot'],['vent','hydrothermal vent'],['shallow','shallow sea'],['deep','deep sea'],['land','land']],d:'Places it at the spot best suited to the first life within the chosen terrain'},
 {k:'cap',n:'Maximum populations',min:500,max:5000,int:1,d:'Upper limit of dots at once. Higher values may slow your device',f:v=>Math.round(v)+''},
 {k:'impact',n:'Large asteroid impact rate',min:0,max:5,d:'Average number of dinosaur-killer impacts (10 km or larger) per 100 Myr (modern Earth = about 1). Smaller ones fall more often (5 km or larger: 5 times as many), and in a young system, before the star is 1 Gyr old, all of them are up to 8 times more frequent',f:v=>fx(v,2)+'/100 Myr',x:[['planet.pres','A thick atmosphere only breaks up and burns small asteroids (Earth\'s atmosphere about 50 m, Venus\'s under about 1.5 km). It cannot stop those several km across']]},
 {k:'inter',n:'Choice event frequency',min:0,max:3,d:'Occasionally the simulation pauses and presents a situation with choices. Your choice changes the conditions of the planet and its life (0 = off)',f:v=>v<0.01?'off':fx(v,2)+'×'},
 {k:'civ',n:'Evolution toward civilization',tog:1,d:'When on, evolution in this world always ends up producing a civilization. Nature goes first. If it falls behind, one lineage is helped to grow its brain and sociality over generations, and oxygen is helped to build up. Around a Sun-like star a civilization arises within about 4.2 billion years at the latest, and sooner around short-lived stars. On worlds hostile to life it may be a small refuge civilization. When off, it is left to chance. Always off in challenges.'},
 {k:'power',n:'Limit divine power',tog:1,d:'When on, triggering events, editing genes and intervening in choices costs "divine power". It refills by 10 every 100 Myr and grows with achievements (max 200). When off, you can intervene freely. Always on in challenges.'},
 {k:'events',n:'Natural event frequency',min:0,max:3,d:'Frequency multiplier for natural events such as major eruptions, gamma-ray bursts, ice ages and epidemics (0 = off)',f:v=>fx(v,2)+'×'},
 {k:'evo',n:'Evolution speed multiplier',min:0.2,max:5,log:1,d:'Multiplies the size and frequency of mutations',f:v=>fx(v,2)+'×'},
 {k:'spec',n:'Genetic distance for a new species',min:0.05,max:0.3,d:'Smaller values split species more finely',f:v=>fx(v,3)},
 {k:'autoSeed',n:'Auto-find a thriving seed',tog:1,d:'Before starting, the first 100–150 Myr are pre-run, and a seed where the first life takes hold is used. Up to 8 seeds are tried; if all fail, a warning explains why. When off, the seed below is used as is.'},
 {k:'seed',n:'Random seed',num:1,d:'The same seed and settings reproduce the same terrain and the same history'},
];
const STAR_PRE=[['Sun-like G2V',{mass:1,age0:0.6,metal:0}],['Orange dwarf K',{mass:0.75,age0:1,metal:0}],['Red dwarf M',{mass:0.15,age0:1,metal:0}],['Ultracool dwarf (TRAPPIST-1-like)',{mass:0.09,age0:2,metal:0.04}],['Yellow-white F-type',{mass:1.3,age0:0.5,metal:0}],['White A-type',{mass:2,age0:0.1,metal:0}],['Blue-white B-type',{mass:4,age0:0.02,metal:0}]];
const PLANET_PRE=[
 ['Early Earth-like',{S:0.7535,ecc:0.017,mass:1,tilt:23.4,rot:12.1,lock:0,ocean:95,grow:24,salinity:35,ph:7,pres:1,co2:12,ch4:0.12,o2:0,mag:1,volc:1,cloud:0.6,moon:3.8,iron:50,phos:2}],
 ['Modern Earth-like',{S:1,age:4.57,ecc:0.017,mass:1,tilt:23.4,rot:24,lock:0,ocean:71,salinity:35,ph:8.1,pres:1,co2:0.042,ch4:0.00018,o2:21,mag:1,volc:1,cloud:0.6,moon:1,iron:0.0005,phos:2}],
 ['Tidally locked ocean planet',{S:0.9,ecc:0.01,mass:1.1,tilt:0,rot:200,lock:1,ocean:90,salinity:30,ph:7,pres:1.5,co2:1,ch4:0.03,o2:0,mag:0.6,volc:1.3,cloud:0.5,moon:0,iron:30,phos:1.5}],
 ['Super-Earth',{S:0.85,ecc:0.05,mass:5,tilt:15,rot:30,lock:0,ocean:60,salinity:40,ph:7.2,pres:4,co2:0.3,ch4:0.03,o2:0,mag:2,volc:2,cloud:0.55,moon:0.5,iron:60,phos:2.5}],
 ['Desert planet',{S:1.05,ecc:0.08,mass:0.8,tilt:25,rot:28,lock:0,ocean:12,salinity:120,ph:7.5,pres:0.7,co2:1,ch4:0.01,o2:0,mag:0.8,volc:1,cloud:0.3,moon:0.3,iron:5,phos:3}],
 ['Icy ocean moon',{S:0.12,ecc:0.01,mass:0.3,tilt:3,rot:85,lock:0,ocean:100,salinity:20,ph:8,pres:0.2,co2:0.5,ch4:0.02,o2:0,mag:0.5,volc:2.6,cloud:0.2,moon:0,iron:20,phos:0.5}],
 ['Venus-like (harsh)',{S:1.9,ecc:0.007,mass:0.82,tilt:2.6,rot:2800,lock:0,ocean:30,salinity:35,ph:6,pres:92,co2:96.5,ch4:0.001,o2:0,mag:0,volc:1.5,cloud:0.9,moon:0,iron:1,phos:1}],
 ['Mars-like (harsh)',{S:0.43,ecc:0.093,mass:0.107,tilt:25,rot:24.6,lock:0,ocean:15,salinity:60,ph:7,pres:0.006,co2:95,ch4:0.00001,o2:0.1,mag:0,volc:0.3,cloud:0.1,moon:0.01,iron:10,phos:2}],
];
const GENOME_PRE=[
 ['Primordial ocean microbe',{}],
 ['LUCA-like vent microbe',{photo:0.05,chemo:0.8,hetero:0.15,pigment:850,topt:330,ttol:18,depth:0.8,o2tol:0.1,nfix:0.2,hgt:0.5}],
 ['Cyanobacteria-like',{photo:0.9,chemo:0.02,hetero:0.08,oxygenic:1,pigment:680,aerobic:1,o2tol:0.55,topt:303,ttol:18,depth:0.12,radres:0.45,nfix:0.5,hgt:0.4}],
 ['Extremophile',{photo:0,chemo:0.8,hetero:0.2,topt:365,ttol:25,phopt:2.5,saltopt:90,radres:0.95,dormancy:0.85,depth:0.7,armor:0.4,repro:1|4,dryTol:0.8,hgt:0.4}],
 ['Primitive animal',{photo:0,chemo:0,hetero:1,cell:1,multicell:0.75,size:2e-3,motility:0.65,sensing:0.45,neural:0.3,aerobic:2,o2tol:0.7,aggress:0.45,repro:16|8,symmetry:2,skeleton:1,fecund:200,topt:295,depth:0.3,hue:200,vasc:1,migrate:0.2,hgt:0}],
 ['Land plant',{photo:1,chemo:0,hetero:0.05,oxygenic:1,pigment:670,cell:1,multicell:0.85,size:0.4,skeleton:3,habitat:0.85,aerobic:2,o2tol:0.7,topt:293,ttol:25,saltopt:5,radres:0.6,dispersal:0.7,repro:4|32,fecund:500,motility:0,symmetry:1,vasc:2,dryTol:0.6,hgt:0}],
 ['Random genome',null],
];
/* 도전 과제: 시작 유전체 상한(원핵 단세포 출발), 고정 시뮬 설정, 편집 폭 제한 — 프리셋·기본 셋업·설정 조작으로 바로 깨는 꼼수를 막는다 */
const CH_LOCK={cell:0,multicell:0.2,size:2e-5,habitat:0.05,neural:0.05,thermo:0,skeleton:0,vasc:0};
const CH_SIM={civ:0,tick:1e6,seeds:12,cap:2200,impact:1,events:1,inter:1,power:1,evo:1,spec:0.12};
const CH_GN={'cell': 'cell structure', 'multicell': 'multicellularity', 'size': 'body size', 'habitat': 'land adaptation', 'neural': 'nervous system', 'thermo': 'warm blood', 'skeleton': 'skeleton', 'vasc': 'circulation', 'oxygenic': 'photosynthesis type'};
const CHALLENGES=[
 {id:'first',n:'First steps',lv:1,star:0,planet:'Early Earth-like',limit:38e8,type:'reach',lock:Object.assign({oxygenic:0},CH_LOCK),goal:s=>!!s.ms.multi,g:'Multicellular life within 3.8 Gyr',d:'A Sun-like star and an early-Earth-like planet. You start from a prokaryotic, non-oxygenic microbe and must hurry it to eukaryotes and multicellularity. Hint: shorten generations, raise the mutation rate, and push multicellularity and body size with artificial selection.'},
 {id:'desert',n:'Desert miracle',lv:2,star:0,planet:'Desert planet',limit:15e8,type:'reach',lock:CH_LOCK,goal:s=>s.alive.length>=70,g:'70 living species within 1.5 Gyr',d:'A salty planet with only 12% ocean. The default microbe dies out at once. Hint: combine high salinity, drought and wide temperature tolerance, and use oxygenic photosynthesis, which needs only sunlight and water, for plenty of food.'},
 {id:'ice',n:'Life under the ice',lv:2,star:0,planet:'Icy ocean moon',limit:30e8,type:'hold',lock:CH_LOCK,goal:s=>s.alive.length>=30,g:'30+ living species after 3 Gyr',d:'A moon whose ocean surface froze under weak sunlight. Hydrothermal vents are the only oasis, and even their energy fades as the moon cools. Without oxygen no eukaryotes can appear, so bacteria and archaea must keep the diversity up. Hint: chemosynthesis in deep water, and speed of evolution.'},
 {id:'red',n:'Garden of the red sun',lv:3,star:2,planet:'Tidally locked ocean planet',limit:40e8,po:{ocean:70,volc:0.6,iron:10,phos:2.5}/* 뭍이 넓고 화산이 약해야 붉은 별 아래에서도 산소가 쌓인다 */,type:'reach',lock:Object.assign({},CH_LOCK,{habitat:0.2}),goal:s=>!!(s.ms.lplant||s.ms.lanim),g:'Land plants or land animals within 4.0 Gyr',d:'A dim red dwarf and a planet with permanent day on one side. Frequent flares and little light underwater, so oxygen builds up very slowly. This planet therefore has more land (30%) and weaker volcanoes than the plain preset. You start from sea life (land adaptation 20% at most). Hint: settle in with a pigment matched to red starlight and radiation protection. Once multicellular algae or animals appear, raise land adaptation and drought tolerance with artificial selection and edits.'},
 {id:'giant',n:'Planet of giants',lv:3,star:0,planet:'Super-Earth',limit:45e8,po:{S:0.76,co2:1.4},type:'reach',lock:CH_LOCK,goal:s=>!!s.ms.big,g:'A 1 m organism within 4.5 Gyr',d:'A super-Earth with more than twice Earth\'s gravity. Large bodies need a sturdy skeleton and oxygen. Hint: an endoskeleton and aerobic respiration.'},
 {id:'stars',n:'To the stars',lv:5,star:0,planet:'Early Earth-like',limit:52e8,po:{phos:3},type:'reach',lock:Object.assign({oxygenic:0},CH_LOCK),goal:s=>!!s.civWin,g:'An interstellar civilization within 5.2 Gyr',d:'Raise an intelligent, social species, found a civilization, avoid collapse and send it to another star. This planet’s sea holds 1.5 times the phosphorus of early Earth, so food is plentiful. Hint: the civilization\'s choices decide life or death.'},
 {id:'mind',n:'Toward intelligence',lv:4,star:0,planet:'Early Earth-like',limit:48e8,po:{phos:3}/* 먹이가 넉넉해야 큰 뇌를 먹여 살린다 */,type:'reach',lock:Object.assign({oxygenic:0},CH_LOCK),goal:s=>!!s.ms.smart,g:'Intelligent life within 4.8 Gyr',d:'Oxygen, eukaryotes, multicellularity, big brains: every stage must be passed, starting from a prokaryotic microbe. This planet’s sea holds 1.5 times the phosphorus of early Earth, so food is plentiful. Hint: once animals appear (around 2.2–3.0 Gyr), raise sociality and warm blood first. A brain burns a lot of energy, so only a warm-bodied animal that lives in groups and learns from others can feed a big one. Then select the nervous system of the smartest lineage. The body must also be complex (multicellularity) and longer than 35 cm.'},
];
const CH=id=>CHALLENGES.find(c=>c.id===id);
function genomeFromPreset(v){const base={};G.forEach(g=>base[g.k]=g.def);return E.genomeFromReal(Object.assign(base,v));}

/* ---------- 상태 ---------- */
const LSK='evo-life-sim-v2',TOURK='evo-life-tour-seen';
let cfg=defaultCfg();
function defaultCfg(){const c={star:Object.assign({flare:E.flareAuto(1)},STAR_PRE[0][1]),planet:{},sim:{civ:0,tick:1e6,seeds:12,start:'auto',cap:2200,impact:1,events:1,inter:1,power:1,autoSeed:1,ch:'',evo:1,spec:0.12,seed:Math.floor(Math.random()*1e6)},genome:genomeFromPreset(GENOME_PRE[0][1])};applyPlanetPreset(c,PLANET_PRE[0][1]);return c;}
function starL(c){return E.starAt(E.starBase(c.star.mass,c.star.metal),c.star.age0).L;}
function applyPlanetPreset(c,v){const o=Object.assign({grow:0},v);delete o.S;delete o.age;Object.assign(c.planet,o);{const b=E.starBase(c.star.mass,c.star.metal),d=STAR_PRE.find(z=>z[1].mass===c.star.mass);if(v.age){if(v.age<0.9*b.tau)c.star.age0=v.age;}else if(d&&c.star.age0===4.57)c.star.age0=d[1].age0;}/* Present-day Earth belongs to a star 4.57 billion years old. A planet of a young star is hot inside, and its volcanoes release more than twice as much CO₂ */{const t=['co2','ch4','o2'].reduce((a,k)=>a+(+c.planet[k]||0),0);if(t>100)for(const k of ['co2','ch4','o2'])c.planet[k]*=100/t;}c.planet.a=clamp(E.presetDist(E.starAt(E.starBase(c.star.mass,c.star.metal),c.star.age0),v,c.star),0.01,30);}
cfg.ext={star:0,planet:0,gene:0};
try{const raw=localStorage.getItem(LSK);if(raw){const o=JSON.parse(raw);const g=E.fromDNA(o.dna);if(g&&o.star&&o.planet&&o.sim){const q=o.planet;let nowE=0;if(q.grow==null){q.grow=0;if(q.ocean===82&&q.co2===6&&q.rot===16&&q.iron===50&&q.volc===1.5&&!o.sim.ch){q.ocean=95;q.grow=24;q.co2=12;q.rot=12.1;q.cloud=0.6;q.moon=3.8;q.volc=1;}else if(q.ocean===71&&q.co2===0.042&&q.rot===24&&q.volc===1&&o.star.mass===1&&o.star.age0===0.6&&!o.sim.ch)nowE=1;if(o.sim.ch)nowE=2;}/* 대륙이 자라지 않던 옛 기본 설정을 그대로 쓰던 사람은 새 기본 설정으로 옮깁니다 */if(!o.sim.ch&&q.grow===24&&q.ocean===95&&q.co2===12&&q.rot===12.1&&q.volc===1.5)q.volc=1;/* the engine now tracks interior cooling itself, so the old default 1.5 becomes 1 */cfg={star:Object.assign(cfg.star,o.star),planet:Object.assign(cfg.planet,o.planet),sim:Object.assign(cfg.sim,o.sim,{tick:Math.min(3e6,+o.sim.tick||1e6)}),ext:Object.assign({star:0,planet:0,gene:0},o.ext||{}),genome:g};if(nowE===1)applyPlanetPreset(cfg,PLANET_PRE[1][1]);else if(nowE===2)applyChallenge(cfg.sim.ch);/* the old present-day Earth type sat beside a 0.6-Gyr-old star: moved to today's solar age */}}}catch(e){}
E.setGeneExt(cfg.ext.gene);
{const t=['co2','ch4','o2'].reduce((a,k)=>a+(+cfg.planet[k]||0),0);if(t>100)for(const k of ['co2','ch4','o2'])cfg.planet[k]*=100/t;}
function applyChallenge(id){const c=CH(id);if(!c){cfg.sim.ch='';return;}cfg.sim.ch=id;cfg.ext.star=0;cfg.ext.planet=0;Object.assign(cfg.star,STAR_PRE[c.star][1]);cfg.star.flare=E.flareAuto(cfg.star.mass);applyPlanetPreset(cfg,Object.assign({},PLANET_PRE.find(x=>x[0]===c.planet)[1],c.po));Object.assign(cfg.sim,CH_SIM);}
/* 도전 규칙 적용: 시뮬 설정 고정 + 시작 유전체를 상한까지 낮춤. 바뀐 형질 이름 목록을 돌려준다 */
function chEnforce(){const c=CH(cfg.sim.ch);if(!c)return [];Object.assign(cfg.sim,CH_SIM);const g=cfg.genome,ch=[];for(const k in (c.lock||{})){const i=GI[k];if(i==null)continue;const r=E.toReal(i,g[i]);if(r>c.lock[k]+1e-12){g[i]=E.toNorm(i,c.lock[k]);ch.push(CH_GN[k]||k);}}if(ch.length){E.normShare(g);save();}return ch;}
/* 도전 중 직접 편집: 연속 형질은 ±0.1(정규화), 버튼 형질은 한 칸까지만 */
function chEditClamp(ref,g){if(!CH(S.cfg.ch))return g;const o=new Float32Array(g);for(let i=0;i<NG;i++){const ge=G[i];if(ge.opt){const n=ge.opt.length-1;const k0=Math.round(ref[i]*n);let k1=Math.round(o[i]*n);k1=Math.max(k0-1,Math.min(k0+1,k1));o[i]=k1/n;}else if(ge.type==='cont')o[i]=Math.max(ref[i]-0.1,Math.min(ref[i]+0.1,o[i]));}return E.normShare(o);}
function renderModes(){const el=$('modes');if(!el)return;const c=CH(cfg.sim.ch);
 el.innerHTML=`<div class="chips"><button type="button" class="chip${!c?' on':''}" data-mode="">Free experiment</button>${CHALLENGES.map(x=>`<button type="button" class="chip${c&&c.id===x.id?' on':''}" data-mode="${x.id}">${esc(x.n)} <span class="lv">${'★'.repeat(x.lv)}</span></button>`).join('')}</div><p class="chdesc">${c?`<b>Challenge: ${esc(c.g)}</b> — ${esc(c.d)} The star and planet are fixed; you compete through genome design and choices. Rules for every challenge: you start from a single prokaryotic cell (low multicellularity, body size, land adaptation, nerves, skeleton, warm blood), simulation settings (evolution speed, event rates, species threshold…) are fixed at standard values, and direct gene editing only moves a little at a time.`:'Experiment mode where you set the star, planet and genome freely. Choose a challenge above to get a goal and a time limit.'}</p>`;
 el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{applyChallenge(b.dataset.mode);save();renderModes();renderStage();});}
function save(){try{localStorage.setItem(LSK,JSON.stringify({star:cfg.star,planet:cfg.planet,sim:cfg.sim,ext:cfg.ext,dna:E.toDNA(cfg.genome)}));}catch(e){}}
const lsGet=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};const lsSet=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};

/* ---------- 상호작용 칩 ---------- */
function targetLabel(key){const [ns,k]=key.includes('.')?key.split('.'):['gene',key];
 if(ns==='star'){const p=STAR_P.find(x=>x.k===k);return ['Star',p?p.n:k];}
 if(ns==='planet'){const p=PLANET_P.find(x=>x.k===k);return ['Planet',p?p.n:k];}
 const g=G[GI[k]];return ['Gene',g?g.n:k];}
function xChips(x,nav){if(!x||!x.length)return '';return `<div class="xs">${x.map(([t,txt])=>{const [ns,n]=targetLabel(t);return nav?`<button type="button" class="xc" data-go="${t}"><b>↔ ${esc(ns)} · ${esc(n)}</b> ${esc(txt)}</button>`:`<span class="xc"><b>↔ ${esc(ns)} · ${esc(n)}</b> ${esc(txt)}</span>`;}).join('')}</div>`;}
function bindXChips(root){root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goTarget(b.dataset.go));}
function goTarget(key){const [ns,k]=key.includes('.')?key.split('.'):['gene',key];const st=ns==='star'?0:ns==='planet'?1:2;const id=ns==='gene'?'g_'+k:'p_'+ns+'_'+k;
 const go=()=>{const el=$(id);if(!el)return;const dt=el.closest('details');if(dt&&!dt.open){dt.open=true;gsecOpen[dt.dataset.sec]=1;gsecSave();}el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('hl');setTimeout(()=>el.classList.remove('hl'),1600);};
 if(st!==step){goStep(st,true);requestAnimationFrame(()=>requestAnimationFrame(go));}else go();}

/* ---------- 극한 환경 잠금해제 ---------- */
const PX_STAR={mass:[0.075,150],age0:[0.001,14],metal:[-3,1]};
const PX_PLANET={a:[0.003,1000],ecc:[0,0.97],tilt:[0,180],rot:[1,1e5],mass:[0.01,100],mag:[0,50],volc:[0,10],pres:[1e-5,2000],co2:[1e-5,100],ch4:[1e-7,100],o2:[0,100],salinity:[0,400],ph:[0,14],moon:[0,20],iron:[1e-6,1e5],phos:[1e-4,1000]};
const PUNIT={star:{mass:'M☉',age0:'×1 Gyr',metal:'dex',flare:'0–1'},planet:{a:'AU',ecc:'',tilt:'°',rot:'h',mass:'M⊕',mag:'×Earth',volc:'×Earth',pres:'bar',co2:'%',ch4:'%',o2:'%',cloud:'0–1',ocean:'%',grow:'pts',salinity:'‰',ph:'pH',moon:'×Earth',iron:'µM',phos:'µM'}};
const XNS={star:'star',planet:'planet'};
const xOn=ns=>!!(cfg.ext&&cfg.ext[ns]);
const _effC={};
function effP(p,ns){const X=ns==='star'?PX_STAR:ns==='planet'?PX_PLANET:null;if(!X||!X[p.k]||!xOn(ns))return p;const key=ns+p.k;if(!_effC[key])_effC[key]=Object.assign({},p,{min:X[p.k][0],max:X[p.k][1],nmin:p.min,nmax:p.max});return _effC[key];}
const numStr=v=>{if(!Number.isFinite(v))return '';const a=Math.abs(v);if(a!==0&&(a<1e-3||a>=1e6))return v.toExponential(3).replace(/\.?0+e/,'e');return String(+v.toPrecision(5));};
const isX=(p,v)=>p.nmin!=null&&(v<p.nmin-1e-12||v>p.nmax+1e-12);
function xlBox(ns){return `<label class="xlk" title="Allows entering values beyond the normal range directly"><input type="checkbox" data-xl="${ns}"${xOn(ns)?' checked':''}> Unlock extreme environments</label>`;}
function bindXl(root){root.querySelectorAll('[data-xl]').forEach(cb=>cb.onchange=()=>{const ns=cb.dataset.xl;if(cb.checked){cb.checked=false;askXl(()=>setXl(ns,true));}else setXl(ns,false);});}
function askXl(ok){if(lsGet('evo-xl-noask')==='1'){ok();return;}
 openSheet(`<div class="dectag">Unlock extreme environments</div><h2 class="np failt">Warning</h2><p class="sdesc">Extreme environments may produce abnormal environments and genomes.</p><p class="note">Only the ranges widen; the calculations still follow the laws of science. For example, you can create a gene that prefers boiling temperatures, but life still cannot survive where proteins break down. Very massive stars explode as supernovae within a few million years, and planets that are too close are swallowed by their star.</p>
 <div class="xlbtns"><button class="btn pri" id="xlOk">OK</button><button class="btn" id="xlNo">Cancel</button></div><button type="button" class="lk xlnever" id="xlNever">Don't show again</button>`,
 sh=>{sh.querySelector('#xlOk').onclick=()=>{closeSheet();ok();};sh.querySelector('#xlNo').onclick=()=>closeSheet();sh.querySelector('#xlNever').onclick=()=>{lsSet('evo-xl-noask','1');closeSheet();ok();};});}
function setXl(ns,on){cfg.ext=cfg.ext||{star:0,planet:0,gene:0};
 if(ns==='gene'){const real=G.map((ge,i)=>E.toReal(i,cfg.genome[i]));E.setGeneExt(on);let clipped=[];G.forEach((ge,i)=>{if(E.GX[ge.k]){const v=clamp(real[i],ge.min,ge.max);if(Math.abs(v-real[i])>1e-12*Math.max(1,Math.abs(real[i])))clipped.push(ge.n);cfg.genome[i]=E.toNorm(i,v);}});cfg.ext.gene=on?1:0;
  if(clipped.length)toast({kind:'ms',y:0,text:'Genes returned to the normal range: '+clipped.join(', ')});}
 else{const list=ns==='star'?STAR_P:PLANET_P,obj=cfg[ns],X=ns==='star'?PX_STAR:PX_PLANET;cfg.ext[ns]=on?1:0;const clipped=[];
  if(!on)for(const p of list)if(X[p.k]&&typeof obj[p.k]==='number'){const v=clamp(obj[p.k],p.min,p.max);if(v!==obj[p.k]){clipped.push(p.n);obj[p.k]=v;}}
  if(clipped.length)toast({kind:'ms',y:0,text:'Values returned to the normal range: '+clipped.join(', ')});}
 save();renderStage();changed();}
function bindNumX(root,list,obj,ns,after){root.querySelectorAll('input[data-nx]').forEach(el=>{if(el.dataset.ns!==ns)return;const p0=list.find(x=>x.k===el.dataset.nx);if(!p0)return;
 el.addEventListener('change',()=>{const p=effP(p0,ns);let v=parseFloat(String(el.value).replace(/,/g,''));if(!Number.isFinite(v)){el.value=numStr(obj[p.k]);return;}v=clamp(v,p.min,p.max);if(p.int)v=Math.round(v);obj[p.k]=v;el.value=numStr(v);
  const sl=$(`${ns}_i_${p.k}`);if(sl)sl.value=toN(p,v);const o=$(`${ns}_o_${p.k}`);if(o)o.textContent=p.f(v);xMark(p,ns,v);after(p.k);});});}
function xMark(p,ns,v){const row=$(`p_${ns}_${p.k}`);if(row)row.classList.toggle('xv',isX(p,v));const nx=row&&row.querySelector('input[data-nx]');if(nx&&document.activeElement!==nx)nx.value=numStr(v);}


/* ---------- 대기 조성: 총 기압 × 비율, 비율의 합은 늘 100% ----------
   CO₂·CH₄·O₂는 사용자가 정하고, 나머지(1 − 합)는 질소 같은 완충 기체가 채운다.
   한 기체를 올려 합이 100%를 넘으면 다른 두 기체를 같은 비율로 줄인다(서로의 비는 유지). */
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
 return `<div class="row" id="p_planet_n2"><div class="rl"><label>Nitrogen and other gases (auto)</label><output id="planet_o_n2">${esc((n<1e-3?'0':fpct(n))+'% · '+gasP(n))}</output></div><div class="gasbar" aria-hidden="true">${['co2','ch4','o2'].map((k,i)=>`<i style="width:${Math.min(100,cfg.planet[k])}%;background:${['#ffb36b','#c9a7ff','#6cc6ff'][i]}"></i>`).join('')}<i style="flex:1;background:rgba(150,190,210,.28)"></i></div><small>Whatever is not CO₂, methane or oxygen is filled with unreactive gas such as nitrogen (N₂), so the total is always 100%. If raising one gas pushes the total past 100%, the other two shrink in proportion.</small></div>`;}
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
 return `<div class="row${xo&&isX(p,obj[p.k])?' xv':''}" id="${id}"><div class="rl"><label for="${ii}">${esc(p.n)}<span class="xbadge">Extreme</span></label>${xo?`<span class="nxw"><input class="nx mono" data-nx="${p.k}" data-ns="${ns}" inputmode="decimal" value="${numStr(obj[p.k])}" aria-label="${esc(p.n)} direct input"><em>${esc((PUNIT[ns]||{})[p.k]||'')}</em></span>`:''}<output id="${oo}">${esc(p.f(obj[p.k]))}</output></div><input type="range" id="${ii}" data-k="${p.k}" min="0" max="1" step="0.001" value="${toN(p,obj[p.k])}"><small>${esc(p.d)}</small>${xs}</div>`;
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
 if(ge.mask){const n=E.REPRO.filter((_,b)=>(v>>b)&1);return n.length>2?n.length+' modes':n.join('·');}
 switch(ge.k){
  case 'size':return v<1e-3?fx(v*1e6,v<1e-5?1:0)+' µm':v<1e-2?fx(v*1e3,1)+' mm':v<1?fx(v*100,1)+' cm':fx(v,v<10?2:1)+' m';
  case 'topt':return fx(v-273.15,0)+'°C';
  case 'ttol':return '±'+fx(v,0)+'°C';
  case 'pigment':return fx(v,0)+' nm '+D.wlName(v);
  case 'fecund':return Math.round(v).toLocaleString()+' young';
  case 'mutrate':return v.toExponential(1);
  case 'hue':return fx(v,0)+'°';
  case 'saltopt':return fx(v,0)+'‰';
  case 'phopt':return fx(v,1);
  case 'depth':return Math.round(v*100)+'% · about '+fx(E.depthM(v),v<0.3?1:0)+' m';
  default:return Math.round(v*100)+'%';
 }}
function maskDesc(m){return E.REPRO.map((n,b)=>(m>>b)&1?`<span><b>${esc(n)}</b> ${esc(E.REPRO_D[b])}</span>`:'').join('');}
function shareBarHTML(pre,g){return `<div class="sharebar" id="${pre}shareRow"><div class="sbar">${E.SHARE.map((i,k)=>`<i id="${pre}sb${k}" style="background:${SHC[k]};width:${shareOf(g,i)*100}%"></i>`).join('')}</div><div class="slab">${E.SHARE.map((i,k)=>`<span><i style="background:${SHC[k]}"></i>${G[i].n} <b id="${pre}sbt${k}">${Math.round(shareOf(g,i)*100)}%</b></span>`).join('')}</div><small>The three energy sources always add up to 100%. Raising one lowers the others in proportion.</small></div>`;}
/* 형질 묶음(접기·펼치기) */
const GSEC={m:[['energy','Energy sources',['photo','chemo','hetero']],['photo2','Photosynthesis type',['oxygenic','pigment']],['resp','Respiration and oxygen',['aerobic','o2tol']],['grow','Growth and storage',['growth','storage']],['nutr','Securing nutrients',['nfix']]],
 t:[['temp','Temperature',['topt','ttol']],['chem','Water chemistry',['phopt','saltopt']],['place','Habitat',['depth','habitat']],['extreme','Surviving extremes',['radres','dormancy','dryTol']]],
 b:[['sizecell','Size and cells',['size','cell','multicell','vasc']],['frame','Body frame',['skeleton','armor','symmetry']],['sense','Movement, senses, brain',['motility','sensing','neural']],['look','Body temperature and color',['thermo','hue']]],
 r:[['repro','Mode of reproduction',['repro']],['young','Offspring strategy',['fecund','parental','maturity']],['evo','Evolution and dispersal',['mutrate','hgt','dispersal']]],
 e:[['eat','Eating and being eaten',['aggress','toxin','camo']],['rel','Relationships',['social','symbio']],['season','Seasonal response',['migrate']]]};
let gsecOpen={energy:1};try{const v=JSON.parse(localStorage.getItem('evo-gsec')||'null');if(v)gsecOpen=v;}catch(e){}
const gsecSave=()=>{try{localStorage.setItem('evo-gsec',JSON.stringify(gsecOpen));}catch(e){}};
/* 형질 하나가 실제로 바꾸는 것: 그 형질을 기준값(최솟값·첫 선택지)으로 둔 몸과 지금 몸의 표현형을 비교한다 */
const EFM=[['cost','Upkeep',p=>p.cost,-1,'rel'],['gainMul','Energy intake',p=>p.gainMul,1,'rel'],['mito','Aerobic efficiency',p=>p.mito,1,'rel'],['repro','Reproduction rate',p=>p.repro,1,'rel'],['genY','Generation length',p=>p.genY,-1,'x'],
 ['Bmax','Energy storage limit',p=>p.Bmax,1,'rel'],['forage','Foraging',p=>p.forage,1,'rel'],['atk','Attack',p=>p.atk,1,'abs'],['def','Defense',p=>p.def,1,'abs'],['move','Movement speed',p=>p.move,1,'rel'],
 ['disp','Dispersal',p=>p.disp,1,'abs'],['ttol','Tolerated temperature range',p=>p.ttol,1,'deg'],['sigma','Mutation step size',p=>p.sigma,1,'rel'],['mutLoad','Mutation load',p=>p.mutLoad,-1,'abs'],['infant','Juvenile mortality',p=>p.infant,-1,'pp'],
 ['offFrac','Share given to offspring',p=>p.offFrac,0,'rel'],['dorm','Dormancy (surviving disasters)',p=>p.dorm,1,'abs'],['tall','Height (light competition)',p=>p.tall,1,'abs'],['homeo','Internal homeostasis',p=>p.homeo,1,'abs'],['disease','Disease susceptibility',p=>p.disease,-1,'rel'],['mDef','Structural-deficit burden',p=>p.mDef,-1,'abs'],['nfixG','Nitrogen self-supply',p=>p.nfixG,1,'abs'],['o2cap','Internal oxygen supply',p=>p.o2cap,1,'rel'],['dry','Drought endurance',p=>p.dry,1,'abs'],['hgtP','Gene exchange',p=>p.hgtP,1,'abs'],['migr','Escaping seasons',p=>p.migr,1,'abs']];
const ENVN={nfix:'Producers gain up to +30% energy in low-oxygen, N₂-rich air',dryTol:'Less drought damage far inland',vasc:'Less oxygen shortage in large bodies; plants grow taller (light competition)',hgt:'Picks up genes from other species nearby, adapting faster',migrate:'Feels up to 60% less of the seasonal temperature swing',photo:'More light gives more energy (depends on starlight and depth)',chemo:'Gets energy only near vents and volcanoes',hetero:'Needs organisms or organic matter to eat',oxygenic:'Needs only water, and releases oxygen that changes the atmosphere',pigment:'Better match with the starlight color raises photosynthetic efficiency',
 aerobic:'Up to about 2.4× energy with plenty of oxygen, 0.2× without oxygen',o2tol:'Less oxygen toxicity in an oxygen-rich atmosphere',topt:'Survival improves the closer it is to the local temperature (no direct cost)',phopt:'Survival improves the closer it is to the local pH (no direct cost)',saltopt:'Survival improves the closer it is to the local salinity (no direct cost)',
 radres:'Less UV and radiation damage',depth:'Preferred depth — sets how close it is to light and to vents',habitat:'Can live on land, but is disadvantaged in water',size:'Large bodies need oxygen and a skeleton',cell:'Eukaryotic cells are required for multicellularity, predation and mitochondria',
 skeleton:'Supports the body on land (gravity)',symmetry:'Moving animals are fastest and find food best when bilateral. Other shapes can live too, but the larger the body, the slower and worse off they are',hue:'Only changes appearance (no effect on survival)',aggress:'Tendency to hunt other organisms',symbio:'Up to +30% energy with neighbors that feed differently',social:'Group defense and cooperation; a requirement for civilization',toxin:'Harder for predators to eat',camo:'Less visible to predators'};
function gfxCtx(pre){return {cfg:pre==='ed_'&&S?S.cfg:cfg.sim};}
function geneEff(g,i,ctx){const ge=G[i];const g1=E.normShare(new Float32Array(g));const g0=new Float32Array(g1);let base;
 if(ge.opt){if(E.toReal(i,g1[i])===0)return {same:`"${ge.opt[0]}" (baseline)`};g0[i]=E.toNorm(i,0);base=`"${ge.opt[0]}" option`;}
 else if(ge.mask){if(E.toReal(i,g1[i])===1)return {same:'Fission-only baseline'};g0[i]=E.toNorm(i,1);base='vs. fission only';}
 else{if(g1[i]<0.004)return {same:'Minimum'};if(ge.share){const others=E.SHARE.filter(j=>j!==i);let o=0;for(const j of others)o+=g0[j];g0[i]=0;others.forEach(j=>g0[j]=o>1e-6?g0[j]/o:0.5);}else g0[i]=0;base=`vs. minimum (${fmtGene(i,E.toReal(i,0),g0)})`;}
 let p1,p0;try{p1=E.pheno(g1,ctx);p0=E.pheno(E.normShare(g0),ctx);}catch(e){return null;}
 const it=[];for(const [k,n,f,dir,mode] of EFM){const a=f(p0),b=f(p1);if(!Number.isFinite(a)||!Number.isFinite(b))continue;const d=b-a;let txt=null,mag=0;
  if(mode==='rel'){if(Math.abs(a)>1e-9){const r=d/Math.abs(a)*100;if(Math.abs(r)>=1){txt=(r>0?'+':'−')+(Math.abs(r)<10?fx(Math.abs(r),1):Math.round(Math.abs(r)))+'%';mag=Math.abs(r)/100;}}else if(Math.abs(d)>0.005){txt='+'+fx(d,2);mag=Math.abs(d);}}
  else if(mode==='x'){const r=b/Math.max(1e-12,a);if(r>1.1||r<0.91){txt=r>=1?'×'+(r<10?fx(r,1):Math.round(r).toLocaleString()):'÷'+(1/r<10?fx(1/r,1):Math.round(1/r).toLocaleString());mag=Math.abs(Math.log(r));}}
  else if(mode==='deg'){if(Math.abs(d)>=0.5){txt=(d>0?'+':'−')+fx(Math.abs(d),0)+'°C';mag=Math.abs(d)/30;}}
  else if(mode==='pp'){if(Math.abs(d)>=0.005){txt=(d>0?'+':'−')+fx(Math.abs(d)*100,1)+'%p';mag=Math.abs(d)*3;}}
  else{if(Math.abs(d)>=0.01){txt=(d>0?'+':'−')+fx(Math.abs(d),2);mag=Math.abs(d);}}
  if(txt)it.push({n,txt,cls:dir===0?'nu':(d*dir>0?'up':'dn'),mag,k,d});}
 it.sort((x,y)=>(x.k==='cost'?-1:0)-(y.k==='cost'?-1:0)||y.mag-x.mag);
 // 다른 형질 때문에 효과가 막힌 경우(모형의 조건을 그대로 알려 준다)
 let lim=null;const V=p1.V,k=ge.k;
 if(k==='neural'&&V.neural>p1.neural+0.01){const cs=0.25+0.235*(p1.ls+3);lim=`Only ${Math.round(p1.neural*100)}% of the ${Math.round(V.neural*100)}% neural complexity is used now (upkeep is paid only for what is used). `+(cs<=p1.multi?'Neuron number follows body size, so the body must be larger (about 36 cm to use 85%).':`Neural complexity works only up to the level of multicellularity, so multicellularity${p1.euk?'':' and a eukaryotic cell'} is needed first.`);}
 if((k==='neural'||k==='social'||k==='thermo')&&!lim&&p1.brC0>0&&p1.neural>0.02){const b=E.brainStar(p1);if(Math.abs(b-p1.neural)>0.08)lim=`This body can feed a brain of about ${Math.round(b*100)}%. Over generations, neural complexity will ${b<p1.neural?'shrink toward that. More social life or warm blood lets it keep a larger brain':'grow toward that'}.`;}
 if(k==='multicell'&&!p1.euk&&V.multicell>0.35)lim='Prokaryotic cells only reach 35% multicellularity. A eukaryotic cell is required.';
 if(k==='thermo'&&V.thermo>p1.thermo+0.01)lim=`Thermoregulation works better in larger bodies — at the current body size only ${Math.round(p1.thermo/Math.max(1e-6,V.thermo)*100)}% is effective (fully effective from about 4 cm on land and about 1 m in water).`;
 if(k==='aggress'&&p1.wH<0.05)lim='With almost no ingestion share, predation goes unused.';
 return {base,it,lim,dc:p1.cost-p0.cost,cost:p1.cost};}
function gfxHTML(g,i,ctx){const r=geneEff(g,i,ctx);const ev=ENVN[G[i].k];if(!r)return '';
 if(r.same)return `<span class="gb">${esc(r.same)} — no direct cost or effect</span>${ev?`<span class="ge">${esc(ev)}</span>`:''}`;
 const dn=r.it.filter(x=>x.cls==='dn'),up=r.it.filter(x=>x.cls!=='dn');
 return `<span class="gb">${esc(r.base)}</span>${dn.length?`<span class="gl2">Costs</span>${dn.slice(0,5).map(x=>`<span class="dn">${esc(x.n)} ${x.txt}</span>`).join('')}`:''}${up.length?`<span class="gl2">Benefits</span>${up.slice(0,5).map(x=>`<span class="${x.cls}">${esc(x.n)} ${x.txt}</span>`).join('')}`:''}${r.lim?`<span class="gw">⚠ ${esc(r.lim)}</span>`:''}${!r.it.length&&!r.lim?'<span class="gb">No values change directly in the calculation</span>':''}${ev?`<span class="ge">${esc(ev)}</span>`:''}`;}
function secSum(g,keys,ctx){let dc=0,cost=0;const vals=keys.map(k=>{const i=GI[k];const r=geneEff(g,i,ctx);if(r&&!r.same){dc+=r.dc;cost=r.cost;}return `${G[i].n} ${fmtGene(i,E.toReal(i,E.normShare(new Float32Array(g))[i]),g)}`;});
 const pc=cost>0?dc/cost*100:0;return {txt:vals.join(' · '),pc};}
function gfxRefresh(root,g,pre){const ctx=gfxCtx(pre);root.querySelectorAll(`[data-gfx^="${pre}:"]`).forEach(el=>{const i=+el.dataset.gfx.split(':')[1];el.innerHTML=gfxHTML(g,i,ctx);});
 root.querySelectorAll(`[data-gsum^="${pre}:"]`).forEach(el=>{const id=el.dataset.gsum.split(':')[1];let keys=null;for(const c in GSEC)for(const sec of GSEC[c])if(sec[0]===id)keys=sec[2];if(!keys)return;const s=secSum(g,keys,ctx);
  el.innerHTML=`<span class="gst">${esc(s.txt)}</span>${Math.abs(s.pc)>=1?`<span class="gsc ${s.pc>0?'dn':'up'}">upkeep ${Math.round(Math.abs(s.pc))}%${s.pc>0?'':' saved'}</span>`:''}`;});}

function gNum(ge,g){const i=ge.i;if(ge.share)return shareOf(g,i)*100;const v=E.toReal(i,g[i]);return ge.min==null?v*100:v;}
function gUnit(ge){return ge.min==null?'%':(ge.u||'');}
function gIsX(ge,g){if(!E.GX[ge.k])return false;const v=E.toReal(ge.i,g[ge.i]);return v<ge.min0*(1-1e-9)-1e-12||v>ge.max0*(1+1e-9)+1e-12;}
function geneRowHTML(ge,g,pre,nav){
 const i=ge.i,cur=E.toReal(i,g[i]);let ctl;const xo=E.geneExt&&!ge.opt&&!ge.mask;
 if(ge.opt)ctl=`<div class="seg" data-gopt="${i}" role="group" aria-label="${esc(ge.n)}">${ge.opt.map((o,k)=>`<button type="button" data-v="${k}" class="${k===cur?'on':''}" aria-pressed="${k===cur}">${esc(o)}</button>`).join('')}</div>`;
 else if(ge.mask)ctl=`<div class="seg multi" data-gmask="${i}" role="group" aria-label="${esc(ge.n)}">${ge.mask.map((o,b)=>`<button type="button" data-b="${b}" class="${(cur>>b)&1?'on':''}" aria-pressed="${!!((cur>>b)&1)}">${esc(o)}</button>`).join('')}</div><div class="mdesc" id="${pre}md">${maskDesc(cur)}</div>`;
 else ctl=`<input type="range" id="${pre}gi_${i}" data-gi="${i}" min="0" max="1" step="${1/255}" value="${ge.share?shareOf(g,i):g[i]}">`;
 return `<div class="row${xo&&gIsX(ge,g)?' xv':''}" id="${pre}g_${ge.k}"><div class="rl"><label${ge.type==='cont'?` for="${pre}gi_${i}"`:''}>${esc(ge.n)}${ge.k==='hue'?` <span class="sw" id="${pre}hueSw" style="background:${D.hsl(cur,60,55)}"></span>`:''}<span class="xbadge">Extreme</span></label>${xo?`<span class="nxw"><input class="nx mono" id="${pre}gnx_${i}" data-gnx="${i}" inputmode="decimal" value="${numStr(gNum(ge,g))}" aria-label="${esc(ge.n)} direct input"><em>${esc(gUnit(ge))}</em></span>`:''}<output id="${pre}go_${i}">${esc(fmtGene(i,cur,g))}</output></div>${ctl}<small>${esc(ge.d)}</small><div class="gfx" data-gfx="${pre}:${i}">${gfxHTML(g,i,gfxCtx(pre))}</div>${xChips(ge.x,nav)}</div>`;
}
function geneEditorHTML(g,pre,nav){const ctx=gfxCtx(pre);return `<div class="gall"><button type="button" class="btn sm" data-gall="1">Expand all</button><button type="button" class="btn sm" data-gall="0">Collapse all</button><span class="mut">Small print under each trait: what that value lowers or raises, and by how much</span></div>`+Object.keys(E.CATS).map(c=>`<div class="grp" id="${pre}cat_${c}"><h3><i style="background:${CATC[c]}"></i>${E.CATS[c]}</h3>${GSEC[c].map(([id,n,keys])=>{const sm=secSum(g,keys,ctx);return `<details class="gsec" data-sec="${id}"${gsecOpen[id]?' open':''}><summary><b>${n}</b><span class="gsum" data-gsum="${pre}:${id}"><span class="gst">${esc(sm.txt)}</span>${Math.abs(sm.pc)>=1?`<span class="gsc ${sm.pc>0?'dn':'up'}">upkeep ${Math.round(Math.abs(sm.pc))}%${sm.pc>0?'':' saved'}</span>`:''}</span></summary>${id==='energy'?shareBarHTML(pre,g):''}${keys.map(k=>geneRowHTML(G[GI[k]],g,pre,nav)).join('')}</details>`;}).join('')}</div>`).join('');}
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
const STEPS=['Star','Planet','Genome','Simulation'];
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
  P.innerHTML=`<div class="fig" style="aspect-ratio:16/10"><canvas id="cvStar"></canvas></div><div class="stats" id="stStar"></div><p class="note">The green vertical line in the spectrum is the wavelength absorbed by the current genome's photosynthetic pigment; the green band below is the habitable zone where water can be liquid.</p>`;
  C.innerHTML=`<div class="grp" id="grpStarPre"><h3>Star type</h3><p>Pick a preset, then fine-tune the values. ↔ marks link to other factors connected to that value (tap to jump).</p>${chipsHTML(STAR_PRE,'sp')}</div><div class="grp"><h3>Star properties ${xlBox('star')}</h3>${STAR_P.map(p=>paramRow(p,cfg.star,'star',true)).join('')}</div>`;
  C.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{Object.assign(cfg.star,STAR_PRE[+b.dataset.sp][1]);cfg.star.flare=E.flareAuto(cfg.star.mass);renderStage();changed();});
  bindXl(C);lockIfChallenge(C);
  bindParams(C,STAR_P,cfg.star,k=>{if(k==='mass'){cfg.star.flare=E.flareAuto(cfg.star.mass);$('star_i_flare').value=cfg.star.flare;$('star_o_flare').textContent=STAR_P[3].f(cfg.star.flare);}changed();},'star');
 }else if(step===1){
  P.innerHTML=`<div class="fig" style="aspect-ratio:1/1;max-width:420px;align-self:center;width:100%"><canvas id="cvGlobe"></canvas></div><div class="legend"><span><i style="background:#2a6f96"></i>Ocean</span><span><i style="background:#d6e6ef"></i>Ice and snow</span><span><i style="background:#8d7656"></i>Land (ochre when hotter, gray when colder)</span></div><div class="stats" id="stPlanet"></div><div id="climNote" class="note"></div>`;
  C.innerHTML=`<div class="grp"><h3>Planet type ${xlBox('planet')}</h3><p>Presets automatically adjust the distance to suit the chosen star.</p>${chipsHTML(PLANET_PRE,'pp')}</div>`+
   PLANET_G.map((g,gi)=>`<div class="grp" id="grpPl${gi}"><h3>${g.g}</h3>${gi===0?'<button class="btn sm" type="button" id="bHZ" style="margin:4px 0 2px">Center of the habitable zone</button>':''}${g.items.map(p=>paramRow(p,cfg.planet,'planet',true)+(p.k==='o2'?gasRowHTML():'')).join('')}</div>`).join('');
  C.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{applyPlanetPreset(cfg,PLANET_PRE[+b.dataset.pp][1]);renderStage();changed();});
  $('bHZ').onclick=()=>{cfg.planet.a=clamp(Math.sqrt(starL(cfg)/0.85),0.01,30);renderStage();changed();};
  bindParams(C,PLANET_P,cfg.planet,k=>{if(k==='pres'||GASK.includes(k))gasSync(k);changed();},'planet');bindXl(C);
  lockIfChallenge(C);tidalSync();
 }else if(step===2){
  P.innerHTML=`<canvas class="crea" id="cvCrea" style="margin:0"></canvas><div id="phTxt"></div><div id="verd"></div><div class="dnabox"><div class="dnah"><span>Genome code · 176 bases (one gene = 4 bases = 256 levels)</span><span style="display:flex;gap:6px"><button class="btn sm" type="button" id="bCopy">Copy</button><button class="btn sm" type="button" id="bPaste">Paste</button></span></div><div class="dna" id="dna"></div><div id="pasteBox" hidden style="margin-top:8px"><textarea class="inp mono" id="pasteTa" rows="3" placeholder="176-letter genome code made of ACGT" style="font-size:13px"></textarea><div style="display:flex;gap:6px;margin-top:6px;align-items:center"><button class="btn sm pri" type="button" id="bApply">Apply</button><span class="note" id="pasteMsg"></span></div></div></div><div class="legend">${Object.entries(E.CATS).map(([k,n])=>`<span><i style="background:${CATC[k]}"></i>${n}</span>`).join('')}</div>`;
  const cats=Object.keys(E.CATS);
  C.innerHTML=`<div class="grp"><h3>Genome presets ${xlBox('gene')}</h3><p>Pick a starting point, then change traits one by one below. Traits that can't be set as a ratio (cell structure, respiration, skeleton, reproduction, etc.) are chosen with buttons.</p>${chipsHTML(GENOME_PRE,'gp')}<div class="chips" style="margin-top:10px">${cats.map(c=>`<button type="button" class="chip" data-jump="${c}"><span class="sw" style="background:${CATC[c]}"></span>${E.CATS[c]}</button>`).join('')}</div></div>`+geneEditorHTML(cfg.genome,'',true);
  C.querySelectorAll('[data-gp]').forEach(b=>b.onclick=()=>{const v=GENOME_PRE[+b.dataset.gp][1];if(v===null){const r=E.mulberry(Date.now()&0xffffff);cfg.genome=E.normShare(new Float32Array(NG).map(()=>Math.round(r()*255)/255));}else cfg.genome=genomeFromPreset(v);renderStage();changed();});
  C.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>$('cat_'+b.dataset.jump).scrollIntoView({behavior:'smooth',block:'start'}));
  bindGeneEditor(C,cfg.genome,'',()=>{$('dna').innerHTML=dnaHTML(cfg.genome);changed();});bindXl(C);
  $('dna').innerHTML=dnaHTML(cfg.genome);
  $('dna').onclick=e=>{const sp=e.target.closest('[data-gi]');if(!sp)return;goTarget(G[+sp.dataset.gi].k);};
  $('bCopy').onclick=()=>copyText(E.toDNA(cfg.genome),$('bCopy'));
  $('bPaste').onclick=()=>{$('pasteBox').hidden=!$('pasteBox').hidden;};
  $('bApply').onclick=()=>{const g=E.fromDNA($('pasteTa').value);if(!g){$('pasteMsg').textContent='176 A·C·G·T letters are needed (older 156-letter codes also work; new traits get default values).';return;}cfg.genome=g;renderStage();changed();};
 }else{
  P.innerHTML=`<div class="fig" style="aspect-ratio:2/1"><canvas id="cvSum"></canvas></div><div id="verd"></div><div class="stats" id="stSum"></div>`;
  C.innerHTML=`<div class="grp" id="grpSim"><h3>Simulation settings</h3>${SIM_P.map(p=>paramRow(p,cfg.sim,'sim',false)).join('')}</div><div class="grp"><h3>What is a dot?</h3><p style="font-size:14px;color:var(--ink)">A dot on the map is not a single individual but a <b>population</b> sharing the same genotype. Populations gather energy, spread new mutant populations, and vanish when the environment doesn't suit them. When genetic distance grows large enough, a new species arises.</p></div>`;
  bindParams(C,SIM_P,cfg.sim,()=>changed(),'sim');
  if(CH(cfg.sim.ch)){Object.assign(cfg.sim,CH_SIM);$('grpSim').insertAdjacentHTML('afterbegin','<p class="note"><b>During a challenge the simulation settings are fixed at standard values (only the starting place can be chosen).</b></p>');Object.keys(CH_SIM).forEach(k=>C.querySelectorAll('#sim_i_'+k+',[id^="sim_"][id$="_'+k+'"]').forEach(x=>{if(x.tagName==='INPUT'||x.tagName==='SELECT'||x.tagName==='BUTTON')x.disabled=true;}));}
 }
 bindXChips(C);
 changed(true);
}
function lockIfChallenge(C){const c=CH(cfg.sim.ch);C.classList.toggle('locked',!!c);if(!c)return;C.insertAdjacentHTML('afterbegin',`<div class="lockmsg"><span>Challenge <b>${esc(c.n)}</b> in progress — star and planet conditions are fixed.</span><button class="btn sm" type="button" id="bUnlock">Switch to free experiment</button></div>`);$('bUnlock').onclick=()=>{applyChallenge('');save();renderModes();renderStage();};}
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
 ctx.textAlign='left';ctx.fillText('Photon count / wavelength (nm)',x0,y0+2);
 const pig=E.decode(cfg.genome).pigment;const px=x0+(pig-380)/720*(x1-x0);ctx.strokeStyle='#4fe3b0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,y0+8);ctx.lineTo(px,y1);ctx.stroke();ctx.lineWidth=1;
 const ay=H*0.84,ax0=12,ax1=W-12;const lx=a=>ax0+(Math.log10(a)+2)/(Math.log10(30)+2)*(ax1-ax0);
 const L=st.L,[hi,ho]=E.hz(st);
 ctx.fillStyle='rgba(79,227,176,.3)';ctx.fillRect(lx(clamp(hi,0.01,30)),ay-12,Math.max(3,lx(clamp(ho,0.01,30))-lx(clamp(hi,0.01,30))),24);
 ctx.strokeStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.moveTo(ax0,ay);ctx.lineTo(ax1,ay);ctx.stroke();
 ctx.fillStyle='#8fa2b0';for(const a of [0.01,0.1,1,10]){ctx.textAlign=a===0.01?'left':'center';ctx.fillText(a+' AU',a===0.01?ax0:lx(a),ay+24);}
 ctx.textAlign='center';const pa=lx(clamp(cfg.planet.a,0.01,30));ctx.fillStyle='#e6eef3';ctx.beginPath();ctx.arc(pa,ay,5,0,7);ctx.fill();ctx.fillText('Planet',pa,ay-16);
 $('stStar').innerHTML=stHTML([['Spectral type',E.specType(b.T)],['Luminosity (now)',fx(st.L,st.L<0.01?4:st.L<10?3:0)+' L☉'],['Surface temperature',Math.round(st.T).toLocaleString()+' K'],['Radius',fx(st.R,2)+' R☉'],['Peak wavelength',Math.round(2.898e6/st.T)+' nm '+D.wlName(2.898e6/st.T)],['Main-sequence lifetime',fmtGyr(b.tau)],['Habitable zone',fx(hi,hi<0.1?3:2)+'–'+fx(ho,ho<0.1?3:2)+' AU'],['UV (Sun = 1)',fx(E.uvRel(st.T),2)],['Current phase',st.phase]]);
 if(st.phase!=='main sequence'){const w=st.sn?`This star already exploded as a supernova before life began and became a ${st.phase}. Make the star's age at the start of life shorter than its lifetime (${fmtGyr(b.tau)}).`:st.phase==='white dwarf'?`This star has already used up its fuel and become a white dwarf. Make the star's age at the start of life shorter than its lifetime (${fmtGyr(b.tau)}).`:`This star has already left the main sequence and is in the ${st.phase} phase.`;$('stStar').insertAdjacentHTML('beforeend',`<p class="note" style="color:var(--warn);grid-column:1/-1">${w}</p>`);}
}
function drawPlanetStats(s){
 const pb=s.pb,c=s.clim,L=s.star.L,[hi,ho]=E.hz(s.star),a=cfg.planet.a;
 const hz=a<hi?'Inside (too hot)':a>ho?'Outside (too cold)':'Inside the habitable zone';const sumG=cfg.planet.co2+cfg.planet.ch4+cfg.planet.o2;
 $('stPlanet').innerHTML=stHTML([['Mean surface temperature',climateTxt(s)],['Without greenhouse effect',fx(c.Teq-273.15,0)+'°C'],['Received light (Earth = 1)',fx(s.S,2)],['Position',hz],['Radius',fx(pb.R,2)+' R⊕'],['Surface gravity',fx(pb.g,2)+' g'],['Boiling point of water',fx(c.Tb-273.15,0)+'°C'],['Ice-covered area',Math.round(c.ice*100)+'%'],['Reflectivity (albedo)',fx(c.A,2)],['Surface UV',fx(s.rad.uv,2)]]);
 let n='';
 if(s.evap)n+='<b style="color:var(--bad)">It is so hot that the oceans boil away (runaway greenhouse).</b> ';
 else if(c.Ts<250&&cfg.planet.ocean>0)n+='Most of the surface ocean is frozen. Life can hold out at vents beneath the ice. ';
 const z=E.settle(s);n+=s.evap?'Once the water is gone weathering stops, so the CO₂ from volcanoes keeps building up.':'Once started, volcanic CO₂ outgassing and rock weathering balance each other and regulate the climate.';
 if(z)n+=z.ice>0.85||z.T<263?' With these settings the planet is so cold that it will probably stay frozen.':z.cyc?' With these settings the planet will probably freeze over and thaw again and again. More volcanism or a closer orbit makes it warmer.':` With these settings the temperature settles near ${fx(z.T-273.15,0)}°C. Stronger volcanism or less land makes it warmer, and plants covering the land cool it by a few degrees.`;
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

function drawCreaturePrev(){const cv=$('cvCrea');if(!cv)return;const {ctx,W,H}=fit(cv);const V=E.decode(cfg.genome);const say=()=>{D.tag(ctx,H,'Size '+fmtGene(GI.size,V.size));};
 D.creature(ctx,V,W,H,7,say,{turn:1});
 const ph=diag.ph;const ld=E.longDesc(V);$('phTxt').innerHTML=`<div style="font-size:17px;font-weight:600">${esc(E.describe(V))}</div><p class="note" style="margin:4px 0 0">${esc(ld.text)} ${ld.odd?`A body not found on Earth: ${esc(ld.odd)}. Lives like`:'Similar life on Earth'}: ${esc(ld.analog)}.</p><div class="note">Generation ${fmtGen(ph.genY)} · upkeep ${fx(ph.cost*100,1)}%/step</div>`;}
function fmtGen(y){return y<1/365?fx(y*8760,1)+'h':y<1?fx(y*365,1)+' days':fx(y,1)+' yr';}
function verdict(){
 const el=$('verd');if(!el)return;const d=diag;const parts=Object.entries(d.parts).filter(([k,v])=>v>0.05).sort((a,b)=>b[1]-a[1]).slice(0,3);
 let cls,title;const esc2=d.tlEscort;const ok=esc2?(esc2.ok&&d.via>0.6):d.via>0.6&&d.net>0.045;
 if(d.s.evap){cls='bad';title='The oceans on this planet are boiling; survival is impossible';}
 else if(ok&&(esc2||d.viable>0.08)){cls='ok';title='It can survive';}else if(d.via>0.25&&d.net>-0.01){cls='warn';title='It\'s touch and go';}else{cls='bad';title='Likely to go extinct quickly';}
 const ps=parts.length?'Main burdens: '+parts.map(([k])=>E.SNAMES[k]+(k==='temp'?` (optimum ${fmtGene(GI.topt,d.ph.V.topt)}, there ${fx(d.s.cell.T[d.best]-273.15,0)}°C)`:'')).join(', '):'No environmental stress';
 const tips=[];const V=d.ph.V,ph=d.ph;
 if(d.net<0.01&&ph.wP>0.25){const tb=E.pigTables(d.s.star.T),oc=d.s.cell.ocean[d.best],ox=V.oxygenic_i,bp=E.bestPig(d.s.star.T,ox,oc?ph.zi:null),bv=bp.v,cur=(oc?tb.aq[ph.pig*E.ZL+ph.zi]:tb.land[ph.pig])*E.pigU(V.pigment,ox);if(bv>cur*1.3)tips.push(`For this starlight and depth, a pigment wavelength of about ${Math.round(bp.l)} nm is better (efficiency ${Math.round(cur*100)}% → ${Math.round(bv*100)}%).`);if(oc&&V.depth>0.3)tips.push('Moving up to shallower water gives more light.');}
 if(d.parts.temp>0.3)tips.push(`Adjust the optimal temperature or tolerance to suit the local temperature (${fx(d.s.cell.T[d.best]-273.15,0)}°C).`);
 if(d.net<0.01&&ph.wC>0.3&&V.depth<0.5)tips.push('Chemosynthesis works best near deep vents (raise preferred depth).');
 if(d.parts.o2need>0.2)tips.push('Large bodies need aerobic respiration and atmospheric oxygen. On an oxygen-free planet, start small.');
 if(d.parts.oxy>0.2)tips.push('Oxygen is poisonous to it. Raise oxygen tolerance or change the respiration type.');
 if(d.parts.rad>0.2)tips.push('UV and radiation are strong. Raise radiation resistance or armor, or have it live deeper.');
 if(d.parts.size>0.2)tips.push('A large body needs a eukaryotic cell and multicellularity.');
 if(d.net<0.01&&!tips.length&&!esc2)tips.push(`The energy it gains can't keep up with its upkeep (${fx(ph.cost*100,1)}%/step). Lower costly traits or change the energy-source ratio.`);
 el.innerHTML=`<div class="verdict ${cls}"><b>${title}</b>Best spot: ${esc(d.place)} · habitable area ${Math.round(d.viable*100)}% · energy balance ${d.net>0?'surplus':'deficit'} (${d.net>=0?'+':''}${fx(d.net*100,1)}%/step)<br><span class="mut">${esc(ps)}</span>${tips.length?'<br>'+tips.map(t=>'· '+esc(t)).join('<br>'):''}${esc2?'<br>🌱 '+esc(esc2.note):''}</div>`;
}
function drawSumPrev(s){const cv=$('cvSum');if(!cv)return;const {ctx,W,H}=fit(cv);const gl=glr();let tex=null;if(gl&&W>20){if(glOwner!==s){gl.update(s,D.fields(s),{size:1024});glOwner=s;}tex=gl.shot(cv.width,cv.height,D.air(s),{lock:s.p.lock>0.5});}if(!tex){tex=document.createElement('canvas');D.texture(s,'terrain',tex);}ctx.imageSmoothingEnabled=true;ctx.drawImage(tex,0,0,W,H);
 const c=diag.best;const x=((c%s.W)+0.5)/s.W*W,y=(Math.floor(c/s.W)+0.5)/s.H*H;ctx.strokeStyle='#4fe3b0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.stroke();ctx.fillStyle='#4fe3b0';ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();
 const b=s.starB;$('stSum').innerHTML=stHTML([['Star',E.specType(b.T)+' · '+fx(s.star.L,3)+' L☉'],['Remaining lifetime',fmtGyr(Math.max(0,b.tau-cfg.star.age0))],['Surface temperature',climateTxt(s)],['Pressure',fx(s.P,2)+' bar'],['First life',E.describe(E.decode(cfg.genome))],['Starting point',diag.place]]);}
function copyText(t,btn){const done=m=>{if(btn){const o=btn.textContent;btn.textContent=m;setTimeout(()=>btn.textContent=o,1400);}};
 const fb=()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy');}catch(e){}ta.remove();done(ok?'Copied':'Copy failed');};
 try{navigator.clipboard.writeText(t).then(()=>done('Copied'),fb);}catch(e){fb();}}

/* ================= 시뮬레이션 ================= */
let S=null,running=false,acc=0,speedIdx=6,layer='terrain',viewGlobe=false,colorMode='species',hiSp=-1,tab='species',lastPanel=0,texCv=null,texData=null,lastTexT=-1,lastTexTime=0,rot=0,rotOff=55,overShown=false,yrsRate=0,lastRateT=0,lastRateY=0,firstG=null,dragging=null,dustA=0,loopOn=false;
let spSort='n-',spFilt='all',spQuery='',treeMode='sum';
const SPEEDS=[0.05,0.1,0.2,0.35,0.5,1,2,3,5,8,12,20,40];
function startSim(skipSearch){
 const chFix=chEnforce();if(chFix.length)setTimeout(()=>toast({kind:'ms',text:'Starting genome adjusted to the challenge rules: '+chFix.join(', '),y:0}),400);
 tidalSync();save();if(cfg.sim.autoSeed&&tourI<0&&!skipSearch){seedSearch();return;}S=E.init({star:cfg.star,planet:cfg.planet,sim:Object.assign({},cfg.sim),genome:cfg.genome});S.noInteract=tourI>=0;if(window.__GSTART)window.__GSTART(S);decShown=false;
 firstG=E.normShare(new Float32Array(cfg.genome));anims=[];D.clearThumbs();gCache=null;overShown=false;hiSp=-1;acc=0;lastTexT=-1;dustA=0;
 $('setup').hidden=true;$('sim').hidden=false;cancelAnimationFrame(prevRAF);
 buildSimUI();running=true;updPlay();window.scrollTo({top:0});
 if(!loopOn){loopOn=true;requestAnimationFrame(frame);}
}
$('bSetup').onclick=()=>{running=false;updPlay();$('sim').hidden=true;$('setup').hidden=false;goStep(step);};
$('bRestart').onclick=()=>{cfg.sim.seed=(cfg.sim.seed+1)%1e7;running=false;startSim();if(!cfg.sim.autoSeed)toast({kind:'ms',text:'Same conditions, restarting with a new random seed ('+cfg.sim.seed+')',y:0});};
function seedSearch(){
 const base=cfg.sim.seed,N=8,GOOD=E.SEED_OK,T=E.seedTicks(cfg.sim.tick),res=[];let i=0,s=null,sd=0; // 개체군이 GOOD개 넘게 늘면 자리를 잡은 것으로 보고 더 찾지 않습니다
 const c={star:cfg.star,planet:cfg.planet,sim:Object.assign({},cfg.sim),genome:cfg.genome};
 openSheet(`<div class="dectag">Seed search</div><h2 class="np">Searching for a seed where life can thrive</h2><p class="sdesc" id="ssTxt">For each seed, the first ${E.fmtYears(T*cfg.sim.tick)} are pre-run to test whether the first life takes hold. As soon as it does, the run starts.</p><div class="bar" style="height:9px"><b id="ssBar" style="width:0%;background:var(--acc)"></b></div><div class="sslist" id="ssList"></div>`,null,true);
 const put=r=>{res.push(r);i++;s=null;const l=$('ssList');if(l)l.innerHTML=res.map(x=>`<span class="${x.n>=12?'ok':x.n>0?'warn':'bad'}">Seed ${x.seed} · ${x.n?'populations '+x.n:'extinct'}</span>`).join('');};
 // 화면이 멈추지 않도록 조금씩 나누어 돌립니다
 const next=()=>{const t0=performance.now();do{if(!s){if(i>=N||res.length&&res[res.length-1].n>=GOOD){done();return;}sd=(base+i*7919)%1e7;try{s=E.init(Object.assign({},c,{sim:Object.assign({},c.sim,{seed:sd})}));s.noInteract=true;}catch(e){put({seed:sd,n:0,sp:0,dead:String(e)});continue;}}
   E.step(s);s.pending=null;if(s.over||s.t>=T||s.t>=10&&s.agents.length>=GOOD)put({seed:sd,n:s.agents.length,sp:s.alive.length,t:s.t,dead:s.over?s.over.text:null});}while(performance.now()-t0<24);
  const b=$('ssBar');if(b)b.style.width=(s?Math.max(s.t/T,Math.min(1,s.agents.length/GOOD))*100:100)+'%';setTimeout(next,0);};
 setTimeout(next,40);
 function done(){res.sort((a,b)=>b.n-a.n||b.sp-a.sp);const best=res[0];const yrs=E.fmtYears(T*cfg.sim.tick);
  if(best.n>=Math.max(12,cfg.sim.seeds)){cfg.sim.seed=best.seed;save();sheetLock=false;closeSheet();startSim(true);toast({kind:'ms',text:`The first life takes hold with seed #${best.seed} (${best.n} populations after ${E.fmtYears((best.t||T)*cfg.sim.tick)}), so the run starts there`,y:0});return;}
  const d=E.diagnose(c);const parts=Object.entries(d.parts).filter(([k,v])=>v>0.05).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>E.SNAMES[k]);
  const causes=[...new Set(res.filter(x=>x.dead).map(x=>x.dead.replace(/^.*Main cause: /,'')))];
  const weak=best.n>0;
  sheetLock=false;openSheet(`<div class="dectag">Seed search result</div><h2 class="np ${weak?'wint':'failt'}">${weak?'It survives, but barely':'This organism will struggle to survive in this environment'}</h2>
  <p class="sdesc">Tested ${N} seeds. ${weak?`Even the best seed (#${best.seed}) had only ${yrs} ${best.n} populations left after that time.`:`Every seed went extinct within ${yrs}.`}</p>
  <dl class="kv">${causes.length?`<dt>Causes of extinction</dt><dd>${esc(causes.join(', '))}</dd>`:''}<dt>Environmental burden</dt><dd>${esc(parts.join(', ')||'nothing notable')}</dd><dt>Energy balance</dt><dd>${d.net>0?'surplus':'deficit'} (${d.net>=0?'+':''}${fx(d.net*100,1)}%/step)</dd><dt>Habitable area</dt><dd>${Math.round(d.viable*100)}%</dd></dl>
  <p class="note">The verdict box in the genome step explains in detail what to fix.</p>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" id="ssGenome">Fix the genome</button><button class="btn" id="ssPlanet">Fix the planet</button><button class="btn" id="ssGo">${weak?'Start anyway (#'+best.seed+')':'Start anyway'}</button></div>`,
  sh=>{sh.querySelector('#ssGenome').onclick=()=>{closeSheet();goStep(2);};sh.querySelector('#ssPlanet').onclick=()=>{closeSheet();goStep(1);};sh.querySelector('#ssGo').onclick=()=>{closeSheet();cfg.sim.seed=best.seed;save();startSim(true);};});
  if(!$('setup').hidden)return;$('sim').hidden=true;$('setup').hidden=false;}
}
$('bTour2').onclick=()=>askTour(true);
$('bGloss').onclick=()=>showGloss();
$('kpis').onclick=e=>{const b=e.target.closest('[data-kpi]');if(b)kpiInfo(b.dataset.kpi);};
$('play').onclick=()=>{if(S&&S.over)return;running=!running;updPlay();};
$('stepB').onclick=()=>{if(S&&!S.over){E.step(S);afterSteps();}};
$('speed').oninput=()=>{speedIdx=+$('speed').value;updSpd();};
function updPlay(){$('play').textContent=running?'❚❚ Pause':'▶ Play';}
function updSpd(){$('spdT').textContent=yrsRate>0&&running?'≈ '+E.fmtYears(yrsRate)+'/s':'×'+SPEEDS[speedIdx];}
const LAYERS=[['terrain','Terrain & vegetation'],['temp','Temperature'],['light','Light'],['chem','Chemical energy'],['uv','UV']];
function buildSimUI(){
 $('mapbar').innerHTML=LAYERS.map(([k,n])=>`<button class="chip${k===layer?' on':''}" data-ly="${k}">${n}</button>`).join('')+`<span style="flex:1"></span><button class="chip${colorMode==='troph'?' on':''}" id="bCol">${colorMode==='troph'?'Dots: trophic mode':'Dots: species (lineage)'}</button><button class="chip${viewGlobe?' on':''}" id="bGlobe">${viewGlobe?'Flat map':'Globe view'}</button>`;
 $('mapbar').querySelectorAll('[data-ly]').forEach(b=>b.onclick=()=>{layer=b.dataset.ly;lastTexT=-1;buildSimUI();});
 $('bGlobe').onclick=()=>{viewGlobe=!viewGlobe;buildSimUI();};
 $('bCol').onclick=()=>{colorMode=colorMode==='troph'?'species':'troph';buildSimUI();};
 $('mlegend').innerHTML=(colorMode==='troph'?'<span><i style="background:rgb(60,220,90)"></i>Photosynthesis</span><span><i style="background:rgb(255,150,40)"></i>Chemosynthesis</span><span><i style="background:rgb(240,70,120)"></i>Ingestion/predation</span>':'<span>Dot color = species (close relatives have similar colors)</span>')+'<span>Dot size = body size · tap the map for local info</span>'+(hiSp>=0?`<button class="chip" id="bUnhi" style="min-height:30px;padding:3px 10px">Clear highlight</button>`:'');
 const u=$('bUnhi');if(u)u.onclick=()=>{hiSp=-1;buildSimUI();};
 const TABS=[['species','Species'],['fav','Favorites'],['tree','Phylogeny'],['charts','Records'],['eco','Ecosystem'],['fb','Feedback'],['events','Events'],['civ','Civilization'],['goals','Goals'],['planet','Planet & star'],['act','Intervene'],['about','Science']];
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
  if(running&&!S.over&&!S.pending&&!window.__GVIEW){acc+=SPEEDS[speedIdx];let n=0;const t0=performance.now();const bud=PQ.sim[PERF.lv];/* 느린 기기에서 계산 한 번이 한 프레임보다 길면, 계산 프레임 사이에 그리기만 하는 프레임을 끼워 화면과 터치 반응을 지킨다 */const skip=PERF.lv>=2&&PERF.simMs>24&&PERF.frame-PERF.simF<2;if(!skip){while(acc>=1&&performance.now()-t0<bud){E.step(S);acc-=1;n++;if(S.over||S.pending)break;}if(n){PERF.simMs=(performance.now()-t0)/n;PERF.simF=PERF.frame;}}if(acc>2)acc=Math.min(acc,SPEEDS[speedIdx]+1);if(n)afterSteps();}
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
   프레임 간격의 이동 평균(ema)으로 기기 부담을 잰다. 느리면 한 단계씩 올려
   ① 시뮬 계산 예산 ② 지형 그림 갱신 간격 ③ 패널 갱신 간격 ④ 구체 다시 그리기를 줄이고,
   그래도 느릴 때만(3단계부터) 지도 캔버스의 픽셀 밀도를 조금 낮춘다. 빨라지면 천천히 되돌린다. */
const PERF={ema:16,lv:0,hiT:0,loT:0,last:0,frame:0,simMs:0,simF:0};window.EVO_PERF=PERF;
const PQ={sim:[13,11,9,7],tex:[350,600,900,1200],panel:[600,900,1200,1600],globeQ:[1,1,0.85,0.75],globeSkip:[1,2,2,3],dpr:[2,2,2,1.5]};
function perfTick(now){if(PERF.last&&!document.hidden){const dt=Math.min(250,now-PERF.last);PERF.ema+=(dt-PERF.ema)*0.06;
 if(PERF.ema>36){PERF.hiT+=dt;PERF.loT=0;if(PERF.hiT>1500&&PERF.lv<3){PERF.lv++;PERF.hiT=0;}}
 else if(PERF.ema<21){PERF.loT+=dt;PERF.hiT=0;if(PERF.loT>5000&&PERF.lv>0){PERF.lv--;PERF.loT=0;}}
 else{PERF.hiT=Math.max(0,PERF.hiT-dt);PERF.loT=0;}}
 PERF.last=now;PERF.frame++;}
/* ---------- 지도 ----------
   두 겹: 뒤 캔버스(mapbg)에는 지형 그림·별 배경처럼 가끔만 바뀌는 것을, 앞 캔버스(map)에는 매 프레임 움직이는 점과 효과만 그린다 */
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
function showBanner(txt,re){const b=$('banner');if(!b)return;if(window.SND)SND.sfx(re?'era2':'era');b.innerHTML=`<small>${re?'An era returns':'New era'}</small>${esc(txt)}`;b.classList.toggle('re',!!re);b.classList.remove('show');void b.offsetWidth;b.classList.add('show');clearTimeout(bannerT);bannerT=setTimeout(()=>b.classList.remove('show'),re?1800:3600);}
/* 점 그리기: 색이 같은 점을 한 경로로 모아 한 번에 채운다(수천 번의 fill 호출 → 종 수만큼). 문명 빛무리는 미리 구운 그림을 찍는다 */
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
const st=S.star;$('hSub').innerHTML=(S.civ?`<b class="civc">${esc(S.civ.name)} ${Math.round(S.years-S.civ.born).toLocaleString()} yr · ${esc(E.CIV_ST[S.civ.stage].n)}</b>${S.civs.length>1?` +${S.civs.length-1} more`:''}${S.civ.landTry?LT_BADGE:''} · `:'')+` since life began · star <b>${esc(st.phase)}</b> age ${fmtGyr(S.starAge)} · luminosity ${fx(st.L,st.L<0.1?4:2)} L☉`;
 $('hEra').textContent=S.era?'Era · '+S.era:'';
 const c=CH(S.cfg.ch);const hg=$('hGoal');if(c){hg.hidden=false;hg.innerHTML=S.chRes?(S.chRes.res==='win'?`<b>Challenge complete</b> · ${esc(c.n)}`:`<b class="bad">Challenge failed</b> · ${esc(c.n)}`):`<b>Challenge · ${esc(c.n)}</b> ${esc(c.g)} · time left ${E.fmtYears(Math.max(0,c.limit-S.years))}`;}else hg.hidden=true;
 {const F=S.fx,el=$('hFx');const on=Object.keys(E.FXN).filter(k=>F[k]>0.03);const T=S.tip,tp=[T.cold&&T.cold.on&&'Snowball planet',T.hot&&T.hot.on&&'Runaway greenhouse',T.eux.on&&'Ocean euxinia',T.col.on&&'Ecosystem collapse',T.soil.state==='desert'&&'Desertification'].filter(Boolean);const zz=S.zm&&S.dt<S.cfg.tick*0.5?`<span class="fxc">⏱ Slow motion · one step ${E.fmtYears(S.dt)}</span>`:'';el.innerHTML=zz+tp.map(t=>`<span class="fxc tip">⚠ ${t} state</span>`).join('')+on.map(k=>`<span class="fxc ${E.FXN[k][1]}">${esc(E.FXN[k][0])} ${Math.round(F[k]*100)}% · ${E.fmtYears(E.fxLeft(k,F[k]))}</span>`).join('');el.hidden=!on.length&&!tp.length&&!zz;}
 const T=S.clim.Ts-273.15;const k=[...(S.civ?[['Civilization',E.CIV_ST[S.civ.stage].n]]:[]),...(S.cfg.power?[['Divine power',Math.floor(S.power)+' / '+E.POWER_MAX]]:[]),['Score',S.score.toLocaleString()],['Populations',S.agents.length.toLocaleString()],['Living species',S.alive.length],['Surface temp.',fx(T,1)+'°C'],['Oxygen',fmtP(S.atm.O2)],['CO₂',fmtP(S.atm.CO2)],['Pressure',fx(S.P,2)+' bar']];
 const kk={'Civilization':'civ','Divine power':'power','Score':'score','Populations':'n','Living species':'sp','Surface temperature':'T','Oxygen':'O2','CO₂':'CO2','Pressure':'P'};
 $('kpis').innerHTML=k.map(([a,b])=>{const c=kk[a],e=earthCmp(c);return `<button type="button" class="kpi" data-kpi="${c}" aria-label="${a} info"><small>${a}${trend(c)}</small><b>${b}</b>${e?`<em>${e}</em>`:''}</button>`;}).join('');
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
function spMean(sp){const q=E.spMean(S,sp.id)[sp.id];return q?q.g:new Float32Array(sp.now||sp.ref);} // mean genome of the populations alive now


const KINDN={micro:'Microbe',plant:'Plant-like',fungus:'Fungus-like',animal:'Animal-like',colony:'Colony'};
const civsOf=id=>((S&&S.civs)||[]).filter(c=>c.spCnt&&c.spCnt[id]).sort((a,b)=>b.spCnt[id]-a.spCnt[id]); // 이 종이 구성원인 문명들
const landTryOf=id=>civsOf(id).some(c=>c.landTry);
const LT_BADGE=`<span class="ltry" style="display:inline-block;font-size:11.5px;font-weight:600;padding:1px 7px;border-radius:999px;border:1px solid rgba(79,227,176,.55);background:rgba(79,227,176,.12);color:#7fe8c4;margin-left:6px;vertical-align:middle;white-space:nowrap" title="This aquatic agricultural civilization is evolving traits for life on land">🏝️ Land-evolution attempt</span>`;
function spRow(sp,tot,extra){const alive=sp.died<0;
 return `<button class="sprow" data-sp="${sp.id}"><img ${spIcon(sp)} alt=""><span style="min-width:0;flex:1"><span class="nm"><span class="sw" style="background:${D.hsl(sp.hue,75,62)}"></span>${window.EVO_FAV&&EVO_FAV.is(sp.id)?'<span class="fvs" aria-hidden="true">★</span>':''}${esc(E.spName(sp))}${landTryOf(sp.id)?LT_BADGE:''}</span><span class="ds">${esc(sp.desc)} · ${alive?E.fmtYears(Math.max(0,S.years-sp.bornY))+' old':'extinct'}</span></span><span class="ct">${extra!=null?extra:alive?`<b>${sp.n}</b>${tot?fx(sp.n/tot*100,sp.n/tot<0.1?1:0)+'%':''}`:`<b>${sp.peak}</b> peak`}</span></button>`;}
function bindSp(P){P.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));}
const SORTS=[['n-','Most populations'],['n+','Fewest populations'],['born-','Newest'],['born+','Oldest'],['size-','Largest body'],['size+','Smallest body'],['name','Name']];
const FILTS=[['all','All'],['micro','Microbe'],['plant','Plant-like'],['fungus','Fungus-like'],['animal','Animal-like'],['colony','Colony'],['land','Terrestrial'],['water','Aquatic']];
function paneSpecies(P,force){
 if(force||!$('spList')){
  P.innerHTML=`<h4 id="spHead"></h4><div class="spctl"><select id="spSort" aria-label="Sort">${SORTS.map(([k,n])=>`<option value="${k}"${k===spSort?' selected':''}>${n}</option>`).join('')}</select><input class="inp" id="spQ" placeholder="Search names" value="${esc(spQuery)}"></div><div class="chips" id="spF" style="margin:8px 0">${FILTS.map(([k,n])=>`<button class="chip${k===spFilt?' on':''}" data-f="${k}">${n}</button>`).join('')}</div><div id="spList"></div><div id="spExt"></div>`;
  $('spSort').onchange=()=>{spSort=$('spSort').value;paneSpecies(P,false);};
  $('spQ').oninput=()=>{spQuery=$('spQ').value;paneSpecies(P,false);};
  $('spF').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{spFilt=b.dataset.f;$('spF').querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));paneSpecies(P,false);});
 }
 const tot=S.agents.length;let al=S.alive.map(i=>S.species[i]);
 const q=spQuery.trim().toLowerCase();
 al=al.filter(sp=>{const V=spV(sp);if(q&&!E.spName(sp).toLowerCase().includes(q)&&!sp.desc.includes(q))return false;if(spFilt==='all')return true;if(spFilt==='land')return V.habitat>E.LAND;if(spFilt==='water')return V.habitat<=E.LAND;return sp.kind===spFilt;});
 const cmp={'n-':(a,b)=>b.n-a.n,'n+':(a,b)=>a.n-b.n,'born-':(a,b)=>b.born-a.born,'born+':(a,b)=>a.born-b.born,'size-':(a,b)=>spV(b).size-spV(a).size,'size+':(a,b)=>spV(a).size-spV(b).size,'name':(a,b)=>E.spName(a).localeCompare(E.spName(b))}[spSort];
 al.sort(cmp);
 $('spHead').textContent=`Living species ${S.alive.length} · shown ${al.length} · ever appeared ${S.species.length} · extinct ${S.species.length-S.alive.length}`;
 const show=al.slice(0,300);
 $('spList').innerHTML=show.map(sp=>spRow(sp,tot)).join('')+(al.length>300?`<p class="note">Only the first 300 species are shown. Narrow down with filters or search.</p>`:'')+(!S.alive.length?'<p class="note">All life has vanished.</p>':!al.length?'<p class="note">No species match the conditions.</p>':'');
 const bigExt=S.species.filter(s=>s.died>=0&&s.peak>=Math.max(8,tot*0.05)).sort((a,b)=>b.died-a.died).slice(0,6);
 $('spExt').innerHTML=bigExt.length?`<h4>Major recently extinct species</h4>${bigExt.map(sp=>spRow(sp,0)).join('')}`:'';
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
 if(!T){ctx.fillStyle='#8fa2b0';ctx.font='13px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText('No species to show',W/2,60);return;}
 const lab=Math.min(300,W*0.52),x1=W-lab,t0=T.root.ts!=null?T.root.ts-(S.t-T.root.ts)*0.04:0,span=Math.max(1,S.t-t0),X=t=>x1-(x1-14)*Math.pow(Math.max(0,S.t-t)/span,0.6);
 ctx.font='10.5px IBM Plex Mono, monospace';let edge=-9;for(const f of [1,0.55,0.25,0.06]){const x=X(S.t-span*f),t=E.fmtYears(span*f*S.cfg.tick)+' ago',w=ctx.measureText(t).width,l=f===1?x-6:x-w/2;ctx.strokeStyle='rgba(255,255,255,.05)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H-18);ctx.stroke();if(l<edge+10||l+w>x1+20)continue;edge=l+w;ctx.fillStyle='#8fa2b0';ctx.textAlign='left';ctx.fillText(t,l,H-5);}ctx.fillStyle='#8fa2b0';ctx.textAlign='center';ctx.fillText('Now',x1+25,H-5);
 let row=0;const put=q=>{if(q.a){put(q.a.m.length<=q.b.m.length?q.a:q.b);put(q.a.m.length<=q.b.m.length?q.b:q.a);q.y=(q.a.y+q.b.y)/2;}else q.y=12+rh*(row+++0.5);};put(T.root);
 const wid=q=>1.2+Math.log2(1+q.m.length)*0.75,hue=q=>D.hsl(sp1(q).hue,52,60),sp1=q=>S.species[q.rep];
 const line=(q,px,py)=>{const x=q.a?X(q.ts):x1-4,r=Math.min(10,Math.abs(q.y-py)/2,Math.max(0,x-px));ctx.strokeStyle=hue(q);ctx.lineWidth=wid(q);ctx.lineCap='round';ctx.beginPath();if(px!=null){const d=q.y>py?1:-1;ctx.moveTo(px,py);ctx.lineTo(px,q.y-d*r);ctx.quadraticCurveTo(px,q.y,px+r,q.y);}else ctx.moveTo(6,q.y);ctx.lineTo(x,q.y);ctx.stroke();if(q.a){line(q.a,x,q.y);line(q.b,x,q.y);ctx.fillStyle='#dfe8ee';ctx.beginPath();ctx.arc(x,q.y,2.1,0,7);ctx.fill();}};line(T.root,null,0);
 const cut=(t,w)=>{if(ctx.measureText(t).width<=w)return t;while(t.length>2&&ctx.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…';};ctx.textAlign='left';
 for(const q of T.leaf){const s=sp1(q),y=q.y,ic=D.iconCv(s.id+'_'+(s.ver||0),spV(s),s.id*31+7),tx=x1+56,tw=W-tx-6;if(ic){D.iconBack(ctx,spV(s),x1+1,y-19,48,37.3,7);ctx.drawImage(ic,x1+1,y-19,48,37.3);}else{ctx.fillStyle=hue(q);ctx.beginPath();ctx.arc(x1+25,y,5,0,7);ctx.fill();}
  ctx.fillStyle='#e6eef3';ctx.font='12.5px IBM Plex Sans KR, sans-serif';ctx.fillText(cut(s.desc,tw),tx,y-3);ctx.fillStyle='#8fa2b0';ctx.font='11px IBM Plex Sans KR, sans-serif';ctx.fillText(cut(q.m.length>1?E.spName(s).split(' ')[0]+' + '+(q.m.length-1)+' species':E.spName(s),tw),tx,y+12);treeRows.push({id:s.id,y});}}
function paneTree(P,force){
 if(force||!$('cvTree')){P.innerHTML=`<div class="seg" id="trMode" style="margin-bottom:8px"><button type="button" data-m="sum" class="${treeMode==='sum'?'on':''}">Overview</button><button type="button" data-m="alive" class="${treeMode==='alive'?'on':''}">All living species</button><button type="button" data-m="all" class="${treeMode==='all'?'on':''}">Including extinct</button></div><p class="note" style="margin:0 0 8px" id="trNote"></p><div style="position:relative;width:100%"><canvas id="cvTree" style="width:100%;display:block"></canvas></div>`;
  $('trMode').querySelectorAll('button').forEach(b=>b.onclick=()=>{treeMode=b.dataset.m;paneTree(P,true);});
  $('cvTree').onclick=e=>{const r=e.target.getBoundingClientRect();const y=e.clientY-r.top;let best=null,bd=1e9;for(const t of treeRows){const d=Math.abs(t.y-y);if(d<bd){bd=d;best=t;}}if(best&&bd<(treeMode==='sum'?22:12))showSpecies(best.id);};}
 if(treeMode==='sum'){$('trNote').textContent='A tree of life that groups living species into branches that look different. Each fork marks when the last common ancestor of two groups lived, and a thicker line means more species. The time scale is stretched toward the present. Tap a picture to see that species.';drawSum($('cvTree'));return;}
 $('trNote').textContent=treeMode==='alive'?'Only living species are kept, connected through their ancestors. Thick lines show when a species existed, dotted lines are lineages through intermediate ancestors, and vertical lines are moments of divergence. Tap a line to view that species.':'The 150 most successful species and their ancestors. Gray lines are extinct species. Stretches with a single intermediate ancestor are collapsed into dotted lines.';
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
 if(!rows.length){ctx.fillStyle='#8fa2b0';ctx.font='13px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText('No species to show',W/2,60);}
}
/* 기록 그래프 */
const pctF=v=>fx(v,v<10?1:0)+'%';
const MET=[
 {k:'T',n:'Surface temperature',g:'Environment',f:r=>r.T-273.15,fmt:v=>fx(v,1)+'°C'},
 {k:'O2',n:'Oxygen',g:'Environment',f:r=>Math.max(1e-7,r.O2),log:1,fmt:v=>fmtP(v)},
 {k:'CO2',n:'Carbon dioxide',g:'Environment',f:r=>Math.max(1e-7,r.CO2),log:1,fmt:v=>fmtP(v)},
 {k:'CH4',n:'Methane',g:'Environment',f:r=>Math.max(1e-7,r.CH4),log:1,fmt:v=>fmtP(v)},
 {k:'P',n:'Pressure',g:'Environment',f:r=>r.P,fmt:v=>fx(v,2)+' bar'},
 {k:'L',n:'Stellar luminosity',g:'Environment',f:r=>r.L,fmt:v=>fx(v,3)+' L☉'},
 {k:'n',n:'Population count',g:'Life',f:r=>r.n,fmt:v=>Math.round(v)},
 {k:'sp',n:'Species count',g:'Life',f:r=>r.sp,fmt:v=>Math.round(v)},
 {k:'bio',n:'Total biomass',g:'Life',f:r=>r.bio,fmt:v=>fx(v,0)},
 {k:'land',n:'Share of populations on land',g:'Life',f:r=>r.land*100,fmt:pctF},
 {k:'fP',n:'Photosynthetic share of biomass',g:'Life',f:r=>r.fP*100,fmt:pctF},
 {k:'fC',n:'Chemosynthetic share of biomass',g:'Life',f:r=>r.fC*100,fmt:pctF},
 {k:'fH',n:'Ingestion (consumer) share of biomass',g:'Life',f:r=>r.fH*100,fmt:pctF},
 {k:'stab',n:'Ecosystem stability',g:'Ecosystem',f:r=>r.stab*100,fmt:v=>fx(v,0)+' pts'},
 {k:'H',n:'Diversity index (Shannon H)',g:'Ecosystem',f:r=>r.H,fmt:v=>fx(v,2)},
 {k:'J',n:'Evenness',g:'Ecosystem',f:r=>r.J*100,fmt:pctF},
 {k:'mTL',n:'Mean trophic level',g:'Ecosystem',f:r=>r.mTL,fmt:v=>fx(v,2)},
 {k:'xTL',n:'Maximum trophic level (food chain length)',g:'Ecosystem',f:r=>r.xTL,fmt:v=>fx(v,2)},
 {k:'conn',n:'Food-web link density (per species)',g:'Ecosystem',f:r=>r.conn,fmt:v=>fx(v,2)},
 {k:'prd',n:'Consumer share of biomass',g:'Ecosystem',f:r=>r.prd*100,fmt:pctF},
 {k:'dec',n:'Decomposer share of biomass',g:'Ecosystem',f:r=>r.dec*100,fmt:pctF},
 {k:'rec',n:'Nutrient recycling rate',g:'Ecosystem',f:r=>r.rec*100,fmt:pctF},
 {k:'hum',n:'Soil development (land average)',g:'Ecosystem',f:r=>r.hum*100,fmt:pctF},
 {k:'res',n:'Ecosystem resilience',g:'Ecosystem',f:r=>r.res*100,fmt:v=>fx(v,0)+' pts'},
 {k:'eux',n:'Ocean oxygen-deficit index',g:'Ecosystem',f:r=>r.eux,fmt:v=>fx(v,2)},
 ...G.filter(g=>!g.mask).map(ge=>{const i=ge.i,k=ge.opt?ge.opt.length-1:0;return ge.opt?{k:'g'+i,n:ge.n,g:'Trait · '+E.CATS[ge.c],gi:i,f:r=>r.mean[i]*k,fmt:v=>ge.opt[Math.round(clamp(v,0,k))]+' side ('+fx(v/k*100,0)+'%)'}:
  {k:'g'+i,n:ge.n,g:'Trait · '+E.CATS[ge.c],gi:i,log:ge.log,f:r=>E.toReal(i,r.mean[i]),band:r=>[E.toReal(i,clamp(r.mean[i]-r.sd[i],0,1)),E.toReal(i,clamp(r.mean[i]+r.sd[i],0,1))],fmt:v=>fmtGene(i,v)};})];
const METK={};MET.forEach(m=>METK[m.k]=m);
const CMPC=['#ffd27a','#6cc6ff','#ff86c8'];
const CMPQ=[['Biodiversity · body size · neural complexity',['H','g'+GI.size,'g'+GI.neural]],['Oxygen · body size · multicellularity',['O2','g'+GI.size,'g'+GI.multicell]],['Temperature · CO₂ · species count',['T','CO2','sp']],['Predators · food chain · diversity',['prd','xTL','H']],['Neural · sociality · body size',['g'+GI.neural,'g'+GI.social,'g'+GI.size]],['Luminosity · temperature · photosynthesis',['L','T','fP']],['Stability · diversity · mass extinction',['stab','sp','n']],['Resilience · recycling · species count',['res','rec','sp']],['Soil · CO₂ · temperature',['hum','CO2','T']],['Oxygen deficit · oxygen · temperature',['eux','O2','T']]];
let cmpSel=['H','g'+GI.size,'g'+GI.neural],cmpMode='over',cmpHov=-1;
try{const v=JSON.parse(localStorage.getItem('evo-cmp')||'null');if(v&&v.sel)cmpSel=v.sel.map(k=>k&&METK[k]?k:'');if(v&&v.mode)cmpMode=v.mode;}catch(e){}
const saveCmp=()=>{try{localStorage.setItem('evo-cmp',JSON.stringify({sel:cmpSel,mode:cmpMode}));}catch(e){}};
function metOpts(sel,none){const gs=[];MET.forEach(m=>{if(!gs.includes(m.g))gs.push(m.g);});
 return (none?`<option value="">— none —</option>`:'')+gs.map(g=>`<optgroup label="${esc(g)}">${MET.filter(m=>m.g===g).map(m=>`<option value="${m.k}"${m.k===sel?' selected':''}>${esc(m.n)}</option>`).join('')}</optgroup>`).join('');}
function paneCharts(P,force){
 if(force||!$('cmpBox')){
  P.innerHTML=`<h4>Comparison chart — up to 3 over time</h4>
  <div class="cmpsel">${[0,1,2].map(j=>`<label class="cmpslot" style="--c:${CMPC[j]}"><i></i><select data-cs="${j}" aria-label="Comparison item ${j+1}">${metOpts(cmpSel[j],j>0)}</select></label>`).join('')}</div>
  <div class="cmpq">${CMPQ.map((q,i)=>`<button type="button" class="chip" data-cq="${i}">${esc(q[0])}</button>`).join('')}</div>
  <div class="seg" id="cmpMode"><button type="button" data-m="over" class="${cmpMode==='over'?'on':''}">Overlay on one chart</button><button type="button" data-m="split" class="${cmpMode==='split'?'on':''}">Separate (real scales)</button></div>
  <div id="cmpBox" style="margin-top:8px"></div><div class="cmpread" id="cmpRead"></div><p class="note" id="cmpNote"></p>
  <h4>Mean surface temperature</h4><div class="chart"><canvas id="chT"></canvas></div>
  <h4>Atmosphere — <span style="color:#6cc6ff">oxygen</span> · <span style="color:#ffb36b">carbon dioxide</span> · <span style="color:#c9a7ff">methane</span> (log scale)</h4><div class="chart"><canvas id="chA"></canvas></div>
  <h4>Life — <span style="color:#4fe3b0">populations</span> · <span style="color:#ff86c8">species</span> (right axis)</h4><div class="chart"><canvas id="chN"></canvas></div>
  <h4>Trophic composition (share of biomass) — <span style="color:${SHC[0]}">photosynthesis</span> · <span style="color:${SHC[1]}">chemosynthesis</span> · <span style="color:${SHC[2]}">ingestion</span></h4><div class="chart"><canvas id="chF"></canvas></div>`;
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
  [['max',0],['',0.5],['min',1]].forEach(([t,k])=>{const y=pt+k*(H-pt-pb);ctx.beginPath();ctx.moveTo(pl,y);ctx.lineTo(W-pr,y);ctx.stroke();if(t)ctx.fillText(t,pl-4,y+3);});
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
 $('cmpRead').innerHTML=`<b>${hi>=0?esc(E.fmtYears(r.y)):'Now · '+esc(E.fmtYears(r.y))}</b>`+L.map(o=>{const v=o.m.f(r);return `<span style="--c:${o.c}"><i></i>${esc(o.m.n)} <b>${Number.isFinite(v)?esc(String(o.m.fmt(v))):'—'}</b></span>`;}).join('')+(hi<0?'<em>Tap the chart to read values at that moment</em>':'');
 // 함께 움직임: 피어슨 상관계수
 const notes=[];for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const ra=corr(cmpVals(L[a].m,h).map(v=>L[a].m.log?Math.log10(v):v),cmpVals(L[b].m,h).map(v=>L[b].m.log?Math.log10(v):v));if(ra===null)continue;
  const w=Math.abs(ra)>0.7?'strongly':Math.abs(ra)>0.4?'moderately':Math.abs(ra)>0.2?'weakly':null;notes.push(`${esc(L[a].m.n)} ↔ ${esc(L[b].m.n)}: r = ${fx(ra,2)} — ${w?(ra>0?'in the same direction, ':'in opposite directions, ')+w+' ':'no clear relationship'}`);}
 $('cmpNote').innerHTML=(cmpMode==='over'?'The overlay stretches each line between its own minimum and maximum so values with different units can be compared (oxygen, CO₂ and methane on a log scale). Check actual values in the readout below or in "Separate".<br>':'')+(notes.length?'<b>Correlation coefficient r</b> (−1 to 1; 1 means they rise and fall together perfectly): <br>'+notes.join('<br>')+'<br><span class="mut">Moving together does not mean one causes the other. Both may follow a third factor (e.g. time, or the star\'s brightness).</span>':'');
}
function fit2(cv){const r=cv.getBoundingClientRect(),d=DPR();const ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return {ctx,W:Math.round(r.width),H:Math.round(r.height)};}
function cursor(ctx,x,y0,y1){ctx.save();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.setLineDash([3,3]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();ctx.restore();}
function corr(a,b){let n=0,sa=0,sb=0;for(let i=0;i<a.length;i++)if(Number.isFinite(a[i])&&Number.isFinite(b[i])){n++;sa+=a[i];sb+=b[i];}if(n<6)return null;const ma=sa/n,mb=sb/n;let cab=0,caa=0,cbb=0;for(let i=0;i<a.length;i++)if(Number.isFinite(a[i])&&Number.isFinite(b[i])){const x=a[i]-ma,y=b[i]-mb;cab+=x*y;caa+=x*x;cbb+=y*y;}return caa>0&&cbb>0?cab/Math.sqrt(caa*cbb):null;}
/* 생태계 */
const TLN=['','Producer','Primary consumer','Secondary consumer','Tertiary consumer','Quaternary and above'];
let pyrMode='bio';try{if(localStorage.getItem('evo-pyr')==='flw')pyrMode='flw';}catch(_){} // 피라미드는 한 번에 하나만 보여 줍니다
function paneEco(P,force){const e=S.eco;
 if(!e||!e.S){P.innerHTML='<p class="note">There is no ecosystem to analyze yet. Let it run for a while and check again.</p>';return;}
 if(force||!$('cvWeb')){
  P.innerHTML=`<div class="ecok" id="ecoK"></div>
  <h4>Food web</h4><p class="note" style="margin-top:0">Higher means a higher trophic level; the sea is on the left and land is on the right. A larger circle means more biomass, and a thicker line means more was eaten recently (lower species → upper species; very small amounts are left out). Tap a circle for species info.</p>
  <div class="fig" style="aspect-ratio:${innerWidth<600?1:4/3};max-height:480px"><canvas id="cvWeb"></canvas></div><div class="ecoleg">${Object.entries(E.ROLES).map(([k,[n,c]])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}<span><i class="key"></i>Keystone species</span></div>
  <h4>Ecological pyramid</h4><div class="seg" id="pyrMode" role="group" aria-label="Ecological pyramid" style="margin:0 0 8px">${[['bio','Biomass','what is alive now'],['flw','Energy','what flowed recently']].map(([m,n,d])=>`<button type="button" data-m="${m}">${n} <small>${d}</small></button>`).join('')}</div><div data-pyr="bio" id="ecoPyr"></div>
  <div data-pyr="flw"><div id="ecoFlw"></div><p class="note">Numbers are relative to the energy made by producers (100%). At every meal most of the energy is lost as heat and only part passes to the next level (usually about 20% in this model; about 10% on average in real ecosystems, ranging from 1 to 50%). So food chains rarely exceed 4–5 levels.</p></div>
  <h4>Functional groups — who does what</h4><div id="ecoGrp"></div>
  <h4>Habitat space</h4><div id="ecoHab"></div>
  <h4>Keystone species</h4><div id="ecoKey"></div>
  <h4>Ecosystem diagnosis</h4><ul class="ecodx" id="ecoDx"></ul>
  <details class="det"><summary>What the indicators mean</summary><div class="note" style="line-height:1.65">
  <p><b>Trophic level</b> — height in the food chain. Producers are 1, those that eat producers 2, those that eat them 3… Eating several kinds of food averages by amount eaten, giving decimals like 2.4. Decomposers eat dead matter (treated as level 1), so they sit around 2.</p>
  <p><b>Shannon diversity index H</b> = −Σ pᵢ·ln pᵢ (pᵢ is species i's share of populations). It grows with more species spread more evenly. e^H is the "effective number of species" — how many equally common species it would correspond to.</p>
  <p><b>Evenness J</b> = H / ln S. Close to 1 means all species are similarly common; close to 0 means one or two dominate.</p>
  <p><b>Food-web link density</b> — how many feeding links a species has on average. The denser it is, the better species can switch food when one prey disappears.</p>
  <p><b>Keystone species</b> — species with little biomass but feeding links to many others. Their loss triggers a chain reaction far larger than their size (e.g. when sea otters disappear, sea urchins multiply and kelp forests collapse).</p>
  <p><b>Ecosystem stability</b> — a score that rises when several species do the same job (functional redundancy), species are evenly spread, and feeding links are dense. The higher it is, the more likely ecosystem functions (production, decomposition, predation) persist through disasters.</p></div></details>`;
  {const show=()=>{P.querySelectorAll('#pyrMode button').forEach(x=>{const on=x.dataset.m===pyrMode;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});P.querySelectorAll('[data-pyr]').forEach(x=>{x.hidden=x.dataset.pyr!==pyrMode;});};
   P.querySelectorAll('#pyrMode button').forEach(x=>{x.onclick=()=>{pyrMode=x.dataset.m;try{localStorage.setItem('evo-pyr',pyrMode);}catch(_){}show();};});show();}
  const cv=$('cvWeb');cv.onclick=ev=>{const r=cv.getBoundingClientRect();const x=ev.clientX-r.left,y=ev.clientY-r.top;let best=null,bd=1e9;for(const nd of webNodes){if(!nd.m.n)continue;const d=Math.hypot(nd.x-x,nd.y-y);if(d<Math.max(16,nd.r+6)&&d<bd){bd=d;best=nd;}}if(best)showSpecies(best.id);};}
 const st=e.stab,grade=st>0.75?['Very stable','#4fe3b0']:st>0.55?['Stable','#9ff0c8']:st>0.35?['Moderate','#ffd27a']:st>0.18?['Unstable','#ffb36b']:['Very unstable','#ff7a6b'];
 $('ecoK').innerHTML=[['Ecosystem stability',`<b style="color:${grade[1]}">${Math.round(st*100)} pts</b> <small>${grade[0]}</small>`,st],['Diversity H',`<b>${fx(e.H,2)}</b> <small>effective ${fx(Math.exp(e.H),0)} species</small>`,Math.min(1,e.H/4.5)],['Evenness',`<b>${Math.round(e.J*100)}%</b>`,e.J],['Food chain length',`<b>${fx(e.xTL,1)}</b> <small>levels</small>`,Math.min(1,(e.xTL-1)/3.5)],['Link density',`<b>${fx(e.conn,1)}</b> <small>per species</small>`,Math.min(1,e.conn/4)],['Mean trophic level',`<b>${fx(e.mTL,2)}</b>`,Math.min(1,(e.mTL-1)/2)]].map(([t,v,f])=>`<div class="ek"><small>${t}</small><div>${v}</div><div class="bar"><b style="width:${Math.round(clamp(f,0,1)*100)}%"></b></div></div>`).join('');
 drawWeb(e);
 // 피라미드: 소수 영양 단계는 위아래 정수 단계로 나눠 담는다
 const lv=[0,0,0,0,0,0];let mix=0;for(const m of e.list){if(m.wH>0.2&&m.wH<0.8){mix+=m.bio;continue;}const t=clamp(m.TL,1,5),f=Math.floor(t),w=t-f;lv[f]+=m.bio*(1-w);if(f<5)lv[f+1]+=m.bio*w;}
 const PC=['','#7ddc6a','#6cc6ff','#c9a7ff','#ff6b8a','#ff6b8a'],pct=f=>f<0.001&&f>0?'<0.1':fx(f*100,f<0.1?1:0),bar=(l,c,v,mx,f)=>`<div class="pyr"><span class="pl">${l}</span><div class="pb"><b style="width:${v>0?Math.max(0.6,v/mx*100):0}%;background:${c}"></b></div><span class="pv">${pct(f)}%</span></div>`;
 const top=a=>{let k=2;for(let i=3;i<6;i++)if(a[i]>0)k=i;return [5,4,3,2,1].filter(i=>i<=k);},lab=i=>`${i} · ${TLN[i]}`;
 const mx=Math.max(mix,...lv)||1,row=top(lv).map(i=>bar(lab(i),PC[i],lv[i],mx,lv[i]/e.totB));if(mix>0)row.splice(-1,0,bar('Mixotrophs',E.ROLES.mix[1],mix,mx,mix/e.totB));
 $('ecoPyr').innerHTML=row.join('')+'<p class="note">Level 2 includes decomposers. <b>Mixotrophs</b> both make their own food and eat, so they do not fit a single level and are shown separately (20–80% of their energy from eating). The food web and functional groups file them under whichever side is larger.</p>'+(lv[2]>lv[1]*1.2&&lv[2]>mix?'<p class="note" style="color:var(--warn)">Right now consumers and decomposers outweigh producers — an <b>inverted pyramid</b>. Living biomass is like a bank balance, not a salary: few producers can support it if they make food fast enough (Earth\'s oceans do this too). Tap <b>Energy</b> to see how much energy actually flows.</p>':mix>=mx?'<p class="note">Right now <b>mixotrophs</b> are the largest group. They make their own food as well as eat, so this is not an inverted pyramid.</p>':'');
 const F=S.flw;$('ecoFlw').innerHTML=F&&F.lv[1]>0?top(F.lv).map(i=>bar(lab(i),PC[i],F.lv[i],Math.max(...F.lv),F.lv[i]/F.lv[1])).join('')+(F.lv[2]>0?'<p class="note"><b>'+Math.round(100*F.det/F.lv[2])+'%</b> of the energy entering level 2 came from dead organic matter, not live prey.'+(F.lv[2]>F.lv[1]?' Level 2 is currently using more energy than producers make. It is drawing on stored dead matter, which cannot last long.':'')+'</p>':''):'<p class="note">No flow recorded yet. Let time run a little.</p>';
 const RD={prodP:'Makes food from sunlight and supplies energy to the whole ecosystem',prodC:'Makes food from chemicals at vents and in rocks. The foundation where there is no sunlight',mix:'Both makes food and eats. Flexible to environmental change',dec:'Gets more than half of its food from dead organic matter. The last link of the matter cycle, returning nutrients',cons:'Mostly eats living producers and microbes. Moves energy up a level',top:'Trophic level 2.5 or higher: more than half of its food comes from other consumers. It keeps prey numbers in check so no species runs away with it'};
 $('ecoGrp').innerHTML=Object.entries(E.ROLES).map(([k,[n,c]])=>`<div class="fgrp"><div class="gh"><i style="background:${c}"></i><b>${n}</b><span class="mut">${e.nr[k]} species · biomass ${fx(e.fr[k]*100,e.fr[k]<0.1?1:0)}%</span></div><div class="bar"><b style="width:${Math.round(e.fr[k]*100)}%;background:${c}"></b></div><small>${RD[k]}</small></div>`).join('');
 const hb=e.hab;$('ecoHab').innerHTML=`<div class="habbar"><b style="width:${hb.deep*100}%;background:#2b5f9e"></b><b style="width:${hb.shallow*100}%;background:#5fb4d9"></b><b style="width:${hb.land*100}%;background:#b39a5e"></b></div><div class="ecoleg"><span><i style="background:#2b5f9e"></i>Deep sea ${Math.round(hb.deep*100)}%</span><span><i style="background:#5fb4d9"></i>Shallow sea ${Math.round(hb.shallow*100)}%</span><span><i style="background:#b39a5e"></i>Land ${Math.round(hb.land*100)}%</span></div>`;
 $('ecoKey').innerHTML=e.key.length?e.key.map(id=>{const m=e.sp[id],sp=S.species[id];return `<button class="lk keyb" data-sp="${id}"><b>${esc(E.spName(sp))}</b> <span class="mut">${E.ROLES[m.role][0]} · trophic level ${fx(m.TL,1)} · prey ${m.prey} species / predators ${m.preds} species · biomass ${fx(m.bio/e.totB*100,1)}%</span></button>`;}).join('')+'<p class="note">If this species disappears, the species linked to it are shaken in a chain reaction. You can protect or strengthen it in the "Edit" tab of the species info.</p>':'<p class="note">Feeding links aren\'t tangled enough yet, so there is no keystone species.</p>';
 $('ecoKey').querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));
 $('ecoDx').innerHTML=ecoDiag(e).map(([k,t])=>`<li class="${k}">${t}</li>`).join('');
}
function ecoDiag(e){const d=[];const top=e.list.slice().sort((a,b)=>b.bio-a.bio)[0];let prod=0;for(const m of e.list)prod+=m.bio*(m.wP+m.wC);prod/=e.totB;
 if(top&&top.bio/e.totB>0.6)d.push(['bad',`A single species (${esc(E.spName(S.species[top.id]))}) holds ${Math.round(top.bio/e.totB*100)}% of the biomass. A disease or environmental change suited to it could topple the whole ecosystem.`]);
 if(prod<0.3)d.push(['bad','Producers are scarce, so the energy base is weak. The upper food chain may starve easily.']);
 if(e.nr.dec===0)d.push(['warn','There are no specialist decomposers. Mixotrophs handle dead matter, but decomposers would speed up the matter cycle.']);
 if(e.fg.top+e.fg.cons<0.02)d.push(['warn','Predators are nearly absent, so the food chain is short. Predation drives an arms race (armor, speed, senses) that leads to complex bodies.']);
 else if(e.fg.top>0.25)d.push(['warn','The predator share is high. If prey declines, predators may crash with it.']);
 if(e.xTL>=3.2)d.push(['good',`The food chain reaches ${fx(e.xTL,1)} levels. Given energy efficiency, this is a highly developed ecosystem.`]);
 if(e.J>0.75&&e.S>=15)d.push(['good','Species are evenly spread, so the fall of one is unlikely to spread to all.']);
 const red=Object.entries(e.nr).filter(([k,v])=>v===1&&e.fg[k]>0.05).map(([k])=>E.ROLES[k][0]);
 if(red.length)d.push(['warn',`${red.join(', ')} role is filled by a single species. If it disappears, the function itself disappears.`]);
 if(e.hab.land<0.01&&S.oceanFrac<0.97)d.push(['warn','Land is still nearly empty. Moving onto land requires land adaptation, drought tolerance and UV resistance.']);
 const T=S.tip;if(T.cold&&T.cold.on)d.push(['bad','The planet is a snowball. Ice covers the seas and blocks the light, so most life has lost its habitat.']);if(T.hot&&T.hot.on)d.push(['bad','A runaway greenhouse has removed the oceans. This cannot be undone.']);if(T.eux.on)d.push(['bad','The ocean is euxinic. Marine life that needs oxygen suffers badly, and hydrogen sulfide reaches life on land too.']);if(T.col.on)d.push(['bad','The ecosystem has collapsed. The nutrient cycle is cut and productivity is down 20%.']);if(T.soil.state==='desert')d.push(['bad','The land has become desert. Without soil, plants work at only half strength.']);
 if(!d.length)d.push(['good','No clear weaknesses.']);return d;}
let webNodes=[];
function drawWeb(e){const cv=$('cvWeb');if(!cv)return;const {ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);
 // 바다 생물은 왼쪽, 뭍 생물은 오른쪽에 놓고, 양쪽에서 하는 일마다 생물량이 많은 종을 고릅니다
 const on={};for(const a of S.agents){const q=on[a.sp]||(on[a.sp]=[0,0]);q[S.cell.ocean[a.c]?0:1]++;}
 const isL=n=>{const q=on[n.id];return !!q&&q[1]>q[0];},keyS=new Set(e.key),ate={};for(const l of e.links)if(l[0]!==l[1]){ate[l[0]]=(ate[l[0]]||0)+l[2];ate[l[1]]=(ate[l[1]]||0)+l[2];}const rk=m=>m.bio/e.totB+0.5*(ate[m.id]||0)/(e.fsum||1)/* 많이 있거나, 먹고 먹히는 양이 많은 종 */,by=e.list.slice().sort((a,b)=>rk(b)-rk(a)),two=by.some(isL)&&by.some(m=>!isL(m)),qt=two?{prodP:3,prodC:1,mix:1,dec:2,cons:3,top:2}:{prodP:6,prodC:1,mix:2,dec:4,cons:5,top:4},cnt={};
 const nodes=by.filter(m=>{const k=m.role+(isL(m)?'L':'S');cnt[k]=(cnt[k]||0)+1;return cnt[k]<=qt[m.role]||keyS.has(m.id);}).sort((a,b)=>b.bio-a.bio),tops=nodes.filter(m=>m.role==='top'),nl=nodes.filter(isL).length,ns=nodes.length-nl,links=e.links.slice();for(const m of nodes)if(m.dt>0&&m.wH>=0.4)links.push([isL(m)?'dL':'dS',m.id,m.dt]);const dead=id=>id==='dL'||id==='dS',xs=!nl?W:!ns?0:W*clamp(ns/nodes.length,0.3,0.7);
 const zone=(x0,x1,c,t)=>{const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(${c},.12)`);g.addColorStop(1,`rgba(${c},.34)`);ctx.fillStyle=g;ctx.fillRect(x0,0,x1-x0,H);ctx.fillStyle='rgba(200,214,224,.55)';ctx.font='11px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText(t,(x0+x1)/2,14);};
 if(ns)zone(0,xs,'26,92,140','Sea');if(nl)zone(xs,W,'74,92,44','Land');
 const tlo=Math.min(...nodes.map(n=>n.TL)),thi=Math.max(...nodes.map(n=>n.TL));const tmin=tlo-0.1,tmax=Math.max(tlo+0.45,thi+0.1);const pt=34,pb=36;const Y=t=>pt+(1-(t-tmin)/(tmax-tmin))*(H-pt-pb);
 ctx.font='10px IBM Plex Mono, monospace';ctx.fillStyle='rgba(143,162,176,.7)';ctx.textAlign='left';ctx.strokeStyle='rgba(255,255,255,.06)';
 const stp=tmax-tmin>2?1:0.5;for(let t=Math.ceil(tmin/stp)*stp;t<=tmax;t+=stp){const y=Y(t);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();ctx.fillText((t%1?fx(t,1):t),4,y-3);}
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
 for(const id of ['dS','dL'].concat(labS)){const n=pos[id];if(!n)continue;const sp=S.species[id],nm=!sp?'dead matter':sp.custom||sp.name.replace(/^(\S)\S*\s+/,'$1. '),t=nm.length>15?nm.slice(0,14)+'…':nm,w=ctx.measureText(t).width/2+3,kr=n.r+(keyS.has(id)?3:0);let best=null,bs=1e9;
  for(const [x,y] of [[n.x,n.y+kr+11],[n.x,n.y-kr-5],[n.x+kr+w+1,n.y+3.5],[n.x-kr-w-1,n.y+3.5],[n.x+w*0.7,n.y+kr+11],[n.x-w*0.7,n.y+kr+11]]){const cx=clamp(x,w+1,W-w-1),r=[cx-w,y-9,cx+w,y+3];let q=(r[1]<16||r[3]>H)?9:0;for(const p of put)if(hit(r,p))q+=6;for(const m of webNodes)if(m!==n&&hit(r,[m.x-m.r,m.y-m.r,m.x+m.r,m.y+m.r]))q+=3;if(q<bs){bs=q;best=[cx,y,r];}if(!q)break;}
  if(bs>=(sp&&!keyS.has(id)?3:6))continue;put.push(best[2]);ctx.lineWidth=3;ctx.strokeStyle='rgba(2,5,10,.85)';ctx.strokeText(t,best[0],best[1]);ctx.fillStyle='#e6eef3';ctx.fillText(t,best[0],best[1]);}
 if(!ls.length){ctx.fillStyle='#8fa2b0';ctx.font='12.5px IBM Plex Sans KR, sans-serif';ctx.textAlign='center';ctx.fillText('No predation yet — everything makes its own food or feeds on dead matter',W/2,H-6);}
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
function paneEvents(P){const ev=S.events.slice().reverse();P.innerHTML=`<h4>Event log ${ev.length}</h4><ul class="ev">${ev.map(e=>`<li class="${e.kind}"><span class="tm">${esc(E.fmtYears(e.y))}</span><span>${esc(e.text)}</span></li>`).join('')}</ul>`;}
function panePlanet(P,force){
 if(force||!$('cvOrb'))P.innerHTML=`<div class="fig" style="aspect-ratio:2/1;margin-bottom:10px"><canvas id="cvOrb"></canvas></div><dl class="kv" id="pkv"></dl><div id="seaP"></div><h4>Current surface UV and radiation</h4><p class="note" id="radN"></p><h4>Ongoing event effects</h4><p class="note" id="fxN"></p>`;
 const cv=$('cvOrb');const {ctx,W,H}=fit(cv);ctx.fillStyle='#02050a';ctx.fillRect(0,0,W,H);stars(ctx,W,H,9);
 const st=S.star,L=st.L,[hi,ho]=E.hz(st),a=S.p.a;
 const maxA=Math.max(a*1.4,ho*1.15,0.02);const cx=W*0.5,cy=H*0.5;const sc=Math.min(W*0.46,H*0.9)/maxA;
 ctx.fillStyle='rgba(79,227,176,.16)';ctx.beginPath();ctx.ellipse(cx,cy,ho*sc,ho*sc*0.42,0,0,Math.PI*2);ctx.moveTo(cx+hi*sc,cy);ctx.ellipse(cx,cy,hi*sc,hi*sc*0.42,0,0,Math.PI*2);ctx.fill('evenodd');
 ctx.strokeStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(cx,cy,a*sc,a*sc*0.42,0,0,Math.PI*2);ctx.stroke();
 D.starGlow(ctx,cx,cy,Math.max(4,Math.min(H*0.3,st.R*0.00465*sc)),st.T);
 const ang=S.years/1e6*0.7;ctx.fillStyle='#9fd3ff';ctx.beginPath();ctx.arc(cx+Math.cos(ang)*a*sc,cy+Math.sin(ang)*a*sc*0.42,4,0,7);ctx.fill();
 ctx.fillStyle='#8fa2b0';ctx.font='11px IBM Plex Sans KR, sans-serif';ctx.fillText('Green band: habitable zone',8,H-8);
 const c=S.clim;const kv=[['Star phase',st.phase],['Star age',fmtGyr(S.starAge)+' / lifetime '+fmtGyr(S.starB.tau)],['Luminosity',fx(L,L<0.1?4:3)+' L☉'],['Surface temperature',Math.round(st.T).toLocaleString()+' K'],['Received light (Earth = 1)',fx(S.S,3)],['Mean surface temperature',fx(c.Ts-273.15,1)+'°C'],['Ice area',Math.round(c.ice*100)+'%'],['Albedo',fx(c.A,2)],['Ocean',S.evap?'Evaporated':Math.round(S.oceanFrac*100)+'%'],['Pressure',fx(S.P,3)+' bar'],['Nitrogen',fmtP(S.atm.N2)],['Oxygen',fmtP(S.atm.O2)],['Carbon dioxide',fmtP(S.atm.CO2)],['Methane',fmtP(S.atm.CH4)],['Water vapor (mean)',fmtP(S.atm.H2O+(S.evap?0:2.45e-3*S.pb.g*Math.sqrt(Math.min(1,S.oceanFrac/0.5))*Math.exp(5420*(1/288-1/c.Ts))))],['Magnetic shielding',Math.round(S.rad.mshield*100)+'%']];
 $('pkv').innerHTML=kv.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
 $('radN').textContent=`Surface UV ${fx(S.rad.uv,2)} (early Earth ≈ 0.5, modern Earth ≈ 0.002). Once oxygen builds an ozone layer it drops sharply, making it easier to move onto land. Particle radiation ${fx(S.rad.part,3)}.`;
 const F=S.fx,fl=Object.keys(E.FXN).filter(k=>F[k]>0.01).map(k=>`${E.FXN[k][0]} ${Math.round(F[k]*100)}% (about ${E.fmtYears(E.fxLeft(k,F[k]))} left)`);
 $('fxN').textContent=fl.length?fl.join(' · '):'None';
 if(window.EVO_SEA)EVO_SEA.pane($('seaP'),S,force);
}
const LIVE=[{k:'volc',n:'Volcanism & tectonics',min:0,max:3,f:v=>fx(v,2)+'×',d:'CO₂ outgassing and vent energy'},{k:'mag',n:'Magnetic field',min:0,max:5,f:v=>fx(v,2)+'×',d:'Radiation shielding, atmosphere retention'},{k:'cloud',n:'Cloud cover',min:0,max:1,f:v=>Math.round(v*100)+'%',d:'Albedo and surface light'}];
function paneCiv(P){
 const c=CU.cur(S),R=E.CIV_REQ;
 if(!c){const cand=E.civCandidate(S);const bar=(v,need,lbl,fmt)=>{const k=Math.min(1,v/need);return `<div class="creq"><span>${lbl}</span><div class="bar"><b style="width:${k*100}%;background:${k>=1?'var(--acc)':'var(--star)'}"></b></div><em>${fmt}</em></div>`;};
  const hist=CU.hist(S);
  P.innerHTML=S.civWin?`<div class="ccard"><div class="dectag">${esc(E.fmtYears(S.civWin.y))}</div><h3 style="margin:2px 0 4px;font-size:20px">${esc(S.civWin.name||'Civilization')} left for the stars</h3><p class="note" style="margin:0">A civilization born on this planet became interstellar. The evolution of the remaining life continues.</p></div>${hist}`:`${CU.guide(S)}<h4>No civilization yet</h4><p class="note">A civilization is founded when a multicellular eukaryotic animal with both high intelligence (neural complexity) and sociality appears. On Earth it took about 3.8 billion years after life began.</p>
  ${cand?`<div class="ccard"><div class="dectag">Closest candidate</div><button class="lk" data-sp="${cand.sp.id}">${esc(E.spName(cand.sp))}</button> <span class="mut">${esc(cand.sp.desc)}</span>
  ${bar(cand.V.neural,R.neural,'Neural complexity',Math.round(cand.V.neural*100)+'% / '+R.neural*100+'%')}${bar(cand.V.social,R.social,'Sociality',Math.round(cand.V.social*100)+'% / '+R.social*100+'%')}
  ${bar(Math.log10(cand.V.size/1e-6),Math.log10(R.size/1e-6),'Body size',fmtGene(GI.size,cand.V.size)+' / 1 cm')}${bar(cand.sp.n,R.n,'Population count',cand.sp.n+' / '+R.n)}
  ${bar(cand.V.cell_i&&cand.V.multicell>0.5?1:0,1,'Multicellular eukaryote',cand.V.cell_i&&cand.V.multicell>0.5?'met':'not met')}</div>
  <p class="note">You can also push up neural complexity and sociality with artificial selection in the Edit tab.</p>`:''}
  <h4>Once a civilization arises</h4><p class="note">Time automatically slows to 1 step = 500 years, and it advances through hunter-gatherer → agriculture → ancient → industrial → information → space → interstellar. Each stage brings choices, and it may collapse from war, climate change or nuclear war. An underwater civilization cannot use fire and stops at the agricultural stage, but meanwhile a 'land-evolution attempt' reshapes its body for dry ground. An agricultural civilization can also survive a collapse without falling back to hunting and gathering. And with less than 0.1 bar of oxygen fire burns poorly, so it cannot reach the metal age. A civilization that spreads far splits into several across seas and long distances (up to 8), and their relations move between war, severed, hostile, neutral, friendly and allied. Weak ones may become protectorates or puppet states, then be annexed or win independence.</p>
  ${hist}`;
  P.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));return;}
 const sp=S.species[c.sp],now=c.spNow!=null?S.species[c.spNow]:null;const rk=c.risk||{war:0,clim:0,nuke:0};const pk=x=>Math.min(99,Math.round((1-Math.exp(-x))*100));
 P.innerHTML=`${CU.list(S)}<div class="ccard"><div class="dectag">${esc(E.fmtYears(c.born))} founded · ${Math.round(S.years-c.born).toLocaleString()} yr old</div><h3 style="margin:2px 0 4px;font-size:20px"><i style="display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;background:${CU.rgb(c)}"></i>${esc(c.name)}</h3>${CU.parentOf(S,c)}<div>Founding species: <button class="lk" data-sp="${c.sp}">${esc(E.spName(sp))}${sp.died>=0?' †':''}</button>${c.aquatic?' <span class="mut">(aquatic civilization)</span>':''}${c.landTry?LT_BADGE:''}</div>${now&&now!==sp?`<div>Leading species now: <button class="lk" data-sp="${now.id}">${esc(E.spName(now))}</button> <span class="mut">(a descendant of the founders)</span></div>${sp.died>=0?'<p class="note" style="margin:4px 0 0">The founding species shows as extinct not because the civilization died, but because its members evolved over generations and split into new species (pseudo-extinction). The lineage is unbroken and descendant species carry the civilization on.</p>':''}`:''}</div>
 ${c.landTry?`<div class="verdict ok" style="margin-top:8px"><b>🏝️ Land-evolution attempt</b>Land adaptation <b style="display:inline;font-size:inherit">${Math.round((c.hab||0)*100)}%</b> / 50% · civilization populations on land <b style="display:inline;font-size:inherit">${Math.round((c.landFrac||0)*100)}%</b> / 50%<br><span class="mut">The civilization species' land adaptation, desiccation tolerance and radiation resistance rise on their own, its salinity preference drops, and it gains internal fertilization and an endoskeleton. Its populations move ashore bit by bit along the shore farms, and it will not advance to the next stage until it settles. Once both values pass 50% it counts as settled on land and this indicator disappears.</span></div>`:''}
 <div class="cst">${E.CIV_ST.map((st,i)=>`<div class="${i<c.stage?'done':i===c.stage?'on':''}"><b>${esc(st.n)}</b><small>${esc(st.d)}</small></div>`).join('')}</div>
 ${c.block?`<div class="verdict warn"><b>Stagnation</b>${esc(c.block)}</div>`:''}
 <dl class="kv" style="margin-top:10px"><dt>Civilization populations</dt><dd>${c.pop||0} (peak ${c.peak||0})</dd><dt>Greenhouse emissions</dt><dd>${c.co2rate?(c.co2rate*1e6/S.P).toFixed(1)+' ppm/100 yr':'None'}${c.emit!==1?' · emissions '+c.emit+'×':''}</dd><dt>Temperature change since founding</dt><dd>${(S.clim.Ts-c.T0>=0?'+':'')+fx(S.clim.Ts-c.T0,1)}°C</dd><dt>Planetary defense</dt><dd>${c.defense?'Stops '+Math.round(c.defense*100)+'% of natural asteroids':'None'}</dd><dt>Nuclear weapons</dt><dd>${c.nukes?'Possessed':'None'}</dd><dt>Collapses</dt><dd>${c.collapses}${c.held?` · held without regressing ${c.held}×`:''}</dd></dl>
 ${CU.diplo(S,c)}
 <h4>Risk of collapse within 1,000 years</h4><div class="risk"><span>${S.civs&&S.civs.length>1?'Civil war':'War'} <b>${pk(rk.war)}%</b></span><span>Climate/famine <b>${pk(rk.clim)}%</b></span><span>Nuclear war <b>${pk(rk.nuke)}%</b></span></div>
 <p class="note">More aggressive species fight wars more often, and climate risk rises once the temperature is more than 2°C above that at founding.</p>
 <h4>Chronicle</h4><ul class="ev">${c.log.slice().reverse().map(e=>`<li class="civ"><span class="tm">+${Math.round(e.y-c.born).toLocaleString()} yr</span><span>${esc(e.txt)}</span></li>`).join('')}</ul>${CU.hist(S)}`;
 CU.bind(P,S,()=>{renderPanel(true);renderHUD();updCosts();});
 P.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));
}
/* 숲속의 담 이스터에그: 5.5초 동안 검은 화면에 명대사가 주마등처럼 흐릿하게 스쳐 갑니다 */
const DAM_LINES=["I'll go to shine a light. You live in a cozy home with your family, baking bread.", "May all your days ahead be filled with nothing but peace", "Cheerful god of the forest. My poor savior, who ended up carrying the world.", "Those I thought would always be children grow up and leave me behind. Not children pretending to be grown-ups to survive, but real adults.", "We were really just young too, and time, flowing in ways we couldn't tell, could not lead us into adulthood.", "If I give it a name... I won't be able to forget it...", "At dawn, the stars are so pretty", "Thank you, Misch", "The forest, Misch and you were a new world to me. I hope our memories can be that for you too. That they can stay as a small happiness in your new world.", "I am living in the forest now.", "Saying I like you is, I don't know... too light.", "I've grown taller, grown up a lot since then. Lena and Flo always think I'm a fragile little kid, but I'm not like that anymore! I'm strong..", "Somehow, this time... I think I'll sleep deeply", "Kona, that's why I feel lucky to be here with you now. For the first time since I was born, I think I know why I'm alive.", "I'm sorry..", "I won't die."];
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
 h+='<div style="position:absolute;left:0;right:0;bottom:5%;text-align:center;font:600 clamp(15px,2.2vw,20px) var(--sans);color:rgba(200,245,205,0);text-shadow:0 0 18px rgba(200,255,210,0);transition:color .8s ease,text-shadow .8s ease" id="damT">{ Birth of the Forest God }</div>';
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
 P.insertAdjacentHTML('beforeend','<h4>Secret milestone</h4><div class="achs"><div class="ach done" style="border-color:#7ddc6a;background:rgba(20,40,24,.6)"><b>{ Birth of the Forest God }</b><small>You gave a land plant species the forest&#39;s name</small><small>'+(alive?esc("@@ — while it lives, it holds back desertification, ocean euxinia and ecosystem collapse".replace('@@',E.spName(sp))):esc("The Forest God is gone. Give a land plant species the name again to wake it"))+'</small><span>'+E.fmtYears(S.ms.damgod.y)+'</span></div></div>');}
function damHelp(out){if(!S||!E.damAlive(S))return;const rk=E.tipRisk(S),TN={"soil":"Desertification","eux":"Ocean euxinia","col":"Ecosystem collapse"};
 for(const k of ['eux','col','soil'])if(rk[k].held){for(let i=out.length-1;i>=0;i--)if(out[i].id==='t_risk_'+k)out.splice(i,1);out.push({id:'t_dam_'+k,lv:'warn',t:"@@: held back by the Forest God Dam".replace('@@',TN[k]),x:"Values have already crossed this tipping point. If Dam goes extinct or is renamed it may tip at once, so reduce the causes now.",b:[["Feedback tab",()=>hlpTab('fb')],["Intervene tab",()=>hlpTab('act')]]});}}
function paneGoals(P){paneGoals0(P);damGoal(P);}
function paneGoals0(P){
 const c=CH(S.cfg.ch);const sc=S.score;const nxt=E.RANKS.find(r=>r[0]>sc);const done=E.ACH.filter(a=>S.ach[a.k]).length;
 P.innerHTML=`<h4 style="margin-top:0">Evolution roadmap</h4>${roadHTML()}${c?`<div class="chcard ${S.chRes?S.chRes.res:''}"><div class="dectag">Challenge ${'★'.repeat(c.lv)}</div><b>${esc(c.n)}</b><div>${esc(c.g)}</div><div class="mut">${S.chRes?(S.chRes.res==='win'?'Success — '+E.fmtYears(S.chRes.y):'Failed — '+E.fmtYears(S.chRes.y)):'Time left '+E.fmtYears(Math.max(0,c.limit-S.years))}</div></div>`:''}
 <div class="score"><div><small>Score</small><b>${sc.toLocaleString()}</b></div><div><small>Title</small><b>${esc(E.rankOf(sc))}</b></div><div><small>Achievements</small><b>${done} / ${E.ACH.length}</b></div></div>
 ${nxt?`<div class="bar" style="margin:8px 0 2px"><b style="width:${Math.min(100,sc/nxt[0]*100)}%;background:var(--acc)"></b></div><p class="note">Next title "${esc(nxt[1])}" in ${nxt[0]-sc} pts</p>`:''}
 ${S.cfg.power?`<p class="note">Divine power ${Math.floor(S.power)} / ${E.POWER_MAX} — refills by 10 every 100 Myr, and achievements add half their points. Used for triggering events, editing genes and intervening in choices.</p>`:'<p class="note">The divine power limit is off, so you can intervene freely.</p>'}
 <h4>Achievements</h4><div class="achs">${E.ACH.map(a=>{const d=S.ach[a.k];return `<div class="ach${d?' done':''}"><b>${esc(a.n)}</b><small>${esc(a.d)}</small><span>${d?E.fmtYears(d.y):'+'+a.pts+' pts'}</span></div>`;}).join('')}</div>`;
}
function updCosts(){const P=$('pane');if(!P||!S)return;P.querySelectorAll('[data-a]').forEach(b=>{const ev=E.EV[b.dataset.a],nd=ev&&ev.need?ev.need(S):null;b.disabled=!E.canSpend(S,E.EVCOST[b.dataset.a]||0)||!!nd;const em=b.querySelector('.need');if(em&&em.textContent!==(nd||''))em.textContent=nd||'';});const bi=$('bInter');if(bi)bi.disabled=!E.canSpend(S,E.COST.interCall);}
const costTag=c=>S&&S.cfg.power&&c?`<span class="cost">Power ${c}</span>`:'';
function paneAct(P){
 const hide=new Set(E.EV_HIDE||[]),all=Object.keys(E.EV).filter(k=>!hide.has(k)),keys=all.filter(k=>!E.EV[k].civ),ck=all.filter(k=>E.EV[k].civ);
 const actB=k=>`<button class="act ${E.EV[k].kind}" data-a="${k}"><b>${esc(E.EV[k].n)}${costTag(E.EVCOST[k])}</b><small>${esc(E.EV[k].d)}</small><em class="need" data-need="${k}"></em></button>`;
 P.innerHTML=`<h4>Trigger events</h4><div class="acts">${keys.map(actB).join('')}</div>
 <h4>Civilization interventions</h4><p class="note">Available only once a civilization exists. Green ones help it, red ones put it to the test.${S.civs.length>1?` Current target: <b>${esc(S.civ.name)}</b> (pick another in the Civilization tab)`:''}</p><div class="acts">${ck.map(actB).join('')}</div>
 <h4>Choice events</h4><div class="acts"><button class="act choice" id="bInter"><b>Trigger a choice event${costTag(E.COST.interCall)}</b><small>Brings up a decision that fits the current situation</small></button></div>
 <h4>Adjust the planet live</h4><div class="grp" style="padding:4px 12px">${LIVE.map(p=>paramRow(p,S.live,'live',false)).join('')}</div>
 <h4>Artificial selection in progress</h4><div id="selList"></div><p class="note">Tap a species, then in the "Edit" tab you can edit its genes directly or apply artificial selection. Interventions are logged in blue in the Events tab.</p>`;
 P.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(S.over)return;{const ev=E.EV[b.dataset.a],nd=ev.need&&ev.need(S);if(nd){toast({kind:'bad',text:nd,y:S.years});return;}}if(!E.spend(S,E.EVCOST[b.dataset.a]||0)){noPower();return;}E.trigger(S,b.dataset.a,true);lastTexT=-1;afterSteps();renderHUD();updCosts();});
 $('bInter').onclick=()=>{if(S.over||S.pending)return;if(!E.spend(S,E.COST.interCall)){noPower();return;}const nb=S.noInteract;S.noInteract=false;E.interCheck(S,true);S.noInteract=nb;if(S.pending)showDecision();};
 bindParams(P,LIVE,S.live,()=>{E.updateClimate(S);lastTexT=-1;},'live');updSelList();updCosts();
}
function noPower(){toast({kind:'bad',text:'Not enough divine power. It refills over time and with achievements.',y:S.years});}
function updSelList(){const el=$('selList');if(!el)return;const on=S.sel.filter(x=>x.on);el.innerHTML=on.length?on.map(se=>`<div class="selrow"><span><b>${esc(E.spName(S.species[se.root]))}</b> lineage · ${esc(G[se.gi].n)} ${se.dir>0?'↑':'↓'} · strength ${fx(se.str,1)} · lineage mean ${esc(fmtGene(se.gi,E.toReal(se.gi,se.mean||0)))}</span><button class="btn sm" data-stop="${se.id}">Stop</button></div>`).join(''):'<p class="note">None</p>';
 el.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{E.stopSelection(S,+b.dataset.stop);updSelList();});}
function paneAbout(P){P.innerHTML=`<div class="about">
<button class="btn" id="bTour3" style="margin-bottom:12px">Replay tutorial</button>
<h4>What is calculated</h4>
<p><b>Star</b> — From mass we derive luminosity (roughly L ∝ M⁴), radius, surface temperature and lifetime (≈ 10 Gyr × M/L). Stars brighten slowly with age; at the end of their lifetime they swell into red giants and become white dwarfs (stars above 8 M☉ explode as supernovae).</p>
<p><b>Climate</b> — Equilibrium temperature comes from received light and albedo, plus the greenhouse effect from CO₂, methane and pressure. It includes the ice-albedo feedback (snowball planets) and the runaway greenhouse that boils the oceans. Insolation by latitude is calculated from axial tilt and eccentricity, and tidally locked planets are split into day and night hemispheres.</p>
<p><b>Carbon and oxygen cycles</b> — Volcanoes release CO₂, and rock weathering, which speeds up with warmth, absorbs it and regulates the climate. Oxygenic photosynthesis builds up oxygen; volcanic gases and aerobic respiration consume it. Once oxygen accumulates, the ozone layer blocks UV and destroys methane.</p>
<p><b>Life</b> — Each dot is a population of one genotype. Populations share the light, chemical energy and organic matter of their cell, and become stressed and likely to die when temperature, pH, salinity, UV, oxygen or gravity don't suit them. With enough energy they spread new populations carrying mutations. Continuous traits change gradually; button-type traits (cell structure, respiration, skeleton, reproduction, etc.) change rarely and all at once.</p>
<p><b>Reproduction</b> — Binary fission is fast for small organisms, spores spread far and aid dormancy, external fertilization needs water, and internal fertilization raises offspring survival. Sexual reproduction needs a mate, but resists disease when crowded and combines good mutations.</p>
<p><b>Photosynthetic pigments</b> — The number of photons from the blackbody spectrum falling within the pigment's absorption band is calculated. Water absorbs red and infrared light quickly, so photosynthesizers living deep do better with blue–green pigments.</p>
<p><b>Civilization</b> — A civilization is founded when a multicellular eukaryotic animal with at least 85% neural complexity and 75% sociality appears (5+ populations). Neuron number follows body size, so a brain like that needs a body of about 36 cm. Time slows to 1 step = 500 years and it advances from hunter-gatherers to an interstellar civilization. Using fire requires land and at least 0.1 bar of oxygen. After industrialization it emits CO₂ and changes the climate, may collapse through war, climate disaster or nuclear war, and in the space age it can stop asteroids.</p>
<p><b>Unlock extreme environments</b> — Turn it on with the checkbox next to the star, planet and genome section titles. When on, values beyond the normal range can be entered with the sliders or number fields (e.g. star mass 0.075–150 M☉, pressure up to 2,000 bar, optimal temperature 150–600 K). Only the ranges widen and the calculations stay the same: stars heavier than 8 M☉ explode as supernovae, planets inside the star's surface evaporate, and proteins fail above about 147°C. An error threshold where genetic information collapses also applies when the mutation rate is too high.</p>
<p><b>Evolution helper</b> — A small advice card summoned with the <b>Helper</b> button on the setup and simulation screens. During setup it points out what blocks survival with buttons to the fields to fix; while observing it suggests what to watch next (with a fast-forward button), tipping-point warnings, causes of population crashes and more. Drag its header to move it (double-tap an empty spot to reset), collapse it with —, and hide each tip with ×.</p>
<p><b>Genome tailoring</b> — On the setup screen, double-tap the <b>Helper</b> button or the helper card’s title. It shows the kinds of life this simulation can build (microbes, seaweed, grass, trees, jellyfish, fish, insects, wolves, primates and more — 38 in all); pick one to rewrite the first organism’s genome. Switch ① <b>Civilization-level intelligence</b> sets brain, sociality and body size high enough for a civilization (not for microbes); switch ② <b>Optimize the environment too</b> changes the star type, orbit, atmosphere and ocean to suit the organism. Organisms that eat others (animals, decomposers) would starve alone, so the simulation first plants primordial producers and the organism arrives once they spread (editing the genome by hand turns this off). During challenges the switches are off and the starting caps apply.</p>
<p><b>Understanding aids</b> — Tap any underlined word to see its meaning (full list in the <b>Glossary</b> at the top). The indicator boxes at the top show values compared with Earth and recent trends, and tapping them explains why they changed. The <b>This planet now</b> box summarizes the state and the next stage in plain words, and the <b>Evolution roadmap</b> in the Goals tab shows progress toward the next stage and what it requires. At important moments such as the Great Oxidation Event, mass extinctions and tipping points the simulation pauses automatically and explains (turn off with the checkbox in the bottom bar).</p>
<p><b>Duration of event effects</b> — The effects left by events fade over realistic times. An impact’s dust winter lasts about 15 years, ozone loss about 30 years, ocean acidification and warming about 200,000 years, an ice age about 2 million years, and nutrient surges and evolutionary explosions about 20 million years. Disasters shorter than one step strike all at once within that step. Ongoing effects and their remaining time are shown at the top of the screen.</p>
<p><b>Auto seed search</b> — Even the same organism may or may not survive at first, depending on terrain and chance. Before starting, the first 100–150 Myr are pre-run and a seed where the first life takes hold is used (up to 8 seeds are tried). The simulation is deterministic, so the pre-run is reproduced exactly when you start.</p>
<p><b>Choice events</b> — Occasionally the simulation pauses and a situation appears: an approaching asteroid, one species dominating, an oxygen surge, severe cooling, microbes in a meteorite, a crossroads of intelligence and more. Each option shows its expected outcome, and your choice is applied to the atmosphere, climate, genes and populations. Decisions are logged in purple in the Events tab.</p>
<p><b>Species</b> — When a genome drifts a certain distance from its species' reference genome, it is recorded as a new species and linked to its ancestor to build the phylogeny.</p>
<h4>Limitations</h4><p>This is an educational model that simplifies the core principles of real planetary science and evolutionary biology. The numbers are tuned to rough orders of magnitude; please treat the results not as predictions but as thought experiments: "under these conditions, this could happen".</p></div>`;
 $('bTour3').onclick=()=>askTour(true);}

/* ---------- 시트 ---------- */
let sheetLock=false;
function openSheet(html,bind,lock){sheetLock=!!lock;$('sheet').innerHTML=(lock?'':`<button class="x" aria-label="Close">×</button>`)+html;$('sheetbg').hidden=false;const x=$('sheet').querySelector('.x');if(x)x.onclick=closeSheet;if(bind)bind($('sheet'));$('sheet').scrollTop=0;try{glossify($('sheet'));}catch(e){}}
function closeSheet(){if(sheetLock)return;$('sheetbg').hidden=true;const p=$('gpop');if(p)p.hidden=true;}
$('sheetbg').addEventListener('click',e=>{if(e.target===$('sheetbg'))closeSheet();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheetbg').hidden)closeSheet();if(e.key===' '&&!$('sim').hidden&&$('sheetbg').hidden&&e.target===document.body){e.preventDefault();$('play').click();}});
let spTab='over',editG=null,editFor=-1;
function showSpecies(id,keepTab){
 const sp=S.species[id];if(!keepTab)spTab='over';const g=spMean(sp);const V=E.look(sp,g);const alive=sp.died<0;const ld=E.longDesc(V);
 if(editFor!==id){editG=new Float32Array(g);editFor=id;}
 const TB=[['over','Overview'],['traits','Traits'],['dna','Genome'],['edit','Edit']];
 openSheet(`<div class="shh"><img ${spIcon(sp)} alt="" class="shicon"><div style="min-width:0;flex:1"><h2 id="spTitle">${esc(E.spName(sp))} <button class="ren" id="bRen" aria-label="Rename">✎</button></h2><div class="ds">${esc(sp.desc)} · ${KINDN[sp.kind]}${landTryOf(id)?LT_BADGE:''}</div>${window.EVO_FAV?EVO_FAV.btn(id):''}</div></div>
 <div id="renBox" hidden class="renbox"><input class="inp" id="renIn" maxlength="40" value="${esc(E.spName(sp))}"><button class="btn sm pri" id="renOk">Save</button><button class="btn sm" id="renReset">Original scientific name</button></div>
 <div class="tabs in" id="spTabs">${TB.map(([k,n])=>`<button class="tab${k===spTab?' on':''}" data-st="${k}">${n}</button>`).join('')}</div><div id="spBody"></div>`,
 sh=>{
  sh.querySelector('#renIn').addEventListener('input',()=>{const m=$('renMsg');if(m)m.remove();});sh.querySelector('#bRen').onclick=()=>{$('renBox').hidden=!$('renBox').hidden;$('renIn').focus();};
  sh.querySelector('#renOk').onclick=()=>{const r=E.rename(S,id,$('renIn').value);if(r==='blocked'){let m=$('renMsg');if(!m){m=document.createElement('p');m.id='renMsg';m.setAttribute('role','alert');m.style.cssText='margin:4px 0 0;font-size:13px;color:var(--warn)';$('renBox').insertAdjacentElement('afterend',m);}m.textContent="This name can only be used for land plants";$('renIn').focus();return;}showSpecies(id,true);renderPanel(true);if(r==='dam')damFx();};
  sh.querySelector('#renReset').onclick=()=>{E.rename(S,id,'');showSpecies(id,true);renderPanel(true);};
  sh.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{spTab=b.dataset.st;sh.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('on',x===b));body();});
  if(window.EVO_FAV)EVO_FAV.bindSheet(sh,id);
  body();
  function body(){const B=$('spBody');
   if(spTab==='over'){
    const kids=S.species.filter(s=>s.parent===id);const ak=kids.filter(s=>s.died<0);
    const lin=[];let x=sp;while(x&&lin.length<10){lin.push(x);x=x.parent>=0?S.species[x.parent]:null;}
    const rel=(o)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>{const s=S.species[+k];return `<button class="lk" data-sp="${k}">${esc(E.spName(s))}${s.died>=0?' †':''} <span class="mut">${v}</span></button>`;}).join('')||'<span class="mut">None</span>';
    const mem=S.agents.filter(a=>a.sp===id);let oc=0,lmin=90,lmax=-90,tsum=0;for(const a of mem){if(S.cell.ocean[a.c])oc++;const la=S.cell.lat[a.c];if(la<lmin)lmin=la;if(la>lmax)lmax=la;tsum+=S.cell.T[a.c];}
    const ph=E.pheno(g,S);
    B.innerHTML=`<p class="sdesc">${esc(ld.text)}<br>${ld.odd?`<b style="color:var(--acc)">A body not found on Earth:</b> ${esc(ld.odd)}<br><span class="mut">Lives like:</span>`:'<span class="mut">Similar life on Earth:</span>'} ${esc(ld.analog)}</p>
    <details class="det"><summary>Show detailed appearance</summary><canvas class="crea" id="cvSp"></canvas></details>
    <dl class="kv"><dt>Status</dt><dd>${alive?`Alive · populations ${sp.n} (peak ${sp.peak})`:`Extinct · ${E.fmtYears(sp.diedY)} (peak ${sp.peak})`}</dd>${(()=>{const M=civsOf(id),F=S.civs.find(c=>c.sp===id);return M.length?`<dt>Civilization</dt><dd>${M.map(c=>`Member of ${esc(c.name)} · ${c.spCnt[id]} populations${id===c.sp?' · founding species':''}${c.landTry?' · land-evolution attempt':''}`).join('<br>')}</dd>`:F?`<dt>Civilization</dt><dd>Founded ${esc(F.name)} · its members split into new species, and descendants now carry the civilization</dd>`:'';})()}${alive&&S.eco&&S.eco.sp[id]?`<dt>Ecological role</dt><dd>${E.ROLES[S.eco.sp[id].role][0]} · trophic level ${fx(S.eco.sp[id].TL,1)}${S.eco.key.includes(id)?' · <b style="color:var(--acc)">Keystone species</b>':''}</dd>`:''}${sp.di&&V.hetero>0.2?`<dt>Food eaten</dt><dd>${[['dead organic matter',0],['plants and algae',1],['other organisms',2]].map(([n,i])=>[n,Math.round(sp.di[i]*100)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>`<span style="white-space:nowrap">${x[0]} ${x[1]}%</span>`).join(' · ')}</dd>`:''}<dt>Appeared</dt><dd>${E.fmtYears(sp.bornY)}${alive?' · '+E.fmtYears(S.years-sp.bornY)+' old':''}</dd><dt>Generation length</dt><dd>${fmtGen(ph.genY)}</dd><dt>Genetic distance from the first life</dt><dd>${fx(E.gdist(g,firstG),3)}</dd><dt>Daughter species</dt><dd>${kids.length} (living ${ak.length})</dd>${mem.length?`<dt>Habitat</dt><dd>Ocean ${Math.round(oc/mem.length*100)}% · land ${100-Math.round(oc/mem.length*100)}%</dd><dt>Latitude range</dt><dd>${fx(lmin,0)}° ~ ${fx(lmax,0)}°</dd><dt>Mean temperature where it lives</dt><dd>${fx(tsum/mem.length-273.15,1)}°C</dd>`:''}</dl>
    ${alive?`<h5>Distribution</h5><div class="fig" style="aspect-ratio:2/1"><canvas id="cvDist"></canvas></div>`:''}
    <h5>Population trend</h5><div class="chart" style="height:120px"><canvas id="cvSpH"></canvas></div>
    <h5>Species it eats (hunts)</h5><div class="lin">${rel(sp.eats)}</div><h5>Species that eat it</h5><div class="lin">${rel(sp.eatenBy)}</div>
    <h5>Ancestry</h5><div class="lin">${lin.map((s,i)=>`${i?'<span class="mut">←</span>':''}<button class="lk" data-sp="${s.id}"${s.id===id?' style="border-color:var(--acc)"':''}>${esc(E.spName(s))}</button>`).join('')}${x?'<span class="mut">← …</span>':''}</div>
    ${ak.length?`<h5>Living direct descendants</h5><div class="lin">${ak.slice(0,12).map(s=>`<button class="lk" data-sp="${s.id}">${esc(E.spName(s))} <span class="mut">${s.n}</span></button>`).join('')}</div>`:''}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 2px">${alive?'<button class="btn sm" id="bHi">Highlight on map</button>':''}</div>`;
    B.querySelector('details').addEventListener('toggle',e=>{if(e.target.open){const cv=$('cvSp');const {ctx,W,H}=fit(cv);D.creature(ctx,V,W,H,id*31+7,()=>{D.tag(ctx,H,'Size '+fmtGene(GI.size,V.size));},{turn:1});}});
    if(alive)requestAnimationFrame(()=>{const cv=$('cvDist');if(!cv)return;const {ctx,W,H}=fit(cv);ctx.drawImage(mapShot(Math.round(W*2),Math.round(H*2),0.1)||flatTex(),0,0,W,H);ctx.fillStyle='rgba(2,5,10,.45)';ctx.fillRect(0,0,W,H);for(const [R,al] of [[5.5,0.28],[2.4,1]]){ctx.fillStyle=D.hsl(sp.hue,90,68);ctx.globalAlpha=al;for(const a of mem){ctx.beginPath();ctx.arc(((a.c%S.W)+0.2+a.jx*0.6)/S.W*W,(Math.floor(a.c/S.W)+0.2+a.jy*0.6)/S.H*H,R,0,7);ctx.fill();}}ctx.globalAlpha=1;});
    requestAnimationFrame(()=>{const cv=$('cvSpH');if(!cv)return;const d=[];for(let i=0;i<sp.h.length;i+=2)d.push([sp.h[i],sp.h[i+1]]);if(!alive&&d.length)d.push([sp.diedY,0]);if(d.length<2){d.unshift([sp.bornY,0]);if(d.length<2)d.push([S.years,sp.n]);}line(cv,[{d,c:D.hsl(sp.hue,80,62)}],{fmt:v=>Math.round(v)});});
    const hb=B.querySelector('#bHi');if(hb)hb.onclick=()=>{hiSp=id;closeSheet();buildSimUI();};
    B.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>showSpecies(+b.dataset.sp));
   }else if(spTab==='traits'){
    let rows='';for(const c of Object.keys(E.CATS)){rows+=`<tr class="cat"><td colspan="3">${E.CATS[c]}</td></tr>`;for(const ge of G.filter(q=>q.c===c)){const v=ge.share?shareOf(g,ge.i):g[ge.i],f=ge.share?shareOf(firstG,ge.i):firstG[ge.i];
     const bar=ge.type==='cont'?`<div class="bar"><b style="width:${Math.max(2,v*100)}%;background:${CATCx[c]};opacity:.75"></b><i style="left:calc(${f*100}% - 1px)" title="First life"></i></div>`:`<span class="mut" style="font-size:12px">Initial: ${esc(fmtGene(ge.i,E.toReal(ge.i,firstG[ge.i]),firstG))}</span>`;
     rows+=`<tr><td class="n">${esc(ge.n)}</td><td class="d">${bar}</td><td class="v">${esc(fmtGene(ge.i,E.toReal(ge.i,g[ge.i]),g))}</td></tr>`;}}
    B.innerHTML=`<p class="note">Bar = this species' average, white tick = the first life. Button-type traits show the value held by most populations.</p><table class="tt">${rows}</table>`;
   }else if(spTab==='dna'){
    B.innerHTML=`<p class="note">The average genome of this species' populations. Copy the code and paste it on the setup screen to start a new planet with this organism.</p><div class="dnabox"><div class="dna">${dnaHTML(g)}</div></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="bCp">Copy DNA</button><button class="btn sm" id="bUse">Start a new planet with this genome</button></div>`;
    B.querySelector('#bCp').onclick=e=>copyText(E.toDNA(g),e.target);
    B.querySelector('#bUse').onclick=()=>{cfg.genome=new Float32Array(g);for(let i=0;i<NG;i++)cfg.genome[i]=Math.round(cfg.genome[i]*255)/255;E.normShare(cfg.genome);save();closeSheet();running=false;updPlay();$('sim').hidden=true;$('setup').hidden=false;goStep(2);};
   }else{
    if(!alive){B.innerHTML='<p class="note">Extinct species cannot be edited.</p>';return;}
    const sels=S.sel.filter(se=>se.on&&se.root===id);
    B.innerHTML=`<div class="grp" style="margin-bottom:12px"><h3>Artificial selection</h3><p>Gives extra energy to populations whose chosen trait is above (or below) the lineage average. Like selective breeding, it evolves in that direction over generations. It carries over to descendant species.</p>
     <div class="rl" style="margin-top:6px"><label for="selG">Trait</label></div><select id="selG">${G.filter(x=>x.type==='cont'&&!x.share).map(x=>`<option value="${x.i}">${esc(E.CATS[x.c])} · ${esc(x.n)}</option>`).join('')}</select>
     <div class="seg" id="selDir" style="margin-top:8px"><button type="button" data-d="1" class="on">Favor higher ↑</button><button type="button" data-d="-1">Favor lower ↓</button></div>
     <div class="rl" style="margin-top:8px"><label for="selS">Selection strength</label><output id="selSo">0.6</output></div><input type="range" id="selS" min="0.1" max="1" step="0.05" value="0.6">
     <button class="btn pri" id="selGo" style="margin-top:6px">Start artificial selection${costTag(E.COST.select)}</button>
     ${sels.length?`<div style="margin-top:10px">${sels.map(se=>`<div class="selrow"><span>${esc(G[se.gi].n)} ${se.dir>0?'↑':'↓'} · strength ${fx(se.str,2)}</span><button class="btn sm" data-stop="${se.id}">Stop</button></div>`).join('')}</div>`:''}</div>
     <div class="grp" style="margin-bottom:10px"><h3>Direct gene editing</h3><p>${CH(S.cfg.ch)?'<b>During a challenge each edit only moves a little (continuous traits ±10%, button traits one step).</b> ':''}Change the values below and apply. "Apply to all" changes every population of this species; "Split half as a new species" changes only half and splits them off as a new species for a comparison experiment.</p>
     <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn pri sm" id="edAll">Apply to the whole species${costTag(E.COST.editAll)}</button><button class="btn sm" id="edSplit">Split half as a new species${costTag(E.COST.editSplit)}</button><button class="btn sm" id="edReset">Undo edits</button></div><p class="note" id="edMsg"></p></div>
     <div id="edBox">${geneEditorHTML(editG,'ed_',false)}</div>`;
    let dir=1;B.querySelectorAll('#selDir button').forEach(b=>b.onclick=()=>{dir=+b.dataset.d;B.querySelectorAll('#selDir button').forEach(x=>x.classList.toggle('on',x===b));});
    $('selS').oninput=()=>$('selSo').textContent=(+$('selS').value).toFixed(2);
    $('selGo').onclick=()=>{if(!E.spend(S,E.COST.select)){noPower();return;}renderHUD();E.addSelection(S,id,+$('selG').value,dir,+$('selS').value);body();updSelList();};
    B.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{E.stopSelection(S,+b.dataset.stop);body();updSelList();});
    bindGeneEditor($('edBox'),editG,'ed_',()=>{$('edMsg').textContent='Editing — changes take effect when you apply. Genetic distance '+fx(E.gdist(editG,g),3);});
    const apply=mode=>{if(!E.spend(S,mode==='split'?E.COST.editSplit:E.COST.editAll)){noPower();return;}renderHUD();const t=E.editSpecies(S,id,chEditClamp(sp.ref,editG),mode);if(!t)return;sp.ver=(sp.ver||0)+1;sp._V=null;t._V=null;t.ver=(t.ver||0)+1;editFor=-1;lastTexT=-1;afterSteps();renderPanel(true);showSpecies(mode==='split'?t.id:id,false);toast({kind:'ms',text:mode==='split'?'Split off as a new species':'Genome rewritten',y:S.years});};
    $('edAll').onclick=()=>apply('all');$('edSplit').onclick=()=>apply('split');$('edReset').onclick=()=>{editFor=-1;showSpecies(id,true);};
   }
  }
 });
}
function showCell(c){
 const C=S.cell;const here=S.agents.filter(a=>a.c===c);const cnt={};for(const a of here)cnt[a.sp]=(cnt[a.sp]||0)+1;
 const sps=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]).slice(0,8).map(i=>S.species[i]);
 const oc=C.ocean[c];const lat=C.lat[c],lon=C.lon[c];
 openSheet(`<h2 class="np">${esc(E.placeName(S,c))}</h2><div class="ds">Latitude ${fx(Math.abs(lat),0)}°${lat>=0?'N':'S'} · longitude ${fx(Math.abs(lon),0)}°${lon>=0?'E':'W'}</div>
 <dl class="kv" style="margin-top:12px"><dt>${oc?'Sea surface temperature':'Surface temperature'}</dt><dd>${fx(C.T[c]-273.15,1)}°C (yearly range ±${fx(C.rng[c]/2,0)})</dd>${oc?`<dt>Deep water temperature</dt><dd>${fx(C.Tdeep[c]-273.15,1)}°C${C.chem[c]>0.3?' · layers up to 350°C around the vents':''}</dd><dt>Depth</dt><dd>${fx(-C.elev[c],1)} km${C.ice[c]?' · ice-covered':''}</dd>`:`<dt>Elevation</dt><dd>${fx(C.elev[c],1)} km</dd><dt>Soil pH</dt><dd>${fx(C.soil[c],1)}</dd><dt>Soil development</dt><dd>${Math.round(C.hum[c]*100)}% ${C.hum[c]>0.4?'(mature soil)':C.hum[c]>0.1?'(thin soil)':'(bare rock)'}</dd>`}<dt>Light (Earth's equator ≈ 1)</dt><dd>${fx(C.light[c],2)}</dd><dt>Chemical energy</dt><dd>${fx(C.chem[c],2)}</dd><dt>Organic matter (detritus)</dt><dd>${fx(C.D[c],2)}</dd><dt>Populations</dt><dd>${here.length}</dd></dl>
 <h5>Species living here</h5>${sps.length?sps.map(sp=>spRow(sp,0,`<b>${cnt[sp.id]}</b> here`)).join(''):'<p class="note">Nobody lives here.</p>'}`,sh=>bindSp(sh));
}
function checkChallenge(){const c=CH(S.cfg.ch);if(!c||S.chRes)return;let res=null;
 if(S.over)res='fail';else if(c.type==='reach'){if(c.goal(S))res='win';else if(S.years>=c.limit)res='fail';}else if(S.years>=c.limit)res=c.goal(S)?'win':'fail';
 if(!res)return;S.chRes={res,y:S.years};if(res==='win'){S.score+=150;E.logEv(S,'ach','Challenge complete — '+c.n+' (+150 pts)');}else E.logEv(S,'bad','Challenge failed — '+c.n);S.newEv.length=0;
 if(!S.over&&tourI<0&&!window.__GVIEW){running=false;updPlay();showChallengeResult();}}
function showChallengeResult(){const c=CH(S.cfg.ch),r=S.chRes;const win=r.res==='win';
 openSheet(`<div class="dectag">Challenge ${'★'.repeat(c.lv)}</div><h2 class="np${win?' wint':' failt'}">${win?'Challenge complete!':'Challenge failed'}</h2><p class="sdesc"><b>${esc(c.n)}</b> — ${esc(c.g)}<br>${win?E.fmtYears(r.y)+' — done.':'Time limit '+E.fmtYears(c.limit)+' passed without reaching the goal.'}</p>
 <div class="score"><div><small>Score</small><b>${S.score.toLocaleString()}</b></div><div><small>Title</small><b>${esc(E.rankOf(S.score))}</b></div><div><small>Achievements</small><b>${Object.keys(S.ach).length} / ${E.ACH.length}</b></div></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="cKeep">Keep observing</button><button class="btn" id="cAgain">Same challenge again</button><button class="btn pri" id="cOther">Choose another challenge</button></div>`,
 sh=>{sh.querySelector('#cKeep').onclick=()=>{closeSheet();running=true;updPlay();};sh.querySelector('#cAgain').onclick=()=>{closeSheet();$('bRestart').click();};sh.querySelector('#cOther').onclick=()=>{closeSheet();$('bSetup').click();window.scrollTo({top:0});};});}
let decShown=false,decWasRunning=false;
function showDecision(){const p=S.pending;decShown=true;$('toast').innerHTML='';decWasRunning=running;running=false;updPlay();
 openSheet(`<div class="dectag">Moment of decision · ${esc(E.fmtYears(p.y))}</div><h2 class="np">${esc(p.t)}</h2><p class="sdesc">${esc(p.text)}</p><div class="decs">${E.IEV[p.key].ch.map((c,i)=>`<button type="button" class="dec" data-i="${i}"${c.cost&&!E.canSpend(S,c.cost)?' disabled':''}><b>${esc(c.l)}${costTag(c.cost)}${c.p?`<span class="prob">Success ${Math.round(c.p*100)}%</span>`:''}</b><small>${esc(c.d)}</small></button>`).join('')}${S.cfg.power?`<p class="note">Current divine power ${Math.floor(S.power)}</p>`:''}</div><label class="decoff"><input type="checkbox" id="decOff"> Turn off choice events from now on <span class="mut">(can be turned back on in simulation settings)</span></label>`,
 sh=>sh.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;const lab=p.ch[i].l;if($('decOff').checked){S.cfg.inter=0;cfg.sim.inter=0;save();}const txt=E.resolve(S,i);if(txt===null){noPower();return;}sheetLock=false;decShown=false;lastTexT=-1;S.newEv.length=0;
  const out=S.lastOutcome||{ok:true};renderHUD();renderPanel(true);
  openSheet(`<div class="dectag">${out.ok?'Result':'Unexpected result'}</div><h2 class="np${out.ok?'':' failt'}">${esc(lab)}</h2><p class="sdesc">${esc(txt)}</p><button class="btn pri" id="decGo">Continue</button>`,s2=>{s2.querySelector('#decGo').onclick=()=>{sheetLock=false;closeSheet();running=decWasRunning&&!S.over;updPlay();};},true);}),true);}
function showEnding(){
 const o=S.over;const ms=Object.keys(S.ms).length;const peakSp=S.hist.reduce((m,h)=>Math.max(m,h.sp),0),peakN=S.hist.reduce((m,h)=>Math.max(m,h.n),0);
 const big=S.events.filter(e=>e.kind==='big'||e.kind==='ms');
 openSheet(`<h2 class="np">${o.kind==='engulf'?'The planet\'s end':'The end of life'}</h2><div class="ds" style="color:var(--bad)">${esc(o.text)}</div>
 <dl class="kv" style="margin-top:12px"><dt>Time life lasted</dt><dd>${E.fmtYears(S.years)}</dd><dt>Species that appeared</dt><dd>${S.species.length}</dd><dt>Most species alive at once</dt><dd>${peakSp}</dd><dt>Peak populations</dt><dd>${peakN}</dd>${S.civ||S.civHist?`<dt>Civilization</dt><dd>${S.civWin?'Reached an interstellar civilization':S.civ?esc(S.civ.name)+' · '+esc(E.CIV_ST[S.civ.stage].n)+(S.civs.length>1?` +${S.civs.length-1} more`:''):'All vanished'}</dd>`:''}<dt>Milestones reached</dt><dd>${ms}</dd><dt>Score · title</dt><dd>${S.score.toLocaleString()} · ${esc(E.rankOf(S.score))}</dd><dt>Achievements</dt><dd>${Object.keys(S.ach).length} / ${E.ACH.length}</dd>${S.chRes?`<dt>Challenge</dt><dd>${esc(CH(S.cfg.ch).n)} ${S.chRes.res==='win'?'success':'failed'}</dd>`:''}</dl>
 ${big.length?`<h5>Key milestones</h5><ul class="ev">${big.map(e=>`<li class="${e.kind}"><span class="tm">${esc(E.fmtYears(e.y))}</span><span>${esc(e.text)}</span></li>`).join('')}</ul>`:''}
 <div class="endbtns"><button class="btn" id="eTL">Record timelapse</button><button class="btn pri" id="eSet">Create new life in a different environment</button></div>`,
 sh=>{sh.querySelector('#eTL').onclick=()=>{closeSheet();if(window.TL)TL.open(showEnding);};sh.querySelector('#eSet').onclick=()=>{closeSheet();$('bSetup').click();};});
}
function toast(e){const box=$('toast');const el=document.createElement('div');el.className='tst'+(e.kind==='bad'?' bad':e.kind==='star'?' star':e.kind==='good'?' good':e.kind==='choice'?' choice':e.kind==='ach'?' ach':e.kind==='civ'?' civ':e.kind==='tip'?' tip':'');el.innerHTML=`<small>${esc(E.fmtYears(e.y))}</small>${esc(e.text)}`;box.appendChild(el);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.remove(),e.kind==='big'?3800:2500);}

/* ================= 이해 돕기: 용어 사전 · 지구 비교 · 해설 · 로드맵 · 중요한 순간 ================= */
const GLOSS={
 'Photosynthesis':'Making food (sugar) from water and CO₂ using light energy. The water-splitting kind releases oxygen as a by-product.',
 'Chemosynthesis':'Making food using the energy of chemicals such as hydrogen sulfide, hydrogen and iron instead of light. The basis of vent ecosystems where sunlight never reaches.',
 'Mixotroph':'A way of life that both makes its own food and eats other organisms or organic matter.',
 'Eukaryotes':'A large, complex cell with organelles such as a nucleus and mitochondria. It arose from symbiosis, when a cell took in bacteria that once lived separately.',
 'Prokaryote':'A small, simple cell without a nucleus (bacteria and archaea). For more than half of Earth\'s history, life was prokaryotes only.',
 'Mitochondria':'The cell\'s power plant that burns food with oxygen for a big energy yield. Aerobic respiration yields about 15 times more energy than anaerobic metabolism.',
 'Multicellular':'Many cells dividing roles to form one body. It opens the way to larger, more complex bodies.',
 'Sexual reproduction':'Reproduction mixing the genes of two parents. Slower, but the variety of combinations resists pathogens and environmental change.',
 'Asexual reproduction':'Reproducing alone by self-copying. Fast, but the offspring are all alike and can collapse all at once.',
 'Mutation':'Random changes when genes are copied. Most are harmful or neutral; rarely a beneficial one spreads by natural selection.',
 'Natural selection':'The process by which individuals better suited to the environment survive and leave more offspring, so their traits spread over generations.',
 'Speciation':'One species becoming genetically different enough to split into two. In this simulation, a new species forms when genetic distance crosses a threshold.',
 'Populations':'One dot on the map in this simulation: a group of organisms with the same genes.',
 'Biomass':'The total amount (mass) of living organisms. It shows the ecosystem\'s energy flow better than head counts.',
 'Trophic level':'Height in the food chain. Producers are 1, those eating producers 2, those eating them 3. Only about 10% of the energy passes up each level.',
 'Food web':'The whole set of who-eats-whom links. Tangled like a web rather than a chain.',
 'Decomposer':'Organisms (bacteria, fungi, etc.) that break down the dead and return nutrients to soil and water.',
 'Keystone species':'A species that, though few in number, is linked to many others through feeding, so its loss shakes the whole ecosystem.',
 'Predators':'An organism that hunts and eats others. Predation drives an arms race of armor, speed and senses that leads to complex bodies.',
 'Greenhouse effect':'Atmospheric CO₂, methane and water vapor trap the heat (infrared) leaving the surface and warm the planet. Without it Earth would be about −18°C.',
 'Albedo':'The fraction of light reflected. High for ice and clouds (bright), low for oceans and forests (dark). More ice reflects more and gets colder.',
 'Weathering':'Rock dissolving through reaction with rainwater and CO₂. It carries CO₂ to the sea and buries it, and speeds up with warmth, making it a natural thermostat that cools the planet.',
 'Ozone layer':'A layer of ozone (O₃) made from oxygen. It blocks UV and makes life on land possible. It forms only once oxygen builds up.',
 'UV':'Short-wavelength, high-energy starlight. It damages DNA, so without an ozone layer land and shallow water are dangerous.',
 'Great Oxidation Event':'The event when oxygen first built up substantially in the atmosphere through oxygenic photosynthesis. About 2.4 billion years ago on Earth.',
 'Tipping point':'A threshold beyond which change feeds on itself and the system tumbles into another state.',
 'Hysteresis':'When the state differs by the path taken, even under the same conditions. Once crossed, reversing the conditions doesn\'t easily bring it back.',
 'Feedback':'A loop in which a result feeds back on its cause. If it damps change it is negative feedback (balance); if it amplifies it, positive feedback (runaway).',
 'Habitable zone':'The range of distances from a star where liquid water can exist on a planet\'s surface.',
 'Tidal locking':'A planet always facing its star with the same side (as the Moon always shows the same face to Earth). The day side has eternal day, the night side eternal night.',
 'Red dwarf':'A small, dim red star. It lives for hundreds of billions of years but emits strong flares when young.',
 'Endotherm':'Keeping body temperature constant regardless of the outside. Costs a lot of energy but allows activity in the cold and at night.',
 'Mass extinction':'An event in which a large share of life disappears in a short time. Earth has had five major mass extinctions.',
 'Hydrothermal vent':'A seafloor spring of hot, mineral-rich water. Chemosynthetic life lives there without sunlight. A leading candidate for where life began.',
 'Snowball planet':'A state where almost everything, including the oceans, is frozen. Ice reflects light and keeps it frozen until enough volcanic CO₂ builds up to melt it.',
 'Hydrogen sulfide':'A toxic gas smelling of rotten eggs. Produced by sulfate-reducing bacteria in oxygen-free seas.',
 'Shannon diversity':'An index expressing in one number how many species there are and how evenly they are spread.',
 'Correlation coefficient':'How much two values rise and fall together (−1 to 1). 1 means perfectly together, −1 exactly opposite. It does not imply cause and effect.',
 'Silicate':'Common rock-forming minerals of the crust. When weathered they capture CO₂ and bury it as limestone on the seafloor.',
 'vs Earth':'Compared with Earth\'s current values (temperature 15°C, oxygen 0.21 bar, CO₂ 0.42 mbar, pressure 1 bar).'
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
function glPop(el){const k=el.dataset.g,pop=$('gpop');pop.innerHTML=`<b>${esc(k)}</b><p>${esc(GLOSS[k])}</p><button type="button" class="lk" id="gpAll">Open the full glossary</button>`;pop.hidden=false;
 const r=el.getBoundingClientRect(),W=Math.min(300,window.innerWidth-16);pop.style.width=W+'px';let x=r.left+r.width/2-W/2;x=clamp(x,8,window.innerWidth-W-8);pop.style.left=x+'px';
 const below=r.bottom+8,ph=pop.offsetHeight;pop.style.top=(below+ph>window.innerHeight-8?Math.max(8,r.top-ph-8):below)+'px';$('gpAll').onclick=()=>{pop.hidden=true;showGloss(k);};}
document.addEventListener('click',e=>{const g=e.target.closest&&e.target.closest('.gl');const pop=$('gpop');if(g){e.stopPropagation();e.preventDefault();glPop(g);return;}if(pop&&!pop.hidden&&!pop.contains(e.target))pop.hidden=true;},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('gl'))glPop(e.target);if(e.key==='Escape'){const p=$('gpop');if(p)p.hidden=true;}});
function showGloss(focus){openSheet(`<h2 class="np">Glossary</h2><p class="sdesc">Underlined words can be tapped anywhere to see their meaning.</p><input type="search" id="gq" placeholder="Find a word" aria-label="Find a word" style="width:100%;margin:8px 0"><dl class="gloss nogl" id="gl">${Object.keys(GLOSS).sort((a,b)=>a.localeCompare(b,'ko')).map(k=>`<div data-k="${esc(k)}"${k===focus?' class="hl"':''}><dt>${esc(k)}</dt><dd>${esc(GLOSS[k])}</dd></div>`).join('')}</dl>`,
 sh=>{const q=sh.querySelector('#gq');q.oninput=()=>{const v=q.value.trim();sh.querySelectorAll('#gl>div').forEach(d=>d.hidden=v&&!(d.dataset.k.includes(v)||d.textContent.includes(v)));};if(focus){const el=sh.querySelector('.hl');if(el)setTimeout(()=>el.scrollIntoView({block:'center'}),30);}});}
/* 지구와 비교, 변화 추세 */
const EARTH={T:15,O2:0.21,CO2:0.00042,P:1.013};
function earthCmp(k){if(!S)return '';if(EN){if(k==='T'){const d=S.clim.Ts-273.15-EARTH.T;return Math.abs(d)<1?'≈ Earth':(d>0?'+':'−')+fx(Math.abs(d),0)+'° vs Earth';}if(k==='O2'){const r=S.atm.O2/EARTH.O2;return r<0.001?'<0.1% of Earth':fx(r*100,r<0.1?1:0)+'% of Earth';}if(k==='CO2'){const r=S.atm.CO2/EARTH.CO2;return r<0.5?fx(r*100,0)+'% of Earth':(r<10?fx(r,1):fx(r,0))+'× Earth';}if(k==='P'){const r=S.P/EARTH.P;return fx(r,r<10?2:0)+'× Earth';}return '';}if(k==='T'){const d=S.clim.Ts-273.15-EARTH.T;return Math.abs(d)<1?'similar to Earth':'Earth '+(d>0?'+':'−')+fx(Math.abs(d),0)+'°';}
 if(k==='O2'){const r=S.atm.O2/EARTH.O2;return r<0.001?'under 0.1% of Earth':r<0.1?''+fx(r*100,1)+'%':''+fx(r*100,0)+'%';}
 if(k==='CO2'){const r=S.atm.CO2/EARTH.CO2;return r<0.5?''+fx(r*100,0)+'%':''+(r<10?fx(r,1):fx(r,0))+'×';}
 if(k==='P'){const r=S.P/EARTH.P;return ''+fx(r,r<10?2:0)+'×';}return '';}
function histAgo(dy){const h=S.hist;if(!h.length)return null;const y=S.years-dy;let lo=0;for(let i=h.length-1;i>=0;i--)if(h[i].y<=y){lo=i;break;}return h[lo];}
function trend(k){const h=S.hist;if(h.length<3)return '';const a=histAgo(1e8),b=h[h.length-1];if(!a||a===b)return '';const f={T:r=>r.T,O2:r=>Math.log10(Math.max(1e-7,r.O2)),CO2:r=>Math.log10(Math.max(1e-7,r.CO2)),P:r=>r.P,n:r=>r.n,sp:r=>r.sp}[k];if(!f)return '';
 const d=f(b)-f(a),th={T:1.5,O2:0.08,CO2:0.08,P:0.05*Math.max(0.2,b.P),n:0.12*Math.max(20,a.n),sp:0.12*Math.max(8,a.sp)}[k];return d>th?'<i class="tu">▲</i>':d<-th?'<i class="td">▼</i>':'';}
function drivers(k,dy){const a=histAgo(dy),b=S.hist[S.hist.length-1];const out=[];if(!a||!b||a===b)return out;const F=S.fx;
 const ratio=(x,y)=>Math.max(1e-9,y)/Math.max(1e-9,x);
 if(k==='T'){const rc=ratio(a.CO2,b.CO2),rm=ratio(a.CH4,b.CH4),rl=b.L/a.L;
  if(rc>1.3)out.push(['up',`CO₂ increased ${fx(rc,1)}-fold, strengthening the greenhouse effect`]);if(rc<0.77)out.push(['down',`CO₂ fell ${fx(1/rc,1)}-fold decrease weakened the greenhouse effect`]);
  if(rm>1.5&&b.CH4>1e-5)out.push(['up',`Methane increased ${fx(rm,1)}-fold (methane is a far stronger greenhouse gas than CO₂)`]);if(rm<0.5&&a.CH4>1e-5)out.push(['down','Methane dropped sharply (oxygen breaks it down)']);
  if(rl>1.01)out.push(['up',`The star became ${fx((rl-1)*100,1)}% brighter (stars brighten as they age)`]);if(rl<0.99)out.push(['down',`The star became ${fx((1-rl)*100,1)}% dimmer`]);
  if(F.dust>0.05)out.push(['down','Impact dust is blocking sunlight']);if(F.cold>0.05)out.push(['down','Glacial cooling is under way']);if(F.heat>0.05)out.push(['up','The effects of a warming event linger']);if(S.clim.ice>0.4)out.push(['down',`Ice covers ${Math.round(S.clim.ice*100)}% of the surface and reflects sunlight (albedo)`]);}
 if(k==='O2'){if(b.fP-a.fP>0.08)out.push(['up',`Photosynthesizers increased (share of biomass ${Math.round(a.fP*100)}% → ${Math.round(b.fP*100)}%)`]);if(a.fP-b.fP>0.08)out.push(['down','Photosynthesizers decreased']);
  if(S.tip.goe.done&&S.tip.goe.y>S.years-dy)out.push(['up','Since the Great Oxidation Event, oxygen has begun to overwhelm the volcanic gases that consumed it']);if(S.tip.eux.on)out.push(['down','Ocean euxinia — hydrogen sulfide is stealing oxygen']);if(b.land-a.land>0.05)out.push(['up','Land plants increased (buried organic matter leaves oxygen behind)']);
  if(!out.length&&b.fP<0.05)out.push(['flat','Almost no oxygen-producing photosynthesizers']);}
 if(k==='CO2'){if(b.hum-a.hum>0.1)out.push(['down','Soil development sped up rock weathering (burying CO₂ in the sea)']);if(b.T-a.T>3)out.push(['down','Rising temperature sped up weathering (the natural thermostat)']);if(a.T-b.T>3)out.push(['up','Falling temperature slowed weathering — volcanic CO₂ is accumulating']);if(b.fP+b.fC-(a.fP+a.fC)>0.1)out.push(['down','More food-making organisms absorb more CO₂']);}
 if(k==='n'||k==='sp'){for(const e of S.events)if(e.y>S.years-dy&&(e.kind==='bad'||e.key==='mass'||e.kind==='tip'))out.push(['down',e.text.split(' — ')[0]]);
  if(b.sp>a.sp*1.2)out.push(['up','New species are branching off (filling empty niches)']);if(b.n>=S.cfg.cap*0.95)out.push(['flat','Populations hit the carrying capacity and are being replaced through competition']);}
 return out.slice(0,5);}
const KPIINFO={
 T:['Surface temperature','The yearly mean temperature over the whole surface. It is set by the amount of starlight, reflectivity (albedo) and greenhouse gases.','To change temperature, use events in the Intervene tab (methane release, ice age, etc.), or in the long run let life change CO₂ and methane.'],
 O2:['Oxygen','The amount (partial pressure) of oxygen in the atmosphere. Produced by oxygenic photosynthesis and consumed by volcanic gases, rock oxidation and respiration. Large bodies and fast metabolism need plenty of oxygen.','To raise oxygen, oxygenic photosynthesizers must thrive. There is also "Oxygen surge" in the Intervene tab.'],
 CO2:['Carbon dioxide','The classic greenhouse gas. Released by volcanoes and removed by rock weathering and photosynthesis. More means warmer, less means colder.','In the long run temperature and weathering regulate CO₂ (warmth speeds weathering, which lowers CO₂).'],
 P:['Pressure','Total pressure of the atmosphere. A thick atmosphere traps heat well and burns up small meteoroids.','Pressure is set in planet settings and changes only slowly during the simulation.'],
 n:['Population count','Number of dots on the map. Each dot is a group of organisms with the same genes. Once the set maximum is reached, less fit groups are pushed out.','Why populations decline can be seen in the diagnosis in the Ecosystem tab and in the survival pressures in species info.'],
 sp:['Living species','Groups that are genetically different enough are counted as separate species. More diverse and stable environments host more species.','See all species in the Species tab and how they branched in the Phylogeny tab.'],
 power:['Divine power','The resource spent on interventions (events, gene editing, choices). Refills by 10 every 100 Myr and grows with achievements.','The limit can be turned off in simulation settings.'],
 score:['Score','Points earned from evolutionary stages, achievements and challenges. See titles and achievements in the Goals tab.',''],
 civ:['Civilization','The development stage of the civilization founded by an intelligent, social species.','See details in the Civilization tab.']};
function kpiInfo(k){const I=KPIINFO[k];if(!I)return;const ser={T:[r=>r.T-273.15,v=>fx(v,0)+'°',0],O2:[r=>Math.max(1e-7,r.O2),fmtP,1],CO2:[r=>Math.max(1e-7,r.CO2),fmtP,1],P:[r=>r.P,v=>fx(v,2),0],n:[r=>r.n,v=>Math.round(v),0],sp:[r=>r.sp,v=>Math.round(v),0]}[k];
 const ec=earthCmp(k);const d1=drivers(k,1e8),d10=drivers(k,1e9);const dd=d1.length?d1:d10;
 openSheet(`<div class="dectag">Indicator</div><h2 class="np">${I[0]}</h2><p class="sdesc">${I[1]}</p>${ec?`<p><b>Now</b> ${esc($('kpis').querySelector(`[data-kpi="${k}"] b`)?.textContent||'')} · ${ec}</p>`:''}
 ${ser?`<div class="chart" style="height:130px"><canvas id="kpiCh"></canvas></div>`:''}
 ${ser?`<h4>Why it changed (${d1.length?'last 100 Myr':'last 1 Gyr'})</h4>${dd.length?`<ul class="drv">${dd.map(([t,x])=>`<li class="${t}">${esc(x)}</li>`).join('')}</ul>`:'<p class="note">No notable change.</p>'}`:''}
 ${I[2]?`<p class="note">${I[2]}</p>`:''}`,sh=>{if(ser&&S.hist.length>1){const cv=sh.querySelector('#kpiCh');requestAnimationFrame(()=>line(cv,[{d:S.hist.map(r=>[r.y,ser[0](r)]),c:'#4fe3b0'}],{log:ser[2],fmt:ser[1]}));}glossify(sh);});}
/* 진화 로드맵 */
function roadmap(){const A=S.agents,n=Math.max(1,A.length),th=Math.max(3,n*0.01),X=E.INNOV;const mx={oxy:0,multi:0,pred:0,land:0,big:0,endo:0,smart:0,civ:0};let euk=0,sex=0,alga=0,lp=0,la=0;
 for(const a of A){const p=a.ph,V=p.V,on=!S.cell.ocean[a.c]&&V.habitat>E.LAND&&p.multi>0.5;if(p.euk)euk++;if(p.sex)sex++;if(p.euk&&p.wP>0.4)alga++;if(on&&p.wP>0.5)lp++;else if(on&&p.wP<0.3)la++;mx.oxy=Math.max(mx.oxy,p.wP*V.oxygenic/0.4);
  const sz=clamp((Math.log10(Math.max(1e-7,V.size))+6)/6,0,1);mx.multi=Math.max(mx.multi,p.euk?Math.min(1,p.multi/0.5)*(V.size>1e-4?1:0.9):Math.min(0.3,p.multi));mx.pred=Math.max(mx.pred,p.pred/0.4);
  mx.land=Math.max(mx.land,V.habitat/E.LAND*(S.cell.ocean[a.c]?0.95:1));mx.big=Math.max(mx.big,sz);mx.endo=Math.max(mx.endo,p.thermo/0.6);
  const sm=Math.min(1,p.neural/0.85)*Math.min(1,(Math.log10(Math.max(1e-7,V.size))+6)/4);mx.smart=Math.max(mx.smart,sm);mx.civ=Math.max(mx.civ,Math.min(sm,V.social/E.CIV_REQ.social));}
 const cx=S.cx||[0,0],body=clamp(cx[0]/X.body,0,1),weed=clamp(cx[1]/X.weed,0,1),plant=clamp(cx[1]/X.plant,0,1),legs=clamp(cx[0]/X.land,0,1),warm=clamp(cx[0]/X.warm,0,1),pc=v=>Math.round(v*100)+'%';
 const O2=S.atm.O2,lowO2=O2<0.03,uv=S.rad.uv;const o2w=lowO2?` Oxygen is currently too low at ${fmtP(O2)} — large bodies do well above about 30 mbar.`:'';
 return [
  ['oxy','Oxygenic photosynthesis',(S.oxp||0)>=X.oxy?Math.max(0.95,mx.oxy):0.95*clamp((S.oxp||0)/X.oxy,0,1),`Splitting water takes two different photosystems and a manganese catalyst. Rare innovations must add up one after another in photosynthetic bacteria (now ${pc(clamp((S.oxp||0)/X.oxy,0,1))}), which takes about a billion years on average in a biosphere the size of Earth’s. Choosing "oxygenic" in the genome starts with all of them.`,'On Earth, cyanobacteria started this about 2.7–3.0 billion years ago.'],
  ['tip_goe','Great Oxidation Event',S.tip.goe.done?1:clamp((Math.log10(Math.max(1e-7,O2))+7)/(Math.log10(0.001)+7),0,1),`Happens when oxygen exceeds 1 mbar (now ${fmtP(O2)}). Volcanic gases consume oxygen, so strong volcanism delays it.`,'Oxygen builds up and an ozone layer forms — the foundation for all later complex life.'],
  ['euk','Eukaryotes',euk?Math.min(1,0.9+0.1*euk/th):0.9*clamp((S.eup||0)/X.euk,0,1),`Cells with a nucleus arise from rare symbioses between bacteria. ${X.euk} rare steps must happen one after another (${Math.min(X.euk,S.eup||0)} so far). You can also switch the cell structure to "eukaryote" in the Edit tab of species info.`+(O2<0.0015?' Above 1.5 mbar of oxygen this goes more than ten times faster.':''),'About 1.8–2.2 billion years ago on Earth.'],
  ['plastid','Algae (chloroplast)',alga?1:euk?0.5:0,'A eukaryotic cell that swallows others whole must take in a cyanobacterium near the shore and keep it alive instead of digesting it. This is a matter of chance.','Algae and land plants all descend from this symbiosis. About 1.6–2.1 billion years ago on Earth.'],
  ['sex','Sexual reproduction',Math.min(1,sex/n/0.01),'Organisms with "sexual" among their reproduction modes must spread. It appears almost together with cells that have a nucleus, and is favored when the environment changes often or pathogens abound.','Mixing gene combinations speeds up evolution. The common ancestor of all living eukaryotes already reproduced sexually.'],
  ['multi','Multicellular life',body>=1||weed>=1?Math.max(0.9,mx.multi):0.9*Math.max(body,weed),`Clumps of eukaryotic cells form easily, but giving each cell its own job takes a series of innovations for sticking together, signalling and switching genes on and off (seaweed ${pc(weed)}, animals ${pc(body)}).`+o2w,'On Earth, multicellular algae appeared about 1.0–1.6 billion years ago and animals about 0.6 billion years ago.'],
  ['pred','Predators',mx.pred,'Organisms with high ingestion share and aggression must arise. Predation only pays off with enough prey.','Predation triggers an arms race of armor, speed and senses (the Cambrian explosion).'],
  ['land','Moving onto land (microbes)',mx.land,'The habitat gene must lean toward land (0.42+) and it must withstand drying and UV.'+(uv>0.6?` UV is strong right now (not enough ozone) — more oxygen must build up.`:''),'On Earth, microbes already lived on land about 3.2 billion years ago.'],
  ['lplant','Land plants',lp?Math.min(1,0.9+0.1*lp/th):0.9*plant,`The step after seaweed. Genes for a waterproof cuticle, spores that do not dry out and vessels that carry water must be in place (now ${pc(plant)}).`,'About 470 million years ago on Earth. They sped up weathering and raised oxygen to modern levels.'],
  ['lanim','Animals on land',la?Math.min(1,0.9+0.1*la/5):0.65*legs+(lp?0.25:0),`The step after the body blueprint. Air-breathing organs, skin that does not dry out and legs that carry weight must be in place before animals leave the shore (now ${pc(legs)}). They settle only once there are land plants to eat.`,'On Earth, arthropods such as millipedes settled first, about 420 million years ago.'],
  ['big','1 m body length',mx.big,'The body-size gene must grow, supported by multicellularity and a skeleton.'+o2w,'Large bodies must deliver oxygen deep inside, so they depend heavily on oxygen levels.'],
  ['endo','Warm-blooded animals',warm<1?0.85*warm:Math.max(0.85,mx.endo),`Hair or feathers, a four-chambered heart and heat-saving passages in the nose must be in place (now ${pc(warm)}). The body must be over about 4 cm on land or about 1 m in water to hold its heat. It costs several times more energy, but the colder it gets, the bigger the edge in chasing and escaping.`,'Allows activity in the cold and at night. On Earth it appeared about 230 million years ago.'],
  ['smart','Intelligent life',mx.smart,'Needs 3+ populations with neural complexity of 0.85+. Neuron number follows body size, so the body must be about 36 cm or more. Brains use a lot of energy, so only warm-bodied animals that live in groups and learn from one another can feed one this large.','The brain is 2% of body weight but uses 20% of the energy.'],
  ['civ','Civilization',S.civ||S.civHist&&S.civHist.length?1:mx.civ,`Civilization arises when intelligent life reaches sociality of ${E.CIV_REQ.social} or more. Using fire requires living on land with at least 100 mbar of oxygen.`,'Cooperation and language let knowledge accumulate.']];}
// 이룬 때를 돌려줍니다(아직이면 null)
function msDone(k){if(S.ms[k])return S.ms[k];if(k==='tip_goe'&&S.tip.goe.done)return {y:S.tip.goe.y};if(k==='plastid'&&S.plast!=null)return {y:S.plast};if(k==='civ'&&(S.civ||S.civHist&&S.civHist.length))return {y:S.civ?S.civ.born:S.civHist[0].born};return null;}
function roadHTML(){const R=roadmap();let nextShown=false;return `<div class="road">${R.map(([k,n,pv,hint,why])=>{const d=msDone(k);const nx=!d&&!nextShown;if(nx)nextShown=true;
 return `<div class="rd${d?' done':''}${nx?' next':''}"><div class="gh"><span class="rdot">${d?'✓':''}</span><b>${n}</b><span class="mut">${d?(d.y>1e4?E.fmtYears(d.y):'from the start'):Math.round(clamp(pv,0,1)*100)+'%'}</span></div>${d?'':`<div class="bar"><b style="width:${Math.round(clamp(pv,0,1)*100)}%"></b></div>`}${nx||(!d&&pv>0.5)?`<small>${esc(hint)}</small>`:''}${nx?`<small class="mut">${esc(why)}</small>`:''}</div>`;}).join('')}</div><p class="note">The % shows how close the most advanced population is to the requirement. Evolution has no fixed order, so stages may happen out of order or never at all.</p>`;}
/* 해설: 지금 이 행성은 */
let narT=0,narOpen=true;try{narOpen=localStorage.getItem('evo-nar')!=='0';}catch(e){}
function narrate(){const T=S.clim.Ts-273.15,ice=S.clim.ice,O2=S.atm.O2,A=S.agents;const out=[];
 const tw=T<-10?'frozen':T<5?'cold':T<30?'temperate':T<50?'hot':'scorching';
 out.push(`Mean surface temperature ${fx(T,0)}°C — a ${tw} planet${ice>0.15?`, with ice covering ${Math.round(ice*100)}% of the surface`:''}. Oxygen: ${O2<1e-4?'almost none (like early Earth)':O2<0.01?'a little':O2<0.1?'less than half of Earth\'s':O2<0.3?'as abundant as on Earth':'more than on Earth'}.`);
 if(!A.length){out.push('All life has vanished.');return out;}
 const k={micro:0,plant:0,fungus:0,animal:0,colony:0};for(const id of S.alive)k[S.species[id].kind]++;const h=S.hist[S.hist.length-1];
 const kinds=[[k.micro,'Microbe'],[k.colony,'Colony'],[k.plant,'Plant-like'],[k.fungus,'Fungus-like'],[k.animal,'Animal-like']].filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).map(x=>`${x[1]} ${x[0]}`).join(' · ');
 out.push(`Life: ${S.alive.length} species (${kinds}), ${h&&h.land>0.05?`with ${Math.round(h.land*100)}% of populations on land`:h&&h.land>0?`nearly all in water, with ${h.land<0.01?'under 1':'only '+Math.round(h.land*100)}% of populations on land`:'still living only in water'}.`);
 // 가장 큰 생존 압박
 const parts={},m=Math.min(120,A.length);for(let i=0;i<m;i++){const a=A[Math.floor(i*A.length/m)];const p={};E.stressAt(a.ph,S,a.c,p);for(const q in p)parts[q]=(parts[q]||0)+p[q]/m;}
 const top=Object.entries(parts).filter(([q,v])=>v>0.08&&E.SNAMES[q]).sort((a,b)=>b[1]-a[1])[0];if(top)out.push(`What troubles life most right now is <b>${esc(E.SNAMES[top[0]])}</b>.`);
 const dT=drivers('T',1e8);const a0=histAgo(1e8);if(a0&&h&&Math.abs(h.T-a0.T)>2&&dT.length)out.push(`Over the last 100 Myr the temperature changed by ${fx(Math.abs(h.T-a0.T),0)}°C ${h.T>a0.T?'(rising)':'(falling)'} — ${esc(dT[0][1])}.`);
 const R=roadmap();for(const [kk,n,pv,hint] of R){if(!msDone(kk)){out.push(`<span class="nxt">Next stage · ${n} ${Math.round(clamp(pv,0,1)*100)}%</span> ${esc(hint.split('. ')[0])}.`);break;}}
 return out;}
let narY=-1;function renderNar(force){const el=$('hNar');if(!el||!S)return;const now=performance.now();if(!force&&(now-narT<1500||S.years===narY))return;narY=S.years;narT=now;
 el.classList.toggle('closed',!narOpen);const L=narrate();const nb0=el.querySelector('.narb'),nsc=nb0?nb0.scrollTop:0;
 el.innerHTML=`<button type="button" class="nart" id="narT" aria-expanded="${narOpen}">This planet now <span>${narOpen?'Collapse ▴':'Expand ▾'}</span></button>${narOpen?`<div class="narb">${L.map(x=>`<p>${x}</p>`).join('')}</div>`:''}`;
 $('narT').onclick=()=>{narOpen=!narOpen;try{localStorage.setItem('evo-nar',narOpen?'1':'0');}catch(e){}renderNar(true);};if(narOpen){const nb=el.querySelector('.narb');glossify(nb);nb.scrollTop=nsc;}}
/* 중요한 순간: 자동으로 멈추고 설명 */
let autoPause=true;try{autoPause=localStorage.getItem('evo-autopause')!=='0';}catch(e){}
const EXPL={
 oxy:['Oxygenic photosynthesis begins','Organisms that split water to make food and release oxygen have begun to spread.','Photosynthesis so far used hydrogen sulfide or iron, but water is everywhere, so this method can thrive on a far larger scale. The oxygen these organisms release will eventually change the atmosphere.','Turn on the "Oxygen" chart in the Records tab and watch oxygen build up.'],
 tip_goe:['Great Oxidation Event','Atmospheric oxygen has crossed the threshold. Oxygen now builds up on its own.','Once oxygen outpaced the volcanic gases consuming it, an ozone layer formed and oxygen lasts longer (positive feedback). Methane reacts with oxygen and disappears, weakening the greenhouse effect, so the planet may cool. On Earth this happened about 2.4 billion years ago and was followed by a long ice age (the Huronian).','Aerobic organisms gain the upper hand. Keep an eye on temperature in case of an ice age.'],
 euk:['Eukaryotes appear','Large, complex cells with a nucleus and mitochondria have appeared.','It began with symbiosis: one cell swallowed a bacterium but, instead of digesting it, lived together with it. Oxygen-respiring mitochondria greatly boost energy, opening the way to multicellular life.','Look for eukaryotic species in the Species tab. The next stage is multicellularity.'],
 multi:['Multicellular life appears','Organisms whose cells divide roles to form one body have appeared.','With division of labor among cells, bodies can grow and develop complex organs. But large bodies need lots of oxygen.','Check the oxygen level. Comparing body size and oxygen together in the Records tab reveals the relationship.'],
 pred:['The first predator','Organisms that hunt and eat others have appeared.','Once eating and being eaten begins, an arms race over armor, speed and senses starts. Earth\'s Cambrian explosion is closely tied to the rise of predators.','See who eats whom in the food web in the Ecosystem tab.'],
 land:['Moving onto land','Life has climbed out of the water.','Microbes too small to see come first. On Earth, too, microbes formed thin mats in river sediment about 3.2 billion years ago. Land has plenty of sunlight and no competitors, but it is dry and UV is strong. Plants and animals need far more preparation before they can follow.','Check the steps left until land plants in the roadmap in the Goals tab.'],
 plastid:['Birth of the chloroplast','A eukaryotic cell swallowed a cyanobacterium and kept it alive instead of digesting it.','All photosynthetic eukaryotes, algae and plants alike, come from symbioses like this. Algae are larger than cyanobacteria and sink fast in clumps, so they bury more organic matter in the deep sea, and that leaves more oxygen in the air.','Watch in the Records tab whether oxygen starts to rise again.'],
 lplant:['Land plants','Green plants have begun to cover the ground.','Plants with a waterproof cuticle and water-carrying vessels break rock with their roots and make soil. Weathering speeds up and CO₂ falls, and tough stems that resist decay are buried, raising oxygen to modern levels. On Earth this happened about 470 million years ago.','Watch "Soil–vegetation" in the Ecosystem tab together with oxygen and CO₂ in the Records tab.'],
 lanim:['Animals on land','Animals have left the water and settled on land.','Animals can come ashore only once there are plants to eat and soil to live in. Out of water a body must keep from drying out and hold up its own weight. On Earth arthropods such as millipedes settled first, about 420 million years ago, and four-legged vertebrates followed.','Try the "Terrestrial" and "Animal-like" filters in the Species tab.'],
 big:['Large organisms appear','Organisms longer than 1 m have appeared.','Large bodies resist predators and use energy sparingly (bigger bodies have slower metabolism per unit weight), but they breed slowly and are vulnerable to mass extinctions.',''],
 smart:['Intelligent life appears','Organisms with an advanced nervous system have appeared.','Brains consume a lot of energy, but they help find food and avoid danger. Combined with sociality, they can lead to civilization.','Check the conditions remaining until civilization in the roadmap in the Goals tab.'],
 civ:['Birth of civilization','An intelligent, social species has mastered fire and founded a civilization.','Time now flows in thousands of years. Civilizations change the climate and carry risks of war and collapse.','Check its stage and risks in the Civilization tab.'],
 civ_multi:['An age of many civilizations','Two or more civilizations now share this planet.','When a civilization spreads far, seas and distance pull language and customs apart until regions become independent. Civilizations that meet share technology when friendly and may form alliances, but long borders and aggression can lead to war.','See each civilization\u2019s diplomacy in the Civilization tab. On the map, red lines are wars, green lines alliances, blue dotted lines friendship, orange dots severed ties and thick purple lines subject states.'],
 civ_sub:['A subject state','One civilization now stands under another.','A protectorate rules itself under its overlord\u2019s protection. A puppet state pays tribute, and its overlord decides its diplomacy and wars. All of a subject\u2019s technology goes to its overlord, which catches up if the subject is ahead. The overlord may keep its own to itself. Over time a protectorate can become a puppet and a puppet can be annexed. If the overlord weakens or relations sour, the subject may leave or fight a war of independence.','In the Civilization tab, subject states are listed right below their overlord and can be folded away.'],
 civ_war:['War between civilizations','Two civilizations on bad terms have started fighting.','The side with less population, technology and allied strength loses more populations and border land. If the gap is large it is annexed or becomes a puppet state or protectorate, and civilizations with nuclear weapons can fall together.','"Peace accord" in the Intervene tab ends the wars of the chosen civilization.'],
 tip_hot:['Runaway greenhouse','The oceans are gone.','A positive feedback: warmth adds water vapour, and vapour traps more heat. Once incoming sunlight exceeds the most heat the planet can send to space, warming does not stop until the oceans boil. Ultraviolet light then splits the water and it escapes to space, so there is no way back. Venus is thought to have gone through this.','Next time, watch how much sunlight is left before the threshold in the Feedback tab, and cut greenhouse gas or add clouds in time.'],
 snow:['Tipping point: snowball planet','Most of the surface has frozen.','A positive feedback crossed its threshold: ice reflects sunlight and makes it even colder. It will not melt when sunlight returns to its old level. It melts only after volcanic CO₂ builds up for millions of years while weathering is halted. Earth went through such periods about 700 million years ago.','Events such as "Methane hydrate release" or "Warming" in the Intervene tab can help melt it.'],
 mass:['Mass extinction','More than half of the local animal populations vanished in a short time.','Mass extinctions are tragic, but they leave empty niches that let survivors diversify rapidly (like mammals after the dinosaurs).','Check the cause in the Events tab and watch resilience in the Ecosystem tab.'],
 tip_green:['Land greening','A system in which plants and soil sustain each other has taken hold.','A positive feedback: plants make soil and soil grows plants. Roots speed up rock weathering, lowering CO₂ and cooling the planet.','Try the "Soil · CO₂ · temperature" combination in the Records tab.'],
 tip_desert:['Desertification','As vegetation collapsed, the soil washed away.','Without soil, plants work at only half strength and struggle to return. Recovery needs conditions far better than the threshold (hysteresis).','Beneficial events such as a mild climate or nutrient release help recovery.'],
 tip_eux:['Ocean euxinia','The sea lost its oxygen and filled with hydrogen sulfide.','Hydrogen sulfide made by sulfate-reducing bacteria steals even more oxygen and sustains itself. Aerobic marine life suffers badly. A leading cause of the end-Permian mass extinction.','Raising oxygen and reducing warming speeds recovery.'],
 tip_col:['Ecosystem collapse','Functional groups broke down and the nutrient cycle was cut.','When decomposers and producers decline, nutrients stop cycling and producers decline further. Recovery may take tens of millions of years.','Interventions that revive producers and decomposers speed recovery.']};
function showExplain(e){const X=EXPL[e.key];if(!X)return;S.seenKey=S.seenKey||{};S.seenKey[e.key]=1;
 openSheet(`<div class="dectag">Key moment · ${esc(E.fmtYears(e.y))}</div><h2 class="np">${X[0]}</h2><p class="sdesc">${X[1]}</p><h4>Why it matters</h4><p>${X[2]}</p>${X[3]?`<h4>Things to try</h4><p>${X[3]}</p>`:''}
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center"><button class="btn pri" id="exGo">Keep watching</button><label class="chk"><input type="checkbox" id="exOff"> Don't pause at moments like this</label></div>`,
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
 if(reached||S.years>f.until||S.over||!S.agents.length){speedIdx=f.prev;$('speed').value=speedIdx;updSpd();HLP.ff=null;if(!reached&&S.agents.length)toast({kind:'ms',y:S.years,text:`${f.name} did not happen yet after fast-forwarding 3 Gyr — evolution has no fixed order`});HLP.sig='';}}
/* 설정 화면 조언 */
function hlpSetup(){const out=[];const st=cfg.star,pl=cfg.planet,sm=cfg.sim;const d=typeof diag!=='undefined'?diag:null;
 const life=d&&d.s&&d.s.starB?Math.max(0,d.s.starB.tau-st.age0)*1e9:10*Math.pow(st.mass,-2.5)*1e9;
 if(d&&d.s&&d.s.star.phase!=='main sequence'){const b=d.s.starB;out.push({id:'s_dead',lv:'bad',st:0,t:d.s.star.sn?'The star has already exploded as a supernova':'The star has already left the main sequence',x:`The star's age when life begins (${fmtGyr(st.age0)}) is longer than its lifetime (${fmtGyr(b.tau)}). Reduce the age.`,b:[['To star age',()=>hlpGo('star.age0')]]});}
 else if(life<4e9)out.push({id:'s_life',lv:'warn',st:0,t:'The star\'s lifetime is short',x:`A star of ${fx(st.mass,1)} M☉ will end its life in about ${E.fmtYears(life)}. On Earth, complex life took about 4 billion years to appear.`,b:[['To star mass',()=>hlpGo('star.mass')]]});
 if(st.flare>0.5)out.push({id:'s_flare',lv:'warn',st:0,t:'This star flares strongly',x:'Sudden bursts of UV and particles are frequent. Raise radiation resistance, or have it start in deep water where water blocks radiation. A magnetic field and a thick atmosphere also help.',b:[['To radiation resistance',()=>hlpGo('radres')],['To planet magnetic field',()=>hlpGo('planet.mag')]]});
 if(st.mass<0.5&&!pl.lock)out.push({id:'s_lock',lv:'info',st:0,t:'Planets close to dim stars tend to be tidally locked',x:'The habitable zone of a small star is very close, so in reality the planet ends up facing the star with one side. Turning on tidal locking in the planet step is more realistic.',b:[['To tidal locking',()=>hlpGo('planet.lock')]]});
 if(pl.ocean<=0)out.push({id:'p_ocean',lv:'bad',st:1,t:'There is no ocean',x:'Life begins in liquid water. Increase the ocean coverage even a little.',b:[['To ocean coverage',()=>hlpGo('planet.ocean')]]});
 if(d&&d.s){const Ts=d.s.clim.Ts-273.15;
  if(d.s.evap)out.push({id:'p_evap',lv:'bad',st:1,t:'The oceans are boiling',x:`The surface is so hot that water evaporates (runaway greenhouse). Move it farther from the star or reduce CO₂.`,b:[['To orbital radius',()=>hlpGo('planet.a')],['To CO₂',()=>hlpGo('planet.co2')]]});
  else if(Ts>70)out.push({id:'p_hot',lv:'warn',st:1,t:`Mean surface temperature ${fx(Ts,0)}°C — hot`,x:'Thermophilic microbes can live there, but eukaryotes struggle above about 60°C. A wider orbit or fewer greenhouse gases favors complex life.',b:[['To orbital radius',()=>hlpGo('planet.a')]]});
  else if(Ts<-15)out.push({id:'p_cold',lv:'warn',st:1,t:`Mean surface temperature ${fx(Ts,0)}°C — prone to freezing`,x:'Ice reflects sunlight and makes it colder (ice-albedo feedback). Move it closer to the star or increase CO₂ and methane.',b:[['To orbital radius',()=>hlpGo('planet.a')],['To CO₂',()=>hlpGo('planet.co2')]]});
  if(pl.pres<0.05)out.push({id:'p_pres',lv:'warn',st:1,t:'The atmosphere is very thin',x:'At low pressure water boils easily and meteoroids and radiation are not stopped.',b:[['To pressure',()=>hlpGo('planet.pres')]]});
  // 유전체
  const parts=Object.entries(d.parts).filter(([k,v])=>v>0.15&&STRESS_GENE[k]).sort((a,b)=>b[1]-a[1]);
  const ok=(d.via>0.6&&d.net>0.045&&d.viable>0.08)||!!(d.tlEscort&&d.tlEscort.ok&&d.via>0.6);
  if(parts.length&&!ok){const [k]=parts[0];const gk=STRESS_GENE[k];let x=`The biggest burden on the first organism is ${E.SNAMES[k]}.`;
   if(k==='temp')x+=` The temperature at the most habitable spot is ${fx(d.s.cell.T[d.best]-273.15,0)}°C, but the optimal temperature is ${fmtGene(GI.topt,d.ph.V.topt)}.`;
   out.push({id:'g_'+k,lv:'bad',st:2,t:`Burden: ${E.SNAMES[k]}`,x:x+` "${gName(gk)}" gene.`,b:[[`${gName(gk)}`,()=>hlpGo(gk)]]});}
  if(d.net<0&&!d.tlEscort){const V=d.ph.V,ph=d.ph;let x='It spends more energy than it gains.',bt=[['To photosynthesis share',()=>hlpGo('photo')]];
   if(ph.wP>0.4&&V.depth>0.6){x+=' It prefers deep water but relies heavily on photosynthesis — light does not penetrate deep.';bt=[['To preferred depth',()=>hlpGo('depth')],['To chemosynthesis share',()=>hlpGo('chemo')]];}
   else if(ph.wC>0.4&&V.depth<0.4){x+=' Chemosynthesis works well near deep seafloor vents.';bt=[['To preferred depth',()=>hlpGo('depth')]];}
   else if(ph.wP>0.4)x+=' Choosing a pigment wavelength matched to this starlight raises photosynthetic efficiency.',bt.push(['To pigment wavelength',()=>hlpGo('pigment')]);
   out.push({id:'g_energy',lv:'bad',st:2,t:'Energy deficit',x,b:bt});}
  if(ok)out.push({id:'g_ok',lv:'good',st:2,t:'The first organism can survive',x:sm.autoSeed?'The start is pre-run first, and a seed where the first life takes hold is used.':'Auto seed search is off, so depending on terrain and luck it may go extinct at the start.',b:[]});
  if(d.ph.V.size>0.01)out.push({id:'g_big',lv:'warn',st:2,t:'The body is large from the start',x:'Early planets have almost no oxygen, so large bodies struggle to breathe. Earth\'s first life was microbes a few µm across.',b:[['To body size',()=>hlpGo('size')]]});
  if(d.ph.V.neural>0.4)out.push({id:'g_neur',lv:'info',st:2,t:'The nervous system is complex from the start',x:'Brains are costly, a loss in the food-poor early days. Natural selection is likely to shrink it.',b:[['To neural complexity',()=>hlpGo('neural')]]});}
 if(!sm.autoSeed)out.push({id:'m_seed',lv:'warn',st:3,t:'Auto seed search is off',x:'When on, it pre-runs before starting and begins with a seed where the first life thrives.',b:[]});
 if(sm.tick>1.55e6)out.push({id:'m_tick',lv:'warn',st:3,t:'Steps are long',x:'Above 1.5 Myr per step evolution runs late, species counts come out too high, and short events such as recovery after a mass extinction are missed. The simulation is checked against Earth’s history at 1 Myr per step.',b:[]});
 if(sm.cap<900)out.push({id:'m_cap',lv:'info',st:3,t:'Maximum populations is low',x:'Fewer populations reduce species diversity and complex evolution. It is faster, though.',b:[]});
 const TIPS=['Choosing a star: stars heavier than the Sun are bright but die fast; lighter stars live long but are dim and flare strongly. The presets at the top let you try various stars quickly.','Shaping a planet: orbital radius affects temperature most, followed by greenhouse gases like CO₂. Change a value and the surface temperature in the summary updates instantly.','Designing the first life: the smaller and simpler the first organism, the easier it survives. The verdict box tells you its survival chances and what to fix. Leave complex traits to evolution.','Simulation settings: shorter steps are more precise but slower. The defaults are recommended at first.'];
 out.push({id:'tip_'+step,lv:'info',st:step,t:['Star phase','Planet step','Genome step','Simulation step'][step]+' tip',x:TIPS[step],b:[]});
 // 지금 보고 있는 단계의 조언을 먼저
 out.sort((a,b)=>(a.id.startsWith('tip_')?1:0)-(b.id.startsWith('tip_')?1:0)||(a.st===step?0:1)-(b.st===step?0:1)||LVO[a.lv]-LVO[b.lv]);return out;}
const LVO={bad:0,warn:1,tip:1,good:2,info:3};
/* 시뮬레이션 화면 조언 */
function hlpSim(){const o=hlpSim0();damHelp(o);return o;}
function hlpSim0(){const out=[];if(!S)return out;const T=S.tip,F=S.fx;
 if(S.over||!S.agents.length){out.push({id:'x_dead',lv:'bad',t:'All life has vanished',x:S.over&&S.over.text?S.over.text:'No populations remain.',b:[['Restart',()=>$('bRestart').click()],['Fix settings',()=>$('bSetup').click()]]});return out;}
 if(S.pending)out.push({id:'x_dec',lv:'info',t:'Waiting for a decision',x:'Time resumes once you make a choice.',b:[]});
 else if(!running&&$('sheetbg').hidden)out.push({id:'x_pause',lv:'info',t:'Paused',x:'Press play, or step through with +1.',b:[['Play',()=>{running=true;updPlay();}]]});
 if(HLP.ff)out.push({id:'x_ff',lv:'info',t:`${HLP.ff.name} — fast-forwarding`,x:'Running at top speed. It returns to the original speed once it happens.',b:[['Stop',()=>{HLP.ff.until=-1;ffDone();}]]});
 // 급감
 const h=S.hist,b0=h[h.length-1],a0=histAgo(5e7);
 if(a0&&b0&&a0!==b0&&b0.n<a0.n*0.6&&a0.n>40){const parts={},m=Math.min(80,S.agents.length);for(let i=0;i<m;i++){const a=S.agents[Math.floor(i*S.agents.length/m)];const p={};E.stressAt(a.ph,S,a.c,p);for(const q in p)parts[q]=(parts[q]||0)+p[q]/m;}
  const top=Object.entries(parts).filter(([q])=>E.SNAMES[q]).sort((x,y)=>y[1]-x[1])[0];
  out.push({id:'x_crash',lv:'bad',t:'Populations are falling fast',x:`Over the last 50 Myr they fell by ${Math.round((1-b0.n/a0.n)*100)}%.${top?` The biggest pressure is ${E.SNAMES[top[0]]}.`:''}`,b:[['Ecosystem tab',()=>hlpTab('eco')],['Intervene tab',()=>hlpTab('act')]]});}
 // 티핑포인트
 const rk=E.tipRisk(S),TN={cold:'Snowball planet',hot:'Runaway greenhouse',soil:'Desertification',eux:'Ocean euxinia',col:'Ecosystem collapse'};
 for(const k of ['hot','cold','eux','col','soil']){const r=rk[k];if(r.on)out.push({id:'t_on_'+k,lv:'tip',t:`${TN[k]} state`,x:{cold:'Ice reflects sunlight and keeps itself going. Volcanic CO₂ will melt it in time, but slowly. Methane release or warming events can help.',hot:'The oceans boiled away and the water escaped to space, so there is no way back.',eux:'Raising oxygen and reducing warming and nutrient inflow speeds recovery. It needs conditions far better than the threshold that was crossed.',col:'Reviving producers and decomposers reconnects the nutrient cycle. Resilience returns slowly over tens of millions of years.',soil:'Beneficial events such as a mild climate or nutrient release help plants return.'}[k],b:[['Feedback tab',()=>hlpTab('fb')],['Intervene tab',()=>hlpTab('act')]]});
  else if(r.v>0.6)out.push({id:'t_risk_'+k,lv:'warn',t:`${TN[k]} tipping point approaching (${Math.round(Math.min(1,r.v)*100)}%)`,x:({cold:'Ice is about to spread on its own. Adding greenhouse gas moves the threshold away. ',hot:'Water vapour is about to trap heat on its own. Cutting greenhouse gas or adding clouds moves the threshold away. '}[k]||'')+'Once crossed it runs on its own and is hard to reverse. See the current position in the diagram in the Feedback tab.',b:[['Feedback tab',()=>hlpTab('fb')]]});}
 if(S.clim.ice>0.8&&!rk.cold.on)out.push({id:'x_snow',lv:'warn',t:'The planet is almost frozen',x:'Ice reflects sunlight and keeps itself going. It melts once volcanic CO₂ builds up, but that takes millions of years. Methane release or warming events can help.',b:[['Intervene tab',()=>hlpTab('act')]]});
 else if(S.clim.Ts-273.15>60)out.push({id:'x_hot',lv:'warn',t:'The planet is very hot',x:`Mean surface temperature ${fx(S.clim.Ts-273.15,0)}°C. The star may be brightening with age. Ice-age or cooling events, or stronger temperature tolerance, can help.`,b:[['Intervene tab',()=>hlpTab('act')]]});
 for(const k of ['dust','cold','heat','anox','acid','uv']){if(F[k]>0.3){out.push({id:'f_'+k,lv:'info',t:`${E.FXN[k][0]} in progress`,x:`Strength ${Math.round(F[k]*100)}% · about ${E.fmtYears(E.fxLeft(k,F[k]))} until it fades. Also shown in the chips at the top of the screen.`,b:[]});break;}}
 // 다음 볼거리
 const R=roadmap();for(const [k,n,pv,hint] of R){if(msDone(k))continue;
  out.push({id:'n_'+k,lv:'info',t:`Next up: ${n} (${Math.min(90,Math.floor(clamp(pv,0,1)*10)*10)}%)`,x:hint,b:HLP.ff?[['Roadmap',()=>hlpTab('goals')]]:[['Fast-forward to it',()=>hlpFF(k,n)],['Roadmap',()=>hlpTab('goals')]]});break;}
 if(S.civ){const c=S.civ;out.push({id:'c_civ',lv:'info',t:`${c.name} · ${E.CIV_ST[c.stage].n}${S.civs.length>1?` +${S.civs.length-1} more`:''}`,x:'Civilizations change the climate and carry risks of war and collapse. Important choices are asked in a decision window.',b:[['Civilization tab',()=>hlpTab('civ')]]});}
 if(S.cfg.power&&S.power>=E.POWER_MAX-0.5)out.push({id:'x_pow',lv:'info',t:'Divine power is full',x:`${E.POWER_MAX} / ${E.POWER_MAX} — once full it stops accumulating. Try spending it on beneficial events or gene editing.`,b:[['Intervene tab',()=>hlpTab('act')]]});
 const c=CH(S.cfg.ch);if(c&&!S.chRes){const left=c.limit-S.years;if(left<c.limit*0.25)out.push({id:'x_ch',lv:'warn',t:`Challenge time left ${E.fmtYears(Math.max(0,left))}`,x:c.g,b:[['Goals tab',()=>hlpTab('goals')]]});}
 out.sort((a,b)=>LVO[a.lv]-LVO[b.lv]);return out;}
function hlpTick(){ffDone();const el=$('hlp');if(!el||HLP.drag)return;if(!HLP.open||tourI>=0){el.hidden=true;return;}el.hidden=false;
 const onSetup=!$('setup').hidden;const list=(onSetup?hlpSetup():hlpSim());
 const ids=new Set(list.map(a=>a.id));for(const d of [...HLP.dis])if(!ids.has(d))HLP.dis.delete(d);
 const show=list.filter(a=>!HLP.dis.has(a.id)).slice(0,3);
 const sig=(onSetup?'s':'m')+HLP.min+show.map(a=>a.id+a.t+a.x).join('|');if(sig===HLP.sig)return;HLP.sig=sig;
 el.classList.toggle('min',HLP.min);
 el.innerHTML=`<div class="hlph" id="hlpH" title="Drag to move · double-tap the title on the setup screen for genome tailoring · double-tap elsewhere to reset"><span class="hlpd"></span><b>Evolution helper</b><span class="mut">${onSetup?'Setup tips':'Observation tips'}${HLP.min&&show.length?` · ${show.length}`:''}</span><button type="button" class="hlpbt" id="hlpMin" aria-label="${HLP.min?'Expand':'Collapse'}">${HLP.min?'＋':'—'}</button><button type="button" class="hlpbt" id="hlpX" aria-label="Close helper">×</button></div>
 ${HLP.min?'':`<div class="hlpb">${show.length?show.map(a=>`<div class="hi ${a.lv}" data-id="${a.id}"><div class="hit"><b>${esc(a.t)}</b><button type="button" class="hx" data-x="${a.id}" aria-label="Hide this tip">×</button></div><p>${esc(a.x)}</p>${a.b&&a.b.length?`<div class="hib">${a.b.map((bb,i)=>`<button type="button" class="btn sm" data-b="${a.id}:${i}">${esc(bb[0])}</button>`).join('')}</div>`:''}</div>`).join(''):'<p class="mut" style="margin:4px 0">Nothing in particular to point out right now. I\'ll quietly let you know when things change.</p>'}</div>`}`;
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
 /* ── Part 0 · Start ── */
 {page:'setup',pre:()=>goStep(0),sel:null,t:'Welcome to the Evolution of Life Simulation',h:'In this simulation you choose a host star and planet, write the genome of the first organism, and observe how it evolves over billions of years.<br><br>This tutorial builds an <b>example planet</b> (Sun-like star + early-Earth-like planet + primordial ocean microbe) and walks through <b>① the four setup steps → ② the observation screen → ③ the side-panel tabs → ④ the endings</b>, one spot at a time. The yellow outline marks what is being explained, and you may tap inside it.<br><br>Your current settings are set aside and can be restored at the end.'},
 {page:'setup',pre:()=>goStep(0),sel:'#modes',t:'Free experiment and challenges',h:'<b>Free experiment</b> lets you set the star, planet and genome however you like. The <b>7 challenges</b> next to it have a goal and a time limit; the number of ★ is the difficulty. They range from First steps (multicellular life within 3 Gyr) to To the stars (an interstellar civilization within 5 Gyr).<br><br>During a challenge the star and planet are fixed, you start from a single prokaryotic cell, simulation settings are locked to standard values, and direct gene edits only move a little at a time. Time left and success or failure appear in the <b>Goals</b> tab of the observation screen.'},
 {page:'setup',pre:()=>goStep(0),sel:'#bHelp',t:'Helper and genome tailoring',h:'<b>Helper</b> opens a small advice card. During setup it tells you why the first life might not survive and gives buttons that jump to the setting to fix. Drag its header to move it and press — to fold it (it hides during the tutorial).<br><br>On the setup screen, <b>double-click the Helper button (or the card title)</b> to open <b>Genome tailoring</b>. Pick one of the 36 kinds of life this simulation can make, such as grass, trees, seaweed, fish, insects, wolves or primates, and the first life becomes that organism. Switch ① <b>Civilization-level intelligence</b> raises brain, sociality and size enough for a civilization, and switch ② <b>Also optimize the environment</b> changes the star, orbit, atmosphere and ocean to suit it. Organisms that eat others, like animals, arrive after primitive producers have spread.'},
 {page:'setup',pre:()=>goStep(0),sel:'#steps',t:'Setup has four steps',h:'Set them in the order <b>Star → Planet → Genome → Simulation</b>. Move between them with the tabs at the top or <b>Back/Next</b> at the bottom, and press <b>Create life</b> at any step to start right away. The bottom center shows a summary of the current settings, which are saved automatically in this browser.'},
 /* ── Step 1 · Star ── */
 {page:'setup',pre:()=>goStep(0),sel:'#grpStarPre',t:'Step 1 · Choose a star',h:'Pick a type of star with the 7 presets (Sun-like G2V, orange dwarf K, red dwarf M, ultracool dwarf, yellow-white F, white A, blue-white B).<br><br>The star\'s <b>mass</b> decides almost everything. Luminosity goes roughly as L ∝ M⁴, so twice the mass is about 16 times brighter, and the lifetime (≈ 10 Gyr × M/L) is that much shorter. Blue-white B stars die within tens of millions of years, leaving little time to evolve; red dwarfs live hundreds of billions of years but are dim, red and flare often.'},
 {page:'setup',pre:()=>goStep(0),sel:'#ctrls > .grp:nth-child(2)',t:'Four properties of the star',h:'<b>Mass</b>, <b>the star\'s age when life begins</b> (young stars are dimmer and brighten with age; the Sun started at about 70% of today), <b>metallicity [Fe/H]</b> (more heavy elements mean more chemical energy at hydrothermal vents) and <b>flare activity</b> (sudden bursts of UV and particles; set automatically when you change the mass).<br><br>Turn on <b>Unlock extreme environments</b> next to the title to type values beyond the normal range (e.g. star mass 0.075–150 M☉) into the slider or number box. Only the range widens; the physics stays the same, so stars above 8 M☉ explode as supernovae. The planet and genome steps have the same checkbox.'},
 {page:'setup',pre:()=>goStep(0),sel:'#prev',t:'Starlight spectrum and habitable zone',h:'The top shows the <b>number of photons by color</b> in the starlight. The green vertical line is the wavelength the first life\'s photosynthetic pigment absorbs; the better it matches where the starlight is strongest, the higher the photosynthetic efficiency. That is why infrared-shifted pigments pay off around red stars.<br><br>The band below is distance (AU); the green section is the <b>habitable zone</b> where water can be liquid, and the white dot is the planet.'},
 {page:'setup',pre:()=>goStep(0),sel:'#p_star_mass',t:'Interactions between factors',h:'The <b>↔ chips</b> under a slider are other factors that interact with that value. For example, a star\'s mass is tied to its lifetime, the favored pigment, the habitable zone distance, flares and tidal locking.<br><br>Tap a chip to jump straight to that factor. Planet and gene settings have them too.'},
 /* ── Step 2 · Planet ── */
 {page:'setup',pre:()=>goStep(1),sel:'#prev',t:'Step 2 · Shape the planet',h:'The rotating planet shows the current settings. You can see oceans, continents and ice, and check mean temperature, boiling point, ice cover and UV in the numbers below. It redraws as soon as you change a value.'},
 {page:'setup',pre:()=>goStep(1),sel:'#ctrls > .grp:first-child',t:'Planet presets',h:'Eight presets: early Earth-like, modern Earth-like, tidally locked ocean planet, super-Earth, desert planet, icy ocean moon, and Venus-like and Mars-like (harsh). A preset adjusts the distance to the chosen star so the planet receives the light that suits it.<br><br>Then change things one at a time in the four groups below (orbit and rotation · planet body · atmosphere · ocean).'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl0',t:'Orbit and rotation',h:'The <b>orbital radius</b> sets how much light arrives (inverse square of distance). <b>Center of the habitable zone</b> moves the planet to the right distance for the chosen star. A large <b>eccentricity</b> makes temperatures swing over the year, <b>axial tilt</b> sets the seasons, and the <b>rotation period</b> sets the day–night temperature difference.<br><br>Close to a light star a planet becomes <b>tidally locked</b>: one side in endless day, the other in endless night, and the boundary between them (the terminator) becomes a habitable belt.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl1',t:'Planet body',h:'<b>Mass</b> sets gravity. Strong gravity makes large land life need sturdy skeletons and helps hold on to the atmosphere. The <b>magnetic field</b> shields against the star\'s particle radiation and protects the atmosphere, and <b>volcanic and tectonic activity</b> releases CO₂ and powers vent chemistry.<br><br><b>Moon tidal strength</b> makes wide tidal flats (intertidal zones) that ease the move from water onto land, and steadies the spin axis. With a weak moon the axis wobbles and seasons swing harder.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl2',t:'Atmosphere: total pressure × fractions',h:'<b>Surface pressure</b> is the total amount of gas, and CO₂, methane and oxygen are <b>fractions</b> sharing that total. Nitrogen fills the rest automatically, so the sum is always 100%. Each gas shows its fraction and <b>partial pressure</b> (= fraction × total pressure), e.g. "21% · 0.21 bar". Life feels the partial pressure, so doubling only the pressure keeps the oxygen fraction the same but doubles the amount of oxygen.<br><br>CO₂ and methane warm the planet through the greenhouse effect. After the start, volcanoes release CO₂ and rock weathering absorbs it, so the climate regulates itself; once oxygen builds up, methane is destroyed and the planet may cool. <b>Cloud cover</b> reflects light and cools the planet but also dims the surface.'},
 {page:'setup',pre:()=>goStep(1),sel:'#grpPl3',t:'Ocean',h:'<b>Ocean area</b>, <b>salinity</b> and <b>ocean pH</b> must match the first life\'s preferred salinity and pH.<br><br><b>Dissolved iron (Fe²⁺)</b> feeds iron-eating chemosynthetic microbes, and it soaks up the oxygen from photosynthesis first, sinking as banded iron formations. So oxygen only starts to build up in the air once the ocean\'s iron runs out (that moment is logged as an event). <b>Phosphate</b> caps how much producers can grow; too much raises the risk of \'ocean euxinia\', where the sea turns foul with hydrogen sulfide.'},
 /* ── Step 3 · Genome ── */
 {page:'setup',pre:()=>goStep(2),sel:'#prev',t:'Step 3 · The first life',h:'The organism\'s appearance and description are drawn directly from the genome. The verdict box below calculates in advance whether it <b>can survive</b> on this planet, and if it\'s at risk, tells you specifically what to fix.'},
 {page:'setup',pre:()=>goStep(2),sel:'#ctrls > .grp:first-child',t:'Genome presets and five categories',h:'Pick one of 7 starting points (primordial ocean microbe, LUCA-like vent microbe, cyanobacteria-like, extremophile, primitive animal, land plant, random genome). The colored chips below are the five categories that group the 44 traits (metabolism & biochemistry, environmental tolerance, body structure, reproduction & life history, behavior & ecology); tap one to jump to it.<br><br>The small print under each trait shows <b>how much</b> upkeep, energy gain and so on <b>rise or fall</b> because of that value. Adjust it while watching the verdict box.'},
 {page:'setup',pre:()=>goStep(2),sel:'#shareRow',t:'Energy sources add up to 100%',h:'Photosynthesis, chemosynthesis and ingestion are the three ways to get energy. They are tied together to always <b>add up to 100%</b>, so raising one lowers the others in proportion. An organism that only eats has nothing to eat on its own and cannot survive alone.'},
 {page:'setup',pre:()=>goStep(2),sel:'#g_repro',t:'Traits chosen with buttons',h:'Traits that can\'t be set as a ratio, such as cell structure, respiration, skeleton, thermoregulation, body plan and <b>circulation & transport</b> (none / open / closed), are chosen with buttons. A circulatory system carries oxygen to every corner of a large body, and in plants it becomes vascular tissue that lets them grow tall.<br><br><b>Reproduction</b> allows several at once (e.g. binary fission + external fertilization). During evolution these traits rarely change all at once.'},
 {page:'setup',pre:()=>goStep(2),sel:'#g_nfix',t:'Newer traits',h:'<b>Nitrogen fixation</b>: makes nutrients from nitrogen in the air. It costs a lot of energy, and high oxygen damages the enzyme.<br><b>Desiccation tolerance</b>: survives the dry continental interiors far from the sea.<br><b>Horizontal gene transfer</b>: takes up genes from other species living in the same place (mostly bacteria).<br><b>Seasonal migration</b>: feels less of the seasonal temperature swing.<br><br>Like every trait, they come with effect notes and ↔ chips.'},
 {page:'setup',pre:()=>goStep(2),sel:'.dnabox',t:'Genome code',h:'Every trait is recorded in <b>176 letters of A·C·G·T</b>. One gene is 4 bases (256 levels). Moving a slider changes the code, and tapping a letter jumps to that gene. <b>Copy and paste</b> to save or share organisms (older 156-letter codes still load; new traits get default values).'},
 /* ── Step 4 · Simulation ── */
 {page:'setup',pre:()=>goStep(3),sel:'#grpSim',t:'Step 4 · Simulation settings',h:'Set the time per step, the number of starting populations and the <b>starting location</b> (most habitable spot, hydrothermal vent, shallow sea, deep sea, land), the maximum populations, the rates of asteroid impacts, natural events (major eruptions, gamma-ray bursts, ice ages, epidemics…) and <b>choice events</b>, the speed of evolution, the genetic distance that counts as a new species, and the random seed. The same seed and settings replay the same history exactly.<br><br>In this example, evolution is set a little faster (1.6×).'},
 {page:'setup',pre:()=>goStep(3),sel:'#p_sim_power',t:'Divine power and seed search',h:'With <b>Limit divine power</b> on, triggering events, editing genes and intervening in choices cost power. It refills by 10 every 100 Myr and also comes from achievements (max 200). Turn it off to intervene without limits.<br><br>With <b>Auto-find a thriving seed</b> (just below) on, the sim pre-runs the first 100–150 Myr and starts from a seed where the first life takes hold. Up to 8 seeds are tried; if all fail, it warns you and says why.'},
 {page:'setup',pre:()=>goStep(3),sel:null,t:'Bring a planet from the universe sim',h:'In the Parallel Universe Simulation, tapping a planet shows a <b>Create this star/planet in the life sim</b> button at the bottom of its window (<b>🧬 Bring this inhabited planet to the life sim</b> for planets with life now). It opens this screen with the star\'s mass, metallicity, lifetime and elapsed age, and the planet\'s orbit, mass, rotation, ocean, moons and surface temperature already filled into steps 1 and 2. CO₂ is adjusted so the surface temperature matches the universe sim.<br><br>If intelligent life lived there, that species\' traits (build, eyes, skin, metabolism, social structure…) become the first genome, and the species arrives after primitive producers have spread. A notice card tells you what was imported; read it and adjust anything you like. The <b>⌂ Home</b> button on the language screen and the observation screen takes you to the first screen, where you can choose the universe sim again.'},
 {page:'setup',pre:()=>goStep(3),sel:'#bGo',t:'Create life',h:'Press <b>Next</b> and life is born on the example planet and you move to the observation screen.',next:()=>{if(!S||$('sim').hidden)startSim();}},
 /* ── Observation screen ── */
 {page:'sim',sel:'.hud',t:'Time, star and era',h:'The big number is the time since life began. The line below shows the host star\'s phase, age and luminosity. Stars brighten as they age, and at the end of their life they become red giants that can end the planet.<br><br>Below that is the current <b>era</b>, and during a challenge the goal and time left are shown too.'},
 {page:'sim',sel:'.hud > div:last-child',t:'The top buttons',h:'<b>To setup</b>: pause and go back to the setup screen. <b>Restart</b>: start over with the same settings. There are also <b>Helper</b>, <b>Glossary</b> (all underlined terms), <b>Sound</b> (music and effects that change with the planet\'s state, and volume), <b>Pause at key moments</b> and <b>Tutorial</b>.<br><br>When life ends or a civilization leaves for the stars, a <b>Record timelapse</b> button appears here.'},
 {page:'sim',sel:'#kpis',t:'State of the planet',h:'Populations, species count, mean temperature, and atmospheric oxygen, CO₂ and pressure. The small print below is the <b>value compared with Earth</b>, and ▲▼ show the trend over the last 100 Myr. Tap a box to learn what it means and <b>why it changed</b>.'},
 {page:'sim',sel:'#hNar',t:'This planet now',h:'A plain-language summary of the state of the planet and its life, what troubles life most, and what is needed for the next evolutionary stage. Tap underlined words for their meaning.'},
 {page:'sim',sel:'#bHelp2',t:'The helper while observing',h:'Turn on <b>Helper</b> while observing and a card at the bottom left gives advice for the current situation: <b>fast-forward</b> buttons to the next sight (Great Oxidation, multicellularity, landfall…), tipping-point warnings, why a population suddenly crashed, and buttons to the tab worth looking at. Hide any tip with ×.'},
 {page:'sim',sel:'#mapw',t:'Planet map',h:'Each dot is a <b>population</b> of one genotype. Color is species (relatives look alike) and size is body size. Where photosynthesizers abound, sea and land are tinted with their pigment color. Tap the map to see that spot\'s temperature, light, chemical energy and the species living there.<br><br>Lasting effects of events (dust winter, ice age…) are shown above the map with time left; a "New era" band appears when the era changes, and a 2-second alert appears when something happens to a favorited species.'},
 {page:'sim',sel:'#mapbar',t:'Map layers and globe',h:'Switch between terrain & vegetation, temperature, light, chemical energy and UV layers. "Dots: trophic mode" colors by photosynthesis (green), chemosynthesis (orange) and ingestion (pink), and "Globe view" lets you spin the planet (drag to rotate).'},
 {page:'sim',sel:'.ctl',t:'Play, speed and key moments',h:'Play/pause, advance one step (+1) and adjust speed. The time passing per second is shown on the right. You can also pause with the space key on an empty spot.<br><br>With <b>Pause at key moments</b> on, the sim stops by itself at moments like the Great Oxidation, mass extinctions and tipping points and explains what happened.'},
 /* ── Side panel ── */
 {page:'sim',pre:()=>setTab('species'),sel:'#side',t:'Species list',h:'All living species are listed. Sort ascending or descending by <b>population count, time of appearance, body size or name</b>, filter by microbe, plant-like, fungus-like, animal-like, colony and more, and search by name. Favorited species carry a ★.',wait:()=>S.alive.length>=3,wt:'Waiting for species to branch… (the simulation is running)'},
 {page:'sim',pre:()=>{tourSp=null;const top=TOUR_SP();if(top)showSpecies(top.id);},sel:'#sheet',t:'Species details ① Overview',h:'Tapping a species opens this window. The <b>Overview</b> describes what kind of organism it is, similar life on Earth, a distribution map (with <b>Highlight on map</b>), population trend, feeding links and ancestry. The <b>Traits</b> tab shows the values of all 44 traits and the <b>Genome</b> tab the DNA code; <b>Start a new planet with this genome</b> there sets this species up as a new first life.<br><br>Use ✎ next to the name to <b>rename it</b>.'},
 {page:'sim',pre:()=>{const top=TOUR_SP();if(top)showSpecies(top.id);},sel:'#bFav',t:'Favorite a species ☆',h:'Try pressing <b>☆ Favorite</b>. When a favorited species branches into a new species, goes extinct or appears in an event, a large alert shows above the map for 2 seconds (3 at a time, 2 on narrow screens). Favorites last for this run only.'},
 {page:'sim',pre:()=>{const top=TOUR_SP();if(top){showSpecies(top.id);const b=document.querySelector('#spTabs [data-st="edit"]');if(b)b.click();}},sel:'#sheet',t:'Species details ② Edit',h:'The <b>Edit</b> tab lets you lay hands on this species.<br>· <b>Direct gene editing</b>: change traits with the sliders, then <b>Apply to the whole species</b> (divine power 40) or <b>Split half as a new species</b> (30) for a side-by-side experiment. Before applying, only the genetic distance from the original is previewed.<br>· <b>Artificial selection</b> (25): pick a trait, a direction (↑/↓) and a strength, and the lineage is pushed that way every generation. Running selections can be stopped in the Intervene tab.<br><br>During challenges each edit only moves a little.'},
 {page:'sim',pre:()=>{closeSheet();setTab('fav');},sel:'#side',t:'Favorites tab',h:'Your favorited species (× to remove) and their recent events are gathered here. Tap a species to open its details.<br><br>Favoriting a species that branches very often, like the first life, can bring a steady stream of alerts.'},
 {page:'sim',pre:()=>{closeSheet();setTab('tree');},sel:'#side',t:'Phylogeny',h:'The horizontal axis is time. <b>Lineages of living species</b> shows only how today\'s species branched, and the <b>full phylogeny</b> also shows extinct species (gray). Tap a line to open that species.'},
 {page:'sim',pre:()=>setTab('charts'),sel:'#side',t:'Record charts',h:'Pick up to 3 of the environmental, biological and ecosystem indicators and all traits, and compare them over time on one chart. Tap the chart to read values at that moment; it also tells you how much two indicators moved together (correlation coefficient).'},
 {page:'sim',pre:()=>setTab('eco'),sel:'#side',t:'Ecosystem',h:'Food web, ecological pyramid, functional groups, habitats, keystone species and a diagnosis. It also scores how stable the ecosystem is.'},
 {page:'sim',pre:()=>setTab('fb'),sel:'#side',t:'Feedback',h:'At the top are 5 kinds of <b>positive feedback</b> that are hard to reverse once crossed (temperature, Great Oxidation, desertification, ocean euxinia, ecosystem collapse). Below are 4 kinds of <b>negative feedback</b> that restore balance. The white dot is the current position, and the numbers by the arrows are the thresholds.'},
 {page:'sim',pre:()=>setTab('events'),sel:'#side',t:'Event log',h:'Everything that has happened, newest first. Milestones (Great Oxidation, multicellularity, landfall…), disasters and extinctions and civilization events are color-coded; <b>your interventions are blue</b> and <b>choice-event decisions are purple</b>.'},
 {page:'sim',pre:()=>setTab('civ'),sel:'#side',t:'Civilization',h:'Before a civilization exists, this shows the <b>closest candidate</b> species and its progress bars toward the requirements (neural complexity 85%, sociality 75%, body size 1 cm, 5 populations, multicellular eukaryote). On Earth it took about 3.8 Gyr after life began.<br><br>Once a civilization arises, time slows to 1 step = 500 years and it advances Hunter-gatherer → Agricultural Revolution → Ancient civilization → Industrial Revolution → Information Age → Space Age → Interstellar civilization. Each stage offers choices, and you see the risk of collapse within 1000 years (war, climate, nuclear war) and a chronicle. Fire needs land and at least 0.1 bar of oxygen, so aquatic civilizations come ashore through an \'attempt to evolve onto land\'.<br><br>A widespread civilization splits into several with six levels of relations from war to alliance, plus protectorates, puppet states and annexation. Turn on <b>Evolution toward civilization</b> in the Simulation step of setup and a civilization is certain to arise.'},
 {page:'sim',pre:()=>setTab('goals'),sel:'#side',t:'Goals · roadmap · achievements · divine power',h:'The <b>evolution roadmap</b> shows progress and requirements for the next stages such as oxygen, eukaryotes, multicellularity, predation, landfall, large bodies, warm blood and intelligence. During a challenge the goal card and time left are here too.<br><br>The '+E.ACH.length+' <b>achievements</b> raise your score and title (Wandering observer → Creator of life). <b>Divine power</b> is the resource spent on interventions: it refills by 10 every 100 Myr and achievements add half their points (max 200). Active options in choice events cost power too, and some have a <b>chance of failure</b>.'},
 {page:'sim',pre:()=>setTab('planet'),sel:'#side',t:'Planet & star',h:'An orbit diagram (green band = today\'s habitable zone) with the star\'s phase, age, lifetime and luminosity, incoming light, temperature, ice cover, albedo, ocean, pressure and each gas\'s partial pressure, and magnetic shielding. As the star ages and brightens you can watch the habitable zone move outward.<br><br>Below are surface UV and radiation and the <b>ongoing event effects</b> with time left.'},
 {page:'sim',pre:()=>setTab('act'),sel:'#side',t:'Intervene ① Trigger events',h:'Trigger trials such as a major asteroid impact, flood basalts, methane hydrate release, a gamma-ray burst, magnetic reversal, an ice age, ocean anoxia or a pandemic, or help such as a nutrient release, mild climate, an evolutionary explosion, a stronger ozone layer and magnetic field, a greenhouse-gas crash or an oxygen injection.<br><br>Each button shows its divine-power cost, and if conditions aren\'t met the reason is shown. Natural events still happen on their own.'},
 {page:'sim',pre:()=>setTab('act'),sel:'#side',t:'Intervene ② Civilization, choices, live controls',h:'<b>Civilization interventions</b> work only once a civilization exists. Green ones help (gift of knowledge; peace accord: war risk cut to 1/5 for 3000 years; clean energy transition) and red ones test it (world war, civilization pandemic, resource frenzy).<br><br><b>Trigger a choice event</b> calls up a decision suited to the moment. When a choice event comes, the sim pauses and each option shows its expected result; the one you pick really changes the atmosphere, climate, genes and populations.<br><br>At the bottom, change <b>volcanism, magnetic field and clouds</b> live, and view or stop <b>running artificial selections</b>.'},
 {page:'sim',pre:()=>setTab('about'),sel:'#side',t:'Science',h:'How the star, climate, carbon and oxygen cycles, organisms, reproduction, photosynthetic pigments and civilizations are calculated, plus extreme-environment unlocking, the helper and genome tailoring, choice events, seed search and the limits of the model. The button at the top <b>replays the tutorial</b>.'},
 {page:'sim',pre:()=>{closeSheet();setTab('species');},sel:null,t:'Endings and the record timelapse',h:'The story can end like this:<br>· When a civilization moves to another star, a <b>You have successfully cultivated this planet</b> window appears. <b>Continue simulation</b> to keep watching the remaining life evolve.<br>· When all life is gone you get <b>The end of life</b>, and when the aging star swells into a red giant and swallows the planet, <b>The planet\'s end</b>. Both sum up how long life lasted, species that appeared, peak species count, score and achievements, and the key milestones.<br><br>The <b>Record timelapse</b> splits the screen into four and replays the planet map, record charts, ecosystem and civilization from start to finish (with position and speed controls). <b>Create new life in a different environment</b> takes you back to setup.'},
 {page:'sim',sel:null,t:'Together · group play',h:'Use <b>👥 Group play</b> on the start screen to play together. One person creates a <b>managing spectator (MS) code</b> (5 capital letters and digits) and teammates join with that code and a nickname. When the MS presses <b>Start simulation setup</b>, each teammate moves freely between the star → planet → genome → simulation steps, then presses <b>Ready</b> where <b>Create life</b> used to be. Everyone starts together once all are ready, or when the MS forces the start.<br><br>The MS watches every planet in a <b>split view</b>; clicking one opens all of its tabs and the <b>record timelapse</b> (a replay of past evolution). Meanwhile the MS controls play and speed for that teammate, and cannot intervene or edit genes. If a run takes too long, the MS can press <b>End all now</b>; once every planet has ended, the MS can open <b>group statistics</b> comparing species, oxygen, temperature and more, or start a <b>new game</b>.'},
 {page:'sim',sel:null,final:true,t:'Now try it yourself',h:'Suggested experiments:<br>· Double-click Helper and start from Genome tailoring with wolf + civilization-level intelligence + environment optimized<br>· Start with the cyanobacteria-like genome and watch the ocean\'s iron run out and the Great Oxidation arrive<br>· Where does life gather on a tidally locked planet around a red dwarf?<br>· Favorite a species and grow it large with artificial selection<br>· Clear the challenges one by one, starting with "First steps"<br>· Change only the seed with the same settings and see how different history becomes<br><br>You can replay the tutorial from the "Science" tab or the <b>Tutorial</b> button at the top.'},
];
function askTour(again){
 openSheet(`<h2 class="np">${again?'Start the tutorial?':'First time here?'}</h2><p class="sdesc" style="margin-top:10px">We'll build an example planet and walk through setup, observation and species editing together in ${TOUR.length} steps. You can stop at any time.${S&&!$('sim').hidden?' The current simulation will be replaced by the example planet.':''}</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn pri" id="tYes">Yes, teach me with an example planet</button><button class="btn" id="tNo">${again?'No':'No, start right away'}</button></div>`,sh=>{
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
 card.innerHTML=`<div class="coTop"><span>Tutorial ${tourI+1} / ${TOUR.length}</span><button type="button" data-c="end">End</button></div><h3>${st.t}</h3><p>${st.h}</p>${waiting?`<div class="coWait">${st.wt}</div>`:''}
 ${st.final?`<div class="coBtns"><button class="btn" data-c="keep">Keep exploring the example</button><button class="btn pri" data-c="own">Make my own planet</button></div>`:`<div class="coBtns">${tourI?'<button class="btn" data-c="prev">Back</button>':''}<button class="btn pri" data-c="next"${waiting?' disabled':''}>${waiting?'One moment':'Next'}</button></div>`}`;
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
function sndIcon(){const b=$('bSnd');if(!b||!window.SND)return;b.innerHTML=(SND.pref.on?'🔊':'🔇')+' Sound';b.setAttribute('aria-pressed',SND.pref.on);}
function showSnd(){if(!window.SND)return;const p=SND.pref;
 openSheet(`<h2>Sound</h2><p class="sdesc">The music changes with the state of the planet — primordial ocean, age of oxygen, multicellular life, life on land, intelligence, civilization, snowball planet, crisis, and a lifeless world. Events have their own sound effects. Every sound is synthesized live in the browser.</p>
 <label class="chk" style="margin:12px 0"><input type="checkbox" id="sndOn" ${p.on?'checked':''}> Sound on</label>
 <div class="sndsl"><span>Music</span><input type="range" min="0" max="100" value="${Math.round(p.music*100)}" data-snd="music" aria-label="Music volume"><b>${Math.round(p.music*100)}</b></div>
 <div class="sndsl"><span>Effects</span><input type="range" min="0" max="100" value="${Math.round(p.sfx*100)}" data-snd="sfx" aria-label="Sound effects volume"><b>${Math.round(p.sfx*100)}</b></div>`,sh=>{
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
