/* 보고서: 시작 화면의 '보고서' 버튼을 누를 때만 받는 논문 보기 화면 (EVO_REPORT.open(언어)).
   우주 시뮬의 universe/report.js 와 같은 화면이다. 한쪽의 동작을 고치면 다른 쪽도 고친다. 다른 점은 색, 논문을 찾는 자리, 한 줄 안내(note)뿐이다.
   논문은 life/report/papers.json 에 적힌 PDF를 읽는다. PDF와 papers.json 은 논문을 만드는 쪽이 올리고, 이 파일은 화면만 맡는다.
     {"papers":[{"edition":2,"date":"2026-12-31","ko":{"file":"….pdf","pages":15},"en":{"file":"….pdf","pages":18},"note":{"ko":"…","en":"…"}}]}   (note 는 없어도 됨)
   PDF를 그리는 pdf.js 는 우주 시뮬의 것(universe/report/pdfjs/)을 함께 쓴다. 보이는 쪽과 그 앞뒤만 그리고 멀어지면 지운다. */
(function(){
'use strict';
const SELF=document.currentScript,HERE=SELF?SELF.src:location.href,BASE=new URL('report/',HERE).href,LIBB=new URL('../universe/report/pdfjs/',HERE).href,LIBV='5.7.284';
const TX={ko:{ttl:'보고서',lang:'논문의 언어',ed:n=>'제'+n+'판',sel:'판 고르기',page:'쪽',of:n=>'/ '+n,out:'작게',inn:'크게',fit:'폭에 맞추기',save:'PDF 저장',close:'닫기',wait:'논문을 불러오는 중',none:'아직 올라온 보고서가 없습니다.',
    miss:'이 판은 아직 한국어판이 없습니다. 위에서 English를 눌러 영어판을 볼 수 있습니다.',err:'논문을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',re:'다시 불러오기',date:d=>{const m=/^(\d+)-(\d+)-(\d+)$/.exec(d||'');return m?+m[1]+'년 '+ +m[2]+'월 '+ +m[3]+'일':d||'';},doc:(e)=>'생명 진화 시뮬레이션 논문 제'+e+'판'},
  en:{ttl:'Report',lang:'Paper language',ed:n=>'Edition '+n,sel:'Choose an edition',page:'Page',of:n=>'/ '+n,out:'Zoom out',inn:'Zoom in',fit:'Fit width',save:'Save PDF',close:'Close',wait:'Loading the paper',none:'No report has been uploaded yet.',
    miss:'This edition has no English version yet. Choose 한국어 above to read it in Korean.',err:'The paper could not be loaded. Check your connection and try again.',re:'Try again',date:d=>{const t=new Date((d||'')+'T00:00:00Z');return isNaN(t)?d||'':t.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});},doc:(e)=>'Evolution of Life simulation paper, edition '+e}};
