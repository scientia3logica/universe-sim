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
const REPRO=['이분법(분열)','출아','포자','단위생식','체외수정','체내수정','자웅동체'];
const REPRO_D=['세포가 둘로 갈라집니다. 작은 생물에게 가장 빠릅니다','몸 일부가 떨어져 나와 새 개체가 됩니다','단단한 포자를 퍼뜨립니다. 멀리 퍼지고 휴면에 강합니다','수컷 없이 암컷 혼자 알을 낳습니다','물속에 정자와 알을 뿌립니다. 많이 낳지만 물이 있어야 합니다','몸 안에서 수정합니다. 육지에서도 되고 새끼가 잘 삽니다','한 몸에 암수가 함께 있어 짝 찾기가 쉽습니다'];
E.REPRO=REPRO;E.REPRO_D=REPRO_D;
const GENES=[
 {k:'photo',n:'광합성',c:'m',def:.45,share:1,d:'빛으로 양분을 만드는 비중',x:[['pigment','색소 파장이 별빛과 맞아야 효율이 납니다'],['depth','깊을수록 빛이 줄어듭니다'],['oxygenic','산소 발생형이면 효율↑, 대기에 산소가 쌓입니다'],['planet.co2','CO₂가 부족하면 광합성이 멈춥니다'],['star.mass','어두운 적색왜성일수록 빛이 약합니다']]},
 {k:'chemo',n:'화학합성',c:'m',def:.3,share:1,d:'열수구의 수소·황화수소·철을 산화시켜 에너지를 얻는 비중',x:[['depth','깊은 열수구일수록 화학에너지↑'],['planet.volc','화산·지각 활동이 열수구 에너지의 원천'],['star.metal','금속 함량이 높으면 화학 영양분↑']]},
 {k:'hetero',n:'섭취(종속영양)',c:'m',def:.25,share:1,d:'다른 생물이나 사체를 먹어 에너지를 얻는 비중',x:[['aggress','포식성이 높으면 사냥, 낮으면 사체 분해'],['motility','사냥에는 운동성·감각이 필요'],['aerobic','산소 호흡이면 먹이에서 에너지를 더 뽑아냅니다']]},
 {k:'oxygenic',n:'광합성 방식',c:'m',opt:['비산소형','산소 발생형'],def:0,d:'비산소형은 황화수소 등을 쓰는 원시 광합성, 산소 발생형은 물을 쪼개 산소를 내놓는 광합성(효율↑)',x:[['planet.o2','대기 산소를 늘립니다 → 오존층 → 자외선↓'],['o2tol','자기가 만든 산소에 중독되지 않으려면 내성 필요'],['planet.ch4','산소가 메탄을 파괴해 행성이 식을 수 있습니다']]},
 {k:'pigment',n:'색소 흡수 파장',c:'m',min:380,max:1100,u:'nm',def:700,d:'광합성 색소가 가장 잘 흡수하는 파장',x:[['star.mass','별의 표면 온도가 빛의 색을 정합니다(빈의 법칙)'],['depth','물은 붉은빛·적외선을 먼저 흡수합니다'],['habitat','육지에서는 물의 흡수가 없습니다']]},
 {k:'aerobic',n:'호흡 방식',c:'m',opt:['혐기성','통성 혐기성','호기성'],vals:[0,.55,1],def:0,d:'혐기성은 산소 없이, 통성은 산소가 있으면 쓰고 없으면 안 쓰며, 호기성은 산소로 에너지를 2배 이상 얻습니다',x:[['planet.o2','대기 산소가 있어야 이득'],['size','큰 몸은 호기성이 필요'],['o2tol','혐기성에게 산소는 독']]},
 {k:'o2tol',n:'산소 독성 내성',c:'m',def:.15,d:'활성산소를 없애는 효소(SOD·카탈레이스)',x:[['planet.o2','산소가 많을수록 중요'],['aerobic','호기성이면 거의 필요 없습니다']]},
 {k:'growth',n:'성장 속도',c:'m',def:.6,d:'양분을 빨리 흡수해 빨리 번식하지만 유지비가 큽니다',x:[['fecund','번식이 잦아집니다'],['ttol','둘 다 유지비를 올립니다']]},
 {k:'storage',n:'에너지 저장',c:'m',def:.2,d:'지방·녹말로 굶주림을 버티는 능력',x:[['dormancy','함께 혹독한 시기를 버팁니다'],['size','큰 몸일수록 저장 공간↑']]},
 {k:'topt',n:'최적 온도',c:'t',min:220,max:400,u:'K',def:303,d:'효소가 가장 잘 작동하는 체온',x:[['ttol','최적에서 벗어나도 버티는 폭'],['thermo','항온성이면 바깥 온도 영향↓'],['depth','깊은 물은 온도가 안정적이고, 열수구 주변은 뜨겁습니다'],['planet.co2','온실기체가 행성 온도를 정합니다']]},
 {k:'ttol',n:'온도 내성 폭',c:'t',min:3,max:60,u:'K',def:20,d:'최적 온도에서 벗어나도 견디는 범위. 넓을수록 유지비가 듭니다',x:[['topt','최적 온도 주변의 허용 범위'],['planet.tilt','계절이 클수록 넓은 내성이 필요'],['planet.ecc','이심률이 크면 일 년 내 온도 변화↑']]},
 {k:'phopt',n:'최적 pH',c:'t',min:1,max:13,def:7,d:'산성(낮음)~염기성(높음) 중 가장 편한 환경',x:[['planet.ph','바다 pH와 맞아야 합니다'],['habitat','육지 토양 pH는 5~9']]},
 {k:'saltopt',n:'최적 염도',c:'t',min:0,max:250,u:'‰',def:35,d:'몸속 삼투압과 맞는 바깥 염도',x:[['planet.salinity','바다 염도와 맞아야 합니다'],['habitat','육지·민물은 염도가 낮습니다(해안은 중간)']]},
 {k:'radres',n:'방사선 내성',c:'t',def:.4,d:'자외선·우주선으로 망가진 DNA를 고치는 능력',x:[['planet.mag','자기장이 약하면 입자 방사선↑'],['planet.o2','산소 → 오존층이 자외선을 막습니다'],['depth','물이 자외선을 막습니다'],['armor','외피도 자외선을 막습니다']]},
 {k:'depth',n:'수심 선호',c:'t',def:.15,d:'0은 수면, 1은 깊은 바닥',x:[['photo','깊을수록 빛↓'],['chemo','깊을수록 화학에너지↑'],['radres','깊을수록 자외선↓'],['topt','깊은 물은 계절 변화가 작습니다']]},
 {k:'habitat',n:'육상 적응',c:'t',def:0,d:'건조를 막는 표피·호흡 기관. 0은 완전 수생, 1은 완전 육상. 해안은 반쯤 적응해도 살 수 있습니다',x:[['planet.ocean','육지가 있어야 진출할 수 있습니다'],['skeleton','육지에서 크려면 골격 필요'],['planet.o2','오존층이 생기면 육상 자외선↓'],['repro','체외수정은 육지에서 실패합니다']]},
 {k:'dormancy',n:'휴면 능력',c:'t',def:.3,d:'나쁜 환경에서 대사를 멈추고 버팁니다. 대신 성장이 느립니다',x:[['repro','포자 생식이면 휴면 능력↑'],['growth','휴면 중엔 성장이 느립니다']]},
 {k:'size',n:'몸 크기',c:'b',min:1e-6,max:30,log:1,u:'m',def:1.5e-6,d:'클수록 세대가 길어 진화가 느립니다',x:[['multicell','0.1 mm 이상은 다세포성이 필요'],['cell','원핵형은 약 20 µm가 한계'],['aerobic','큰 몸은 산소 호흡이 필요'],['skeleton','육지에서 크면 골격 필요(중력)'],['planet.mass','행성 중력이 강할수록 더 튼튼해야'],['maturity','클수록 세대가 깁니다']]},
 {k:'cell',n:'세포 구조',c:'b',opt:['원핵형(세균형)','진핵형'],def:0,d:'원핵형은 단순하고 빨리 불어나며, 진핵형은 핵과 세포소기관이 있어 크고 복잡한 몸을 만들 수 있습니다',x:[['multicell','원핵형은 군체 수준(35%)까지만'],['size','원핵형은 20 µm를 넘기 어렵습니다'],['growth','원핵형이 더 빨리 증식합니다']]},
 {k:'multicell',n:'다세포성',c:'b',def:0,d:'세포가 모여 역할을 나누는 정도',x:[['cell','진핵형이어야 진짜 다세포가 가능'],['size','큰 몸의 전제'],['neural','신경계의 전제']]},
 {k:'skeleton',n:'골격',c:'b',opt:['없음','정수압 골격','외골격','내골격'],vals:[0,.22,.5,.9],def:0,d:'정수압 골격은 물주머니(지렁이), 외골격은 껍데기 갑옷(곤충·게), 내골격은 뼈(척추동물)',x:[['size','육지 대형화의 조건'],['planet.mass','중력↑ → 더 강한 골격 필요'],['armor','외골격은 방어를 겸하지만 1 m 이상은 어렵습니다']]},
 {k:'armor',n:'외피·껍질',c:'b',def:.1,d:'세포벽·껍데기·갑옷',x:[['aggress','포식자로부터 몸을 지킵니다'],['radres','자외선 차단'],['motility','무거우면 비용↑']]},
 {k:'motility',n:'운동성',c:'b',def:.2,d:'편모 → 지느러미 → 다리',x:[['sensing','감각과 함께 사냥·도피 효율↑'],['hetero','포식에 필수'],['symmetry','좌우 대칭과 잘 어울립니다']]},
 {k:'sensing',n:'감각 기관',c:'b',def:.05,d:'안점 → 눈. 좋은 서식지를 고르고 사냥·도망에 유리',x:[['neural','정보를 처리할 뇌와 함께 효과적'],['motility','더 좋은 곳으로 이동']]},
 {k:'neural',n:'신경 복잡도',c:'b',def:0,d:'뇌의 크기와 복잡도. 유지비가 매우 큽니다',x:[['multicell','다세포성만큼만 발현'],['social','무리 생활과 협동 사냥'],['thermo','뇌와 항온성 모두 에너지가 많이 듭니다']]},
 {k:'thermo',n:'체온 조절',c:'b',opt:['변온','부분 항온','항온'],vals:[0,.5,1],def:0,d:'항온성은 바깥 온도가 변해도 체온을 유지하지만 에너지를 많이 씁니다(1 mm 이상에서만 효과)',x:[['size','1 mm 이상에서만 효과'],['topt','바깥 온도 변화에 둔감해집니다'],['planet.tilt','계절이 큰 행성에서 유리']]},
 {k:'symmetry',n:'체형',c:'b',opt:['비대칭','방사 대칭','좌우 대칭'],vals:[.5,0,1],def:2,d:'비대칭(해면), 방사 대칭(해파리·불가사리), 좌우 대칭(앞뒤가 있는 몸)',x:[['motility','좌우 대칭은 한 방향으로 빠르게 움직이기 좋습니다(모습에 반영)']]},
 {k:'hue',n:'체색',c:'b',min:0,max:360,u:'°',def:28,d:'광합성 색소가 없는 부분의 색',x:[['toxin','독이 있으면 경고색으로 선명해집니다'],['camo','위장하면 칙칙해집니다']]},
 {k:'repro',n:'생식 방식',c:'r',mask:REPRO,def:1,d:'여러 개를 함께 가질 수 있습니다. 하나 이상 골라야 합니다',x:[['planet.ocean','체외수정은 물이 필요'],['dormancy','포자는 휴면을 돕습니다'],['social','유성생식은 밀집 시 질병에 강합니다'],['mutrate','유성생식은 좋은 변이를 합칩니다']]},
 {k:'fecund',n:'한 번에 낳는 자손 수',c:'r',min:1,max:10000,log:1,def:2,d:'많이 낳으면 번식은 잦지만 새끼 대부분이 죽습니다(r 전략)',x:[['parental','많이 낳으면 돌보기 어렵습니다'],['growth','번식 빈도↑']]},
 {k:'parental',n:'양육 투자',c:'r',def:0,d:'자손에게 더 많은 에너지를 주고 생존율을 높입니다(K 전략)',x:[['fecund','적게 낳고 잘 키우는 전략'],['repro','체내수정과 잘 어울립니다']]},
 {k:'maturity',n:'성숙 속도',c:'r',def:.5,d:'빨리 어른이 될수록 세대가 짧아져 진화가 빨라집니다',x:[['size','몸이 클수록 세대가 깁니다'],['mutrate','세대 수 × 돌연변이율 = 진화 속도']]},
 {k:'mutrate',n:'돌연변이율',c:'r',min:1e-11,max:1e-6,log:1,u:'/염기',def:1e-8,d:'세대당 염기 하나가 바뀔 확률',x:[['maturity','세대가 짧을수록 변이가 빨리 쌓입니다'],['radres','너무 높으면 해로운 변이가 쌓입니다']]},
 {k:'dispersal',n:'확산 능력',c:'r',def:.3,d:'포자·유충·씨앗을 멀리 퍼뜨리는 능력',x:[['repro','포자로 더 멀리 퍼집니다'],['motility','운동성과 별개로 자손을 퍼뜨립니다']]},
 {k:'aggress',n:'포식성',c:'e',def:0,d:'살아 있는 생물을 사냥하는 성향',x:[['hetero','섭취 비중이 있어야 의미가 있습니다'],['motility','사냥 능력'],['social','무리 사냥으로 큰 먹이도 잡습니다']]},
 {k:'social',n:'사회성',c:'e',def:0,d:'무리를 지어 함께 방어하고 사냥합니다',x:[['neural','협동에는 뇌가 필요'],['aggress','무리 사냥'],['repro','밀집하면 질병↑ — 유성생식이 막아 줍니다']]},
 {k:'toxin',n:'독·화학 방어',c:'e',def:0,d:'먹히면 포식자에게 해를 줍니다',x:[['hue','경고색'],['aggress','포식자를 쫓아냅니다']]},
 {k:'camo',n:'위장',c:'e',def:0,d:'주변과 비슷해져 포식자 눈을 피합니다',x:[['sensing','상대의 감각을 속입니다'],['hue','몸 색이 칙칙해집니다']]},
 {k:'symbio',n:'공생 성향',c:'e',def:.2,d:'영양 방식이 다른 이웃과 물질을 주고받아 이익을 봅니다',x:[['photo','영양 방식이 다른 이웃이 있어야 이익']]},
 {k:'nfix',n:'질소 고정',c:'m',def:0,d:'질소고정효소(나이트로제네이스)로 공기 중 N₂를 암모니아로 바꿔 질소 양분을 스스로 만듭니다. N₂ 한 분자에 ATP 16개가 드는 비싼 반응이고, 효소는 산소에 망가집니다',x:[['planet.pres','질소(N₂) 부분 압력이 높을수록 이득'],['planet.o2','산소가 질소고정효소를 망가뜨립니다'],['multicell','다세포면 산소를 막는 전용 세포(이형세포)로 효소를 보호'],['planet.phos','인이 충분해야 이득이 커집니다'],['photo','스스로 양분을 만드는 생산자에게만 의미']]},
 {k:'dryTol',n:'건조 내성',c:'t',def:.1,d:'몸의 물이 거의 다 빠져도 살아남는 능력(트레할로스 당·보호 단백질, 물곰의 무수생활). 바다에서 먼 대륙 안쪽일수록 메마르고, 흙(부식토)이 쌓이면 덜 마릅니다',x:[['habitat','육지 생활의 다음 관문 — 해안을 벗어나 내륙으로'],['dormancy','휴면 능력도 가뭄을 일부 버티게 해 줍니다'],['planet.ocean','바다가 적은 행성은 대륙 안쪽이 더 메마릅니다']]},
 {k:'vasc',n:'순환·수송계',c:'b',opt:['없음','개방 순환계','폐쇄 순환계'],vals:[0,.5,1],def:0,d:'확산만으로는 1 mm 넘게 산소·양분을 나르기 어렵습니다. 개방 순환계(곤충·조개)는 체액을 몸속 빈 곳에 흘려보내고, 폐쇄 순환계(척추동물의 혈관, 식물의 관다발)는 관으로 빠르게 나릅니다. 다세포 진핵생물에서만 작동',x:[['size','큰 몸 구석구석에 산소를 보냅니다'],['multicell','다세포성이 있어야 작동'],['aerobic','산소 호흡의 이득을 끌어올립니다'],['photo','식물은 관다발 덕분에 높이 자라 빛 경쟁에 유리']]},
 {k:'hgt',n:'수평 유전자 전달',c:'r',def:.2,d:'부모가 아닌 이웃 생물에게서 유전자를 받아들입니다(플라스미드·바이러스·DNA 흡수). 세균은 이렇게 항생제 내성 같은 형질을 빠르게 나눠 가집니다. 같은 곳에 다른 종이 있어야 하고, 진핵생물에서는 드뭅니다',x:[['cell','원핵형에서 주로 작동(진핵형은 15%만)'],['mutrate','돌연변이와 함께 변이의 원천']]},
 {k:'migrate',n:'계절 이동',c:'e',def:0,d:'계절에 따라 살기 좋은 곳으로 옮겨 다닙니다(철새·연어, 동물성 플랑크톤의 수직 이동). 바깥 온도 변화를 덜 겪습니다. 움직일 수 있어야 하고 몸이 1 mm 이상일 때 효과가 커집니다',x:[['motility','운동성만큼만 작동'],['ttol','계절 온도 변화를 피해 좁은 내성으로도 삽니다'],['planet.tilt','계절이 강한 행성일수록 이득']]},
];
const NG=GENES.length, GI={};
GENES.forEach((g,i)=>{g.i=i;if(g.min==null){g.min=0;g.max=1;}GI[g.k]=i;g.type=g.opt?'opt':g.mask?'mask':'cont';});
E.GENES=GENES;E.NG=NG;E.GI=GI;
E.CATS={m:'대사·생화학',t:'환경 내성',b:'신체 구조',r:'생식·생활사',e:'행동·생태'};
const SHARE=[GI.photo,GI.chemo,GI.hetero];E.SHARE=SHARE;

