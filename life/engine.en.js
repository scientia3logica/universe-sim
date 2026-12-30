// 진화 시뮬레이터 엔진 v2: 항성·행성 기후 + 유전체 + 개체군(데메) 생태·진화 + 사건
'use strict';
(function(){
const E = {};
const PH=window.EVO_PHYS; // 항성·복사·기후 물리(phys.js)
E.LANG=(typeof window!=='undefined'&&window.EVO_LANG)||'ko';const EN=E.LANG==='en';

/* ---------- 난수 ---------- */
function mulberry(a0){const q=new Int32Array(1);q[0]=a0;return function(){const a=q[0]=q[0]+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
E.mulberry = mulberry;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const lerp=(a,b,t)=>a+(b-a)*t;
E.clamp=clamp;
const iceL=T=>0.15*clamp((T-213)/45,0,1); // Light under ice. Thin sea ice that melts and refreezes each year lets about 15% of sunlight through, but colder ice is thicker, and below −60°C no light gets through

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
 {k:'size',n:'Body size',c:'b',min:1e-6,max:30,log:1,u:'m',def:1.5e-6,d:'Bigger means longer generations and slower evolution',x:[['multicell','Over 0.1 mm requires multicellularity'],['cell','Prokaryotic cells lose out beyond 2 µm'],['aerobic','Large bodies need aerobic respiration'],['skeleton','Large land animals need a skeleton (gravity)'],['planet.mass','Stronger gravity requires sturdier bodies'],['maturity','Bigger means longer generations']]},
 {k:'cell',n:'Cell structure',c:'b',opt:['Prokaryote (bacterial)','Eukaryote'],def:0,d:'Prokaryotes are simple and multiply fast; eukaryotes have a nucleus and organelles and can build large, complex bodies',x:[['multicell','Prokaryotes only reach colony level (35%)'],['size','Prokaryotic cells lose out beyond 2 µm'],['growth','Prokaryotes multiply faster']]},
 {k:'multicell',n:'Multicellularity',c:'b',def:0,d:'Degree to which cells cluster and divide labor',x:[['cell','True multicellularity requires a eukaryotic cell'],['size','Prerequisite for a large body'],['neural','Prerequisite for a nervous system']]},
 {k:'skeleton',n:'Skeleton',c:'b',opt:['None','Hydrostatic skeleton','Exoskeleton','Endoskeleton'],vals:[0,.22,.5,.9],def:0,d:'Hydrostatic skeletons are fluid sacs (earthworms), exoskeletons are shell armor (insects, crabs), endoskeletons are bones (vertebrates)',x:[['size','Needed to grow large on land'],['planet.mass','Stronger gravity → stronger skeleton needed'],['armor','Exoskeletons double as armor but rarely exceed 1 m']]},
 {k:'armor',n:'Armor/shell',c:'b',def:.1,d:'Cell wall, shell, armor',x:[['aggress','Protects the body from predators'],['radres','Blocks UV'],['motility','Heavier means higher cost']]},
 {k:'motility',n:'Motility',c:'b',def:.2,d:'Flagella → fins → legs',x:[['sensing','With senses, better hunting and escape'],['hetero','Essential for predation'],['symmetry','Goes well with bilateral symmetry']]},
 {k:'sensing',n:'Sense organs',c:'b',def:.05,d:'Eyespot → eye. Helps choose good habitats and hunt or flee',x:[['neural','Effective together with a brain to process information'],['motility','Moves to better places']]},
 {k:'neural',n:'Neural complexity',c:'b',def:0,d:'Size and complexity of the brain. Very costly to maintain',x:[['multicell','Only expressed up to the level of multicellularity'],['size','Neuron number follows body size'],['social','Group living and cooperative hunting'],['thermo','Both brain and warm-bloodedness cost lots of energy']]},
 {k:'thermo',n:'Thermoregulation',c:'b',opt:['Ectotherm','Partial endotherm','Endotherm'],vals:[0,.5,1],def:0,d:'Warm-blooded animals keep their body temperature when the outside changes but use a lot of energy (fully effective from about 4 cm on land and about 1 m in water)',x:[['size','Small bodies have a large surface for their volume and lose heat quickly'],['topt','Less sensitive to outside temperature changes'],['planet.tilt','An advantage on planets with strong seasons']]},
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
const GT=new Uint8Array(NG),GNO=new Uint8Array(NG),GA=new Float64Array(NG),GB=new Float64Array(NG); // 계산용 표: 형질 종류(0 연속, 1 하나 고르기, 2 여러 개, 3 로그), 선택지 수, 범위
function geneTab(){for(let i=0;i<NG;i++){const g=GENES[i];GT[i]=g.opt?1:g.mask?2:g.log?3:0;GNO[i]=g.opt?g.opt.length:0;GA[i]=g.log?Math.log(g.min):g.min;GB[i]=g.log?Math.log(g.max)-Math.log(g.min):g.max-g.min;}}geneTab();
E.setGeneExt=function(on){on=!!on;E.geneExt=on;for(const g of GENES)if(GX[g.k]){g.min=on?GX[g.k][0]:g.min0;g.max=on?GX[g.k][1]:g.max0;}geneTab();};
function toReal(i,v){const t=GT[i];return t===0?GA[i]+v*GB[i]:t===3?Math.exp(GA[i]+v*GB[i]):t===1?Math.round(v*(GNO[i]-1)):Math.round(v*255)&127;}
function toNorm(i,x){const g=GENES[i];if(g.opt)return clamp(x,0,g.opt.length-1)/(g.opt.length-1);if(g.mask)return (x&127)/255;const v=g.log?(Math.log(x)-Math.log(g.min))/(Math.log(g.max)-Math.log(g.min)):(x-g.min)/(g.max-g.min);return clamp(v,0,1);}
E.toReal=toReal;E.toNorm=toNorm;
const OV=(i,r)=>{const v=GENES[i].vals;return v?v[r]:r;};
// 모든 형질을 미리 적은 틀로 만들면 브라우저가 형질을 훨씬 빨리 읽습니다(엔진에서 가장 자주 읽는 값)
const blankV=()=>({photo:0.1,chemo:0.1,hetero:0.1,oxygenic_i:0,oxygenic:0.1,pigment:0.1,aerobic_i:0,aerobic:0.1,o2tol:0.1,growth:0.1,storage:0.1,topt:0.1,ttol:0.1,phopt:0.1,saltopt:0.1,radres:0.1,depth:0.1,habitat:0.1,dormancy:0.1,size:0.1,cell_i:0,cell:0.1,multicell:0.1,skeleton_i:0,skeleton:0.1,armor:0.1,motility:0.1,sensing:0.1,neural:0.1,thermo_i:0,thermo:0.1,symmetry_i:0,symmetry:0.1,hue:0.1,repro:0,fecund:0.1,parental:0.1,maturity:0.1,mutrate:0.1,dispersal:0.1,aggress:0.1,social:0.1,toxin:0.1,camo:0.1,symbio:0.1,nfix:0.1,dryTol:0.1,vasc_i:0,vasc:0.1,hgt:0.1,migrate:0.1});
function decode(g,o){const R=i=>toReal(i,g[i]),ox=R(3),ae=R(5),ce=R(18),sk=R(20),th=R(25),sy=R(26),va=R(41);if(!o)o=blankV();o.photo=R(0);o.chemo=R(1);o.hetero=R(2);o.oxygenic_i=ox;o.oxygenic=OV(3,ox);o.pigment=R(4);o.aerobic_i=ae;o.aerobic=OV(5,ae);o.o2tol=R(6);o.growth=R(7);o.storage=R(8);o.topt=R(9);o.ttol=R(10);o.phopt=R(11);o.saltopt=R(12);o.radres=R(13);o.depth=R(14);o.habitat=R(15);o.dormancy=R(16);o.size=R(17);o.cell_i=ce;o.cell=OV(18,ce);o.multicell=R(19);o.skeleton_i=sk;o.skeleton=OV(20,sk);o.armor=R(21);o.motility=R(22);o.sensing=R(23);o.neural=R(24);o.thermo_i=th;o.thermo=OV(25,th);o.symmetry_i=sy;o.symmetry=OV(26,sy);o.hue=R(27);o.repro=R(28);o.fecund=R(29);o.parental=R(30);o.maturity=R(31);o.mutrate=R(32);o.dispersal=R(33);o.aggress=R(34);o.social=R(35);o.toxin=R(36);o.camo=R(37);o.symbio=R(38);o.nfix=R(39);o.dryTol=R(40);o.vasc_i=va;o.vasc=OV(41,va);o.hgt=R(42);o.migrate=R(43);
 const s=o.photo+o.chemo+o.hetero;if(s>0){o.photo/=s;o.chemo/=s;o.hetero/=s;}else{o.photo=o.chemo=o.hetero=1/3;}
 if(!o.repro)o.repro=1;return o;}
E.decode=g=>decode(g);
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
const _pigCache={},PTAIL=0.25;
const gau=(l,c,w)=>Math.exp(-((l-c)**2)/(2*w*w));
/* Light reaching the ground: air scatters part of the blue light back to space (Rayleigh scattering), and water vapor eats light at 720, 820 and 940 nm */
const skyT=l=>(1-0.12*gau(l,722,8))*(1-0.16*gau(l,822,14))*(1-0.5*gau(l,942,24))/(1+0.0062*Math.pow(l/1000,-4.05));
/* How useful a pigment wavelength is. A pigment catches light best at its own wavelength, and accessory pigments gather shorter wavelengths and pass the energy on (PTAIL). A longer wavelength can therefore collect more photons, but each photon carries less energy.
 Water-splitting photosynthesis with two photosystems reaches only about 750 nm (chlorophyll f). Using longer light takes three photosystems in series, which raises the cost of one oxygen from 8 to 12 photons and needs more machinery (Kiang et al. 2007). Around a Sun-like star about 680 nm is therefore best, and around a red dwarf about 1000 nm. Bacteria that do not split water use light up to about 1040 nm */
E.pigU=(l,ox)=>ox?(0.5+(1-0.5)/(1+Math.exp((l-728)/11)))/(1+Math.exp((l-1060)/20)):1/(1+Math.exp((l-1040)/25));
E.bestPig=function(T,ox,zi){const tb=E.pigTables(T);let b=0,bv=-1;for(let q=0;q<256;q++){const v=(zi==null?tb.land[q]:tb.aq[q*ZL+zi])*E.pigU(380+q/255*720,ox);if(v>bv){bv=v;b=q;}}return {l:380+b/255*720,q:b,v:bv};};
E.pigTables=function(T){
 const key=Math.round(T/25);if(_pigCache[key])return _pigCache[key];
 const sp=E.photonSpec(T);for(let i=0;i<73;i++)sp[i]*=skyT(380+i*10);
 const ref=E._pigRef||(E._pigRef=(function(){const sp=E.photonSpec(5778);let s=0,n=0;for(let i=0;i<73;i++){const l=380+i*10;const w=gau(l,680,55);s+=sp[i]*skyT(l)*(l<680?w+PTAIL*(1-w):w);n+=w;}return s/n;})());
 const land=new Float32Array(256),aq=new Float32Array(256*ZL);
 const zs=[];for(let k=0;k<ZL;k++)zs.push(E.depthM(k/(ZL-1)));
 const tr=[];for(let i=0;i<73;i++){const l=380+i*10;const row=[];for(let k=0;k<ZL;k++)row.push(Math.exp(-waterK(l)*zs[k]));tr.push(row);}
 for(let q=0;q<256;q++){const lam=380+q/255*720;let sl=0,n=0;const sa=new Float32Array(ZL);
  for(let i=0;i<73;i++){const l=380+i*10;const g=gau(l,lam,55),w=l<lam?g+PTAIL*(1-g):g;n+=g;if(w<1e-4)continue;const b=sp[i]*w;sl+=b;const row=tr[i];for(let k=0;k<ZL;k++)sa[k]+=b*row[k];}
  land[q]=Math.min(1.3,sl/n/ref);
  for(let k=0;k<ZL;k++)aq[q*ZL+k]=Math.min(1.3,sa[k]/n/ref)*Math.exp(-0.02*zs[k])*(1+0.3*(1-Math.exp(-zs[k]/0.8)));}
 return _pigCache[key]={land,aq};
};

// 생명 가능 지대(AU): Kopparapu 외(2014)의 폭주 온실·최대 온실 한계. 별 온도에 따라 달라집니다(2600–7200 K)
E.hz=function(st){const t=clamp(st.T,2600,7200)-5780,q=(a,b,c,d,e)=>a+t*(b+t*(c+t*(d+t*e))),L=Math.max(1e-9,st.L);
 return [Math.sqrt(L/q(1.107,1.332e-4,1.58e-8,-8.308e-12,-1.931e-15)),Math.sqrt(L/q(0.356,6.171e-5,1.698e-9,-3.198e-12,-5.575e-16))];};

/* Distance of a preset planet. The same amount of light gives a different temperature depending on the color of the starlight and the length of the day. Red starlight warms a planet better, while a slowly rotating planet locked to its star grows thick clouds on the day side and cools (Yang et al. 2014). So the climate model finds the distance that gives the same temperature as around the Sun. When the age and mass of the star are not given, the position in the habitable zone is used instead */
E.presetDist=function(st,v,star){const q=T=>{const z=E.hz({T,L:1});return 1/(z[0]*z[1]);};let S=v.S*(v.lock||st.T<3700?1:Math.pow(q(st.T)/q(5720),st.T>5720?0.9:0.5));
 if(star&&(st.T<5300||st.T>6000)){const pb=E.planetBasic(v),k=v.pres/Math.max(100,v.co2+v.ch4+v.o2),Ts=(S,Tstar,rot,Porb,lock)=>E.globalClimate({S,P:v.pres,pCO2:v.co2*k,pCH4:v.ch4*k,pH2O:0,cloud:v.cloud,oc:null,ocean:v.ocean/100,ecc:v.ecc,tilt:v.tilt,lock,rot,g:pb.g,R:pb.R,Tstar,Porb,start:300,mean:1}).Ts;
  const T0=Ts(v.S,E.starAt(E.starBase(1,0),0.6).T,v.rot,8766*Math.pow(v.S,-0.75),false),at=S=>{const tl=E.tidalLock(star,Object.assign({},v,{a:Math.sqrt(st.L/S)})),lk=tl.zone==='forced'||tl.zone==='free'&&!!v.lock;return Ts(S,st.T,lk?tl.Porb:v.rot,tl.Porb,lk);};
  if(T0>268&&T0<318)for(let a=0.3;a<3;a*=1.03)if(at(a*1.03)>=T0){let lo=a,hi=a*1.03;for(let i=0;i<6;i++){const m=(lo+hi)/2;if(at(m)>=T0)hi=m;else lo=m;}S=(lo+hi)/2;break;}}
 return Math.sqrt(st.L/S);};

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
function co2Land(s){const c=s.atm.CO2,ci=0.7*c,G=4.3e-5*s.atm.O2/0.21;return Math.max(0.42*c/(c+3e-5)/* C₄ 식물 */,Math.min(1.1,4.57*Math.max(0,ci-G)/(4*ci+8*G)));} // A dense canopy runs short of light, so the electron-transport-limited equation applies (Farquhar et al. 1980). Going from 280 to 560 ppm CO₂ raises production by about 35%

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
/* 단계마다 모든 개체군이 읽는 숫자를 배열 하나에 모아 둡니다. 메모리에서 붙어 있어 흩어진 값을 읽을 때보다 훨씬 빠릅니다. 차례는 pack()에 적은 그대로입니다 */
const LF=0.25;
const needMul=l=>clamp(l<-0.5?(l+4)/5.5:0.636+0.05*(l+0.5),0,1); // Larger bodies need more kinds of cells and tissues that share the work (Bell & Mooers 1997). Beyond 30 cm no more are needed: a mouse and a whale have about the same kinds of cells
const crumb=(p,V)=>V.motility>0.2?clamp(1-(p.ls+1.5)/1.75,0.15,1):1; // Only small animals such as mites, earthworms and shrimp can live on fragments alone. Animals larger than a few tens of cm have to eat living plants or meat
function pack(p,V){const act=Math.max(p.wH,V.motility),aer=p.aerT;const q=p.q;
 q[0]=V.habitat;q[1]=V.depth;q[2]=V.topt;q[3]=p.ttol;q[4]=1-p.homeo;q[5]=p.migr?1-0.6*p.migr:1;q[6]=p.euk?1:0;q[7]=p.multi;q[8]=p.thermo;q[9]=V.phopt;
 q[10]=V.saltopt;q[11]=12+0.35*V.saltopt;q[12]=Math.exp(-5*(0.12+V.depth));q[13]=1-0.4*V.armor;q[14]=V.radres*1.5;q[15]=1-V.o2tol;q[16]=1-(aer===2?1:aer===1?0.6:0);q[17]=clamp((p.ls+3.3)/4.3,0,1.2)*(0.35+0.65*act)+3*BRC(p.neural)*p.brT/* Oxygen is used in step with energy. The human brain is 2% of body mass but uses 20% of the oxygen */+0.6*p.thermo/* Warm-blooded animals use several times more oxygen even at rest. They need a circulatory system and cannot live where oxygen is thin. Large mammals appeared after oxygen had risen (Falkowski et al. 2005) */;q[18]=p.aer;q[19]=p.o2cap||1;
 q[20]=p.ls;q[21]=act;q[22]=3.5*(p.vasc||0);q[23]=p.wP>0.5?Math.max(p.skel,0.9*p.vasc):p.skel;q[24]=p.skelT===2&&p.wP<=0.5?0.25*Math.max(0,p.ls+1.5)+1.2*Math.max(0,p.ls-0.3):0;q[25]=1-(p.dry||0);q[26]=p.mDef*2+(p.euk?0:3*Math.max(0,p.ls+1.7))/* Bacteria have no transport machinery inside the cell and rely on diffusion alone, so they cannot grow large. The largest found so far is about 1-2 cm long (Volland et al. 2022) */;q[27]=p.mutLoad+0.4*Math.max(0,Math.log((26+2*V.ttol)/62))/* The price of being a generalist: a body that tolerates a very wide range of temperatures is the best at none of them. Enzymes flexible enough for the cold unfold in the heat, and enzymes rigid enough for the heat stiffen in the cold (Seebacher et al. 2015) */;q[28]=1-0.25*p.neural;q[29]=p.wP;
 q[30]=p.wC;q[31]=p.wH;q[32]=p.gainMul;q[33]=p.detr;q[34]=p.tall;q[35]=V.oxygenic;q[36]=aer;q[37]=V.symbio;q[38]=p.nfixG;q[39]=p.forage;
 q[40]=p.mito;q[41]=p.cost;q[42]=p.dorm;q[43]=p.Bmax;q[44]=p.pig;q[45]=p.zi;q[46]=p.pigF==null?1:p.pigF;q[47]=V.pigment;q[48]=p.pred;q[49]=p.disease;
 q[50]=1-0.6*p.multi;q[51]=0.3+0.7*V.oxygenic;q[52]=0.3+0.7*V.depth;q[53]=p.euk?0.05+0.95*clamp((p.multi-0.4)/0.2,0,1)*clamp((p.ls+3)/1.5,0,1):0.05;q[54]=p.move;q[55]=p.repro;q[56]=p.sexUse;q[57]=V.sensing;q[58]=V.motility;q[59]=1+0.525*p.tall;
 q[60]=Math.exp((p.euk?clamp(2*(p.ls+4.7),0,3):0)+3.5*p.tall);q[61]=Math.pow(Math.max(1e-7,V.size),0.25);q[62]=Math.log10(Math.max(1e-7,V.size));q[63]=V.aggress;
 q[64]=Math.pow(p.wP,1.5);q[65]=Math.pow(p.wC,1.5);q[66]=Math.pow(p.wH*(1-V.aggress),1.5);q[67]=p.multi>0.42?0.3+(1-0.3)*Math.pow(Math.min(1,1.3*p.tall),2):LF;/* Ground crusts without roots or water vessels grow only after rain, so even when they form clumps they reach only about 14% of today's land production (Planavsky et al. 2021). Carpets of mosses and lichens reach about 25-30% (Porada et al. 2016) */q[68]=p.multi>0.4&&p.ls>-4?1:0;q[69]=p.wP>0.5?p.tall:0;
 q[70]=p.multi>0.4?0.35*crumb(p,V):0.38;q[71]=(p.multi>0.4&&V.motility>0.2?0.45*crumb(p,V):0.9);q[72]=Math.pow(p.wP,1.5)*(p.multi<0.42?1+(2.5-1)*clamp((p.wP-0.5)/0.4,0,1):1);q[73]=p.costM;q[74]=p.multi>0.42?Math.pow(10,-1.3*Math.max(0,p.ls)):0.1;}/* 74: how well a plant claims open ground left by fire or drought. Herbs and shrubs cover it again within weeks to a few years; tall trees need decades */ // 72: ability to gather light in the ocean. Plankton that live only by photosynthesis divide every few days, so even when grazers keep them few they still use nearly all the light and nutrients. Ocean plants weigh 1/500 as much as land plants yet make about as much organic matter each year (Field et al. 1998; Bar-On et al. 2018) // 70·71: ability to eat dead organic matter (sea, land). Bacteria, with their large surface area, take up nearly all dissolved organic matter, and on land bacteria and thread-like fungi do about 90% of decomposition. Moving animals only eat fragments (Azam et al. 1983; Swift et al. 1979) // 64–66: ability to gather light, chemicals and organic matter. Doing a little of everything is less efficient than doing one thing well (membranes, enzymes and genes have to be shared). 67: leaf area (land), 68: large bodies attached to the sea floor
/* Ways of reproducing that a body plan allows. Splitting in two or budding survives only in simple animals such as sponges, corals and flatworms, and no animal reproduces by spores. Virgin birth also happens in large animals such as Komodo dragons and sharks. Plants and fungi can multiply from side shoots or fragments of thread, and fungi and seedless land plants all spread by spores. Spores of ferns and mosses sprout on the ground and make eggs and sperm there, so the next generation needs water. Species that fertilize inside the body do not release sperm into water, and plants that make seeds do not release spores */
const rpMask=(V,mu)=>(V.cell_i!==1?7:!mu?127:V.photo<0.5&&V.motility>0.2?V.skeleton_i>=2||V.size>0.1||V.neural>0.35&&V.size>1e-3?120:123:126)&(mu&&V.repro&32?V.photo>=0.5&&V.habitat>HIN?107:111:127),rpBase=(V,mu)=>!mu?1:V.photo<0.5&&V.motility>0.2?16:2,rpMust=(V,mu)=>mu&&V.habitat>HIN&&(V.photo>=0.5?!(V.repro&32):V.motility<0.2)?(V.photo>=0.5?20:4):0;
const rpBits=V=>{const mu=isMC(V),m=V.repro&rpMask(V,mu)|rpMust(V,mu);return m&63?m:m|rpBase(V,mu);};
const mobA=(p,V)=>p.euk&&p.multi>0.42&&p.wP<0.5&&V.motility>0.2; // animals that move about
/* A newborn group takes over the memory of a group that died. Creating and throwing away hundreds of them every step would make the browser stutter while it cleans up. own: only groups that were born here and use their slot alone hand it on */
const PP=[],GP=[],gone=[],blankP=()=>({V:blankV(),q:new Float64Array(75),own:1,lite:0,wP:0.1,wC:0.1,wH:0.1,ls:0.1,euk:false,multi:0.1,mDef:0.1,neural:0.1,brT:0.1,brC0:0.1,thermo:0.1,ttol:0.1,homeo:0.1,tall:0.1,forage:0.1,fis:0,bud:0,spore:0,parth:0,ext:0,int:0,herm:0,rm:127,rb:1,rs:0,asex:0,sex:0,sexUse:0,dorm:0.1,disp:0.1,aerT:0,aer:0.1,skelT:0,skel:0.1,cost:0.1,costM:0.1,gain:0.1,gainMul:0.1,Bmax:0.1,pig:0,pigF:0.1,zi:0,genY:0.1,sigma:0.1,mutLoad:0.1,repro:0.1,infant:0.1,offFrac:0.1,pred:0.1,atk:0.1,def:0.1,move:0.1,detr:0.1,disease:0.1,mito:0.1,nfixG:0.1,vasc:0.1,o2cap:0.1,dry:0.1,hgtP:0.1,migr:0.1}),newG=()=>GP.length?GP.pop():new Float32Array(NG);
function bury(){for(let i=0;i<gone.length;i++){const a=gone[i];if(a.ph.own===1&&PP.length<4096){PP.push(a.ph);GP.push(a.g);}}gone.length=0;}
function pheno(g,s,p){
 if(!p){p=blankP();p.own=0;}p.lite=0;const V=decode(g,p.V);
 p.wP=V.photo;p.wC=V.chemo;p.wH=V.hetero;
 p.ls=Math.log10(V.size);
 p.euk=V.cell_i===1;
 p.multi=Math.min(V.multicell,p.euk?0.3+0.7*clamp((p.ls+4.6)/1.2,0,1):0.35); // A cell is a few µm across, so a body smaller than 0.03 mm has no room for many cells to divide the work. Even the smallest animals are 0.05–0.1 mm
 const needM=needMul(p.ls);
 p.mDef=Math.max(0,needM-p.multi)+(p.euk?0:Math.max(0,p.ls+5.7)*0.4)/* Bacteria move material only by diffusion and make energy on their surface, so growing beyond 2 µm is a loss (Lane & Martin 2010) */;
 const mu=p.euk&&p.multi>0.42,mob=mu&&p.wP<0.5&&V.motility>0.2;/* a body of many cells; an animal that moves about */p.neural=Math.min(V.neural,p.multi,clamp(0.25+0.235*(p.ls+3),0,1))*(mu?p.wP<0.5&&(mob||V.habitat<=HIN)?clamp(V.motility*5-0.25,0,1):0:0);/* Only bodies of many cells have nerves. Plants and fungi have none, and a sea squirt loses its brain once it settles as an adult */ // Neuron number follows body size: 302 in a 1 mm nematode, 960,000 in a 1 cm honey bee, 70 million in an 8 cm mouse, 86 billion in a human (Herculano-Houzel 2009)
 p.thermo=(mob?1:0)*V.thermo*(V.habitat>HIN?clamp((p.ls+2.3)/0.9,0,1):clamp((p.ls+0.9)/0.9,0,1)); // Small bodies have a large surface for their volume and lose heat quickly. The smallest warm-blooded animals are about 4 cm on land and about 50 cm in water, which carries heat away 25 times faster
 p.brT=mob?Math.exp(clamp(3830*(1/(V.topt+(310-V.topt)*p.thermo)-1/310),-1,4)):1;/* The same brain is harder to feed in a colder body, because a cold body makes energy slowly. Across 148 vertebrate species the brain grows about 8-fold as body temperature rises from 0°C to 40°C, and the slope measured within groups is 0.47 eV (0.26–0.69) (Gillooly & McCoy 2014; Song et al. 2025). 3830 K was chosen to give this slope. With all other genes equal, a warm-blooded animal has a brain 7.7 times that of a cold-blooded one at 20°C. This was not fitted, yet it is close to the regression in the same paper (about 8 times) */
 p.ttol=V.ttol+p.thermo*28+8*p.neural; // 뇌: 그늘·굴을 찾는 행동적 체온 조절
 p.homeo=p.euk?0.12+0.25*p.multi:0.2; // 원핵생물은 극한 환경 내성이 높다 // 다세포: 몸속 환경 유지(항상성)
 p.tall=clamp((p.ls+5)/5.5,0,1.25)*Math.pow(p.multi,0.7); // 키: 빛 경쟁
 p.forage=1+0.25*p.neural+0.2*V.sensing+(mob?0.7*p.neural-0.25:0)*V.social;/* A group that learns together finds food better, but it must share what it finds. In primates, larger groups travel farther and spend more time feeding (Majolo et al. 2008) */ // 사회적 뇌: 무리 협동·지식 전수는 똑똑할수록 효과가 크다 // 뇌·감각: 먹이 찾기
 p.rm=rpMask(V,mu);p.rb=rpBase(V,mu);p.rs=rpMust(V,mu);let m=V.repro&p.rm|p.rs;if(!(m&63))m|=p.rb;const has=b=>(m>>b)&1;
 p.fis=has(0);p.bud=has(1);p.spore=has(2);p.parth=has(3);p.ext=has(4);p.int=has(5);p.herm=has(6);if(!p.euk)p.parth=p.ext=p.int=p.herm=0; // Meiosis, which shuffles genes into eggs and sperm, belongs to eukaryotes alone. Bacteria only pass genes on one by one (horizontal transfer)
 const lp=mu&&p.wP>0.5&&V.habitat>HIN,sd=p.spore||p.int&&lp;/* land plant; spores or seeds */p.asex=p.fis||p.bud||p.spore&&!lp||p.parth;p.sex=p.ext||p.int;
 if(!p.asex&&!p.sex){p.fis=1;p.asex=1;}
 p.sexUse=p.sex?(p.asex?0.5:1):0;
 p.dorm=Math.min(1,V.dormancy+(sd?0.2:0));
 p.disp=Math.min(1.3,V.dispersal+(sd?0.25:0)+(p.ext?0.1:0));
 const aer=V.aerobic_i;p.aerT=aer;p.aer=V.aerobic;
 const skel=p.euk?V.skeleton_i:0/* Bacteria do not build skeletons */;p.skelT=skel;p.skel=V.skeleton;
 const fK=Math.pow(V.size/1e-6,-0.06);
 p.cost=(0.034+0.024*V.armor+[0,0.008,0.024,0.02][skel]+0.028*V.motility+0.02*V.sensing+BRC(p.neural)*p.brT/* The energy used per neuron is nearly the same in all animals (Herculano-Houzel 2011), so the upkeep of a brain follows its number of neurons */+0.2*p.thermo/* Warm-blooded animals use several times to more than ten times the energy of cold-blooded animals of the same mass (Nagy 2005) */
  +0.022*V.toxin+0.012*V.camo+0.008*V.social+0.02*V.parental+0.01*V.o2tol+0.014*V.radres+0.008*V.storage
  +0.012*p.multi+0.016*(V.ttol/60)+0.026*V.growth+0.008*V.dispersal+0.004*V.oxygenic+(aer===1?0.006:0)+(p.euk?0.014:0)
  +0.045*(1-(p.wP*p.wP+p.wC*p.wC+p.wH*p.wH))/* 여러 영양 방식을 함께 유지하는 비용 */+0.004*popc(p.euk?m:m&7)+(p.sex?0.012:0)+(p.int?lp?0.004:0.01:0)+0.5*p.mDef+0.006)*fK;
 p.gain=0.55+0.9*V.growth+0.08*(p.euk?p.wP:1-p.wP);
 p.gainMul=p.gain*(1-0.25*p.dorm)*fK*(1-(0.45*V.armor+0.3*V.toxin)*(1-0.7*p.multi));/* Thick armor and toxins take surface area and energy away from nutrient uptake. That is why fast growers and well-defended species coexist (Winter et al. 2010) */ // 클라이버 법칙: 몸이 크면 단위 무게당 유지비와 섭취가 함께 줄어든다
 p.Bmax=2.6+5*V.storage+1.5*p.multi;
 p.pig=clamp(Math.round((V.pigment-380)/720*255),0,255);
 // 380~1100 nm 밖: 1100 nm보다 긴 빛은 광화학 반응을 일으킬 에너지가 모자라고, 380 nm보다 짧은 자외선은 별빛에 적고 색소를 망가뜨린다
 p.pigF=(V.pigment>1100?Math.exp(-(V.pigment-1100)/60):V.pigment<380?Math.exp(-(380-V.pigment)/35):1)*E.pigU(V.pigment,V.oxygenic_i);p.zi=Math.round(V.depth*(ZL-1));
 const genY=0.008*Math.pow(V.size/1e-6,0.5)*Math.pow(10,1-2*V.maturity)*Math.exp(clamp(7543*(1/V.topt-1/293),-3,3)); // 세대: 1 µm ≈ 며칠, 1 m ≈ 10년(Bonner 1965). 온도 의존은 대사 이론의 활성화 에너지 0.65 eV(Gillooly 외 2001)
 p.genY=genY;
 const gpt=1e6/genY; // generations per million years
 p.sigma=Math.min(0.6,0.036*Math.sqrt(V.mutrate/1e-8)*clamp(Math.log10(gpt+1)/9,0.15,1.3)*(p.euk?1.4:1)/* Eukaryotes, which shuffle and duplicate genes, adapt faster (McDonald et al. 2016) */*s.cfg.evo);
 p.mutLoad=Math.max(0,Math.log10(V.mutrate/1e-7))*0.03+Math.max(0,Math.log10(V.mutrate/1e-6))*0.18; // 오류 문턱(아이겐): 너무 높으면 유전 정보가 무너진다
 let rep=0.1+0.32*V.growth+0.14*Math.log10(V.fecund)/4;
 if(mu)rep-=0.01;else{if(p.fis)rep+=V.size<1e-4?0.1:-0.05;if(p.bud)rep+=0.04;}
 if(!p.euk)rep+=0.08*(1-p.wP);else if(p.multi<0.4)rep+=0.05*p.wP; // Prokaryotes multiply much faster. Photosynthesis is the exception: at the same size, eukaryotic algae grow faster than cyanobacteria (Kremer et al. 2017)
 if(p.multi>0.5&&!p.bud&&!p.parth&&!p.sex)rep*=0.5;
 p.repro=clamp(rep,0.02,0.9);
 p.infant=0.32*Math.log10(V.fecund)/4*(1-V.parental)*(p.int?0.6:1);
 p.offFrac=0.4+0.15*V.parental;
 p.pred=p.wH*V.aggress;
 const gait=!mob||V.symmetry_i===2?1:1-(V.habitat>HIN?V.symmetry_i?0.5:0.65:V.symmetry_i?0.45:0.6)*clamp((p.ls+4)/2,0.2,1),mv=V.motility*gait;/* A body with a front and matching left and right sides moves straight ahead and turns quickly by pushing water with its flat sides. Below about 1 mm, where water feels sticky, spinning along in a spiral works just as well; above about 1 cm, where inertia rules, the difference is large. That is why almost all large animals on Earth are bilateral, while animals that look the same all around, such as jellyfish and sea urchins, live slowly (Finnerty et al. 2004; Holló & Novák 2012). Other body shapes are not forbidden. They are only at a disadvantage because they are slower, and natural selection decides whether they survive */p.forage*=0.7+0.3*gait;
 p.atk=p.pred*((mob?0.65:0.45)+0.6*mv+0.45*V.sensing+0.3*p.neural/* Chaser and chased use their wits equally. In fish the prey even has the slightly larger brain (Kondoh 2010) */)*(1+0.3*p.multi)*(p.euk?1:0.35)*(skel===3?1+0.2*clamp((p.ls+2.5)/1.5,0,1):1); // 통째로 삼키는 포식(식세포 작용)은 진핵세포의 능력
 p.def=0.5*V.armor+(skel===2?0.25*clamp(1-(p.ls+2)/2.5,0.4,1):skel===3?0.35*mv*clamp((p.ls+2.5)/1.5,0,1):0)/* A shell protects a small body well. In larger bodies an inner skeleton does better: bones are levers for big muscles, so the animal can swim or run away fast */+0.6*V.toxin+0.45*V.camo*clamp((p.ls+4.3)/1.3,0,1)/* Camouflage works only against hunters that use eyes */+0.35*mv*V.sensing+0.25*V.social*clamp((p.multi-0.2)/0.4,0,1)+0.15*p.dorm+0.3*p.neural;
 p.move=0.02+0.28*mv;
 p.detr=p.wH*(1-0.7*V.aggress)*(mu&&!mob&&p.wP<0.5&&V.symmetry_i===1?1.08:1);/* For attached animals, radial symmetry is slightly better because food arrives from all sides */
 p.disease=(p.sex?0.2:1)*(1+(mob?V.social:0));/* The larger the group, the larger the share of members with parasites (Patterson & Ruckstuhl 2013) */
 p.mito=p.euk&&p.aerT>0?1.35:1;
 // 새 형질: 질소 고정·순환계·건조 내성·수평 유전자 전달·계절 이동
 p.nfixG=V.nfix*(p.wP+p.wC)*(p.euk?V.symbio:1);/* Only bacteria have the enzyme that fixes nitrogen, so plants get it only through partners such as root-nodule bacteria */ // 스스로 양분을 만드는 생산자만 질소가 성장의 걸림돌이다
 p.vasc=V.vasc*(p.euk?1:0)*clamp((p.multi-0.3)/0.4,0,1);p.o2cap=1+0.6*p.vasc;p.tall*=1+0.35*p.vasc; // 확산 한계(~1 mm)를 넘는 산소 공급, 식물은 관다발로 키↑
 p.dry=Math.max(V.dryTol,0.6*p.dorm,mob&&skel===2?0.5*clamp((0.5-p.ls)/2,0,1):0);/* A waxed outer shell keeps body water in. That is why most land animals smaller than a few cm are arthropods */
 p.hgtP=V.hgt*(p.euk?0.15:1);p.sigma=Math.min(0.6,p.sigma*(1+0.6*p.hgtP));
 p.migr=V.migrate*V.motility*clamp((p.ls+3)/2,0,1);
 p.cost+=(0.02*V.nfix/* N₂ 하나에 ATP 16개 */+0.016*V.vasc*p.multi+0.01*V.dryTol+0.006*V.hgt+0.012*V.migrate)*fK;
 p.costM=p.cost;p.brC0=mob?p.cost/fK-BRC(p.neural)*p.brT:0;
 if(p.multi>0.42&&p.ls>-4&&p.wP<0.5)p.cost*=Math.pow(10,(-0.2*3*(1-Math.exp(-(p.ls+4)/3))-0.1*Math.max(0,p.ls+1))*clamp(V.motility/0.3,0,1)); // The larger a moving animal, the less food it needs per unit of mass (Kleiber 1932). So it can keep large populations on scarce food, and large animals become more common over time (Cope's rule: Heim et al. 2015)
 p.costM*=aer===0?0.65:aer===1?0.85:1;p.cost*=aer===0?0.65:aer===1?0.85:1; // Cells that live without oxygen live slowly and need less upkeep (Tijhuis et al. 1993)
 pack(p,V); // 미토콘드리아: 진핵세포의 산소 호흡 효율
 return p;
}
E.pheno=(g,s)=>pheno(g,s);
/* Work out only the nine values the contest for space needs. About a third of newborns do not get a place, so the rest is worked out after they survive. The formulas are the same as in pheno() */
function lite(g,p){const q=p.q;p.lite=1;let P=toReal(0,g[0]),C=toReal(1,g[1]);const h=toReal(2,g[2]),t=P+C+h;if(t>0){P/=t;C/=t;}else P=C=1/3;
 const ls=Math.log10(toReal(17,g[17])),euk=toReal(18,g[18])===1,multi=Math.min(toReal(19,g[19]),euk?0.3+0.7*clamp((ls+4.6)/1.2,0,1):0.35);
 q[6]=euk?1:0;q[7]=multi;q[20]=ls;q[29]=P;q[30]=C;q[43]=2.6+5*toReal(8,g[8])+1.5*multi;q[58]=toReal(22,g[22]);q[63]=toReal(34,g[34]);q[68]=multi>0.4&&ls>-4?1:0;return p;}

/* ---------- 환경 스트레스 ---------- */
const SNAMES={hab:'Habitat (water/land) mismatch',temp:'Temperature',ph:'pH',salt:'Salinity',rad:'Radiation & UV',oxy:'Oxygen toxicity',o2need:'Lack of oxygen (large body)',grav:'Gravity (weak skeleton)',size:'Cell structure too simple for body size',eux:'Ocean euxinia (hydrogen sulfide poisoning)',anox:'Ocean oxygen depletion',dry:'Desiccation (continental interior)'};
E.SNAMES=SNAMES;
const HIN=0.42;// Land adaptation needed to live inland, away from the shore
E.LAND=HIN;let _lo=-1,_lv=0;const OXP=0.01,oxW=s=>s.tip&&!s.tip.goe.done&&s.atm.O2<=E.TIP.goe?Math.min(E.TIP.goe,s.atm.O2/OXP):s.atm.O2;/* Before the Great Oxidation there was no ozone layer, and methane burned up oxygen within days, so atmospheric oxygen could not exceed 1/100,000 of today's (Pavlov & Kasting 2002; Goldblatt et al. 2006). In shallow seas where cyanobacteria lived, however, oxygen built up far above equilibrium with the air (oxygen oases: Olson et al. 2013). Here we take a hundred times. This is the oxygen that life meets */const lgO2=o=>{if(o!==_lo){_lo=o;_lv=Math.log10(Math.max(1e-6,o)/0.21);}return _lv;}; // 산소는 한 단계 안에서 모두에게 같으므로 로그를 한 번만 구합니다
function stressAt(p,s,c,parts){
 const Q=p.q,C=s.cell,rad=s.rad;
 const ocean=C.ocean[c]===1,euk=Q[6]===1,multi=Q[7],thermo=Q[8],hk=Q[4],aer=Q[18],dep=Q[1];
 let S=0,v;
 const coast=!ocean&&C.coast[c]&&!s.evap,ch=ocean?C.chem[c]:0;
 v=ocean?Math.max(0,Q[0]-0.5)*2.6:(coast?Math.max(0,(s.coastThr||0.22)-Q[0])*8:Math.max(0,HIN-Q[0])*3.2+(Q[0]<=HIN&&multi>0.42&&Q[29]<=0.5&&Q[58]>0.2?0.9:0)/* Animals without organs for breathing air, skin that keeps water in and legs that hold up the body cannot live away from the shore */);S+=v;if(parts)parts.hab=v;
 let T,rng;
 if(ocean){T=Math.max(271.3+s.dF,lerp(C.T[c],C.Tdeep[c],dep));rng=C.rng[c]*(1-0.85*dep);if(ch>0.3&&dep>0.4&&Q[2]>T)T=Math.min(Q[2],395);}else{T=C.T[c];rng=C.rng[c];} // The wall of a vent chimney is layered from 2°C to 350°C, so each heat-loving microbe lives in the layer that suits it. The limit of life is 122°C (Takai et al. 2008) // Seawater under ice stays at its freezing point (−1.9°C)
 rng*=ocean?Q[5]:Q[5]*(1-0.5*Q[42]); // Migration and winter sleep: the harsh season is spent elsewhere, or skipped as seeds, eggs or in hibernation
 {const d=T-Q[2];v=Math.max(0,Math.abs(d)+0.35*rng-Q[3])/(d>0?7:11)*hk;} // 더운 쪽이 더 가파릅니다: 효소는 추우면 느려지지만 더우면 풀립니다
 if(!ocean&&T>s.clim.Tb)v+=4;
 {const hot=T+0.25*rng,cold=T+0.4*rng;if(hot>395)v+=(hot-395)/2; // 지금까지 알려진 생명의 한계 122°C(Takai 외 2008)
  if(euk&&hot>333)v+=(hot-333)/1.5; // no eukaryote completes its life cycle above about 60°C (Clarke 2014)
  if(Q[29]>0.5&&hot>346)v+=hot-346; // membranes that hold chlorophyll fall apart at about 73°C; even in hot springs no photosynthetic bacteria live in hotter water (Havig 2021)
  if(multi>0.42&&hot>322)v+=(hot-322)/2*(1-0.4*thermo); // 다세포 동식물은 약 50°C
  if(cold<256)v+=(256-cold)/8*(1-0.6*thermo);} // 여름에도 −17°C를 못 넘으면 액체 물이 없어 자라지 못합니다
 S+=v;if(parts)parts.temp=v;
 let pH=ocean?(s.seaPH==null?s.p.ph:s.seaPH)-0.6*s.fx.acid:C.soil[c];if(ch>0.3&&dep>0.4&&Q[9]<pH)pH=Math.max(3.3,Q[9]); // Vent fluid is acidic, so acidity is also layered where it mixes with seawater (Reysenbach et al. 2006)
 v=Math.max(0,Math.abs(pH-Q[9])-1.4)/1.3*hk;S+=v;if(parts)parts.ph=v;
 const sal=ocean?s.p.salinity:coast?s.p.salinity*0.5:2;const win=Q[11];
 v=!ocean&&Q[0]>HIN&&multi>0.42&&Q[58]>0.2&&Q[29]<=0.5?0/* Animals with land bodies carry their own body fluids inside watertight skin and balance salt with kidney-like organs, so the salinity of outside water does not reach the body directly */:Math.max(0,Math.abs(sal-Q[10])-win)/win*1.2*hk;S+=v;if(parts)parts.salt=v;
 const uv=rad.uv*(ocean?Q[12]:1)*Q[13];
 const part=rad.part*(ocean?0.25:1);
 v=Math.max(0,uv+part-Q[14]-0.12)*1.1;S+=v;if(parts)parts.rad=v;
 v=rad.o2s*Q[15]*Q[16]*1.6*(ch>0.3&&dep>0.4?0.2:1)/* Hot water inside a chimney holds no oxygen */;S+=v;if(parts)parts.oxy=v;
 v=Math.max(0,Q[17]-aer*rad.o2b*1.15*Q[19])*4;
 if(multi>0.4){const x=Math.max(0,Q[20]+2.3-0.5*(lgO2(s.atm.O2)-(ocean&&thermo<0.1?2016*(1/288-1/T):0)/* Warmer water holds less oxygen while bodies need more of it. A 13°C rise doubles the oxygen required (metabolic index: Deutsch et al. 2015) */)-Q[22]);v+=(0.45*x+0.3*Math.pow(Math.max(0,x-1.5),2))*Q[21];} // Fickian diffusion: without circulation, the depth oxygen can reach shrinks with √O₂. A body tens of times thicker than that suffocates inside
 S+=v;if(parts)parts.o2need=v;
 v=ocean?0:Math.max(0,(Q[20]+(s.lgG==null?s.lgG=Math.log10(s.pb.g):s.lgG)+2.2)/3-Q[23]-0.25)*1.6; // 뼈가 견디는 크기는 중력에 반비례합니다(갈릴레이의 제곱–세제곱 법칙)
 v+=Q[24]; // An exoskeleton becomes a burden as the body grows. The shell takes up a larger share of the weight (Prange 1977), and each molt leaves a soft body exposed. From a few cm on, animals with an inner skeleton gain a growing advantage, and beyond 2 m a shell is practically impossible (the largest sea scorpion was 2.5 m). Plants are free of this limit because lignin in their vessel walls acts as bone. Trees are limited by how high they can lift water (about 120 m: Koch et al. 2004)
 S+=v;if(parts)parts.grav=v;
 if(!ocean){const ar=s.evap?1:C.arid[c]*(1-0.35*C.hum[c]);v=ar*0.75*Q[25]*(1+0.8*Q[69]);S+=v;if(parts)parts.dry=v;
  if(Q[69]>0.3){const w=T+0.4*rng;if(w<283){v=(283-w)/9*clamp((Q[20]+0.3)/0.8,0,1);S+=v;if(parts)parts.temp+=v;}
   if(C.hmax&&Q[20]>C.hmax[c]){v=2*(Q[20]-C.hmax[c]);S+=v;if(parts)parts.dry+=v;}/* Where water is short, roots cannot supply leaves high above the ground. With rain at half the potential evaporation plants taller than about 20 m struggle, at one fifth those above about 5 m (Klein et al. 2015; Sankaran et al. 2005) */}} // Taller plants must lift water higher, so they are weak in dry places (grassland), and they cannot grow where the summer mean stays below about 6–10°C (tree line: Körner & Paulsen 2004). // Continental interiors are dry, and soil holds water
 v=Q[26];S+=v;if(parts)parts.size=v;
 if(s.fx.anox>0.01&&ocean&&aer>0){v=s.fx.anox*aer*(0.4+dep)*1.6;S+=v;if(parts)parts.anox=v;}
 {const e=Math.max(s.tip?s.tip.eux.e:0,ocean&&Q[36]===2&&s.seaR&&s.tip&&s.tip.goe.done?0.7*s.seaR.fD:0);/* When deep water has no oxygen, organisms that can only breathe oxygen cannot live there */if(e>0.01&&aer>0){v=e*aer*(ocean?0.12+1.9*Math.max(0,dep-0.12):0.05)/* 황화수소는 깊은 물과 빛이 닿는 층의 아래쪽에 차고, 공기와 맞닿은 겉물은 산소가 남습니다 */;S+=v;if(parts)parts.eux=v;}}
 S+=Q[27];
 S*=Q[28]; // 영리한 동물은 위험한 곳을 피하고 피난처를 찾는다
 return Math.exp(-S);
}
E.stressAt=stressAt;

/* ---------- 초기화 ---------- */
const HW=768,HH=384;let _topo=null;
/* Elevation distribution. On a planet with moving plates, light continents and dense ocean crust float separately, so elevations fall into two groups. The order of cells is kept, and the areas follow the real Earth (Menard & Smith 1966; ETOPO1).
 Continental shelf (shallower than 200 m) is only 7.5% of the ocean, and more than half is deeper than 4 km */
const HYO=[[0,0],[0.075,0.2],[0.119,1],[0.163,2],[0.248,3],[0.457,4],[0.774,5],[0.986,6],[1,8]],HYL=[[0,0],[0.25,0.2],[0.52,0.5],[0.715,1],[0.87,2],[0.945,3],[0.985,4.5],[1,6]],SHELF=-0.3;
function hypso(C,N,pl,fl){if(!(pl.volc>0.25&&pl.ocean>0))return;
 for(const o of [1,0]){const L=[];let A=0;for(let c=0;c<N;c++)if(C.ocean[c]===o){L.push(c);A+=C.area[c];}L.sort((a,b)=>o?C.elev[b]-C.elev[a]:C.elev[a]-C.elev[b]);let t=0;const T=o?HYO:HYL;
  for(const c of L){let u=(t+C.area[c]/2)/A;t+=C.area[c];if(o&&u<fl){C.elev[c]=-(0.05+1.15*u/fl);continue;}if(o)u=(u-fl)/(1-fl);let k=1;while(k<T.length-1&&T[k][0]<u)k++;const a=T[k-1],b=T[k],h=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);C.elev[c]=o?-h:h;}}} // fl: share of the ocean taken by continents still under water. Such seas are only about 1 km deep (Flament et al. 2008)
/* Growth of the continents. Four billion years ago the mantle was hot, continents floated low and were small, and only a few percent of the planet was dry land. About two thirds of today's land emerged quickly around 2.5 billion years ago (Flament et al. 2013; Bindeman et al. 2018). grow: land that newly emerges over 4 billion years (% of the planet's area) */
const GR=(t=>x=>(1/(1+Math.exp(-(x-1.5)/0.4))-t)/(1-t))(1/(1+Math.exp(1.5/0.4)));
E.oceanPct=(pl,years)=>pl.ocean>=100||pl.ocean<=0?pl.ocean:Math.max(1,pl.ocean-clamp(+pl.grow||0,0,60)*GR(years/1e9));
/* Map of ocean nutrients (mean 1). Not drawn by hand: it comes from how fast the wind pushes surface water aside and draws deep water up (PH.ekman in phys.js). The wind belts are recomputed whenever the day lengthens by more than 4%, and the strength of mixing whenever the temperature changes.
  Small cyanobacteria do best in the nutrient-poor open ocean, large eukaryotic algae where nutrients are rich (Chisholm 1992) */
function nutrMap(s){const W=s.W,H=s.H,C=s.cell,up=C.up,day=s.nuH=s.dayH||s.p.rot,lock=s.p.lock>0.5,h=PH.hadley(day),tm=0.4+0.6*Math.min(3,s.tide==null?1:s.tide*s.tide);
  for(let y=0,c=0;y<H;y++){const la=90-(y+0.5)/H*180,al=Math.abs(la),w=lock?0:PH.ekman(la,180/H,day);
   for(let x=0;x<W;x++,c++){if(!C.ocean[c]){up[c]=0;continue;}let near=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy;if(yy>=0&&yy<H&&!C.ocean[yy*W+(x+dx+W)%W])near=1;}
    const east=!lock&&!C.ocean[y*W+(x+1)%W]&&al<1.3*h?57*Math.min(1,al/(0.4*h)):0; // Seas west of continents in the trade-wind belt: wind blowing along the coast pushes surface water offshore and cold water rises (Peru, California, Namibia)
    const k=60*near*tm+(C.elev[c]>SHELF?150*tm:0)+east;up[c]=w;C.upc[c]=k;}}
  if(C.T[0])nutrT(s);else for(let c=0;c<W*H;c++)C.nutr[c]=1;}
/* The warmer the surface is than the deep water, the lighter it is and the less they mix. Production follows the 0.4 power of the upwelled nutrients, because poorer seas reuse the same nutrients more times (share of new production: 0.1 in the open ocean, 0.5 in upwelling zones: Eppley & Peterson 1979; Laws et al. 2000) */
function nutrT(s){const C=s.cell,N=s.W*s.H,nu=C.nutr;let a=0,b=0;
  for(let c=0;c<N;c++){if(!C.ocean[c]){nu[c]=1;continue;}const w=C.up[c],v=(12+130*Math.exp(-Math.max(0,C.T[c]-C.Tdeep[c])/6))*(w<0?Math.exp(w/30):1)+Math.max(0,w)+C.upc[c];nu[c]=Math.pow(v,0.4);a+=nu[c]*C.area[c];b+=C.area[c];}
  if(b>0){a=b/a;for(let c=0;c<N;c++)if(C.ocean[c])nu[c]*=a;}}
/* Sea level: areas are added from the lowest cell up until the ocean reaches its set area. Life in cells that switch between sea and land moves with the coastline */
function shore(s,pct,first){const W=s.W,H=s.H,N=W*H,C=s.cell,tp=s.topo,e=tp.e,vent=tp.vent,was=first?null:C.ocean.slice(),pl=s.p;let lv=2;
 if(pct<=0)lv=-1;else if(pct<100){const T=s.areaTot*pct/100;let a=0,k=0;while(k<N&&a+C.area[tp.ix[k]]*0.5<T){a+=C.area[tp.ix[k]];k++;}lv=k<N?e[tp.ix[k]]:2;}
 s.seaLvl=lv;s.hi.sea=lv;s.shoreY=s.years;s.oceanP=pct;s._tx=null;s._oc=null;
 for(let c=0;c<N;c++){const v=vent[c];let ch=0;if(e[c]<lv){C.ocean[c]=1;C.elev[c]=-(lv-e[c])/Math.max(0.05,lv)*5;ch=0.03;if(v>tp.vThr)ch+=(v-tp.vThr)/(1-tp.vThr)*1.6+0.25;}else{C.ocean[c]=0;C.elev[c]=(e[c]-lv)/Math.max(0.05,1-lv)*5;if(v>tp.hThr)ch=(v-tp.hThr)/(1-tp.hThr)*0.8+0.1;}C.chem[c]=ch*tp.metal;C.coast[c]=0;}
 {const end=E.oceanPct(pl,4e9);hypso(C,N,pl,pct>0&&pct<100?clamp((pct-end)/pct,0,0.9):0);}
 {const c2=new Float32Array(C.chem);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;if(!C.ocean[c])continue;let m=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const yy=y+dy;if(yy<0||yy>=H)continue;const cc=yy*W+(x+dx+W)%W;const f=Math.max(Math.abs(dx),Math.abs(dy))===1?0.4:0.15;if(C.chem[cc]*f>m)m=C.chem[cc]*f;}c2[c]=Math.max(C.chem[c],m);}C.chem.set(c2);}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;if(C.ocean[c])continue;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy;if(yy<0||yy>=H)continue;if(C.ocean[yy*W+(x+dx+W)%W])C.coast[c]=1;}}
 s.oceanFrac=0;for(let c=0;c<N;c++)if(C.ocean[c])s.oceanFrac+=C.area[c];s.oceanFrac/=s.areaTot;
 {// 바다까지의 거리(칸): 대륙 안쪽일수록 건조하다
  const dist=C.dist.fill(255);const q=[];for(let c=0;c<N;c++)if(C.ocean[c]){dist[c]=0;q.push(c);}
  for(let h=0;h<q.length;h++){const c=q[h],x=c%W,y=(c/W)|0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+d[1];if(yy<0||yy>=H)continue;const cc=yy*W+(x+d[0]+W)%W;if(dist[cc]>dist[c]+1){dist[cc]=dist[c]+1;q.push(cc);}}}}
 nutrMap(s);
 if(first)return;
 const near=(c,o)=>{const x=c%W,y=(c/W)|0;for(let R=1;R<6;R++)for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==R)continue;const yy=y+dy;if(yy<0||yy>=H)continue;const cc=yy*W+(x+dx+W)%W;if(C.ocean[cc]===o)return cc;}return c;};
 const to=new Int32Array(N).fill(-1);for(let c=0;c<N;c++)if(was[c]!==C.ocean[c]){to[c]=near(c,was[c]);C.hum[c]=0;}
 for(const a of s.agents)if(to[a.c]>=0)a.c=to[a.c];}