const CSS=`
#rpt{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:#0b1219;color:var(--text,#e6eef3);font-family:var(--sans,system-ui,sans-serif)}
.rpBar{display:flex;align-items:center;gap:8px 14px;padding:max(8px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) 8px max(14px,env(safe-area-inset-left));background:#060b11;border-bottom:1px solid rgba(150,190,210,.18)}
.rpBar h2{margin:0;font-size:16px;font-weight:600;white-space:nowrap}.rpEd{font-size:12.5px;color:#a4b6c2;white-space:nowrap}
.rpEd select{font:inherit;color:#e6eef3;background:#0d1822;border:1px solid rgba(150,190,210,.28);border-radius:8px;padding:7px 8px}
.rpSp{flex:1}
.rpSeg{display:inline-flex;gap:2px;padding:3px;border:1px solid rgba(255,255,255,.16);border-radius:99px}.rpSeg button{white-space:nowrap;background:none;border:0;color:#a4b6c2;font:inherit;font-size:13px;padding:6px 14px;border-radius:99px;cursor:pointer}.rpSeg button[aria-pressed=true]{background:#4fe3b0;color:#04130d;font-weight:600}
.rpNum{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#a4b6c2;font-variant-numeric:tabular-nums;white-space:nowrap}.rpNum input{width:46px;font:inherit;color:#e6eef3;background:#0d1822;border:1px solid rgba(150,190,210,.28);border-radius:8px;padding:6px 4px;text-align:center}
.rpZ{display:inline-flex;gap:4px}
.rpB{min-width:38px;height:36px;display:inline-flex;align-items:center;justify-content:center;font:inherit;font-size:13px;color:#e6eef3;background:#0d1822;border:1px solid rgba(150,190,210,.22);border-radius:9px;padding:0 11px;cursor:pointer;text-decoration:none;white-space:nowrap}.rpB:hover{border-color:rgba(79,227,176,.6)}
.rpB svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
#rpt :is(button,a,input,select):focus-visible{outline:2px solid #4fe3b0;outline-offset:2px}
.rpNote{margin:0;padding:8px max(14px,env(safe-area-inset-right)) 9px max(14px,env(safe-area-inset-left));font-size:12.5px;line-height:1.55;color:#ffdfa3;background:rgba(255,195,92,.09);border-bottom:1px solid rgba(255,195,92,.28)}
.rpView{flex:1;min-height:0;overflow:auto;touch-action:pan-x pan-y;overscroll-behavior:contain;outline:none}
.rpPgs{position:relative;width:max-content;min-width:100%;padding:16px 12px max(24px,env(safe-area-inset-bottom));transform-origin:0 0}
.rpPg{position:relative;margin:0 auto 14px;background:#fff;box-shadow:0 2px 16px rgba(0,0,0,.45);overflow:hidden;--scale-round-x:1px;--scale-round-y:1px}
.rpPg>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.rpPg>a{position:absolute;z-index:2;border-radius:2px}.rpPg>a:hover{background:rgba(40,110,255,.14)}
.rpTxt{position:absolute;inset:0;overflow:clip;line-height:1;text-align:initial;forced-color-adjust:none;transform-origin:0 0;text-size-adjust:none;-webkit-text-size-adjust:none;color-scheme:only light;--min-font-size:1;--text-scale-factor:calc(var(--total-scale-factor) * var(--min-font-size));--min-font-size-inv:calc(1 / var(--min-font-size))}
.rpTxt :is(span,br){color:transparent;position:absolute;white-space:pre;cursor:text;transform-origin:0% 0%}
.rpTxt>:not(.markedContent),.rpTxt .markedContent span:not(.markedContent){z-index:1;--font-height:0;font-size:calc(var(--text-scale-factor) * var(--font-height));--scale-x:1;--rotate:0deg;transform:rotate(var(--rotate)) scaleX(var(--scale-x)) scale(var(--min-font-size-inv))}
.rpTxt .markedContent{display:contents}.rpTxt ::selection{background:rgba(40,110,255,.28)}
.rpMsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,84vw);text-align:center;font-size:14.5px;line-height:1.65;color:#c5d3dc}.rpMsg .rpB{margin-top:14px}
.rpProg{height:3px;margin:14px auto 0;width:180px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden}.rpProg i{display:block;height:100%;width:0;background:#4fe3b0;transition:width .2s}
@media (max-width:820px){.rpBar{flex-wrap:wrap}.rpBar h2{order:0}.rpEd{order:1;flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}.rpEd select{max-width:100%}.rpSp{display:none}.rpSave{order:3}.rpX{order:4}.rpBrk{order:5;flex-basis:100%;height:0}.rpSeg{order:6}.rpNum{order:7;margin-left:auto}.rpZ{order:8}.rpBar{gap:8px 10px}}
@media (min-width:821px){.rpBrk{display:none}}
@media (max-width:920px){.rpFit{display:none}}
@media (max-width:480px){.rpSeg button{padding:6px 10px}.rpBar{gap:8px 7px}.rpB{padding:0 9px}.rpNum{gap:4px}.rpNum input{width:38px}}`;
const ic={minus:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg>',plus:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>',x:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),cl=(v,a,b)=>v<a?a:v>b?b:v,okFile=f=>typeof f==='string'&&/^[\w.-]+\.pdf$/i.test(f);
let lib=null,root=null,V=null; /* V: 열려 있는 화면 하나의 상태 */
const getLib=()=>lib||(lib=import(LIBB+'pdf.min.js?v='+LIBV).then(L=>{L.GlobalWorkerOptions.workerSrc=LIBB+'pdf.worker.min.js?v='+LIBV;return L;},e=>{lib=null;throw e;}));

