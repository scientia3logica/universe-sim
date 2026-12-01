// 진화 시뮬레이터 엔진 v2: 항성·행성 기후 + 유전체 + 개체군(데메) 생태·진화 + 사건
'use strict';
(function(){
const E = {};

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
const REPRO_D=['세포가 둘로 갈라진다. 작은 생물에게 가장 빠르다','몸 일부가 떨어져 나와 새 개체가 된다','단단한 포자를 퍼뜨린다. 멀리 퍼지고 휴면에 강하다','수컷 없이 암컷 혼자 알을 낳는다','물속에 정자와 알을 뿌린다. 많이 낳지만 물이 있어야 한다','몸 안에서 수정한다. 육지에서도 되고 새끼가 잘 산다','한 몸에 암수가 함께 있어 짝 찾기가 쉽다'];
E.REPRO=REPRO;E.REPRO_D=REPRO_D;
const GENES=[
 {k:'photo',n:'광합성',c:'m',def:.45,share:1,d:'빛으로 양분을 만드는 비중',x:[['pigment','색소 파장이 별빛과 맞아야 효율이 난다'],['depth','깊을수록 빛이 줄어든다'],['oxygenic','산소 발생형이면 효율↑, 대기에 산소가 쌓인다'],['planet.co2','CO₂가 부족하면 광합성이 멈춘다'],['star.mass','어두운 적색왜성일수록 빛이 약하다']]},
 {k:'chemo',n:'화학합성',c:'m',def:.3,share:1,d:'열수구의 수소·황화수소·철을 산화시켜 에너지를 얻는 비중',x:[['depth','깊은 열수구일수록 화학에너지↑'],['planet.volc','화산·지각 활동이 열수구 에너지의 원천'],['star.metal','금속 함량이 높으면 화학 영양분↑']]},
 {k:'hetero',n:'섭취(종속영양)',c:'m',def:.25,share:1,d:'다른 생물이나 사체를 먹어 에너지를 얻는 비중',x:[['aggress','포식성이 높으면 사냥, 낮으면 사체 분해'],['motility','사냥에는 운동성·감각이 필요'],['aerobic','산소 호흡이면 먹이에서 에너지를 더 뽑아낸다']]},
 {k:'oxygenic',n:'광합성 방식',c:'m',opt:['비산소형','산소 발생형'],def:0,d:'비산소형은 황화수소 등을 쓰는 원시 광합성, 산소 발생형은 물을 쪼개 산소를 내놓는 광합성(효율↑)',x:[['planet.o2','대기 산소를 늘린다 → 오존층 → 자외선↓'],['o2tol','자기가 만든 산소에 중독되지 않으려면 내성 필요'],['planet.ch4','산소가 메탄을 파괴해 행성이 식을 수 있다']]},
 {k:'pigment',n:'색소 흡수 파장',c:'m',min:380,max:1100,u:'nm',def:700,d:'광합성 색소가 가장 잘 흡수하는 파장',x:[['star.mass','별의 표면 온도가 빛의 색을 정한다(빈의 법칙)'],['depth','물은 붉은빛·적외선을 먼저 흡수한다'],['habitat','육지에서는 물의 흡수가 없다']]},
 {k:'aerobic',n:'호흡 방식',c:'m',opt:['혐기성','통성 혐기성','호기성'],vals:[0,.55,1],def:0,d:'혐기성은 산소 없이, 통성은 산소가 있으면 쓰고 없으면 안 쓰며, 호기성은 산소로 에너지를 2배 이상 얻는다',x:[['planet.o2','대기 산소가 있어야 이득'],['size','큰 몸은 호기성이 필요'],['o2tol','혐기성에게 산소는 독']]},
 {k:'o2tol',n:'산소 독성 내성',c:'m',def:.15,d:'활성산소를 없애는 효소(SOD·카탈레이스)',x:[['planet.o2','산소가 많을수록 중요'],['aerobic','호기성이면 거의 필요 없다']]},
 {k:'growth',n:'성장 속도',c:'m',def:.6,d:'양분을 빨리 흡수해 빨리 번식하지만 유지비가 크다',x:[['fecund','번식이 잦아진다'],['ttol','둘 다 유지비를 올린다']]},
 {k:'storage',n:'에너지 저장',c:'m',def:.2,d:'지방·녹말로 굶주림을 버티는 능력',x:[['dormancy','함께 혹독한 시기를 버틴다'],['size','큰 몸일수록 저장 공간↑']]},
 {k:'topt',n:'최적 온도',c:'t',min:220,max:400,u:'K',def:315,d:'효소가 가장 잘 작동하는 체온',x:[['ttol','최적에서 벗어나도 버티는 폭'],['thermo','항온성이면 바깥 온도 영향↓'],['depth','깊은 물은 온도가 안정적이고, 열수구 주변은 뜨겁다'],['planet.co2','온실기체가 행성 온도를 정한다']]},
 {k:'ttol',n:'온도 내성 폭',c:'t',min:3,max:60,u:'K',def:20,d:'최적 온도에서 벗어나도 견디는 범위. 넓을수록 유지비가 든다',x:[['topt','최적 온도 주변의 허용 범위'],['planet.tilt','계절이 클수록 넓은 내성이 필요'],['planet.ecc','이심률이 크면 일 년 내 온도 변화↑']]},
 {k:'phopt',n:'최적 pH',c:'t',min:1,max:13,def:7,d:'산성(낮음)~염기성(높음) 중 가장 편한 환경',x:[['planet.ph','바다 pH와 맞아야 한다'],['habitat','육지 토양 pH는 5~9']]},
 {k:'saltopt',n:'최적 염도',c:'t',min:0,max:250,u:'‰',def:35,d:'몸속 삼투압과 맞는 바깥 염도',x:[['planet.salinity','바다 염도와 맞아야 한다'],['habitat','육지·민물은 염도가 낮다(해안은 중간)']]},
 {k:'radres',n:'방사선 내성',c:'t',def:.4,d:'자외선·우주선으로 망가진 DNA를 고치는 능력',x:[['planet.mag','자기장이 약하면 입자 방사선↑'],['planet.o2','산소 → 오존층이 자외선을 막는다'],['depth','물이 자외선을 막는다'],['armor','외피도 자외선을 막는다']]},
 {k:'depth',n:'수심 선호',c:'t',def:.15,d:'0은 수면, 1은 깊은 바닥',x:[['photo','깊을수록 빛↓'],['chemo','깊을수록 화학에너지↑'],['radres','깊을수록 자외선↓'],['topt','깊은 물은 계절 변화가 작다']]},
 {k:'habitat',n:'육상 적응',c:'t',def:0,d:'건조를 막는 표피·호흡 기관. 0은 완전 수생, 1은 완전 육상. 해안은 반쯤 적응해도 살 수 있다',x:[['planet.ocean','육지가 있어야 진출할 수 있다'],['skeleton','육지에서 크려면 골격 필요'],['planet.o2','오존층이 생기면 육상 자외선↓'],['repro','체외수정은 육지에서 실패한다']]},
 {k:'dormancy',n:'휴면 능력',c:'t',def:.3,d:'나쁜 환경에서 대사를 멈추고 버틴다. 대신 성장이 느리다',x:[['repro','포자 생식이면 휴면 능력↑'],['growth','휴면 중엔 성장이 느리다']]},
 {k:'size',n:'몸 크기',c:'b',min:1e-6,max:30,log:1,u:'m',def:1.5e-6,d:'클수록 세대가 길어 진화가 느리다',x:[['multicell','0.1 mm 이상은 다세포성이 필요'],['cell','원핵형은 약 20 µm가 한계'],['aerobic','큰 몸은 산소 호흡이 필요'],['skeleton','육지에서 크면 골격 필요(중력)'],['planet.mass','행성 중력이 강할수록 더 튼튼해야'],['maturity','클수록 세대가 길다']]},
 {k:'cell',n:'세포 구조',c:'b',opt:['원핵형(세균형)','진핵형'],def:0,d:'원핵형은 단순하고 빨리 불어나며, 진핵형은 핵과 세포소기관이 있어 크고 복잡한 몸을 만들 수 있다',x:[['multicell','원핵형은 군체 수준(35%)까지만'],['size','원핵형은 20 µm를 넘기 어렵다'],['growth','원핵형이 더 빨리 증식한다']]},
 {k:'multicell',n:'다세포성',c:'b',def:0,d:'세포가 모여 역할을 나누는 정도',x:[['cell','진핵형이어야 진짜 다세포가 가능'],['size','큰 몸의 전제'],['neural','신경계의 전제']]},
 {k:'skeleton',n:'골격',c:'b',opt:['없음','정수압 골격','외골격','내골격'],vals:[0,.22,.5,.9],def:0,d:'정수압 골격은 물주머니(지렁이), 외골격은 껍데기 갑옷(곤충·게), 내골격은 뼈(척추동물)',x:[['size','육지 대형화의 조건'],['planet.mass','중력↑ → 더 강한 골격 필요'],['armor','외골격은 방어를 겸하지만 1 m 이상은 어렵다']]},
 {k:'armor',n:'외피·껍질',c:'b',def:.1,d:'세포벽·껍데기·갑옷',x:[['aggress','포식자로부터 몸을 지킨다'],['radres','자외선 차단'],['motility','무거우면 비용↑']]},
 {k:'motility',n:'운동성',c:'b',def:.2,d:'편모 → 지느러미 → 다리',x:[['sensing','감각과 함께 사냥·도피 효율↑'],['hetero','포식에 필수'],['symmetry','좌우 대칭과 잘 어울린다']]},
 {k:'sensing',n:'감각 기관',c:'b',def:.05,d:'안점 → 눈. 좋은 서식지를 고르고 사냥·도망에 유리',x:[['neural','정보를 처리할 뇌와 함께 효과적'],['motility','더 좋은 곳으로 이동']]},
 {k:'neural',n:'신경 복잡도',c:'b',def:0,d:'뇌의 크기와 복잡도. 유지비가 매우 크다',x:[['multicell','다세포성만큼만 발현'],['social','무리 생활과 협동 사냥'],['thermo','뇌와 항온성 모두 에너지가 많이 든다']]},
 {k:'thermo',n:'체온 조절',c:'b',opt:['변온','부분 항온','항온'],vals:[0,.5,1],def:0,d:'항온성은 바깥 온도가 변해도 체온을 유지하지만 에너지를 많이 쓴다(1 mm 이상에서만 효과)',x:[['size','1 mm 이상에서만 효과'],['topt','바깥 온도 변화에 둔감해진다'],['planet.tilt','계절이 큰 행성에서 유리']]},
 {k:'symmetry',n:'체형',c:'b',opt:['비대칭','방사 대칭','좌우 대칭'],vals:[.5,0,1],def:2,d:'비대칭(해면), 방사 대칭(해파리·불가사리), 좌우 대칭(앞뒤가 있는 몸)',x:[['motility','좌우 대칭은 한 방향으로 빠르게 움직이기 좋다(모습에 반영)']]},
 {k:'hue',n:'체색',c:'b',min:0,max:360,u:'°',def:28,d:'광합성 색소가 없는 부분의 색',x:[['toxin','독이 있으면 경고색으로 선명해진다'],['camo','위장하면 칙칙해진다']]},
 {k:'repro',n:'생식 방식',c:'r',mask:REPRO,def:1,d:'여러 개를 함께 가질 수 있다. 하나 이상 골라야 한다',x:[['planet.ocean','체외수정은 물이 필요'],['dormancy','포자는 휴면을 돕는다'],['social','유성생식은 밀집 시 질병에 강하다'],['mutrate','유성생식은 좋은 변이를 합친다']]},
 {k:'fecund',n:'한 번에 낳는 자손 수',c:'r',min:1,max:10000,log:1,def:2,d:'많이 낳으면 번식은 잦지만 새끼 대부분이 죽는다(r 전략)',x:[['parental','많이 낳으면 돌보기 어렵다'],['growth','번식 빈도↑']]},
 {k:'parental',n:'양육 투자',c:'r',def:0,d:'자손에게 더 많은 에너지를 주고 생존율을 높인다(K 전략)',x:[['fecund','적게 낳고 잘 키우는 전략'],['repro','체내수정과 잘 어울린다']]},
 {k:'maturity',n:'성숙 속도',c:'r',def:.5,d:'빨리 어른이 될수록 세대가 짧아져 진화가 빨라진다',x:[['size','몸이 클수록 세대가 길다'],['mutrate','세대 수 × 돌연변이율 = 진화 속도']]},
 {k:'mutrate',n:'돌연변이율',c:'r',min:1e-11,max:1e-6,log:1,u:'/염기',def:1e-8,d:'세대당 염기 하나가 바뀔 확률',x:[['maturity','세대가 짧을수록 변이가 빨리 쌓인다'],['radres','너무 높으면 해로운 변이가 쌓인다']]},
 {k:'dispersal',n:'확산 능력',c:'r',def:.3,d:'포자·유충·씨앗을 멀리 퍼뜨리는 능력',x:[['repro','포자로 더 멀리 퍼진다'],['motility','운동성과 별개로 자손을 퍼뜨린다']]},
 {k:'aggress',n:'포식성',c:'e',def:0,d:'살아 있는 생물을 사냥하는 성향',x:[['hetero','섭취 비중이 있어야 의미가 있다'],['motility','사냥 능력'],['social','무리 사냥으로 큰 먹이도 잡는다']]},
 {k:'social',n:'사회성',c:'e',def:0,d:'무리를 지어 함께 방어하고 사냥한다',x:[['neural','협동에는 뇌가 필요'],['aggress','무리 사냥'],['repro','밀집하면 질병↑ — 유성생식이 막아 준다']]},
 {k:'toxin',n:'독·화학 방어',c:'e',def:0,d:'먹히면 포식자에게 해를 준다',x:[['hue','경고색'],['aggress','포식자를 쫓아낸다']]},
 {k:'camo',n:'위장',c:'e',def:0,d:'주변과 비슷해져 포식자 눈을 피한다',x:[['sensing','상대의 감각을 속인다'],['hue','몸 색이 칙칙해진다']]},
 {k:'symbio',n:'공생 성향',c:'e',def:.2,d:'영양 방식이 다른 이웃과 물질을 주고받아 이익을 본다',x:[['photo','영양 방식이 다른 이웃이 있어야 이익']]},
];
const NG=GENES.length, GI={};
GENES.forEach((g,i)=>{g.i=i;if(g.min==null){g.min=0;g.max=1;}GI[g.k]=i;g.type=g.opt?'opt':g.mask?'mask':'cont';});
E.GENES=GENES;E.NG=NG;E.GI=GI;
E.CATS={m:'대사·생화학',t:'환경 내성',b:'신체 구조',r:'생식·생활사',e:'행동·생태'};
const SHARE=[GI.photo,GI.chemo,GI.hetero];E.SHARE=SHARE;

// 정규화 값(0..1) ↔ 실제 값. opt는 선택 번호, mask는 비트 묶음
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
E.fromDNA=function(str){const s=(str||'').toUpperCase().replace(/[^ACGT]/g,'');if(s.length<NG*4)return null;const g=new Float32Array(NG);for(let i=0;i<NG;i++){let q=0;for(let j=0;j<4;j++)q=q*4+BASES.indexOf(s[i*4+j]);g[i]=q/255;}return normShare(g);};

/* ---------- 항성 ---------- */
E.starBase=function(M){
 let L=M<0.43?0.23*Math.pow(M,2.3):M<2?Math.pow(M,4):1.4*Math.pow(M,3.5);
 const R=M<1?Math.pow(M,0.8):Math.pow(M,0.57);
 const T=5778*Math.pow(L/(R*R),0.25);
 const tau=10*M/L;
 return {L,R,T,tau};
};
E.specType=function(T){const t=[[30000,'O'],[10000,'B'],[7500,'A'],[6000,'F'],[5200,'G'],[3700,'K'],[0,'M']];for(const[x,c]of t)if(T>=x){
 const r={O:[30000,50000],B:[10000,30000],A:[7500,10000],F:[6000,7500],G:[5200,6000],K:[3700,5200],M:[2300,3700]}[c];
 return c+clamp(Math.round(9*(r[1]-T)/(r[1]-r[0])),0,9)+'V';}return 'M9V';};
E.flareAuto=M=>M<0.35?0.85:M<0.6?0.55:M<0.85?0.25:0.08;
E.starAt=function(base,age){
 const f=age/base.tau;
 if(f<=1)return {L:base.L*(0.72+0.56*f),T:base.T*(0.985+0.03*f),R:base.R*(0.9+0.25*f),phase:'주계열',f};
 if(f<=1.12){const x=(f-1)/0.12;return {L:base.L*1.3*Math.pow(1500,x*x),T:lerp(base.T,3300,Math.min(1,x*1.6)),R:base.R*1.15*Math.pow(base.L>5?60:200,x),phase:x<0.25?'준거성':'적색거성',f};}
 return {L:0.0008*Math.pow(base.L,0.2),T:16000,R:0.012,phase:'백색왜성',f};
};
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

/* ---------- 행성 기후 ---------- */
E.boilT=P=>1/(1/373.15-Math.log(Math.max(P,1e-4))/4890);
E.planetBasic=function(p){const R=Math.pow(p.mass,0.28);const g=p.mass/(R*R);const vesc=11.2*Math.sqrt(p.mass/R);return {R,g,vesc};};
E.globalClimate=function(o){
 const sq=Math.min(1,Math.sqrt(o.P));
 const tau=0.5*Math.sqrt(o.P)+sq*(0.34*Math.log2(1+o.pCO2/4e-4)+0.08*Math.log2(1+o.pCH4/2e-6))+0.9*Math.log2(1+(o.pH2O||0));
 const S=o.S*(o.dust||1);
 const Teq0=278.6*Math.pow(Math.max(S,1e-6),0.25)/Math.pow(1-o.ecc*o.ecc,1/8);
 let Ts=Teq0,A=0.3,ice=0;const land=1-o.ocean;
 for(let it=0;it<12;it++){
  const x=clamp((Ts+12-263)/40,0,1);ice=1-Math.sqrt(x);
  A=o.cloud*0.4+(1-o.cloud)*((o.ocean*0.07+land*0.25)*(1-ice)+ice*0.62);
  const nT=Teq0*Math.pow(1-A,0.25)*Math.pow(1+0.75*tau,0.25);
  Ts=Ts*0.5+nT*0.5;
 }
 return {Ts,A,tau,ice,Teq:Teq0*Math.pow(1-A,0.25)};
};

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
 p.ttol=V.ttol+p.thermo*28;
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
 p.cost=(0.034+0.024*V.armor+[0,0.008,0.024,0.02][skel]+0.028*V.motility+0.02*V.sensing+0.07*Math.pow(p.neural,1.5)+0.05*p.thermo
  +0.022*V.toxin+0.012*V.camo+0.014*V.social+0.02*V.parental+0.01*V.o2tol+0.014*V.radres+0.008*V.storage
  +0.012*p.multi+0.016*(V.ttol/60)+0.026*V.growth+0.008*V.dispersal+0.004*V.oxygenic+(aer===1?0.006:0)+(p.euk?0.008:0)
  +0.004*popc(m)+(p.sex?0.012:0)+(p.int?0.01:0)+0.5*p.mDef+0.006)*fK;
 p.gain=0.55+0.9*V.growth+(p.euk?0:0.08);
 p.gainMul=p.gain*(1-0.25*p.dorm);
 p.Bmax=2.6+5*V.storage+1.5*p.multi;
 p.pig=Math.round((V.pigment-380)/720*255);p.zi=Math.round(V.depth*(ZL-1));
 const genY=0.008*Math.pow(V.size/1e-6,0.25)*Math.pow(10,1-2*V.maturity);
 p.genY=genY;
 const gpt=s.cfg.tick/genY;
 p.sigma=0.036*Math.sqrt(V.mutrate/1e-8)*clamp(Math.log10(gpt+1)/9,0.15,1.3)*s.cfg.evo;
 p.mutLoad=Math.max(0,Math.log10(V.mutrate/1e-7))*0.03;
 let rep=0.1+0.32*V.growth+0.14*Math.log10(V.fecund)/4;
 if(p.fis)rep+=V.size<1e-4?0.1:-0.05;
 if(p.bud)rep+=0.04;
 if(p.multi>0.5&&!p.bud&&!p.parth&&!p.sex)rep*=0.5;
 p.repro=clamp(rep,0.02,0.9);
 p.infant=0.32*Math.log10(V.fecund)/4*(1-V.parental)*(p.int?0.6:1);
 p.offFrac=0.4+0.15*V.parental;
 p.pred=p.wH*V.aggress;
 p.atk=p.pred*(0.45+0.6*V.motility+0.45*V.sensing+0.5*p.neural)*(1+0.3*p.multi);
 p.def=0.5*V.armor+(skel===2?0.25:0)+0.6*V.toxin+0.45*V.camo+0.35*V.motility*V.sensing+0.25*V.social+0.15*p.dorm+0.3*p.neural;
 p.move=0.02+0.28*V.motility;
 p.detr=p.wH*(1-0.7*V.aggress);
 p.disease=p.sex?0.2:1;
 return p;
}
E.pheno=pheno;

/* ---------- 환경 스트레스 ---------- */
const SNAMES={hab:'서식지(물/뭍) 불일치',temp:'온도',ph:'pH',salt:'염도',rad:'방사선·자외선',oxy:'산소 독성',o2need:'산소 부족(큰 몸)',grav:'중력(골격 부족)',size:'몸 크기에 비해 세포 구조 부족',anox:'바다 산소 결핍'};
E.SNAMES=SNAMES;
function stressAt(p,s,c,parts){
 const V=p.V,C=s.cell;
 const ocean=C.ocean[c]===1;
 let S=0,v;
 const coast=!ocean&&C.coast[c]&&!s.evap;
 v=ocean?Math.max(0,V.habitat-0.5)*2.6:Math.max(0,(coast?0.22:0.55)-V.habitat)*3.2;S+=v;if(parts)parts.hab=v;
 let T,rng;
 if(ocean){T=lerp(C.T[c],C.Tdeep[c],V.depth);rng=C.rng[c]*0.4*(1-0.85*V.depth);}else{T=C.T[c];rng=C.rng[c];}
 v=Math.max(0,Math.abs(T-V.topt)+0.35*rng-p.ttol)/9;
 if(!ocean&&T>s.clim.Tb)v+=4;
 if(T>420)v+=(T-420)/10;
 S+=v;if(parts)parts.temp=v;
 const pH=ocean?s.p.ph-0.8*s.fx.acid:C.soil[c];
 v=Math.max(0,Math.abs(pH-V.phopt)-1.4)/1.3;S+=v;if(parts)parts.ph=v;
 const sal=ocean?s.p.salinity:coast?s.p.salinity*0.5:2;const win=12+0.35*V.saltopt;
 v=Math.max(0,Math.abs(sal-V.saltopt)-win)/win*1.2;S+=v;if(parts)parts.salt=v;
 const uv=s.rad.uv*(ocean?Math.exp(-5*(0.12+V.depth)):1)*(1-0.4*V.armor);
 const part=s.rad.part*(ocean?0.25:1);
 v=Math.max(0,uv+part-V.radres*1.5-0.12)*1.1;S+=v;if(parts)parts.rad=v;
 const tolA=p.aerT===2?1:p.aerT===1?0.6:0;
 v=s.rad.o2s*(1-V.o2tol)*(1-tolA)*1.6;S+=v;if(parts)parts.oxy=v;
 const need=clamp((p.ls+3.3)/4.3,0,1.2)*(0.35+0.65*Math.max(p.wH,V.motility));
 v=Math.max(0,need-p.aer*s.rad.o2a*1.05)*2.2;S+=v;if(parts)parts.o2need=v;
 v=ocean?0:Math.max(0,(p.ls+2.2)/3*Math.sqrt(s.pb.g)-p.skel-0.25)*1.6;
 if(p.skelT===2)v+=Math.max(0,p.ls+0.5)*1.2; // 외골격의 크기 한계(탈피)
 S+=v;if(parts)parts.grav=v;
 v=p.mDef*2;S+=v;if(parts)parts.size=v;
 if(s.fx.anox>0.01&&ocean&&p.aer>0){v=s.fx.anox*p.aer*(0.4+V.depth)*1.6;S+=v;if(parts)parts.anox=v;}
 S+=p.mutLoad;
 return Math.exp(-S);
}
E.stressAt=stressAt;

/* ---------- 초기화 ---------- */
const HW=768,HH=384;
E.init=function(cfg,opts){
 opts=opts||{};
 const s={cfg:cfg.sim,st:cfg.star,p:Object.assign({},cfg.planet),seedG:cfg.genome};
 s.rng=mulberry(cfg.sim.seed>>>0||1);
 const W=s.W=64,H=s.H=32,N=W*H;
 s.t=0;s.years=0;s.events=[];s.newEv=[];s.ms={};s.hist=[];s.histEvery=5;s.over=null;s.sel=[];
 s.starB=E.starBase(cfg.star.mass);
 s.pb=E.planetBasic(cfg.planet);
 s.atm={N2:Math.max(0,cfg.planet.pres*(1-(cfg.planet.co2+cfg.planet.ch4+cfg.planet.o2)/100)),CO2:cfg.planet.pres*cfg.planet.co2/100,CH4:cfg.planet.pres*cfg.planet.ch4/100,O2:cfg.planet.pres*cfg.planet.o2/100,H2O:0};
 s.live={volc:cfg.planet.volc,mag:cfg.planet.mag,cloud:cfg.planet.cloud};
 // 사건 효과(서서히 사라짐)
 s.fx={dust:0,cold:0,uv:0,mag:0,anox:0,acid:0,heat:0};
 s.flareNow=0;s.evap=false;s.engulfed=false;
 // 지형: 고해상도 높이 → 시뮬 칸은 블록 평균
 const r2=mulberry((cfg.sim.seed>>>0)*7+13);
 const hi=noiseField(HW,HH,r2,[4,8,16,32,64,128]);
 const vent=noiseField(W,H,r2,[6,12,24]);
 const soil=noiseField(W,H,r2,[5,10]);
 const sortedHi=Array.from(hi.filter((_,i)=>i%7===0)).sort((a,b)=>a-b);
 const seaLvl=cfg.planet.ocean>=100?2:cfg.planet.ocean<=0?-1:sortedHi[Math.floor(cfg.planet.ocean/100*(sortedHi.length-1))];
 s.hi={W:HW,H:HH,e:hi,sea:seaLvl};
 const bx=HW/W,by=HH/H;
 const elev=new Float32Array(N);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let sum=0;for(let j=0;j<by;j++)for(let i=0;i<bx;i++)sum+=hi[(y*by+j)*HW+x*bx+i];elev[y*W+x]=sum/(bx*by);}
 const vs=Array.from(vent).sort((a,b)=>a-b);const vThr=vs[Math.floor(N*0.92)],hThr=vs[Math.floor(N*0.975)];
 const C=s.cell={ocean:new Uint8Array(N),elev:new Float32Array(N),chem:new Float32Array(N),soil:new Float32Array(N),T:new Float32Array(N),Tdeep:new Float32Array(N),rng:new Float32Array(N),q:new Float32Array(N),light:new Float32Array(N),ice:new Uint8Array(N),area:new Float32Array(N),capP:new Float32Array(N),coast:new Uint8Array(N),capC:new Float32Array(N),D:new Float32Array(N),lat:new Float32Array(N),lon:new Float32Array(N)};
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
 s.agents=[];s.species=[];s.alive=[];
 s.rad={uv:0,part:0,o2s:0,o2a:0};
 s.starAge=cfg.star.age0;
 updateClimate(s,true);
 s.wNorm=1;s.wNorm=1.2e-4*s.live.volc/Math.max(1e-9,weathF(s));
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
function aqL(s,p){return s.pig.aq[p.pig*ZL+p.zi];}
function ventIR(s,p,c){const ch=s.cell.chem[c];return ch>0.2?ch*0.5*clamp((p.V.pigment-700)/250,0,1)*p.V.depth:0;}
function energyAt(p,s,c){const C=s.cell;const ocean=C.ocean[c];const lp=ocean?C.light[c]*aqL(s,p)*(C.ice[c]?0.15:1)+ventIR(s,p,c):C.light[c]*s.pig.land[p.pig];
 const ch=C.chem[c]*(ocean?0.3+0.7*p.V.depth:0.5);return p.wP*lp+p.wC*ch+p.wH*0.15;}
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
 let eat=main==='p'?(V.oxygenic_i?'물을 쪼개는 광합성으로 양분을 만들고 산소를 내놓는다':'황화수소 같은 물질을 쓰는 원시 광합성으로 양분을 만든다'):main==='c'?'열수구의 화학물질을 산화시켜 에너지를 얻는다':(V.aggress>0.5?'다른 생물을 사냥해 먹는다':'죽은 생물과 유기물을 분해해 먹는다');
 const mix=[['광합성',wP],['화학합성',wC],['섭취',wH]].filter(x=>x[1]>0.2).map(x=>x[0]);
 if(mix.length>1)eat+=` (${mix.join('·')}을 섞어 쓰는 혼합영양)`;
 const traits=[];
 if(V.aerobic_i===2)traits.push('산소 호흡');else if(V.aerobic_i===0)traits.push('산소 없이 사는 혐기성');
 if(V.thermo_i===2&&V.size>1e-3)traits.push('항온성');
 if(V.toxin>0.5)traits.push('독');if(V.camo>0.5)traits.push('위장');if(V.social>0.6)traits.push('무리 생활');if(V.dormancy>0.6)traits.push('휴면 능력');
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
 return {text:`${where}에 사는 크기 약 ${size}의 ${body} 생물. ${eat}.${traits.length?' 특징: '+traits.join(', ')+'.':''} 번식: ${rp.join(', ')}.`,analog:an};
};