// 정규화 값(0..1) ↔ 실제 값. opt는 선택 번호, mask는 비트 묶음
// 극한 환경 잠금해제: 물리량 유전자의 범위를 넓힙니다(계산식은 그대로 — 생화학의 한계는 스트레스 식이 계속 적용합니다)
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
// 예전 39유전자(156염기) 코드도 읽습니다: 뒤에 붙은 새 유전자는 기본값으로 채웁니다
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
 p.homeo=p.euk?0.12+0.25*p.multi:0.2; // 원핵생물은 극한 환경 내성이 높습니다 // 다세포: 몸속 환경 유지(항상성)
 p.tall=clamp((p.ls+4)/4.5,0,1.4)*p.multi; // 키: 빛 경쟁
 p.forage=1+0.45*p.neural+0.2*V.sensing+0.5*p.neural*V.social; // 사회적 뇌: 무리 협동·지식 전수는 똑똑할수록 효과가 큽니다 // 뇌·감각: 먹이 찾기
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
 p.gainMul=p.gain*(1-0.25*p.dorm)*fK; // 클라이버 법칙: 몸이 크면 단위 무게당 유지비와 섭취가 함께 줄어듭니다
 p.Bmax=2.6+5*V.storage+1.5*p.multi;
 p.pig=clamp(Math.round((V.pigment-380)/720*255),0,255);
 // 380~1100 nm 밖: 1100 nm보다 긴 빛은 광화학 반응을 일으킬 에너지가 모자라고, 380 nm보다 짧은 자외선은 별빛에 적고 색소를 망가뜨립니다
 p.pigF=V.pigment>1100?Math.exp(-(V.pigment-1100)/60):V.pigment<380?Math.exp(-(380-V.pigment)/35):1;p.zi=Math.round(V.depth*(ZL-1));
 const genY=0.008*Math.pow(V.size/1e-6,0.5)*Math.pow(10,1-2*V.maturity)*Math.exp(clamp(7543*(1/V.topt-1/293),-3,3)); // 세대: 1 µm ≈ 며칠, 1 m ≈ 10년(Bonner 1965). 온도 의존은 대사 이론의 활성화 에너지 0.65 eV(Gillooly 외 2001)
 p.genY=genY;
 const gpt=s.cfg.tick/genY;
 p.sigma=Math.min(0.6,0.036*Math.sqrt(V.mutrate/1e-8)*clamp(Math.log10(gpt+1)/9,0.15,1.3)*s.cfg.evo);
 p.mutLoad=Math.max(0,Math.log10(V.mutrate/1e-7))*0.03+Math.max(0,Math.log10(V.mutrate/1e-6))*0.18; // 오류 문턱(아이겐): 너무 높으면 유전 정보가 무너집니다
 let rep=0.1+0.32*V.growth+0.14*Math.log10(V.fecund)/4;
 if(p.fis)rep+=V.size<1e-4?0.1:-0.05;
 if(p.bud)rep+=0.04;
 if(!p.euk)rep+=0.08; // 원핵생물은 훨씬 빨리 불어납니다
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
 p.nfixG=V.nfix*(p.wP+p.wC); // 스스로 양분을 만드는 생산자만 질소가 성장의 걸림돌입니다
 p.vasc=V.vasc*(p.euk?1:0)*clamp((p.multi-0.3)/0.4,0,1);p.o2cap=1+0.6*p.vasc;p.tall*=1+0.35*p.vasc; // 확산 한계(~1 mm)를 넘는 산소 공급, 식물은 관다발로 키↑
 p.dry=Math.max(V.dryTol,0.6*p.dorm);
 p.hgtP=V.hgt*(p.euk?0.15:1);p.sigma=Math.min(0.6,p.sigma*(1+0.6*p.hgtP));
 p.migr=V.migrate*V.motility*clamp((p.ls+3)/2,0,1);
 p.cost+=(0.02*V.nfix/* N₂ 하나에 ATP 16개 */+0.016*V.vasc*p.multi+0.01*V.dryTol+0.006*V.hgt+0.012*V.migrate)*fK; // 미토콘드리아: 진핵세포의 산소 호흡 효율
 return p;
}
E.pheno=pheno;

/* ---------- 환경 스트레스 ---------- */
const SNAMES={hab:'서식지(물/뭍) 불일치',temp:'온도',ph:'pH',salt:'염도',rad:'방사선·자외선',oxy:'산소 독성',o2need:'산소 부족(큰 몸)',grav:'중력(골격 부족)',size:'몸 크기에 비해 세포 구조 부족',eux:'해양 황화(황화수소 중독)',anox:'바다 산소 결핍',dry:'건조(대륙 안쪽)'};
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
 if(!ocean){const ar=s.evap?1:C.arid[c]*(1-0.35*C.hum[c]);v=ar*0.75*(1-(p.dry||0));S+=v;if(parts)parts.dry=v;} // 대륙 안쪽은 메마르고, 흙이 물을 붙잡습니다
 v=p.mDef*2;S+=v;if(parts)parts.size=v;
 if(s.fx.anox>0.01&&ocean&&p.aer>0){v=s.fx.anox*p.aer*(0.4+V.depth)*1.6;S+=v;if(parts)parts.anox=v;}
 {const e=s.tip?s.tip.eux.e:0;if(e>0.01&&p.aer>0){v=e*p.aer*(ocean?0.12+1.9*Math.max(0,V.depth-0.12):0.05)/* 황화수소는 깊은 물과 빛이 닿는 층의 아래쪽에 차고, 공기와 맞닿은 겉물은 산소가 남습니다 */;S+=v;if(parts)parts.eux=v;}}
 S+=p.mutLoad;
 S*=1-0.25*p.neural; // 영리한 동물은 위험한 곳을 피하고 피난처를 찾습니다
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
 {// 부분 압력 = 비율 × 총 기압. 비율 합이 100%를 넘는 옛 설정은 비례로 줄여 합을 100%로 맞춥니다(나머지는 질소)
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
 {// 바다까지의 거리(칸): 대륙 안쪽일수록 건조합니다
  const dist=C.dist=new Uint8Array(N).fill(255);const q=[];for(let c=0;c<N;c++)if(C.ocean[c]){dist[c]=0;q.push(c);}
  for(let h=0;h<q.length;h++){const c=q[h],x=c%W,y=(c/W)|0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+d[1];if(yy<0||yy>=H)continue;const cc=yy*W+(x+d[0]+W)%W;if(dist[cc]>dist[c]+1){dist[cc]=dist[c]+1;q.push(cc);}}}}
 {const pl=cfg.planet;
  s.tide=clamp(pl.moon==null?1:+pl.moon,0,20);s.coastThr=0.22+0.06*clamp(1-s.tide,0,1)-0.02*clamp(s.tide-1,0,1.5);s.tideRng=1+0.2*clamp(1-s.tide,0,1); // 조간대가 넓으면 해안 적응이 쉽고, 위성이 없으면 자전축이 요동칩니다
  s.phos=pl.phos==null?2:+pl.phos;s.phF=0.25+0.75*(s.phos/(s.phos+0.5))/0.8; // 모노 식: 인산염 2 µM에서 1(재활용·풍화로 바닥은 있습니다)
  s.fe=pl.iron==null?50:+pl.iron;s.feF=0.85+0.15*Math.log10(1+s.fe)/Math.log10(51);s.fePool=pl.o2>0.3?0:3*Math.min(3,s.fe/50);s.feDone=s.fePool<1e-4; // 녹은 철이 산소를 먼저 흡수합니다(bar 환산)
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
  logEv(s,'birth','첫 생명 탄생 — '+root.name+' 개체군 '+cfg.sim.seeds+'개가 '+placeName(s,picks[0])+'에서 시작');
 }
 s.recentPeak=s.agents.length;
 record(s);
 return s;
};
function placeName(s,c){const C=s.cell;if(!C.ocean[c])return C.chem[c]>0.1?'육지 온천':C.coast[c]?'해안':'육지';if(C.chem[c]>0.3)return '해저 열수구';return C.elev[c]>-1.5?'얕은 바다':'깊은 바다';}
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
 const where=land?'육상':V.depth>0.65?'심해':'얕은 물';
 let what;
 if(!multi){
  if(wP>=wC&&wP>=wH)what=V.oxygenic_i?'산소 광합성 미생물':'광합성 미생물';
  else if(wC>=wH)what='화학합성 미생물';
  else what=V.aggress>0.5?'포식성 원생생물':'분해 미생물';
 }else{
  if(wP>=0.5)what=land?(V.size>2?'거대 식물형':V.size>0.05?'식물형':'이끼형'):(V.size>0.5?'거대 해조류형':'해조류형');
  else if(wC>=0.5)what='화학합성 군체';
  else if(V.neural>0.82)what='지적 동물';
  else if(V.aggress>0.55)what=V.size>1?'대형 포식동물':V.size>0.01?'포식동물':'소형 포식자';
  else if(wP>0.25)what='광합성 공생 동물';
  else what=V.motility<0.25?'여과섭식 동물':V.size>1?'대형 초식동물':'초식·잡식 동물';
 }
 return where+' '+what;
};
// 긴 설명 + 지구에서 비슷한 생물
E.longDesc=function(V){
 const multi=V.multicell>0.45&&V.size>5e-5&&V.cell_i===1;
 const land=V.habitat>0.55;const wP=V.photo,wC=V.chemo,wH=V.hetero;
 const where=land?(V.habitat>0.8?'육지':'물가와 육지'):V.depth>0.65?'깊은 바다 밑바닥':V.depth>0.3?'바다 중층':'바다 표층';
 const body=multi?'다세포':V.multicell>0.15?(V.cell_i?'군체를 이루는 진핵':'군체를 이루는 원핵'):V.cell_i?'단세포 진핵':'단세포 원핵(세균형)';
 const main=wP>=wC&&wP>=wH?'p':wC>=wH?'c':'h';
 let eat=main==='p'?(V.oxygenic_i?'물을 쪼개는 광합성으로 양분을 만들고 산소를 내놓습니다':'황화수소 같은 물질을 쓰는 원시 광합성으로 양분을 만듭니다'):main==='c'?'열수구의 화학물질을 산화시켜 에너지를 얻습니다':(V.aggress>0.5?'다른 생물을 사냥해 먹습니다':'죽은 생물과 유기물을 분해해 먹습니다');
 const mix=[['광합성',wP],['화학합성',wC],['섭취',wH]].filter(x=>x[1]>0.2).map(x=>x[0]);
 if(mix.length>1)eat+=` (${mix.join('·')}을 섞어 쓰는 혼합영양)`;
 const traits=[];
 if(V.aerobic_i===2)traits.push('산소 호흡');else if(V.aerobic_i===0)traits.push('산소 없이 사는 혐기성');
 if(V.thermo_i===2&&V.size>1e-3)traits.push('항온성');
 if(V.toxin>0.5)traits.push('독');if(V.camo>0.5)traits.push('위장');if(V.social>0.6)traits.push('무리 생활');if(V.dormancy>0.6)traits.push('휴면 능력');
 if(V.nfix>0.5)traits.push('질소 고정');if(V.dryTol>0.6)traits.push('건조 내성');if(V.vasc_i===2&&multi)traits.push('폐쇄 순환계');else if(V.vasc_i===1&&multi)traits.push('개방 순환계');if(V.migrate>0.5&&V.motility>0.3)traits.push('계절 이동');
 if(V.topt>335)traits.push('고온 선호');if(V.topt<265)traits.push('저온 선호');if(V.phopt<4.5)traits.push('산성 선호');if(V.saltopt>120)traits.push('고염 선호');
 if(V.neural>0.7&&multi)traits.push('발달한 뇌');
 const rp=REPRO.filter((_,b)=>(V.repro>>b)&1);
 let an;
 if(!multi){an=main==='p'?(V.oxygenic_i?'시아노박테리아':'홍색세균·녹색황세균'):main==='c'?'열수구의 메탄생성균·황산화세균':(V.aggress>0.5?(V.cell_i?'아메바·짚신벌레':'포식성 세균(델로비브리오)'):(V.cell_i?'효모·단세포 곰팡이':'부패 세균'));
  if(V.multicell>0.15&&main==='p')an='볼복스·군체 남세균';}
 else if(main==='p')an=land?(V.size>2?'나무':V.size>0.05?'풀·관목':'이끼'):(V.size>0.5?'다시마':'미역·녹조류');
 else if(main==='c')an='열수구 관벌레와 공생 세균 매트';
 else{
  const sym=V.symmetry_i,sk=V.skeleton_i;
  if(sym===0)an='해면';
  else if(sym===1)an=V.motility>0.3&&!land?'해파리':'불가사리·말미잘';
  else if(V.neural>0.82)an=land?'영장류·까마귀':'문어·돌고래';
  else if(sk===2)an=land?(V.aggress>0.5?'거미·사마귀':'곤충'):(V.aggress>0.5?'바닷가재·투구게':'새우·삼엽충');
  else if(sk===3)an=land?(V.thermo_i===2?(V.aggress>0.5?'늑대·고양이과':'사슴·소'):(V.aggress>0.5?'도마뱀·악어':'거북·이구아나')):(V.aggress>0.5?'상어·육식 어류':'초식 어류');
  else if(sk===1)an=land?'지렁이':'갯지렁이';
  else an=V.motility<0.25?'멍게·조개':'편형동물·민달팽이';
 }
 const size=V.size<1e-3?`${(V.size*1e6).toFixed(V.size<1e-5?1:0)} µm`:V.size<1e-2?`${(V.size*1e3).toFixed(1)} mm`:V.size<1?`${(V.size*100).toFixed(1)} cm`:`${V.size.toFixed(1)} m`;
 if(EN)return {text:`An organism of the ${where}, about ${size} in size. Body: ${body.toLowerCase()}. ${eat}.${traits.length?' Traits: '+traits.join(', ').toLowerCase()+'.':''} Reproduction: ${rp.join(', ').toLowerCase()}.`,analog:an};
 return {text:`${where}에 사는 크기 약 ${size}의 ${body} 생물. ${eat}.${traits.length?' 특징: '+traits.join(', ')+'.':''} 번식: ${rp.join(', ')}.`,analog:an};
};