/* Starting values of ocean chemistry (today's ocean = 1). A planet that starts with oxygen gets the oceans and sediments of today's Earth; a young planet without oxygen gets an ocean with almost no sulfate and little buried organic matter (Neoarchean sulfate was 1/10,000 to 1/100 of today's: Crowe et al. 2014) */
const seaInit=(s,ox)=>{const f=s.phos/2;return ox?{p:clamp(f,0.05,4),n:clamp(f,0.05,1),s:1,G:1,Y:1,Z:1}:{p:clamp(f,0.02,4),n:clamp(f*0.5,0.02,1),s:0.003,G:0.05,Y:0.05,Z:0};};
/* Multiplier of ocean production: set by whichever of phosphorus and nitrogen is scarcer (Liebig's law of the minimum). The floor is 0.15 because part of production reuses the same nutrients */
const seaF=q=>0.15+0.85*Math.min(1.2,q.p,q.n);
E.init=function(cfg,opts){
 opts=opts||{};
 const s={cfg:cfg.sim,st:cfg.star,p:Object.assign({},cfg.planet),seedG:cfg.genome};
 s.rng=mulberry(cfg.sim.seed>>>0||1);
 const W=s.W=64,H=s.H=32,N=W*H;
 s.t=0;s.years=0;s.events=[];s.newEv=[];s.ms={};s.hist=[];s.histEvery=5;s.over=null;s.sel=[];
 s.power=cfg.sim.power?100:0;s.score=0;s.ach={};s.era='';s.anim=[];s.civ=null;s.civs=[];s.civM={};s.dip={};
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
  _topo={seed:cfg.sim.seed>>>0,hi,vent:noiseField(W,H,r2,[6,12,24]),soil:noiseField(W,H,r2,[5,10])};} // 같은 시드의 지형은 다시 계산하지 않습니다
 const hi=_topo.hi,vent=_topo.vent,soil=_topo.soil;
 s.hi={W:HW,H:HH,e:hi,sea:0};
 const bx=HW/W,by=HH/H;
 const elev=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let sum=0;for(let j=0;j<by;j++)for(let i=0;i<bx;i++)sum+=hi[(y*by+j)*HW+x*bx+i];elev[y*W+x]=sum/(bx*by);}
 const vs=Array.from(vent).sort((a,b)=>a-b);const vThr=vs[Math.floor(N*0.92)],hThr=vs[Math.floor(N*0.975)];
 const C=s.cell={ocean:new Uint8Array(N),elev:new Float32Array(N),chem:new Float32Array(N),soil:new Float32Array(N),hum:new Float32Array(N),T:new Float32Array(N),Tdeep:new Float32Array(N),rng:new Float32Array(N),q:new Float32Array(N),light:new Float32Array(N),ice:new Uint8Array(N),area:new Float32Array(N),capP:new Float32Array(N),coast:new Uint8Array(N),capC:new Float32Array(N),D:new Float32Array(N),arid:new Float32Array(N),npp:new Float32Array(N).fill(1),lat:new Float32Array(N),lon:new Float32Array(N),dist:new Uint8Array(N),nutr:new Float32Array(N),up:new Float32Array(N),upc:new Float32Array(N),open:new Float32Array(N),hmax:new Float32Array(N)};
 const metal=Math.pow(10,cfg.star.metal*0.5);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;
  const lat=90-(y+0.5)/H*180;C.lat[c]=lat;C.lon[c]=(x+0.5)/W*360-180;C.area[c]=Math.cos(lat*Math.PI/180);C.soil[c]=5+soil[c]*4;}
 s.areaTot=0;for(let c=0;c<N;c++)s.areaTot+=C.area[c];
 s.topo={e:elev,vent,vThr,hThr,metal,ix:Uint16Array.from(elev.keys()).sort((a,b)=>elev[a]-elev[b]||a-b)};
 shore(s,E.oceanPct(cfg.planet,0),true);
 {const pl=cfg.planet;
  s.tide=clamp(pl.moon==null?1:+pl.moon,0,20);s.coastThr=0.22+0.06*clamp(1-s.tide,0,1)-0.02*clamp(s.tide-1,0,1.5);s.tideRng=1+0.2*clamp(1-s.tide,0,1); // 조간대가 넓으면 해안 적응이 쉽고, 위성이 없으면 자전축이 요동친다
  s.phos=pl.phos==null?2:+pl.phos;s.phS=0.25+0.75*(s.phos/(s.phos+0.5))/0.8; // Fixed share used on land and at vents (Monod: 1 at 2 µM). The ocean's share phF is set each step by the ocean chemistry
  s.fe=pl.iron==null?50:+pl.iron;s.feF=0.85+0.15*Math.log10(1+s.fe)/Math.log10(51);s.feR=clamp(Math.pow(Math.max(1e-4,s.fe/50),0.3),0.4,2.5);s.sea=seaInit(s,pl.o2>0.3);s.phF=seaF(s.sea);
  s.moist=0;s.ch40=s.atm.CH4;s.o20=s.atm.O2;s.co20=s.atm.CO2;s.b={Fb:0,Fr:0,Fw:0,W:0,F:0,esc:0};}
 {const r2=mulberry((cfg.sim.seed>>>0)*31+11);s.tecP=[r2(),r2()];s.bas=0;s.tecW=1;}
 s.agents=[];s.species=[];s.alive=[];
 s.rad={uv:0,part:0,o2s:0,o2a:0,o2b:0};
 s.starAge=cfg.star.age0;
 updateClimate(s,true);
 s.humMean=0;s.rootF=0;s.reg={refuge:0,jc:0,rec:0.5,nut:1,bw:1};
 s.tip={goe:{done:cfg.planet.o2>0.3,y:null},eux:{on:false,e:0,D:0,y:null,n:0,armed:false},col:{on:false,R:0,armed:false,Smax:1,y:null,n:0},soil:{gf:0,peak:0,state:'none',y:null,n:0},cold:{on:s.clim.ice>0.85,S:0,T:0,melt:0,y:null,n:0,w:0},hot:{on:s.evap,S:0,T:0,y:null,n:0,w:0}};s.Tbase=s.clim.Ts;tempTick(s);
 s.wNorm=0.0433; // Weathering constant: the value at which silicate weathering balances the CO₂ from volcanoes on today's Earth (15°C, 280 ppm CO₂, 29% land, soils and roots). Rocks are assumed to behave alike everywhere, so every planet uses the same value. The long-term temperature is therefore set by volcanism, starlight and land area, not by the CO₂ chosen at the start (Walker et al. 1981; Kadoya & Tajika 2014)
 // 첫 생명
 const g0=normShare(new Float32Array(cfg.genome));
 const root=newSpecies(s,null,g0);
 const ph=pheno(g0,s);
 if(ph.V.oxygenic_i)s.oxp=NOX;if(ph.euk){s.eup=8;if(ph.wP>0.4)s.plast=1;if(ph.multi>0.42)s.cx=ph.wP>0.5?[0,ph.int?NSD:NSP,-1,-1]:[hadA(ph),0,-1,-1];} // When starting with an already evolved organism, the rare innovations its body needs count as done
 const cands=[];const mode=cfg.sim.start;
 for(let c=0;c<N;c++){let ok=true;
  if(mode==='vent')ok=C.ocean[c]&&C.chem[c]>0.3;else if(mode==='shallow')ok=C.ocean[c]&&C.elev[c]>SHELF*2;else if(mode==='deep')ok=C.ocean[c]&&C.elev[c]<-2.5;else if(mode==='land')ok=!C.ocean[c];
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
function placeName(s,c){const C=s.cell;if(!C.ocean[c])return C.chem[c]>0.1?'land hot spring':C.coast[c]?'coast':'land';if(C.chem[c]>0.3)return 'hydrothermal vent';return C.elev[c]>SHELF?'shallow sea':'deep sea';}
E.placeName=placeName;
function aqL(s,p){return s.pig.aq[p.pig*ZL+p.zi]*(p.pigF==null?1:p.pigF);}
function ventIR(s,p,c){const ch=s.cell.chem[c];return ch>0.2?ch*0.5*clamp((p.V.pigment-700)/250,0,1)*p.V.depth:0;}
function energyAt(p,s,c){const C=s.cell;const ocean=C.ocean[c];const lp=ocean?C.light[c]*aqL(s,p)*(C.ice[c]?iceL(C.T[c]):1)+ventIR(s,p,c):C.light[c]*s.pig.land[p.pig]*(p.pigF==null?1:p.pigF);
 const ch=C.chem[c]*(ocean?0.3+0.7*p.V.depth:0.5);return p.wP*lp+p.wC*ch+p.wH*0.03;}
E.energyAt=energyAt;
const newAgent=(g,sp,c,B,ph,jx,jy,sel,civ,gd)=>({g,sp,c,B,ph,jx,jy,via:1,sel,civ,gd,y:0,rgb:null,rgbP:null}); // 모든 개체군이 같은 모양이라야 빠릅니다
function addAgent(s,g,sp,c,B,ph,sel){const a=newAgent(g,sp.id,c,B,ph||pheno(g,s),s.rng(),s.rng(),sel==null?-1:sel,undefined,undefined);s.agents.push(a);return a;}

/* ---------- 종 ---------- */
const SYL=['ar','bel','cor','den','eth','fu','gal','hy','ix','jor','kal','lum','mor','nax','or','pyr','quin','rho','syl','ther','ul','vor','xen','yr','zo','cha','phy','gno','thra','sel','dro','mer','tal','cyn','os','pel','bry','gla','ven','rax','mi','ta','ne','ko','sa','lu','ri','be','do','ga'];
const EPI={thermo:['thermophilus','caldarius','ignitus','fervens'],cryo:['cryophilus','glacialis','frigidus','nivalis'],photo:['phototrophus','lucidus','solaris','heliophilus'],chemo:['chemolithus','abyssalis','sulfuricus','profundus'],pred:['rapax','ferox','venator','vorax'],big:['gigas','maximus','titanicus','colossus'],land:['terrestris','arenicola','montanus','campestris'],acid:['acidophilus','acerbus'],halo:['halophilus','salinus'],smart:['sapiens','sagax','prudens'],tox:['venenatus','toxicus'],soc:['socialis','gregarius']};
function genusName(r){let n='';const k=2+(r()<0.5?1:0);for(let i=0;i<k;i++)n+=SYL[Math.floor(r()*SYL.length)];n=n.replace(/(.)\1\1/g,'$1$1');const end=['us','a','ia','on','ella','ites','ax','or','um','is'][Math.floor(r()*10)];return n[0].toUpperCase()+n.slice(1)+end;}
function epiKeys(V){const p=[];
 if(V.neural>0.8&&V.multicell>0.6)p.push('smart');if(V.topt>335)p.push('thermo');if(V.topt<260)p.push('cryo');if(V.size>2)p.push('big');
 if(V.hetero>0.5&&V.aggress>0.55)p.push('pred');if(V.habitat>0.6)p.push('land');if(V.phopt<4)p.push('acid');if(V.saltopt>120)p.push('halo');if(V.toxin>0.6)p.push('tox');if(V.social>0.7)p.push('soc');
 if(V.photo>0.6)p.push('photo');if(V.chemo>0.6)p.push('chemo');return p;}
function epithet(r,V){const p=epiKeys(V);
 if(p.length&&r()<0.35){const a=EPI[p[Math.floor(r()*p.length)]];return a[Math.floor(r()*a.length)];}
 let n='';for(let i=0;i<2;i++)n+=SYL[Math.floor(r()*SYL.length)];return n+['i','ensis','us','a','ae','oides','ii'][Math.floor(r()*7)];}
/* A species name cannot be used twice within one genus, and a describing word follows the gender of the genus name (-us, -a, -um). These are rules of the International Code of Zoological Nomenclature and the International Code of Nomenclature for algae, fungi, and plants. No random numbers are used, so names do not change the course of evolution */
const NAMES=new WeakMap(),NOUN={gigas:1,colossus:1,venator:1,arenicola:1},WORD=new Set([].concat(...Object.values(EPI)));
const agree=(G,e)=>{if(NOUN[e])return e;const n=/(um|on)$/.test(G),u=n?'um':/(a|is)$/.test(G)?'a':'us';return /us$/.test(e)?e.slice(0,-2)+u:/a$/.test(e)?e.slice(0,-1)+u:n&&/is$/.test(e)?e.slice(0,-2)+'e':e;};
const nameSet=s=>{const q=s.species;let M=NAMES.get(q);if(!M||M.k!==q.length){M={k:q.length,n:new Set(),g:new Set()};for(const x of q)if(x){M.n.add(x.name);M.g.add(x.genus);}NAMES.set(q,M);}return M;};
const dice=id=>{let h=Math.imul(id+1,2654435761)>>>0||1;return ()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296;};};
function newGenus(s,G,id){const M=nameSet(s),r=dice(id);while(M.g.has(G))G=genusName(r);M.g.add(G);return G;}
function newName(s,G,e,V,id){const M=nameSet(s),r=dice(id);let n=G+' '+agree(G,e);
 if(M.n.has(n)){if(WORD.has(e)){const L=[].concat(...epiKeys(V).map(k=>EPI[k]));for(let i=0;i<L.length&&M.n.has(n);i++)n=G+' '+agree(G,L[(i+id)%L.length]);}for(let k=0;M.n.has(n);k++)n=G+' '+agree(G,SYL[Math.floor(r()*SYL.length)]+SYL[Math.floor(r()*SYL.length)]+(k<60?'':SYL[Math.floor(r()*SYL.length)])+['i','ensis','us','ae','oides','ii'][Math.floor(r()*6)]);}
 M.n.add(n);M.k++;return n;}
