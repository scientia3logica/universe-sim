/* 사이트 전용 조정 (생명 진화 시뮬레이션)
   - 평행우주 시뮬레이션으로 돌아가는 '← 우주 시뮬' 버튼: 시작 화면(언어 선택) 왼쪽 위와 시뮬 화면 위쪽(설정으로 버튼 옆).
     항성 설계(첫 설정) 화면에는 넣지 않는다(사용자 요청).
   - 우주 시뮬에서 조건을 가져왔으면, 시작 화면이 닫힌 뒤 안내를 띄운다(site-preload.js 가 남긴 window.__UNI_IMPORT).
   아티팩트를 새 버전으로 바꿀 때마다 life/index.html 의 </body> 바로 앞에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  var en = function () { return document.documentElement.lang === 'en'; };
  var links = [];
  var mk = function () {
    var a = document.createElement('a');
    a.className = 'btn sm'; a.href = '../';
    a.style.cssText = 'flex:none;text-decoration:none;display:inline-flex;align-items:center;color:var(--star,#ffd27a);border-color:rgba(255,210,122,.45)';
    links.push(a); return a;
  };
  var sync = function () {
    links.forEach(function (a) { a.textContent = en() ? '← Universe sim' : '← 우주 시뮬'; a.title = en() ? 'Go to the parallel universe simulation' : '평행우주 시뮬레이션으로 이동'; });
  };
  // 시작 화면(언어·튜토리얼 선택)에서만 왼쪽 위에 보이는 버튼. 시작 화면이 닫히면 함께 사라진다.
  var hm = mk();
  hm.id = 'uniGoHome';
  hm.style.cssText += ';position:fixed;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));z-index:61;' +
    'background:rgba(8,14,20,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)';
  document.body.appendChild(hm);
  var hst = document.createElement('style');
  hst.textContent = '#uniGoHome{display:none!important}body:has(#home:not([hidden]):not(.out)) #uniGoHome{display:inline-flex!important}';
  document.head.appendChild(hst);
  var s = document.getElementById('bSetup');
  if (s && s.parentNode) s.parentNode.insertBefore(mk(), s);
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  var d = window.__UNI_IMPORT;
  if (!d || !d.st || !d.pl) return;
  var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f = function (v, n) { return (+v).toFixed(n); };
  function show() {
    if (!d.applied) return;
    var E = en();
    var age = E ? f(d.st.age0, d.st.age0 < 1 ? 2 : 1) + ' Gyr'
      : (d.st.age0 >= 0.1 ? f(d.st.age0 * 10, d.st.age0 < 1 ? 1 : 0) + '억 년' : f(d.st.age0 * 1e4, 0) + '만 년');
    var box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:50;' +
      'width:min(560px,calc(100vw - 24px));background:rgba(9,22,20,.97);border:1px solid #4fe3b0;border-radius:12px;padding:10px 40px 10px 14px;' +
      'font:13.5px/1.55 "IBM Plex Sans KR",system-ui,sans-serif;color:#e6eef3;box-shadow:0 8px 30px rgba(0,0,0,.55)';
    var nm = d.name ? (E ? 'Planet <b>' : '행성 <b>') + esc(d.name) + '</b>' + (d.star ? (E ? ' · host star ' : ' · 모항성 ') + esc(d.star) : '') + '<br>' : '';
    var vals = (E ? 'Star ' : '항성 ') + f(d.st.mass, 2) + ' M☉ · ' + (E ? 'age ' : '나이 ') + age + ' · [Fe/H] ' + (d.st.metal >= 0 ? '+' : '') + f(d.st.metal, 2) +
      (E ? ' / orbit ' : ' / 궤도 ') + f(d.pl.a, 3) + ' AU · ' + f(d.pl.mass, 2) + ' M⊕' +
      (d.pl.lock ? (E ? ' · tidally locked' : ' · 조석 고정') : (E ? ' · day ' + f(d.pl.rot, 1) + ' h' : ' · 하루 ' + f(d.pl.rot, 1) + '시간'));
    box.innerHTML = '<b style="color:#7ff0c4">' + (E ? 'Conditions imported from the universe sim' : '우주 시뮬에서 조건을 가져왔습니다') + '</b><br>' + nm +
      '<span style="color:#8fa2b0">' + vals + '<br>' +
      (E ? 'Atmosphere, ocean and genome keep your previous settings. Change them in each step if needed.' : '대기·바다·유전체는 이전 설정을 그대로 씁니다. 필요하면 각 단계에서 바꾸세요.') + '</span>' +
      '<button type="button" aria-label="' + (E ? 'Close' : '닫기') + '" style="position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:8px;border:1px solid rgba(150,190,210,.3);background:none;color:inherit;font-size:16px;cursor:pointer">×</button>';
    box.querySelector('button').onclick = function () { box.remove(); };
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 12000);
  }
  var home = document.getElementById('home');
  if (!home || home.hidden) { show(); return; }
  var ho = new MutationObserver(function () { if (home.hidden) { ho.disconnect(); show(); } });
  ho.observe(home, { attributes: true, attributeFilter: ['hidden'] });
})();
