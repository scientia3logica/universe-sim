/* 문명(한국어·영어 공용): 여러 문명 · 분열 · 외교 · 전쟁, 그리고 '문명을 향한 진화' 스위치
   boot.js 가 engine.js 보다 먼저 불러오고, 엔진 끝에서 EVO_CIV(E, X)로 연결합니다. X는 엔진 내부 함수 모음입니다.
   - s.civs: 지금 있는 문명 목록(최대 8). 개체군 a.civ 는 문명 번호(없으면 0)입니다. s.civ 는 화면과 개입이 다루는 대표 문명입니다.
   - s.dip['1-2']: 두 문명의 관계 {rel -100~100, st 상태}. 상태 6단계: war 교전 · sever 단절 · cold 적대 · none 중립 · friend 우호 · ally 동맹. 전쟁이 끝나면 truce(이때까지 휴전)가 붙습니다
   - c.lord · c.sub: 종속 관계. prot 피보호국 → puppet 괴뢰국 → 합병(문명 목록에서 사라짐)
   - s.cfg.civ: '문명을 향한 진화'. 켜면 기한 안에 문명이 저절로 나오지 않을 때 한 계통을 조금씩 이끌어 반드시 문명을 세웁니다. */
(function(){
'use strict';
window.EVO_CIV=function(E,X){
const {decode,pheno,newSpecies,countSpecies,logEv,updateClimate,clamp,toReal,toNorm,GI,GENES,NG,IEV,EV,stressAt,energyAt,endosym,normShare,gdist}=X;
const EN=E.LANG==='en',L=(ko,en)=>EN?en:ko;
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c<11172&&c%28?a:b);}; // 받침에 맞춘 조사
const NS=w=>josa(w,'은','는'),SJ=w=>josa(w,'이','가'),OB=w=>josa(w,'을','를'),WA=w=>josa(w,'과','와');

const CIV_ST=[
 {n:L('수렵·채집','Hunter-gatherer'),d:L('불과 돌도구를 쓰는 무리 생활','Living in bands with fire and stone tools'),dur:6e4},
 {n:L('농업 혁명','Agricultural Revolution'),d:L('작물을 기르고 정착 마을을 이룹니다','Grows crops and settles in villages'),dur:6e3},
 {n:L('고대 문명','Ancient civilization'),d:L('도시·문자·금속. 불로 광석을 녹입니다','Cities, writing, metal. Fire smelts ore'),dur:4e3},
 {n:L('산업 혁명','Industrial Revolution'),d:L('화석 연료와 기계. 온실가스 배출이 시작됩니다','Fossil fuels and machines. Greenhouse emissions begin'),dur:300},
 {n:L('정보 시대','Information Age'),d:L('전기·컴퓨터·지구 규모의 연결','Electricity, computers, planet-wide networks'),dur:150},
 {n:L('우주 시대','Space Age'),d:L('행성을 떠나 우주로. 소행성을 막을 수 있습니다','Leaving the planet for space. Can stop asteroids'),dur:2e3},
 {n:L('항성 간 문명','Interstellar civilization'),d:L('다른 별로 퍼져 나간 문명','A civilization spread to other stars'),dur:Infinity},
];
E.CIV_ST=CIV_ST;
E.CIV_REQ={neural:0.85,social:0.75,size:0.01,n:5};
E.CIV_MAX=8;
// 문명 색(지도 빛무리·이름표·외교 표). 첫 문명은 예전과 같은 금색입니다
E.CIV_COL=[[255,210,122],[108,198,255],[255,134,200],[127,232,196],[201,167,255],[255,154,110],[200,224,110],[150,170,255]];
E.DIP={war:[L('교전','At war'),'#ff5d5d'],sever:[L('단절','Severed'),'#ff9a5a'],cold:[L('적대','Hostile'),'#ffc46b'],none:[L('중립','Neutral'),'#8fa2b0'],friend:[L('우호','Friendly'),'#6cc6ff'],ally:[L('동맹','Alliance'),'#4fe3b0']};
E.DIPL=['war','sever','cold','none','friend','ally']; // 외교 단계(나쁨 → 좋음)
E.SUB={prot:[L('피보호국','Protectorate'),'#b9a4ff'],puppet:[L('괴뢰국','Puppet state'),'#e58bff']}; // 종속 관계: 문명 c.lord(종주국 번호)·c.sub. 마지막 단계인 합병은 한 문명으로 합쳐집니다
const CSYL=EN?['a','ba','ka','da','ra','ma','sa','ta','ha','na','e','o','u','i','ru','ki','so','mi','ne','te']:['아','바','카','다','라','마','사','타','하','나','에','오','우','이','루','키','소','미','네','테'];
function civName(s){const r=s.rng;for(let t=0;;t++){let n='';const k=2+(r()<0.5?1:0);for(let i=0;i<k;i++)n+=CSYL[Math.floor(r()*CSYL.length)];if(EN)n=n[0].toUpperCase()+n.slice(1);n+=L(' 문명',' Civilization');
  if(t>30||!(s.civs||[]).concat(s.civHist||[]).some(c=>c.name===n))return n;}}
const civs=s=>s.civs||(s.civs=[]);
const civById=(s,id)=>civs(s).find(c=>c.id===id)||null;
E.civById=civById;
E.civStage=(s,id)=>{const c=s.civM&&s.civM[id];return c?c.stage:0;};
E.civDefense=s=>civs(s).reduce((b,c)=>!b||c.defense>b.defense?c:b,null);
const reqOK=(V,n)=>{const R=E.CIV_REQ;return V.neural>=R.neural&&V.social>=R.social&&V.size>=R.size&&V.multicell>0.5&&V.cell_i===1&&n>=R.n;};
function candScore(sp,n){const V=decode(sp.ref),R=E.CIV_REQ;return {V,score:Math.min(1,V.neural/R.neural)+Math.min(1,V.social/R.social)+Math.min(1,Math.log10(V.size/1e-6)/Math.log10(R.size/1e-6))+Math.min(1,n/R.n)+(V.multicell>0.5&&V.cell_i?1:0)};}
function civCandidate(s){let best=null,bs=-1;for(const id of s.alive){const sp=s.species[id];if(sp.n<2)continue;const q=candScore(sp,sp.n);if(q.score>bs){bs=q.score;best={sp,V:q.V,score:q.score};}}return best;}
E.civCandidate=civCandidate;
E.civMembers=(s,c)=>s.agents.filter(a=>c?a.civ===c.id:a.civ);
function civLog(s,c,kind,txt,key){c.log.push({y:s.years,txt});if(c.log.length>200)c.log.splice(0,c.log.length-200);logEv(s,kind,txt,key);const e=s.newEv[s.newEv.length-1];if(e)e.civ=1;}
const hist=(s,c,o)=>{s.civHist=(s.civHist||[]).concat([Object.assign({name:c.name,stage:c.stage,from:c.born,to:s.years,sp:c.sp},o)]);};
const TICK=c=>c.stage===0?500:c.stage<=2?100:10; // 단계가 빨라질수록 더 촘촘한 시간으로
E.setTick=function(s,t){s.cfg.tick=t;for(const a of s.agents)a.ph=pheno(a.g,s);};
function sync(s){s.civM={};for(const c of civs(s))s.civM[c.id]=c;
 const f=s.civFocus&&s.civM[s.civFocus];if(f){s.civ=f;return;}s.civFocus=0;
 let b=s.civ&&s.civM[s.civ.id]||null;for(const c of civs(s))if(!b||c.stage>b.stage)b=c;s.civ=b;}
E.civFocus=function(s,id){s.civFocus=civById(s,id)?id:0;sync(s);}; // 화면에서 고른 문명: 문명 개입이 이 문명에 적용됩니다
function add(s,o){const used=new Set(civs(s).map(c=>c.col));let col=0;while(used.has(col)&&col<E.CIV_MAX-1)col++;
 const c=Object.assign({id:s.civSeq=(s.civSeq||0)+1,col,T0:s.clim.Ts,name:civName(s),stage:0,since:s.years,born:s.years,emit:1,growth:1,nukes:false,defense:0,collapses:0,peak:0,pop:0,log:[],aquatic:false,splitY:s.years,parent:0},o);
 c.id=s.civSeq;c.col=col;civs(s).push(c);sync(s);return c;}
function slow(s){if(s.cfg.tick>1000){s.baseTick=s.cfg.tick;E.setTick(s,500);logEv(s,'event',L('문명을 관찰하기 위해 시간 흐름을 늦췄습니다(1단계 = 500년, 문명이 발전할수록 더 촘촘해집니다)','Time slowed down to observe the civilization (1 step = 500 years, finer as the civilization advances)'));}}
function civForm(s,sp){
 const first=!civs(s).length,c=add(s,{sp:sp.id});for(const a of s.agents)if(a.sp===sp.id&&!a.civ)a.civ=c.id;
 civLog(s,c,'civ',first?L(`문명의 새벽 — ${SJ(E.spName(sp))} 불을 다루고 무리를 이루어 ${OB(c.name)} 세웠습니다`,`Dawn of civilization — ${E.spName(sp)} mastered fire, formed communities and founded the ${c.name}`)
  :L(`또 다른 문명 — ${SJ(E.spName(sp))} 스스로 ${OB(c.name)} 세웠습니다. 이제 이 행성의 문명은 ${civs(s).length}개입니다`,`Another civilization — ${E.spName(sp)} founded the ${c.name} on its own. This planet now has ${civs(s).length} civilizations`),first?'civ':'civ_multi');
 s.anim.push({k:'era',txt:c.name+L(' 탄생',' is born')});slow(s);return c;}
E.civForm=civForm;
function civAsk(s,c,key){const ev=IEV[key];if(!ev||s.pending||s.noInteract||(s.cfg.inter==null?1:s.cfg.inter)<=0)return;const ctx={civ:c.id};s.pending={key,ctx,t:ev.t,text:ev.text(s,ctx),ch:ev.ch.map(q=>({l:q.l,d:q.d})),y:s.years};}
const ASK={1:'civWild',3:'civInd',4:'civNuke',5:'civSpace'};
// 항성 간 문명이 되어 떠납니다. 종속국이 먼저 닿으면 기술을 모두 나누므로 종주국도 함께 떠납니다
function leave(s,c,v){c.stage=6;civLog(s,c,'big',v?L(`${SJ(c.name)} 종속국 ${v.name}의 기술로 함께 다른 별에 닿았습니다`,`${c.name} reached another star too, using the technology of its subject ${v.name}`):L(`${SJ(c.name)} 다른 별에 닿았습니다 — 이 행성의 생명은 이제 은하로 퍼져 나갑니다`,`${c.name} has reached another star — life from this planet now spreads into the galaxy`));s.civWin=s.civWin||{y:s.years,name:c.name};
 hist(s,c,{win:true});for(const a of s.agents)if(a.civ===c.id)a.civ=0;drop(s,c);}
// 종속국은 자기 기술을 모두 종주국과 나눕니다 → 종속국의 시대가 앞서면 종주국이 곧바로 그 시대로 따라갑니다(막 무너진 종주국은 300년 동안 수습한 뒤)
function shareTech(s){for(const w of civs(s)){let b=null;for(const v of vassals(s,w))if(v.stage>w.stage&&(!b||v.stage>b.stage))b=v;if(!b||s.years-(w.lastCollapse==null?-1e12:w.lastCollapse)<300)continue;
  w.stage=b.stage;w.since=s.years;w.fedBy=b.name;const st=CIV_ST[w.stage];both(s,w,b,'civ',L(`기술 공유 — ${SJ(w.name)} 종속국 ${b.name}의 기술을 받아 ${st.n} 단계로 따라갔습니다`,`Shared technology — ${w.name} caught up to the ${st.n} stage using the technology of its subject ${b.name}`));s.anim.push({k:'era',txt:w.name+' · '+st.n});
  w.asked=w.asked||{};const ask=ASK[w.stage];if(ask&&!w.asked[ask]){w.asked[ask]=1;civAsk(s,w,ask);}}}
function advance(s,c){c.stage++;c.since=s.years;const st=CIV_ST[c.stage];civLog(s,c,'civ',`${c.name} — ${st.n}: ${st.d}`);s.anim.push({k:'era',txt:c.name+' · '+st.n});
 c.asked=c.asked||{};const ask=ASK[c.stage];if(ask&&!c.asked[ask]){c.asked[ask]=1;civAsk(s,c,ask);}}
function kill(s,c,p){let k=0;const out=[];for(const a of s.agents){if((c?a.civ===c.id:a.civ)&&s.rng()<(typeof p==='function'?p(a):p)){k++;s.cell.D[a.c]+=a.B*0.5;}else out.push(a);}s.agents=out;countSpecies(s);return k;}

/* ---------- 외교 ---------- */
const PK=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const dip=(s,a,b)=>s.dip&&s.dip[PK(a.id,b.id)]||null;
E.dipOf=dip;
const mates=(s,c,st)=>civs(s).filter(o=>o!==c&&(dip(s,c,o)||{}).st===st);
E.civMates=mates;
function both(s,a,b,kind,txt,key){a.log.push({y:s.years,txt});b.log.push({y:s.years,txt});if(!kind)return;logEv(s,kind,txt,key);const e=s.newEv[s.newEv.length-1];if(e)e.civ=1;}
const TAU=m=>m>=3?250:m>=1?2500:9000; // 관계가 바뀌는 데 걸리는 시간(년): 통신과 교통이 빨라질수록 짧아집니다
const TWAR=m=>m>=3?30:m>=1?150:600;
function setSt(s,d,st){d.st=st;d.since=s.years;}
const lvOf=(r,o)=>{const h=st=>o===st?5:0;return r<-40+h('sever')?'sever':r<-18+h('cold')?'cold':r>42-h('ally')*2?'ally':r>16-h('friend')*2?'friend':'none';}; // 관계 점수 → 단계(지금 단계는 조금 더 오래 유지)
const lordOf=(s,c)=>c.lord&&s.civM[c.lord]||null,vassals=(s,c)=>civs(s).filter(o=>o.lord===c.id);
const bound=(a,b)=>a.lord===b.id||b.lord===a.id;
E.civLord=lordOf;E.civVassals=vassals;
function truce(s,d,rel){d.rel=rel;setSt(s,d,lvOf(rel,''));const a=s.civM[d.a],b=s.civM[d.b];d.truce=s.years+TAU(Math.max(a.stage,b.stage))*1.5;}
function subject(s,w,l,kind,txt){ // l이 w의 피보호국·괴뢰국이 됩니다. l이 거느리던 문명은 풀려납니다
 for(const o of vassals(s,l)){o.lord=0;o.sub=null;}l.lord=w.id;l.sub=kind;l.subY=s.years;l.taught=s.rng()<clamp((w.soc==null?0.8:w.soc)-(w.aggr||0)*0.6+(kind==='prot'?0.15:-0.1),0.1,0.9)?1:0; /* 종주국이 기술을 나눠 줄지는 종주국 마음입니다: 사회성이 높고 덜 공격적일수록, 괴뢰국보다 피보호국에게 더 잘 나눠 줍니다 */s.civSubs=(s.civSubs||0)+1;
 const d=dip(s,w,l);if(d&&d.st==='war')truce(s,d,-15);both(s,w,l,'civ',txt,'civ_sub');}
function release(s,v,txt,kind){const w=lordOf(s,v);v.lord=0;v.sub=null;v.subY=s.years;if(w&&txt)both(s,w,v,kind||'civ',txt);}
function startWar(s,a,b,d,why,deep){if(bound(a,b))release(s,a.lord===b.id?a:b);d.rel=Math.min(d.rel,-55);setSt(s,d,'war');d.truce=0;d.wars=(d.wars||0)+1;d.loss={[a.id]:0,[b.id]:0};a.wars=(a.wars||0)+1;b.wars=(b.wars||0)+1;d.nukeTry=0;
 both(s,a,b,'bad',L(`전쟁 — ${WA(a.name)} ${SJ(b.name)} 싸우기 시작했습니다(${why})`,`War — ${a.name} and ${b.name} have gone to war (${why})`),'civ_war');
 if(deep)return; // 종주국·괴뢰국은 반드시, 동맹은 때때로 함께 싸웁니다
 for(const c of [a,b]){const e=c===a?b:a;for(const o of civs(s).slice()){if(o===c||o===e||bound(o,e))continue;const q=dip(s,o,e),m=dip(s,o,c);if(!q||q.st==='war')continue;
  if(o.lord===c.id&&o.sub==='puppet')startWar(s,o,e,q,L(`${c.name}의 괴뢰국으로 참전`,`dragged in as a puppet of ${c.name}`),1);
  else if(c.lord===o.id)startWar(s,o,e,q,L(`${OB(c.name)} 지키려고 참전`,`stepping in to protect ${c.name}`),1);
  else if(m&&m.st==='ally'&&q.st!=='ally'&&!(q.truce>s.years)&&s.rng()<0.35)startWar(s,o,e,q,L(`${c.name}의 동맹으로 참전`,`joining as an ally of ${c.name}`),1);}}}
const might=c=>Math.pow(Math.max(1,c.pop),0.6)*Math.pow(1.8,c.stage); // 머릿수보다 기술의 차이가 큽니다
const power=(s,c)=>{let p=might(c);for(const o of civs(s)){if(o===c)continue;if(o.lord===c.id)p+=(o.sub==='puppet'?0.6:0.3)*might(o);else if(c.lord===o.id)p+=0.6*might(o);else if((dip(s,c,o)||{}).st==='ally')p+=0.4*might(o);}return p;}; // 동맹·종속국·종주국의 힘을 더합니다
// 이웃 관계: 3×3칸 안에 함께 사는 개체군 수로 국경의 길이를 잽니다
function borders(s){const L0=civs(s),W=s.W,H=s.H,N=W*H,K=L0.length,ix={};L0.forEach((c,i)=>ix[c.id]=i);const cnt=new Uint16Array(N*K);
 for(const a of s.agents)if(a.civ&&ix[a.civ]!=null)cnt[a.c*K+ix[a.civ]]++;
 const near=(c,i)=>{const x=c%W,y=(c/W)|0;let n=0;for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++)n+=cnt[(yy*W+(x+dx+W)%W)*K+i];}return n;};
 return {ix,near,K};}