function newSpecies(s,parent,g,custom){
 const id=s.species.length;const V=decode(g);
 let genus,gid;
 if(!parent){genus=newGenus(s,genusName(s.rng),id);gid=id;}
 else{const gs=s.species[parent.gid];const d=gdist(g,gs.ref);if(d>s.cfg.spec*2.6){genus=newGenus(s,genusName(s.rng),id);gid=id;}else{genus=gs.genus;gid=parent.gid;}}
 const sp={id,parent:parent?parent.id:-1,gid,genus,ref:new Float32Array(g),born:s.t,bornY:s.years,died:-1,diedY:0,n:0,peak:0,hue:parent?((parent.hue+(s.rng()-0.5)*56)+360)%360:150,kids:0,h:[],eats:{},eatenBy:{},custom:custom||null};
 sp.name=newName(s,genus,epithet(s.rng,V),V,id);if(parent&&parent.di)V.di=sp.di=parent.di;sp.desc=E.describe(V);sp.kind=E.kindOf(V);
 if(parent)parent.kids++;
 s.species.push(sp);s.alive.push(id);
 return sp;
}
E.spName=sp=>sp.custom||sp.name;
/* A change of body plan counts as a new species even if the genes are almost the same: clump of cells ↔ multicellular, sea ↔ land, photosynthesis ↔ feeding, attached ↔ moving, tenfold body length */
const PLT=[[GI.multicell,0.42],[GI.habitat,HIN],[GI.photo,0.5],[GI.motility,0.2]];
function newPlan(g,q){for(let k=g[GI.multicell]>0.42?3:2;k>=0;k--){const i=PLT[k][0],t=PLT[k][1],d=g[i]-q[i];if((d>0.1||d<-0.1)&&g[i]<t!==q[i]<t)return true;}const z=g[GI.size]-q[GI.size];return z>0.134||z<-0.134;}
function gdist(a,b){let d=0;for(let i=0;i<NG;i++){let x;
  if(GT[i]===2){x=popc((toReal(i,a[i])^toReal(i,b[i])))/7*0.6;}else x=a[i]-b[i];
  const w=(i===GI.hue)?0.3:1;d+=w*x*x;}return Math.sqrt(d/NG);}
E.gdist=gdist;
/*DESC*/
// Main body groups (used for list filters and drawings): micro single cells or clumps / plant plants and seaweeds / fungus sessile decomposers on land / colony chemosynthetic colonies / animal
const isMC=V=>V.cell_i===1&&V.multicell>0.42&&V.size>5e-5;
E.kindOf=function(V){if(!isMC(V))return 'micro';if(V.photo>=0.5)return 'plant';if(V.chemo>=0.5)return 'colony';return V.habitat>HIN&&V.motility<0.2?'fungus':'animal';};
const brainOf=V=>Math.min(V.neural,clamp(0.25+0.235*(Math.log10(V.size)+3),0,1)); // a small body has no room for many neurons, whatever its genes say
const szTxt=z=>z<1e-3?`${(z*1e6).toFixed(z<1e-5?1:0)} µm`:z<1e-2?`${(z*1e3).toFixed(1)} mm`:z<1?`${(z*100).toFixed(1)} cm`:`${z.toFixed(1)} m`;
/* Diet: from what was actually eaten (V.di) if known, otherwise (organisms not born yet) from the genes. h hunting / p plants / d debris / o mixed */const eatOf=V=>{const D=V.di;return D?D[2]>=0.6?'h':D[1]>=0.6?'p':D[0]>=0.6?'d':'o':V.aggress>0.55?'h':'';},preyOf=V=>V.di?V.di[0]<0.5:V.aggress>0.5;
/* Animal body plans: the names of similar groups on Earth and the drawings (creature.js) share these branches */const animalOf=E.animalOf=V=>{const land=V.habitat>HIN,sym=V.symmetry_i,sk=V.skeleton_i,z=V.size,hunt=V.di?V.di[2]>=0.5:V.aggress>0.5,omni=!hunt&&eatOf(V)==='o',warm=V.thermo_i===2,mid=V.thermo_i===1,brain=brainOf(V)>0.82,arm=V.armor>0.55;
 if(V.motility<0.2)return sym===1?'anemone':sym===2?(sk===2?'clam':'tunic'):'sponge';
 if(sym===0&&sk!==3)return sk===2?(land?'snail':'whelk'):land?'slug':z>0.003?'seaslug':'placozoan';
 if(sym===1)return land||sk>=2||V.armor>0.6?'star':V.motility>0.3?'jelly':'hydra';
 if(sk===3){if(!land)return z<0.005?'larvacean':warm?(brain?'dolphin':hunt?(z>6?'orca':'seal'):z>5?'whale':'dugong'):sym===0?'flatfish':arm?'placoderm':hunt?(z>1.2?'shark':'bass'):z>3?'whaleshark':'carp';
  if(brain)return 'primate';if(warm)return hunt?(z<0.4?'weasel':z>3.5?'rex':'wolf'):z<0.4?'mouse':omni?(z>3.5?'plateo':'bear'):z>8?'sauropod':z>3.5?'elephant':'deer';
  if(!(V.repro&32))return z>1.8?'eryops':'frog';if(hunt)return z>(mid?0.5:6)?'rex':'lizard';return z>(mid?0.5:2.8)?(arm?'stego':omni?'plateo':'sauropod'):arm?'turtle':'iguana';}
 if(sk===2)return land?(hunt?(V.social>0.6?'ant':'spider'):V.social>0.6?'bee':V.motility<0.42?'millipede':'beetle'):z<0.004?'copepod':hunt?'crab':'shrimp';
 return z<1e-3?'nematode':land?(V.motility<0.45&&sk!==1?'slug':'earthworm'):brain?'octopus':z>0.03&&V.motility>0.5?'squid':sk===1?'ragworm':'flatworm';};
const KIN={anemone:'sea anemones, corals',hydra:'sea anemones, hydras',clam:'clams, oysters',tunic:'sea squirts',sponge:'sponges',snail:'land snails',whelk:'sea snails',slug:'slugs',seaslug:'sea slugs',placozoan:'Trichoplax (placozoans)',star:'starfish, sea urchins',jelly:'jellyfish',larvacean:'larvaceans (tiny drifting chordates)',dolphin:'dolphins',orca:'orcas, sperm whales',seal:'seals, dolphins',whale:'baleen whales',dugong:'dugongs, manatees',flatfish:'flounders, halibut',placoderm:'ancient armoured fish such as Dunkleosteus',shark:'sharks',bass:'sea bass, eels',whaleshark:'whale sharks, basking sharks',carp:'carp, anchovies',primate:'primates',weasel:'weasels, shrews',wolf:'wolves, cats',rex:'predatory dinosaurs',mouse:'mice, rabbits',bear:'boars, bears',deer:'deer, cattle',elephant:'elephants, rhinos',sauropod:'long-necked dinosaurs',plateo:'omnivorous dinosaurs such as Plateosaurus',stego:'armoured dinosaurs such as Stegosaurus',eryops:'large early amphibians such as Eryops',frog:'salamanders, frogs',lizard:'lizards, crocodiles',turtle:'tortoises',iguana:'iguanas, lizards',ant:'ants, wasps',spider:'spiders, scorpions',bee:'bees, termites',millipede:'millipedes',beetle:'beetles',copepod:'copepods, water fleas',crab:'crabs, lobsters',shrimp:'shrimp, trilobites',nematode:'nematodes, rotifers',earthworm:'earthworms',octopus:'octopuses, squid',squid:'squid, hagfish',ragworm:'marine bristle worms',flatworm:'flatworms'};
E.describe=function(V){
 const wP=V.photo,wC=V.chemo,wH=V.hetero,k=E.kindOf(V),land=V.habitat>HIN,sit=V.motility<0.2,lump=V.cell_i===1&&V.size>1e-3,eo=eatOf(V),big=V.size>1?'large ':'';
 const where=land?'Terrestrial':V.depth>0.65?'Deep-sea':'Shallow-water';
 let what;
 if(k==='micro'){
  if(wP>=wC&&wP>=wH)what=lump?'algal clump':V.cell_i?'single-celled alga':V.oxygenic_i?'oxygenic photosynthetic bacterium':'anoxygenic photosynthetic bacterium';
  else if(wC>=wH)what='chemosynthetic bacterium';
  else what=lump?'slime-mold-like mass':V.cell_i?(preyOf(V)?'predatory protist':'decomposer protist'):(preyOf(V)?'predatory bacterium':'decomposer bacterium');
 }else if(k==='plant')what=land?(V.size>1.2?'tree':V.size>0.05?'herb or shrub':(V.repro&32)?'small herb':'moss-like plant'):(V.size>0.5?'giant seaweed':'seaweed');
 else if(k==='colony')what='chemosynthetic colony';
 else if(k==='fungus')what='fungus';
 else if(brainOf(V)>0.82&&!sit)what='intelligent animal';
 else if(wP>0.25)what='photosymbiotic animal';else if(sit)what=V.symmetry_i===1?'sessile tentacled animal':'filter-feeding animal';
 else if(eo==='h')what=big+(V.size>0.01?'predator':'small predator');
 else what=big+(eo==='p'?'herbivore':eo==='d'?'detritus feeder':eo==='o'?'omnivore':'herbivore or omnivore');
 return where+' '+what;
};
// Body combinations that do not exist on Earth. They are allowed as long as they can survive, and the species card says so
E.odd=function(V){const k=E.kindOf(V),o=[],z=V.size,land=V.habitat>HIN;if(k==='plant'){if(V.motility>0.3&&z>0.01)o.push('a large plant that moves by itself');if(V.chemo>0.2)o.push('a plant that also gets energy from chemicals');}
 if(k!=='animal')return o.join(', ');const sym=V.symmetry_i,sk=V.skeleton_i,sit=V.motility<0.2,br=sit?0:brainOf(V);
 if(land&&!sit&&sym===1)o.push('a land animal whose body spreads the same in every direction');if(land&&!sit&&sym===0&&sk===3)o.push('a land vertebrate whose left and right sides differ');if(land&&sk===3&&sym===2&&z<0.005)o.push('a land vertebrate smaller than 5 mm');
 if(V.thermo_i===2&&!sit&&z>(land?0.02:0.5)&&sk!==3)o.push('a warm-blooded animal without a backbone');if(V.photo>0.2&&(land||z>0.3&&!sit))o.push('an animal that moves around and also feeds on sunlight');if(V.chemo>0.2&&land)o.push('a land animal that also gets energy from chemicals');
 if(sk===2&&z>2.6)o.push('an animal over 2.6 m long inside an outer shell');if(sk<2&&land&&z>3)o.push('a boneless land animal over 3 m long');if(br>0.82&&(sk===2||land&&sk<2))o.push('an intelligent animal without a backbone');return o.join(', ');};
// Long description + a similar organism on Earth (same order as the drawing chosen by creature.js)
const RPT={micro:['splitting in two','budding','spores','reproduction without fertilization','fusion of gametes','fusion of gametes',''],plantL:['','side shoots and rhizomes','spores','seeds without fertilization','fertilization by swimming sperm','pollination and seeds','both sexes on one plant'],plantS:['','body fragments','spores','reproduction without fertilization','fertilization in the water','internal fertilization','hermaphrodite'],fungus:['','hyphal fragments','spores','asexual spores','hyphae meet and mix genes','hyphae meet and mix genes','self-fertile'],colony:['','budding','spores','reproduction without fertilization','fertilization in the water','internal fertilization','hermaphrodite'],animal:['splitting the body','budding','','parthenogenesis','external fertilization','internal fertilization','hermaphrodite']};
E.longDesc=function(V){
 const k=E.kindOf(V),multi=k!=='micro',land=V.habitat>HIN,wP=V.photo,wC=V.chemo,wH=V.hetero,sit=V.motility<0.2,pl=k==='plant',an=k==='animal',lump=!multi&&V.cell_i===1&&V.size>1e-3,eo=eatOf(V);
 const where=land?(V.habitat>0.46?'land':'shore and land'):V.depth>0.65?'deep sea floor':multi&&sit?'shallow sea floor':V.depth>0.3?'mid-water of the ocean':'surface of the ocean';
 const body=multi?'multicellular':V.multicell>0.15?(V.cell_i?'colonial eukaryotic':'colonial prokaryotic'):V.cell_i?'single-celled eukaryotic':'single-celled prokaryotic (bacterial)';
 const main=wP>=wC&&wP>=wH?'p':wC>=wH?'c':'h';
 let eat=main==='p'?(V.oxygenic_i?'Makes food by water-splitting photosynthesis and releases oxygen':'Makes food by primitive photosynthesis using substances like hydrogen sulfide'):main==='c'?'Gets energy by oxidizing chemicals':k==='fungus'?(!V.di?(V.aggress>0.5?'Breaks down dead organisms and also snares tiny worms with its hyphae':'Breaks down dead organisms and organic matter and absorbs it'):V.di[0]>=0.8?'Breaks down dead organisms and organic matter and absorbs it':V.di[1]>V.di[2]?(V.di[0]>=0.5?'Breaks down dead organisms and also draws nutrients from living plants with its hyphae':'Draws nutrients from living plants with its hyphae (a parasite)'):V.di[0]>=0.5?'Breaks down dead organisms and also snares tiny worms with its hyphae':'Snares tiny worms and microbes with its hyphae'):an?(sit?(V.symmetry_i===1?'Catches small passing prey with tentacles':'Filters small food drifting in the water'):eo==='h'?'Hunts and eats other organisms':eo==='p'?(land?'Eats living plants':'Eats algae and plant plankton'):eo==='d'?(land?'Eats leaf litter and the remains of dead organisms':'Eats the remains of dead organisms that sink through the water'):eo==='o'||V.aggress>0.25?'Eats plants, small organisms and debris alike':'Grazes on plants and debris'):preyOf(V)?(V.di&&V.di[1]>V.di[2]?'Catches and eats algae and photosynthetic bacteria':'Catches and eats other organisms'):'Feeds by breaking down dead organisms and organic matter';
 const mix=[['photosynthesis',wP],['chemosynthesis',wC],['ingestion',wH]].filter(x=>x[1]>0.2).map(x=>x[0]);
 if(mix.length>1)eat+=` (mixotrophic: ${mix.join(' + ')})`;
 const traits=[];
 if(V.aerobic_i===2)traits.push('aerobic respiration');else if(V.aerobic_i===0)traits.push('anaerobic, lives without oxygen');
 if(an&&V.skeleton_i===2)traits.push('outer shell (exoskeleton)');else if(an&&V.skeleton_i===3)traits.push(V.symmetry_i!==2?'internal skeleton':!land&&V.size<0.005?'notochord (an inner rod that came before the backbone)':'backbone (internal skeleton)');else if(pl&&land&&V.skeleton_i>=2&&V.size>0.3)traits.push('hard woody stem');
 if(an&&!sit&&V.thermo_i===2&&V.size>(land?0.02:0.5))traits.push('warm-blooded');
 if(V.toxin>0.5)traits.push('toxic');if(V.camo>0.5&&an)traits.push('camouflage');if(V.social>0.6&&an)traits.push('group living');if(V.dormancy>0.6)traits.push(pl?'overwintering and dormancy':'dormancy');
 if(V.nfix>0.5&&wP+wC>0.4)traits.push(V.cell_i?'partnership with nitrogen-fixing bacteria':'nitrogen fixation');if(V.dryTol>0.6)traits.push('desiccation tolerance');
 if(multi&&V.vasc_i>0&&k!=='fungus')traits.push(pl?(land?(V.vasc_i===2?'vascular tissue':'primitive vascular tissue'):'food-conducting tissue'):V.vasc_i===2?'closed circulation':'open circulation');if(V.migrate>0.5&&V.motility>0.3&&multi)traits.push('seasonal migration');
 if(V.topt>335)traits.push('prefers heat');if(V.topt<265)traits.push('prefers cold');if(V.phopt<4.5)traits.push('prefers acidity');if(V.saltopt>120)traits.push('prefers high salinity');
 if(brainOf(V)>0.7&&an&&!sit)traits.push('developed brain');
 const T=RPT[pl?(land?'plantL':'plantS'):k],m=rpBits(V),rp=[...new Set(T.filter((n,b)=>n&&(m>>b)&1).map(n=>pl&&land&&!(V.repro&32)&&n===T[3]?'reproduction without fertilization':n))];
 let kin;
 if(!multi){kin=main==='p'?(V.cell_i?(V.multicell>0.15||lump?'Volvox, Spirogyra':V.armor>0.42?'diatoms':'Chlorella, flagellated algae'):V.oxygenic_i?(V.multicell>0.15?'filamentous cyanobacteria such as Oscillatoria':'cyanobacteria'):'purple and green sulfur bacteria'):main==='c'?'methanogens and sulfur-oxidizing bacteria':V.cell_i?(preyOf(V)?'amoebae, paramecia':lump?'slime molds':'yeasts, water molds'):(preyOf(V)?'bacteria that eat bacteria (Bdellovibrio)':'decay bacteria such as Bacillus');}
 else if(pl)kin=land?(V.size>1.2?((V.repro&32)?'seed trees such as pines and oaks':'scale trees, tree ferns'):V.size>0.05?((V.repro&32)?'grasses and shrubs':'ferns, clubmosses'):(V.repro&32)?'small herbs such as chickweed':'mosses'):(V.size>0.25?'kelp':'sea lettuce, nori');
 else if(k==='colony')kin='vent tube worms with symbiotic bacteria';
 else if(k==='fungus')kin='mushrooms, molds';
 else kin=KIN[animalOf(V)];
 return {text:`${body[0].toUpperCase()+body.slice(1)} organism of the ${where}, about ${szTxt(V.size)} in size. ${eat}.${traits.length?' Traits: '+traits.join(', ')+'.':''} Reproduction: ${rp.join(', ')}.`,analog:kin,odd:E.odd(V)};
};
/*DESC_END*/

function logEv(s,kind,text,key){const e={t:s.t,y:s.years,kind,text,key};s.events.push(e);s.newEv.push(e);if(s.events.length>500)s.events.shift();}
E.logEv=logEv;

/* ---------- 기후 갱신 ---------- */
// CO₂가 c일 때 이 행성의 기후 모형에 넣을 값
const ch4Mv=s=>s.climM==null?0:Math.abs(Math.log((s.atm.CH4+1e-6)/(s.climM+1e-6))); // how far methane moved since the last climate solve
/* Length of day: tides raised by the Moon drag on the sea floor and slow the planet's spin, and the Moon moves away by the same amount (angular momentum is conserved).
 With x the distance to the Moon (today = 1), x^6.5 grows at a rate proportional to planet radius⁵/√mass, and friction increases as the day gets longer because the oceans then respond more strongly to the tide.
 Fitted to day lengths recorded in rocks: 13–15 h 3.2 billion years ago, 17 h at 2.46, 18.7 h at 1.4 and 22 h at 0.62 (values collected by Farhat et al. 2022) */
function daySpin(s,tk){const p=s.p;if(p.lock>0.5){s.dayH=p.rot;return;}if(s.moonX==null){s.dayH=p.rot;s.moonX=s.tide>0?Math.pow(s.tide,-1/3):0;}
 if(s.moonX>0&&tk>0&&s.dayH<200){const M=p.mass,R=s.pb.R,q=Math.sqrt(M),x=Math.pow(Math.pow(s.moonX,6.5)+4.16e-4*tk*Math.pow(s.dayH/24,2)*Math.pow(R,5)/q,1/6.5),w=24/s.dayH-4.93*(Math.sqrt(x)-Math.sqrt(s.moonX))/(q*R*R);if(w>0.1){s.dayH=24/w;s.moonX=x;s.tide=Math.pow(x,-3);s.coastThr=0.22+0.06*clamp(1-s.tide,0,1)-0.02*clamp(s.tide-1,0,1.5);}}}
function climIn(s,c,mean){const p=s.p,star=s.star;return {S:s.S,P:s.P+c-s.atm.CO2,pCO2:c,pCH4:s.atm.CH4,pH2O:s.atm.H2O,cloud:s.live.cloud,oc:s.evap?null:s._oc,ocean:s.evap?0:s.oceanFrac,dF:s.dF||0,ecc:p.ecc,tilt:p.tilt,lock:p.lock>0.5,rot:s.dayH||p.rot,g:s.pb.g,R:s.pb.R,Tstar:star.T,Porb:Math.sqrt(Math.pow(p.a,3)/s.st.mass)*8766,T:s.ebmT,mean,mud:s.tip&&s.tip.cold.on?0.07*(1-Math.exp(-(s.years-(s.tip.cold.y||0))/4e6)):0};} // In a long snowball, volcanic ash and dust pile up on the ice and darken it, so it melts at only 0.01–0.1 bar of CO₂ (Abbot & Pierrehumbert 2010; after the Marinoan snowball CO₂ was 30–200 times today's: Bao et al. 2008)
/* Freezing point of sea water, relative to −1.9 °C at 35‰: fresh water +1.9, 120‰ −5.8, 250‰ −19 °C (Fofonoff & Millard 1983) */
const frz=S=>-0.0575*S+1.71e-3*Math.pow(S,1.5)-2.15e-4*S*S,dFz=S=>S===35?0:frz(S)-frz(35);
function updateClimate(s){s.dF=dFz(s.p.salinity);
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
 const run=()=>E.globalClimate(climIn(s,s.lagC==null?s.atm.CO2:Math.exp(0.6*Math.log(s.atm.CO2)+0.4*s.lagC)));
 let gc=run();s.ebmT=gc.T; // 앞 단계의 온도에서 이어 풀기 때문에 눈덩이 상태에는 이력(되돌리기 어려움)이 생깁니다
 const Tb=E.boilT(P);
 /* The ocean does not boil away all at once when it nears the boiling point, because evaporated water adds to the weight of the air and raises the boiling point with it. There are only two ways to lose an ocean: absorbed sunlight exceeds the limit of infrared the planet can emit (runaway), or water vapor leaks to space (moist greenhouse) */
 if(!s.evap&&s.oceanFrac>0.02&&(gc.runaway||s.moist>=1)){const dry=s.moist>=1;s.evap=true;s.atm.H2O+=(dry?1:260)*s.oceanFrac*Math.pow(p.mass,0.5);s.P=P+s.atm.H2O;for(let c=0;c<N;c++)C.ocean[c]=0;logEv(s,'tip',dry?'Tipping point: moist greenhouse — water vapour reached the hot stratosphere, was split by ultraviolet light, and the oceans were lost to space':'Tipping point: runaway greenhouse — water vapour trapped heat, the heat evaporated more water, and the oceans boiled away','tip_hot');s.ebmT=null;gc=run();s.ebmT=gc.T;}
 // 짧은 사건의 온도 변화: 바다는 열용량이 커서 육지보다 덜 변합니다(K–Pg 먼지 겨울 약 −26°C: Brugger 외 2017)
 const off=(1-0.7*(fx.mild||0)),tL=-26*fx.dust-6*fx.cold*off+5*fx.heat*off,tO=-9*fx.dust-5*fx.cold*off+4*fx.heat*off;
 s.clim={Ts:gc.Ts+tO*s.oceanFrac+tL*(1-s.oceanFrac),A:gc.A,tau:gc.tau,ice:gc.ice,Teq:gc.Teq,Tb,TsBase:gc.Ts,T:gc.T,runaway:gc.runaway};
 s.climC=s.atm.CO2;s.climM=s.atm.CH4; // 이 온도를 계산할 때의 CO₂(탄소 순환의 음적 풀이에 씁니다)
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
 const Ts=s.clim.Ts,gT=gc.T,bd=s._bd;let minOT=1e9,wL=0,aL=0,tO1=0,aO1=0;
 if(!C.open){C.open=new Float32Array(N);C.hmax=new Float32Array(N).fill(1.48);}
 /* Wildfire: nothing burns when oxygen is below 16% of the air, and fire increases steeply between 19 and 22% (Belcher et al. 2010). Where rain is too scarce there is no fuel and always-wet forest does not burn, so places with a dry season burn most often. Without fire, today's closed forests would double in area (Bond et al. 2005) */
 const fireO=clamp((s.atm.O2/Math.max(0.05,P)-0.16)/0.05,0,1.2);
 const trans=Math.exp(-0.15*Math.pow(P,0.7))*(1-0.3*s.live.cloud)*(1-0.9*fx.dust);
 s.rad.trans=trans;
 for(let c=0;c<N;c++){const y=Math.floor(c/W);
  const b=bd[c],b0=clamp(Math.floor(b),0,31),b1=Math.min(31,b0+1),f=clamp(b-b0,0,1),oc=C.ocean[c];
  let T=gT[b0]*(1-f)+gT[b1]*f+(oc?tO:tL);
  const el=C.elev[c]>0?C.elev[c]:0;T-=6.5*Math.min(1,s.pb.g)*el*Math.min(1,P/0.05); // 고도 1 km마다 약 6.5°C
  if(!oc&&!s.evap){const Tj=T+0.5*gc.rl[b0];if(Tj<274)T-=PH.iceSheet(C.dist[c]===255?10:C.dist[c]*170,s.pb.g,P,C.lat[c])*clamp((274-Tj)/4,0,1)*Math.min(1,s.oceanFrac/0.1);} // 여름에도 녹지 않는 추운 뭍에는 두꺼운 얼음 고원이 쌓여 표면이 더 차가워집니다
  C.T[c]=T;
  C.rng[c]=((oc?gc.ro[b0]:gc.rl[b0]+gc.dday)*(1-0.6*(fx.mild||0)))*(s.tideRng||1); // 한 해의 최고–최저 차이(땅은 일교차 포함)
  if(!oc){const pr=s.evap?0:PH.precip(C.lat[c],s.dayH||p.rot,Ts,T,C.dist[c]===255?40:C.dist[c],s.oceanFrac,lock,C.q[c]/4);const ai=pr/PH.pet(T);C.arid[c]=clamp(1-ai/0.65,0,1);C.hmax[c]=1.48+1.5*Math.log10(clamp(ai/0.65,0.05,1));C.open[c]=Math.min(0.9,0.05+0.1*fireO*clamp((ai-0.05)/0.25,0,1)*clamp(2-ai,0,1));C.npp[c]=clamp(PH.npp(T+0.15*C.rng[c],pr)/900,0.02,1.8);aL+=C.area[c];wL+=C.area[c]*(1-C.arid[c]);} // 건조 지수(강수/증발산 < 0.65: UNEP), 순생산(마이애미 모형)
  C.ice[c]=(C.ocean[c]&&T<271+s.dF)?1:0;
  if(oc){if(T<minOT)minOT=T;tO1+=Math.max(271,T)*C.area[c];aO1+=C.area[c];}
  const x=S*C.q[c]*trans;C.light[c]=x/(0.35+x)*1.35;
 }
 s.Tsea=aO1>0?tO1/aO1:Ts;s.wetL=aL>0?wL/aL:1; // share of land that gets rain
 const deepBase=s.evap?0:Math.max(273,Math.min(Math.max(273,Ts),Math.max(271.3+s.dF,minOT<1e8?minOT:Ts)+2)); // 깊은 바다는 극지방에서 가라앉은 찬물
 C.Tdeep.fill(deepBase); // Hot vent water stays around the chimneys and cannot warm the whole deep sea. Life on the chimneys picks the layer whose temperature suits it, in stressAt
 const uvTop=S*(E.uvRel(star.T)+(st.flare+s.flareNow)*0.9);
 const oz=6*Math.pow(PH.ozone(s.atm.O2),0.55)*(1-0.6*fx.uv); // 산소 → 오존 기둥(WACCM6: Cooke 외 2022) → DNA가 받는 자외선
 s.rad.uv=Math.min(40,uvTop*Math.exp(-oz)*Math.exp(-0.25*sqP)*(1+2*fx.uv)*(1-0.75*(fx.shield||0)));
 const mshield=1-Math.exp(-1.5*s.live.mag*(1-0.9*fx.mag));
 s.rad.part=(0.25+(st.flare+s.flareNow)*1.4+3*fx.uv)*Math.sqrt(S)*(1-mshield)*Math.exp(-0.6*Math.sqrt(P/s.pb.g))*(1-0.75*(fx.shield||0));
 {const o=oxW(s);s.rad.o2s=Math.min(1,o/0.08);s.rad.o2a=o/(o+0.001);s.rad.o2b=o/(o+0.02);} // o2a: oxygen respiration of cells. It reaches half speed at only about 0.5% of today's level (Pasteur point). o2b: large bodies must carry oxygen deep inside, so they need far more (Dahl et al. 2010)
 s.rad.mshield=mshield;
 s.seaPH=clamp(p.ph-0.5*Math.log10(Math.max(1e-7,s.atm.CO2)/Math.max(1e-7,s.co20==null?s.atm.CO2:s.co20)),0,14); // 바다 pH: CO₂가 10배가 되면 약 0.5 내려갑니다(탄산염 완충: Krissansen-Totton 외 2018)
 s.pig=E.pigTables(star.T);const vh=Math.pow(PH.heat(s.starAge)/PH.heat(st.age0),0.7); // 행성 내부가 식을수록 열수구도 약해집니다
 nutrT(s);for(let c=0;c<N;c++){C.capP[c]=(C.light[c]*0.5*(C.ocean[c]?C.nutr[c]*(C.ice[c]?iceL(C.T[c]):1):1)+(C.ocean[c]&&C.chem[c]>0.2?C.chem[c]*0.08:0))*C.area[c]*(C.ocean[c]?0.75:1.4*C.npp[c]);C.capC[c]=C.chem[c]*0.55*C.area[c]*s.live.volc/1.2*vh;}
 {const pf=s.phF||1,ps=s.phS||1,lf=1+0.3*(ps-1),ff=(s.feF||1)*ps;for(let c=0;c<N;c++){if(C.ocean[c]){C.capP[c]*=pf;C.capC[c]*=ff;}else C.capP[c]*=lf;}} // Ocean phosphorus and nitrogen cap production; dissolved iron feeds chemosynthesis
 {const bl=1+0.35*(fx.bloom||0),vt=1+1.5*(fx.vent||0);if(bl>1||vt>1)for(let c=0;c<N;c++){if(!C.ocean[c])C.capP[c]*=bl;/* The ocean's share is counted as extra phosphorus carried by rivers */C.capC[c]*=bl*vt;}}
}
E.updateClimate=updateClimate;

