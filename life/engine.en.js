// 진화 시뮬레이터 엔진 v2: 항성·행성 기후 + 유전체 + 개체군(데메) 생태·진화 + 사건
'use strict';
(function(){
const E = {};
const PH=window.EVO_PHYS; // 항성·복사·기후 물리(phys.js)
E.LANG=(typeof window!=='undefined'&&window.EVO_LANG)||'ko';const EN=E.LANG==='en';

/* ---------- 난수 ---------- */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
E.mulberry = mulberry;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;
E.clamp=clamp;

/* ---------- 유전자 정의 ----------
   c: m 대사 / t 환경 내성 / b 신체 / r 생식·생활사 / e 행동·생태
   opt: 하나만 고르는 형질(버튼), mask: 여러 개 고르는 형질, 그 외는 연속값(레버)
   x: 다른 요인과의 상호작용 [대상, 설명]  (대상: 유전자 키 또는 star.키 / planet.키) */
const REPRO=['Binary fission','Budding','Spores','Parthenogenesis','External fertilization','Internal fertilization','Hermaphroditism'];
const REPRO_D=['The cell splits in two. Fastest for small organisms','A piece of the body breaks off and becomes a new individual','Spreads tough spores. Disperses far and survives dormancy well','Females lay eggs alone, without males','Sperm and eggs are released into water. Many offspring, but water is required','Fertilization inside the body. Works on land and offspring survive well','Both sexes in one body, so finding a mate is easy'];
E.REPRO=REPRO;E.REPRO_D=REPRO_D;
const GENES=[
 {k:'photo',n:'Photosynthesis',c:'m',def:.45,share:1,d:'Share of energy made from light',x:[['pigment','Pigment wavelength must match the starlight to be efficient'],['depth','Light fades with depth'],['oxygenic','Oxygenic is more efficient and builds up oxygen in the air'],['planet.co2','Photosynthesis stops when CO₂ runs short'],['star.mass','The dimmer the red dwarf, the weaker the light']]},
 {k:'chemo',n:'Chemosynthesis',c:'m',def:.3,share:1,d:'Share of energy from oxidizing hydrogen, hydrogen sulfide and iron at vents',x:[['depth','Deeper vents give more chemical energy'],['planet.volc','Volcanism and tectonics power the vents'],['star.metal','Higher metallicity means more chemical nutrients']]},
 {k:'hetero',n:'Ingestion (heterotrophy)',c:'m',def:.25,share:1,d:'Share of energy from eating other organisms or dead matter',x:[['aggress','High aggression means hunting, low means scavenging'],['motility','Hunting requires motility and senses'],['aerobic','Aerobic respiration extracts more energy from food']]},
 {k:'oxygenic',n:'Photosynthesis type',c:'m',opt:['Anoxygenic','Oxygenic'],def:0,d:'Anoxygenic is primitive photosynthesis using hydrogen sulfide etc.; oxygenic splits water and releases oxygen (more efficient)',x:[['planet.o2','Raises atmospheric oxygen → ozone layer → less UV'],['o2tol','Needs tolerance to avoid being poisoned by its own oxygen'],['planet.ch4','Oxygen destroys methane, which can cool the planet']]},
 {k:'pigment',n:'Pigment absorption peak',c:'m',min:380,max:1100,u:'nm',def:700,d:'Wavelength the photosynthetic pigment absorbs best',x:[['star.mass','The star\'s surface temperature sets its color (Wien\'s law)'],['depth','Water absorbs red light and infrared first'],['habitat','No water absorption on land']]},
 {k:'aerobic',n:'Respiration',c:'m',opt:['Anaerobic','Facultative anaerobe','Aerobic'],vals:[0,.55,1],def:0,d:'Anaerobes live without oxygen, facultative ones use oxygen when present, and aerobes get more than twice the energy from oxygen',x:[['planet.o2','Only pays off with atmospheric oxygen'],['size','Large bodies need aerobic respiration'],['o2tol','Oxygen is toxic to anaerobes']]},
 {k:'o2tol',n:'Oxygen tolerance',c:'m',def:.15,d:'Enzymes that remove reactive oxygen (SOD, catalase)',x:[['planet.o2','Matters more with more oxygen'],['aerobic','Barely needed if aerobic']]},
 {k:'growth',n:'Growth rate',c:'m',def:.6,d:'Absorbs nutrients and reproduces quickly, but upkeep is high',x:[['fecund','Reproduction becomes more frequent'],['ttol','Both raise upkeep']]},
 {k:'storage',n:'Energy storage',c:'m',def:.2,d:'Ability to survive starvation on fat and starch',x:[['dormancy','Together they ride out harsh times'],['size','Bigger bodies store more']]},
 {k:'topt',n:'Optimal temperature',c:'t',min:220,max:400,u:'K',def:303,d:'Body temperature at which enzymes work best',x:[['ttol','How far it can stray from the optimum'],['thermo','Warm-bloodedness reduces the effect of outside temperature'],['depth','Deep water is thermally stable; vents are hot'],['planet.co2','Greenhouse gases set the planet\'s temperature']]},
 {k:'ttol',n:'Temperature tolerance',c:'t',min:3,max:60,u:'K',def:20,d:'Range tolerated away from the optimum. Wider costs more upkeep',x:[['topt','Allowed range around the optimal temperature'],['planet.tilt','Strong seasons need wide tolerance'],['planet.ecc','High eccentricity means large yearly temperature swings']]},
 {k:'phopt',n:'Optimal pH',c:'t',min:1,max:13,def:7,d:'Most comfortable point between acidic (low) and basic (high)',x:[['planet.ph','Must match the ocean pH'],['habitat','Land soil pH is 5–9']]},
 {k:'saltopt',n:'Optimal salinity',c:'t',min:0,max:250,u:'‰',def:35,d:'Outside salinity matching internal osmotic pressure',x:[['planet.salinity','Must match the ocean salinity'],['habitat','Land and fresh water are low in salt (coasts in between)']]},
 {k:'radres',n:'Radiation resistance',c:'t',def:.4,d:'Ability to repair DNA damaged by UV and cosmic rays',x:[['planet.mag','Weak magnetic field means more particle radiation'],['planet.o2','Oxygen → ozone layer blocks UV'],['depth','Water blocks UV'],['armor','The outer covering also blocks UV']]},
 {k:'depth',n:'Preferred depth',c:'t',def:.15,d:'0 is the surface, 1 the deep floor',x:[['photo','Less light with depth'],['chemo','More chemical energy with depth'],['radres','Less UV with depth'],['topt','Deep water has small seasonal changes']]},
 {k:'habitat',n:'Land adaptation',c:'t',def:0,d:'Skin and breathing organs that resist drying. 0 is fully aquatic, 1 fully terrestrial. Coasts can be lived on half-adapted',x:[['planet.ocean','Needs land to move onto'],['skeleton','Growing big on land needs a skeleton'],['planet.o2','An ozone layer reduces UV on land'],['repro','External fertilization fails on land']]},
 {k:'dormancy',n:'Dormancy',c:'t',def:.3,d:'Stops metabolism and waits out bad conditions. Growth is slower instead',x:[['repro','Spore reproduction improves dormancy'],['growth','Growth is slow while dormant']]},
 {k:'size',n:'Body size',c:'b',min:1e-6,max:30,log:1,u:'m',def:1.5e-6,d:'Bigger means longer generations and slower evolution',x:[['multicell','Over 0.1 mm requires multicellularity'],['cell','Prokaryotes top out around 20 µm'],['aerobic','Large bodies need aerobic respiration'],['skeleton','Large land animals need a skeleton (gravity)'],['planet.mass','Stronger gravity requires sturdier bodies'],['maturity','Bigger means longer generations']]},
 {k:'cell',n:'Cell structure',c:'b',opt:['Prokaryote (bacterial)','Eukaryote'],def:0,d:'Prokaryotes are simple and multiply fast; eukaryotes have a nucleus and organelles and can build large, complex bodies',x:[['multicell','Prokaryotes only reach colony level (35%)'],['size','Prokaryotes struggle to exceed 20 µm'],['growth','Prokaryotes multiply faster']]},
 {k:'multicell',n:'Multicellularity',c:'b',def:0,d:'Degree to which cells cluster and divide labor',x:[['cell','True multicellularity requires a eukaryotic cell'],['size','Prerequisite for a large body'],['neural','Prerequisite for a nervous system']]},
 {k:'skeleton',n:'Skeleton',c:'b',opt:['None','Hydrostatic skeleton','Exoskeleton','Endoskeleton'],vals:[0,.22,.5,.9],def:0,d:'Hydrostatic skeletons are fluid sacs (earthworms), exoskeletons are shell armor (insects, crabs), endoskeletons are bones (vertebrates)',x:[['size','Needed to grow large on land'],['planet.mass','Stronger gravity → stronger skeleton needed'],['armor','Exoskeletons double as armor but rarely exceed 1 m']]},
 {k:'armor',n:'Armor/shell',c:'b',def:.1,d:'Cell wall, shell, armor',x:[['aggress','Protects the body from predators'],['radres','Blocks UV'],['motility','Heavier means higher cost']]},
 {k:'motility',n:'Motility',c:'b',def:.2,d:'Flagella → fins → legs',x:[['sensing','With senses, better hunting and escape'],['hetero','Essential for predation'],['symmetry','Goes well with bilateral symmetry']]},
 {k:'sensing',n:'Sense organs',c:'b',def:.05,d:'Eyespot → eye. Helps choose good habitats and hunt or flee',x:[['neural','Effective together with a brain to process information'],['motility','Moves to better places']]},
 {k:'neural',n:'Neural complexity',c:'b',def:0,d:'Size and complexity of the brain. Very costly to maintain',x:[['multicell','Only expressed up to the level of multicellularity'],['social','Group living and cooperative hunting'],['thermo','Both brain and warm-bloodedness cost lots of energy']]},
 {k:'thermo',n:'Thermoregulation',c:'b',opt:['Ectotherm','Partial endotherm','Endotherm'],vals:[0,.5,1],def:0,d:'Endotherms keep body temperature steady as the outside changes, but use lots of energy (only effective above 1 mm)',x:[['size','Only effective above 1 mm'],['topt','Less sensitive to outside temperature changes'],['planet.tilt','An advantage on planets with strong seasons']]},
 {k:'symmetry',n:'Body plan',c:'b',opt:['Asymmetric','Radial symmetry','Bilateral symmetry'],vals:[.5,0,1],def:2,d:'Asymmetric (sponges), radial symmetry (jellyfish, starfish), bilateral symmetry (a body with front and back)',x:[['motility','Bilateral symmetry suits fast movement in one direction (shown in appearance)']]},
 {k:'hue',n:'Body color',c:'b',min:0,max:360,u:'°',def:28,d:'Color of the parts without photosynthetic pigment',x:[['toxin','Toxic species turn vivid as a warning'],['camo','Camouflage makes it duller']]},
 {k:'repro',n:'Reproduction',c:'r',mask:REPRO,def:1,d:'Several can be combined. At least one must be chosen',x:[['planet.ocean','External fertilization needs water'],['dormancy','Spores aid dormancy'],['social','Sexual reproduction resists disease when crowded'],['mutrate','Sexual reproduction combines good mutations']]},
 {k:'fecund',n:'Offspring per brood',c:'r',min:1,max:10000,log:1,def:2,d:'Many offspring means frequent breeding but most young die (r-strategy)',x:[['parental','Hard to care for many offspring'],['growth','Breeding frequency ↑']]},
 {k:'parental',n:'Parental investment',c:'r',def:0,d:'Gives more energy to offspring and raises their survival (K-strategy)',x:[['fecund','The few-but-well-raised strategy'],['repro','Goes well with internal fertilization']]},
 {k:'maturity',n:'Maturation speed',c:'r',def:.5,d:'Maturing faster shortens generations and speeds evolution',x:[['size','Bigger bodies mean longer generations'],['mutrate','Generations × mutation rate = speed of evolution']]},
 {k:'mutrate',n:'Mutation rate',c:'r',min:1e-11,max:1e-6,log:1,u:'/base',def:1e-8,d:'Probability per generation that a single base changes',x:[['maturity','Shorter generations accumulate mutations faster'],['radres','Too high and harmful mutations pile up']]},
 {k:'dispersal',n:'Dispersal',c:'r',def:.3,d:'Ability to spread spores, larvae and seeds far',x:[['repro','Spores spread farther'],['motility','Spreads offspring independently of motility']]},
 {k:'aggress',n:'Predation',c:'e',def:0,d:'Tendency to hunt living organisms',x:[['hetero','Only meaningful with an ingestion share'],['motility','Hunting ability'],['social','Pack hunting takes down large prey']]},
 {k:'social',n:'Sociality',c:'e',def:0,d:'Lives in groups to defend and hunt together',x:[['neural','Cooperation needs a brain'],['aggress','Pack hunting'],['repro','Crowding spreads disease — sexual reproduction helps']]},
 {k:'toxin',n:'Toxin/chemical defense',c:'e',def:0,d:'Harms the predator that eats it',x:[['hue','Warning coloration'],['aggress','Drives predators away']]},
 {k:'camo',n:'Camouflage',c:'e',def:0,d:'Blends with surroundings to escape predators\' eyes',x:[['sensing','Fools the opponent\'s senses'],['hue','Body color becomes duller']]},
 {k:'symbio',n:'Symbiosis',c:'e',def:.2,d:'Gains by exchanging substances with neighbors that feed differently',x:[['photo','Only pays off with neighbors that feed differently']]},
 {k:'nfix',n:'Nitrogen fixation',c:'m',def:0,d:'Uses nitrogenase to turn atmospheric N₂ into ammonia, making its own nitrogen nutrients. Costs 16 ATP per N₂, and the enzyme is destroyed by oxygen',x:[['planet.pres','Higher N₂ partial pressure → bigger payoff'],['planet.o2','Oxygen destroys nitrogenase'],['multicell','Multicellular forms protect the enzyme in dedicated cells (heterocysts)'],['planet.phos','Pays off more when phosphorus is plentiful'],['photo','Only matters for producers that make their own food']]},
 {k:'dryTol',n:'Desiccation tolerance',c:'t',def:.1,d:'Surviving the loss of nearly all body water (trehalose sugar, protective proteins, tardigrade anhydrobiosis). Continental interiors far from the sea are drier, and soil (humus) holds moisture',x:[['habitat','The next hurdle on land — leaving the coast for the interior'],['dormancy','Dormancy also helps endure drought'],['planet.ocean','On planets with little ocean, continental interiors are drier']]},
 {k:'vasc',n:'Circulation & transport',c:'b',opt:['None','Open circulation','Closed circulation'],vals:[0,.5,1],def:0,d:'Diffusion alone cannot carry oxygen and nutrients much beyond 1 mm. Open systems (insects, clams) pour fluid into body cavities; closed systems (vertebrate blood vessels, plant vascular tissue) move it quickly through tubes. Works only in multicellular eukaryotes',x:[['size','Delivers oxygen throughout a large body'],['multicell','Needs multicellularity'],['aerobic','Raises the payoff of aerobic respiration'],['photo','Vascular tissue lets plants grow tall and win the race for light']]},
 {k:'hgt',n:'Horizontal gene transfer',c:'r',def:.2,d:'Takes up genes from neighboring organisms rather than parents (plasmids, viruses, DNA uptake). Bacteria share traits such as antibiotic resistance this way. Needs other species nearby, and is rare in eukaryotes',x:[['cell','Works mainly in prokaryotes (only 15% in eukaryotes)'],['mutrate','A source of variation alongside mutation']]},
 {k:'migrate',n:'Seasonal migration',c:'e',def:0,d:'Moves with the seasons to better places (migratory birds, salmon, vertical migration of zooplankton), so it feels less of the outside temperature swing. Needs mobility, and works best at 1 mm or larger',x:[['motility','Works only as far as motility allows'],['ttol','Escapes seasonal swings, so a narrow tolerance suffices'],['planet.tilt','Pays off more on planets with strong seasons']]},
];
const NG=GENES.length, GI={};
GENES.forEach((g,i)=>{g.i=i;if(g.min==null){g.min=0;g.max=1;}GI[g.k]=i;g.type=g.opt?'opt':g.mask?'mask':'cont';});
E.GENES=GENES;E.NG=NG;E.GI=GI;
E.CATS={m:'Metabolism & biochemistry',t:'Environmental tolerance',b:'Body structure',r:'Reproduction & life history',e:'Behavior & ecology'};
const SHARE=[GI.photo,GI.chemo,GI.hetero];E.SHARE=SHARE;

// 정규화 값(0..1) ↔ 실제 값. opt는 선택 번호, mask는 비트 묶음
// 극한 환경 잠금해제: 물리량 유전자의 범위를 넓힌다(계산식은 그대로 — 생화학의 한계는 스트레스 식이 계속 적용한다)
const GX={pigment:[300,1500],topt:[150,600],ttol:[1,150],phopt:[0,14],saltopt:[0,400],size:[2e-7,200],fecund:[1,1e7],mutrate:[1e-12,1e-4]};
for(const g of GENES)if(GX[g.k]){g.min0=g.min;g.max0=g.max;}
E.GX=GX;E.geneExt=false;
E.setGeneExt=function(on){on=!!on;E.geneExt=on;for(const g of GENES)if(GX[g.k]){g.min=on?GX[g.k][0]:g.min0;g.max=on?GX[g.k][1]:g.max0;}};
function toReal(i,v){const g=GENES[i];if(g.opt)return Math.round(v*(g.opt.length-1));if(g.mask)return Math.round(v*255)&127;return g.log?Math.exp(Math.log(g.min)+v*(Math.log(g.max)-Math.log(g.min))):g.min+v*(g.max-g.min);}
function toNorm(i,x){const g=GENES[i];if(g.opt)return clamp(x,0,g.opt.length-1)/(g.opt.length-1);if(g.mask)return (x&127)/255;const v=g.log?(Math.log(x)-Math.log(g.min))/(Math.log(g.max)-Math.log(g.min)):(x-g.min)/(g.max-g.min);return clamp(v,0,1);}
E.toReal=toReal;E.toNorm=toNorm;
function decode(g){const o={};for(let i=0;i<NG;i++){const G=GENES[i],r=toReal(i,g[i]);if(G.opt){o[G.k+'_i']=r;o[G.k]=G.vals?G.vals[r]:r;}else o[G.k]=r;}
 const s=o.photo+o.chemo+o.hetero;if(s>0){o.photo/=s;o.chemo/=s;o.hetero/=s;}else{o.photo=o.chemo=o.hetero=1/3;}
 if(!o.repro)o.repro=1;return o;}
E.decode=decode;
function normShare(g){let s=0;for(const i of SHARE)s+=g[i];if(s<=1e-6){for(const i of SHARE)g[i]=1/3;}else for(const i of SHARE)g[i]/=s;if(!(toReal(GI.repro,g[GI.repro]))){g[GI.repro]=1/255;}return g;}
E.normShare=normShare;
E.genomeFromReal=function(obj){const g=new Float32Array(NG);for(let i=0;i<NG;i++){const k=GENES[i].k;g[i]=toNorm(i,obj[k]!=null?obj[k]:GENES[i].def);}return normShare(g);};
const popc=x=>{let c=0;while(x){c+=x&1;x>>=1;}return c;};

/* ---------- DNA 표기: 유전자 하나 = 염기 4개 (4^4 = 256단계) ---------- */
const BASES='ACGT';
E.toDNA=function(g){let s='';for(let i=0;i<NG;i++){let q=Math.round(clamp(g[i],0,1)*255);let w='';for(let j=0;j<4;j++){w=BASES[q&3]+w;q>>=2;}s+=w;}return s;};
// 예전 39유전자(156염기) 코드도 읽는다: 뒤에 붙은 새 유전자는 기본값으로 채운다
const NG0=39;E.NG0=NG0;
E.fromDNA=function(str){const s=(str||'').toUpperCase().replace(/[^ACGT]/g,'');if(s.length<NG0*4)return null;const n=Math.min(NG,Math.floor(s.length/4));const g=new Float32Array(NG);for(let i=0;i<NG;i++){if(i>=n){g[i]=toNorm(i,GENES[i].def);continue;}let q=0;for(let j=0;j<4;j++)q=q*4+BASES.indexOf(s[i*4+j]);g[i]=q/255;}return normShare(g);};

/* ---------- 항성 ---------- */
// 항성 진화: Hurley, Pols & Tout(2000)의 SSE 해석식(phys.js). 질량과 금속 함량에서 수명·광도·반지름·온도가 정해집니다
E.starBase=function(M,feh){return PH.star(M,feh||0);};
E.specType=function(T){const t=[[30000,'O'],[10000,'B'],[7500,'A'],[6000,'F'],[5200,'G'],[3700,'K'],[0,'M']];for(const[x,c]of t)if(T>=x){
 const r={O:[30000,50000],B:[10000,30000],A:[7500,10000],F:[6000,7500],G:[5200,6000],K:[3700,5200],M:[2300,3700]}[c];
 return c+clamp(Math.round(9*(r[1]-T)/(r[1]-r[0])),0,9)+'V';}return 'M9V';};
E.flareAuto=M=>M<0.35?0.85:M<0.6?0.55:M<0.85?0.25:0.08;
const PHN=EN?{'주계열':'main sequence','준거성':'subgiant','적색거성':'red giant','백색왜성':'white dwarf','중성자별':'neutron star','블랙홀':'black hole'}:null;
E.starAt=function(base,age){const r=PH.starAt(base,age);if(PHN)r.phase=PHN[r.phase]||r.phase;return r;};
function planck(lnm,T){const l=lnm*1e-9;return 1/(Math.pow(l,5)*(Math.exp(0.014388/(l*T))-1));}
const _uvc={};
function uvFrac(T){const key=Math.round(T/50);if(_uvc[key]!=null)return _uvc[key];let uv=0,tot=0;for(let l=100;l<6000;l+=10){const b=planck(l,T);tot+=b;if(l<320)uv+=b;}return _uvc[key]=uv/tot;}
E.uvRel=T=>uvFrac(T)/uvFrac(5778);
E.photonSpec=function(T){const a=new Float32Array(73);let m=0;for(let i=0;i<73;i++){const l=380+i*10;const v=planck(l,T)*l;a[i]=v;if(v>m)m=v;}for(let i=0;i<73;i++)a[i]/=m;return a;};
function waterK(l){return l<480?0.02+(480-l)*0.0006:l<580?0.03+(l-480)*0.0012:l<700?0.15+(l-580)*0.004:0.63+(l-700)*0.012;}
const ZL=16;E.ZL=ZL;
E.depthM=d=>0.2+40*d*d;
const _pigCache={};
E.pigTables=function(T){
 const key=Math.round(T/25);if(_pigCache[key])return _pigCache[key];
 const sp=E.photonSpec(T);
 const ref=E._pigRef||(E._pigRef=(function(){const sp=E.photonSpec(5778);let s=0,n=0;for(let i=0;i<73;i++){const l=380+i*10;const w=Math.exp(-((l-680)**2)/(2*55*55));s+=sp[i]*w;n+=w;}return s/n;})());
 const land=new Float32Array(256),aq=new Float32Array(256*ZL);
 const zs=[];for(let k=0;k<ZL;k++)zs.push(E.depthM(k/(ZL-1)));
 const tr=[];for(let i=0;i<73;i++){const l=380+i*10;const row=[];for(let k=0;k<ZL;k++)row.push(Math.exp(-waterK(l)*zs[k]));tr.push(row);}
 for(let q=0;q<256;q++){const lam=380+q/255*720;let sl=0,n=0;const sa=new Float32Array(ZL);
  for(let i=0;i<73;i++){const l=380+i*10;const w=Math.exp(-((l-lam)**2)/(2*55*55));n+=w;if(w<1e-4)continue;const b=sp[i]*w;sl+=b;const row=tr[i];for(let k=0;k<ZL;k++)sa[k]+=b*row[k];}
  land[q]=Math.min(1.3,sl/n/ref);
  for(let k=0;k<ZL;k++)aq[q*ZL+k]=Math.min(1.3,sa[k]/n/ref)*Math.exp(-0.02*zs[k]);}
 return _pigCache[key]={land,aq};
};

// 생명 가능 지대(AU): Kopparapu 외(2014)의 폭주 온실·최대 온실 한계. 별 온도에 따라 달라집니다(2600–7200 K)
E.hz=function(st){const t=clamp(st.T,2600,7200)-5780,q=(a,b,c,d,e)=>a+t*(b+t*(c+t*(d+t*e))),L=Math.max(1e-9,st.L);
 return [Math.sqrt(L/q(1.107,1.332e-4,1.58e-8,-8.308e-12,-1.931e-15)),Math.sqrt(L/q(0.356,6.171e-5,1.698e-9,-3.198e-12,-5.575e-16))];};

/* 프리셋 행성의 거리. 붉은 별빛은 행성을 더 잘 데우고 푸른 별빛은 덜 데우므로, 빛의 양 S를 거주 가능 구역의 자리에 맞춰 보정합니다. 낮면이 고정된 행성(3700 K 아래)은 낮면 구름이 이 차이를 상쇄합니다 */
E.presetDist=function(st,v){const q=T=>{const z=E.hz({T,L:1});return 1/(z[0]*z[1]);};return Math.sqrt(st.L/(v.S*(v.lock||st.T<3700?1:Math.pow(q(st.T)/q(5720),st.T>5720?0.9:0.5))));};

/* ---------- 행성 기후 ---------- */
E.boilT=P=>1/(1/373.15-Math.log(Math.max(P,1e-4))/4890);
E.planetBasic=function(p){const R=Math.pow(p.mass,0.28);const g=p.mass/(R*R);const vesc=11.2*Math.sqrt(p.mass/R);return {R,g,vesc};};
E.tidalLock=function(st,p,age){/* 조석 고정 시간(Gladman 외 1996): t = ω·a⁶·I·Q / (3G·M*²·k₂·R⁵), I=0.33mR², Q=100, k₂=0.3, 처음 하루 12시간.
 지구 질량 행성·태양·1 AU 기준 약 1.6조 년이고 거리의 6제곱에 비례합니다. Q·k₂ 불확실성이 10배쯤이라 나이의 1/10~10배는 열어 둡니다. */
 const R=Math.pow(p.mass,0.28);const t=1.6e12*Math.pow(p.a,6)*(p.mass/(R*R*R))/(st.mass*st.mass);const ag=(age!=null?age:st.age0)*1e9;
 return {t,age:ag,Porb:Math.sqrt(Math.pow(p.a,3)/st.mass)*8766,zone:t<ag/10?'forced':t>ag*10?'never':'free'};};
// 전 지구 기후: 위도 32띠 에너지 균형 모형(phys.js). 복사는 HEXTOR의 복사–대류 계산표를 씁니다
E.globalClimate=function(o){const r=PH.climate(o);r.tau=Math.max(0,(Math.pow(r.Ts/Math.max(1,r.Teq),4)-1)/0.75);return r;};
/* CO₂ 이용 효율. 바다: CO₂ 농축 장치가 있는 플랑크톤이라 반포화 농도가 낮습니다(지금 0.89 — 바다 생산을 막는 것은 주로 영양분).
 육지: 루비스코의 CO₂ 고정과 산소가 일으키는 광호흡의 경쟁(Farquhar 외 1980) — 산소가 많을수록 손해입니다. 아주 낮은 CO₂는 C4형 농축이 바닥을 받칩니다 */
function co2Sea(s){const c=s.atm.CO2;return c/(c+5e-5);}
function co2Land(s){const c=s.atm.CO2,O=s.atm.O2,ci=0.7*c,gs=4.3e-5*O/0.21,km=2.72e-4*(1+O/0.165);return Math.max(0.55*c/(c+3e-5)/* C₄ 식물 */,Math.min(1.1,2.2*Math.max(0,ci-gs)/(ci+km)));}

/* ---------- 지형 노이즈 ---------- */
function noiseField(W,H,rng,octs){
 const out=new Float32Array(W*H);let amp=1,tot=0;
 for(const n of octs){const nx=n,ny=Math.max(2,Math.round(n/2))+1;const lat=new Float32Array(nx*ny);for(let i=0;i<lat.length;i++)lat[i]=rng();
  for(let y=0;y<H;y++){const fy=y/(H-1)*(ny-1);const y0=Math.min(ny-2,Math.floor(fy));let ty=fy-y0;ty=ty*ty*(3-2*ty);
   for(let x=0;x<W;x++){const fx=x/W*nx;const xf=Math.floor(fx);const x0=xf%nx,x1=(x0+1)%nx;let tx=fx-xf;tx=tx*tx*(3-2*tx);
    const a=lat[y0*nx+x0],b=lat[y0*nx+x1],c=lat[(y0+1)*nx+x0],d=lat[(y0+1)*nx+x1];
    out[y*W+x]+=amp*lerp(lerp(a,b,tx),lerp(c,d,tx),ty);}}
  tot+=amp;amp*=0.5;}
 for(let i=0;i<out.length;i++)out[i]/=tot;return out;
}

/* ---------- 표현형 ---------- */
function pheno(g,s){
 const V=decode(g);
 const p={V};
 p.wP=V.photo;p.wC=V.chemo;p.wH=V.hetero;
 p.ls=Math.log10(V.size);
 p.euk=V.cell_i===1;
 p.multi=p.euk?V.multicell:Math.min(V.multicell,0.35);
 const needM=clamp((p.ls+4)/4.5,0,1);
 p.mDef=Math.max(0,needM-p.multi)+(p.euk?0:Math.max(0,p.ls+4.7)*0.8);
 p.neural=Math.min(V.neural,p.multi);
 p.thermo=V.thermo*clamp((p.ls+3)/2,0,1);
 p.ttol=V.ttol+p.thermo*28+8*p.neural; // 뇌: 그늘·굴을 찾는 행동적 체온 조절
 p.homeo=p.euk?0.12+0.25*p.multi:0.2; // 원핵생물은 극한 환경 내성이 높다 // 다세포: 몸속 환경 유지(항상성)
 p.tall=clamp((p.ls+4)/4.5,0,1.4)*p.multi; // 키: 빛 경쟁
 p.forage=1+0.45*p.neural+0.2*V.sensing+0.5*p.neural*V.social; // 사회적 뇌: 무리 협동·지식 전수는 똑똑할수록 효과가 크다 // 뇌·감각: 먹이 찾기
 const m=V.repro;const has=b=>(m>>b)&1;
 p.fis=has(0);p.bud=has(1);p.spore=has(2);p.parth=has(3);p.ext=has(4);p.int=has(5);p.herm=has(6);
 p.asex=p.fis||p.bud||p.spore||p.parth;p.sex=p.ext||p.int;
 if(!p.asex&&!p.sex){p.fis=1;p.asex=1;}
 p.sexUse=p.sex?(p.asex?0.5:1):0;
 p.dorm=Math.min(1,V.dormancy+(p.spore?0.2:0));
 p.disp=Math.min(1.3,V.dispersal+(p.spore?0.25:0)+(p.ext?0.1:0));
 const aer=V.aerobic_i;p.aerT=aer;p.aer=V.aerobic;
 const skel=V.skeleton_i;p.skelT=skel;p.skel=V.skeleton;
 const fK=Math.pow(V.size/1e-6,-0.06);
 p.cost=(0.034+0.024*V.armor+[0,0.008,0.024,0.02][skel]+0.028*V.motility+0.02*V.sensing+0.065*Math.pow(p.neural,1.5)+0.05*p.thermo
  +0.022*V.toxin+0.012*V.camo+0.008*V.social+0.02*V.parental+0.01*V.o2tol+0.014*V.radres+0.008*V.storage
  +0.012*p.multi+0.016*(V.ttol/60)+0.026*V.growth+0.008*V.dispersal+0.004*V.oxygenic+(aer===1?0.006:0)+(p.euk?0.014:0)
  +0.045*(1-(p.wP*p.wP+p.wC*p.wC+p.wH*p.wH))/* 여러 영양 방식을 함께 유지하는 비용 */+0.004*popc(m)+(p.sex?0.012:0)+(p.int?0.01:0)+0.5*p.mDef+0.006)*fK;
 p.gain=0.55+0.9*V.growth+(p.euk?0:0.08);
 p.gainMul=p.gain*(1-0.25*p.dorm)*fK; // 클라이버 법칙: 몸이 크면 단위 무게당 유지비와 섭취가 함께 줄어든다
 p.Bmax=2.6+5*V.storage+1.5*p.multi;
 p.pig=clamp(Math.round((V.pigment-380)/720*255),0,255);
 // 380~1100 nm 밖: 1100 nm보다 긴 빛은 광화학 반응을 일으킬 에너지가 모자라고, 380 nm보다 짧은 자외선은 별빛에 적고 색소를 망가뜨린다
 p.pigF=V.pigment>1100?Math.exp(-(V.pigment-1100)/60):V.pigment<380?Math.exp(-(380-V.pigment)/35):1;p.zi=Math.round(V.depth*(ZL-1));
 const genY=0.008*Math.pow(V.size/1e-6,0.5)*Math.pow(10,1-2*V.maturity)*Math.exp(clamp(7543*(1/V.topt-1/293),-3,3)); // 세대: 1 µm ≈ 며칠, 1 m ≈ 10년(Bonner 1965). 온도 의존은 대사 이론의 활성화 에너지 0.65 eV(Gillooly 외 2001)
 p.genY=genY;
 const gpt=s.cfg.tick/genY;
 p.sigma=Math.min(0.6,0.036*Math.sqrt(V.mutrate/1e-8)*clamp(Math.log10(gpt+1)/9,0.15,1.3)*s.cfg.evo);
 p.mutLoad=Math.max(0,Math.log10(V.mutrate/1e-7))*0.03+Math.max(0,Math.log10(V.mutrate/1e-6))*0.18; // 오류 문턱(아이겐): 너무 높으면 유전 정보가 무너진다
 let rep=0.1+0.32*V.growth+0.14*Math.log10(V.fecund)/4;
 if(p.fis)rep+=V.size<1e-4?0.1:-0.05;
 if(p.bud)rep+=0.04;
 if(!p.euk)rep+=0.08; // 원핵생물은 훨씬 빨리 불어난다
 if(p.multi>0.5&&!p.bud&&!p.parth&&!p.sex)rep*=0.5;
 p.repro=clamp(rep,0.02,0.9);
 p.infant=0.32*Math.log10(V.fecund)/4*(1-V.parental)*(p.int?0.6:1);
 p.offFrac=0.4+0.15*V.parental;
 p.pred=p.wH*V.aggress;
 p.atk=p.pred*(0.45+0.6*V.motility+0.45*V.sensing+0.8*p.neural)*(1+0.3*p.multi)*(p.euk?1:0.35); // 통째로 삼키는 포식(식세포 작용)은 진핵세포의 능력
 p.def=0.5*V.armor+(skel===2?0.25:0)+0.6*V.toxin+0.45*V.camo+0.35*V.motility*V.sensing+0.25*V.social+0.15*p.dorm+0.3*p.neural;
 p.move=0.02+0.28*V.motility;
 p.detr=p.wH*(1-0.7*V.aggress);
 p.disease=p.sex?0.2:1;
 p.mito=p.euk&&p.aerT>0?1.35:1;
 // 새 형질: 질소 고정·순환계·건조 내성·수평 유전자 전달·계절 이동
 p.nfixG=V.nfix*(p.wP+p.wC); // 스스로 양분을 만드는 생산자만 질소가 성장의 걸림돌이다
 p.vasc=V.vasc*(p.euk?1:0)*clamp((p.multi-0.3)/0.4,0,1);p.o2cap=1+0.6*p.vasc;p.tall*=1+0.35*p.vasc; // 확산 한계(~1 mm)를 넘는 산소 공급, 식물은 관다발로 키↑
 p.dry=Math.max(V.dryTol,0.6*p.dorm);
 p.hgtP=V.hgt*(p.euk?0.15:1);p.sigma=Math.min(0.6,p.sigma*(1+0.6*p.hgtP));
 p.migr=V.migrate*V.motility*clamp((p.ls+3)/2,0,1);
 p.cost+=(0.02*V.nfix/* N₂ 하나에 ATP 16개 */+0.016*V.vasc*p.multi+0.01*V.dryTol+0.006*V.hgt+0.012*V.migrate)*fK; // 미토콘드리아: 진핵세포의 산소 호흡 효율
 return p;
}
E.pheno=pheno;

/* ---------- 환경 스트레스 ---------- */
const SNAMES={hab:'Habitat (water/land) mismatch',temp:'Temperature',ph:'pH',salt:'Salinity',rad:'Radiation & UV',oxy:'Oxygen toxicity',o2need:'Lack of oxygen (large body)',grav:'Gravity (weak skeleton)',size:'Cell structure too simple for body size',eux:'Ocean euxinia (hydrogen sulfide poisoning)',anox:'Ocean oxygen depletion',dry:'Desiccation (continental interior)'};
E.SNAMES=SNAMES;
function stressAt(p,s,c,parts){
 const V=p.V,C=s.cell;
 const ocean=C.ocean[c]===1;
 let S=0,v;
 const coast=!ocean&&C.coast[c]&&!s.evap;
 v=ocean?Math.max(0,V.habitat-0.5)*2.6:Math.max(0,(coast?(s.coastThr||0.22):0.55)-V.habitat)*3.2;S+=v;if(parts)parts.hab=v;
 let T,rng;
 if(ocean){T=Math.max(271.3,lerp(C.T[c],C.Tdeep[c],V.depth));rng=C.rng[c]*(1-0.85*V.depth);}else{T=C.T[c];rng=C.rng[c];} // 얼음 밑 바닷물은 어는점(−1.9°C)에 머뭅니다
 if(p.migr)rng*=1-0.6*p.migr; // 계절 이동: 혹독한 철은 다른 곳에서 보냅니다
 {const d=T-V.topt;v=Math.max(0,Math.abs(d)+0.35*rng-p.ttol)/(d>0?7:11)*(1-p.homeo);} // 더운 쪽이 더 가파릅니다: 효소는 추우면 느려지지만 더우면 풀립니다
 if(!ocean&&T>s.clim.Tb)v+=4;
 {const hot=T+0.25*rng,cold=T+0.4*rng;if(hot>395)v+=(hot-395)/6; // 지금까지 알려진 생명의 한계 122°C(Takai 외 2008)
  if(p.euk&&hot>335)v+=(hot-335)/8; // 진핵세포는 약 60°C 이상에서 못 삽니다
  if(p.multi>0.5&&hot>322)v+=(hot-322)/8*(1-0.4*p.thermo); // 다세포 동식물은 약 50°C
  if(cold<256)v+=(256-cold)/8*(1-0.6*p.thermo);} // 여름에도 −17°C를 못 넘으면 액체 물이 없어 자라지 못합니다
 S+=v;if(parts)parts.temp=v;
 const pH=ocean?(s.seaPH==null?s.p.ph:s.seaPH)-0.6*s.fx.acid:C.soil[c];
 v=Math.max(0,Math.abs(pH-V.phopt)-1.4)/1.3*(1-p.homeo);S+=v;if(parts)parts.ph=v;
 const sal=ocean?s.p.salinity:coast?s.p.salinity*0.5:2;const win=12+0.35*V.saltopt;
 v=Math.max(0,Math.abs(sal-V.saltopt)-win)/win*1.2*(1-p.homeo);S+=v;if(parts)parts.salt=v;
 const uv=s.rad.uv*(ocean?Math.exp(-5*(0.12+V.depth)):1)*(1-0.4*V.armor);
 const part=s.rad.part*(ocean?0.25:1);
 v=Math.max(0,uv+part-V.radres*1.5-0.12)*1.1;S+=v;if(parts)parts.rad=v;
 const tolA=p.aerT===2?1:p.aerT===1?0.6:0;
 v=s.rad.o2s*(1-V.o2tol)*(1-tolA)*1.6;S+=v;if(parts)parts.oxy=v;
 const need=clamp((p.ls+3.3)/4.3,0,1.2)*(0.35+0.65*Math.max(p.wH,V.motility));
 v=Math.max(0,need-p.aer*s.rad.o2a*1.05*(p.o2cap||1))*2.2;
 if(p.multi>0.4){const act=Math.max(p.wH,V.motility);v+=Math.max(0,p.ls+2.3-0.5*Math.log10(Math.max(1e-6,s.atm.O2)/0.21)-3.5*(p.vasc||0))*0.45*act;} // 피크 확산: 순환계가 없으면 산소가 스미는 두께가 √O₂에 비례해 얇아집니다
 S+=v;if(parts)parts.o2need=v;
 v=ocean?0:Math.max(0,(p.ls+Math.log10(s.pb.g)+2.2)/3-p.skel-0.25)*1.6; // 뼈가 견디는 크기는 중력에 반비례합니다(갈릴레이의 제곱–세제곱 법칙)
 if(p.skelT===2)v+=Math.max(0,p.ls+0.5)*1.2; // 외골격의 크기 한계(탈피)
 S+=v;if(parts)parts.grav=v;
 if(!ocean){const ar=s.evap?1:C.arid[c]*(1-0.35*C.hum[c]);v=ar*0.75*(1-(p.dry||0));S+=v;if(parts)parts.dry=v;} // 대륙 안쪽은 메마르고, 흙이 물을 붙잡는다
 v=p.mDef*2;S+=v;if(parts)parts.size=v;
 if(s.fx.anox>0.01&&ocean&&p.aer>0){v=s.fx.anox*p.aer*(0.4+V.depth)*1.6;S+=v;if(parts)parts.anox=v;}
 {const e=s.tip?s.tip.eux.e:0;if(e>0.01&&p.aer>0){v=e*p.aer*(ocean?0.12+1.9*Math.max(0,V.depth-0.12):0.05)/* 황화수소는 깊은 물과 빛이 닿는 층의 아래쪽에 차고, 공기와 맞닿은 겉물은 산소가 남습니다 */;S+=v;if(parts)parts.eux=v;}}
 S+=p.mutLoad;
 S*=1-0.25*p.neural; // 영리한 동물은 위험한 곳을 피하고 피난처를 찾는다
 return Math.exp(-S);
}
E.stressAt=stressAt;

/* ---------- 초기화 ---------- */
const HW=768,HH=384;let _topo=null;
E.init=function(cfg,opts){
 opts=opts||{};
 const s={cfg:cfg.sim,st:cfg.star,p:Object.assign({},cfg.planet),seedG:cfg.genome};
 s.rng=mulberry(cfg.sim.seed>>>0||1);
 const W=s.W=64,H=s.H=32,N=W*H;
 s.t=0;s.years=0;s.events=[];s.newEv=[];s.ms={};s.hist=[];s.histEvery=5;s.over=null;s.sel=[];
 s.power=cfg.sim.power?100:0;s.score=0;s.ach={};s.era='';s.anim=[];s.civ=null;
 s.starB=E.starBase(cfg.star.mass,cfg.star.metal);
 s.pb=E.planetBasic(cfg.planet);
 {// 부분 압력 = 비율 × 총 기압. 비율 합이 100%를 넘는 옛 설정은 비례로 줄여 합을 100%로 맞춘다(나머지는 질소)
  const P0=cfg.planet.pres,gs=cfg.planet.co2+cfg.planet.ch4+cfg.planet.o2,gf=gs>100?100/gs:1;
  s.atm={N2:Math.max(0,P0*(1-gs*gf/100)),CO2:P0*cfg.planet.co2*gf/100,CH4:P0*cfg.planet.ch4*gf/100,O2:P0*cfg.planet.o2*gf/100,H2O:0};}
 s.live={volc:cfg.planet.volc,mag:cfg.planet.mag,cloud:cfg.planet.cloud};
 // 사건 효과(서서히 사라짐)
 s.fx={dust:0,cold:0,uv:0,mag:0,anox:0,acid:0,heat:0,bloom:0,mild:0,evo:0,shield:0,vent:0};
 s.flareNow=0;s.evap=false;s.engulfed=false;
 // 지형: 고해상도 높이 → 시뮬 칸은 블록 평균
 if(!_topo||_topo.seed!==cfg.sim.seed>>>0){const r2=mulberry((cfg.sim.seed>>>0)*7+13);const hi=noiseField(HW,HH,r2,[4,8,16,32,64,128]);
  _topo={seed:cfg.sim.seed>>>0,hi,vent:noiseField(W,H,r2,[6,12,24]),soil:noiseField(W,H,r2,[5,10]),sorted:Array.from(hi.filter((_,i)=>i%7===0)).sort((a,b)=>a-b)};} // 같은 시드의 지형은 다시 계산하지 않습니다
 const hi=_topo.hi,vent=_topo.vent,soil=_topo.soil,sortedHi=_topo.sorted;
 const seaLvl=cfg.planet.ocean>=100?2:cfg.planet.ocean<=0?-1:sortedHi[Math.floor(cfg.planet.ocean/100*(sortedHi.length-1))];
 s.hi={W:HW,H:HH,e:hi,sea:seaLvl};
 const bx=HW/W,by=HH/H;
 const elev=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let sum=0;for(let j=0;j<by;j++)for(let i=0;i<bx;i++)sum+=hi[(y*by+j)*HW+x*bx+i];elev[y*W+x]=sum/(bx*by);}
 const vs=Array.from(vent).sort((a,b)=>a-b);const vThr=vs[Math.floor(N*0.92)],hThr=vs[Math.floor(N*0.975)];
 const C=s.cell={ocean:new Uint8Array(N),elev:new Float32Array(N),chem:new Float32Array(N),soil:new Float32Array(N),hum:new Float32Array(N),T:new Float32Array(N),Tdeep:new Float32Array(N),rng:new Float32Array(N),q:new Float32Array(N),light:new Float32Array(N),ice:new Uint8Array(N),area:new Float32Array(N),capP:new Float32Array(N),coast:new Uint8Array(N),capC:new Float32Array(N),D:new Float32Array(N),arid:new Float32Array(N),npp:new Float32Array(N).fill(1),lat:new Float32Array(N),lon:new Float32Array(N)};
 s.seaLvl=seaLvl;
 const metal=Math.pow(10,cfg.star.metal*0.5);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;
  const lat=90-(y+0.5)/H*180;C.lat[c]=lat;C.lon[c]=(x+0.5)/W*360-180;C.area[c]=Math.cos(lat*Math.PI/180);
  const e=elev[c];
  if(e<seaLvl){C.ocean[c]=1;C.elev[c]=-(seaLvl-e)/Math.max(0.05,seaLvl)*5;}else{C.elev[c]=(e-seaLvl)/Math.max(0.05,1-seaLvl)*5;}
  const vv=vent[c];let ch=0;
  if(C.ocean[c]){ch=0.03;if(vv>vThr)ch+=(vv-vThr)/(1-vThr)*1.6+0.25;}else if(vv>hThr)ch=(vv-hThr)/(1-hThr)*0.8+0.1;
  C.chem[c]=ch*metal;C.soil[c]=5+soil[c]*4;
 }
 {const c2=new Float32Array(C.chem);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;if(!C.ocean[c])continue;let m=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const yy=y+dy;if(yy<0||yy>=H)continue;const cc=yy*W+(x+dx+W)%W;const f=Math.max(Math.abs(dx),Math.abs(dy))===1?0.4:0.15;if(C.chem[cc]*f>m)m=C.chem[cc]*f;}c2[c]=Math.max(C.chem[c],m);}C.chem.set(c2);}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;if(C.ocean[c])continue;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy;if(yy<0||yy>=H)continue;if(C.ocean[yy*W+(x+dx+W)%W])C.coast[c]=1;}}
 s.oceanFrac=0;let at=0;for(let c=0;c<N;c++){at+=C.area[c];if(C.ocean[c])s.oceanFrac+=C.area[c];}s.oceanFrac/=at;s.areaTot=at;
 {// 바다까지의 거리(칸): 대륙 안쪽일수록 건조하다
  const dist=C.dist=new Uint8Array(N).fill(255);const q=[];for(let c=0;c<N;c++)if(C.ocean[c]){dist[c]=0;q.push(c);}
  for(let h=0;h<q.length;h++){const c=q[h],x=c%W,y=(c/W)|0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+d[1];if(yy<0||yy>=H)continue;const cc=yy*W+(x+d[0]+W)%W;if(dist[cc]>dist[c]+1){dist[cc]=dist[c]+1;q.push(cc);}}}}
 {const pl=cfg.planet;
  s.tide=clamp(pl.moon==null?1:+pl.moon,0,20);s.coastThr=0.22+0.06*clamp(1-s.tide,0,1)-0.02*clamp(s.tide-1,0,1.5);s.tideRng=1+0.2*clamp(1-s.tide,0,1); // 조간대가 넓으면 해안 적응이 쉽고, 위성이 없으면 자전축이 요동친다
  s.phos=pl.phos==null?2:+pl.phos;s.phF=0.25+0.75*(s.phos/(s.phos+0.5))/0.8; // 모노 식: 인산염 2 µM에서 1(재활용·풍화로 바닥은 있다)
  s.fe=pl.iron==null?50:+pl.iron;s.feF=0.85+0.15*Math.log10(1+s.fe)/Math.log10(51);s.fePool=pl.o2>0.3?0:3*Math.min(3,s.fe/50);s.feDone=s.fePool<1e-4; // 녹은 철이 산소를 먼저 흡수한다(bar 환산)
  s.sed=pl.o2>0.3?0.15:0.3;s.moist=0;s.ch40=s.atm.CH4;s.o20=s.atm.O2;s.co20=s.atm.CO2;s.b={Fb:0,Fr:0,Fw:0,W:0,F:0,esc:0};}
 s.agents=[];s.species=[];s.alive=[];
 s.rad={uv:0,part:0,o2s:0,o2a:0};
 s.starAge=cfg.star.age0;
 updateClimate(s,true);
 s.humMean=0;s.reg={refuge:0,jc:0,rec:0.5,nut:1,bw:1};
 s.tip={goe:{done:cfg.planet.o2>0.3,y:null},eux:{on:false,e:0,D:0,y:null,n:0,armed:false},col:{on:false,R:0,armed:false,Smax:1,y:null,n:0},soil:{gf:0,peak:0,state:'none',y:null,n:0}};s.Tbase=s.clim.Ts;
 s.wNorm=1;s.wNorm=degas(s)/Math.max(1e-9,weathF(s,s.atm.CO2)); // 시작 상태를 탄소 순환의 정상 상태로 봅니다(이 행성의 풍화되기 쉬운 정도가 정해집니다)
 // 첫 생명
 const g0=normShare(new Float32Array(cfg.genome));
 const root=newSpecies(s,null,g0);
 const ph=pheno(g0,s);
 const cands=[];const mode=cfg.sim.start;
 for(let c=0;c<N;c++){let ok=true;
  if(mode==='vent')ok=C.ocean[c]&&C.chem[c]>0.3;else if(mode==='shallow')ok=C.ocean[c]&&C.elev[c]>-1.5;else if(mode==='deep')ok=C.ocean[c]&&C.elev[c]<-2.5;else if(mode==='land')ok=!C.ocean[c];
  if(ok)cands.push(c);}
 if(!cands.length)for(let c=0;c<N;c++)cands.push(c);
 const sc=cands.map(c=>[c,stressAt(ph,s,c)*(0.3+energyAt(ph,s,c))+s.rng()*0.02]);sc.sort((a,b)=>b[1]-a[1]);
 const picks=sc.slice(0,Math.max(3,Math.min(sc.length,cfg.sim.seeds*2))).map(a=>a[0]);
 s.startCell=picks[0];
 if(!opts.noLife){
  for(let i=0;i<cfg.sim.seeds;i++){const c=picks[i%picks.length];addAgent(s,new Float32Array(g0),root,c,1.2,ph);}
  root.n=s.agents.length;
  logEv(s,'birth','First life — '+root.name+': '+cfg.sim.seeds+' populations began in the '+placeName(s,picks[0])+'');
 }
 s.recentPeak=s.agents.length;
 record(s);
 return s;
};
function placeName(s,c){const C=s.cell;if(!C.ocean[c])return C.chem[c]>0.1?'land hot spring':C.coast[c]?'coast':'land';if(C.chem[c]>0.3)return 'hydrothermal vent';return C.elev[c]>-1.5?'shallow sea':'deep sea';}
E.placeName=placeName;
function aqL(s,p){return s.pig.aq[p.pig*ZL+p.zi]*(p.pigF==null?1:p.pigF);}
function ventIR(s,p,c){const ch=s.cell.chem[c];return ch>0.2?ch*0.5*clamp((p.V.pigment-700)/250,0,1)*p.V.depth:0;}
function energyAt(p,s,c){const C=s.cell;const ocean=C.ocean[c];const lp=ocean?C.light[c]*aqL(s,p)*(C.ice[c]?0.15:1)+ventIR(s,p,c):C.light[c]*s.pig.land[p.pig]*(p.pigF==null?1:p.pigF);
 const ch=C.chem[c]*(ocean?0.3+0.7*p.V.depth:0.5);return p.wP*lp+p.wC*ch+p.wH*0.03;}