function logEv(s,kind,text){const e={t:s.t,y:s.years,kind,text};s.events.push(e);s.newEv.push(e);if(s.events.length>500)s.events.shift();}
E.logEv=logEv;

/* ---------- 기후 갱신 ---------- */
function updateClimate(s){
 const st=s.st,p=s.p,C=s.cell,W=s.W,H=s.H,N=W*H,fx=s.fx;
 s.star=E.starAt(s.starB,s.starAge);
 const star=s.star;
 if(star.phase==='적색거성'&&star.R*0.00465>p.a&&!s.engulfed)s.engulfed=true;
 const S=star.L/(p.a*p.a);s.S=S;
 const P=s.atm.N2+s.atm.CO2+s.atm.CH4+s.atm.O2+s.atm.H2O;s.P=P;
 const dust=1-0.4*fx.dust;
 let gc=E.globalClimate({S,P,pCO2:s.atm.CO2,pCH4:s.atm.CH4,pH2O:s.atm.H2O,cloud:s.live.cloud,ocean:s.evap?0:s.oceanFrac,ecc:p.ecc,dust});
 const Tb=E.boilT(P);
 if(!s.evap&&s.oceanFrac>0.02&&gc.Ts>Tb-5){s.evap=true;s.atm.H2O+=250*s.oceanFrac;for(let c=0;c<N;c++)C.ocean[c]=0;logEv(s,'bad','폭주 온실 효과 — 바다가 모두 끓어 증발했다');gc=E.globalClimate({S,P:P+s.atm.H2O,pCO2:s.atm.CO2,pCH4:s.atm.CH4,pH2O:s.atm.H2O,cloud:s.live.cloud,ocean:0,ecc:p.ecc,dust});}
 const toff=-14*fx.dust-9*fx.cold+6*fx.heat;
 s.clim={Ts:gc.Ts+toff,A:gc.A,tau:gc.tau,ice:gc.ice,Teq:gc.Teq,Tb,TsBase:gc.Ts};
 const lock=p.lock>0.5;const tilt=p.tilt*Math.PI/180;
 const sqP=Math.sqrt(P);
 const ft=lock?1/(1+1.4*sqP):1/(1+0.55*sqP);const fs=1/(1+0.3*sqP);
 const diurnal=lock?0:7*Math.sqrt(p.rot/24)/(1+sqP);
 if(!s._q||s._qk!==p.tilt+'|'+p.ecc+'|'+lock){
  const qm=new Float32Array(H),qx=new Float32Array(H),qn=new Float32Array(H);
  if(!lock)for(let y=0;y<H;y++){const phi=(90-(y+0.5)/H*180)*Math.PI/180;let sum=0,mx=0,mn=1e9;
   for(let k=0;k<24;k++){const L=k/24*2*Math.PI;const dec=Math.asin(Math.sin(tilt)*Math.sin(L));const ef=Math.pow(1+p.ecc*Math.cos(L),2)/Math.pow(1-p.ecc*p.ecc,2);
    const x=-Math.tan(phi)*Math.tan(dec);const h0=x>=1?0:x<=-1?Math.PI:Math.acos(x);
    const Q=ef/Math.PI*(h0*Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.sin(h0))*4;
    sum+=Q;if(Q>mx)mx=Q;if(Q<mn)mn=Q;}
   qm[y]=sum/24;qx[y]=mx;qn[y]=Math.max(0,mn);}
  let m4=0,at=0;
  for(let c=0;c<N;c++){let q;
   if(lock){const la=C.lat[c]*Math.PI/180,lo=C.lon[c]*Math.PI/180;const cz=Math.cos(la)*Math.cos(lo);q=cz>0?4*cz:0;}
   else q=qm[Math.floor(c/W)];
   C.q[c]=q;m4+=Math.pow(q,0.25)*C.area[c];at+=C.area[c];}
  s._q={qx,qn,m4:m4/at};s._qk=p.tilt+'|'+p.ecc+'|'+lock;
 }
 const {qx,qn,m4}=s._q;
 const Ts=s.clim.Ts;let minOT=1e9;
 const trans=Math.exp(-0.15*Math.pow(P,0.7))*(1-0.3*s.live.cloud)*(1-0.6*fx.dust);
 s.rad.trans=trans;
 for(let c=0;c<N;c++){const y=Math.floor(c/W);
  let T=Ts+(Ts*Math.pow(C.q[c],0.25)-Ts*m4)*ft;
  const el=C.elev[c]>0?C.elev[c]:0;T-=6.5*el;
  C.T[c]=T;
  let r=lock?0:Ts*(Math.pow(qx[y],0.25)-Math.pow(qn[y],0.25))*ft*fs;
  r+=diurnal+p.ecc*40*fs;C.rng[c]=r;
  C.ice[c]=(C.ocean[c]&&T<271)?1:0;
  if(C.ocean[c]&&T<minOT)minOT=T;
  const x=S*C.q[c]*trans;C.light[c]=x/(0.35+x)*1.35;
 }
 const deepBase=s.evap?0:Math.max(274,Math.min(Ts,(minOT<1e8?minOT:Ts)+3));
 for(let c=0;c<N;c++)C.Tdeep[c]=deepBase+48*Math.min(1.6,C.chem[c])*s.live.volc/1.2;
 const uvTop=S*(E.uvRel(star.T)+(st.flare+s.flareNow)*0.9);
 const oz=6*Math.pow(Math.max(0,s.atm.O2)/0.21,0.3)*(1-0.85*fx.uv);
 s.rad.uv=Math.min(40,uvTop*Math.exp(-oz)*Math.exp(-0.25*sqP)*(1+2*fx.uv));
 const mshield=1-Math.exp(-1.5*s.live.mag*(1-0.9*fx.mag));
 s.rad.part=(0.25+(st.flare+s.flareNow)*1.4+3*fx.uv)*Math.sqrt(S)*(1-mshield)*Math.exp(-0.6*sqP);
 s.rad.o2s=Math.min(1,s.atm.O2/0.08);
 s.rad.o2a=s.atm.O2/(s.atm.O2+0.004);
 s.rad.mshield=mshield;
 s.pig=E.pigTables(star.T);
 for(let c=0;c<N;c++){C.capP[c]=(C.light[c]*0.5*(C.ocean[c]&&C.ice[c]?0.15:1)+(C.ocean[c]&&C.chem[c]>0.2?C.chem[c]*0.08:0))*C.area[c];C.capC[c]=C.chem[c]*0.55*C.area[c]*s.live.volc/1.2;}
}
E.updateClimate=updateClimate;