function assimilate(s,B,tk){ // 국경에서 소수가 된 개체군은 이웃 문명에 섞여 들어갑니다 → 영토가 흩어지지 않고 뭉칩니다
 const L0=civs(s),p=Math.min(0.5,tk/600);for(const a of s.agents){if(!a.civ)continue;const i=B.ix[a.civ];if(i==null||L0[i].pop<8)continue;const own=B.near(a.c,i);let bj=-1,bn=0;for(let j=0;j<B.K;j++)if(j!==i&&L0[j].stage>=L0[i].stage){const v=B.near(a.c,j);if(v>bn){bn=v;bj=j;}}
  if(bj>=0&&bn>=own*3&&s.rng()<p){L0[i].pop--;L0[bj].pop++;a.civ=L0[bj].id;}}}
function annex(s,w,l,how){for(const a of s.agents)if(a.civ===l.id)a.civ=w.id;w.pop+=l.pop;w.annexed=(w.annexed||0)+1;hist(s,l,{by:w.name});
 both(s,w,l,how==='war'?'bad':'civ',how==='sub'?L(`합병 — ${SJ(w.name)} 괴뢰국 ${OB(l.name)} 한 나라로 합쳤습니다(개체군 ${l.pop}개)`,`Annexation — ${w.name} absorbed its puppet state ${l.name} (${l.pop} populations)`):how==='war'?L(`합병 — ${SJ(w.name)} ${OB(l.name)} 정복했습니다. 개체군 ${l.pop}개가 합쳐졌습니다`,`Annexation — ${w.name} conquered ${l.name}: ${l.pop} populations were absorbed`):L(`${WA(w.name)} ${SJ(l.name)} 하나로 합쳤습니다`,`${w.name} and ${l.name} merged into one`));
 drop(s,l);}
function drop(s,c){s.civs=civs(s).filter(o=>o!==c);if(s.dip)for(const k in s.dip)if(k.split('-').includes(String(c.id)))delete s.dip[k];for(const o of s.civs)if(o.lord===c.id){o.lord=0;o.sub=null;o.subY=s.years;}sync(s);}
function diplomacy(s,tk){ // 정체로 지질 시간(1단계 > 1000년)이 흐르는 동안에는 국제 정세를 따로 계산하지 않습니다
 const L0=civs(s);if(L0.length<2||tk>1000)return;s.dip=s.dip||{};const B=borders(s);assimilate(s,B,tk);
 const K=B.K,bd=new Float32Array(K*K);for(const a of s.agents){if(!a.civ)continue;const i=B.ix[a.civ];if(i==null)continue;for(let j=0;j<K;j++)if(j!==i&&B.near(a.c,j)>0)bd[i*K+j]++;}
 const list=L0.slice();
 for(let i=0;i<K;i++)for(let j=i+1;j<K;j++){const a=list[i],b=list[j];if(!s.civM[a.id]||!s.civM[b.id])continue;
  const border=(bd[i*K+j]+bd[j*K+i])/2,mx=Math.max(a.stage,b.stage),mn=Math.min(a.stage,b.stage),key=PK(a.id,b.id);let d=s.dip[key];
  const kin=a.parent===b.id||b.parent===a.id||(a.parent&&a.parent===b.parent);
  if(!d){ // 첫 만남: 국경이 닿거나, 배(고대 이후)로 바다를 건너거나, 전 지구가 이어질 때(산업 이후)
   const pc=border>0||mx>=3?1:mx>=2?1-Math.exp(-tk/1500):kin?1:0;if(!pc||s.rng()>=pc)continue;
   d=s.dip[key]={a:a.id,b:b.id,rel:kin?15:0,st:'none',since:s.years,met:s.years,tmp:(s.rng()+s.rng()+s.rng()-1.5)*50};
   if(!kin)both(s,a,b,s.civMet?null:'event',L(`첫 만남 — ${WA(a.name)} ${SJ(b.name)} 서로를 알게 되었습니다`,`First contact — ${a.name} and ${b.name} discovered each other`));if(!kin)s.civMet=1;}
  d.border=border;const tau=TAU(mx),age=s.years-d.since;
  if(s.rng()<1-Math.exp(-tk/(tau*4)))d.tmp=(s.rng()+s.rng()+s.rng()-1.5)*66; // 지도자·종교·유행이 바뀌며 서로를 보는 눈도 달라집니다
  const soc=((a.soc==null?0.8:a.soc)+(b.soc==null?0.8:b.soc))/2,ag=((a.aggr||0)+(b.aggr||0))/2;let foe=0;for(const o of list)if(o!==a&&o!==b&&s.civM[o.id]&&(dip(s,a,o)||{}).st==='war'&&(dip(s,b,o)||{}).st==='war')foe=1;
  const peace=(a.peaceUntil>s.years||b.peaceUntil>s.years)?35:0;
  const want=8+d.tmp+(kin?12:0)+40*(soc-0.75)-70*(ag-0.3)-Math.min(18,border*1.5)+(d.st==='friend'?10:d.st==='ally'?18:0)+foe*25-(mx-mn)*5+peace;
  d.want=want;if(d.st!=='war'){d.rel+=(want-d.rel)*(1-Math.exp(-tk/tau))+(s.rng()+s.rng()-1)*16*Math.sqrt(Math.min(1,tk/tau));d.rel=clamp(d.rel,-100,100);}
  if(d.st==='war'){ // 전쟁: 힘(인구 × 기술 + 동맹)이 약한 쪽이 더 잃고, 국경의 땅을 빼앗깁니다
   const tw=TWAR(mx),pa=power(s,a),pb=power(s,b),f=1-Math.exp(-tk/tw*0.22),qa=pb/(pa+pb),qb=1-qa;
   const ka=kill(s,a,f*qa),kb=kill(s,b,f*qb);d.loss[a.id]+=ka;d.loss[b.id]+=kb;
   const w=pa>=pb?a:b,l=w===a?b:a,wi=B.ix[w.id];for(const q of s.agents)if(q.civ===l.id&&B.near(q.c,wi)>0&&s.rng()<Math.min(0.4,tk/tw*0.25)){q.civ=w.id;w.pop++;l.pop--;}
   if(!d.nukeTry&&(a.nukes&&a.stage>=4||b.nukes&&b.stage>=4)){d.nukeTry=1;if(s.rng()<0.12+0.35*ag*(a.nukes&&b.nukes?0.6:1)){
     const n=kill(s,a,0.5)+kill(s,b,0.5);s.fx.dust=Math.min(1,s.fx.dust+0.6);s.fx.uv=Math.max(s.fx.uv,0.4);for(const c of [a,b]){c.collapsedFrom=c.stage;c.stage=Math.max(0,c.stage-3);c.since=s.years;c.collapses++;c.lastCollapse=s.years;}
     both(s,a,b,'bad',L(`핵전쟁 — ${WA(a.name)} ${SJ(b.name)} 핵무기를 썼습니다. 개체군 ${n}개를 잃고 두 문명이 함께 무너졌습니다`,`Nuclear war — ${a.name} and ${b.name} used nuclear weapons. ${n} populations were lost and both civilizations collapsed`));truce(s,d,-30);updateClimate(s);continue;}}
   if(s.rng()<1-Math.exp(-tk/tw)||l.pop<3){const ratio=Math.max(pa,pb)/Math.min(pa,pb);
    if(l.pop>0&&(l.pop<3||ratio>2)){const u=s.rng(),own=lordOf(s,w); // 크게 지면: 합병되거나, 괴뢰국·피보호국이 되거나, 땅만 잃습니다
     if(l.pop<3||u<0.22){annex(s,w,l,'war');continue;}
     if(!own&&u<0.62){subject(s,w,l,'puppet',L(`괴뢰국 — 전쟁에서 진 ${SJ(l.name)} ${w.name}의 괴뢰국이 되었습니다. 외교와 전쟁을 ${SJ(w.name)} 정합니다`,`Puppet state — defeated in war, ${l.name} became a puppet of ${w.name}, which now decides its diplomacy and wars`));continue;}
     if(!own&&u<0.75){subject(s,w,l,'prot',L(`피보호국 — 전쟁에서 진 ${SJ(l.name)} 자치를 지키는 대신 ${w.name}의 보호를 받아들였습니다`,`Protectorate — defeated in war, ${l.name} kept self-rule but accepted the protection of ${w.name}`));continue;}}
    truce(s,d,-28);for(const [x,y] of [[a,b],[b,a]])for(const v of vassals(s,x)){const q=dip(s,v,y);if(q&&q.st==='war')truce(s,q,-28);}both(s,a,b,'event',ratio>1.4?L(`휴전 — ${SJ(w.name)} ${WA(l.name)}의 전쟁에서 이겨 국경의 땅을 얻었습니다(잃은 개체군 ${d.loss[a.id]+d.loss[b.id]}개)`,`Truce — ${w.name} won its war with ${l.name} and gained border land (${d.loss[a.id]+d.loss[b.id]} populations lost)`):L(`휴전 — ${WA(a.name)} ${SJ(b.name)} 승부를 내지 못하고 평화 협정을 맺었습니다(잃은 개체군 ${d.loss[a.id]+d.loss[b.id]}개)`,`Truce — ${a.name} and ${b.name} fought to a draw and signed a peace treaty (${d.loss[a.id]+d.loss[b.id]} populations lost)`));}
   continue;}
  if(bound(a,b)){subTie(s,a,b,d,tk,tau);continue;}
  const pupA=a.sub==='puppet'&&lordOf(s,a),pupB=b.sub==='puppet'&&lordOf(s,b); // 괴뢰국의 외교는 종주국을 따라갑니다
  for(const [v,w,o] of [[a,pupA,b],[b,pupB,a]])if(w&&w!==o){const q=dip(s,w,o);if(q)d.rel+=(clamp(q.rel,-60,60)-d.rel)*(1-Math.exp(-tk/tau*2));}
  const inTruce=d.truce>s.years,pw=!inTruce&&!pupA&&!pupB&&d.rel<-34?1-Math.exp(-tk/(tau*2)*(border>0||mx>=3?1:0.25)*(d.st==='sever'?1.3:d.st==='cold'?0.8:0.3)):0;
  if(!peace&&pw>0&&s.rng()<pw){const who=a.pop>=b.pop?a:b;startWar(s,a,b,d,border>0?L('국경 다툼','a border dispute'):mx>=3?L('자원과 바닷길 다툼','a struggle over resources and sea routes'):L('해묵은 원한','an old grudge'));continue;}
  // 스스로 보호를 청함: 힘 차이가 크고 사이가 나쁘지 않은데, 다른 문명에게 위협받는 약한 문명
  if(mn>=1&&d.rel>8&&!a.lord&&!b.lord){const wa=might(a),wb=might(b),w=wa>=wb?a:b,l=w===a?b:a,q=Math.max(wa,wb)/Math.min(wa,wb);if(q>2&&!vassals(s,l).length){let thr=q>4?0.5:0;for(const o of list)if(o!==w&&o!==l&&s.civM[o.id]){const z=(dip(s,l,o)||{}).st;if(z==='war')thr=3;else if(z==='sever'||z==='cold')thr=Math.max(thr,1);}
   if(thr&&s.rng()<1-Math.exp(-tk*thr/(tau*4))){subject(s,w,l,'prot',L(`피보호국 — ${SJ(l.name)} 스스로 ${w.name}의 보호를 청했습니다. 나라 안의 일은 스스로 정하고, 공격받으면 ${SJ(w.name)} 함께 싸웁니다`,`Protectorate — ${l.name} asked ${w.name} for protection. It keeps self-rule, and ${w.name} will fight anyone who attacks it`));
    for(const o of list)if(o!==w&&s.civM[o.id]&&(dip(s,l,o)||{}).st==='war'){const z=dip(s,w,o);if(z&&z.st!=='war'&&z.st!=='ally'&&!bound(w,o))startWar(s,w,o,z,L(`${OB(l.name)} 지키려고 참전`,`stepping in to protect ${l.name}`),1);}continue;}}}
  if(age<tau*0.4)continue; // 관계의 이름은 너무 자주 바뀌지 않습니다
  const o=d.st;let n=lvOf(d.rel,o);if(n==='ally'&&mn<1)n='friend';const LV=E.DIPL,x=LV.indexOf(o),y=LV.indexOf(n);if(y>x+1)n=LV[x+1];else if(y<x-1&&x>1)n=LV[x-1]; // 한 단계씩 오르내립니다
  if(n!==o){setSt(s,d,n);const up=LV.indexOf(n)>x;
   const T={ally:['event',L(`동맹 — ${WA(a.name)} ${SJ(b.name)} 서로를 지키기로 약속했습니다`,`Alliance — ${a.name} and ${b.name} pledged to defend each other`)],friend:up?['event',L(`우호 — ${WA(a.name)} ${SJ(b.name)} 물건과 지식을 주고받는 사이가 되었습니다`,`Friendship — ${a.name} and ${b.name} began exchanging goods and knowledge`)]:['event',L(`동맹이 깨졌습니다 — ${WA(a.name)} ${b.name}`,`Alliance broken — ${a.name} and ${b.name}`)],
    none:[null,up?L(`긴장이 풀렸습니다 — ${WA(a.name)} ${b.name}`,`Tension eased — ${a.name} and ${b.name}`):L(`사이가 식었습니다 — ${WA(a.name)} ${b.name}`,`Relations cooled — ${a.name} and ${b.name}`)],cold:[null,up?L(`국교 회복 — ${WA(a.name)} ${SJ(b.name)} 다시 사절을 주고받지만 아직 적대합니다`,`Ties restored — ${a.name} and ${b.name} exchange envoys again but remain hostile`):L(`적대 — ${WA(a.name)} ${b.name}의 사이가 나빠졌습니다`,`Hostility — relations between ${a.name} and ${b.name} have soured`)],
    sever:['event',L(`단절 — ${WA(a.name)} ${SJ(b.name)} 사절을 돌려보내고 왕래를 끊었습니다`,`Severed — ${a.name} and ${b.name} expelled envoys and cut all ties`)]}[n];
   both(s,a,b,T[0],T[1]);}
 }}

