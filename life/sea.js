/* 행성 탭의 ‘바다의 층’: 겉물, 대륙붕, 중간 물, 깊은 물의 산소와 녹은 철, 황화수소를 단면으로 보여 주고
   인, 질소, 황, 유기물 매장을 지금 지구와 견준다. 값은 모두 phys.js의 PH.SEA가 푼 것이고 여기서는 그리기만 한다. ui.js(또는 ui.en.js)의 window.EVO_FV 연결 고리를 쓴다. */
(function(){
'use strict';
const U=window.EVO_FV;if(!U)return;
const {E,esc,fx,fit,clamp}=U,EN=window.EVO_LANG==='en',L=(ko,en)=>EN?en:ko,SANS='IBM Plex Sans KR, sans-serif',P0=x=>Math.round(clamp(x,0,1)*100)+'%';
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(c,a)=>`rgba(${c.map(v=>Math.round(v)).join(',')},${a==null?1:a})`;
/* 물빛: 산소가 있으면 푸르고, 철이 녹은 물은 초록빛, 황화수소가 찬 물은 보랏빛이 돈다. 깊을수록 어둡다 */
const OX=[34,112,176],FE=[58,122,86],HS=[104,66,128],col=(f,e,z)=>mix(mix(OX,mix(FE,HS,e),f),[4,9,20],z);
const NOW={bs:5,bl:5,wx:1};
function draw(cv,S){const q=S.sea,r=S.seaR,{ctx,W,H}=fit(cv);ctx.clearRect(0,0,W,H);if(!q||!r)return;
 const eu=r.fD>0.02?clamp(r.eux/r.fD,0,1):0,top=26,bot=H-6,D=bot-top,y1=top+D*.17,y2=top+D*.52,sx=W*.30,bed=x=>x<sx*.62?y1+D*.03:x<sx*1.35?y1+D*.03+(bot-D*.07-y1)*Math.pow((x-sx*.62)/(sx*.73),1.6):bot-D*.07+Math.sin(x*.05)*2;
 // 하늘과 뭍
 {const g=ctx.createLinearGradient(0,0,0,top);g.addColorStop(0,'#0c1830');g.addColorStop(1,'#35608c');ctx.fillStyle=g;ctx.fillRect(0,0,W,top);}
 // 물: 층마다 색을 구해 위아래로 부드럽게 잇는다
 const cS=col(clamp(r.fS,0,1)*.9,eu,0),cM=col(clamp(r.fM,0,1),eu*.8,.30),cD=col(clamp(r.fD,0,1),eu,.52),g=ctx.createLinearGradient(0,top,0,bot);
 g.addColorStop(0,css(mix(cS,[120,190,225],.35)));g.addColorStop(.12,css(cS));g.addColorStop(.34,css(cM));g.addColorStop(.52,css(mix(cM,cD,.35)));g.addColorStop(.70,css(cD));g.addColorStop(1,css(mix(cD,[2,5,12],.35)));
 ctx.fillStyle=g;ctx.fillRect(0,top,W,D);
 // 햇살
 ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const x=W*(.36+i*.095),k=ctx.createLinearGradient(0,top,0,y2);k.addColorStop(0,'rgba(170,220,255,.13)');k.addColorStop(1,'rgba(170,220,255,0)');ctx.fillStyle=k;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x+14,top);ctx.lineTo(x+38,y2);ctx.lineTo(x+10,y2);ctx.fill();}ctx.restore();
 // 바닥
 {const b=ctx.createLinearGradient(0,y1,0,H);b.addColorStop(0,'#8a7355');b.addColorStop(.35,'#5d4d3c');b.addColorStop(1,'#2a241f');ctx.fillStyle=b;ctx.beginPath();ctx.moveTo(0,top-9);ctx.quadraticCurveTo(sx*.18,top-8,sx*.30,top+2);for(let x=sx*.30;x<=W;x+=3)ctx.lineTo(x,x<sx*.62?top+2+(bed(sx*.62)-top-2)*Math.pow((x-sx*.30)/(sx*.32),.7):bed(x));ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  ctx.strokeStyle='rgba(255,236,200,.22)';ctx.lineWidth=1;ctx.beginPath();for(let x=sx*.62;x<=W;x+=3)x===sx*.62?ctx.moveTo(x,bed(x)):ctx.lineTo(x,bed(x));ctx.stroke();}
 // 층의 경계와 글씨
 ctx.setLineDash([3,4]);ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=1;for(const y of [y1,y2]){ctx.beginPath();ctx.moveTo(y===y1?sx*.62:sx*.98,y);ctx.lineTo(W,y);ctx.stroke();}ctx.setLineDash([]);
 const txt=(t,x,y,a,f,c)=>{ctx.font=(f||'600 11.5px ')+SANS;ctx.textAlign=a||'left';ctx.lineWidth=3;ctx.strokeStyle='rgba(2,6,14,.62)';ctx.strokeText(t,x,y);ctx.fillStyle=c||'#fff';ctx.fillText(t,x,y);};
 const low=f=>f<.005?L('산소 있음','oxygenated'):f>.995?L('산소 없음','no oxygen'):L('산소 없는 물 ','without oxygen ')+P0(f),nm='500 10.5px ',X=sx*1.42;
 txt(L('겉물 (햇빛이 드는 0~100 m)','Surface (sunlit, 0–100 m)'),X,top+D*.095);
 txt(L('중간 물 (100~1,000 m)','Mid-depth (100–1,000 m)'),X,y1+D*.13);txt(low(r.fM),X,y1+D*.13+15,'left',nm,'#dbe8f4');
 txt(L('깊은 물 (1,000 m 아래)','Deep (below 1,000 m)'),X,y2+D*.13);txt(low(r.fD)+(r.fD>.05?' · '+(eu>.5?L('황화수소가 참','sulfidic'):L('철이 녹아 있음','iron-rich')):''),X,y2+D*.13+15,'left',nm,'#dbe8f4');
 txt(L('대륙붕','Shelf'),sx*.72,top+13,'left','600 10.5px ');txt(low(r.fS),sx*.72,top+27,'left','500 10px ','#dbe8f4');
 ctx.textAlign='left';}