E.energyAt=energyAt;
function addAgent(s,g,sp,c,B,ph,sel){const a={g,sp:sp.id,c,B,ph:ph||pheno(g,s),jx:s.rng(),jy:s.rng(),via:1,sel:sel==null?-1:sel};s.agents.push(a);return a;}

/* ---------- 종 ---------- */
const SYL=['ar','bel','cor','den','eth','fu','gal','hy','ix','jor','kal','lum','mor','nax','or','pyr','quin','rho','syl','ther','ul','vor','xen','yr','zo','cha','phy','gno','thra','sel','dro','mer','tal','cyn','os','pel','bry','gla','ven','rax','mi','ta','ne','ko','sa','lu','ri','be','do','ga'];
const EPI={thermo:['thermophilus','caldarius','ignitus','fervens'],cryo:['cryophilus','glacialis','frigidus','nivalis'],photo:['phototrophus','lucidus','solaris','heliophilus'],chemo:['chemolithus','abyssalis','sulfuricus','profundus'],pred:['rapax','ferox','venator','vorax'],big:['gigas','maximus','titanicus','colossus'],land:['terrestris','arenicola','montanus','campestris'],acid:['acidophilus','acerbus'],halo:['halophilus','salinus'],smart:['sapiens','sagax','prudens'],tox:['venenatus','toxicus'],soc:['socialis','gregarius']};
function genusName(r){let n='';const k=2+(r()<0.5?1:0);for(let i=0;i<k;i++)n+=SYL[Math.floor(r()*SYL.length)];n=n.replace(/(.)\1\1/g,'$1$1');const end=['us','a','ia','on','ella','ites','ax','or','um','is'][Math.floor(r()*10)];return n[0].toUpperCase()+n.slice(1)+end;}
function epithet(r,V){const p=[];
 if(V.neural>0.8&&V.multicell>0.6)p.push('smart');if(V.topt>335)p.push('thermo');if(V.topt<260)p.push('cryo');if(V.size>2)p.push('big');
 if(V.hetero>0.5&&V.aggress>0.55)p.push('pred');if(V.habitat>0.6)p.push('land');if(V.phopt<4)p.push('acid');if(V.saltopt>120)p.push('halo');if(V.toxin>0.6)p.push('tox');if(V.social>0.7)p.push('soc');
 if(V.photo>0.6)p.push('photo');if(V.chemo>0.6)p.push('chemo');
 if(p.length&&r()<0.35){const a=EPI[p[Math.floor(r()*p.length)]];return a[Math.floor(r()*a.length)];}
 let n='';for(let i=0;i<2;i++)n+=SYL[Math.floor(r()*SYL.length)];return n+['i','ensis','us','a','ae','oides','ii'][Math.floor(r()*7)];}