function logEv(s,kind,text,key){const e={t:s.t,y:s.years,kind,text,key};s.events.push(e);s.newEv.push(e);if(s.events.length>500)s.events.shift();}
E.logEv=logEv;

/* ---------- 기후 갱신 ---------- */
function updateClimate(s){
 const st=s.st,p=s.p,C=s.cell,W=s.W,H=s.H,N=W*H,fx=s.fx;
 s.star=E.starAt(s.starB,s.starAge);
 const star=s.star;
 if(star.R*0.00465>p.a&&!s.engulfed)s.engulfed=star.phase==='적색거성'?'giant':'inside';
 if(star.phase==='백색왜성'&&!s.engulfed&&s.t>0&&p.a<1.1*Math.pow(s.starB.M,0.35))s.engulfed='giant'; // 거성의 최대 크기(태양 약 1 AU: Schröder & Smith 2008)는 한 단계보다 짧게 지나갑니다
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
 if(!s.evap&&s.oceanFrac>0.02&&(gc.runaway||gc.Ts>Tb-5||s.moist>=1)){const dry=s.moist>=1;s.evap=true;s.atm.H2O+=(dry?1:260)*s.oceanFrac*Math.pow(p.mass,0.5);s.P=P+s.atm.H2O;for(let c=0;c<N;c++)C.ocean[c]=0;logEv(s,'bad',dry?'촉촉한 온실 — 뜨거운 성층권으로 올라간 수증기가 자외선에 쪼개져 바다가 우주로 모두 사라졌습니다':'폭주 온실 효과 — 바다가 모두 끓어 증발했습니다');s.ebmT=null;gc=run();s.ebmT=gc.T;}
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
 // 균형 ③ 영양분 재순환: 분해자가 죽은 유기물을 되돌릴수록 생산자가 쓸 영양분이 늘어납니다. 붕괴 상태에선 순환이 끊깁니다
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
  const nfx=p.nfixG>0.005?1+0.3*p.nfixG*nN2*(1-0.7*o2a*(1-0.6*p.multi))*(C.ocean[c]?Math.min(1.2,s.phF||1):1):1; // 질소 고정: 산소는 효소를 망가뜨리고, 인이 부족하면 소용이 적습니다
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
   const graze=b.ph.wP>0.5; // 초식: 큰 식물도 한 입씩 뜯어 먹을 수 있습니다
   if(sr>0.5+packs*1.5&&!graze)continue;
   const def=b.ph.def+(graze?0:Math.max(0,sr)*1.0)-Math.max(0,-sr)*0.08;
   const nb=s.species[b.sp].n,fR=a.sp===b.sp?1:nb*nb/(nb*nb+9); // 균형 ① 드문 먹이는 찾기 어렵습니다(홀링 3형 반응)
   refN++;refS+=1-fR;
   const pr=0.62/(1+Math.exp(-(p.atk*(1+packs)-def)*5))*fR;
   if(r()<pr){const take=Math.min(b.B*0.6,a.B*0.8);b.B-=take;const aerF=p.aerT===2?0.2+2.2*o2a:p.aerT===1?Math.max(1,0.75*(0.2+2.2*o2a)):1;const eff=lerp(0.3,0.15,clamp((p.ls+5)/3,0,1))*Math.min(1.3,aerF)*Math.min(1.3,p.forage);a.B+=take*eff-take*b.ph.V.toxin*0.5;C.D[c]+=take*0.25;gTot+=take*eff; // 먹은 것이 몸이 되는 비율: 단세포 포식자 약 30%, 큰 동물 10~20%(Straile 1997)
    if(a.sp!==b.sp){const sa=s.species[a.sp],sb=s.species[b.sp];sa.eats[b.sp]=(sa.eats[b.sp]||0)+1;sb.eatenBy[a.sp]=(sb.eatenBy[a.sp]||0)+1;(sa.fl||(sa.fl={}))[b.sp]=(sa.fl[b.sp]||0)+take;}}
  }}
 // 사망·번식·이동
 const cap=s.cfg.cap;const capF=n>cap*0.8?Math.max(0.45,Math.pow(Math.max(0,(cap-n)/(cap*0.2)),2)):1;
 const pEuk=Math.min(1,EUK*tk*(0.03+s.atm.O2/(s.atm.O2+0.0015)));
 const out=[];const born=[];const dead={};
 const jcK=0.04*Math.min(1,(s.alive.length-1)/4); // 균형 ② 흔한 종일수록 전용 병원체·천적이 따라붙습니다(얀젠–코넬 효과)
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
     if(!mate&&(V.motility>0.3||a.civ)){const x0=a.c%W,y0=Math.floor(a.c/W);for(let dy=-1;dy<=1&&!mate;dy++)for(let dx=-1;dx<=1&&!mate;dx++){const yy=y0+dy;if(yy<0||yy>=H||(!dx&&!dy))continue;let q=head[yy*W+(x0+dx+W)%W];while(q>=0){const b=A[q];if(b.sp===a.sp&&(p.herm||r()<0.6)){mate=b;break;}q=nxt[q];}}} // 돌아다니는 동물은 이웃 지역에서도 짝을 찾습니다
     if(mate){g=new Float32Array(NG);for(let k=0;k<NG;k++)g[k]=r()<0.5?a.g[k]:mate.g[k];mutate(g,p.sigma*0.8*(1+2*s.fx.evo),r,s.cfg.evo*(1+2*s.fx.evo));}
    }
    if(!g&&p.asex){g=new Float32Array(a.g);mutate(g,p.sigma*(1+2*s.fx.evo),r,s.cfg.evo*(1+2*s.fx.evo));}
   }else{g=new Float32Array(a.g);mutate(g,p.sigma*(1+2*s.fx.evo),r,s.cfg.evo*(1+2*s.fx.evo));}
   if(g){
    if(p.hgtP>0.02&&r()<0.06*p.hgtP){let j=head[a.c];while(j>=0){const b=A[j];if(b.sp!==a.sp){const k=Math.floor(r()*NG);if(!GENES[k].share&&k!==GI.cell)g[k]=b.g[k];break;}j=nxt[j];}} // 수평 유전자 전달: 같은 곳 다른 종의 유전자 하나를 받습니다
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
 // 상한을 넘으면 가장 약한 개체군부터 밀려납니다(출생을 막지 않아 자연선택이 계속됩니다)
 if(out.length>cap){const cnt=new Uint16Array(N);let pk=0;for(const a of out){cnt[a.c]++;if(!a.ph.euk)pk++;}const prot=pk<out.length*0.12?1:0;/* 미생물은 어디에나 있습니다: 점 하나가 개체군이라 수를 못 나타내므로 최소 몫을 보호 */const sc=out.map((a,i)=>[-cnt[a.c]*0.15+(a.via==null?1:a.via)*a.B/Math.sqrt(a.ph.Bmax)+(prot&&!a.ph.euk?1:0)+(a.civ?2:0)/* 문명은 다른 생물에게 밀려나지 않습니다 */+(r()*0.05),i]);sc.sort((x,y)=>x[0]-y[0]);/* 붐비는 곳의 약한 개체군부터(경쟁은 지역적) */const drop=new Uint8Array(out.length);for(let k=0;k<out.length-cap;k++){drop[sc[k][1]]=1;const a=out[sc[k][1]];C.D[a.c]+=Math.max(0,a.B)*0.6;}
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
 if(s.fePool>0&&net>0){const u=Math.min(s.fePool,net*tk*0.6);net-=u/tk;s.fePool-=u;if(s.fePool<=1e-9&&!s.feDone){s.feDone=true;logEv(s,'ms','바다에 녹아 있던 철이 모두 산화되었습니다 — 줄무늬 철광층 퇴적이 끝나고, 이제 광합성 산소가 그대로 대기에 쌓입니다','bif');}} // 줄무늬 철광층: 녹은 철이 산소를 먼저 먹어 치웁니다
 {const ns=Math.min(40,Math.max(1,Math.ceil(tk*2))),h=tk/ns;for(let i=0;i<ns;i++){let x=o;for(let q=0;q<6;q++){const rt=Math.sqrt(Math.max(1e-12,x)),lo=net<0?net*x/(x+2e-4):net,f=x-o-h*(lo-Kw*rt-eux0*x),d=1+h*(Kw*0.5/rt+eux0+(net<0?-net*2e-4/((x+2e-4)*(x+2e-4)):0));x=Math.max(1e-9,x-f/d);if(!(x>1e-9))break;}o=Math.min(x,3);}}
 at.O2=o<=2e-9&&net<0?0:o;s.b.Fb=Fb;s.b.Fr=Fr;s.b.Fw=Kw*Math.sqrt(at.O2);
 if(!s.tip.goe.done&&at.O2>E.TIP.goe){s.tip.goe.done=true;s.tip.goe.y=s.years;logEv(s,'tip','티핑포인트: 대산화 사건 — 산소가 환원성 기체를 이기자 오존층이 생기고 산소가 스스로 불어나기 시작했습니다. 메탄이 사라져 행성이 식습니다(되돌릴 수 없음)','tip_goe');}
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
 if(s.p.lock<0.5&&s.t%20===0){const tl=E.tidalLock(s.st,s.p,s.starAge);if(tl.zone==='forced'){s.p.lock=1;s.p.rot=tl.Porb;logEv(s,'tip','조석 고정 — 별의 조석력이 마침내 자전을 멈춰 세웠습니다. 이제 한쪽 면은 영원한 낮, 반대쪽은 영원한 밤입니다.');}}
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
 if(s.t%4===0||s.flareFlag||active||s._wasActive||Math.abs(Math.log(s.atm.CO2/s.climC))>0.04){const ph0=s.star.phase;updateClimate(s);s.flareFlag=false;if(s.star.phase!==ph0)logEv(s,'star','모항성이 '+s.star.phase+' 단계에 들어섰습니다');}
 s._wasActive=active;
 if(s.engulfed&&!s.over){s.over={kind:'engulf',text:s.engulfed==='inside'?'행성이 모항성의 표면보다 안쪽에 있어 증발했습니다':'적색거성으로 부푼 모항성이 행성을 삼켰습니다'};logEv(s,'bad',s.over.text);}
 if(s.snDone&&!s.over){s.over={kind:'sn',text:'모항성이 초신성으로 폭발했습니다 — 충격파와 방사선이 행성의 대기와 생명을 날려 버렸습니다'};logEv(s,'bad',s.over.text);}
 if(s.t%s.histEvery===0)record(s);
 milestones(s);
 if(s.agents.length===0&&!s.over){
  let best='energy',bv=0;for(const kk in dead)if(dead[kk]>bv){bv=dead[kk];best=kk;}
  s.over={kind:'extinct',cause:best,text:'모든 생명이 사라졌습니다 — 마지막 주요 사인: '+(best==='energy'?'에너지(먹이·빛·화학물질) 부족':SNAMES[best])};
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
// 사건 효과의 지속(e-배 감소 시간, 년). 생태계가 회복되는 데 걸리는 시간 규모에 맞췄습니다
E.FXTAU={dust:15,cold:2e6,heat:2e5,uv:30,mag:1e7,anox:6e5,acid:2e5,bloom:2e7,mild:1e7,evo:2e7,shield:2e7,vent:3e7};
E.FXN={dust:['먼지 겨울','bad'],cold:['빙하기 냉각','bad'],heat:['온난화','bad'],uv:['오존층 파괴','bad'],mag:['자기장 약화','bad'],anox:['해양 무산소','bad'],acid:['바다 산성화','bad'],bloom:['영양분 풍부','good'],mild:['온화한 기후','good'],evo:['진화의 대폭발','good'],shield:['방사선 차폐 강화','good'],vent:['열수구 활성','good']};
E.fxLeft=(k,v)=>v>0.01?E.FXTAU[k]*Math.log(v/0.01):0;
// 충돌 빈도의 시간 변화(달 크레이터 연대: Neukum 외 2001). 지금 = 1, 40억 년 전 무렵엔 훨씬 잦았습니다(상한 8배)
const bombard=age=>Math.min(8,1+15.4*Math.exp(-6.93*(age-1.07)));E.bombard=bombard;
const EV={
 impact:{n:'소행성 대충돌',d:'지름 8~14 km 소행성. 생물 상당수 소멸, 약 15년간 먼지 겨울(이 시뮬의 한 단계 안에서 충격으로 나타남)',kind:'bad',rate:s=>5.1*s.cfg.impact*bombard(s.starAge), // 지름 5 km 이상
  run(s,man,Dset){
   if(!man&&s.civ&&s.civ.defense>0&&s.rng()<s.civ.defense){s.lastImpact={D:0,blocked:true};return s.civ.name+'이(가) 다가오던 소행성의 궤도를 바꿔 충돌을 막았습니다';}
   // 지름 분포: 큰 것일수록 드뭅니다(N(>D) ∝ D^-2.35, 5 km 이상)
   const D=Dset||(man?8+s.rng()*6:Math.min(60,5*Math.pow(1-s.rng()*0.9997,-1/2.35)));
   // 대기 차폐: 두꺼운 대기는 작은 소행성을 부수고 태웁니다(지구 ~50 m, 금성 ~1.5 km 미만). 수 km 이상은 못 막습니다
   const Dc=0.05*Math.pow(s.P,0.75);
   if(D<Dc){s.lastImpact={D,blocked:true};return '지름 '+D.toFixed(1)+' km 소행성이 두꺼운 대기에서 부서져 타 버렸습니다';}
   const De=D-0.5*Dc;
   const frac=clamp(0.8/(1+Math.pow(9.5/Math.max(0.1,De),4.5))*(0.75+0.5*s.rng()),0.002,0.95); // 멸종 문턱은 지름 약 10 km(K–Pg)
   if(De>=7||man)s.anim.push({k:'impact',c:Math.floor(s.rng()*s.W*s.H),big:De});
   const k=killWhere(s,a=>frac*(0.6+0.25*clamp((a.ph.ls+2)/3,0,1.5)+(s.cell.ocean[a.c]?0:0.15))*(1-0.5*a.ph.dorm)*(a.ph.euk?1-0.35*a.ph.detr*(1-a.ph.wP):0.45)*(s.cell.ocean[a.c]?1-0.5*a.ph.V.depth:1));
   const dust=Math.min(1,Math.pow(De/10,3));s.fx.dust=Math.min(1,s.fx.dust+dust);s.atm.CO2+=2e-6*De*De;
   s.lastImpact={D,blocked:false,frac:k};
   if(!man&&D<7.5&&k<0.12)return null; // 작은 충돌은 기록하지 않습니다
   return '지름 '+D.toFixed(1)+' km 소행성 충돌 — 개체군 '+pct(k)+' 소멸'+(dust>0.35?', 먼지가 햇빛을 가립니다':'')+(Dc>0.3?' (두꺼운 대기가 충격을 일부 줄였습니다)':'');}},
 basalt:{n:'범람 현무암 분출',d:'수십만 년 이어지는 대분화. CO₂ 급증 → 온난화, 바다 산성화',kind:'bad',rate:s=>0.4*s.live.volc*Math.sqrt(PH.heat(s.starAge)),
  run(s,man){const z=man?1:0.35+0.65*s.rng();s.anim.push({k:'volc',c:Math.floor(s.rng()*s.W*s.H)});s.atm.CO2+=(man?0.004:Math.min(0.0018,1.5*s.atm.CO2))*z;s.fx.acid=Math.min(1,s.fx.acid+0.8*z);s.fx.anox=Math.min(1,s.fx.anox+(s.atm.O2>0.002&&!s.evap?0.5*z:0));s.fx.dust=Math.min(1,s.fx.dust+0.15*z);s.fx.heat=Math.min(1,s.fx.heat+0.4*z);return '범람 현무암 분출 — 이산화탄소가 쏟아지고 바다가 산성화됩니다';}},
 methane:{n:'메탄 하이드레이트 분출',d:'해저 얼음 속 메탄이 한꺼번에 풀려 급격한 온난화',kind:'bad',rate:s=>s.oceanFrac>0.1&&!s.evap?0.06:0,
  run(s,man){s.atm.CH4+=(man?0.002:0.0005)*s.P;s.fx.heat=Math.min(1,s.fx.heat+0.6);return '메탄 하이드레이트 분출 — 강력한 온실기체 메탄이 대기로 솟구쳤습니다';}},
 grb:{n:'감마선 폭발',d:'수천 광년 거리의 감마선 폭발이 오존층을 파괴',kind:'bad',rate:()=>0.1,
  run(s){s.fx.uv=1;s.anim.push({k:'glow',col:'190,140,255'});updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.7);return '감마선 폭발 — 오존층이 찢겨 자외선이 쏟아집니다(개체군 '+pct(k)+' 소멸)';}},
 supernova:{n:'근접 초신성',d:'가까운 별의 폭발로 우주선·자외선 급증',kind:'bad',rate:()=>0.15,
  run(s){s.anim.push({k:'glow',col:'200,220,255'});s.fx.uv=Math.max(s.fx.uv,0.6);s.fx.mag=Math.max(s.fx.mag,0.3);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.5);return '근접 초신성 폭발 — 하늘이 몇 달간 밝게 빛나고 방사선이 늘었습니다(개체군 '+pct(k)+' 소멸)';}},
 reversal:{n:'자기장 역전',d:'자기장 방향이 자꾸 뒤집히며 약해진 시기. 방사선 증가',kind:'event',rate:s=>s.live.mag>0.1?0.06:0,
  run(s){s.fx.mag=1;return '자기장 역전 — 자기장이 잠시 약해져 우주 방사선이 늘었습니다';}},
 iceage:{n:'빙하기(궤도 변화)',d:'궤도 변화로 빙하기와 간빙기가 되풀이되는 시기. 수백만 년 동안 서늘함',kind:'event',rate:s=>s.p.lock>0.5?0:0.15,
  run(s){s.fx.cold=1;return '빙하기 — 궤도 변화로 행성이 식습니다';}},
 anoxia:{n:'해양 무산소 사건',d:'깊은 바다의 산소가 사라져 호기성 해양 생물 타격',kind:'bad',rate:s=>s.atm.O2>0.002&&!s.evap?0.1:0,
  run(s){s.fx.anox=1;return '해양 무산소 사건 — 바닷속 산소가 고갈되고 있습니다';}},
 plague:{n:'전염병 대유행',d:'가장 번성한 종에 병이 번집니다. 유성생식 종은 덜 걸립니다',kind:'bad',rate:s=>s.agents.length>200?0.15:0,
  run(s,man){let top=null;for(const id of s.alive){const sp=s.species[id];if(!top||sp.n>top.n)top=sp;}if(!top||(!man&&top.n<s.agents.length*0.2))return null;let k=0;for(const a of s.agents)if(a.sp===top.id&&s.rng()<0.75*a.ph.disease+0.1){a.B*=0.25;k++;}return '전염병 대유행 — '+E.spName(top)+' 개체군 '+k+'개가 쓰러졌습니다';}},
 bloom:{n:'영양분 대방출',d:'대륙 풍화로 인·질소가 바다로 쏟아집니다. 수천만 년 동안 생산자가 크게 번성',kind:'good',rate:()=>0.12,
  run(s){s.fx.bloom=Math.min(1,s.fx.bloom+0.8);return '영양분 대방출 — 바다와 땅에 영양분이 넘쳐 생산자가 번성합니다';}},
 mild:{n:'온화한 기후',d:'궤도가 안정되어 계절 변화가 줄어듭니다. 수천만 년 동안 살기 좋아집니다',kind:'good',rate:s=>s.p.lock>0.5?0:0.1,
  run(s){s.fx.mild=Math.min(1,s.fx.mild+0.8);s.fx.cold*=0.3;s.fx.heat*=0.3;return '온화한 기후 — 궤도가 안정되어 계절이 순해졌습니다';}},
 cambrian:{n:'진화의 대폭발',d:'산소·유전자 도구의 발달로 돌연변이와 새 형질 등장이 3배로 늘어납니다(캄브리아기 대폭발처럼)',kind:'good',rate:()=>0.05,
  run(s){s.fx.evo=Math.min(1,s.fx.evo+0.9);return '진화의 대폭발 — 새로운 몸의 설계가 쏟아져 나옵니다';}},
 ozone:{n:'오존층·자기장 강화',d:'자외선과 우주 방사선이 크게 줄어듭니다. 육지와 얕은 물이 안전해집니다',kind:'good',rate:()=>0.08,
  run(s){s.fx.shield=Math.min(1,s.fx.shield+0.8);s.fx.uv=0;s.fx.mag=0;return '오존층과 자기장이 강해져 방사선이 줄었습니다';}},
 vent:{n:'열수구 활성화',d:'해저 화산 활동이 늘어 열수구의 화학에너지가 크게 늘어납니다',kind:'good',rate:s=>0.08*s.live.volc,
  run(s){s.fx.vent=Math.min(1,s.fx.vent+0.8);s.anim.push({k:'volc',c:Math.floor(s.rng()*s.W*s.H)});return '해저 열수구가 활발해졌습니다 — 화학합성 생물에게 잔치가 열립니다';}},
 boom:{n:'번식의 계절',d:'모든 개체군이 에너지를 크게 얻어 한꺼번에 번식합니다',kind:'good',rate:()=>0.12,
  run(s){for(const a of s.agents)a.B=Math.min(a.ph.Bmax,a.B*1.6+0.3);return '번식의 계절 — 모든 생물이 에너지를 얻었습니다';}},
 comet:{n:'혜성 유기물 비',d:'혜성 조각이 유기물과 물을 뿌려 분해자가 번성',kind:'good',rate:()=>0.1,
  run(s){for(let c=0;c<s.W*s.H;c++)s.cell.D[c]+=0.6*s.cell.area[c];return '혜성 유기물 비 — 하늘에서 유기물이 쏟아졌습니다';}},
 flare:{n:'초거대 플레어',d:'모항성의 순간적인 자외선·입자 폭풍',kind:'bad',rate:s=>s.st.flare*0.6,
  run(s){s.anim.push({k:'glow',col:'255,190,110'});s.flareNow=s.st.flare*4+2;updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.8);s.flareNow=0;updateClimate(s);return '초거대 항성 플레어 — 자외선·입자 폭풍(개체군 '+pct(k)+' 소멸)';}},
 volcano:{n:'초화산 분화',d:'CO₂·메탄 급증 → 온난화, 짧은 화산 겨울',kind:'bad',rate:()=>0,
  run(s){s.atm.CO2+=0.03*s.P+0.01;s.atm.CH4+=0.0005;s.fx.dust=Math.min(1,s.fx.dust+0.3);return '초화산 분화 — 이산화탄소가 대량으로 뿜어져 나왔습니다';}},
 cool:{n:'온실가스 급감',d:'CO₂·메탄 85% 제거 → 빙하기 유도',kind:'event',rate:()=>0,
  run(s){s.atm.CO2*=0.15;s.atm.CH4*=0.2;return '온실가스 급감 — 행성이 식기 시작합니다';}},
 oxygen:{n:'산소 주입',d:'대기에 산소 0.05 bar 추가',kind:'event',rate:()=>0,
  run(s){s.atm.O2+=0.05;return '대기에 산소 0.05 bar 주입';}},
 // ---- 문명 개입(문명이 있을 때만, 자연적으로는 일어나지 않습니다) ----
 civTech:{n:'기술 전수',d:'문명이 다음 발전 단계로 한 걸음 나아갑니다(우주 시대까지). 물속 문명·산소 부족 같은 막힘은 풀지 못합니다',kind:'good',civ:1,rate:()=>0,need:s=>!s.civ?'아직 문명이 없습니다':s.civ.stage>=5?'이미 우주 시대에 이르렀습니다':s.civ.stage>=1&&s.civ.block?s.civ.block:null,
  run(s){const c=s.civ;if(!c)return null;if(c.block)return `${c.name}은(는) 지금 더 나아갈 수 없습니다 — ${c.block}`;if(c.stage>=5)return null;c.stage++;c.since=s.years;const st=CIV_ST[c.stage];civLog(s,'civ',`${c.name} — ${st.n}: ${st.d}`);s.anim.push({k:'era',txt:c.name+' · '+st.n});
   c.asked=c.asked||{};const ask={1:'civWild',3:'civInd',4:'civNuke',5:'civSpace'}[c.stage];if(ask&&!c.asked[ask]){c.asked[ask]=1;civAsk(s,ask);}
   if(c.stage>=1&&s.cfg.tick<=1000&&s.cfg.tick!==civTickFor(c))E.setTick(s,civTickFor(c));
   return c.name+'에 기술을 전해 주었습니다 — '+st.n;}},
 civPeace:{n:'평화 조약',d:'앞으로 3,000년 동안 전쟁·핵전쟁으로 무너질 위험이 5분의 1로 줄어듭니다',kind:'good',civ:1,rate:()=>0,need:s=>s.civ?null:'아직 문명이 없습니다',
  run(s){const c=s.civ;if(!c)return null;c.peaceUntil=s.years+3000;return c.name+'이(가) 평화 조약을 맺었습니다 — 3,000년 동안 전쟁 위험이 크게 줄어듭니다';}},
 civGreen:{n:'청정 에너지 전환',d:'온실가스 배출을 지금의 30% 이하로 줄이고, 대기 CO₂의 4분의 1을 거둬들여 땅속에 묻습니다',kind:'good',civ:1,rate:()=>0,need:s=>s.civ?null:'아직 문명이 없습니다',
  run(s){const c=s.civ;if(!c)return null;c.emit=Math.min(c.emit,0.3);s.atm.CO2=Math.max(1e-7,s.atm.CO2*0.75);return c.name+'이(가) 청정 에너지로 바꾸고 대기 CO₂의 25%를 거둬들였습니다';}},
 civWar:{n:'세계 대전',d:'문명 사이의 갈등에 불을 붙입니다. 곧 대전쟁으로 문명이 무너져 1~2단계 뒤로 물러납니다(농업 혁명 단계는 개체군을 잃고도 버틸 수 있습니다)',kind:'bad',civ:1,rate:()=>0,need:s=>!s.civ?'아직 문명이 없습니다':s.civ.stage<1?'농업 혁명 이후의 문명에만 쓸 수 있습니다':null,
  run(s){const c=s.civ;if(!c||c.stage<1)return null;c.forceWar=1;c.peaceUntil=0;return '국경마다 긴장이 치솟습니다 — 대전쟁이 시작됩니다';}},
 civPlague:{n:'문명 팬데믹',d:'도시와 교역로를 따라 병이 번져 문명 개체군의 약 40%를 잃습니다. 발전 단계는 유지됩니다',kind:'bad',civ:1,rate:()=>0,need:s=>s.civ?null:'아직 문명이 없습니다',
  run(s){const c=s.civ;if(!c)return null;let k=0;const out=[];for(const a of s.agents){if(a.civ&&s.rng()<0.4*(0.75+0.5*a.ph.disease)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);return c.name+'에 팬데믹이 번졌습니다 — 문명 개체군 '+k+'개를 잃었습니다';}},
 civGreed:{n:'자원 남획',d:'숲과 화석 연료를 마구 씁니다. 성장은 빨라지지만 배출이 2배가 되고 주변 생물을 사냥해 몰아냅니다',kind:'bad',civ:1,rate:()=>0,need:s=>!s.civ?'아직 문명이 없습니다':s.civ.stage<1?'농업 혁명 이후의 문명에만 쓸 수 있습니다':null,
  run(s){const c=s.civ;if(!c||c.stage<1)return null;c.emit=Math.min(3,c.emit*2);c.wild='hunt';c.growth=Math.min(3,c.growth*1.2);s.atm.CO2+=0.002*s.P;s.atm.CH4+=0.00005*s.P;return c.name+'이(가) 자원을 남획하기 시작했습니다 — 배출 2배, 주변 생물 사냥';}},
};
E.EV=EV;
// 개입 목록에서 뺀 사건(자연 사건으로는 그대로 일어납니다). 좋은 것 3 · 나쁜 것 3 → 그 자리에 문명 개입 6개(좋은 것 3 · 나쁜 것 3)
E.EV_HIDE=['boom','comet','vent','volcano','supernova','flare'];
E.trigger=function(s,key,manual){const ev=EV[key];s.lastImpact=null;const txt=ev.run(s,manual);let kind=ev.kind;if(key==='impact'&&s.lastImpact&&(s.lastImpact.blocked||s.lastImpact.frac<0.15))kind='event';if(txt){logEv(s,kind,(manual?'[개입] ':'')+txt);const L=s.newEv[s.newEv.length-1];if(L)L.ev=key;}updateClimate(s);return txt;};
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
 asteroid:{t:'소행성 접근',rate:()=>0.3,cond:()=>({}),
  text:()=>'지름 약 10 km의 소행성이 행성과 충돌 궤도에 들어섰습니다. 이대로라면 수백만 년간 먼지 겨울이 이어질 것입니다.',
  ch:[{l:'그대로 둡니다',d:'정면 충돌. 생물 상당수가 죽고 먼지가 햇빛을 가립니다. 빈자리에서 새 종이 폭발적으로 생길 수 있습니다.',run:s=>EV.impact.run(s,true,10)},
      {l:'궤도를 살짝 비틉니다',d:'비스듬히 스칩니다. 피해와 먼지 겨울이 훨씬 작습니다.',run:s=>{const k=killWhere(s,a=>0.12*(s.cell.ocean[a.c]?0.6:1));s.fx.dust=Math.min(1,s.fx.dust+0.25);return '소행성이 비스듬히 스쳐 지나갔습니다 — 개체군 '+pct(k)+' 소멸';}},
      {l:'바다로 떨어뜨립니다',d:'먼지는 적지만 거대한 해일과 수증기가 생깁니다. 얕은 바다·해안 생물이 큰 피해, 바다에는 광물이 풀립니다.',run:s=>{const k=killWhere(s,a=>{const C=s.cell;return C.ocean[a.c]?(C.elev[a.c]>-1.5?0.45:0.15)*(1-0.5*a.ph.V.depth):(C.coast[a.c]?0.5:0.05);});s.fx.heat=Math.min(1,s.fx.heat+0.4);s.fx.dust=Math.min(1,s.fx.dust+0.1);for(let c=0;c<s.W*s.H;c++)if(s.cell.ocean[c])s.cell.D[c]+=0.3*s.cell.area[c];return '소행성이 바다에 떨어져 해일이 휩쓸었습니다 — 개체군 '+pct(k)+' 소멸';}}]},
 dominant:{t:'한 종의 독주',rate:()=>0.6,cond:s=>{const t=topSpecies(s);return t&&s.agents.length>150&&t.n>s.agents.length*0.5?{sp:t.id}:null;},
  text:(s,c)=>{const sp=s.species[c.sp];return `${E.spName(sp)}(${sp.desc})가 행성 개체군의 ${Math.round(sp.n/s.agents.length*100)}%를 차지했습니다. 다양성이 줄어 하나의 재앙에 생태계 전체가 무너질 수 있습니다.`;},
  ch:[{l:'자연에 맡깁니다',d:'아무것도 하지 않습니다.',run:(s,c)=>E.spName(s.species[c.sp])+'의 번영이 이어집니다'},
      {l:'천적 바이러스를 퍼뜨립니다',d:'이 종의 개체군 대부분이 크게 줄어 다른 종에게 기회가 생깁니다. 유성생식 종은 덜 걸립니다.',run:(s,c)=>{let k=0;for(const a of s.agents)if(a.sp===c.sp&&s.rng()<0.8*a.ph.disease+0.15){a.B*=0.15;k++;}return E.spName(s.species[c.sp])+' 개체군 '+k+'개가 바이러스에 쓰러졌습니다';}},
      {l:'2위 종을 돕습니다',d:'두 번째로 많은 종에게 에너지를 몰아줍니다. 경쟁이 치열해집니다.',run:(s,c)=>{const t=topSpecies(s,1);if(!t)return '도울 종이 없었습니다';let k=0;for(const a of s.agents)if(a.sp===t.id){a.B=Math.min(a.ph.Bmax,a.B*2+0.5);k++;}return E.spName(t)+' 개체군 '+k+'개에 에너지를 공급했습니다';}}]},
 oxygen:{t:'산소 급증',rate:()=>0.8,cond:s=>s.atm.O2>0.004&&s.atm.O2<0.06&&!s.ms._ioxy?{}:null,
  text:s=>`광합성 생물이 내놓은 산소가 빠르게 쌓이고 있습니다(현재 ${(s.atm.O2*1000).toFixed(1)} mbar). 산소에 약한 혐기성 생물에게는 독이지만, 오존층과 큰 몸의 생물에게는 기회입니다.`,
  pre:s=>{s.ms._ioxy={t:s.t,y:s.years};},
  ch:[{l:'그대로 둡니다',d:'자연스러운 대산화 사건이 진행됩니다.',run:()=>'산소는 계속 쌓입니다'},
      {l:'화산 활동을 키워 산소를 흡수',d:'화산·지각 활동이 강해져 산소를 소모하고 CO₂가 늘어납니다. 혐기성 생물이 숨 돌립니다.',run:s=>{s.live.volc=Math.min(3,s.live.volc+0.6);s.atm.O2*=0.5;return '화산 활동이 강해지고 산소가 절반으로 줄었습니다';}},
      {l:'산소를 더 빨리 쌓습니다',d:'산소가 크게 늘어 오존층이 빨리 생기지만, 혐기성 생물은 큰 타격을 받습니다.',run:s=>{s.atm.O2+=0.03;return '대기 산소가 30 mbar 늘었습니다';}}]},
 cold:{t:'혹독한 냉각',rate:()=>0.7,cond:s=>s.clim.Ts<278||s.clim.ice>0.45?{}:null,
  text:s=>`행성이 식고 있습니다(평균 ${(s.clim.Ts-273.15).toFixed(0)}°C, 얼음 ${Math.round(s.clim.ice*100)}%). 얼음이 늘면 빛을 반사해 더 추워지는 악순환이 시작될 수 있습니다.`,
  ch:[{l:'지켜봅니다',d:'냉각이 한동안 더 이어집니다. 눈덩이 행성이 될 수도 있습니다.',run:s=>{s.fx.cold=Math.min(1,s.fx.cold+0.5);return '냉각이 깊어집니다';}},
      {l:'화산으로 데웁니다',d:'CO₂를 대량으로 내뿜어 온실효과로 행성을 데웁니다.',run:s=>{s.atm.CO2+=0.02*s.P+0.004;s.fx.cold=0;return '화산이 CO₂를 뿜어 행성이 데워지기 시작했습니다';}},
      {l:'생물에 내한성 유전자 주입',d:'모든 개체군의 최적 온도를 10°C 낮추고 내성 폭을 넓힙니다(유지비 증가).',run:s=>{const k=shiftGenes(s,()=>true,[['topt',-dT(10)],['ttol',6/57]]);return '개체군 '+k+'개에 내한성 유전자를 넣었습니다';}}]},
 hot:{t:'온난화 위기',rate:()=>0.7,cond:s=>s.clim.Ts>328&&!s.evap?{}:null,
  text:s=>`행성이 뜨거워지고 있습니다(평균 ${(s.clim.Ts-273.15).toFixed(0)}°C, 물의 끓는점 ${(s.clim.Tb-273.15).toFixed(0)}°C). 계속 오르면 바다가 증발하는 폭주 온실에 빠질 수 있습니다.`,
  ch:[{l:'지켜봅니다',d:'아무것도 하지 않습니다. 암석 풍화가 천천히 CO₂를 줄입니다.',run:()=>'자연의 조절에 맡겼습니다'},
      {l:'구름 씨앗을 뿌립니다',d:'구름이 15%p 늘어 햇빛을 반사합니다. 대신 지표의 빛이 줄어 광합성이 약해집니다.',run:s=>{s.live.cloud=Math.min(1,s.live.cloud+0.15);return '구름이 늘어 행성이 햇빛을 더 반사합니다';}},
      {l:'풍화를 가속해 CO₂ 흡수',d:'대기 CO₂를 절반으로 줄입니다. 광합성 재료도 함께 줄어듭니다.',run:s=>{s.atm.CO2*=0.5;s.atm.CH4*=0.5;return '온실기체가 절반으로 줄었습니다';}}]},
 alien:{t:'운석 속 낯선 미생물',rate:()=>0.25,cond:s=>s.agents.length>30?{}:null,
  text:()=>'방금 떨어진 운석 안에서 이 행성의 어떤 생물과도 계통이 다른 미생물이 발견됐습니다. 살아 있습니다.',
  ch:[{l:'격리합니다',d:'아무 일도 일어나지 않습니다.',run:()=>'외계 미생물을 운석과 함께 묻었습니다'},
      {l:'바다에 풀어 줍니다',d:'완전히 새로운 계통이 행성 생태계에 끼어듭니다. 적응하면 번성하고, 못 하면 사라집니다.',run:s=>{const sp=seedAlien(s);return '외계 계통 '+E.spName(sp)+'이(가) 행성에 퍼지기 시작했습니다';}},
      {l:'유전자 일부를 이식합니다',d:'가장 번성한 종에게 외계 유전자 몇 개를 수평 이동시킵니다. 결과는 예측하기 어렵습니다.',run:s=>{const t=topSpecies(s);if(!t)return '이식할 종이 없었습니다';const ch=[];for(let j=0;j<3;j++){const i=Math.floor(s.rng()*NG);if(GENES[i].type==='cont'&&!GENES[i].share&&i!==GI.topt)ch.push([GENES[i].k,(s.rng()-0.5)*0.4]);}const k=shiftGenes(s,a=>a.sp===t.id,ch);return E.spName(t)+' 개체군 '+k+'개에 외계 유전자('+(ch.map(c=>GENES[GI[c[0]]].n).join(', ')||'없음')+')를 넣었습니다';}}]},
 supernova:{t:'초신성 경고',rate:()=>0.15,cond:()=>({}),
  text:()=>'근처의 늙은 거성이 곧 폭발할 조짐을 보입니다. 수백 광년 거리지만 우주선과 자외선이 오존층을 깎아낼 것입니다.',
  ch:[{l:'대비하지 않습니다',d:'초신성의 방사선을 그대로 맞습니다.',run:s=>EV.supernova.run(s)},
      {l:'자기장을 강화합니다',d:'자기장이 지구의 1배만큼 더 강해진 상태에서 폭발을 맞습니다. 피해가 줄어듭니다.',run:s=>{s.live.mag=Math.min(5,s.live.mag+1);updateClimate(s);s.fx.uv=Math.max(s.fx.uv,0.25);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.3);return '강해진 자기장 덕분에 초신성 피해가 줄었습니다(개체군 '+pct(k)+' 소멸)';}},
      {l:'수생 생물을 깊이 피신시킵니다',d:'바다 개체군의 수심 선호를 높여 물이 방사선을 막게 합니다. 광합성 생물은 빛을 덜 받게 됩니다.',run:s=>{const k=shiftGenes(s,a=>s.cell.ocean[a.c],[['depth',0.2]]);const t=EV.supernova.run(s);return '바다 개체군 '+k+'개가 깊이 내려갔습니다. '+t;}}]},
 land:{t:'뭍을 넘보는 생물',rate:()=>0.6,cond:s=>{if(s.ms.land||s.atm.O2<0.003)return null;let n=0;for(const a of s.agents)if(a.ph.V.habitat>0.25)n++;return n>5?{n}:null;},
  text:(s,c)=>`해안 근처 개체군 ${c.n}개가 마른 땅 쪽으로 퍼지려 합니다. 하지만 육지는 건조하고 자외선이 강합니다(지표 자외선 ${s.rad.uv.toFixed(2)}).`,
  ch:[{l:'지켜봅니다',d:'자연선택에 맡깁니다.',run:()=>'뭍으로의 도전은 생물들 스스로에게 맡겨졌습니다'},
      {l:'건조 내성 유전자 주입',d:'육상 적응도가 어느 정도 있는 개체군의 육상 적응·방사선 내성을 높입니다.',run:s=>{const k=shiftGenes(s,a=>a.ph.V.habitat>0.2,[['habitat',0.25],['radres',0.12]]);return '개체군 '+k+'개에 건조·자외선 내성을 높였습니다';}},
      {l:'오존층을 두껍게',d:'대기 산소를 늘려 오존층이 자외선을 더 막게 합니다. 혐기성 생물에겐 부담.',run:s=>{s.atm.O2+=0.02;return '산소가 늘어 오존층이 두꺼워졌습니다';}}]},
 plague:{t:'전염병 조짐',rate:()=>0.4,cond:s=>{const t=topSpecies(s);return t&&t.n>120?{sp:t.id}:null;},
  text:(s,c)=>`${E.spName(s.species[c.sp])} 개체군 사이에서 낯선 병원체가 퍼지기 시작했습니다. 밀집해 사는 종일수록 위험합니다.`,
  ch:[{l:'내버려 둡니다',d:'대유행이 그대로 번집니다.',run:(s,c)=>{let k=0;for(const a of s.agents)if(a.sp===c.sp&&s.rng()<0.75*a.ph.disease+0.1){a.B*=0.25;k++;}return '대유행 — 개체군 '+k+'개가 쓰러졌습니다';}},
      {l:'격리 구역을 만듭니다',d:'피해를 3분의 1 수준으로 줄입니다.',run:(s,c)=>{let k=0;for(const a of s.agents)if(a.sp===c.sp&&s.rng()<0.25*a.ph.disease+0.05){a.B*=0.5;k++;}return '격리 덕분에 '+k+'개 개체군만 피해를 입었습니다';}},
      {l:'면역 유전자를 넣습니다',d:'병은 막지만 면역 유지 비용으로 이 종의 성장 속도가 느려집니다.',run:(s,c)=>{const k=shiftGenes(s,a=>a.sp===c.sp,[['growth',-0.12],['radres',0.05]]);return E.spName(s.species[c.sp])+' 개체군 '+k+'개가 면역을 얻는 대신 느려졌습니다';}}]},
 volcano:{t:'대분화 임박',rate:s=>0.25*s.live.volc,cond:()=>({}),
  text:()=>'지각 아래 거대한 마그마 방이 부풀고 있습니다. 분출하면 수십만 년간 용암과 CO₂가 쏟아질 것입니다.',
  ch:[{l:'그대로 둡니다',d:'범람 현무암 분출: CO₂ 급증, 바다 산성화, 짧은 화산 겨울.',run:s=>EV.basalt.run(s)},
      {l:'압력을 조금씩 뺍니다',d:'작은 분화 여러 번으로 나눠 피해가 거의 없습니다.',run:s=>{s.atm.CO2+=0.001;return '압력이 조금씩 빠지며 대분화를 피했습니다';}},
      {l:'일부러 크게 터뜨립니다',d:'두 배 규모의 분출. 행성이 크게 데워지고 바다가 강하게 산성화됩니다.',run:s=>{EV.basalt.run(s);EV.basalt.run(s);return '초대형 분출 — CO₂가 두 배로 쏟아졌습니다';}}]},
 flare:{t:'항성 대폭발 예고',rate:s=>s.st.flare*0.8,cond:s=>s.st.flare>0.25?{}:null,
  text:()=>'모항성 표면의 흑점이 비정상적으로 커졌습니다. 곧 거대한 플레어가 행성을 덮칠 것입니다.',
  ch:[{l:'그대로 맞습니다',d:'강한 자외선·입자 폭풍. 얕은 곳과 육지의 생물이 큰 피해.',run:s=>EV.flare.run(s)},
      {l:'깊은 물로 피신시킵니다',d:'바다 개체군의 수심 선호를 높인 뒤 맞습니다.',run:s=>{const k=shiftGenes(s,a=>s.cell.ocean[a.c],[['depth',0.2]]);return '개체군 '+k+'개가 피신했습니다. '+EV.flare.run(s);}},
      {l:'대기를 두껍게 만듭니다',d:'질소 0.3 bar를 더해 방사선을 막습니다. 행성이 조금 따뜻해집니다.',run:s=>{s.atm.N2+=0.3;updateClimate(s);return '두꺼워진 대기가 일부를 막았습니다. '+EV.flare.run(s);}}]},
 tipwarn:{t:'티핑포인트 경고',rate:()=>1.5,cond:s=>{const T=s.tip;if(T.eux.armed&&!T.eux.on&&T.eux.D>0.7)return {k:'eux'};if(T.col.armed&&!T.col.on&&T.col.R<0.28)return {k:'col'};if(T.soil.state==='green'&&T.soil.gf<0.6*T.soil.peak)return {k:'soil'};return null;},
  text:c=>({eux:'바다의 산소 부족 지수가 문턱에 다가가고 있습니다. 넘어가면 황화수소가 산소를 더 빼앗아 스스로 지속되고, 되돌리려면 지금보다 훨씬 좋은 조건이 필요합니다.',col:'생태계 회복력이 바닥나고 있습니다. 무너지면 영양분 순환이 끊겨 수천만 년 동안 회복이 더딥니다.',soil:'육지의 식생이 줄어 흙이 씻겨 나가기 시작했습니다. 문턱을 넘으면 식물이 다시 자리 잡기 어려운 사막이 됩니다.'})[c.k],
  ch:[{l:'지켜봅니다',d:'자연이 스스로 버티는지 봅니다. 넘어가면 되돌리기 어렵습니다.',run:()=>'개입하지 않았습니다'},
      {l:'원인을 줄입니다',d:'바다: 영양분 유입을 막고 산소를 조금 공급합니다 · 생태계: 생산자와 분해자를 살립니다 · 육지: 흙을 붙잡아 줍니다.',cost:25,run:(s,c)=>{if(c.k==='eux'){s.fx.bloom=0;s.fx.heat*=0.4;s.atm.O2+=0.01;s.tip.eux.D*=0.6;return '영양분 유입을 막고 산소를 공급했습니다';}if(c.k==='col'){let k=0;for(const a of s.agents)if(a.ph.wP+a.ph.wC>0.5||a.ph.detr>0.3){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}s.reg.nut=1.2;s.tip.col.R=Math.min(0.5,s.tip.col.R+0.12);return '생산자·분해자 개체군 '+k+'개를 살렸습니다';}const C=s.cell;for(let i=0;i<C.hum.length;i++)if(!C.ocean[i])C.hum[i]=Math.min(1,C.hum[i]+0.25);s.fx.mild=Math.min(1,s.fx.mild+0.5);return '흙을 붙잡아 사막화를 늦췄습니다';}}]},
 gift:{t:'풍요의 기회',rate:()=>0.3,cond:s=>s.agents.length>40?{}:null,
  text:()=>'행성에 드문 풍요의 시기가 찾아왔습니다. 이 기회를 누구에게 줄 것인가?',
  ch:[{l:'생산자에게',d:'광합성·화학합성 생물이 에너지를 크게 얻고, 수천만 년 동안 영양분이 풍부해집니다.',run:s=>{let k=0;for(const a of s.agents)if(a.ph.wP+a.ph.wC>0.5){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}s.fx.bloom=Math.min(1,s.fx.bloom+0.5);return '생산자 개체군 '+k+'개가 번성했습니다';}},
      {l:'소비자에게',d:'섭취·포식 생물이 에너지를 크게 얻습니다. 먹이사슬 위쪽이 두꺼워집니다.',run:s=>{let k=0;for(const a of s.agents)if(a.ph.wH>0.5){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}return '소비자 개체군 '+k+'개가 번성했습니다';}},
      {l:'멸종 위기 종에게',d:'개체군이 5개 이하인 종들이 에너지를 얻고 퍼집니다. 다양성을 지킵니다.',run:s=>{let k=0;for(const a of s.agents){const sp=s.species[a.sp];if(sp.n<=5){a.B=a.ph.Bmax;k++;}}return '위기에 처한 개체군 '+k+'개를 살렸습니다';}}]},
 leap:{t:'진화의 도약',rate:()=>0.25,cond:s=>{const t=topSpecies(s);return t&&s.alive.length>=3?{}:null;},
  text:()=>'유전자 사이에 새로운 조절 스위치가 생겨났습니다. 가장 번성한 세 종의 진화를 한 방향으로 크게 밀어 줄 수 있습니다.',
  ch:[{l:'지켜봅니다',d:'아무것도 하지 않습니다.',run:()=>'자연선택에 맡겼습니다'},
      {l:'더 크게',d:'몸 크기·다세포성이 늘어납니다. 큰 몸은 산소와 골격이 필요합니다.',cost:15,run:s=>{const ids=s.alive.map(i=>s.species[i]).sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.id);const k=shiftGenes(s,a=>ids.includes(a.sp),[['size',0.08],['multicell',0.12]]);return '개체군 '+k+'개가 더 크고 복잡해졌습니다';}},
      {l:'더 똑똑하고 협동적으로',d:'신경 복잡도·사회성·감각이 늘어납니다. 유지비도 늘어납니다.',cost:20,run:s=>{const ids=s.alive.map(i=>s.species[i]).sort((a,b)=>b.n-a.n).slice(0,3).map(x=>x.id);const k=shiftGenes(s,a=>ids.includes(a.sp),[['neural',0.1],['social',0.1],['sensing',0.08]]);return '개체군 '+k+'개가 더 영리하고 협동적이 되었습니다';}}]},
 smart:{t:'지성의 갈림길',rate:()=>0.8,cond:s=>{let best=null;for(const id of s.alive){const sp=s.species[id];const V=decode(sp.ref);if(V.neural>0.75&&V.multicell>0.5&&(!best||sp.n>best.n))best=sp;}return best&&!s.ms._ismart?{sp:best.id}:null;},
  pre:s=>{s.ms._ismart={t:s.t,y:s.years};},
  text:(s,c)=>`${E.spName(s.species[c.sp])}이(가) 도구를 쓰고 불을 다루기 시작했습니다. 이들의 앞날은?`,
  ch:[{l:'지켜봅니다',d:'자연선택에 맡깁니다.',run:(s,c)=>E.spName(s.species[c.sp])+'의 앞날은 그들 스스로에게 맡겨졌습니다'},
      {l:'문명을 꽃피웁니다',d:'이 종이 크게 번성하고 뇌가 더 발달합니다. 대신 불과 농업으로 CO₂가 늘어납니다.',run:(s,c)=>{const k=shiftGenes(s,a=>a.sp===c.sp,[['neural',0.12],['social',0.1]]);for(const a of s.agents)if(a.sp===c.sp)a.B=Math.min(a.ph.Bmax,a.B*2);s.atm.CO2+=0.004;return E.spName(s.species[c.sp])+' 개체군 '+k+'개가 문명을 일으켰습니다 — 대기 CO₂ 증가';}},
      {l:'시련을 줍니다',d:'이 종의 개체군 절반이 사라집니다. 살아남은 쪽은 더 강인해집니다.',run:(s,c)=>{let k=0;const out=[];for(const a of s.agents){if(a.sp===c.sp&&s.rng()<0.5){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);shiftGenes(s,a=>a.sp===c.sp,[['ttol',0.08],['radres',0.08]]);return E.spName(s.species[c.sp])+' 개체군 '+k+'개가 사라지고 남은 이들은 강인해졌습니다';}}]},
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
 const line='[결정] '+p.t+' → '+c.l+' — '+txt;logEv(s,'choice',line);s.choices=(s.choices||0)+1;return txt;};

