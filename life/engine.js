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
const iceL=T=>0.15*clamp((T-213)/45,0,1); // 얼음 밑의 빛. 해마다 녹았다 어는 얇은 바다 얼음은 햇빛의 약 15%를 통과시키지만, 추울수록 얼음이 두꺼워져 −60°C 아래에서는 빛이 전혀 닿지 않습니다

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
 {k:'size',n:'몸 크기',c:'b',min:1e-6,max:30,log:1,u:'m',def:1.5e-6,d:'클수록 세대가 길어 진화가 느립니다',x:[['multicell','0.1 mm 이상은 다세포성이 필요'],['cell','원핵형은 2 µm보다 커지면 손해입니다'],['aerobic','큰 몸은 산소 호흡이 필요'],['skeleton','육지에서 크면 골격 필요(중력)'],['planet.mass','행성 중력이 강할수록 더 튼튼해야'],['maturity','클수록 세대가 깁니다']]},
 {k:'cell',n:'세포 구조',c:'b',opt:['원핵형(세균형)','진핵형'],def:0,d:'원핵형은 단순하고 빨리 불어나며, 진핵형은 핵과 세포소기관이 있어 크고 복잡한 몸을 만들 수 있습니다',x:[['multicell','원핵형은 군체 수준(35%)까지만'],['size','원핵형은 2 µm보다 커지면 손해입니다'],['growth','원핵형이 더 빨리 증식합니다']]},
 {k:'multicell',n:'다세포성',c:'b',def:0,d:'세포가 모여 역할을 나누는 정도',x:[['cell','진핵형이어야 진짜 다세포가 가능'],['size','큰 몸의 전제'],['neural','신경계의 전제']]},
 {k:'skeleton',n:'골격',c:'b',opt:['없음','정수압 골격','외골격','내골격'],vals:[0,.22,.5,.9],def:0,d:'정수압 골격은 물주머니(지렁이), 외골격은 껍데기 갑옷(곤충·게), 내골격은 뼈(척추동물)',x:[['size','육지 대형화의 조건'],['planet.mass','중력↑ → 더 강한 골격 필요'],['armor','외골격은 방어를 겸하지만 1 m 이상은 어렵습니다']]},
 {k:'armor',n:'외피·껍질',c:'b',def:.1,d:'세포벽·껍데기·갑옷',x:[['aggress','포식자로부터 몸을 지킵니다'],['radres','자외선 차단'],['motility','무거우면 비용↑']]},
 {k:'motility',n:'운동성',c:'b',def:.2,d:'편모 → 지느러미 → 다리',x:[['sensing','감각과 함께 사냥·도피 효율↑'],['hetero','포식에 필수'],['symmetry','좌우 대칭과 잘 어울립니다']]},
 {k:'sensing',n:'감각 기관',c:'b',def:.05,d:'안점 → 눈. 좋은 서식지를 고르고 사냥·도망에 유리',x:[['neural','정보를 처리할 뇌와 함께 효과적'],['motility','더 좋은 곳으로 이동']]},
 {k:'neural',n:'신경 복잡도',c:'b',def:0,d:'뇌의 크기와 복잡도. 유지비가 매우 큽니다',x:[['multicell','다세포성만큼만 발현'],['size','뉴런의 수는 몸 크기를 따릅니다'],['social','무리 생활과 협동 사냥'],['thermo','뇌와 항온성 모두 에너지가 많이 듭니다']]},
 {k:'thermo',n:'체온 조절',c:'b',opt:['변온','부분 항온','항온'],vals:[0,.5,1],def:0,d:'항온성은 바깥 온도가 변해도 체온을 유지하지만 에너지를 많이 씁니다(뭍에서는 몸이 약 4 cm, 물속에서는 약 1 m부터 온전히 작동)',x:[['size','작은 몸은 겉면이 넓어 열을 금세 잃습니다'],['topt','바깥 온도 변화에 둔감해집니다'],['planet.tilt','계절이 큰 행성에서 유리']]},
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
const _pigCache={},PTAIL=0.25;
const gau=(l,c,w)=>Math.exp(-((l-c)**2)/(2*w*w));
/* 땅에 닿는 빛: 푸른빛은 공기에 흩어져 일부가 우주로 되돌아가고(레일리 산란), 수증기가 720, 820, 940 nm를 먹습니다 */
const skyT=l=>(1-0.12*gau(l,722,8))*(1-0.16*gau(l,822,14))*(1-0.5*gau(l,942,24))/(1+0.0062*Math.pow(l/1000,-4.05));
/* 색소의 파장이 얼마나 쓸모 있는가. 색소는 자기 파장의 빛을 가장 잘 받고, 더 짧은 파장의 빛은 보조 색소가 모아 넘겨줍니다(PTAIL). 그래서 파장이 길수록 모을 수 있는 광자가 많지만, 광자 하나의 에너지는 작아집니다.
 물을 쪼개는 광합성은 두 광계로 약 750 nm까지가 한계이고(엽록소 f), 그보다 긴 빛을 쓰려면 광계를 셋 이어야 해서 산소 하나에 드는 광자가 8개에서 12개로 늘고 장치도 더 듭니다(Kiang 외 2007). 그래서 태양 같은 별에서는 680 nm 언저리가, 붉은 왜성에서는 1000 nm 언저리가 가장 유리합니다. 물을 쪼개지 않는 세균은 약 1040 nm까지 씁니다 */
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

/* 프리셋 행성의 거리. 같은 빛을 받아도 별빛의 색과 하루의 길이에 따라 기온이 달라집니다. 붉은 별빛은 행성을 더 잘 데우고, 낮면이 고정되어 천천히 도는 행성은 낮면에 두꺼운 구름이 생겨 식습니다(Yang 외 2014). 그래서 태양 둘레에 있을 때와 같은 기온이 되는 거리를 기후 모형으로 찾습니다. 별의 나이와 질량을 모르면 거주 가능 구역의 자리로 어림합니다 */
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
function co2Land(s){const c=s.atm.CO2,ci=0.7*c,G=4.3e-5*s.atm.O2/0.21;return Math.max(0.42*c/(c+3e-5)/* C₄ 식물 */,Math.min(1.1,4.57*Math.max(0,ci-G)/(4*ci+8*G)));} // 잎이 우거지면 빛이 모자라므로 전자 전달 한계식을 씁니다(Farquhar 외 1980). CO₂가 280에서 560 ppm으로 늘면 생산이 약 35% 늡니다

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
const needMul=l=>clamp(l<-0.5?(l+4)/5.5:0.636+0.05*(l+0.5),0,1); // 몸이 클수록 일을 나눠 맡는 세포와 조직의 종류가 늘어야 합니다(Bell & Mooers 1997). 다만 30 cm를 넘으면 더 늘지 않아도 됩니다. 쥐와 고래는 세포의 종류가 비슷합니다
const crumb=(p,V)=>V.motility>0.2?clamp(1-(p.ls+1.5)/1.75,0.15,1):1; // 부스러기만 먹고 살 수 있는 것은 진드기·지렁이·새우처럼 작은 동물입니다. 몸이 수십 cm를 넘는 동물은 살아 있는 풀이나 고기를 먹어야 합니다
function pack(p,V){const act=Math.max(p.wH,V.motility),aer=p.aerT;const q=p.q;
 q[0]=V.habitat;q[1]=V.depth;q[2]=V.topt;q[3]=p.ttol;q[4]=1-p.homeo;q[5]=p.migr?1-0.6*p.migr:1;q[6]=p.euk?1:0;q[7]=p.multi;q[8]=p.thermo;q[9]=V.phopt;
 q[10]=V.saltopt;q[11]=12+0.35*V.saltopt;q[12]=Math.exp(-5*(0.12+V.depth));q[13]=1-0.4*V.armor;q[14]=V.radres*1.5;q[15]=1-V.o2tol;q[16]=1-(aer===2?1:aer===1?0.6:0);q[17]=clamp((p.ls+3.3)/4.3,0,1.2)*(0.35+0.65*act)+3*BRC(p.neural)*p.brT/* 산소는 에너지를 쓰는 만큼 듭니다. 사람의 뇌는 무게의 2%로 산소의 20%를 씁니다 */+0.6*p.thermo/* 온혈동물은 쉬는 동안에도 산소를 몇 배로 씁니다. 그래서 순환계가 있어야 하고, 산소가 옅으면 살 수 없습니다. 큰 포유류는 산소가 늘어난 뒤에 나왔습니다(Falkowski 외 2005) */;q[18]=p.aer;q[19]=p.o2cap||1;
 q[20]=p.ls;q[21]=act;q[22]=3.5*(p.vasc||0);q[23]=p.wP>0.5?Math.max(p.skel,0.9*p.vasc):p.skel;q[24]=p.skelT===2&&p.wP<=0.5?0.25*Math.max(0,p.ls+1.5)+1.2*Math.max(0,p.ls-0.3):0;q[25]=1-(p.dry||0);q[26]=p.mDef*2+(p.euk?0:3*Math.max(0,p.ls+1.7))/* 세포 안에 물질을 나르는 틀이 없는 세균은 확산에만 기대므로 크게 자라지 못합니다. 지금까지 찾은 가장 큰 세균이 약 1~2 cm입니다(Volland 외 2022) */;q[27]=p.mutLoad+0.4*Math.max(0,Math.log((26+2*V.ttol)/62))/* 만능의 대가: 아주 넓은 온도를 견디는 몸은 어느 온도에서도 으뜸이 되지 못합니다. 추위에 맞게 부드러운 효소는 더위에 풀리고, 더위에 맞게 단단한 효소는 추위에 굳기 때문입니다(Seebacher 외 2015) */;q[28]=1-0.25*p.neural;q[29]=p.wP;
 q[30]=p.wC;q[31]=p.wH;q[32]=p.gainMul;q[33]=p.detr;q[34]=p.tall;q[35]=V.oxygenic;q[36]=aer;q[37]=V.symbio;q[38]=p.nfixG;q[39]=p.forage;
 q[40]=p.mito;q[41]=p.cost;q[42]=p.dorm;q[43]=p.Bmax;q[44]=p.pig;q[45]=p.zi;q[46]=p.pigF==null?1:p.pigF;q[47]=V.pigment;q[48]=p.pred;q[49]=p.disease;
 q[50]=1-0.6*p.multi;q[51]=0.3+0.7*V.oxygenic;q[52]=0.3+0.7*V.depth;q[53]=p.euk?0.05+0.95*clamp((p.multi-0.4)/0.2,0,1)*clamp((p.ls+3)/1.5,0,1):0.05;q[54]=p.move;q[55]=p.repro;q[56]=p.sexUse;q[57]=V.sensing;q[58]=V.motility;q[59]=1+0.525*p.tall;
 q[60]=Math.exp((p.euk?clamp(2*(p.ls+4.7),0,3):0)+3.5*p.tall);q[61]=Math.pow(Math.max(1e-7,V.size),0.25);q[62]=Math.log10(Math.max(1e-7,V.size));q[63]=V.aggress;
 q[64]=Math.pow(p.wP,1.5);q[65]=Math.pow(p.wC,1.5);q[66]=Math.pow(p.wH*(1-V.aggress),1.5);q[67]=p.multi>0.42?0.3+(1-0.3)*Math.pow(Math.min(1,1.3*p.tall),2):LF;/* 뿌리도 물관도 없는 땅 껍질은 비가 온 뒤에만 자라서, 덩어리를 이루어도 지금 육상 생산의 14%쯤에 그칩니다(Planavsky 외 2021). 이끼와 지의류의 숲은 25~30%쯤입니다(Porada 외 2016) */q[68]=p.multi>0.4&&p.ls>-4?1:0;q[69]=p.wP>0.5?p.tall:0;
 q[70]=p.multi>0.4?0.35*crumb(p,V):0.38;q[71]=(p.multi>0.4&&V.motility>0.2?0.45*crumb(p,V):0.9);q[72]=Math.pow(p.wP,1.5)*(p.multi<0.42?1+(2.5-1)*clamp((p.wP-0.5)/0.4,0,1):1);q[73]=p.costM;q[74]=p.multi>0.42?Math.pow(10,-1.3*Math.max(0,p.ls)):0.1;}/* 74: 불이나 가뭄이 지나간 열린 땅을 먼저 차지하는 능력. 풀과 떨기나무는 몇 주에서 몇 해면 다시 덮지만 큰 나무는 수십 년이 걸립니다 */ // 72: 바다에서 빛을 얻는 능력. 광합성에 몰두하는 플랑크톤은 며칠마다 갈라지므로, 뜯어 먹혀 수가 적어져도 빛과 양분을 거의 다 씁니다. 바다 식물의 무게는 뭍의 500분의 1인데 해마다 만드는 양은 비슷합니다(Field 외 1998; Bar-On 외 2018) // 70·71: 죽은 유기물을 먹는 능력(바다·뭍). 물에 녹은 유기물은 겉면이 넓은 세균이 거의 다 빨아들이고, 뭍에서는 세균과 균사를 뻗는 균류가 분해의 90%쯤을 맡습니다. 돌아다니는 동물은 부스러기만 먹습니다(Azam 외 1983; Swift 외 1979) // 64~66: 빛·화학물질·유기물을 얻는 능력. 여러 가지를 조금씩 하면 하나만 잘하는 쪽보다 효율이 떨어집니다(세포막·효소·유전자를 나눠 써야 합니다). 67: 잎 넓이(뭍), 68: 바닥에 붙어 사는 큰 몸
/* 몸의 얼개가 허락하는 번식 방식. 몸을 둘로 나누거나 싹을 틔우는 번식은 해면·산호·납작벌레처럼 단순한 동물에게만 남아 있고, 포자로 번식하는 동물은 없습니다. 처녀생식은 코모도왕도마뱀이나 상어 같은 큰 동물도 합니다. 식물과 균류는 곁가지나 균사 조각으로 늘 수 있고, 균류와 씨앗이 없는 뭍식물은 모두 홀씨로 퍼집니다. 고사리와 이끼의 홀씨는 땅에서 싹터 난자와 정자를 만들므로, 물이 있어야 다음 세대로 이어집니다. 몸 안에서 수정하면 정자를 물에 뿌리지 않고, 씨앗을 맺으면 홀씨를 날리지 않습니다 */
const rpMask=(V,mu)=>(V.cell_i!==1?7:!mu?127:V.photo<0.5&&V.motility>0.2?V.skeleton_i>=2||V.size>0.1||V.neural>0.35&&V.size>1e-3?120:123:126)&(mu&&V.repro&32?V.photo>=0.5&&V.habitat>HIN?107:111:127),rpBase=(V,mu)=>!mu?1:V.photo<0.5&&V.motility>0.2?16:2,rpMust=(V,mu)=>mu&&V.habitat>HIN&&(V.photo>=0.5?!(V.repro&32):V.motility<0.2)?(V.photo>=0.5?20:4):0;
const rpBits=V=>{const mu=isMC(V),m=V.repro&rpMask(V,mu)|rpMust(V,mu);return m&63?m:m|rpBase(V,mu);};
const mobA=(p,V)=>p.euk&&p.multi>0.42&&p.wP<0.5&&V.motility>0.2; // 돌아다니는 동물
/* 새끼는 죽은 집단이 쓰던 자리를 물려받습니다. 한 단계마다 수백 개를 새로 만들고 버리면 브라우저가 메모리를 치우느라 멈칫거리기 때문입니다. own: 새끼로 태어나 자리를 혼자 쓰는 집단만 물려줍니다 */
const PP=[],GP=[],gone=[],blankP=()=>({V:blankV(),q:new Float64Array(75),own:1,lite:0,wP:0.1,wC:0.1,wH:0.1,ls:0.1,euk:false,multi:0.1,mDef:0.1,neural:0.1,brT:0.1,brC0:0.1,thermo:0.1,ttol:0.1,homeo:0.1,tall:0.1,forage:0.1,fis:0,bud:0,spore:0,parth:0,ext:0,int:0,herm:0,rm:127,rb:1,rs:0,asex:0,sex:0,sexUse:0,dorm:0.1,disp:0.1,aerT:0,aer:0.1,skelT:0,skel:0.1,cost:0.1,costM:0.1,gain:0.1,gainMul:0.1,Bmax:0.1,pig:0,pigF:0.1,zi:0,genY:0.1,sigma:0.1,mutLoad:0.1,repro:0.1,infant:0.1,offFrac:0.1,pred:0.1,atk:0.1,def:0.1,move:0.1,detr:0.1,disease:0.1,mito:0.1,nfixG:0.1,vasc:0.1,o2cap:0.1,dry:0.1,hgtP:0.1,migr:0.1}),newG=()=>GP.length?GP.pop():new Float32Array(NG);
function bury(){for(let i=0;i<gone.length;i++){const a=gone[i];if(a.ph.own===1&&PP.length<4096){PP.push(a.ph);GP.push(a.g);}}gone.length=0;}
function pheno(g,s,p){
 if(!p){p=blankP();p.own=0;}p.lite=0;const V=decode(g,p.V);
 p.wP=V.photo;p.wC=V.chemo;p.wH=V.hetero;
 p.ls=Math.log10(V.size);
 p.euk=V.cell_i===1;
 p.multi=Math.min(V.multicell,p.euk?0.3+0.7*clamp((p.ls+4.6)/1.2,0,1):0.35); // 세포 하나가 수 µm이므로, 몸이 0.03 mm보다 작으면 세포 여러 개가 일을 나눠 맡을 자리가 없습니다. 가장 작은 동물도 0.05~0.1 mm입니다
 const needM=needMul(p.ls);
 p.mDef=Math.max(0,needM-p.multi)+(p.euk?0:Math.max(0,p.ls+5.7)*0.4)/* 세균은 물질을 확산으로만 나르고 에너지를 겉면에서 만들어, 2 µm보다 커지면 손해입니다(Lane & Martin 2010) */;
 const mu=p.euk&&p.multi>0.42,mob=mu&&p.wP<0.5&&V.motility>0.2;/* 여러 세포로 된 몸, 돌아다니는 동물 */p.neural=Math.min(V.neural,p.multi,clamp(0.25+0.235*(p.ls+3),0,1))*(mu?p.wP<0.5&&(mob||V.habitat<=HIN)?clamp(V.motility*5-0.25,0,1):0:0);/* 신경은 여러 세포로 된 몸에만 있습니다. 식물과 균류에는 신경이 없고, 바닥에 붙어사는 멍게는 어른이 되면 뇌를 잃습니다 */ // 뉴런 수는 몸 크기를 따릅니다: 1 mm 선충 302개, 1 cm 꿀벌 96만, 8 cm 생쥐 7천만, 사람 860억(Herculano-Houzel 2009)
 p.thermo=(mob?1:0)*V.thermo*(V.habitat>HIN?clamp((p.ls+2.3)/0.9,0,1):clamp((p.ls+0.9)/0.9,0,1)); // 작은 몸은 겉면이 넓어 열을 금세 잃습니다. 가장 작은 온혈동물은 뭍에서 4 cm, 열을 25배 빨리 빼앗는 물속에서는 50 cm쯤입니다
 p.brT=mob?Math.exp(clamp(3830*(1/(V.topt+(310-V.topt)*p.thermo)-1/310),-1,4)):1;/* 같은 뇌도 몸이 찰수록 버겁습니다. 찬 몸은 에너지를 천천히 만들기 때문입니다. 척추동물 148종에서 뇌는 몸의 온도가 0°C에서 40°C로 오를 때 약 8배 커지고, 같은 무리 안에서 잰 기울기는 0.47 eV(0.26~0.69)입니다(Gillooly & McCoy 2014; Song 외 2025). 이 기울기가 나오도록 3830 K로 정했습니다. 다른 유전자가 모두 같은 20°C의 변온동물과 온혈동물을 견주면 뇌가 7.7배 차이 나는데, 맞추지 않은 값인데도 같은 논문의 회귀식(약 8배)과 비슷합니다 */
 p.ttol=V.ttol+p.thermo*28+8*p.neural; // 뇌: 그늘·굴을 찾는 행동적 체온 조절
 p.homeo=p.euk?0.12+0.25*p.multi:0.2; // 원핵생물은 극한 환경 내성이 높습니다 // 다세포: 몸속 환경 유지(항상성)
 p.tall=clamp((p.ls+5)/5.5,0,1.25)*Math.pow(p.multi,0.7); // 키: 빛 경쟁
 p.forage=1+0.25*p.neural+0.2*V.sensing+(mob?0.7*p.neural-0.25:0)*V.social;/* 무리는 서로 배워 먹이를 더 잘 찾지만, 찾은 먹이를 나눠 먹어야 합니다. 영장류에서는 무리가 클수록 더 멀리 다니고 먹는 데 시간을 더 씁니다(Majolo 외 2008) */ // 사회적 뇌: 무리 협동·지식 전수는 똑똑할수록 효과가 큽니다 // 뇌·감각: 먹이 찾기
 p.rm=rpMask(V,mu);p.rb=rpBase(V,mu);p.rs=rpMust(V,mu);let m=V.repro&p.rm|p.rs;if(!(m&63))m|=p.rb;const has=b=>(m>>b)&1;
 p.fis=has(0);p.bud=has(1);p.spore=has(2);p.parth=has(3);p.ext=has(4);p.int=has(5);p.herm=has(6);if(!p.euk)p.parth=p.ext=p.int=p.herm=0; // 유전자를 섞어 난자와 정자를 만드는 감수분열은 진핵세포만의 것입니다. 세균은 유전자를 하나씩 건네받을 뿐입니다(수평 전달)
 const lp=mu&&p.wP>0.5&&V.habitat>HIN,sd=p.spore||p.int&&lp;/* 뭍식물, 홀씨나 씨앗 */p.asex=p.fis||p.bud||p.spore&&!lp||p.parth;p.sex=p.ext||p.int;
 if(!p.asex&&!p.sex){p.fis=1;p.asex=1;}
 p.sexUse=p.sex?(p.asex?0.5:1):0;
 p.dorm=Math.min(1,V.dormancy+(sd?0.2:0));
 p.disp=Math.min(1.3,V.dispersal+(sd?0.25:0)+(p.ext?0.1:0));
 const aer=V.aerobic_i;p.aerT=aer;p.aer=V.aerobic;
 const skel=p.euk?V.skeleton_i:0/* 세균은 골격을 만들지 못합니다 */;p.skelT=skel;p.skel=V.skeleton;
 const fK=Math.pow(V.size/1e-6,-0.06);
 p.cost=(0.034+0.024*V.armor+[0,0.008,0.024,0.02][skel]+0.028*V.motility+0.02*V.sensing+BRC(p.neural)*p.brT/* 뉴런 하나가 쓰는 에너지는 동물마다 거의 같아서(Herculano-Houzel 2011), 뇌의 유지비는 뉴런의 수를 따릅니다 */+0.2*p.thermo/* 온혈동물은 같은 무게의 변온동물보다 에너지를 몇 배에서 열 배 넘게 씁니다(Nagy 2005) */
  +0.022*V.toxin+0.012*V.camo+0.008*V.social+0.02*V.parental+0.01*V.o2tol+0.014*V.radres+0.008*V.storage
  +0.012*p.multi+0.016*(V.ttol/60)+0.026*V.growth+0.008*V.dispersal+0.004*V.oxygenic+(aer===1?0.006:0)+(p.euk?0.014:0)
  +0.045*(1-(p.wP*p.wP+p.wC*p.wC+p.wH*p.wH))/* 여러 영양 방식을 함께 유지하는 비용 */+0.004*popc(p.euk?m:m&7)+(p.sex?0.012:0)+(p.int?lp?0.004:0.01:0)+0.5*p.mDef+0.006)*fK;
 p.gain=0.55+0.9*V.growth+0.08*(p.euk?p.wP:1-p.wP);
 p.gainMul=p.gain*(1-0.25*p.dorm)*fK*(1-(0.45*V.armor+0.3*V.toxin)*(1-0.7*p.multi));/* 두꺼운 껍질과 독은 영양분을 빨아들이는 겉면과 에너지를 빼앗습니다. 그래서 잘 자라는 종과 잘 막는 종이 함께 삽니다(Winter 외 2010) */ // 클라이버 법칙: 몸이 크면 단위 무게당 유지비와 섭취가 함께 줄어듭니다
 p.Bmax=2.6+5*V.storage+1.5*p.multi;
 p.pig=clamp(Math.round((V.pigment-380)/720*255),0,255);
 // 380~1100 nm 밖: 1100 nm보다 긴 빛은 광화학 반응을 일으킬 에너지가 모자라고, 380 nm보다 짧은 자외선은 별빛에 적고 색소를 망가뜨립니다
 p.pigF=(V.pigment>1100?Math.exp(-(V.pigment-1100)/60):V.pigment<380?Math.exp(-(380-V.pigment)/35):1)*E.pigU(V.pigment,V.oxygenic_i);p.zi=Math.round(V.depth*(ZL-1));
 const genY=0.008*Math.pow(V.size/1e-6,0.5)*Math.pow(10,1-2*V.maturity)*Math.exp(clamp(7543*(1/V.topt-1/293),-3,3)); // 세대: 1 µm ≈ 며칠, 1 m ≈ 10년(Bonner 1965). 온도 의존은 대사 이론의 활성화 에너지 0.65 eV(Gillooly 외 2001)
 p.genY=genY;
 const gpt=1e6/genY; // 백만 년 동안의 세대 수
 p.sigma=Math.min(0.6,0.036*Math.sqrt(V.mutrate/1e-8)*clamp(Math.log10(gpt+1)/9,0.15,1.3)*(p.euk?1.4:1)/* 유전자를 섞고 복제해 쓰는 진핵생물은 적응이 빠릅니다(McDonald 외 2016) */*s.cfg.evo);
 p.mutLoad=Math.max(0,Math.log10(V.mutrate/1e-7))*0.03+Math.max(0,Math.log10(V.mutrate/1e-6))*0.18; // 오류 문턱(아이겐): 너무 높으면 유전 정보가 무너집니다
 let rep=0.1+0.32*V.growth+0.14*Math.log10(V.fecund)/4;
 if(mu)rep-=0.01;else{if(p.fis)rep+=V.size<1e-4?0.1:-0.05;if(p.bud)rep+=0.04;}
 if(!p.euk)rep+=0.08*(1-p.wP);else if(p.multi<0.4)rep+=0.05*p.wP; // 원핵생물은 훨씬 빨리 불어납니다. 다만 광합성에서는 거꾸로, 같은 크기라면 진핵 조류가 남세균보다 빨리 자랍니다(Kremer 외 2017)
 if(p.multi>0.5&&!p.bud&&!p.parth&&!p.sex)rep*=0.5;
 p.repro=clamp(rep,0.02,0.9);
 p.infant=0.32*Math.log10(V.fecund)/4*(1-V.parental)*(p.int?0.6:1);
 p.offFrac=0.4+0.15*V.parental;
 p.pred=p.wH*V.aggress;
 const gait=!mob||V.symmetry_i===2?1:1-(V.habitat>HIN?V.symmetry_i?0.5:0.65:V.symmetry_i?0.45:0.6)*clamp((p.ls+4)/2,0.2,1),mv=V.motility*gait;/* 앞뒤가 있고 좌우가 같은 몸은 곧장 나아가다가 옆면으로 물을 밀어 재빨리 방향을 바꿉니다. 물의 끈기가 지배하는 1 mm 아래에서는 빙글빙글 돌며 헤엄쳐도 되지만, 관성이 지배하는 1 cm 위에서는 차이가 큽니다. 그래서 지구의 큰 동물은 거의 모두 좌우 대칭이고, 해파리나 성게처럼 사방이 같은 동물은 느리게 삽니다(Finnerty 외 2004; Holló & Novák 2012). 다른 모양의 몸도 막지는 않습니다. 느린 만큼 불리할 뿐이고, 살아남을지는 자연선택이 정합니다 */p.forage*=0.7+0.3*gait;
 p.atk=p.pred*((mob?0.65:0.45)+0.6*mv+0.45*V.sensing+0.3*p.neural/* 쫓는 쪽과 달아나는 쪽은 똑같이 머리를 씁니다. 물고기에서는 먹히는 쪽의 뇌가 오히려 조금 더 큽니다(Kondoh 2010) */)*(1+0.3*p.multi)*(p.euk?1:0.35)*(skel===3?1+0.2*clamp((p.ls+2.5)/1.5,0,1):1); // 통째로 삼키는 포식(식세포 작용)은 진핵세포의 능력
 p.def=0.5*V.armor+(skel===2?0.25*clamp(1-(p.ls+2)/2.5,0.4,1):skel===3?0.35*mv*clamp((p.ls+2.5)/1.5,0,1):0)/* 껍데기는 작은 몸을 잘 지킵니다. 몸이 커지면 안쪽 뼈대가 유리합니다. 뼈는 큰 근육이 붙는 지렛대라 빨리 헤엄치고 달려서 달아납니다 */+0.6*V.toxin+0.45*V.camo*clamp((p.ls+4.3)/1.3,0,1)/* 위장은 눈으로 사냥하는 상대에게만 통합니다 */+0.35*mv*V.sensing+0.25*V.social*clamp((p.multi-0.2)/0.4,0,1)+0.15*p.dorm+0.3*p.neural;
 p.move=0.02+0.28*mv;
 p.detr=p.wH*(1-0.7*V.aggress)*(mu&&!mob&&p.wP<0.5&&V.symmetry_i===1?1.08:1);/* 붙어사는 동물은 사방에서 오는 먹이를 받는 방사 대칭이 조금 유리합니다 */
 p.disease=(p.sex?0.2:1)*(1+(mob?V.social:0));/* 무리가 클수록 기생충에 걸린 비율이 높습니다(Patterson & Ruckstuhl 2013) */
 p.mito=p.euk&&p.aerT>0?1.35:1;
 // 새 형질: 질소 고정·순환계·건조 내성·수평 유전자 전달·계절 이동
 p.nfixG=V.nfix*(p.wP+p.wC)*(p.euk?V.symbio:1);/* 질소를 고정하는 효소는 세균에게만 있어서, 식물은 뿌리혹세균 같은 공생으로만 얻습니다 */ // 스스로 양분을 만드는 생산자만 질소가 성장의 걸림돌입니다
 p.vasc=V.vasc*(p.euk?1:0)*clamp((p.multi-0.3)/0.4,0,1);p.o2cap=1+0.6*p.vasc;p.tall*=1+0.35*p.vasc; // 확산 한계(~1 mm)를 넘는 산소 공급, 식물은 관다발로 키↑
 p.dry=Math.max(V.dryTol,0.6*p.dorm,mob&&skel===2?0.5*clamp((0.5-p.ls)/2,0,1):0);/* 왁스를 바른 겉껍데기는 몸속 물을 가둡니다. 그래서 몇 cm보다 작은 뭍동물은 대부분 절지동물입니다 */
 p.hgtP=V.hgt*(p.euk?0.15:1);p.sigma=Math.min(0.6,p.sigma*(1+0.6*p.hgtP));
 p.migr=V.migrate*V.motility*clamp((p.ls+3)/2,0,1);
 p.cost+=(0.02*V.nfix/* N₂ 하나에 ATP 16개 */+0.016*V.vasc*p.multi+0.01*V.dryTol+0.006*V.hgt+0.012*V.migrate)*fK;
 p.costM=p.cost;p.brC0=mob?p.cost/fK-BRC(p.neural)*p.brT:0;
 if(p.multi>0.42&&p.ls>-4&&p.wP<0.5)p.cost*=Math.pow(10,(-0.2*3*(1-Math.exp(-(p.ls+4)/3))-0.1*Math.max(0,p.ls+1))*clamp(V.motility/0.3,0,1)); // 돌아다니는 동물은 몸이 커질수록 같은 무게를 지탱하는 데 드는 먹이가 줄어듭니다(클라이버 1932). 그래서 드문 먹이로도 큰 무리를 이루고, 시간이 갈수록 큰 동물이 늘어납니다(코프의 규칙: Heim 외 2015)
 p.costM*=aer===0?0.65:aer===1?0.85:1;p.cost*=aer===0?0.65:aer===1?0.85:1; // 산소 없이 사는 세포는 느리게 살아 유지비도 적습니다(Tijhuis 외 1993)
 pack(p,V); // 미토콘드리아: 진핵세포의 산소 호흡 효율
 return p;
}
E.pheno=(g,s)=>pheno(g,s);
/* 자리다툼에 필요한 아홉 가지만 먼저 구합니다. 새끼의 3분의 1쯤은 자리를 얻지 못하므로, 나머지는 살아남은 뒤에 구합니다. 식은 pheno()와 같습니다 */
function lite(g,p){const q=p.q;p.lite=1;let P=toReal(0,g[0]),C=toReal(1,g[1]);const h=toReal(2,g[2]),t=P+C+h;if(t>0){P/=t;C/=t;}else P=C=1/3;
 const ls=Math.log10(toReal(17,g[17])),euk=toReal(18,g[18])===1,multi=Math.min(toReal(19,g[19]),euk?0.3+0.7*clamp((ls+4.6)/1.2,0,1):0.35);
 q[6]=euk?1:0;q[7]=multi;q[20]=ls;q[29]=P;q[30]=C;q[43]=2.6+5*toReal(8,g[8])+1.5*multi;q[58]=toReal(22,g[22]);q[63]=toReal(34,g[34]);q[68]=multi>0.4&&ls>-4?1:0;return p;}