/* ---------- 한 단계 ---------- */
/* 진핵세포의 탄생: 세균을 삼켜 미토콘드리아로 삼은 세포. 산소 호흡, 큰 세포, 삼켜 먹는 능력(식세포 작용)이 함께 옵니다 */
function endosym(g){const up=(k,v)=>{g[GI[k]]=Math.max(g[GI[k]],toNorm(GI[k],v));};up('size',2e-5);up('aerobic',1);up('o2tol',0.6);up('aggress',0.7);up('motility',0.4);up('multicell',0.1);g[GI.photo]=0;g[GI.chemo]*=0.2;g[GI.hetero]=1;g[GI.repro]=(toReal(GI.repro,g[GI.repro])|16)/255;/* Every branch of the eukaryotes has genes for meiosis, so their common ancestor is thought to have reproduced sexually already (Speijer et al. 2015) */normShare(g);} // The first eukaryotes lived by eating others. They can photosynthesize only after gaining a plastid
E.endosym=endosym;
/* Origin of the plastid (primary endosymbiosis): a eukaryote that swallowed prey kept a cyanobacterium alive inside instead of digesting it. All algae and land plants descend from it (Strassert et al. 2021).
 Its closest cyanobacterial relative lives in fresh water, so it probably happened in fresh water or on the shore (Ponce-Toledo et al. 2017). So only a eukaryote on the shore and a cyanobacterium in a neighboring land cell can pair up, and the cyanobacterial pigment is added to the environmental adaptation of the host that carries the nucleus */
function plastid(g,b){g[GI.pigment]=b[GI.pigment];g[GI.depth]=Math.min(g[GI.depth],b[GI.depth]);g[GI.photo]=1;g[GI.chemo]=0;g[GI.hetero]=0.03;g[GI.oxygenic]=1;g[GI.aggress]*=0.15;g[GI.motility]*=0.4;normShare(g);}
const PLAST=0.05; // 후보 하나가 자리 잡을 확률(백만 년). 이론값이 아니라 조류가 나온 시기에 맞춘 값입니다
const NBEN=25/* Number of animal populations needed to churn nearly the whole sea floor (for a cap of 2200) */,NFIX=0.1/* Share of nitrogen fixers in today's ocean */;
E.GN={ox:90,oxL:140,can:25,red:0.00107}; // 생태계가 성숙했을 때의 규격화 값
const EUK=0.033; // Chance that one rare step toward the eukaryotic cell happens (per million years, with oxygen present)
/* 한 단계의 계산 순서: ① 환경 적합도와 빛·먹이 수요 ② 나눠 먹고 쓰기 ③ 사냥 ④ 죽음·번식·이동 ⑤ 자리 다툼 ⑥ 대기·기후·사건.
 반복이 많은 부분을 작은 함수로 나누고 숫자를 배열에 담아, 브라우저가 빠른 기계어로 바꾸기 쉽게 했습니다. q[]의 자리 번호는 pack()을 보세요 */
/* One dot is a group spread over a wide region, so sunlight is shared within a block of four neighboring cells (sea and land separately). pl: block of a cell, cpP: light reaching the block, lfP: leaves covering the block */
let pl=null,dO=null,sumO=null,ogP=null,cpP=null,lfP=null,cpS=null,sumB=null,dB=null;const BEN=0.35;/* Share of the shallow sea that has hard ground for seaweed and enough light */
let head=null,nxt=null,sumP=null,sumD=null,sumC=null,sumH=null,cpE=null,ccE=null,lfill=null,cntC=null,dP=null,dW=null,dC=null,dH=null,bud=null,tkn=null,itk=null,hC=null,hS=null,hK=null,hF=null,hB=null,hX=null,lqA=null;const tmp=[],AC=new Float64Array(24),FW=new Float64Array(8);
function stepBuf(N,n){
 if(!head||head.length!==N){head=new Int32Array(N);const M=N*2;pl=new Uint16Array(N);cpP=new Float32Array(M);sumO=new Float32Array(M);ogP=new Float32Array(M);lfP=new Float32Array(M);sumP=new Float32Array(M);sumD=new Float32Array(M);cpS=new Float32Array(M);sumB=new Float32Array(M);dB=new Float32Array(M);sumC=new Float32Array(N);sumH=new Float32Array(N);cpE=new Float32Array(N);ccE=new Float32Array(N);lfill=new Float32Array(N);cntC=new Uint16Array(N*4);}
 if(!nxt||nxt.length<n){const m=Math.max(n*2,1024);nxt=new Int32Array(m);dP=new Float64Array(m);dO=new Float64Array(m);dW=new Float64Array(m);dC=new Float64Array(m);dH=new Float64Array(m);bud=new Float64Array(m);tkn=new Float64Array(m);itk=new Float64Array(m);hC=new Uint16Array(m);hS=new Int32Array(m);hK=new Uint8Array(m);hF=new Uint8Array(m);hB=new Float64Array(m);hX=new Float64Array(m*4);}
 head.fill(-1);sumP.fill(0);sumO.fill(0);ogP.fill(0);sumD.fill(0);cpS.fill(0);sumB.fill(0);dB.fill(0);sumC.fill(0);sumH.fill(0);AC.fill(0);FW.fill(0);}
let nqA=null;
// ① 적합도와 수요: 빛(dP), 빛 경쟁의 무게(dW), 화학에너지(dC), 죽은 유기물(dH)
function passNeed(s,A,n,o2a){const C=s.cell,oc=C.ocean,light=C.light,ice=C.ice,chem=C.chem,aq=s.pig.aq,land=s.pig.land,nf=C.nutr,el=C.elev,nP=2.1*Math.min(1.5,Math.pow(Math.min(s.sea.p,s.sea.n),1.8));
 if(!nqA||nqA.length!==nf.length)nqA=new Float32Array(nf.length);{const e=1.8,m=nP*0.6;for(let c=0;c<nf.length;c++)nqA[c]=oc[c]===1?m*Math.pow(nf[c],e):0;if(!lqA||lqA.length!==nf.length)lqA=new Float64Array(nf.length);for(let c=0;c<nf.length;c++)lqA[c]=Math.log(Math.max(0.05,nqA[c]));}/* Dissolved nitrate and phosphate vary far more than production does. The subtropical open ocean holds a few hundredths of what coasts hold */
 for(let i=0;i<n;i++){const a=A[i],c=a.c,Q=a.ph.q,B=a.B,ocean=oc[c],ch=chem[c];
  a.via=stressAt(a.ph,s,c,null);
  const lp=ocean?light[c]*(aq[Q[44]*ZL+Q[45]]*Q[46])*(ice[c]?iceL(C.T[c]):1)+(ch>0.2?ch*0.5*clamp((Q[47]-700)/250,0,1)*Q[1]:0):light[c]*land[Q[44]]*Q[46],gm=Q[32];
  const p=B*(ocean?Q[72]:Q[64])*lp*gm*1.1*(ocean?sizG(nqA[c],lqA[c],Q[20],Q[68])*(Q[68]&&el[c]<=SHELF?0.06:1):1),w=p*(ocean?(Q[68]?(el[c]>SHELF?3*Q[59]*clamp(nqA[c],0.1,1):0.02/* The open ocean has no floor to attach to. Only floating Sargassum lives there */):sizW(lqA[c],Q[20])):Q[60]); // Large seaweeds grow attached to the floor and form forests only in shallow seas. There they spread their blades up to the surface and catch the light first. // Competition for light on land: whoever is even slightly taller gets the light first, and the light below falls exponentially through the leaf layers (Beer–Lambert: Monsi & Saeki 1953)
  const q=B*Q[65]*(ocean?Q[52]:0.5)*gm*1.1*(ch>0?1:0),h=B*Q[66]*gm*0.8*Q[39]*(Q[6]===1?(o2a>0.3?Q[40]:1)*(ocean?Q[70]:Q[71]):1.2); // Speed of finding and eating food: senses and brain, mitochondrial power for eukaryotes, digestive enzymes released outside the cell for bacteria
  dP[i]=p;dW[i]=w;dC[i]=q;dH[i]=h;{const k=pl[c];if(ocean&&Q[68]===1&&el[c]>SHELF){sumB[k]+=w;dB[k]+=p;}else{sumP[k]+=w;sumD[k]+=p;if(!ocean){const o=p*Q[74];dO[i]=o;sumO[k]+=o;}}}sumC[c]+=q;sumH[c]+=h;}
 /* Seaweeds must attach to the floor, so they use only part of the light over shallow seas. The rest goes to floating algae. Today seaweeds and seagrasses make about 5% of the ocean's organic matter (Duarte & Cebrián 1996) */
 for(let k=0;k<dB.length;k++)if(dB[k]>0){const u=Math.min(dB[k],BEN*cpS[k]);cpS[k]=u;cpP[k]-=u;}}
/* Energy budget. Energy is never created, so no one can gain more than it eats.
 Food: 80% of what is swallowed is digested. Oxygen respiration uses nearly all of that energy, but fermentation uses only about a quarter and throws the rest away as waste such as methane or lactic acid (observed bacterial growth efficiency: 40–60% with oxygen, 5–15% by fermentation).
 Light: sugar gathered by day is burned at night, so relying on fermentation is a loss. Chemosynthesis: burning hydrogen sulfide or methane with oxygen gives several times more energy than without it. Order: anaerobic, facultative, aerobic */
const KG=0.4,sizG=(q,lq,ls,b)=>b?clamp(q,0.3,1.3):clamp(Math.exp(KG*lq*clamp(ls+6,-0.5,1.3)),0.3,1.5)*(ls>-4.3?Math.exp(-0.8*(ls+4.3)):1); // Growth rate follows the same rule. With plenty of nutrients, cells of 5–20 µm grow fastest (Marañón et al. 2013)
const KS=2,sizW=(lq,ls)=>clamp(Math.exp(KS*lq*clamp(ls+6,-0.5,2)-(ls>-4.3?1.8*(ls+4.3):0)),0.03,3); // How well floating cells compete for light and nutrients. Large cells have little surface for their volume, so they starve in dilute water, but in rich water they store nutrients and grow fast. So the open ocean belongs to small cyanobacteria, and coasts and upwelling zones to large algae (Chisholm 1992; Irwin et al. 2006). Above 0.1 mm they sink quickly
const LUX=2.2,LITTER=0.25; // Organic matter made per unit of light or chemical energy (a unit conversion set so that the number of populations comes close to the cap when the ecosystem is as large as today's Earth)
const YF=new Float64Array(3),YL=new Float64Array(3),YC=new Float64Array(3);
function yields(o){YF[0]=0.25;YF[1]=Math.max(0.25,0.75*o);YF[2]=0.05+0.95*o;YL[0]=0.75;YL[1]=Math.max(0.75,0.95*o);YL[2]=0.4+0.6*o;YC[0]=1;YC[1]=Math.max(1,1.65*o);YC[2]=0.2+2.2*o;}
// ② 나눠 먹고 쓰기. AC: 0 gP 광합성, 1 산소 발생형, 2 그중 뭍의 몫, 3 메탄 생성, 4 호기성, 5 전체, 6 분해, 7 분해자 몫
/* The cost of building new body mass: from bacteria to mammals, of the energy left after upkeep about 75% becomes new body and 25% is burnt to build it (Wieser 1994) */
const GRW=0.25;
function passFeed(s,A,n,o2a,nN2,selM){let f1L=0;const Sp=s.species,C=s.cell,oc=C.ocean,D=C.D,co2S=co2Sea(s),co2L=co2Land(s),anE=0.75/(1+((s.gl&&s.gl.an)||0)/45/CN),phN=ocN(s);yields(o2a); // anE: photosynthesis that uses hydrogen, hydrogen sulfide or dissolved iron instead of water is tied to what volcanoes and vents supply. So before oxygenic photosynthesis the biosphere was 5–10% of today's (Canfield et al. 2006)
 let gBig=0,gFix=0,gBen=0,gAnO=0,gOc=0,gOe=0,gPL=0,gAn=0,gP=0,gPoxL=0,gCan=0,gAer=0,gTot=0,gDet=0,f1=0,f2=0,fwD=0;
 for(let i=0;i<n;i++){const a=A[i],c=a.c,Q=a.ph.q,ocean=oc[c]===1,dp=dP[i],dc=dC[i],dh=dH[i],via=a.via,euk=Q[6]===1,aer=Q[36];
  const k=pl[c],cp=ocean?cpP[k]:cpP[k]*Q[67],ap=dp>0?(ocean&&Q[68]===1&&C.elev[c]>SHELF?(dB[k]>cpS[k]?Math.min(dp,cpS[k]*dW[i]/sumB[k]):dp):sumD[k]>cp?Math.min(dp,ocean?cp*dW[i]/sumP[k]:cpP[k]>0?Q[67]*((cpP[k]-ogP[k])*dW[i]/sumP[k]+ogP[k]*dO[i]/sumO[k]):0):dp):0; // Land: microbes that form soil crusts are thin and use only part of the sunlight, while plants with layer upon layer of leaves use much more (soil crusts make about 7% of today's land production: Elbert et al. 2012)
  const ac=dc>0?dc*Math.min(1,ccE[c]/sumC[c]):0;
  const ah=dh>0?dh*Math.min(1,D[c]*0.6/sumH[c]):0;
  const effP=(Q[35]>0.5?1:anE)*(ocean?co2S:co2L);
  let sym=1;if(Q[37]>0.05){let j=head[c],z=0;const wp=Q[29],wh=Q[31],sp=a.sp;while(j>=0&&z<6){if(hS[j]!==sp){const q=A[j].ph.q;if(Math.abs(q[29]-wp)+Math.abs(q[31]-wh)>0.8){sym=1+0.3*Q[37];break;}}j=nxt[j];z++;}}
  let selF=1;if(a.sel>=0&&selM[a.sel]){const se=selM[a.sel];selF=clamp(1+se.str*se.dir*(a.g[se.gi]-se.mean)*8,0.35,1.8);}
  const nfx=Q[38]>0.005?1+0.3*Q[38]*nN2*(1-0.7*o2a*Q[50])*(ocean?phN:1):1; // Nitrogen fixation: oxygen ruins the enzyme, and it is of little use when phosphorus is short. The gain is larger the more nitrate lags behind phosphorus in the sea
  const g1=(ap*effP*YL[aer]+ac*0.75*YC[aer])*LUX*nfx*via*sym*selF,lit=LITTER*g1,x1=g1-lit,x2=ah*via*Math.min(0.95,0.8*YF[aer]*sym*selF),gain=x1+x2;if(ah>0&&Q[63]>0.05&&Q[31]>0.05){const z=Sp[a.sp];z.dt=(z.dt||0)+ah*via;}/* share taken from dead organic matter (for trophic levels) */
  f1+=x1;f2+=x2;fwD+=x2;if(!ocean)f1L+=x1;
  const cost=Q[41]*a.B*(1-0.45*Q[42]*(via<0.5?1:0));
  const leak=0.02*a.B;{const z=gain-cost-leak;bud[i]=z>0&&x2>0?z-GRW*Math.min(z,x2):z;}tkn[i]=0;itk[i]=gain;let B=a.B+bud[i],over=0;if(B>Q[43]){over=B-Q[43];B=Q[43];}a.B=B;
  D[c]+=leak+over+lit-ah*via*0.8;if(D[c]<0)D[c]=0; // The undigested 20% and nutrients the body cannot hold (leaf litter, mucus) become dead organic matter. Producers lose about a quarter of what they make right away (root exudates, plankton burst by viruses)
  const g0=ap*effP*via;gDet+=ah*via;gP+=g0;if(Q[35]<0.5)gAn+=g0;if(!ocean){lfP[k]+=ap*via;gPoxL+=g0*Q[35]*Q[53];gPL+=g0*Q[35];}else{const o=g0*Q[35];gOc+=o;gAnO+=g0-o;if(euk)gOe+=o;gBig+=o*(Q[68]?1:clamp((Q[20]+5.5)/0.4,0,1))/* Share of cells larger than 5 µm. Large cells clump together and sink fast (Dunne et al. 2005). How much gets buried is set by the ocean chemistry in phys.js */;gFix+=g0*Q[38];if(euk&&Q[7]>0.42&&Q[29]<0.5&&Q[58]>0.1&&Q[20]>-3.3)gBen++;}/* gBen: animals that dig into the sea floor */gCan+=(ac+0.1*ah*(aer===0?1:0))*via*(aer===0?1:0.3);gAer+=gain*Q[18]*o2a;gTot+=gain;
 }
 AC[0]=gP;AC[12]=gOc;AC[13]=gOe;AC[14]=gPL;AC[15]=gAn;AC[18]=gBig;AC[19]=gFix;AC[20]=gBen;AC[21]=gAnO;AC[2]=gPoxL;AC[3]=gCan;AC[4]=gAer;AC[5]=gTot;AC[6]=gDet;AC[7]=fwD;AC[16]=f1L;FW[1]=f1;FW[2]=f2;}
/* The narrow cells near the poles also pool their dead organic matter, like light, and share it among those that eat it */
function poolD(s){const W=s.W,H=s.H,D=s.cell.D,oc=s.cell.ocean;if(CN<0.7){const z=CN<0.35?4:2;for(let q=0;q<D.length;q+=z)for(let o=0;o<2;o++){let e=0,u=0;for(let k=q;k<q+z;k++)if(oc[k]===o){e+=ccE[k];u+=sumC[k];}for(let k=q;k<q+z;k++)if(oc[k]===o){ccE[k]=e;sumC[k]=u;}}}for(let y=0;y<H;y++){const co=Math.cos(((y|1)/H-0.5)*Math.PI),z=Math.max(co<0.3?8:co<0.6?4:0,CN<0.35?4:CN<0.7?2:0);if(z)for(let x=0;x<W;x+=z)for(let o=0;o<2;o++){let d=0,h=0;for(let k=0;k<z;k++){const c=y*W+x+k;if(oc[c]===o){d+=D[c];h+=sumH[c];}}if(h>0)for(let k=0;k<z;k++){const c=y*W+x+k;if(oc[c]===o)D[c]=d*sumH[c]/h;}}}}
/* Benefit of nitrogen fixation in the sea: the phosphorus-set limit × how short nitrate is */
const ocN=s=>{const q=s.sea;return Math.min(1.2,q.p)*(1+1.5*clamp(1-q.n/Math.max(1e-3,q.p),0,1));};
/* Resolution correction. One dot is a 'population' and the number of dots is chosen for computing, so results must not depend on it. CN = cap/2200. Food supply is made proportional to CN, while thresholds counted in dots, encounter chances and chances of rare events are divided by CN, because doubling the dots halves the organisms each dot stands for */
let CN=1;const thin=(m,r)=>CN>1?m>0&&r()<1-Math.pow(1-1/CN,m):m>0;/* With m dots in a cell, the chance that at least one is left after thinning them to 1 in CN */
/* ③ Hunting. AC: 8 encounters, 9 share missed because the prey was rare
 One step is a long time, so a hunter meets several groups until it is full (usually eight, more for large bodies). Moving animals also search neighboring cells.
 Prey size: predators are best at catching prey about a tenth of their own length (predator:prey mass ratio ≈ 1000: Brose et al. 2006). They cannot beat much larger prey, and tiny prey is not worth the effort.
 So food levels stack up by size, from plankton to sharks */
let cs=null,cl=null,dmix=null;const DEC=0.06,PRF=8,PRM=0.9;
/* Table of who ate how much of whom (one slot per pair). eA, eB: eater and eaten species, eN: number of times, eT: amount eaten so far, eL: trophic level of the eaten species */
let eC=4096,eA=new Int32Array(eC),eB=new Int32Array(eC),eI=new Int32Array(eC),eN=new Int32Array(eC),eT=new Float64Array(eC),eL=new Float64Array(eC),eU=0;eA.fill(-1);
function pairAt(x,y,Sp,fwM){let h=(Math.imul(x,73856093)^Math.imul(y,19349663))&eC-1;while(eA[h]>=0){if(eA[h]===x&&eB[h]===y)return h;h=h+1&eC-1;}
 if(eU*2>=eC){const a=eA,b=eB,i=eI,n=eN,t=eT,l=eL,u=eU;eC*=2;eA=new Int32Array(eC).fill(-1);eB=new Int32Array(eC);eI=new Int32Array(eC);eN=new Int32Array(eC);eT=new Float64Array(eC);eL=new Float64Array(eC);for(let j=0;j<u;j++){const o=i[j];h=(Math.imul(a[o],73856093)^Math.imul(b[o],19349663))&eC-1;while(eA[h]>=0)h=h+1&eC-1;eA[h]=a[o];eB[h]=b[o];eN[h]=n[o];eT[h]=t[o];eL[h]=l[o];eI[j]=h;}return pairAt(x,y,Sp,fwM);}
 const q=fwM[y],f=Sp[x].fl;eA[h]=x;eB[h]=y;eN[h]=0;eT[h]=f&&f[y]||0;eL[h]=q?q.TL:-1;eI[eU++]=h;return h;}
function passHunt(s,A,N,o2a,fwM){for(let i=0;i<eU;i++)eA[eI[i]]=-1;eU=0;const r=s.rng,CT=s.cell.T,D=s.cell.D,oc=s.cell.ocean,Sp=s.species,W=s.W,H=s.H,n=A.length;let refN=0,refS=0,gT=AC[5];
 if(!cs||cs.length!==N+1)cs=new Int32Array(N+1);if(!cl||cl.length<n)cl=new Int32Array(Math.max(2*n,1024));
 cs.fill(0);for(let i=0;i<n;i++)cs[hC[i]+1]++;for(let c=0;c<N;c++)cs[c+1]+=cs[c];for(let i=n-1;i>=0;i--)cl[--cs[hC[i]+1]]=i;for(let c=0;c<N;c++)cs[c]=cs[c+1];cs[N]=n;
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,k=i*4;hB[i]=a.B;hX[k]=p.ls;hX[k+1]=p.def;hX[k+2]=p.thermo;hX[k+3]=Sp[hS[i]].n;hF[i]=(p.wP>0.5?1:0)|(p.multi>0.42&&p.V.motility<0.2?2:0);} // Values read when choosing prey: body length, defense, warm blood, species count, is it a plant (1), is it fixed in place (2)
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,Q=p.q;if(Q[48]<0.08||a.B<0.1)continue;
  let need=Math.min(a.B*8*(1-0.3*Math.min(1,Q[8]))*(Q[73]+0.02),Q[43]-a.B)*Math.min(1,a.via*1.2);/* The most an animal can eat is a multiple of its upkeep: about 8 times for invertebrates and about 4 times for warm-blooded animals (Yodzis & Innes 1992; Brose et al. 2006) */if(need<0.05)continue;
  const x0=a.c%W,y0=(a.c-x0)/W,packs=p.V.social>0.4?0.6*p.V.social:0,chew0=p.multi>0.4&&p.ls>-3.2,yf=YF[p.aerT],roam=Q[58]>0.3||oc[a.c]===1,cw=p.thermo>0.1?p.thermo*clamp((303-CT[a.c])/25,0,1.2):0,fg=p.forage*(1+0.5*cw),atk=p.atk*(1+packs)*(1+0.4*cw),cv=chew0?0.9*clamp((p.V.aggress-0.6)/0.3,0,1):0;/* Cold-blooded animals slow down in the cold while warm-blooded ones do not, so the colder the water or air, the longer they can chase and the better they escape. That is why seals, dolphins and penguins thrive in cold seas (Bennett & Ruben 1979; Grady et al. 2019) *//* Flesh-tearing teeth and a short gut can hardly live on grass, and grinding teeth and a long gut are poor at hunting */
  const bg=p.multi>0.42&&p.wP<0.5&&Q[58]>0.3?clamp((p.ls+3)/1.5,0,3):0,R=1+Math.floor(bg),xs=xScale(H)[y0],Rx=Math.round(R*xs),nt=PRF*(1+bg)*xs;/* Larger animals sweep large areas quickly. The volume searched grows almost in proportion to body mass, but food needs grow only with mass to the 0.75 power (Pawar et al. 2012), so they can live on scarce food */
  for(let t=0,u=0;t<nt&&need>0.03&&u<3*nt;t++,u++){let c=a.c;if(roam&&u>0){const y=y0+Math.floor(r()*(2*R+1))-R;if(y<0||y>=H)continue;c=y*W+(x0+Math.floor(r()*(2*Rx+1))-Rx+W)%W;if(oc[c]!==oc[a.c])continue;}
   let m=cs[c+1]-cs[c];if(CN>1){if(!thin(m,r))continue;}else for(let e=1/CN-1;m<1&&e>0;e--)if(e>=1||r()<e){const x=c%W,z=c-x+(x+(r()<0.5?-1:1)*(1+Math.floor(r()*2))+W)%W;if(oc[z]===oc[a.c]){c=z;m=cs[c+1]-cs[c];}}if(m<1)continue;const bi=cl[cs[c]+Math.floor(r()*m)];if(bi===i||hB[bi]<0.1)continue;
   const same=hS[bi]===a.sp;if(same&&r()>0.05)continue;
   const bx=bi*4,bt=hX[bx+2],plant=(hF[bi]&1)===1,chew=chew0&&hF[bi]>0,sr=hX[bx]-p.ls; // Grazing: multicellular animals with mouthparts such as teeth or a radula can bite pieces off plants much larger than themselves. Single-celled predators eat only what they can swallow
   if(sr>0.5+packs*1.5&&!chew){t-=0.8;continue;}if(chew&&plant&&cv>0&&r()<cv)continue;if(chew&&plant&&oc[c]!==1&&p.ls>-1.5&&sr>0.7&&r()<0.5)continue;if(chew&&!plant&&oc[c]!==1&&r()>0.25)continue; // The leaves of a tree more than five times as tall as the animal are mostly out of reach for large mouths, so small animals that climb or fly up eat them. Fungi mostly spread as threads through soil and wood, so little of them gets grazed
   const dz=sr+1-packs*0.8,def=hX[bx+1]+(bt>0.1?0.2*bt*clamp((303-CT[c])/25,0,1.2):0)+(chew&&sr>-1?0:dz>0?0.45*dz*dz:Math.min(0.7*dz*dz*(1-0.5*clamp((p.ls+2)/2,0,1)),oc[c]===1&&p.multi>0.42&&sr>-3.3?1.2:99));/* In water, gill rakers or baleen can filter prey as small as about 1/2000 of body length. A 3 cm krill filters 20 µm diatoms, and a 20 m baleen whale filters krill. A 2 m filter-feeding arthropod already lived 480 million years ago (Van Roy et al. 2015) */
   const pr=PRM/(1+Math.exp(-(atk+0.5-def)*5));if(pr<0.04){t-=0.8;continue;}/* A hunter spends almost no time on things it cannot eat. It passes by prey that is too strong or too small and keeps looking for suitable prey (optimal foraging: Charnov 1976) */const nb=hX[bx+3]/CN,fR=same?1:nb*nb/(nb*nb+1); // 균형 ① 드문 먹이는 찾기 어렵습니다(홀링 3형 반응)
   refN++;refS+=1-fR;
   if(r()<pr*fR*fg*(Q[6]===1?1:0.3)/* Bacteria cannot swallow prey because of their cell wall. Engulfing hunters are eukaryotes, and hunting bacteria are rare */){const b=A[bi],bp=b.ph,st=plant?Math.min(1,1.2*bp.tall)*(oc[c]?0.3:1):0,as=0.8-(plant?0.1+0.35*st:0),eff=as*yf,wd=plant&&oc[c]!==1?clamp((bp.ls+1.3)/1.8,0,1)*bp.vasc:0,av=(plant?(oc[c]!==1?0.6-0.45*wd:bp.multi>0.42?0.7:0.85):0.85)*(Math.max(0,bud[bi])+0.05*b.B)-tkn[bi]/* One step is millions of generations, so what is eaten cannot exceed what grew in that time. Of grass a little over half can be grazed, and of trees only leaves and fruit, about 15% */,take=Math.min(b.B*(0.6-0.25*st-0.12*wd),need/eff,av);/* Trees are mostly trunk, so only leaves are eaten. Herbivores take 1–7% of forest production but 25–50% of grassland production (Cyr & Pace 1993; Cebrian 1999) */if(!(take>0.002))continue;
    b.B=hB[bi]-=take;tkn[bi]+=take;const e0=take*eff,u=bud[i],e1=u+e0<=0?e0:u<0?-u+(u+e0)*(1-GRW):e0*(1-GRW);bud[i]+=e1;itk[i]+=e0;need-=e0;a.B=hB[i]+=e1-take*bp.V.toxin*0.5;{const h=pairAt(a.sp,b.sp,Sp,fwM);eN[h]++;eT[h]+=take;const l=clamp(eL[h]>=0?eL[h]:1+bp.wH,1,4),k=Math.floor(l),w=l-k;FW[k+1]+=take*eff*(1-w);if(w>0)FW[k+2]+=take*eff*w;if(plant){AC[11]+=take;if(oc[c]!==1)AC[17]+=take;}}D[c]+=take*(1-as);gT+=take*eff; // Digestibility: 80% for meat, 70% for algae, 35–50% for land plants rich in cellulose and lignin. The rest becomes droppings. The share that becomes body (about 10–30%: Straile 1997) comes out here after upkeep is subtracted
   }
  }}
 for(let i=0;i<eU;i++){const h=eI[i],x=eA[h],y=eB[h];if(x===y)continue;const sa=Sp[x],sb=Sp[y];sa.eats[y]=(sa.eats[y]||0)+eN[h];sb.eatenBy[x]=(sb.eatenBy[x]||0)+eN[h];(sa.fl||(sa.fl={}))[y]=eT[h];}
 AC[5]=gT;AC[8]=refN;AC[9]=refS;}
// 짝 찾기: 같은 칸, 돌아다니는 동물은 이웃 칸까지
function findMate(s,A,a,p,V,r){const W=s.W,H=s.H,fm=(p.herm?1:0.6)/Math.max(1,CN);let j=head[a.c];while(j>=0){const b=A[j];if(b!==a&&b.sp===a.sp&&(p.herm&&CN<=1||r()<fm))return b;j=nxt[j];}
 if(V.motility>0.3||a.civ){const x0=a.c%W,y0=Math.floor(a.c/W);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y0+dy;if(yy<0||yy>=H||(!dx&&!dy))continue;let q=head[yy*W+(x0+dx+W)%W];while(q>=0){const b=A[q];if(b.sp===a.sp&&(p.herm&&CN<=1||r()<fm))return b;q=nxt[q];}}}
 return null;}
const toLs=g=>(GA[GI.size]+g[GI.size]*GB[GI.size])/Math.LN10;
function clone(g,s,sig,r,evo){const o=newG();o.set(g);mutate(o,sig,r,evo);return o;}
// 새끼의 유전체(짝이 없어 못 낳으면 null)
function breed(s,A,a,p,r){const V=p.V,evo=s.cfg.evo*(1+2*s.fx.evo)*MT/CN,k2=(1+2*s.fx.evo)*Math.sqrt((s.zm&&p.multi<0.42?Math.max(MT,0.1)/* Microbes that divide within a day pass through hundreds of thousands of generations in a thousand years, so they have already covered much of the range their traits wander over a million years (Uyeda et al. 2011) */:MT)/CN);
 if(p.sexUse>0&&r()<p.sexUse){
  if(!(p.ext&&!p.int&&!(s.cell.ocean[a.c]||s.cell.coast[a.c]||p.wP<0.5&&V.motility<0.2/* fungi fuse where their threads touch */||!s.evap&&r()<0.5*(1-s.cell.arid[a.c])/* frogs, mosses and ferns can mate only while rainwater stands on the ground */))){const mate=findMate(s,A,a,p,V,r);
   if(mate){const g=newG(),x=a.g,y=mate.g;for(let k=0;k<NG;k++)g[k]=r()<0.5?x[k]:y[k];mutate(g,p.sigma*0.8*k2,r,evo);return g;}
   return clone(a.g,s,p.sigma*0.8*k2,r,evo);} // One dot is a group with both sexes. If no other group is near, they mate within the group
  return p.asex&&!(p.wP>0.5&&p.multi>0.42&&V.habitat>HIN)?clone(a.g,s,p.sigma*k2,r,evo):null;}
 return clone(a.g,s,p.sigma*k2,r,evo);}
// Partner for plastid endosymbiosis
function findCyano(s,A,a){const C=s.cell,W=s.W,N=W*s.H,x0=a.c%W,y0=a.c-x0;let m=0,hit=null;
 for(const cc of [a.c,y0+(x0+1)%W,y0+(x0+W-1)%W,a.c-W,a.c+W]){if(cc<0||cc>=N||C.ocean[cc]&&!s.plast)continue;for(let j=head[cc],k=0;j>=0&&k<12*CN;j=nxt[j],k++){const b=A[j].ph;if(b.V.oxygenic_i&&b.wP>0.5&&(s.plast&&b.euk&&b.multi<0.4||!b.euk&&!C.ocean[cc])){if(CN<=1)return A[j];m++;if(!hit)hit=A[j];}}}
 return m&&thin(m,s.rng)?hit:null;} // After the first plastid, predators that swallow a eukaryotic alga can also gain one. Diatoms, kelp and dinoflagellates came from such secondary endosymbiosis (Keeling 2013)
