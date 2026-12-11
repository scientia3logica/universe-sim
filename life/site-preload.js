/* 사이트 전용: 평행우주 시뮬에서 '생명 시뮬로 가져가기'(또는 '이 조건으로 항성/행성 생성')를 누르면 넘어온 값을 적용한다.
   생명 시뮬은 시작 화면(boot.js)에서 언어를 고른 뒤 engine → draw → ui 순서로 스크립트를 불러온다.
   ui(.en).js 가 저장된 설정(evo-life-sim-v2)을 읽기 직전에 값을 써 넣어야 하므로,
   ui 스크립트 태그가 문서에 붙는 순간(아직 실행 전, engine 은 이미 실행됨)을 지켜보다가 적용한다.
   life/index.html 의 boot.js 바로 앞에 연결한다.

   바꾸는 값
     항성: 질량·금속 함량·나이(플레어는 질량에 맞춰 자동). 수명은 우주 시뮬의 값을 그대로 쓴다(아래 '수명 덮어쓰기').
     행성: 궤도 반지름·질량·자전·조석 고정, 바다 비율, 위성 조석 세기, 그리고 표면 온도가 우주 시뮬과 같아지도록 CO₂(필요하면 메테인) 비율.
     기압·다른 기체·유전체·시뮬 설정은 이전에 쓰던 값(없으면 기본값)을 그대로 둔다.

   수명 덮어쓰기: 생명 시뮬은 별의 수명을 질량으로 계산(E.starBase)하는데, 우주 시뮬은 물리 법칙에 따라 수명이 달라진다.
   가져온 별의 질량과 정확히 같은 질량일 때만 E.starBase 의 수명(tau)을 우주 시뮬의 주계열 수명으로 바꾼다.
   (uni-life-star 에 남겨 다시 열어도 유지되고, 사용자가 질량을 바꾸면 저절로 원래 계산으로 돌아간다) */