// 종주국과 종속국 사이: 피보호국 → 괴뢰국 → 합병으로 묶이거나, 종주국이 약해지거나 사이가 나빠지면 독립합니다
function subTie(s,a,b,d,tk,tau){const v=a.lord===b.id?a:b,w=v===a?b:a,pup=v.sub==='puppet',q=might(w)/might(v),age=s.years-v.subY,H=k=>s.rng()<1-Math.exp(-tk/(tau*k));
 if(!pup&&d.rel<20)d.rel+=(20-d.rel)*(1-Math.exp(-tk/tau));setSt2(s,d);if(age<tau*1.5)return;
 const weak=q<1.2||s.years-(w.lastCollapse||-1e12)<tau;
 if((weak||d.rel<-30)&&H(weak?1.5:4)){
  if(pup&&!weak||pup&&s.rng()<0.4){release(s,v,L(`독립 전쟁 — 괴뢰국이던 ${SJ(v.name)} ${w.name}에 맞서 일어났습니다`,`War of independence — the puppet state ${v.name} rose against ${w.name}`),'bad');startWar(s,v,w,d,L('독립 전쟁','a war of independence'));}
  else release(s,v,L(`독립 — ${SJ(v.name)} ${w.name}의 ${pup?'지배':'보호'}에서 벗어나 온전히 홀로 섰습니다`,`Independence — ${v.name} left the ${pup?'control':'protection'} of ${w.name}`));return;}
 if(!pup&&q>2.5&&H(9)){v.sub='puppet';v.subY=s.years;both(s,w,v,'civ',L(`괴뢰국 — ${SJ(w.name)} 피보호국 ${v.name}의 외교와 군대까지 손에 넣었습니다`,`Puppet state — ${w.name} took over the diplomacy and army of its protectorate ${v.name}`),'civ_sub');}
 else if(pup&&q>3&&d.rel>-25&&H(10))annex(s,w,v,'sub');}
function setSt2(s,d){const n=lvOf(d.rel,d.st);if(n!==d.st&&s.years-d.since>TAU(1)*0.1)setSt(s,d,n);}

/* ---------- 분열: 멀리 떨어진 무리가 독립합니다 ---------- */
const SPLIT=[0.08,0.9,1.1,1.2,0.6,0.15]; // 1000년당 갈라질 비율(농업·고대에는 넓은 땅을 다스리기 어렵고, 근대에는 독립 운동이 잦습니다)
function vec(s,c){const a=s.cell.lat[c]*Math.PI/180,o=s.cell.lon[c]*Math.PI/180;return [Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a)];}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const n=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/n,v[1]/n,v[2]/n];};
function trySplit(s,c,mem,tk,force){
 if(civs(s).length>=E.CIV_MAX||mem.length<(force?6:civs(s).length>1?10:8)||c.stage>5)return null;
 if(!force){const tot=civs(s).length,p=1-Math.exp(-SPLIT[c.stage]*tk/1000*Math.max(tot>1?0:0.7,Math.min(2,Math.sqrt(mem.length/60)))/tot*(tot>1?1:2.5));if(s.years-c.splitY<Math.min(8000,CIV_ST[c.stage].dur*0.15)||s.rng()>=p)return null;}
 const tot1=civs(s).length===1; // 문명이 하나뿐일 때는 더 쉽게 갈라집니다(견줄 이웃이 없어 하나로 묶어 둘 힘도 약합니다)
 const P=mem.map(a=>vec(s,a.c));let u=P[Math.floor(s.rng()*P.length)],v=P.reduce((b,q)=>dot(q,u)<dot(b,u)?q:b,P[0]);u=P.reduce((b,q)=>dot(q,v)<dot(b,v)?q:b,P[0]);
 let side=null;for(let it=0;it<6;it++){side=P.map(q=>dot(q,u)>=dot(q,v)?0:1);const m=[[0,0,0],[0,0,0]];P.forEach((q,i)=>{const t=m[side[i]];t[0]+=q[0];t[1]+=q[1];t[2]+=q[2];});u=unit(m[0]);v=unit(m[1]);}
 const n1=side.reduce((a,b)=>a+b,0),n0=side.length-n1,small=n1<=n0?1:0,ns=Math.min(n0,n1),sep=Math.acos(clamp(dot(u,v),-1,1))*180/Math.PI;
 if(ns<3||(!force&&(ns<(tot1?3:4)||s.rng()>sep/(tot1?25:45))))return null; // 가까이 모여 살면 잘 갈라지지 않습니다
 const mid=unit([u[0]+v[0],u[1]+v[1],u[2]+v[2]]),lat=Math.asin(clamp(mid[2],-1,1))*180/Math.PI,lon=Math.atan2(mid[1],mid[0])*180/Math.PI,mc=clamp(Math.floor((90-lat)/180*s.H),0,s.H-1)*s.W+((Math.floor((lon+180)/360*s.W)%s.W)+s.W)%s.W;
 const why=s.cell.ocean[mc]&&c.landFrac>0.5?L('바다가 두 무리를 갈라놓아 말과 풍습이 달라졌습니다','a sea divided the two groups until language and customs drifted apart'):[L('먹이와 땅을 찾아 멀리 떠난 무리가 따로 살기 시작했습니다','a band that wandered far for food and land began living apart'),L('멀리 떨어진 마을들이 독립했습니다','distant villages became independent'),L('먼 지방의 도시들이 스스로 왕을 세웠습니다','cities in a far province crowned their own ruler'),L('식민지가 독립을 선언했습니다','colonies declared independence'),L('생각이 다른 지역이 분리 독립을 이뤘습니다','a region with different ideals seceded'),L('다른 미래를 꿈꾼 지역이 갈라섰습니다','a region dreaming of a different future broke away')][c.stage];
 const cnt={};let bs=c.spNow!=null?c.spNow:c.sp,bn=0;mem.forEach((a,i)=>{if(side[i]===small){const k=cnt[a.sp]=(cnt[a.sp]||0)+1;if(k>bn){bn=k;bs=a.sp;}}});
 const r=s.rng,d=add(s,{sp:bs,T0:c.T0,stage:c.stage,emit:c.emit,growth:clamp(c.growth*(0.75+0.6*r()),0.4,3),nukes:c.nukes&&r()<0.4,wild:c.wild,parent:c.id,parentName:c.name,asked:Object.assign({},c.asked),landTry:c.landTry,landY:c.landY,peak:ns,pop:ns});
 mem.forEach((a,i)=>{if(side[i]===small)a.civ=d.id;});c.pop=mem.length-ns;c.splitY=s.years;c.splits=(c.splits||0)+1;s.civSplits=(s.civSplits||0)+1;
 both(s,c,d,'civ',L(`분열 — ${c.name}에서 ${SJ(d.name)} 갈라져 나왔습니다(개체군 ${ns}개). ${why}`,`Split — ${d.name} broke away from ${c.name} (${ns} populations): ${why}`),'civ_multi');
 if(c.stage>=2&&!c.lord&&s.rng()<0.35){s.dip=s.dip||{};s.dip[PK(c.id,d.id)]={a:c.id,b:d.id,rel:25,st:'friend',since:s.years,met:s.years,tmp:0,border:0};const pu=s.rng()<0.35; // 멀리 떨어진 식민지가 완전히 갈라서지 않고 종속국으로 남기도 합니다
  subject(s,c,d,pu?'puppet':'prot',pu?L(`괴뢰국 — ${NS(d.name)} 따로 나라를 세웠지만 외교와 군대는 여전히 ${SJ(c.name)} 쥐고 있습니다`,`Puppet state — ${d.name} has its own government, but ${c.name} still controls its diplomacy and army`):L(`피보호국 — ${NS(d.name)} 스스로 다스리되 ${c.name}의 보호를 받기로 했습니다`,`Protectorate — ${d.name} rules itself under the protection of ${c.name}`));}
 s.anim.push({k:'era',txt:d.name+(d.sub?' · '+E.SUB[d.sub][0]:L(' 독립',' breaks away'))});return d;}
E.civSplit=(s,id)=>{const c=civById(s,id);return c?trySplit(s,c,E.civMembers(s,c),s.cfg.tick,true):null;};