// 낳기: 유전체를 만들고, 드문 공생(미토콘드리아·엽록체)과 수평 전달을 거쳐, 살아남으면 퍼집니다
const NST=20,NSD=23,NSP=20,NSL=25,NSW=28,NOX=15,CXS=0.0167,CXW=10;E.INNOV={oxy:NOX,body:NST,plant:NSP,seed:NSD,land:NSL,warm:NSW,weed:CXW,euk:8}; // How many rare innovations must build up (NST) and the chance of one step (per million years). Set to match how long it took on Earth
/* The pace of innovation differs from planet to planet. New mutations and new species arise in proportion to the energy life uses (Allen et al. 2006), so innovations build up faster where more energy flows to eukaryotes. When too many good mutations appear at once they compete for the same place, and the rate at which genes are shuffled becomes the limit (Weissman & Barton 2012). So animals appear early in rich seas, and late or never in poor ones (Mills et al. 2025) */
const pace=(s,k)=>{const e=s.en;if(!e)return 1;const x=(k===2?(s.gl&&s.gl.an||0)/75:e[k]/(k?60:80))/CN;return 3*x/(x+2);};/* k: 0 eukaryotes that eat, 1 eukaryotes that use light, 2 photosynthetic bacteria that make no oxygen */
/* Simple clumps of cells arise easily, but bodies that give each cell its own job and build tissues and organs arose in only six lineages on Earth (animals, land plants, red algae, brown algae and two groups of fungi), about a billion years after the first eukaryotes (Knoll 2011).
 It is assumed that NST innovations must build up in turn, such as cells sticking together, signaling, and switching genes on and off at the right time. Eaters (0) and photosynthesizers (1) are counted separately */
/* Animals need more innovations after the body plan (NST). Leaving the water's edge takes air-breathing organs, skin that does not dry out and legs that carry weight (NSL); warm blood takes hair or feathers, a four-chambered heart and heat-saving passages in the nose (NSW).
 On Earth animals took about 100–300 million years to come ashore and about 300–500 million years to become warm-blooded */
const plR=(s,p)=>p.wP>0.5&&p.multi>0.42&&!!s.cx&&s.cx[1]>=NSP; // does this plant have the body plan of a land plant?
const landN=V=>NSL+(V.skeleton_i===3?1:0); // Arthropods already had a hard outer shell and legs, so they came ashore first; vertebrates needed about 60 million more years for fins to turn into legs
const hadA=p=>p.V.thermo_i>0?NSW:p.V.habitat>HIN&&p.V.motility>0.2?landN(p.V):NST,NEED=[NSW,NSD];
function complexity(s,g,p,r,tk,oc){const k=p.wP>0.5?1:0,x=s.cx||(s.cx=[0,0,-1,-1]);if(k&&x[1]>=NSP&&(oc||p.multi<=0.42))return;const wt=winT(s,tk);if(x[k]<NEED[k]&&x[2+k]!==wt){x[2+k]=wt;if(r()<CXS*Math.max(1,tk)*s.cfg.evo*pace(s,k)){x[k]++;
  if(k&&x[1]===CXW)logEv(s,'good','Multicellular seaweed — cells that hold on and cells that gather light divide the work. In water this alone is enough to build a large body','cx2');
  if(x[k]===(k?NSP:NST))(s.cxT||(s.cxT=[null,null]))[k]=s.years/1e6;if(k&&x[1]===NSD)logEv(s,'good','Ready for seeds — the genes are in place for pollen that travels on the wind and for seeds that wait in a coat until the time is right. Plants can now leave offspring even on ground where rainwater never stands','cx5');if(!k&&x[0]===NSL)logEv(s,'good','Ready for life on land — with air-breathing organs, skin that does not dry out and legs that carry weight, animals can now leave the water\'s edge','cx3');if(!k&&x[0]===NSW)logEv(s,'good','Ready for warm blood — with hair or feathers, a four-chambered heart and heat-saving passages in the nose, animals that heat their own bodies can now appear','cx4');if(x[k]===(k?NSP:NST))logEv(s,'good',k?'Blueprint of land plants — genes for a waterproof cuticle, spores that do not dry out and vessels that carry water are in place, so green plants can now climb onto land':'Body blueprint — developmental genes that give each cell its own job are in place, so animals with muscles and guts can now appear','cx'+k);}}
 if(x[k]<(k?oc?CXW:NSP:NST))g[GI.multicell]=Math.min(g[GI.multicell],0.4);/* A seaweed that loses photosynthesis does not turn into an animal with muscles and a gut. An animal body appears only when innovations build up separately on the animal side */}
/* animals and plants edited by people or brought in from outside already have a complete body blueprint */
function grantCx(s,p){if(!p.euk||p.multi<=0.42)return;const k=p.wP>0.5?1:0,x=s.cx||(s.cx=[0,0,-1,-1]),d=k?(p.V.habitat>HIN?p.int?NSD:NSP:CXW):hadA(p);if(d>x[k])x[k]=d;}
E.grantCx=grantCx;
const winT=(s,tk)=>tk<1?Math.floor(s.years/1e6):s.t; // Rare innovations are tried only once per million years
/* A cell is narrower from west to east at higher latitudes, so covering the same distance near the poles means crossing more cells */
let xsc=null;const xScale=H=>{if(!xsc||xsc.length!==H){xsc=new Float64Array(H);for(let y=0;y<H;y++)xsc[y]=1/Math.max(0.2,Math.cos(((y+0.5)/H-0.5)*Math.PI));}return xsc;};
/* Brain size: a larger brain finds more food but also needs more energy to run. Over the tens of thousands of generations a population passes through in a million years, the brain moves toward the size at which the extra food just pays for the extra energy. In our own ancestors the brain tripled in about 3 million years.
 So warm-blooded animals, whose warm bodies use a lot of energy, can feed a large brain, and animals that live in groups and learn from one another have larger ones (the social brain: Pérez-Barbería et al. 2007). Most vertebrates spend 2–8% of their energy on the brain (Mink et al. 1981), humans 20% */
const BRC=n=>0.0885*Math.pow(n,3.2);
function brainStar(p){const V=p.V,a=0.25+0.7*V.social,b=1+0.2*V.sensing-0.25*V.social;let lo=0.01,hi=1;for(let i=0;i<12;i++){const n=(lo+hi)/2,e=BRC(n)*p.brT;if(a/(b+a*n)>3.2*e/(n*(p.brC0+e)))lo=n;else hi=n;}return lo;}
E.brainStar=p=>p.brC0>0?Math.min(brainStar(p),p.multi,clamp(0.25+0.235*(p.ls+3),0,1)):0;
/* Selection within a dot. One dot stands for many small populations, and over a million years the better-adapted ones push out the rest. In groups with many dots, competition between dots does this job, but a new group with only a few dots cannot, so it would adapt far more slowly than in reality.
 So a group with fewer than SUB dots makes up to four candidate offspring populations and keeps the one that lives best on that spot */
const SUB=200;let scr=null;
function breedS(s,A,a,p,r){let g=breed(s,A,a,p,r);const n=kL[kind(p.q,s.cell.ocean[a.c]===1)];if(!g||n>=SUB||MT<0.05||a.sel>=0||a.civ)return g;if(!scr)scr=blankP();const fit=h=>{const q=pheno(h,s,scr);return stressAt(q,s,a.c,null)*(0.3+energyAt(q,s,a.c));};let f=fit(g);
 for(let K=Math.round(3*(1-n/SUB));K>0;K--){const h=breed(s,A,a,p,r);if(!h)continue;const e=fit(h);if(e>f){GP.push(g);g=h;f=e;}else GP.push(h);}return g;}
/* mv: instead of producing offspring, the population itself changes in place */
function birth(s,A,a,p,r,tk,pEuk,born,mv){const g=breedS(s,A,a,p,r);if(!g){if(!mv)a.B*=1-1*p.offFrac;return false;}/* nutrients spent on spores and sperm are lost even if fertilization fails */const V=p.V,W=s.W,H=s.H;let pc=-1;
 /* Photosynthesis that splits water needs two different photosystems and a manganese catalyst. It appears after NST rare innovations build up in turn in anoxygenic photosynthetic bacteria (about a billion years on Earth), and after that it spreads only by descent and gene transfer (Fischer et al. 2016) */
 if(!V.oxygenic_i){if(p.wP>0.4&&(!s.ms.oxy||noOxy)){if(s._oxt!==winT(s,tk)&&(s.oxp||0)<NOX){s._oxt=winT(s,tk);if(r()<CXS*Math.max(1,tk)*s.cfg.evo*pace(s,2))s.oxp=(s.oxp||0)+1;}if(s.oxp>=NOX&&r()<0.1*MT/CN)g[GI.oxygenic]=1;else if(!(s.oxp>=NOX))g[GI.oxygenic]=0;}else if(!(s.oxp>=NOX))g[GI.oxygenic]=0;}
 if(p.hgtP>0.02&&r()<0.06*MT*p.hgtP){let j=head[a.c];while(j>=0){const b=A[j];if(b.sp!==a.sp){const k=Math.floor(r()*NG);if(!GENES[k].share&&k!==GI.cell&&(k!==GI.oxygenic||b.ph.V.oxygenic_i))g[k]=b.g[k];break;}j=nxt[j];}} // 수평 유전자 전달: 같은 곳 다른 종의 유전자 하나를 받습니다
 if(p.multi<0.5&&r()<0.004*MT/CN*s.cfg.evo){const k=p.euk?2:Math.floor(r()*3);for(let i=0;i<3;i++)g[SHARE[i]]=i===k?1:0;} // Metabolic switch: abilities such as photosynthesis are lost all at once as a gene cluster, or passed between bacteria as a whole cluster (Zeng et al. 2014)
 if(p.euk&&p.multi<0.42&&r()<(p.wP>0.5&&V.oxygenic_i&&!s.cell.ocean[a.c]&&s.cx&&s.cx[1]>=NSP?0.1:0.006)*MT/CN*s.cfg.evo){g[GI.multicell]=Math.max(g[GI.multicell],0.45+0.2*r());g[GI.size]=clamp(g[GI.size]+0.07+0.07*r(),0,1);const m=toReal(GI.repro,g[GI.repro])|2;g[GI.repro]=m/255;} // Start of multicellularity: a single mutation that keeps divided cells attached makes a clump. Yeast did it in 60 days in the lab (Ratcliff et al. 2012), and in nature it arose independently more than 25 times. Natural selection decides whether it spreads
 if(p.euk){g[GI.cell]=1;if(p.wP<0.03&&g[GI.photo]>0){g[GI.photo]=0;normShare(g);}/* Once a plastid is lost, photosynthesis does not come back by itself */}else{g[GI.multicell]=Math.min(g[GI.multicell],0.4);/* Bacteria go no further than thread-like chains *//* Rare steps must build up in turn, such as a cytoskeleton that bends the membrane freely, a partnership that takes another cell in, and gene transfer from the mitochondrion. Oxygen speeds this up */
  if((s.eup||0)<8){if(s._eut!==winT(s,tk)){s._eut=winT(s,tk);if(r()<pEuk)s.eup=(s.eup||0)+1;}g[GI.cell]=0;}
  else if(g[GI.cell]>=0.5||noEuk&&r()<0.05*MT/CN){if(noEuk||r()<0.02*pEuk/CN)endosym(g);else g[GI.cell]=0;}} // 진핵세포는 산소로 숨 쉬는 세균과의 공생(미토콘드리아)에서 단 한 번 생겼습니다: 매우 드물고 되돌아가지 않습니다
 if(p.euk)complexity(s,g,p,r,tk,s.cell.ocean[a.c]===1);const wet=p.wP>0.5&&p.multi>0.42&&!(s.cx&&s.cx[1]>=NSP);/* Seaweeds cannot settle on land until they have the genes needed for dry ground */
 const noL=p.euk&&p.wP<=0.5&&(p.multi>0.42||g[GI.multicell]>0.42)&&s.cx[0]<landN(V);if(noL){if(V.motility>0.2&&p.multi>0.42)g[GI.habitat]=Math.min(g[GI.habitat],Math.max(a.g[GI.habitat],HIN-0.02));else if(g[GI.habitat]>HIN)g[GI.motility]=Math.min(g[GI.motility],0.19);} // Life that stays put, like fungi, can come ashore first
 if(!s.cx||s.cx[0]<NSW||p.wP>0.5||V.motility<0.2){if(g[GI.thermo]>a.g[GI.thermo])g[GI.thermo]=a.g[GI.thermo];}else if(V.thermo_i>0&&p.thermo<0.05)g[GI.thermo]=0;/* In a body too small to hold heat the gene is useless, so it disappears */else if(!s.ms.endo&&V.thermo_i<2&&V.habitat>HIN&&!s.cell.ocean[a.c]&&V.motility>0.3&&p.multi>0.6&&p.ls>-1.4&&r()<0.2*MT/CN)g[GI.thermo]=1; // Once everything is in place, warm blood appears in one lineage of land animals larger than 4 cm
 if(p.euk&&p.multi<0.35&&p.ls<-3.5&&V.photo<0.65&&V.aggress>0.25&&r()<PLAST*MT/(CN*Math.min(1,CN))*(s.plast?4:1)){/* Only single-celled predators that swallow prey whole */const hit=findCyano(s,A,a);
  if(hit){plastid(g,hit.g);if(!s.plast){s.plast=s.years;logEv(s,'ms','Birth of the chloroplast — a eukaryotic cell swallowed a cyanobacterium and kept it alive inside. Algae and land plants descend from this partnership','plastid');}}}
 if(p.euk&&p.multi>0.42){{const m=toReal(GI.repro,g[GI.repro])&p.rm|p.rs;g[GI.repro]=(m&63?m:m|p.rb)/255;if((p.wP>0.5||V.motility<(V.habitat>HIN?0.2:0.1))&&g[GI.neural]>0.05)g[GI.neural]*=1-0.1*Math.min(1,MT);if(p.wP<0.5&&V.habitat>HIN)g[GI.motility]=V.motility<0.2?Math.min(g[GI.motility],0.19):Math.max(g[GI.motility],0.2);}/* Unused genes decay through mutation and disappear. On land, fungi, with cell walls and a body of threads, have never turned into animals, nor walking animals into fungi */
  const sg=p.sigma*Math.sqrt(MT);g[GI.size]=clamp(g[GI.size]+gauss(r)*sg*3,0,1);g[GI.multicell]=clamp(g[GI.multicell]+gauss(r)*sg*2,0,1);
  if(p.wP<0.5&&V.motility>0.2){const top=Math.min(p.multi,clamp(0.25+0.235*(p.ls+3),0,1)),n0=Math.min(a.g[GI.neural],top),se=a.sel>=0?s.sel[a.sel]:null,k=Math.min(1,MT);
   g[GI.neural]=clamp(n0+0.5*k*((se&&se.on&&se.gi===GI.neural?se.dir>0?top:0/* With selective breeding it can grow beyond the energy limit */:Math.min(top,brainStar(p)))-n0)+gauss(r)*0.07*Math.sqrt(k)/* Even at the same body mass, brain size differs a little from species to species */,0,Math.min(1,top+0.05));
   for(const i of [GI.social,GI.parental])g[i]=clamp(g[i]+gauss(r)*sg*3,0,1);} // Behaviour such as living in groups and caring for young changes faster than the shape of the body (Blomberg et al. 2003)
  /* Purifying selection: one dot is a group of countless individuals, so harmful mutations that lose the tissues supporting the body vanish before they spread through the group (Kimura 1962). If the offspring group is less well equipped than its parent, it keeps the parent's value */
  {const df=()=>needMul(toLs(g))-g[GI.multicell],d0=Math.max(0,p.mDef)+0.01;if(df()>d0){g[GI.multicell]=Math.max(g[GI.multicell],a.g[GI.multicell]);if(df()>d0)g[GI.size]=Math.min(g[GI.size],a.g[GI.size]);}}} // Body size and number of tissues are changed little by little by hundreds of regulatory genes, so they change fast once the blueprint is in place. Land plants grew from a few cm to 8 m in 45 million years (Stein et al. 2007), and mammals became a thousand times heavier in 25 million years (Smith et al. 2010; Evans et al. 2012)
 /* Cambrian explosion: soon after the animal blueprint was in place, nearly every kind of skeleton (bone, shell, water-filled sac) and circulatory system appeared (Thomas et al. 2000). After that, development became fixed and they changed only rarely */
 if(p.euk&&p.multi>0.42&&p.wP<0.5&&r()<(0.02+0.3*(s.cxT&&s.cxT[0]!=null?Math.exp(-(s.years/1e6-s.cxT[0])/50):0))*MT*s.cfg.evo){const k=r()<0.5?GI.skeleton:GI.vasc,n=GNO[k];g[k]=Math.floor(r()*n)/(n-1);}
 const off=mv?a.B:a.B*p.offFrac;a.B-=off;
 let inf=p.infant*(p.spore&&!s.cell.ocean[a.c]?0.7:1);
 if(p.multi>0.42&&!s.cell.ocean[a.c]){const C=s.cell,q=a.c;inf=1-(1-inf)*(1-0.3*(s.evap?1:C.arid[q]*(1-0.35*C.hum[q]))*(C.coast[q]?0.5:1)*(p.int?0.15:1)*(p.spore?0.75:1))*(p.wP>0.5&&!p.int?1-0.35:1);} // Eggs and seedlings dry out more easily than adults. Eggs with an amnion and seeds keep the embryo wrapped as if in water, which let animals and plants leave the shore and spread into the dry interior
 if(mv||r()>inf){
  let c=pc>=0?pc:a.c;const dist=mv||pc>=0?0:Math.round(p.disp*3*r()+(r()<0.5?1:0));
  if(dist>0){let x=c%W,y=Math.floor(c/W);x=(x+Math.round((r()*2-1)*dist*xScale(H)[y])+W)%W;y=clamp(y+Math.round((r()*2-1)*dist),0,H-1);c=y*W+x;}
  /* A group that reaches a new habitat: one step is millions of generations, so selection also acts within the survivors. Adapting to estuaries and fresh water happened again and again in many lineages (Jamy et al. 2022) */
  if(wet&&!s.cell.ocean[c])g[GI.multicell]=Math.min(g[GI.multicell],0.4);
  if(s.cell.coast[c]&&!s.cell.ocean[c]&&!s.evap&&!wet&&g[GI.habitat]<s.coastThr&&r()<(mobA(p,V)&&!noL||plR(s,p)?0.4:0.08)*MT/CN)g[GI.habitat]=s.coastThr+0.04*r();
  else if(!s.cell.coast[c]&&!s.cell.ocean[c]&&!s.evap&&!wet&&!(noL&&V.motility>0.2)&&p.V.habitat>=0.2&&g[GI.habitat]<HIN&&r()<(mobA(p,V)||plR(s,p)?0.6:0.02)*MT/CN)g[GI.habitat]=HIN+0.04*r(); // Once ready, many lineages came ashore separately. The ancestors of centipedes, spiders, insects, vertebrates and earthworms each did so on their own, and snails did it more than ten times
  if(p.multi>0.42&&!p.int&&!s.cell.ocean[c]&&!s.cell.coast[c]&&!s.evap&&r()<(p.wP>0.5?s.cx[1]>=NSD?0.01:0:V.motility>0.2?0.1:0)*MT/CN)g[GI.repro]=(toReal(GI.repro,g[GI.repro])|32)/255; // Swimming sperm are useless on dry ground. Spiders, insects, snails and amniotes each evolved internal fertilization on their own, and plants gained pollen and seeds about 100 million years after reaching land
  if(p.wP>0.5&&p.euk&&g[GI.habitat]>HIN&&!(p.int&&V.habitat>HIN&&p.multi>0.42)&&!(s.cx&&s.cx[1]>=NSD)){const m=toReal(GI.repro,g[GI.repro]);if(m&32)g[GI.repro]=((m&~32)||20)/255;} // Before seeds appear, land plants reproduce only by spores and swimming sperm
  let sp=s.species[a.sp];
  if(gdist(g,sp.ref)>s.cfg.spec||newPlan(g,sp.ref))sp=newSpecies(s,sp,g);
  born.push({g,sp,c,B:off,sel:a.sel,civ:a.civ,gd:a.gd,y:MT<0.3?1:0});}else GP.push(g);return true;}
// 옮겨 갈 칸(감각이 있으면 세 곳을 견줘 봅니다)
function wander(s,a,p,r){const W=s.W,H=s.H,see=p.V.sensing>0.25,tries=see?3:1;let best=a.c,bs=see?a.via:-1;
 for(let t=0;t<tries;t++){let x=a.c%W,y=Math.floor(a.c/W);x=(x+(r()<0.5?-1:1)*(r()<0.7?Math.round(xScale(H)[y]):0)+W)%W;y=clamp(y+(r()<0.5?-1:1)*(r()<0.6?1:0),0,H-1);const cc=y*W+x;
  if(tries===1){best=cc;break;}const v=stressAt(p,s,cc,null)*(0.5+energyAt(p,s,cc));if(v>bs){bs=v;best=cc;}}
 if(a.civ&&s.civM[a.civ]&&s.civM[a.civ].landTry&&!s.cell.ocean[a.c]&&s.cell.ocean[best])best=a.c; // 육상 진화 시도 중: 밭을 일군 뭍을 떠나 물속으로 돌아가지 않습니다
 if(best!==a.c){a.c=best;a.jx=r();a.jy=r();}}
function deathCause(s,a,p,dead){if(a.via<(a.B<0.08?0.3:0.6)){const parts={};stressAt(p,s,a.c,parts);let best='',bv=0;for(const k in parts)if(parts[k]>bv){bv=parts[k];best=k;}dead[best]=(dead[best]||0)+1;}else dead.energy=(dead.energy||0)+1;}
// ④ 사망·번식·이동. AC[10]: 얀젠–코넬 효과로 죽은 수
/* QK: share of populations that live through this step. MT: time that has passed for a newborn population (Myr). The variance of mutations and the chance of rare ones grow in proportion to it (neutral evolution: Lande 1976). So evolution almost stops during civilizations, when one step is 10 years */
let QK=1,MT=1,b0=null,occC=null,noEuk=true,noOxy=false;
/* Microbial turnover: one dot is a community of countless cells from many lineages. When water suddenly warms or cools, lineages that suit the new temperature and had been rare become the majority within years to centuries
 ("everything is everywhere, but the environment selects": Baas Becking 1934. Even in cold polar seabeds, 100 million spores of heat-loving bacteria settle on each m² every year: Hubert et al. 2009). So in one step the optimum temperature of single-celled life follows its surroundings by up to 8°C for eukaryotes and 15°C for bacteria.
 It never goes past what enzymes and membranes can bear (60°C for eukaryotes, 73°C for photosynthesis, 122°C for life as a whole) */
function nicheT(s,a,Q){const C=s.cell,c=a.c,oc=C.ocean[c]===1;if(oc&&C.chem[c]>0.3&&Q[1]>0.4)return;const T=oc?Math.max(271.3+s.dF,lerp(C.T[c],C.Tdeep[c],Q[1])):C.T[c],hi=Q[7]>=0.42?318:Q[6]===1?326:Q[29]>0.5?338:385,g=clamp(T,262,hi)-Q[2];if(Math.abs(g)<0.6*Q[3])return;const m=Q[7]>=0.42?s.dt/1e6:Q[6]===1?8:15;/* Multicellular bodies have long generations and follow by only about 1 °C per million years (Quintero & Wiens 2013) */a.g[GI.topt]=toNorm(GI.topt,toReal(GI.topt,a.g[GI.topt])+clamp(g,-m,m));a.ph=pheno(a.g,s,a.ph);a.via=stressAt(a.ph,s,c,null);}
/* Refuges on land. On a snowball planet the land is tens of degrees below zero almost everywhere, but ground next to volcanoes is thawed by heat from below. Mosses and springtails of Antarctica survived every ice age in such places (Fraser et al. 2014). In the sweltering heat after a snowball melts, mountains about 3 km high are some 20°C cooler.
 A cell is hundreds of km wide, so such places do not show on the map. When small-bodied land plants or animals are down to eight populations or fewer, their odds of survival are counted without the burden of cold and drought. These places are too small for large animals and trees */
const RFN=8;function refuge(s,a,p){if(s.evap||!(s.live.volc>0.05))return 0;const P={},T=s.cell.T[a.c],d=T-20-p.q[2];if(T>p.q[2]&&(T-20>318||d>1.5*p.q[3]))return 0;const v=stressAt(p,s,a.c,P);return Math.min(1,v*Math.exp(((P.temp||0)+(P.dry||0))*p.q[28]));}
/* Recovery after a disaster. Animals and plants pass through hundreds of thousands of generations in a million years, so survivors refill empty land and sea within centuries to tens of thousands of years. If sea animals, land animals or land plants are fewer than the number the planet supported before the disaster (kb: a memory of about 20 million years), groups with food to spare spread into the empty places at once. They cannot spread where food is short or conditions are poor.
 Empty places refill this fast, but splitting into different species and regaining the old diversity takes several to ten million years (Chen & Benton 2012) */
const VK=[-1,-1,2,-1,-1,-1,0,1,0,1,0,1],DP=[0,0,0,0],kC=[0,0,0,0],vgOf=(k,Q)=>k===2?(Q[7]>0.42?2:-1):k>5?(Q[58]>0.2?VK[k]:3):-1;/* Four groups to regain: moving sea animals, land animals, land plants, and sessile forms (sponges and fungi). Sessile and moving animals make their living differently, so neither can fill the other's empty places. After the end-Permian extinction the sessile share of marine animal genera fell from 58% to 38% (Bambach et al. 2002) */
function vacancy(s,A,n,tk){const K=s.kb||(s.kb=[0,0,0,0]);kC[0]=kC[1]=kC[2]=kC[3]=0;for(let i=0;i<n;i++){const g=vgOf(hK[i],A[i].ph.q);if(g>=0)kC[g]++;}
 const Z=s.kv||(s.kv=new Array(12).fill(0));/* Four slots each: last step's counts, the numbers to regain, and when the disaster came */
 for(let g=0;g<4;g++){const x=kC[g];if(K[g]>12*CN&&x<0.7*K[g]&&x<0.75*Z[g]){Z[4+g]=Math.max(Z[4+g],K[g]);Z[8+g]=s.years;}if(x>=Z[4+g]||s.years-Z[8+g]>3e7)Z[4+g]=0;Z[g]=x;
  DP[g]=Z[4+g]>0&&s.cfg.tick>=1e5?clamp(0.2+(Z[4+g]-x)/(0.15*Z[4+g]),0,1):0;if(!Z[4+g])K[g]+=(x-K[g])*(1-Math.exp(-tk/20));}}
function passLife(s,A,n,tk,pulse,out,born,dead){const r=s.rng,D=s.cell.D,Sp=s.species,cap=s.cfg.cap;
 const capF=n>cap*0.8?Math.max(0.45,Math.pow(Math.max(0,(cap-n)/(cap*0.2)),2)):1;
 noEuk=true;for(let i=0;i<n&&noEuk;i++)if(A[i].ph.q[6]===1)noEuk=false;noOxy=!!s.ms.oxy;for(let i=0;i<n&&noOxy;i++)if(A[i].ph.V.oxygenic_i)noOxy=false;/* Is there no eukaryote or oxygen-making bacterium at all? One dot is a population over a wide area, so small groups hiding in hot springs or cracks in ice do not show up as dots. If the dots happened to vanish, they can arise again from bacteria that are already prepared */
 const oW=oxW(s),pEuk=Math.min(1,EUK*Math.max(1,tk)*(0.03+oW/(oW+0.0015)));
 kL.fill(0);for(let i=0;i<n;i++)kL[hK[i]=kind(A[i].ph.q,s.cell.ocean[hC[i]]===1)]++;const jcK=0.04*Math.min(1,(s.alive.length-1)/4); // 균형 ② 흔한 종일수록 전용 병원체·천적이 따라붙습니다(얀젠–코넬 효과)
 vacancy(s,A,n,tk);let jcD=0,enH=0,enP=0,rfP=0,rfA=0;const small=(i,Q)=>hK[i]===7||hK[i]===2&&Q[7]>0.42&&Q[20]<=0;for(let i=0;i<n;i++){const Q=A[i].ph.q;if(small(i,Q))hK[i]===2?rfP++:rfA++;}
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,Q=p.q;
  const vg=vgOf(hK[i],Q),dp=vg>=0&&!a.civ?DP[vg]:0;
  if(QK<1){const now=a.civ||a.via<0.25||dp>0.2||s.zm&&a.B<0.3||occC&&occC[a.c];if(!now&&r()>=QK){a.B=b0[i];out.push(a);continue;}MT=now?tk:Math.min(1,tk/QK);}else MT=tk;
  /* Populations that fill empty places within years to millennia after a disaster closely resemble their parents. Over the next million years each one, settled in its new land, becomes different, so when steps lengthen again they go through that change at once. This is where adaptive radiation, the rapid splitting of species after a disaster, comes from */
  if(a.y&&MT>=0.3){a.y=0;if(!a.civ&&a.via>0.25&&birth(s,A,a,p,r,tk,pEuk,born,1)){gone.push(a);continue;}}
  if(a.via<0.6&&!a.civ&&a.via>0)nicheT(s,a,Q);
  let rf=false;if(a.via<0.3&&!a.civ&&small(i,Q)&&(hK[i]===2?rfP:rfA)<=RFN*CN){const w=refuge(s,a,p);if(w>0.15){rf=true;a.via=Math.max(a.via,Math.min(0.5,w));if(a.B<0.3)a.B=0.3;}}
  const ref=rf?0.1:a.via>0.15&&kL[hK[i]]<=8*CN?Q[7]<0.42?0.01/* Single-celled life survives as spores and cysts, and also lives in groundwater, hot springs and brine inside ice. Unless the whole ocean boils, wiping out microbes is nearly impossible (Sloan et al. 2017) */:0.1:1/* Refuges: in narrow places such as hot springs, cracks in the ice and meltwater ponds on top of it, a few surviving populations can hold on for a long time. Eukaryotes got through two snowball Earths that way (Hoffman et al. 2017). One dot stands for the population of a wide region, so such narrow places are not resolved; for the last remaining populations the chance of starving is set to one tenth */,rT=ref<1||dp>0.2&&a.via>0.5?Math.min(1,tk):1;/* This chance is per million years, so for a shorter step it is reduced by the elapsed time */if(Q[6]===1)Q[29]>0.5?enP+=itk[i]:enH+=itk[i];let die=a.B<0.08&&(ref===1||r()<ref*rT);
  if(!die&&r()<(1-a.via)*(0.22*rT+pulse)*(1-0.6*Q[42])*(rf||ref<0.05?ref:1))die=true;
  if(!die&&a.B<1){const d=1-itk[i]/(Q[41]+0.02);if(d>0&&r()<0.2*Math.min(1,d)*(1-0.6*Q[42])*ref*rT)die=true;} // Starvation: a group whose food is cut off collapses within weeks to years. In a step of a million years, the number of groups follows the amount of food almost at once
  if(!die&&r()<0.002*(ref<0.05?ref:1)*rT)die=true;
  if(!die&&jcK>0){const sh=Sp[a.sp].n/n;if(sh>0.15&&r()<jcK*(sh-0.15)*(a.civ?0.3:1)){D[a.c]+=Math.max(0,a.B)*0.6;jcD++;gone.push(a);continue;}}
  if(die){D[a.c]+=Math.max(0,a.B)*0.6;deathCause(s,a,p,dead);gone.push(a);continue;}
  let same=0;{let j=head[a.c],k=0;const sp=a.sp;while(j>=0&&k<8*CN){if(hS[j]===sp)same++;j=nxt[j];k++;}}
  if(same>1&&r()<0.012*(same-1)/CN*Q[49])a.B*=0.5;
  if(dp>0&&a.via>0.5&&itk[i]>1.1*Q[41]&&r()<dp){const B0=a.B,k=born.length;if(birth(s,A,a,p,r,tk,pEuk,born)&&born.length>k){a.B=B0;const z=born[born.length-1];z.B=Math.max(z.B,Math.min(1,B0));}} // Populations that spread into empty places use the spare food to reach full size far faster than a million years
  else if(a.B>1.3&&r()<Q[55]*capF*Math.min(3,(a.B-0.7)/1.2)/* Leftover energy decides the number of offspring */*(a.civ&&s.civM[a.civ]?1+(s.civFull?0.1:0.35)*s.civM[a.civ].stage:1))birth(s,A,a,p,r,tk,pEuk,born);
  if(r()<Q[54])wander(s,a,p,r);
  out.push(a);}
 AC[10]=jcD;if(QK>=1){const e=s.en||(s.en=[enH,enP]),w=1-Math.exp(-tk/20);e[0]+=(enH-e[0])*w;e[1]+=(enP-e[1])*w;}/* energy used by eukaryotic consumers (0) and eukaryotic photosynthesisers (1) */}
/* ⑤ When the number of dots exceeds the cap, the weakest groups are pushed out first (births are not blocked, so natural selection continues).
 Only neighbors that use the same resource compete for room, so producers, decomposers, single-celled predators and animals are counted separately, in the sea and on land. The number pushed out is proportional to new births, and hungry guilds shrink more. Guilds with spare food grow and guilds short of food shrink, until all are about equally well fed (ideal free distribution: Fretwell & Lucas 1970). Within a guild, what decides is how many offspring one leaves in a lifetime (net reproduction R₀) */