function newSpecies(s,parent,g,custom){
 const id=s.species.length;const V=decode(g);
 let genus,gid;
 if(!parent){genus=genusName(s.rng);gid=id;}
 else{const gs=s.species[parent.gid];const d=gdist(g,gs.ref);if(d>s.cfg.spec*2.6){genus=genusName(s.rng);gid=id;}else{genus=gs.genus;gid=parent.gid;}}
 const sp={id,parent:parent?parent.id:-1,gid,genus,ref:new Float32Array(g),born:s.t,bornY:s.years,died:-1,diedY:0,n:0,peak:0,hue:parent?((parent.hue+(s.rng()-0.5)*56)+360)%360:150,kids:0,h:[],eats:{},eatenBy:{},custom:custom||null};
 sp.name=genus+' '+epithet(s.rng,V);sp.desc=E.describe(V);sp.kind=E.kindOf(V);
 if(parent)parent.kids++;
 s.species.push(sp);s.alive.push(id);
 return sp;
}
E.spName=sp=>sp.custom||sp.name;
function gdist(a,b){let d=0;for(let i=0;i<NG;i++){const G=GENES[i];let x;
  if(G.mask){x=popc((toReal(i,a[i])^toReal(i,b[i])))/7*0.6;}else x=a[i]-b[i];
  const w=(i===GI.hue)?0.3:1;d+=w*x*x;}return Math.sqrt(d/NG);}
E.gdist=gdist;
// 생물 유형(목록 필터용): micro / plant / animal / colony
E.kindOf=function(V){const multi=V.multicell>0.45&&V.size>5e-5&&V.cell_i===1;if(!multi)return 'micro';if(V.photo>=0.5)return 'plant';if(V.chemo>=0.5)return 'colony';return 'animal';};
E.describe=function(V){
 const wP=V.photo,wC=V.chemo,wH=V.hetero;
 const multi=V.multicell>0.45&&V.size>5e-5&&V.cell_i===1;
 const land=V.habitat>0.55;
 const where=land?'Terrestrial':V.depth>0.65?'Deep-sea':'Shallow-water';
 let what;
 if(!multi){
  if(wP>=wC&&wP>=wH)what=V.oxygenic_i?'oxygenic photosynthetic microbe':'photosynthetic microbe';
  else if(wC>=wH)what='chemosynthetic microbe';
  else what=V.aggress>0.5?'predatory protist':'decomposer microbe';
 }else{
  if(wP>=0.5)what=land?(V.size>2?'giant plant form':V.size>0.05?'plant form':'moss form'):(V.size>0.5?'giant seaweed form':'seaweed form');
  else if(wC>=0.5)what='chemosynthetic colony';
  else if(V.neural>0.82)what='intelligent animal';
  else if(V.aggress>0.55)what=V.size>1?'large predator':V.size>0.01?'predator':'small predator';
  else if(wP>0.25)what='photosymbiotic animal';
  else what=V.motility<0.25?'filter-feeding animal':V.size>1?'large herbivore':'herbivorous/omnivorous animal';
 }
 return where+' '+what;
};
// 긴 설명 + 지구에서 비슷한 생물
E.longDesc=function(V){
 const multi=V.multicell>0.45&&V.size>5e-5&&V.cell_i===1;
 const land=V.habitat>0.55;const wP=V.photo,wC=V.chemo,wH=V.hetero;
 const where=land?(V.habitat>0.8?'land':'shore and land'):V.depth>0.65?'deep sea floor':V.depth>0.3?'mid-ocean':'ocean surface';
 const body=multi?'Multicellular':V.multicell>0.15?(V.cell_i?'Colonial eukaryotic':'Colonial prokaryotic'):V.cell_i?'Single-celled eukaryotic':'Single-celled prokaryotic (bacterial)';
 const main=wP>=wC&&wP>=wH?'p':wC>=wH?'c':'h';
 let eat=main==='p'?(V.oxygenic_i?'Makes food by water-splitting photosynthesis and releases oxygen':'Makes food by primitive photosynthesis using substances like hydrogen sulfide'):main==='c'?'Gets energy by oxidizing chemicals from hydrothermal vents':(V.aggress>0.5?'Hunts and eats other organisms':'Feeds by breaking down dead organisms and organic matter');
 const mix=[['Photosynthesis',wP],['Chemosynthesis',wC],['Ingestion',wH]].filter(x=>x[1]>0.2).map(x=>x[0]);
 if(mix.length>1)eat+=` (${mix.join('·')} — mixotrophic)`;
 const traits=[];
 if(V.aerobic_i===2)traits.push('Aerobic respiration');else if(V.aerobic_i===0)traits.push('Anaerobic, lives without oxygen');
 if(V.thermo_i===2&&V.size>1e-3)traits.push('Warm-blooded');
 if(V.toxin>0.5)traits.push('Toxic');if(V.camo>0.5)traits.push('Camouflage');if(V.social>0.6)traits.push('Group living');if(V.dormancy>0.6)traits.push('Dormancy');
 if(V.nfix>0.5)traits.push('Nitrogen fixation');if(V.dryTol>0.6)traits.push('Desiccation tolerance');if(V.vasc_i===2&&multi)traits.push('Closed circulation');else if(V.vasc_i===1&&multi)traits.push('Open circulation');if(V.migrate>0.5&&V.motility>0.3)traits.push('Seasonal migration');
 if(V.topt>335)traits.push('Prefers heat');if(V.topt<265)traits.push('Prefers cold');if(V.phopt<4.5)traits.push('Prefers acidity');if(V.saltopt>120)traits.push('Prefers high salinity');
 if(V.neural>0.7&&multi)traits.push('Developed brain');
 const rp=REPRO.filter((_,b)=>(V.repro>>b)&1);
 let an;
 if(!multi){an=main==='p'?(V.oxygenic_i?'cyanobacteria':'purple and green sulfur bacteria'):main==='c'?'methanogens and sulfur-oxidizing bacteria at vents':(V.aggress>0.5?(V.cell_i?'amoebae, paramecia':'predatory bacteria (Bdellovibrio)'):(V.cell_i?'yeasts, single-celled fungi':'decay bacteria'));
  if(V.multicell>0.15&&main==='p')an='Volvox, colonial cyanobacteria';}
 else if(main==='p')an=land?(V.size>2?'trees':V.size>0.05?'grasses, shrubs':'mosses'):(V.size>0.5?'kelp':'sea lettuce, green algae');
 else if(main==='c')an='vent tube worms and symbiotic bacterial mats';
 else{
  const sym=V.symmetry_i,sk=V.skeleton_i;
  if(sym===0)an='sponges';
  else if(sym===1)an=V.motility>0.3&&!land?'jellyfish':'starfish, sea anemones';
  else if(V.neural>0.82)an=land?'primates, crows':'octopuses, dolphins';
  else if(sk===2)an=land?(V.aggress>0.5?'spiders, mantises':'insects'):(V.aggress>0.5?'lobsters, horseshoe crabs':'shrimp, trilobites');
  else if(sk===3)an=land?(V.thermo_i===2?(V.aggress>0.5?'wolves, cats':'deer, cattle'):(V.aggress>0.5?'lizards, crocodiles':'tortoises, iguanas')):(V.aggress>0.5?'sharks, predatory fish':'herbivorous fish');
  else if(sk===1)an=land?'earthworms':'marine worms';
  else an=V.motility<0.25?'sea squirts, clams':'flatworms, slugs';
 }
 const size=V.size<1e-3?`${(V.size*1e6).toFixed(V.size<1e-5?1:0)} µm`:V.size<1e-2?`${(V.size*1e3).toFixed(1)} mm`:V.size<1?`${(V.size*100).toFixed(1)} cm`:`${V.size.toFixed(1)} m`;
 if(EN)return {text:`An organism of the ${where}, about ${size} in size. Body: ${body.toLowerCase()}. ${eat}.${traits.length?' Traits: '+traits.join(', ').toLowerCase()+'.':''} Reproduction: ${rp.join(', ').toLowerCase()}.`,analog:an};
 return {text:`${where} organism about ${size} in size, ${body}. ${eat}.${traits.length?' Traits: '+traits.join(', ')+'.':''} Reproduction: ${rp.join(', ')}.`,analog:an};
};

function logEv(s,kind,text,key){const e={t:s.t,y:s.years,kind,text,key};s.events.push(e);s.newEv.push(e);if(s.events.length>500)s.events.shift();}
E.logEv=logEv;

/* ---------- 기후 갱신 ---------- */
function updateClimate(s){
 const st=s.st,p=s.p,C=s.cell,W=s.W,H=s.H,N=W*H,fx=s.fx;
 s.star=E.starAt(s.starB,s.starAge);
 const star=s.star;
 if(star.R*0.00465>p.a&&!s.engulfed)s.engulfed=star.phase==='red giant'?'giant':'inside';
 if(star.phase==='white dwarf'&&!s.engulfed&&s.t>0&&p.a<1.1*Math.pow(s.starB.M,0.35))s.engulfed='giant'; // 거성의 최대 크기(태양 약 1 AU: Schröder & Smith 2008)는 한 단계보다 짧게 지나갑니다
 if(star.sn&&!s.snDone)s.snDone=true;
 const S=star.L/(p.a*p.a);s.S=S;
 const P=s.atm.N2+s.atm.CO2+s.atm.CH4+s.atm.O2+s.atm.H2O;s.P=P;
 const lock=p.lock>0.5;
 if(!s._oc||s._ock!==lock+'|'+s.evap){ // 띠마다 바다가 차지하는 비율(조석 고정이면 띠는 항성 직하점에서 잰 각도)
  const oc=new Float64Array(32),w=new Float64Array(32);if(!s._bd)s._bd=new Float32Array(N);
  for(let c=0;c<N;c++){const b=lock?Math.acos(clamp(Math.cos(C.lat[c]*Math.PI/180)*Math.cos(C.lon[c]*Math.PI/180),-1,1))/Math.PI*32-0.5:Math.floor(c/W);s._bd[c]=b;const k=clamp(Math.round(b),0,31);w[k]+=C.area[c];if(C.ocean[c])oc[k]+=C.area[c];}
  for(let k=0;k<32;k++)oc[k]=w[k]>0?oc[k]/w[k]:s.oceanFrac;s._oc=oc;s._ock=lock+'|'+s.evap;}
 const run=()=>E.globalClimate({S,P:s.P,pCO2:s.atm.CO2,pCH4:s.atm.CH4,pH2O:s.atm.H2O,cloud:s.live.cloud,oc:s.evap?null:s._oc,ocean:s.evap?0:s.oceanFrac,ecc:p.ecc,tilt:p.tilt,lock,rot:p.rot,g:s.pb.g,R:s.pb.R,Tstar:star.T,Porb:Math.sqrt(Math.pow(p.a,3)/st.mass)*8766,T:s.ebmT});
 let gc=run();s.ebmT=gc.T; // 앞 단계의 온도에서 이어 풀기 때문에 눈덩이 상태에는 이력(되돌리기 어려움)이 생깁니다
 const Tb=E.boilT(P);
 if(!s.evap&&s.oceanFrac>0.02&&(gc.runaway||gc.Ts>Tb-5||s.moist>=1)){const dry=s.moist>=1;s.evap=true;s.atm.H2O+=(dry?1:260)*s.oceanFrac*Math.pow(p.mass,0.5);s.P=P+s.atm.H2O;for(let c=0;c<N;c++)C.ocean[c]=0;logEv(s,'bad',dry?'Moist greenhouse — water vapour reached the hot stratosphere, was split by ultraviolet light, and the oceans were lost to space':'Runaway greenhouse — the oceans boiled away');s.ebmT=null;gc=run();s.ebmT=gc.T;}
 // 짧은 사건의 온도 변화: 바다는 열용량이 커서 육지보다 덜 변합니다(K–Pg 먼지 겨울 약 −26°C: Brugger 외 2017)
 const off=(1-0.7*(fx.mild||0)),tL=-26*fx.dust-6*fx.cold*off+5*fx.heat*off,tO=-9*fx.dust-5*fx.cold*off+4*fx.heat*off;
 s.clim={Ts:gc.Ts+tO*s.oceanFrac+tL*(1-s.oceanFrac),A:gc.A,tau:gc.tau,ice:gc.ice,Teq:gc.Teq,Tb,TsBase:gc.Ts,T:gc.T,runaway:gc.runaway};
 s.climC=s.atm.CO2; // 이 온도를 계산할 때의 CO₂(탄소 순환의 음적 풀이에 씁니다)
 const sqP=Math.sqrt(P);
 const tilt=p.tilt*Math.PI/180;
 if(!s._q||s._qk!==p.tilt+'|'+p.ecc+'|'+lock){
  const qm=new Float32Array(H),qx=new Float32Array(H),qn=new Float32Array(H);
  if(!lock)for(let y=0;y<H;y++){const phi=(90-(y+0.5)/H*180)*Math.PI/180;let sum=0,mx=0,mn=1e9;
   for(let k=0;k<24;k++){const L=k/24*2*Math.PI;const dec=Math.asin(Math.sin(tilt)*Math.sin(L));const ef=Math.pow(1+p.ecc*Math.cos(L),2)/Math.pow(1-p.ecc*p.ecc,2);
    const x=-Math.tan(phi)*Math.tan(dec);const h0=x>=1?0:x<=-1?Math.PI:Math.acos(x);
    const Q=ef/Math.PI*(h0*Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.sin(h0))*4;
    sum+=Q;if(Q>mx)mx=Q;if(Q<mn)mn=Q;}
   qm[y]=sum/24;qx[y]=mx;qn[y]=Math.max(0,mn);}
  for(let c=0;c<N;c++){let q;
   if(lock){const la=C.lat[c]*Math.PI/180,lo=C.lon[c]*Math.PI/180;const cz=Math.cos(la)*Math.cos(lo);q=cz>0?4*cz:0;}
   else q=qm[Math.floor(c/W)];
   C.q[c]=q;}
  s._q=1;s._qk=p.tilt+'|'+p.ecc+'|'+lock;
 }
 const Ts=s.clim.Ts,gT=gc.T,bd=s._bd;let minOT=1e9;
 const trans=Math.exp(-0.15*Math.pow(P,0.7))*(1-0.3*s.live.cloud)*(1-0.9*fx.dust);
 s.rad.trans=trans;
 for(let c=0;c<N;c++){const y=Math.floor(c/W);
  const b=bd[c],b0=clamp(Math.floor(b),0,31),b1=Math.min(31,b0+1),f=clamp(b-b0,0,1),oc=C.ocean[c];
  let T=gT[b0]*(1-f)+gT[b1]*f+(oc?tO:tL);
  const el=C.elev[c]>0?C.elev[c]:0;T-=6.5*Math.min(1,s.pb.g)*el*Math.min(1,P/0.05); // 고도 1 km마다 약 6.5°C
  C.T[c]=T;
  C.rng[c]=((oc?gc.ro[b0]:gc.rl[b0]+gc.dday)*(1-0.6*(fx.mild||0)))*(s.tideRng||1); // 한 해의 최고–최저 차이(땅은 일교차 포함)
  if(!oc){const pr=s.evap?0:PH.precip(C.lat[c],p.rot,Ts,T,C.dist[c]===255?40:C.dist[c],s.oceanFrac,lock,C.q[c]/4);C.arid[c]=clamp(1-pr/PH.pet(T)/0.65,0,1);C.npp[c]=clamp(PH.npp(T+0.15*C.rng[c],pr)/900,0.02,1.8);} // 건조 지수(강수/증발산 < 0.65: UNEP), 순생산(마이애미 모형)
  C.ice[c]=(C.ocean[c]&&T<271)?1:0;
  if(C.ocean[c]&&T<minOT)minOT=T;
  const x=S*C.q[c]*trans;C.light[c]=x/(0.35+x)*1.35;
 }
 const deepBase=s.evap?0:Math.max(273,Math.min(Math.max(273,Ts),Math.max(271.3,minOT<1e8?minOT:Ts)+2)); // 깊은 바다는 극지방에서 가라앉은 찬물
 for(let c=0;c<N;c++)C.Tdeep[c]=deepBase+48*Math.min(1.6,C.chem[c])*s.live.volc/1.2;
 const uvTop=S*(E.uvRel(star.T)+(st.flare+s.flareNow)*0.9);
 const oz=6*Math.pow(PH.ozone(s.atm.O2),0.55)*(1-0.6*fx.uv); // 산소 → 오존 기둥(WACCM6: Cooke 외 2022) → DNA가 받는 자외선
 s.rad.uv=Math.min(40,uvTop*Math.exp(-oz)*Math.exp(-0.25*sqP)*(1+2*fx.uv)*(1-0.75*(fx.shield||0)));
 const mshield=1-Math.exp(-1.5*s.live.mag*(1-0.9*fx.mag));
 s.rad.part=(0.25+(st.flare+s.flareNow)*1.4+3*fx.uv)*Math.sqrt(S)*(1-mshield)*Math.exp(-0.6*Math.sqrt(P/s.pb.g))*(1-0.75*(fx.shield||0));
 s.rad.o2s=Math.min(1,s.atm.O2/0.08);
 s.rad.o2a=s.atm.O2/(s.atm.O2+0.004);
 s.rad.mshield=mshield;
 s.seaPH=clamp(p.ph-0.5*Math.log10(Math.max(1e-7,s.atm.CO2)/Math.max(1e-7,s.co20==null?s.atm.CO2:s.co20)),0,14); // 바다 pH: CO₂가 10배가 되면 약 0.5 내려갑니다(탄산염 완충: Krissansen-Totton 외 2018)
 s.pig=E.pigTables(star.T);const vh=Math.pow(PH.heat(s.starAge)/PH.heat(st.age0),0.7); // 행성 내부가 식을수록 열수구도 약해집니다
 for(let c=0;c<N;c++){C.capP[c]=(C.light[c]*0.5*(C.ocean[c]&&C.ice[c]?0.15:1)+(C.ocean[c]&&C.chem[c]>0.2?C.chem[c]*0.08:0))*C.area[c]*(C.ocean[c]?1:C.npp[c]);C.capC[c]=C.chem[c]*0.55*C.area[c]*s.live.volc/1.2*vh;}
 {const pf=s.phF||1,lf=1+0.3*(pf-1),ff=s.feF||1;if(pf!==1||ff!==1)for(let c=0;c<N;c++){if(C.ocean[c]){C.capP[c]*=pf;C.capC[c]*=pf*ff;}else C.capP[c]*=lf;}} // 인산염이 생산의 상한, 녹은 철은 화학합성의 먹이
 {const bl=1+0.8*(fx.bloom||0),vt=1+1.5*(fx.vent||0);if(bl>1||vt>1)for(let c=0;c<N;c++){C.capP[c]*=bl;C.capC[c]*=bl*vt;}}
}
E.updateClimate=updateClimate;