(function () {
  'use strict';
  var IMPORT_KEY = 'uni-life-import', STAR_KEY = 'uni-life-star', LSK = 'evo-life-sim-v2';
  var d = null, ov = null;
  try {
    var raw = localStorage.getItem(IMPORT_KEY); localStorage.removeItem(IMPORT_KEY);
    if (raw) d = JSON.parse(raw);
  } catch (e) { d = null; }
  if (d && (!d.st || !d.pl || Date.now() - (d.at || 0) > 10 * 60 * 1000)) d = null; // 10분 지난 요청은 무시
  if (d) {
    window.__UNI_IMPORT = d; // 안내 표시용 (life/site-overrides.js)
    ov = isFinite(d.st.tau) && d.st.tau > 0 ? { mass: d.st.mass, tau: d.st.tau, name: d.star || '' } : null;
    try { if (ov) localStorage.setItem(STAR_KEY, JSON.stringify(ov)); else localStorage.removeItem(STAR_KEY); } catch (e) {}
  } else {
    try { ov = JSON.parse(localStorage.getItem(STAR_KEY) || 'null'); } catch (e) { ov = null; }
  }
  if (!d && !ov) return;

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  function hookStar(E) {
    if (!ov || !E.starBase || E.starBase.__uni) return;
    var orig = E.starBase;
    var f = function (M) {
      var b = orig.apply(this, arguments);
      if (b && Math.abs(M - ov.mass) < 1e-9) b.tau = ov.tau;
      return b;
    };
    f.__uni = true;
    E.starBase = f;
  }

  // 표면 온도를 우주 시뮬의 값에 맞추는 CO₂ 비율(%)을 찾는다. 생명 시뮬의 전 지구 기후 식(E.globalClimate)을 그대로 쓴다.
  // CO₂는 광합성 재료이기도 해서 0.03%(산업화 이전 지구 수준) 밑으로는 내리지 않고, 그래도 더우면 메테인을 줄인다.
  var CO2_MIN = 0.03;
  function fitCO2(E, cfg, Tgoal) {
    if (!E.globalClimate || !E.starAt || !isFinite(Tgoal)) return null;
    var pl = cfg.planet, P = +pl.pres || 1, ch4 = +pl.ch4 || 0, o2 = +pl.o2 || 0;
    var L = E.starAt(E.starBase(cfg.star.mass), cfg.star.age0).L, S = L / (pl.a * pl.a);
    var Ts = function (co2, m) {
      return E.globalClimate({ S: S, P: P, pCO2: P * co2 / 100, pCH4: P * m / 100, pH2O: 0, cloud: pl.cloud == null ? 0.6 : +pl.cloud,
        ocean: clamp((pl.ocean == null ? 71 : +pl.ocean) / 100, 0, 1), ecc: +pl.ecc || 0, dust: 1 }).Ts;
    };
    var bis = function (lo, hi, fn) { for (var i = 0; i < 40; i++) { var m = (lo + hi) / 2; if (fn(m) < Tgoal) lo = m; else hi = m; } return (lo + hi) / 2; };
    var cMin = Math.log(CO2_MIN), cMax = Math.log(Math.max(CO2_MIN, Math.min(100, 100 - ch4 - o2)));
    var tLo = Ts(CO2_MIN, ch4), tHi = Ts(Math.exp(cMax), ch4), res;
    if (Tgoal >= tHi) res = { co2: Math.exp(cMax), ch4: ch4, T: tHi, miss: 'cold' };
    else if (Tgoal > tLo) { var c = Math.exp(bis(cMin, cMax, function (x) { return Ts(Math.exp(x), ch4); })); res = { co2: c, ch4: ch4, T: Ts(c, ch4), miss: '' }; }
    else { // CO₂를 최소로 해도 더움 → 메테인을 줄인다
      var t0 = Ts(CO2_MIN, 0);
      if (Tgoal <= t0) res = { co2: CO2_MIN, ch4: 0, T: t0, miss: 'hot' };
      else { var mm = bis(0, ch4, function (x) { return Ts(CO2_MIN, x); }); res = { co2: CO2_MIN, ch4: mm, T: Ts(CO2_MIN, mm), miss: '' }; }
    }
    res.co2 = +res.co2.toPrecision(3); res.ch4 = +res.ch4.toPrecision(3);
    return res;
  }

  function apply() {
    var E = window.EVO; if (!E) return false;
    hookStar(E);
    if (!d) return true;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LSK) || 'null'); } catch (e) {}
    var ok = false;
    try { ok = !!(saved && saved.star && saved.planet && saved.sim && E.fromDNA(saved.dna)); } catch (e) {}
    if (!ok) {
      var base = {}; (E.GENES || []).forEach(function (g) { base[g.k] = g.def; });
      var dna; try { dna = E.toDNA(E.genomeFromReal(base)); } catch (e) { return false; }
      saved = { star: {}, planet: {}, sim: {}, dna: dna };
    }
    // 처음 쓰는 사람: 기압·기체 등은 생명 시뮬의 기본값('원시 지구형', 산소 없는 초기 대기)에서 시작한다
    var P0 = { ecc: 0.017, tilt: 23.4, ocean: 85, salinity: 35, ph: 7, pres: 1.2, co2: 0.4, ch4: 0.05, o2: 0, mag: 1, volc: 1.5, cloud: 0.55, moon: 2, iron: 50, phos: 2 };
    for (var k in P0) if (saved.planet[k] == null) saved.planet[k] = P0[k];
    saved.star.mass = d.st.mass; saved.star.age0 = d.st.age0; saved.star.metal = d.st.metal;
    try { saved.star.flare = E.flareAuto(d.st.mass); } catch (e) {}
    var pl = saved.planet;
    pl.a = d.pl.a; pl.mass = d.pl.mass; pl.rot = d.pl.rot; pl.lock = d.pl.lock;
    if (d.pl.ocean != null) pl.ocean = clamp(d.pl.ocean, 0, 100);
    if (d.pl.moon != null) pl.moon = d.pl.moon;
    if (d.pl.lock) pl.tilt = Math.min(+pl.tilt || 0, 5); // 조석 고정 행성은 자전축이 거의 서 있다
    if (d.pl.T != null) {
      var fit = null; try { fit = fitCO2(E, saved, d.pl.T); } catch (e) {}
      if (fit) { pl.co2 = fit.co2; pl.ch4 = fit.ch4; d.fit = fit; }
    }
    saved.sim.ch = ''; // 도전 과제는 항성·행성을 고정하므로 자유 실험 모드로
    try { localStorage.setItem(LSK, JSON.stringify(saved)); } catch (e) { return false; }
    d.applied = true;
    return true;
  }

  var done = false;
  window.__uniApply = function () { if (done) return; done = true; apply(); };
  var isUi = function (n) { return n && n.tagName === 'SCRIPT' && /(^|\/)ui(\.en)?\.js(\?|$)/.test(n.getAttribute('src') || ''); };
  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var add = list[i].addedNodes;
      for (var j = 0; j < add.length; j++) if (isUi(add[j])) { mo.disconnect(); window.__uniApply(); return; }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  // 한 파일 오프라인판: ui 코드가 <script type="text/plain" id="src-ui.js"> 에 들어 있고 붙이는 즉시 실행되므로,
  // 그 코드 맨 앞에 적용 호출을 붙여 둔다.
  var prefix = function () {
    ['src-ui.js', 'src-ui.en.js'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.textContent.indexOf('__uniApply') >= 0) return;
      var t = el.textContent, k = t.indexOf("'use strict';"), at = k >= 0 && k < 400 ? k + 13 : 0; // 'use strict' 지시문은 맨 앞에 남긴다
      el.textContent = t.slice(0, at) + 'window.__uniApply&&window.__uniApply();' + t.slice(at);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prefix); else prefix();
})();