/* ---------- 재미 요소: 신의 힘·업적·시대·위험한 선택 ---------- */
E.POWER_MAX=200;
E.EVCOST={bloom:20,mild:20,cambrian:35,ozone:20,vent:15,boom:15,impact:30,basalt:30,methane:25,grb:40,supernova:40,reversal:15,iceage:20,anoxia:25,plague:25,comet:15,flare:25,volcano:25,cool:20,oxygen:20,civTech:40,civPeace:25,civGreen:25,civWar:30,civPlague:25,civGreed:20};
E.COST={editAll:40,editSplit:30,select:25,interCall:20};
E.canSpend=(s,c)=>!s.cfg.power||s.power>=c;
E.spend=function(s,c){if(!s.cfg.power)return true;if(s.power<c)return false;s.power-=c;return true;};
// 선택지 비용·성공 확률(실패하면 다른 결과)
(function(){const X=(k,i,o)=>Object.assign(IEV[k].ch[i],o);
 X('asteroid',1,{cost:30,p:0.75,fail:s=>'궤도 수정 실패! '+EV.impact.run(s,true,10)});
 X('asteroid',2,{cost:20,p:0.85,fail:s=>'유도 실패, 대륙에 떨어졌습니다! '+EV.impact.run(s,true,10)});
 X('dominant',1,{cost:25});X('dominant',2,{cost:20});
 X('oxygen',1,{cost:20});X('oxygen',2,{cost:20});
 X('cold',1,{cost:25});X('cold',2,{cost:35,p:0.8,fail:s=>{s.fx.cold=Math.min(1,s.fx.cold+0.4);const k=killWhere(s,()=>0.1);return '유전자 주입이 부작용을 일으켰습니다! 개체군 '+pct(k)+' 소멸, 냉각은 계속됩니다';}});
 X('hot',1,{cost:20});X('hot',2,{cost:25});
 X('alien',1,{cost:10});X('alien',2,{cost:15,p:0.7,fail:s=>{const t=topSpecies(s);if(!t)return '실패';let k=0;for(const a of s.agents)if(a.sp===t.id&&s.rng()<0.6){a.B*=0.3;k++;}return '이식된 외계 유전자가 거부 반응을 일으켰습니다! '+E.spName(t)+' 개체군 '+k+'개가 쇠약해졌습니다';}});
 X('supernova',1,{cost:30});X('supernova',2,{cost:20});
 X('land',1,{cost:30,p:0.85,fail:s=>{const k=killWhere(s,a=>a.ph.V.habitat>0.2?0.4:0);return '내성 유전자가 제대로 발현되지 않았습니다! 해안 개체군 '+pct(k)+' 소멸';}});X('land',2,{cost:20});
 X('plague',1,{cost:15});X('plague',2,{cost:25,p:0.9,fail:(s,c)=>IEV.plague.ch[0].run(s,c)+' (면역 유전자가 듣지 않았습니다)'});
 X('volcano',1,{cost:20,p:0.8,fail:s=>'압력 조절 실패! '+EV.basalt.run(s)});X('volcano',2,{cost:10});
 X('flare',1,{cost:20});X('flare',2,{cost:25});
 X('smart',1,{cost:30,p:0.75,fail:(s,c)=>{let k=0;const out=[];for(const a of s.agents){if(a.sp===c.sp&&s.rng()<0.8){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);s.atm.CO2+=0.02;s.fx.dust=Math.min(1,s.fx.dust+0.4);return '문명이 전쟁으로 스스로 무너졌습니다! 개체군 '+k+'개 소멸, 잿더미가 하늘을 덮습니다';}});
 X('smart',2,{cost:15});
})();
const _resolve=E.resolve;
E.resolve=function(s,idx){const p=s.pending;if(!p)return null;const c=IEV[p.key].ch[idx];
 if(c.cost&&!E.spend(s,c.cost))return null;
 let ok=true;if(c.p&&s.rng()>c.p){ok=false;const run=c.run;c.run=c.fail;try{const t=_resolve(s,idx);s.lastOutcome={ok,txt:t};return t;}finally{c.run=run;}}
 const t=_resolve(s,idx);s.lastOutcome={ok,txt:t};return t;};
// 업적
const ACH=[
 ['split','첫 종 분화','두 번째 종이 갈라져 나왔습니다',10,s=>s.species.length>=2],
 ['d10','다양성 10종','살아있는 종 10종',10,s=>s.alive.length>=10],
 ['d50','다양성 50종','살아있는 종 50종',30,s=>s.alive.length>=50],
 ['d150','생명의 폭발','살아있는 종 150종',60,s=>s.alive.length>=150],
 ['oxy','물을 쪼개는 생명','산소 발생형 광합성 생물이 퍼짐',20,s=>!!s.ms.oxy],
 ['goe','대산화 사건','대기 산소 0.002 bar 돌파',40,s=>!!s.ms.goe],
 ['euk','복잡한 세포','진핵세포가 퍼짐',30,s=>!!s.ms.euk],
 ['multi','다세포의 탄생','다세포 생물 출현',50,s=>!!s.ms.multi],
 ['pred','먹이사슬','최초의 포식자 등장',30,s=>!!s.ms.pred],
 ['land','상륙 작전','생명이 육지로 진출',60,s=>!!s.ms.land],
 ['big','거인','몸길이 1 m 이상 생물',50,s=>!!s.ms.big],
 ['endo','따뜻한 피','항온 생물 등장',40,s=>!!s.ms.endo],
 ['smart','생각하는 존재','지적 생명체 출현',100,s=>!!s.ms.smart],
 ['web','균형 잡힌 생태계','종 20개 이상, 광합성·화학합성·섭취가 모두 생물량의 15% 이상',40,s=>{const h=s.hist[s.hist.length-1];return s.alive.length>=20&&h&&h.fP>0.15&&h.fC>0.15&&h.fH>0.15;}],
 ['deep','심해 정복','수심 선호 85% 이상인 종이 개체군 50개 이상',20,s=>s.alive.some(id=>{const sp=s.species[id];return sp.n>=50&&decode(sp.ref).depth>0.85;})],
 ['extreme','극한 생존자','최적 온도 87°C 이상 또는 -23°C 이하인 종이 번성',30,s=>s.alive.some(id=>{const sp=s.species[id];if(sp.n<30)return false;const t=decode(sp.ref).topt;return t>360||t<250;})],
 ['survive','대멸종 생존','대멸종 뒤 개체군이 다시 정점의 80%를 회복',50,s=>s.lastMass!=null&&s.t-s.lastMass>20&&s.agents.length>=s.massPeak*0.8],
 ['snowout','눈덩이 탈출','눈덩이 행성이 된 뒤 2억 년 넘게 생명 유지',50,s=>!!s.ms.snow&&s.years-s.ms.snow.y>2e8],
 ['alien','이방인','외계 계통이 1억 년 넘게 살아남음',30,s=>s.alive.some(id=>{const sp=s.species[id];return sp.parent<0&&sp.id>0&&s.years-sp.bornY>1e8;})],
 ['breed','품종 개량가','인공 선택으로 형질 평균을 크게 바꿈',30,s=>s.sel.some(se=>se.start!=null&&Math.abs((se.mean||0)-se.start)>0.15)],
 ['y10','10억 년의 역사','생명이 10억 년 지속',20,s=>s.years>=1e9],
 ['y30','30억 년의 역사','생명이 30억 년 지속',40,s=>s.years>=3e9],
 ['y50','50억 년의 역사','생명이 50억 년 지속',60,s=>s.years>=5e9],
 ['civ0','문명의 새벽','지적·사회적 종이 문명을 세움',80,s=>!!s.civ||!!(s.civHist&&s.civHist.length)],
 ['civ3','산업 혁명','문명이 산업 혁명에 도달',60,s=>!!(s.civ&&s.civ.stage>=3)||!!(s.civHist&&s.civHist.some(c=>c.stage>=3))],
 ['civ5','우주 시대','문명이 행성 궤도를 넘어섬',100,s=>!!(s.civ&&s.civ.stage>=5)||!!(s.civHist&&s.civHist.some(c=>c.stage>=5))],
 ['civ6','별들의 문명','항성 간 문명 달성',150,s=>!!s.civWin],
 ['civrec','잿더미에서','붕괴한 문명이 다시 더 높이 일어섬',60,s=>!!(s.civ&&s.civ.recovered)],
 ['god','결단의 신','선택 사건에서 5번 결정',20,s=>(s.choices||0)>=5],
];
E.ACH=ACH.map(([k,n,d,pts,f])=>({k,n,d,pts,f}));
E.RANKS=[[0,'떠도는 관찰자'],[100,'진화의 견습생'],[250,'생명의 정원사'],[450,'생태계의 조율자'],[700,'행성의 설계자'],[1000,'생명의 창조주']];
E.rankOf=sc=>{let r=E.RANKS[0][1];for(const [m,n] of E.RANKS)if(sc>=m)r=n;return r;};
function achCheck(s){for(const a of E.ACH){if(s.ach[a.k])continue;let ok=false;try{ok=a.f(s);}catch(e){}if(ok){s.ach[a.k]={y:s.years};s.score+=a.pts;if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+Math.round(a.pts/2));logEv(s,'ach',`업적 달성 — ${a.n} (+${a.pts}점${s.cfg.power?', 힘 +'+Math.round(a.pts/2):''})`);}}}
// 시대
function eraOf(s){const m=s.ms,A=s.agents;if(!A.length)return '';
 if(s.civ)return s.civ.name+' · '+CIV_ST[s.civ.stage].n;
 if(s.clim.ice>0.85)return '눈덩이 시대';
 if(s.lastMass!=null&&s.t-s.lastMass<40)return '대멸종 이후의 회복기';
 if(m.smart)return '지성의 시대';
 let land=0,big=0,multi=0,pred=0,euk=0,ox=0,chem=0;for(const a of A){const p=a.ph;if(!s.cell.ocean[a.c]&&p.V.habitat>0.5)land++;if(p.V.size>1)big++;if(p.multi>0.5&&p.V.size>1e-4)multi++;if(p.pred>0.4)pred++;if(p.euk)euk++;if(p.wP>0.4&&p.V.oxygenic)ox++;if(p.wC>0.5)chem++;}
 const n=A.length,f=x=>x/n;
 if(f(land)>0.1&&f(big)>0.02)return '육상 거인의 시대';
 if(f(land)>0.1)return '육상 생물의 시대';
 if(f(multi)>0.1&&f(pred)>0.05)return '포식자의 바다 시대';
 if(f(multi)>0.1)return '다세포 생물의 시대';
 if(f(euk)>0.3)return '진핵생물의 시대';
 if(f(ox)>0.3)return s.atm.O2>0.01?'산소의 시대':'남세균의 시대';
 if(f(chem)>0.4)return '열수구 미생물의 시대';
 return '원시 미생물의 시대';}
