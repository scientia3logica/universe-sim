/* 홈 화면: 언어(한국어/English)와 튜토리얼 여부를 고른 뒤 앱을 불러온다 */
(function(){
 const SHELL_EN=/*__SHELL_EN__*/{"생명 진화 시뮬레이션": "Evolution of Life Simulation", "도우미": "Helper", "튜토리얼": "Tutorial", "모항성과 행성을 직접 고르고, 최초 생명체의 유전체 44개 형질을 써 넣은 다음, 수십억 년의 진화를 관측합니다.": "Choose a host star and planet, write 44 traits into the genome of the first organism, then watch billions of years of evolution.", "설정 단계": "Setup steps", "이전": "Back", "다음": "Next", "생명 탄생": "Create life", "0년": "0 yr", "설정으로": "To setup", "다시 시작": "Restart", "용어 사전": "Glossary", "중요 순간 멈춤": "Pause at key moments", "행성 지도. 점 하나가 같은 유전형의 개체군": "Planet map. Each dot is a population of one genotype", "▶ 재생": "▶ Play", "한 단계 진행": "Advance one step", "속도": "Speed", "대산화·대멸종·티핑포인트 같은 순간에 멈추고 설명합니다": "Pauses and explains at moments like the Great Oxidation, mass extinctions and tipping points", "중요한 순간": "Key moments", "멈춤": "Pause", "진화 도우미": "Evolution helper", "🔊 소리": "🔊 Sound", "소리 설정": "Sound settings"};
 const home=document.getElementById('home');let lang='ko';try{lang=localStorage.getItem('evo-lang')==='en'?'en':'ko';}catch(e){}
 const TX={ko:{title:'생명 진화 시뮬레이션',sub:'별과 행성을 직접 고르고, 첫 생명의 유전체를 한 글자씩 써 넣은 뒤, 수십억 년에 걸친 진화를 지켜보세요.',q:'튜토리얼을 보시겠습니까?',yes:'예, 예시 행성으로 배울게요',no:'아니오, 바로 시작',note:'예시 행성을 하나 만들어 설정부터 관측·종 조작까지 함께 살펴봅니다. 언제든 끝낼 수 있습니다.',tag:'항성 · 행성 · 유전체 · 생태계 · 문명',lang:'언어는 시작할 때만 고를 수 있습니다.',load:'불러오는 중…',rp:'보고서',rpT:'이 시뮬레이션의 과학과 결과를 정리한 논문 보기',rpE:'보고서 화면을 내려받지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'},
  en:{title:'Evolution of Life Simulation',sub:'Choose a star and a planet, write the genome of the first life letter by letter, and watch evolution unfold over billions of years.',q:'Would you like a tutorial?',yes:'Yes, teach me with an example planet',no:'No, start right away',note:'An example planet is created and we walk through setup, observation and species editing together. You can stop at any time.',tag:'Star · Planet · Genome · Ecosystem · Civilization',lang:'The language can only be chosen at the start.',load:'Loading…',rp:'Report',rpT:'Read the paper on the science and results of this simulation',rpE:'The report screen could not be downloaded. Check your connection and try again.'}};
 function render(){const t=TX[lang];
  home.innerHTML=`<div class="hmIn"><canvas id="hmCv" aria-hidden="true"></canvas>${window.SND?`<button type="button" class="hmSnd" id="hmSnd" aria-label="${lang==='en'?'Sound':'소리'}" aria-pressed="${SND.pref.on}">${SND.pref.on?'🔊':'🔇'}</button>`:''}<div class="hmCard">
  <div class="hmLgR"><div class="hmLang" role="group" aria-label="Language / 언어"><button type="button" data-lang="ko" class="${lang==='ko'?'on':''}" aria-pressed="${lang==='ko'}">한국어</button><button type="button" data-lang="en" class="${lang==='en'?'on':''}" aria-pressed="${lang==='en'}">English</button></div><button type="button" class="hmRp" id="hmRp" title="${t.rpT}">📄 ${t.rp}</button></div>
  <div class="hmTag">${t.tag}</div><h1>${t.title}</h1><p class="hmSub">${t.sub}</p>
  <div class="hmQ">${t.q}</div><div class="hmBtns"><button type="button" class="btn pri" id="hmYes">${t.yes}</button><button type="button" class="btn" id="hmNo">${t.no}</button></div>
  <p class="hmNote">${t.note}<br><span>${t.lang}</span></p></div></div>`;
  home.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;try{localStorage.setItem('evo-lang',lang);}catch(e){}render();});
  const sb=document.getElementById('hmSnd');if(sb)sb.onclick=()=>{SND.set('on',!SND.pref.on);sb.textContent=SND.pref.on?'🔊':'🔇';sb.setAttribute('aria-pressed',SND.pref.on);};document.getElementById('hmRp').onclick=()=>report(lang);document.getElementById('hmYes').onclick=()=>start(true);document.getElementById('hmNo').onclick=()=>start(false);
  document.documentElement.lang=lang;document.title=t.title;drawBg();if(document.readyState==='complete')early();else window.addEventListener('load',early,{once:true});}
 /* 보고서(논문 보기, report.js)는 누를 때만 받는다. 한 파일로 묶은 오프라인판에는 논문이 없어 사이트의 같은 화면을 새 창으로 연다 */
 let rpJob=null;function report(l){if(document.getElementById('src-engine.js')){window.open('https://scientia3logica.github.io/universe-sim/life/?report=1&lang='+l,'_blank','noopener');return;}
  const b=document.getElementById('hmRp');if(b)b.setAttribute('aria-busy','true');
  rpJob=rpJob||new Promise((ok,no)=>{const s=document.createElement('script');s.src='report.js?v='+VER;s.onload=ok;s.onerror=()=>{rpJob=null;s.remove();no();};document.head.appendChild(s);});
  rpJob.then(()=>EVO_REPORT.open(l),()=>{const n=home.querySelector('.hmNote');if(n)n.textContent=TX[lang].rpE;}).then(()=>{const c=document.getElementById('hmRp');if(c)c.removeAttribute('aria-busy');});}
 // 배경: 별빛 아래 자라는 세포들(장식)
 // 사이트에서는 슈퍼 홈의 자라나는 계통수(../home/art.js)를 크게 그린다. 글이 놓이는 가운데는 어둡게 눌러 준다
 let artT=0,artSize=null;function drawTree(cv){const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(artSize)window.removeEventListener('resize',artSize);
  const g=HOME_ART.tree(cv,(W,H)=>({cx:W/2,cy:H/2,R:Math.max(Math.min(W*0.47,H*0.92),H*0.47)}));
  const shade=()=>{const x=cv.getContext('2d'),W=cv.clientWidth,H=cv.clientHeight;x.globalCompositeOperation='source-over';x.globalAlpha=1;x.save();x.translate(W/2,H/2);x.scale(W>H?Math.min(W*0.62,480):W*0.8,W>H?Math.min(H*0.6,450):H*0.52);
   const s=x.createRadialGradient(0,0,0,0,0,1);s.addColorStop(0,'rgba(4,16,15,.9)');s.addColorStop(0.68,'rgba(4,16,15,.82)');s.addColorStop(1,'rgba(4,16,15,0)');x.fillStyle=s;x.fillRect(-1,-1,2,2);x.restore();};
  const draw=()=>{g.draw(still?99:artT);shade();};
  artSize=()=>{if(!cv.isConnected||home.hidden)return;g.size();draw();};window.addEventListener('resize',artSize);artSize();
  cancelAnimationFrame(raf);let last=0;
  const frame=n=>{if(window.SND)SND.tick();if(!still&&!home.dataset.cover&&n-last>=30){artT+=Math.min(0.1,(n-last)/1000);last=n;draw();}raf=requestAnimationFrame(frame);};raf=requestAnimationFrame(frame);}
 let raf=0;function drawBg(){const cv=document.getElementById('hmCv');if(!cv)return;if(window.HOME_ART){drawTree(cv);return;}const ctx=cv.getContext('2d');const d=Math.min(2,window.devicePixelRatio||1);
  const fit=()=>{cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d;};fit();window.addEventListener('resize',fit);
  let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const stars=Array.from({length:160},()=>({x:rnd(),y:rnd(),r:rnd()*1.2+0.2,a:rnd()}));const cells=Array.from({length:26},()=>({x:rnd(),y:0.55+rnd()*0.45,r:6+rnd()*22,p:rnd()*6.28,h:140+rnd()*60}));
  cancelAnimationFrame(raf);const t0=performance.now();
  const frame=now=>{const t=(now-t0)/1000,W=cv.width,H=cv.height;ctx.clearRect(0,0,W,H);
   const g=ctx.createRadialGradient(W*0.78,H*0.18,0,W*0.78,H*0.18,Math.max(W,H)*0.6);g.addColorStop(0,'rgba(255,210,122,.22)');g.addColorStop(0.25,'rgba(255,170,90,.06)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   for(const s of stars){ctx.globalAlpha=0.35+0.45*Math.abs(Math.sin(t*0.6+s.a*9));ctx.fillStyle='#dfe8ff';ctx.beginPath();ctx.arc(s.x*W,s.y*H*0.7,s.r*d,0,7);ctx.fill();}
   ctx.globalAlpha=1;for(const c of cells){const x=(c.x*W+Math.sin(t*0.15+c.p)*20*d),y=c.y*H+Math.cos(t*0.2+c.p)*10*d,r=c.r*d*(1+0.06*Math.sin(t*1.3+c.p));
    const cg=ctx.createRadialGradient(x,y,0,x,y,r);cg.addColorStop(0,`hsla(${c.h},70%,60%,.35)`);cg.addColorStop(0.7,`hsla(${c.h},70%,45%,.12)`);cg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=cg;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
    ctx.strokeStyle=`hsla(${c.h},80%,70%,.25)`;ctx.lineWidth=1*d;ctx.beginPath();ctx.arc(x,y,r*0.62,0,7);ctx.stroke();}
   if(window.SND)SND.tick();raf=requestAnimationFrame(frame);};raf=requestAnimationFrame(frame);}
 function tr(root){if(!Object.keys(SHELL_EN).length)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const ns=[];let n;while((n=w.nextNode()))ns.push(n);
  for(const t of ns){const v=t.nodeValue,k=v.trim();if(k&&SHELL_EN[k]!=null)t.nodeValue=v.replace(k,SHELL_EN[k]);}
  root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el=>{for(const a of ['title','placeholder','aria-label']){const v=el.getAttribute(a);if(v&&SHELL_EN[v.trim()]!=null)el.setAttribute(a,SHELL_EN[v.trim()]);}});}
 const VER='20261231a',FILES=en=>['phys.js','civ.js','gl.js','creature.js'].concat(['engine','draw','ui'].map(f=>f+(en?'.en':'')+'.js'),['tailor.js','favs.js','feedback.js','sea.js','creature3d.js','info.js']);
 // 미리 받기: 첫 화면을 읽는 동안 나머지 파일을 한꺼번에 받아 둔다. 시작을 누르면 받아 둔 파일을 차례로 실행만 하면 된다(데이터 절약 모드에서는 시작을 누른 뒤에 받는다)
 const got=new Set();function preload(){for(const f of FILES(lang==='en')){if(got.has(f)||document.getElementById('src-'+f))continue;got.add(f);const l=document.createElement('link');l.rel='preload';l.as='script';l.href=f+'?v='+VER;document.head.appendChild(l);}}
 let preT=0;const early=()=>{const c=navigator.connection;if(c&&c.saveData)return;clearTimeout(preT);preT=setTimeout(preload,350);};
 function load(src,cb){const emb=document.getElementById('src-'+src);const s=document.createElement('script');if(emb){s.textContent=emb.textContent;document.body.appendChild(s);cb();}else{s.src=src+'?v='+VER;s.onload=cb;s.onerror=()=>{if(src==='creature3d.js'){window.EVO_3D=null;cb();return;}home.querySelector('.hmQ').textContent='Load error: '+src;};document.body.appendChild(s);}}
 function start(tour){const en=lang==='en';clearTimeout(preT);preload();window.EVO_LANG=lang;window.EVO_TOUR=tour;const b=home.querySelector('.hmBtns');if(b)b.innerHTML=`<span class="hmLoad">${TX[lang].load}</span>`;
  if(en){tr(document.getElementById('app'));document.title='Evolution of Life Simulation';document.documentElement.lang='en';const ax=document.querySelector('.apx');if(ax){ax.textContent='Pause at ';if(ax.nextSibling)ax.nextSibling.nodeValue='key moments';}}
  // 3D 생물 그림(creature3d.js)과 정보 창(info.js)은 화면이 뜬 다음에 실행한다. 커서 기다릴 까닭이 없다
  const files=FILES(en),late=files.splice(-2);let i=0;
  const next=()=>{if(i>=files.length){cancelAnimationFrame(raf);home.classList.add('out');setTimeout(()=>{home.hidden=true;load(late[0],()=>load(late[1],()=>{}));},350);return;}load(files[i++],next);};
  const go=()=>setTimeout(next,30);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go,{once:true});else go();} // 뒤로 미룬 파일(group.js, timelapse.js)이 다 실행된 뒤에 앱을 불러온다
 render();
 {const p=new URLSearchParams(location.search);if(p.get('report')==='1')report(/^(ko|en)$/.test(p.get('lang'))?p.get('lang'):lang);} // 주소로 바로 열기: life/?report=1&lang=en
})();