/* ---------- 환경 스트레스 ---------- */
const SNAMES={hab:'서식지(물/뭍) 불일치',temp:'온도',ph:'pH',salt:'염도',rad:'방사선·자외선',oxy:'산소 독성',o2need:'산소 부족(큰 몸)',grav:'중력(골격 부족)',size:'몸 크기에 비해 세포 구조 부족',eux:'해양 황화(황화수소 중독)',anox:'바다 산소 결핍',dry:'건조(대륙 안쪽)'};
E.SNAMES=SNAMES;
const HIN=0.42;// 물가를 떠나 뭍 안쪽에서 살 수 있는 육상성
E.LAND=HIN;let _lo=-1,_lv=0;const OXP=0.01,oxW=s=>s.tip&&!s.tip.goe.done&&s.atm.O2<=E.TIP.goe?Math.min(E.TIP.goe,s.atm.O2/OXP):s.atm.O2;/* 대산화 이전에는 오존층이 없어 메탄이 산소를 며칠 만에 태워 버리므로, 대기의 산소는 지금의 10만분의 1을 넘지 못합니다(Pavlov & Kasting 2002; Goldblatt 외 2006). 다만 남세균이 사는 얕은 바다에는 대기와 평형을 이룰 때보다 훨씬 진한 산소가 고였습니다(산소 오아시스: Olson 외 2013). 여기서는 백 배로 봅니다. 생물이 만나는 산소는 이 값입니다 */const lgO2=o=>{if(o!==_lo){_lo=o;_lv=Math.log10(Math.max(1e-6,o)/0.21);}return _lv;}; // 산소는 한 단계 안에서 모두에게 같으므로 로그를 한 번만 구합니다
function stressAt(p,s,c,parts){
 const Q=p.q,C=s.cell,rad=s.rad;
 const ocean=C.ocean[c]===1,euk=Q[6]===1,multi=Q[7],thermo=Q[8],hk=Q[4],aer=Q[18],dep=Q[1];
 let S=0,v;
 const coast=!ocean&&C.coast[c]&&!s.evap,ch=ocean?C.chem[c]:0;
 v=ocean?Math.max(0,Q[0]-0.5)*2.6:(coast?Math.max(0,(s.coastThr||0.22)-Q[0])*8:Math.max(0,HIN-Q[0])*3.2+(Q[0]<=HIN&&multi>0.42&&Q[29]<=0.5&&Q[58]>0.2?0.9:0)/* 공기로 숨 쉬는 기관과 마르지 않는 살갗, 몸을 받치는 다리가 없는 동물은 물가를 떠나 살지 못합니다 */);S+=v;if(parts)parts.hab=v;
 let T,rng;
 if(ocean){T=Math.max(271.3+s.dF,lerp(C.T[c],C.Tdeep[c],dep));rng=C.rng[c]*(1-0.85*dep);if(ch>0.3&&dep>0.4&&Q[2]>T)T=Math.min(Q[2],395);}else{T=C.T[c];rng=C.rng[c];} // 열수구 굴뚝의 벽에는 2°C부터 350°C까지 온도가 층층이 있어, 열을 좋아하는 미생물은 저마다 맞는 층에 삽니다. 생명의 한계는 122°C입니다(Takai 외 2008) // 얼음 밑 바닷물은 어는점(−1.9°C)에 머뭅니다
 rng*=ocean?Q[5]:Q[5]*(1-0.5*Q[42]); // 계절 이동과 겨울잠: 혹독한 철은 다른 곳에서 보내거나, 씨앗·알·겨울잠으로 건너뜁니다
 {const d=T-Q[2];v=Math.max(0,Math.abs(d)+0.35*rng-Q[3])/(d>0?7:11)*hk;} // 더운 쪽이 더 가파릅니다: 효소는 추우면 느려지지만 더우면 풀립니다
 if(!ocean&&T>s.clim.Tb)v+=4;
 {const hot=T+0.25*rng,cold=T+0.4*rng;if(hot>395)v+=(hot-395)/2; // 지금까지 알려진 생명의 한계 122°C(Takai 외 2008)
  if(euk&&hot>333)v+=(hot-333)/1.5; // 약 60°C가 넘는 곳에서 한살이를 마치는 진핵생물은 없습니다(Clarke 2014)
  if(Q[29]>0.5&&hot>346)v+=hot-346; // 엽록소를 담은 막은 약 73°C에서 풀립니다. 온천에서도 그보다 뜨거운 물에는 광합성 세균이 없습니다(Havig 2021)
  if(multi>0.42&&hot>322)v+=(hot-322)/2*(1-0.4*thermo); // 다세포 동식물은 약 50°C
  if(cold<256)v+=(256-cold)/8*(1-0.6*thermo);} // 여름에도 −17°C를 못 넘으면 액체 물이 없어 자라지 못합니다
 S+=v;if(parts)parts.temp=v;
 let pH=ocean?(s.seaPH==null?s.p.ph:s.seaPH)-0.6*s.fx.acid:C.soil[c];if(ch>0.3&&dep>0.4&&Q[9]<pH)pH=Math.max(3.3,Q[9]); // 굴뚝에서 나오는 물은 산성이라, 바닷물과 섞이는 자리마다 산성도도 층을 이룹니다(Reysenbach 외 2006)
 v=Math.max(0,Math.abs(pH-Q[9])-1.4)/1.3*hk;S+=v;if(parts)parts.ph=v;
 const sal=ocean?s.p.salinity:coast?s.p.salinity*0.5:2;const win=Q[11];
 v=!ocean&&Q[0]>HIN&&multi>0.42&&Q[58]>0.2&&Q[29]<=0.5?0/* 뭍의 몸을 갖춘 동물은 물이 새지 않는 살갗 안에 몸속 물을 따로 지니고, 콩팥 같은 기관으로 소금의 농도를 맞춥니다. 그래서 바깥 물의 염분이 몸에 바로 닿지 않습니다 */:Math.max(0,Math.abs(sal-Q[10])-win)/win*1.2*hk;S+=v;if(parts)parts.salt=v;
 const uv=rad.uv*(ocean?Q[12]:1)*Q[13];
 const part=rad.part*(ocean?0.25:1);
 v=Math.max(0,uv+part-Q[14]-0.12)*1.1;S+=v;if(parts)parts.rad=v;
 v=rad.o2s*Q[15]*Q[16]*1.6*(ch>0.3&&dep>0.4?0.2:1)/* 굴뚝 속 뜨거운 물에는 산소가 없습니다 */;S+=v;if(parts)parts.oxy=v;
 v=Math.max(0,Q[17]-aer*rad.o2b*1.15*Q[19])*4;
 if(multi>0.4){const x=Math.max(0,Q[20]+2.3-0.5*(lgO2(s.atm.O2)-(ocean&&thermo<0.1?2016*(1/288-1/T):0)/* 물이 따뜻할수록 산소가 덜 녹고 몸은 산소를 더 씁니다. 13°C가 오르면 필요한 산소가 두 배가 됩니다(대사 지수: Deutsch 외 2015) */)-Q[22]);v+=(0.45*x+0.3*Math.pow(Math.max(0,x-1.5),2))*Q[21];} // 피크 확산: 순환계가 없으면 산소가 스미는 두께가 √O₂에 비례해 얇아집니다. 몸이 그보다 수십 배 두꺼우면 속이 통째로 질식합니다
 S+=v;if(parts)parts.o2need=v;
 v=ocean?0:Math.max(0,(Q[20]+(s.lgG==null?s.lgG=Math.log10(s.pb.g):s.lgG)+2.2)/3-Q[23]-0.25)*1.6; // 뼈가 견디는 크기는 중력에 반비례합니다(갈릴레이의 제곱–세제곱 법칙)
 v+=Q[24]; // 외골격은 몸이 클수록 짐이 됩니다. 껍데기 무게의 비율이 늘고(Prange 1977), 벗을 때마다 물렁한 몸이 드러납니다. 몇 cm부터 뼈대가 안에 있는 동물이 조금씩 유리해지고, 2 m를 넘으면 사실상 불가능합니다(가장 컸던 바다전갈이 2.5 m). 식물은 관다발 벽에 쌓은 목질(리그닌)이 뼈 노릇을 해서 이 한계가 없습니다. 나무의 한계는 물을 끌어올리는 높이(약 120 m: Koch 외 2004)입니다
 S+=v;if(parts)parts.grav=v;
 if(!ocean){const ar=s.evap?1:C.arid[c]*(1-0.35*C.hum[c]);v=ar*0.75*Q[25]*(1+0.8*Q[69]);S+=v;if(parts)parts.dry=v;
  if(Q[69]>0.3){const w=T+0.4*rng;if(w<283){v=(283-w)/9*clamp((Q[20]+0.3)/0.8,0,1);S+=v;if(parts)parts.temp+=v;}
   if(C.hmax&&Q[20]>C.hmax[c]){v=2*(Q[20]-C.hmax[c]);S+=v;if(parts)parts.dry+=v;}/* 물이 모자란 곳에서는 뿌리가 대는 물로 높은 잎까지 먹여 살리지 못합니다. 비가 증발량의 절반이면 약 20 m, 5분의 1이면 약 5 m부터 버티기 어려워집니다(Klein 외 2015; Sankaran 외 2005) */}} // 키 큰 식물일수록 물을 높이 끌어올려야 해서 메마른 곳에 약하고(초원), 여름 평균이 약 6~10°C를 못 넘으면 못 자랍니다(수목 한계선: Körner & Paulsen 2004). // 대륙 안쪽은 메마르고, 흙이 물을 붙잡습니다
 v=Q[26];S+=v;if(parts)parts.size=v;
 if(s.fx.anox>0.01&&ocean&&aer>0){v=s.fx.anox*aer*(0.4+dep)*1.6;S+=v;if(parts)parts.anox=v;}
 {const e=Math.max(s.tip?s.tip.eux.e:0,ocean&&Q[36]===2&&s.seaR&&s.tip&&s.tip.goe.done?0.7*s.seaR.fD:0);/* 깊은 물에 산소가 없으면 산소로만 숨 쉬는 생물은 깊은 곳에 살지 못합니다 */if(e>0.01&&aer>0){v=e*aer*(ocean?0.12+1.9*Math.max(0,dep-0.12):0.05)/* 황화수소는 깊은 물과 빛이 닿는 층의 아래쪽에 차고, 공기와 맞닿은 겉물은 산소가 남습니다 */;S+=v;if(parts)parts.eux=v;}}
 S+=Q[27];
 S*=Q[28]; // 영리한 동물은 위험한 곳을 피하고 피난처를 찾습니다
 return Math.exp(-S);
}
E.stressAt=stressAt;

/* ---------- 초기화 ---------- */
const HW=768,HH=384;let _topo=null;
/* 높이 분포. 판이 움직이는 행성은 가벼운 대륙과 무거운 해양 지각이 따로 떠서 높이가 두 무리로 갈립니다. 칸의 높낮이 순서는 그대로 두고, 실제 지구의 넓이 분포(Menard & Smith 1966; ETOPO1)에 맞춥니다.
 대륙붕(200 m보다 얕은 곳)은 바다의 7.5%뿐이고, 절반 넘게는 4 km보다 깊습니다 */
const HYO=[[0,0],[0.075,0.2],[0.119,1],[0.163,2],[0.248,3],[0.457,4],[0.774,5],[0.986,6],[1,8]],HYL=[[0,0],[0.25,0.2],[0.52,0.5],[0.715,1],[0.87,2],[0.945,3],[0.985,4.5],[1,6]],SHELF=-0.3;
function hypso(C,N,pl,fl){if(!(pl.volc>0.25&&pl.ocean>0))return;
 for(const o of [1,0]){const L=[];let A=0;for(let c=0;c<N;c++)if(C.ocean[c]===o){L.push(c);A+=C.area[c];}L.sort((a,b)=>o?C.elev[b]-C.elev[a]:C.elev[a]-C.elev[b]);let t=0;const T=o?HYO:HYL;
  for(const c of L){let u=(t+C.area[c]/2)/A;t+=C.area[c];if(o&&u<fl){C.elev[c]=-(0.05+1.15*u/fl);continue;}if(o)u=(u-fl)/(1-fl);let k=1;while(k<T.length-1&&T[k][0]<u)k++;const a=T[k-1],b=T[k],h=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);C.elev[c]=o?-h:h;}}} // fl: 아직 물에 잠긴 대륙이 바다에서 차지하는 몫. 이런 바다는 1 km 안팎으로 얕습니다(Flament 외 2008)
/* 대륙의 성장. 40억 년 전에는 맨틀이 뜨거워 대륙이 낮게 떠 있었고 넓이도 좁아, 바다 위로 드러난 땅은 행성의 몇 %뿐이었습니다. 약 25억 년 전에 지금의 3분의 2가량이 빠르게 드러났습니다(Flament 외 2013; Bindeman 외 2018). grow: 40억 년 동안 새로 드러나는 땅(행성 넓이의 %) */
const GR=(t=>x=>(1/(1+Math.exp(-(x-1.5)/0.4))-t)/(1-t))(1/(1+Math.exp(1.5/0.4)));
E.oceanPct=(pl,years)=>pl.ocean>=100||pl.ocean<=0?pl.ocean:Math.max(1,pl.ocean-clamp(+pl.grow||0,0,60)*GR(years/1e9));
/* 바다의 영양분 지도(평균 1). 손으로 그리지 않고, 바람이 겉물을 밀어 깊은 물을 끌어올리는 빠르기를 셈해 만듭니다(phys.js의 PH.ekman). 하루가 4% 넘게 길어질 때마다 바람의 띠를 다시 구하고, 기온이 바뀔 때마다 물이 얼마나 잘 섞이는지를 다시 구합니다.
  영양분이 묽은 먼바다에서는 작은 남세균이, 진한 곳에서는 큰 진핵 조류가 유리합니다(Chisholm 1992) */
function nutrMap(s){const W=s.W,H=s.H,C=s.cell,up=C.up,day=s.nuH=s.dayH||s.p.rot,lock=s.p.lock>0.5,h=PH.hadley(day),tm=0.4+0.6*Math.min(3,s.tide==null?1:s.tide*s.tide);
  for(let y=0,c=0;y<H;y++){const la=90-(y+0.5)/H*180,al=Math.abs(la),w=lock?0:PH.ekman(la,180/H,day);
   for(let x=0;x<W;x++,c++){if(!C.ocean[c]){up[c]=0;continue;}let near=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy;if(yy>=0&&yy<H&&!C.ocean[yy*W+(x+dx+W)%W])near=1;}
    const east=!lock&&!C.ocean[y*W+(x+1)%W]&&al<1.3*h?57*Math.min(1,al/(0.4*h)):0; // 무역풍대의 대륙 서쪽 바다: 해안을 따라 부는 바람이 겉물을 먼바다로 밀어 찬물이 솟습니다(페루, 캘리포니아, 나미비아)
    const k=60*near*tm+(C.elev[c]>SHELF?150*tm:0)+east;up[c]=w;C.upc[c]=k;}}
  if(C.T[0])nutrT(s);else for(let c=0;c<W*H;c++)C.nutr[c]=1;}
/* 겉물이 깊은 물보다 따뜻할수록 가벼워서 섞이지 않습니다. 생산은 솟는 영양분의 0.4제곱을 따릅니다: 영양분이 적은 바다일수록 같은 영양분을 여러 번 되풀이해 쓰기 때문입니다(새 생산의 몫이 먼바다 0.1, 용승대 0.5: Eppley & Peterson 1979; Laws 외 2000) */
function nutrT(s){const C=s.cell,N=s.W*s.H,nu=C.nutr;let a=0,b=0;
  for(let c=0;c<N;c++){if(!C.ocean[c]){nu[c]=1;continue;}const w=C.up[c],v=(12+130*Math.exp(-Math.max(0,C.T[c]-C.Tdeep[c])/6))*(w<0?Math.exp(w/30):1)+Math.max(0,w)+C.upc[c];nu[c]=Math.pow(v,0.4);a+=nu[c]*C.area[c];b+=C.area[c];}
  if(b>0){a=b/a;for(let c=0;c<N;c++)if(C.ocean[c])nu[c]*=a;}}
/* 해수면: 높이가 낮은 칸부터 넓이를 더해, 바다가 정해진 넓이가 되는 높이를 고릅니다. 바다·뭍이 바뀐 칸의 생물은 해안선을 따라 옮겨 갑니다 */
function shore(s,pct,first){const W=s.W,H=s.H,N=W*H,C=s.cell,tp=s.topo,e=tp.e,vent=tp.vent,was=first?null:C.ocean.slice(),pl=s.p;let lv=2;
 if(pct<=0)lv=-1;else if(pct<100){const T=s.areaTot*pct/100;let a=0,k=0;while(k<N&&a+C.area[tp.ix[k]]*0.5<T){a+=C.area[tp.ix[k]];k++;}lv=k<N?e[tp.ix[k]]:2;}
 s.seaLvl=lv;s.hi.sea=lv;s.shoreY=s.years;s.oceanP=pct;s._tx=null;s._oc=null;
 for(let c=0;c<N;c++){const v=vent[c];let ch=0;if(e[c]<lv){C.ocean[c]=1;C.elev[c]=-(lv-e[c])/Math.max(0.05,lv)*5;ch=0.03;if(v>tp.vThr)ch+=(v-tp.vThr)/(1-tp.vThr)*1.6+0.25;}else{C.ocean[c]=0;C.elev[c]=(e[c]-lv)/Math.max(0.05,1-lv)*5;if(v>tp.hThr)ch=(v-tp.hThr)/(1-tp.hThr)*0.8+0.1;}C.chem[c]=ch*tp.metal;C.coast[c]=0;}
 {const end=E.oceanPct(pl,4e9);hypso(C,N,pl,pct>0&&pct<100?clamp((pct-end)/pct,0,0.9):0);}
 {const c2=new Float32Array(C.chem);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;if(!C.ocean[c])continue;let m=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const yy=y+dy;if(yy<0||yy>=H)continue;const cc=yy*W+(x+dx+W)%W;const f=Math.max(Math.abs(dx),Math.abs(dy))===1?0.4:0.15;if(C.chem[cc]*f>m)m=C.chem[cc]*f;}c2[c]=Math.max(C.chem[c],m);}C.chem.set(c2);}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=y*W+x;if(C.ocean[c])continue;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy;if(yy<0||yy>=H)continue;if(C.ocean[yy*W+(x+dx+W)%W])C.coast[c]=1;}}
 s.oceanFrac=0;for(let c=0;c<N;c++)if(C.ocean[c])s.oceanFrac+=C.area[c];s.oceanFrac/=s.areaTot;
 {// 바다까지의 거리(칸): 대륙 안쪽일수록 건조합니다
  const dist=C.dist.fill(255);const q=[];for(let c=0;c<N;c++)if(C.ocean[c]){dist[c]=0;q.push(c);}
  for(let h=0;h<q.length;h++){const c=q[h],x=c%W,y=(c/W)|0;for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+d[1];if(yy<0||yy>=H)continue;const cc=yy*W+(x+d[0]+W)%W;if(dist[cc]>dist[c]+1){dist[cc]=dist[c]+1;q.push(cc);}}}}
 nutrMap(s);
 if(first)return;
 const near=(c,o)=>{const x=c%W,y=(c/W)|0;for(let R=1;R<6;R++)for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==R)continue;const yy=y+dy;if(yy<0||yy>=H)continue;const cc=yy*W+(x+dx+W)%W;if(C.ocean[cc]===o)return cc;}return c;};
 const to=new Int32Array(N).fill(-1);for(let c=0;c<N;c++)if(was[c]!==C.ocean[c]){to[c]=near(c,was[c]);C.hum[c]=0;}
 for(const a of s.agents)if(to[a.c]>=0)a.c=to[a.c];}
/* 바다 화학의 시작값(지금 바다 = 1). 산소가 있는 채로 시작한 행성은 지금 지구의 바다와 퇴적암을, 산소 없는 젊은 행성은 황산염이 거의 없고 묻힌 유기물이 적은 바다를 받습니다(시생누대 황산염은 지금의 1만분의 1~100분의 1: Crowe 외 2014) */
const seaInit=(s,ox)=>{const f=s.phos/2;return ox?{p:clamp(f,0.05,4),n:clamp(f,0.05,1),s:1,G:1,Y:1,Z:1}:{p:clamp(f,0.02,4),n:clamp(f*0.5,0.02,1),s:0.003,G:0.05,Y:0.05,Z:0};};
/* 바다 생산의 배율: 인과 질소 가운데 더 모자란 쪽이 정합니다(리비히의 최소량 법칙). 같은 영양분을 되풀이해 쓰는 몫 때문에 바닥은 0.15입니다 */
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
 {// 부분 압력 = 비율 × 총 기압. 비율 합이 100%를 넘는 옛 설정은 비례로 줄여 합을 100%로 맞춥니다(나머지는 질소)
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
  s.tide=clamp(pl.moon==null?1:+pl.moon,0,20);s.coastThr=0.22+0.06*clamp(1-s.tide,0,1)-0.02*clamp(s.tide-1,0,1.5);s.tideRng=1+0.2*clamp(1-s.tide,0,1); // 조간대가 넓으면 해안 적응이 쉽고, 위성이 없으면 자전축이 요동칩니다
  s.phos=pl.phos==null?2:+pl.phos;s.phS=0.25+0.75*(s.phos/(s.phos+0.5))/0.8; // 뭍과 열수구에 쓰는 고정된 몫(모노 식: 2 µM에서 1). 바다의 몫 phF는 바다 화학이 단계마다 정합니다
  s.fe=pl.iron==null?50:+pl.iron;s.feF=0.85+0.15*Math.log10(1+s.fe)/Math.log10(51);s.feR=clamp(Math.pow(Math.max(1e-4,s.fe/50),0.3),0.4,2.5);s.sea=seaInit(s,pl.o2>0.3);s.phF=seaF(s.sea);
  s.moist=0;s.ch40=s.atm.CH4;s.o20=s.atm.O2;s.co20=s.atm.CO2;s.b={Fb:0,Fr:0,Fw:0,W:0,F:0,esc:0};}
 {const r2=mulberry((cfg.sim.seed>>>0)*31+11);s.tecP=[r2(),r2()];s.bas=0;s.tecW=1;}
 s.agents=[];s.species=[];s.alive=[];
 s.rad={uv:0,part:0,o2s:0,o2a:0,o2b:0};
 s.starAge=cfg.star.age0;
 updateClimate(s,true);
 s.humMean=0;s.rootF=0;s.reg={refuge:0,jc:0,rec:0.5,nut:1,bw:1};
 s.tip={goe:{done:cfg.planet.o2>0.3,y:null},eux:{on:false,e:0,D:0,y:null,n:0,armed:false},col:{on:false,R:0,armed:false,Smax:1,y:null,n:0},soil:{gf:0,peak:0,state:'none',y:null,n:0},cold:{on:s.clim.ice>0.85,S:0,T:0,melt:0,y:null,n:0,w:0},hot:{on:s.evap,S:0,T:0,y:null,n:0,w:0}};s.Tbase=s.clim.Ts;tempTick(s);
 s.wNorm=0.0433; // 풍화 상수: 지금 지구(15°C, CO₂ 280 ppm, 뭍 29%, 흙과 뿌리)에서 규산염 풍화가 화산이 내놓는 CO₂와 비기는 값입니다. 바위의 성질은 같다고 보고 모든 행성에 똑같이 씁니다. 그래서 오랜 기온은 처음에 고른 CO₂가 아니라 화산, 햇빛, 뭍의 넓이가 정합니다(Walker 외 1981; Kadoya & Tajika 2014)
 // 첫 생명
 const g0=normShare(new Float32Array(cfg.genome));
 const root=newSpecies(s,null,g0);
 const ph=pheno(g0,s);
 if(ph.V.oxygenic_i)s.oxp=NOX;if(ph.euk){s.eup=8;if(ph.wP>0.4)s.plast=1;if(ph.multi>0.42)s.cx=ph.wP>0.5?[0,ph.int?NSD:NSP,-1,-1]:[hadA(ph),0,-1,-1];} // 이미 진화한 생물로 시작하면, 그 몸에 필요한 드문 혁신은 이루어진 것으로 봅니다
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
  logEv(s,'birth','첫 생명 탄생 — '+root.name+' 개체군 '+cfg.sim.seeds+'개가 '+placeName(s,picks[0])+'에서 시작');
 }
 s.recentPeak=s.agents.length;
 record(s);
 return s;
};
function placeName(s,c){const C=s.cell;if(!C.ocean[c])return C.chem[c]>0.1?'육지 온천':C.coast[c]?'해안':'육지';if(C.chem[c]>0.3)return '해저 열수구';return C.elev[c]>SHELF?'얕은 바다':'깊은 바다';}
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
/* 학명은 한 속 안에서 두 번 쓸 수 없고, 꾸미는 말은 속 이름의 성을 따릅니다(-us, -a, -um). 국제 동물 명명규약과 국제 조류·균류·식물 명명규약의 규칙입니다. 난수를 쓰지 않아 이름이 진화의 결과를 바꾸지 않습니다 */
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
/* 몸의 얼개가 바뀌면 유전자가 거의 같아도 다른 종으로 칩니다: 세포 덩어리 ↔ 다세포, 바다 ↔ 뭍, 광합성 ↔ 먹기, 붙어살기 ↔ 돌아다니기, 몸길이 10배 */
const PLT=[[GI.multicell,0.42],[GI.habitat,HIN],[GI.photo,0.5],[GI.motility,0.2]];
function newPlan(g,q){for(let k=g[GI.multicell]>0.42?3:2;k>=0;k--){const i=PLT[k][0],t=PLT[k][1],d=g[i]-q[i];if((d>0.1||d<-0.1)&&g[i]<t!==q[i]<t)return true;}const z=g[GI.size]-q[GI.size];return z>0.134||z<-0.134;}
function gdist(a,b){let d=0;for(let i=0;i<NG;i++){let x;
  if(GT[i]===2){x=popc((toReal(i,a[i])^toReal(i,b[i])))/7*0.6;}else x=a[i]-b[i];
  const w=(i===GI.hue)?0.3:1;d+=w*x*x;}return Math.sqrt(d/NG);}
E.gdist=gdist;
/*DESC*/
// 몸의 큰 갈래(목록 거르기와 그림에 씀): micro 세포 하나나 덩어리 / plant 식물·해조류 / fungus 뭍에 붙어살며 분해하는 균류 / colony 화학합성 군체 / animal 동물
const isMC=V=>V.cell_i===1&&V.multicell>0.42&&V.size>5e-5;
E.kindOf=function(V){if(!isMC(V))return 'micro';if(V.photo>=0.5)return 'plant';if(V.chemo>=0.5)return 'colony';return V.habitat>HIN&&V.motility<0.2?'fungus':'animal';};
const brainOf=V=>Math.min(V.neural,clamp(0.25+0.235*(Math.log10(V.size)+3),0,1)); // 몸이 작으면 유전자가 있어도 뉴런이 들어갈 자리가 없습니다
const szTxt=z=>z<1e-3?`${(z*1e6).toFixed(z<1e-5?1:0)} µm`:z<1e-2?`${(z*1e3).toFixed(1)} mm`:z<1?`${(z*100).toFixed(1)} cm`:`${z.toFixed(1)} m`;
/* 먹이: 실제로 먹은 것(V.di)을 알면 그것으로, 모르면(아직 태어나지 않은 생물) 유전자로 가립니다. h 사냥 / p 초식 / d 찌꺼기 / o 잡식 */const eatOf=V=>{const D=V.di;return D?D[2]>=0.6?'h':D[1]>=0.6?'p':D[0]>=0.6?'d':'o':V.aggress>0.55?'h':'';},preyOf=V=>V.di?V.di[0]<0.5:V.aggress>0.5;
/* 동물의 몸 얼개: 지구에서 닮은 무리의 이름과 그림(creature.js)이 이 갈래를 함께 씁니다 */const animalOf=E.animalOf=V=>{const land=V.habitat>HIN,sym=V.symmetry_i,sk=V.skeleton_i,z=V.size,hunt=V.di?V.di[2]>=0.5:V.aggress>0.5,omni=!hunt&&eatOf(V)==='o',warm=V.thermo_i===2,mid=V.thermo_i===1,brain=brainOf(V)>0.82,arm=V.armor>0.55;
 if(V.motility<0.2)return sym===1?'anemone':sym===2?(sk===2?'clam':'tunic'):'sponge';
 if(sym===0&&sk!==3)return sk===2?(land?'snail':'whelk'):land?'slug':z>0.003?'seaslug':'placozoan';
 if(sym===1)return land||sk>=2||V.armor>0.6?'star':V.motility>0.3?'jelly':'hydra';
 if(sk===3){if(!land)return z<0.005?'larvacean':warm?(brain?'dolphin':hunt?(z>6?'orca':'seal'):z>5?'whale':'dugong'):sym===0?'flatfish':arm?'placoderm':hunt?(z>1.2?'shark':'bass'):z>3?'whaleshark':'carp';
  if(brain)return 'primate';if(warm)return hunt?(z<0.4?'weasel':z>3.5?'rex':'wolf'):z<0.4?'mouse':omni?(z>3.5?'plateo':'bear'):z>8?'sauropod':z>3.5?'elephant':'deer';
  if(!(V.repro&32))return z>1.8?'eryops':'frog';if(hunt)return z>(mid?0.5:6)?'rex':'lizard';return z>(mid?0.5:2.8)?(arm?'stego':omni?'plateo':'sauropod'):arm?'turtle':'iguana';}
 if(sk===2)return land?(hunt?(V.social>0.6?'ant':'spider'):V.social>0.6?'bee':V.motility<0.42?'millipede':'beetle'):z<0.004?'copepod':hunt?'crab':'shrimp';
 return z<1e-3?'nematode':land?(V.motility<0.45&&sk!==1?'slug':'earthworm'):brain?'octopus':z>0.03&&V.motility>0.5?'squid':sk===1?'ragworm':'flatworm';};
