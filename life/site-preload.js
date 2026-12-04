/* 사이트 전용: 평행우주 시뮬에서 '이 조건으로 항성/행성 생성'을 누르면 넘어온 값을 적용한다.
   생명 시뮬은 시작 화면(boot.js)에서 언어를 고른 뒤 engine → draw → ui 순서로 스크립트를 불러온다.
   ui(.en).js 가 저장된 설정(evo-life-sim-v2)을 읽기 직전에 값을 써 넣어야 하므로,
   ui 스크립트 태그가 문서에 붙는 순간(아직 실행 전, engine 은 이미 실행됨)을 지켜보다가 적용한다.
   life/index.html 의 boot.js 바로 앞에 연결한다.
   항성(질량·나이·금속 함량, 플레어는 질량에 맞춰 자동)과 행성(궤도 반지름·질량·자전·조석 고정)만 바꾸고,
   대기·바다·유전체·시뮬 설정은 이전에 쓰던 값(없으면 기본값)을 그대로 둔다. */
(function () {
  'use strict';
  var IMPORT_KEY = 'uni-life-import', LSK = 'evo-life-sim-v2';
  var raw = null;
  try { raw = localStorage.getItem(IMPORT_KEY); localStorage.removeItem(IMPORT_KEY); } catch (e) { return; }
  if (!raw) return;
  var d; try { d = JSON.parse(raw); } catch (e) { return; }
  if (!d || !d.st || !d.pl || Date.now() - (d.at || 0) > 10 * 60 * 1000) return; // 10분 지난 요청은 무시
  window.__UNI_IMPORT = d; // 안내 표시용 (life/site-overrides.js)

  function apply() {
    var E = window.EVO; if (!E) return false;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LSK) || 'null'); } catch (e) {}
    var ok = false;
    try { ok = !!(saved && saved.star && saved.planet && saved.sim && E.fromDNA(saved.dna)); } catch (e) {}
    if (!ok) {
      var base = {}; (E.GENES || []).forEach(function (g) { base[g.k] = g.def; });
      var dna; try { dna = E.toDNA(E.genomeFromReal(base)); } catch (e) { return false; }
      saved = { star: {}, planet: {}, sim: {}, dna: dna };
    }
    saved.star.mass = d.st.mass; saved.star.age0 = d.st.age0; saved.star.metal = d.st.metal;
    try { saved.star.flare = E.flareAuto(d.st.mass); } catch (e) {}
    saved.planet.a = d.pl.a; saved.planet.mass = d.pl.mass; saved.planet.rot = d.pl.rot; saved.planet.lock = d.pl.lock;
    saved.sim.ch = ''; // 도전 과제는 항성·행성을 고정하므로 자유 실험 모드로
    try { localStorage.setItem(LSK, JSON.stringify(saved)); } catch (e) { return false; }
    d.applied = true;
    return true;
  }

  var isUi = function (n) { return n && n.tagName === 'SCRIPT' && /(^|\/)ui(\.en)?\.js(\?|$)/.test(n.getAttribute('src') || ''); };
  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var add = list[i].addedNodes;
      for (var j = 0; j < add.length; j++) if (isUi(add[j])) { mo.disconnect(); apply(); return; }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