/* ---------- 한 단계 ---------- */
/* 진핵세포의 탄생: 세균을 삼켜 미토콘드리아로 삼은 세포. 산소 호흡, 큰 세포, 삼켜 먹는 능력(식세포 작용)이 함께 옵니다 */
function endosym(g){const up=(k,v)=>{g[GI[k]]=Math.max(g[GI[k]],toNorm(GI[k],v));};up('size',2e-5);up('aerobic',1);up('o2tol',0.6);up('aggress',0.7);up('motility',0.4);up('multicell',0.1);if(g[GI.photo]<0.6){g[GI.hetero]+=0.6;normShare(g);}}
E.endosym=endosym;
E.GN={ox:300,oxL:35,can:25,red:0.007}; // 생태계가 성숙했을 때의 규격화 값
const EUK=0.02; // 진핵세포 후보 하나가 자리 잡을 확률(백만 년, 산소가 있을 때)
let head=null,nxt=null,sumP=null,sumC=null,sumH=null,cpE=null,ccE=null,lfill=null;const tmp=[];
E.step=function(s){
 if(s.over||s.pending)return;
 const C=s.cell,W=s.W,H=s.H,N=W*H,A=s.agents,n=A.length,r=s.rng,tk=s.cfg.tick/1e6;
 if(!head||head.length!==N){head=new Int32Array(N);sumP=new Float32Array(N);sumC=new Float32Array(N);sumH=new Float32Array(N);}
 if(!nxt||nxt.length<n)nxt=new Int32Array(Math.max(n*2,1024));
 head.fill(-1);sumP.fill(0);sumC.fill(0);sumH.fill(0);
 if(!cpE||cpE.length!==N){cpE=new Float32Array(N);ccE=new Float32Array(N);lfill=new Float32Array(N);}
 // 균형 ③ 영양분 재순환: 분해자가 죽은 유기물을 되돌릴수록 생산자가 쓸 영양분이 늘어난다. 붕괴 상태에선 순환이 끊긴다
 const nu=s.reg.nut*(s.tip.col.on?0.8:1);
 for(let c=0;c<N;c++){cpE[c]=C.capP[c]*nu*(C.ocean[c]?1:0.45+0.75*C.hum[c]);ccE[c]=C.capC[c]*nu;lfill[c]=0;}
 for(let i=0;i<n;i++){const c=A[i].c;nxt[i]=head[c];head[c]=i;}
 const co2S=co2Sea(s),co2L=co2Land(s);
 const pulse=0.25*Math.min(1,s.fx.dust+s.fx.uv+s.fx.anox+0.5*s.fx.acid+0.5*s.fx.heat); // 한 단계보다 짧은 재난은 그 단계에 충격으로 죽습니다
 const o2a=s.rad.o2a;
 const nN2=s.atm.N2/(s.atm.N2+0.05);
 // 인공 선택: 계통 평균
 const selM={};if(s.sel.length){for(const se of s.sel){se._s=0;se._n=0;}for(const a of A)if(a.sel>=0){const se=s.sel[a.sel];if(se&&se.on){se._s+=a.g[se.gi];se._n++;}}for(const se of s.sel)if(se._n){se.mean=se._s/se._n;selM[se.id]=se;}}
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,c=a.c,ocean=C.ocean[c];
  a.via=stressAt(p,s,c,null);
  const lp=ocean?C.light[c]*aqL(s,p)*(C.ice[c]?0.15:1)+ventIR(s,p,c):C.light[c]*s.pig.land[p.pig]*(p.pigF==null?1:p.pigF);
  a.dp=a.B*p.wP*lp*p.gainMul*0.7;a.dpw=a.dp*(1+1.5*p.tall*(ocean?0.35:1));
  a.dc=a.B*p.wC*(ocean?0.3+0.7*p.V.depth:0.5)*p.gainMul*0.7*(C.chem[c]>0?1:0);
  a.dh=a.B*p.detr*p.gainMul*0.5;
  sumP[c]+=a.dpw;sumC[c]+=a.dc;sumH[c]+=a.dh;}
 let gP=0,gPox=0,gPoxL=0,gCan=0,gAer=0,gTot=0,gDet=0,refN=0,refS=0,jcD=0;
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,c=a.c,V=p.V,ocean1=C.ocean[c]===1;
  const ap=a.dp>0?(sumP[c]>cpE[c]?Math.min(a.dp,cpE[c]*a.dpw/sumP[c]):a.dp):0;
  const ac=a.dc>0?a.dc*Math.min(1,ccE[c]/sumC[c]):0;
  const ah=a.dh>0?a.dh*Math.min(1,C.D[c]*0.6/sumH[c]):0;
  const effP=(0.55+0.45*V.oxygenic)*(ocean1?co2S:co2L);
  const aerF=p.aerT===2?0.2+2.2*o2a:p.aerT===1?Math.max(1,0.75*(0.2+2.2*o2a)):1;
  let sym=1;if(V.symbio>0.05){let j=head[c],k=0;while(j>=0&&k<6){const b=A[j];if(b.sp!==a.sp){const q=b.ph;if(Math.abs(q.wP-p.wP)+Math.abs(q.wH-p.wH)>0.8){sym=1+0.3*V.symbio;break;}}j=nxt[j];k++;}}
  let selF=1;if(a.sel>=0&&selM[a.sel]){const se=selM[a.sel];selF=clamp(1+se.str*se.dir*(a.g[se.gi]-se.mean)*8,0.35,1.8);}
  const nfx=p.nfixG>0.005?1+0.3*p.nfixG*nN2*(1-0.7*o2a*(1-0.6*p.multi))*(C.ocean[c]?Math.min(1.2,s.phF||1):1):1; // 질소 고정: 산소는 효소를 망가뜨리고, 인이 부족하면 소용이 적다
  const gain=((ap*effP+ac*0.9)*nfx+ah*(p.euk?0.8:1.05)*p.forage)*a.via*aerF*sym*selF*(o2a>0.3?p.mito:1);
  const stressed=a.via<0.5?1:0;
  const cost=p.cost*a.B*(1-0.45*p.dorm*stressed);
  const leak=0.02*a.B;
  a.B+=gain-cost-leak;if(a.B>p.Bmax)a.B=p.Bmax;
  C.D[c]+=leak-ah;if(C.D[c]<0)C.D[c]=0;
  gDet+=ah;if(!C.ocean[c])lfill[c]+=ap*effP*a.via;gP+=ap*effP*a.via;gPox+=ap*effP*a.via*V.oxygenic;if(!C.ocean[c])gPoxL+=ap*effP*a.via*V.oxygenic*(p.multi>0.5?1:0.15);gCan+=ac*a.via*(p.aerT===0?1:0.3);gAer+=gain*p.aer*o2a;gTot+=gain;
 }
 // 포식
 for(let c=0;c<N;c++){let j=head[c];if(j<0||nxt[j]<0)continue;tmp.length=0;while(j>=0){tmp.push(j);j=nxt[j];}
  const m=tmp.length;
  for(let u=0;u<m;u++){const a=A[tmp[u]];const p=a.ph;if(p.pred<0.08||a.B<0.15)continue;
   const b=A[tmp[(u+1+Math.floor(r()*(m-1)))%m]];if(b===a||b.B<0.1)continue;
   if(b.sp===a.sp&&r()>0.05)continue;
   const sr=Math.log10(b.ph.V.size/p.V.size);
   const packs=p.V.social>0.4?0.6*p.V.social:0;
   const graze=b.ph.wP>0.5; // 초식: 큰 식물도 한 입씩 뜯어 먹을 수 있다
   if(sr>0.5+packs*1.5&&!graze)continue;
   const def=b.ph.def+(graze?0:Math.max(0,sr)*1.0)-Math.max(0,-sr)*0.08;
   const nb=s.species[b.sp].n,fR=a.sp===b.sp?1:nb*nb/(nb*nb+9); // 균형 ① 드문 먹이는 찾기 어렵다(홀링 3형 반응)
   refN++;refS+=1-fR;
   const pr=0.62/(1+Math.exp(-(p.atk*(1+packs)-def)*5))*fR;
   if(r()<pr){const take=Math.min(b.B*0.6,a.B*0.8);b.B-=take;const aerF=p.aerT===2?0.2+2.2*o2a:p.aerT===1?Math.max(1,0.75*(0.2+2.2*o2a)):1;const eff=lerp(0.3,0.15,clamp((p.ls+5)/3,0,1))*Math.min(1.3,aerF)*Math.min(1.3,p.forage);a.B+=take*eff-take*b.ph.V.toxin*0.5;C.D[c]+=take*0.25;gTot+=take*eff; // 먹은 것이 몸이 되는 비율: 단세포 포식자 약 30%, 큰 동물 10~20%(Straile 1997)
    if(a.sp!==b.sp){const sa=s.species[a.sp],sb=s.species[b.sp];sa.eats[b.sp]=(sa.eats[b.sp]||0)+1;sb.eatenBy[a.sp]=(sb.eatenBy[a.sp]||0)+1;(sa.fl||(sa.fl={}))[b.sp]=(sa.fl[b.sp]||0)+take;}}
  }}
 // 사망·번식·이동
 const cap=s.cfg.cap;const capF=n>cap*0.8?Math.max(0.45,Math.pow(Math.max(0,(cap-n)/(cap*0.2)),2)):1;
 const pEuk=Math.min(1,EUK*tk*(0.03+s.atm.O2/(s.atm.O2+0.0015)));
 const out=[];const born=[];const dead={};
 const jcK=0.04*Math.min(1,(s.alive.length-1)/4); // 균형 ② 흔한 종일수록 전용 병원체·천적이 따라붙는다(얀젠–코넬 효과)
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,V=p.V;
  let die=a.B<0.08;
  if(!die&&r()<(1-a.via)*(0.22+pulse)*(1-0.6*p.dorm))die=true;
  if(!die&&r()<0.002)die=true;
  if(!die&&jcK>0){const sh=s.species[a.sp].n/n;if(sh>0.15&&r()<jcK*(sh-0.15)*(a.civ?0.3:1)){C.D[a.c]+=Math.max(0,a.B)*0.6;jcD++;continue;}}
  if(die){C.D[a.c]+=Math.max(0,a.B)*0.6;if(a.via<(a.B<0.08?0.3:0.6)){const parts={};stressAt(p,s,a.c,parts);let best='',bv=0;for(const k in parts)if(parts[k]>bv){bv=parts[k];best=k;}dead[best]=(dead[best]||0)+1;}else dead.energy=(dead.energy||0)+1;continue;}
  let same=0;{let j=head[a.c],k=0;while(j>=0&&k<8){if(A[j].sp===a.sp)same++;j=nxt[j];k++;}}
  if(same>1&&r()<0.012*(same-1)*p.disease)a.B*=0.5;
  // 번식
  if(a.B>1.3&&r()<p.repro*capF*(a.civ&&s.civ?1+0.35*s.civ.stage:1)){
   let g=null;
   const useSex=p.sexUse>0&&r()<p.sexUse;
   if(useSex){
    const ocean=C.ocean[a.c]||C.coast[a.c];
    if(!(p.ext&&!p.int&&!ocean)){
     let mate=null,j=head[a.c];while(j>=0){const b=A[j];if(b!==a&&b.sp===a.sp&&(p.herm||r()<0.6)){mate=b;break;}j=nxt[j];}
     if(!mate&&(V.motility>0.3||a.civ)){const x0=a.c%W,y0=Math.floor(a.c/W);for(let dy=-1;dy<=1&&!mate;dy++)for(let dx=-1;dx<=1&&!mate;dx++){const yy=y0+dy;if(yy<0||yy>=H||(!dx&&!dy))continue;let q=head[yy*W+(x0+dx+W)%W];while(q>=0){const b=A[q];if(b.sp===a.sp&&(p.herm||r()<0.6)){mate=b;break;}q=nxt[q];}}} // 돌아다니는 동물은 이웃 지역에서도 짝을 찾는다
     if(mate){g=new Float32Array(NG);for(let k=0;k<NG;k++)g[k]=r()<0.5?a.g[k]:mate.g[k];mutate(g,p.sigma*0.8*(1+2*s.fx.evo),r,s.cfg.evo*(1+2*s.fx.evo));}
    }
    if(!g&&p.asex){g=new Float32Array(a.g);mutate(g,p.sigma*(1+2*s.fx.evo),r,s.cfg.evo*(1+2*s.fx.evo));}
   }else{g=new Float32Array(a.g);mutate(g,p.sigma*(1+2*s.fx.evo),r,s.cfg.evo*(1+2*s.fx.evo));}
   if(g){
    if(p.hgtP>0.02&&r()<0.06*p.hgtP){let j=head[a.c];while(j>=0){const b=A[j];if(b.sp!==a.sp){const k=Math.floor(r()*NG);if(!GENES[k].share&&k!==GI.cell)g[k]=b.g[k];break;}j=nxt[j];}} // 수평 유전자 전달: 같은 곳 다른 종의 유전자 하나를 받는다
    if(p.euk)g[GI.cell]=1;else if(g[GI.cell]>=0.5){if(r()>pEuk)g[GI.cell]=0;else endosym(g);} // 진핵세포는 산소로 숨 쉬는 세균과의 공생(미토콘드리아)에서 단 한 번 생겼습니다: 매우 드물고 되돌아가지 않습니다
    const off=a.B*p.offFrac;a.B-=off;
    const inf=p.infant*(p.spore&&!C.ocean[a.c]?0.7:1);
    if(r()>inf){
     let c=a.c;const dist=Math.round(p.disp*3*r()+(r()<0.5?1:0));
     if(dist>0){let x=c%W,y=Math.floor(c/W);x=(x+Math.round((r()*2-1)*dist)+W)%W;y=clamp(y+Math.round((r()*2-1)*dist),0,H-1);c=y*W+x;}
     let sp=s.species[a.sp];
     if(gdist(g,sp.ref)>s.cfg.spec)sp=newSpecies(s,sp,g);
     born.push({g,sp,c,B:off,sel:a.sel,civ:a.civ});
    }
   }
  }
  if(r()<p.move){let best=a.c;
   const tries=V.sensing>0.25?3:1;let bs=V.sensing>0.25?a.via:-1;
   for(let t=0;t<tries;t++){let x=a.c%W,y=Math.floor(a.c/W);x=(x+(r()<0.5?-1:1)*(r()<0.7?1:0)+W)%W;y=clamp(y+(r()<0.5?-1:1)*(r()<0.6?1:0),0,H-1);const cc=y*W+x;
    if(tries===1){best=cc;break;}const v=stressAt(p,s,cc,null)*(0.5+energyAt(p,s,cc));if(v>bs){bs=v;best=cc;}}
   if(a.civ&&s.civ&&s.civ.landTry&&!C.ocean[a.c]&&C.ocean[best])best=a.c; // 육상 진화 시도 중: 밭을 일군 뭍을 떠나 물속으로 돌아가지 않습니다
   if(best!==a.c){a.c=best;a.jx=r();a.jy=r();}
  }
  out.push(a);
 }
 for(const b of born)out.push({g:b.g,sp:b.sp.id,c:b.c,B:b.B,ph:pheno(b.g,s),jx:r(),jy:r(),via:1,sel:b.sel,civ:b.civ});
 // 상한을 넘으면 가장 약한 개체군부터 밀려난다(출생을 막지 않아 자연선택이 계속된다)
 if(out.length>cap){const cnt=new Uint16Array(N);let pk=0;for(const a of out){cnt[a.c]++;if(!a.ph.euk)pk++;}const prot=pk<out.length*0.12?1:0;/* 미생물은 어디에나 있다: 점 하나가 개체군이라 수를 못 나타내므로 최소 몫을 보호 */const sc=out.map((a,i)=>[-cnt[a.c]*0.15+(a.via==null?1:a.via)*a.B/Math.sqrt(a.ph.Bmax)+(prot&&!a.ph.euk?1:0)+(a.civ?2:0)/* 문명은 다른 생물에게 밀려나지 않는다 */+(r()*0.05),i]);sc.sort((x,y)=>x[0]-y[0]);/* 붐비는 곳의 약한 개체군부터(경쟁은 지역적) */const drop=new Uint8Array(out.length);for(let k=0;k<out.length-cap;k++){drop[sc[k][1]]=1;const a=out[sc[k][1]];C.D[a.c]+=Math.max(0,a.B)*0.6;}
  const kept=[];for(let i=0;i<out.length;i++)if(!drop[i])kept.push(out[i]);out.length=0;for(const a of kept)out.push(a);}
 s.agents=out;
 let lost=0;for(let c=0;c<N;c++){lost+=C.D[c]*0.15;C.D[c]*=0.85;}
 {const R0=s.reg,rec=gDet/(gDet+lost+1e-9);R0.rec+=(rec-R0.rec)*0.3;R0.nut=0.8+0.4*R0.rec;R0.refuge+=((refN?refS/refN:0)-R0.refuge)*0.3;R0.jc+=(jcD/Math.max(1,n)-R0.jc)*0.3;R0.bw=1+1.5*s.humMean;}
 tipTick(s,lfill,tk);
 s.lastDead=dead;
 countSpecies(s);
 // 대기 화학
 const at=s.atm,volc=s.live.volc,hr=PH.heat(s.starAge),G=E.GN;
 /* 산소 수지(bar/백만 년). 지금 지구: 유기 탄소 매장 ≈ 10 Tmol O₂/년 = 0.057, 바다 몫은 약 3분의 1.
  산소는 유기물이 썩지 않고 묻힌 만큼만 남습니다. 소비: ① 화산·열수의 환원 기체 ② 땅에 드러난 옛 유기물·황철석의 산화(√O₂에 비례) */
 const capN=Math.max(0.3,s.cfg.cap/2200);let Fb=0.019*Math.min(1.5,gPox/capN/G.ox)+0.038*Math.min(1.4,gPoxL/capN/G.oxL);
 const Fr=G.red*volc*Math.pow(hr,1.5)*(0.6+0.4*Math.min(2,s.fe/50))*(s.tip.goe.done?0.75:1); // 산화된 뒤에는 오존층이 산소–메탄 반응을 늦춰 산소가 버팁니다(Goldblatt 외 2006)
 s.sed+=(1-s.sed)*(1-Math.exp(-tk/300)); // 퇴적암에 유기물이 쌓이는 데 약 3억 년
 const Kw=0.05*s.sed/Math.sqrt(0.21),eux0=0.012*s.tip.eux.e;
 if(s.bgO==null)s.bgO=s.o20>0.003?Fr+Kw*Math.sqrt(s.o20):0; // 산소가 있는 채로 시작하면, 그 산소를 지탱하던 광합성 생태계가 이미 있었다고 보고 약 10억 년에 걸쳐 새 생태계에 자리를 내줍니다
 s.FbS=s.FbS==null?Fb:s.FbS+(Fb-s.FbS)*(1-Math.exp(-tk/5)); // 바다 밑 퇴적은 짧은 충격을 약 500만 년에 걸쳐 고르게 합니다
 Fb=Math.max(s.FbS*(1+0.8*s.tip.eux.e)/* 산소 없는 바다에서는 유기물이 덜 썩어 더 많이 묻힙니다 */,s.bgO*Math.exp(-s.years/1e9));
 let o=at.O2,net=Fb-Fr;
 if(s.fePool>0&&net>0){const u=Math.min(s.fePool,net*tk*0.6);net-=u/tk;s.fePool-=u;if(s.fePool<=1e-9&&!s.feDone){s.feDone=true;logEv(s,'ms','All the iron dissolved in the ocean has been oxidized — banded iron formations stop forming, and photosynthetic oxygen now builds up in the air','bif');}} // 줄무늬 철광층: 녹은 철이 산소를 먼저 먹어 치웁니다
 {const ns=Math.min(40,Math.max(1,Math.ceil(tk*2))),h=tk/ns;for(let i=0;i<ns;i++){let x=o;for(let q=0;q<6;q++){const rt=Math.sqrt(Math.max(1e-12,x)),lo=net<0?net*x/(x+2e-4):net,f=x-o-h*(lo-Kw*rt-eux0*x),d=1+h*(Kw*0.5/rt+eux0+(net<0?-net*2e-4/((x+2e-4)*(x+2e-4)):0));x=Math.max(1e-9,x-f/d);if(!(x>1e-9))break;}o=Math.min(x,3);}}
 at.O2=o<=2e-9&&net<0?0:o;s.b.Fb=Fb;s.b.Fr=Fr;s.b.Fw=Kw*Math.sqrt(at.O2);
 if(!s.tip.goe.done&&at.O2>E.TIP.goe){s.tip.goe.done=true;s.tip.goe.y=s.years;logEv(s,'tip','Tipping point: Great Oxidation Event — oxygen overwhelmed the reducing gases, an ozone layer formed and oxygen began to build up on its own. Methane vanishes and the planet cools (irreversible)','tip_goe');}
 // CO₂: 화산 + 옛 유기물 산화 − 규산염 풍화 − 유기물 매장. 완화 시간이 한 단계보다 짧아 음적으로 풉니다
 {const F=degas(s)+1.375*(Math.min(s.b.Fw,1.2*Fb)-Fb)*0.5;const c0=Math.max(1e-7,at.CO2);let lo=Math.log(c0)-1.2,hi=Math.log(c0)+1.2;
  const g=x=>{const c=Math.exp(x);return (c-c0)*carbBuf(s,Math.sqrt(c*c0))-tk*(Math.max(0.05*degas(s),F)-weathF(s,c));};
  if(g(lo)>0)hi=lo;else if(g(hi)<0)lo=hi;else for(let i=0;i<26;i++){const m=(lo+hi)/2;if(g(m)>0)hi=m;else lo=m;}
  at.CO2=Math.max(1e-7,Math.exp((lo+hi)/2));s.b.F=F;s.b.W=weathF(s,at.CO2);}
 // CH₄: 메탄 생성균의 방출과 대기 수명의 균형. 산소가 생기면 수명이 수만 년에서 약 10년으로 줄어듭니다
 {const fO=x=>1/(1+Math.pow(x/1e-4,0.9)),m=(s.ch40*Math.min(1,fO(at.O2)/fO(s.o20||0))+1.2e-3*Math.min(1.5,gCan/capN/G.can)*fO(at.O2))*Math.min(1,s.oceanFrac*3+0.1);at.CH4+=(m-at.CH4)*(1-Math.exp(-tk*3));}
 /* 대기 유출. 별의 X선·극자외선(XUV)이 상층 대기를 데워, 행성의 탈출 속도가 정하는 문턱(우주 해안선 ∝ v⁴: Zahnle & Catling 2017)을 넘으면
  에너지 제한 유출이 켜집니다. 문턱은 원자선 냉각 계산(Nakayama 외 2022, 지구의 약 1000배까지 버팀)을 따릅니다. 자기장이 없으면 항성풍이 이온을 조금씩 쓸어 갑니다 */
 {const X=PH.xuv(s.starB.M,s.star.L,s.starAge)*(1+0.5*s.st.flare)/(s.p.a*s.p.a),v=s.pb.vesc/11.2,Xc=900*Math.pow(v,4)*(1+4*at.CO2/Math.max(1e-6,s.P)),el=0.0057*X/(v*v),hyd=el*Math.exp(-8*Math.max(0,Xc/Math.max(1e-9,X)-1)),ion=2e-6*Math.min(200,X)*(1-s.rad.mshield)/(v*v);
  const dry=s.P-at.H2O,f=Math.exp(-(hyd+ion)*tk/Math.max(1e-6,dry));s.b.esc=hyd+ion;s.b.xuv=X;
  if(at.H2O>0){at.H2O=Math.max(0,at.H2O-0.6*Math.min(el*9,3)*tk);} // 폭주 온실: 물이 쪼개져 수소가 달아납니다
  else{at.N2*=f;at.CO2=Math.max(1e-7,at.CO2*f);at.O2*=f;at.CH4*=f;}
  if(!s.evap&&s.clim.TsBase>325&&s.oceanFrac>0.02)s.moist+=tk/800*Math.min(1,(s.clim.TsBase-325)/18)*Math.min(3,Math.sqrt(X)); // 촉촉한 온실: 약 340 K부터 바다를 잃습니다(Kasting 외 1993)
 }
 // 시간·항성
 s.t++;s.years+=s.cfg.tick;s.starAge+=s.cfg.tick/1e9;
 if(s.p.lock<0.5&&s.t%20===0){const tl=E.tidalLock(s.st,s.p,s.starAge);if(tl.zone==='forced'){s.p.lock=1;s.p.rot=tl.Porb;logEv(s,'tip',"Tidal locking — the star's tides have finally stopped the planet's spin. One side now faces eternal day, the other eternal night.");}}
 // 사건 효과 감쇠(실제 시간 기준)
 const fx=s.fx;const dec=(v,tau)=>v*Math.exp(-s.cfg.tick/tau);
 for(const kk in E.FXTAU)fx[kk]=dec(fx[kk]||0,E.FXTAU[kk]);
 for(const kk in fx)if(fx[kk]<0.005)fx[kk]=0;
 s.flareNow=0;
 naturalEvents(s);
 interCheck(s);
 funTick(s);
 civTick(s);
 let active=false;for(const kk in fx)if(fx[kk]>0)active=true;
 if(s.t%4===0||s.flareFlag||active||s._wasActive||Math.abs(Math.log(s.atm.CO2/s.climC))>0.04){const ph0=s.star.phase;updateClimate(s);s.flareFlag=false;if(s.star.phase!==ph0)logEv(s,'star','The host star entered the '+s.star.phase+' phase');}
 s._wasActive=active;
 if(s.engulfed&&!s.over){s.over={kind:'engulf',text:s.engulfed==='inside'?'The planet lay inside the host star\'s surface and evaporated':'The host star swelled into a red giant and engulfed the planet'};logEv(s,'bad',s.over.text);}
 if(s.snDone&&!s.over){s.over={kind:'sn',text:'The host star exploded as a supernova — the shock wave and radiation stripped the planet\'s atmosphere and life'};logEv(s,'bad',s.over.text);}
 if(s.t%s.histEvery===0)record(s);
 milestones(s);
 if(s.agents.length===0&&!s.over){
  let best='energy',bv=0;for(const kk in dead)if(dead[kk]>bv){bv=dead[kk];best=kk;}
  s.over={kind:'extinct',cause:best,text:'All life has vanished — Main cause: '+(best==='energy'?'lack of energy (food, light, chemicals)':SNAMES[best])};
  logEv(s,'bad',s.over.text);
 }
};
function countSpecies(s){
 for(const id of s.alive)s.species[id].n=0;
 for(const a of s.agents)s.species[a.sp].n++;
 const still=[];
 for(const id of s.alive){const sp=s.species[id];if(sp.n>0){still.push(id);if(sp.n>sp.peak)sp.peak=sp.n;}else if(sp.died<0){sp.died=s.t;sp.diedY=s.years;}}
 s.alive=still;
}
function gauss(r){let u=0,v=0;while(u===0)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function mutate(g,sig,r,evo){
 for(let i=0;i<NG;i++){const G=GENES[i];
  if(G.opt){if(r()<(i===GI.cell?0.005:0.01)*evo){const n=G.opt.length;let k=Math.floor(r()*n);g[i]=k/(n-1);}continue;}
  if(G.mask){if(r()<0.012*evo){let m=toReal(i,g[i])^(1<<Math.floor(r()*7));if(!m)m=1;g[i]=m/255;}continue;}
  if(r()<0.3)g[i]+=gauss(r)*sig;}
 if(r()<0.025*evo){const i=Math.floor(r()*NG);if(GENES[i].type==='cont')g[i]+=gauss(r)*Math.max(0.08,sig*5);}
 for(let i=0;i<NG;i++)if(GENES[i].type==='cont')g[i]=clamp(g[i],0,1);
 normShare(g);
}
/* 탄소 순환(Walker–Hays–Kasting). 단위는 bar/백만 년. 지금 지구의 화산 CO₂는 약 8.5 Tmol/년 = 0.07 bar/백만 년 */
function degas(s){return 0.07*s.live.volc*Math.pow(PH.heat(s.starAge),0.6)*Math.max(0,1-(s.atm.CO2||0)/(100*Math.max(0.3,s.pb.g)));}
const LAM=5.4; // CO₂가 e배가 될 때의 기온 변화(두 배에 약 3.7°C)
function weathF(s,c){const T=s.clim.TsBase+LAM*Math.log(c/Math.max(1e-7,s.climC||c));return s.wNorm*(1+2.2*(s.humMean||0))/* 뿌리와 토양이 풍화를 몇 배 빠르게(Berner 1997) */*Math.pow(Math.max(c,1e-7)/4e-4,0.4)*Math.exp(clamp((T-288)/10,-12,5))*Math.max(0.05,(1-s.oceanFrac)/0.3)*(s.evap?0.003:1);}
// 대기에 1 bar를 더하려면 바다가 녹여 갖는 몫까지 채워야 합니다(탄산염 완충)
const carbBuf=(s,c)=>1+(s.evap?0:60*Math.min(1,s.oceanFrac/0.7)*Math.pow(Math.max(c,1e-6)/2.8e-4,-0.5));
E.co2Land=co2Land;E.co2Sea=co2Sea;E.budget={degas,weath:s=>weathF(s,s.atm.CO2)};

/* ---------- 사건 ---------- */
function killWhere(s,pf){const out=[];let k=0;for(const a of s.agents){if(s.rng()<pf(a)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}const n=s.agents.length;s.agents=out;countSpecies(s);return n?k/n:0;}
const pct=x=>Math.round(x*100)+'%';
// 사건 효과의 지속(e-배 감소 시간, 년). 생태계가 회복되는 데 걸리는 시간 규모에 맞췄다
E.FXTAU={dust:15,cold:2e6,heat:2e5,uv:30,mag:1e7,anox:6e5,acid:2e5,bloom:2e7,mild:1e7,evo:2e7,shield:2e7,vent:3e7};
E.FXN={dust:['Dust winter','bad'],cold:['Glacial cooling','bad'],heat:['Warming','bad'],uv:['Ozone depletion','bad'],mag:['Weakened magnetic field','bad'],anox:['Ocean anoxia','bad'],acid:['Ocean acidification','bad'],bloom:['Nutrient-rich','good'],mild:['Mild climate','good'],evo:['Evolutionary explosion','good'],shield:['Stronger radiation shielding','good'],vent:['Active vents','good']};
E.fxLeft=(k,v)=>v>0.01?E.FXTAU[k]*Math.log(v/0.01):0;
// 충돌 빈도의 시간 변화(달 크레이터 연대: Neukum 외 2001). 지금 = 1, 40억 년 전 무렵엔 훨씬 잦았습니다(상한 8배)
const bombard=age=>Math.min(8,1+15.4*Math.exp(-6.93*(age-1.07)));E.bombard=bombard;
const EV={
 impact:{n:'Major asteroid impact',d:'An 8–14 km asteroid. Much of life dies; about 15 years of dust winter (felt as a shock within one step)',kind:'bad',rate:s=>5.1*s.cfg.impact*bombard(s.starAge), // 지름 5 km 이상
  run(s,man,Dset){
   if(!man&&s.civ&&s.civ.defense>0&&s.rng()<s.civ.defense){s.lastImpact={D:0,blocked:true};return s.civ.name+' deflected the incoming asteroid and prevented the impact';}
   // 지름 분포: 큰 것일수록 드물다(N(>D) ∝ D^-2.35, 5 km 이상)
   const D=Dset||(man?8+s.rng()*6:Math.min(60,5*Math.pow(1-s.rng()*0.9997,-1/2.35)));
   // 대기 차폐: 두꺼운 대기는 작은 소행성을 부수고 태운다(지구 ~50 m, 금성 ~1.5 km 미만). 수 km 이상은 못 막는다
   const Dc=0.05*Math.pow(s.P,0.75);
   if(D<Dc){s.lastImpact={D,blocked:true};return 'A '+D.toFixed(1)+' km asteroid broke up and burned in the thick atmosphere';}
   const De=D-0.5*Dc;
   const frac=clamp(0.8/(1+Math.pow(9.5/Math.max(0.1,De),4.5))*(0.75+0.5*s.rng()),0.002,0.95); // 멸종 문턱은 지름 약 10 km(K–Pg)
   if(De>=7||man)s.anim.push({k:'impact',c:Math.floor(s.rng()*s.W*s.H),big:De});
   const k=killWhere(s,a=>frac*(0.6+0.25*clamp((a.ph.ls+2)/3,0,1.5)+(s.cell.ocean[a.c]?0:0.15))*(1-0.5*a.ph.dorm)*(a.ph.euk?1-0.35*a.ph.detr*(1-a.ph.wP):0.45)*(s.cell.ocean[a.c]?1-0.5*a.ph.V.depth:1));
   const dust=Math.min(1,Math.pow(De/10,3));s.fx.dust=Math.min(1,s.fx.dust+dust);s.atm.CO2+=2e-6*De*De;
   s.lastImpact={D,blocked:false,frac:k};
   if(!man&&D<7.5&&k<0.12)return null; // 작은 충돌은 기록하지 않습니다
   return 'A '+D.toFixed(1)+' km asteroid impact — '+pct(k)+' of populations lost'+(dust>0.35?', dust blocks the sunlight':'')+(Dc>0.3?' (the thick atmosphere softened part of the blow)':'');}},
 basalt:{n:'Flood basalt eruption',d:'Eruptions lasting hundreds of thousands of years. CO₂ surges → warming, ocean acidification',kind:'bad',rate:s=>0.4*s.live.volc*Math.sqrt(PH.heat(s.starAge)),
  run(s,man){const z=man?1:0.35+0.65*s.rng();s.anim.push({k:'volc',c:Math.floor(s.rng()*s.W*s.H)});s.atm.CO2+=(man?0.004:Math.min(0.0018,1.5*s.atm.CO2))*z;s.fx.acid=Math.min(1,s.fx.acid+0.8*z);s.fx.anox=Math.min(1,s.fx.anox+(s.atm.O2>0.002&&!s.evap?0.5*z:0));s.fx.dust=Math.min(1,s.fx.dust+0.15*z);s.fx.heat=Math.min(1,s.fx.heat+0.4*z);return 'Flood basalt eruption — carbon dioxide pours out and the oceans acidify';}},
 methane:{n:'Methane hydrate release',d:'Methane locked in seafloor ice is released all at once, causing rapid warming',kind:'bad',rate:s=>s.oceanFrac>0.1&&!s.evap?0.06:0,
  run(s,man){s.atm.CH4+=(man?0.002:0.0005)*s.P;s.fx.heat=Math.min(1,s.fx.heat+0.6);return 'Methane hydrate release — methane, a powerful greenhouse gas, surged into the atmosphere';}},
 grb:{n:'Gamma-ray burst',d:'A gamma-ray burst a few thousand light-years away destroys the ozone layer',kind:'bad',rate:()=>0.1,
  run(s){s.fx.uv=1;s.anim.push({k:'glow',col:'190,140,255'});updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.7);return 'Gamma-ray burst — the ozone layer is torn and UV pours in ('+pct(k)+' of populations lost)';}},
 supernova:{n:'Nearby supernova',d:'A nearby stellar explosion spikes cosmic rays and UV',kind:'bad',rate:()=>0.15,
  run(s){s.anim.push({k:'glow',col:'200,220,255'});s.fx.uv=Math.max(s.fx.uv,0.6);s.fx.mag=Math.max(s.fx.mag,0.3);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.5);return 'Nearby supernova — the sky glowed for months and radiation rose ('+pct(k)+' of populations lost)';}},
 reversal:{n:'Magnetic reversal',d:'A stretch of repeated flips with a weakened field; radiation rises',kind:'event',rate:s=>s.live.mag>0.1?0.06:0,
  run(s){s.fx.mag=1;return 'Magnetic reversal — the field briefly weakened and cosmic radiation rose';}},
 iceage:{n:'Ice age (orbital cycles)',d:'A stretch of glacial cycles paced by orbital changes; cooler for millions of years',kind:'event',rate:s=>s.p.lock>0.5?0:0.15,
  run(s){s.fx.cold=1;return 'Ice age — orbital changes cool the planet';}},
 anoxia:{n:'Ocean anoxic event',d:'Oxygen vanishes from the deep ocean, hitting aerobic marine life',kind:'bad',rate:s=>s.atm.O2>0.002&&!s.evap?0.1:0,
  run(s){s.fx.anox=1;return 'Ocean anoxic event — oxygen in the sea is running out';}},
 plague:{n:'Pandemic',d:'Disease spreads through the most successful species. Sexual species are less affected',kind:'bad',rate:s=>s.agents.length>200?0.15:0,
  run(s,man){let top=null;for(const id of s.alive){const sp=s.species[id];if(!top||sp.n>top.n)top=sp;}if(!top||(!man&&top.n<s.agents.length*0.2))return null;let k=0;for(const a of s.agents)if(a.sp===top.id&&s.rng()<0.75*a.ph.disease+0.1){a.B*=0.25;k++;}return 'Pandemic — '+E.spName(top)+': '+k+' populations collapsed';}},
 bloom:{n:'Nutrient release',d:'Continental weathering floods the oceans with phosphorus and nitrogen. Producers boom for tens of millions of years',kind:'good',rate:()=>0.12,
  run(s){s.fx.bloom=Math.min(1,s.fx.bloom+0.8);return 'Nutrient release — nutrients overflow on sea and land, and producers flourish';}},
 mild:{n:'Mild climate',d:'The orbit stabilizes and seasons soften. Life gets easier for tens of millions of years',kind:'good',rate:s=>s.p.lock>0.5?0:0.1,
  run(s){s.fx.mild=Math.min(1,s.fx.mild+0.8);s.fx.cold*=0.3;s.fx.heat*=0.3;return 'Mild climate — the orbit stabilized and the seasons grew gentle';}},
 cambrian:{n:'Evolutionary explosion',d:'Oxygen and new genetic tools triple the rate of mutation and new traits (like the Cambrian explosion)',kind:'good',rate:()=>0.05,
  run(s){s.fx.evo=Math.min(1,s.fx.evo+0.9);return 'Evolutionary explosion — new body plans pour out';}},
 ozone:{n:'Stronger ozone & magnetic field',d:'UV and cosmic radiation drop sharply. Land and shallow water become safer',kind:'good',rate:()=>0.08,
  run(s){s.fx.shield=Math.min(1,s.fx.shield+0.8);s.fx.uv=0;s.fx.mag=0;return 'The ozone layer and magnetic field strengthened and radiation dropped';}},
 vent:{n:'Vent activation',d:'More seafloor volcanism greatly increases chemical energy at the vents',kind:'good',rate:s=>0.08*s.live.volc,
  run(s){s.fx.vent=Math.min(1,s.fx.vent+0.8);s.anim.push({k:'volc',c:Math.floor(s.rng()*s.W*s.H)});return 'Seafloor vents became active — a feast for chemosynthetic life';}},
 boom:{n:'Breeding season',d:'Every population gains a lot of energy and breeds at once',kind:'good',rate:()=>0.12,
  run(s){for(const a of s.agents)a.B=Math.min(a.ph.Bmax,a.B*1.6+0.3);return 'Breeding season — every organism gained energy';}},
 comet:{n:'Cometary organic rain',d:'Comet fragments shower organic matter and water; decomposers flourish',kind:'good',rate:()=>0.1,
  run(s){for(let c=0;c<s.W*s.H;c++)s.cell.D[c]+=0.6*s.cell.area[c];return 'Cometary organic rain — organic matter fell from the sky';}},
 flare:{n:'Superflare',d:'A sudden UV and particle storm from the host star',kind:'bad',rate:s=>s.st.flare*0.6,
  run(s){s.anim.push({k:'glow',col:'255,190,110'});s.flareNow=s.st.flare*4+2;updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.8);s.flareNow=0;updateClimate(s);return 'Stellar superflare — UV and particle storm ('+pct(k)+' of populations lost)';}},
 volcano:{n:'Supervolcano eruption',d:'CO₂ and methane surge → warming, short volcanic winter',kind:'bad',rate:()=>0,
  run(s){s.atm.CO2+=0.03*s.P+0.01;s.atm.CH4+=0.0005;s.fx.dust=Math.min(1,s.fx.dust+0.3);return 'Supervolcano eruption — huge amounts of carbon dioxide were released';}},
 cool:{n:'Greenhouse gas crash',d:'Removes 85% of CO₂ and methane → triggers an ice age',kind:'event',rate:()=>0,
  run(s){s.atm.CO2*=0.15;s.atm.CH4*=0.2;return 'Greenhouse gas crash — the planet begins to cool';}},
 oxygen:{n:'Oxygen injection',d:'Adds 0.05 bar of oxygen to the atmosphere',kind:'event',rate:()=>0,
  run(s){s.atm.O2+=0.05;return 'Injected 0.05 bar of oxygen into the atmosphere';}},
 // ---- 문명 개입(문명이 있을 때만, 자연적으로는 일어나지 않는다) ----
 civTech:{n:'Gift of knowledge',d:'The civilization advances one stage (up to the Space Age). Does not lift blocks such as living underwater or too little oxygen',kind:'good',civ:1,rate:()=>0,need:s=>!s.civ?'There is no civilization yet':s.civ.stage>=5?'Already in the Space Age':s.civ.stage>=1&&s.civ.block?s.civ.block:null,
  run(s){const c=s.civ;if(!c)return null;if(c.block)return `${c.name} cannot advance right now — ${c.block}`;if(c.stage>=5)return null;c.stage++;c.since=s.years;const st=CIV_ST[c.stage];civLog(s,'civ',`${c.name} — ${st.n}: ${st.d}`);s.anim.push({k:'era',txt:c.name+' · '+st.n});
   c.asked=c.asked||{};const ask={1:'civWild',3:'civInd',4:'civNuke',5:'civSpace'}[c.stage];if(ask&&!c.asked[ask]){c.asked[ask]=1;civAsk(s,ask);}
   if(c.stage>=1&&s.cfg.tick<=1000&&s.cfg.tick!==civTickFor(c))E.setTick(s,civTickFor(c));
   return c.name+' received new knowledge — '+st.n;}},
 civPeace:{n:'Peace accord',d:'For the next 3,000 years the risk of collapse from war and nuclear war drops to one fifth',kind:'good',civ:1,rate:()=>0,need:s=>s.civ?null:'There is no civilization yet',
  run(s){const c=s.civ;if(!c)return null;c.peaceUntil=s.years+3000;return c.name+' signed a peace accord — war risk is greatly reduced for 3,000 years';}},
 civGreen:{n:'Clean energy transition',d:'Cuts greenhouse emissions to 30% or less and pulls a quarter of atmospheric CO₂ back underground',kind:'good',civ:1,rate:()=>0,need:s=>s.civ?null:'There is no civilization yet',
  run(s){const c=s.civ;if(!c)return null;c.emit=Math.min(c.emit,0.3);s.atm.CO2=Math.max(1e-7,s.atm.CO2*0.75);return c.name+' switched to clean energy and removed 25% of atmospheric CO₂';}},
 civWar:{n:'World war',d:'Ignites conflict within the civilization. A great war soon follows, setting it back one or two stages (an agricultural civilization may lose populations yet hold its stage)',kind:'bad',civ:1,rate:()=>0,need:s=>!s.civ?'There is no civilization yet':s.civ.stage<1?'Only for civilizations past the Agricultural Revolution':null,
  run(s){const c=s.civ;if(!c||c.stage<1)return null;c.forceWar=1;c.peaceUntil=0;return 'Tension rises on every border — a great war begins';}},
 civPlague:{n:'Civilization pandemic',d:'Disease spreads along cities and trade routes, killing about 40% of civilization populations. Its stage is kept',kind:'bad',civ:1,rate:()=>0,need:s=>s.civ?null:'There is no civilization yet',
  run(s){const c=s.civ;if(!c)return null;let k=0;const out=[];for(const a of s.agents){if(a.civ&&s.rng()<0.4*(0.75+0.5*a.ph.disease)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);return c.name+': a pandemic spread — lost '+k+' civilization populations';}},
 civGreed:{n:'Resource frenzy',d:'Forests and fossil fuels are used without limit. Growth speeds up, but emissions double and nearby life is hunted away',kind:'bad',civ:1,rate:()=>0,need:s=>!s.civ?'There is no civilization yet':s.civ.stage<1?'Only for civilizations past the Agricultural Revolution':null,
  run(s){const c=s.civ;if(!c||c.stage<1)return null;c.emit=Math.min(3,c.emit*2);c.wild='hunt';c.growth=Math.min(3,c.growth*1.2);s.atm.CO2+=0.002*s.P;s.atm.CH4+=0.00005*s.P;return c.name+' began plundering resources — emissions doubled, wildlife hunted';}},
};
E.EV=EV;
// 개입 목록에서 뺀 사건(자연 사건으로는 그대로 일어난다). 좋은 것 3 · 나쁜 것 3 → 그 자리에 문명 개입 6개(좋은 것 3 · 나쁜 것 3)
E.EV_HIDE=['boom','comet','vent','volcano','supernova','flare'];
E.trigger=function(s,key,manual){const ev=EV[key];s.lastImpact=null;const txt=ev.run(s,manual);let kind=ev.kind;if(key==='impact'&&s.lastImpact&&(s.lastImpact.blocked||s.lastImpact.frac<0.15))kind='event';if(txt){logEv(s,kind,(manual?'[Intervention] ':'')+txt);const L=s.newEv[s.newEv.length-1];if(L)L.ev=key;}updateClimate(s);return txt;};
function naturalEvents(s){
 const m=s.cfg.events==null?1:s.cfg.events;if(m<=0&&s.cfg.impact<=0)return;
 for(const key in EV){const ev=EV[key];let rate=ev.rate(s);if(!rate)continue;if(key!=='impact')rate*=m;
  const p=1-Math.exp(-rate*s.cfg.tick/1e8);if(s.rng()<p){E.trigger(s,key,false);if(s.over)return;}}
}
E.impact=(s,f,man)=>E.trigger(s,'impact',man);