const KIN={anemone:'말미잘·산호',hydra:'말미잘·히드라',clam:'조개·굴',tunic:'멍게',sponge:'해면',snail:'달팽이',whelk:'고둥',slug:'민달팽이',seaslug:'갯민숭이·군소',placozoan:'털납작벌레(판형동물)',star:'불가사리·성게',jelly:'해파리',larvacean:'유형류(물에 떠 사는 작은 척삭동물)',dolphin:'돌고래',orca:'범고래·향고래',seal:'물범·돌고래',whale:'수염고래',dugong:'듀공·매너티',flatfish:'넙치·가자미',placoderm:'둔클레오스테우스 같은 옛날의 갑옷 물고기',shark:'상어',bass:'농어·장어',whaleshark:'고래상어·돌묵상어',carp:'잉어·멸치',primate:'영장류',weasel:'족제비·땃쥐',wolf:'늑대·고양잇과',rex:'육식 공룡',mouse:'쥐·토끼',bear:'멧돼지·곰',deer:'사슴·소',elephant:'코끼리·코뿔소',sauropod:'목이 긴 공룡',plateo:'플라테오사우루스 같은 잡식 공룡',stego:'스테고사우루스 같은 갑옷 공룡',eryops:'에리옵스 같은 옛날의 큰 양서류',frog:'도롱뇽·개구리',lizard:'도마뱀·악어',turtle:'거북',iguana:'이구아나·도마뱀',ant:'개미·말벌',spider:'거미·전갈',bee:'벌·흰개미',millipede:'노래기',beetle:'딱정벌레',copepod:'요각류·물벼룩',crab:'게·바닷가재',shrimp:'새우·삼엽충',nematode:'선충·담륜충',earthworm:'지렁이',octopus:'문어·오징어',squid:'오징어·먹장어',ragworm:'갯지렁이',flatworm:'납작벌레'};
E.describe=function(V){
 const wP=V.photo,wC=V.chemo,wH=V.hetero,k=E.kindOf(V),land=V.habitat>HIN,sit=V.motility<0.2,lump=V.cell_i===1&&V.size>1e-3,eo=eatOf(V),big=V.size>1?'대형 ':'';
 const where=land?'육상':V.depth>0.65?'심해':'얕은 물';
 let what;
 if(k==='micro'){
  if(wP>=wC&&wP>=wH)what=lump?'조류 덩어리':V.cell_i?'단세포 조류':V.oxygenic_i?'산소 광합성 세균':'비산소 광합성 세균';
  else if(wC>=wH)what='화학합성 세균';
  else what=lump?'점균형 덩어리':V.cell_i?(preyOf(V)?'포식성 원생생물':'분해 원생생물'):(preyOf(V)?'포식성 세균':'분해 세균');
 }else if(k==='plant')what=land?(V.size>1.2?'나무':V.size>0.05?'풀·떨기나무':(V.repro&32)?'작은 풀':'이끼형 식물'):(V.size>0.5?'거대 해조류':'해조류');
 else if(k==='colony')what='화학합성 군체';
 else if(k==='fungus')what='균류';
 else if(brainOf(V)>0.82&&!sit)what='지적 동물';
 else if(wP>0.25)what='광합성 공생 동물';else if(sit)what=V.symmetry_i===1?'붙박이 촉수 동물':'여과 섭식 동물';
 else if(eo==='h')what=big+(V.size>0.01?'포식동물':'소형 포식동물');
 else what=big+(eo==='p'?'초식동물':eo==='d'?'찌꺼기를 먹는 동물':eo==='o'?'잡식동물':'초식·잡식 동물');
 return where+' '+what;
};
// 지구에는 없는 몸 조합. 살아남을 수만 있으면 막지 않고, 종 정보에 알려 줍니다
E.odd=function(V){const k=E.kindOf(V),o=[],z=V.size,land=V.habitat>HIN;if(k==='plant'){if(V.motility>0.3&&z>0.01)o.push('스스로 움직이는 큰 식물');if(V.chemo>0.2)o.push('화학물질에서도 에너지를 얻는 식물');}
 if(k!=='animal')return o.join(', ');const sym=V.symmetry_i,sk=V.skeleton_i,sit=V.motility<0.2,br=sit?0:brainOf(V);
 if(land&&!sit&&sym===1)o.push('몸이 사방으로 똑같이 뻗은 뭍동물');if(land&&!sit&&sym===0&&sk===3)o.push('왼쪽과 오른쪽이 다른 뭍의 등뼈동물');if(land&&sk===3&&sym===2&&z<0.005)o.push('5 mm보다 작은 뭍의 등뼈동물');
 if(V.thermo_i===2&&!sit&&z>(land?0.02:0.5)&&sk!==3)o.push('등뼈 없이 스스로 몸을 데우는 동물');if(V.photo>0.2&&(land||z>0.3&&!sit))o.push('햇빛으로도 양분을 만들며 돌아다니는 동물');if(V.chemo>0.2&&land)o.push('화학물질에서도 에너지를 얻는 뭍동물');
 if(sk===2&&z>2.6)o.push('겉껍데기를 두르고 2.6 m를 넘긴 동물');if(sk<2&&land&&z>3)o.push('뼈 없이 3 m를 넘긴 뭍동물');if(br>0.82&&(sk===2||land&&sk<2))o.push('등뼈가 없는 지적 동물');return o.join(', ');};
// 긴 설명 + 지구에서 비슷한 생물(creature.js가 고르는 그림과 같은 차례)
const RPT={micro:['둘로 갈라지기','출아','포자','수정 없는 번식','생식세포 융합','생식세포 융합',''],plantL:['','곁가지와 뿌리줄기','홀씨','수정 없이 맺는 씨앗','물을 헤엄치는 정자로 수정','꽃가루받이와 씨앗','암수한그루'],plantS:['','몸 조각','홀씨','수정 없는 번식','물속 수정','몸 안 수정','암수한몸'],fungus:['','균사 조각','홀씨','수정 없는 홀씨','균사끼리 만나 유전자 섞기','균사끼리 만나 유전자 섞기','자가 수정'],colony:['','출아','포자','수정 없는 번식','물속 수정','몸 안 수정','암수한몸'],animal:['몸 나누기','출아','','처녀생식','체외수정','체내수정','암수한몸']};
E.longDesc=function(V){
 const k=E.kindOf(V),multi=k!=='micro',land=V.habitat>HIN,wP=V.photo,wC=V.chemo,wH=V.hetero,sit=V.motility<0.2,pl=k==='plant',an=k==='animal',lump=!multi&&V.cell_i===1&&V.size>1e-3,eo=eatOf(V);
 const where=land?(V.habitat>0.46?'뭍':'물가와 뭍'):V.depth>0.65?'깊은 바다 밑바닥':multi&&sit?'얕은 바다 바닥':V.depth>0.3?'바다 중층':'바다 표층';
 const body=multi?'다세포':V.multicell>0.15?(V.cell_i?'군체를 이루는 진핵':'군체를 이루는 원핵'):V.cell_i?'단세포 진핵':'단세포 원핵(세균형)';
 const main=wP>=wC&&wP>=wH?'p':wC>=wH?'c':'h';
 let eat=main==='p'?(V.oxygenic_i?'물을 쪼개는 광합성으로 양분을 만들고 산소를 내놓습니다':'황화수소 같은 물질을 쓰는 원시 광합성으로 양분을 만듭니다'):main==='c'?'화학물질을 산화시켜 에너지를 얻습니다':k==='fungus'?(!V.di?(V.aggress>0.5?'죽은 생물을 분해하고, 작은 벌레도 균사로 옭아매 먹습니다':'죽은 생물과 유기물을 분해해 빨아들입니다'):V.di[0]>=0.8?'죽은 생물과 유기물을 분해해 빨아들입니다':V.di[1]>V.di[2]?(V.di[0]>=0.5?'죽은 생물을 분해하고, 살아 있는 식물에도 균사를 뻗어 양분을 얻습니다':'살아 있는 식물에 균사를 뻗어 양분을 얻습니다(기생)'):V.di[0]>=0.5?'죽은 생물을 분해하고, 작은 벌레도 균사로 옭아매 먹습니다':'작은 벌레와 미생물을 균사로 옭아매 먹습니다'):an?(sit?(V.symmetry_i===1?'지나가는 작은 먹이를 촉수로 잡아먹습니다':'물에 떠다니는 작은 먹이를 걸러 먹습니다'):eo==='h'?'다른 생물을 사냥해 먹습니다':eo==='p'?(land?'살아 있는 식물을 먹습니다':'조류와 식물 플랑크톤을 먹습니다'):eo==='d'?(land?'낙엽과 죽은 생물의 찌꺼기를 먹습니다':'물속에 가라앉은 죽은 생물의 찌꺼기를 먹습니다'):eo==='o'||V.aggress>0.25?'식물과 작은 생물, 찌꺼기를 가리지 않고 먹습니다':'식물과 찌꺼기를 뜯어 먹습니다'):preyOf(V)?(V.di&&V.di[1]>V.di[2]?'조류와 광합성 세균을 잡아먹습니다':'다른 생물을 잡아먹습니다'):'죽은 생물과 유기물을 분해해 먹습니다';
 const mix=[['광합성',wP],['화학합성',wC],['섭취',wH]].filter(x=>x[1]>0.2).map(x=>x[0]);
 if(mix.length>1)eat+=` (${mix.join('·')}${wH>0.2?'를':'을'} 섞어 쓰는 혼합영양)`;
 const traits=[];
 if(V.aerobic_i===2)traits.push('산소 호흡');else if(V.aerobic_i===0)traits.push('산소 없이 사는 혐기성');
 if(an&&V.skeleton_i===2)traits.push('겉껍데기(외골격)');else if(an&&V.skeleton_i===3)traits.push(V.symmetry_i!==2?'속뼈대(내골격)':!land&&V.size<0.005?'척삭(등뼈가 되기 전의 속뼈대)':'등뼈(내골격)');else if(pl&&land&&V.skeleton_i>=2&&V.size>0.3)traits.push('단단한 목질 줄기');
 if(an&&!sit&&V.thermo_i===2&&V.size>(land?0.02:0.5))traits.push('항온성');
 if(V.toxin>0.5)traits.push('독');if(V.camo>0.5&&an)traits.push('위장');if(V.social>0.6&&an)traits.push('무리 생활');if(V.dormancy>0.6)traits.push(pl?'겨울나기와 휴면':'휴면 능력');
 if(V.nfix>0.5&&wP+wC>0.4)traits.push(V.cell_i?'질소 고정 세균과 공생':'질소 고정');if(V.dryTol>0.6)traits.push('건조 내성');
 if(multi&&V.vasc_i>0&&k!=='fungus')traits.push(pl?(land?(V.vasc_i===2?'관다발':'원시 관다발'):'양분을 나르는 조직'):V.vasc_i===2?'폐쇄 순환계':'개방 순환계');if(V.migrate>0.5&&V.motility>0.3&&multi)traits.push('계절 이동');
 if(V.topt>335)traits.push('고온 선호');if(V.topt<265)traits.push('저온 선호');if(V.phopt<4.5)traits.push('산성 선호');if(V.saltopt>120)traits.push('고염 선호');
 if(brainOf(V)>0.7&&an&&!sit)traits.push('발달한 뇌');
 const T=RPT[pl?(land?'plantL':'plantS'):k],m=rpBits(V),rp=[...new Set(T.filter((n,b)=>n&&(m>>b)&1).map(n=>pl&&land&&!(V.repro&32)&&n===T[3]?'수정 없는 번식':n))];
 let kin;
 if(!multi){kin=main==='p'?(V.cell_i?(V.multicell>0.15||lump?'볼복스·해캄':V.armor>0.42?'돌말(규조)':'클로렐라·편모조류'):V.oxygenic_i?(V.multicell>0.15?'흔들말 같은 실 모양 남세균':'남세균'):'홍색세균·녹색황세균'):main==='c'?'메탄생성균·황산화세균':V.cell_i?(preyOf(V)?'아메바·짚신벌레':lump?'점균':'효모·물곰팡이'):(preyOf(V)?'세균을 먹는 세균(델로비브리오)':'고초균 같은 부패 세균');}
 else if(pl)kin=land?(V.size>1.2?((V.repro&32)?'소나무·참나무 같은 씨앗 나무':'석송 나무·나무고사리'):V.size>0.05?((V.repro&32)?'풀과 떨기나무':'고사리·석송'):(V.repro&32)?'별꽃·잔디 같은 작은 풀':'이끼'):(V.size>0.25?'다시마':'파래·김');
 else if(k==='colony')kin='열수구 관벌레와 공생 세균';
 else if(k==='fungus')kin='버섯·곰팡이';
 else kin=KIN[animalOf(V)];
 return {text:`${where}에 사는 크기 약 ${szTxt(V.size)}의 ${body} 생물. ${eat}.${traits.length?' 특징: '+traits.join(', ')+'.':''} 번식: ${rp.join(', ')}.`,analog:kin,odd:E.odd(V)};
};
/*DESC_END*/

function logEv(s,kind,text,key){const e={t:s.t,y:s.years,kind,text,key};s.events.push(e);s.newEv.push(e);if(s.events.length>500)s.events.shift();}
E.logEv=logEv;

/* ---------- 기후 갱신 ---------- */
// CO₂가 c일 때 이 행성의 기후 모형에 넣을 값
const ch4Mv=s=>s.climM==null?0:Math.abs(Math.log((s.atm.CH4+1e-6)/(s.climM+1e-6))); // 마지막 기후 계산 뒤 메탄이 변한 정도
/* 하루의 길이: 달이 일으킨 밀물이 바다 바닥에 끌리면서 자전이 느려지고, 그만큼 달은 멀어집니다(각운동량 보존).
 달까지의 거리를 x(지금 = 1)라 하면 x^6.5이 늘어나는 빠르기는 행성 반지름⁵/√질량에 비례하고, 하루가 길수록 바다가 조석에 잘 맞아 마찰이 커집니다.
 지층에 남은 하루 길이 32억 년 전 13~15시간, 24.6억 년 전 17시간, 14억 년 전 18.7시간, 6.2억 년 전 22시간(Farhat 외 2022가 모은 값)에 맞췄습니다 */
function daySpin(s,tk){const p=s.p;if(p.lock>0.5){s.dayH=p.rot;return;}if(s.moonX==null){s.dayH=p.rot;s.moonX=s.tide>0?Math.pow(s.tide,-1/3):0;}
 if(s.moonX>0&&tk>0&&s.dayH<200){const M=p.mass,R=s.pb.R,q=Math.sqrt(M),x=Math.pow(Math.pow(s.moonX,6.5)+4.16e-4*tk*Math.pow(s.dayH/24,2)*Math.pow(R,5)/q,1/6.5),w=24/s.dayH-4.93*(Math.sqrt(x)-Math.sqrt(s.moonX))/(q*R*R);if(w>0.1){s.dayH=24/w;s.moonX=x;s.tide=Math.pow(x,-3);s.coastThr=0.22+0.06*clamp(1-s.tide,0,1)-0.02*clamp(s.tide-1,0,1.5);}}}
function climIn(s,c,mean){const p=s.p,star=s.star;return {S:s.S,P:s.P+c-s.atm.CO2,pCO2:c,pCH4:s.atm.CH4,pH2O:s.atm.H2O,cloud:s.live.cloud,oc:s.evap?null:s._oc,ocean:s.evap?0:s.oceanFrac,dF:s.dF||0,ecc:p.ecc,tilt:p.tilt,lock:p.lock>0.5,rot:s.dayH||p.rot,g:s.pb.g,R:s.pb.R,Tstar:star.T,Porb:Math.sqrt(Math.pow(p.a,3)/s.st.mass)*8766,T:s.ebmT,mean,mud:s.tip&&s.tip.cold.on?0.07*(1-Math.exp(-(s.years-(s.tip.cold.y||0))/4e6)):0};} // 눈덩이가 오래가면 화산재와 먼지가 얼음에 쌓여 어두워지고, CO₂가 0.01~0.1 bar만 되어도 녹습니다(Abbot & Pierrehumbert 2010; 마리노안 눈덩이 뒤의 CO₂는 지금의 30~200배: Bao 외 2008)
/* 바닷물의 어는점(35‰의 −1.9 °C와의 차이): 민물 +1.9, 120‰ −5.8, 250‰ −19 °C (Fofonoff & Millard 1983) */
const frz=S=>-0.0575*S+1.71e-3*Math.pow(S,1.5)-2.15e-4*S*S,dFz=S=>S===35?0:frz(S)-frz(35);
function updateClimate(s){s.dF=dFz(s.p.salinity);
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
 const run=()=>E.globalClimate(climIn(s,s.lagC==null?s.atm.CO2:Math.exp(0.6*Math.log(s.atm.CO2)+0.4*s.lagC)));
 let gc=run();s.ebmT=gc.T; // 앞 단계의 온도에서 이어 풀기 때문에 눈덩이 상태에는 이력(되돌리기 어려움)이 생깁니다
 const Tb=E.boilT(P);
 /* 바다는 물이 끓는 온도에 가까워져도 한꺼번에 끓어 없어지지 않습니다. 증발한 수증기가 공기의 무게에 더해져 끓는점도 함께 올라가기 때문입니다. 바다가 사라지는 길은 둘뿐입니다: 받는 햇빛이 내보낼 수 있는 적외선의 한계를 넘거나(폭주), 수증기가 우주로 새거나(촉촉한 온실) */
 if(!s.evap&&s.oceanFrac>0.02&&(gc.runaway||s.moist>=1)){const dry=s.moist>=1;s.evap=true;s.atm.H2O+=(dry?1:260)*s.oceanFrac*Math.pow(p.mass,0.5);s.P=P+s.atm.H2O;for(let c=0;c<N;c++)C.ocean[c]=0;logEv(s,'tip',dry?'티핑포인트: 촉촉한 온실 — 뜨거운 성층권으로 올라간 수증기가 자외선에 쪼개져 바다가 우주로 모두 사라졌습니다':'티핑포인트: 폭주 온실 — 수증기가 열을 가두고 그 열이 물을 더 증발시키는 고리가 멈추지 않아 바다가 모두 끓어 증발했습니다','tip_hot');s.ebmT=null;gc=run();s.ebmT=gc.T;}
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
 /* 산불: 산소가 대기의 16%보다 적으면 불이 나지 않고, 19~22%에서 급히 늘어납니다(Belcher 외 2010). 비가 너무 적으면 탈 것이 없고 늘 젖은 숲은 타지 않아, 건기가 있는 곳에서 가장 자주 납니다. 불이 없다면 지금의 빽빽한 숲은 두 배로 늘어납니다(Bond 외 2005) */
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
 s.Tsea=aO1>0?tO1/aO1:Ts;s.wetL=aL>0?wL/aL:1; // 비가 내리는 땅의 몫
 const deepBase=s.evap?0:Math.max(273,Math.min(Math.max(273,Ts),Math.max(271.3+s.dF,minOT<1e8?minOT:Ts)+2)); // 깊은 바다는 극지방에서 가라앉은 찬물
 C.Tdeep.fill(deepBase); // 열수구의 뜨거운 물은 굴뚝 둘레에만 있고, 깊은 바다 전체를 데우지는 못합니다. 굴뚝에 사는 생물은 stressAt에서 저마다 맞는 온도의 층을 고릅니다
 const uvTop=S*(E.uvRel(star.T)+(st.flare+s.flareNow)*0.9);
 const oz=6*Math.pow(PH.ozone(s.atm.O2),0.55)*(1-0.6*fx.uv); // 산소 → 오존 기둥(WACCM6: Cooke 외 2022) → DNA가 받는 자외선
 s.rad.uv=Math.min(40,uvTop*Math.exp(-oz)*Math.exp(-0.25*sqP)*(1+2*fx.uv)*(1-0.75*(fx.shield||0)));
 const mshield=1-Math.exp(-1.5*s.live.mag*(1-0.9*fx.mag));
 s.rad.part=(0.25+(st.flare+s.flareNow)*1.4+3*fx.uv)*Math.sqrt(S)*(1-mshield)*Math.exp(-0.6*Math.sqrt(P/s.pb.g))*(1-0.75*(fx.shield||0));
 {const o=oxW(s);s.rad.o2s=Math.min(1,o/0.08);s.rad.o2a=o/(o+0.001);s.rad.o2b=o/(o+0.02);} // o2a: 세포의 산소 호흡. 지금의 약 0.5%만 되어도 절반이 돕니다(파스퇴르 점). o2b: 큰 몸은 산소를 몸속까지 날라야 해서 훨씬 많은 산소가 필요합니다(Dahl 외 2010)
 s.rad.mshield=mshield;
 s.seaPH=clamp(p.ph-0.5*Math.log10(Math.max(1e-7,s.atm.CO2)/Math.max(1e-7,s.co20==null?s.atm.CO2:s.co20)),0,14); // 바다 pH: CO₂가 10배가 되면 약 0.5 내려갑니다(탄산염 완충: Krissansen-Totton 외 2018)
 s.pig=E.pigTables(star.T);const vh=Math.pow(PH.heat(s.starAge)/PH.heat(st.age0),0.7); // 행성 내부가 식을수록 열수구도 약해집니다
 nutrT(s);for(let c=0;c<N;c++){C.capP[c]=(C.light[c]*0.5*(C.ocean[c]?C.nutr[c]*(C.ice[c]?iceL(C.T[c]):1):1)+(C.ocean[c]&&C.chem[c]>0.2?C.chem[c]*0.08:0))*C.area[c]*(C.ocean[c]?0.75:1.4*C.npp[c]);C.capC[c]=C.chem[c]*0.55*C.area[c]*s.live.volc/1.2*vh;}
 {const pf=s.phF||1,ps=s.phS||1,lf=1+0.3*(ps-1),ff=(s.feF||1)*ps;for(let c=0;c<N;c++){if(C.ocean[c]){C.capP[c]*=pf;C.capC[c]*=ff;}else C.capP[c]*=lf;}} // 바다의 인·질소가 생산의 상한, 녹은 철은 화학합성의 먹이
 {const bl=1+0.35*(fx.bloom||0),vt=1+1.5*(fx.vent||0);if(bl>1||vt>1)for(let c=0;c<N;c++){if(!C.ocean[c])C.capP[c]*=bl;/* 바다의 몫은 강물의 인이 늘어나는 것으로 셉니다 */C.capC[c]*=bl*vt;}}
}
E.updateClimate=updateClimate;

/* ---------- 한 단계 ---------- */
/* 진핵세포의 탄생: 세균을 삼켜 미토콘드리아로 삼은 세포. 산소 호흡, 큰 세포, 삼켜 먹는 능력(식세포 작용)이 함께 옵니다 */
function endosym(g){const up=(k,v)=>{g[GI[k]]=Math.max(g[GI[k]],toNorm(GI[k],v));};up('size',2e-5);up('aerobic',1);up('o2tol',0.6);up('aggress',0.7);up('motility',0.4);up('multicell',0.1);g[GI.photo]=0;g[GI.chemo]*=0.2;g[GI.hetero]=1;g[GI.repro]=(toReal(GI.repro,g[GI.repro])|16)/255;/* 모든 진핵생물 갈래에 감수분열 유전자가 있어, 공통 조상이 이미 유성생식을 했다고 봅니다(Speijer 외 2015) */normShare(g);} // 첫 진핵세포는 남을 먹고 살았습니다. 광합성은 엽록체를 얻은 뒤에야 할 수 있습니다
E.endosym=endosym;
/* 엽록체의 탄생(1차 공생): 먹이를 삼키던 진핵세포가 남세균을 소화하지 않고 몸 안에 살려 둔 사건. 조류와 육상 식물은 모두 이 자손입니다(Strassert 외 2021).
 가장 가까운 남세균 친척이 민물에 살아서 민물·뭍가에서 일어났다고 봅니다(Ponce-Toledo 외 2017). 그래서 뭍가에 사는 진핵세포와 그 옆 뭍 칸의 남세균만 짝이 되고, 핵을 가진 숙주의 환경 적응에 남세균의 색소가 더해집니다 */
function plastid(g,b){g[GI.pigment]=b[GI.pigment];g[GI.depth]=Math.min(g[GI.depth],b[GI.depth]);g[GI.photo]=1;g[GI.chemo]=0;g[GI.hetero]=0.03;g[GI.oxygenic]=1;g[GI.aggress]*=0.15;g[GI.motility]*=0.4;normShare(g);}
const PLAST=0.05; // 후보 하나가 자리 잡을 확률(백만 년). 이론값이 아니라 조류가 나온 시기에 맞춘 값입니다
const NBEN=25/* 바다 바닥을 거의 다 파헤치는 데 드는 동물 집단의 수(상한 2200 기준) */,NFIX=0.1/* 지금 바다에서 질소를 고정하는 무리의 몫 */;
E.GN={ox:90,oxL:140,can:25,red:0.00107}; // 생태계가 성숙했을 때의 규격화 값
const EUK=0.033; // 진핵세포로 가는 드문 단계 하나가 이루어질 확률(백만 년, 산소가 있을 때)
/* 한 단계의 계산 순서: ① 환경 적합도와 빛·먹이 수요 ② 나눠 먹고 쓰기 ③ 사냥 ④ 죽음·번식·이동 ⑤ 자리 다툼 ⑥ 대기·기후·사건.
 반복이 많은 부분을 작은 함수로 나누고 숫자를 배열에 담아, 브라우저가 빠른 기계어로 바꾸기 쉽게 했습니다. q[]의 자리 번호는 pack()을 보세요 */
/* 한 점은 넓은 지역에 퍼진 집단이라, 햇빛은 이웃한 네 칸을 묶은 땅(바다와 뭍은 따로)에서 나눠 가집니다. pl: 칸이 속한 묶음, cpP: 묶음에 드는 빛, lfP: 묶음을 덮은 잎 */
let pl=null,dO=null,sumO=null,ogP=null,cpP=null,lfP=null,cpS=null,sumB=null,dB=null;const BEN=0.35;/* 얕은 바다 가운데 바닷말이 붙을 단단한 바닥이 있고 빛이 닿는 몫 */
let head=null,nxt=null,sumP=null,sumD=null,sumC=null,sumH=null,cpE=null,ccE=null,lfill=null,cntC=null,dP=null,dW=null,dC=null,dH=null,bud=null,tkn=null,itk=null,hC=null,hS=null,hK=null,hF=null,hB=null,hX=null,lqA=null;const tmp=[],AC=new Float64Array(24),FW=new Float64Array(8);
function stepBuf(N,n){
 if(!head||head.length!==N){head=new Int32Array(N);const M=N*2;pl=new Uint16Array(N);cpP=new Float32Array(M);sumO=new Float32Array(M);ogP=new Float32Array(M);lfP=new Float32Array(M);sumP=new Float32Array(M);sumD=new Float32Array(M);cpS=new Float32Array(M);sumB=new Float32Array(M);dB=new Float32Array(M);sumC=new Float32Array(N);sumH=new Float32Array(N);cpE=new Float32Array(N);ccE=new Float32Array(N);lfill=new Float32Array(N);cntC=new Uint16Array(N*4);}
 if(!nxt||nxt.length<n){const m=Math.max(n*2,1024);nxt=new Int32Array(m);dP=new Float64Array(m);dO=new Float64Array(m);dW=new Float64Array(m);dC=new Float64Array(m);dH=new Float64Array(m);bud=new Float64Array(m);tkn=new Float64Array(m);itk=new Float64Array(m);hC=new Uint16Array(m);hS=new Int32Array(m);hK=new Uint8Array(m);hF=new Uint8Array(m);hB=new Float64Array(m);hX=new Float64Array(m*4);}
 head.fill(-1);sumP.fill(0);sumO.fill(0);ogP.fill(0);sumD.fill(0);cpS.fill(0);sumB.fill(0);dB.fill(0);sumC.fill(0);sumH.fill(0);AC.fill(0);FW.fill(0);}
let nqA=null;
// ① 적합도와 수요: 빛(dP), 빛 경쟁의 무게(dW), 화학에너지(dC), 죽은 유기물(dH)
function passNeed(s,A,n,o2a){const C=s.cell,oc=C.ocean,light=C.light,ice=C.ice,chem=C.chem,aq=s.pig.aq,land=s.pig.land,nf=C.nutr,el=C.elev,nP=2.1*Math.min(1.5,Math.pow(Math.min(s.sea.p,s.sea.n),1.8));
 if(!nqA||nqA.length!==nf.length)nqA=new Float32Array(nf.length);{const e=1.8,m=nP*0.6;for(let c=0;c<nf.length;c++)nqA[c]=oc[c]===1?m*Math.pow(nf[c],e):0;if(!lqA||lqA.length!==nf.length)lqA=new Float64Array(nf.length);for(let c=0;c<nf.length;c++)lqA[c]=Math.log(Math.max(0.05,nqA[c]));}/* 물에 녹은 질산염·인산염의 농도는 생산량보다 훨씬 크게 차이 납니다. 아열대 먼바다는 연안의 수십 분의 1입니다 */
 for(let i=0;i<n;i++){const a=A[i],c=a.c,Q=a.ph.q,B=a.B,ocean=oc[c],ch=chem[c];
  a.via=stressAt(a.ph,s,c,null);
  const lp=ocean?light[c]*(aq[Q[44]*ZL+Q[45]]*Q[46])*(ice[c]?iceL(C.T[c]):1)+(ch>0.2?ch*0.5*clamp((Q[47]-700)/250,0,1)*Q[1]:0):light[c]*land[Q[44]]*Q[46],gm=Q[32];
  const p=B*(ocean?Q[72]:Q[64])*lp*gm*1.1*(ocean?sizG(nqA[c],lqA[c],Q[20],Q[68])*(Q[68]&&el[c]<=SHELF?0.06:1):1),w=p*(ocean?(Q[68]?(el[c]>SHELF?3*Q[59]*clamp(nqA[c],0.1,1):0.02/* 먼바다에는 붙을 바닥이 없습니다. 떠다니는 모자반뿐입니다 */):sizW(lqA[c],Q[20])):Q[60]); // 큰 해조류는 바닥에 붙어 자라 얕은 바다에서만 숲을 이룹니다. 그곳에서는 물 위까지 잎을 펼쳐 빛을 먼저 받습니다. // 뭍의 빛 경쟁: 조금이라도 높은 쪽이 빛을 먼저 받고, 아래쪽 빛은 잎 층을 지나며 지수로 줄어듭니다(비어–람베르트: Monsi & Saeki 1953)
  const q=B*Q[65]*(ocean?Q[52]:0.5)*gm*1.1*(ch>0?1:0),h=B*Q[66]*gm*0.8*Q[39]*(Q[6]===1?(o2a>0.3?Q[40]:1)*(ocean?Q[70]:Q[71]):1.2); // 먹이를 찾아 먹는 속도: 감각·뇌, 진핵세포는 미토콘드리아의 힘, 세균은 몸 밖으로 내보내는 소화 효소
  dP[i]=p;dW[i]=w;dC[i]=q;dH[i]=h;{const k=pl[c];if(ocean&&Q[68]===1&&el[c]>SHELF){sumB[k]+=w;dB[k]+=p;}else{sumP[k]+=w;sumD[k]+=p;if(!ocean){const o=p*Q[74];dO[i]=o;sumO[k]+=o;}}}sumC[c]+=q;sumH[c]+=h;}
 /* 바닷말은 바닥에 붙어야 하므로 얕은 바다에 드는 빛의 일부만 씁니다. 남는 빛은 떠다니는 조류의 몫입니다. 지금 지구에서 바닷말과 해초가 만드는 유기물은 바다 전체의 약 5%입니다(Duarte & Cebrián 1996) */
 for(let k=0;k<dB.length;k++)if(dB[k]>0){const u=Math.min(dB[k],BEN*cpS[k]);cpS[k]=u;cpP[k]-=u;}}
