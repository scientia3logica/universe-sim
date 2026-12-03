/* 사이트 전용 조정 (GitHub Pages)
   - 아티팩트의 '코멘트' 보내기와 '관리자 코드' 화면은 Claude 저장소를 쓰는 기능이라 이 사이트에서는 숨긴다.
   - 생명 진화 시뮬레이션(life/)으로 가는 버튼을 위쪽 메뉴와 시작 화면에 넣는다.
   아티팩트를 새 버전으로 바꿀 때마다 index.html의 </body> 바로 앞에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  if (window.claude) return;
  var st = document.createElement('style');
  st.textContent = '#cmtBtn,#cmtDlg,.hmAdm{display:none!important}' +
    'a.tb.lifeGo{text-decoration:none;color:#7ff0c4;border-color:rgba(79,227,176,.55)}a.tb.lifeGo:hover{border-color:#4fe3b0}' +
    '#lifeGoHome{position:fixed;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));z-index:71;display:none;' +
    'padding:8px 13px;border-radius:999px;border:1px solid rgba(79,227,176,.55);background:rgba(6,16,14,.75);color:#7ff0c4;' +
    'font:500 13px/1.2 "IBM Plex Sans KR",system-ui,sans-serif;text-decoration:none;backdrop-filter:blur(8px)}' +
    '#lifeGoHome:hover{border-color:#4fe3b0;background:rgba(10,30,24,.85)}' +
    'body:has(#home:not([hidden])) #lifeGoHome{display:inline-block}';
  document.head.appendChild(st);

  var label = function () { return document.documentElement.lang === 'en' ? 'Life evolution sim →' : '생명 진화 시뮬 →'; };
  var top = document.createElement('a');
  top.className = 'tb lifeGo'; top.href = 'life/'; top.title = '생명 진화 시뮬레이션으로 이동';
  var home = document.createElement('a');
  home.id = 'lifeGoHome'; home.href = 'life/'; home.title = top.title;
  var bar = document.getElementById('topbtns');
  if (bar) bar.insertBefore(top, bar.firstChild);
  document.body.appendChild(home);
  var sync = function () { top.textContent = label(); home.textContent = label(); };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  /* 행성 정보 창에 '이 조건으로 항성/행성 생성' 버튼:
     지금 보고 있는 행성과 그 모항성의 값을 생명 진화 시뮬 설정으로 넘기고 life/ 를 연다.
     (같은 사이트라 브라우저 저장소를 함께 쓴다. life/site-preload.js 가 받아서 적용한다) */
  var IMPORT_KEY = 'uni-life-import';
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var nowT = function (V) {
    if (V.replay && isFinite(V.replay.t)) return V.replay.t;
    try { var sn = window.__SNAP && window.__SNAP(); if (sn && sn.length) return sn[sn.length - 1].t; } catch (e) {}
    return null;
  };
  var planetSel = function () {
    var V = window.__V, o = V && V.sel;
    if (!o || o.kind !== 'planet' || !o.pl || !o.star) return null;
    var s = o.star;
    if (s.dead || s.kind !== 'star') return null; // 생명 시뮬은 살아 있는 보통 별만 다룬다
    return { V: V, o: o, s: s, p: o.pl };
  };
  var mkLabel = function () { return document.documentElement.lang === 'en' ? 'Create this star/planet in the life sim' : '이 조건으로 항성/행성 생성'; };
  var acts = document.getElementById('iActs');
  var addBtn = function () {
    if (!acts) return;
    var have = acts.querySelector('.lifeMk');
    if (!planetSel()) { if (have) have.remove(); return; }
    if (have) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'act lifeMk'; b.textContent = mkLabel();
    b.title = '이 행성과 모항성의 질량·나이·금속 함량·궤도·자전을 생명 진화 시뮬레이션에 그대로 넣고 엽니다';
    b.style.cssText = 'border-color:rgba(79,227,176,.6);color:#7ff0c4';
    acts.appendChild(b);
  };
  if (acts) {
    new MutationObserver(addBtn).observe(acts, { childList: true });
    acts.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.lifeMk')) return;
      e.stopPropagation();
      var q = planetSel(); if (!q) return;
      var s = q.s, p = q.p, t = nowT(q.V);
      var age = t != null && isFinite(s.tb) ? t - s.tb : 4.6;
      var Z = isFinite(s.Z) && s.Z > 0 ? s.Z : 0.0142;
      var per = Math.sqrt(Math.pow(p.a, 3) / Math.max(s.mq, 0.05)) * 8766; // 공전 주기(시간)
      var data = {
        at: Date.now(), name: q.o.name || p.name || '', star: s.name || '',
        st: { mass: clamp(s.mq, 0.08, 8), age0: clamp(age, 0.01, 14), metal: clamp(Math.log10(Z / 0.0142), -1, 0.5) },
        pl: { a: clamp(p.a, 0.01, 30), mass: clamp(p.m, 0.05, 15), lock: p.tidal ? 1 : 0,
              rot: clamp(p.tidal ? per : Math.abs(p.rot || 24), 2, 5000) }
      };
      try { localStorage.setItem(IMPORT_KEY, JSON.stringify(data)); } catch (err) { alert('브라우저 저장소를 쓸 수 없어 조건을 넘기지 못했습니다.'); return; }
      location.href = 'life/';
    }, true);
  }
})();