/* ---------- 선택 사건: 플레이어가 결정 ---------- */
function shiftGenes(s,filter,changes){let k=0;for(const a of s.agents){if(!filter(a))continue;for(const [key,d] of changes){const i=GI[key];if(GENES[i].type!=='cont')continue;a.g[i]=clamp(a.g[i]+d,0,1);}normShare(a.g);a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;k++;}return k;}
const dT=K=>K/180; // 최적 온도 K → 정규화 값
function topSpecies(s,rank){const l=s.alive.map(i=>s.species[i]).sort((a,b)=>b.n-a.n);return l[rank||0]||null;}
function seedAlien(s){
 const base=topSpecies(s);const g=base?new Float32Array(base.ref):new Float32Array(s.seedG);
 for(let i=0;i<NG;i++){const Gd=GENES[i];if(Gd.type==='cont'){if(!Gd.share&&i!==GI.topt&&i!==GI.saltopt&&i!==GI.phopt)g[i]=clamp(g[i]+gauss(s.rng)*0.18,0,1);}else if(s.rng()<0.3){if(Gd.opt){const n=Gd.opt.length;g[i]=Math.floor(s.rng()*n)/(n-1);}else{let m=toReal(i,g[i])^(1<<Math.floor(s.rng()*7));g[i]=(m||1)/255;}}}
 g[GI.hue]=s.rng();normShare(g);
 const sp=newSpecies(s,null,g);const ph=pheno(g,s);const C=s.cell,N=s.W*s.H;
 const sc=[];for(let c=0;c<N;c++)sc.push([c,stressAt(ph,s,c,null)*(0.3+energyAt(ph,s,c))+s.rng()*0.05]);sc.sort((a,b)=>b[1]-a[1]);
 for(let k=0;k<10;k++)addAgent(s,new Float32Array(g),sp,sc[k%20][0],1.2,ph);
 countSpecies(s);return sp;}