/* 에너지 셈. 에너지는 새로 생기지 않으므로, 먹은 것보다 많이 얻을 수 없습니다.
 먹이: 삼킨 것의 80%를 소화합니다. 산소 호흡은 그 에너지를 거의 다 쓰지만, 발효는 약 4분의 1만 쓰고 나머지는 메탄·젖산 같은 찌꺼기로 내보냅니다(균 생장 효율의 관측 범위: 산소 40~60%, 발효 5~15%).
 빛: 낮에 모은 당을 밤에 태워 버티므로 발효로 버티면 손해입니다. 화학합성: 황화수소·메탄을 산소로 태우면 산소 없이 쓸 때보다 에너지가 몇 배 많습니다. 차례는 혐기성·통성·호기성 */
const KG=0.4,sizG=(q,lq,ls,b)=>b?clamp(q,0.3,1.3):clamp(Math.exp(KG*lq*clamp(ls+6,-0.5,1.3)),0.3,1.5)*(ls>-4.3?Math.exp(-0.8*(ls+4.3)):1); // 자라는 속도도 같은 규칙을 따릅니다. 영양분이 넉넉하면 5~20 µm 세포가 가장 빨리 자랍니다(Marañón 외 2013)
const KS=2,sizW=(lq,ls)=>clamp(Math.exp(KS*lq*clamp(ls+6,-0.5,2)-(ls>-4.3?1.8*(ls+4.3):0)),0.03,3); // 떠다니는 세포의 빛·영양분 경쟁력. 큰 세포는 겉면이 부피에 비해 좁아 영양분이 묽으면 굶고, 넉넉하면 저장하며 빨리 자랍니다. 그래서 먼바다는 작은 남세균, 연안과 용승대는 큰 조류의 바다가 됩니다(Chisholm 1992; Irwin 외 2006). 0.1 mm보다 크면 빨리 가라앉습니다
const LUX=2.2,LITTER=0.25; // 빛·화학에너지 1단위가 만드는 유기물(생태계가 지금 지구 규모일 때 개체군 수가 상한에 가깝도록 맞춘 단위 환산)
const YF=new Float64Array(3),YL=new Float64Array(3),YC=new Float64Array(3);
function yields(o){YF[0]=0.25;YF[1]=Math.max(0.25,0.75*o);YF[2]=0.05+0.95*o;YL[0]=0.75;YL[1]=Math.max(0.75,0.95*o);YL[2]=0.4+0.6*o;YC[0]=1;YC[1]=Math.max(1,1.65*o);YC[2]=0.2+2.2*o;}
// ② 나눠 먹고 쓰기. AC: 0 gP 광합성, 1 산소 발생형, 2 그중 뭍의 몫, 3 메탄 생성, 4 호기성, 5 전체, 6 분해, 7 분해자 몫
/* 새 몸을 짓는 값: 세균부터 포유류까지, 먹어서 얻은 에너지 가운데 살아가는 데 쓰고 남은 것의 75%만 새 몸이 되고 25%는 짓는 일에 태웁니다(Wieser 1994) */
const GRW=0.25;
function passFeed(s,A,n,o2a,nN2,selM){let f1L=0;const Sp=s.species,C=s.cell,oc=C.ocean,D=C.D,co2S=co2Sea(s),co2L=co2Land(s),anE=0.75/(1+((s.gl&&s.gl.an)||0)/45/CN),phN=ocN(s);yields(o2a); // anE: 물 대신 수소·황화수소·녹은 철을 쓰는 광합성은 화산과 열수구가 대는 재료의 양에 묶입니다. 그래서 산소 광합성이 나오기 전의 생물권은 지금의 5~10%였습니다(Canfield 외 2006)
 let gBig=0,gFix=0,gBen=0,gAnO=0,gOc=0,gOe=0,gPL=0,gAn=0,gP=0,gPoxL=0,gCan=0,gAer=0,gTot=0,gDet=0,f1=0,f2=0,fwD=0;
 for(let i=0;i<n;i++){const a=A[i],c=a.c,Q=a.ph.q,ocean=oc[c]===1,dp=dP[i],dc=dC[i],dh=dH[i],via=a.via,euk=Q[6]===1,aer=Q[36];
  const k=pl[c],cp=ocean?cpP[k]:cpP[k]*Q[67],ap=dp>0?(ocean&&Q[68]===1&&C.elev[c]>SHELF?(dB[k]>cpS[k]?Math.min(dp,cpS[k]*dW[i]/sumB[k]):dp):sumD[k]>cp?Math.min(dp,ocean?cp*dW[i]/sumP[k]:cpP[k]>0?Q[67]*((cpP[k]-ogP[k])*dW[i]/sumP[k]+ogP[k]*dO[i]/sumO[k]):0):dp):0; // 뭍: 땅 껍질을 이루는 미생물은 얇아서 햇빛의 일부만 쓰고, 잎을 겹겹이 펼친 식물일수록 많이 씁니다(땅 껍질의 생산은 지금 육상의 약 7%: Elbert 외 2012)
  const ac=dc>0?dc*Math.min(1,ccE[c]/sumC[c]):0;
  const ah=dh>0?dh*Math.min(1,D[c]*0.6/sumH[c]):0;
  const effP=(Q[35]>0.5?1:anE)*(ocean?co2S:co2L);
  let sym=1;if(Q[37]>0.05){let j=head[c],z=0;const wp=Q[29],wh=Q[31],sp=a.sp;while(j>=0&&z<6){if(hS[j]!==sp){const q=A[j].ph.q;if(Math.abs(q[29]-wp)+Math.abs(q[31]-wh)>0.8){sym=1+0.3*Q[37];break;}}j=nxt[j];z++;}}
  let selF=1;if(a.sel>=0&&selM[a.sel]){const se=selM[a.sel];selF=clamp(1+se.str*se.dir*(a.g[se.gi]-se.mean)*8,0.35,1.8);}
  const nfx=Q[38]>0.005?1+0.3*Q[38]*nN2*(1-0.7*o2a*Q[50])*(ocean?phN:1):1; // 질소 고정: 산소는 효소를 망가뜨리고, 인이 부족하면 소용이 적습니다. 질산염이 인보다 모자란 바다일수록 이득이 큽니다
  const g1=(ap*effP*YL[aer]+ac*0.75*YC[aer])*LUX*nfx*via*sym*selF,lit=LITTER*g1,x1=g1-lit,x2=ah*via*Math.min(0.95,0.8*YF[aer]*sym*selF),gain=x1+x2;if(ah>0&&Q[63]>0.05&&Q[31]>0.05){const z=Sp[a.sp];z.dt=(z.dt||0)+ah*via;}/* 죽은 유기물에서 얻은 몫(영양 단계 계산용) */
  f1+=x1;f2+=x2;fwD+=x2;if(!ocean)f1L+=x1;
  const cost=Q[41]*a.B*(1-0.45*Q[42]*(via<0.5?1:0));
  const leak=0.02*a.B;{const z=gain-cost-leak;bud[i]=z>0&&x2>0?z-GRW*Math.min(z,x2):z;}tkn[i]=0;itk[i]=gain;let B=a.B+bud[i],over=0;if(B>Q[43]){over=B-Q[43];B=Q[43];}a.B=B;
  D[c]+=leak+over+lit-ah*via*0.8;if(D[c]<0)D[c]=0; // 소화하지 못한 20%와, 몸에 다 담지 못한 양분(낙엽·점액)은 죽은 유기물로 돌아갑니다. 생산자는 만든 것의 약 4분의 1을 바로 흘립니다(뿌리 삼출물·바이러스에 터진 플랑크톤)
  const g0=ap*effP*via;gDet+=ah*via;gP+=g0;if(Q[35]<0.5)gAn+=g0;if(!ocean){lfP[k]+=ap*via;gPoxL+=g0*Q[35]*Q[53];gPL+=g0*Q[35];}else{const o=g0*Q[35];gOc+=o;gAnO+=g0-o;if(euk)gOe+=o;gBig+=o*(Q[68]?1:clamp((Q[20]+5.5)/0.4,0,1))/* 5 µm보다 큰 세포의 몫. 큰 세포는 덩어리로 뭉쳐 빨리 가라앉습니다(Dunne 외 2005). 묻히는 양은 phys.js의 바다 화학이 정합니다 */;gFix+=g0*Q[38];if(euk&&Q[7]>0.42&&Q[29]<0.5&&Q[58]>0.1&&Q[20]>-3.3)gBen++;}/* gBen: 바닥을 파헤치는 동물 */gCan+=(ac+0.1*ah*(aer===0?1:0))*via*(aer===0?1:0.3);gAer+=gain*Q[18]*o2a;gTot+=gain;
 }
 AC[0]=gP;AC[12]=gOc;AC[13]=gOe;AC[14]=gPL;AC[15]=gAn;AC[18]=gBig;AC[19]=gFix;AC[20]=gBen;AC[21]=gAnO;AC[2]=gPoxL;AC[3]=gCan;AC[4]=gAer;AC[5]=gTot;AC[6]=gDet;AC[7]=fwD;AC[16]=f1L;FW[1]=f1;FW[2]=f2;}
/* 극지방의 좁은 칸들은 죽은 유기물도 빛처럼 묶어서, 먹으려는 쪽에게 나눠 줍니다 */
function poolD(s){const W=s.W,H=s.H,D=s.cell.D,oc=s.cell.ocean;if(CN<0.7){const z=CN<0.35?4:2;for(let q=0;q<D.length;q+=z)for(let o=0;o<2;o++){let e=0,u=0;for(let k=q;k<q+z;k++)if(oc[k]===o){e+=ccE[k];u+=sumC[k];}for(let k=q;k<q+z;k++)if(oc[k]===o){ccE[k]=e;sumC[k]=u;}}}for(let y=0;y<H;y++){const co=Math.cos(((y|1)/H-0.5)*Math.PI),z=Math.max(co<0.3?8:co<0.6?4:0,CN<0.35?4:CN<0.7?2:0);if(z)for(let x=0;x<W;x+=z)for(let o=0;o<2;o++){let d=0,h=0;for(let k=0;k<z;k++){const c=y*W+x+k;if(oc[c]===o){d+=D[c];h+=sumH[c];}}if(h>0)for(let k=0;k<z;k++){const c=y*W+x+k;if(oc[c]===o)D[c]=d*sumH[c]/h;}}}}
/* 질소 고정이 바다에서 주는 이득: 인이 정하는 상한 × 질산염이 모자란 정도 */
const ocN=s=>{const q=s.sea;return Math.min(1.2,q.p)*(1+1.5*clamp(1-q.n/Math.max(1e-3,q.p),0,1));};
/* 해상도 보정. 점 하나는 '집단'이고 점의 수는 계산을 위해 정한 값이라, 결과가 거기에 딸려서는 안 됩니다. CN = 상한/2200. 먹이의 양을 CN에 비례하게 하고, 점의 수로 세는 문턱·만날 확률·드문 사건의 확률은 CN으로 나눕니다. 점을 두 배로 늘리면 점 하나가 대신하는 생물이 절반이 되기 때문입니다 */
let CN=1;const thin=(m,r)=>CN>1?m>0&&r()<1-Math.pow(1-1/CN,m):m>0;/* 칸에 m개가 있을 때, 점을 CN분의 1로 솎아도 하나라도 남을 확률 */
/* ③ 사냥. AC: 8 만난 횟수, 9 드물어서 놓친 몫
 한 단계는 긴 시간이라 배가 찰 때까지 여러 집단을 만납니다(보통 여덟 번, 몸이 크면 더 많이). 돌아다니는 동물은 이웃 칸까지 뒤집니다.
 먹이 크기: 포식자는 자기 몸길이의 약 10분의 1인 먹이를 가장 잘 잡습니다(포식자:먹이 무게비 ≈ 1000: Brose 외 2006). 훨씬 큰 먹이는 못 이기고, 너무 작은 먹이는 잡아도 남는 게 없습니다.
 그래서 플랑크톤에서 상어까지 크기 순서로 먹이 단계가 쌓입니다 */
let cs=null,cl=null,dmix=null;const DEC=0.06,PRF=8,PRM=0.9;
/* 누가 누구를 얼마나 먹었는지 적는 표(짝마다 한 칸). eA·eB: 먹은 종과 먹힌 종, eN: 횟수, eT: 지금까지 먹은 양, eL: 먹힌 종의 영양 단계 */
let eC=4096,eA=new Int32Array(eC),eB=new Int32Array(eC),eI=new Int32Array(eC),eN=new Int32Array(eC),eT=new Float64Array(eC),eL=new Float64Array(eC),eU=0;eA.fill(-1);
function pairAt(x,y,Sp,fwM){let h=(Math.imul(x,73856093)^Math.imul(y,19349663))&eC-1;while(eA[h]>=0){if(eA[h]===x&&eB[h]===y)return h;h=h+1&eC-1;}
 if(eU*2>=eC){const a=eA,b=eB,i=eI,n=eN,t=eT,l=eL,u=eU;eC*=2;eA=new Int32Array(eC).fill(-1);eB=new Int32Array(eC);eI=new Int32Array(eC);eN=new Int32Array(eC);eT=new Float64Array(eC);eL=new Float64Array(eC);for(let j=0;j<u;j++){const o=i[j];h=(Math.imul(a[o],73856093)^Math.imul(b[o],19349663))&eC-1;while(eA[h]>=0)h=h+1&eC-1;eA[h]=a[o];eB[h]=b[o];eN[h]=n[o];eT[h]=t[o];eL[h]=l[o];eI[j]=h;}return pairAt(x,y,Sp,fwM);}
 const q=fwM[y],f=Sp[x].fl;eA[h]=x;eB[h]=y;eN[h]=0;eT[h]=f&&f[y]||0;eL[h]=q?q.TL:-1;eI[eU++]=h;return h;}