// 수중 농업 문명의 육상 진화 시도: 농업 혁명 단계의 물속 문명은 물가에 밭을 일구며 몸이 뭍에 맞게 조금씩 바뀝니다.
// 육상 적응 50% 이상 + 문명 개체군의 절반 이상이 육지에 살면 '정착'으로 보고 멈춥니다.
function civLandTry(s,c,mem,tk){
 // 시작: 농업 혁명 단계의 물속 문명. 한번 시작하면 붕괴로 수렵·채집 단계(0)로 밀려나도 멈추지 않고 이어 갑니다.
 // 정착 전에는 다음 단계로 넘어가지 않습니다(아래 block) → '단계를 벗어나 중간에 멈춤'이 없습니다.
 const settled=c.hab>=0.5&&c.landFrac>=0.5;
 const on=!settled&&(c.landTry||c.aquatic&&(c.stage===1||c.stage>1&&c.fedBy));
 if(on&&!c.landTry){c.landTry=true;c.landY=c.landY||s.years;civLog(s,c,'civ',L(`${SJ(c.name)} 육상 진화를 시도합니다 — 물가에 밭을 일구며 몸이 조금씩 뭍에 맞게 바뀌어 갑니다`,`${c.name} attempts to evolve onto land — farming the shores, its body slowly adapts to dry ground`));s.anim.push({k:'era',txt:c.name+L(' · 육상 진화 시도',' · Land-evolution attempt')});}
 else if(!on&&c.landTry){c.landTry=false;const t=E.fmtYears(s.years-(c.landY||s.years));
  if(settled){c.landDone=s.years;civLog(s,c,'good',L(`${SJ(c.name)} 육지에 정착했습니다 — 육상 진화 시도 성공(${t} 걸림)`,`${c.name} has settled on land — the land-evolution attempt succeeded (${t})`));}
  else logEv(s,'event',L(`${c.name}의 육상 진화 시도가 멈췄습니다`,`${c.name}'s land-evolution attempt paused`));}
 if(!c.landTry)return;
 if(tk<=100){if(s.t%4)return;tk*=4;} // 촘촘한 시간에서는 네 단계마다 몰아서 계산합니다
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
 for(const id of sps){const sp=s.species[id];if(!sp)continue;push(sp.ref,true,refH);reDesc(sp);}
}
function reDesc(sp){sp.now=null;sp._V=null;} // 이름표와 아이콘은 engine.js가 25단계마다 무리의 평균 모습으로 고칩니다

/* 공기에 남은 CO₂의 47%는 수백 년, 35%는 수천 년에 걸쳐 바다로 갑니다(engine.js의 s.fos가 거둡니다). 메탄은 10년이면 사라져 쌓이지 않고 배출량에 비례하는 만큼만 남습니다: 농경 시대 약 0.25 ppm, 산업 시대 약 1.3 ppm */
function fossil(s,x){const f=s.fos||(s.fos=[0,0]);f[0]+=0.47*x;f[1]+=0.35*x;}
/* ---------- 한 문명의 한 단계 ---------- */
function civOne(s,c,mem,tk,total,occ){
 const C=s.cell;let land=0,hab=0,via=0,aggr=0,soc=0;for(const a of mem){if(!C.ocean[a.c])land++;hab+=a.ph.V.habitat;via+=a.via;aggr+=a.ph.V.aggress;soc+=a.ph.V.social;}
 const M=mem.length;hab/=M;via/=M;aggr/=M;c.soc=soc/M;c.aquatic=hab<0.5;c.hab=hab;c.landFrac=land/M;c.pop=M;c.via=via;c.aggr=aggr;if(M>c.peak)c.peak=M;
 // 문명을 이끄는 종: 구성원은 세대를 거치며 새 종으로 갈라집니다(계통은 이어짐). 세운 종이 '멸종'으로 보여도 후손 종이 문명을 이어 가므로, 지금 가장 많은 종을 따로 기록합니다
 {const cnt={};let bi=c.sp,bn=-1;for(const a of mem){const v=(cnt[a.sp]=(cnt[a.sp]||0)+1);if(v>bn){bn=v;bi=a.sp;}}c.spNow=bi;c.spCnt=cnt;}
 civLandTry(s,c,mem,tk);
 // 문명 구성원: 협력·도구로 더 잘 살고 더 잘 퍼집니다
 const f=Math.min(1,tk/500);if(total<s.cfg.cap*0.2||M<s.cfg.cap*0.05){const bo=1+0.04*(c.stage+1)*c.growth*f;for(const a of mem)a.B=Math.min(a.ph.Bmax,a.B*bo+(0.02+0.04*c.stage)*f);}
 // 다른 생물에 대한 압력(서식지 잠식·사냥)
 if(c.stage>=1){occ.fill(0);for(const a of mem)occ[a.c]=1;const press=Math.min(0.12,0.01*c.stage*(c.wild==='hunt'?1.8:c.wild==='keep'?0.6:1)*Math.min(1,tk/1000));for(const a of s.agents){if(a.civ||!occ[a.c])continue;if(c.wild==='keep'&&a.ph.wP>0.5){a.B=Math.min(a.ph.Bmax,a.B*1.05);continue;}a.B*=1-press;}}
 // 배출(산업 이후). 인류는 약 170년간 대기 CO2를 약 0.00013 bar 늘렸습니다. 문명이 여럿이면 행성 전체의 배출을 인구만큼 나눠 가집니다
 if(c.stage>=3){const e=8e-5*(tk/100)*Math.min(1.5,total/100)*(M/total)*c.emit*(c.stage>=4?1.3:1),x=Math.min(e,0.01);s.atm.CO2+=x;fossil(s,x);s.ch4C+=1.3e-6*Math.min(1.5,total/100)*(M/total)*c.emit;c.co2rate=e/(tk/100);}else{if(c.stage>=1)s.ch4C+=2.5e-7*(M/total);c.co2rate=0;}
 c.defense=c.stage>=5?0.95:c.stage>=4?0.5:0;
 let block=null;
 if(c.stage>=1&&c.aquatic)block=L('물속에서는 불을 피울 수 없어 금속·기계 문명으로 나아갈 수 없습니다(육상 적응 50% 이상 필요)','Fire cannot be lit underwater, so it cannot advance to metal and machines (needs 50%+ land adaptation)');
 else if(c.landTry)block=L('뭍으로 옮겨 가는 중입니다: 구성원 절반 이상이 육지에 정착해야 금속·기계 문명으로 나아갈 수 있습니다(육상 진화 시도 중)','Still moving ashore: at least half of its populations must settle on land before it can advance to metal and machines (land-evolution attempt in progress)');
 else if(c.stage>=1&&s.atm.O2<0.1)block=L('대기 산소가 0.1 bar보다 적어 불이 잘 붙지 않습니다(금속을 녹이려면 불이 필요)','Atmospheric oxygen below 0.1 bar makes fire hard to sustain (smelting metal needs fire)');
 c.block=block;if(block){if(!c.landTry||s.years-(c.landY||s.years)>3e5)c.blockT=(c.blockT||0)+tk;}else c.blockT=0;
 // 기술 전파: 교역·동맹 상대가 더 앞서 있으면 따라잡기가 빨라집니다. 전쟁 중에는 발전이 더딥니다
 let sp=1;const shut=o=>c.lord===o.id&&!c.taught; /* 기술을 나눠 주지 않는 종주국에게서는 배우지 못합니다 */for(const o of mates(s,c,'friend'))if(o.stage>c.stage&&!shut(o))sp+=0.6;for(const o of mates(s,c,'sever'))sp*=0.93;{const w=lordOf(s,c);if(w){if(w.stage>c.stage&&c.taught)sp+=0.8;if(c.sub==='puppet')sp*=0.85;}for(const v of vassals(s,c))sp+=v.sub==='puppet'?0.1:0.05;} /* 기술을 나눠 주는 종주국에게는 빨리 배우고, 괴뢰국은 조공을 바쳐 종주국의 발전을 돕습니다 */for(const o of mates(s,c,'ally'))if(o.stage>c.stage&&!shut(o))sp+=1;const wars=mates(s,c,'war').length;if(wars)sp*=0.6;c.tech=sp;
 if(!block&&c.stage<6&&!s.pending){const p=1-Math.exp(-tk/CIV_ST[c.stage].dur*Math.sqrt(c.growth)*sp);if(s.rng()<p){advance(s,c);
   if(c.stage===6){const w=lordOf(s,c);leave(s,c);if(w)leave(s,w,c);return;}}}
 // 붕괴 위험(1000년당): 내전·기후·핵. 다른 문명과의 전쟁은 외교에서 따로 계산합니다
 const agr=c.stage===1?0.1:1; // 농업 혁명 단계: 정착 농경은 쉽게 무너지지 않습니다(붕괴 위험 1/10). 무너져도 아래에서 후퇴하지 않을 확률이 따로 있습니다
 const many=civs(s).length>1,pf=(c.peaceUntil>s.years?0.2:1)*(many?wars?1.5:0.5:1);
 const war=0.012*aggr*(1+c.stage)*agr*pf,clim=(Math.max(0,0.45-via)*0.04+(c.stage>=3?Math.max(0,(s.clim.Ts-c.T0)-2)*0.05:0))*agr,nuke=c.nukes&&c.stage>=4?0.6*(0.3+aggr)*pf:0;
 c.risk={war,clim,nuke};
 if(c.stage>=1&&c.stage<6){let p=1-Math.exp(-(war+clim+nuke)*tk/1000);if(tk>2e4)p=Math.min(p,0.08);const fw=c.forceWar;c.forceWar=0;if(fw)p=1;if(s.rng()<p){
  const r=fw?nuke:s.rng()*(war+clim+nuke);let why,kl,dr;
  if(r<nuke){why=L('핵전쟁','nuclear war');kl=0.75;dr=c.stage;s.fx.dust=Math.min(1,s.fx.dust+0.7);s.fx.uv=Math.max(s.fx.uv,0.4);}
  else if(fw||r<nuke+war){why=many?L('내전','civil war'):L('대전쟁','great war');kl=0.45;dr=c.stage>=2?Math.min(c.stage-1,2):c.stage;}
  else{why=L('기후 재앙과 기근','climate disaster and famine');kl=0.4;dr=Math.min(c.stage,1);}
  // 농업 혁명 단계: 대전쟁·기근으로 개체군을 크게 잃어도 밭과 마을이 남으면 수렵·채집으로 돌아가지 않을 수 있습니다
  let held=false;if(c.stage===1&&dr>0&&r>=nuke){const ph=0.5+(c.wild==='keep'?0.15:c.wild==='hunt'?-0.1:0)+Math.min(0.15,(s.years-c.since)/4e4);if(s.rng()<ph){held=true;dr=0;}}
  const k=kill(s,c,kl);
  if(held){c.held=(c.held||0)+1;c.lastCrisis=s.years;civLog(s,c,'bad',L(`${SJ(c.name)} ${OB(why)} 견뎌 냈습니다 — 개체군 ${k}개를 잃었지만 밭과 마을이 남아 농업 혁명 단계를 지켰습니다`,`${c.name} survived a ${why} — lost ${k} populations, but its fields and villages held, so it stays in the Agricultural Revolution`));}
  else{c.stage=Math.max(0,c.stage-dr);c.since=s.years;c.collapses++;c.lastCollapse=s.years;c.collapsedFrom=c.stage+dr;
   civLog(s,c,'bad',L(`${c.name} 붕괴 — ${josa(why,'으로','로')} 개체군 ${k}개를 잃고 ${CIV_ST[c.stage].n} 단계로 후퇴했습니다`,`${c.name} collapsed (${why}) — lost ${k} populations and fell back to the ${CIV_ST[c.stage].n} stage`));}
  updateClimate(s);}}
 if(c.collapses&&c.stage>(c.collapsedFrom||0))c.recovered=true;
}
function pace(s){ // 시간 흐름: 앞선 문명에 맞춰 촘촘하게. 모두 막혀 있거나 문명이 없으면 지질 시간으로
 const A=civs(s);
 if(!A.length){if(s.baseTick&&s.cfg.tick!==s.baseTick){E.setTick(s,s.baseTick);logEv(s,'event',L('시간 흐름이 지질 시간(1단계='+E.fmtYears(s.baseTick)+')으로 돌아왔습니다','Time returned to geological pace (1 step = '+E.fmtYears(s.baseTick)+')'));}return;}
 const act=A.filter(c=>!c.block||c.blockT<=5e4);
 if(!act.length){if(s.baseTick&&s.cfg.tick<s.baseTick){const c=s.civ;E.setTick(s,s.baseTick);for(const o of A)o.wasBlocked=1;civLog(s,c,'event',A.length>1?L('모든 문명이 정체에 빠졌습니다. 시간 흐름을 지질 시간으로 되돌립니다','Every civilization has stagnated. Time returns to geological pace'):L(`${SJ(c.name)} 정체에 빠졌습니다(${c.block.split('(')[0]}). 시간 흐름을 지질 시간으로 되돌립니다`,`${c.name} has stagnated (${c.block.split('(')[0]}). Time returns to geological pace`));}return;}
 const w=act.find(c=>c.wasBlocked&&c.stage>=1);
 if(s.cfg.tick>1000&&w){for(const o of act)o.wasBlocked=0;if(!s.baseTick)s.baseTick=s.cfg.tick;civLog(s,w,'event',L(`${w.name}의 정체가 풀렸습니다. 시간 흐름을 다시 늦춥니다`,`${w.name}'s stagnation ended. Time slows down again`));}
 else if(s.cfg.tick>1000)return;
 const t=act.reduce((m,c)=>Math.min(m,TICK(c)),500);if(s.cfg.tick!==t)E.setTick(s,t);}
