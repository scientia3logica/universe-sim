/* 사이트 전용 조정 (GitHub Pages)
   - 아티팩트의 '코멘트' 보내기와 '관리자 코드' 화면은 Claude 저장소를 쓰는 기능이라 이 사이트에서는 숨긴다.
   - 생명 진화 시뮬레이션(../life/)으로 가는 버튼을 위쪽 메뉴와 시작 화면에 넣는다.
   아티팩트를 새 버전으로 바꿀 때마다 index.html의 </body> 바로 앞에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  if (window.claude) return;
  var st = document.createElement('style');
  st.textContent = '#cmtBtn,#cmtDlg,.hmAdm{display:none!important}' +
    'a.tb.lifeGo{text-decoration:none;color:#7ff0c4;border-color:rgba(79,227,176,.55)}a.tb.lifeGo:hover{border-color:#4fe3b0}' +
    '#lifeGoHome{position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 42px);z-index:71;display:none;' +
    'padding:8px 13px;border-radius:999px;border:1px solid rgba(79,227,176,.55);background:rgba(6,16,14,.75);color:#7ff0c4;' +
    'font:500 13px/1.2 "IBM Plex Sans KR",system-ui,sans-serif;text-decoration:none;backdrop-filter:blur(8px)}' +
    '#lifeGoHome:hover{border-color:#4fe3b0;background:rgba(10,30,24,.85)}' +
    'body:has(#home:not([hidden])) #lifeGoHome{display:inline-block}';
  document.head.appendChild(st);

  var label = function () { return document.documentElement.lang === 'en' ? 'Life evolution sim →' : '생명 진화 시뮬 →'; };
  var top = document.createElement('a');
  top.className = 'tb lifeGo'; top.href = '../life/'; top.title = '생명 진화 시뮬레이션으로 이동';
  var home = document.createElement('a');
  home.id = 'lifeGoHome'; home.href = '../life/'; home.title = top.title;
  var bar = document.getElementById('topbtns');
  if (bar) bar.insertBefore(top, bar.firstChild);
  document.body.appendChild(home);
  var sync = function () { top.textContent = label(); home.textContent = label(); };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  /* 행성 정보 창에 '생명 시뮬로 가져가기' 버튼 (살아 있는 보통 별의 행성):
     지금 보고 있는 행성과 그 모항성의 값을 생명 진화 시뮬 설정으로 넘기고 life/ 를 연다.
     행성 정보에 생명이 살고 있다고 표시된 행성은 '생명 거주 행성'으로 강조하고 생명 단계·문명도 함께 넘긴다.
     넘기는 값
       항성: 질량, 금속 함량, 이 우주에서의 주계열 수명, 지금까지 지난 나이(→ 수명 중 몇 % 지났는지), 진화 단계, 광도·온도·반지름
       행성: 지금 궤도 반지름(별이 질량을 잃으면 벌어진 값), 질량·반지름, 자전(조석 고정이면 공전 주기), 바다 비율, 위성, 표면 온도
     (같은 사이트라 브라우저 저장소를 함께 쓴다. life/site-preload.js 가 받아서 적용한다) */
  var IMPORT_KEY = 'uni-life-import';
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var EN = function () { return document.documentElement.lang === 'en'; };
  var planetSel = function () {
    var V = window.__V, U = window.__UNI, o = V && V.sel;
    if (!U || !o || o.kind !== 'planet' || !o.pl || !o.star) return null;
    var s = o.star;
    if (s.dead || s.kind !== 'star' || !s.st || !s.st[0] || !isFinite(s.st[0].b) || s.st[0].k === 'bd') return null; // 생명 시뮬은 살아 있는 보통 별만 다룬다
    var t; try { t = U.VT(); } catch (e) { return null; }
    var life = 0; try { life = U.lifeNow(s, o.pl, t); } catch (e) {}
    return { V: V, U: U, o: o, s: s, p: o.pl, t: t, life: life };
  };
  var mkLabel = function (life) {
    return life ? (EN() ? '🧬 Bring this inhabited planet to the life sim' : '🧬 생명 거주 행성을 생명 시뮬로 가져가기')
      : (EN() ? 'Create this star/planet in the life sim' : '이 조건으로 항성/행성 생성');
  };
  var acts = document.getElementById('iActs');
  var addBtn = function () {
    if (!acts) return;
    var have = acts.querySelector('.lifeMk'), q = planetSel();
    if (!q) { if (have) have.remove(); return; }
    var lab = mkLabel(q.life);
    if (have) { if (have.textContent !== lab) have.textContent = lab; return; }
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'act lifeMk'; b.textContent = lab;
    b.title = EN() ? 'Opens the life evolution sim with this planet and its host star: mass, metallicity, lifetime and how much of it has passed, orbit, rotation, ocean, moons and surface temperature'
      : '이 행성과 모항성의 질량·금속 함량·수명과 지금까지 지난 나이·궤도·자전·바다·위성·표면 온도를 생명 진화 시뮬레이션에 넣고 엽니다';
    b.style.cssText = q.life ? 'border-color:#4fe3b0;color:#062018;background:#4fe3b0;font-weight:600' : 'border-color:rgba(79,227,176,.6);color:#7ff0c4';
    acts.appendChild(b);
  };

  // 이 우주에서의 별 수명·나이를 생명 시뮬의 별로 옮긴다.
  // 생명 시뮬은 질량으로 수명을 정하므로, 수명을 이 우주의 값으로 바꿔 쓰게 하고(tau), 수명 중 지난 비율이 같도록 나이를 맞춘다.
  // 주계열이 끝난 별은 생명 시뮬의 거성 단계(수명의 100~112%)에, 이 우주에서 거성 단계가 지난 비율만큼 대응시킨다.
  function starData(s, t, U) {
    var st = s.st, ms = st[0].b, ageU = Math.max(0, t - s.tb), frac, k = st[s.si] ? st[s.si].k : 'ms';
    if (ageU <= ms) frac = ageU / ms;
    else {
      var end = ms;
      for (var i = 1; i < st.length; i++) { if (st[i].k === 'pn' || st[i].k === 'wd' || !isFinite(st[i].b)) { end = st[i].a; break; } end = st[i].b; }
      frac = 1 + 0.12 * clamp(end > ms ? (ageU - ms) / (end - ms) : 1, 0, 1);
    }
    var tau = ms, age0 = frac * tau;
    if (age0 > 14) { tau *= 14 / age0; age0 = 14; }          // 생명 시뮬의 나이 상한(140억 년): 지난 비율을 지키며 줄인다
    if (age0 < 0.01) age0 = 0.01;
    var total = 0; for (var j = 0; j < st.length; j++) if (isFinite(st[j].b)) total = st[j].b;
    var P = {}; try { P = U.starProps(s, t) || {}; } catch (e) {}
    var type = ''; try { type = U.starTypeStr(s, t); } catch (e) {}
    var Z = isFinite(s.Z) && s.Z > 0 ? s.Z : 0.0142;
    return { mass: clamp(s.mq, 0.08, 8), metal: clamp(Math.log10(Z / 0.0142), -1, 0.5), age0: age0, tau: tau,
             msU: ms, ageU: ageU, totU: total, frac: frac, stage: k, type: type, L: P.L, T: P.T, R: P.R, mU: s.mq };
  }

  if (acts) {
    new MutationObserver(addBtn).observe(acts, { childList: true });
    acts.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.lifeMk')) return;
      e.stopPropagation();
      var q = planetSel(); if (!q) return;
      var s = q.s, p = q.p, t = q.t, U = q.U;
      var pi = {}; try { pi = U.planetInfo(s, p, t) || {}; } catch (err) {}
      var a = isFinite(pi.a) ? pi.a : p.a;
      var perH = isFinite(pi.per) ? pi.per * 8766 : Math.sqrt(Math.pow(a, 3) / Math.max(s.mq, 0.05)) * 8766; // 공전 주기(시간)
      var civs = []; try { civs = U.civs().filter(function (c) { return c.planet === p && c.t0 <= t; }).map(function (c) { return c.name; }); } catch (err) {}
      var pl = { a: clamp(a, 0.01, 30), mass: clamp(p.m, 0.05, 15), r: p.r, lock: p.tidal ? 1 : 0,
                 rot: clamp(p.tidal ? perH : Math.abs(p.rot || 24), 2, 5000), type: p.type || '',
                 moon: p.moons > 0 ? 1 : 0, T: isFinite(pi.T) ? pi.T : null, hab: pi.hab || '' };
      if (p.water != null && isFinite(p.water)) pl.ocean = Math.round(clamp(p.water, 0.02, 1) * 100);
      else if (p.real) pl.ocean = 71;
      var data = { v: 2, at: Date.now(), name: q.o.name || p.name || '', star: s.name || '',
                   st: starData(s, t, U), pl: pl, life: { level: q.life, civs: civs } };
      try { if (U.species) data.sp = U.species(s, p, t); } catch (err) {} // 종족 특징(생명 시뮬에서 형질로 옮김)
      try { localStorage.setItem(IMPORT_KEY, JSON.stringify(data)); } catch (err) { alert(EN() ? 'Browser storage is unavailable, so the conditions could not be passed.' : '브라우저 저장소를 쓸 수 없어 조건을 넘기지 못했습니다.'); return; }
      location.href = '../life/';
    }, true);
  }
})();