const IEV={
 asteroid:{t:'Approaching asteroid',rate:()=>0.3,cond:()=>({}),
  text:()=>'An asteroid about 10 km across is on a collision course with the planet. Left alone, a dust winter will last for millions of years.',
  ch:[{l:'Leave it',d:'A direct hit. Much of life dies and dust blocks the sunlight. New species may burst into the empty niches.',run:s=>EV.impact.run(s,true,10)},
      {l:'Nudge its orbit',d:'It grazes the planet at an angle. Far less damage and a much smaller dust winter.',run:s=>{const k=killWhere(s,a=>0.12*(s.cell.ocean[a.c]?0.6:1));s.fx.dust=Math.min(1,s.fx.dust+0.25);return 'The asteroid grazed past at an angle — '+pct(k)+' of populations lost';}},
      {l:'Drop it into the ocean',d:'Little dust, but giant tsunamis and steam. Shallow-sea and coastal life suffer badly; minerals are released into the sea.',run:s=>{const k=killWhere(s,a=>{const C=s.cell;return C.ocean[a.c]?(C.elev[a.c]>-1.5?0.45:0.15)*(1-0.5*a.ph.V.depth):(C.coast[a.c]?0.5:0.05);});s.fx.heat=Math.min(1,s.fx.heat+0.4);s.fx.dust=Math.min(1,s.fx.dust+0.1);for(let c=0;c<s.W*s.H;c++)if(s.cell.ocean[c])s.cell.D[c]+=0.3*s.cell.area[c];return 'The asteroid fell into the ocean and tsunamis swept the coasts — '+pct(k)+' of populations lost';}}]},
 dominant:{t:'One species dominates',rate:()=>0.6,cond:s=>{const t=topSpecies(s);return t&&s.agents.length>150&&t.n>s.agents.length*0.5?{sp:t.id}:null;},
  text:(s,c)=>{const sp=s.species[c.sp];return `${E.spName(sp)}(${sp.desc}) now makes up ${Math.round(sp.n/s.agents.length*100)}% of the planet's populations. With diversity shrinking, a single disaster could topple the whole ecosystem.`;},
  ch:[{l:'Let nature decide',d:'Do nothing.',run:(s,c)=>E.spName(s.species[c.sp])+' continues to thrive'},
      {l:'Release a targeted virus',d:'Most populations of this species shrink sharply, giving other species a chance. Sexual species are less affected.',run:(s,c)=>{let k=0;for(const a of s.agents)if(a.sp===c.sp&&s.rng()<0.8*a.ph.disease+0.15){a.B*=0.15;k++;}return E.spName(s.species[c.sp])+': '+k+' populations fell to the virus';}},
      {l:'Help the runner-up',d:'Channel energy to the second most common species. Competition intensifies.',run:(s,c)=>{const t=topSpecies(s,1);if(!t)return 'There was no species to help';let k=0;for(const a of s.agents)if(a.sp===t.id){a.B=Math.min(a.ph.Bmax,a.B*2+0.5);k++;}return E.spName(t)+': '+k+' populations were given energy';}}]},
 oxygen:{t:'Oxygen surge',rate:()=>0.8,cond:s=>s.atm.O2>0.004&&s.atm.O2<0.06&&!s.ms._ioxy?{}:null,
  text:s=>`Oxygen released by photosynthesizers is building up fast (now ${(s.atm.O2*1000).toFixed(1)} mbar). It is poison to oxygen-sensitive anaerobes, but an opportunity for the ozone layer and large organisms.`,
  pre:s=>{s.ms._ioxy={t:s.t,y:s.years};},
  ch:[{l:'Leave it',d:'A natural Great Oxidation Event proceeds.',run:()=>'Oxygen keeps building up'},
      {l:'Boost volcanism to absorb oxygen',d:'Stronger volcanism and tectonics consume oxygen and raise CO₂. Anaerobes get a breather.',run:s=>{s.live.volc=Math.min(3,s.live.volc+0.6);s.atm.O2*=0.5;return 'Volcanism grew stronger and oxygen was halved';}},
      {l:'Build oxygen faster',d:'Oxygen rises sharply and the ozone layer forms quickly, but anaerobes are hit hard.',run:s=>{s.atm.O2+=0.03;return 'Atmospheric oxygen rose by 30 mbar';}}]},
 cold:{t:'Severe cooling',rate:()=>0.7,cond:s=>s.clim.Ts<278||s.clim.ice>0.45?{}:null,
  text:s=>`The planet is cooling (average ${(s.clim.Ts-273.15).toFixed(0)}°C, ice ${Math.round(s.clim.ice*100)}%). As ice spreads it reflects more light, which could start a vicious cycle of further cooling.`,
  ch:[{l:'Watch',d:'The cooling continues for a while. It could become a snowball planet.',run:s=>{s.fx.cold=Math.min(1,s.fx.cold+0.5);return 'The cooling deepens';}},
      {l:'Warm it with volcanoes',d:'Release huge amounts of CO₂ to warm the planet through the greenhouse effect.',run:s=>{s.atm.CO2+=0.02*s.P+0.004;s.fx.cold=0;return 'Volcanoes pumped out CO₂ and the planet began to warm';}},
      {l:'Insert cold-tolerance genes',d:'Lowers every population\'s optimal temperature by 10°C and widens tolerance (higher upkeep).',run:s=>{const k=shiftGenes(s,()=>true,[['topt',-dT(10)],['ttol',6/57]]);return ''+k+' populations received cold-tolerance genes';}}]},
 hot:{t:'Warming crisis',rate:()=>0.7,cond:s=>s.clim.Ts>328&&!s.evap?{}:null,
  text:s=>`The planet is heating up (average ${(s.clim.Ts-273.15).toFixed(0)}°C, water boils at ${(s.clim.Tb-273.15).toFixed(0)}°C). If it keeps rising, the oceans could boil away in a runaway greenhouse.`,
  ch:[{l:'Watch',d:'Do nothing. Rock weathering slowly lowers CO₂.',run:()=>'Left it to natural regulation'},
      {l:'Seed the clouds',d:'Clouds increase by 15 points and reflect sunlight. In exchange, less light reaches the surface and photosynthesis weakens.',run:s=>{s.live.cloud=Math.min(1,s.live.cloud+0.15);return 'More clouds now reflect more sunlight';}},
      {l:'Speed up weathering to absorb CO₂',d:'Halves atmospheric CO₂. The raw material for photosynthesis drops too.',run:s=>{s.atm.CO2*=0.5;s.atm.CH4*=0.5;return 'Greenhouse gases were halved';}}]},
 alien:{t:'Strange microbes in a meteorite',rate:()=>0.25,cond:s=>s.agents.length>30?{}:null,
  text:()=>'Inside a meteorite that just fell, microbes were found that are unrelated to any lineage on this planet. They are alive.',
  ch:[{l:'Quarantine them',d:'Nothing happens.',run:()=>'The alien microbes were buried with the meteorite'},
      {l:'Release them into the sea',d:'A completely new lineage enters the planet\'s ecosystem. If it adapts it will thrive; if not, it will vanish.',run:s=>{const sp=seedAlien(s);return 'Alien lineage '+E.spName(sp)+' began to spread across the planet';}},
      {l:'Transplant some of their genes',d:'Horizontally transfers a few alien genes into the most successful species. The outcome is hard to predict.',run:s=>{const t=topSpecies(s);if(!t)return 'There was no species to receive them';const ch=[];for(let j=0;j<3;j++){const i=Math.floor(s.rng()*NG);if(GENES[i].type==='cont'&&!GENES[i].share&&i!==GI.topt)ch.push([GENES[i].k,(s.rng()-0.5)*0.4]);}const k=shiftGenes(s,a=>a.sp===t.id,ch);return E.spName(t)+': '+k+' populations received alien genes ('+(ch.map(c=>GENES[GI[c[0]]].n).join(', ')||'None')+')';}}]},
 supernova:{t:'Supernova warning',rate:()=>0.15,cond:()=>({}),
  text:()=>'An old giant star nearby shows signs of exploding soon. It is hundreds of light-years away, but cosmic rays and UV will erode the ozone layer.',
  ch:[{l:'Do not prepare',d:'Take the supernova\'s radiation head-on.',run:s=>EV.supernova.run(s)},
      {l:'Strengthen the magnetic field',d:'Face the explosion with a magnetic field one Earth-strength stronger. Damage is reduced.',run:s=>{s.live.mag=Math.min(5,s.live.mag+1);updateClimate(s);s.fx.uv=Math.max(s.fx.uv,0.25);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.3);return 'The strengthened magnetic field reduced the supernova damage ('+pct(k)+' of populations lost)';}},
      {l:'Shelter aquatic life in the deep',d:'Raise ocean populations\' preferred depth so water blocks the radiation. Photosynthesizers get less light.',run:s=>{const k=shiftGenes(s,a=>s.cell.ocean[a.c],[['depth',0.2]]);const t=EV.supernova.run(s);return ''+k+' ocean populations moved deeper. '+t;}}]},
 land:{t:'Life eyeing the land',rate:()=>0.6,cond:s=>{if(s.ms.land||s.atm.O2<0.003)return null;let n=0;for(const a of s.agents)if(a.ph.V.habitat>0.25)n++;return n>5?{n}:null;},
  text:(s,c)=>`${c.n} populations near the coast are trying to spread onto dry land. But land is dry and UV is strong (surface UV ${s.rad.uv.toFixed(2)}).`,
  ch:[{l:'Watch',d:'Leave it to natural selection.',run:()=>'The conquest of land was left to the organisms themselves'},
      {l:'Insert drought-tolerance genes',d:'Raises land adaptation and radiation resistance in populations that are already partly land-adapted.',run:s=>{const k=shiftGenes(s,a=>a.ph.V.habitat>0.2,[['habitat',0.25],['radres',0.12]]);return ''+k+' populations gained drought and UV tolerance';}},
      {l:'Thicken the ozone layer',d:'Raises atmospheric oxygen so the ozone layer blocks more UV. A burden for anaerobes.',run:s=>{s.atm.O2+=0.02;return 'More oxygen thickened the ozone layer';}}]},
 plague:{t:'Signs of an epidemic',rate:()=>0.4,cond:s=>{const t=topSpecies(s);return t&&t.n>120?{sp:t.id}:null;},
  text:(s,c)=>`${E.spName(s.species[c.sp])}'s populations are being hit by a strange new pathogen. Species that live densely packed are most at risk.`,
  ch:[{l:'Leave it alone',d:'The pandemic spreads unchecked.',run:(s,c)=>{let k=0;for(const a of s.agents)if(a.sp===c.sp&&s.rng()<0.75*a.ph.disease+0.1){a.B*=0.25;k++;}return 'Pandemic — '+k+' populations collapsed';}},
      {l:'Set up quarantine zones',d:'Cuts the damage to about a third.',run:(s,c)=>{let k=0;for(const a of s.agents)if(a.sp===c.sp&&s.rng()<0.25*a.ph.disease+0.05){a.B*=0.5;k++;}return 'Thanks to quarantine, only '+k+' populations were affected';}},
      {l:'Insert immunity genes',d:'Stops the disease, but the cost of maintaining immunity slows this species\' growth.',run:(s,c)=>{const k=shiftGenes(s,a=>a.sp===c.sp,[['growth',-0.12],['radres',0.05]]);return E.spName(s.species[c.sp])+': '+k+' populations gained immunity but grew slower';}}]},
 volcano:{t:'Major eruption imminent',rate:s=>0.25*s.live.volc,cond:()=>({}),
  text:()=>'A huge magma chamber is swelling beneath the crust. If it erupts, lava and CO₂ will pour out for hundreds of thousands of years.',
  ch:[{l:'Leave it',d:'Flood basalt eruption: CO₂ surge, ocean acidification, a short volcanic winter.',run:s=>EV.basalt.run(s)},
      {l:'Release the pressure gradually',d:'Split into many small eruptions; almost no damage.',run:s=>{s.atm.CO2+=0.001;return 'Pressure was released gradually and the major eruption was avoided';}},
      {l:'Trigger a big one on purpose',d:'An eruption twice as large. The planet warms strongly and the oceans acidify heavily.',run:s=>{EV.basalt.run(s);EV.basalt.run(s);return 'Mega-eruption — twice the CO₂ poured out';}}]},
 flare:{t:'Stellar outburst warning',rate:s=>s.st.flare*0.8,cond:s=>s.st.flare>0.25?{}:null,
  text:()=>'Starspots on the host star have grown abnormally large. A giant flare will soon hit the planet.',
  ch:[{l:'Take it head-on',d:'A strong UV and particle storm. Life in shallow water and on land suffers heavily.',run:s=>EV.flare.run(s)},
      {l:'Shelter in deep water',d:'Raise ocean populations\' preferred depth before the storm hits.',run:s=>{const k=shiftGenes(s,a=>s.cell.ocean[a.c],[['depth',0.2]]);return ''+k+' populations took shelter. '+EV.flare.run(s);}},
      {l:'Thicken the atmosphere',d:'Adds 0.3 bar of nitrogen to block radiation. The planet warms slightly.',run:s=>{s.atm.N2+=0.3;updateClimate(s);return 'The thicker atmosphere blocked part of it. '+EV.flare.run(s);}}]},
 tipwarn:{t:'Tipping point warning',rate:()=>1.5,cond:s=>{const T=s.tip;if(T.eux.armed&&!T.eux.on&&T.eux.D>0.7)return {k:'eux'};if(T.col.armed&&!T.col.on&&T.col.R<0.28)return {k:'col'};if(T.soil.state==='green'&&T.soil.gf<0.6*T.soil.peak)return {k:'soil'};return null;},
  text:c=>({eux:'The ocean oxygen-deficit index is approaching the threshold. Past it, hydrogen sulfide steals even more oxygen and the state sustains itself; reversing it would need far better conditions than now.',col:'The ecosystem\'s resilience is running out. If it collapses, the nutrient cycle breaks and recovery will be slow for tens of millions of years.',soil:'Vegetation on land is thinning and the soil has started to wash away. Past the threshold, it becomes a desert where plants struggle to return.'})[c.k],
  ch:[{l:'Watch',d:'See whether nature holds on by itself. Once past the threshold, it is hard to reverse.',run:()=>'Did not intervene'},
      {l:'Reduce the cause',d:'Ocean: block nutrient inflow and add a little oxygen · Ecosystem: revive producers and decomposers · Land: hold the soil in place.',cost:25,run:(s,c)=>{if(c.k==='eux'){s.fx.bloom=0;s.fx.heat*=0.4;s.atm.O2+=0.01;s.tip.eux.D*=0.6;return 'Blocked nutrient inflow and supplied oxygen';}if(c.k==='col'){let k=0;for(const a of s.agents)if(a.ph.wP+a.ph.wC>0.5||a.ph.detr>0.3){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}s.reg.nut=1.2;s.tip.col.R=Math.min(0.5,s.tip.col.R+0.12);return 'Revived producer and decomposer populations: '+k+'';}const C=s.cell;for(let i=0;i<C.hum.length;i++)if(!C.ocean[i])C.hum[i]=Math.min(1,C.hum[i]+0.25);s.fx.mild=Math.min(1,s.fx.mild+0.5);return 'Held the soil in place and slowed desertification';}}]},
 gift:{t:'A chance of plenty',rate:()=>0.3,cond:s=>s.agents.length>40?{}:null,
  text:()=>'A rare time of plenty has come to the planet. Who should receive it?',
  ch:[{l:'To the producers',d:'Photosynthesizers and chemosynthesizers gain lots of energy, and nutrients stay rich for tens of millions of years.',run:s=>{let k=0;for(const a of s.agents)if(a.ph.wP+a.ph.wC>0.5){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}s.fx.bloom=Math.min(1,s.fx.bloom+0.5);return 'Producer populations flourished: '+k+'';}},
      {l:'To the consumers',d:'Eaters and predators gain lots of energy. The upper food chain thickens.',run:s=>{let k=0;for(const a of s.agents)if(a.ph.wH>0.5){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}return 'Consumer populations flourished: '+k+'';}},
      {l:'To endangered species',d:'Species with 5 or fewer populations gain energy and spread. Protects diversity.',run:s=>{let k=0;for(const a of s.agents){const sp=s.species[a.sp];if(sp.n<=5){a.B=a.ph.Bmax;k++;}}return 'Revived endangered populations: '+k+'';}}]},
 leap:{t:'Evolutionary leap',rate:()=>0.25,cond:s=>{const t=topSpecies(s);return t&&s.alive.length>=3?{}:null;},
  text:()=>'New regulatory switches have appeared between genes. You can push the evolution of the three most successful species strongly in one direction.',
  ch:[{l:'Watch',d:'Do nothing.',run:()=>'Left it to natural selection'},
      {l:'Bigger',d:'Body size and multicellularity increase. Large bodies need oxygen and a skeleton.',cost:15,run:s=>{const ids=s.alive.map(i=>s.species[i]).sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.id);const k=shiftGenes(s,a=>ids.includes(a.sp),[['size',0.08],['multicell',0.12]]);return ''+k+' populations grew larger and more complex';}},
      {l:'Smarter and more cooperative',d:'Neural complexity, sociality and senses increase. Upkeep rises too.',cost:20,run:s=>{const ids=s.alive.map(i=>s.species[i]).sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.id);const k=shiftGenes(s,a=>ids.includes(a.sp),[['neural',0.1],['social',0.1],['sensing',0.08]]);return ''+k+' populations became smarter and more cooperative';}}]},
 smart:{t:'Crossroads of intelligence',rate:()=>0.8,cond:s=>{let best=null;for(const id of s.alive){const sp=s.species[id];const V=decode(sp.ref);if(V.neural>0.75&&V.multicell>0.5&&(!best||sp.n>best.n))best=sp;}return best&&!s.ms._ismart?{sp:best.id}:null;},
  pre:s=>{s.ms._ismart={t:s.t,y:s.years};},
  text:(s,c)=>`${E.spName(s.species[c.sp])} has begun to use tools and master fire. What lies ahead for it?`,
  ch:[{l:'Watch',d:'Leave it to natural selection.',run:(s,c)=>E.spName(s.species[c.sp])+'\'s future was left to itself'},
      {l:'Let civilization flourish',d:'This species thrives and its brain develops further. In exchange, fire and farming raise CO₂.',run:(s,c)=>{const k=shiftGenes(s,a=>a.sp===c.sp,[['neural',0.12],['social',0.1]]);for(const a of s.agents)if(a.sp===c.sp)a.B=Math.min(a.ph.Bmax,a.B*2);s.atm.CO2+=0.004;return E.spName(s.species[c.sp])+': '+k+' populations raised a civilization — atmospheric CO₂ rises';}},
      {l:'Put them to the test',d:'Half of this species\' populations vanish. The survivors become tougher.',run:(s,c)=>{let k=0;const out=[];for(const a of s.agents){if(a.sp===c.sp&&s.rng()<0.5){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);shiftGenes(s,a=>a.sp===c.sp,[['ttol',0.08],['radres',0.08]]);return E.spName(s.species[c.sp])+': '+k+' populations vanished and the survivors grew tougher';}}]},
};
E.IEV=IEV;
function interCheck(s,force){
 if(s.pending||s.noInteract||!s.agents.length)return;
 const m=s.cfg.inter==null?1:s.cfg.inter;if(!force&&m<=0)return;
 if(!force&&s.years-(s.lastInterY==null?-1e8:s.lastInterY)<5e8)return;
 const keys=Object.keys(IEV);const cands=[];
 for(const k of keys){const ev=IEV[k];if(ev.rate(s)<=0)continue;const ctx=ev.cond(s);if(!ctx)continue;cands.push([k,ctx,ev.rate(s)]);}
 if(!cands.length)return;
 if(!force){let tot=0;for(const c of cands)tot+=c[2];const p=1-Math.exp(-tot*m*s.cfg.tick/1e8/4);if(s.rng()>p)return;}
 let tot=0;for(const c of cands)tot+=c[2]+(force?0.2:0);let r=s.rng()*tot,pick=cands[0];for(const c of cands){r-=c[2]+(force?0.2:0);if(r<=0){pick=c;break;}}
 const [k,ctx]=pick;const ev=IEV[k];if(ev.pre)ev.pre(s);
 s.pending={key:k,ctx,t:ev.t,text:ev.text(s,ctx),ch:ev.ch.map(c=>({l:c.l,d:c.d})),y:s.years};
 s.lastInterY=s.years;
}
E.interCheck=interCheck;
E.resolve=function(s,idx){const p=s.pending;if(!p)return null;const ev=IEV[p.key];const c=ev.ch[idx];const txt=c.run(s,p.ctx)||'';s.pending=null;countSpecies(s);updateClimate(s);
 const line='[Decision] '+p.t+' → '+c.l+' — '+txt;logEv(s,'choice',line);s.choices=(s.choices||0)+1;return txt;};

/* ---------- 재미 요소: 신의 힘·업적·시대·위험한 선택 ---------- */
E.POWER_MAX=200;
E.EVCOST={bloom:20,mild:20,cambrian:35,ozone:20,vent:15,boom:15,impact:30,basalt:30,methane:25,grb:40,supernova:40,reversal:15,iceage:20,anoxia:25,plague:25,comet:15,flare:25,volcano:25,cool:20,oxygen:20,civTech:40,civPeace:25,civGreen:25,civWar:30,civPlague:25,civGreed:20};
E.COST={editAll:40,editSplit:30,select:25,interCall:20};
E.canSpend=(s,c)=>!s.cfg.power||s.power>=c;
E.spend=function(s,c){if(!s.cfg.power)return true;if(s.power<c)return false;s.power-=c;return true;};
// 선택지 비용·성공 확률(실패하면 다른 결과)
(function(){const X=(k,i,o)=>Object.assign(IEV[k].ch[i],o);
 X('asteroid',1,{cost:30,p:0.75,fail:s=>'Orbit correction failed! '+EV.impact.run(s,true,10)});
 X('asteroid',2,{cost:20,p:0.85,fail:s=>'Guidance failed — it fell on a continent! '+EV.impact.run(s,true,10)});
 X('dominant',1,{cost:25});X('dominant',2,{cost:20});
 X('oxygen',1,{cost:20});X('oxygen',2,{cost:20});
 X('cold',1,{cost:25});X('cold',2,{cost:35,p:0.8,fail:s=>{s.fx.cold=Math.min(1,s.fx.cold+0.4);const k=killWhere(s,()=>0.1);return 'The gene insertion backfired! '+pct(k)+' of populations lost, and the cooling continues';}});
 X('hot',1,{cost:20});X('hot',2,{cost:25});
 X('alien',1,{cost:10});X('alien',2,{cost:15,p:0.7,fail:s=>{const t=topSpecies(s);if(!t)return 'failed';let k=0;for(const a of s.agents)if(a.sp===t.id&&s.rng()<0.6){a.B*=0.3;k++;}return 'The transplanted alien genes were rejected! '+E.spName(t)+': '+k+' populations weakened';}});
 X('supernova',1,{cost:30});X('supernova',2,{cost:20});
 X('land',1,{cost:30,p:0.85,fail:s=>{const k=killWhere(s,a=>a.ph.V.habitat>0.2?0.4:0);return 'The tolerance genes were not expressed properly! Coastal populations — '+pct(k)+' of populations lost';}});X('land',2,{cost:20});
 X('plague',1,{cost:15});X('plague',2,{cost:25,p:0.9,fail:(s,c)=>IEV.plague.ch[0].run(s,c)+' (the immunity genes did not work)'});
 X('volcano',1,{cost:20,p:0.8,fail:s=>'Pressure control failed! '+EV.basalt.run(s)});X('volcano',2,{cost:10});
 X('flare',1,{cost:20});X('flare',2,{cost:25});
 X('smart',1,{cost:30,p:0.75,fail:(s,c)=>{let k=0;const out=[];for(const a of s.agents){if(a.sp===c.sp&&s.rng()<0.8){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);s.atm.CO2+=0.02;s.fx.dust=Math.min(1,s.fx.dust+0.4);return 'The civilization destroyed itself in war! '+k+' populations lost; ash covers the sky';}});
 X('smart',2,{cost:15});
})();
const _resolve=E.resolve;
E.resolve=function(s,idx){const p=s.pending;if(!p)return null;const c=IEV[p.key].ch[idx];
 if(c.cost&&!E.spend(s,c.cost))return null;
 let ok=true;if(c.p&&s.rng()>c.p){ok=false;const run=c.run;c.run=c.fail;try{const t=_resolve(s,idx);s.lastOutcome={ok,txt:t};return t;}finally{c.run=run;}}
 const t=_resolve(s,idx);s.lastOutcome={ok,txt:t};return t;};
// 업적
const ACH=[
 ['split','First speciation','A second species branched off',10,s=>s.species.length>=2],
 ['d10','Diversity: 10 species','10 living species',10,s=>s.alive.length>=10],
 ['d50','Diversity: 50 species','50 living species',30,s=>s.alive.length>=50],
 ['d150','Explosion of life','150 living species',60,s=>s.alive.length>=150],
 ['oxy','Life that splits water','Oxygenic photosynthesizers spread',20,s=>!!s.ms.oxy],
 ['goe','Great Oxidation Event','Atmospheric oxygen passes 0.002 bar',40,s=>!!s.ms.goe],
 ['euk','Complex cells','Eukaryotes spread',30,s=>!!s.ms.euk],
 ['multi','Birth of multicellularity','Multicellular life appears',50,s=>!!s.ms.multi],
 ['pred','Food chain','The first predator appears',30,s=>!!s.ms.pred],
 ['land','Landfall','Life moves onto land',60,s=>!!s.ms.land],
 ['big','Giant','An organism 1 m or longer',50,s=>!!s.ms.big],
 ['endo','Warm blood','Warm-blooded life appears',40,s=>!!s.ms.endo],
 ['smart','Thinking beings','Intelligent life appears',100,s=>!!s.ms.smart],
 ['web','Balanced ecosystem','20+ species, with photosynthesis, chemosynthesis and ingestion each over 15% of biomass',40,s=>{const h=s.hist[s.hist.length-1];return s.alive.length>=20&&h&&h.fP>0.15&&h.fC>0.15&&h.fH>0.15;}],
 ['deep','Conquest of the deep','50+ populations of species preferring depth above 85%',20,s=>s.alive.some(id=>{const sp=s.species[id];return sp.n>=50&&decode(sp.ref).depth>0.85;})],
 ['extreme','Extreme survivor','A species with an optimal temperature above 87°C or below −23°C thrives',30,s=>s.alive.some(id=>{const sp=s.species[id];if(sp.n<30)return false;const t=decode(sp.ref).topt;return t>360||t<250;})],
 ['survive','Mass extinction survivor','Populations recover to 80% of their peak after a mass extinction',50,s=>s.lastMass!=null&&s.t-s.lastMass>20&&s.agents.length>=s.massPeak*0.8],
 ['snowout','Snowball escape','Life persists for over 200 Myr after becoming a snowball planet',50,s=>!!s.ms.snow&&s.years-s.ms.snow.y>2e8],
 ['alien','Outsider','An alien lineage survives for over 100 Myr',30,s=>s.alive.some(id=>{const sp=s.species[id];return sp.parent<0&&sp.id>0&&s.years-sp.bornY>1e8;})],
 ['breed','Breeder','Shifted a trait average substantially by artificial selection',30,s=>s.sel.some(se=>se.start!=null&&Math.abs((se.mean||0)-se.start)>0.15)],
 ['y10','A billion years of history','Life lasts 1 Gyr',20,s=>s.years>=1e9],
 ['y30','Three billion years of history','Life lasts 3 Gyr',40,s=>s.years>=3e9],
 ['y50','Five billion years of history','Life lasts 5 Gyr',60,s=>s.years>=5e9],
 ['civ0','Dawn of civilization','An intelligent, social species founds a civilization',80,s=>!!s.civ||!!(s.civHist&&s.civHist.length)],
 ['civ3','Industrial Revolution','A civilization reaches the Industrial Revolution',60,s=>!!(s.civ&&s.civ.stage>=3)||!!(s.civHist&&s.civHist.some(c=>c.stage>=3))],
 ['civ5','Space Age','A civilization goes beyond planetary orbit',100,s=>!!(s.civ&&s.civ.stage>=5)||!!(s.civHist&&s.civHist.some(c=>c.stage>=5))],
 ['civ6','Civilization of the stars','Reached an interstellar civilization',150,s=>!!s.civWin],
 ['civrec','From the ashes','A collapsed civilization rises again, higher than before',60,s=>!!(s.civ&&s.civ.recovered)],
 ['god','God of decisions','Made 5 decisions in choice events',20,s=>(s.choices||0)>=5],
];
E.ACH=ACH.map(([k,n,d,pts,f])=>({k,n,d,pts,f}));
E.RANKS=[[0,'Wandering observer'],[100,'Apprentice of evolution'],[250,'Gardener of life'],[450,'Conductor of ecosystems'],[700,'Planetary architect'],[1000,'Creator of life']];
E.rankOf=sc=>{let r=E.RANKS[0][1];for(const [m,n] of E.RANKS)if(sc>=m)r=n;return r;};
function achCheck(s){for(const a of E.ACH){if(s.ach[a.k])continue;let ok=false;try{ok=a.f(s);}catch(e){}if(ok){s.ach[a.k]={y:s.years};s.score+=a.pts;if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+Math.round(a.pts/2));logEv(s,'ach',`Achievement — ${a.n} (+${a.pts} pts${s.cfg.power?', power +'+Math.round(a.pts/2):''})`);}}}
// 시대
function eraOf(s){const m=s.ms,A=s.agents;if(!A.length)return '';
 if(s.civ)return s.civ.name+' · '+CIV_ST[s.civ.stage].n;
 if(s.clim.ice>0.85)return 'Snowball era';
 if(s.lastMass!=null&&s.t-s.lastMass<40)return 'Recovery after mass extinction';
 if(m.smart)return 'Age of intelligence';
 let land=0,big=0,multi=0,pred=0,euk=0,ox=0,chem=0;for(const a of A){const p=a.ph;if(!s.cell.ocean[a.c]&&p.V.habitat>0.5)land++;if(p.V.size>1)big++;if(p.multi>0.5&&p.V.size>1e-4)multi++;if(p.pred>0.4)pred++;if(p.euk)euk++;if(p.wP>0.4&&p.V.oxygenic)ox++;if(p.wC>0.5)chem++;}
 const n=A.length,f=x=>x/n;
 if(f(land)>0.1&&f(big)>0.02)return 'Age of land giants';
 if(f(land)>0.1)return 'Age of land life';
 if(f(multi)>0.1&&f(pred)>0.05)return 'Age of predatory seas';
 if(f(multi)>0.1)return 'Age of multicellular life';
 if(f(euk)>0.3)return 'Age of eukaryotes';
 if(f(ox)>0.3)return s.atm.O2>0.01?'Age of oxygen':'Age of cyanobacteria';
 if(f(chem)>0.4)return 'Age of vent microbes';
 return 'Age of primitive microbes';}