function civTick(s){
 s.ch4C=0;civs(s);if(s.cfg.civ>0.5)guide(s);
 if(!s.civs.length){if(!s.civWin&&s.t%5===0){const q=civCandidate(s);if(q&&reqOK(q.V,q.sp.n))civForm(s,q.sp);}return;}
 const tk=s.dt||s.cfg.tick;
 // 문명에 속하지 않은 다른 종도 조건을 갖추면 스스로 문명을 세울 수 있습니다
 if(!s.civWin&&s.t%5===0&&s.civs.length<E.CIV_MAX&&s.rng()<1-Math.exp(-5*tk/2.5e4/(1+s.civs.length))){const n={};for(const a of s.agents)if(!a.civ)n[a.sp]=(n[a.sp]||0)+1;let b=-1;for(const k in n)if(n[k]>=E.CIV_REQ.n&&(b<0||n[k]>n[b])&&reqOK(decode(s.species[k].ref),n[k]))b=+k;if(b>=0)civForm(s,s.species[b]);}
 const G={};for(const c of s.civs)G[c.id]=[];let total=0;for(const a of s.agents)if(a.civ){if(G[a.civ]){G[a.civ].push(a);total++;}else a.civ=0;}
 const occ=new Uint8Array(s.W*s.H),top=s.civs.reduce((m,c)=>Math.max(m,c.stage),0);
 s.civShare=total/s.cfg.cap;s.civFull=s.civShare>[0.3,0.45,0.55,0.62,0.68,0.7][Math.min(5,top)]; // 문명이 먹여 살릴 수 있는 인구의 상한: 기술이 늘수록 커집니다
 for(const c of s.civs.slice()){if(!s.civM[c.id])continue;const mem=G[c.id];
  if(!mem.length){civLog(s,c,'bad',L(`${SJ(c.name)} 사라졌습니다 — 문명을 이룬 개체군이 모두 사라졌습니다`,`${c.name} has vanished — every population that formed it is gone`));hist(s,c,{});drop(s,c);continue;}
  civOne(s,c,mem,tk,total,occ);}
 if(tk<=1000)for(const c of s.civs.slice())trySplit(s,c,E.civMembers(s,c),tk);
 shareTech(s);
 for(const c of s.civs)c.pop=0;for(const a of s.agents)if(a.civ&&s.civM[a.civ])s.civM[a.civ].pop++;
 diplomacy(s,tk);sync(s);pace(s);
 if(s.cfg.civ>0.5&&!s.agents.length)guide(s); // 전쟁·재난으로 이번 단계에 모두 쓰러졌을 때
 if(s.civs.length>(s.civPeak||0))s.civPeak=s.civs.length;
}
E.civTick=civTick;

/* ---------- 문명을 향한 진화(스위치) ----------
 자연 진화에 맡기되 일정보다 늦으면 도와줍니다. 기한은 별의 남은 수명에 맞춥니다(태양형 약 42억 년).
 ① 생명이 다 죽어 가면 피난처에 환경에 맞는 후손을 남깁니다 ② 기한의 45%까지 진핵세포가 없으면 세포 내 공생을 일으킵니다
 ③ 55%부터 한 계통의 다세포성·뇌·사회성·몸집을 정해진 길에 맞춰 조금씩 올립니다 ④ 기한이 되면 그 계통이 문명을 세웁니다 */
const GOAL={multicell:0.95,neural:0.94,social:0.88,size:0.06,motility:0.5,sensing:0.45,parental:0.4,maturity:0.6};
function bestCells(s,ph,k){const N=s.W*s.H,sc=[];for(let c=0;c<N;c++)sc.push([c,stressAt(ph,s,c,null)*(0.25+Math.min(1,energyAt(ph,s,c)))]);sc.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);return sc.slice(0,k).map(x=>x[0]);}
function set(g,k,v){g[GI[k]]=toNorm(GI[k],v);}
function fitTo(s,g0,smart){ // 유전체를 지금 이 행성의 환경에 맞춥니다(가장 견딜 만한 칸을 찾아 그 칸의 온도·염도·산성도에 적응)
 const C=s.cell,N=s.W*s.H;let best=null;
 const lands=[0,1].filter(l=>l?s.oceanFrac<0.98:s.oceanFrac>0.01&&!s.evap);if(!lands.length)lands.push(1);
 for(const land of lands)for(const dp of land?[0.1]:[0.1,0.85])for(const src of ['photo','chemo','hetero']){if(src==='hetero'&&(!smart||s.agents.length<80))continue;
  const g=new Float32Array(g0),V=decode(g);set(g,'habitat',land?0.75:Math.min(0.2,V.habitat));set(g,'depth',dp);
  const mix=smart?0.35:0.15;for(const k of ['photo','chemo','hetero'])g[GI[k]]=k===src?1-mix:0;g[GI.hetero]=Math.max(g[GI.hetero],mix);normShare(g);
  set(g,'pigment',E.bestPig(s.star.T,V.oxygenic_i,land?null:Math.round(dp*(E.ZL-1))).l);
  set(g,'phopt',s.seaPH==null?s.p.ph:s.seaPH);set(g,'saltopt',land?5:s.p.salinity);set(g,'ttol',Math.max(V.ttol,30));if(land)set(g,'dryTol',Math.max(V.dryTol,0.7));
  const o=s.atm.O2;if(o>0.003){set(g,'o2tol',Math.max(V.o2tol,0.7));set(g,'aerobic',o>0.01?2:1);}else if(!smart)set(g,'aerobic',0);
  set(g,'radres',clamp(Math.max(V.radres,(s.rad.uv*(land?1:0.3)+s.rad.part)/1.5),0,0.95));set(g,'armor',Math.max(V.armor,s.rad.uv+s.rad.part>0.6?0.5:0));
  if(smart){set(g,'vasc',2);if(land)set(g,'skeleton',3);let m=toReal(GI.repro,g[GI.repro]);m|=2|32;if(m&16&&land)m&=~16;g[GI.repro]=m/255;}
  const deepT=c=>C.chem[c]>0.3?Math.max(C.Tdeep[c],298):C.Tdeep[c]; // 열수구 둘레에서는 따뜻한 층을 고를 수 있습니다
  for(let it=0;it<3;it++){const ph=pheno(g,s);let bc=0,bs=-1;for(let c=0;c<N;c++){if(!!C.ocean[c]===!!land)continue;const T=dp>0.5&&!land?deepT(c):C.T[c];const e=energyAt(ph,s,c),v=(it?stressAt(ph,s,c,null):Math.exp(-Math.abs(T-298)/40))*(0.2+Math.min(1,e));if(v>bs){bs=v;bc=c;}}
   const T=dp>0.5&&!land?deepT(bc):C.T[bc];set(g,'topt',T);if(it===2){const p2=pheno(g,s),v=stressAt(p2,s,bc,null),sc=v*(0.15+Math.min(1,energyAt(p2,s,bc)*2))*(smart&&land&&s.atm.O2>0.05?1.8:1)*(src==='hetero'&&s.atm.O2>0.02?8:1); /* 산소가 넉넉하면 먹이를 먹고 움직이는 동물형을 먼저 고릅니다 */if(!best||sc>best.sc)best={g,sc,via:v};}}}
 return best;}
function addPops(s,sp,g,n,B,gd){const ph=pheno(g,s),cs=bestCells(s,ph,Math.max(8,n));for(let i=0;i<n;i++)s.agents.push({g:new Float32Array(g),sp:sp.id,c:cs[i%cs.length],B:Math.min(ph.Bmax,B),ph,jx:s.rng(),jy:s.rng(),via:1,sel:-1,gd:gd?1:0});countSpecies(s);}
function deadline(s){ // 별의 남은 수명과, 별이 밝아져 바다가 끓기까지(폭주 온실 한계가 행성 궤도를 넘어설 때까지) 남은 시간 중 짧은 쪽에 맞춥니다
 const t=s.baseTick||s.cfg.tick,left=Math.max(0,s.starB.tau-s.starAge),hot=x=>E.hz(E.starAt(s.starB,s.starAge+x))[0]>s.p.a*Math.sqrt(1-Math.min(0.9,s.p.ecc||0)**2);let h=left;
 if(s.evap||hot(0))h=0.6;else if(hot(left*0.98)){let lo=0,hi=left*0.98;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(hot(m))hi=m;else lo=m;}h=lo;}
 return Math.max(30*t,1e9*Math.min(4.2,left*0.45,Math.max(h*0.5,Math.min(h*0.78,h-0.6))));} // 바다가 끓기 6억 년쯤 전부터는 이미 너무 덥습니다. 그 전에 문명이 자리 잡게 합니다