let scA=null,gdA=null,kdA=null,scI=null,scS=null;const gS=new Int32Array(9),gW=new Int32Array(9);const kL=new Int32Array(12),kN=new Int32Array(12),kind=(Q,o)=>Q[29]>0.5?(Q[6]!==1?0:o?1:2):Q[30]>0.5?3:Q[6]!==1?4:Q[7]<0.42?5:(o?6:7)+(Q[58]>0.2?Q[20]>0?4:Q[20]>-1?2:0:0);/* photosynthetic bacteria, marine algae, land plants, chemosynthesizers, decomposer bacteria, protists, marine animals, land animals, marine animals over 10 cm, land animals over 10 cm *//* gE: energy the guild earned in this step */const NGD=8,gN=new Int32Array(NGD),gK=new Int32Array(NGD),gB=new Float64Array(NGD),gE=new Float64Array(NGD),gM=new Float64Array(NGD),guild=(Q,o)=>(Q[29]+Q[30]>0.5?0:!o&&Q[7]>0.42&&Q[58]>0.2?3:Q[63]>0.4?2:1)+(o?0:4);
function cull(s,out,cap,nb){const m=out.length,k=m-cap,r=s.rng,D=s.cell.D,oc=s.cell.ocean;cntC.fill(0);gN.fill(0);gB.fill(0);kN.fill(0);let pk=0;
 if(!scA||scA.length<m){scA=new Float64Array(m*2);gdA=new Uint8Array(m*2);kdA=new Uint8Array(m*2);scI=new Int32Array(m*2);scS=new Float64Array(m*2);}
 for(let i=0;i<m;i++){const a=out[i],q=a.ph.q,g=guild(q,oc[a.c]===1);gdA[i]=g;gN[g]++;if(i>=m-nb)gB[g]++;cntC[a.c*4+g%4]++;if(q[6]!==1)pk++;kN[kdA[i]=kind(q,oc[a.c]===1)]++;}
 const prot=pk<m*0.12?1:0;/* 미생물은 어디에나 있습니다: 점 하나가 개체군이라 수를 못 나타내므로 최소 몫을 보호 */
 for(let i=0;i<m;i++){const a=out[i],q=a.ph.q;scA[i]=-cntC[a.c*4+gdA[i]%4]*0.15/CN+a.via*a.B/Math.sqrt(q[43])+(prot&&q[6]!==1?1:0)+(q[29]>0.5&&oc[a.c]===1?(q[68]?(s.cell.elev[a.c]>SHELF?0.3:-1):0.5*Math.log(sizW(lqA[a.c],q[20]))):0)/* Floating algae divide every few days, so over a million years the size that takes up nutrients best at the local concentration holds the place (R* rule: Tilman 1982) */+Math.max(vgOf(kdA[i],q)>=0?DP[vgOf(kdA[i],q)]:0,clamp(2-kN[kdA[i]]/22,0,1))/* One dot stands for countless individuals, so guilds with only a few dots would vanish by chance more often than in reality. Rare guilds are treated gently in the competition for room */+(a.civ?!s.civFull||s.civM[a.civ]&&s.civM[a.civ].pop<cap*0.04?2:QK<1?-2:0:0)/* A civilization is not crowded out by other life. Once it reaches the population it can feed, any growth is lost from its own ranks */+(gdA[i]===7?0.6*clamp(-1-q[20],0,1.5)*s.cell.hum[a.c]:0)/* Vegetation and soil are divided like a fractal, so the smaller the animal, the more room it finds. Counted on real plants, small animals are even more numerous than body mass and metabolism alone predict (Morse et al. 1985). That is why most land animals are insects */+r()*1.2;/* Chance decides about half of who survives. That gives newly born small groups an opportunity to settle */}
 {let S0=0,M0=0;gE.fill(0);gM.fill(0);for(let i=0;i<m-nb;i++){const a=out[i],g=gdA[i],v=a.via*Math.max(0,a.B),b=a.ph.q[43];gE[g]+=v;gM[g]+=b;S0+=v;M0+=b;}
  const f0=S0/Math.max(1e-9,M0);let t=0;for(let g=0;g<NGD;g++){const rg=gN[g]<66||g===7&&DP[1]>0.2||g===4&&DP[2]>0.2?0.2/* Life on land and in the sea does not compete for room, so a guild that is still small is left a minimum of space */:gM[g]>0&&f0>0?clamp(Math.pow(f0*(g%4===2?0.7:g%4===3?0.85:1)*gM[g]/Math.max(1e-9,gE[g]),2),0.2,4):1;gB[g]=(nb>0?gB[g]:gN[g])*rg;t+=gB[g];}if(t<=0){t=0;for(let g=0;g<NGD;g++)t+=gB[g]=gN[g];}for(let g=0;g<NGD;g++)gB[g]/=t;}
 /* Life in the sea and on land does not compete for room, so the cap is split by area and productivity. On today's Earth the sea and the land make a similar amount of organic matter each year, 48.5 and 56.4 billion tonnes of carbon (Field et al. 1998). If one side is empty, the other uses its room */
 const nO=gN[0]+gN[1]+gN[2]+gN[3],nL=m-nO,of=s.oceanFrac,tO=Math.round(cap*of/(of+2.5*(1-of))),kO=nO<=tO?0:nL<=cap-tO?k:nO-tO;
 for(let R=0;R<NGD;R+=4){const kR=R?k-kO:kO;gK[R]=gK[R+1]=gK[R+2]=gK[R+3]=0;if(!(kR>0))continue;let S=0,left=kR;for(let g=R;g<R+4;g++)S+=gB[g];
  for(let g=R;g<R+4;g++){const x=S>0?kR*gB[g]/S:kR*gN[g]/(R?nL:nO);gK[g]=Math.min(gN[g],Math.floor(x)+(r()<x-Math.floor(x)?1:0));left-=gK[g];}
  for(let g=R,i=0;left>0;g=R+(g-R+1)%4,i++)if(gK[g]<gN[g]&&(gN[g]>m*0.03||i>2*m)){gK[g]++;left--;}
  for(let g=R,i=0;left<0;g=R+(g-R+1)%4,i++)if(gK[g]>0&&(gN[g]>m*0.03||i>2*m)){gK[g]--;left++;}}
 const drop=new Uint8Array(m);
 gS[0]=0;for(let g=0;g<NGD;g++)gS[g+1]=gS[g]+gN[g];gW.set(gS);for(let i=0;i<m;i++){const k=gW[gdA[i]]++;scI[k]=i;scS[k]=scA[i];} // Sort them by guild
 for(let g=0;g<NGD;g++){const kk=gK[g],p0=gS[g],p1=gS[g+1];if(kk<=0)continue;const v=scS.subarray(p0,p1).sort(),th=v[kk-1],ix=[];for(let p=p0;p<p1;p++)if(scA[scI[p]]<=th)ix.push(scI[p]);
  if(ix.length>kk)ix.sort((x,y)=>scA[x]-scA[y]||x-y);for(let i=0;i<kk;i++){const a=out[ix[i]];drop[ix[i]]=1;D[a.c]+=Math.max(0,a.B)*0.6;}}
 let w=0;for(let i=0;i<m;i++)if(drop[i])gone.push(out[i]);else out[w++]=out[i];out.length=w;}
/* Fine steps for major events. One step is normally a million years, but when something much faster happens, such as a mass extinction, a snowball planet or the ocean losing its oxygen, the step shrinks to 100 or 1,000 years and then doubles back to the normal length. If temperature or ice again changes quickly, the step shrinks again.
 s.zm: length of the next step (years; 0 = normal), s.dt: length of this step. Meanwhile the step number s.t grows by fractions, and the shortened steps add up to exactly one step */
const zoom=(s,y)=>{if(s.cfg.tick>=1e5&&y<s.cfg.tick/3){s.zm=s.zm?Math.min(s.zm,y):y;s.zn=0;s.zf=1;}};E.zoom=zoom;
function stepLen(s){const B=s.cfg.tick;if(!s.zm)return s.dt=B;const left=(Math.floor(s.t+1e-9)+1-s.t)*B;return s.dt=s.zm>0.6*left?left:s.zm;}
function stepEnd(s){const B=s.cfg.tick;if(s.dt>=B){s.t++;return;}const q=s.t+s.dt/B;s.t=Math.abs(q-Math.round(q))<1e-7?Math.round(q):q;s.zn=(s.zn||0)+1;}
/* Choosing the step: if temperature changes by more than 2°C or ice by more than 10% of the surface in one step, halve it; otherwise double it */
function zoomNext(s){const T=s.clim.TsBase,I=s.clim.ice,z=s.zc;s.zc=[T,I];if(!s.zm)return;if(s.zf){s.zf=0;return;}const fast=z&&(Math.abs(T-z[0])>2||Math.abs(I-z[1])>0.1);s.zm=fast&&s.zn<60?Math.max(100,s.dt*0.5):s.dt*2;if(s.zm>s.cfg.tick/3&&Number.isInteger(s.t))s.zm=0;}
E.step=function(s){
 if(s.over||s.pending)return;
 const C=s.cell,W=s.W,H=s.H,N=W*H,A=s.agents,n=A.length,r=s.rng,tk=stepLen(s)/1e6;
 stepBuf(N,n);CN=Math.max(0.2,s.cfg.cap/2200);
 // 균형 ③ 영양분 재순환: 분해자가 죽은 유기물을 되돌릴수록 생산자가 쓸 영양분이 늘어납니다. 붕괴 상태에선 순환이 끊깁니다
 const nu=s.reg.nut*(s.tip.col.on?0.8:1);
 for(let c=0;c<N;c++){cpE[c]=C.capP[c]*CN*nu*(C.ocean[c]?1:0.45+0.75*C.hum[c]);ccE[c]=C.capC[c]*CN*nu;}
 cpP.fill(0);lfP.fill(0);for(let y=0,c=0;y<H;y++)for(let x=0,co=Math.cos(((y|1)/H-0.5)*Math.PI),z=(co<0.3?3:co<0.6?2:1)/* cells narrow toward the poles, so more of them are grouped */+(CN<0.7?1:0),v=CN<0.35?2:CN<1.4?1:0/* With fewer dots, each stands for a population over a wider area, so group more widely; with more dots, group more narrowly */;x<W;x++,c++){const k=(C.ocean[c]?0:N)+(y>>v)*W+(x>>z);pl[c]=k;cpP[k]+=cpE[c];if(!C.ocean[c]&&C.open)ogP[k]+=cpE[c]*C.open[c];if(C.ocean[c]&&C.elev[c]>SHELF)cpS[k]+=cpE[c];}
 /* Numbers read again and again within a step are kept side by side. hC: cell, hS: species, hK: guild, hF, hB, hX: values used in hunting */
 for(let i=0;i<n;i++){const a=A[i],c=a.c;hC[i]=c;hS[i]=a.sp;nxt[i]=head[c];head[c]=i;}
 const fz=k=>s.fx[k]*(s.zm?1-Math.exp(-s.dt/E.FXTAU[k]):1),pulse=0.25*Math.min(1,s.fx.dust+s.fx.uv+fz('anox')+0.5*fz('acid')+0.5*fz('heat')); // A disaster shorter than one step kills by its shock within that step. When the step is split finely the shock is split too, so that it adds up to the same total
 const o2a=s.rad.o2a,nN2=s.atm.N2/(s.atm.N2+0.05);
 // 인공 선택: 계통 평균
 const selM={};if(s.sel.length){for(const se of s.sel){se._s=0;se._n=0;}for(const a of A)if(a.sel>=0){const se=s.sel[a.sel];if(se&&se.on){se._s+=a.g[se.gi];se._n++;}}for(const se of s.sel)if(se._n){se.mean=se._s/se._n;selM[se.id]=se;}}
 /* 에너지 흐름 기록(화면용, 진화에는 영향 없음): 영양 단계마다 이번 단계에 새로 얻은 에너지. 1=광합성·화학합성, 2=죽은 유기물과 생산자를 먹은 몫, 3 이상=포식 */
 const fwM=s.eco?s.eco.sp:{};
 /* When a step is shorter than a million years, populations must be born and vanish in proportion to elapsed time. So only that share (QK) of populations lives through this step and the rest stay as they are.
  Members of a civilization, life on land it occupies, life in places that suddenly became unlivable, and disasters such as a dust winter show their results within years, so they are not slowed down */
 QK=tk<1&&s.fx.dust+s.fx.uv<=0.05?Math.max(0.005,tk,s.zm?Math.min(1,4*(1-n/s.cfg.cap)):0)/* When a disaster leaves many places empty, the survivors fill them within years to centuries. When places are full, births and deaths happen only in proportion to elapsed time */:1;
 if(QK<1){if(!b0||b0.length<n)b0=new Float64Array(Math.max(2*n,1024));for(let i=0;i<n;i++)b0[i]=A[i].B;occC=null;if(s.civs.length){occC=new Uint8Array(N);for(const a of A){const v=a.civ&&s.civM[a.civ];if(v&&v.stage>=1)occC[a.c]=1;}}}
 passNeed(s,A,n,o2a);poolD(s);passFeed(s,A,n,o2a,nN2,selM);passHunt(s,A,N,o2a,fwM);
 const cap=s.cfg.cap,out=[],born=[],dead={};
 passLife(s,A,n,tk,pulse,out,born,dead);
 bury();for(const b of born){const q=newAgent(b.g,b.sp.id,b.c,b.B,lite(b.g,PP.length?PP.pop():blankP()),r(),r(),b.sel,b.civ,b.gd);if(b.y)q.y=1;out.push(q);}
 if(out.length>cap){cull(s,out,cap,born.length);bury();}
 for(let i=out.length-1;i>=0&&out[i].ph.lite===1;i--)pheno(out[i].g,s,out[i].ph);
 const gP=AC[0],gPoxL=AC[2],gCan=AC[3],gDet=AC[6],fwD=AC[7],refN=AC[8],refS=AC[9],jcD=AC[10],fw=FW;
 s.agents=out;{const rt=AC[14]>0?gPoxL/AC[14]:0;s.rootF+=(rt-s.rootF)*(1-Math.exp(-tk/20));}s.gl={ox:AC[12],oxL:gPoxL,can:gCan,P:gP,het:FW[2],an:AC[15],oc:AC[12],alg:AC[12]>0?AC[13]/AC[12]:0};
 let lost=0;{const D=C.D,oc=C.ocean,q=dmix&&dmix.length===N?dmix:(dmix=new Float32Array(N));for(let c=0;c<N;c++){lost+=D[c]*DEC;D[c]*=1-DEC;}
  // Currents, rivers and wind carry organic matter to neighboring cells (sea and land separately)
  for(let y=0,c=0;y<H;y++)for(let x=0;x<W;x++,c++){const o=oc[c],l=y*W+(x?x-1:W-1),e=y*W+(x<W-1?x+1:0),u=y?c-W:c,d=y<H-1?c+W:c,v=D[c];q[c]=v+0.15*((oc[l]===o?D[l]-v:0)+(oc[e]===o?D[e]-v:0)+(oc[u]===o?D[u]-v:0)+(oc[d]===o?D[d]-v:0));}
  D.set(q);}
 {const R0=s.reg,rec=gDet/(gDet+lost+1e-9);R0.rec+=(rec-R0.rec)*0.3;R0.nut=0.8+0.4*R0.rec;R0.refuge+=((refN?refS/refN:0)-R0.refuge)*0.3;R0.jc+=(jcD/Math.max(1,n)-R0.jc)*0.3;R0.bw=1+1.5*s.humMean;}
 for(let c=0;c<N;c++){const k=pl[c];lfill[c]=cpP[k]>0?lfP[k]/cpP[k]:0;}
 tipTick(s,lfill,tk);
 {const F=s.flw||(s.flw={lv:Array.from(fw).slice(0,6),det:fwD});if(F.f1L==null){F.f1L=AC[16];F.hbL=AC[17];F.hbO=AC[11]-AC[17];}for(let i=1;i<6;i++)F.lv[i]+=(fw[i]-F.lv[i])*0.1;F.det+=(fwD-F.det)*0.1;F.f1L+=(AC[16]-F.f1L)*0.1;F.hbL+=(AC[17]-F.hbL)*0.1;F.hbO+=(AC[11]-AC[17]-F.hbO)*0.1;} // f1L: production on land, hbL·hbO: producers eaten on land and in the sea
 s.lastDead=dead;
 countSpecies(s);if(s.t%25===0)relabel(s);massCheck(s);
 // 대기 화학
 const at=s.atm,volc=s.live.volc,hr=PH.heat(s.starAge),G=E.GN;
 /* Oxygen budget (bar per million years). Oxygen stays only to the extent that organic matter and pyrite are buried without rotting or rusting. It is used up by reducing gases from volcanoes and vents and by the oxidation of old organic matter and pyrite exposed on land (∝ √O₂).
  The ocean's share is set by PH.SEA (phys.js), which solves phosphorus, nitrogen, sulfur, iron and oxygen at each depth together. All numbers are fluxes measured on today's Earth, not chosen to match the history of oxygen */
 const capN=CN;
 {const K=PH.SEA,q=s.sea||(s.sea=seaInit(s,at.O2>0.01)),wet=!s.evap&&s.oceanFrac>0.005,Ao=Math.max(0.05,s.oceanFrac/0.71),V=volc,H=V*Math.pow(hr,1.5),L=s.evap?0:(1-s.oceanFrac)/0.29*(s.wetL==null?1:s.wetL/0.79);
  // 산소가 있는 채로 시작하면, 그 산소를 지탱하던 광합성 생태계가 이미 있었다고 보고 약 10억 년에 걸쳐 새 생태계에 자리를 내줍니다
  const bg=s.o20>0.003?Math.exp(-s.years/1e9):0,oc=AC[12],pr=oc+0.15*AC[21]/* Photosynthesis that uses iron and hydrogen instead of water runs short of these and can use only a little of the ocean's nutrients */,u0=pr>0?(1-Math.exp(-2.5*pr/(capN*G.ox*(s.phF||1)*Ao)))/0.918:0,add=Math.max(0,bg-u0),ut=Math.min(1,u0+add),bw=ut>0?add/ut:0;
  const ox=pr>0?(1-bw)*oc/pr+bw:bw,fL=oc>0?(1-bw)*AC[18]/oc+bw*K.fL0:K.fL0*bw,fb=Math.max(bg,1-Math.exp(-AC[20]/(capN*NBEN))),dz=pr>0?clamp(AC[19]/(oc+AC[21])/NFIX,0.05,3)*(1-bw)+bw:bw||0.05;
  // Phosphorus from land (today = 1): supplied by the weathering of silicate, carbonate and organic-rich rocks (COPSE: 2/12, 5/12, 5/12). When the deep ocean lacks oxygen, seafloor basalt releases phosphorus too (Syverson et al. 2021)
  const xr=weathF(s,at.CO2)/(0.07*(0.35+0.65*L)),o=oxW(s)/0.21,Lp=5*clamp(1-(at.O2/Math.max(0.05,s.P)-0.23)/0.12,0.1,1)/* Wildfire: above about 25% oxygen even wet plants burn, which cuts burial on land, so oxygen does not rise without end (Lenton & Watson 2000) */*Math.min(1.4,gPoxL/capN/G.oxL)/* Grows as multicellular plants with decay-resistant cell walls spread. Early plants alone could bring oxygen to today's level (Lenton et al. 2016) */;
  const Lb=Math.max(Lp,5*bg),e={o,T:s.Tsea||288,util:ut,fL,dz,fb,h:hr*V,fe:s.feR,Pin:s.phos/2*(L*(0.17*xr+0.42*Math.sqrt(xr)+0.42*Math.min(1.3,Math.sqrt(o))*q.G)*(1+0.7*(s.fx.bloom||0))/* Times when mountains rise and much phosphorus is released. Deep-ocean phosphorus rose about 50% between 7 and 4 million years ago (Nat. Commun. 16, 2025) */+K.subP*xr*(s.seaR?s.seaR.fD:o<0.2?1:0))/Ao};
  const r0=wet?PH.seaStep(q,e,tk):null;if(r0){s.seaR=r0;s.phF=seaF(q);}
  const a={o,V,h:hr,L,Lb,ox,A:wet?Ao:0,ic:wet?clamp((s.clim.ice-0.85)/0.1,0,1):0},F=PH.seaO2(q,r0,a);if(F.hid>0)q.d=(q.d||0)+F.hid*tk;else if(q.d>0){const p=q.d*(1-Math.exp(-tk/0.3));q.d-=p;F.sink+=p/tk;}
  const Fb=K.B*F.src+(s.burG||0)/* extra burial when Evolution toward civilization (switch) is on */,Fr=K.B*F.sink,Kw=K.B*F.w/Math.sqrt(0.21),net=Fb-Fr;let y=oxW(s);
  {const ns=Math.min(40,Math.max(1,Math.ceil(tk*2))),h=tk/ns;for(let i=0;i<ns;i++){let x=y;for(let j=0;j<6;j++){const rt=Math.sqrt(Math.max(1e-12,x)),lo=net<0?net*x/(x+2e-4):net,f=x-y-h*(lo-Kw*rt),d=1+h*(Kw*0.5/rt+(net<0?-net*2e-4/((x+2e-4)*(x+2e-4)):0));x=Math.max(1e-9,x-f/d);if(!(x>1e-9))break;}y=Math.min(x,3);}}
  if(y<=2e-9&&net<0)y=0;at.O2=s.tip.goe.done||y>E.TIP.goe?y:y*OXP;a.o=y/0.21;PH.seaRock(q,r0,a,tk);
  s.b.Fb=Fb;s.b.Fr=Fr;s.b.Fw=Kw*Math.sqrt(y);s.b.bC=K.B*(r0?K.Cm*r0.C*Ao:0)+K.B*Lb;s.b.wC=K.B*(K.wC*q.G*L*Math.sqrt(a.o)+K.met*q.G*hr*V*y/(y+2e-4));s.b.Lb=K.B*Lb;s.b.Pin=e.Pin;s.b.fL=fL;s.b.fb=fb;s.b.dz=dz;s.b.ut=ut;
  if(r0){if(s.tip.goe.done&&!s.feDone&&r0.fS<0.5){s.feDone=true;if(s.o20<0.003)logEv(s,'ms','All the iron dissolved in the shallow sea has rusted and settled — the age when banded iron formations piled up in the sunlit sea is over. Deep water still holds dissolved iron','bif');}
   if(!s.deepO&&r0.fD<0.2&&at.O2>E.TIP.goe){s.deepO=true;if(s.o20<0.003)logEv(s,'ms','Oxygen has spread to the deep ocean — animals that crawl and burrow on the sea floor can now live in deep water too. It can reverse if oxygen falls again','deepo2');}else if(s.deepO&&r0.fD>0.8)s.deepO=false;}}
 if(!s.tip.goe.done&&at.O2>E.TIP.goe){s.tip.goe.done=true;s.tip.goe.y=s.years;logEv(s,'tip','Tipping point: Great Oxidation Event — oxygen overwhelmed the reducing gases, an ozone layer formed and oxygen began to build up on its own. Methane vanishes and the planet cools (irreversible)','tip_goe');}
 // CH₄: 메탄 생성균의 방출과 대기 수명의 균형. 산소가 생기면 수명이 수만 년에서 약 10년으로 줄어듭니다 / Methane settles faster than CO₂, so it is solved first; the other order makes temperature swing when steps are long
 {const fO=x=>1/(1+Math.pow(x/1e-4,0.9)),m=(s.ch40*Math.min(1,Math.pow(hr/PH.heat(s.st.age0),1.5))/* Methane made where water meets rock declines as the planet's interior cools */*Math.min(1,fO(at.O2)/fO(s.o20||0))+1.2e-3*Math.min(1.5,gCan/capN/G.can)*fO(at.O2)*(0.4+0.6/(1+s.sea.s/0.02))/* When sulfate is present, sulfate reducers eat the food of methane makers first. This applies only to the sea; methane from swamps and lakes remains (Olson et al. 2016) */)*Math.min(1,s.oceanFrac*3+0.1)+(s.ch4C||0)/* fields, livestock and fossil fuels of civilizations */;at.CH4+=(m-at.CH4)*(1-Math.exp(-Math.max(tk*3,Math.min(3,s.dt/(at.O2>1e-5?10:1e4)))))*Math.min(1,Math.sqrt(3/tk));}
 // CO₂: 화산 + 옛 유기물 산화 − 규산염 풍화 − 유기물 매장. 완화 시간이 한 단계보다 짧아 음적으로 풉니다
 s.bas=(s.bas||0)*Math.exp(-tk/15);s.tecW=Math.exp(tecto(s))*(1+s.bas);
 {const F=degas(s)+Math.min(s.b.wC,1.2*s.b.bC)-s.b.bC;/* Oxidation and burial of organic carbon. Gas pressure follows the number of molecules, so 1 bar of oxygen trades for 1 bar of CO₂ */const c0=Math.max(1e-7,at.CO2);const cl=1.2+0.2*Math.min(10,tk);let lo=Math.log(c0)-cl,hi=Math.log(c0)+cl;
  const g=(x,T)=>{const c=Math.exp(x);return (c-c0)*carbBuf(s,Math.sqrt(c*c0))-tk*(Math.max(0.05*degas(s),F)-weathF(s,c,T));};const lo0=lo,hi0=hi;let Tw=null;
  if(g(lo)>0)hi=lo;else if(g(hi)<0)lo=hi;else for(let i=0;i<26;i++){const m=(lo+hi)/2;if(g(m)>0)hi=m;else lo=m;}
  // 수증기 되먹임이 센 뜨거운 행성은 CO₂가 조금만 변해도 기온이 크게 뜁니다. 그때는 풍화와 기후를 함께 풀어, 한 단계마다 기온이 위아래로 튀는 계산 오차를 막습니다
  if(!s.evap&&(ch4Mv(s)>0.05||Math.abs((lo+hi)/2-Math.log(Math.max(1e-7,s.climC||c0)))>0.02)){const Tc=x=>E.globalClimate(climIn(s,Math.exp(x),1)).Ts,x1=(lo+hi)/2,T1=Tc(x1);
   if(Math.abs(T1-s.clim.TsBase-LAM*(x1-Math.log(Math.max(1e-7,s.climC||c0))))>1){lo=lo0;hi=hi0;if(g(x1,T1)>0)hi=x1;else lo=x1;
    for(let i=0;i<9;i++){const m=(lo+hi)/2;if(g(m,Tc(m))>0)hi=m;else lo=m;}Tw=Tc((lo+hi)/2);}}
  at.CO2=Math.max(1e-7,Math.min(Math.exp((lo+hi)/2),s.evap?1e9:dryIce(s.ebmT)));s.b.F=Math.max(0.05*degas(s),F);s.b.W=weathF(s,at.CO2,Tw);}
 /* CO₂ emitted by civilizations: about half of what stays in the air dissolves in the ocean within centuries, and a third disappears over about 7,000 years as seafloor limestone dissolves. Silicate weathering takes up the rest over hundreds of thousands of years (Archer et al. 2009; Joos et al. 2013) */
 if(s.fos){const y=s.dt,f=s.fos,a=f[0]*(1-Math.exp(-y/300)),b=f[1]*(1-Math.exp(-y/7000));f[0]-=a;f[1]-=b;at.CO2=Math.max(1e-7,at.CO2-Math.min(a+b,at.CO2*0.5));if(f[0]+f[1]<1e-7)s.fos=null;}
 // Thermal inertia of the ocean: when CO₂ jumps, about 60% of the warming appears at once and the rest over centuries as the deep ocean warms (Geoffroy et al. 2013)
 if(s.dt<2e4){const l=Math.log(at.CO2);s.lagC=s.lagC==null?l:s.lagC+(l-s.lagC)*(1-Math.exp(-s.dt/300));}else if(s.lagC!=null)s.lagC=null;
 /* 대기 유출. 별의 X선·극자외선(XUV)이 상층 대기를 데워, 행성의 탈출 속도가 정하는 문턱(우주 해안선 ∝ v⁴: Zahnle & Catling 2017)을 넘으면
  에너지 제한 유출이 켜집니다. 문턱은 원자선 냉각 계산(Nakayama 외 2022, 지구의 약 1000배까지 버팀)을 따릅니다. 자기장이 없으면 항성풍이 이온을 조금씩 쓸어 갑니다 */
 {const X=PH.xuv(s.starB.M,s.star.L,s.starAge)*(1+0.5*s.st.flare)/(s.p.a*s.p.a),v=s.pb.vesc/11.2,Xc=900*Math.pow(v,4)*(1+4*at.CO2/Math.max(1e-6,s.P)),el=0.0057*X/(v*v),hyd=el*Math.exp(-8*Math.max(0,Xc/Math.max(1e-9,X)-1)),ion=2e-6*Math.min(200,X)*(1-s.rad.mshield)/(v*v);
  const dry=s.P-at.H2O,f=Math.exp(-(hyd+ion)*tk/Math.max(1e-6,dry));s.b.esc=hyd+ion;s.b.xuv=X;
  if(at.H2O>0){at.H2O=Math.max(0,at.H2O-0.6*Math.min(el*9,3)*tk);} // 폭주 온실: 물이 쪼개져 수소가 달아납니다
  else{at.N2*=f;at.CO2=Math.max(1e-7,at.CO2*f);at.O2*=f;at.CH4*=f;}
  if(!s.evap&&s.oceanFrac>0.02){const T=Math.min(s.clim.TsBase,s.Tprev||1e9);s.Tprev=s.clim.TsBase;/* 한 단계짜리 화산 충격은 빼고 셉니다 */
   const Tm=E.boilT(0.27*Math.max(1e-4,s.P-at.H2O))-1.6;/* Temperature at which water vapor reaches 27% of the pressure of the other gases: above it the stratosphere becomes wet. It is 338 K at 1 bar and lower where there is less non-water air (Wordsworth & Pierrehumbert 2014) */
   if(T>Tm)s.moist+=tk/800*Math.min(1,(T-Tm)/14)*Math.min(3,Math.sqrt(X));
   if(T>Tm+2&&!s.leakW){s.leakW=1;logEv(s,'bad','The ocean has begun to leak — the mean temperature has passed about '+Math.round(Tm-273)+'°C, and water vapor rises into the stratosphere and escapes to space. Unless the planet is cooled, the ocean will disappear','leak');}else if(T<Tm-5&&s.leakW===1)s.leakW=0;
   if(s.moist>0.6&&s.leakW!==2){s.leakW=2;logEv(s,'bad','The ocean is nearly gone — over 60% of the water has already escaped to space','leak');}} // 촉촉한 온실: 성층권이 젖는 약 340 K부터 바다를 잃습니다(Kasting 외 1993)
 }
 // 시간·항성
 stepEnd(s);s.years+=s.dt;s.starAge+=s.dt/1e9;if(s.p.grow>0&&!s.evap&&s.years-s.shoreY>=2.5e7){const o=E.oceanPct(s.p,s.years);if(Math.abs(o-s.oceanP)>0.3)shore(s,o);else s.shoreY=s.years;}if(Math.abs(s.dayH/s.nuH-1)>0.04)nutrMap(s);
 if(s.p.lock<0.5&&s.t%20===0){const tl=E.tidalLock(s.st,s.p,s.starAge);if(tl.zone==='forced'){s.p.lock=1;s.p.rot=tl.Porb;logEv(s,'tip',"Tidal locking — the star's tides have finally stopped the planet's spin. One side now faces eternal day, the other eternal night.");}}
 // 사건 효과 감쇠(실제 시간 기준)
 const fx=s.fx;const dec=(v,tau)=>v*Math.exp(-s.dt/tau);
 for(const kk in E.FXTAU)fx[kk]=dec(fx[kk]||0,E.FXTAU[kk]);
 for(const kk in fx)if(fx[kk]<0.005)fx[kk]=0;
 s.flareNow=0;
 naturalEvents(s);
 interCheck(s);
 funTick(s);
 civTick(s);
 let active=false;for(const kk in fx)if(fx[kk]>0)active=true;
 daySpin(s,tk);
 if(s.t%4===0||s.flareFlag||active||s._wasActive||s.zm||Math.abs(Math.log(s.atm.CO2/s.climC))>0.04||ch4Mv(s)>0.2){const ph0=s.star.phase;updateClimate(s);s.flareFlag=false;if(s.star.phase!==ph0)logEv(s,'star','The host star entered the '+s.star.phase+' phase');}
 tempTick(s);zoomNext(s);
 s._wasActive=active;
 if(s.engulfed&&!s.over){s.over={kind:'engulf',text:s.engulfed==='inside'?'The planet lay inside the host star\'s surface and evaporated':'The host star swelled into a red giant and engulfed the planet'};logEv(s,'bad',s.over.text);}
 if(s.snDone&&!s.over){s.over={kind:'sn',text:'The host star exploded as a supernova — the shock wave and radiation stripped the planet\'s atmosphere and life'};logEv(s,'bad',s.over.text);}
 if(s.t%s.histEvery===0)record(s);else if(s.zm&&s.zn%3===0)record(s,1);
 milestones(s);
 if(s.agents.length===0&&!s.over){
  let best='energy',bv=0;for(const kk in dead)if(dead[kk]>bv){bv=dead[kk];best=kk;}
  s.over={kind:'extinct',cause:best,text:'All life has vanished — Main cause: '+(best==='energy'?'lack of energy (food, light, chemicals)':SNAMES[best])};
  logEv(s,'bad',s.over.text);
 }
};
function countSpecies(s){if(!s.mx)s.mx={h:[],n:0,ref:0};
 for(const id of s.alive)s.species[id].n=0;
 for(const a of s.agents)s.species[a.sp].n++;
 const still=[];
 for(const id of s.alive){const sp=s.species[id];if(sp.n>0){still.push(id);if(sp.n>sp.peak)sp.peak=sp.n;}else if(sp.died<0){sp.died=s.t;sp.diedY=s.years;}}
 s.alive=still;
}
/* Mean genome of each species: continuous traits use the mean, pick-one traits the most common value, and pick-several traits whatever more than half of the populations have */
E.spMean=function(s,only){const M={};
 for(const a of s.agents){if(only!=null&&a.sp!==only)continue;let q=M[a.sp];if(!q)q=M[a.sp]={n:0,l:0,g:new Float32Array(NG),c:new Uint16Array(NG*8)};q.n++;if(!s.cell.ocean[a.c])q.l++;const g=a.g;for(let i=0;i<NG;i++){const t=GT[i];if(t===1)q.c[i*8+Math.round(g[i]*(GNO[i]-1))]++;else if(t===2){const v=toReal(i,g[i]);for(let b=0;b<7;b++)if(v>>b&1)q.c[i*8+b]++;}else q.g[i]+=g[i];}}
 for(const id in M){const q=M[id],g=q.g;for(let i=0;i<NG;i++){const t=GT[i],o=i*8;if(t===1){let k=0;for(let b=1;b<GNO[i];b++)if(q.c[o+b]>q.c[o+k])k=b;g[i]=k/(GNO[i]-1);}else if(t===2){let m=0;for(let b=0;b<7;b++)if(q.c[o+b]*2>=q.n)m|=1<<b;g[i]=(m||1)/255;}else g[i]/=q.n;}normShare(g);}
 return M;};
