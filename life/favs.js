/* 즐겨찾기: 우주 시뮬의 즐겨찾기와 같은 방식.
   종 정보 창의 '☆ 즐겨찾기'로 종을 즐겨찾기에 넣으면, 그 종의 사건(새 종 갈라짐·멸종·그 종이 나오는 사건·그 종이 이룬 문명의 사건)을
   지도 위쪽에 2초 동안 크게 알려 주고, 옆 패널의 '즐겨찾기' 탭에서 목록과 최근 사건을 봅니다.
   문명이 생기면 문명을 이룬 종이 자동으로 즐겨찾기에 들어갑니다. 즐겨찾기는 한 번의 시뮬(실행) 동안만 유지됩니다.
   ui.js(또는 ui.en.js)의 window.EVO_FV 연결 고리를 쓴다. */
(function(){
'use strict';
const U=window.EVO_FV;if(!U)return;
const {E,esc}=U;
const EN=window.EVO_LANG==='en';
const L=(ko,en)=>EN?en:ko;
const $=id=>document.getElementById(id);

/* ---------- 모양 ---------- */
const css=document.createElement('style');
css.textContent=`
#favBar{position:absolute;left:50%;top:8px;transform:translateX(-50%);display:flex;flex-direction:column;gap:5px;z-index:4;pointer-events:none;width:min(440px,calc(100% - 16px))}
.mapfx:not([hidden])~#favBar{top:44px}
.favItem{display:flex;gap:8px;align-items:flex-start;background:rgba(18,14,4,.92);border:1px solid #ffd166;border-left:3px solid var(--c,#ffd166);border-radius:9px;padding:7px 11px;box-shadow:0 6px 20px rgba(0,0,0,.5);animation:favIn .18s ease-out}
.favItem .fs{color:#ffd166;font-size:14px;line-height:1.2}
.favItem b{display:block;font-size:12.5px;font-weight:600;color:#fff3d6}
.favItem span{display:block;font-size:11px;color:#d8c9a6;line-height:1.4}
@keyframes favIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.favItem{animation:none}}
@media(max-width:600px){#favBar{gap:4px}.favItem{padding:4px 9px}.favItem:nth-child(n+3){display:none}.favItem span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.favItem>div{min-width:0}}
.fvs{color:#ffd166;margin-right:4px}
.fvb{flex:none;align-self:flex-start;white-space:nowrap}
.fvb.on{border-color:#ffd166;color:#ffd166}
.favRow{display:flex;gap:6px;align-items:stretch}.favRow .sprow{flex:1;min-width:0}
.favRow .fvx{flex:none;width:40px;border:1px solid var(--line);background:rgba(255,255,255,.03);border-radius:9px;color:var(--muted);font-size:18px;line-height:1}
.favRow .fvx:hover{border-color:var(--bad);color:var(--bad)}
`;
document.head.appendChild(css);

/* ---------- 상태: 시뮬(S)마다 따로 ---------- */
function st(){const S=U.S;if(!S)return null;if(!S.fav)S.fav={ids:[],log:[],dead:{},seen:S.species.length,civ:{}};return S.fav;}
function is(id){const S=U.S,F=S&&S.fav;return !!(F&&F.ids.indexOf(id)>=0);}
const nm=id=>{const sp=U.S.species[id];return sp?E.spName(sp):'?';};
function add(id){const F=st();if(!F||F.ids.indexOf(id)>=0)return false;F.ids.push(id);const sp=U.S.species[id];if(sp&&sp.died>=0)F.dead[id]=1;return true;}
function del(id){const F=st();if(!F)return;const i=F.ids.indexOf(id);if(i>=0)F.ids.splice(i,1);}

/* ---------- 지도 위쪽 알림 (실제 시간 2초, 한 번에 3개까지) ---------- */
const COL={spec:'#4fe3b0',bad:'#ff7a6b',civ:'#ffcf6e',ev:'#6cc6ff',auto:'#ffd166'};
const Q=[];let pumpT=0;
function bar(){let b=$('favBar');if(!b){const w=$('mapw');if(!w)return null;b=document.createElement('div');b.id='favBar';b.setAttribute('aria-live','polite');w.appendChild(b);}return b;}
function pump(){const b=bar();const now=performance.now();
 for(let i=Q.length-1;i>=0;i--){if(Q[i].t0!=null&&now-Q[i].t0>=2000)Q.splice(i,1);}
 for(let i=0;i<Math.min(3,Q.length);i++)if(Q[i].t0==null)Q[i].t0=now;
 const html=Q.slice(0,3).map(q=>`<div class="favItem" style="--c:${COL[q.k]||COL.ev}"><span class="fs">★</span><div><b>${esc(q.title)}</b><span>${esc(E.fmtYears(q.y))} · ${esc(q.detail.slice(0,110))}</span></div></div>`).join('');
 if(b&&b.dataset.h!==html){b.innerHTML=html;b.dataset.h=html;}
 clearTimeout(pumpT);if(Q.length)pumpT=setTimeout(pump,150);}
function note(k,sp,title,detail){const S=U.S,F=st();const e={k,sp,title,detail,y:S.years};F.log.push(e);if(F.log.length>80)F.log.shift();
 Q.push(Object.assign({t0:null},e));if(Q.length>12)Q.shift();pump();}

/* ---------- 시뮬 한 묶음이 끝날 때마다 (afterSteps 맨 앞) ---------- */
function after(newEv){const S=U.S;if(!S)return;const F=st();
 // 문명을 이룬 종은 자동으로 즐겨찾기 (우주 시뮬에서 인류가 자동으로 들어가는 것과 같은 방식)
 const CV=S.civs||[];for(const c of CV)if(c.sp!=null&&!c.parent){const key=c.name+'|'+c.born;if(!F.civ[key]){F.civ[key]=1;if(add(c.sp)){U.toast({kind:'civ',y:S.years,text:L(`★ ${c.name}을(를) 이룬 종 ${nm(c.sp)} · 자동으로 즐겨찾기에 추가했습니다`,`★ ${nm(c.sp)}, the species behind ${c.name} · added to favorites automatically`)});if(U.tab==='fav')U.renderPanel(true);}}}
 if(!F.ids.length){F.seen=S.species.length;return;}
 const fav=new Set(F.ids);
 // 새 종이 갈라짐
 let born=0;for(let i=F.seen;i<S.species.length;i++){const sp=S.species[i];if(sp&&fav.has(sp.parent)){born++;if(born<=3)note('spec',sp.parent,L(`${nm(sp.parent)}에서 새 종이 갈라졌습니다`,`A new species split from ${nm(sp.parent)}`),L(`${E.spName(sp)} · ${sp.desc}`,`${E.spName(sp)} · ${sp.desc}`));}}
 F.seen=S.species.length;
 // 멸종
 for(const id of F.ids){const sp=S.species[id];if(sp&&sp.died>=0&&!F.dead[id]){F.dead[id]=1;note('bad',id,L(`${nm(id)} 멸종`,`${nm(id)} went extinct`),L(`최대 개체군 ${sp.peak} · ${E.fmtYears(Math.max(0,sp.diedY!=null?sp.diedY-sp.bornY:S.years-sp.bornY))} 동안 살았습니다`,`Peak population ${sp.peak} · lived for ${E.fmtYears(Math.max(0,sp.diedY!=null?sp.diedY-sp.bornY:S.years-sp.bornY))}`));}}
 // 그 종이 나오는 사건, 그 종이 이룬 문명의 사건
 const favC=CV.filter(c=>fav.has(c.sp));
 for(const e of newEv||[]){if(!e||!e.text)continue;let hit=-1;
  for(const id of F.ids){const n=nm(id);if(n.length>=2&&e.text.indexOf(n)>=0){hit=id;break;}}
  if(hit<0){const c=favC.find(c=>e.text.indexOf(c.name)>=0);if(c)hit=c.sp;}
  if(hit>=0)note(e.kind==='bad'?'bad':e.kind==='civ'?'civ':'ev',hit,nm(hit),e.text);}}

/* ---------- 종 정보 창의 버튼 ---------- */
function btn(id){const on=is(id);return `<button type="button" class="btn sm fvb${on?' on':''}" id="bFav" aria-pressed="${on}">${on?L('★ 즐겨찾기됨','★ Favorited'):L('☆ 즐겨찾기','☆ Favorite')}</button>`;}
function bindSheet(sh,id){const b=sh.querySelector('#bFav');if(!b)return;
 b.onclick=()=>{const S=U.S;if(is(id)){del(id);U.toast({kind:'',y:S.years,text:L('즐겨찾기에서 뺐습니다','Removed from favorites')});}
  else{add(id);U.toast({kind:'star',y:S.years,text:L('즐겨찾기에 추가 · 이 종의 사건을 지도 위쪽에 2초간 알려 드립니다','Added to favorites · events for this species will be shown at the top of the map for 2 seconds')});}
  const on=is(id);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.textContent=on?L('★ 즐겨찾기됨','★ Favorited'):L('☆ 즐겨찾기','☆ Favorite');U.renderPanel(true);};}

/* ---------- '즐겨찾기' 탭 ---------- */
function pane(P){const S=U.S,F=st();const tot=S.agents.length;
 const list=F.ids.map(id=>S.species[id]).filter(Boolean);
 const alive=list.filter(s=>s.died<0).sort((a,b)=>b.n-a.n),gone=list.filter(s=>s.died>=0);
 const row=sp=>`<div class="favRow">${U.spRow(sp,sp.died<0?tot:0)}<button type="button" class="fvx" data-unfav="${sp.id}" aria-label="${esc(L('즐겨찾기 해제','Remove from favorites'))}: ${esc(E.spName(sp))}">×</button></div>`;
 const log=F.log.slice(-30).reverse();
 const kindCls={bad:'bad',civ:'civ',spec:'good',ev:'event',auto:'ach'};
 P.innerHTML=`<h4>${L('즐겨찾기','Favorites')} ${list.length?L(`${list.length}종 · 살아있는 종 ${alive.length}`,`${list.length} species · ${alive.length} alive`):''}</h4>`+
  (list.length?alive.map(row).join('')+(gone.length?`<h4>${L('멸종한 즐겨찾기 종','Extinct favorites')}</h4>`+gone.map(row).join(''):'')
   :`<p class="note">${L('아직 즐겨찾기한 종이 없습니다. \'종\' 탭이나 지도에서 종을 누른 뒤 정보 창의 "☆ 즐겨찾기"를 누르세요. 즐겨찾기한 종에서 새 종이 갈라지거나 멸종하는 등 사건이 생기면 지도 위쪽에 2초간 알려 드립니다. 문명이 생기면 문명을 이룬 종은 자동으로 들어갑니다.','No favorites yet. Tap a species in the Species tab or on the map, then press "☆ Favorite" in its panel. When something happens to a favorite (a new species splits from it, it goes extinct and so on), it is shown at the top of the map for 2 seconds. When a civilization appears, its species is added automatically.')}</p>`)+
  `<h4>${L('즐겨찾기한 종의 최근 사건','Recent events for your favorites')}</h4>`+
  (log.length?`<ul class="ev">${log.map(e=>`<li class="${kindCls[e.k]||'event'}"><span class="tm">${esc(E.fmtYears(e.y))}</span><span><b>${esc(e.title)}</b> · ${esc(e.detail)}</span></li>`).join('')}</ul>`:`<p class="note">${L('아직 기록된 사건이 없습니다.','No events recorded yet.')}</p>`);
 U.bindSp(P);
 P.querySelectorAll('[data-unfav]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();del(+b.dataset.unfav);U.toast({kind:'',y:S.years,text:L('즐겨찾기에서 뺐습니다','Removed from favorites')});pane(P);});}

window.EVO_FAV={is,btn,bindSheet,after,pane};
})();