function passHunt(s,A,N,o2a,fwM){for(let i=0;i<eU;i++)eA[eI[i]]=-1;eU=0;const r=s.rng,CT=s.cell.T,D=s.cell.D,oc=s.cell.ocean,Sp=s.species,W=s.W,H=s.H,n=A.length;let refN=0,refS=0,gT=AC[5];
 if(!cs||cs.length!==N+1)cs=new Int32Array(N+1);if(!cl||cl.length<n)cl=new Int32Array(Math.max(2*n,1024));
 cs.fill(0);for(let i=0;i<n;i++)cs[hC[i]+1]++;for(let c=0;c<N;c++)cs[c+1]+=cs[c];for(let i=n-1;i>=0;i--)cl[--cs[hC[i]+1]]=i;for(let c=0;c<N;c++)cs[c]=cs[c+1];cs[N]=n;
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,k=i*4;hB[i]=a.B;hX[k]=p.ls;hX[k+1]=p.def;hX[k+2]=p.thermo;hX[k+3]=Sp[hS[i]].n;hF[i]=(p.wP>0.5?1:0)|(p.multi>0.42&&p.V.motility<0.2?2:0);} // 먹이를 고를 때 읽는 값: 몸길이, 방어력, 온혈, 종의 수, 식물인가(1), 붙박이인가(2)
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,Q=p.q;if(Q[48]<0.08||a.B<0.1)continue;
  let need=Math.min(a.B*8*(1-0.3*Math.min(1,Q[8]))*(Q[73]+0.02),Q[43]-a.B)*Math.min(1,a.via*1.2);/* 먹을 수 있는 양의 한계는 유지비의 몇 배로 정해집니다. 큰 동물은 하루에 먹는 비율이 작지만, 한 단계는 백만 년이라 코끼리도 수만 세대를 삽니다. 그래서 불어나는 빠르기는 몸 크기로 줄이지 않고, 적은 먹이로 버티는 힘만 몸 크기를 따릅니다. 무척추동물은 약 8배이고, 대사가 빠른 온혈동물은 배수가 더 작습니다(Yodzis & Innes 1992; Brose 외 2006). 그래도 먹는 양 자체는 훨씬 많아서, 먹이가 넉넉하면 같은 무게의 변온동물보다 빨리 불어납니다(Fenchel 1974) */if(need<0.05)continue;
  const x0=a.c%W,y0=(a.c-x0)/W,packs=p.V.social>0.4?0.6*p.V.social:0,chew0=p.multi>0.4&&p.ls>-3.2,yf=YF[p.aerT],roam=Q[58]>0.3||oc[a.c]===1,cw=p.thermo>0.1?p.thermo*clamp((303-CT[a.c])/25,0,1.2):0,fg=p.forage*(1+0.5*cw),atk=p.atk*(1+packs)*(1+0.4*cw),cv=chew0?0.9*clamp((p.V.aggress-0.6)/0.3,0,1):0;/* 변온동물은 추울수록 근육이 느려지지만 온혈동물은 그대로라, 물과 공기가 찰수록 더 오래 뒤쫓고 더 잘 달아납니다. 물범, 돌고래, 펭귄이 찬 바다에 많은 까닭입니다(Bennett & Ruben 1979; Grady 외 2019) *//* 고기를 찢는 이빨과 짧은 창자로는 풀을 거의 먹지 못하고, 풀을 가는 이빨과 긴 창자로는 사냥을 잘하지 못합니다 */
  const bg=p.multi>0.42&&p.wP<0.5&&Q[58]>0.3?clamp((p.ls+3)/1.5,0,3):0,R=1+Math.floor(bg),xs=xScale(H)[y0],Rx=Math.round(R*xs),nt=PRF*(1+bg)*xs;/* 몸이 큰 동물일수록 넓은 곳을 빨리 훑습니다. 훑는 부피는 몸무게에 거의 비례해 늘지만 필요한 먹이는 몸무게의 0.75제곱으로만 늘어(Pawar 외 2012), 드문 먹이로도 살 수 있습니다 */
  for(let t=0,u=0;t<nt&&need>0.03&&u<3*nt;t++,u++){let c=a.c;if(roam&&u>0){const y=y0+Math.floor(r()*(2*R+1))-R;if(y<0||y>=H)continue;c=y*W+(x0+Math.floor(r()*(2*Rx+1))-Rx+W)%W;if(oc[c]!==oc[a.c])continue;}
   let m=cs[c+1]-cs[c];if(CN>1){if(!thin(m,r))continue;}else for(let e=1/CN-1;m<1&&e>0;e--)if(e>=1||r()<e){const x=c%W,z=c-x+(x+(r()<0.5?-1:1)*(1+Math.floor(r()*2))+W)%W;if(oc[z]===oc[a.c]){c=z;m=cs[c+1]-cs[c];}}if(m<1)continue;const bi=cl[cs[c]+Math.floor(r()*m)];if(bi===i||hB[bi]<0.1)continue;
   const same=hS[bi]===a.sp;if(same&&r()>0.05)continue;
   const bx=bi*4,bt=hX[bx+2],plant=(hF[bi]&1)===1,chew=chew0&&hF[bi]>0,sr=hX[bx]-p.ls; // 초식: 이빨·치설 같은 입을 가진 다세포 동물은 자기보다 훨씬 큰 식물도 한 입씩 뜯어 먹습니다. 단세포 포식자는 삼킬 수 있는 크기만 먹습니다
   if(sr>0.5+packs*1.5&&!chew){t-=0.8;continue;}if(chew&&plant&&cv>0&&r()<cv)continue;if(chew&&plant&&oc[c]!==1&&p.ls>-1.5&&sr>0.7&&r()<0.5)continue;if(chew&&!plant&&oc[c]!==1&&r()>0.25)continue; // 키의 다섯 배가 넘는 나무의 잎에는 큰 동물의 입이 잘 닿지 않고, 기어오르거나 날아오르는 작은 동물이 그 잎을 먹습니다. 균류는 대부분 흙과 나무 속에 실처럼 퍼져 있어 뜯어 먹히는 몫이 적습니다
   const dz=sr+1-packs*0.8,def=hX[bx+1]+(bt>0.1?0.2*bt*clamp((303-CT[c])/25,0,1.2):0)+(chew&&sr>-1?0:dz>0?0.45*dz*dz:Math.min(0.7*dz*dz*(1-0.5*clamp((p.ls+2)/2,0,1)),oc[c]===1&&p.multi>0.42&&sr>-3.3?1.2:99));/* 물속에서는 아가미 빗이나 수염판으로 몸길이의 2000분의 1쯤인 먹이까지 걸러 먹을 수 있습니다. 3 cm 크릴은 20 µm 규조를, 20 m 수염고래는 크릴을 거릅니다. 2 m짜리 거름 섭식 절지동물이 4.8억 년 전에 이미 있었습니다(Van Roy 외 2015) */
   const pr=PRM/(1+Math.exp(-(atk+0.5-def)*5));if(pr<0.04){t-=0.8;continue;}/* 사냥꾼은 먹을 수 없는 것에 시간을 거의 쓰지 않습니다. 이길 수 없거나 너무 작은 상대는 지나치고 알맞은 먹이를 찾습니다(최적 먹이 이론: Charnov 1976) */const nb=hX[bx+3]/CN,fR=same?1:nb*nb/(nb*nb+1); // 균형 ① 드문 먹이는 찾기 어렵습니다(홀링 3형 반응)
   refN++;refS+=1-fR;
   if(r()<pr*fR*fg*(Q[6]===1?1:0.3)/* 세균은 세포벽 때문에 먹이를 삼키지 못합니다. 삼키는 사냥은 진핵세포의 몫이고, 사냥하는 세균은 드뭅니다 */){const b=A[bi],bp=b.ph,st=plant?Math.min(1,1.2*bp.tall)*(oc[c]?0.3:1):0,as=0.8-(plant?0.1+0.35*st:0),eff=as*yf,wd=plant&&oc[c]!==1?clamp((bp.ls+1.3)/1.8,0,1)*bp.vasc:0,av=(plant?(oc[c]!==1?0.6-0.45*wd:bp.multi>0.42?0.7:0.85):0.85)*(Math.max(0,bud[bi])+0.05*b.B)-tkn[bi]/* 한 단계는 수백만 세대라, 그동안 먹히는 양은 그동안 새로 자란 양을 넘을 수 없습니다. 뜯어 먹을 수 있는 부분은 풀에서 절반 남짓, 나무에서는 잎과 열매뿐이라 15%쯤입니다 */,take=Math.min(b.B*(0.6-0.25*st-0.12*wd),need/eff,av);/* 나무는 몸의 대부분이 줄기라 잎만 뜯깁니다. 그래서 초식 동물이 먹는 몫이 숲은 생산의 1~7%, 풀밭은 25~50%입니다(Cyr & Pace 1993; Cebrian 1999) */if(!(take>0.002))continue;
    b.B=hB[bi]-=take;tkn[bi]+=take;const e0=take*eff,u=bud[i],e1=u+e0<=0?e0:u<0?-u+(u+e0)*(1-GRW):e0*(1-GRW);bud[i]+=e1;itk[i]+=e0;need-=e0;a.B=hB[i]+=e1-take*bp.V.toxin*0.5;{const h=pairAt(a.sp,b.sp,Sp,fwM);eN[h]++;eT[h]+=take;const l=clamp(eL[h]>=0?eL[h]:1+bp.wH,1,4),k=Math.floor(l),w=l-k;FW[k+1]+=take*eff*(1-w);if(w>0)FW[k+2]+=take*eff*w;if(plant){AC[11]+=take;if(oc[c]!==1)AC[17]+=take;}}D[c]+=take*(1-as);gT+=take*eff; // 소화율: 고기 80%, 조류 70%, 셀룰로스·리그닌이 많은 육상 식물은 35~50%. 소화 못 한 몫은 배설물이 됩니다. 몸이 되는 비율(약 10~30%: Straile 1997)은 여기서 유지비를 뺀 결과로 나옵니다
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
function breed(s,A,a,p,r){const V=p.V,evo=s.cfg.evo*(1+2*s.fx.evo)*MT/CN,k2=(1+2*s.fx.evo)*Math.sqrt((s.zm&&p.multi<0.42?Math.max(MT,0.1)/* 하루에도 갈라지는 미생물은 천 년이면 수십만 세대라, 형질이 백만 년에 걸쳐 헤매는 폭의 상당 부분을 이미 지나갑니다(Uyeda 외 2011) */:MT)/CN);
 if(p.sexUse>0&&r()<p.sexUse){
  if(!(p.ext&&!p.int&&!(s.cell.ocean[a.c]||s.cell.coast[a.c]||p.wP<0.5&&V.motility<0.2/* 균류는 균사끼리 맞닿아 합칩니다 */||!s.evap&&r()<0.5*(1-s.cell.arid[a.c])/* 개구리와 이끼, 고사리는 비가 고인 때에만 짝짓기를 할 수 있습니다 */))){const mate=findMate(s,A,a,p,V,r);
   if(mate){const g=newG(),x=a.g,y=mate.g;for(let k=0;k<NG;k++)g[k]=r()<0.5?x[k]:y[k];mutate(g,p.sigma*0.8*k2,r,evo);return g;}
   return clone(a.g,s,p.sigma*0.8*k2,r,evo);} // 점 하나는 암수가 함께 사는 집단입니다. 가까이에 다른 집단이 없으면 집단 안에서 짝짓습니다
  return p.asex&&!(p.wP>0.5&&p.multi>0.42&&V.habitat>HIN)?clone(a.g,s,p.sigma*k2,r,evo):null;}
 return clone(a.g,s,p.sigma*k2,r,evo);}
// 엽록체 공생의 상대
function findCyano(s,A,a){const C=s.cell,W=s.W,N=W*s.H,x0=a.c%W,y0=a.c-x0;let m=0,hit=null;
 for(const cc of [a.c,y0+(x0+1)%W,y0+(x0+W-1)%W,a.c-W,a.c+W]){if(cc<0||cc>=N||C.ocean[cc]&&!s.plast)continue;for(let j=head[cc],k=0;j>=0&&k<12*CN;j=nxt[j],k++){const b=A[j].ph;if(b.V.oxygenic_i&&b.wP>0.5&&(s.plast&&b.euk&&b.multi<0.4||!b.euk&&!C.ocean[cc])){if(CN<=1)return A[j];m++;if(!hit)hit=A[j];}}}
 return m&&thin(m,s.rng)?hit:null;} // 첫 엽록체가 생긴 뒤에는 진핵 조류를 삼킨 포식자도 엽록체를 얻습니다. 규조·다시마·와편모조가 이런 2차 공생에서 나왔습니다(Keeling 2013)
// 낳기: 유전체를 만들고, 드문 공생(미토콘드리아·엽록체)과 수평 전달을 거쳐, 살아남으면 퍼집니다
const NST=20,NSD=23,NSP=20,NSL=25,NSW=28,NOX=15,CXS=0.0167,CXW=10;E.INNOV={oxy:NOX,body:NST,plant:NSP,seed:NSD,land:NSL,warm:NSW,weed:CXW,euk:8}; // 드문 혁신이 몇 번 쌓여야 하는지(NST)와, 지구만 한 생물권에서 한 단계가 이루어질 확률(백만 년). 이 평균 시간은 이론만으로는 알 수 없어 지구에서 걸린 시간을 씁니다
/* 혁신의 빠르기는 행성마다 다릅니다. 새 돌연변이와 새 종은 생물이 쓰는 에너지에 비례해 생기므로(Allen 외 2006), 진핵생물에게 흐르는 에너지가 많을수록 빨리 쌓입니다. 다만 좋은 돌연변이가 한꺼번에 너무 많아지면 서로 자리를 다퉈, 유전자를 섞는 빠르기가 한계가 됩니다(Weissman & Barton 2012). 그래서 기름진 바다에서는 동물이 일찍, 메마른 바다에서는 늦게 나오거나 끝내 나오지 않습니다(Mills 외 2025) */
const pace=(s,k)=>{const e=s.en;if(!e)return 1;const x=(k===2?(s.gl&&s.gl.an||0)/75:e[k]/(k?60:80))/CN;return 3*x/(x+2);};/* k: 0 먹는 진핵생물, 1 빛을 쓰는 진핵생물, 2 산소를 내지 않는 광합성 세균 */
/* 세포가 뭉친 단순한 덩어리는 쉽게 생기지만, 세포마다 다른 일을 맡겨 조직과 기관을 짓는 몸은 지구에서 여섯 갈래(동물, 육상 식물, 홍조류, 갈조류, 두 균류)뿐이고 진핵세포가 나온 뒤로도 약 10억 년이 걸렸습니다(Knoll 2011).
 세포끼리 붙고, 신호를 주고받고, 유전자를 때맞춰 켜고 끄는 혁신이 차례로 NST번 쌓여야 열린다고 보고, 먹는 쪽(0)과 광합성하는 쪽(1)을 따로 셉니다 */
/* 동물은 몸의 설계도(NST) 뒤에도 혁신이 더 쌓여야 합니다. 공기로 숨 쉬는 기관과 마르지 않는 살갗, 몸무게를 받치는 다리가 갖춰져야 물가를 떠나고(NSL), 털이나 깃털과 네 칸 심장, 콧속의 열 교환 구조까지 갖춰져야 온혈이 됩니다(NSW).
 지구에서는 동물이 나온 뒤 뭍에 오르기까지 약 1~3억 년, 온혈동물까지 약 3~5억 년이 걸렸습니다 */
const plR=(s,p)=>p.wP>0.5&&p.multi>0.42&&!!s.cx&&s.cx[1]>=NSP; // 육상 식물의 설계도를 갖춘 식물인가
const landN=V=>NSL+(V.skeleton_i===3?1:0); // 절지동물은 단단한 겉껍데기와 다리를 이미 갖춰 먼저 뭍에 올랐고, 척추동물은 지느러미가 다리로 바뀌기까지 약 6천만 년이 더 걸렸습니다
const hadA=p=>p.V.thermo_i>0?NSW:p.V.habitat>HIN&&p.V.motility>0.2?landN(p.V):NST,NEED=[NSW,NSD];
function complexity(s,g,p,r,tk,oc){const k=p.wP>0.5?1:0,x=s.cx||(s.cx=[0,0,-1,-1]);if(k&&x[1]>=NSP&&(oc||p.multi<=0.42))return;const wt=winT(s,tk);if(x[k]<NEED[k]&&x[2+k]!==wt){x[2+k]=wt;if(r()<CXS*Math.max(1,tk)*s.cfg.evo*pace(s,k)){x[k]++;
  if(k&&x[1]===CXW)logEv(s,'good','여러 세포로 된 바닷말 — 붙잡는 세포와 빛을 모으는 세포가 일을 나눠 맡습니다. 물속에서는 이것만으로도 큰 몸을 지을 수 있습니다','cx2');
  if(x[k]===(k?NSP:NST))(s.cxT||(s.cxT=[null,null]))[k]=s.years/1e6;if(k&&x[1]===NSD)logEv(s,'good','씨앗의 준비 — 바람에 실려 가는 꽃가루와, 껍질에 싸여 때를 기다리는 씨앗을 만드는 유전자가 갖춰졌습니다. 이제 식물은 빗물이 고이지 않는 땅에서도 자손을 남길 수 있습니다','cx5');if(!k&&x[0]===NSL)logEv(s,'good','뭍에서 살 준비 — 공기로 숨 쉬는 기관, 마르지 않는 살갗, 몸을 받치는 다리가 갖춰져 동물이 물가를 떠날 수 있게 되었습니다','cx3');if(!k&&x[0]===NSW)logEv(s,'good','온혈의 준비 — 털이나 깃털, 네 칸 심장, 콧속의 열 교환 구조가 갖춰져 스스로 몸을 데우는 동물이 나올 수 있게 되었습니다','cx4');if(x[k]===(k?NSP:NST))logEv(s,'good',k?'육상 식물의 설계도 — 물을 지키는 겉껍질, 마르지 않는 홀씨, 물을 나르는 관을 만드는 유전자가 갖춰져, 초록 식물이 뭍으로 올라설 수 있게 되었습니다':'몸의 설계도 — 세포마다 다른 일을 맡기는 발생 유전자가 갖춰져, 근육과 창자를 가진 동물이 나올 수 있게 되었습니다','cx'+k);}}
 if(x[k]<(k?oc?CXW:NSP:NST))g[GI.multicell]=Math.min(g[GI.multicell],0.4);/* 바닷말이 광합성을 잃어도 근육과 창자를 가진 동물이 되지는 않습니다. 동물의 몸은 동물 쪽에서 혁신이 따로 쌓여야 나옵니다 */}
/* 사람이 유전자를 고치거나 바깥에서 들여온 동물과 식물은 몸의 설계도를 이미 갖고 있습니다 */
function grantCx(s,p){if(!p.euk||p.multi<=0.42)return;const k=p.wP>0.5?1:0,x=s.cx||(s.cx=[0,0,-1,-1]),d=k?(p.V.habitat>HIN?p.int?NSD:NSP:CXW):hadA(p);if(d>x[k])x[k]=d;}
E.grantCx=grantCx;
const winT=(s,tk)=>tk<1?Math.floor(s.years/1e6):s.t; // 드문 혁신은 백만 년마다 한 번만 시험합니다
/* 위도마다 한 칸의 동서 폭이 다릅니다. 같은 거리를 가려면 극지방에서는 더 많은 칸을 건너야 합니다 */
let xsc=null;const xScale=H=>{if(!xsc||xsc.length!==H){xsc=new Float64Array(H);for(let y=0;y<H;y++)xsc[y]=1/Math.max(0.2,Math.cos(((y+0.5)/H-0.5)*Math.PI));}return xsc;};
/* 뇌의 크기: 뇌가 커지면 먹이를 더 잘 찾지만, 뇌를 먹여 살릴 에너지도 더 듭니다. 한 집단이 백만 년에 거치는 수만 세대 동안, 뇌는 더 얻는 먹이와 더 드는 에너지가 비기는 크기로 다가갑니다. 사람의 조상은 약 300만 년 만에 뇌가 세 배로 커졌습니다.
 그래서 몸이 따뜻하고 에너지를 많이 쓰는 온혈동물은 큰 뇌를 먹여 살릴 수 있고, 무리를 지어 서로 배우는 동물일수록 뇌가 큽니다(사회적 뇌: Pérez-Barbería 외 2007). 척추동물 대부분은 뇌에 에너지의 2~8%를 쓰고(Mink 외 1981), 사람은 20%를 씁니다 */
const BRC=n=>0.0885*Math.pow(n,3.2);
function brainStar(p){const V=p.V,a=0.25+0.7*V.social,b=1+0.2*V.sensing-0.25*V.social;let lo=0.01,hi=1;for(let i=0;i<12;i++){const n=(lo+hi)/2,e=BRC(n)*p.brT;if(a/(b+a*n)>3.2*e/(n*(p.brC0+e)))lo=n;else hi=n;}return lo;}
E.brainStar=p=>p.brC0>0?Math.min(brainStar(p),p.multi,clamp(0.25+0.235*(p.ls+3),0,1)):0;
/* 점 안의 선택. 점 하나는 수많은 작은 집단을 대신하고, 백만 년이면 그 가운데 더 잘 맞는 집단이 나머지를 밀어냅니다. 점이 아주 많은 무리는 점끼리의 경쟁이 이 일을 대신하지만, 점이 몇 안 되는 새 무리는 그러지 못해 실제보다 훨씬 더디게 적응합니다.
 그래서 점이 SUB개보다 적은 무리는 새끼 집단의 후보를 최대 네 벌 만들어, 그 자리에서 가장 잘 사는 것을 고릅니다 */
const SUB=200;let scr=null;
function breedS(s,A,a,p,r){let g=breed(s,A,a,p,r);const n=kL[kind(p.q,s.cell.ocean[a.c]===1)];if(!g||n>=SUB||MT<0.05||a.sel>=0||a.civ)return g;if(!scr)scr=blankP();const fit=h=>{const q=pheno(h,s,scr);return stressAt(q,s,a.c,null)*(0.3+energyAt(q,s,a.c));};let f=fit(g);
 for(let K=Math.round(3*(1-n/SUB));K>0;K--){const h=breed(s,A,a,p,r);if(!h)continue;const e=fit(h);if(e>f){GP.push(g);g=h;f=e;}else GP.push(h);}return g;}
/* mv: 새끼를 낳는 대신 집단 자신이 제자리에서 달라집니다 */
function birth(s,A,a,p,r,tk,pEuk,born,mv){const g=breedS(s,A,a,p,r);if(!g){if(!mv)a.B*=1-1*p.offFrac;return false;}/* 수정에 실패해도 홀씨와 정자를 만드는 데 든 양분은 사라집니다 */const V=p.V,W=s.W,H=s.H;let pc=-1;
 /* 물을 쪼개는 광합성에는 서로 다른 두 광계와 망간 촉매가 모두 있어야 합니다. 비산소 광합성 세균에서 드문 혁신이 차례로 NOX번 쌓여야 나타나고(지구에서는 약 10억 년), 그 뒤로는 자손과 유전자 전달로만 퍼집니다(Fischer 외 2016) */
 if(!V.oxygenic_i){if(p.wP>0.4&&(!s.ms.oxy||noOxy)){if(s._oxt!==winT(s,tk)&&(s.oxp||0)<NOX){s._oxt=winT(s,tk);if(r()<CXS*Math.max(1,tk)*s.cfg.evo*pace(s,2))s.oxp=(s.oxp||0)+1;}if(s.oxp>=NOX&&r()<0.1*MT/CN)g[GI.oxygenic]=1;else if(!(s.oxp>=NOX))g[GI.oxygenic]=0;}else if(!(s.oxp>=NOX))g[GI.oxygenic]=0;}
 if(p.hgtP>0.02&&r()<0.06*MT*p.hgtP){let j=head[a.c];while(j>=0){const b=A[j];if(b.sp!==a.sp){const k=Math.floor(r()*NG);if(!GENES[k].share&&k!==GI.cell&&(k!==GI.oxygenic||b.ph.V.oxygenic_i))g[k]=b.g[k];break;}j=nxt[j];}} // 수평 유전자 전달: 같은 곳 다른 종의 유전자 하나를 받습니다
 if(p.multi<0.5&&r()<0.004*MT/CN*s.cfg.evo){const k=p.euk?2:Math.floor(r()*3);for(let i=0;i<3;i++)g[SHARE[i]]=i===k?1:0;} // 대사 전환: 광합성 같은 능력은 유전자 묶음째로 단번에 잃거나, 세균끼리는 묶음째로 건네받습니다(Zeng 외 2014)
 if(p.euk&&p.multi<0.42&&r()<(p.wP>0.5&&V.oxygenic_i&&!s.cell.ocean[a.c]&&s.cx&&s.cx[1]>=NSP?0.1:0.006)*MT/CN*s.cfg.evo){g[GI.multicell]=Math.max(g[GI.multicell],0.45+0.2*r());g[GI.size]=clamp(g[GI.size]+0.07+0.07*r(),0,1);const m=toReal(GI.repro,g[GI.repro])|2;g[GI.repro]=m/255;} // 다세포의 시작: 분열한 세포가 떨어지지 않는 돌연변이 하나면 덩어리가 됩니다. 효모는 실험실에서 60일 만에 그렇게 됐고(Ratcliff 외 2012), 자연에서는 25번 넘게 따로 일어났습니다. 퍼질지는 자연선택이 정합니다
 if(p.euk){g[GI.cell]=1;if(p.wP<0.03&&g[GI.photo]>0){g[GI.photo]=0;normShare(g);}/* 엽록체를 잃으면 광합성은 저절로 되살아나지 않습니다 */}else{g[GI.multicell]=Math.min(g[GI.multicell],0.4);/* 세균은 실처럼 이어지는 데서 그칩니다 *//* 세포막을 자유롭게 구부리는 세포 골격, 상대를 받아들이는 공생, 미토콘드리아로의 유전자 이동 같은 드문 단계가 차례로 쌓여야 합니다. 산소가 있어야 빨라집니다 */
  if((s.eup||0)<8){if(s._eut!==winT(s,tk)){s._eut=winT(s,tk);if(r()<pEuk)s.eup=(s.eup||0)+1;}g[GI.cell]=0;}
  else if(g[GI.cell]>=0.5||noEuk&&r()<0.05*MT/CN){if(noEuk||r()<0.02*pEuk/CN)endosym(g);else g[GI.cell]=0;}} // 진핵세포는 산소로 숨 쉬는 세균과의 공생(미토콘드리아)에서 단 한 번 생겼습니다: 매우 드물고 되돌아가지 않습니다
 if(p.euk)complexity(s,g,p,r,tk,s.cell.ocean[a.c]===1);const wet=p.wP>0.5&&p.multi>0.42&&!(s.cx&&s.cx[1]>=NSP);/* 바닷말은 마른 땅에 필요한 유전자가 갖춰질 때까지 뭍에 자리 잡지 못합니다 */
 const noL=p.euk&&p.wP<=0.5&&(p.multi>0.42||g[GI.multicell]>0.42)&&s.cx[0]<landN(V);if(noL){if(V.motility>0.2&&p.multi>0.42)g[GI.habitat]=Math.min(g[GI.habitat],Math.max(a.g[GI.habitat],HIN-0.02));else if(g[GI.habitat]>HIN)g[GI.motility]=Math.min(g[GI.motility],0.19);} // 균류처럼 붙박여 사는 생물은 먼저 뭍에 오를 수 있습니다
 if(!s.cx||s.cx[0]<NSW||p.wP>0.5||V.motility<0.2){if(g[GI.thermo]>a.g[GI.thermo])g[GI.thermo]=a.g[GI.thermo];}else if(V.thermo_i>0&&p.thermo<0.05)g[GI.thermo]=0;/* 몸이 작아 열을 지키지 못하면 쓸모없는 유전자라 사라집니다 */else if(!s.ms.endo&&V.thermo_i<2&&V.habitat>HIN&&!s.cell.ocean[a.c]&&V.motility>0.3&&p.multi>0.6&&p.ls>-1.4&&r()<0.2*MT/CN)g[GI.thermo]=1; // 준비가 끝나면 4 cm가 넘는 뭍동물의 한 갈래에서 온혈이 나옵니다
 if(p.euk&&p.multi<0.35&&p.ls<-3.5&&V.photo<0.65&&V.aggress>0.25&&r()<PLAST*MT/(CN*Math.min(1,CN))*(s.plast?4:1)){/* 통째로 삼키는 단세포 포식자만 */const hit=findCyano(s,A,a);
  if(hit){plastid(g,hit.g);if(!s.plast){s.plast=s.years;logEv(s,'ms','엽록체의 탄생 — 진핵세포가 삼킨 남세균을 소화하지 않고 몸 안에 살려 두었습니다. 조류와 육상 식물이 이 공생에서 갈라져 나옵니다','plastid');}}}
 if(p.euk&&p.multi>0.42){{const m=toReal(GI.repro,g[GI.repro])&p.rm|p.rs;g[GI.repro]=(m&63?m:m|p.rb)/255;if((p.wP>0.5||V.motility<(V.habitat>HIN?0.2:0.1))&&g[GI.neural]>0.05)g[GI.neural]*=1-0.1*Math.min(1,MT);if(p.wP<0.5&&V.habitat>HIN)g[GI.motility]=V.motility<0.2?Math.min(g[GI.motility],0.19):Math.max(g[GI.motility],0.2);}/* 쓰지 않는 유전자는 돌연변이로 망가져 사라집니다. 뭍에서 세포벽을 두르고 균사로 자라는 균류가 동물로, 걷는 동물이 균류로 바뀐 일은 없습니다 */
  const sg=p.sigma*Math.sqrt(MT);g[GI.size]=clamp(g[GI.size]+gauss(r)*sg*3,0,1);g[GI.multicell]=clamp(g[GI.multicell]+gauss(r)*sg*2,0,1);
  if(p.wP<0.5&&V.motility>0.2){const top=Math.min(p.multi,clamp(0.25+0.235*(p.ls+3),0,1)),n0=Math.min(a.g[GI.neural],top),se=a.sel>=0?s.sel[a.sel]:null,k=Math.min(1,MT);
   g[GI.neural]=clamp(n0+0.5*k*((se&&se.on&&se.gi===GI.neural?se.dir>0?top:0/* 사람이 골라 기르면 에너지의 한계를 넘어서도 커집니다 */:Math.min(top,brainStar(p)))-n0)+gauss(r)*0.07*Math.sqrt(k)/* 같은 몸무게에서도 뇌의 크기는 종마다 조금씩 다릅니다 */,0,Math.min(1,top+0.05));
   for(const i of [GI.social,GI.parental])g[i]=clamp(g[i]+gauss(r)*sg*3,0,1);} // 무리 짓기와 새끼 돌보기 같은 행동은 몸의 생김새보다 빨리 변합니다(Blomberg 외 2003)
  /* 정화 선택: 점 하나는 수많은 개체의 집단이라, 몸을 떠받치는 조직을 잃는 해로운 돌연변이는 집단에 퍼지기 전에 사라집니다(Kimura 1962). 그래서 새끼 집단이 부모보다 덜 갖춰지면 부모의 값을 지킵니다 */
  {const df=()=>needMul(toLs(g))-g[GI.multicell],d0=Math.max(0,p.mDef)+0.01;if(df()>d0){g[GI.multicell]=Math.max(g[GI.multicell],a.g[GI.multicell]);if(df()>d0)g[GI.size]=Math.min(g[GI.size],a.g[GI.size]);}}} // 몸 크기와 조직의 수는 조절 유전자 수백 개가 조금씩 바꾸는 형질이라, 몸의 설계도가 갖춰진 뒤에는 빨리 변합니다. 육상 식물은 4500만 년 만에 몇 cm에서 8 m로 자랐고(Stein 외 2007), 포유류는 2500만 년 만에 몸무게가 천 배로 늘었습니다(Smith 외 2010; Evans 외 2012)
 /* 캄브리아 폭발: 동물의 설계도가 갖춰지고 얼마 안 되는 사이에 뼈·껍데기·물주머니 같은 골격과 순환계의 거의 모든 형태가 나왔고(Thomas 외 2000), 그 뒤로는 발생 과정이 굳어 드물게만 바뀌었습니다 */
 if(p.euk&&p.multi>0.42&&p.wP<0.5&&r()<(0.02+0.3*(s.cxT&&s.cxT[0]!=null?Math.exp(-(s.years/1e6-s.cxT[0])/50):0))*MT*s.cfg.evo){const k=r()<0.5?GI.skeleton:GI.vasc,n=GNO[k];g[k]=Math.floor(r()*n)/(n-1);}
 const off=mv?a.B:a.B*p.offFrac;a.B-=off;
 let inf=p.infant*(p.spore&&!s.cell.ocean[a.c]?0.7:1);
 if(p.multi>0.42&&!s.cell.ocean[a.c]){const C=s.cell,q=a.c;inf=1-(1-inf)*(1-0.3*(s.evap?1:C.arid[q]*(1-0.35*C.hum[q]))*(C.coast[q]?0.5:1)*(p.int?0.15:1)*(p.spore?0.75:1))*(p.wP>0.5&&!p.int?1-0.35:1);} // 알과 어린싹은 어른보다 쉽게 마릅니다. 양막에 싸인 알과 씨앗은 배아를 물속처럼 감싸, 동식물이 물가를 떠나 메마른 내륙까지 퍼지게 했습니다
 if(mv||r()>inf){
  let c=pc>=0?pc:a.c;const dist=mv||pc>=0?0:Math.round(p.disp*3*r()+(r()<0.5?1:0));
  if(dist>0){let x=c%W,y=Math.floor(c/W);x=(x+Math.round((r()*2-1)*dist*xScale(H)[y])+W)%W;y=clamp(y+Math.round((r()*2-1)*dist),0,H-1);c=y*W+x;}
  /* 새 서식지에 닿은 집단: 한 단계는 수백만 세대라, 살아남은 무리 안에서도 선택이 일어납니다. 강어귀와 민물에 적응하는 일은 여러 계통에서 거듭 일어났습니다(Jamy 외 2022) */
  if(wet&&!s.cell.ocean[c])g[GI.multicell]=Math.min(g[GI.multicell],0.4);
  if(s.cell.coast[c]&&!s.cell.ocean[c]&&!s.evap&&!wet&&g[GI.habitat]<s.coastThr&&r()<(mobA(p,V)&&!noL||plR(s,p)?0.4:0.08)*MT/CN)g[GI.habitat]=s.coastThr+0.04*r();
  else if(!s.cell.coast[c]&&!s.cell.ocean[c]&&!s.evap&&!wet&&!(noL&&V.motility>0.2)&&p.V.habitat>=0.2&&g[GI.habitat]<HIN&&r()<(mobA(p,V)||plR(s,p)?0.6:0.02)*MT/CN)g[GI.habitat]=HIN+0.04*r(); // 준비를 마친 동물은 여러 갈래가 따로 뭍에 올랐습니다. 지네, 거미, 곤충, 척추동물, 지렁이의 조상이 저마다 오르고, 달팽이는 열 번 넘게 올랐습니다
  if(p.multi>0.42&&!p.int&&!s.cell.ocean[c]&&!s.cell.coast[c]&&!s.evap&&r()<(p.wP>0.5?s.cx[1]>=NSD?0.01:0:V.motility>0.2?0.1:0)*MT/CN)g[GI.repro]=(toReal(GI.repro,g[GI.repro])|32)/255; // 물속을 헤엄치는 정자는 메마른 땅에서 쓸모가 없습니다. 거미, 곤충, 달팽이, 양막류는 저마다 따로 몸 안 수정을 갖추었고, 식물은 뭍에 오른 지 약 1억 년 뒤에 꽃가루와 씨앗을 갖추었습니다
  if(p.wP>0.5&&p.euk&&g[GI.habitat]>HIN&&!(p.int&&V.habitat>HIN&&p.multi>0.42)&&!(s.cx&&s.cx[1]>=NSD)){const m=toReal(GI.repro,g[GI.repro]);if(m&32)g[GI.repro]=((m&~32)||20)/255;} // 씨앗이 나오기 전의 뭍식물은 홀씨와 헤엄치는 정자로만 번식합니다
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
/* QK: 이번 단계의 삶을 겪는 집단의 비율. MT: 이번에 낳는 집단에게 흐른 시간(백만 년). 변이의 분산과 드문 돌연변이의 확률은 이 시간에 비례합니다(중립 진화: Lande 1976). 그래서 한 단계가 10년인 문명 시대에는 진화가 거의 멈춥니다 */
let QK=1,MT=1,b0=null,occC=null,noEuk=true,noOxy=false;
/* 미생물의 자리바꿈: 점 하나는 셀 수 없이 많은 세포와 수많은 계통이 섞인 군집입니다. 물이 갑자기 데워지거나 식으면 그때까지 드물던, 새 온도에 맞는 계통이 몇 년에서 몇백 년 안에 다수가 됩니다
 (‘모든 것은 어디에나 있고, 환경이 고른다’: Baas Becking 1934. 극지방의 찬 바닥에도 뜨거운 물을 좋아하는 세균의 홀씨가 해마다 1 m²에 1억 개씩 쌓입니다: Hubert 외 2009). 그래서 단세포 생물의 최적 온도는 한 단계에 진핵생물 8°C, 세균 15°C까지 둘레의 온도를 따라갑니다.
 효소와 막이 견디지 못하는 온도(진핵생물 60°C, 광합성 73°C, 생명 전체 122°C)는 넘지 못합니다 */
function nicheT(s,a,Q){const C=s.cell,c=a.c,oc=C.ocean[c]===1;if(oc&&C.chem[c]>0.3&&Q[1]>0.4)return;const T=oc?Math.max(271.3+s.dF,lerp(C.T[c],C.Tdeep[c],Q[1])):C.T[c],hi=Q[7]>=0.42?318:Q[6]===1?326:Q[29]>0.5?338:385,g=clamp(T,262,hi)-Q[2];if(Math.abs(g)<0.6*Q[3])return;const m=Q[7]>=0.42?s.dt/1e6:Q[6]===1?8:15;/* 여러 세포로 된 몸은 한 세대가 길어 백만 년에 1 °C 안팎까지만 따라갑니다(Quintero & Wiens 2013) */a.g[GI.topt]=toNorm(GI.topt,toReal(GI.topt,a.g[GI.topt])+clamp(g,-m,m));a.ph=pheno(a.g,s,a.ph);a.via=stressAt(a.ph,s,c,null);}
/* 뭍의 피난처. 눈덩이 행성의 땅은 어디나 영하 수십 도이지만, 화산 곁의 땅은 땅속 열로 녹아 있습니다. 남극의 이끼와 톡토기는 빙하기마다 그런 곳에서 살아남았습니다(Fraser 외 2014). 눈덩이가 녹은 뒤의 찜통더위에서는 약 3 km 높은 산이 20°C쯤 시원합니다.
 칸 하나가 수백 km라 이런 곳은 지도에 보이지 않으므로, 몸이 작은 뭍의 동식물이 여덟 무리 이하로 줄면 추위와 가뭄의 부담을 빼고 살아남을 확률을 셉니다. 큰 동물과 나무가 살기에는 너무 좁은 곳입니다 */
const RFN=8;function refuge(s,a,p){if(s.evap||!(s.live.volc>0.05))return 0;const P={},T=s.cell.T[a.c],d=T-20-p.q[2];if(T>p.q[2]&&(T-20>318||d>1.5*p.q[3]))return 0;const v=stressAt(p,s,a.c,P);return Math.min(1,v*Math.exp(((P.temp||0)+(P.dry||0))*p.q[28]));}
/* 재앙 뒤의 회복. 동물과 식물은 백만 년이면 수십만 세대를 낳으므로, 살아남은 무리는 빈 땅과 바다를 수백 년~수만 년이면 다시 채웁니다. 그래서 바다 동물, 뭍동물, 뭍 식물의 수가 재앙 전까지 그 행성이 먹여 살리던 수(kb: 약 2천만 년의 기억)보다 적으면, 먹이가 남는 무리는 빈자리로 바로 퍼집니다. 먹이가 모자라거나 살기 나쁜 곳에서는 퍼지지 못합니다.
 빈자리가 다시 차는 데는 이만큼 빨라도, 저마다 다른 종으로 갈라져 예전의 다양함을 되찾는 데는 수백만~천만 년이 걸립니다(Chen & Benton 2012) */
const VK=[-1,-1,2,-1,-1,-1,0,1,0,1,0,1],DP=[0,0,0,0],kC=[0,0,0,0],vgOf=(k,Q)=>k===2?(Q[7]>0.42?2:-1):k>5?(Q[58]>0.2?VK[k]:3):-1;/* 되찾을 무리 넷: 움직이는 바다 동물, 뭍동물, 뭍 식물, 붙박이(해면과 균류). 붙박이와 움직이는 동물은 먹고사는 법이 달라 서로의 빈자리를 채우지 못합니다. 페름기 말 대멸종 뒤 바다 동물의 속 가운데 붙박이의 몫은 58%에서 38%로 오히려 줄었습니다(Bambach 외 2002) */
function vacancy(s,A,n,tk){const K=s.kb||(s.kb=[0,0,0,0]);kC[0]=kC[1]=kC[2]=kC[3]=0;for(let i=0;i<n;i++){const g=vgOf(hK[i],A[i].ph.q);if(g>=0)kC[g]++;}
 const Z=s.kv||(s.kv=new Array(12).fill(0));/* 지난 단계의 수, 되찾을 수, 재앙이 온 때를 네 칸씩 */
 for(let g=0;g<4;g++){const x=kC[g];if(K[g]>12*CN&&x<0.7*K[g]&&x<0.75*Z[g]){Z[4+g]=Math.max(Z[4+g],K[g]);Z[8+g]=s.years;}if(x>=Z[4+g]||s.years-Z[8+g]>3e7)Z[4+g]=0;Z[g]=x;
  DP[g]=Z[4+g]>0&&s.cfg.tick>=1e5?clamp(0.2+(Z[4+g]-x)/(0.15*Z[4+g]),0,1):0;if(!Z[4+g])K[g]+=(x-K[g])*(1-Math.exp(-tk/20));}}
function passLife(s,A,n,tk,pulse,out,born,dead){const r=s.rng,D=s.cell.D,Sp=s.species,cap=s.cfg.cap;
 const capF=n>cap*0.8?Math.max(0.45,Math.pow(Math.max(0,(cap-n)/(cap*0.2)),2)):1;
 noEuk=true;for(let i=0;i<n&&noEuk;i++)if(A[i].ph.q[6]===1)noEuk=false;noOxy=!!s.ms.oxy;for(let i=0;i<n&&noOxy;i++)if(A[i].ph.V.oxygenic_i)noOxy=false;/* 진핵생물이나 산소 광합성 세균이 하나도 없는가. 점 하나가 넓은 지역의 집단이라 온천이나 얼음 틈에 숨은 적은 무리는 점으로 보이지 않습니다. 점이 우연히 모두 사라졌다면, 준비를 마친 세균에서 다시 나올 수 있습니다 */
 const oW=oxW(s),pEuk=Math.min(1,EUK*Math.max(1,tk)*(0.03+oW/(oW+0.0015)));
 kL.fill(0);for(let i=0;i<n;i++)kL[hK[i]=kind(A[i].ph.q,s.cell.ocean[hC[i]]===1)]++;const jcK=0.04*Math.min(1,(s.alive.length-1)/4); // 균형 ② 흔한 종일수록 전용 병원체·천적이 따라붙습니다(얀젠–코넬 효과)
 vacancy(s,A,n,tk);let jcD=0,enH=0,enP=0,rfP=0,rfA=0;const small=(i,Q)=>hK[i]===7||hK[i]===2&&Q[7]>0.42&&Q[20]<=0;for(let i=0;i<n;i++){const Q=A[i].ph.q;if(small(i,Q))hK[i]===2?rfP++:rfA++;}
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,Q=p.q;
  const vg=vgOf(hK[i],Q),dp=vg>=0&&!a.civ?DP[vg]:0;
  if(QK<1){const now=a.civ||a.via<0.25||dp>0.2||s.zm&&a.B<0.3||occC&&occC[a.c];if(!now&&r()>=QK){a.B=b0[i];out.push(a);continue;}MT=now?tk:Math.min(1,tk/QK);}else MT=tk;
  /* 재앙 뒤 몇 년에서 수천 년 사이에 빈자리를 채운 집단은 부모를 거의 그대로 닮았습니다. 새 땅에 자리 잡은 집단은 그 뒤 백만 년이 흐르는 동안 저마다 달라지므로, 간격이 다시 길어지면 그 몫의 변화를 한 번에 겪게 합니다. 재앙 뒤에 종이 빠르게 갈라지는 적응 방산이 여기서 나옵니다 */
  if(a.y&&MT>=0.3){a.y=0;if(!a.civ&&a.via>0.25&&birth(s,A,a,p,r,tk,pEuk,born,1)){gone.push(a);continue;}}
  if(a.via<0.6&&!a.civ&&a.via>0)nicheT(s,a,Q);
  let rf=false;if(a.via<0.3&&!a.civ&&small(i,Q)&&(hK[i]===2?rfP:rfA)<=RFN*CN){const w=refuge(s,a,p);if(w>0.15){rf=true;a.via=Math.max(a.via,Math.min(0.5,w));if(a.B<0.3)a.B=0.3;}}
  const ref=rf?0.1:a.via>0.15&&kL[hK[i]]<=8*CN?Q[7]<0.42?0.01/* 단세포 생물은 홀씨와 낭포로 버티고, 지하수와 온천, 얼음 속 소금물에서도 삽니다. 바다가 모두 끓지 않는 한 미생물까지 없애기는 거의 불가능합니다(Sloan 외 2017) */:0.1:1/* 피난처: 온천, 얼음 틈, 얼음 위에 녹은 물웅덩이 같은 좁은 곳에서는 몇 안 남은 무리가 오래 버팁니다. 진핵생물은 두 번의 눈덩이 지구를 그렇게 견뎠습니다(Hoffman 외 2017). 점 하나가 넓은 지역의 집단이라 그런 좁은 곳이 따로 보이지 않으므로, 마지막 남은 무리는 굶어 죽을 확률을 10분의 1로 봅니다 */,rT=ref<1||dp>0.2&&a.via>0.5?Math.min(1,tk):1;/* 이 확률은 백만 년에 대한 값이라, 한 단계가 짧으면 흐른 시간만큼 줄입니다 */if(Q[6]===1)Q[29]>0.5?enP+=itk[i]:enH+=itk[i];let die=a.B<0.08&&(ref===1||r()<ref*rT);
  if(!die&&r()<(1-a.via)*(0.22*rT+pulse)*(1-0.6*Q[42])*(rf||ref<0.05?ref:1))die=true;
  if(!die&&a.B<1){const d=1-itk[i]/(Q[41]+0.02);if(d>0&&r()<0.2*Math.min(1,d)*(1-0.6*Q[42])*ref*rT)die=true;} // 굶주림: 먹이가 끊긴 집단은 몇 주에서 몇 년이면 무너집니다. 백만 년짜리 한 단계에서는 집단의 수가 먹이의 양을 거의 바로 따라갑니다
  if(!die&&r()<0.002*(ref<0.05?ref:1)*rT)die=true;
  if(!die&&jcK>0){const sh=Sp[a.sp].n/n;if(sh>0.15&&r()<jcK*(sh-0.15)*(a.civ?0.3:1)){D[a.c]+=Math.max(0,a.B)*0.6;jcD++;gone.push(a);continue;}}
  if(die){D[a.c]+=Math.max(0,a.B)*0.6;deathCause(s,a,p,dead);gone.push(a);continue;}
  let same=0;{let j=head[a.c],k=0;const sp=a.sp;while(j>=0&&k<8*CN){if(hS[j]===sp)same++;j=nxt[j];k++;}}
  if(same>1&&r()<0.012*(same-1)/CN*Q[49])a.B*=0.5;
  if(dp>0&&a.via>0.5&&itk[i]>1.1*Q[41]&&r()<dp){const B0=a.B,k=born.length;if(birth(s,A,a,p,r,tk,pEuk,born)&&born.length>k){a.B=B0;const z=born[born.length-1];z.B=Math.max(z.B,Math.min(1,B0));}} // 빈자리로 퍼진 집단은 남는 먹이로 백만 년보다 훨씬 빨리 원래 크기가 됩니다
  else if(a.B>1.3&&r()<Q[55]*capF*Math.min(3,(a.B-0.7)/1.2)/* 새끼의 수는 남는 에너지가 정합니다 */*(a.civ&&s.civM[a.civ]?1+(s.civFull?0.1:0.35)*s.civM[a.civ].stage:1))birth(s,A,a,p,r,tk,pEuk,born);
  if(r()<Q[54])wander(s,a,p,r);
  out.push(a);}
 AC[10]=jcD;if(QK>=1){const e=s.en||(s.en=[enH,enP]),w=1-Math.exp(-tk/20);e[0]+=(enH-e[0])*w;e[1]+=(enP-e[1])*w;}/* 진핵 소비자(0)와 진핵 광합성 생물(1)이 쓰는 에너지 */}
/* ⑤ 점의 수가 상한을 넘으면 약한 집단부터 밀려납니다(출생을 막지 않아 자연선택이 계속됩니다).
 자리 다툼은 같은 자원을 쓰는 이웃끼리만 일어나므로, 생산자, 분해자, 단세포 포식자, 동물을 바다와 뭍에서 따로 셉니다. 밀려나는 수는 새로 태어난 수에 비례하되, 배고픈 무리일수록 많이 줄입니다. 그러면 먹이가 남는 무리는 늘고 모자란 무리는 줄어, 어느 무리나 비슷하게 배부른 쪽으로 맞춰집니다(이상 자유 분포: Fretwell & Lucas 1970). 한 무리 안에서는 하나가 평생 몇을 남기는지(순증식률 R₀)가 승부를 가릅니다 */
let scA=null,gdA=null,kdA=null,scI=null,scS=null;const gS=new Int32Array(9),gW=new Int32Array(9);const kL=new Int32Array(12),kN=new Int32Array(12),kind=(Q,o)=>Q[29]>0.5?(Q[6]!==1?0:o?1:2):Q[30]>0.5?3:Q[6]!==1?4:Q[7]<0.42?5:(o?6:7)+(Q[58]>0.2?Q[20]>0?4:Q[20]>-1?2:0:0);/* 세균 광합성·바다 조류·뭍 식물·화학합성·분해 세균·원생생물·바다 동물·뭍 동물·10 cm 넘는 바다 동물과 뭍 동물·1 m 넘는 바다 동물과 뭍 동물 *//* gE: 무리가 이번 단계에 번 에너지 */const NGD=8,gN=new Int32Array(NGD),gK=new Int32Array(NGD),gB=new Float64Array(NGD),gE=new Float64Array(NGD),gM=new Float64Array(NGD),guild=(Q,o)=>(Q[29]+Q[30]>0.5?0:!o&&Q[7]>0.42&&Q[58]>0.2?3:Q[63]>0.4?2:1)+(o?0:4);
function cull(s,out,cap,nb){const m=out.length,k=m-cap,r=s.rng,D=s.cell.D,oc=s.cell.ocean;cntC.fill(0);gN.fill(0);gB.fill(0);kN.fill(0);let pk=0;
 if(!scA||scA.length<m){scA=new Float64Array(m*2);gdA=new Uint8Array(m*2);kdA=new Uint8Array(m*2);scI=new Int32Array(m*2);scS=new Float64Array(m*2);}
 for(let i=0;i<m;i++){const a=out[i],q=a.ph.q,g=guild(q,oc[a.c]===1);gdA[i]=g;gN[g]++;if(i>=m-nb)gB[g]++;cntC[a.c*4+g%4]++;if(q[6]!==1)pk++;kN[kdA[i]=kind(q,oc[a.c]===1)]++;}
 const prot=pk<m*0.12?1:0;/* 미생물은 어디에나 있습니다: 점 하나가 개체군이라 수를 못 나타내므로 최소 몫을 보호 */
 for(let i=0;i<m;i++){const a=out[i],q=a.ph.q;scA[i]=-cntC[a.c*4+gdA[i]%4]*0.15/CN+a.via*a.B/Math.sqrt(q[43])+(prot&&q[6]!==1?1:0)+(q[29]>0.5&&oc[a.c]===1?(q[68]?(s.cell.elev[a.c]>SHELF?0.3:-1):0.5*Math.log(sizW(lqA[a.c],q[20]))):0)/* 떠다니는 조류는 며칠마다 갈라지므로, 그 물의 영양분 농도에서 더 잘 빨아들이는 크기가 백만 년 동안 자리를 차지합니다(R* 규칙: Tilman 1982) */+Math.max(vgOf(kdA[i],q)>=0?DP[vgOf(kdA[i],q)]:0,clamp(2-kN[kdA[i]]/22,0,1))/* 점 하나가 수많은 개체를 대신하므로, 몇 점 남지 않은 무리가 우연히 사라지는 일은 실제보다 잦습니다. 드문 무리는 자리 다툼에서 봐줍니다 */+(a.civ?!s.civFull||s.civM[a.civ]&&s.civM[a.civ].pop<cap*0.04?2:QK<1?-2:0:0)/* 문명은 다른 생물에게 밀려나지 않습니다. 먹여 살릴 수 있는 인구가 다 차면 늘어난 몫은 스스로 줄어듭니다 */+(gdA[i]===7?0.6*clamp(-1-q[20],0,1.5)*s.cell.hum[a.c]:0)/* 풀숲과 흙은 프랙털처럼 잘게 나뉘어 있어, 몸이 작은 동물일수록 깃들 틈이 많습니다. 식물 위에서 재 보면 작은 동물의 수는 몸무게와 대사만으로 셈한 것보다 더 많습니다(Morse 외 1985). 뭍동물의 대부분이 곤충인 까닭입니다 */+r()*1.2;/* 누가 살아남을지는 절반쯤 우연이 정합니다. 그래야 갓 태어난 작은 무리도 자리 잡을 기회가 있습니다 */}
 {let S0=0,M0=0;gE.fill(0);gM.fill(0);for(let i=0;i<m-nb;i++){const a=out[i],g=gdA[i],v=a.via*Math.max(0,a.B),b=a.ph.q[43];gE[g]+=v;gM[g]+=b;S0+=v;M0+=b;}
  const f0=S0/Math.max(1e-9,M0);let t=0;for(let g=0;g<NGD;g++){const rg=gN[g]<66||g===7&&DP[1]>0.2||g===4&&DP[2]>0.2?0.2/* 뭍과 바다의 생물은 서로 자리를 다투지 않으므로, 아직 작은 무리에게는 최소한의 자리를 남겨 둡니다 */:gM[g]>0&&f0>0?clamp(Math.pow(f0*(g%4===2?0.7:g%4===3?0.85:1)*gM[g]/Math.max(1e-9,gE[g]),2),0.2,4):1;gB[g]=(nb>0?gB[g]:gN[g])*rg;t+=gB[g];}if(t<=0){t=0;for(let g=0;g<NGD;g++)t+=gB[g]=gN[g];}for(let g=0;g<NGD;g++)gB[g]/=t;}
 /* 바다와 뭍의 생물은 서로 자리를 다투지 않습니다. 그래서 상한을 넓이와 생산력에 따라 둘로 나눕니다. 지금 지구에서 바다와 뭍이 한 해에 만드는 유기물은 485억 톤과 564억 톤으로 비슷합니다(Field 외 1998). 한쪽이 비어 있으면 다른 쪽이 그 자리를 씁니다 */
 const nO=gN[0]+gN[1]+gN[2]+gN[3],nL=m-nO,of=s.oceanFrac,tO=Math.round(cap*of/(of+2.5*(1-of))),kO=nO<=tO?0:nL<=cap-tO?k:nO-tO;
 for(let R=0;R<NGD;R+=4){const kR=R?k-kO:kO;gK[R]=gK[R+1]=gK[R+2]=gK[R+3]=0;if(!(kR>0))continue;let S=0,left=kR;for(let g=R;g<R+4;g++)S+=gB[g];
  for(let g=R;g<R+4;g++){const x=S>0?kR*gB[g]/S:kR*gN[g]/(R?nL:nO);gK[g]=Math.min(gN[g],Math.floor(x)+(r()<x-Math.floor(x)?1:0));left-=gK[g];}
  for(let g=R,i=0;left>0;g=R+(g-R+1)%4,i++)if(gK[g]<gN[g]&&(gN[g]>m*0.03||i>2*m)){gK[g]++;left--;}
  for(let g=R,i=0;left<0;g=R+(g-R+1)%4,i++)if(gK[g]>0&&(gN[g]>m*0.03||i>2*m)){gK[g]--;left++;}}
 const drop=new Uint8Array(m);
 gS[0]=0;for(let g=0;g<NGD;g++)gS[g+1]=gS[g]+gN[g];gW.set(gS);for(let i=0;i<m;i++){const k=gW[gdA[i]]++;scI[k]=i;scS[k]=scA[i];} // 무리마다 나눠 담습니다
 for(let g=0;g<NGD;g++){const kk=gK[g],p0=gS[g],p1=gS[g+1];if(kk<=0)continue;const v=scS.subarray(p0,p1).sort(),th=v[kk-1],ix=[];for(let p=p0;p<p1;p++)if(scA[scI[p]]<=th)ix.push(scI[p]);
  if(ix.length>kk)ix.sort((x,y)=>scA[x]-scA[y]||x-y);for(let i=0;i<kk;i++){const a=out[ix[i]];drop[ix[i]]=1;D[a.c]+=Math.max(0,a.B)*0.6;}}
 let w=0;for(let i=0;i<m;i++)if(drop[i])gone.push(out[i]);else out[w++]=out[i];out.length=w;}
/* 큰 사건을 촘촘히 보기. 보통은 한 단계가 백만 년이지만, 대멸종·눈덩이 행성·바다의 산소 고갈처럼 훨씬 빨리 벌어지는 일이 생기면 한 단계를 100년이나 1천 년으로 줄였다가 두 배씩 늘려 원래 간격으로 돌아갑니다. 기온이나 얼음이 다시 빨리 변하면 간격도 다시 줄입니다.
 s.zm: 다음 단계의 길이(년, 0이면 평소대로), s.dt: 이번 단계의 길이. 그동안 단계 번호 s.t는 소수로 늘어나고, 줄인 단계를 다 합하면 정확히 한 단계가 됩니다 */
const zoom=(s,y)=>{if(s.cfg.tick>=1e5&&y<s.cfg.tick/3){s.zm=s.zm?Math.min(s.zm,y):y;s.zn=0;s.zf=1;}};E.zoom=zoom;
function stepLen(s){const B=s.cfg.tick;if(!s.zm)return s.dt=B;const left=(Math.floor(s.t+1e-9)+1-s.t)*B;return s.dt=s.zm>0.6*left?left:s.zm;}
function stepEnd(s){const B=s.cfg.tick;if(s.dt>=B){s.t++;return;}const q=s.t+s.dt/B;s.t=Math.abs(q-Math.round(q))<1e-7?Math.round(q):q;s.zn=(s.zn||0)+1;}
/* 간격 고르기: 기온이 한 단계에 2°C, 얼음이 넓이의 10%보다 많이 바뀌면 간격을 반으로 줄이고, 아니면 두 배로 늘립니다 */
function zoomNext(s){const T=s.clim.TsBase,I=s.clim.ice,z=s.zc;s.zc=[T,I];if(!s.zm)return;if(s.zf){s.zf=0;return;}const fast=z&&(Math.abs(T-z[0])>2||Math.abs(I-z[1])>0.1);s.zm=fast&&s.zn<60?Math.max(100,s.dt*0.5):s.dt*2;if(s.zm>s.cfg.tick/3&&Number.isInteger(s.t))s.zm=0;}
E.step=function(s){
 if(s.over||s.pending)return;
 const C=s.cell,W=s.W,H=s.H,N=W*H,A=s.agents,n=A.length,r=s.rng,tk=stepLen(s)/1e6;
 stepBuf(N,n);CN=Math.max(0.2,s.cfg.cap/2200);
 // 균형 ③ 영양분 재순환: 분해자가 죽은 유기물을 되돌릴수록 생산자가 쓸 영양분이 늘어납니다. 붕괴 상태에선 순환이 끊깁니다
 const nu=s.reg.nut*(s.tip.col.on?0.8:1);
 for(let c=0;c<N;c++){cpE[c]=C.capP[c]*CN*nu*(C.ocean[c]?1:0.45+0.75*C.hum[c]);ccE[c]=C.capC[c]*CN*nu;}
 cpP.fill(0);lfP.fill(0);for(let y=0,c=0;y<H;y++)for(let x=0,co=Math.cos(((y|1)/H-0.5)*Math.PI),z=(co<0.3?3:co<0.6?2:1)/* 극지방으로 갈수록 한 칸이 좁아집니다. 그만큼 더 많은 칸을 묶습니다 */+(CN<0.7?1:0),v=CN<0.35?2:CN<1.4?1:0/* 점을 적게 쓰면 점 하나가 더 넓은 땅의 집단이므로 더 넓게 묶고, 많이 쓰면 좁게 묶습니다 */;x<W;x++,c++){const k=(C.ocean[c]?0:N)+(y>>v)*W+(x>>z);pl[c]=k;cpP[k]+=cpE[c];if(!C.ocean[c]&&C.open)ogP[k]+=cpE[c]*C.open[c];if(C.ocean[c]&&C.elev[c]>SHELF)cpS[k]+=cpE[c];}
 /* 한 단계 동안 되풀이해 읽는 숫자는 붙여 둡니다. hC: 칸, hS: 종, hK: 무리, hF·hB·hX: 사냥에 쓰는 값 */
 for(let i=0;i<n;i++){const a=A[i],c=a.c;hC[i]=c;hS[i]=a.sp;nxt[i]=head[c];head[c]=i;}
 const fz=k=>s.fx[k]*(s.zm?1-Math.exp(-s.dt/E.FXTAU[k]):1),pulse=0.25*Math.min(1,s.fx.dust+s.fx.uv+fz('anox')+0.5*fz('acid')+0.5*fz('heat')); // 한 단계보다 짧은 재난은 그 단계에 충격으로 죽습니다. 촘촘히 나눠 볼 때에는 그 충격도 나눠, 다 합하면 한 번과 같게 합니다
 const o2a=s.rad.o2a,nN2=s.atm.N2/(s.atm.N2+0.05);
 // 인공 선택: 계통 평균
 const selM={};if(s.sel.length){for(const se of s.sel){se._s=0;se._n=0;}for(const a of A)if(a.sel>=0){const se=s.sel[a.sel];if(se&&se.on){se._s+=a.g[se.gi];se._n++;}}for(const se of s.sel)if(se._n){se.mean=se._s/se._n;selM[se.id]=se;}}
 /* 에너지 흐름 기록(화면용, 진화에는 영향 없음): 영양 단계마다 이번 단계에 새로 얻은 에너지. 1=광합성·화학합성, 2=죽은 유기물과 생산자를 먹은 몫, 3 이상=포식 */
 const fwM=s.eco?s.eco.sp:{};
 /* 한 단계가 백만 년보다 짧을 때: 집단이 태어나고 스러지는 속도는 흐른 시간에 비례해야 합니다. 그래서 그 비율(QK)만큼의 집단만 이번 단계의 삶을 겪고 나머지는 그대로 둡니다.
  문명의 구성원, 문명이 차지한 땅의 생물, 갑자기 살 수 없게 된 곳의 생물, 먼지 겨울 같은 재난은 몇 년이면 결과가 나타나므로 늦추지 않습니다 */
 QK=tk<1&&s.fx.dust+s.fx.uv<=0.05?Math.max(0.005,tk,s.zm?Math.min(1,4*(1-n/s.cfg.cap)):0)/* 재앙 뒤 빈자리가 많으면 살아남은 무리가 몇 년에서 수백 년이면 채웁니다. 자리가 차 있으면 태어나고 스러지는 일은 흐른 시간만큼만 일어납니다 */:1;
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
  // 해류·강·바람이 유기물을 이웃 칸으로 나릅니다(바다와 뭍은 따로)
  for(let y=0,c=0;y<H;y++)for(let x=0;x<W;x++,c++){const o=oc[c],l=y*W+(x?x-1:W-1),e=y*W+(x<W-1?x+1:0),u=y?c-W:c,d=y<H-1?c+W:c,v=D[c];q[c]=v+0.15*((oc[l]===o?D[l]-v:0)+(oc[e]===o?D[e]-v:0)+(oc[u]===o?D[u]-v:0)+(oc[d]===o?D[d]-v:0));}
  D.set(q);}
 {const R0=s.reg,rec=gDet/(gDet+lost+1e-9);R0.rec+=(rec-R0.rec)*0.3;R0.nut=0.8+0.4*R0.rec;R0.refuge+=((refN?refS/refN:0)-R0.refuge)*0.3;R0.jc+=(jcD/Math.max(1,n)-R0.jc)*0.3;R0.bw=1+1.5*s.humMean;}
 for(let c=0;c<N;c++){const k=pl[c];lfill[c]=cpP[k]>0?lfP[k]/cpP[k]:0;}
 tipTick(s,lfill,tk);
 {const F=s.flw||(s.flw={lv:Array.from(fw).slice(0,6),det:fwD});if(F.f1L==null){F.f1L=AC[16];F.hbL=AC[17];F.hbO=AC[11]-AC[17];}for(let i=1;i<6;i++)F.lv[i]+=(fw[i]-F.lv[i])*0.1;F.det+=(fwD-F.det)*0.1;F.f1L+=(AC[16]-F.f1L)*0.1;F.hbL+=(AC[17]-F.hbL)*0.1;F.hbO+=(AC[11]-AC[17]-F.hbO)*0.1;} // f1L: 뭍의 생산, hbL·hbO: 뭍과 바다에서 뜯어 먹힌 생산자
 s.lastDead=dead;
 countSpecies(s);if(s.t%25===0)relabel(s);massCheck(s);
 // 대기 화학
 const at=s.atm,volc=s.live.volc,hr=PH.heat(s.starAge),G=E.GN;
 /* 산소 수지(bar/백만 년). 산소는 유기물과 황철석이 썩거나 녹슬지 않고 묻힌 만큼만 남습니다. 쓰는 쪽은 화산·열수의 환원 기체와, 땅에 드러난 옛 유기물·황철석의 산화(√O₂에 비례)입니다.
  바다의 몫은 인·질소·황·철과 깊이별 산소를 함께 푸는 PH.SEA(phys.js)가 정합니다. 숫자는 모두 지금 지구에서 잰 흐름이고, 산소의 역사에 맞춰 고르지 않았습니다 */
 const capN=CN;
 {const K=PH.SEA,q=s.sea||(s.sea=seaInit(s,at.O2>0.01)),wet=!s.evap&&s.oceanFrac>0.005,Ao=Math.max(0.05,s.oceanFrac/0.71),V=volc,H=V*Math.pow(hr,1.5),L=s.evap?0:(1-s.oceanFrac)/0.29*(s.wetL==null?1:s.wetL/0.79);
  // 산소가 있는 채로 시작하면, 그 산소를 지탱하던 광합성 생태계가 이미 있었다고 보고 약 10억 년에 걸쳐 새 생태계에 자리를 내줍니다
  const bg=s.o20>0.003?Math.exp(-s.years/1e9):0,oc=AC[12],pr=oc+0.15*AC[21]/* 물 대신 철과 수소를 쓰는 광합성은 재료가 모자라 바다의 영양분을 조금밖에 못 씁니다 */,u0=pr>0?(1-Math.exp(-2.5*pr/(capN*G.ox*(s.phF||1)*Ao)))/0.918:0,add=Math.max(0,bg-u0),ut=Math.min(1,u0+add),bw=ut>0?add/ut:0;
  const ox=pr>0?(1-bw)*oc/pr+bw:bw,fL=oc>0?(1-bw)*AC[18]/oc+bw*K.fL0:K.fL0*bw,fb=Math.max(bg,1-Math.exp(-AC[20]/(capN*NBEN))),dz=pr>0?clamp(AC[19]/(oc+AC[21])/NFIX,0.05,3)*(1-bw)+bw:bw||0.05;
  // 뭍에서 오는 인(지금 = 1): 규산염·탄산염·유기물이 많은 바위의 풍화가 나눠 냅니다(COPSE: 2/12, 5/12, 5/12). 깊은 바다에 산소가 없으면 해저 현무암도 인을 내놓습니다(Syverson 외 2021)
  const xr=weathF(s,at.CO2)/(0.07*(0.35+0.65*L)),o=oxW(s)/0.21,Lp=5*clamp(1-(at.O2/Math.max(0.05,s.P)-0.23)/0.12,0.1,1)/* 산불: 산소가 대기의 약 25%를 넘으면 젖은 식물도 타서 육지의 매장이 줄어, 산소가 끝없이 오르지 않습니다(Lenton & Watson 2000) */*Math.min(1.4,gPoxL/capN/G.oxL)/* 잘 썩지 않는 세포벽을 가진 다세포 식물이 퍼질수록 커집니다. 초기 식물만으로도 지금 수준의 산소가 가능합니다(Lenton 외 2016) */;
  const Lb=Math.max(Lp,5*bg),e={o,T:s.Tsea||288,util:ut,fL,dz,fb,h:hr*V,fe:s.feR,Pin:s.phos/2*(L*(0.17*xr+0.42*Math.sqrt(xr)+0.42*Math.min(1.3,Math.sqrt(o))*q.G)*(1+0.7*(s.fx.bloom||0))/* 산맥이 솟아 인이 많이 풀리는 때. 700만~400만 년 전 깊은 바다의 인은 약 50% 늘었습니다(Nat. Commun. 16, 2025) */+K.subP*xr*(s.seaR?s.seaR.fD:o<0.2?1:0))/Ao};
  const r0=wet?PH.seaStep(q,e,tk):null;if(r0){s.seaR=r0;s.phF=seaF(q);}
  const a={o,V,h:hr,L,Lb,ox,A:wet?Ao:0,ic:wet?clamp((s.clim.ice-0.85)/0.1,0,1):0},F=PH.seaO2(q,r0,a);if(F.hid>0)q.d=(q.d||0)+F.hid*tk;else if(q.d>0){const p=q.d*(1-Math.exp(-tk/0.3));q.d-=p;F.sink+=p/tk;}
  const Fb=K.B*F.src+(s.burG||0)/* 문명을 향한 진화(스위치)를 켰을 때 더 묻히는 몫 */,Fr=K.B*F.sink,Kw=K.B*F.w/Math.sqrt(0.21),net=Fb-Fr;let y=oxW(s);
  {const ns=Math.min(40,Math.max(1,Math.ceil(tk*2))),h=tk/ns;for(let i=0;i<ns;i++){let x=y;for(let j=0;j<6;j++){const rt=Math.sqrt(Math.max(1e-12,x)),lo=net<0?net*x/(x+2e-4):net,f=x-y-h*(lo-Kw*rt),d=1+h*(Kw*0.5/rt+(net<0?-net*2e-4/((x+2e-4)*(x+2e-4)):0));x=Math.max(1e-9,x-f/d);if(!(x>1e-9))break;}y=Math.min(x,3);}}
  if(y<=2e-9&&net<0)y=0;at.O2=s.tip.goe.done||y>E.TIP.goe?y:y*OXP;a.o=y/0.21;PH.seaRock(q,r0,a,tk);
  s.b.Fb=Fb;s.b.Fr=Fr;s.b.Fw=Kw*Math.sqrt(y);s.b.bC=K.B*(r0?K.Cm*r0.C*Ao:0)+K.B*Lb;s.b.wC=K.B*(K.wC*q.G*L*Math.sqrt(a.o)+K.met*q.G*hr*V*y/(y+2e-4));s.b.Lb=K.B*Lb;s.b.Pin=e.Pin;s.b.fL=fL;s.b.fb=fb;s.b.dz=dz;s.b.ut=ut;
  if(r0){if(s.tip.goe.done&&!s.feDone&&r0.fS<0.5){s.feDone=true;if(s.o20<0.003)logEv(s,'ms','얕은 바다에 녹아 있던 철이 모두 녹슬어 가라앉았습니다 — 햇빛이 드는 바다에서 줄무늬 철광층이 쌓이던 시대가 끝났습니다. 깊은 물에는 아직 철이 녹아 있습니다','bif');}
   if(!s.deepO&&r0.fD<0.2&&at.O2>E.TIP.goe){s.deepO=true;if(s.o20<0.003)logEv(s,'ms','깊은 바다까지 산소가 퍼졌습니다 — 바닥을 기고 파헤치는 동물이 깊은 물에서도 살 수 있게 되었습니다. 산소가 다시 줄면 되돌아갈 수 있습니다','deepo2');}else if(s.deepO&&r0.fD>0.8)s.deepO=false;}}
 if(!s.tip.goe.done&&at.O2>E.TIP.goe){s.tip.goe.done=true;s.tip.goe.y=s.years;logEv(s,'tip','티핑포인트: 대산화 사건 — 산소가 환원성 기체를 이기자 오존층이 생기고 산소가 스스로 불어나기 시작했습니다. 메탄이 사라져 행성이 식습니다(되돌릴 수 없음)','tip_goe');}
 // CH₄: 메탄 생성균의 방출과 대기 수명의 균형. 산소가 생기면 수명이 수만 년에서 약 10년으로 줄어듭니다 / 메탄은 CO₂보다 빨리 균형에 이르므로 먼저 풉니다. 순서가 바뀌면 한 단계가 길 때 기온이 위아래로 튑니다
 {const fO=x=>1/(1+Math.pow(x/1e-4,0.9)),m=(s.ch40*Math.min(1,Math.pow(hr/PH.heat(s.st.age0),1.5))/* 물과 바위가 만나 생기는 메탄은 행성 속이 식을수록 줄어듭니다 */*Math.min(1,fO(at.O2)/fO(s.o20||0))+1.2e-3*Math.min(1.5,gCan/capN/G.can)*fO(at.O2)*(0.4+0.6/(1+s.sea.s/0.02))/* 황산염이 있으면 황산염 환원균이 메탄 생성균의 먹이를 먼저 먹어 치웁니다. 바다에만 해당하고 늪과 호수의 메탄은 남습니다(Olson 외 2016) */)*Math.min(1,s.oceanFrac*3+0.1)+(s.ch4C||0)/* 문명의 논밭·가축·화석 연료 */;at.CH4+=(m-at.CH4)*(1-Math.exp(-Math.max(tk*3,Math.min(3,s.dt/(at.O2>1e-5?10:1e4)))))*Math.min(1,Math.sqrt(3/tk));}
 // CO₂: 화산 + 옛 유기물 산화 − 규산염 풍화 − 유기물 매장. 완화 시간이 한 단계보다 짧아 음적으로 풉니다
 s.bas=(s.bas||0)*Math.exp(-tk/15);s.tecW=Math.exp(tecto(s))*(1+s.bas);
 {const F=degas(s)+Math.min(s.b.wC,1.2*s.b.bC)-s.b.bC;/* 유기 탄소의 산화와 매장. 기체의 압력은 분자 수를 따르므로 산소 1 bar는 CO₂ 1 bar와 맞바뀝니다 */const c0=Math.max(1e-7,at.CO2);const cl=1.2+0.2*Math.min(10,tk);let lo=Math.log(c0)-cl,hi=Math.log(c0)+cl;
  const g=(x,T)=>{const c=Math.exp(x);return (c-c0)*carbBuf(s,Math.sqrt(c*c0))-tk*(Math.max(0.05*degas(s),F)-weathF(s,c,T));};const lo0=lo,hi0=hi;let Tw=null;
  if(g(lo)>0)hi=lo;else if(g(hi)<0)lo=hi;else for(let i=0;i<26;i++){const m=(lo+hi)/2;if(g(m)>0)hi=m;else lo=m;}
  // 수증기 되먹임이 센 뜨거운 행성은 CO₂가 조금만 변해도 기온이 크게 뜁니다. 그때는 풍화와 기후를 함께 풀어, 한 단계마다 기온이 위아래로 튀는 계산 오차를 막습니다
  if(!s.evap&&(ch4Mv(s)>0.05||Math.abs((lo+hi)/2-Math.log(Math.max(1e-7,s.climC||c0)))>0.02)){const Tc=x=>E.globalClimate(climIn(s,Math.exp(x),1)).Ts,x1=(lo+hi)/2,T1=Tc(x1);
   if(Math.abs(T1-s.clim.TsBase-LAM*(x1-Math.log(Math.max(1e-7,s.climC||c0))))>1){lo=lo0;hi=hi0;if(g(x1,T1)>0)hi=x1;else lo=x1;
    for(let i=0;i<9;i++){const m=(lo+hi)/2;if(g(m,Tc(m))>0)hi=m;else lo=m;}Tw=Tc((lo+hi)/2);}}
  at.CO2=Math.max(1e-7,Math.min(Math.exp((lo+hi)/2),s.evap?1e9:dryIce(s.ebmT)));s.b.F=Math.max(0.05*degas(s),F);s.b.W=weathF(s,at.CO2,Tw);}
 /* 문명이 내뿜은 CO₂: 공기에 남은 몫의 절반쯤은 수백 년 안에 바다에 녹고, 3분의 1은 바다 밑 석회암이 녹으며 약 7천 년에 걸쳐 사라집니다. 나머지는 규산염 풍화가 수십만 년 동안 거둡니다(Archer 외 2009; Joos 외 2013) */
 if(s.fos){const y=s.dt,f=s.fos,a=f[0]*(1-Math.exp(-y/300)),b=f[1]*(1-Math.exp(-y/7000));f[0]-=a;f[1]-=b;at.CO2=Math.max(1e-7,at.CO2-Math.min(a+b,at.CO2*0.5));if(f[0]+f[1]<1e-7)s.fos=null;}
 // 바다의 열 관성: CO₂가 갑자기 늘면 온난화의 60%쯤은 곧바로, 나머지는 깊은 바다가 데워지는 수백 년에 걸쳐 나타납니다(Geoffroy 외 2013)
 if(s.dt<2e4){const l=Math.log(at.CO2);s.lagC=s.lagC==null?l:s.lagC+(l-s.lagC)*(1-Math.exp(-s.dt/300));}else if(s.lagC!=null)s.lagC=null;
 /* 대기 유출. 별의 X선·극자외선(XUV)이 상층 대기를 데워, 행성의 탈출 속도가 정하는 문턱(우주 해안선 ∝ v⁴: Zahnle & Catling 2017)을 넘으면
  에너지 제한 유출이 켜집니다. 문턱은 원자선 냉각 계산(Nakayama 외 2022, 지구의 약 1000배까지 버팀)을 따릅니다. 자기장이 없으면 항성풍이 이온을 조금씩 쓸어 갑니다 */
 {const X=PH.xuv(s.starB.M,s.star.L,s.starAge)*(1+0.5*s.st.flare)/(s.p.a*s.p.a),v=s.pb.vesc/11.2,Xc=900*Math.pow(v,4)*(1+4*at.CO2/Math.max(1e-6,s.P)),el=0.0057*X/(v*v),hyd=el*Math.exp(-8*Math.max(0,Xc/Math.max(1e-9,X)-1)),ion=2e-6*Math.min(200,X)*(1-s.rad.mshield)/(v*v);
  const dry=s.P-at.H2O,f=Math.exp(-(hyd+ion)*tk/Math.max(1e-6,dry));s.b.esc=hyd+ion;s.b.xuv=X;
  if(at.H2O>0){at.H2O=Math.max(0,at.H2O-0.6*Math.min(el*9,3)*tk);} // 폭주 온실: 물이 쪼개져 수소가 달아납니다
  else{at.N2*=f;at.CO2=Math.max(1e-7,at.CO2*f);at.O2*=f;at.CH4*=f;}
  if(!s.evap&&s.oceanFrac>0.02){const T=Math.min(s.clim.TsBase,s.Tprev||1e9);s.Tprev=s.clim.TsBase;/* 한 단계짜리 화산 충격은 빼고 셉니다 */
   const Tm=E.boilT(0.27*Math.max(1e-4,s.P-at.H2O))-1.6;/* 수증기의 압력이 나머지 공기의 27%에 이르는 온도: 이보다 더우면 성층권이 젖습니다. 1 bar에서는 338 K이고, 물이 아닌 공기가 옅을수록 낮아집니다(Wordsworth & Pierrehumbert 2014) */
   if(T>Tm)s.moist+=tk/800*Math.min(1,(T-Tm)/14)*Math.min(3,Math.sqrt(X));
   if(T>Tm+2&&!s.leakW){s.leakW=1;logEv(s,'bad','바다가 새기 시작했습니다 — 평균 기온이 약 '+Math.round(Tm-273)+'°C를 넘어 수증기가 성층권까지 올라가고, 우주로 달아납니다. 행성을 식히지 않으면 바다가 사라집니다','leak');}else if(T<Tm-5&&s.leakW===1)s.leakW=0;
   if(s.moist>0.6&&s.leakW!==2){s.leakW=2;logEv(s,'bad','바다가 곧 사라집니다 — 우주로 달아난 물이 이미 60%를 넘었습니다','leak');}} // 촉촉한 온실: 성층권이 젖는 약 340 K부터 바다를 잃습니다(Kasting 외 1993)
 }
 // 시간·항성
 stepEnd(s);s.years+=s.dt;s.starAge+=s.dt/1e9;if(s.p.grow>0&&!s.evap&&s.years-s.shoreY>=2.5e7){const o=E.oceanPct(s.p,s.years);if(Math.abs(o-s.oceanP)>0.3)shore(s,o);else s.shoreY=s.years;}if(Math.abs(s.dayH/s.nuH-1)>0.04)nutrMap(s);
 if(s.p.lock<0.5&&s.t%20===0){const tl=E.tidalLock(s.st,s.p,s.starAge);if(tl.zone==='forced'){s.p.lock=1;s.p.rot=tl.Porb;logEv(s,'tip','조석 고정 — 별의 조석력이 마침내 자전을 멈춰 세웠습니다. 이제 한쪽 면은 영원한 낮, 반대쪽은 영원한 밤입니다.');}}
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
 if(s.t%4===0||s.flareFlag||active||s._wasActive||s.zm||Math.abs(Math.log(s.atm.CO2/s.climC))>0.04||ch4Mv(s)>0.2){const ph0=s.star.phase;updateClimate(s);s.flareFlag=false;if(s.star.phase!==ph0)logEv(s,'star','모항성이 '+s.star.phase+' 단계에 들어섰습니다');}
 tempTick(s);zoomNext(s);
 s._wasActive=active;
 if(s.engulfed&&!s.over){s.over={kind:'engulf',text:s.engulfed==='inside'?'행성이 모항성의 표면보다 안쪽에 있어 증발했습니다':'적색거성으로 부푼 모항성이 행성을 삼켰습니다'};logEv(s,'bad',s.over.text);}
 if(s.snDone&&!s.over){s.over={kind:'sn',text:'모항성이 초신성으로 폭발했습니다 — 충격파와 방사선이 행성의 대기와 생명을 날려 버렸습니다'};logEv(s,'bad',s.over.text);}
 if(s.t%s.histEvery===0)record(s);else if(s.zm&&s.zn%3===0)record(s,1);
 milestones(s);
 if(s.agents.length===0&&!s.over){
  let best='energy',bv=0;for(const kk in dead)if(dead[kk]>bv){bv=dead[kk];best=kk;}
  s.over={kind:'extinct',cause:best,text:'모든 생명이 사라졌습니다 — 마지막 주요 사인: '+(best==='energy'?'에너지(먹이·빛·화학물질) 부족':SNAMES[best])};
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
/* 종마다 평균 유전체. 이어지는 형질은 평균, 하나만 고르는 형질은 가장 많은 것, 여러 개를 갖는 형질은 절반 넘게 가진 것 */
E.spMean=function(s,only){const M={};
 for(const a of s.agents){if(only!=null&&a.sp!==only)continue;let q=M[a.sp];if(!q)q=M[a.sp]={n:0,l:0,g:new Float32Array(NG),c:new Uint16Array(NG*8)};q.n++;if(!s.cell.ocean[a.c])q.l++;const g=a.g;for(let i=0;i<NG;i++){const t=GT[i];if(t===1)q.c[i*8+Math.round(g[i]*(GNO[i]-1))]++;else if(t===2){const v=toReal(i,g[i]);for(let b=0;b<7;b++)if(v>>b&1)q.c[i*8+b]++;}else q.g[i]+=g[i];}}
 for(const id in M){const q=M[id],g=q.g;for(let i=0;i<NG;i++){const t=GT[i],o=i*8;if(t===1){let k=0;for(let b=1;b<GNO[i];b++)if(q.c[o+b]>q.c[o+k])k=b;g[i]=k/(GNO[i]-1);}else if(t===2){let m=0;for(let b=0;b<7;b++)if(q.c[o+b]*2>=q.n)m|=1<<b;g[i]=(m||1)/255;}else g[i]/=q.n;}normShare(g);}
 return M;};
// 실제로 먹은 것의 몫: [죽은 유기물, 스스로 양분을 만드는 생물, 다른 소비자]
E.dietOf=function(s,sp){const M=s.eco?s.eco.sp:{},fl=sp.fl;let d=sp.dt||0,p=0,c=0;if(fl)for(const k in fl){let w=M[k];if(w)w=w.wP+w.wC;else{w=decode(s.species[k].ref);w=w.photo+w.chemo;}if(w>=0.5)p+=fl[k];else c+=fl[k];}
 const w=d+p+c;return w>0?[d/w,p/w,c/w]:decode(sp.now||sp.ref).aggress<=0.05?[1,0,0]:null;};
// 화면에 보일 모습. 물과 뭍 어디서나 살 수 있는 몸이면 실제로 더 많이 사는 쪽으로 부르고, 먹이는 실제로 먹은 것을 따릅니다. 물에 잠기는 갯가의 나무(맹그로브)는 그대로 뭍의 식물입니다
E.look=function(sp,g){const V=decode(g||sp.now||sp.ref),h=V.habitat,f=sp.lf;V.di=sp.di||null;if(f!=null){if(h>HIN&&h<=0.5&&f<0.5){if(!(V.photo>=0.5&&isMC(V)))V.habitat=HIN;}else if(h<=HIN&&h>=0.34&&f>=0.5)V.habitat=HIN+0.01;}return V;};
// 이름표(무엇을 하는 생물인지)와 아이콘은 지금 살아 있는 무리의 평균 모습을 따릅니다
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
const LAM=4.7; // CO₂가 e배가 될 때의 기온 변화(두 배에 약 3.2°C)
/* 땅이 풍화되기 쉬운 정도는 수억 년에 걸쳐 오르내립니다. 산맥이 열대에서 솟으면 CO₂가 빨리 줄어 서늘해지고, 대륙이 낮고 메마르면 더워집니다(Macdonald 외 2019). 최근 1억 년 사이에만 1.7~3.3배가 변했습니다(Krissansen-Totton & Catling 2017).
 초대륙이 모였다 흩어지는 약 6억 년의 흐름(Li 외 2019)에, 산맥이 솟고 깎이는 수천만~2억 년의 작은 흐름 넷을 더합니다. 주기가 서로 어긋나서 같은 모양이 되풀이되지 않고, 1억 년 사이의 변화는 보통 2.2배(1.6~2.9배)로 위의 기록과 맞습니다. 위상은 시드가 정합니다. 기준값을 맞춘 지금은 히말라야와 동남아시아 섬들 덕에 풍화가 유난히 잘되는 빙하 시대라, 오랜 평균은 그보다 20% 낮게 둡니다 */
const TCP=[600,197,113,61,37],TCA=[0.35,0.25,0.2,0.14,0.1]; // 주기(백만 년)와 세기
function tecto(s){const p=s.tecP;if(!p)return 0;const f=x=>{let v=0;for(let i=0;i<5;i++)v+=TCA[i]*Math.sin(2*Math.PI*(x/TCP[i]+(i<2?p[i]:7.13*p[0]*i+3.71*p[1]+0.618*i)));return v;},y=s.years/1e6;const e=Math.exp(-y/300);return (f(y)-f(0)*e-0.2*(1-e))*Math.min(1,s.live.volc);}
E.tecto=tecto;
/* 가장 추운 위도 띠의 한 해 평균이 CO₂의 서리점보다 차가우면, CO₂가 드라이아이스로 쌓여 더 늘지 못합니다. 화성의 기압이 이렇게 정해지고(Leighton & Murray 1966), 별에서 먼 행성이 눈덩이에서 빠져나오지 못하는 까닭이기도 합니다(Turbet 외 2017) */
const dryIce=T=>{let t=1e9;for(const x of T)if(x<t)t=x;return 1.2264e7*Math.exp(-3167.8/t);};
function weathF(s,c,T0){const T=T0!=null?T0:s.clim.TsBase+LAM*Math.log(c/Math.max(1e-7,s.climC||c));return s.wNorm*(1+1.5*(s.humMean||0)*(0.2+0.8*(s.rootF||0)))/* 뿌리 깊은 식물과 토양이 풍화를 두 배 안팎으로 빠르게(아이슬란드 숲에서 잰 값은 약 4배: Moulton 외 2000. 흙이 두꺼워지면 바위에 물이 덜 닿아 지구 전체로는 이보다 작습니다). 이끼 같은 얇은 덮개의 몫은 5분의 1 */*Math.pow(Math.max(c,1e-7)/4e-4,0.4)*Math.exp(clamp((T-288)/22,-12,12))/* 지난 1억 년의 기록에 맞추면, 풍화가 두 배가 되려면 15~31°C가 더워져야 합니다(Krissansen-Totton & Catling 2017) */*(s.tecW||1)*(0.35+(1-0.35)*(1-s.oceanFrac)/0.29*(s.wetL==null?1:s.wetL/0.79))/* 뭍이 좁으면 바다 밑 현무암이 풍화를 더 맡습니다(Krissansen-Totton 외 2018). 뭍의 풍화는 흘러내리는 물의 양을 따르므로, 비가 오지 않는 땅의 몫은 뺍니다(Graham & Pierrehumbert 2020) */*(s.evap?0:1)/* 물이 없으면 풍화도 없습니다. 바다를 잃은 행성에 CO₂가 쌓여 금성처럼 되는 까닭입니다 */;}
// 대기에 1 bar를 더하려면 바다가 녹여 갖는 몫까지 채워야 합니다(탄산염 완충)
const carbBuf=(s,c)=>1+(s.evap?0:60*Math.min(1,s.oceanFrac/0.7)*Math.pow(Math.max(c,1e-6)/2.8e-4,-0.5));
/* 탄소 순환이 맞춰 갈 기온: 화산이 내놓는 CO₂와 풍화가 거두는 CO₂가 비기는 곳을 찾습니다(흙과 뿌리가 없고, 땅이 풍화되기 쉬운 정도가 오랜 평균일 때). cyc는 얼었다 녹기를 되풀이하는 행성입니다 */
// 그 기후에서 비가 내리는 땅의 몫(updateClimate의 셈과 같습니다)
function wetAt(s,g){const C=s.cell,p=s.p,lock=p.lock>0.5,el6=6.5*Math.min(1,s.pb.g)*Math.min(1,s.P/0.05);let w=0,a=0;for(let c=0;c<C.ocean.length;c++){if(C.ocean[c])continue;const b=s._bd[c],b0=clamp(Math.floor(b),0,31),b1=Math.min(31,b0+1),f=clamp(b-b0,0,1);
  let T=g.T[b0]*(1-f)+g.T[b1]*f-el6*Math.max(0,C.elev[c]);const Tj=T+0.5*g.rl[b0];if(Tj<274)T-=PH.iceSheet(C.dist[c]===255?10:C.dist[c]*170,s.pb.g,s.P,C.lat[c])*clamp((274-Tj)/4,0,1)*Math.min(1,s.oceanFrac/0.1);
  a+=C.area[c];w+=C.area[c]*clamp(PH.precip(C.lat[c],s.dayH||p.rot,g.Ts,T,C.dist[c]===255?40:C.dist[c],s.oceanFrac,lock,C.q[c]/4)/PH.pet(T)/0.65,0,1);}return a>0?w/a:1;}
E.settle=function(s){if(s.evap||!(s.oceanFrac>0.02))return null;const F=degas(s)/0.8,wet=s.wetL;
 const go=T0=>{let lo=Math.log(1e-6),hi=Math.log(20),a=null,b=null;for(let i=0;i<14;i++){const m=(lo+hi)/2,c=Math.exp(m),g=E.globalClimate(Object.assign(climIn(s,c,1),{T:T0}));s.wetL=wetAt(s,g);if(weathF(s,c,g.Ts)>F||c>dryIce(g.T)){hi=m;b=g;}else{lo=m;a=g;}}return [a,b,Math.exp(hi)];};
 let r=s.clim.Ts<255?go(s.ebmT):null;if(!r||r[1]&&r[1].ice<=0.85)r=go(null); // 얼어붙은 채 시작하면, CO₂가 쌓여 녹을 수 있는지부터 봅니다
 s.wetL=wet;const [a,b,c]=r,g=b||a;return {T:g.Ts,CO2:c,ice:g.ice,cyc:!!(a&&b&&a.ice>0.85&&b.ice<=0.85)};};
E.volcFor=s=>s.evap||!(s.oceanFrac>0.02)?null:0.8*s.live.volc*weathF(s,s.atm.CO2)/Math.max(1e-9,degas(s)); // 지금 기온과 CO₂가 오래 이어지려면 화산이 얼마나 세야 하는지
E.co2Land=co2Land;E.co2Sea=co2Sea;E.budget={degas,weath:s=>weathF(s,s.atm.CO2)};

/* ---------- 사건 ---------- */
function killWhere(s,pf){const out=[];let k=0;for(const a of s.agents){if(s.rng()<pf(a)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}const n=s.agents.length;s.agents=out;countSpecies(s);return n?k/n:0;}
const pct=x=>Math.round(x*100)+'%';
/* 재난의 선택성: 누가 더 잘 죽는가. 백악기 말에는 25 kg이 넘는 네발동물이 모두 사라졌고, 씨앗·홀씨로 쉬는 생물과 낙엽·찌꺼기를 먹는 먹이사슬은 많이 살아남았습니다(Sheehan & Hansen 1986; Longrich 외 2016).
 여러 세포로 된 생물이 가장 약하고, 플랑크톤이 그다음이며, 세균은 대멸종의 흔적이 거의 없습니다 */
const isBig=p=>p.euk&&p.multi>0.42,isAni=p=>p.euk&&p.multi>0.42&&p.wP<0.5&&p.wC<0.5;
function frail(s,a){const p=a.ph;return (!p.euk?0.08:isBig(p)?(p.wP>0.5?0.55/* 식물은 씨앗·홀씨·뿌리줄기로 다시 돋아나, 다섯 대멸종에서도 과(科) 수준의 큰 손실이 없었습니다(McElwain & Punyasena 2007) */:1.2+0.35*clamp((p.ls+1)/1.5,-0.6,1)):0.5)*(1-0.5*p.dorm)*(1-0.3*p.detr*(1-p.wP))*(s.cell.ocean[a.c]?1-0.35*p.V.depth:1.1);}
// 재난 한 번: 살아남을 확률 = (1 − 세기)^(약함). 돌려주는 값은 전체 개체군 가운데 죽은 몫입니다
const FAM=7;function strike(s,sev,f){const r=s.rng,L=Math.log(1-clamp(sev,0,0.985)),b={};let n0=0,n1=0,l0=0,l1=0;for(const a of s.agents)if(isAni(a.ph)){n0++;if(!b[a.sp]){b[a.sp]=1;l0++;}}
 const A=s.agents,N0=A.length,out=[],z={};
 for(const a of A){const q=1-Math.exp(L*frail(s,a)*(0.8+0.4*r())*(f?f(a):1)),die=r()<q,e=a.ph.euk&&!a.civ?z[a.sp]||(z[a.sp]=[0,0,null,0]):null;if(e){e[0]++;e[1]+=q;if(!die)e[3]=1;else if(r()*e[0]<1)e[2]=a;}if(die)s.cell.D[a.c]+=a.B*0.5;else out.push(a);}
 /* 이 시뮬의 종은 실제의 과(科)만 한 무리라 그 안에 수많은 종이 있습니다. 다섯 대멸종에서 종이 75~95% 사라질 때 과는 15~55%만 사라졌으므로, 과가 통째로 사라질 확률은 종이 사라질 확률의 일곱제곱쯤입니다(Raup & Sepkoski 1982).
  점이 일곱 개보다 적은 무리는 점이 우연히 다 죽어 사라지는 일이 그보다 잦으므로, 그 차이만큼 한 점을 살려 둡니다 */
 for(const i in z){const e=z[i],a=e[2];if(a&&!e[3]&&e[0]<FAM*CN&&r()<1-Math.pow(e[1]/e[0],FAM*CN-e[0])){s.cell.D[a.c]-=a.B*0.5;a.B=Math.min(a.B,0.5);out.push(a);}}
 s.agents=out;countSpecies(s);const k=N0?1-out.length/N0:0;
 for(const a of s.agents)if(isAni(a.ph)){n1++;if(b[a.sp]===1){b[a.sp]=2;l1++;}}
 if(n0>=30*CN&&n1<n0*(1-MASS))massMark(s,1-n1/n0,1-l1/l0);if(n0>=30*CN&&n1<n0*0.75)zoom(s,100);return k;}
/* 대멸종 알아보기: 동물의 지역 집단이 한꺼번에 60% 넘게 죽으면 대멸종으로 적습니다. 지구의 다섯 대멸종에서는 바다 동물의 종이 75~95%, 속이 40~80%, 과가 15~55% 사라졌습니다(Raup & Sepkoski 1982; Barnosky 외 2011).
 이 시뮬의 '종'은 수천만~수억 년을 이어지므로 실제의 과(科)·속(屬)에 가깝습니다. 세균은 화석 기록에서 대멸종을 겪은 적이 없어 세지 않습니다 */
const MASS=0.6;
function massMark(s,k,l){if(s.lastMass!=null&&s.years-s.lastMassY<5e6)return;s.lastMass=s.t;s.lastMassY=s.years;s.massK=1;s.massPeak=s.mx.ref;s.massP=[k,l];s.massD=1;s.mx.h.length=0;}
function massCheck(s){const M=s.mx;if(!Number.isInteger(s.t)&&!s.massD)return;let n=0;for(const a of s.agents)if(isAni(a.ph))n++;M.n=n;const h=M.h;h.push(n);if(h.length>12)h.shift();
 if(h.length>=8){let x=0;for(let i=0;i<h.length-4;i++)x+=h[i];M.ref=x/(h.length-4);if(M.ref>=30*CN&&n<M.ref*(1-MASS))massMark(s,1-n/M.ref,null);}
 if(s.massD){s.massD=0;const [k,l]=s.massP;logEv(s,'bad','대멸종 — 동물의 '+pct(k)+'가 한꺼번에 죽'+(l==null?'었습니다':'고, 그 계통의 '+pct(l)+'가 사라졌습니다')+(s.disr&&s.years-s.disr.y<=s.cfg.tick*1.5?' (원인: '+EV[s.disr.k].n+')':''),'mass');}}
// 사건 효과의 지속(e-배 감소 시간, 년). 생태계가 회복되는 데 걸리는 시간 규모에 맞췄습니다
E.FXTAU={dust:15,cold:2e6,heat:2e5,uv:30,mag:1e7,anox:6e5,acid:2e5,bloom:2e7,mild:1e7,evo:2e7,shield:2e7,vent:3e7};
E.FXN={dust:['먼지 겨울','bad'],cold:['빙하기 냉각','bad'],heat:['온난화','bad'],uv:['오존층 파괴','bad'],mag:['자기장 약화','bad'],anox:['해양 무산소','bad'],acid:['바다 산성화','bad'],bloom:['영양분 풍부','good'],mild:['온화한 기후','good'],evo:['진화의 대폭발','good'],shield:['방사선 차폐 강화','good'],vent:['열수구 활성','good']};
E.fxLeft=(k,v)=>v>0.01?E.FXTAU[k]*Math.log(v/0.01):0;
// 충돌 빈도의 시간 변화(달 크레이터 연대: Neukum 외 2001). 지금 = 1, 40억 년 전 무렵엔 훨씬 잦았습니다(상한 8배)
const bombard=age=>Math.min(8,1+15.4*Math.exp(-6.93*(age-1.07)));E.bombard=bombard;
const EV={
 impact:{n:'소행성 대충돌',d:'지름 8~14 km 소행성. 생물 상당수 소멸, 약 15년간 먼지 겨울(이 시뮬의 한 단계 안에서 충격으로 나타남)',kind:'bad',rate:s=>5.1*s.cfg.impact*bombard(s.starAge), // 지름 5 km 이상
  run(s,man,Dset){
   const dc=man?null:E.civDefense(s);if(dc&&dc.defense>0&&s.rng()<dc.defense){s.lastImpact={D:0,blocked:true};return dc.name+'이(가) 다가오던 소행성의 궤도를 바꿔 충돌을 막았습니다';}
   // 지름 분포: 큰 것일수록 드뭅니다(N(>D) ∝ D^-2.35, 5 km 이상)
   const D=Dset||(man?8+s.rng()*6:Math.min(60,5*Math.pow(1-s.rng()*0.9997,-1/2.35)));
   // 대기 차폐: 두꺼운 대기는 작은 소행성을 부수고 태웁니다(지구 ~50 m, 금성 ~1.5 km 미만). 수 km 이상은 못 막습니다
   const Dc=0.05*Math.pow(s.P,0.75);
   if(D<Dc){s.lastImpact={D,blocked:true};return '지름 '+D.toFixed(1)+' km 소행성이 두꺼운 대기에서 부서져 타 버렸습니다';}
   const De=D-0.5*Dc;
   const site=man||s.rng()<0.2,sev=0.985/(1+Math.pow(9/Math.max(0.1,De*(site?1.25:0.6)),5)); // 같은 크기라도 황과 유기물이 많은 바위에 떨어져야 그을음과 황산 안개가 햇빛을 오래 가립니다. 그런 땅은 지구 겉면의 13%쯤이고(Kaiho & Oshima 2017), 칙술루브가 그런 곳이었습니다. 지름 5~8 km가 떨어진 포피가이·매니쿼건 때는 대멸종이 없었습니다
   if(De>=7||man)s.anim.push({k:'impact',c:Math.floor(s.rng()*s.W*s.H),big:De});
   const k=strike(s,sev);
   const dust=Math.min(1,Math.pow(De/10,3))*(site?1:0.5);s.fx.dust=Math.min(1,s.fx.dust+dust);s.atm.CO2+=Math.min(1e-6*De*De,s.atm.CO2); // 탄산염 바위가 증발하며 나온 CO₂(칙술루브 약 100 ppm: Artemieva 외 2017). 한 단계(100만 년) 평균이라 두 배를 넘지 않습니다

   s.lastImpact={D,blocked:false,frac:k};
   if(!man&&D<7.5&&k<0.12)return null; // 작은 충돌은 기록하지 않습니다
   return '지름 '+D.toFixed(1)+' km 소행성 충돌 — 개체군 '+pct(k)+' 소멸'+(dust>0.35?', 먼지가 햇빛을 가립니다':'')+(Dc>0.3?' (두꺼운 대기가 충격을 일부 줄였습니다)':'');}},
 basalt:{n:'범람 현무암 분출',d:'수십만 년 이어지는 대분화. CO₂ 급증 → 온난화, 바다 산성화',kind:'bad',rate:s=>s.live.volc*(4*(1-s.oceanFrac)/0.29+4*s.oceanFrac/0.71),/* 지구에서는 뭍과 바다 밑에서 각각 2천만~3천만 년에 한 번꼴로 터졌고, 지난 28억 년 동안 그 빠르기가 뚜렷하게 달라지지 않았습니다(Courtillot & Renne 2003; Way 외 2022) */
  run(s,man){const L=(1-s.oceanFrac)/0.29,lp=man?1:L/(L+s.oceanFrac/0.71+1e-9);let vc=0;const on=s.rng()<lp;for(let i=0;i<60;i++){vc=Math.min(s.H-1,Math.floor(Math.acos(1-2*s.rng())/Math.PI*s.H))*s.W+Math.floor(s.rng()*s.W);if(!s.cell.ocean[vc]===on)break;}
   const dry=!s.cell.ocean[vc],la=Math.abs(s.cell.lat[vc]),z=man?1:0.35+0.65*Math.pow(s.rng(),1.5),v=0.97/(1+Math.exp(-(z-0.74)*14)),k=strike(s,v*(dry?1:0.25),a=>s.cell.ocean[a.c]?1:0.85);/* 지난 3억 년 동안 뭍에서 터진 열두 번쯤 가운데 네 번이 대멸종과 겹쳤습니다. 양과 속도가 문턱을 넘어야 바다가 산성화되고 산소를 잃습니다. 바다 밑에서 터진 온통자바 대지는 무산소 사건은 일으켰지만 대멸종은 일으키지 않았습니다(Courtillot & Renne 2003) */const wet=dry&&la<30;s.anim.push({k:'volc',c:vc});if(wet)s.bas=(s.bas||0)+0.2*z;/* 현무암은 뭍에서 가장 잘 풍화되는 바위로, 규산염 풍화가 빨아들이는 CO₂의 약 3분의 1을 맡습니다. 덥고 비가 많은 땅에 쏟아지면 그 뒤 수천만 년 동안 CO₂를 빨아들입니다(Dessert 외 2003; Cox 외 2016) */
   const hz=dry?(s.sea&&s.sea.s>0.05&&s.rng()<0.25?0.05+0.05*s.rng():0.01)*z*clamp((60-la)/30,0,1):0,veil=hz>0&&!s.evap&&s.clim.ice<0.8?E.globalClimate(Object.assign(climIn(s,s.atm.CO2,1),{dust:1-hz})):null;if(veil&&veil.ice>0.9)s.ebmT=veil.T;/* 뭍에서 터진 분화는 이산화황을 성층권까지 올려 황산 안개로 햇빛을 가립니다. 보통의 대분화는 한 해에 용암 몇 km³꼴이라 수십만 년 평균으로는 햇빛의 1%도 못 가립니다. 그러나 대륙의 4분의 1에는 바닷물이 마르며 남긴 황산염 바위가 깔려 있어, 마그마가 그 층을 녹이면 황이 열 배에서 백 배까지 늘어 햇빛을 5~10%까지 가립니다(이산화황 5억 톤이 1 m²마다 약 12 W, 곧 5%를 줄이고, 양이 늘면 그 절반의 거듭제곱쯤으로 커집니다). 이미 추운 행성은 이 충격으로 얼음이 적도까지 번질 수 있습니다(스터티안 눈덩이와 프랭클린 현무암: Macdonald & Wordsworth 2017). 안개는 열대에서 터져야 두 반구를 다 덮고, 극지방에서는 눈과 얼음이 이미 햇빛을 돌려보내고 있어 거의 소용이 없습니다. 바다 밑에서 터지면 이산화황이 물에 녹아 안개가 생기지 않습니다 */
   s.atm.CO2+=(veil&&veil.ice>0.9?0:1)*(man?0.004:Math.min(0.0018,1.5*s.atm.CO2))*z;s.fx.acid=Math.min(1,s.fx.acid+(dry?0.8:0.4)*v);s.fx.anox=Math.min(1,s.fx.anox+(s.atm.O2>0.002&&!s.evap?0.5*v:0));s.fx.dust=Math.min(1,s.fx.dust+(dry?0.15*v:0));s.fx.heat=Math.min(1,s.fx.heat+0.4*v);return !man&&(k<0.05||k<0.08&&z<0.7)?'':'범람 현무암 분출 — 이산화탄소가 쏟아지고 바다가 산성화됩니다(개체군 '+pct(k)+' 소멸)';}},
 methane:{n:'메탄 하이드레이트 분출',d:'해저 얼음 속 메탄이 한꺼번에 풀려 급격한 온난화',kind:'bad',rate:s=>s.oceanFrac>0.1&&!s.evap?0.06:0,
  run(s,man){const ox=s.atm.O2>1e-4;s.atm.CH4+=(man?0.002:0.0005)*s.P*(ox?0.02:1);s.atm.CO2+=(man?0.0015:Math.min(0.0006,s.atm.CO2))*(ox?1:0.3);/* 산소가 있는 대기에서 메탄은 10년 안팎이면 CO₂로 바뀝니다. 오래가는 온난화는 그 CO₂가 만듭니다(팔레오세–에오세 최고온기, 약 5°C) */s.fx.heat=Math.min(1,s.fx.heat+0.4);return '메탄 하이드레이트 분출 — 강력한 온실기체 메탄이 대기로 솟구쳤습니다';}},
 grb:{n:'감마선 폭발',d:'수천 광년 거리의 감마선 폭발이 오존층을 파괴',kind:'bad',rate:()=>0.1,
  run(s){s.fx.uv=1;s.anim.push({k:'glow',col:'190,140,255'});updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.7);return '감마선 폭발 — 오존층이 찢겨 자외선이 쏟아집니다(개체군 '+pct(k)+' 소멸)';}},
 supernova:{n:'근접 초신성',d:'가까운 별의 폭발로 우주선·자외선 급증',kind:'bad',rate:()=>0.15,
  run(s){s.anim.push({k:'glow',col:'200,220,255'});s.fx.uv=Math.max(s.fx.uv,0.6);s.fx.mag=Math.max(s.fx.mag,0.3);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.5);return '근접 초신성 폭발 — 하늘이 몇 달간 밝게 빛나고 방사선이 늘었습니다(개체군 '+pct(k)+' 소멸)';}},
 reversal:{n:'자기장 역전',d:'자기장 방향이 자꾸 뒤집히며 약해진 시기. 방사선 증가',kind:'event',rate:s=>s.live.mag>0.1?0.06:0,
  run(s){s.fx.mag=1;return '자기장 역전 — 자기장이 잠시 약해져 우주 방사선이 늘었습니다';}},
 iceage:{n:'빙하기(궤도 변화)',d:'궤도 변화로 빙하기와 간빙기가 되풀이되는 시기. 수백만 년 동안 서늘함',kind:'event',rate:s=>s.p.lock>0.5?0:0.15,
  run(s){s.fx.cold=1;return '빙하기 — 궤도 변화로 행성이 식습니다';}},
 anoxia:{n:'해양 무산소 사건',d:'깊은 바다의 산소가 사라져 호기성 해양 생물 타격',kind:'bad',rate:s=>s.atm.O2>0.002&&!s.evap?0.3:0,
  run(s,man){const z=man?1:0.3+0.7*s.rng();s.fx.anox=Math.max(s.fx.anox,z);const k=strike(s,0.9*z*z,a=>s.cell.ocean[a.c]&&a.ph.aerT>0?0.7+0.5*a.ph.V.depth:0);return '해양 무산소 사건 — 바닷속 산소가 고갈되고 있습니다(개체군 '+pct(k)+' 소멸)';}},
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
 // 문명 개입(civTech 등)은 civ.js 에서 붙입니다
};
E.EV=EV;
// 개입 목록에서 뺀 사건(자연 사건으로는 그대로 일어납니다). 좋은 것 3 · 나쁜 것 3 → 그 자리에 문명 개입 6개(좋은 것 3 · 나쁜 것 3)
E.EV_HIDE=['boom','comet','vent','volcano','supernova','flare'];
E.trigger=function(s,key,manual){const ev=EV[key];s.lastImpact=null;const n0=s.agents.length,txt=ev.run(s,manual);let kind=ev.kind;if(ev.kind==='bad'&&n0>0&&s.agents.length<n0*0.93)s.disr={k:key,y:s.years};if(key==='impact'&&s.lastImpact&&(s.lastImpact.blocked||s.lastImpact.frac<0.15))kind='event';if(txt){logEv(s,kind,(manual?'[개입] ':'')+txt);const L=s.newEv[s.newEv.length-1];if(L)L.ev=key;}updateClimate(s);return txt;};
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
 asteroid:{t:'소행성 접근',rate:()=>0.3,cond:()=>({}),
  text:()=>'지름 약 10 km의 소행성이 행성과 충돌 궤도에 들어섰습니다. 이대로라면 먼지가 햇빛을 가려 약 15년 동안 겨울이 이어질 것입니다.',
  ch:[{l:'그대로 둡니다',d:'정면 충돌. 생물 상당수가 죽고 먼지가 햇빛을 가립니다. 빈자리에서 새 종이 폭발적으로 생길 수 있습니다.',run:s=>EV.impact.run(s,true,10)},
      {l:'궤도를 살짝 비틉니다',d:'비스듬히 스칩니다. 피해와 먼지 겨울이 훨씬 작습니다.',run:s=>{const k=killWhere(s,a=>0.12*(s.cell.ocean[a.c]?0.6:1));s.fx.dust=Math.min(1,s.fx.dust+0.25);return '소행성이 비스듬히 스쳐 지나갔습니다 — 개체군 '+pct(k)+' 소멸';}},
      {l:'바다로 떨어뜨립니다',d:'먼지는 적지만 거대한 해일과 수증기가 생깁니다. 얕은 바다·해안 생물이 큰 피해, 바다에는 광물이 풀립니다.',run:s=>{const k=killWhere(s,a=>{const C=s.cell;return C.ocean[a.c]?(C.elev[a.c]>SHELF?0.45:0.15)*(1-0.5*a.ph.V.depth):(C.coast[a.c]?0.5:0.05);});s.fx.heat=Math.min(1,s.fx.heat+0.4);s.fx.dust=Math.min(1,s.fx.dust+0.1);for(let c=0;c<s.W*s.H;c++)if(s.cell.ocean[c])s.cell.D[c]+=0.3*s.cell.area[c];return '소행성이 바다에 떨어져 해일이 휩쓸었습니다 — 개체군 '+pct(k)+' 소멸';}}]},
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
  text:()=>'근처의 늙은 거성이 곧 폭발할 조짐을 보입니다. 수십 광년밖에 안 떨어져 있어 우주선과 자외선이 오존층을 깎아낼 것입니다.',
  ch:[{l:'대비하지 않습니다',d:'초신성의 방사선을 그대로 맞습니다.',run:s=>EV.supernova.run(s)},
      {l:'자기장을 강화합니다',d:'자기장이 지구의 1배만큼 더 강해진 상태에서 폭발을 맞습니다. 피해가 줄어듭니다.',run:s=>{s.live.mag=Math.min(5,s.live.mag+1);updateClimate(s);s.fx.uv=Math.max(s.fx.uv,0.25);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.3);return '강해진 자기장 덕분에 초신성 피해가 줄었습니다(개체군 '+pct(k)+' 소멸)';}},
      {l:'수생 생물을 깊이 피신시킵니다',d:'바다 개체군의 수심 선호를 높여 물이 방사선을 막게 합니다. 광합성 생물은 빛을 덜 받게 됩니다.',run:s=>{const k=shiftGenes(s,a=>s.cell.ocean[a.c],[['depth',0.2]]);const t=EV.supernova.run(s);return '바다 개체군 '+k+'개가 깊이 내려갔습니다. '+t;}}]},
 land:{t:'뭍을 넘보는 생물',rate:()=>0.6,cond:s=>{if(s.ms.lanim||s.ms.lplant||s.atm.O2<0.003)return null;let n=0;for(const a of s.agents)if(a.ph.V.habitat>0.25&&a.ph.multi>0.42)n++;return n>5?{n}:null;},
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
 tipwarn:{t:'티핑포인트 경고',rate:()=>1.5,cond:s=>{const T=s.tip,mc=T.cold&&!T.cold.on?E.tipMargin(T.cold):null,mh=T.hot&&!T.hot.on?E.tipMargin(T.hot,1):null;if(mc!=null&&mc<0.04)return {k:'cold'};if(mh!=null&&mh<0.04)return {k:'hot'};if(T.eux.armed&&!T.eux.on&&T.eux.D>0.7)return {k:'eux'};if(T.col.armed&&!T.col.on&&T.col.R<0.28)return {k:'col'};if(T.soil.state==='green'&&T.soil.gf<0.6*T.soil.peak)return {k:'soil'};return null;},
  text:(s,c)=>({eux:'바다의 산소 부족 지수가 문턱에 다가가고 있습니다. 넘어가면 황화수소가 산소를 더 빼앗아 스스로 지속되고, 되돌리려면 지금보다 훨씬 좋은 조건이 필요합니다.',col:'생태계 회복력이 바닥나고 있습니다. 무너지면 영양분 순환이 끊겨 수천만 년 동안 회복이 더딥니다.',soil:'육지의 식생이 줄어 흙이 씻겨 나가기 시작했습니다. 문턱을 넘으면 식물이 다시 자리 잡기 어려운 사막이 됩니다.',cold:'행성이 눈덩이 문턱에 바짝 다가갔습니다. 넘어가면 얼음이 햇빛을 반사해 더 추워지고, 처음 밝기로 돌아와도 녹지 않습니다.',hot:'행성이 폭주 온실 문턱에 바짝 다가갔습니다. 넘어가면 수증기가 열을 가둬 바다가 모두 끓고, 다시는 되돌릴 수 없습니다.'})[c.k],
  ch:[{l:'지켜봅니다',d:'자연이 스스로 버티는지 봅니다. 넘어가면 되돌리기 어렵습니다.',run:()=>'개입하지 않았습니다'},
      {l:'원인을 줄입니다',d:'바다: 영양분 유입을 막고 산소를 조금 공급합니다 · 생태계: 생산자와 분해자를 살립니다 · 육지: 흙을 붙잡아 줍니다 · 추위: 화산 CO₂로 데웁니다 · 더위: 온실기체를 절반으로 줄이고 구름을 늘립니다.',cost:25,run:(s,c)=>{if(c.k==='cold'){s.atm.CO2=Math.min(s.atm.CO2+0.5*s.P,s.atm.CO2*3+2e-4);s.fx.cold=0;return '화산이 CO₂를 뿜어 행성이 데워지기 시작했습니다';}if(c.k==='hot'){s.atm.CO2*=0.5;s.atm.CH4*=0.5;s.live.cloud=Math.min(1,s.live.cloud+0.1);s.fx.heat*=0.4;return '온실기체를 절반으로 줄이고 구름을 늘려 행성을 식혔습니다';}if(c.k==='eux'){s.fx.bloom=0;s.fx.heat*=0.4;s.atm.O2+=0.01;s.tip.eux.D*=0.6;return '영양분 유입을 막고 산소를 공급했습니다';}if(c.k==='col'){let k=0;for(const a of s.agents)if(a.ph.wP+a.ph.wC>0.5||a.ph.detr>0.3){a.B=Math.min(a.ph.Bmax,a.B*2+0.3);k++;}s.reg.nut=1.2;s.tip.col.R=Math.min(0.5,s.tip.col.R+0.12);return '생산자·분해자 개체군 '+k+'개를 살렸습니다';}const C=s.cell;for(let i=0;i<C.hum.length;i++)if(!C.ocean[i])C.hum[i]=Math.min(1,C.hum[i]+0.25);s.fx.mild=Math.min(1,s.fx.mild+0.5);return '흙을 붙잡아 사막화를 늦췄습니다';}}]},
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
 if(!force){let tot=0;for(const c of cands)tot+=c[2];const p=1-Math.exp(-tot*m*s.dt/1e8/4);if(s.rng()>p)return;}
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
 ['survive','대멸종 생존','대멸종 뒤 생물이 다시 정점의 80%를 회복',50,s=>s.lastMass!=null&&s.t-s.lastMass>20&&(s.massK?s.mx.n:s.agents.length)>=s.massPeak*0.8],
 ['snowout','눈덩이 탈출','눈덩이 행성이 된 뒤 2억 년 넘게 생명 유지',50,s=>!!s.ms.snow&&s.years-s.ms.snow.y>2e8],
 ['alien','이방인','외계 계통이 1억 년 넘게 살아남음',30,s=>s.alive.some(id=>{const sp=s.species[id];return sp.parent<0&&sp.id>0&&s.years-sp.bornY>1e8;})],
 ['breed','품종 개량가','인공 선택으로 형질 평균을 크게 바꿈',30,s=>s.sel.some(se=>se.start!=null&&Math.abs((se.mean||0)-se.start)>0.15)],
 ['y10','10억 년의 역사','생명이 10억 년 지속',20,s=>s.years>=1e9],
 ['y30','30억 년의 역사','생명이 30억 년 지속',40,s=>s.years>=3e9],
 ['y50','50억 년의 역사','생명이 50억 년 지속',60,s=>s.years>=5e9],
 ['civ0','문명의 새벽','지적·사회적 종이 문명을 세움',80,s=>!!s.civ||!!(s.civHist&&s.civHist.length)],
 ['civ3','산업 혁명','문명이 산업 혁명에 도달',60,s=>s.civs.some(c=>c.stage>=3)||!!(s.civHist&&s.civHist.some(c=>c.stage>=3))],
 ['civ5','우주 시대','문명이 행성 궤도를 넘어섬',100,s=>s.civs.some(c=>c.stage>=5)||!!(s.civHist&&s.civHist.some(c=>c.stage>=5))],
 ['civ6','별들의 문명','항성 간 문명 달성',150,s=>!!s.civWin],
 ['civrec','잿더미에서','붕괴한 문명이 다시 더 높이 일어섬',60,s=>s.civs.some(c=>c.recovered)],
 ['god','결단의 신','선택 사건에서 5번 결정',20,s=>(s.choices||0)>=5],
];
E.ACH=ACH.map(([k,n,d,pts,f])=>({k,n,d,pts,f}));
E.RANKS=[[0,'떠도는 관찰자'],[100,'진화의 견습생'],[250,'생명의 정원사'],[450,'생태계의 조율자'],[700,'행성의 설계자'],[1000,'생명의 창조주']];
E.rankOf=sc=>{let r=E.RANKS[0][1];for(const [m,n] of E.RANKS)if(sc>=m)r=n;return r;};
function achCheck(s){for(const a of E.ACH){if(s.ach[a.k])continue;let ok=false;try{ok=a.f(s);}catch(e){}if(ok){s.ach[a.k]={y:s.years};s.score+=a.pts;if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+Math.round(a.pts/2));logEv(s,'ach',`업적 달성 — ${a.n} (+${a.pts}점${s.cfg.power?', 힘 +'+Math.round(a.pts/2):''})`);}}}
// 시대
function eraOf(s){const A=s.agents,n=A.length;if(!n)return '';
 if(s.civ)return s.civ.name+' · '+CIV_ST[s.civ.stage].n;
 if(s.clim.ice>0.85)return '눈덩이 시대';
 if(s.lastMass!=null&&s.t-s.lastMass<40)return '대멸종 이후의 회복기';
 let smart=0,giant=0,tree=0,land=0,multi=0,pred=0,euk=0,ox=0,chem=0;
 for(const a of A){const p=a.ph,V=p.V,l=!s.cell.ocean[a.c]&&V.habitat>HIN;if(p.neural>0.85&&V.size>0.01)smart++;if(p.euk&&p.multi>0.42){multi++;if(l){land++;if(p.wP>0.5){if(V.size>3)tree++;}else if(V.motility>0.2&&V.size>1)giant++;}}if(p.pred>0.4)pred++;if(p.euk)euk++;if(p.wP>0.4&&V.oxygenic)ox++;if(p.wC>0.5)chem++;}
 const is=(k,x,t)=>x>=(s.era===k?0.6:1)*t*n;/* 한번 들어선 시대는 조금 줄어도 이어집니다 */
 if(is('지성의 시대',smart,0.0014))return '지성의 시대';if(is('육상 거인의 시대',giant,0.0014))return '육상 거인의 시대';
 if(is('숲의 시대',tree,0.02))return '숲의 시대';if(is('육상 생물의 시대',land,0.05))return '육상 생물의 시대';
 if(is('포식자의 바다 시대',Math.min(multi/2,pred),0.05))return '포식자의 바다 시대';if(is('다세포 생물의 시대',multi,0.1))return '다세포 생물의 시대';
 if(is('진핵생물의 시대',euk,0.3))return '진핵생물의 시대';
 if(ox>0.3*n)return s.ms.goe?'산소의 시대':'남세균의 시대';
 if(chem>0.4*n)return '열수구 미생물의 시대';
 return '원시 미생물의 시대';}