// 남은 길을 앞당깁니다(지금까지의 진행률은 그대로)
function hurry(Q,y,D){if(D>=Q.D)return;const f=clamp((y-Q.y0)/(Q.D-Q.y0),0,0.98),T=(D-y)/(1-f);Q.D=D;Q.y0=D-T;}
function refuge(s,Q,y){
 let base=s.agents.length?s.agents.reduce((b,a)=>s.species[a.sp].n>s.species[b.sp].n?a:b).g:(Q.keep||s.seedG),smart=!!Q.path;
  if(!smart){const V=decode(base);if(V.cell_i||V.size>1e-4||Q.res){Q.res=1;const h=base[GI.hue];base=E.genomeFromReal({oxygenic:1,photo:0.7,chemo:0.25,hetero:0.05,ttol:30,growth:0.6});base[GI.hue]=h;}} // 크고 복잡한 몸은 굶어 죽으므로, 스스로 양분을 만드는 단순한 후손이 살아남습니다
  const r=fitTo(s,normShare(new Float32Array(base)),smart),old=Q.keepSp!=null?s.species[Q.keepSp]:s.species[0];if(old){const sp=gdist(r.g,old.ref)>s.cfg.spec?newSpecies(s,old,r.g):old;
   if(sp.died>=0){sp.died=-1;if(!s.alive.includes(sp.id))s.alive.push(sp.id);}addPops(s,sp,r.g,18,1.4,smart);if(smart)Q.sp=sp.id;}
  Q.res2=(Q.res2||0)+1;if(Q.res2===3||s.evap)hurry(Q,y,y+Math.max(2e8,40*s.cfg.tick)); // 행성이 더는 생명을 품기 어려우면 서두릅니다
  if(Q.resY==null||y-Q.resY>2e8){Q.resY=y;logEv(s,'good',L('피난처 — 혹독한 환경에서도 마지막 생명이 몸을 바꿔 가며 버텨 냈습니다(문명을 향한 진화)','Refuge — life clung on in the harshest places by changing its body (Evolution toward civilization)'));}
}
function guide(s){
 let Q=s.guide;const y=s.years;
 if(!Q)Q=s.guide={y0:y,D:deadline(s),n:0};
 s.burG=Q.oxT>0?clamp(Q.oxT-s.atm.O2,0,0.08):0; // 더 묻히는 유기물(bar/백만 년): 목표 산소에 모자란 만큼. engine.js의 산소 수지에 더해집니다
 if(s.civs.length){Q.done=1; // 스위치로 태어난 문명은 자리를 잡을 때까지(20만 년) 마지막 무리가 사라지지 않게 돕습니다
  const c=s.civs[0];if(y-c.born<2e5&&s.civs.length===1&&!s.over){const m=E.civMembers(s,c);
   if(m.length>=14){if(s.t%10===0){const a=m[Math.floor(m.length/2)];Q.cg=new Float32Array(a.g);Q.csp=a.sp;}}
   else{const sp=s.species[m.length?m[0].sp:Q.csp!=null?Q.csp:c.sp],g=fitTo(s,normShare(new Float32Array(m.length?m[0].g:Q.cg||sp.ref)),true).g,n0=s.agents.length;for(const a of m)a.B=Math.max(a.B,1);
    if(sp.died>=0){sp.died=-1;if(!s.alive.includes(sp.id))s.alive.push(sp.id);}addPops(s,sp,g,14-m.length,1.4);for(let i=n0;i<s.agents.length;i++)s.agents[i].civ=c.id;}}
  else if(s.agents.length<4&&!s.over)refuge(s,Q,y);
  return;}
 if(s.civWin)return;
 if(Q.done){const w=deadline(s);Q.done=0;Q.y0=y-0.55*w*0.2/0.45;Q.D=Q.y0+w*0.2/0.45;Q.path=null;for(const a of s.agents)a.gd=0;} // 문명이 사라졌다면: 남은 시간 안에서 한 번 더
 const U=(kind,ko,en,key)=>logEv(s,kind,L(ko,en),key);
 // ① 생명 유지
 if(s.agents.length<Math.min(6,Math.ceil((s.cfg.seeds||12)/2)))refuge(s,Q,y);
 else if(s.t%20===0){let b=null;for(const id of s.alive)if(!b||s.species[id].n>b.n)b=s.species[id];if(b){Q.keep=new Float32Array(b.ref);Q.keepSp=b.id;}}
 const f=(y-Q.y0)/Math.max(1,Q.D-Q.y0);
 // ② 진핵세포
 if(f>=0.45&&!Q.path&&s.t%5===0){let euk=0;for(const a of s.agents)if(a.ph.euk)euk++;
  if(euk<5){const b=s.alive.map(i=>s.species[i]).sort((p,q)=>q.n-p.n)[0];if(b){const g=new Float32Array(b.ref);set(g,'cell',1);endosym(g);normShare(g);const r=fitTo(s,g,false),sp=newSpecies(s,b,r.g);addPops(s,sp,r.g,10,1.6);
   if(!Q.euk){Q.euk=1;U('good','세포 내 공생 — 세균을 삼킨 세포가 그 세균과 함께 살기 시작했습니다(문명을 향한 진화)','Endosymbiosis — a cell that swallowed a bacterium began living with it (Evolution toward civilization)');}}}}
 // ③ 한 계통을 골라 이끕니다
 if(f>=0.55&&!Q.path){let b=null,bs=-1;for(const id of s.alive){const sp=s.species[id];if(sp.n<3)continue;const V=decode(sp.ref);if(V.cell_i!==1)continue;const q=candScore(sp,sp.n).score+V.neural+V.social+0.5*V.multicell+(V.photo<0.5?0.5:0)+Math.min(0.3,sp.n/200);if(q>bs){bs=q;b=sp;}}
  if(!b){if(f<1)return;b=s.alive.map(i=>s.species[i]).sort((p,q)=>q.n-p.n)[0];if(!b)return;}
  for(const a of s.agents)a.gd=a.sp===b.id?1:0;Q.sp=b.id;Q.path={from:new Float32Array(b.ref),f0:f};
  U('good',`${SJ(E.spName(b))} 문명을 향한 길에 들어섰습니다 — 이 계통의 뇌와 사회성이 세대를 거치며 자라납니다(문명을 향한 진화)`,`${E.spName(b)} has set out on the road to civilization — its brain and sociality will grow over generations (Evolution toward civilization)`);}
 if(!Q.path)return;
 const u=clamp((f-Q.path.f0)/Math.max(0.02,0.96-Q.path.f0),0,1);let mem=s.agents.filter(a=>a.gd),sp=s.species[Q.sp];
 // 목표 유전체: 지금 환경에 맞춘 몸 + 문명에 필요한 형질
 if(!Q.goal||s.t%25===0||f>=1){const g=new Float32Array(sp.ref);set(g,'cell',1);for(const k in GOAL)g[GI[k]]=Math.max(g[GI[k]],toNorm(GI[k],GOAL[k]));set(g,'aggress',clamp(decode(g).aggress,0.2,0.45));Q.goal=fitTo(s,normShare(g),true).g;Q.cells=null;}
 const T=Q.goal,F=Q.path.from,must=['multicell','neural','social','size'];
 const pull=g=>{for(let i=0;i<NG;i++){const G=GENES[i],k=G.k;if(k==='hue')continue;
   if(must.includes(k)||k in GOAL){const w=F[i]+(T[i]-F[i])*u;if(g[i]<w)g[i]=Math.min(w,g[i]+0.12);}
   else if(G.opt||G.mask){if(k==='cell'||u>0.45)g[i]=T[i];}
   else if(u>0.3){const w=F[i]+(T[i]-F[i])*clamp((u-0.3)/0.5,0,1);g[i]+=(w-g[i])*0.25;}}normShare(g);};
 if(s.t%2===0||f>=1){for(const a of mem){if(f>=1)a.g=new Float32Array(T);else pull(a.g);a.ph=pheno(a.g,s);a.rgb=null;a.rgbP=null;}if(mem.length)E.grantCx(s,mem[0].ph);/* 이끄는 계통에는 몸의 설계도를 줍니다 */
  if(f>=1)sp.ref=new Float32Array(T);else pull(sp.ref);
  if(!Q.base)Q.base=new Float32Array(F);
  if(gdist(sp.ref,Q.base)>s.cfg.spec){sp=newSpecies(s,sp,sp.ref);Q.sp=sp.id;Q.base=new Float32Array(sp.ref);for(const a of mem)a.sp=sp.id;countSpecies(s);} // 형질이 충분히 달라지면 새 종(계통이 이어지는 향상 진화)
  else reDesc(sp);}
 // 이끄는 계통이 생태계를 독차지하지 않게 전체의 12%까지만 둡니다(먹이와 산소를 대는 생물이 남아야 문명도 오래갑니다)
 {const mxg=Math.max(40,s.cfg.cap*0.12);if(mem.length>mxg){const p=mxg/mem.length;s.agents=s.agents.filter(a=>!a.gd||s.rng()<p);mem=s.agents.filter(a=>a.gd);countSpecies(s);}}
 // 산소를 내놓는 생물이 있으면, 땅에 묻히는 유기물이 늘어 산소가 조금씩 쌓입니다(지구의 신원생대 산소 증가처럼). 산소가 0.1 bar는 되어야 불을 쓸 수 있습니다
 if(s.atm.O2<0.21*u||!(Q.oxT>=0.24*u)){let ox=0;for(const a of s.agents)if(a.ph.V.photo>0.4&&a.ph.V.oxygenic>0.5)ox++;if(ox>s.agents.length*0.05){Q.oxT=0.24*u;if(!Q.oxy){Q.oxy=1;U('good','산소 증가 — 죽은 생물의 탄소가 땅에 더 많이 묻히면서 대기에 산소가 쌓이기 시작했습니다(문명을 향한 진화)','Oxygen rise — more carbon from dead organisms is being buried, so oxygen is building up in the air (Evolution toward civilization)');}}}
 // 수가 적으면 살 만한 곳으로 옮기고 먹이를 보탭니다(문명 이전의 작은 무리는 우연에 쉽게 사라집니다)
 if(mem.length<40){if(!Q.cells||s.t%10===0)Q.cells=bestCells(s,pheno(sp.ref,s),24);for(const a of mem){a.B=Math.max(a.B,0.6);if(a.via<0.4&&s.rng()<0.4)a.c=Q.cells[Math.floor(s.rng()*Q.cells.length)];}
  if(mem.length<12)addPops(s,sp,sp.ref,14-mem.length,1.4,1);}
 // ④ 기한: 문명을 세웁니다(그 전에 조건을 채우면 보통의 규칙으로 먼저 생깁니다)
 let own=s.agents.filter(a=>a.sp===sp.id);
 if(f>=1&&own.length<8){addPops(s,sp,sp.ref,10,1.6,1);}
 if(f>=1||(u>=1&&reqOK(decode(sp.ref),sp.n))){const c=civForm(s,sp);Q.last=c.id;Q.done=1;Q.n++;for(const a of s.agents)a.gd=0;}
}
E.civGuide=guide;
E.civGuideInfo=s=>{const Q=s.guide;if(!(s.cfg.civ>0.5)||!Q||s.civWin)return null;return {y:Q.D,f:clamp((s.years-Q.y0)/Math.max(1,Q.D-Q.y0),0,1),sp:Q.path&&!Q.done?Q.sp:null,done:!!Q.done};};

/* ---------- 문명 개입(문명이 있을 때만, 자연적으로는 일어나지 않습니다) ---------- */
const NOC=L('아직 문명이 없습니다','There is no civilization yet'),FARM=L('농업 혁명 이후의 문명에만 쓸 수 있습니다','Only for civilizations past the Agricultural Revolution'),need=s=>s.civ?null:NOC;
Object.assign(EV,{
 civTech:{n:L('기술 전수','Gift of knowledge'),d:L('문명이 다음 발전 단계로 한 걸음 나아갑니다(우주 시대까지). 물속 문명·산소 부족 같은 막힘은 풀지 못합니다','The civilization advances one stage (up to the Space Age). Does not lift blocks such as living underwater or too little oxygen'),kind:'good',civ:1,rate:()=>0,need:s=>!s.civ?NOC:s.civ.stage>=5?L('이미 우주 시대에 이르렀습니다','Already in the Space Age'):s.civ.stage>=1&&s.civ.block?s.civ.block:null,
  run(s){const c=s.civ;if(!c)return null;if(c.block)return L(`${NS(c.name)} 지금 더 나아갈 수 없습니다 — ${c.block}`,`${c.name} cannot advance right now — ${c.block}`);if(c.stage>=5)return null;advance(s,c);sync(s);pace(s);
   return L(c.name+'에 기술을 전해 주었습니다 — ',c.name+' received new knowledge — ')+CIV_ST[c.stage].n;}},
 civPeace:{n:L('평화 조약','Peace accord'),d:L('앞으로 3,000년 동안 전쟁·핵전쟁으로 무너질 위험이 5분의 1로 줄어듭니다. 다른 문명과 싸우고 있다면 전쟁을 끝내고 사이가 좋아집니다','For the next 3,000 years the risk of collapse from war and nuclear war drops to one fifth. Ends any wars with other civilizations and improves relations'),kind:'good',civ:1,rate:()=>0,need,
  run(s){const c=s.civ;if(!c)return null;c.peaceUntil=s.years+3000;let k=0;for(const o of civs(s)){const d=o!==c&&dip(s,c,o);if(!d)continue;if(d.st==='war'){truce(s,d,-20);k++;}d.rel=clamp(Math.max(d.rel,-20)+35,-100,100);}
   return L(`${SJ(c.name)} 평화 조약을 맺었습니다 — ${k?`전쟁 ${k}개가 끝났고, `:''}3,000년 동안 전쟁 위험이 크게 줄어듭니다`,`${c.name} signed a peace accord — ${k?`${k} war(s) ended, and `:''}war risk is greatly reduced for 3,000 years`);}},
 civGreen:{n:L('청정 에너지 전환','Clean energy transition'),d:L('온실가스 배출을 지금의 30% 이하로 줄이고, 대기 CO₂의 4분의 1을 거둬들여 땅속에 묻습니다','Cuts greenhouse emissions to 30% or less and pulls a quarter of atmospheric CO₂ back underground'),kind:'good',civ:1,rate:()=>0,need,
  run(s){const c=s.civ;if(!c)return null;c.emit=Math.min(c.emit,0.3);s.atm.CO2=Math.max(1e-7,s.atm.CO2*0.75);return L(`${SJ(c.name)} 청정 에너지로 바꾸고 대기 CO₂의 25%를 거둬들였습니다`,`${c.name} switched to clean energy and removed 25% of atmospheric CO₂`);}},
 civWar:{n:L('세계 대전','World war'),d:L('문명 사이의 갈등에 불을 붙입니다. 만난 문명이 둘 이상이면 모든 관계가 나빠지고 고른 문명이 가장 사이 나쁜 상대와 전쟁을 시작합니다. 문명이 하나뿐이면 대전쟁으로 1~2단계 물러납니다','Ignites conflict. If civilizations have met, all relations worsen and the chosen one goes to war with its worst rival. A lone civilization falls back one or two stages in a great war'),kind:'bad',civ:1,rate:()=>0,need:s=>!s.civ?NOC:s.civ.stage<1?FARM:null,
  run(s){const c=s.civ;if(!c||c.stage<1)return null;c.peaceUntil=0;let w=null;for(const k in s.dip||{}){const d=s.dip[k];if(d.st==='war')continue;d.rel=Math.max(-100,d.rel-45);if((d.a===c.id||d.b===c.id)&&(!w||d.rel<w.rel))w=d;}
   if(w){const o=civById(s,w.a===c.id?w.b:w.a);o.peaceUntil=0;startWar(s,c,o,w,L('세계 대전','world war'));return L('국경마다 긴장이 치솟습니다 — 모든 문명의 관계가 나빠지고 전쟁이 시작됩니다','Tension rises on every border — all relations worsen and war begins');}
   if(mates(s,c,'war').length)return L('이미 전쟁이 한창입니다 — 다른 문명들의 관계도 나빠졌습니다','War is already raging — other relations worsened too');
   c.forceWar=1;return L('국경마다 긴장이 치솟습니다 — 대전쟁이 시작됩니다','Tension rises on every border — a great war begins');}},
 civPlague:{n:L('문명 팬데믹','Civilization pandemic'),d:L('도시와 교역로를 따라 병이 번져 문명 개체군의 약 40%를 잃습니다. 우호·동맹 상대에게도 번집니다. 발전 단계는 유지됩니다','Disease spreads along cities and trade routes, killing about 40% of civilization populations. It reaches trade partners and allies too. Stages are kept'),kind:'bad',civ:1,rate:()=>0,need,
  run(s){const c=s.civ;if(!c)return null;const p=q=>a=>q*(0.75+0.5*a.ph.disease),k=kill(s,c,p(0.4));let m=0;const O=mates(s,c,'friend').concat(mates(s,c,'ally'));for(const o of O)m+=kill(s,o,p(0.25));
   return L(`${c.name}에 팬데믹이 번졌습니다 — 문명 개체군 ${k}개를 잃었습니다${O.length?`. 교역로를 타고 이웃 문명 ${O.length}곳에서도 ${m}개를 잃었습니다`:''}`,`${c.name}: a pandemic spread — lost ${k} civilization populations${O.length?`. Along trade routes, ${O.length} neighboring civilization(s) lost ${m} more`:''}`);}},
 civGreed:{n:L('자원 남획','Resource frenzy'),d:L('숲과 화석 연료를 마구 씁니다. 성장은 빨라지지만 배출이 2배가 되고 주변 생물을 사냥해 몰아냅니다','Forests and fossil fuels are used without limit. Growth speeds up, but emissions double and nearby life is hunted away'),kind:'bad',civ:1,rate:()=>0,need:s=>!s.civ?NOC:s.civ.stage<1?FARM:null,
  run(s){const c=s.civ;if(!c||c.stage<1)return null;c.emit=Math.min(3,c.emit*2);c.wild='hunt';c.growth=Math.min(3,c.growth*1.2);s.atm.CO2+=0.002*s.P;s.atm.CH4+=0.00005*s.P;return L(`${SJ(c.name)} 자원을 남획하기 시작했습니다 — 배출 2배, 주변 생물 사냥`,`${c.name} began plundering resources — emissions doubled, wildlife hunted`);}},
});

