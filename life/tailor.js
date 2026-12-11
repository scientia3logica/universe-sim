/* 유전체 맞춤: 도우미 버튼(또는 도우미 카드 제목)을 두 번 누르면, 사용자가 글로 적은 생물 모습에 맞춰 유전체를 자동으로 고친다.
   서버·AI 없이 브라우저 안에서 한국어/영어 낱말을 형질 규칙에 대응시킨다. ui.js(또는 ui.en.js) 다음에 불러온다(같은 전역 이름을 쓴다).
   - 설정 화면: 첫 생명 유전체(cfg.genome)를 바꾼다. 도전 과제면 시작 유전체 상한(lock)을 넘지 않는다.
   - 시뮬레이션 화면: 고른 종을 '유전자 직접 편집'과 같은 길로 바꾼다(신의 힘, 도전 과제의 ±10%·한 칸 제한 그대로). */
(function(){
'use strict';
const U=window.EVO_TL;if(!U)return;
const {E,G,GI,NG,$,esc,fmtGene,CH,chEditClamp,spMean,costTag,glossify,openSheet,closeSheet,toast,save,changed,renderStage,goStep,noPower,renderHUD,renderPanel,afterSteps,hlpShow,HLP}=U;
const TL_EN=window.EVO_LANG==='en';
const L=(ko,en)=>TL_EN?en:ko;

/* ---------- 규칙 ----------
   re: 찾을 낱말(소문자로 바꾼 글에서), set: 형질 실제값(또는 현재값→새값 함수), neg: 부정 표현일 때 값(없으면 연속 형질만 뒤집음)
   앞쪽 규칙이 찾은 글자는 지워서 뒤쪽 규칙이 다시 잡지 않는다(예: '냉혈'이 '추위' 규칙에 걸리지 않게). */
const SZ=v=>v; // 몸 크기(m)
const addBits=b=>cur=>((cur|0)|b)&127;
const R=[];
const rule=(ko,en,re,set,o)=>R.push(Object.assign({ko,en,re,set},o||{}));
// 생물 원형(여러 형질을 한꺼번에)
rule('사람 같은 지적 생물','human-like','인간|사람|human(oid)?s?',{size:1.7,cell:1,multicell:0.9,habitat:0.9,dryTol:0.5,skeleton:3,thermo:2,neural:0.9,sensing:0.8,social:0.85,parental:0.85,fecund:1,maturity:0.15,aerobic:2,vasc:2,hetero:1,photo:0,chemo:0,motility:0.7,repro:32,symmetry:2});
rule('공룡형','dinosaur','공룡|dinosaurs?|dino',{size:6,cell:1,multicell:0.9,habitat:0.9,skeleton:3,thermo:1,aerobic:2,vasc:2,hetero:1,photo:0,chemo:0,motility:0.6,repro:32,symmetry:2,fecund:12});
rule('상어형','shark','상어|sharks?',{size:3,cell:1,multicell:0.9,habitat:0,depth:0.3,skeleton:3,aerobic:2,vasc:2,hetero:1,photo:0,chemo:0,aggress:0.9,motility:0.9,sensing:0.8,symmetry:2});
rule('고래형','whale','고래|whales?',{size:18,cell:1,multicell:0.9,habitat:0,depth:0.3,skeleton:3,thermo:2,aerobic:2,vasc:2,hetero:1,photo:0,chemo:0,social:0.7,neural:0.65,parental:0.8,fecund:1,maturity:0.15,motility:0.7,migrate:0.7,symmetry:2});
rule('물고기형','fish','물고기|어류|fish(es)?',{size:0.25,cell:1,multicell:0.85,habitat:0,skeleton:3,aerobic:2,vasc:2,hetero:1,photo:0,chemo:0,motility:0.75,fecund:500,repro:16,symmetry:2});
rule('해파리형','jellyfish','해파리|jelly ?fish',{size:0.15,cell:1,multicell:0.6,habitat:0,depth:0.15,skeleton:1,symmetry:1,toxin:0.75,motility:0.3,hetero:1,photo:0,chemo:0,aggress:0.4});
rule('문어·오징어형','octopus/squid','문어|오징어|octop(us|i)|squids?|cephalopods?',{size:0.6,cell:1,multicell:0.85,habitat:0,depth:0.4,skeleton:0,neural:0.7,sensing:0.85,camo:0.85,motility:0.8,hetero:1,photo:0,chemo:0,aggress:0.6,aerobic:2,vasc:2,symmetry:2});
rule('늑대형','wolf','늑대|wol(f|ves)',{size:1.3,cell:1,multicell:0.9,habitat:0.9,skeleton:3,thermo:2,aerobic:2,vasc:2,hetero:1,photo:0,chemo:0,aggress:0.85,social:0.8,motility:0.85,sensing:0.75,parental:0.6,repro:32,symmetry:2});
rule('개미형','ant','개미|ants?\\b',{size:0.005,cell:1,multicell:0.8,habitat:0.85,skeleton:2,social:0.95,hetero:1,photo:0,chemo:0,motility:0.6,repro:32,symmetry:2});
rule('곤충형','insect','곤충|벌레|절지|insects?|bugs?\\b|arthropods?',{size:0.015,cell:1,multicell:0.8,habitat:0.85,dryTol:0.5,skeleton:2,aerobic:2,vasc:1,hetero:1,photo:0,chemo:0,motility:0.7,fecund:300,repro:32,symmetry:2});
rule('버섯·균류형','fungus','버섯|균류|곰팡이|fung(us|i|al)|mushrooms?|molds?|moulds?',{cell:1,multicell:0.55,size:0.05,hetero:1,photo:0,chemo:0,aggress:0,motility:0,repro:4|8,dormancy:0.7,dispersal:0.85,habitat:0.7,symbio:0.6});
rule('나무형','tree','나무|trees?\\b',{photo:1,chemo:0,hetero:0,oxygenic:1,pigment:670,cell:1,multicell:0.9,size:10,skeleton:3,habitat:0.9,aerobic:2,vasc:2,motility:0,dispersal:0.7,repro:4|32,fecund:1000,maturity:0.15});
rule('이끼형','moss','이끼|moss(es)?',{photo:1,chemo:0,hetero:0,oxygenic:1,pigment:670,cell:1,multicell:0.7,size:0.01,habitat:0.75,dryTol:0.8,dormancy:0.6,motility:0,repro:4});
rule('플랑크톤형','plankton','플랑크톤|plankton',{size:2e-5,depth:0.05,habitat:0,dispersal:0.7,motility:0.25});
rule('미생물형','microbe','미생물|세균|박테리아|microb(e|es|ial)|bacteri(a|um|al)|germs?',{size:2e-6,cell:0,multicell:0,neural:0,skeleton:0,thermo:0,vasc:0,repro:1});
// 영양 방식
rule('열수구 화학합성','hydrothermal vent','열수구|심해 ?분출|hydrothermal|(deep[- ]sea )?vents?\\b',{chemo:0.85,photo:0.02,hetero:0.13,depth:0.85,topt:340});
rule('화학합성','chemosynthesis','화학 ?합성|chemosynth\\w*',{chemo:0.85,photo:0.03,hetero:0.12});
rule('광합성 생산자','photosynthesis','광합성|식물|녹조|photosynth\\w*|plants?\\b|algae|algal',{photo:0.92,chemo:0.02,hetero:0.06,oxygenic:1,motility:0.05,aggress:0});
rule('초식','herbivore','초식|풀을 먹|풀 먹|herbivor\\w*|graz(er|ers|ing)',{hetero:1,photo:0,chemo:0,aggress:0.2,motility:0.55});
rule('분해·청소','decomposer/scavenger','분해자|분해하|청소부|청소동물|사체|부패|scaveng\\w*|decompos\\w*|detritivor\\w*',{hetero:1,photo:0,chemo:0,aggress:0});
rule('포식자','predator','포식|육식|사냥|맹수|최상위|predat\\w*|carnivor\\w*|hunt(er|ers|ing|s)?|apex',{hetero:1,photo:0,chemo:0,aggress:0.85,motility:0.8,sensing:0.7},{neg:{aggress:0}});
// 생식·생활사 (빠른/느린 같은 일반 낱말보다 먼저)
rule('빠른 진화','fast evolution','빨리 진화|빠른 진화|빠르게 진화|빠른 세대|세대가 짧|fast[- ]evolving|evolves? (fast|quickly)|rapid(ly)? evolv\\w*|short generations?',{maturity:0.9,mutrate:5e-8});
rule('빠른 성장','fast growth','성장이 빠|빨리 자라|빠르게 자라|빠른 성장|fast[- ]growing|grows? (fast|quickly)|rapid growth',{growth:0.9},{neg:{growth:0.3}});
rule('무성생식','asexual','무성 ?생식|분열로|복제로|asexual\\w*|clon(al|es|ing)',{repro:1|2});
rule('유성생식','sexual','유성 ?생식|암수|짝짓기|sexual(ly)?|mating',{repro:addBits(32)});
rule('다산','many offspring','다산|많이 낳|알을 많이|새끼를 많이|번식력|prolific|fertile|many (offspring|eggs|young)|lots of (eggs|offspring)|r[- ]strateg\\w*',{fecund:2000,parental:0.05},{neg:{fecund:3,parental:0.7}});
rule('정성 어린 양육','parental care','양육|돌보|돌봄|적게 낳|parental care|nurtur\\w*|cares? for (its |their )?young|k[- ]strateg\\w*',{parental:0.85,fecund:3},{neg:{parental:0}});
rule('장수','long-lived','장수|오래 사는|오래 살|수명이 긴|long[- ]lived|longevity|lives? long',{maturity:0.12},{neg:{maturity:0.85}});
rule('휴면·포자','dormancy','휴면|포자|겨울잠|동면|dorman\\w*|spores?|hibernat\\w*',{dormancy:0.85,repro:addBits(4)},{neg:{dormancy:0.05}});
rule('돌연변이 많음','high mutation','돌연변이|변이가 많|mutat\\w*',{mutrate:1e-7},{neg:{mutrate:1e-9}});
rule('공생','symbiosis','공생|symbio\\w*|mutualis\\w*',{symbio:0.85});
rule('질소 고정','nitrogen fixing','질소 ?고정|nitrogen[- ]fix\\w*',{nfix:0.75});
rule('계절 이동','migration','계절 이동|철새|회유|이주|migrat\\w*',{migrate:0.85,motility:cur=>Math.max(cur,0.6)});
rule('멀리 퍼짐','dispersal','멀리 퍼|퍼뜨|씨앗|확산|dispers\\w*|seeds?\\b|spread(s|ing)? (far|widely)',{dispersal:0.85});
rule('에너지 저장','energy storage','저장|지방|비축|굶주림|굶어도|fat reserves?|stores? energy|starvation|storage',{storage:0.85});
// 몸 구조
rule('온혈','warm-blooded','온혈|항온|정온|warm[- ]blooded|endotherm\\w*',{thermo:2});
rule('냉혈','cold-blooded','냉혈|변온|cold[- ]blooded|ectotherm\\w*',{thermo:0});
rule('비대칭','asymmetric','비대칭|asymmetr\\w*',{symmetry:0});
rule('방사 대칭','radial','방사 ?대칭|radial(ly)?( symmetr\\w*)?',{symmetry:1});
rule('좌우 대칭','bilateral','좌우 ?대칭|bilateral\\w*',{symmetry:2});
rule('외골격','exoskeleton','외골격|갑각|exoskelet\\w*|crustacean\\w*',{skeleton:2});
rule('내골격(뼈)','endoskeleton','척추|내골격|뼈|vertebrat\\w*|bon(e|es|y)\\b|endoskelet\\w*|skelet\\w*',{skeleton:3,cell:1,multicell:cur=>Math.max(cur,0.8)});
rule('다세포','multicellular','다세포|multicell\\w*',{cell:1,multicell:0.8},{neg:{multicell:0}});
rule('단세포','single-celled','단세포|unicell\\w*|single[- ]cell\\w*',{multicell:0,size:cur=>Math.min(cur,2e-5)});
rule('진핵','eukaryote','진핵|eukaryot\\w*',{cell:1},{neg:{cell:0}});
rule('원핵','prokaryote','원핵|prokaryot\\w*|archae\\w*',{cell:0,multicell:0,size:cur=>Math.min(cur,1e-5)});
rule('순환계','circulatory system','혈관|심장|순환계|blood vessels?|heart|circulat\\w*',{vasc:2});
rule('산소 호흡','aerobic','호기성|산소 호흡|산소를 쓰|산소로 숨|aerobic|breath(e|es|ing) oxygen',{aerobic:2,o2tol:cur=>Math.max(cur,0.5)},{neg:{aerobic:0}});
rule('혐기성','anaerobic','혐기|산소 없이|무산소|anaerobic|without oxygen',{aerobic:0});
rule('산소 내성','oxygen tolerant','산소에 강|산소 내성|oxygen[- ]toleran\\w*',{o2tol:0.85});
// 감각·행동
rule('뛰어난 감각','keen senses','눈이 좋|눈이 밝|큰 눈|시각|시력|감각|오감|keen|eyes?\\b|eyesight|vision|senses?\\b|sensory',{sensing:0.85},{neg:{sensing:0.05}});
rule('지능','intelligence','똑똑|지능|영리|지적|총명|두뇌|뇌|머리가 좋|머리 좋|smart|intelligen\\w*|clever|brain\\w*|wise|sapien\\w*|sentient',{neural:0.85,sensing:cur=>Math.max(cur,0.6),cell:1,multicell:cur=>Math.max(cur,0.85)},{neg:{neural:0}});
rule('혼자 삶','solitary','혼자|단독|홀로|solitary|loners?|alone',{social:0});
rule('사회성','social','사회|무리|떼를|떼로|군집|협동|집단|social\\w*|packs?\\b|herds?\\b|swarm\\w*|colon(y|ies|ial)|cooperat\\w*|groups?\\b',{social:0.85},{neg:{social:0}});
rule('공격적','aggressive','공격적|사나운|사납|난폭|흉포|aggressiv\\w*|fierce|feroci\\w*|violent',{aggress:0.85},{neg:{aggress:0.05}});
rule('온순','gentle','온순|순한|순하|평화|얌전|gentle|peaceful|docile|harmless|friendly',{aggress:0,toxin:0});
rule('독','poisonous','독(?!특|립|서|일|창|자|재)|poison\\w*|venom\\w*|toxi(c|n|ns)\\b',{toxin:0.85},{neg:{toxin:0}});
rule('위장','camouflage','위장|보호색|숨어|숨는|camouflag\\w*|stealth\\w*|hid(den|es|ing)',{camo:0.85},{neg:{camo:0}});
rule('단단한 껍질','armor','갑옷|껍질|껍데기|단단|딱딱|armou?r\\w*|shell\\w*|carapace|tough|hard[- ]bodied',{armor:0.85},{neg:{armor:0.05}});
rule('고착 생활','sessile','고착|정착해|붙어 사|움직이지 않|움직이지 못|sessile|immobile|stationary|rooted',{motility:0.02});
rule('빠름','fast','빠른|빠르|빨리|날쌘|날렵|민첩|재빠|fast|swift|agile|quick\\w*|speedy',{motility:0.9},{neg:{motility:0.15}});
rule('느림','slow','느린|느리|느릿|굼뜬|slow\\w*|sluggish',{motility:0.15});
// 사는 곳
rule('해안·양서','coastal/amphibious','해안|갯벌|바닷가|물가|양서|coast\\w*|shore\\w*|tidal|intertidal|amphibi\\w*|semi[- ]aquatic',{habitat:0.5,dryTol:cur=>Math.max(cur,0.3)});
rule('심해','deep sea','심해|깊은 바다|깊은 물|깊은 곳|deep[- ]?(sea|ocean|water)s?|abyss\\w*|benthic',{depth:0.9,habitat:0},{neg:{depth:0.1}});
rule('얕은 물·수면','shallow water','얕은|수면|표층|shallow|surface',{depth:0.05});
rule('민물','fresh water','민물|담수|호수|강물|fresh ?water|rivers?\\b|lakes?\\b|ponds?\\b',{saltopt:2,habitat:0});
rule('물속','aquatic','물속|수생|수중|바다|해양|헤엄|aquatic|marine|oceans?\\b|seas?\\b|underwater|swim\\w*',{habitat:0},{neg:{habitat:0.85}});
rule('사막·건조','desert/dry','사막|건조|가뭄|메마른|dry|desert\\w*|drought|arid',{dryTol:0.85,habitat:cur=>Math.max(cur,0.75),ttol:cur=>Math.max(cur,30)},{neg:{dryTol:0.05}});
rule('육지','land','육지|육상|땅|뭍|지상|land\\w*|terrestrial|ground|walk\\w*',{habitat:0.9,dryTol:cur=>Math.max(cur,0.45)},{neg:{habitat:0}});
// 환경 내성
rule('넓은 온도 내성','wide temperature tolerance','온도 변화에 강|기온 변화|넓은 온도|강인|튼튼|hardy|robust|wide temperature|temperature[- ]toleran\\w*',{ttol:45});
rule('방사선 내성','radiation resistant','방사선|자외선|radiation|radioresist\\w*|uv\\b|ultraviolet',{radres:0.92},{neg:{radres:0.1}});
rule('고염(짠물)','salt-loving','짠|염분|소금|고염|염도|salt\\w*|saline|halophil\\w*|briny',{saltopt:150},{neg:{saltopt:5}});
rule('산성 환경','acidic','산성|acid\\w*',{phopt:3});
rule('알칼리 환경','alkaline','알칼리|염기성|alkalin\\w*',{phopt:10.5});
rule('더위에 강함','heat-loving','뜨거운|뜨겁|더운|더위|고온|열대|열에|화산|hot\\b|heat\\w*|tropic\\w*|thermophil\\w*|warm\\b|volcan\\w*',{topt:335,ttol:cur=>Math.max(cur,20)},{neg:{topt:280}});
rule('추위에 강함','cold-tolerant','추운|추위|춥|한랭|얼음|극지|빙하|눈 덮|cold\\b|cold[- ]toleran\\w*|ice\\b|icy|arctic|antarctic|polar|frost\\w*|frozen|freez\\w*|psychrophil\\w*',{topt:276,ttol:cur=>Math.max(cur,24)},{neg:{topt:320}});
// 크기 (마지막 쪽: '큰 눈' 같은 말이 먼저 잡히도록)
rule('거대함','huge','거대|거인|어마어마|huge|giant|gigantic|enormous|colossal|massive',{size:cur=>Math.max(cur,8),cell:1,multicell:cur=>Math.max(cur,0.9)});
rule('큰 몸','big','큰|크고|크게|크지|커다란|대형|덩치|큼직|big|large|bigger|tall',{size:cur=>Math.max(cur,1.2),cell:1,multicell:cur=>Math.max(cur,0.85)},{neg:{size:cur=>Math.min(cur,5e-4)}});
rule('작은 몸','small','작은|작고|작게|작지|조그만|자그마|소형|미세|tiny|small|little|minute|micro\\w*|miniature',{size:cur=>Math.min(cur,5e-4)},{neg:{size:cur=>Math.max(cur,0.5),cell:1,multicell:cur=>Math.max(cur,0.8)}});
// 체색
const HUES=[['빨간|붉은|빨강|적색|red','빨강','red',0],['주황|오렌지|orange','주황','orange',30],['노란|노랑|금빛|황금|yellow|golden','노랑','yellow',55],['초록|녹색|연두|green','초록','green',120],['파란|파랑|푸른|청색|하늘색|blue','파랑','blue',215],['보라|자주|purple|violet','보라','purple',280],['분홍|핑크|pink','분홍','pink',330]];
for(const [re,ko,en,h] of HUES)rule('체색 '+ko,en+' body',re.split('|').map(w=>w+(/[a-z]/.test(w)?'\\b':'')+'(?:\\s*(?:색|빛|몸|colou?r(?:ed)?|body|skin))?').join('|'),{hue:h});
// 영어 낱말은 앞쪽 낱말 경계를 붙인다(tolerant 속 ant, swarm 속 warm, island 속 land를 잡지 않게)
function wb(re){const out=[];let d=0,cur='';for(let i=0;i<re.length;i++){const c=re[i];if(c==='\\'){cur+=c+re[++i];continue;}if(c==='(')d++;else if(c===')')d--;if(c==='|'&&d===0){out.push(cur);cur='';}else cur+=c;}out.push(cur);
 return out.map(x=>/^\(?[a-z]/.test(x)?'\\b'+x:x).join('|');}
for(const r of R){r.rx=new RegExp(wb(r.re),'g');}

const STRONG=/(아주|매우|엄청|굉장히|굉장한|정말|무척|극도로|극히|최고로|가장|너무|very|extremely|super|ultra|highly|really|incredibly|most)\s*$/;
const WEAK=/(약간|조금|살짝|다소|좀|적당히|slightly|somewhat|a bit|a little|mildly|moderately|fairly)\s*$/;
const NEG_BEFORE=/(안\s*|못\s*|비|not\s+(very\s+)?|no\s+|non-?|without\s+|never\s+|(is|are|do|does)n'?t\s+(very\s+)?|sensitive to\s+|intolerant (of|to)\s+|weak (to|against)\s+|hat(e|es)\s+|avoid(s)?\s+)$/;
const NEG_AFTER=/^[가-힣]{0,4}\s*(지\s*않|지\s*마|지\s*못|않|없|말고|아닌|아니|빼고|싫|에\s*약|에\s*취약|하지 않)/;
const NUMS=[
 // 몸 크기
 {re:/(\d+(?:\.\d+)?)\s*(km|킬로미터|cm|센티미터|센티|mm|밀리미터|밀리|µm|um|마이크로미터|마이크로|미터|m)(?![a-z])/g,f:(m)=>{const v=+m[1];const u=m[2];const k=/^(km|킬로)/.test(u)?1000:/^(cm|센티)/.test(u)?0.01:/^(mm|밀리)/.test(u)?0.001:/^(µm|um|마이크로)/.test(u)?1e-6:1;return {k:'size',v:v*k,lab:m[0].trim()};}},
 // 최적 온도
 {re:/(영하\s*)?(-?\d+(?:\.\d+)?)\s*(°c|℃|도씨|도|degrees?\s*c?)/g,f:(m)=>{let v=+m[2];if(m[1])v=-Math.abs(v);return {k:'topt',v:v+273.15,lab:m[0].trim()};}},
 // pH
 {re:/ph\s*(\d+(?:\.\d+)?)/g,f:(m)=>({k:'phopt',v:+m[1],lab:m[0].trim()})},
];
const CHAIN_N=L('함께 맞춤','linked');

/* 글 → 바꿀 형질(실제값)과 근거 */
function tlParse(text,base){
 const want={},hits=[];const realOf=k=>E.toReal(GI[k],base[GI[k]]);
 const put=(k,v,src)=>{if(GI[k]==null)return;want[k]={v,src};};
 const clauses=String(text||'').toLowerCase().replace(/[“”"'`]/g,' ').split(/[,.;!?\n·/]|\s그리고\s|\s하지만\s|\s그러나\s|\sbut\s|\sand\s|\swith\s/);
 for(let cl of clauses){if(!cl.trim())continue;
  const nums=[];for(const n of NUMS){n.re.lastIndex=0;let m;while((m=n.re.exec(cl))){const o=n.f(m);if(o)nums.push(o);cl=cl.slice(0,m.index)+'¦'.repeat(m[0].length)+cl.slice(m.index+m[0].length);}}
  for(const r of R){r.rx.lastIndex=0;let m;
   while((m=r.rx.exec(cl))){if(!m[0])break;const s=m.index,e=s+m[0].length;
    const before=cl.slice(Math.max(0,s-16),s),after=cl.slice(e,e+10);
    const neg=NEG_BEFORE.test(before)||NEG_AFTER.test(after);
    const lvl=neg?0:STRONG.test(before)?1:WEAK.test(before)?-1:0;
    const word=m[0].trim();
    let set=r.set;if(neg){if(r.neg)set=r.neg;else{set={};for(const k in r.set){const i=GI[k];const v=r.set[k];if(typeof v!=='number'||G[i].type!=='cont'||G[i].share)continue;set[k]=E.toReal(i,1-E.toNorm(i,v));}}}
    const lab=(neg?L('아님: ','not: '):'')+L(r.ko,r.en)+(lvl>0?L(' (강하게)',' (strong)'):lvl<0?L(' (약하게)',' (mild)'):'');
    let any=false;
    for(const k in set){const i=GI[k];if(i==null)continue;const cur=want[k]?want[k].v:realOf(k);let v=typeof set[k]==='function'?set[k](cur):set[k];
     if(G[i].type==='cont'&&!G[i].share&&lvl){const c=E.toNorm(i,cur),t=E.toNorm(i,v);const nt=lvl>0?t+((t>=c?1:0)-t)*0.5:c+(t-c)*0.5;v=E.toReal(i,Math.max(0,Math.min(1,nt)));}
     put(k,v,word);any=true;}
    if(any)hits.push({w:word,lab,neg});
    cl=cl.slice(0,s)+'¦'.repeat(e-s)+cl.slice(e);r.rx.lastIndex=e;}
  }
  // 숫자는 낱말 규칙보다 우선(예: '30 cm 해파리'는 해파리 기본 크기 대신 30 cm)
  for(const o of nums){put(o.k,o.v,o.lab);hits.push({w:o.lab,lab:gN(o.k)+' = '+o.lab,neg:false});}
 }
 return {want,hits};}
function gN(k){return G[GI[k]]?G[GI[k]].n:k;}

/* 형질 사이의 전제 조건(엔진 규칙)에 맞춰 함께 바꾼다: 진핵·다세포 없이 큰 몸 불가 등 */
function tlChain(real,want){const ch={};const set=(k,v)=>{if(real[k]!==v){real[k]=v;ch[k]=1;}};
 const shareSum=()=>real.photo+real.chemo+real.hetero||1;
 if(real.size>2e-5&&real.cell<1&&!(want.cell&&want.cell.v<1&&!want.size))set('cell',1);
 if(real.size>1e-4&&real.multicell<0.75)set('multicell',0.75);
 if(real.neural>0.3){if(real.cell<1)set('cell',1);if(real.multicell<real.neural)set('multicell',Math.min(1,real.neural));}
 if(real.multicell>0.35&&real.cell<1)set('cell',1);
 if(real.size>1e-3){if(real.aerobic<2)set('aerobic',2);if(real.vasc<1)set('vasc',real.size>0.05?2:1);if(real.o2tol<0.5)set('o2tol',0.5);}
 if(real.size>0.05&&real.habitat>0.5&&real.skeleton<2)set('skeleton',real.size>0.5?3:2);
 if(real.size>1.5&&real.skeleton===2)set('skeleton',3);
 if(real.aggress>0.3&&real.hetero/shareSum()<0.6){set('photo',real.photo*0.15);set('chemo',real.chemo*0.15);if(real.hetero<0.5)set('hetero',0.85);}
 if(real.aggress>0.3&&real.motility<0.5)set('motility',0.6);
 if(real.habitat>0.6&&(real.repro&16)&&!(real.repro&32)&&!(real.repro&(1|2|4|8)))set('repro',(real.repro|32)&127);
 if(real.size>0.01&&real.multicell>0.5&&!(real.repro&(16|32|64)))set('repro',(real.habitat>0.5?32:16)|(real.repro&4));
 return ch;}

/* 기준 유전체 + 글 → 새 유전체와 바뀐 목록 */
function tlBuild(text,base,mode,ref){
 const {want,hits}=tlParse(text,base);
 const real={};for(let i=0;i<NG;i++)real[G[i].k]=E.toReal(i,base[i]);
 for(const k in want)real[k]=want[k].v;
 const chain=Object.keys(want).length?tlChain(real,want):{};
 const g=new Float32Array(base);for(const k in real){const i=GI[k];if(i==null)continue;if(want[k]||chain[k])g[i]=E.toNorm(i,real[k]);}
 E.normShare(g);
 const capped={};let out=g;
 if(mode==='setup'){const c=CH(U.cfg.sim.ch);if(c)for(const k in (c.lock||{})){const i=GI[k];if(i==null)continue;if(E.toReal(i,out[i])>c.lock[k]+1e-12){out[i]=E.toNorm(i,c.lock[k]);capped[k]=1;}}
  for(let i=0;i<NG;i++)out[i]=Math.round(out[i]*255)/255;E.normShare(out);}
 else if(ref&&CH(U.S.cfg.ch)){const pre=new Float32Array(out);out=chEditClamp(ref,out);for(let i=0;i<NG;i++)if(Math.abs(out[i]-pre[i])>1e-4)capped[G[i].k]=1;}
 const rows=[];
 for(let i=0;i<NG;i++){const ge=G[i],k=ge.k;const d=Math.abs(out[i]-base[i]);const touched=want[k]||chain[k];
  if(d<0.5/255&&!(touched&&capped[k]))continue;if(!touched&&!ge.share&&!capped[k])continue;
  rows.push({i,k,from:fmtGene(i,E.toReal(i,base[i]),base),to:fmtGene(i,E.toReal(i,out[i]),out),src:want[k]?want[k].src:chain[k]?CHAIN_N:'',chain:!want[k]&&!!chain[k],cap:!!capped[k],same:d<0.5/255});}
 return {g:out,hits,rows,capped:Object.keys(capped).length>0};}

/* ---------- 창 ---------- */
const TLK='evo-tailor-txt';
const EXAMPLES=TL_EN?['big land predator with a smart brain, cold tolerant','tiny heat-loving microbe near deep-sea vents, radiation resistant','social aquatic grazer, fast, green body','tree that survives drought','venomous jellyfish 30 cm']
 :['추위에 강하고 똑똑한 육지 포식자','심해 열수구의 작은 고온성 미생물, 방사선에 강함','무리 지어 사는 바다 초식동물, 빠르고 초록색 몸','가뭄에 강한 나무','독이 있는 30 cm 해파리'];
let tlSp=-1,tlT=0;
function tlAliveSpecies(){if(!U.S)return [];const cnt={};for(const a of U.S.agents)cnt[a.sp]=(cnt[a.sp]||0)+1;return U.S.species.filter(sp=>sp.died<0&&cnt[sp.id]).map(sp=>({sp,n:cnt[sp.id]})).sort((a,b)=>b.n-a.n).slice(0,40);}
function tlOpen(){
 if(U.tourI>=0)return;
 if(!$('sheetbg').hidden&&U.sheetLock)return; // 결정 창 등 잠긴 창 위에는 열지 않는다
 const onSetup=!$('setup').hidden||!U.S;
 let txt='';try{txt=localStorage.getItem(TLK)||'';}catch(e){}
 let target='';
 if(onSetup){const c=CH(U.cfg.sim.ch);
  target=`<p class="note">${L('바꿀 대상','Target')}: <b>${L('첫 생명의 유전체(설정 3단계)','the first organism’s genome (setup step 3)')}</b>${c?` · <span class="tlw">${L('도전 과제 «'+esc(c.n)+'» — 원핵 단세포 출발 상한(다세포성·몸 크기·육상성·신경 등)을 넘지 않게 맞춥니다','Challenge “'+esc(c.n)+'” — kept under the single-celled starting caps (multicellularity, size, land, nerves…)')}</span>`:''}</p>`;}
 else{const list=tlAliveSpecies();if(!list.length){toast({kind:'bad',text:L('바꿀 수 있는 살아 있는 종이 없습니다','No living species to edit'),y:U.S.years});return;}
  if(!list.some(x=>x.sp.id===tlSp))tlSp=(list.some(x=>x.sp.id===U.editFor))?U.editFor:list[0].sp.id;
  target=`<div class="rl" style="margin-top:4px"><label for="tlSp">${L('바꿀 종','Species to edit')}</label></div><select id="tlSp">${list.map(x=>`<option value="${x.sp.id}"${x.sp.id===tlSp?' selected':''}>${esc(E.spName(x.sp))} · ${esc(x.sp.desc)} (${x.n})</option>`).join('')}</select>
  ${CH(U.S.cfg.ch)?`<p class="note tlw">${L('도전 과제 중에는 한 번에 조금씩만 바뀝니다(연속 형질 ±10%, 버튼 형질 한 칸). 여러 번 나눠 적용하세요.','During a challenge each edit moves only a little (continuous traits ±10%, button traits one step). Apply several times.')}</p>`:''}`;}
 openSheet(`<div class="dectag">${L('유전체 맞춤','Genome tailoring')}</div><h2 class="np">${L('원하는 생물을 글로 적어 보세요','Describe the organism you want')}</h2>
 <p class="sdesc">${L('적은 낱말을 44개 형질에 대응시켜 유전체를 자동으로 맞춥니다. 크기·사는 곳·먹이·온도·성격·몸 구조·생식 같은 말을 쓰면 되고, "아주/약간"으로 세기를, "~하지 않은/아닌"으로 반대를 나타낼 수 있습니다. 숫자도 읽습니다(예: 2 m, 영하 5도, pH 4).','Words are mapped onto the 44 traits to rewrite the genome. Mention size, habitat, food, temperature, temperament, body plan or reproduction; use “very/slightly” for strength and “not/non-” for the opposite. Numbers are read too (e.g. 2 m, -5°C, pH 4).')}</p>
 ${target}
 <textarea id="tlIn" class="inp tlin" rows="3" maxlength="400" placeholder="${esc(L('예: ','e.g. ')+EXAMPLES[0])}">${esc(txt)}</textarea>
 <div class="chips tlex">${EXAMPLES.map((x,i)=>`<button type="button" class="chip" data-ex="${i}">${esc(x)}</button>`).join('')}</div>
 <div id="tlOut" class="tlout" aria-live="polite"></div>
 <div class="tlbtn">${onSetup?`<button class="btn pri" id="tlGo" disabled>${L('유전체에 적용','Apply to genome')}</button>`:`<button class="btn pri" id="tlGo" disabled>${L('이 종 전체에 적용','Apply to whole species')}${costTag(E.COST.editAll)}</button><button class="btn" id="tlSplit" disabled>${L('절반을 새 종으로 분리','Split half into a new species')}${costTag(E.COST.editSplit)}</button>`}<button class="btn" id="tlClose">${L('닫기','Close')}</button></div>`,
 sh=>{const inp=sh.querySelector('#tlIn');let cur=null;
  const baseG=()=>{if(onSetup)return new Float32Array(U.cfg.genome);const sp=U.S.species[tlSp];return spMean(sp);};
  const refG=()=>onSetup?null:new Float32Array(U.S.species[tlSp].ref);
  const upd=()=>{const t=inp.value;try{localStorage.setItem(TLK,t);}catch(e){}
   const out=sh.querySelector('#tlOut');const go=sh.querySelector('#tlGo'),sp=sh.querySelector('#tlSplit');
   if(!t.trim()){cur=null;out.innerHTML=`<p class="note">${L('위 칸에 적거나 예시를 눌러 보세요.','Type above or tap an example.')}</p>`;go.disabled=true;if(sp)sp.disabled=true;return;}
   cur=tlBuild(t,baseG(),onSetup?'setup':'sim',refG());
   const real=cur.rows.filter(r=>!r.same);
   if(!cur.hits.length){out.innerHTML=`<p class="note tlw">${L('알아들은 낱말이 없습니다. 예: 큰, 작은, 육지, 바다, 심해, 포식자, 초식, 광합성, 똑똑한, 무리, 빠른, 독, 껍질, 추위, 더위, 짠물, 방사선, 온혈, 뼈, 다산, 장수…','No words recognised. Try: big, small, land, ocean, deep sea, predator, grazer, photosynthetic, smart, social, fast, venomous, shell, cold, heat, salty, radiation, warm-blooded, bones, prolific, long-lived…')}</p>`;go.disabled=true;if(sp)sp.disabled=true;return;}
   out.innerHTML=`<h5>${L('알아들은 말','Recognised')}</h5><div class="tlhit">${cur.hits.map(h=>`<span class="tlh${h.neg?' n':''}"><b>${esc(h.w)}</b> → ${esc(h.lab)}</span>`).join('')}</div>
   <h5>${L('바뀌는 형질','Traits that change')} (${real.length})</h5>
   ${cur.rows.length?`<table class="tt tlt">${cur.rows.map(r=>`<tr class="${r.chain?'ch':''}${r.same?' same':''}"><td class="n">${esc(G[r.i].n)}</td><td class="v">${esc(r.from)}</td><td class="ar">→</td><td class="v to">${esc(r.to)}</td><td class="src">${r.cap?`<span class="tlcap">${onSetup?L('도전 상한','challenge cap'):L('도전 제한','challenge limit')}</span>`:''}${r.src?`<span class="${r.chain?'tlc':'tls'}">${esc(r.src)}</span>`:''}</td></tr>`).join('')}</table>`:`<p class="note">${L('지금 유전체가 이미 그렇게 되어 있습니다.','The genome already matches.')}</p>`}
   ${cur.rows.some(r=>r.chain)?`<p class="note">${L('“함께 맞춤”은 엔진 규칙상 함께 있어야 하는 형질입니다(예: 0.1 mm보다 크려면 진핵·다세포, 1 mm보다 크면 산소 호흡·순환계, 육지에서 크려면 골격).','“Linked” traits are prerequisites the engine needs (e.g. >0.1 mm needs eukaryotic multicellularity, >1 mm needs aerobic respiration and circulation, large land bodies need a skeleton).')}</p>`:''}
   ${cur.capped?`<p class="note tlw">${onSetup?L('도전 과제의 시작 상한 때문에 일부는 상한까지만 반영됩니다. 나머지는 시작 뒤 인공 선택·편집으로 키우세요.','Some traits stop at the challenge’s starting caps. Grow them after the start with selection and editing.'):L('도전 과제 제한으로 이번에는 일부만 움직입니다. 같은 글로 다시 적용하면 더 다가갑니다.','The challenge limit moves traits only partly this time. Apply again to get closer.')}</p>`:''}
   ${onSetup?`<p class="note">${L('적용한 뒤 설정 3단계의 판정 칸에서 이 행성에서 살아남을 수 있는지 확인하세요.','After applying, check the verdict in setup step 3 to see whether it can survive on this planet.')}</p>`:''}`;
   go.disabled=!real.length;if(sp)sp.disabled=!real.length;try{glossify(out);}catch(e){}};
  inp.oninput=()=>{clearTimeout(tlT);tlT=setTimeout(upd,120);};
  sh.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{inp.value=EXAMPLES[+b.dataset.ex];upd();inp.focus();});
  const sel=sh.querySelector('#tlSp');if(sel)sel.onchange=()=>{tlSp=+sel.value;upd();};
  sh.querySelector('#tlClose').onclick=closeSheet;
  const apply=mode=>{if(!cur)return;
   if(onSetup){U.cfg.genome=cur.g;save();closeSheet();if(typeof goStep==='function'&&U.step!==2)goStep(2);else renderStage();changed(true);
    toast({kind:'good',text:L('유전체를 맞췄습니다 — ','Genome tailored — ')+cur.rows.filter(r=>!r.same).length+L('개 형질',' traits'),y:0});return;}
   if(!E.spend(U.S,mode==='split'?E.COST.editSplit:E.COST.editAll)){noPower();return;}renderHUD();
   const sp=U.S.species[tlSp];const t=E.editSpecies(U.S,tlSp,cur.g,mode);if(!t)return;
   sp.ver=(sp.ver||0)+1;sp._V=null;t._V=null;t.ver=(t.ver||0)+1;U.editFor=-1;U.lastTexT=-1;afterSteps();renderPanel(true);closeSheet();
   if(mode==='split')tlSp=t.id;
   toast({kind:'ms',text:(mode==='split'?L('유전체 맞춤: 새 종으로 분리했습니다 — ','Genome tailoring: split into a new species — '):L('유전체 맞춤: 유전체를 다시 썼습니다 — ','Genome tailoring: genome rewritten — '))+E.spName(t),y:U.S.years});};
  sh.querySelector('#tlGo').onclick=()=>apply('all');const spb=sh.querySelector('#tlSplit');if(spb)spb.onclick=()=>apply('split');
  upd();setTimeout(()=>{try{inp.focus({preventScroll:true});}catch(e){}},60);
 });
}

/* ---------- 두 번 누르기 감지: 도우미 버튼, 도우미 카드 제목 ---------- */
// 도우미 카드 머리는 누르는 순간 포인터를 붙잡아(끌기) click이 머리 전체로 가므로, 누른 곳이 제목이었는지는 pointerdown에서 기억한다
let last={t:0,kind:'',open:null},downTitle=false;
document.addEventListener('pointerdown',e=>{downTitle=!!(e.target.closest&&e.target.closest('#hlpH b,#hlpH .hlpd'));},true);
document.addEventListener('click',e=>{if(!e.target.closest)return;
 const btn=e.target.closest('.bHelp');const kind=btn?'btn':(downTitle&&e.target.closest('#hlpH'))?'title':'';
 if(!kind)return;const now=performance.now();
 if(last.kind===kind&&now-last.t<450){const was=last.open;last={t:0,kind:'',open:null};
  // 도우미 버튼은 두 번 눌리며 켜졌다 꺼지므로, 이 click 처리가 끝난 뒤 처음 상태로 되돌린다
  if(kind==='btn'&&was!=null)setTimeout(()=>{if(HLP.open!==was)hlpShow(was);},0);
  setTimeout(tlOpen,10);return;}
 last={t:now,kind,open:HLP.open};},true);
// 카드 제목을 두 번 누르면 원래 '제자리로' 대신 유전체 맞춤(제목 밖의 머리 부분은 그대로 제자리로)
document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('#hlpH b,#hlpH .hlpd'))e.stopPropagation();},true);
document.querySelectorAll('.bHelp').forEach(b=>{b.title=L('누르면 진화 도우미 · 두 번 누르면 유전체 맞춤','Tap: evolution helper · double-tap: genome tailoring');});

const st=document.createElement('style');
st.textContent=`.bHelp{touch-action:manipulation}#hlpH b{cursor:pointer}
.tlin{min-height:84px;resize:vertical;margin-top:10px;line-height:1.5}
.tlex{margin-top:8px}.tlex .chip{min-height:32px;padding:4px 10px;font-size:12.5px;text-align:left}
.tlout{margin-top:4px}.tlhit{display:flex;flex-wrap:wrap;gap:5px}
.tlh{font-size:12.5px;border:1px solid rgba(79,227,176,.35);background:rgba(79,227,176,.07);border-radius:99px;padding:3px 9px}.tlh b{font-weight:600;color:var(--acc)}
.tlh.n{border-color:rgba(255,195,92,.45);background:rgba(255,195,92,.07)}.tlh.n b{color:var(--warn)}
.tlt td.ar{width:1%;color:var(--muted);padding:5px 2px}.tlt td.v{text-align:left;color:var(--muted)}.tlt td.v.to{color:var(--ink)}
.tlt td.src{text-align:right;white-space:normal}.tlt tr.ch td.n{color:#c9d6de}.tlt tr.same td{opacity:.6}
.tls,.tlc,.tlcap{display:inline-block;font-size:11px;border-radius:99px;padding:1px 7px;margin:1px 0 1px 4px;white-space:nowrap}
.tls{background:rgba(79,227,176,.1);color:var(--acc)}.tlc{background:rgba(108,198,255,.1);color:var(--t)}.tlcap{background:rgba(255,195,92,.12);color:var(--warn)}
.tlw{color:var(--warn)}
.tlbtn{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;position:sticky;bottom:-20px;background:#0a131c;padding:10px 0 4px}`;
document.head.appendChild(st);
window.EVO_TAILOR={open:tlOpen,parse:tlParse,build:tlBuild};
})();