function pane(el,S,force){if(!el)return;const q=S.sea,r=S.seaR,b=S.b;
 if(S.evap||!q||!r||S.oceanFrac<=.005){el.innerHTML=`<h4>${L('바다의 층','Layers of the sea')}</h4><p class="note">${L('지금 이 행성에는 층을 나눌 만한 바다가 없습니다.','This planet has no sea deep enough to split into layers right now.')}</p>`;return;}
 if(force||!el.querySelector('canvas'))el.innerHTML=`<h4>${L('바다의 층','Layers of the sea')}</h4><div class="fig" style="aspect-ratio:2.1/1;margin-bottom:8px"><canvas></canvas></div><p class="note seaN"></p><dl class="kv seaK"></dl><p class="note">${L('농도는 지금 지구의 바다를 1로 둔 값입니다. 유기물이 썩지 않고 묻히면 그만큼 산소가 남고, 옛 유기물과 황철석이 녹슬고 화산 기체가 나오면 산소가 줄어듭니다.','Concentrations are relative to today’s ocean on Earth (= 1). Oxygen is left over when organic matter is buried before it rots, and is used up when old organic matter and pyrite rust and when volcanoes release gases.')}</p>`;
 draw(el.querySelector('canvas'),S);const B=window.EVO_PHYS.SEA.B,T=v=>fx(v/B,1)+L('조 몰/년',' Tmol/yr'),x=v=>(v<.1?String(+v.toPrecision(1)):fx(v,2))+'×',eu=r.fD>.02?r.eux/r.fD:0,lim=q.n<q.p*.97?L('질소','nitrogen'):q.p<q.n*.97?L('인','phosphorus'):L('인과 질소','both');
 const old=S.atm.O2<1e-5;
 el.querySelector('.seaN').textContent=r.fD<.05?L('깊은 물까지 산소가 닿습니다. 바닥을 기고 파헤치는 동물도 살 수 있습니다.','Oxygen reaches the deep water, so animals that crawl and burrow on the sea floor can live there.'):r.fS>.6?L('얕은 물에도 산소가 거의 없습니다. 산소는 만들어지는 곳 가까이에만 잠깐 고입니다.','Even shallow water has almost no oxygen. It gathers only briefly, close to where it is made.'):eu>.5?L('깊은 물에 산소가 없고 황화수소가 차 있습니다. 산소로 숨 쉬는 생물에게는 독이 됩니다.','The deep water has no oxygen and is full of hydrogen sulfide, a poison to life that breathes oxygen.'):L('겉물에는 산소가 있지만 깊은 물에는 모자랍니다. 산소로 숨 쉬는 생물은 얕은 곳에 몰려 삽니다.','The surface has oxygen but the deep water is short of it. Life that breathes oxygen crowds into shallow water.');
 const kv=[[L('인산염','Phosphate'),x(q.p)],[L('질산염','Nitrate'),x(q.n)],[L('황산염','Sulfate'),x(q.s)],[L('바다 생물에게 더 모자란 것','Scarcer nutrient'),lim],[L('바다 생산 배율','Ocean production'),x(S.phF)],[L('큰 조류가 만드는 몫','Share made by large algae'),P0(b.fL||0)],[L('동물이 파헤친 바닥','Sea floor stirred by animals'),P0(r.fb||0)],[L('바다에 묻히는 유기 탄소','Organic carbon buried at sea'),T((b.bC||0)-(b.Lb||0))],[L('뭍에 묻히는 유기 탄소','Organic carbon buried on land'),T(b.Lb||0)],[L('남는 산소 (매장)','Oxygen gained (burial)'),T(b.Fb||0)],[L('쓰인 산소 (풍화)','Oxygen used (weathering)'),T(b.Fw||0)],[L('쓰인 산소 (화산 기체)','Oxygen used (volcanic gases)'),T(old?Math.max(0,(b.Fb||0)-(b.Fw||0)):b.Fr||0)]];
 el.querySelector('.seaK').innerHTML=kv.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');}
window.EVO_SEA={pane,draw};
})();