/* ---------- 문명 선택 사건(단계 진입 때 바로 묻습니다) ---------- */
const of=(s,x)=>civById(s,x&&x.civ)||s.civ||{name:'?'},cond=s=>s.civ?{civ:s.civ.id}:null;
Object.assign(IEV,{
 civWild:{t:L('다른 생물과의 관계','Relations with other life'),rate:()=>0,cond,
  text:(s,x)=>L(`${SJ(of(s,x).name)} 농사를 시작했습니다. 주변의 다른 생물들을 어떻게 대할 것인가?`,`${of(s,x).name} has begun farming. How will it treat the other organisms around it?`),
  ch:[{l:L('사냥하고 개척합니다','Hunt and clear the land'),d:L('문명이 빨리 성장하지만 주변 생물이 크게 줄어듭니다(대멸종 위험).','The civilization grows fast but surrounding life declines sharply (risk of mass extinction).'),run:(s,x)=>{const c=of(s,x);c.wild='hunt';c.growth=1.3;return L('숲을 태우고 사냥터를 넓혔습니다','Burned forests and expanded hunting grounds');}},
      {l:L('가축·작물로 길들입니다','Domesticate crops and livestock'),d:L('식물형 생물이 문명과 함께 번성합니다. 성장은 보통.','Plant-like organisms thrive alongside the civilization. Normal growth.'),run:(s,x)=>{of(s,x).wild='keep';return L('작물과 가축을 길들이기 시작했습니다','Began domesticating crops and livestock');}},
      {l:L('자연과 공존합니다','Coexist with nature'),d:L('주변 생물 피해가 적습니다. 대신 성장이 느립니다.','Little harm to surrounding life. Growth is slower instead.'),run:(s,x)=>{const c=of(s,x);c.wild='coexist';c.growth=0.75;return L('숲과 바다를 지키며 천천히 성장하기로 했습니다','Chose to grow slowly while protecting forests and seas');}}]},
 civInd:{t:L('산업 혁명의 갈림길','Crossroads of the Industrial Revolution'),rate:()=>0,cond,
  text:(s,x)=>L(`${SJ(of(s,x).name)} 기계를 발명했습니다. 어떤 에너지로 문명을 움직일 것인가? (지금 대기 CO₂ ${(s.atm.CO2*1000).toFixed(2)} mbar)`,`${of(s,x).name} has invented machines. What energy will power the civilization? (atmospheric CO₂ now ${(s.atm.CO2*1000).toFixed(2)} mbar)`),
  ch:[{l:L('화석 연료를 마음껏','Burn fossil fuels freely'),d:L('발전이 빠르지만 CO₂ 배출이 1.6배. 기후가 무너지면 문명도 무너집니다.','Fast development but 1.6× CO₂ emissions. If the climate collapses, so does the civilization.'),run:(s,x)=>{const c=of(s,x);c.emit=1.6;c.growth*=1.4;return L('석탄과 석유가 문명을 밀어 올립니다','Coal and oil push the civilization upward');}},
      {l:L('균형을 잡습니다','Strike a balance'),d:L('보통 속도, 보통 배출.','Normal speed, normal emissions.'),run:()=>L('에너지원을 섞어 쓰기로 했습니다','Chose a mix of energy sources')},
      {l:L('청정 에너지 우선','Clean energy first'),d:L('배출을 30%로 줄이는 대신 발전이 느립니다.','Cuts emissions to 30% but slows development.'),cost:15,run:(s,x)=>{const c=of(s,x);c.emit=0.3;c.growth*=0.7;return L('태양·바람·핵융합 연구에 힘을 쏟습니다','Pours effort into solar, wind and fusion research');}}]},
 civNuke:{t:L('원자의 불','Fire of the atom'),rate:()=>0,cond,
  text:(s,x)=>L(`${SJ(of(s,x).name)} 원자핵의 힘을 알아냈습니다. 포식성이 높은 종일수록 전쟁에 쓸 가능성이 큽니다(이 문명의 공격성 ${Math.round((of(s,x).aggr||0)*100)}%).`,`${of(s,x).name} has discovered the power of the atomic nucleus. The more predatory the species, the more likely it uses it for war (this civilization's aggression ${Math.round((of(s,x).aggr||0)*100)}%).`),
  ch:[{l:L('핵무기를 만듭니다','Build nuclear weapons'),d:L('핵전쟁으로 문명이 무너질 위험이 생깁니다. 다른 문명과 전쟁이 나면 쓰일 수 있습니다.','Creates a risk that nuclear war topples the civilization. They may be used in a war with another civilization.'),run:(s,x)=>{of(s,x).nukes=true;return L('핵무기가 만들어졌습니다','Nuclear weapons were built');}},
      {l:L('국제 조약으로 금지','Ban them by treaty'),d:L('핵전쟁 위험이 없습니다.','No risk of nuclear war.'),cost:10,run:(s,x)=>{of(s,x).nukes=false;return L('핵무기 금지 조약이 맺어졌습니다','A treaty banning nuclear weapons was signed');}}]},
 civSpace:{t:L('우주로','To space'),rate:()=>0,cond,
  text:(s,x)=>L(`${SJ(of(s,x).name)} 행성 궤도에 올랐습니다. 이제 무엇에 힘을 쏟을 것인가?`,`${of(s,x).name} has reached planetary orbit. What will it focus on now?`),
  ch:[{l:L('별을 향해 전력 질주','Race for the stars'),d:L('항성 간 문명으로 가는 속도가 2배.','Twice as fast toward an interstellar civilization.'),run:(s,x)=>{of(s,x).growth*=2;return L('다른 별로 향하는 배를 짓기 시작했습니다','Began building ships bound for other stars');}},
      {l:L('고향 행성을 먼저 복원','Restore the home planet first'),d:L('대기 CO₂를 산업 이전 수준 쪽으로 되돌리고 기후 위험을 줄입니다. 우주 진출은 느려집니다.','Brings CO₂ back toward pre-industrial levels and reduces climate risk. Expansion into space slows.'),cost:20,run:(s,x)=>{const c=of(s,x);s.atm.CO2=Math.max(s.atm.CO2*0.4,4e-4);c.emit=0.1;c.growth*=0.7;return L('탄소를 다시 땅속에 가두며 행성을 되살립니다','Restores the planet by locking carbon back underground');}}]},
});
E.ACH.push({k:'civmulti',n:L('여러 깃발','Many banners'),d:L('한 행성에 문명 세 개가 함께 존재','Three civilizations exist at once'),pts:60,f:s=>(s.civPeak||0)>=3},
 {k:'civally',n:L('손을 맞잡다','Hand in hand'),d:L('두 문명이 동맹을 맺음','Two civilizations form an alliance'),pts:40,f:s=>Object.values(s.dip||{}).some(d=>d.st==='ally')},
 {k:'civsub',n:L('종주국','Overlord'),d:L('한 문명이 다른 문명 둘 이상을 종속국으로 거느림','One civilization holds two or more subject states'),pts:50,f:s=>civs(s).some(c=>vassals(s,c).length>1)});
};
})();

