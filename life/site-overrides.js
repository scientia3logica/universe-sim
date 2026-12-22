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
    a.className = 'btn sm'; a.href = '../universe/';
    a.style.cssText = 'flex:none;text-decoration:none;display:inline-flex;align-items:center;color:var(--star,#ffd27a);border-color:rgba(255,210,122,.45)';
    links.push(a); return a;
  };
  // 슈퍼 홈(../, 세 가지 중 하나를 고르는 첫 화면)으로 가는 '⌂ 홈' 버튼: 시작 화면 왼쪽 위 맨 위와 시뮬 화면 위쪽 맨 앞
  var supers = [];
  var mkSuper = function () {
    var a = document.createElement('a');
    a.className = 'btn sm';
    a.style.cssText = 'flex:none;text-decoration:none;display:inline-flex;align-items:center;color:inherit';
    supers.push(a); return a;
  };
  var sync = function () {
    supers.forEach(function (a) { a.href = '../?lang=' + (en() ? 'en' : 'ko'); a.textContent = en() ? '⌂ Home' : '⌂ 홈'; a.title = en() ? 'Choose between the universe sim, the life sim and the card duel' : '우주 시뮬·생명 진화 시뮬·카드 대전을 고르는 첫 화면으로 이동'; });
    links.forEach(function (a) { a.href = '../universe/?lang=' + (en() ? 'en' : 'ko'); a.textContent = en() ? '← Universe sim' : '← 우주 시뮬'; a.title = en() ? 'Go to the parallel universe simulation' : '평행우주 시뮬레이션으로 이동'; });
  };
  // 시작 화면(언어·튜토리얼 선택)에서만 왼쪽 위에 보이는 버튼. 시작 화면이 닫히면 함께 사라진다.
  var hm = mk();
  hm.id = 'uniGoHome';
  hm.style.cssText += ';position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 44px);z-index:61;' +
    'background:rgba(8,14,20,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)';
  document.body.appendChild(hm);
  var hst = document.createElement('style');
  hst.textContent = '#uniGoHome{display:none!important}body:has(#home:not([hidden]):not(.out)) #uniGoHome{display:inline-flex!important}';
  document.head.appendChild(hst);
  var s = document.getElementById('bSetup');
  var sh = mkSuper();
  sh.id = 'superGoHome';
  sh.style.cssText += ';position:fixed;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));z-index:61;' +
    'background:rgba(8,14,20,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)';
  document.body.appendChild(sh);
  hst.textContent += '#superGoHome{display:none!important}body:has(#home:not([hidden]):not(.out)) #superGoHome{display:inline-flex!important}';
  if (s && s.parentNode) { s.parentNode.insertBefore(mkSuper(), s); s.parentNode.insertBefore(mk(), s); }
  // 카드 대전 게임(../duel/)으로 가는 버튼: 시작 화면 왼쪽 위('← 우주 시뮬' 아래)와 시뮬 화면 위쪽('← 우주 시뮬' 옆). 언어를 ?lang= 으로 넘긴다.
  var duels = [];
  var mkDuel = function () {
    var a = document.createElement('a');
    a.className = 'btn sm';
    a.style.cssText = 'flex:none;text-decoration:none;display:inline-flex;align-items:center;color:#ffd08a;border-color:rgba(255,191,94,.5)';
    duels.push(a); return a;
  };
  var dh = mkDuel();
  dh.id = 'duelGoHome';
  dh.style.cssText += ';position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 88px);z-index:61;' +
    'background:rgba(8,14,20,.7);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)';
  document.body.appendChild(dh);
  hst.textContent += '#duelGoHome{display:none!important}body:has(#home:not([hidden]):not(.out)) #duelGoHome{display:inline-flex!important}';
  if (s && s.parentNode) s.parentNode.insertBefore(mkDuel(), s);
  var sync0 = sync;
  sync = function () {
    sync0();
    duels.forEach(function (a) { var e = en(); a.href = '../duel/?lang=' + (e ? 'en' : 'ko'); a.textContent = e ? 'Card duel →' : '카드 대전 →'; a.title = e ? 'Cosmic Duel: a card battle game made from these simulations' : '코스믹 듀얼: 우주·생명 시뮬을 바탕으로 만든 카드 대전 게임'; });
  };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // 슈퍼 홈·우주 시뮬에서 ?lang= 으로 넘어온 언어를 시작 화면에 적용한다. 새로고침 때 여기서 다시 고른 언어를 덮지 않도록 주소에서는 지운다
  var qs = new URLSearchParams(location.search), ql = qs.get('lang');
  if ((ql === 'en' || ql === 'ko') && qs.get('grpView') !== '1') {
    var lb = document.querySelector('#home:not([hidden]) [data-lang="' + ql + '"]');
    if (lb && !lb.classList.contains('on')) lb.click();
    qs.delete('lang');
    try { history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : '') + location.hash); } catch (e) {}
  }

  var d = window.__UNI_IMPORT;
  if (!d || !d.st || !d.pl) return;
  var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f = function (v, n) { return (+v).toFixed(n); };
  var gyr = function (v, E) {
    if (!isFinite(v)) return '—';
    if (E) return v >= 1000 ? Math.round(v).toLocaleString('en-US') + ' Gyr' : v >= 0.1 ? f(v, v < 1 ? 2 : 1) + ' Gyr' : f(v * 1000, 0) + ' Myr';
    if (v >= 1000) return f(v / 1000, v < 1e4 ? 1 : 0) + '조 년';
    if (v >= 0.1) return f(v * 10, v < 1 ? 1 : 0) + '억 년';
    return f(v * 1e4, 0) + '만 년';
  };
  function show() {
    if (!d.applied) return;
    var E = en(), st = d.st, pl = d.pl, lf = d.life || {};
    var pct = isFinite(st.frac) ? st.frac * 100 : null, pf = function (v) { return f(v, v < 1 ? 2 : v < 10 ? 1 : 0); };
    var rows = [];
    rows.push((E ? 'Star ' : '항성 ') + f(st.mass, 2) + ' M☉' + (isFinite(st.mU) && Math.abs(st.mU - st.mass) > 1e-6 ? (E ? ' (actual ' : ' (실제 ') + f(st.mU, 2) + ' M☉)' : '') +
      ' · [Fe/H] ' + (st.metal >= 0 ? '+' : '') + f(st.metal, 2) + (st.type ? ' · ' + esc(String(st.type).replace(/^(항성|Star) – /, '')) : ''));
    if (isFinite(st.msU)) {
      rows.push((E ? 'Main-sequence lifetime ' : '주계열 수명 ') + gyr(st.msU, E) + (E ? ' · age ' : ' · 지금까지 ') + gyr(st.ageU, E) +
        (pct != null ? (pct <= 100 ? (E ? ' (' + pf(pct) + '% passed, ' + gyr(st.msU - st.ageU, E) + ' left)' : ' (' + pf(pct) + '% 지남 · 남은 수명 ' + gyr(st.msU - st.ageU, E) + ')')
          : (E ? ' (main sequence over)' : ' (주계열 끝남)')) : ''));
      if (Math.abs(st.age0 - st.ageU) > 1e-3 || Math.abs(st.tau - st.msU) > 1e-3)
        rows.push(E ? 'Scaled to fit the life sim (max age 14 Gyr): lifetime ' + gyr(st.tau, E) + ', age ' + gyr(st.age0, E)
          : '생명 시뮬 범위(최대 140억 년)에 맞춰 비율 유지: 수명 ' + gyr(st.tau, E) + ' · 나이 ' + gyr(st.age0, E));
    } else rows.push((E ? 'Age ' : '나이 ') + gyr(st.age0, E));
    var pv = (E ? 'Orbit ' : '궤도 ') + f(pl.a, 3) + ' AU · ' + f(pl.mass, 2) + ' M⊕' +
      (pl.lock ? (E ? ' · tidally locked' : ' · 조석 고정') : (E ? ' · day ' + f(pl.rot, 1) + ' h' : ' · 하루 ' + f(pl.rot, 1) + '시간')) +
      (pl.ocean != null ? (E ? ' · ocean ' : ' · 바다 ') + Math.round(pl.ocean) + '%' : '') +
      (pl.moon != null ? (pl.moon ? (E ? ' · has a moon' : ' · 위성 있음') : (E ? ' · no moon' : ' · 위성 없음')) : '');
    rows.push(pv);
    if (pl.T != null) {
      var fit = d.fit;
      rows.push((E ? 'Surface temperature ' : '표면 온도 ') + Math.round(pl.T) + ' K (' + Math.round(pl.T - 273.15) + ' °C)' +
        (fit ? (E ? ' → CO₂ set to ' : ' → CO₂ ') + (+fit.co2.toPrecision(3)) + '%' + (fit.ch4 != null && fit.co2 <= 0.0301 ? ', CH₄ ' + (fit.ch4 < 0.001 ? fit.ch4.toExponential(1) : +fit.ch4.toPrecision(2)) + '%' : '') + (E ? '' : '로 맞춤') +
          (fit.miss ? (E ? ' (closest possible: ' : ' (가능한 가장 가까운 값 ') + Math.round(fit.T) + ' K)' : '') : ''));
    }
    if (lf.level) {
      var lv = lf.level >= 2 ? (E ? 'intelligent life' : '지적 생명') : (E ? 'life (microbes · simple organisms)' : '생명(미생물·단순 생물)');
      rows.push('<span style="color:#7ff0c4">' + (E ? 'Inhabited in the universe sim: ' : '우주 시뮬에서 거주 중: ') + lv +
        (lf.civs && lf.civs.length ? ' · ' + esc(lf.civs.slice(0, 3).join(', ')) : '') + '</span>' +
        (d.spInfo ? '' : (E ? ' — evolution here starts again from the first cells.' : ' — 여기서는 첫 세포부터 다시 진화합니다.')));
    }
    if (d.spInfo) {
      var si = d.spInfo;
      rows.push('<b style="color:#e6eef3">' + (E ? 'Species ' : '종족 ') + esc(si.name || '') + '</b>' + (si.desc ? ' · ' + esc(si.desc) : ''));
      if (si.lines && si.lines.length) rows.push('<span style="color:#8fa2b0;font-size:12.5px">' + si.lines.slice(0, 7).map(esc).join(' · ') + '</span>');
      rows.push(E ? 'These traits are set as the first genome. Primordial producers are planted first, and the species arrives once they have spread (if you change the genome, it starts as usual).'
        : '이 특징을 형질로 옮겨 첫 유전체로 넣었습니다. 먹이가 될 원시 생산자를 먼저 심고, 생산자가 퍼지면 이 종이 도착합니다(유전체를 바꾸면 평소처럼 시작).');
    }
    var box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:50;' +
      'width:min(600px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:rgba(9,22,20,.97);border:1px solid #4fe3b0;border-radius:12px;padding:10px 40px 10px 14px;' +
      'font:13.5px/1.55 "IBM Plex Sans KR",system-ui,sans-serif;color:#e6eef3;box-shadow:0 8px 30px rgba(0,0,0,.55)';
    var nm = d.name ? (E ? 'Planet <b>' : '행성 <b>') + esc(d.name) + '</b>' + (d.star ? (E ? ' · host star ' : ' · 모항성 ') + esc(d.star) : '') + '<br>' : '';
    box.innerHTML = '<b style="color:#7ff0c4">' + (lf.level ? (E ? 'Inhabited planet imported from the universe sim' : '우주 시뮬의 생명 거주 행성을 가져왔습니다')
        : (E ? 'Conditions imported from the universe sim' : '우주 시뮬에서 조건을 가져왔습니다')) + '</b><br>' + nm +
      '<span style="color:#b8c7d1">' + rows.join('<br>') + '</span><br>' +
      '<span style="color:#8fa2b0">' + (d.spInfo ? (E ? 'Oxygen set to 21% for complex life. Pressure and other settings keep your previous values.' : '복잡한 생명을 위해 산소를 21%로 맞췄습니다. 기압 등 나머지는 이전 설정을 씁니다.')
        : (E ? 'Pressure, other gases and the genome keep your previous settings. Change them in each step if needed.' : '기압·다른 기체·유전체는 이전 설정을 그대로 씁니다. 필요하면 각 단계에서 바꾸세요.')) + '</span>' +
      '<button type="button" aria-label="' + (E ? 'Close' : '닫기') + '" style="position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:8px;border:1px solid rgba(150,190,210,.3);background:none;color:inherit;font-size:16px;cursor:pointer">×</button>';
    box.querySelector('button').onclick = function () { box.remove(); };
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, d.spInfo ? 40000 : 20000);
  }
  var home = document.getElementById('home');
  if (!home || home.hidden) { show(); return; }
  var ho = new MutationObserver(function () { if (home.hidden) { ho.disconnect(); show(); } });
  ho.observe(home, { attributes: true, attributeFilter: ['hidden'] });
})();