function open(lang){
  if(root)return;
  if(!document.getElementById('rptCss')){const s=document.createElement('style');s.id='rptCss';s.textContent=CSS;document.head.appendChild(s);}
  const back=document.activeElement,home=document.getElementById('home');
  root=document.createElement('div');root.id='rpt';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');document.body.appendChild(root);
  if(home){home.inert=true;home.dataset.cover='1';} /* 가려진 동안 뒤의 계통수 그림을 쉬게 함 (boot.js) */
  V={lang:lang==='en'?'en':'ko',ed:null,list:null,job:0,doc:null,pg:[],fit:1,z:1,pos:{},off:[],back,home,w:0};
  const on=(t,e,f,o)=>{t.addEventListener(e,f,o);V.off.push(()=>t.removeEventListener(e,f,o));};
  history.pushState({rpt:1},'');on(window,'popstate',shut); /* 태블릿의 뒤로 단추로도 닫힘 */
  on(window,'resize',()=>{const v=view();if(v&&V.doc&&v.clientWidth!==V.w)relayout();else tick();});
  on(root,'keydown',key);on(root,'click',click);frame();loadList();
}
function close(){if(history.state&&history.state.rpt)history.back();else shut();}
function shut(){if(!root)return;V.job++;for(const f of V.off)f();drop();root.remove();root=null;const v=V;V=null;if(v.home){v.home.inert=false;delete v.home.dataset.cover;}if(v.back&&v.back.isConnected)v.back.focus();}
function drop(){for(const p of V.pg)if(p.task)p.task.cancel();V.pg=[];if(V.load){V.load.destroy();V.load=null;}V.doc=null;}
const view=()=>root&&root.querySelector('.rpView');
const item=()=>V.list&&V.list.find(p=>p.edition===V.ed),file=()=>{const p=item(),f=p&&p[V.lang];return f&&okFile(f.file)?f:null;};

function frame(){ /* 위쪽 막대와 빈 보기 칸 */
  const t=TX[V.lang],p=item(),f=file();root.lang=V.lang;root.setAttribute('aria-label',t.ttl);
  const ed=!p?'':V.list.length>1?'<select aria-label="'+t.sel+'">'+V.list.map(q=>'<option value="'+q.edition+'"'+(q.edition===V.ed?' selected':'')+'>'+t.ed(q.edition)+' · '+esc(t.date(q.date))+'</option>').join('')+'</select>':t.ed(p.edition)+' · '+esc(t.date(p.date));
  root.innerHTML='<div class="rpBar"><h2>'+t.ttl+'</h2><span class="rpEd">'+ed+'</span><span class="rpSp"></span><span class="rpBrk"></span>'+
    '<div class="rpSeg" role="group" aria-label="'+t.lang+'"><button data-l="ko" aria-pressed="'+(V.lang==='ko')+'">한국어</button><button data-l="en" aria-pressed="'+(V.lang==='en')+'">English</button></div>'+
    '<label class="rpNum"'+(f?'':' hidden')+'><input inputmode="numeric" aria-label="'+t.page+'" value="1"><span>'+t.of(f&&f.pages||'–')+'</span></label>'+
    '<div class="rpZ"'+(f?'':' hidden')+'><button class="rpB" data-a="out" aria-label="'+t.out+'" title="'+t.out+'">'+ic.minus+'</button><button class="rpB" data-a="in" aria-label="'+t.inn+'" title="'+t.inn+'">'+ic.plus+'</button><button class="rpB rpFit" data-a="fit">'+t.fit+'</button></div>'+
    (f?'<a class="rpB rpSave" href="'+esc(url(f))+'" download="'+esc(f.file)+'">'+t.save+'</a>':'')+
    '<button class="rpB rpX" data-a="close" aria-label="'+t.close+'" title="'+t.close+'">'+ic.x+'</button></div>'+(p&&p.note&&p.note[V.lang]?'<p class="rpNote">'+esc(p.note[V.lang])+'</p>':'')+'<div class="rpView" tabindex="0"><div class="rpPgs"></div></div>';
  const s=root.querySelector('select');if(s)s.addEventListener('change',()=>{keep();V.ed=+s.value;show();});
  const n=root.querySelector('.rpNum input');n.addEventListener('change',()=>{const k=parseInt(n.value,10);if(k>0)go(cl(k,1,V.pg.length)-1);else tick();n.blur();});n.addEventListener('focus',()=>n.select());
  const v=view();v.addEventListener('scroll',tick,{passive:true});pinch(v);
}
const url=f=>BASE+f.file+'?v='+encodeURIComponent((item().date||'')+'-'+(f.pages||''));
function msg(h){const v=view();v.innerHTML='<div class="rpMsg" role="status">'+h+'</div>';}
const fail=e=>{if(e)console.warn('report',e);const t=TX[V.lang];msg(t.err+'<br><button class="rpB" data-a="re">'+t.re+'</button>');};
const waiting=()=>msg(TX[V.lang].wait+'<div class="rpProg"><i></i></div>');