E.eraOf=eraOf;
function funTick(s){
 if(s.anim.length>20)s.anim.splice(0,s.anim.length-20);
 if(s.cfg.power)s.power=Math.min(E.POWER_MAX,s.power+10*s.dt/1e8);
 if(s.t%5!==0)return;
 achCheck(s);
 const e=eraOf(s);if(e&&e!==s.era){if(e===s._eraCand){s._eraCnt++;}else{s._eraCand=e;s._eraCnt=1;}
  if(s._eraCnt>=3||!s.era){const first=!s.era;s.era=e;s.eraY=s.years;if(!first&&!s.civ)logEv(s,'era','새 시대 — '+e);if(!s.civ){const sn=s.eraSeen||(s.eraSeen={});s.anim.push({k:'era',txt:e,re:!!sn[e]});sn[e]=1;}}}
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
 if(mode==='split'){list=mem.filter((_,i)=>i%2===0);target=newSpecies(s,sp,g,(E.spName(sp)+' (조작)').slice(0,40));}
 else{sp.ref=new Float32Array(g);const V=decode(g);sp.desc=E.describe(V);sp.kind=E.kindOf(V);sp.edited=true;}
 for(const a of list){a.g=new Float32Array(g);a.sp=target.id;a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;}grantCx(s,list[0].ph);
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
E.damOK=sp=>{const V=decode(sp.ref);return E.kindOf(V)==='plant'&&V.habitat>HIN;};
E.damAlive=s=>{const d=s.dam;if(!d)return false;const sp=s.species[d.sp];return !!sp&&sp.died<0&&E.damName(E.spName(sp));};
function damHold(s,k,on){const d=s.dam;if(!d)return;d.h=d.h||{};if(on&&!d.h[k])logEv(s,'tip',"[주의] 원래라면 @@ 티핑포인트를 넘었을 수치입니다. 숲의 신 담이 막고 있지만, 담이 사라지면 곧바로 넘어갈 수 있습니다".replace('@@',{"soil":"사막화","eux":"해양 황화","col":"생태계 붕괴"}[k]),'dam_hold');d.h[k]=!!on;}
E.rename=function(s,spId,name){const sp=s.species[spId];const nm=(name||'').trim().slice(0,40);if(nm&&E.damName(nm)&&!E.damOK(sp))return 'blocked'; // 숲의 이름은 육상 식물에만
 sp.custom=nm||null;
 if(nm&&sp.died<0&&E.damName(nm)&&E.damOK(sp)&&!(E.damAlive(s)&&s.dam.sp===spId)){const first=!s.ms.damgod;s.dam={sp:spId,y:s.years,h:{}};if(first)s.ms.damgod={t:s.t,y:s.years};logEv(s,'big',first?"비밀 마일스톤 — 숲의 신 탄생: 숲의 이름을 얻은 식물이 깨어났습니다. 이 종이 살아 있는 동안 사막화·해양 황화·생태계 붕괴가 문턱을 넘지 않습니다":"숲의 신 담이 다시 깨어났습니다 — 이 종이 살아 있는 동안 사막화·해양 황화·생태계 붕괴가 문턱을 넘지 않습니다",'damgod');return 'dam';}
 return null;};

/* ---------- 티핑포인트 ----------
 양의 되먹임이 있는 상태는 문턱을 넘으면 스스로 굴러가고, 되돌리려면 넘어간 문턱보다 훨씬 좋은 조건이 필요합니다(이력 현상). */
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
 if(!c.on&&ice>iceUp&&!s.evap){zoom(s,1000);c.on=true;c.y=s.years;c.n++;c.w=0;re=true;if(!s.ms.snow)s.ms.snow={t:s.t,y:s.years};logEv(s,'tip','티핑포인트: 눈덩이 행성 — 얼음이 햇빛을 반사해 더 추워지는 고리가 멈추지 않아 표면 대부분이 얼어붙었습니다','snow');}
 else if(c.on&&(ice<iceDn||s.evap)){zoom(s,1000);c.on=false;c.y=s.years;re=true;if(!s.evap)logEv(s,'good','눈덩이 행성이 녹았습니다 — 쌓인 온실기체와 햇빛이 얼음을 이겨 바다가 다시 열렸습니다');}
 if(!h.on&&s.evap){h.on=true;h.y=s.years;re=true;}
 const k=[s.S,s.atm.CO2,s.atm.CH4,s.P,1+s.live.cloud],q=c.k;
 const mv=q?Math.max(...k.map((v,i)=>Math.abs(Math.log(Math.max(1e-9,v)/Math.max(1e-9,q[i])))/[0.002,0.05,0.2,0.02,0.01][i])):1e9; // 마지막으로 잰 뒤 조건이 얼마나 바뀌었나
 if(re||(s.t%10===0&&mv>1)||(s.t%3===0&&mv>4)){tempTip(s);c.k=k;}
 for(const [o,m,txt] of [[c,E.tipMargin(c),'눈덩이 문턱이 가깝습니다 — 햇빛이 @@%만 줄거나 온실기체가 더 줄면 얼음이 스스로 번져 행성이 얼어붙습니다'],[h,E.tipMargin(h,1),'폭주 온실 문턱이 가깝습니다 — 햇빛이 @@%만 늘거나 온실기체가 더 늘면 수증기가 열을 가둬 바다가 끓습니다']]){if(m==null||o.on)continue;
  if(m<0.03&&!o.w&&s.t>0){o.w=1;logEv(s,'bad',txt.replace('@@',(m*100).toFixed(1)),'tipnear');}else if(m>0.06)o.w=0;}
}
// 문턱까지 남은 햇빛의 비율(0.05 = 5%만 바뀌면 넘어감). 문턱이 아주 멀면 null
E.tipMargin=(o,hot)=>o.S>0&&o.now>0?Math.max(0,(o.S/o.now-1)*(hot?1:-1)):null;
function tipTick(s,lfill,tk){const C=s.cell,N=s.W*s.H,dt=s.dt,T=s.tip,TP=E.TIP;
 const dam=E.damAlive(s);if(s.dam&&!dam&&!s.dam.gone){s.dam.gone=true;s.dam.h={};const dsp=s.species[s.dam.sp];logEv(s,'bad',dsp&&dsp.died>=0?"숲의 신 담이 멸종했습니다 — 티핑포인트를 막아 주던 보호가 끝났습니다":"숲의 신이 이름을 잃었습니다 — 티핑포인트를 막아 주던 보호가 끝났습니다",'damgone');}
 // ① 토양–식생: 식물이 흙을 만들고, 흙이 식물을 키웁니다. 식생이 문턱 아래로 줄면 흙이 씻겨 나갑니다
 const g=dt/TP.soilG,e=dt/TP.soilE;let hm=0,la=0,gr=0;
 for(let c=0;c<N;c++){if(C.ocean[c])continue;const v=lfill[c];/* 잎이 덮은 몫 */let S=C.hum[c];
  S=v>0.03?(S+g*v)/(1+g*v+e*Math.max(0,1-v/TP.soilVc)):S/(1+e);C.hum[c]=S;const ar=C.area[c];hm+=S*ar;la+=ar;if(S>0.4)gr+=ar;}
 s.humMean=la?hm/la:0;const so=T.soil;so.gf=la?gr/la:0;so.peak=Math.max(so.peak*Math.exp(-dt/3e8),so.gf);
 const dwell=so.y==null||s.years-so.y>1e8; // 짧은 출렁임은 상태 전환으로 치지 않습니다
 if(so.state!=='green'&&so.gf>0.25&&(so.state==='none'||(so.gf>0.8*so.peak&&dwell))){if(so.state==='desert'){logEv(s,'good','토양·식생이 되살아났습니다 — 사막화를 되돌렸습니다');}else logEv(s,'tip','티핑포인트: 육지 녹화 — 식물과 토양이 서로를 키우는 체계가 자리 잡았습니다. 풍화가 빨라져 CO₂가 줄고 행성이 식습니다','tip_green');so.state='green';so.y=s.years;}
 else if(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25&&dwell){if(dam)damHold(s,'soil',true);else{so.state='desert';so.y=s.years;so.n++;logEv(s,'tip','티핑포인트: 사막화 — 식생이 무너지자 흙이 씻겨 나가 식물이 다시 자리 잡기 어려워졌습니다','tip_desert');}}
 if(dam&&!(so.state==='green'&&so.gf<0.45*so.peak&&so.peak>0.25))damHold(s,'soil',false);
 // ② 해양 황화: 산소 공급보다 소비(영양분·수온)가 커지면 황산염 환원균이 황화수소를 뿜고, 그것이 산소를 더 빼앗습니다
 s.Tbase+=(s.clim.Ts-s.Tbase)*(1-Math.exp(-dt/5e7));
 const eu=T.eux,sr=s.seaR,D=sr?0.5*sr.nw/Math.max(1e-4,sr.ox):0;eu.D+=(D-eu.D)*Math.min(1,dt/1e6*0.5); // 중간 물에서 생물이 쓰는 산소 ÷ 녹아 드는 산소. 1을 넘으면 산소가 바닥납니다. 산소가 바닥난 퇴적물은 인을 놓아 보내므로, 되먹임은 바다 화학 안에서 저절로 생깁니다(Watson 외 2017)
 if(s.atm.O2<0.006&&eu.armed){eu.armed=false;eu.on=false;} // 산소가 원생누대 수준으로 돌아가면 '무너질 산소 바다'가 더는 없습니다
 if(sr&&sr.fD<0.2&&eu.D<0.8)eu.armed=true; // 깊은 바다까지 산소가 퍼진 뒤에야 '산소 바다'가 무너질 수 있습니다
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
 혼합영양은 에너지를 얻는 비율대로 섞습니다. 다양성은 섀넌 지수 H=-Σp·ln p, 균등도 J=H/ln S. */
E.ROLES={prodP:['광합성 생산자','#7ddc6a'],prodC:['화학합성 생산자','#ffb36b'],mix:['혼합영양','#c9d36b'],dec:['분해자','#b48a6a'],cons:['1차 소비자','#6cc6ff'],top:['포식자(2차 소비자 이상)','#ff6b8a']};
let ecIx=new Int32Array(1024);
E.ecology=function(s){
 const A=s.agents,C=s.cell,n=A.length,M={},ids=[];let tot=0,totB=0,totV=0;const hab={deep:0,shallow:0,land:0};
 if(ecIx.length<s.species.length)ecIx=new Int32Array(s.species.length*2);
 for(let i=0;i<n;i++){const k=A[i].sp;if(!ecIx[k]){ecIx[k]=1;ids.push(k);}}ids.sort((a,b)=>a-b);
 const m0=ids.length,cn=new Uint32Array(m0),cb=new Float64Array(m0),cP=new Float64Array(m0),cC=new Float64Array(m0),cH=new Float64Array(m0),cA=new Float64Array(m0),cS=new Float64Array(m0),cV=new Float64Array(m0);
 for(let i=0;i<m0;i++)ecIx[ids[i]]=i+1;
 for(let i=0;i<n;i++){const a=A[i],Q=a.ph.q,k=ecIx[a.sp]-1,b=Math.max(0.05,a.B)*Q[61],v=b*Q[61]/* 화면에 보일 생물량. 큰 몸은 에너지를 오래 붙들어 두므로, 같은 에너지가 흘러도 더 무겁습니다(대사 이론: Brown 외 2004). 그래서 나무가 지구 생물량의 대부분을 차지합니다(Bar-On 외 2018) */;
  cn[k]++;cb[k]+=b;cP[k]+=b*Q[29];cC[k]+=b*Q[30];cH[k]+=b*Q[31];cA[k]+=b*Q[63];cS[k]+=Q[62];cV[k]+=v;tot++;totB+=b;totV+=v;
  if(!C.ocean[a.c])hab.land+=v;else if(C.elev[a.c]>SHELF)hab.shallow+=v;else hab.deep+=v;}
 const L=[];for(let i=0;i<m0;i++){const id=ids[i],b=cb[i],wH=cH[i]/b;L.push(M[id]={id,n:cn[i],bio:cV[i],w:b,wP:cP[i]/b,wC:cC[i]/b,wH,ag:cA[i]/b,size:Math.pow(10,cS[i]/cn[i]),TL:1+wH,fl:s.species[id].fl||{},dt:s.species[id].dt||0});}
 // 먹이 관계를 (먹이 자리, 양)으로 펴 두고 영양 단계를 되풀이해 풉니다
 const FP=[],FW2=[],FS=new Uint32Array(m0+1);for(let i=0;i<m0;i++){const fl=L[i].fl;for(const k in fl){const q=ecIx[+k]-1;if(q>=0){FP.push(q);FW2.push(fl[k]);}}FS[i+1]=FP.length;}
 for(let it=0;it<8;it++)for(let i=0;i<m0;i++){const m=L[i];let w=m.dt,t=m.dt;for(let k=FS[i],e=FS[i+1];k<e;k++){w+=FW2[k];t+=FW2[k]*L[FP[k]].TL;}
  m.TL=m.wP+m.wC+m.wH*(1+(w>0?t/w:1));} // 영양 단계 = 1 + 실제로 먹은 것들의 영양 단계 평균. 죽은 유기물은 1로 셉니다
 for(let i=0;i<m0;i++)ecIx[ids[i]]=0;
 const links=[];let H=0,mTL=0,xTL=1;const R0=()=>({prodP:0,prodC:0,mix:0,dec:0,cons:0,top:0}),fr=R0(),nr=R0(),fg=R0(),ng=R0();
 for(const m of L){const p=m.n/tot;H-=p*Math.log(p);mTL+=m.TL*m.w/totB;if(m.n>=2&&m.TL>xTL)xTL=m.TL;
  const b=m.wP>=0.5?'prodP':m.wC>=0.5?'prodC':m.wH>=0.5?(m.ag>0.45?(m.TL>=2.5?'top':'cons'):'dec'):'mix';fg[b]+=m.w/totB;ng[b]++;let w=m.dt;for(const k in m.fl)if(M[k])w+=m.fl[k];const det=w>0?m.dt/w:m.ag>0.45?0:1;/* 역할은 실제로 먹은 것으로 정합니다: 절반 넘게 죽은 유기물을 먹으면 분해자 */
  m.role=m.wH>=0.5&&m.wP<0.5&&m.wC<0.5?(det>=0.5?'dec':m.TL>=2.5?'top':'cons'):b;fr[m.role]+=m.bio/totV;nr[m.role]++;m.prey=0;m.preds=0;}
 let fsum=0;for(const m of L)for(const k in m.fl){if(!M[k])continue;links.push([+k,m.id,m.fl[k]]);fsum+=m.fl[k];M[k].preds++;m.prey++;}
 const S=L.length,J=S>1?H/Math.log(S):0;const conn=S>0?links.filter(l=>l[2]>fsum*0.002).length/S:0; // 연결 밀도: 종 하나당 평균 먹이 관계 수
 // 핵심종: 먹이 관계로 이어진 종이 많은데 생물량은 적은 종(사라지면 영향이 몸집보다 큽니다)
 for(const m of L){const deg=m.prey+m.preds;m.key=deg*(m.TL-0.5)/Math.sqrt(Math.max(0.002,m.w/totB));}
 const key=L.filter(m=>m.prey+m.preds>=3).sort((a,b)=>b.key-a.key).slice(0,3).map(m=>m.id);
 // 안정성: 기능 그룹마다 같은 일을 하는 종이 여럿 있을수록(중복성), 고를수록, 먹이 관계가 촘촘할수록 높습니다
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
 if(euk>th)once('euk','진핵세포 출현 — 핵을 가진 복잡한 세포가 퍼졌습니다');
 if(oxy>th)once('oxy','산소 발생형 광합성 생물이 퍼지기 시작했습니다');
 if(s.atm.O2>0.002)once('goe','대산화 사건 — 대기 산소가 2 mbar(지금의 1%)를 넘었습니다','big');
 if(s.atm.O2>0.1)once('o2hi','산소가 현재 지구의 절반 수준(0.1 bar)에 도달했습니다');
 if(pred>th)once('pred','최초의 포식자 등장 — 먹고 먹히는 관계가 시작됐습니다');
 if(sex>th)once('sex','유성생식이 널리 퍼졌습니다');
 if(multi>th)once('multi','다세포 생물 출현','big');
 if(land>th)once('land','생명이 육지로 올라왔습니다','big');
 if(lplant>th)once('lplant','육상 식물이 땅을 덮기 시작했습니다','big');
 if(lanim>=5)once('lanim','동물이 물을 떠나 뭍에 자리 잡았습니다');
 if(big>th)once('big','몸길이 1 m가 넘는 대형 생물 등장');
 if(endo>=5)once('endo','체온을 스스로 조절하는 항온 생물 등장');
 if(smart>=3)once('smart','고도의 신경계를 가진 지적 생명체 출현','big');
 if(s.alive.length>=50)once('div50','종 다양성 50종 돌파');
 if(s.alive.length>=200)once('div200','종 다양성 200종 돌파');
 if(s.clim.ice>0.85)once('snow','눈덩이 행성 — 표면 대부분이 얼어붙었습니다','bad');
 s.recentPeak=Math.max(s.recentPeak*0.995,n);
 if(n<s.recentPeak*0.45&&s.recentPeak>60&&(!s.lastMass||s.t-s.lastMass>60)){s.lastMass=s.t;s.lastMassY=s.years;s.massK=0;s.massPeak=s.recentPeak;logEv(s,'bad','대멸종 — 개체군이 최근 정점의 '+Math.round(n/s.recentPeak*100)+'%로 줄었습니다','mass');s.recentPeak=n;}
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
// 시드 시험: 같은 설정으로 처음 몇 단계를 미리 돌려 봅니다(결정적이라 실제 실행과 같습니다)
E.trySeed=function(cfg,seed,T){const c=Object.assign({},cfg,{sim:Object.assign({},cfg.sim,{seed})});const s=E.init(c);s.noInteract=true;
 for(let i=0;i<T&&!s.over&&(i<10||s.agents.length<E.SEED_OK);i++){E.step(s);if(s.pending){s.pending=null;}}
 return {seed,n:s.agents.length,sp:s.alive.length,t:s.t,dead:s.over?s.over.text:null};};E.SEED_OK=100; // 무리가 이만큼 늘면 자리를 잡은 것으로 봅니다. 여기까지 는 시드는 1억 5천만 년 뒤에도 살아 있었습니다(시드 16개로 확인)
E.seedTicks=tick=>Math.max(30,Math.min(150,Math.floor(3.9e8/tick)));
E.fmtYears=function(y){if(EN){const a=Math.abs(y);if(a<1e4)return Math.round(y).toLocaleString('en-US')+' yr';if(a<1e6){const v=y/1e3;return (Math.abs(v)<100?v.toFixed(1):Math.round(v))+' kyr';}if(a<1e9){const v=y/1e6;return (Math.abs(v)<10?v.toFixed(2):Math.abs(v)<100?v.toFixed(1):Math.round(v))+' Myr';}const v=y/1e9;return (Math.abs(v)<10?v.toFixed(2):v.toFixed(1))+' Gyr';}
 if(y<1e4)return Math.round(y)+'년';if(y<1e8){const v=y/1e4;return (v<10?v.toFixed(1):Math.round(v).toLocaleString())+'만 년';}const v=y/1e8;return (v<10?v.toFixed(2):v<100?v.toFixed(1):Math.round(v))+'억 년';};

window.EVO=E;
})();