/* ---------- 한 단계 ---------- */
let head=null,nxt=null,sumP=null,sumC=null,sumH=null;const tmp=[];
E.step=function(s){
 if(s.over)return;
 const C=s.cell,W=s.W,H=s.H,N=W*H,A=s.agents,n=A.length,r=s.rng,tk=s.cfg.tick/1e6;
 if(!head||head.length!==N){head=new Int32Array(N);sumP=new Float32Array(N);sumC=new Float32Array(N);sumH=new Float32Array(N);}
 if(!nxt||nxt.length<n)nxt=new Int32Array(Math.max(n*2,1024));
 head.fill(-1);sumP.fill(0);sumC.fill(0);sumH.fill(0);
 for(let i=0;i<n;i++){const c=A[i].c;nxt[i]=head[c];head[c]=i;}
 const co2f=s.atm.CO2/(s.atm.CO2+3e-4);
 const o2a=s.rad.o2a;
 // 인공 선택: 계통 평균
 const selM={};if(s.sel.length){for(const se of s.sel){se._s=0;se._n=0;}for(const a of A)if(a.sel>=0){const se=s.sel[a.sel];if(se&&se.on){se._s+=a.g[se.gi];se._n++;}}for(const se of s.sel)if(se._n){se.mean=se._s/se._n;selM[se.id]=se;}}
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,c=a.c,ocean=C.ocean[c];
  a.via=stressAt(p,s,c,null);
  const lp=ocean?C.light[c]*aqL(s,p)*(C.ice[c]?0.15:1)+ventIR(s,p,c):C.light[c]*s.pig.land[p.pig];
  a.dp=a.B*p.wP*lp*p.gainMul*0.7;
  a.dc=a.B*p.wC*(ocean?0.3+0.7*p.V.depth:0.5)*p.gainMul*0.7*(C.chem[c]>0?1:0);
  a.dh=a.B*p.detr*p.gainMul*0.5;
  sumP[c]+=a.dp;sumC[c]+=a.dc;sumH[c]+=a.dh;}
 let gP=0,gPox=0,gCan=0,gAer=0,gTot=0;
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,c=a.c,V=p.V;
  const ap=a.dp>0?a.dp*Math.min(1,C.capP[c]/sumP[c]):0;
  const ac=a.dc>0?a.dc*Math.min(1,C.capC[c]/sumC[c]):0;
  const ah=a.dh>0?a.dh*Math.min(1,C.D[c]*0.6/sumH[c]):0;
  const effP=(0.55+0.45*V.oxygenic)*co2f;
  const aerF=p.aerT===2?0.2+2.2*o2a:p.aerT===1?Math.max(1,0.75*(0.2+2.2*o2a)):1;
  let sym=1;if(V.symbio>0.05){let j=head[c],k=0;while(j>=0&&k<6){const b=A[j];if(b.sp!==a.sp){const q=b.ph;if(Math.abs(q.wP-p.wP)+Math.abs(q.wH-p.wH)>0.8){sym=1+0.3*V.symbio;break;}}j=nxt[j];k++;}}
  let selF=1;if(a.sel>=0&&selM[a.sel]){const se=selM[a.sel];selF=clamp(1+se.str*se.dir*(a.g[se.gi]-se.mean)*8,0.35,1.8);}
  const gain=(ap*effP+ac*0.9+ah*0.8)*a.via*aerF*sym*selF;
  const stressed=a.via<0.5?1:0;
  const cost=p.cost*a.B*(1-0.45*p.dorm*stressed);
  const leak=0.02*a.B;
  a.B+=gain-cost-leak;if(a.B>p.Bmax)a.B=p.Bmax;
  C.D[c]+=leak-ah;if(C.D[c]<0)C.D[c]=0;
  gP+=ap*effP*a.via;gPox+=ap*effP*a.via*V.oxygenic;gCan+=ac*a.via*(p.aerT===0?1:0.3);gAer+=gain*p.aer*o2a;gTot+=gain;
 }
 // 포식
 for(let c=0;c<N;c++){let j=head[c];if(j<0||nxt[j]<0)continue;tmp.length=0;while(j>=0){tmp.push(j);j=nxt[j];}
  const m=tmp.length;
  for(let u=0;u<m;u++){const a=A[tmp[u]];const p=a.ph;if(p.pred<0.08||a.B<0.15)continue;
   const b=A[tmp[(u+1+Math.floor(r()*(m-1)))%m]];if(b===a||b.B<0.1)continue;
   if(b.sp===a.sp&&r()>0.05)continue;
   const sr=Math.log10(b.ph.V.size/p.V.size);
   const packs=p.V.social>0.4?0.6*p.V.social:0;
   if(sr>1+packs*1.5)continue;
   const def=b.ph.def+Math.max(0,sr)*0.5-Math.max(0,-sr)*0.08;
   const pr=0.62/(1+Math.exp(-(p.atk*(1+packs)-def)*5));
   if(r()<pr){const take=Math.min(b.B*0.6,a.B*0.8);b.B-=take;const aerF=p.aerT===2?0.2+2.2*o2a:p.aerT===1?Math.max(1,0.75*(0.2+2.2*o2a)):1;a.B+=take*0.38*Math.min(1.6,aerF)-take*b.ph.V.toxin*0.5;C.D[c]+=take*0.2;gTot+=take*0.38;
    if(a.sp!==b.sp){const sa=s.species[a.sp],sb=s.species[b.sp];sa.eats[b.sp]=(sa.eats[b.sp]||0)+1;sb.eatenBy[a.sp]=(sb.eatenBy[a.sp]||0)+1;}}
  }}
 // 사망·번식·이동
 const cap=s.cfg.cap;const capF=n>cap*0.8?Math.pow(Math.max(0,(cap-n)/(cap*0.2)),2):1;
 const out=[];const born=[];const dead={};
 for(let i=0;i<n;i++){const a=A[i],p=a.ph,V=p.V;
  let die=a.B<0.08;
  if(!die&&r()<(1-a.via)*0.22*(1-0.6*p.dorm))die=true;
  if(!die&&r()<0.002)die=true;
  if(die){C.D[a.c]+=Math.max(0,a.B)*0.6;if(a.via<(a.B<0.08?0.3:0.6)){const parts={};stressAt(p,s,a.c,parts);let best='',bv=0;for(const k in parts)if(parts[k]>bv){bv=parts[k];best=k;}dead[best]=(dead[best]||0)+1;}else dead.energy=(dead.energy||0)+1;continue;}
  let same=0;{let j=head[a.c],k=0;while(j>=0&&k<8){if(A[j].sp===a.sp)same++;j=nxt[j];k++;}}
  if(same>1&&r()<0.012*(same-1)*p.disease)a.B*=0.5;
  // 번식
  if(a.B>1.3&&r()<p.repro*capF){
   let g=null;
   const useSex=p.sexUse>0&&r()<p.sexUse;
   if(useSex){
    const ocean=C.ocean[a.c]||C.coast[a.c];
    if(!(p.ext&&!p.int&&!ocean)){
     let mate=null,j=head[a.c];while(j>=0){const b=A[j];if(b!==a&&b.sp===a.sp&&(p.herm||r()<0.6)){mate=b;break;}j=nxt[j];}
     if(mate){g=new Float32Array(NG);for(let k=0;k<NG;k++)g[k]=r()<0.5?a.g[k]:mate.g[k];mutate(g,p.sigma*0.8,r,s.cfg.evo);}
    }
    if(!g&&p.asex){g=new Float32Array(a.g);mutate(g,p.sigma,r,s.cfg.evo);}
   }else{g=new Float32Array(a.g);mutate(g,p.sigma,r,s.cfg.evo);}
   if(g){
    const off=a.B*p.offFrac;a.B-=off;
    const inf=p.infant*(p.spore&&!C.ocean[a.c]?0.7:1);
    if(r()>inf){
     let c=a.c;const dist=Math.round(p.disp*3*r()+(r()<0.5?1:0));
     if(dist>0){let x=c%W,y=Math.floor(c/W);x=(x+Math.round((r()*2-1)*dist)+W)%W;y=clamp(y+Math.round((r()*2-1)*dist),0,H-1);c=y*W+x;}
     let sp=s.species[a.sp];
     if(gdist(g,sp.ref)>s.cfg.spec)sp=newSpecies(s,sp,g);
     born.push({g,sp,c,B:off,sel:a.sel});
    }
   }
  }
  if(r()<p.move){let best=a.c;
   const tries=V.sensing>0.25?3:1;let bs=V.sensing>0.25?a.via:-1;
   for(let t=0;t<tries;t++){let x=a.c%W,y=Math.floor(a.c/W);x=(x+(r()<0.5?-1:1)*(r()<0.7?1:0)+W)%W;y=clamp(y+(r()<0.5?-1:1)*(r()<0.6?1:0),0,H-1);const cc=y*W+x;
    if(tries===1){best=cc;break;}const v=stressAt(p,s,cc,null)*(0.5+energyAt(p,s,cc));if(v>bs){bs=v;best=cc;}}
   if(best!==a.c){a.c=best;a.jx=r();a.jy=r();}
  }
  out.push(a);
 }
 for(const b of born)out.push({g:b.g,sp:b.sp.id,c:b.c,B:b.B,ph:pheno(b.g,s),jx:r(),jy:r(),via:1,sel:b.sel});
 s.agents=out;
 for(let c=0;c<N;c++)C.D[c]*=0.85;
 s.lastDead=dead;
 countSpecies(s);
 // 대기 화학
 const k=1.4e-6*tk;const at=s.atm;const volc=s.live.volc;
 const dO2=k*1.8*(0.35*gPox-0.08*gAer)-2.5e-5*volc*tk*Math.min(1,at.O2/0.002)-1e-4*Math.min(1,tk)*at.O2;
 at.O2=Math.max(0,at.O2+dO2);
 const weath=tk*weathF(s)*(s.evap?0.05:1);
 const dCO2=1.2e-4*volc*tk-weath-k*0.35*gP+k*0.18*gTot;
 at.CO2=Math.max(1e-7,at.CO2+clamp(dCO2,-at.CO2*0.3,0.05));
 at.CH4=Math.max(0,at.CH4+k*0.25*gCan-at.CH4*Math.min(0.9,(0.01+0.6*o2a)*Math.min(1,tk*5)));
 const esc=2.5e-6*tk*(0.2*E.uvRel(s.star.T)+s.st.flare*2)*(1-s.rad.mshield)/s.pb.g*Math.sqrt(s.S);
 at.N2=Math.max(0,at.N2-esc*at.N2*10);at.CO2=Math.max(1e-7,at.CO2-esc*at.CO2*10);
 // 시간·항성
 s.t++;s.years+=s.cfg.tick;s.starAge+=s.cfg.tick/1e9;
 // 사건 효과 감쇠(실제 시간 기준)
 const fx=s.fx;const dec=(v,tau)=>v*Math.exp(-s.cfg.tick/tau);
 fx.dust=dec(fx.dust,1.5e6);fx.cold=dec(fx.cold,4e6);fx.uv=dec(fx.uv,4e5);fx.mag=dec(fx.mag,6e5);fx.anox=dec(fx.anox,2e6);fx.acid=dec(fx.acid,3e6);fx.heat=dec(fx.heat,3e6);
 for(const kk in fx)if(fx[kk]<0.005)fx[kk]=0;
 s.flareNow=0;
 naturalEvents(s);
 const active=fx.dust+fx.cold+fx.uv+fx.mag+fx.anox+fx.acid+fx.heat>0;
 if(s.t%4===0||s.flareFlag||active||s._wasActive){const ph0=s.star.phase;updateClimate(s);s.flareFlag=false;if(s.star.phase!==ph0)logEv(s,'star','모항성이 '+s.star.phase+' 단계에 들어섰다');}
 s._wasActive=active;
 if(s.engulfed&&!s.over){s.over={kind:'engulf',text:'적색거성으로 부푼 모항성이 행성을 삼켰다'};logEv(s,'bad',s.over.text);}
 if(s.t%s.histEvery===0)record(s);
 milestones(s);
 if(s.agents.length===0&&!s.over){
  let best='energy',bv=0;for(const kk in dead)if(dead[kk]>bv){bv=dead[kk];best=kk;}
  s.over={kind:'extinct',cause:best,text:'모든 생명이 사라졌다 — 마지막 주요 사인: '+(best==='energy'?'에너지(먹이·빛·화학물질) 부족':SNAMES[best])};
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
  if(G.opt){if(r()<0.01*evo){const n=G.opt.length;let k=Math.floor(r()*n);g[i]=k/(n-1);}continue;}
  if(G.mask){if(r()<0.012*evo){let m=toReal(i,g[i])^(1<<Math.floor(r()*7));if(!m)m=1;g[i]=m/255;}continue;}
  if(r()<0.3)g[i]+=gauss(r)*sig;}
 if(r()<0.025*evo){const i=Math.floor(r()*NG);if(GENES[i].type==='cont')g[i]+=gauss(r)*Math.max(0.08,sig*5);}
 for(let i=0;i<NG;i++)if(GENES[i].type==='cont')g[i]=clamp(g[i],0,1);
 normShare(g);
}
function weathF(s){return s.wNorm*Math.pow(Math.max(s.atm.CO2,1e-7)/4e-4,0.3)*Math.exp(clamp((s.clim.Ts-288)/13,-8,4))*Math.max(0.05,(1-s.oceanFrac)/0.3);}