/* ---------- 화면(ui.js · ui.en.js · timelapse.js 공용): 문명 목록 · 외교 표 · 지도 위 이름과 관계선 ---------- */
(function(){
'use strict';
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const X=()=>window.EVO,L=(ko,en)=>X().LANG==='en'?en:ko;
const rgb=(c,a)=>{const v=X().CIV_COL[(c&&c.col||0)%X().CIV_COL.length];return a==null?`rgb(${v})`:`rgba(${v},${a})`;};
let sel=0;
const folded=new WeakMap(),foldOf=S=>{const k=S.species||S;let f=folded.get(k);if(!f)folded.set(k,f=new Set());return f;}; // 종속국을 접어 둔 종주국 번호(행성마다 따로, 화면에서만 씀)
const all=S=>S&&S.civs&&S.civs.length?S.civs:S&&S.civ?[S.civ]:[];
const cur=S=>all(S).find(c=>c.id===sel&&c.log)||(S&&S.civ)||null; // 문명 탭이 보여 주는 문명
function pick(S,id){sel=id;if(!window.__GVIEW)X().civFocus(S,id);} // 관전 중에는 보는 것만 바꿉니다(행성의 역사는 그대로)
const short=c=>c.name.replace(/ (문명|Civilization)$/,'');
function chip(st){const D=X().DIP[st]||X().DIP.none;return `<span class="cvchip" style="--k:${D[1]}">${esc(D[0])}</span>`;}
const subChip=c=>c.sub?`<span class="cvchip" style="--k:${X().SUB[c.sub][1]}">${esc(X().SUB[c.sub][0])}</span>`:'';
function rows(S){const A=all(S),R=A.map(c=>{const n={};for(const k in S.dip||{}){const d=S.dip[k];if(d.a!==c.id&&d.b!==c.id)continue;n[d.st]=(n[d.st]||0)+1;}return {c,n};});const top=R.filter(r=>!r.c.lord||!A.some(o=>o.id===r.c.lord)),o=[];for(const r of top){o.push(r);for(const v of R)if(v!==r&&v.c.lord===r.c.id){v.v=1;o.push(v);}}return o;} // 종속국은 종주국 바로 아래에
const foldBtn=(S,id,n)=>{const f=foldOf(S).has(id);return `<button type="button" class="cvfold" data-fold="${id}" aria-expanded="${!f}">${f?'▸':'▾'} ${L(`종속국 ${n}개 ${f?'펼치기':'접기'}`,`${f?'Show':'Hide'} ${n} subject${n>1?'s':''}`)}</button>`;};
function list(S){const R=rows(S),F=foldOf(S);if(R.length<2)return '';const now=cur(S);
 return `<h4>${L(`이 행성의 문명 ${R.length}개`,`${R.length} civilizations on this planet`)}</h4><p class="note">${L('누르면 그 문명을 자세히 보고, 문명 개입도 그 문명에 적용됩니다. 색은 지도 위 빛과 같습니다.','Tap one to see its details. Interventions then apply to it. Colors match the glow on the map.')}</p><div class="cvlist">${R.map(({c,n,v})=>v&&F.has(c.lord)?'':`<button type="button" class="cvrow${now&&c.id===now.id?' on':''}${v?' sub':''}" data-civ="${c.id}" aria-pressed="${!!now&&c.id===now.id}"><i style="background:${rgb(c)}"></i><span><b>${esc(c.name)}</b> ${subChip(c)}<small>${esc(X().CIV_ST[c.stage].n)} · ${L(`개체군 ${c.pop||0}개`,`${c.pop||0} populations`)}${c.block?L(' · 정체',' · stalled'):''}</small></span><em>${['war','sever','ally','friend'].filter(k=>n[k]).map(k=>`<span style="color:${X().DIP[k][1]}">${esc(X().DIP[k][0])} ${n[k]}</span>`).join(' ')}</em></button>${v?'':(k=>k?foldBtn(S,c.id,k):'')(R.filter(r=>r.v&&r.c.lord===c.id).length)}`).join('')}</div>`;}
function diplo(S,c){if(all(S).length<2)return '';const O=all(S).filter(o=>o.id!==c.id).map(o=>({o,d:(S.dip||{})[c.id<o.id?c.id+'-'+o.id:o.id+'-'+c.id]})).sort((a,b)=>(b.d?b.d.rel:-999)-(a.d?a.d.rel:-999));
 const why=(d,o)=>d.st==='war'&&d.loss?L(`이 전쟁에서 우리 ${d.loss[c.id]||0}개 · 상대 ${d.loss[d.a===c.id?d.b:d.a]||0}개를 잃음`,`Lost ${d.loss[c.id]||0} of ours, ${d.loss[d.a===c.id?d.b:d.a]||0} of theirs in this war`):[tie(o),d.truce>S.years?L(`휴전 중(${X().fmtYears(d.truce-S.years)} 남음)`,`Truce (${X().fmtYears(d.truce-S.years)} left)`):'',d.border>0.5?L('국경을 맞댐','Shares a border'):L('멀리 떨어져 있음','Far apart'),d.wars?L(`지난 전쟁 ${d.wars}번`,`${d.wars} past war(s)`):''].filter(Boolean).join(' · ');
 const lord=all(S).find(o=>o.id===c.lord),vs=all(S).filter(o=>o.lord===c.id),SB=X().SUB;
 const tie=o=>c.lord===o.id?L('우리의 종주국','Our overlord'):o.lord===c.id?SB[o.sub][0]:'';
 const taught=ko=>ko?` 우리 기술은 모두 종주국과 나누고, 종주국은 기술을 ${c.taught?'나눠 줍니다':'나눠 주지 않습니다'}.`:` It shares all its technology with its overlord, which ${c.taught?'shares its own in return':'does not share its own'}.`;
 const st=lord||vs.length?`<div class="ccard" style="margin:6px 0"><div class="dectag">${L('종속 관계','Subject ties')}</div>${lord?`<div>${c.sub==='puppet'?L(`<b>${esc(lord.name)}</b>의 괴뢰국입니다. 외교와 전쟁을 종주국이 정하고, 발전의 일부를 조공으로 바칩니다.`+taught(1),`A puppet state of <b>${esc(lord.name)}</b>, which decides its diplomacy and wars and takes tribute.`+taught(0)):L(`<b>${esc(lord.name)}</b>의 피보호국입니다. 스스로 다스리고 외교도 스스로 하며, 공격받으면 종주국이 함께 싸웁니다.`+taught(1),`A protectorate of <b>${esc(lord.name)}</b>. It rules itself and keeps its own diplomacy, and its overlord fights anyone who attacks it.`+taught(0))}</div>`:''}${vs.length?foldBtn(S,c.id,vs.length):''}${(foldOf(S).has(c.id)?[]:vs).map(o=>`<div style="display:flex;gap:7px;align-items:center;margin-top:4px"><i style="flex:none;width:10px;height:10px;border-radius:50%;background:${rgb(o)}"></i><b>${esc(o.name)}</b>${subChip(o)}<small class="mut">${esc(X().CIV_ST[o.stage].n)} · ${o.taught?L('기술을 나눠 줌','we share technology'):L('기술을 나눠 주지 않음','technology withheld')}</small></div>`).join('')}</div>`:'';
 const lv=`<div class="cvlv" aria-hidden="true">${X().DIPL.map((k,i)=>`<span style="--k:${X().DIP[k][1]}"><i></i>${i+1} ${esc(X().DIP[k][0])}</span>`).join('')}</div>`;
 return `<h4>${L('외교','Diplomacy')}</h4>${st}${lv}<div class="cvdip">${O.map(({o,d})=>{const r=d?Math.round(d.rel):0;return `<div class="cvd"><i style="background:${rgb(o)}"></i><span><b>${esc(o.name)}</b><small>${d?esc(why(d,o)):L('아직 서로를 모릅니다','They have not met yet')}</small></span>${d?`<span class="cvbar" title="${L('사이','Relations')} ${r}"><b style="${r>=0?`left:50%;width:${r/2}%;background:#4fe3b0`:`right:50%;width:${-r/2}%;background:#ff8a7a`}"></b></span><em>${r>0?'+':''}${r}</em>${chip(d.st)}`:''}</div>`;}).join('')}</div>
 <p class="note">${L('막대는 두 문명의 관계도(−100~+100)이고, 관계도에 따라 단절 · 적대 · 중립 · 우호 · 동맹으로 한 단계씩 오르내립니다. 사이가 많이 나쁘면 교전으로 번집니다. 우호부터는 앞선 상대에게 기술을 배우고, 동맹은 전쟁에서 힘을 보탭니다. 전쟁에서 크게 지거나 위협받는 약한 문명은 피보호국이나 괴뢰국이 되고, 괴뢰국은 끝내 합병되거나 종주국이 약해진 틈에 독립합니다. 종속국은 기술을 모두 종주국과 나누므로, 종속국의 시대가 앞서면 종주국도 그 시대로 따라갑니다. 종주국은 기술을 나눠 주지 않을 수도 있습니다.','The bar shows relations (−100 to +100). They move one step at a time between severed, hostile, neutral, friendly and allied, and very bad relations can turn into war. From friendly up, civilizations learn from a more advanced partner, and allies lend strength in war. Weak civilizations that lose badly or feel threatened become protectorates or puppet states. A puppet may finally be annexed, or break free when its overlord weakens. Subjects share all their technology, so an overlord that falls behind catches up to its subject\'s stage. An overlord may keep its own technology to itself.')}</p>`;}
const parentOf=(S,c)=>{if(!c.parent)return '';const p=all(S).find(o=>o.id===c.parent);const n=p?p.name:c.parentName;return n?`<div class="mut">${L(`${esc(n)}에서 갈라져 나온 문명`,`Broke away from ${esc(n)}`)}</div>`:'';};
function histText(S,h){return h.win?L('항성 간 문명이 되어 별들로 떠났습니다','became interstellar and left for the stars'):h.by?L(`${X().CIV_ST[h.stage].n} 단계에서 ${h.by}에 합쳐짐`,`absorbed by ${h.by} at the ${X().CIV_ST[h.stage].n} stage`):L(X().CIV_ST[h.stage].n+'까지 갔다가 사라짐','vanished after reaching the '+X().CIV_ST[h.stage].n+' stage');}
function hist(S,open){const H=(S.civHist||[]);if(!H.length)return '';return `<h4>${L('지나간 문명','Past civilizations')}</h4><ul class="ev">${H.slice().reverse().slice(0,40).map(h=>`<li><span class="tm">${esc(X().fmtYears(h.to))}</span><span>${esc(h.name)} — ${esc(histText(S,h))}</span></li>`).join('')}</ul>`;}
// 문명이 생기기 전: '문명을 향한 진화' 진행 상황
function guide(S){const g=S.cfg&&X().civGuideInfo?X().civGuideInfo(S):null;if(!g||g.done&&all(S).length)return '';const sp=g.sp!=null?S.species[g.sp]:null,left=Math.max(0,g.y-S.years);
 return `<div class="ccard"><div class="dectag">${L('문명을 향한 진화 켜짐','Evolution toward civilization is on')}</div><div class="creq"><span>${L('기한까지','Until deadline')}</span><div class="bar"><b style="width:${(g.f*100).toFixed(1)}%;background:var(--acc)"></b></div><em>${Math.floor(g.f*100)}%</em></div><p class="note" style="margin:6px 0 0">${sp?L(`<button class="lk" data-sp="${sp.id}">${esc(X().spName(sp))}</button> 계통이 문명을 향한 길을 걷고 있습니다. `,`The lineage of <button class="lk" data-sp="${sp.id}">${esc(X().spName(sp))}</button> is on the road to civilization. `):L('지금은 자연 진화에 맡겨 둡니다. 늦어지면 한 계통의 뇌와 사회성이 자라도록 돕습니다. ','For now evolution runs on its own. If it falls behind, one lineage is helped to grow its brain and sociality. ')}${L(`늦어도 약 ${esc(X().fmtYears(left))} 안에 문명이 세워집니다.`,`A civilization will arise within about ${esc(X().fmtYears(left))} at the latest.`)}</p></div>`;}
function bind(P,S,redraw){P.querySelectorAll('[data-fold]').forEach(b=>b.onclick=()=>{const F=foldOf(S),id=+b.dataset.fold;if(!F.delete(id))F.add(id);redraw();const n=P.querySelector(`[data-fold="${id}"]`);if(n)n.focus({preventScroll:true});});P.querySelectorAll('[data-civ]').forEach(b=>b.onclick=()=>{pick(S,+b.dataset.civ);redraw();});}

/* 지도: 문명마다 가운데 자리를 구해 이름을 적고, 교전(빨강)·동맹(초록)·우호(파랑 점선)·단절(주황 점)·종속(보라)인 문명끼리 선을 잇습니다 */
let C={S:null,t:-1,at:0,m:[]};
function centers(S){const now=performance.now();if(C.S===S&&(C.t===S.t||now-C.at<350))return C.m;const W=S.W,H=S.H,M={};for(const c of all(S))M[c.id]={c,v:[0,0,0],n:0,P:[]};
 for(const a of S.agents){const m=a.civ&&M[a.civ];if(!m)continue;const la=S.cell.lat[a.c]*Math.PI/180,lo=S.cell.lon[a.c]*Math.PI/180,p=[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)];m.v[0]+=p[0];m.v[1]+=p[1];m.v[2]+=p[2];m.n++;m.P.push(p);}
 const out=[];for(const k in M){const m=M[k];if(!m.n)continue;const q=Math.hypot(...m.v)||1,u=m.v.map(x=>x/q);let b=m.P[0],bd=-2;for(const p of m.P){const d=p[0]*u[0]+p[1]*u[1]+p[2]*u[2];if(d>bd){bd=d;b=p;}}out.push({c:m.c,p:b});} // 평균 자리에 가장 가까운 실제 개체군 위에 적습니다
 C={S,t:S.t,at:now,m:out};return out;}
const ll=p=>[Math.asin(Math.max(-1,Math.min(1,p[2])))*180/Math.PI,Math.atan2(p[1],p[0])*180/Math.PI];
// proj(위도,경도) → [x,y] 또는 null(뒷면)
function overlay(ctx,S,W,H,proj,flat){if(all(S).length<2)return;const M=centers(S),by={};M.forEach(m=>by[m.c.id]=m);const DP=X().DIP;ctx.save();ctx.lineCap='round';
 for(const k in S.dip||{}){const d=S.dip[k];if(d.st!=='war'&&d.st!=='ally'&&d.st!=='friend'&&d.st!=='sever')continue;const a=by[d.a],b=by[d.b];if(!a||!b)continue;const sb=a.c.lord===d.b?a:b.c.lord===d.a?b:null;
  const w=Math.acos(Math.max(-1,Math.min(1,a.p[0]*b.p[0]+a.p[1]*b.p[1]+a.p[2]*b.p[2])));if(w<0.02||w>3.1)continue;
  ctx.strokeStyle=sb&&d.st!=='war'?X().SUB[sb.c.sub][1]:DP[d.st][1];ctx.globalAlpha=d.st==='war'?0.9:sb||d.st==='ally'?0.75:0.5;ctx.lineWidth=sb?2.2:d.st==='friend'||d.st==='sever'?1:1.6;ctx.setLineDash(sb?[]:d.st==='friend'?[3,5]:d.st==='sever'?[1,6]:d.st==='war'?[7,4]:[]);if(d.st==='war')ctx.lineDashOffset=-(performance.now()/60)%11;else ctx.lineDashOffset=0;
  ctx.beginPath();let prev=null;for(let i=0;i<=24;i++){const t=i/24,s=Math.sin(w),f=Math.sin((1-t)*w)/s,g=Math.sin(t*w)/s,q=ll([a.p[0]*f+b.p[0]*g,a.p[1]*f+b.p[1]*g,a.p[2]*f+b.p[2]*g]),z=proj(q[0],q[1]);if(!z){prev=null;continue;}if(!prev||flat&&Math.abs(z[0]-prev[0])>W/2)ctx.moveTo(z[0],z[1]);else ctx.lineTo(z[0],z[1]);prev=z;}ctx.stroke();}
 ctx.setLineDash([]);ctx.globalAlpha=1;const fs=W<500?10.5:12;ctx.font=`600 ${fs}px IBM Plex Sans KR, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const used=[];
 for(const m of M.slice().sort((x,y)=>(y.c.pop||0)-(x.c.pop||0))){const q=ll(m.p),z=proj(q[0],q[1]);if(!z)continue;const lord=m.c.lord&&by[m.c.lord],tx=(lord?(m.c.sub==='puppet'?'⛓ ':'🛡 '):'')+short(m.c),tw=ctx.measureText(tx).width+12,th=fs+7;let x=Math.max(tw/2+2,Math.min(W-tw/2-2,z[0])),y=Math.max(th/2+2,Math.min(H-th/2-2,z[1]-fs-4));
  for(let k=0;k<8&&used.some(u=>Math.abs(u[0]-x)<(u[2]+tw)/2&&Math.abs(u[1]-y)<th+1);k++)y=y+th+2>H-th/2?y-(th+2)*(k+2):y+th+2; // 이름표가 겹치면 아래로 비켜 적습니다
  used.push([x,y,tw]);ctx.fillStyle='rgba(4,10,16,.78)';ctx.strokeStyle=rgb(m.c,0.85);ctx.lineWidth=1;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x-tw/2,y-th/2,tw,th,th/2);else ctx.rect(x-tw/2,y-th/2,tw,th);ctx.fill();ctx.stroke();ctx.fillStyle=rgb(m.c);ctx.fillText(tx,x,y+0.5);}
 ctx.restore();}
const css=document.createElement('style');css.textContent=`
.cvlist{display:flex;flex-direction:column;gap:5px;margin:6px 0 12px}
.cvrow{display:flex;align-items:center;gap:9px;width:100%;min-height:44px;text-align:left;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:rgba(255,255,255,.02);color:var(--ink)}
.cvfold{align-self:flex-start;min-height:36px;margin:-2px 0 2px 10px;padding:4px 10px;border:0;background:none;color:var(--acc);font:inherit;font-size:12.5px;cursor:pointer}
.cvrow.sub{width:calc(100% - 20px);margin-left:20px}.cvrow .cvchip{margin-left:4px;font-weight:400}
.cvlv{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;color:var(--muted);margin:6px 0}.cvlv span{white-space:nowrap}.cvlv i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--k);margin-right:4px}
.cvrow.on{border-color:var(--acc);background:rgba(79,227,176,.08)}
.cvrow>i,.cvd>i{flex:none;width:11px;height:11px;border-radius:50%}
.cvrow>span,.cvd>span:nth-of-type(1){flex:1;min-width:0}
.cvrow b,.cvd span>b{font-weight:600}.cvrow small,.cvd small{display:block;color:var(--muted);font-size:12px}
.cvrow em{font-style:normal;font-size:12px;display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end}
.cvdip{display:flex;flex-direction:column;margin:4px 0}
.cvd{display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px solid var(--line)}
.cvd>em{font-style:normal;font-size:12px;width:32px;text-align:right;font-variant-numeric:tabular-nums}
.cvbar{position:relative;flex:none;width:64px;height:6px;border-radius:3px;background:linear-gradient(90deg,rgba(255,255,255,.1) 49%,rgba(255,255,255,.45) 49%,rgba(255,255,255,.45) 51%,rgba(255,255,255,.1) 51%)}
.cvbar>b{position:absolute;top:0;height:6px;border-radius:3px}
.cvchip{flex:none;min-width:42px;text-align:center;font-size:11.5px;padding:1px 7px;border-radius:999px;color:var(--k);border:1px solid var(--k)}`;
document.head.appendChild(css);
window.EVO_CIVUI={cur,pick,list,diplo,hist,histText,guide,bind,overlay,parentOf,rgb,all,col:c=>X().CIV_COL[(c&&c.col||0)%X().CIV_COL.length]};
})();