async function loadList(){const j=++V.job;waiting();getLib().catch(()=>{});
  try{const r=await fetch(BASE+'papers.json',{cache:'no-cache'});if(!r.ok&&r.status!==404)throw r.status;const d=r.ok?await r.json():{};if(!V||j!==V.job)return;
    V.list=(Array.isArray(d.papers)?d.papers:[]).filter(p=>p&&isFinite(p.edition)&&['ko','en'].some(l=>p[l]&&okFile(p[l].file))).sort((a,b)=>b.edition-a.edition);
    if(!V.list.length){V.list=null;frame();msg(TX[V.lang].none);return;}
    V.ed=V.list[0].edition;show();
  }catch(e){if(V&&j===V.job)fail(e);}}
async function show(){const j=++V.job;drop();frame();const f=file();if(!f){msg(TX[V.lang].miss);return;}waiting();
  try{const L=await getLib();if(!V||j!==V.job)return;
    const T=V.load=L.getDocument({url:url(f),isEvalSupported:false,enableXfa:false});T.onProgress=p=>{const i=root&&V&&j===V.job&&root.querySelector('.rpProg i');if(i&&p.total)i.style.width=cl(100*p.loaded/p.total,2,100)+'%';};
    const doc=await T.promise,p1=await doc.getPage(1);if(!V||j!==V.job)return;const s=p1.getViewport({scale:1});V.L=L;V.doc=doc;
    const v=view();v.innerHTML='<div class="rpPgs"></div>';const box=v.firstChild;
    for(let i=0;i<doc.numPages;i++){const el=document.createElement('div');el.className='rpPg';box.appendChild(el);V.pg.push({i,el,w:s.width,h:s.height,cv:null,sc:0,task:null,txt:0});}
    root.querySelector('.rpNum span').textContent=TX[V.lang].of(doc.numPages);
    const k=V.pos[V.ed+V.lang];V.z=k?k.z:1;size();if(k)at(k.p,k.y,0);v.focus({preventScroll:true});tick();
  }catch(e){if(V&&j===V.job)fail(e);}}

/* 배율: fit = 폭에 맞춤(넓은 화면에서는 읽기 좋은 폭까지만), z = 사용자가 고른 확대 */
function size(){const v=view();V.w=v.clientWidth;const m=Math.max(...V.pg.map(p=>p.w));V.fit=Math.min(V.w-(V.w<600?12:40),920)/m;const s=V.fit*V.z;
  v.firstChild.style.paddingInline=V.w<600?'6px':'';for(const p of V.pg){p.el.style.width=p.w*s+'px';p.el.style.height=p.h*s+'px';p.el.style.setProperty('--total-scale-factor',s);}}