/* ---------- 사건 ---------- */
function killWhere(s,pf){const out=[];let k=0;for(const a of s.agents){if(s.rng()<pf(a)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}const n=s.agents.length;s.agents=out;countSpecies(s);return n?k/n:0;}
const pct=x=>Math.round(x*100)+'%';
const EV={
 impact:{n:'소행성 대충돌',d:'생물 상당수 소멸, 몇 백만 년간 먼지 겨울',kind:'bad',rate:s=>s.cfg.impact,
  run(s,man){const frac=man?0.5+s.rng()*0.3:0.3+s.rng()*0.5;const k=killWhere(s,a=>frac*(0.6+0.25*clamp((a.ph.ls+2)/3,0,1.5)+(s.cell.ocean[a.c]?0:0.15))*(1-0.5*a.ph.dorm)*(s.cell.ocean[a.c]?1-0.5*a.ph.V.depth:1));
   s.fx.dust=Math.min(1,s.fx.dust+0.8);s.atm.CO2+=0.002;return '소행성 대충돌 — 개체군 '+pct(k)+' 소멸, 먼지가 햇빛을 가린다';}},
 basalt:{n:'범람 현무암 분출',d:'수십만 년 이어지는 대분화. CO₂ 급증 → 온난화, 바다 산성화',kind:'bad',rate:s=>0.08*s.live.volc,
  run(s){s.atm.CO2+=0.006*s.P+0.002;s.fx.acid=Math.min(1,s.fx.acid+0.8);s.fx.dust=Math.min(1,s.fx.dust+0.25);s.fx.heat=Math.min(1,s.fx.heat+0.5);return '범람 현무암 분출 — 이산화탄소가 쏟아지고 바다가 산성화된다';}},
 methane:{n:'메탄 하이드레이트 분출',d:'해저 얼음 속 메탄이 한꺼번에 풀려 급격한 온난화',kind:'bad',rate:s=>s.oceanFrac>0.1&&!s.evap?0.06:0,
  run(s){s.atm.CH4+=0.002*s.P;s.fx.heat=Math.min(1,s.fx.heat+0.6);return '메탄 하이드레이트 분출 — 강력한 온실기체 메탄이 대기로 솟구쳤다';}},
 grb:{n:'감마선 폭발',d:'수천 광년 거리의 감마선 폭발이 오존층을 파괴',kind:'bad',rate:()=>0.04,
  run(s){s.fx.uv=1;updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.7);return '감마선 폭발 — 오존층이 찢겨 자외선이 쏟아진다(개체군 '+pct(k)+' 소멸)';}},
 supernova:{n:'근접 초신성',d:'가까운 별의 폭발로 우주선·자외선 급증',kind:'bad',rate:()=>0.05,
  run(s){s.fx.uv=Math.max(s.fx.uv,0.6);s.fx.mag=Math.max(s.fx.mag,0.3);updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.5);return '근접 초신성 폭발 — 하늘이 몇 달간 밝게 빛나고 방사선이 늘었다(개체군 '+pct(k)+' 소멸)';}},
 reversal:{n:'자기장 역전',d:'자기장이 잠시 약해져 방사선 증가',kind:'event',rate:s=>s.live.mag>0.1?0.15:0,
  run(s){s.fx.mag=1;return '자기장 역전 — 자기장이 잠시 약해져 우주 방사선이 늘었다';}},
 iceage:{n:'빙하기(궤도 변화)',d:'자전축·궤도의 주기적 변화로 수백만 년 냉각',kind:'event',rate:s=>s.p.lock>0.5?0:0.15,
  run(s){s.fx.cold=1;return '빙하기 — 궤도 변화로 행성이 식는다';}},
 anoxia:{n:'해양 무산소 사건',d:'깊은 바다의 산소가 사라져 호기성 해양 생물 타격',kind:'bad',rate:s=>s.atm.O2>0.002&&!s.evap?0.1:0,
  run(s){s.fx.anox=1;return '해양 무산소 사건 — 바닷속 산소가 고갈되고 있다';}},
 plague:{n:'전염병 대유행',d:'가장 번성한 종에 병이 번진다. 유성생식 종은 덜 걸린다',kind:'bad',rate:s=>s.agents.length>200?0.15:0,
  run(s,man){let top=null;for(const id of s.alive){const sp=s.species[id];if(!top||sp.n>top.n)top=sp;}if(!top||(!man&&top.n<s.agents.length*0.2))return null;let k=0;for(const a of s.agents)if(a.sp===top.id&&s.rng()<0.75*a.ph.disease+0.1){a.B*=0.25;k++;}return '전염병 대유행 — '+E.spName(top)+' 개체군 '+k+'개가 쓰러졌다';}},
 comet:{n:'혜성 유기물 비',d:'혜성 조각이 유기물과 물을 뿌려 분해자가 번성',kind:'good',rate:()=>0.1,
  run(s){for(let c=0;c<s.W*s.H;c++)s.cell.D[c]+=0.6*s.cell.area[c];return '혜성 유기물 비 — 하늘에서 유기물이 쏟아졌다';}},
 flare:{n:'초거대 플레어',d:'모항성의 순간적인 자외선·입자 폭풍',kind:'bad',rate:s=>s.st.flare*0.6,
  run(s){s.flareNow=s.st.flare*4+2;updateClimate(s);const k=killWhere(s,a=>(1-stressAt(a.ph,s,a.c,null))*0.8);s.flareNow=0;updateClimate(s);return '초거대 항성 플레어 — 자외선·입자 폭풍(개체군 '+pct(k)+' 소멸)';}},
 volcano:{n:'초화산 분화',d:'CO₂·메탄 급증 → 온난화, 짧은 화산 겨울',kind:'bad',rate:()=>0,
  run(s){s.atm.CO2+=0.03*s.P+0.01;s.atm.CH4+=0.0005;s.fx.dust=Math.min(1,s.fx.dust+0.3);return '초화산 분화 — 이산화탄소가 대량으로 뿜어져 나왔다';}},
 cool:{n:'온실가스 급감',d:'CO₂·메탄 85% 제거 → 빙하기 유도',kind:'event',rate:()=>0,
  run(s){s.atm.CO2*=0.15;s.atm.CH4*=0.2;return '온실가스 급감 — 행성이 식기 시작한다';}},
 oxygen:{n:'산소 주입',d:'대기에 산소 0.05 bar 추가',kind:'event',rate:()=>0,
  run(s){s.atm.O2+=0.05;return '대기에 산소 0.05 bar 주입';}},
};
E.EV=EV;
E.trigger=function(s,key,manual){const ev=EV[key];const txt=ev.run(s,manual);if(txt)logEv(s,ev.kind,(manual?'[개입] ':'')+txt);updateClimate(s);return txt;};
function naturalEvents(s){
 const m=s.cfg.events==null?1:s.cfg.events;if(m<=0&&s.cfg.impact<=0)return;
 for(const key in EV){const ev=EV[key];let rate=ev.rate(s);if(!rate)continue;if(key!=='impact')rate*=m;
  const p=1-Math.exp(-rate*s.cfg.tick/1e8);if(s.rng()<p){E.trigger(s,key,false);if(s.over)return;}}
}
E.impact=(s,f,man)=>E.trigger(s,'impact',man);