E.eraOf=eraOf;
function funTick(s){
 if(s.anim.length>20)s.anim.splice(0,s.anim.length-20);
 if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+10*s.cfg.tick/1e8);
 if(s.t%5!==0)return;
 achCheck(s);
 const e=eraOf(s);if(e&&e!==s.era){if(e===s._eraCand){s._eraCnt++;}else{s._eraCand=e;s._eraCnt=1;}
  if(s._eraCnt>=3||!s.era){const first=!s.era;s.era=e;s.eraY=s.years;if(!first&&!s.civ)logEv(s,'era','New era — '+e);if(!s.civ){const sn=s.eraSeen||(s.eraSeen={});s.anim.push({k:'era',txt:e,re:!!sn[e]});sn[e]=1;}}}
}
E.funTick=funTick;

/* ---------- 문명 ---------- */
const CIV_ST=[
 {n:'Hunter-gatherer',d:'Living in bands with fire and stone tools',dur:6e4},
 {n:'Agricultural Revolution',d:'Grows crops and settles in villages',dur:6e3},
 {n:'Ancient civilization',d:'Cities, writing, metal. Fire smelts ore',dur:4e3},
 {n:'Industrial Revolution',d:'Fossil fuels and machines. Greenhouse emissions begin',dur:300},
 {n:'Information Age',d:'Electricity, computers, planet-wide networks',dur:150},
 {n:'Space Age',d:'Leaving the planet for space. Can stop asteroids',dur:2e3},
 {n:'Interstellar civilization',d:'A civilization spread to other stars',dur:Infinity},
];
E.CIV_ST=CIV_ST;
E.CIV_REQ={neural:0.85,social:0.75,size:0.01,n:5};
const CSYL=['a','ba','ka','da','ra','ma','sa','ta','ha','na','e','o','u','i','ru','ki','so','mi','ne','te'];
const CSYL_R=['a','ba','ka','da','ra','ma','sa','ta','ha','na','e','o','u','i','ru','ki','so','mi','ne','te'];
function civName(r){let n='';const k=2+(r()<0.5?1:0);for(let i=0;i<k;i++){const j=Math.floor(r()*CSYL.length);n+=EN?CSYL_R[j]:CSYL[j];}return EN?n[0].toUpperCase()+n.slice(1):n;}
function civCandidate(s){let best=null,bs=-1;for(const id of s.alive){const sp=s.species[id];if(sp.n<2)continue;const V=decode(sp.ref);const R=E.CIV_REQ;
  const sc=Math.min(1,V.neural/R.neural)+Math.min(1,V.social/R.social)+Math.min(1,Math.log10(V.size/1e-6)/Math.log10(R.size/1e-6))+Math.min(1,sp.n/R.n)+(V.multicell>0.5&&V.cell_i?1:0);
  if(sc>bs){bs=sc;best={sp,V,score:sc};}}return best;}