// Shares of what was actually eaten: [dead organic matter, organisms that make their own food, other consumers]
E.dietOf=function(s,sp){const M=s.eco?s.eco.sp:{},fl=sp.fl;let d=sp.dt||0,p=0,c=0;if(fl)for(const k in fl){let w=M[k];if(w)w=w.wP+w.wC;else{w=decode(s.species[k].ref);w=w.photo+w.chemo;}if(w>=0.5)p+=fl[k];else c+=fl[k];}
 const w=d+p+c;return w>0?[d/w,p/w,c/w]:decode(sp.now||sp.ref).aggress<=0.05?[1,0,0]:null;};
// How it looks on screen. A body that can live both in water and on land is named after the side where more of it actually lives, and the diet follows what was actually eaten. Trees standing in tidal water (mangroves) stay land plants
E.look=function(sp,g){const V=decode(g||sp.now||sp.ref),h=V.habitat,f=sp.lf;V.di=sp.di||null;if(f!=null){if(h>HIN&&h<=0.5&&f<0.5){if(!(V.photo>=0.5&&isMC(V)))V.habitat=HIN;}else if(h<=HIN&&h>=0.34&&f>=0.5)V.habitat=HIN+0.01;}return V;};
// Labels (what the organism does) and icons follow the average look of the populations alive now
function relabel(s){const M=E.spMean(s);for(const id in M){const sp=s.species[id];sp.now=M[id].g;sp.lf=M[id].l/M[id].n;sp.di=E.dietOf(s,sp)||sp.di;const V=E.look(sp),d=E.describe(V),k=E.kindOf(V);sp._V=null;if(d!==sp.desc||k!==sp.kind){sp.desc=d;sp.kind=k;sp.ver=(sp.ver||0)+1;}}}
function gauss(r){let u=0,v=0;while(u===0)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const ICELL=GI.cell,IHUE=GI.hue;
function mutate(g,sig,r,evo){
 for(let i=0;i<NG;i++){const t=GT[i];
  if(t===0||t===3){if(r()<0.3)g[i]+=gauss(r)*sig;}
  else if(t===1){if(r()<(i===ICELL?0.005:0.01)*evo){const n=GNO[i];let k=Math.floor(r()*n);g[i]=k/(n-1);}}
  else if(r()<0.012*evo){let m=toReal(i,g[i])^(1<<Math.floor(r()*7));if(!m)m=1;g[i]=m/255;}}
 if(r()<0.025*evo){const i=Math.floor(r()*NG);if(GT[i]===0||GT[i]===3)g[i]+=gauss(r)*Math.max(0.08,sig*5);}
 for(let i=0;i<NG;i++)if(GT[i]===0||GT[i]===3)g[i]=clamp(g[i],0,1);
 normShare(g);
}
/* 탄소 순환(Walker–Hays–Kasting). 단위는 bar/백만 년. 지금 지구의 화산 CO₂는 약 8.5 Tmol/년 = 0.07 bar/백만 년 */
function degas(s){return 0.07*s.live.volc*Math.pow(PH.heat(s.starAge),0.6)*Math.max(0,1-(s.atm.CO2||0)/(100*Math.max(0.3,s.pb.g)));}
const LAM=4.7; // Temperature change when CO₂ grows by a factor of e (about 3.2°C per doubling)
/* How easily land weathers rises and falls over hundreds of millions of years. When mountains rise in the tropics, CO₂ falls faster and the climate cools; when continents are low and dry, it warms (Macdonald et al. 2019). In the last 100 million years alone it changed by a factor of 1.7–3.3 (Krissansen-Totton & Catling 2017).
 Supercontinents assemble and break up over about 600 million years (Li et al. 2019). Four smaller waves of tens to about 200 million years, as mountains rise and wear down, are added to this. Their periods do not line up, so the pattern never repeats, and the change within 100 million years is usually 2.2-fold (1.6–2.9), in line with the record above. The seed sets the phases. The present, to which the reference value is tuned, is an ice age in which the Himalaya and the islands of Southeast Asia weather unusually fast, so the long-term mean is set 20% lower */
const TCP=[600,197,113,61,37],TCA=[0.35,0.25,0.2,0.14,0.1]; // periods (Myr) and strengths
function tecto(s){const p=s.tecP;if(!p)return 0;const f=x=>{let v=0;for(let i=0;i<5;i++)v+=TCA[i]*Math.sin(2*Math.PI*(x/TCP[i]+(i<2?p[i]:7.13*p[0]*i+3.71*p[1]+0.618*i)));return v;},y=s.years/1e6;const e=Math.exp(-y/300);return (f(y)-f(0)*e-0.2*(1-e))*Math.min(1,s.live.volc);}
E.tecto=tecto;
/* When the yearly mean of the coldest latitude band falls below the frost point of CO₂, CO₂ piles up as dry ice and the air cannot hold more. This sets the air pressure of Mars (Leighton & Murray 1966), and it is why planets far from their star cannot escape a snowball (Turbet et al. 2017) */
const dryIce=T=>{let t=1e9;for(const x of T)if(x<t)t=x;return 1.2264e7*Math.exp(-3167.8/t);};
function weathF(s,c,T0){const T=T0!=null?T0:s.clim.TsBase+LAM*Math.log(c/Math.max(1e-7,s.climC||c));return s.wNorm*(1+1.5*(s.humMean||0)*(0.2+0.8*(s.rootF||0)))/* Deep-rooted plants and soil roughly double weathering (a forest in Iceland measured about four times: Moulton et al. 2000; once the soil is thick, less water reaches the rock, so the global effect is smaller). Thin covers such as moss do a fifth of that */*Math.pow(Math.max(c,1e-7)/4e-4,0.4)*Math.exp(clamp((T-288)/22,-12,12))/* Fitted to the record of the last 100 million years, 15–31°C of warming is needed to double weathering (Krissansen-Totton & Catling 2017) */*(s.tecW||1)*(0.35+(1-0.35)*(1-s.oceanFrac)/0.29*(s.wetL==null?1:s.wetL/0.79))/* When land is scarce, basalt on the sea floor takes over more of the weathering (Krissansen-Totton et al. 2018). Weathering on land follows the water that runs off, so land without rain is left out (Graham & Pierrehumbert 2020) */*(s.evap?0:1)/* Without water there is no weathering. This is why CO₂ builds up on a planet that has lost its oceans, making it like Venus */;}
// 대기에 1 bar를 더하려면 바다가 녹여 갖는 몫까지 채워야 합니다(탄산염 완충)
const carbBuf=(s,c)=>1+(s.evap?0:60*Math.min(1,s.oceanFrac/0.7)*Math.pow(Math.max(c,1e-6)/2.8e-4,-0.5));
/* The temperature the carbon cycle settles at: finds where the CO₂ from volcanoes equals the CO₂ removed by weathering (without soils and roots, and with land as easy to weather as its long-term mean). cyc marks a planet that freezes over and thaws again and again */
// Share of land that gets rain in that climate (same sums as updateClimate)
function wetAt(s,g){const C=s.cell,p=s.p,lock=p.lock>0.5,el6=6.5*Math.min(1,s.pb.g)*Math.min(1,s.P/0.05);let w=0,a=0;for(let c=0;c<C.ocean.length;c++){if(C.ocean[c])continue;const b=s._bd[c],b0=clamp(Math.floor(b),0,31),b1=Math.min(31,b0+1),f=clamp(b-b0,0,1);
  let T=g.T[b0]*(1-f)+g.T[b1]*f-el6*Math.max(0,C.elev[c]);const Tj=T+0.5*g.rl[b0];if(Tj<274)T-=PH.iceSheet(C.dist[c]===255?10:C.dist[c]*170,s.pb.g,s.P,C.lat[c])*clamp((274-Tj)/4,0,1)*Math.min(1,s.oceanFrac/0.1);
  a+=C.area[c];w+=C.area[c]*clamp(PH.precip(C.lat[c],s.dayH||p.rot,g.Ts,T,C.dist[c]===255?40:C.dist[c],s.oceanFrac,lock,C.q[c]/4)/PH.pet(T)/0.65,0,1);}return a>0?w/a:1;}
E.settle=function(s){if(s.evap||!(s.oceanFrac>0.02))return null;const F=degas(s)/0.8,wet=s.wetL;
 const go=T0=>{let lo=Math.log(1e-6),hi=Math.log(20),a=null,b=null;for(let i=0;i<14;i++){const m=(lo+hi)/2,c=Math.exp(m),g=E.globalClimate(Object.assign(climIn(s,c,1),{T:T0}));s.wetL=wetAt(s,g);if(weathF(s,c,g.Ts)>F||c>dryIce(g.T)){hi=m;b=g;}else{lo=m;a=g;}}return [a,b,Math.exp(hi)];};
 let r=s.clim.Ts<255?go(s.ebmT):null;if(!r||r[1]&&r[1].ice<=0.85)r=go(null); // if the planet starts frozen, first see whether enough CO₂ can build up to thaw it
 s.wetL=wet;const [a,b,c]=r,g=b||a;return {T:g.Ts,CO2:c,ice:g.ice,cyc:!!(a&&b&&a.ice>0.85&&b.ice<=0.85)};};
E.volcFor=s=>s.evap||!(s.oceanFrac>0.02)?null:0.8*s.live.volc*weathF(s,s.atm.CO2)/Math.max(1e-9,degas(s)); // how strong volcanism must be for the present temperature and CO₂ to last
E.co2Land=co2Land;E.co2Sea=co2Sea;E.budget={degas,weath:s=>weathF(s,s.atm.CO2)};

/* ---------- 사건 ---------- */
function killWhere(s,pf){const out=[];let k=0;for(const a of s.agents){if(s.rng()<pf(a)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}const n=s.agents.length;s.agents=out;countSpecies(s);return n?k/n:0;}
const pct=x=>Math.round(x*100)+'%';
/* Selectivity of disasters: who dies more easily. At the end of the Cretaceous every four-legged animal heavier than 25 kg vanished, while life that rests as seeds or spores and food chains based on litter and debris largely survived (Sheehan & Hansen 1986; Longrich et al. 2016).
 Multicellular life is the most fragile, plankton comes next, and bacteria show almost no trace of mass extinctions */
const isBig=p=>p.euk&&p.multi>0.42,isAni=p=>p.euk&&p.multi>0.42&&p.wP<0.5&&p.wC<0.5;
function frail(s,a){const p=a.ph;return (!p.euk?0.08:isBig(p)?(p.wP>0.5?0.55/* Plants sprout again from seeds, spores and rhizomes, and lost few families even in the five great mass extinctions (McElwain & Punyasena 2007) */:1.2+0.35*clamp((p.ls+1)/1.5,-0.6,1)):0.5)*(1-0.5*p.dorm)*(1-0.3*p.detr*(1-p.wP))*(s.cell.ocean[a.c]?1-0.35*p.V.depth:1.1);}
// One disaster: chance of survival = (1 − strength)^(fragility). Returns the share of all populations that died
const FAM=7;function strike(s,sev,f){const r=s.rng,L=Math.log(1-clamp(sev,0,0.985)),b={};let n0=0,n1=0,l0=0,l1=0;for(const a of s.agents)if(isAni(a.ph)){n0++;if(!b[a.sp]){b[a.sp]=1;l0++;}}
 const A=s.agents,N0=A.length,out=[],z={};
 for(const a of A){const q=1-Math.exp(L*frail(s,a)*(0.8+0.4*r())*(f?f(a):1)),die=r()<q,e=a.ph.euk&&!a.civ?z[a.sp]||(z[a.sp]=[0,0,null,0]):null;if(e){e[0]++;e[1]+=q;if(!die)e[3]=1;else if(r()*e[0]<1)e[2]=a;}if(die)s.cell.D[a.c]+=a.B*0.5;else out.push(a);}
 /* A species here is a group as broad as a real family, holding very many species. When 75–95% of species vanished in the big five extinctions, only 15–55% of families did, so the chance that a whole family vanishes is about the seventh power of the chance for a species (Raup & Sepkoski 1982).
  Groups with fewer than seven dots lose all their dots by chance more often than that, so one dot is kept alive to make up the difference */
 for(const i in z){const e=z[i],a=e[2];if(a&&!e[3]&&e[0]<FAM*CN&&r()<1-Math.pow(e[1]/e[0],FAM*CN-e[0])){s.cell.D[a.c]-=a.B*0.5;a.B=Math.min(a.B,0.5);out.push(a);}}
 s.agents=out;countSpecies(s);const k=N0?1-out.length/N0:0;
 for(const a of s.agents)if(isAni(a.ph)){n1++;if(b[a.sp]===1){b[a.sp]=2;l1++;}}
 if(n0>=30*CN&&n1<n0*(1-MASS))massMark(s,1-n1/n0,1-l1/l0);if(n0>=30*CN&&n1<n0*0.75)zoom(s,100);return k;}
/* Detecting a mass extinction: when more than 60% of local animal groups die at once, it is recorded as a mass extinction. In Earth's big five, 75–95% of species, 40–80% of genera and 15–55% of families of marine animals vanished (Raup & Sepkoski 1982; Barnosky et al. 2011).
 A "species" in this sim lasts tens to hundreds of millions of years, so it is closer to a real family or genus. Bacteria are not counted because the fossil record shows no mass extinction of them */
const MASS=0.6;
function massMark(s,k,l){if(s.lastMass!=null&&s.years-s.lastMassY<5e6)return;s.lastMass=s.t;s.lastMassY=s.years;s.massK=1;s.massPeak=s.mx.ref;s.massP=[k,l];s.massD=1;s.mx.h.length=0;}
function massCheck(s){const M=s.mx;if(!Number.isInteger(s.t)&&!s.massD)return;let n=0;for(const a of s.agents)if(isAni(a.ph))n++;M.n=n;const h=M.h;h.push(n);if(h.length>12)h.shift();
 if(h.length>=8){let x=0;for(let i=0;i<h.length-4;i++)x+=h[i];M.ref=x/(h.length-4);if(M.ref>=30*CN&&n<M.ref*(1-MASS))massMark(s,1-n/M.ref,null);}
 if(s.massD){s.massD=0;const [k,l]=s.massP;logEv(s,'bad','Mass extinction — '+pct(k)+' of animal groups died at once'+(l==null?'':', and '+pct(l)+' of their lineages vanished')+(s.disr&&s.years-s.disr.y<=s.cfg.tick*1.5?' (cause: '+EV[s.disr.k].n+')':''),'mass');}}
// 사건 효과의 지속(e-배 감소 시간, 년). 생태계가 회복되는 데 걸리는 시간 규모에 맞췄다
E.FXTAU={dust:15,cold:2e6,heat:2e5,uv:30,mag:1e7,anox:6e5,acid:2e5,bloom:2e7,mild:1e7,evo:2e7,shield:2e7,vent:3e7};
E.FXN={dust:['Dust winter','bad'],cold:['Glacial cooling','bad'],heat:['Warming','bad'],uv:['Ozone depletion','bad'],mag:['Weakened magnetic field','bad'],anox:['Ocean anoxia','bad'],acid:['Ocean acidification','bad'],bloom:['Nutrient-rich','good'],mild:['Mild climate','good'],evo:['Evolutionary explosion','good'],shield:['Stronger radiation shielding','good'],vent:['Active vents','good']};
E.fxLeft=(k,v)=>v>0.01?E.FXTAU[k]*Math.log(v/0.01):0;
// 충돌 빈도의 시간 변화(달 크레이터 연대: Neukum 외 2001). 지금 = 1, 40억 년 전 무렵엔 훨씬 잦았습니다(상한 8배)
const bombard=age=>Math.min(8,1+15.4*Math.exp(-6.93*(age-1.07)));E.bombard=bombard;
const EV={
 impact:{n:'Major asteroid impact',d:'An 8–14 km asteroid. Much of life dies; about 15 years of dust winter (felt as a shock within one step)',kind:'bad',rate:s=>5.1*s.cfg.impact*bombard(s.starAge), // 지름 5 km 이상
  run(s,man,Dset){
   const dc=man?null:E.civDefense(s);if(dc&&dc.defense>0&&s.rng()<dc.defense){s.lastImpact={D:0,blocked:true};return dc.name+' deflected the incoming asteroid and prevented the impact';}
   // 지름 분포: 큰 것일수록 드물다(N(>D) ∝ D^-2.35, 5 km 이상)
   const D=Dset||(man?8+s.rng()*6:Math.min(60,5*Math.pow(1-s.rng()*0.9997,-1/2.35)));
   // 대기 차폐: 두꺼운 대기는 작은 소행성을 부수고 태운다(지구 ~50 m, 금성 ~1.5 km 미만). 수 km 이상은 못 막는다
   const Dc=0.05*Math.pow(s.P,0.75);
   if(D<Dc){s.lastImpact={D,blocked:true};return 'A '+D.toFixed(1)+' km asteroid broke up and burned in the thick atmosphere';}
   const De=D-0.5*Dc;
   const site=man||s.rng()<0.2,sev=0.985/(1+Math.pow(9/Math.max(0.1,De*(site?1.25:0.6)),5)); // Even at the same size, soot and sulfuric haze block sunlight for long only if the impact hits rock rich in sulfur and organic matter. Such ground covers about 13% of Earth's surface (Kaiho & Oshima 2017), and Chicxulub was one. The 5–8 km bodies of Popigai and Manicouagan caused no mass extinction
   if(De>=7||man)s.anim.push({k:'impact',c:Math.floor(s.rng()*s.W*s.H),big:De});
   const k=strike(s,sev);
   const dust=Math.min(1,Math.pow(De/10,3))*(site?1:0.5);s.fx.dust=Math.min(1,s.fx.dust+dust);s.atm.CO2+=Math.min(1e-6*De*De,s.atm.CO2); // CO₂ released as carbonate rock vaporizes (about 100 ppm at Chicxulub: Artemieva et al. 2017). It is averaged over a step of a million years, so it never more than doubles

   s.lastImpact={D,blocked:false,frac:k};
   if(!man&&D<7.5&&k<0.12)return null; // 작은 충돌은 기록하지 않습니다
   return 'A '+D.toFixed(1)+' km asteroid impact — '+pct(k)+' of populations lost'+(dust>0.35?', dust blocks the sunlight':'')+(Dc>0.3?' (the thick atmosphere softened part of the blow)':'');}},
 basalt:{n:'Flood basalt eruption',d:'Eruptions lasting hundreds of thousands of years. CO₂ surges → warming, ocean acidification',kind:'bad',rate:s=>s.live.volc*(4*(1-s.oceanFrac)/0.29+4*s.oceanFrac/0.71),/* On Earth these have erupted about once every 20–30 million years on land and as often on the sea floor, with no clear change in rate over the last 2.8 billion years (Courtillot & Renne 2003; Way et al. 2022) */
  run(s,man){const L=(1-s.oceanFrac)/0.29,lp=man?1:L/(L+s.oceanFrac/0.71+1e-9);let vc=0;const on=s.rng()<lp;for(let i=0;i<60;i++){vc=Math.min(s.H-1,Math.floor(Math.acos(1-2*s.rng())/Math.PI*s.H))*s.W+Math.floor(s.rng()*s.W);if(!s.cell.ocean[vc]===on)break;}
   const dry=!s.cell.ocean[vc],la=Math.abs(s.cell.lat[vc]),z=man?1:0.35+0.65*Math.pow(s.rng(),1.5),v=0.97/(1+Math.exp(-(z-0.74)*14)),k=strike(s,v*(dry?1:0.25),a=>s.cell.ocean[a.c]?1:0.85);/* Of about twelve land eruptions in the last 300 million years, four coincided with mass extinctions. Only when volume and rate pass a threshold does the sea turn acidic and lose oxygen. The Ontong Java Plateau, which erupted under the sea, caused an oxygen-loss event but no mass extinction (Courtillot & Renne 2003) */const wet=dry&&la<30;s.anim.push({k:'volc',c:vc});if(wet)s.bas=(s.bas||0)+0.2*z;/* Basalt is the rock on land that weathers most easily and accounts for about a third of the CO₂ consumed by silicate weathering. When it pours out onto hot, rainy land it keeps drawing down CO₂ for tens of millions of years (Dessert et al. 2003; Cox et al. 2016) */
   const hz=dry?(s.sea&&s.sea.s>0.05&&s.rng()<0.25?0.05+0.05*s.rng():0.01)*z*clamp((60-la)/30,0,1):0,veil=hz>0&&!s.evap&&s.clim.ice<0.8?E.globalClimate(Object.assign(climIn(s,s.atm.CO2,1),{dust:1-hz})):null;if(veil&&veil.ice>0.9)s.ebmT=veil.T;/* Eruptions on land lift sulfur dioxide into the stratosphere and dim the Sun with sulfate haze. An ordinary flood basalt pours out a few km³ of lava a year, so averaged over hundreds of thousands of years it blocks less than 1% of sunlight. But a quarter of the continents are underlain by sulfate rock left by evaporating seawater; when magma melts through it, sulfur rises ten- to a hundredfold and blocks 5–10% of sunlight (500 million tonnes of SO₂ cut about 12 W per m², or 5%, and the effect grows roughly with the square root of the amount). On a planet that is already cold this shock can spread ice to the equator (the Sturtian snowball and the Franklin basalts: Macdonald & Wordsworth 2017). The haze must form in the tropics to cover both hemispheres; near the poles snow and ice already reflect the light, so it does almost nothing. Under the sea the sulfur dioxide dissolves in water and no haze forms */
   s.atm.CO2+=(veil&&veil.ice>0.9?0:1)*(man?0.004:Math.min(0.0018,1.5*s.atm.CO2))*z;s.fx.acid=Math.min(1,s.fx.acid+(dry?0.8:0.4)*v);s.fx.anox=Math.min(1,s.fx.anox+(s.atm.O2>0.002&&!s.evap?0.5*v:0));s.fx.dust=Math.min(1,s.fx.dust+(dry?0.15*v:0));s.fx.heat=Math.min(1,s.fx.heat+0.4*v);return !man&&(k<0.05||k<0.08&&z<0.7)?'':'Flood basalt eruption — carbon dioxide pours out and the ocean turns acidic ('+pct(k)+' of populations lost)';}},
 methane:{n:'Methane hydrate release',d:'Methane locked in seafloor ice is released all at once, causing rapid warming',kind:'bad',rate:s=>s.oceanFrac>0.1&&!s.evap?0.06:0,
  run(s,man){const ox=s.atm.O2>1e-4;s.atm.CH4+=(man?0.002:0.0005)*s.P*(ox?0.02:1);s.atm.CO2+=(man?0.0015:Math.min(0.0006,s.atm.CO2))*(ox?1:0.3);/* In air with oxygen, methane turns into CO₂ within about ten years. Long warming comes from that CO₂ (Paleocene–Eocene Thermal Maximum, about 5°C) */s.fx.heat=Math.min(1,s.fx.heat+0.4);return 'Methane hydrate release — methane, a powerful greenhouse gas, surged into the atmosphere';}},
 grb:{n:'Gamma-ray burst',d:'A gamma-ray burst a few thousand light-years away destroys the ozone layer',kind:'bad',rate:()=>0.1,
  run(s){s.fx.uv=1;s.anim.push({k:'glow',col:'190,140,255'});updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.7);return 'Gamma-ray burst — the ozone layer is torn and UV pours in ('+pct(k)+' of populations lost)';}},
 supernova:{n:'Nearby supernova',d:'A nearby stellar explosion spikes cosmic rays and UV',kind:'bad',rate:()=>0.15,
  run(s){s.anim.push({k:'glow',col:'200,220,255'});s.fx.uv=Math.max(s.fx.uv,0.6);s.fx.mag=Math.max(s.fx.mag,0.3);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.5);return 'Nearby supernova — the sky glowed for months and radiation rose ('+pct(k)+' of populations lost)';}},
 reversal:{n:'Magnetic reversal',d:'A stretch of repeated flips with a weakened field; radiation rises',kind:'event',rate:s=>s.live.mag>0.1?0.06:0,
  run(s){s.fx.mag=1;return 'Magnetic reversal — the field briefly weakened and cosmic radiation rose';}},
 iceage:{n:'Ice age (orbital cycles)',d:'A stretch of glacial cycles paced by orbital changes; cooler for millions of years',kind:'event',rate:s=>s.p.lock>0.5?0:0.15,
  run(s){s.fx.cold=1;return 'Ice age — orbital changes cool the planet';}},
 anoxia:{n:'Ocean anoxic event',d:'Oxygen vanishes from the deep ocean, hitting aerobic marine life',kind:'bad',rate:s=>s.atm.O2>0.002&&!s.evap?0.3:0,
  run(s,man){const z=man?1:0.3+0.7*s.rng();s.fx.anox=Math.max(s.fx.anox,z);const k=strike(s,0.9*z*z,a=>s.cell.ocean[a.c]&&a.ph.aerT>0?0.7+0.5*a.ph.V.depth:0);return 'Ocean anoxic event — oxygen in the sea is running out ('+pct(k)+' of populations lost)';}},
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
 // 문명 개입(civTech 등)은 civ.js 에서 붙입니다
};
E.EV=EV;
// 개입 목록에서 뺀 사건(자연 사건으로는 그대로 일어난다). 좋은 것 3 · 나쁜 것 3 → 그 자리에 문명 개입 6개(좋은 것 3 · 나쁜 것 3)
E.EV_HIDE=['boom','comet','vent','volcano','supernova','flare'];
E.trigger=function(s,key,manual){const ev=EV[key];s.lastImpact=null;const n0=s.agents.length,txt=ev.run(s,manual);let kind=ev.kind;if(ev.kind==='bad'&&n0>0&&s.agents.length<n0*0.93)s.disr={k:key,y:s.years};if(key==='impact'&&s.lastImpact&&(s.lastImpact.blocked||s.lastImpact.frac<0.15))kind='event';if(txt){logEv(s,kind,(manual?'[Intervention] ':'')+txt);const L=s.newEv[s.newEv.length-1];if(L)L.ev=key;}updateClimate(s);return txt;};
function naturalEvents(s){
 const m=s.cfg.events==null?1:s.cfg.events;if(m<=0&&s.cfg.impact<=0)return;
 for(const key in EV){const ev=EV[key];let rate=ev.rate(s);if(!rate)continue;if(key!=='impact')rate*=m;
  const p=1-Math.exp(-rate*s.dt/1e8);if(s.rng()<p){E.trigger(s,key,false);if(s.over)return;}}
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
 const sp=newSpecies(s,null,g);const ph=pheno(g,s);grantCx(s,ph);const C=s.cell,N=s.W*s.H;
 const sc=[];for(let c=0;c<N;c++)sc.push([c,stressAt(ph,s,c,null)*(0.3+energyAt(ph,s,c))+s.rng()*0.05]);sc.sort((a,b)=>b[1]-a[1]);
 for(let k=0;k<10;k++)addAgent(s,new Float32Array(g),sp,sc[k%20][0],1.2,ph);
 countSpecies(s);return sp;}
const IEV={
 asteroid:{t:'Approaching asteroid',rate:()=>0.3,cond:()=>({}),
  text:()=>'An asteroid about 10 km across is on a collision course with the planet. If nothing is done, dust will block the sunlight and winter will last about 15 years.',
  ch:[{l:'Leave it',d:'A direct hit. Much of life dies and dust blocks the sunlight. New species may burst into the empty niches.',run:s=>EV.impact.run(s,true,10)},
      {l:'Nudge its orbit',d:'It grazes the planet at an angle. Far less damage and a much smaller dust winter.',run:s=>{const k=killWhere(s,a=>0.12*(s.cell.ocean[a.c]?0.6:1));s.fx.dust=Math.min(1,s.fx.dust+0.25);return 'The asteroid grazed past at an angle — '+pct(k)+' of populations lost';}},
      {l:'Drop it into the ocean',d:'Little dust, but giant tsunamis and steam. Shallow-sea and coastal life suffer badly; minerals are released into the sea.',run:s=>{const k=killWhere(s,a=>{const C=s.cell;return C.ocean[a.c]?(C.elev[a.c]>SHELF?0.45:0.15)*(1-0.5*a.ph.V.depth):(C.coast[a.c]?0.5:0.05);});s.fx.heat=Math.min(1,s.fx.heat+0.4);s.fx.dust=Math.min(1,s.fx.dust+0.1);for(let c=0;c<s.W*s.H;c++)if(s.cell.ocean[c])s.cell.D[c]+=0.3*s.cell.area[c];return 'The asteroid fell into the ocean and tsunamis swept the coasts — '+pct(k)+' of populations lost';}}]},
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
  text:()=>'A nearby aging giant star shows signs of an imminent explosion. It is only tens of light-years away, so cosmic rays and ultraviolet light will wear down the ozone layer.',
  ch:[{l:'Do not prepare',d:'Take the supernova\'s radiation head-on.',run:s=>EV.supernova.run(s)},
      {l:'Strengthen the magnetic field',d:'Face the explosion with a magnetic field one Earth-strength stronger. Damage is reduced.',run:s=>{s.live.mag=Math.min(5,s.live.mag+1);updateClimate(s);s.fx.uv=Math.max(s.fx.uv,0.25);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.3);return 'The strengthened magnetic field reduced the supernova damage ('+pct(k)+' of populations lost)';}},
      {l:'Shelter aquatic life in the deep',d:'Raise ocean populations\' preferred depth so water blocks the radiation. Photosynthesizers get less light.',run:s=>{const k=shiftGenes(s,a=>s.cell.ocean[a.c],[['depth',0.2]]);const t=EV.supernova.run(s);return ''+k+' ocean populations moved deeper. '+t;}}]},
 land:{t:'Life eyeing the land',rate:()=>0.6,cond:s=>{if(s.ms.lanim||s.ms.lplant||s.atm.O2<0.003)return null;let n=0;for(const a of s.agents)if(a.ph.V.habitat>0.25&&a.ph.multi>0.42)n++;return n>5?{n}:null;},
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
 tipwarn:{t:'Tipping point warning',rate:()=>1.5,cond:s=>{const T=s.tip,mc=T.cold&&!T.cold.on?E.tipMargin(T.cold):null,mh=T.hot&&!T.hot.on?E.tipMargin(T.hot,1):null;if(mc!=null&&mc<0.04)return {k:'cold'};if(mh!=null&&mh<0.04)return {k:'hot'};if(T.eux.armed&&!T.eux.on&&T.eux.D>0.7)return {k:'eux'};if(T.col.armed&&!T.col.on&&T.col.R<0.28)return {k:'col'};if(T.soil.state==='green'&&T.soil.gf<0.6*T.soil.peak)return {k:'soil'};return null;},
  text:(s,c)=>({eux:'The ocean oxygen-deficit index is approaching the threshold. Past it, hydrogen sulfide steals even more oxygen and the state sustains itself; reversing it would need far better conditions than now.',col:'The ecosystem\'s resilience is running out. If it collapses, the nutrient cycle breaks and recovery will be slow for tens of millions of years.',soil:'Vegetation on land is thinning and the soil has started to wash away. Past the threshold, it becomes a desert where plants struggle to return.',cold:'The planet is right at the edge of a snowball. Past the threshold, ice reflects sunlight and cools it further, and it will not melt even if sunlight returns to where it was.',hot:'The planet is right at the edge of a runaway greenhouse. Past the threshold, water vapour traps heat until all the oceans boil, and there is no way back.'})[c.k],
  ch:[{l:'Watch',d:'See whether nature holds on by itself. Once past the threshold, it is hard to reverse.',run:()=>'Did not intervene'},
      {l:'Reduce the cause',d:'Ocean: block nutrient inflow and add a little oxygen · Ecosystem: revive producers and decomposers · Land: hold the soil in place · Cold: warm the planet with volcanic CO₂ · Heat: halve greenhouse gases and add clouds.',cost:25,run:(s,c)=>{if(c.k==='cold'){s.atm.CO2=Math.min(s.atm.CO2+0.5*s.P,s.atm.CO2*3+2e-4);s.fx.cold=0;return 'Volcanoes released CO₂ and the planet started to warm';}if(c.k==='hot'){s.atm.CO2*=0.5;s.atm.CH4*=0.5;s.live.cloud=Math.min(1,s.live.cloud+0.1);s.fx.heat*=0.4;return 'Halved greenhouse gases and added clouds to cool the planet';}if(c.k==='eux'){s.fx.bloom=0;s.fx.heat*=0.4;s.atm.O2+=0.01;s.tip.eux.D*=0.6;return 'Blocked nutrient inflow and supplied oxygen';}if(c.k==='col'){let k=0;for(const a of s.agents)if(a.ph.wP+a.ph.wC>0.5||a.ph.detr>0.3){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}s.reg.nut=1.2;s.tip.col.R=Math.min(0.5,s.tip.col.R+0.12);return 'Revived producer and decomposer populations: '+k+'';}const C=s.cell;for(let i=0;i<C.hum.length;i++)if(!C.ocean[i])C.hum[i]=Math.min(1,C.hum[i]+0.25);s.fx.mild=Math.min(1,s.fx.mild+0.5);return 'Held the soil in place and slowed desertification';}}]},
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
 if(!force){let tot=0;for(const c of cands)tot+=c[2];const p=1-Math.exp(-tot*m*s.dt/1e8/4);if(s.rng()>p)return;}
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
 ['survive','Mass extinction survivor','Life recovers to 80% of its peak after the mass extinction',50,s=>s.lastMass!=null&&s.t-s.lastMass>20&&(s.massK?s.mx.n:s.agents.length)>=s.massPeak*0.8],
 ['snowout','Snowball escape','Life persists for over 200 Myr after becoming a snowball planet',50,s=>!!s.ms.snow&&s.years-s.ms.snow.y>2e8],
 ['alien','Outsider','An alien lineage survives for over 100 Myr',30,s=>s.alive.some(id=>{const sp=s.species[id];return sp.parent<0&&sp.id>0&&s.years-sp.bornY>1e8;})],
 ['breed','Breeder','Shifted a trait average substantially by artificial selection',30,s=>s.sel.some(se=>se.start!=null&&Math.abs((se.mean||0)-se.start)>0.15)],
 ['y10','A billion years of history','Life lasts 1 Gyr',20,s=>s.years>=1e9],
 ['y30','Three billion years of history','Life lasts 3 Gyr',40,s=>s.years>=3e9],
 ['y50','Five billion years of history','Life lasts 5 Gyr',60,s=>s.years>=5e9],
 ['civ0','Dawn of civilization','An intelligent, social species founds a civilization',80,s=>!!s.civ||!!(s.civHist&&s.civHist.length)],
 ['civ3','Industrial Revolution','A civilization reaches the Industrial Revolution',60,s=>s.civs.some(c=>c.stage>=3)||!!(s.civHist&&s.civHist.some(c=>c.stage>=3))],
 ['civ5','Space Age','A civilization goes beyond planetary orbit',100,s=>s.civs.some(c=>c.stage>=5)||!!(s.civHist&&s.civHist.some(c=>c.stage>=5))],
 ['civ6','Civilization of the stars','Reached an interstellar civilization',150,s=>!!s.civWin],
 ['civrec','From the ashes','A collapsed civilization rises again, higher than before',60,s=>s.civs.some(c=>c.recovered)],
 ['god','God of decisions','Made 5 decisions in choice events',20,s=>(s.choices||0)>=5],
];
E.ACH=ACH.map(([k,n,d,pts,f])=>({k,n,d,pts,f}));
E.RANKS=[[0,'Wandering observer'],[100,'Apprentice of evolution'],[250,'Gardener of life'],[450,'Conductor of ecosystems'],[700,'Planetary architect'],[1000,'Creator of life']];
E.rankOf=sc=>{let r=E.RANKS[0][1];for(const [m,n] of E.RANKS)if(sc>=m)r=n;return r;};
function achCheck(s){for(const a of E.ACH){if(s.ach[a.k])continue;let ok=false;try{ok=a.f(s);}catch(e){}if(ok){s.ach[a.k]={y:s.years};s.score+=a.pts;if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+Math.round(a.pts/2));logEv(s,'ach',`Achievement — ${a.n} (+${a.pts} pts${s.cfg.power?', power +'+Math.round(a.pts/2):''})`);}}}
// 시대
function eraOf(s){const A=s.agents,n=A.length;if(!n)return '';
 if(s.civ)return s.civ.name+' · '+CIV_ST[s.civ.stage].n;
 if(s.clim.ice>0.85)return 'Snowball era';
 if(s.lastMass!=null&&s.t-s.lastMass<40)return 'Recovery after mass extinction';
 let smart=0,giant=0,tree=0,land=0,multi=0,pred=0,euk=0,ox=0,chem=0;
 for(const a of A){const p=a.ph,V=p.V,l=!s.cell.ocean[a.c]&&V.habitat>HIN;if(p.neural>0.85&&V.size>0.01)smart++;if(p.euk&&p.multi>0.42){multi++;if(l){land++;if(p.wP>0.5){if(V.size>3)tree++;}else if(V.motility>0.2&&V.size>1)giant++;}}if(p.pred>0.4)pred++;if(p.euk)euk++;if(p.wP>0.4&&V.oxygenic)ox++;if(p.wC>0.5)chem++;}
 const is=(k,x,t)=>x>=(s.era===k?0.6:1)*t*n;/* an age that has begun continues even if numbers dip a little */
 if(is('Age of intelligence',smart,0.0014))return 'Age of intelligence';if(is('Age of land giants',giant,0.0014))return 'Age of land giants';
 if(is('Age of forests',tree,0.02))return 'Age of forests';if(is('Age of land life',land,0.05))return 'Age of land life';
 if(is('Age of predatory seas',Math.min(multi/2,pred),0.05))return 'Age of predatory seas';if(is('Age of multicellular life',multi,0.1))return 'Age of multicellular life';
 if(is('Age of eukaryotes',euk,0.3))return 'Age of eukaryotes';
 if(ox>0.3*n)return s.ms.goe?'Age of oxygen':'Age of cyanobacteria';
 if(chem>0.4*n)return 'Age of vent microbes';
 return 'Age of primitive microbes';}