/* ---------- 유전자 조작·인공 선택·이름 ---------- */
E.editSpecies=function(s,spId,g,mode){
 g=normShare(new Float32Array(g));const sp=s.species[spId];const mem=s.agents.filter(a=>a.sp===spId);if(!mem.length)return null;
 let target=sp,list=mem;
 if(mode==='split'){list=mem.filter((_,i)=>i%2===0);target=newSpecies(s,sp,g,(E.spName(sp)+' (조작)').slice(0,40));}
 else{sp.ref=new Float32Array(g);const V=decode(g);sp.desc=E.describe(V);sp.kind=E.kindOf(V);sp.edited=true;}
 for(const a of list){a.g=new Float32Array(g);a.sp=target.id;a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;}
 countSpecies(s);
 logEv(s,'event','[유전자 조작] '+E.spName(sp)+(mode==='split'?' 개체군 '+list.length+'개를 새 종 '+E.spName(target)+'(으)로 분리':' 전체('+list.length+'개)의 유전체를 다시 썼다'));
 return target;
};
E.addSelection=function(s,spId,gi,dir,str){const id=s.sel.length;const se={id,root:spId,gi,dir,str,on:true,mean:0,from:s.years};s.sel.push(se);let k=0;for(const a of s.agents)if(a.sp===spId){a.sel=id;k++;}
 logEv(s,'event',`[인공 선택] ${E.spName(s.species[spId])} 계통에서 '${GENES[gi].n}'이(가) ${dir>0?'높은':'낮은'} 개체군을 우대하기 시작`);return se;};