E.civCandidate=civCandidate;
function civMembers(s){const m=[];for(const a of s.agents)if(a.civ)m.push(a);return m;}
E.civMembers=civMembers;
function civLog(s,kind,txt,key){s.civ.log.push({y:s.years,txt});logEv(s,kind,txt,key);const L=s.newEv[s.newEv.length-1];if(L)L.civ=1;}
function civForm(s,sp){
 const c={sp:sp.id,T0:s.clim.Ts,name:civName(s.rng)+' Civilization',stage:0,since:s.years,born:s.years,emit:1,growth:1,nukes:false,defense:0,collapses:0,peak:0,log:[],aquatic:false};
 s.civ=c;for(const a of s.agents)if(a.sp===sp.id)a.civ=1;
 civLog(s,'civ',`Dawn of civilization — ${E.spName(sp)} mastered fire, formed communities and founded the ${c.name}`,'civ');
 s.anim.push({k:'era',txt:c.name+' is born'});
 // 문명은 수천 년 단위로 바뀌므로 시간 흐름을 자동으로 늦춘다(문명이 사라지거나 별로 떠나면 되돌아간다)
 if(s.cfg.tick>1000){s.baseTick=s.cfg.tick;E.setTick(s,500);logEv(s,'event','Time slowed down to observe the civilization (1 step = 500 years, finer as the civilization advances)');}
}
function civAsk(s,key){const ev=IEV[key];if(!ev||s.pending||s.noInteract||(s.cfg.inter==null?1:s.cfg.inter)<=0)return;const ctx=ev.cond?ev.cond(s):{};if(!ctx)return;if(ev.pre)ev.pre(s);s.pending={key,ctx,t:ev.t,text:ev.text(s,ctx),ch:ev.ch.map(c=>({l:c.l,d:c.d})),y:s.years};}
const civTickFor=c=>c.stage===0?500:c.stage<=2?100:10; // 단계가 빨라질수록 더 촘촘한 시간으로
E.setTick=function(s,t){s.cfg.tick=t;for(const a of s.agents)a.ph=pheno(a.g,s);};
// 수중 농업 문명의 육상 진화 시도: 농업 혁명 단계의 물속 문명은 물가에 밭을 일구며 몸이 뭍에 맞게 조금씩 바뀝니다.
// 육상 적응 50% 이상 + 문명 개체군의 절반 이상이 육지에 살면 '정착'으로 보고 멈춥니다.
function civLandTry(s,c,mem,tk){
 // 시작: 농업 혁명 단계의 물속 문명. 한번 시작하면 붕괴로 수렵·채집 단계(0)로 밀려나도 멈추지 않고 이어 갑니다.
 // 정착 전에는 다음 단계로 넘어가지 않습니다(아래 block) → '단계를 벗어나 중간에 멈춤'이 없습니다.
 const settled=c.hab>=0.5&&c.landFrac>=0.5;
 const on=!settled&&(c.landTry?c.stage<=1:(c.stage===1&&c.aquatic));
 if(on&&!c.landTry){c.landTry=true;c.landY=c.landY||s.years;civLog(s,'civ',EN?`${c.name} attempts to evolve onto land — farming the shores, its body slowly adapts to dry ground`:`${c.name}이(가) 육상 진화를 시도합니다 — 물가에 밭을 일구며 몸이 조금씩 뭍에 맞게 바뀌어 갑니다`);s.anim.push({k:'era',txt:c.name+(EN?' · Land-evolution attempt':' · 육상 진화 시도')});}
 else if(!on&&c.landTry){c.landTry=false;
  if(settled){c.landDone=s.years;civLog(s,'good',EN?`${c.name} has settled on land — the land-evolution attempt succeeded (${E.fmtYears(s.years-(c.landY||s.years))})`:`${c.name}이(가) 육지에 정착했습니다 — 육상 진화 시도 성공(${E.fmtYears(s.years-(c.landY||s.years))} 걸림)`);}
  else logEv(s,'event',EN?`${c.name}'s land-evolution attempt paused`:`${c.name}의 육상 진화 시도가 멈췄습니다`);}
 if(!c.landTry)return;
 const C=s.cell,W=s.W,H=s.H;
 const k=Math.min(0.06,0.012*tk/1000); // 1000년에 약 1.2%p씩
 // 물속 구성원은 양서형(육상 적응 0.5)까지만 올립니다: 0.5를 넘으면 물속에서 오히려 숨이 막혀(스트레스) 개체군이 줄어듭니다.
 // 뭍에 오른 구성원만 완전 육상형(0.72)까지 올립니다.
 const up=[['dryTol',0.45,0.6],['radres',0.6,0.5]],dn=[['saltopt',0.08,0.6]];
 const pB=Math.min(0.5,tk/4000),ri=GI.repro,si=GI.skeleton,hi=GI.habitat;
 const push=(g,btn,ht)=>{const tH=toNorm(hi,ht);if(g[hi]<tH)g[hi]=Math.min(tH,g[hi]+k);
  for(const [key,t,w] of up){const i=GI[key];if(g[i]<t)g[i]=Math.min(t,g[i]+k*w);}for(const [key,t,w] of dn){const i=GI[key];if(g[i]>t)g[i]=Math.max(t,g[i]-k*w);}
  if(btn&&g[hi]>0.35){let m=toReal(ri,g[ri]);if((m&16)&&!(m&32)){m|=32;g[ri]=m/255;}if(toReal(si,g[si])<3)g[si]=1;}}; // 체외수정 → 체내수정, 내골격(뭍에서 몸무게를 버팀)
 // 물가 개척: 바다 칸의 구성원 일부가 바로 옆 뭍(해안 우선)으로 옮겨 갑니다. 적응도가 높을수록 자주 옮깁니다
 const pMove=Math.min(0.5,tk/2000)*clamp((c.hab-0.15)/0.35,0,1);
 const sps=new Set();
 for(const a of mem){
  if(C.ocean[a.c]&&pMove>0&&s.rng()<pMove){const x0=a.c%W,y0=Math.floor(a.c/W);let best=-1,bs=-1;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y0+dy;if(yy<0||yy>=H||(!dx&&!dy))continue;const q=yy*W+(x0+dx+W)%W;if(C.ocean[q])continue;const sc=(C.coast[q]?2:1)+s.rng();if(sc>bs){bs=sc;best=q;}}
   if(best>=0)a.c=best;
   else{let bd=1e9,bq=-1;for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const yy=y0+dy;if(yy<0||yy>=H)continue;const q=yy*W+(x0+dx+W)%W;if(C.ocean[q])continue;const d=dx*dx+dy*dy;if(d<bd){bd=d;bq=q;}}
    if(bq>=0){const bx=bq%W,by=Math.floor(bq/W);let ddx=bx-x0;if(ddx>W/2)ddx-=W;if(ddx<-W/2)ddx+=W;const nq=clamp(y0+Math.sign(by-y0),0,H-1)*W+(x0+Math.sign(ddx)+W)%W;a.c=nq;}}} // 뭍이 멀면 한 칸씩 다가갑니다
  push(a.g,s.rng()<pB,C.ocean[a.c]?0.5:0.72);a.ph=pheno(a.g,s);
  if(!C.ocean[a.c])a.B=Math.min(a.ph.Bmax,a.B*(1+0.06*Math.min(1,tk/500))+0.03*Math.min(1,tk/500)); // 물가의 밭: 뭍에 오른 구성원은 농사로 먹고삽니다(개체군 수와 상관없이)
 a.rgb=null;a.rgbP=null;sps.add(a.sp);}
 // 종의 기준 유전체도 함께 옮깁니다: 같은 종 안의 적응으로 두어, 형질이 바뀌었다고 곧바로 새 종으로 갈라지지 않게
 const refH=0.5+0.22*clamp(c.landFrac*2,0,1);
 for(const id of sps){const sp=s.species[id];if(!sp)continue;push(sp.ref,true,refH);const V=decode(sp.ref),d=E.describe(V);sp._V=null;if(d!==sp.desc){sp.desc=d;sp.kind=E.kindOf(V);sp.ver=(sp.ver||0)+1;}}
}
function civTick(s){
 const c=s.civ;
 if(!c){if(!s.civWin&&s.t%5===0){const cand=civCandidate(s);if(cand){const V=cand.V,R=E.CIV_REQ;if(V.neural>=R.neural&&V.social>=R.social&&V.size>=R.size&&V.multicell>0.5&&V.cell_i===1&&cand.sp.n>=R.n)civForm(s,cand.sp);}}return;}
 const mem=civMembers(s);
 if(!mem.length){civLog(s,'bad',`${c.name} has vanished — the species that formed it went extinct`);s.civHist=(s.civHist||[]).concat([{name:c.name,stage:c.stage,from:c.born,to:s.years}]);s.civ=null;if(s.baseTick&&s.cfg.tick!==s.baseTick){E.setTick(s,s.baseTick);logEv(s,'event','Time returned to geological pace (1 step = '+E.fmtYears(s.baseTick)+')');}return;}
 const tk=s.cfg.tick;const C=s.cell;
 let land=0,hab=0,via=0,aggr=0;for(const a of mem){if(!C.ocean[a.c])land++;hab+=a.ph.V.habitat;via+=a.via;aggr+=a.ph.V.aggress;}
 hab/=mem.length;via/=mem.length;aggr/=mem.length;c.aquatic=hab<0.5;c.hab=hab;c.landFrac=land/mem.length;c.pop=mem.length;c.via=via;c.aggr=aggr;if(mem.length>c.peak)c.peak=mem.length;
 // 문명을 이끄는 종: 구성원은 세대를 거치며 새 종으로 갈라집니다(계통은 이어짐). 세운 종이 '멸종'으로 보여도 후손 종이 문명을 이어 가므로, 지금 가장 많은 종을 따로 기록합니다
 {const cnt={};let bi=c.sp,bn=-1;for(const a of mem){const v=(cnt[a.sp]=(cnt[a.sp]||0)+1);if(v>bn){bn=v;bi=a.sp;}}c.spNow=bi;c.spCnt=cnt;}
 civLandTry(s,c,mem,tk);
 // 문명 구성원: 협력·도구로 더 잘 살고 더 잘 퍼진다
 const f=Math.min(1,tk/500);if(mem.length<s.cfg.cap*0.2){const bo=1+0.04*(c.stage+1)*c.growth*f;for(const a of mem){a.B=Math.min(a.ph.Bmax,a.B*bo+0.02*c.stage*f);}}
 // 다른 생물에 대한 압력(서식지 잠식·사냥)
 if(c.stage>=1){const occ=new Uint8Array(s.W*s.H);for(const a of mem)occ[a.c]=1;const press=Math.min(0.12,0.01*c.stage*(c.wild==='hunt'?1.8:c.wild==='keep'?0.6:1)*Math.min(1,tk/1000));for(const a of s.agents){if(a.civ||!occ[a.c])continue;if(c.wild==='keep'&&a.ph.wP>0.5){a.B=Math.min(a.ph.Bmax,a.B*1.05);continue;}a.B*=1-press;}}
 // 배출(산업 이후). 인류는 약 170년간 대기 CO2를 약 0.00013 bar 늘렸다
 if(c.stage>=3){const e=8e-5*(tk/100)*Math.min(1.5,mem.length/100)*c.emit*(c.stage>=4?1.3:1);s.atm.CO2+=Math.min(e,0.01);s.atm.CH4+=e*0.01;c.co2rate=e/(tk/100);}else if(c.stage>=1){s.atm.CH4+=2e-7*(tk/100);c.co2rate=0;}else c.co2rate=0;
 c.defense=c.stage>=5?0.95:c.stage>=4?0.5:0;
 // 다음 단계
 let block=null;
 if(c.stage>=1&&c.aquatic)block='Fire cannot be lit underwater, so it cannot advance to metal and machines (needs 50%+ land adaptation)';
 else if(c.landTry)block='Still moving ashore: at least half of its populations must settle on land before it can advance to metal and machines (land-evolution attempt in progress)';
 else if(c.stage>=1&&s.atm.O2<0.1)block='Atmospheric oxygen below 0.1 bar makes fire hard to sustain (smelting metal needs fire)';
 c.block=block;
 // 막혀 있으면 오래 느린 시간으로 둘 이유가 없다 → 지질 시간으로, 막힘이 풀리면 다시 느리게
 if(block){if(!c.landTry||s.years-(c.landY||s.years)>3e5)c.blockT=(c.blockT||0)+tk;if(c.blockT>5e4&&s.baseTick&&s.cfg.tick<s.baseTick){c.wasBlocked=1;E.setTick(s,s.baseTick);civLog(s,'event',c.name+' has stagnated ('+block.split('(')[0]+'). Time returns to geological pace');}}
 else{c.blockT=0;if(c.wasBlocked&&c.stage>=1&&s.cfg.tick>1000&&c.stage<6){c.wasBlocked=0;if(!s.baseTick)s.baseTick=s.cfg.tick;E.setTick(s,civTickFor(c));civLog(s,'event',c.name+'\'s stagnation ended. Time slows down again');}
  else if(s.cfg.tick<=1000&&c.stage<6&&s.cfg.tick!==civTickFor(c))E.setTick(s,civTickFor(c));}
 if(!block&&c.stage<6){const p=1-Math.exp(-tk/CIV_ST[c.stage].dur*Math.sqrt(c.growth));if(s.rng()<p){c.stage++;c.since=s.years;const st=CIV_ST[c.stage];civLog(s,'civ',`${c.name} — ${st.n}: ${st.d}`);s.anim.push({k:'era',txt:c.name+' · '+st.n});
   c.asked=c.asked||{};const ask={1:'civWild',3:'civInd',4:'civNuke',5:'civSpace'}[c.stage];if(ask&&!c.asked[ask]){c.asked[ask]=1;civAsk(s,ask);}
   if(c.stage===6){civLog(s,'big',`${c.name} has reached another star — life from this planet now spreads into the galaxy`);s.civWin=s.civWin||{y:s.years,name:c.name};
    s.civHist=(s.civHist||[]).concat([{name:c.name,stage:6,from:c.born,to:s.years,win:true}]);for(const a of mem)a.civ=0;s.civ=null;
    if(s.baseTick&&s.cfg.tick!==s.baseTick){E.setTick(s,s.baseTick);logEv(s,'event','Time returned to geological pace');}return;}}}
 // 붕괴 위험(1000년당): 전쟁·기후·핵
 const agr=c.stage===1?0.1:1; // 농업 혁명 단계: 정착 농경은 쉽게 무너지지 않습니다(붕괴 위험 1/10). 무너져도 아래에서 후퇴하지 않을 확률이 따로 있습니다
 const pf=c.peaceUntil>s.years?0.2:1,war=0.012*aggr*(1+c.stage)*agr*pf,clim=(Math.max(0,0.45-via)*0.04+(c.stage>=3?Math.max(0,(s.clim.Ts-c.T0)-2)*0.05:0))*agr,nuke=c.nukes&&c.stage>=4?0.6*(0.3+aggr)*pf:0;
 c.risk={war,clim,nuke};
 if(c.stage>=1&&c.stage<6){let p=1-Math.exp(-(war+clim+nuke)*tk/1000);if(tk>2e4)p=Math.min(p,0.08);const fw=c.forceWar;c.forceWar=0;if(fw)p=1;if(s.rng()<p){
  const r=fw?nuke:s.rng()*(war+clim+nuke);let why,kill,drop;
  if(r<nuke){why='nuclear war';kill=0.75;drop=c.stage;s.fx.dust=Math.min(1,s.fx.dust+0.7);s.fx.uv=Math.max(s.fx.uv,0.4);}
  else if(fw||r<nuke+war){why='great war';kill=0.45;drop=c.stage>=2?Math.min(c.stage-1,2):c.stage;}
  else{why='climate disaster and famine';kill=0.4;drop=Math.min(c.stage,1);}
  // 농업 혁명 단계: 대전쟁·기근으로 개체군을 크게 잃어도 밭과 마을이 남으면 수렵·채집으로 돌아가지 않을 수 있습니다
  let held=false;if(c.stage===1&&drop>0&&r>=nuke){const ph=0.5+(c.wild==='keep'?0.15:c.wild==='hunt'?-0.1:0)+Math.min(0.15,(s.years-c.since)/4e4);if(s.rng()<ph){held=true;drop=0;}}
  let k=0;const out=[];for(const a of s.agents){if(a.civ&&s.rng()<kill){k++;C.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);
  if(held){c.held=(c.held||0)+1;c.lastCrisis=s.years;civLog(s,'bad',EN?`${c.name} survived a ${why} — lost ${k} populations, but its fields and villages held, so it stays in the Agricultural Revolution`:`${c.name}이(가) ${why}을 견뎌 냈습니다 — 개체군 ${k}개를 잃었지만 밭과 마을이 남아 농업 혁명 단계를 지켰습니다`);updateClimate(s);}else{
  c.stage=Math.max(0,c.stage-drop);c.since=s.years;c.collapses++;c.lastCollapse=s.years;c.collapsedFrom=c.stage+drop;
  civLog(s,'bad',EN?`${c.name} collapsed (${why}) — lost ${k} populations and fell back to the ${CIV_ST[c.stage].n} stage`:`${c.name} collapse — ${why}${/[가-힣]$/.test(why)&&((why.charCodeAt(why.length-1)-0xac00)%28)?'':''}: ${k} lost, ${CIV_ST[c.stage].n} stage`);updateClimate(s);}}}
 if(c.collapses&&c.stage>(c.collapsedFrom||0))c.recovered=true;
}
E.civTick=civTick;
// 문명 선택 사건(단계 진입 때 바로 묻는다)
Object.assign(IEV,{
 civWild:{t:'Relations with other life',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name} has begun farming. How will it treat the other organisms around it?`,
  ch:[{l:'Hunt and clear the land',d:'The civilization grows fast but surrounding life declines sharply (risk of mass extinction).',run:s=>{s.civ.wild='hunt';s.civ.growth=1.3;return 'Burned forests and expanded hunting grounds';}},
      {l:'Domesticate crops and livestock',d:'Plant-like organisms thrive alongside the civilization. Normal growth.',run:s=>{s.civ.wild='keep';return 'Began domesticating crops and livestock';}},
      {l:'Coexist with nature',d:'Little harm to surrounding life. Growth is slower instead.',run:s=>{s.civ.wild='coexist';s.civ.growth=0.75;return 'Chose to grow slowly while protecting forests and seas';}}]},
 civInd:{t:'Crossroads of the Industrial Revolution',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name} has invented machines. What energy will power the civilization? (atmospheric CO₂ now ${(s.atm.CO2*1000).toFixed(2)} mbar)`,
  ch:[{l:'Burn fossil fuels freely',d:'Fast development but 1.6× CO₂ emissions. If the climate collapses, so does the civilization.',run:s=>{s.civ.emit=1.6;s.civ.growth*=1.4;return 'Coal and oil push the civilization upward';}},
      {l:'Strike a balance',d:'Normal speed, normal emissions.',run:()=>'Chose a mix of energy sources'},
      {l:'Clean energy first',d:'Cuts emissions to 30% but slows development.',cost:15,run:s=>{s.civ.emit=0.3;s.civ.growth*=0.7;return 'Pours effort into solar, wind and fusion research';}}]},
 civNuke:{t:'Fire of the atom',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name} has discovered the power of the atomic nucleus. The more predatory the species, the more likely it uses it for war (this civilization's aggression ${Math.round((s.civ.aggr||0)*100)}%).`,
  ch:[{l:'Build nuclear weapons',d:'Creates a risk that nuclear war topples the civilization.',run:s=>{s.civ.nukes=true;return 'Nuclear weapons were built';}},
      {l:'Ban them by treaty',d:'No risk of nuclear war.',cost:10,run:s=>{s.civ.nukes=false;return 'A treaty banning nuclear weapons was signed';}}]},
 civSpace:{t:'To space',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name} has reached planetary orbit. What will it focus on now?`,
  ch:[{l:'Race for the stars',d:'Twice as fast toward an interstellar civilization.',run:s=>{s.civ.growth*=2;return 'Began building ships bound for other stars';}},
      {l:'Restore the home planet first',d:'Brings CO₂ back toward pre-industrial levels and reduces climate risk. Expansion into space slows.',cost:20,run:s=>{s.atm.CO2=Math.max(s.atm.CO2*0.4,4e-4);s.civ.emit=0.1;s.civ.growth*=0.7;return 'Restores the planet by locking carbon back underground';}}]},
});

/* ---------- 유전자 조작·인공 선택·이름 ---------- */
E.editSpecies=function(s,spId,g,mode){
 g=normShare(new Float32Array(g));const sp=s.species[spId];const mem=s.agents.filter(a=>a.sp===spId);if(!mem.length)return null;
 let target=sp,list=mem;
 if(mode==='split'){list=mem.filter((_,i)=>i%2===0);target=newSpecies(s,sp,g,(E.spName(sp)+' (edited)').slice(0,40));}
 else{sp.ref=new Float32Array(g);const V=decode(g);sp.desc=E.describe(V);sp.kind=E.kindOf(V);sp.edited=true;}
 for(const a of list){a.g=new Float32Array(g);a.sp=target.id;a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;}
 countSpecies(s);
 logEv(s,'event','[Genetic engineering] '+E.spName(sp)+(mode==='split'?': '+list.length+' populations split off as new species '+E.spName(target)+'':' — rewrote the genome of all '+list.length+' populations'));
 return target;
};
E.addSelection=function(s,spId,gi,dir,str){const id=s.sel.length;let sm=0,sn=0;for(const a of s.agents)if(a.sp===spId){sm+=a.g[gi];sn++;}const se={id,root:spId,gi,dir,str,on:true,mean:sn?sm/sn:0,start:sn?sm/sn:0,from:s.years};s.sel.push(se);let k=0;for(const a of s.agents)if(a.sp===spId){a.sel=id;k++;}
 logEv(s,'event',`[Artificial selection] ${E.spName(s.species[spId])} lineage: favoring populations where '${GENES[gi].n}' is ${dir>0?'higher':'lower'}`);return se;};
E.stopSelection=function(s,id){const se=s.sel[id];if(!se)return;se.on=false;logEv(s,'event',`[Artificial selection] '${GENES[se.gi].n}' selection stopped`);};
/* 숲속의 담: 뭍에 사는 식물 종의 이름을 '담'·'숲속의 담'(띄어쓰기 무시) 또는 'Dam'·'Dam in the forest'·'Dam of the Forest'(대소문자 무시)로 바꾸면 숲의 신이 깨어납니다 */
const damKey=n=>String(n||'').replace(/\s+/g,'').toLowerCase();const DAM_NAMES=['담','숲속의 담','dam','dam in the forest','dam of the forest'].map(damKey);
E.damName=n=>DAM_NAMES.includes(damKey(n));
E.damOK=sp=>{const V=decode(sp.ref);return E.kindOf(V)==='plant'&&V.habitat>0.55;};
E.damAlive=s=>{const d=s.dam;if(!d)return false;const sp=s.species[d.sp];return !!sp&&sp.died<0&&E.damName(E.spName(sp));};
function damHold(s,k,on){const d=s.dam;if(!d)return;d.h=d.h||{};if(on&&!d.h[k])logEv(s,'tip',"[Caution] Values have crossed the @@ tipping point. The Forest God Dam is holding it back, but if Dam disappears it may tip at once".replace('@@',{"soil":"desertification","eux":"ocean euxinia","col":"ecosystem collapse"}[k]),'dam_hold');d.h[k]=!!on;}
E.rename=function(s,spId,name){const sp=s.species[spId];const nm=(name||'').trim().slice(0,40);if(nm&&E.damName(nm)&&!E.damOK(sp))return 'blocked'; // 숲의 이름은 육상 식물에만
 sp.custom=nm||null;
 if(nm&&sp.died<0&&E.damName(nm)&&E.damOK(sp)&&!(E.damAlive(s)&&s.dam.sp===spId)){const first=!s.ms.damgod;s.dam={sp:spId,y:s.years,h:{}};if(first)s.ms.damgod={t:s.t,y:s.years};logEv(s,'big',first?"Secret milestone — Birth of the Forest God: a plant that took the forest's name has awakened. While this species lives, desertification, ocean euxinia and ecosystem collapse will not cross their thresholds":"The Forest God Dam has awakened again — while this species lives, desertification, ocean euxinia and ecosystem collapse will not cross their thresholds",'damgod');return 'dam';}
 return null;};

/* ---------- 티핑포인트 ----------
 양의 되먹임이 있는 상태는 문턱을 넘으면 스스로 굴러가고, 되돌리려면 넘어간 문턱보다 훨씬 좋은 조건이 필요하다(이력 현상). */
E.TIP={soilVc:0.4,soilG:1e7,soilE:1e6,euxOn:1,euxOff:0.5,colOn:0.2,colOff:0.45,goe:0.001};
function tipTick(s,lfill,tk){const C=s.cell,N=s.W*s.H,dt=s.cfg.tick,T=s.tip,TP=E.TIP;
 const dam=E.damAlive(s);if(s.dam&&!dam&&!s.dam.gone){s.dam.gone=true;s.dam.h={};const dsp=s.species[s.dam.sp];logEv(s,'bad',dsp&&dsp.died>=0?"The Forest God Dam has gone extinct — its protection against tipping points has ended":"The Forest God has lost its name — its protection against tipping points has ended",'damgone');}
 // ① 토양–식생: 식물이 흙을 만들고, 흙이 식물을 키운다. 식생이 문턱 아래로 줄면 흙이 씻겨 나간다
 const g=dt/TP.soilG,e=dt/TP.soilE;let hm=0,la=0,gr=0;
 for(let c=0;c<N;c++){if(C.ocean[c])continue;const cp=C.capP[c];const v=cp>0?lfill[c]/cp:0;let S=C.hum[c];
  S=v>0.03?(S+g*v)/(1+g*v+e*Math.max(0,1-v/TP.soilVc)):S/(1+e);C.hum[c]=S;const ar=C.area[c];hm+=S*ar;la+=ar;if(S>0.4)gr+=ar;}
 s.humMean=la?hm/la:0;const so=T.soil;so.gf=la?gr/la:0;so.peak=Math.max(so.peak*Math.exp(-dt/3e8),so.gf);
 const dwell=so.y==null||s.years-so.y>1e8; // 짧은 출렁임은 상태 전환으로 치지 않는다
 if(so.state!=='green'&&so.gf>0.25&&(so.state==='none'||(so.gf>0.8*so.peak&&dwell))){if(so.state==='desert'){logEv(s,'good','Soil and vegetation recovered — desertification reversed');}else logEv(s,'tip','Tipping point: land greening — plants and soil now sustain each other. Faster weathering lowers CO₂ and cools the planet','tip_green');so.state='green';so.y=s.years;}
 else if(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25&&dwell){if(dam)damHold(s,'soil',true);else{so.state='desert';so.y=s.years;so.n++;logEv(s,'tip','Tipping point: desertification — as vegetation collapsed, the soil washed away and plants struggle to return','tip_desert');}}
 if(dam&&!(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25))damHold(s,'soil',false);
 // ② 해양 황화: 산소 공급보다 소비(영양분·수온)가 커지면 황산염 환원균이 황화수소를 뿜고, 그것이 산소를 더 빼앗는다
 s.Tbase+=(s.clim.Ts-s.Tbase)*(1-Math.exp(-dt/5e7));
 const eu=T.eux;const raw=0.01*(1+2.5*s.fx.bloom)*(1+0.35*Math.max(0,Math.log2((s.phos||2)/2)))/* 인산염이 많으면 부영양화 */*(1+Math.min(0.6,Math.max(0,s.clim.Ts-Math.max(291,s.Tbase))/6))/Math.max(1e-4,s.atm.O2);
 const D=raw*(eu.on?1.8:1);eu.D+=(D-eu.D)*Math.min(1,dt/1e6*0.5);
 if(s.atm.O2<0.006&&eu.armed){eu.armed=false;eu.on=false;} // 산소가 원생누대 수준으로 돌아가면 '무너질 산소 바다'가 더는 없습니다
 if(s.atm.O2>0.05)eu.armed=true; // 바다 전체에 산소가 퍼진 뒤에야 '산소 바다'가 무너질 수 있다
 if(dam&&!(eu.armed&&!eu.on&&eu.D>TP.euxOn))damHold(s,'eux',false);
 if(eu.armed){if(!eu.on&&eu.D>TP.euxOn){if(dam)damHold(s,'eux',true);else{eu.on=true;eu.y=s.years;eu.n++;logEv(s,'tip','Tipping point: ocean euxinia — the sea lost its oxygen and filled with hydrogen sulfide, which steals even more oxygen and sustains itself','tip_eux');}}
  else if(eu.on&&eu.D<TP.euxOff){eu.on=false;eu.y=s.years;logEv(s,'good','Oxygen returned to the sea — the euxinia is over');}}
 eu.e+=((eu.on?1:0)-eu.e)*Math.min(1,dt/2e6);if(eu.e<0.003)eu.e=0;
 // ③ 생태계 붕괴: 다양성·기능이 무너지면 회복력이 빠르게 줄고, 되살아나는 데는 훨씬 오래 걸린다
 if(s.t%5===0||!s.eco)s.eco=E.ecology(s);
 const co=T.col,Sn=s.alive.length;co.Smax=Math.max(co.Smax*Math.exp(-dt/5e7),Sn);
 const tgt=(s.eco?s.eco.stab:0)*Math.min(1,Sn/(0.5*co.Smax));co.R+=(tgt-co.R)*(1-Math.exp(-dt/(tgt<co.R?1e6:1e7)));
 if(co.R>0.5)co.armed=true;
 if(dam&&!(co.armed&&!co.on&&co.R<TP.colOn))damHold(s,'col',false);
 if(co.armed&&!co.on&&co.R<TP.colOn){if(dam)damHold(s,'col',true);else{co.on=true;co.y=s.years;co.n++;logEv(s,'tip','Tipping point: ecosystem collapse — functional groups broke down and the nutrient cycle was cut. Recovery may take tens of millions of years','tip_col');}}
 else if(co.on&&co.R>TP.colOff){co.on=false;co.y=s.years;logEv(s,'good','The ecosystem recovered — the food web and nutrient cycle reconnected');}
}
E.tipRisk=function(s){const T=s.tip,TP=E.TIP;const dh=E.damAlive(s)&&s.dam.h||{};return {
 goe:{v:T.goe.done?1:Math.min(1,s.atm.O2/TP.goe),on:T.goe.done},
 soil:{held:!!dh.soil,v:T.soil.state==='green'?Math.max(0,1-(T.soil.gf/Math.max(1e-6,T.soil.peak)-0.45)/0.55):0,on:T.soil.state==='desert'},
 eux:{held:!!dh.eux,v:T.eux.armed?Math.min(1.5,T.eux.D/(T.eux.on?TP.euxOff:TP.euxOn)):0,on:T.eux.on},
 col:{held:!!dh.col,v:T.col.armed?Math.min(1.5,TP.colOn/Math.max(0.01,T.col.R)):0,on:T.col.on}};};
/* ---------- 생태계 분석 ----------
 영양 단계(TL): 생산자=1, 분해자=2(죽은 유기물이 1단계), 포식자=1+먹이의 평균 TL(최근 실제로 먹은 양으로 가중).
 혼합영양은 에너지를 얻는 비율대로 섞는다. 다양성은 섀넌 지수 H=-Σp·ln p, 균등도 J=H/ln S. */
E.ROLES={prodP:['Photosynthetic producer','#7ddc6a'],prodC:['Chemosynthetic producer','#ffb36b'],mix:['Mixotroph','#c9d36b'],dec:['Decomposer','#b48a6a'],cons:['Primary consumer','#6cc6ff'],top:['Top predator','#ff6b8a']};
E.ecology=function(s){
 const A=s.agents,C=s.cell,M={};let tot=0,totB=0;const hab={deep:0,shallow:0,land:0};
 for(const a of A){const p=a.ph;let m=M[a.sp];if(!m)m=M[a.sp]={id:a.sp,n:0,bio:0,wP:0,wC:0,wH:0,ag:0,size:0};
  const b=Math.max(0.05,a.B)*Math.pow(Math.max(1e-7,p.V.size),0.25);
  m.n++;m.bio+=b;m.wP+=b*p.wP;m.wC+=b*p.wC;m.wH+=b*p.wH;m.ag+=b*p.V.aggress;m.size+=Math.log10(Math.max(1e-7,p.V.size));tot++;totB+=b;
  if(!C.ocean[a.c])hab.land+=b;else if(C.elev[a.c]>-1.5)hab.shallow+=b;else hab.deep+=b;}
 const L=Object.values(M);
 for(const m of L){m.wP/=m.bio;m.wC/=m.bio;m.wH/=m.bio;m.ag/=m.bio;m.size=Math.pow(10,m.size/m.n);m.TL=1+m.wH;m.fl=s.species[m.id].fl||{};}
 for(let it=0;it<8;it++)for(const m of L){const fl=m.fl;let w=0,t=0;for(const k in fl){const q=M[k];if(!q)continue;w+=fl[k];t+=fl[k]*q.TL;}
  const preyTL=w>0?t/w:1.5;const pr=m.wH*Math.min(1,m.ag*1.2),de=m.wH-pr;m.TL=(m.wP+m.wC)*1+de*2+pr*(1+preyTL);}
 const links=[];let H=0,mTL=0,xTL=1;const fr={prodP:0,prodC:0,mix:0,dec:0,cons:0,top:0},nr={prodP:0,prodC:0,mix:0,dec:0,cons:0,top:0};
 for(const m of L){const p=m.n/tot;H-=p*Math.log(p);mTL+=m.TL*m.bio/totB;if(m.n>=2&&m.TL>xTL)xTL=m.TL;
  m.role=m.wP>=0.5?'prodP':m.wC>=0.5?'prodC':m.wH>=0.5?(m.ag>0.45?(m.TL>=2.8?'top':'cons'):'dec'):'mix';
  fr[m.role]+=m.bio/totB;nr[m.role]++;m.prey=0;m.preds=0;}
 let fsum=0;for(const m of L)for(const k in m.fl){if(!M[k])continue;links.push([+k,m.id,m.fl[k]]);fsum+=m.fl[k];M[k].preds++;m.prey++;}
 const S=L.length,J=S>1?H/Math.log(S):0;const conn=S>0?links.filter(l=>l[2]>fsum*0.002).length/S:0; // 연결 밀도: 종 하나당 평균 먹이 관계 수
 // 핵심종: 먹이 관계로 이어진 종이 많은데 생물량은 적은 종(사라지면 영향이 몸집보다 크다)
 for(const m of L){const deg=m.prey+m.preds;m.key=deg*(m.TL-0.5)/Math.sqrt(Math.max(0.002,m.bio/totB));}
 const key=L.filter(m=>m.prey+m.preds>=3).sort((a,b)=>b.key-a.key).slice(0,3).map(m=>m.id);
 // 안정성: 기능 그룹마다 같은 일을 하는 종이 여럿 있을수록(중복성), 고를수록, 먹이 관계가 촘촘할수록 높다
 const groups=Object.values(nr).filter(v=>v>0).length;let red=0;for(const k in nr)if(nr[k]>0)red+=Math.min(1,Math.log(1+nr[k])/Math.log(6))*(fr[k]>0.02?1:0.3);
 const stab=S<2?0:Math.min(1,0.45*red/Math.max(1,groups)+0.35*J+0.2*Math.min(1,conn/3))*Math.min(1,S/8);
 return {sp:M,list:L,links,H,J,S,mTL,xTL,conn,fr,nr,hab:{deep:hab.deep/totB||0,shallow:hab.shallow/totB||0,land:hab.land/totB||0},key,stab,totB,fsum};
};
/* ---------- 기록 ---------- */
function record(s){
 const A=s.agents,n=A.length;const mean=new Float32Array(NG),sd=new Float32Array(NG);
 let bio=0,fP=0,fC=0,fH=0,land=0;
 for(const a of A){bio+=a.B;fP+=a.B*a.ph.wP;fC+=a.B*a.ph.wC;fH+=a.B*a.ph.wH;if(!s.cell.ocean[a.c])land++;for(let i=0;i<NG;i++)mean[i]+=a.g[i];}
 if(n){for(let i=0;i<NG;i++)mean[i]/=n;for(const a of A)for(let i=0;i<NG;i++){const d=a.g[i]-mean[i];sd[i]+=d*d;}for(let i=0;i<NG;i++)sd[i]=Math.sqrt(sd[i]/n);}
 const ec=E.ecology(s);s.eco=ec;
 s.hist.push({t:s.t,y:s.years,T:s.clim.Ts,O2:s.atm.O2,CO2:s.atm.CO2,CH4:s.atm.CH4,P:s.P,n,sp:s.alive.length,bio,fP:bio?fP/bio:0,fC:bio?fC/bio:0,fH:bio?fH/bio:0,land:n?land/n:0,mean,sd,L:s.star.L,H:ec.H,J:ec.J,mTL:ec.mTL,xTL:ec.xTL,conn:ec.conn,prd:ec.fr.top+ec.fr.cons,dec:ec.fr.dec,stab:ec.stab,hum:s.humMean,res:s.tip.col.R,eux:Math.min(3,s.tip.eux.D),rec:s.reg.rec});
 for(const id of s.alive){const sp=s.species[id];if(sp.fl)for(const k in sp.fl){sp.fl[k]*=0.55;if(sp.fl[k]<0.02||s.species[k].died>=0)delete sp.fl[k];}}
 for(const id of s.alive){const sp=s.species[id];sp.h.push(s.years,sp.n);if(sp.h.length>800){const h=[];for(let i=0;i<sp.h.length;i+=4){h.push(sp.h[i],sp.h[i+1]);}sp.h=h;}}
 if(s.hist.length>1200){s.hist=s.hist.filter((_,i)=>i%2===0);s.histEvery*=2;}
}
function milestones(s){
 const m=s.ms;const A=s.agents;if(s.t%5!==0||!A.length)return;
 const once=(k,txt,kind)=>{if(!m[k]){m[k]={t:s.t,y:s.years};logEv(s,kind||'ms',txt,k);}};
 let multi=0,pred=0,oxy=0,land=0,big=0,smart=0,endo=0,sex=0,euk=0;
 for(const a of A){const p=a.ph,V=p.V;if(p.euk)euk++;if(p.multi>0.5&&V.size>1e-4)multi++;if(p.pred>0.4)pred++;if(p.wP>0.4&&V.oxygenic)oxy++;if(!s.cell.ocean[a.c]&&V.habitat>0.5)land++;if(V.size>1)big++;if(p.neural>0.85&&V.size>0.01)smart++;if(p.thermo>0.6)endo++;if(p.sex)sex++;}
 const n=A.length,th=Math.max(3,n*0.01);
 if(euk>th)once('euk','Eukaryotes appear — complex cells with a nucleus spread');
 if(oxy>th)once('oxy','Oxygenic photosynthesizers began to spread');
 if(s.atm.O2>0.002)once('goe','Great Oxidation Event — atmospheric oxygen passed 2 mbar (1% of today)','big');
 if(s.atm.O2>0.1)once('o2hi','Oxygen reached half of present-day Earth (0.1 bar)');
 if(pred>th)once('pred','The first predator appears — eating and being eaten begins');
 if(sex>th)once('sex','Sexual reproduction spread widely');
 if(multi>th)once('multi','Multicellular life appears','big');
 if(land>th)once('land','Life climbed onto land','big');
 if(big>th)once('big','Large organisms over 1 m long appear');
 if(endo>th)once('endo','Warm-blooded organisms that regulate their own temperature appear');
 if(smart>=3)once('smart','Intelligent life with an advanced nervous system appears','big');
 if(s.alive.length>=50)once('div50','Species diversity passed 50');
 if(s.alive.length>=200)once('div200','Species diversity passed 200');
 if(s.clim.ice>0.85)once('snow','Snowball planet — most of the surface froze','bad');
 s.recentPeak=Math.max(s.recentPeak*0.995,n);
 if(n<s.recentPeak*0.45&&s.recentPeak>60&&(!s.lastMass||s.t-s.lastMass>60)){s.lastMass=s.t;s.massPeak=s.recentPeak;logEv(s,'bad','Mass extinction — populations fell to '+Math.round(n/s.recentPeak*100)+'% of their recent peak','mass');s.recentPeak=n;}
}

/* ---------- 미리보기 진단 ---------- */
E.diagnose=function(cfg){
 const s=E.init(Object.assign({},cfg,{sim:Object.assign({},cfg.sim,{seeds:1})}),{noLife:true});
 const g=normShare(new Float32Array(cfg.genome));
 const ph=pheno(g,s);const C=s.cell,N=s.W*s.H;
 let best=-1,bv=-1,via=0;for(let c=0;c<N;c++){const v=stressAt(ph,s,c,null);const e=energyAt(ph,s,c);const sc=v*Math.min(1,e*3);if(sc>bv){bv=sc;best=c;via=v;}}
 const parts={};stressAt(ph,s,best,parts);
 const e=energyAt(ph,s,best);
 const aerF=ph.aerT===2?0.2+2.2*s.rad.o2a:ph.aerT===1?Math.max(1,0.75*(0.2+2.2*s.rad.o2a)):1;
 const C2=s.cell,oc=C2.ocean[best];const lp=oc?C2.light[best]*aqL(s,ph)*(C2.ice[best]?0.15:1)+ventIR(s,ph,best):C2.light[best]*s.pig.land[ph.pig]*(ph.pigF==null?1:ph.pigF);
 const co2f=oc?co2Sea(s):co2Land(s);const eff=ph.wP*Math.min(lp,0.5*C2.area[best]*1.6)*(0.55+0.45*ph.V.oxygenic)*co2f+ph.wC*C2.chem[best]*(oc?0.3+0.7*ph.V.depth:0.5)*0.9+ph.wH*0.03;
 const net=eff*0.7*ph.gainMul*via*aerF-ph.cost-0.02;
 let viable=0;for(let c=0;c<N;c++)if(stressAt(ph,s,c,null)>0.5&&energyAt(ph,s,c)>0.05)viable+=C.area[c];
 return {s,ph,best,via,parts,net,energy:e,viable:viable/s.areaTot,place:placeName(s,best)};
};
// 시드 시험: 같은 설정으로 처음 몇 단계를 미리 돌려 본다(결정적이라 실제 실행과 같다)
E.trySeed=function(cfg,seed,T){const c=Object.assign({},cfg,{sim:Object.assign({},cfg.sim,{seed})});const s=E.init(c);s.noInteract=true;
 for(let i=0;i<T&&!s.over;i++){E.step(s);if(s.pending){s.pending=null;}}
 return {seed,n:s.agents.length,sp:s.alive.length,dead:s.over?s.over.text:null};};
E.seedTicks=tick=>Math.max(30,Math.min(150,Math.floor(3.9e8/tick)));
E.fmtYears=function(y){if(EN){const a=Math.abs(y);if(a<1e4)return Math.round(y).toLocaleString('en-US')+' yr';if(a<1e6){const v=y/1e3;return (Math.abs(v)<100?v.toFixed(1):Math.round(v))+' kyr';}if(a<1e9){const v=y/1e6;return (Math.abs(v)<10?v.toFixed(2):Math.abs(v)<100?v.toFixed(1):Math.round(v))+' Myr';}const v=y/1e9;return (Math.abs(v)<10?v.toFixed(2):v.toFixed(1))+' Gyr';}
 if(y<1e4)return Math.round(y)+' yr';if(y<1e8){const v=y/1e4;return (v<10?v.toFixed(1):Math.round(v).toLocaleString())+' ×10⁴ yr';}const v=y/1e8;return (v<10?v.toFixed(2):v<100?v.toFixed(1):Math.round(v))+' ×10⁸ yr';};

window.EVO=E;
})();