/* 카드 대전 게임(../duel/)으로 가는 버튼: 위쪽 메뉴(생명 시뮬 버튼 옆)와 시작 화면 왼쪽 위(생명 시뮬 버튼 아래). 언어를 ?lang= 으로 넘긴다. */
(function () {
  'use strict';
  if (window.claude) return;
  var EN = function () { return document.documentElement.lang === 'en'; };
  var st = document.createElement('style');
  st.textContent = 'a.tb.duelGo{text-decoration:none;color:#ffd08a;border-color:rgba(255,191,94,.55)}a.tb.duelGo:hover{border-color:#ffbf5e}' +
    '#duelGoHome{position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 84px);z-index:71;display:none;' +
    'padding:8px 13px;border-radius:999px;border:1px solid rgba(255,191,94,.55);background:rgba(20,14,6,.75);color:#ffd08a;' +
    'font:500 13px/1.2 "IBM Plex Sans KR",system-ui,sans-serif;text-decoration:none;backdrop-filter:blur(8px)}' +
    '#duelGoHome:hover{border-color:#ffbf5e;background:rgba(36,24,8,.85)}' +
    'body:has(#home:not([hidden])) #duelGoHome{display:inline-block}';
  document.head.appendChild(st);
  var top = document.createElement('a'); top.className = 'tb duelGo';
  var home = document.createElement('a'); home.id = 'duelGoHome';
  var bar = document.getElementById('topbtns');
  if (bar) { var life = bar.querySelector('.lifeGo'); bar.insertBefore(top, life ? life.nextSibling : bar.firstChild); }
  document.body.appendChild(home);
  var sync = function () {
    var en = EN(), href = '../duel/?lang=' + (en ? 'en' : 'ko');
    top.href = home.href = href;
    top.textContent = home.textContent = en ? 'Card duel →' : '카드 대전 →';
    top.title = home.title = en ? 'Cosmic Duel: a card battle game made from this simulation' : '코스믹 듀얼: 이 시뮬을 바탕으로 만든 카드 대전 게임';
  };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();

/* 슈퍼 홈(../, 세 가지 중 하나를 고르는 첫 화면)으로 가는 버튼: 위쪽 메뉴 맨 앞과 시작 화면 왼쪽 위.
   슈퍼 홈에서 ?lang=en 으로 들어오면 시작 화면의 언어도 영어로 맞춘다. */
(function () {
  'use strict';
  if (window.claude) return;
  var st = document.createElement('style');
  st.textContent = 'a.tb.superGo{text-decoration:none;color:inherit}' +
    '#superGoHome{position:fixed;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));z-index:71;display:none;' +
    'padding:8px 13px;border-radius:999px;border:1px solid rgba(160,180,220,.4);background:rgba(8,12,22,.75);color:#e8ecf5;' +
    'font:500 13px/1.2 "IBM Plex Sans KR",system-ui,sans-serif;text-decoration:none;backdrop-filter:blur(8px)}' +
    '#superGoHome:hover{border-color:#e8ecf5;background:rgba(22,30,50,.85)}' +
    'body:has(#home:not([hidden])) #superGoHome{display:inline-block}';
  document.head.appendChild(st);
  var top = document.createElement('a'); top.className = 'tb superGo';
  var home = document.createElement('a'); home.id = 'superGoHome';
  var bar = document.getElementById('topbtns');
  if (bar) bar.insertBefore(top, bar.firstChild);
  document.body.appendChild(home);
  // 시작 화면에서는 아직 문서 언어가 바뀌기 전이라, 거기서 고른 언어를 본다
  var picked = function () { var b = document.querySelector('#home:not([hidden]) #homeBody [data-lang].on'); return b ? b.getAttribute('data-lang') === 'en' : document.documentElement.lang === 'en'; };
  var sync = function () {
    var en = picked();
    top.href = home.href = '../?lang=' + (en ? 'en' : 'ko');
    top.textContent = home.textContent = en ? '⌂ Home' : '⌂ 홈';
    top.title = home.title = en ? 'Choose between the universe sim, the life sim and the card duel' : '우주 시뮬·생명 진화 시뮬·카드 대전을 고르는 첫 화면으로 이동';
    var l = document.getElementById('lifeGoHome'), d = document.getElementById('duelGoHome');
    if (l) l.textContent = en ? 'Life evolution sim →' : '생명 진화 시뮬 →';
    if (d) { d.textContent = en ? 'Card duel →' : '카드 대전 →'; d.href = '../duel/?lang=' + (en ? 'en' : 'ko'); }
  };
  var body = document.getElementById('homeBody');
  if (body) new MutationObserver(sync).observe(body, { childList: true });
  if (new URLSearchParams(location.search).get('lang') === 'en') { var b = body && body.querySelector('[data-lang="en"]'); if (b) b.click(); }
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