E.stopSelection=function(s,id){const se=s.sel[id];if(!se)return;se.on=false;logEv(s,'event',`[인공 선택] '${GENES[se.gi].n}' 선택 중지`);};
E.rename=function(s,spId,name){const sp=s.species[spId];const nm=(name||'').trim().slice(0,40);sp.custom=nm||null;};

/* ---------- 기록 ---------- */
function record(s){
 const A=s.agents,n=A.length;const mean=new Float32Array(NG),sd=new Float32Array(NG);
 let bio=0,fP=0,fC=0,fH=0,land=0;
 for(const a of A){bio+=a.B;fP+=a.B*a.ph.wP;fC+=a.B*a.ph.wC;fH+=a.B*a.ph.wH;if(!s.cell.ocean[a.c])land++;for(let i=0;i<NG;i++)mean[i]+=a.g[i];}
 if(n){for(let i=0;i<NG;i++)mean[i]/=n;for(const a of A)for(let i=0;i<NG;i++){const d=a.g[i]-mean[i];sd[i]+=d*d;}for(let i=0;i<NG;i++)sd[i]=Math.sqrt(sd[i]/n);}
 s.hist.push({t:s.t,y:s.years,T:s.clim.Ts,O2:s.atm.O2,CO2:s.atm.CO2,CH4:s.atm.CH4,P:s.P,n,sp:s.alive.length,bio,fP:bio?fP/bio:0,fC:bio?fC/bio:0,fH:bio?fH/bio:0,land:n?land/n:0,mean,sd,L:s.star.L});
 for(const id of s.alive){const sp=s.species[id];sp.h.push(s.years,sp.n);if(sp.h.length>800){const h=[];for(let i=0;i<sp.h.length;i+=4){h.push(sp.h[i],sp.h[i+1]);}sp.h=h;}}
 if(s.hist.length>1200){s.hist=s.hist.filter((_,i)=>i%2===0);s.histEvery*=2;}
}
function milestones(s){
 const m=s.ms;const A=s.agents;if(s.t%5!==0||!A.length)return;
 const once=(k,txt,kind)=>{if(!m[k]){m[k]={t:s.t,y:s.years};logEv(s,kind||'ms',txt);}};
 let multi=0,pred=0,oxy=0,land=0,big=0,smart=0,endo=0,sex=0,euk=0;
 for(const a of A){const p=a.ph,V=p.V;if(p.euk)euk++;if(p.multi>0.5&&V.size>1e-4)multi++;if(p.pred>0.4)pred++;if(p.wP>0.4&&V.oxygenic)oxy++;if(!s.cell.ocean[a.c]&&V.habitat>0.5)land++;if(V.size>1)big++;if(p.neural>0.85&&V.size>0.01)smart++;if(p.thermo>0.6)endo++;if(p.sex)sex++;}
 const n=A.length,th=Math.max(3,n*0.01);
 if(euk>th)once('euk','진핵세포 출현 — 핵을 가진 복잡한 세포가 퍼졌다');
 if(oxy>th)once('oxy','산소 발생형 광합성 생물이 퍼지기 시작했다');
 if(s.atm.O2>0.01)once('goe','대산화 사건 — 대기 산소가 0.01 bar를 넘었다','big');
 if(s.atm.O2>0.1)once('o2hi','산소가 현재 지구의 절반 수준(0.1 bar)에 도달했다');
 if(pred>th)once('pred','최초의 포식자 등장 — 먹고 먹히는 관계가 시작됐다');
 if(sex>th)once('sex','유성생식이 널리 퍼졌다');
 if(multi>th)once('multi','다세포 생물 출현','big');
 if(land>th)once('land','생명이 육지로 올라왔다','big');
 if(big>th)once('big','몸길이 1 m가 넘는 대형 생물 등장');
 if(endo>th)once('endo','체온을 스스로 조절하는 항온 생물 등장');
 if(smart>Math.max(2,th*0.5))once('smart','고도의 신경계를 가진 지적 생명체 출현','big');
 if(s.alive.length>=50)once('div50','종 다양성 50종 돌파');
 if(s.alive.length>=200)once('div200','종 다양성 200종 돌파');
 if(s.clim.ice>0.85)once('snow','눈덩이 행성 — 표면 대부분이 얼어붙었다','bad');
 s.recentPeak=Math.max(s.recentPeak*0.995,n);
 if(n<s.recentPeak*0.45&&s.recentPeak>60&&(!s.lastMass||s.t-s.lastMass>60)){s.lastMass=s.t;logEv(s,'bad','대멸종 — 개체군이 최근 정점의 '+Math.round(n/s.recentPeak*100)+'%로 줄었다');s.recentPeak=n;}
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
 const net=e*0.6*ph.gainMul*via*aerF-ph.cost-0.02;
 let viable=0;for(let c=0;c<N;c++)if(stressAt(ph,s,c,null)>0.5&&energyAt(ph,s,c)>0.05)viable+=C.area[c];
 return {s,ph,best,via,parts,net,energy:e,viable:viable/s.areaTot,place:placeName(s,best)};
};
E.fmtYears=function(y){if(y<1e4)return Math.round(y)+'년';if(y<1e8){const v=y/1e4;return (v<10?v.toFixed(1):Math.round(v).toLocaleString())+'만 년';}const v=y/1e8;return (v<10?v.toFixed(2):v<100?v.toFixed(1):Math.round(v))+'억 년';};

window.EVO=E;
})();