function where(y0){const v=view(),y=v.scrollTop+y0;let q=V.pg[0];for(const p of V.pg){if(p.el.offsetTop>y)break;q=p;}return q?{p:q.i,y:(y-q.el.offsetTop)/q.el.offsetHeight}:null;}
function at(p,y,y0){const e=V.pg[cl(p,0,V.pg.length-1)].el;view().scrollTop=e.offsetTop+y*e.offsetHeight-y0;}
function keep(){const k=V.pg.length&&where(0);if(k)V.pos[V.ed+V.lang]={z:V.z,p:k.p,y:k.y};}
function go(i,y){at(i,y||0,y?20:10);tick();}
function relayout(){const k=where(0);size();if(k)at(k.p,k.y,0);tick();}
function zoom(z,x0,y0){const v=view();if(!V.doc)return;if(x0==null){x0=v.clientWidth/2;y0=v.clientHeight/2;}z=cl(z,.5,5);if(Math.abs(z-1)<.03)z=1;const k=where(y0),pe=V.pg[k.p].el,fx=(v.scrollLeft+x0-pe.offsetLeft)/pe.offsetWidth;V.z=z;size();at(k.p,k.y,y0);v.scrollLeft=pe.offsetLeft+fx*pe.offsetWidth-x0;tick();}

/* 그리기: 화면에 가까운 쪽부터 하나씩 */
let raf=0,busy=false;
function tick(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(V&&V.doc)scan();});}
function scan(){const v=view(),a=v.scrollTop,h=v.clientHeight,mid=where(h*.35),n=root.querySelector('.rpNum input');if(mid&&document.activeElement!==n)n.value=mid.p+1;
  const s=V.fit*V.z;let best=null,bd=1e9;for(const p of V.pg){const t=p.el.offsetTop,b=t+p.el.offsetHeight,d=b<a?a-b:t>a+h?t-a-h:0;p.d=d;
    if(d>h*3.5+600){if(p.task)p.task.cancel();if(p.cv){p.cv.width=p.cv.height=0;p.el.textContent='';p.cv=null;p.sc=0;p.txt=0;}}
    else if(d<h*1.2&&!p.bad&&Math.abs(p.sc/s-1)>.02){const e=d+(p.sc?h*.5:0);if(e<bd){bd=e;best=p;}}}
  if(best&&!busy)draw(best,s);}
async function draw(p,s){const v=V,j=V.job;busy=true;try{
    const pg=await v.doc.getPage(p.i+1);if(V!==v||j!==v.job)return;const s1=pg.getViewport({scale:1});
    if(Math.abs(s1.width-p.w)+Math.abs(s1.height-p.h)>.5){p.w=s1.width;p.h=s1.height;const k=where(0);size();at(k.p,k.y,0);}
    let q=Math.min(window.devicePixelRatio||1,2.5);q=Math.min(q,Math.sqrt(14e6/(p.w*p.h*s*s)));const vp=pg.getViewport({scale:s*q}),c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.setAttribute('aria-hidden','true');
    p.task=pg.render({canvas:c,viewport:vp,background:'#ffffff'});await p.task.promise;p.task=null;if(V!==v||j!==v.job)return;
    if(p.cv){p.cv.width=p.cv.height=0;p.cv.remove();}p.el.insertBefore(c,p.el.firstChild);p.cv=c;p.sc=s;if(!p.txt){p.txt=1;extra(p,pg,v,j).catch(()=>{});}
  }catch(e){p.task=null;if(e&&e.name!=='RenderingCancelledException'){p.bad=1;console.warn('report page',p.i+1,e);}}
  finally{busy=false;tick();}}
/* 글자 선택과 읽어 주기를 위한 투명한 글자 층, 그리고 링크 */
async function extra(p,pg,v,j){const live=()=>V===v&&j===v.job&&p.cv,s1=pg.getViewport({scale:1});
  const d=document.createElement('div');d.className='rpTxt';await new v.L.TextLayer({textContentSource:pg.streamTextContent(),container:d,viewport:pg.getViewport({scale:v.fit*v.z})}).render();if(!live())return;p.el.appendChild(d);
  for(const a of await pg.getAnnotations({intent:'display'})){if(!live())return;if(a.subtype!=='Link'||!(a.url||a.dest))continue;if(a.url&&!/^https?:/i.test(a.url))continue;
    const r=s1.convertToViewportRectangle(a.rect),x=Math.min(r[0],r[2]),y=Math.min(r[1],r[3]),e=document.createElement('a');e.style.cssText='left:'+100*x/p.w+'%;top:'+100*y/p.h+'%;width:'+100*Math.abs(r[2]-r[0])/p.w+'%;height:'+100*Math.abs(r[3]-r[1])/p.h+'%';
    if(a.url){e.href=a.url;e.target='_blank';e.rel='noopener noreferrer';e.title=a.url;e.setAttribute('aria-label',a.url);}else{e.href='#';e.setAttribute('aria-label',TX[v.lang].page);e.addEventListener('click',ev=>{ev.preventDefault();jump(a.dest);});}p.el.appendChild(e);}}