E.eraOf=eraOf;
function funTick(s){
 if(s.anim.length>20)s.anim.splice(0,s.anim.length-20);
 if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+10*s.cfg.tick/1e8);
 if(s.t%5!==0)return;
 achCheck(s);
 const e=eraOf(s);if(e&&e!==s.era){if(e===s._eraCand){s._eraCnt++;}else{s._eraCand=e;s._eraCnt=1;}
  if(s._eraCnt>=3||!s.era){const first=!s.era;s.era=e;s.eraY=s.years;if(!first&&!s.civ)logEv(s,'era','새 시대 — '+e);if(!s.civ){const sn=s.eraSeen||(s.eraSeen={});s.anim.push({k:'era',txt:e,re:!!sn[e]});sn[e]=1;}}}
}
E.funTick=funTick;

/* ---------- 문명 ---------- */
const CIV_ST=[
 {n:'수렵·채집',d:'불과 돌도구를 쓰는 무리 생활',dur:6e4},
 {n:'농업 혁명',d:'작물을 기르고 정착 마을을 이룹니다',dur:6e3},
 {n:'고대 문명',d:'도시·문자·금속. 불로 광석을 녹입니다',dur:4e3},
 {n:'산업 혁명',d:'화석 연료와 기계. 온실가스 배출이 시작됩니다',dur:300},
 {n:'정보 시대',d:'전기·컴퓨터·지구 규모의 연결',dur:150},
 {n:'우주 시대',d:'행성을 떠나 우주로. 소행성을 막을 수 있습니다',dur:2e3},
 {n:'항성 간 문명',d:'다른 별로 퍼져 나간 문명',dur:Infinity},
];
E.CIV_ST=CIV_ST;
E.CIV_REQ={neural:0.85,social:0.75,size:0.01,n:5};
const CSYL=['아','바','카','다','라','마','사','타','하','나','에','오','우','이','루','키','소','미','네','테'];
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
 const c={sp:sp.id,T0:s.clim.Ts,name:civName(s.rng)+' 문명',stage:0,since:s.years,born:s.years,emit:1,growth:1,nukes:false,defense:0,collapses:0,peak:0,log:[],aquatic:false};
 s.civ=c;for(const a of s.agents)if(a.sp===sp.id)a.civ=1;
 civLog(s,'civ',`문명의 새벽 — ${E.spName(sp)}이(가) 불을 다루고 무리를 이루어 ${c.name}을 세웠습니다`,'civ');
 s.anim.push({k:'era',txt:c.name+' 탄생'});
 // 문명은 수천 년 단위로 바뀌므로 시간 흐름을 자동으로 늦춥니다(문명이 사라지거나 별로 떠나면 되돌아갑니다)
 if(s.cfg.tick>1000){s.baseTick=s.cfg.tick;E.setTick(s,500);logEv(s,'event','문명을 관찰하기 위해 시간 흐름을 늦췄습니다(1단계 = 500년, 문명이 발전할수록 더 촘촘해집니다)');}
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
 if(!mem.length){civLog(s,'bad',`${c.name}이(가) 사라졌습니다 — 문명을 이룬 종이 모두 멸종했습니다`);s.civHist=(s.civHist||[]).concat([{name:c.name,stage:c.stage,from:c.born,to:s.years}]);s.civ=null;if(s.baseTick&&s.cfg.tick!==s.baseTick){E.setTick(s,s.baseTick);logEv(s,'event','시간 흐름이 지질 시간(1단계='+E.fmtYears(s.baseTick)+')으로 돌아왔습니다');}return;}
 const tk=s.cfg.tick;const C=s.cell;
 let land=0,hab=0,via=0,aggr=0;for(const a of mem){if(!C.ocean[a.c])land++;hab+=a.ph.V.habitat;via+=a.via;aggr+=a.ph.V.aggress;}
 hab/=mem.length;via/=mem.length;aggr/=mem.length;c.aquatic=hab<0.5;c.hab=hab;c.landFrac=land/mem.length;c.pop=mem.length;c.via=via;c.aggr=aggr;if(mem.length>c.peak)c.peak=mem.length;
 // 문명을 이끄는 종: 구성원은 세대를 거치며 새 종으로 갈라집니다(계통은 이어짐). 세운 종이 '멸종'으로 보여도 후손 종이 문명을 이어 가므로, 지금 가장 많은 종을 따로 기록합니다
 {const cnt={};let bi=c.sp,bn=-1;for(const a of mem){const v=(cnt[a.sp]=(cnt[a.sp]||0)+1);if(v>bn){bn=v;bi=a.sp;}}c.spNow=bi;c.spCnt=cnt;}
 civLandTry(s,c,mem,tk);
 // 문명 구성원: 협력·도구로 더 잘 살고 더 잘 퍼집니다
 const f=Math.min(1,tk/500);if(mem.length<s.cfg.cap*0.2){const bo=1+0.04*(c.stage+1)*c.growth*f;for(const a of mem){a.B=Math.min(a.ph.Bmax,a.B*bo+0.02*c.stage*f);}}
 // 다른 생물에 대한 압력(서식지 잠식·사냥)
 if(c.stage>=1){const occ=new Uint8Array(s.W*s.H);for(const a of mem)occ[a.c]=1;const press=Math.min(0.12,0.01*c.stage*(c.wild==='hunt'?1.8:c.wild==='keep'?0.6:1)*Math.min(1,tk/1000));for(const a of s.agents){if(a.civ||!occ[a.c])continue;if(c.wild==='keep'&&a.ph.wP>0.5){a.B=Math.min(a.ph.Bmax,a.B*1.05);continue;}a.B*=1-press;}}
 // 배출(산업 이후). 인류는 약 170년간 대기 CO2를 약 0.00013 bar 늘렸습니다
 if(c.stage>=3){const e=8e-5*(tk/100)*Math.min(1.5,mem.length/100)*c.emit*(c.stage>=4?1.3:1);s.atm.CO2+=Math.min(e,0.01);s.atm.CH4+=e*0.01;c.co2rate=e/(tk/100);}else if(c.stage>=1){s.atm.CH4+=2e-7*(tk/100);c.co2rate=0;}else c.co2rate=0;
 c.defense=c.stage>=5?0.95:c.stage>=4?0.5:0;
 // 다음 단계
 let block=null;
 if(c.stage>=1&&c.aquatic)block='물속에서는 불을 피울 수 없어 금속·기계 문명으로 나아갈 수 없습니다(육상 적응 50% 이상 필요)';
 else if(c.landTry)block='뭍으로 옮겨 가는 중입니다: 구성원 절반 이상이 육지에 정착해야 금속·기계 문명으로 나아갈 수 있습니다(육상 진화 시도 중)';
 else if(c.stage>=1&&s.atm.O2<0.1)block='대기 산소가 0.1 bar보다 적어 불이 잘 붙지 않습니다(금속을 녹이려면 불이 필요)';
 c.block=block;
 // 막혀 있으면 오래 느린 시간으로 둘 이유가 없습니다 → 지질 시간으로, 막힘이 풀리면 다시 느리게
 if(block){if(!c.landTry||s.years-(c.landY||s.years)>3e5)c.blockT=(c.blockT||0)+tk;if(c.blockT>5e4&&s.baseTick&&s.cfg.tick<s.baseTick){c.wasBlocked=1;E.setTick(s,s.baseTick);civLog(s,'event',c.name+'이(가) 정체에 빠졌습니다('+block.split('(')[0]+'). 시간 흐름을 지질 시간으로 되돌립니다');}}
 else{c.blockT=0;if(c.wasBlocked&&c.stage>=1&&s.cfg.tick>1000&&c.stage<6){c.wasBlocked=0;if(!s.baseTick)s.baseTick=s.cfg.tick;E.setTick(s,civTickFor(c));civLog(s,'event',c.name+'의 정체가 풀렸습니다. 시간 흐름을 다시 늦춥니다');}
  else if(s.cfg.tick<=1000&&c.stage<6&&s.cfg.tick!==civTickFor(c))E.setTick(s,civTickFor(c));}
 if(!block&&c.stage<6){const p=1-Math.exp(-tk/CIV_ST[c.stage].dur*Math.sqrt(c.growth));if(s.rng()<p){c.stage++;c.since=s.years;const st=CIV_ST[c.stage];civLog(s,'civ',`${c.name} — ${st.n}: ${st.d}`);s.anim.push({k:'era',txt:c.name+' · '+st.n});
   c.asked=c.asked||{};const ask={1:'civWild',3:'civInd',4:'civNuke',5:'civSpace'}[c.stage];if(ask&&!c.asked[ask]){c.asked[ask]=1;civAsk(s,ask);}
   if(c.stage===6){civLog(s,'big',`${c.name}이(가) 다른 별에 닿았습니다 — 이 행성의 생명은 이제 은하로 퍼져 나갑니다`);s.civWin=s.civWin||{y:s.years,name:c.name};
    s.civHist=(s.civHist||[]).concat([{name:c.name,stage:6,from:c.born,to:s.years,win:true}]);for(const a of mem)a.civ=0;s.civ=null;
    if(s.baseTick&&s.cfg.tick!==s.baseTick){E.setTick(s,s.baseTick);logEv(s,'event','시간 흐름이 지질 시간으로 돌아왔습니다');}return;}}}
 // 붕괴 위험(1000년당): 전쟁·기후·핵
 const agr=c.stage===1?0.1:1; // 농업 혁명 단계: 정착 농경은 쉽게 무너지지 않습니다(붕괴 위험 1/10). 무너져도 아래에서 후퇴하지 않을 확률이 따로 있습니다
 const pf=c.peaceUntil>s.years?0.2:1,war=0.012*aggr*(1+c.stage)*agr*pf,clim=(Math.max(0,0.45-via)*0.04+(c.stage>=3?Math.max(0,(s.clim.Ts-c.T0)-2)*0.05:0))*agr,nuke=c.nukes&&c.stage>=4?0.6*(0.3+aggr)*pf:0;
 c.risk={war,clim,nuke};
 if(c.stage>=1&&c.stage<6){let p=1-Math.exp(-(war+clim+nuke)*tk/1000);if(tk>2e4)p=Math.min(p,0.08);const fw=c.forceWar;c.forceWar=0;if(fw)p=1;if(s.rng()<p){
  const r=fw?nuke:s.rng()*(war+clim+nuke);let why,kill,drop;
  if(r<nuke){why='핵전쟁';kill=0.75;drop=c.stage;s.fx.dust=Math.min(1,s.fx.dust+0.7);s.fx.uv=Math.max(s.fx.uv,0.4);}
  else if(fw||r<nuke+war){why='대전쟁';kill=0.45;drop=c.stage>=2?Math.min(c.stage-1,2):c.stage;}
  else{why='기후 재앙과 기근';kill=0.4;drop=Math.min(c.stage,1);}
  // 농업 혁명 단계: 대전쟁·기근으로 개체군을 크게 잃어도 밭과 마을이 남으면 수렵·채집으로 돌아가지 않을 수 있습니다
  let held=false;if(c.stage===1&&drop>0&&r>=nuke){const ph=0.5+(c.wild==='keep'?0.15:c.wild==='hunt'?-0.1:0)+Math.min(0.15,(s.years-c.since)/4e4);if(s.rng()<ph){held=true;drop=0;}}
  let k=0;const out=[];for(const a of s.agents){if(a.civ&&s.rng()<kill){k++;C.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);
  if(held){c.held=(c.held||0)+1;c.lastCrisis=s.years;civLog(s,'bad',EN?`${c.name} survived a ${why} — lost ${k} populations, but its fields and villages held, so it stays in the Agricultural Revolution`:`${c.name}이(가) ${why}을 견뎌 냈습니다 — 개체군 ${k}개를 잃었지만 밭과 마을이 남아 농업 혁명 단계를 지켰습니다`);updateClimate(s);}else{
  c.stage=Math.max(0,c.stage-drop);c.since=s.years;c.collapses++;c.lastCollapse=s.years;c.collapsedFrom=c.stage+drop;
  civLog(s,'bad',EN?`${c.name} collapsed (${why}) — lost ${k} populations and fell back to the ${CIV_ST[c.stage].n} stage`:`${c.name} 붕괴 — ${why}${/[가-힣]$/.test(why)&&((why.charCodeAt(why.length-1)-0xac00)%28)?'으로':'로'} 개체군 ${k}개를 잃고 ${CIV_ST[c.stage].n} 단계로 후퇴했습니다`);updateClimate(s);}}}
 if(c.collapses&&c.stage>(c.collapsedFrom||0))c.recovered=true;
}
E.civTick=civTick;
// 문명 선택 사건(단계 진입 때 바로 묻습니다)
Object.assign(IEV,{
 civWild:{t:'다른 생물과의 관계',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name}이(가) 농사를 시작했습니다. 주변의 다른 생물들을 어떻게 대할 것인가?`,
  ch:[{l:'사냥하고 개척합니다',d:'문명이 빨리 성장하지만 주변 생물이 크게 줄어듭니다(대멸종 위험).',run:s=>{s.civ.wild='hunt';s.civ.growth=1.3;return '숲을 태우고 사냥터를 넓혔습니다';}},
      {l:'가축·작물로 길들입니다',d:'식물형 생물이 문명과 함께 번성합니다. 성장은 보통.',run:s=>{s.civ.wild='keep';return '작물과 가축을 길들이기 시작했습니다';}},
      {l:'자연과 공존합니다',d:'주변 생물 피해가 적습니다. 대신 성장이 느립니다.',run:s=>{s.civ.wild='coexist';s.civ.growth=0.75;return '숲과 바다를 지키며 천천히 성장하기로 했습니다';}}]},
 civInd:{t:'산업 혁명의 갈림길',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name}이(가) 기계를 발명했습니다. 어떤 에너지로 문명을 움직일 것인가? (지금 대기 CO₂ ${(s.atm.CO2*1000).toFixed(2)} mbar)`,
  ch:[{l:'화석 연료를 마음껏',d:'발전이 빠르지만 CO₂ 배출이 1.6배. 기후가 무너지면 문명도 무너집니다.',run:s=>{s.civ.emit=1.6;s.civ.growth*=1.4;return '석탄과 석유가 문명을 밀어 올립니다';}},
      {l:'균형을 잡습니다',d:'보통 속도, 보통 배출.',run:()=>'에너지원을 섞어 쓰기로 했습니다'},
      {l:'청정 에너지 우선',d:'배출을 30%로 줄이는 대신 발전이 느립니다.',cost:15,run:s=>{s.civ.emit=0.3;s.civ.growth*=0.7;return '태양·바람·핵융합 연구에 힘을 쏟습니다';}}]},
 civNuke:{t:'원자의 불',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name}이(가) 원자핵의 힘을 알아냈습니다. 포식성이 높은 종일수록 전쟁에 쓸 가능성이 큽니다(이 문명의 공격성 ${Math.round((s.civ.aggr||0)*100)}%).`,
  ch:[{l:'핵무기를 만듭니다',d:'핵전쟁으로 문명이 무너질 위험이 생깁니다.',run:s=>{s.civ.nukes=true;return '핵무기가 만들어졌습니다';}},
      {l:'국제 조약으로 금지',d:'핵전쟁 위험이 없습니다.',cost:10,run:s=>{s.civ.nukes=false;return '핵무기 금지 조약이 맺어졌습니다';}}]},
 civSpace:{t:'우주로',rate:()=>0,cond:s=>s.civ?{}:null,
  text:s=>`${s.civ.name}이(가) 행성 궤도에 올랐습니다. 이제 무엇에 힘을 쏟을 것인가?`,
  ch:[{l:'별을 향해 전력 질주',d:'항성 간 문명으로 가는 속도가 2배.',run:s=>{s.civ.growth*=2;return '다른 별로 향하는 배를 짓기 시작했습니다';}},
      {l:'고향 행성을 먼저 복원',d:'대기 CO₂를 산업 이전 수준 쪽으로 되돌리고 기후 위험을 줄입니다. 우주 진출은 느려집니다.',cost:20,run:s=>{s.atm.CO2=Math.max(s.atm.CO2*0.4,4e-4);s.civ.emit=0.1;s.civ.growth*=0.7;return '탄소를 다시 땅속에 가두며 행성을 되살립니다';}}]},
});

/* ---------- 유전자 조작·인공 선택·이름 ---------- */
E.editSpecies=function(s,spId,g,mode){
 g=normShare(new Float32Array(g));const sp=s.species[spId];const mem=s.agents.filter(a=>a.sp===spId);if(!mem.length)return null;
 let target=sp,list=mem;
 if(mode==='split'){list=mem.filter((_,i)=>i%2===0);target=newSpecies(s,sp,g,(E.spName(sp)+' (조작)').slice(0,40));}
 else{sp.ref=new Float32Array(g);const V=decode(g);sp.desc=E.describe(V);sp.kind=E.kindOf(V);sp.edited=true;}
 for(const a of list){a.g=new Float32Array(g);a.sp=target.id;a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;}
 countSpecies(s);
 logEv(s,'event','[유전자 조작] '+E.spName(sp)+(mode==='split'?' 개체군 '+list.length+'개를 새 종 '+E.spName(target)+'(으)로 분리':' 전체('+list.length+'개)의 유전체를 다시 썼습니다'));
 return target;
};
E.addSelection=function(s,spId,gi,dir,str){const id=s.sel.length;let sm=0,sn=0;for(const a of s.agents)if(a.sp===spId){sm+=a.g[gi];sn++;}const se={id,root:spId,gi,dir,str,on:true,mean:sn?sm/sn:0,start:sn?sm/sn:0,from:s.years};s.sel.push(se);let k=0;for(const a of s.agents)if(a.sp===spId){a.sel=id;k++;}
 logEv(s,'event',`[인공 선택] ${E.spName(s.species[spId])} 계통에서 '${GENES[gi].n}'이(가) ${dir>0?'높은':'낮은'} 개체군을 우대하기 시작`);return se;};
E.stopSelection=function(s,id){const se=s.sel[id];if(!se)return;se.on=false;logEv(s,'event',`[인공 선택] '${GENES[se.gi].n}' 선택 중지`);};
/* 숲속의 담: 뭍에 사는 식물 종의 이름을 '담'·'숲속의 담'(띄어쓰기 무시) 또는 'Dam'·'Dam in the forest'·'Dam of the Forest'(대소문자 무시)로 바꾸면 숲의 신이 깨어납니다 */
const damKey=n=>String(n||'').replace(/\s+/g,'').toLowerCase();const DAM_NAMES=['담','숲속의 담','dam','dam in the forest','dam of the forest'].map(damKey);
E.damName=n=>DAM_NAMES.includes(damKey(n));
E.damOK=sp=>{const V=decode(sp.ref);return E.kindOf(V)==='plant'&&V.habitat>0.55;};
E.damAlive=s=>{const d=s.dam;if(!d)return false;const sp=s.species[d.sp];return !!sp&&sp.died<0&&E.damName(E.spName(sp));};
function damHold(s,k,on){const d=s.dam;if(!d)return;d.h=d.h||{};if(on&&!d.h[k])logEv(s,'tip',"[주의] 원래라면 @@ 티핑포인트를 넘었을 수치입니다. 숲의 신 담이 막고 있지만, 담이 사라지면 곧바로 넘어갈 수 있습니다".replace('@@',{"soil":"사막화","eux":"해양 황화","col":"생태계 붕괴"}[k]),'dam_hold');d.h[k]=!!on;}
E.rename=function(s,spId,name){const sp=s.species[spId];const nm=(name||'').trim().slice(0,40);if(nm&&E.damName(nm)&&!E.damOK(sp))return 'blocked'; // 숲의 이름은 육상 식물에만
 sp.custom=nm||null;
 if(nm&&sp.died<0&&E.damName(nm)&&E.damOK(sp)&&!(E.damAlive(s)&&s.dam.sp===spId)){const first=!s.ms.damgod;s.dam={sp:spId,y:s.years,h:{}};if(first)s.ms.damgod={t:s.t,y:s.years};logEv(s,'big',first?"비밀 마일스톤 — 숲의 신 탄생: 숲의 이름을 얻은 식물이 깨어났습니다. 이 종이 살아 있는 동안 사막화·해양 황화·생태계 붕괴가 문턱을 넘지 않습니다":"숲의 신 담이 다시 깨어났습니다 — 이 종이 살아 있는 동안 사막화·해양 황화·생태계 붕괴가 문턱을 넘지 않습니다",'damgod');return 'dam';}
 return null;};

/* ---------- 티핑포인트 ----------
 양의 되먹임이 있는 상태는 문턱을 넘으면 스스로 굴러가고, 되돌리려면 넘어간 문턱보다 훨씬 좋은 조건이 필요합니다(이력 현상). */
E.TIP={soilVc:0.4,soilG:1e7,soilE:1e6,euxOn:1,euxOff:0.5,colOn:0.2,colOff:0.45,goe:0.001};
function tipTick(s,lfill,tk){const C=s.cell,N=s.W*s.H,dt=s.cfg.tick,T=s.tip,TP=E.TIP;
 const dam=E.damAlive(s);if(s.dam&&!dam&&!s.dam.gone){s.dam.gone=true;s.dam.h={};const dsp=s.species[s.dam.sp];logEv(s,'bad',dsp&&dsp.died>=0?"숲의 신 담이 멸종했습니다 — 티핑포인트를 막아 주던 보호가 끝났습니다":"숲의 신이 이름을 잃었습니다 — 티핑포인트를 막아 주던 보호가 끝났습니다",'damgone');}
 // ① 토양–식생: 식물이 흙을 만들고, 흙이 식물을 키웁니다. 식생이 문턱 아래로 줄면 흙이 씻겨 나갑니다
 const g=dt/TP.soilG,e=dt/TP.soilE;let hm=0,la=0,gr=0;
 for(let c=0;c<N;c++){if(C.ocean[c])continue;const cp=C.capP[c];const v=cp>0?lfill[c]/cp:0;let S=C.hum[c];
  S=v>0.03?(S+g*v)/(1+g*v+e*Math.max(0,1-v/TP.soilVc)):S/(1+e);C.hum[c]=S;const ar=C.area[c];hm+=S*ar;la+=ar;if(S>0.4)gr+=ar;}
 s.humMean=la?hm/la:0;const so=T.soil;so.gf=la?gr/la:0;so.peak=Math.max(so.peak*Math.exp(-dt/3e8),so.gf);
 const dwell=so.y==null||s.years-so.y>1e8; // 짧은 출렁임은 상태 전환으로 치지 않습니다
 if(so.state!=='green'&&so.gf>0.25&&(so.state==='none'||(so.gf>0.8*so.peak&&dwell))){if(so.state==='desert'){logEv(s,'good','토양·식생이 되살아났습니다 — 사막화를 되돌렸습니다');}else logEv(s,'tip','티핑포인트: 육지 녹화 — 식물과 토양이 서로를 키우는 체계가 자리 잡았습니다. 풍화가 빨라져 CO₂가 줄고 행성이 식습니다','tip_green');so.state='green';so.y=s.years;}
 else if(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25&&dwell){if(dam)damHold(s,'soil',true);else{so.state='desert';so.y=s.years;so.n++;logEv(s,'tip','티핑포인트: 사막화 — 식생이 무너지자 흙이 씻겨 나가 식물이 다시 자리 잡기 어려워졌습니다','tip_desert');}}
 if(dam&&!(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25))damHold(s,'soil',false);
 // ② 해양 황화: 산소 공급보다 소비(영양분·수온)가 커지면 황산염 환원균이 황화수소를 뿜고, 그것이 산소를 더 빼앗습니다
 s.Tbase+=(s.clim.Ts-s.Tbase)*(1-Math.exp(-dt/5e7));
 const eu=T.eux;const raw=0.01*(1+2.5*s.fx.bloom)*(1+0.35*Math.max(0,Math.log2((s.phos||2)/2)))/* 인산염이 많으면 부영양화 */*(1+Math.min(0.6,Math.max(0,s.clim.Ts-Math.max(291,s.Tbase))/6))/Math.max(1e-4,s.atm.O2);
 const D=raw*(eu.on?1.8:1);eu.D+=(D-eu.D)*Math.min(1,dt/1e6*0.5);
 if(s.atm.O2<0.006&&eu.armed){eu.armed=false;eu.on=false;} // 산소가 원생누대 수준으로 돌아가면 '무너질 산소 바다'가 더는 없습니다
 if(s.atm.O2>0.05)eu.armed=true; // 바다 전체에 산소가 퍼진 뒤에야 '산소 바다'가 무너질 수 있습니다
 if(dam&&!(eu.armed&&!eu.on&&eu.D>TP.euxOn))damHold(s,'eux',false);
 if(eu.armed){if(!eu.on&&eu.D>TP.euxOn){if(dam)damHold(s,'eux',true);else{eu.on=true;eu.y=s.years;eu.n++;logEv(s,'tip','티핑포인트: 해양 황화 — 바다가 산소를 잃고 황화수소로 가득 찼습니다. 황화수소가 산소를 더 빼앗아 스스로 지속됩니다','tip_eux');}}
  else if(eu.on&&eu.D<TP.euxOff){eu.on=false;eu.y=s.years;logEv(s,'good','바다에 산소가 돌아왔습니다 — 해양 황화가 끝났습니다');}}
 eu.e+=((eu.on?1:0)-eu.e)*Math.min(1,dt/2e6);if(eu.e<0.003)eu.e=0;
 // ③ 생태계 붕괴: 다양성·기능이 무너지면 회복력이 빠르게 줄고, 되살아나는 데는 훨씬 오래 걸립니다
 if(s.t%5===0||!s.eco)s.eco=E.ecology(s);
 const co=T.col,Sn=s.alive.length;co.Smax=Math.max(co.Smax*Math.exp(-dt/5e7),Sn);
 const tgt=(s.eco?s.eco.stab:0)*Math.min(1,Sn/(0.5*co.Smax));co.R+=(tgt-co.R)*(1-Math.exp(-dt/(tgt<co.R?1e6:1e7)));
 if(co.R>0.5)co.armed=true;
 if(dam&&!(co.armed&&!co.on&&co.R<TP.colOn))damHold(s,'col',false);
 if(co.armed&&!co.on&&co.R<TP.colOn){if(dam)damHold(s,'col',true);else{co.on=true;co.y=s.years;co.n++;logEv(s,'tip','티핑포인트: 생태계 붕괴 — 기능 그룹이 무너져 영양분 순환이 끊겼습니다. 회복에 수천만 년이 걸릴 수 있습니다','tip_col');}}
 else if(co.on&&co.R>TP.colOff){co.on=false;co.y=s.years;logEv(s,'good','생태계가 회복됐습니다 — 먹이그물과 영양분 순환이 다시 이어졌습니다');}
}
E.tipRisk=function(s){const T=s.tip,TP=E.TIP;const dh=E.damAlive(s)&&s.dam.h||{};return {
 goe:{v:T.goe.done?1:Math.min(1,s.atm.O2/TP.goe),on:T.goe.done},
 soil:{held:!!dh.soil,v:T.soil.state==='green'?Math.max(0,1-(T.soil.gf/Math.max(1e-6,T.soil.peak)-0.45)/0.55):0,on:T.soil.state==='desert'},
 eux:{held:!!dh.eux,v:T.eux.armed?Math.min(1.5,T.eux.D/(T.eux.on?TP.euxOff:TP.euxOn)):0,on:T.eux.on},
 col:{held:!!dh.col,v:T.col.armed?Math.min(1.5,TP.colOn/Math.max(0.01,T.col.R)):0,on:T.col.on}};};
/* ---------- 생태계 분석 ----------
 영양 단계(TL): 생산자=1, 분해자=2(죽은 유기물이 1단계), 포식자=1+먹이의 평균 TL(최근 실제로 먹은 양으로 가중).
 혼합영양은 에너지를 얻는 비율대로 섞습니다. 다양성은 섀넌 지수 H=-Σp·ln p, 균등도 J=H/ln S. */
E.ROLES={prodP:['광합성 생산자','#7ddc6a'],prodC:['화학합성 생산자','#ffb36b'],mix:['혼합영양','#c9d36b'],dec:['분해자','#b48a6a'],cons:['1차 소비자','#6cc6ff'],top:['상위 포식자','#ff6b8a']};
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
 // 핵심종: 먹이 관계로 이어진 종이 많은데 생물량은 적은 종(사라지면 영향이 몸집보다 큽니다)
 for(const m of L){const deg=m.prey+m.preds;m.key=deg*(m.TL-0.5)/Math.sqrt(Math.max(0.002,m.bio/totB));}
 const key=L.filter(m=>m.prey+m.preds>=3).sort((a,b)=>b.key-a.key).slice(0,3).map(m=>m.id);
 // 안정성: 기능 그룹마다 같은 일을 하는 종이 여럿 있을수록(중복성), 고를수록, 먹이 관계가 촘촘할수록 높습니다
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
 if(euk>th)once('euk','진핵세포 출현 — 핵을 가진 복잡한 세포가 퍼졌습니다');
 if(oxy>th)once('oxy','산소 발생형 광합성 생물이 퍼지기 시작했습니다');
 if(s.atm.O2>0.002)once('goe','대산화 사건 — 대기 산소가 2 mbar(지금의 1%)를 넘었습니다','big');
 if(s.atm.O2>0.1)once('o2hi','산소가 현재 지구의 절반 수준(0.1 bar)에 도달했습니다');
 if(pred>th)once('pred','최초의 포식자 등장 — 먹고 먹히는 관계가 시작됐습니다');
 if(sex>th)once('sex','유성생식이 널리 퍼졌습니다');
 if(multi>th)once('multi','다세포 생물 출현','big');
 if(land>th)once('land','생명이 육지로 올라왔습니다','big');
 if(big>th)once('big','몸길이 1 m가 넘는 대형 생물 등장');
 if(endo>th)once('endo','체온을 스스로 조절하는 항온 생물 등장');
 if(smart>=3)once('smart','고도의 신경계를 가진 지적 생명체 출현','big');
 if(s.alive.length>=50)once('div50','종 다양성 50종 돌파');
 if(s.alive.length>=200)once('div200','종 다양성 200종 돌파');
 if(s.clim.ice>0.85)once('snow','눈덩이 행성 — 표면 대부분이 얼어붙었습니다','bad');
 s.recentPeak=Math.max(s.recentPeak*0.995,n);
 if(n<s.recentPeak*0.45&&s.recentPeak>60&&(!s.lastMass||s.t-s.lastMass>60)){s.lastMass=s.t;s.massPeak=s.recentPeak;logEv(s,'bad','대멸종 — 개체군이 최근 정점의 '+Math.round(n/s.recentPeak*100)+'%로 줄었습니다','mass');s.recentPeak=n;}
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
// 시드 시험: 같은 설정으로 처음 몇 단계를 미리 돌려 봅니다(결정적이라 실제 실행과 같습니다)
E.trySeed=function(cfg,seed,T){const c=Object.assign({},cfg,{sim:Object.assign({},cfg.sim,{seed})});const s=E.init(c);s.noInteract=true;
 for(let i=0;i<T&&!s.over;i++){E.step(s);if(s.pending){s.pending=null;}}
 return {seed,n:s.agents.length,sp:s.alive.length,dead:s.over?s.over.text:null};};
E.seedTicks=tick=>Math.max(30,Math.min(150,Math.floor(3.9e8/tick)));
E.fmtYears=function(y){if(EN){const a=Math.abs(y);if(a<1e4)return Math.round(y).toLocaleString('en-US')+' yr';if(a<1e6){const v=y/1e3;return (Math.abs(v)<100?v.toFixed(1):Math.round(v))+' kyr';}if(a<1e9){const v=y/1e6;return (Math.abs(v)<10?v.toFixed(2):Math.abs(v)<100?v.toFixed(1):Math.round(v))+' Myr';}const v=y/1e9;return (Math.abs(v)<10?v.toFixed(2):v.toFixed(1))+' Gyr';}
 if(y<1e4)return Math.round(y)+'년';if(y<1e8){const v=y/1e4;return (v<10?v.toFixed(1):Math.round(v).toLocaleString())+'만 년';}const v=y/1e8;return (v<10?v.toFixed(2):v<100?v.toFixed(1):Math.round(v))+'억 년';};

window.EVO=E;
})();