E.eraOf=eraOf;
function funTick(s){
 if(s.anim.length>20)s.anim.splice(0,s.anim.length-20);
 if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+10*s.dt/1e8);
 if(s.t%5!==0)return;
 achCheck(s);
 const e=eraOf(s);if(e&&e!==s.era){if(e===s._eraCand){s._eraCnt++;}else{s._eraCand=e;s._eraCnt=1;}
  if(s._eraCnt>=3||!s.era){const first=!s.era;s.era=e;s.eraY=s.years;if(!first&&!s.civ)logEv(s,'era','New era — '+e);if(!s.civ){const sn=s.eraSeen||(s.eraSeen={});s.anim.push({k:'era',txt:e,re:!!sn[e]});sn[e]=1;}}}
}
E.funTick=funTick;

/* ---------- 문명 ----------
   여러 문명·분열·외교·전쟁과 '문명을 향한 진화'는 한국어·영어 공용 civ.js 에 있습니다 */
window.EVO_CIV(E,{decode,pheno,newSpecies,countSpecies,logEv,updateClimate,clamp,toReal,toNorm,GI,GENES,NG,IEV,EV,stressAt,energyAt,endosym,normShare,gdist});
const civTick=E.civTick,CIV_ST=E.CIV_ST;

/* ---------- 유전자 조작·인공 선택·이름 ---------- */
E.editSpecies=function(s,spId,g,mode){
 g=normShare(new Float32Array(g));const sp=s.species[spId];const mem=s.agents.filter(a=>a.sp===spId);if(!mem.length)return null;
 let target=sp,list=mem;
 if(mode==='split'){list=mem.filter((_,i)=>i%2===0);target=newSpecies(s,sp,g,(E.spName(sp)+' (edited)').slice(0,40));}
 else{sp.ref=new Float32Array(g);const V=decode(g);sp.desc=E.describe(V);sp.kind=E.kindOf(V);sp.edited=true;}
 for(const a of list){a.g=new Float32Array(g);a.sp=target.id;a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;}grantCx(s,list[0].ph);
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
E.damOK=sp=>{const V=decode(sp.ref);return E.kindOf(V)==='plant'&&V.habitat>HIN;};
E.damAlive=s=>{const d=s.dam;if(!d)return false;const sp=s.species[d.sp];return !!sp&&sp.died<0&&E.damName(E.spName(sp));};
function damHold(s,k,on){const d=s.dam;if(!d)return;d.h=d.h||{};if(on&&!d.h[k])logEv(s,'tip',"[Caution] Values have crossed the @@ tipping point. The Forest God Dam is holding it back, but if Dam disappears it may tip at once".replace('@@',{"soil":"desertification","eux":"ocean euxinia","col":"ecosystem collapse"}[k]),'dam_hold');d.h[k]=!!on;}
E.rename=function(s,spId,name){const sp=s.species[spId];const nm=(name||'').trim().slice(0,40);if(nm&&E.damName(nm)&&!E.damOK(sp))return 'blocked'; // 숲의 이름은 육상 식물에만
 sp.custom=nm||null;
 if(nm&&sp.died<0&&E.damName(nm)&&E.damOK(sp)&&!(E.damAlive(s)&&s.dam.sp===spId)){const first=!s.ms.damgod;s.dam={sp:spId,y:s.years,h:{}};if(first)s.ms.damgod={t:s.t,y:s.years};logEv(s,'big',first?"Secret milestone — Birth of the Forest God: a plant that took the forest's name has awakened. While this species lives, desertification, ocean euxinia and ecosystem collapse will not cross their thresholds":"The Forest God Dam has awakened again — while this species lives, desertification, ocean euxinia and ecosystem collapse will not cross their thresholds",'damgod');return 'dam';}
 return null;};

/* ---------- 티핑포인트 ----------
 양의 되먹임이 있는 상태는 문턱을 넘으면 스스로 굴러가고, 되돌리려면 넘어간 문턱보다 훨씬 좋은 조건이 필요하다(이력 현상). */
E.TIP={soilVc:0.4,soilG:1e7,soilE:1e6,euxOn:1,euxOff:0.8,colOn:0.2,colOff:0.45,goe:0.001};
/* ---------- 온도 티핑포인트 ----------
 지금 대기에서 햇빛만 조금씩 줄이거나 늘려 기후 모형을 다시 풀어, 눈덩이(추운 쪽)와 폭주 온실(더운 쪽)로 넘어가는 햇빛 세기를 찾습니다.
 cold.S·hot.S는 문턱의 햇빛(지구=1, 없으면 0), cold.T·hot.T는 넘어가기 직전의 평균 기온, cold.melt는 얼어붙은 뒤 다시 녹는 햇빛입니다. */
const iceUp=0.85,iceDn=0.5; // 얼음 면적이 85%를 넘으면 눈덩이, 50% 아래로 내려오면 녹은 것으로 봅니다
function tipEdge(s,fs,hit){const base=climIn(s,s.atm.CO2,1),S0=s.S,at=(f,T)=>E.globalClimate(Object.assign({},base,{S:S0*f,T}));
 let f0=1,r0={T:base.T,Ts:s.clim.TsBase};
 for(const f of fs){const r=at(f,r0.T);if(!hit(r)){f0=f;r0=r;continue;}
  let a=f0,b=f;for(let i=0;i<5;i++){const m=(a+b)/2,q=at(m,r0.T);if(hit(q))b=m;else{a=m;r0=q;}}
  return {S:S0*(a+b)/2,T:r0.Ts};}
 return {S:0,T:0};}
const TF={dn:[0.97,0.93,0.88,0.82,0.74,0.64,0.52,0.4],up:[1.03,1.08,1.14,1.22,1.34,1.5,1.75,2.1,2.5]};
function tempTip(s){const c=s.tip.cold,h=s.tip.hot;c.ok=h.ok=!s.evap&&s.oceanFrac>0.02;if(!c.ok||c.on)c.S=0;if(!h.ok)h.S=0;if(!c.ok)return;
 const frozen=r=>r.ice>iceUp,boil=r=>r.runaway;
 if(c.on){const m=tipEdge(s,TF.up,r=>r.ice<iceDn||boil(r));c.melt=m.S;}
 else{const r=tipEdge(s,TF.dn,frozen);c.S=r.S;c.T=r.T;}
 const r=tipEdge(s,TF.up,boil);h.S=r.S;h.T=r.T;}
function tempTick(s){const T=s.tip,c=T.cold,h=T.hot;const ice=s.clim.ice;
 c.Ts=h.Ts=s.clim.TsBase;c.now=h.now=s.S;s.reg.wr=s.b.F>0?s.b.W/Math.max(0.05*degas(s),s.b.F):1;h.moist=s.moist;
 let re=false;
 if(!c.on&&ice>iceUp&&!s.evap){zoom(s,1000);c.on=true;c.y=s.years;c.n++;c.w=0;re=true;if(!s.ms.snow)s.ms.snow={t:s.t,y:s.years};logEv(s,'tip','Tipping point: snowball planet — ice kept reflecting sunlight and cooling the planet further until most of the surface froze','snow');}
 else if(c.on&&(ice<iceDn||s.evap)){zoom(s,1000);c.on=false;c.y=s.years;re=true;if(!s.evap)logEv(s,'good','The snowball has melted — built-up greenhouse gas and sunlight overcame the ice, and the seas opened again');}
 if(!h.on&&s.evap){h.on=true;h.y=s.years;re=true;}
 const k=[s.S,s.atm.CO2,s.atm.CH4,s.P,1+s.live.cloud],q=c.k;
 const mv=q?Math.max(...k.map((v,i)=>Math.abs(Math.log(Math.max(1e-9,v)/Math.max(1e-9,q[i])))/[0.002,0.05,0.2,0.02,0.01][i])):1e9; // how far conditions moved since the last probe
 if(re||(s.t%10===0&&mv>1)||(s.t%3===0&&mv>4)){tempTip(s);c.k=k;}
 for(const [o,m,txt] of [[c,E.tipMargin(c),'The snowball threshold is near — if sunlight drops by just @@% or greenhouse gases fall further, ice will spread on its own and freeze the planet'],[h,E.tipMargin(h,1),'The runaway greenhouse threshold is near — if sunlight rises by just @@% or greenhouse gases build up further, water vapour will trap heat and boil the oceans']]){if(m==null||o.on)continue;
  if(m<0.03&&!o.w&&s.t>0){o.w=1;logEv(s,'bad',txt.replace('@@',(m*100).toFixed(1)),'tipnear');}else if(m>0.06)o.w=0;}
}
// 문턱까지 남은 햇빛의 비율(0.05 = 5%만 바뀌면 넘어감). 문턱이 아주 멀면 null
E.tipMargin=(o,hot)=>o.S>0&&o.now>0?Math.max(0,(o.S/o.now-1)*(hot?1:-1)):null;
function tipTick(s,lfill,tk){const C=s.cell,N=s.W*s.H,dt=s.dt,T=s.tip,TP=E.TIP;
 const dam=E.damAlive(s);if(s.dam&&!dam&&!s.dam.gone){s.dam.gone=true;s.dam.h={};const dsp=s.species[s.dam.sp];logEv(s,'bad',dsp&&dsp.died>=0?"The Forest God Dam has gone extinct — its protection against tipping points has ended":"The Forest God has lost its name — its protection against tipping points has ended",'damgone');}
 // ① 토양–식생: 식물이 흙을 만들고, 흙이 식물을 키운다. 식생이 문턱 아래로 줄면 흙이 씻겨 나간다
 const g=dt/TP.soilG,e=dt/TP.soilE;let hm=0,la=0,gr=0;
 for(let c=0;c<N;c++){if(C.ocean[c])continue;const v=lfill[c];/* Share covered by leaves */let S=C.hum[c];
  S=v>0.03?(S+g*v)/(1+g*v+e*Math.max(0,1-v/TP.soilVc)):S/(1+e);C.hum[c]=S;const ar=C.area[c];hm+=S*ar;la+=ar;if(S>0.4)gr+=ar;}
 s.humMean=la?hm/la:0;const so=T.soil;so.gf=la?gr/la:0;so.peak=Math.max(so.peak*Math.exp(-dt/3e8),so.gf);
 const dwell=so.y==null||s.years-so.y>1e8; // 짧은 출렁임은 상태 전환으로 치지 않는다
 if(so.state!=='green'&&so.gf>0.25&&(so.state==='none'||(so.gf>0.8*so.peak&&dwell))){if(so.state==='desert'){logEv(s,'good','Soil and vegetation recovered — desertification reversed');}else logEv(s,'tip','Tipping point: land greening — plants and soil now sustain each other. Faster weathering lowers CO₂ and cools the planet','tip_green');so.state='green';so.y=s.years;}
 else if(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25&&dwell){if(dam)damHold(s,'soil',true);else{so.state='desert';so.y=s.years;so.n++;logEv(s,'tip','Tipping point: desertification — as vegetation collapsed, the soil washed away and plants struggle to return','tip_desert');}}
 if(dam&&!(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25))damHold(s,'soil',false);
 // ② 해양 황화: 산소 공급보다 소비(영양분·수온)가 커지면 황산염 환원균이 황화수소를 뿜고, 그것이 산소를 더 빼앗는다
 s.Tbase+=(s.clim.Ts-s.Tbase)*(1-Math.exp(-dt/5e7));
 const eu=T.eux,sr=s.seaR,D=sr?0.5*sr.nw/Math.max(1e-4,sr.ox):0;eu.D+=(D-eu.D)*Math.min(1,dt/1e6*0.5); // Oxygen used by life in mid-depth water ÷ oxygen dissolving in. Above 1 the oxygen runs out. Oxygen-free sediment lets phosphorus go, so the feedback arises by itself inside the ocean chemistry (Watson et al. 2017)
 if(s.atm.O2<0.006&&eu.armed){eu.armed=false;eu.on=false;} // 산소가 원생누대 수준으로 돌아가면 '무너질 산소 바다'가 더는 없습니다
 if(sr&&sr.fD<0.2&&eu.D<0.8)eu.armed=true; // Only after oxygen has spread to the deep ocean can an 'oxygenated ocean' collapse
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
E.tipRisk=function(s){const T=s.tip,TP=E.TIP;const dh=E.damAlive(s)&&s.dam.h||{};
 const tm=(o,h)=>{const m=o&&!o.on?E.tipMargin(o,h):null;return m==null?0:Math.max(0,1-m/0.12);};return {
 cold:{v:tm(T.cold),on:!!(T.cold&&T.cold.on)},
 hot:{v:T.hot&&T.hot.on?1:Math.max(tm(T.hot,1),Math.min(1,T.hot&&T.hot.moist||0)),on:!!(T.hot&&T.hot.on)},
 goe:{v:T.goe.done?1:Math.min(1,oxW(s)/TP.goe),on:T.goe.done},
 soil:{held:!!dh.soil,v:T.soil.state==='green'?Math.max(0,1-(T.soil.gf/Math.max(1e-6,T.soil.peak)-0.45)/0.55):0,on:T.soil.state==='desert'},
 eux:{held:!!dh.eux,v:T.eux.armed?Math.min(1.5,T.eux.D/(T.eux.on?TP.euxOff:TP.euxOn)):0,on:T.eux.on},
 col:{held:!!dh.col,v:T.col.armed?Math.min(1.5,TP.colOn/Math.max(0.01,T.col.R)):0,on:T.col.on}};};
/* ---------- 생태계 분석 ----------
 영양 단계(TL): 생산자=1, 분해자=2(죽은 유기물이 1단계), 포식자=1+먹이의 평균 TL(최근 실제로 먹은 양으로 가중).
 혼합영양은 에너지를 얻는 비율대로 섞는다. 다양성은 섀넌 지수 H=-Σp·ln p, 균등도 J=H/ln S. */
E.ROLES={prodP:['Photosynthetic producer','#7ddc6a'],prodC:['Chemosynthetic producer','#ffb36b'],mix:['Mixotroph','#c9d36b'],dec:['Decomposer','#b48a6a'],cons:['Primary consumer','#6cc6ff'],top:['Predator (secondary consumer or higher)','#ff6b8a']};
let ecIx=new Int32Array(1024);
E.ecology=function(s){
 const A=s.agents,C=s.cell,n=A.length,M={},ids=[];let tot=0,totB=0,totV=0;const hab={deep:0,shallow:0,land:0};
 if(ecIx.length<s.species.length)ecIx=new Int32Array(s.species.length*2);
 for(let i=0;i<n;i++){const k=A[i].sp;if(!ecIx[k]){ecIx[k]=1;ids.push(k);}}ids.sort((a,b)=>a-b);
 const m0=ids.length,cn=new Uint32Array(m0),cb=new Float64Array(m0),cP=new Float64Array(m0),cC=new Float64Array(m0),cH=new Float64Array(m0),cA=new Float64Array(m0),cS=new Float64Array(m0),cV=new Float64Array(m0);
 for(let i=0;i<m0;i++)ecIx[ids[i]]=i+1;
 for(let i=0;i<n;i++){const a=A[i],Q=a.ph.q,k=ecIx[a.sp]-1,b=Math.max(0.05,a.B)*Q[61],v=b*Q[61]/* biomass shown on screen: large bodies hold energy for longer, so the same energy flow carries more mass (metabolic theory: Brown et al. 2004). That is why trees make up most of the biomass on Earth (Bar-On et al. 2018) */;
  cn[k]++;cb[k]+=b;cP[k]+=b*Q[29];cC[k]+=b*Q[30];cH[k]+=b*Q[31];cA[k]+=b*Q[63];cS[k]+=Q[62];cV[k]+=v;tot++;totB+=b;totV+=v;
  if(!C.ocean[a.c])hab.land+=v;else if(C.elev[a.c]>SHELF)hab.shallow+=v;else hab.deep+=v;}
 const L=[];for(let i=0;i<m0;i++){const id=ids[i],b=cb[i],wH=cH[i]/b;L.push(M[id]={id,n:cn[i],bio:cV[i],w:b,wP:cP[i]/b,wC:cC[i]/b,wH,ag:cA[i]/b,size:Math.pow(10,cS[i]/cn[i]),TL:1+wH,fl:s.species[id].fl||{},dt:s.species[id].dt||0});}
 // 먹이 관계를 (먹이 자리, 양)으로 펴 두고 영양 단계를 되풀이해 풉니다
 const FP=[],FW2=[],FS=new Uint32Array(m0+1);for(let i=0;i<m0;i++){const fl=L[i].fl;for(const k in fl){const q=ecIx[+k]-1;if(q>=0){FP.push(q);FW2.push(fl[k]);}}FS[i+1]=FP.length;}
 for(let it=0;it<8;it++)for(let i=0;i<m0;i++){const m=L[i];let w=m.dt,t=m.dt;for(let k=FS[i],e=FS[i+1];k<e;k++){w+=FW2[k];t+=FW2[k]*L[FP[k]].TL;}
  m.TL=m.wP+m.wC+m.wH*(1+(w>0?t/w:1));} // Trophic level = 1 + the mean trophic level of what was actually eaten. Dead organic matter counts as 1
 for(let i=0;i<m0;i++)ecIx[ids[i]]=0;
 const links=[];let H=0,mTL=0,xTL=1;const R0=()=>({prodP:0,prodC:0,mix:0,dec:0,cons:0,top:0}),fr=R0(),nr=R0(),fg=R0(),ng=R0();
 for(const m of L){const p=m.n/tot;H-=p*Math.log(p);mTL+=m.TL*m.w/totB;if(m.n>=2&&m.TL>xTL)xTL=m.TL;
  const b=m.wP>=0.5?'prodP':m.wC>=0.5?'prodC':m.wH>=0.5?(m.ag>0.45?(m.TL>=2.5?'top':'cons'):'dec'):'mix';fg[b]+=m.w/totB;ng[b]++;let w=m.dt;for(const k in m.fl)if(M[k])w+=m.fl[k];const det=w>0?m.dt/w:m.ag>0.45?0:1;/* the role follows what was actually eaten: more than half dead organic matter means decomposer */
  m.role=m.wH>=0.5&&m.wP<0.5&&m.wC<0.5?(det>=0.5?'dec':m.TL>=2.5?'top':'cons'):b;fr[m.role]+=m.bio/totV;nr[m.role]++;m.prey=0;m.preds=0;}
 let fsum=0;for(const m of L)for(const k in m.fl){if(!M[k])continue;links.push([+k,m.id,m.fl[k]]);fsum+=m.fl[k];M[k].preds++;m.prey++;}
 const S=L.length,J=S>1?H/Math.log(S):0;const conn=S>0?links.filter(l=>l[2]>fsum*0.002).length/S:0; // 연결 밀도: 종 하나당 평균 먹이 관계 수
 // 핵심종: 먹이 관계로 이어진 종이 많은데 생물량은 적은 종(사라지면 영향이 몸집보다 크다)
 for(const m of L){const deg=m.prey+m.preds;m.key=deg*(m.TL-0.5)/Math.sqrt(Math.max(0.002,m.w/totB));}
 const key=L.filter(m=>m.prey+m.preds>=3).sort((a,b)=>b.key-a.key).slice(0,3).map(m=>m.id);
 // 안정성: 기능 그룹마다 같은 일을 하는 종이 여럿 있을수록(중복성), 고를수록, 먹이 관계가 촘촘할수록 높다
 const groups=Object.values(ng).filter(v=>v>0).length;let red=0;for(const k in ng)if(ng[k]>0)red+=Math.min(1,Math.log(1+ng[k])/Math.log(6))*(fg[k]>0.02?1:0.3);
 const stab=S<2?0:Math.min(1,0.45*red/Math.max(1,groups)+0.35*J+0.2*Math.min(1,conn/3))*Math.min(1,S/8);
 return {sp:M,list:L,links,H,J,S,mTL,xTL,conn,fr,nr,fg,hab:{deep:hab.deep/totV||0,shallow:hab.shallow/totV||0,land:hab.land/totV||0},key,stab,totB:totV,fsum};
};
/* ---------- 기록 ---------- */
function record(s,fine){
 const A=s.agents,n=A.length;const mean=new Float32Array(NG),sd=new Float32Array(NG);
 let bio=0,fP=0,fC=0,fH=0,land=0;
 for(const a of A){bio+=a.B;fP+=a.B*a.ph.wP;fC+=a.B*a.ph.wC;fH+=a.B*a.ph.wH;if(!s.cell.ocean[a.c])land++;const g=a.g;for(let i=0;i<NG;i++)mean[i]+=g[i];}
 if(n){for(let i=0;i<NG;i++)mean[i]/=n;for(const a of A){const g=a.g;for(let i=0;i<NG;i++){const d=g[i]-mean[i];sd[i]+=d*d;}}for(let i=0;i<NG;i++)sd[i]=Math.sqrt(sd[i]/n);}
 const ec=E.ecology(s);s.eco=ec;
 s.hist.push({t:s.t,y:s.years,T:s.clim.Ts,O2:s.atm.O2,CO2:s.atm.CO2,CH4:s.atm.CH4,P:s.P,n,sp:s.alive.length,bio,fP:bio?fP/bio:0,fC:bio?fC/bio:0,fH:bio?fH/bio:0,land:n?land/n:0,mean,sd,L:s.star.L,H:ec.H,J:ec.J,mTL:ec.mTL,xTL:ec.xTL,conn:ec.conn,prd:ec.fr.top+ec.fr.cons,dec:ec.fr.dec,stab:ec.stab,hum:s.humMean,res:s.tip.col.R,eux:Math.min(3,s.tip.eux.D),rec:s.reg.rec});
 if(fine)return;for(const id of s.alive){const sp=s.species[id];if(sp.dt)sp.dt*=0.55;if(sp.fl)for(const k in sp.fl){sp.fl[k]*=0.55;if(sp.fl[k]<0.02||s.species[k].died>=0)delete sp.fl[k];}}
 for(const id of s.alive){const sp=s.species[id];sp.h.push(s.years,sp.n);if(sp.h.length>800){const h=[];for(let i=0;i<sp.h.length;i+=4){h.push(sp.h[i],sp.h[i+1]);}sp.h=h;}}
 if(s.hist.length>1200){s.hist=s.hist.filter((_,i)=>i%2===0);s.histEvery*=2;}
}
function milestones(s){
 const m=s.ms;const A=s.agents;if(s.t%5!==0||!A.length)return;
 const once=(k,txt,kind)=>{if(!m[k]){m[k]={t:s.t,y:s.years};logEv(s,kind||'ms',txt,k);}};
 let multi=0,pred=0,oxy=0,land=0,big=0,smart=0,endo=0,sex=0,euk=0,lplant=0,lanim=0;
 for(const a of A){const p=a.ph,V=p.V;if(p.euk)euk++;if(p.multi>0.5&&V.size>1e-4)multi++;if(p.pred>0.4)pred++;if(p.wP>0.4&&V.oxygenic)oxy++;if(!s.cell.ocean[a.c]){land++;if(V.habitat>HIN&&p.multi>0.5){if(p.wP>0.5&&V.size>0.01)lplant++;else if(p.wP<0.3&&V.motility>0.2)lanim++;}}if(V.size>1)big++;if(p.neural>0.85&&V.size>0.01)smart++;if(p.thermo>0.6)endo++;if(p.sex)sex++;}
 const n=A.length,th=Math.max(3,n*0.01);
 if(euk>th)once('euk','Eukaryotes appear — complex cells with a nucleus spread');
 if(oxy>th)once('oxy','Oxygenic photosynthesizers began to spread');
 if(s.atm.O2>0.002)once('goe','Great Oxidation Event — atmospheric oxygen passed 2 mbar (1% of today)','big');
 if(s.atm.O2>0.1)once('o2hi','Oxygen reached half of present-day Earth (0.1 bar)');
 if(pred>th)once('pred','The first predator appears — eating and being eaten begins');
 if(sex>th)once('sex','Sexual reproduction spread widely');
 if(multi>th)once('multi','Multicellular life appears','big');
 if(land>th)once('land','Life climbed onto land','big');
 if(lplant>th)once('lplant','Land plants begin to cover the ground','big');
 if(lanim>=5)once('lanim','Animals have left the water and settled on land');
 if(big>th)once('big','Large organisms over 1 m long appear');
 if(endo>=5)once('endo','Warm-blooded organisms that regulate their own temperature appear');
 if(smart>=3)once('smart','Intelligent life with an advanced nervous system appears','big');
 if(s.alive.length>=50)once('div50','Species diversity passed 50');
 if(s.alive.length>=200)once('div200','Species diversity passed 200');
 if(s.clim.ice>0.85)once('snow','Snowball planet — most of the surface froze','bad');
 s.recentPeak=Math.max(s.recentPeak*0.995,n);
 if(n<s.recentPeak*0.45&&s.recentPeak>60&&(!s.lastMass||s.t-s.lastMass>60)){s.lastMass=s.t;s.lastMassY=s.years;s.massK=0;s.massPeak=s.recentPeak;logEv(s,'bad','Mass extinction — populations fell to '+Math.round(n/s.recentPeak*100)+'% of their recent peak','mass');s.recentPeak=n;}
}

/* ---------- 미리보기 진단 ---------- */
E.diagnose=function(cfg){
 const s=E.init(Object.assign({},cfg,{sim:Object.assign({},cfg.sim,{seeds:1})}),{noLife:true});
 const g=normShare(new Float32Array(cfg.genome));
 const ph=pheno(g,s);const C=s.cell,N=s.W*s.H;
 let best=-1,bv=-1,via=0;for(let c=0;c<N;c++){const v=stressAt(ph,s,c,null);const e=energyAt(ph,s,c);const sc=v*Math.min(1,e*3);if(sc>bv){bv=sc;best=c;via=v;}}
 const parts={};stressAt(ph,s,best,parts);
 const e=energyAt(ph,s,best);
 yields(s.rad.o2a);
 const C2=s.cell,oc=C2.ocean[best];const lp=oc?C2.light[best]*aqL(s,ph)*(C2.ice[best]?iceL(C2.T[best]):1)+ventIR(s,ph,best):C2.light[best]*s.pig.land[ph.pig]*(ph.pigF==null?1:ph.pigF);
 const co2f=oc?co2Sea(s):co2Land(s);const eff=ph.wP*Math.min(lp,0.5*C2.area[best]*1.6)*(0.3+0.7*ph.V.oxygenic)*co2f*LUX*YL[ph.aerT]+ph.wC*C2.chem[best]*(oc?0.3+0.7*ph.V.depth:0.5)*0.75*LUX*YC[ph.aerT]+ph.wH*0.03*YF[ph.aerT];
 const net=eff*0.7*ph.gainMul*via-ph.cost-0.02;
 let viable=0;for(let c=0;c<N;c++)if(stressAt(ph,s,c,null)>0.5&&energyAt(ph,s,c)>0.05)viable+=C.area[c];
 return {s,ph,best,via,parts,net,energy:e,viable:viable/s.areaTot,place:placeName(s,best)};
};
// 시드 시험: 같은 설정으로 처음 몇 단계를 미리 돌려 본다(결정적이라 실제 실행과 같다)
E.trySeed=function(cfg,seed,T){const c=Object.assign({},cfg,{sim:Object.assign({},cfg.sim,{seed})});const s=E.init(c);s.noInteract=true;
 for(let i=0;i<T&&!s.over&&(i<10||s.agents.length<E.SEED_OK);i++){E.step(s);if(s.pending){s.pending=null;}}
 return {seed,n:s.agents.length,sp:s.alive.length,t:s.t,dead:s.over?s.over.text:null};};E.SEED_OK=100; // once a seed has this many populations, life has taken hold; every seed that got this far was still alive 150 Myr later (checked with 16 seeds)
E.seedTicks=tick=>Math.max(30,Math.min(150,Math.floor(3.9e8/tick)));
E.fmtYears=function(y){if(EN){const a=Math.abs(y);if(a<1e4)return Math.round(y).toLocaleString('en-US')+' yr';if(a<1e6){const v=y/1e3;return (Math.abs(v)<100?v.toFixed(1):Math.round(v))+' kyr';}if(a<1e9){const v=y/1e6;return (Math.abs(v)<10?v.toFixed(2):Math.abs(v)<100?v.toFixed(1):Math.round(v))+' Myr';}const v=y/1e9;return (Math.abs(v)<10?v.toFixed(2):v.toFixed(1))+' Gyr';}
 if(y<1e4)return Math.round(y)+' yr';if(y<1e8){const v=y/1e4;return (v<10?v.toFixed(1):Math.round(v).toLocaleString())+' ×10⁴ yr';}const v=y/1e8;return (v<10?v.toFixed(2):v<100?v.toFixed(1):Math.round(v))+' ×10⁸ yr';};

window.EVO=E;
})();