async function jump(dest){const v=V;try{const D=typeof dest==='string'?await v.doc.getDestination(dest):dest;if(!D)return;const i=typeof D[0]==='number'?D[0]:await v.doc.getPageIndex(D[0]);if(V!==v)return;const nm=D[1]&&D[1].name,y=nm==='XYZ'?D[3]:/^FitB?H$/.test(nm)?D[2]:null,p=v.pg[i];if(p)go(i,y==null?0:cl(1-y/p.h,0,1));}catch(e){}}

function click(e){const b=e.target.closest('button');if(!b||!V)return;const l=b.dataset.l,a=b.dataset.a;
  if(l){if(l===V.lang)return;keep();V.lang=l;if(V.list)show();else{frame();loadList();}const n=root.querySelector('[data-l="'+l+'"]');if(n)n.focus();return;}
  if(a==='close')close();else if(a==='in')zoom(V.z*1.25);else if(a==='out')zoom(V.z/1.25);else if(a==='fit')zoom(1);else if(a==='re'){if(V.list)show();else loadList();}}
function key(e){e.stopPropagation();const inp=/^(INPUT|SELECT)$/.test(e.target.tagName);if(e.key==='Escape'){e.preventDefault();close();return;}
  if(e.key==='Tab'){const f=[...root.querySelectorAll('.rpBar button,.rpBar a,.rpBar input,.rpBar select,.rpView')].filter(x=>x.offsetParent!==null||x.classList.contains('rpView')),a=f[0],z=f[f.length-1];if(e.shiftKey&&e.target===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&e.target===z){e.preventDefault();a.focus();}return;}
  if(inp){if(e.key==='Enter')e.target.blur();return;}
  if(e.key==='+'||e.key==='='){e.preventDefault();zoom(V.z*1.25);}else if(e.key==='-'){e.preventDefault();zoom(V.z/1.25);}else if(e.key==='0'){e.preventDefault();zoom(1);}}
function pinch(v){ /* 두 손가락 확대: 움직이는 동안은 늘여 보이고, 손을 떼면 그 배율로 다시 그림 */
  let g=null;const D=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),end=()=>{if(!g)return;const q=g;g=null;const b=v.firstChild;if(b)b.style.transform='';if(V&&V.doc)zoom(V.z*q.k,q.x,q.y);};
  v.addEventListener('touchstart',e=>{if(e.touches.length===2&&V.doc){const r=v.getBoundingClientRect(),t=e.touches;g={d:Math.max(D(t),1),k:1,x:(t[0].clientX+t[1].clientX)/2-r.left,y:(t[0].clientY+t[1].clientY)/2-r.top};}},{passive:true});
  v.addEventListener('touchmove',e=>{if(!g||e.touches.length!==2)return;if(e.cancelable)e.preventDefault();g.k=cl(D(e.touches)/g.d,.5/V.z,5/V.z);const b=v.firstChild;b.style.transformOrigin=(v.scrollLeft+g.x)+'px '+(v.scrollTop+g.y)+'px';b.style.transform='scale('+g.k+')';},{passive:false});
  v.addEventListener('touchend',end);v.addEventListener('touchcancel',end);
  v.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=v.getBoundingClientRect();zoom(V.z*Math.exp(-e.deltaY*.0025),e.clientX-r.left,e.clientY-r.top);},{passive:false});}
window.EVO_REPORT={open,close,get _v(){return V;}};
})();
