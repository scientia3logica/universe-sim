/* 중화적정 시뮬레이션 화면. 계산은 chem.js(CHEM), 글은 아래 T(ko/en). 떨어뜨린 양은 방울 수(1방울 = 0.05 mL)로 센다. */
(function () {
  'use strict';
  var C = window.CHEM, $ = function (i) { return document.getElementById(i); }, DROP = .05, CAP = 50;
  var still = matchMedia('(prefers-reduced-motion:reduce)');
  /* ───────── 언어: ?lang= > evo-lang(사이트 공통) > 브라우저 ───────── */
  var EN = {
    chem: '8 titrations', beta: 'Beta', pick: 'Pick an experiment with the levers and switch', sa: 'Strong acid', wa: 'Weak acid', sb: 'Strong base', wb: 'Weak base',
    ab: 'Add base to acid', ba: 'Add acid to base', why8: 'Three two-way controls give 2 × 2 × 2 = 8 experiments. You can also press a number directly.', ind: 'Indicator', conc: 'Concentration and volume',
    cock: 'Stopcock lever', b1: 'One drop, 0.05 mL', auto: 'Run to equivalence', reset: 'Start over', curve: 'Titration curve', now: 'What is happening in the flask', ion: 'Particle model', log: 'Reading log', how: 'Method and limits',
    how1: 'pH is not taken from approximations: it comes from solving the charge balance (sum of positive charge = sum of negative charge). 25 °C, Kw = 1.0×10⁻¹⁴, Ka(CH₃COOH) = 1.75×10⁻⁵, Kb(NH₃) = 1.76×10⁻⁵.',
    how2: 'Attraction between ions (activity), CO₂ from the air and temperature change are left out, so real readings can differ by about 0.1. Indicator colours are representative, and dripping is sped up.'
  }, KO = {}, els = [].slice.call(document.querySelectorAll('[data-t]'));
  els.forEach(function (e) { KO[e.getAttribute('data-t')] = e.textContent; });
  var ok = function (l) { return l === 'ko' || l === 'en'; }, get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var L = new URLSearchParams(location.search).get('lang');
  if (!ok(L)) L = get('evo-lang');
  if (!ok(L)) L = /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en';
  function X(k, e) { return L === 'en' ? e : k; }

  /* ───────── 상태 ───────── */
  var e = { acid: 's', base: 's', dir: 'ab', Cx: .1, Vx: 20, Ct: .1 }, ind = 'pp', mode = 'live', hi = -1;
  var out = 0, got = 0, carry = 0, auto = false, drops = [], puffs = [], done = {}, veq, nmax, curve, S, tpH;
  try { done = JSON.parse(get('chem-done') || '{}') || {}; } catch (x) {}
  var IN = { pp: ['페놀프탈레인', 'Phenolphthalein'], btb: ['BTB', 'Bromothymol blue'], mr: ['메틸 레드', 'Methyl red'], mo: ['메틸 오렌지', 'Methyl orange'] };
  var AN = { s: 'HCl', w: 'CH₃COOH' }, BN = { s: 'NaOH', w: 'NH₃' };
  function exp(i) { return { dir: i & 4 ? 'ba' : 'ab', acid: i & 2 ? 'w' : 's', base: i & 1 ? 'w' : 's', Cx: e.Cx, Vx: e.Vx, Ct: e.Ct }; }
  function idx() { return (e.dir === 'ba' ? 4 : 0) + (e.acid === 'w' ? 2 : 0) + (e.base === 'w' ? 1 : 0); }
  function xName(q) { return q.dir === 'ab' ? AN[q.acid] : BN[q.base]; }
  function tName(q) { return q.dir === 'ab' ? BN[q.base] : AN[q.acid]; }
  function vol() { return got * DROP; }
  function sample(q) { // 그래프용 점: 고르게 + 당량점 둘레는 촘촘하게
    var a = [], q0 = C.veq(q), m = nmax * DROP, i;
    for (i = 0; i <= 160; i++) a.push(m * i / 160);
    for (i = -60; i <= 60; i++) a.push(q0 * (1 + Math.sign(i) * Math.pow(Math.abs(i) / 60, 3) * .12));
    return a.filter(function (v) { return v >= 0 && v <= m; }).sort(function (x, y) { return x - y; }).map(function (v) { return [v, C.at(q, v).pH]; });
  }
  function reset() { // 실험 조건이 바뀌거나 '처음부터'
    veq = C.veq(e); nmax = Math.round(Math.min(CAP, Math.max(veq * 2.5, 10)) / DROP);
    out = got = carry = 0; auto = false; drops = []; puffs = []; $('valve').value = 0;
    curve = sample(e); tpH = e.dir === 'ab' ? C.species(e.acid, e.base, 0, e.Ct).pH : C.species(e.acid, e.base, e.Ct, 0).pH;
    ions = []; controls(); update();
  }

  /* ───────── 조작부 ───────── */
  function jo(n, a, b) { return n + (n === 'HCl' ? a : b); } // 조사: 'HCl은', 'NaOH는'
  function f2(x) { return x.toFixed(2); }
  function sg(x) { return Math.abs(x) < .05 ? '0' : (x < 0 ? '−' : '+') + Math.abs(x).toFixed(1); }
  function css(k, end) { var c = C.IND[k][end]; return c[3] ? 'rgb(' + c.slice(0, 3) + ')' : '#efe9ee'; }
  function controls() {
    [['lA', e.acid === 'w'], ['lB', e.base === 'w'], ['lD', e.dir === 'ba']].forEach(function (a) { $(a[0]).setAttribute('aria-checked', a[1]); });
    $('lA').setAttribute('aria-label', X('산 레버: ', 'Acid lever: ') + X(e.acid === 's' ? '강산 HCl' : '약산 CH₃COOH', e.acid === 's' ? 'strong acid HCl' : 'weak acid CH₃COOH'));
    $('lB').setAttribute('aria-label', X('염기 레버: ', 'Base lever: ') + X(e.base === 's' ? '강염기 NaOH' : '약염기 NH₃', e.base === 's' ? 'strong base NaOH' : 'weak base NH₃'));
    $('lD').setAttribute('aria-label', X('방향 스위치: ', 'Direction switch: ') + X(e.dir === 'ab' ? '산에 염기 넣기' : '염기에 산 넣기', e.dir === 'ab' ? 'add base to acid' : 'add acid to base'));
    var h = '<span>' + X('산에 염기 넣기', 'Base into acid') + '</span><span>' + X('염기에 산 넣기', 'Acid into base') + '</span>', me = idx();
    for (var r = 0; r < 4; r++) for (var c = 0; c < 2; c++) {
      var i = c * 4 + r, q = exp(i);
      h += '<button type="button" data-i="' + i + '" class="' + (i === me ? 'on' : '') + '" aria-pressed="' + (i === me) + '"><em>' + (i + 1) + '</em><span style="color:inherit">' + xName(q) + '<small>+ ' + tName(q) + (done[i] ? ' ✓' : '') + '</small></span></button>';
    }
    $('lamps').innerHTML = h;
    $('inds').innerHTML = Object.keys(C.IND).map(function (k) {
      return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === ind) + '">' + X(IN[k][0], IN[k][1]) + '<i style="background:linear-gradient(90deg,' + css(k, 'a') + ' 30%,' + css(k, 'b') + ' 70%)"></i></button>';
    }).join('');
    $('modes').innerHTML = [['live', '측정값만', 'Readings'], ['ghost', '예상 곡선', 'Expected'], ['all', '8가지 비교', 'Compare all 8']].map(function (m) { return '<button type="button" data-m="' + m[0] + '" aria-pressed="' + (m[0] === mode) + '">' + X(m[1], m[2]) + '</button>'; }).join('');
    $('nCx').textContent = X('플라스크 ', 'Flask ') + xName(e); $('nVx').textContent = X('플라스크 부피', 'Flask volume'); $('nCt').textContent = X('뷰렛 ', 'Burette ') + tName(e);
    ['Cx', 'Vx', 'Ct'].forEach(function (k) { $('i' + k).value = e[k]; }); $('oCx').textContent = f2(e.Cx) + ' M'; $('oVx').textContent = e.Vx + ' mL'; $('oCt').textContent = f2(e.Ct) + ' M';
    // 지시약 판정
    var f = C.fit(e, ind), I = C.IND[ind], n = X(IN[ind][0], IN[ind][1]), J = C.jump(e), v = $('verdict'), p = function (x) { return Math.abs(x) >= 100 ? null : sg(x) + '%'; };
    var span = Math.max(Math.abs(f.from), Math.abs(f.to)) < .05 ? X('당량점과 거의 동시에 색이 변해요.', 'It changes colour almost exactly at equivalence.') : p(f.from) && p(f.to) ? X('당량점 기준 ' + p(f.from) + ' ~ ' + p(f.to) + '에서 색이 변해요.', 'It changes colour from ' + p(f.from) + ' to ' + p(f.to) + ' of the equivalence volume.') : X('색 변화가 당량점에서 크게 벗어나요.', 'Its colour change falls far from the equivalence point.');
    var w = f.g === 'good' ? ['✓ 알맞은 지시약', '✓ Good choice'] : f.g === 'soso' ? ['△ 쓸 수는 있지만 덜 정확', '△ Usable but less accurate'] : ['✕ 맞지 않는 지시약', '✕ Poor choice'];
    v.innerHTML = '<b>' + X(w[0], w[1]) + '</b><br>' + n + ' (pH ' + I.lo.toFixed(1) + '~' + I.hi.toFixed(1) + '): ' + (J < 1.5 ? X('이 실험은 당량점 ±1%에서 pH가 ' + J.toFixed(1) + '밖에 변하지 않아 어떤 지시약도 색이 흐릿하게 바뀌어요. 그래서 pH 미터를 씁니다.', 'here pH moves only ' + J.toFixed(1) + ' within ±1% of equivalence, so every indicator changes gradually. Use a pH meter instead.') : span);
    $('warn').textContent = veq > CAP ? X('뷰렛 한 번(50 mL)으로는 당량점(' + veq.toFixed(1) + ' mL)에 닿지 않아요. 뷰렛 농도를 높이거나 플라스크 부피를 줄여 보세요.', 'One 50 mL burette will not reach equivalence (' + veq.toFixed(1) + ' mL). Raise the burette concentration or use less in the flask.') : '';
  }
  function lever(id, set) { // 누르면 넘어가고, 옆으로 끌어도 그쪽으로 넘어간다
    var b = $(id), x0 = null, drag = false;
    b.addEventListener('pointerdown', function (ev) { x0 = ev.clientX; drag = false; });
    addEventListener('pointermove', function (ev) {
      if (x0 === null || Math.abs(ev.clientX - x0) < 14) return;
      drag = true; var on = ev.clientX > x0; x0 = ev.clientX; if ((b.getAttribute('aria-checked') === 'true') !== on) { set(on); reset(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function () { x0 = null; }); });
    b.addEventListener('click', function (ev) { if (drag && ev.detail) { drag = false; return; } set(b.getAttribute('aria-checked') !== 'true'); reset(); });
  }
  lever('lA', function (v) { e.acid = v ? 'w' : 's'; }); lever('lB', function (v) { e.base = v ? 'w' : 's'; }); lever('lD', function (v) { e.dir = v ? 'ba' : 'ab'; });
  $('lamps').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; var i = +b.dataset.i, q = exp(i); e.acid = q.acid; e.base = q.base; e.dir = q.dir; reset(); $('lamps').querySelector('[data-i="' + i + '"]').focus({ preventScroll: true }); });
  $('lamps').addEventListener('pointerover', function (ev) { var b = ev.target.closest('button'), n = b && ev.pointerType === 'mouse' ? +b.dataset.i : -1; if (n !== hi) { hi = n; if (mode === 'all') graph(); } });
  $('lamps').addEventListener('pointerleave', function () { if (hi >= 0) { hi = -1; if (mode === 'all') graph(); } });
  $('inds').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; ind = b.dataset.k; controls(); update(); $('inds').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); });
  $('modes').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; mode = b.dataset.m; controls(); graph(); $('modes').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); });
  ['Cx', 'Vx', 'Ct'].forEach(function (k) { $('i' + k).addEventListener('input', function () { e[k] = +this.value; reset(); }); });
  $('valve').addEventListener('input', function () { auto = false; valveText(); buttons(); });
  $('b1').onclick = function () { auto = false; release(1); };
  $('b2').onclick = function () { auto = false; pour(20); };
  $('bAuto').onclick = function () { auto = !auto; $('valve').value = 0; valveText(); buttons(); };
  $('bR').onclick = reset;
  $('lang').onclick = function () { L = L === 'en' ? 'ko' : 'en'; put('evo-lang', L); lang(); };
  function rate() { // mL/s
    if (auto) { var r = Math.round(veq / DROP) - out; return r > 40 ? 2.5 : r > 10 ? .5 : .15; }
    var u = +$('valve').value / 100; return u < .02 ? 0 : 2.5 * u * u;
  }
  function valveText() { var r = rate(), s = auto ? X('자동', 'Auto') : !r ? X('잠김', 'Closed') : r < .6 ? X('방울방울', 'Dripping') : X('줄줄', 'Streaming'); $('vtxt').textContent = s; $('valve').setAttribute('aria-valuetext', s); }
  function buttons() {
    var full = out >= nmax; $('b1').disabled = $('b2').disabled = $('valve').disabled = full;
    $('bAuto').disabled = veq > CAP || (!auto && out >= Math.round(veq / DROP)); $('bAuto').textContent = auto ? X('멈추기', 'Stop') : X(KO.auto, EN.auto);
  }
  function release(n) { while (n-- > 0 && out < nmax) { out++; drops.push({ t: 0 }); } buttons(); }
  function pour(n) { n = Math.min(n, nmax - out); out += n; got += n; if (n > 0) puff(1.5); buttons(); update(); }
  function puff(z) { // 떨어진 곳에서 잠깐 보이는 색: 당량점에 가까울수록 오래 남는다
    var near = Math.exp(-Math.abs(vol() / veq - 1) * 9); puffs.push({ t: 0, life: .35 + 1.1 * near, z: z, a: Math.random() * 6.3 }); if (puffs.length > 14) puffs.shift();
  }

  /* ───────── 설명 ───────── */
  function sup(x) { var p = Math.floor(Math.log10(x)); return p >= -2 ? x.toPrecision(3) : (x / Math.pow(10, p)).toFixed(2) + '×10' + String(p).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }
  function explain() {
    var v = vol(), r = v / veq, acidX = e.dir === 'ab', xs = (acidX ? e.acid : e.base) === 's', ts = (acidX ? e.base : e.acid) === 's', n0 = e.Cx * e.Vx, nt = e.Ct * v, V = S.V;
    var xn = xName(e), tn = tName(e), t, d, f, ap, c, eq = got === Math.round(veq / DROP), ion = acidX ? 'H⁺' : 'OH⁻', oion = acidX ? 'OH⁻' : 'H⁺', pKa = C.ACID.w.pK, pKn = 14 - C.BASE.w.pK, q;
    var lg = function (c, h) { return h ? -Math.log10(c) : 14 + Math.log10(c); }, ex = function (c, h) { return h ? 'pH = −log ' + sup(c) : 'pH = 14 + log ' + sup(c); }, m = function (x) { return x.toFixed(3); };
    var hh = function (acidPair, a, b) { // 완충: a=염기꼴 mmol, b=산꼴 mmol
      var pk = acidPair ? pKa : pKn; ap = pk + Math.log10(a / b);
      return 'pH ≈ pKa + log([' + (acidPair ? 'CH₃COO⁻' : 'NH₃') + '] / [' + (acidPair ? 'CH₃COOH' : 'NH₄⁺') + '])<br>= ' + f2(pk) + ' + log(' + m(a) + ' / ' + m(b) + ')';
    };
    if (eq) {
      t = X('당량점: 산과 염기의 양이 딱 같아졌어요', 'Equivalence point: acid and base amounts match');
      c = n0 / V;
      if (e.acid === 's' && e.base === 's') { d = X('H⁺와 OH⁻가 남김없이 물이 됐고, 남은 Na⁺와 Cl⁻는 물과 반응하지 않아요. 그래서 정확히 중성입니다.', 'All H⁺ and OH⁻ have become water, and the leftover Na⁺ and Cl⁻ do not react with water, so the solution is exactly neutral.'); f = '[H⁺] = [OH⁻] = √Kw = 1.0×10⁻⁷'; ap = 7; }
      else if (e.acid === 'w' && e.base === 's') { d = X('당량점인데 중성이 아니에요. 생긴 CH₃COO⁻가 물에서 H⁺를 조금 빼앗아 OH⁻를 만들기 때문에(가수분해) 염기성입니다.', 'Equivalence, yet not neutral. The CH₃COO⁻ formed takes some H⁺ from water and leaves OH⁻ (hydrolysis), so the solution is basic.'); q = Math.sqrt(C.KW / C.ACID.w.K * c); f = '[OH⁻] ≈ √(Kw/Ka × C) = ' + sup(q) + ' M'; ap = lg(q, false); }
      else if (e.acid === 's') { d = X('당량점인데 중성이 아니에요. 생긴 NH₄⁺가 물에 H⁺를 조금 내놓기 때문에(가수분해) 산성입니다.', 'Equivalence, yet not neutral. The NH₄⁺ formed gives some H⁺ to water (hydrolysis), so the solution is acidic.'); q = Math.sqrt(C.KW / C.BASE.w.K * c); f = '[H⁺] ≈ √(Kw/Kb × C) = ' + sup(q) + ' M'; ap = lg(q, true); }
      else { d = X('CH₃COO⁻는 염기성으로, NH₄⁺는 산성으로 당기는데 두 힘이 거의 같아 중성 근처예요. 대신 pH가 급하게 뛰지 않습니다.', 'CH₃COO⁻ pulls toward basic and NH₄⁺ toward acidic with nearly equal strength, so it sits near neutral. But there is no sharp jump.'); f = 'pH ≈ 7 + ½(pKa − pKb) = 7 + ½(' + f2(pKa) + ' − ' + f2(C.BASE.w.pK) + ')'; ap = 7 + (pKa - C.BASE.w.pK) / 2; }
    } else if (r < (xs ? 1e-9 : .05)) {
      c = (n0 - nt) / V; t = v ? X('적정을 막 시작했어요', 'The titration has just begun') : X('적정을 시작하기 전이에요', 'Before the titration');
      if (xs) { d = X(jo(xn, '은','는') + ' 물에서 거의 100% 이온으로 나뉘어요. 그래서 농도가 그대로 ' + ion + ' 농도입니다. 콕 레버를 열어 ' + jo(tn, '을','를') + ' 넣어 보세요.', xn + ' splits almost 100% into ions, so its concentration is the ' + ion + ' concentration. Open the stopcock to add ' + tn + '.'); f = '[' + ion + '] = ' + f2(c) + ' M, ' + ex(c, acidX); ap = lg(c, acidX); }
      else { var K = acidX ? C.ACID.w.K : C.BASE.w.K; q = Math.sqrt(K * c); d = X(jo(xn, '은','는') + ' 약 ' + (Math.sqrt(K / e.Cx) * 100).toFixed(1) + '%만 이온이 되고 나머지는 분자로 남아 있어요. 그래서 같은 농도의 강' + (acidX ? '산' : '염기') + '보다 중성에 가깝습니다.', 'Only about ' + (Math.sqrt(K / e.Cx) * 100).toFixed(1) + '% of ' + xn + ' ionises; the rest stays as molecules. So it sits closer to neutral than a strong ' + (acidX ? 'acid' : 'base') + ' of the same concentration.'); f = v ? '' : '[' + ion + '] ≈ √(' + (acidX ? 'Ka' : 'Kb') + ' × C) = ' + sup(q) + ' M'; ap = v ? null : lg(q, acidX); }
    } else if (r < 1) {
      var half = !xs && Math.abs(r - .5) < .013, near = r > .97 && C.jump(e) > 1.5;
      if (xs) { d = X('넣은 ' + jo(tn, '이','가') + ' ' + ion + '를 하나씩 없애고 있어요. 아직 ' + ion + '가 많이 남아 pH는 천천히 변합니다. pH는 로그 눈금이라 ' + ion + '가 10분의 1로 줄어야 1 변하거든요.', 'Added ' + tn + ' removes ' + ion + ' one by one. Plenty of ' + ion + ' remains, so pH moves slowly: pH is a log scale, and ' + ion + ' must drop tenfold to shift it by 1.'); c = (n0 - nt) / V; f = '[' + ion + '] = (' + m(n0) + ' − ' + m(nt) + ') mmol / ' + f2(V) + ' mL = ' + sup(c) + ' M<br>' + ex(c, acidX); ap = lg(c, acidX); t = X('남은 ' + ion + '가 줄어드는 중', 'Remaining ' + ion + ' is shrinking'); }
      else {
        t = X('완충 구간: pH가 잘 변하지 않아요', 'Buffer region: pH resists change'); d = X('약한 산과 염기 짝(' + (acidX ? 'CH₃COOH와 CH₃COO⁻' : 'NH₃와 NH₄⁺') + ')이 함께 있어서, 들어온 ' + oion + '를 받아 내며 pH를 지켜요.', 'A weak acid–base pair (' + (acidX ? 'CH₃COOH and CH₃COO⁻' : 'NH₃ and NH₄⁺') + ') is present and absorbs the incoming ' + oion + ', holding pH steady.');
        f = acidX ? hh(true, nt, n0 - nt) : hh(false, n0 - nt, nt);
        if (half) { t = X('반당량점: pH = pKa', 'Half-equivalence point: pH = pKa'); d = X('딱 절반이 반응해 짝을 이루는 두 물질의 양이 같아요. log 1 = 0이므로 pH가 곧 pKa입니다. 완충 작용이 가장 강한 지점이고, 실험으로 pKa를 구하는 방법이기도 해요.', 'Half has reacted, so the two partners are equal. Since log 1 = 0, pH equals pKa. Buffering is strongest here, and this is how pKa is measured.'); }
      }
      if (near) { q = Math.abs(C.at(e, v + DROP).pH - S.pH); t = X('당량점이 코앞이에요', 'Equivalence is very close'); d = X('남은 ' + jo(xn, '이','가') + ' 거의 없어서 한 방울에도 pH가 크게 뛰어요. 다음 한 방울이면 ' + f2(q) + '만큼 변합니다. 천천히 떨어뜨리세요.', 'Almost no ' + xn + ' is left, so each drop moves pH a lot: the next one shifts it by ' + f2(q) + '. Go slowly.'); }
    } else {
      if (ts) { c = (nt - n0) / V; t = X('당량점을 지났어요: ' + oion + '가 남아요', 'Past equivalence: ' + oion + ' in excess'); d = X('반응할 ' + jo(xn, '이','가') + ' 없어서 넣는 ' + jo(tn, '이','가') + ' 그대로 쌓여요. pH는 뷰렛 속 용액의 pH(' + f2(tpH) + ')에 점점 가까워집니다.', 'No ' + xn + ' is left to react, so added ' + tn + ' simply builds up. pH creeps toward that of the burette solution (' + f2(tpH) + ').'); f = '[' + oion + '] = (' + m(nt) + ' − ' + m(n0) + ') mmol / ' + f2(V) + ' mL = ' + sup(c) + ' M<br>' + ex(c, !acidX); ap = lg(c, !acidX); }
      else { t = X('당량점을 지났어요: 다시 완충 용액', 'Past equivalence: a buffer again'); d = X('넣는 ' + jo(tn, '이','가') + ' 약해서 대부분 분자로 남고, 이미 생긴 ' + (acidX ? 'NH₄⁺' : 'CH₃COO⁻') + '와 짝을 이뤄요. 그래서 pH가 ' + f2(acidX ? pKn : pKa) + ' 근처에서 완만해집니다.', 'The added ' + tn + ' is weak, stays mostly as molecules and pairs with the ' + (acidX ? 'NH₄⁺' : 'CH₃COO⁻') + ' already formed. So pH levels off near ' + f2(acidX ? pKn : pKa) + '.'); f = acidX ? hh(false, nt - n0, n0) : hh(true, n0, nt - n0); }
    }
    // 근사식이 잘 맞지 않는 곳(당량점 바로 옆 등)에서는 식을 숨기고 정확한 값만 보여 준다
    var good = f && ap !== null && Math.abs(ap - S.pH) < .06;
    $('st').textContent = t; $('tx').textContent = d;
    $('fx').innerHTML = good ? f + (/pH ≈ 7 \+|= √Kw/.test(f) || /√\(/.test(f) || /log/.test(f) ? ' → ' : ' ') + '<b>pH ' + f2(ap) + '</b><br>' + X('정확한 계산: pH ', 'Exact solution: pH ') + f2(S.pH)
      : X('여기서는 약산·약염기나 물의 이온화까지 함께 따져야 해서 간단한 식이 잘 맞지 않아요.<br>정확한 계산: <b>pH ', 'Ionisation of the weak acid or base, or of water itself, matters here, so the simple formula is off.<br>Exact solution: <b>pH ') + f2(S.pH) + '</b>';
    $('rx').textContent = e.acid === 's' ? (e.base === 's' ? 'H⁺ + OH⁻ → H₂O' : 'H⁺ + NH₃ → NH₄⁺') : (e.base === 's' ? 'CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O' : 'CH₃COOH + NH₃ ⇌ CH₃COO⁻ + NH₄⁺');
  }

  /* ───────── 그래프 ───────── */
  var G = {};
  function graph() {
    var g = $('gr'), W = g.clientWidth, H = 290; if (!W) return;
    var l = 30, r = 12, t = 12, b = 38, xm = nmax * DROP, x = function (v) { return l + (W - l - r) * v / xm; }, y = function (p) { return t + (H - t - b) * (1 - p / 14); }, h = '', i, I = C.IND[ind], v = vol();
    var line = function (a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join(''); };
    G = { x: x, y: y, l: l, r: r, W: W, H: H, xm: xm };
    h += '<defs><linearGradient id="ig" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + css(ind, 'a') + '"/><stop offset="1" stop-color="' + css(ind, 'b') + '"/></linearGradient></defs>';
    h += '<rect x="' + l + '" width="' + (W - l - r) + '" y="' + y(I.hi) + '" height="' + (y(I.lo) - y(I.hi)) + '" fill="url(#ig)" opacity=".38"/>';
    for (i = 0; i <= 14; i += 2) h += '<path d="M' + l + ' ' + y(i) + 'H' + (W - r) + '" stroke="rgba(240,215,235,' + (i ? .1 : .4) + ')"/><text x="' + (l - 7) + '" y="' + (y(i) + 4) + '" text-anchor="end">' + i + '</text>';
    var st = xm > 30 ? 10 : 5; for (i = 0; i <= xm + .01; i += st) h += '<text x="' + x(i) + '" y="' + (H - b + 17) + '" text-anchor="middle">' + i + '</text>';
    h += '<text x="' + (W - r) + '" y="' + (H - 4) + '" text-anchor="end">' + X('넣은 ' + tName(e) + ' 부피 (mL)', tName(e) + ' added (mL)') + '</text><text x="' + (l + 5) + '" y="' + (t + 9) + '">pH</text>';
    if (mode === 'all') { var me = idx(); for (i = 0; i < 8; i++) if (i !== me) h += '<path d="' + line(sample(exp(i))) + '" fill="none" stroke="' + (i === hi ? '#fff' : '#8a7787') + '" stroke-width="' + (i === hi ? 2.5 : 1.3) + '"/>'; }
    if (mode !== 'live') h += '<path d="' + line(curve) + '" fill="none" stroke="#ff8fc0" stroke-width="2" ' + (mode === 'ghost' ? 'stroke-dasharray="4 5" opacity=".75"' : 'opacity=".75"') + '/>';
    var pass = got >= Math.round(veq / DROP), shown = mode !== 'live' || pass, qp = C.at(e, veq).pH, xs = (e.dir === 'ab' ? e.acid : e.base) === 's';
    if (shown && veq <= xm) {
      var up = e.dir === 'ab';
      h += '<path d="M' + x(veq) + ' ' + t + 'V' + (H - b) + '" stroke="#f7eff5" stroke-dasharray="2 4" opacity=".6"/><circle cx="' + x(veq) + '" cy="' + y(qp) + '" r="4.5" fill="#1e1520" stroke="#fff" stroke-width="2"/>';
      h += '<text class="hl" x="' + (x(veq) + 10) + '" y="' + (up ? y(1.7) : y(12.6)) + '">' + X('당량점 ', 'Equivalence ') + f2(veq) + ' mL</text><text class="hl" x="' + (x(veq) + 10) + '" y="' + (up ? y(.6) : y(11.5)) + '">pH ' + f2(qp) + '</text>';
    }
    if (!xs && veq <= 2 * CAP && (mode === 'ghost' || (mode === 'live' && v >= veq / 2))) { var hp = C.at(e, veq / 2).pH; h += '<circle cx="' + x(veq / 2) + '" cy="' + y(hp) + '" r="4" fill="#1e1520" stroke="#fff" stroke-width="2"/><text class="hl" x="' + x(veq / 2) + '" y="' + (y(hp) + (e.dir === 'ab' ? 21 : -12)) + '" text-anchor="middle">' + X('반당량점 ', 'Half-eq. ') + f2(hp) + '</text>'; }
    var tr = curve.filter(function (p) { return p[0] < v; }); tr.push([v, S.pH]);
    h += '<path d="' + line(tr) + '" fill="none" stroke="#ff8fc0" stroke-width="3" stroke-linejoin="round"/><circle cx="' + x(v) + '" cy="' + y(S.pH) + '" r="6" fill="#ff8fc0" stroke="#1e1520" stroke-width="2"/><g id="cur"></g>';
    g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.innerHTML = h;
    g.setAttribute('aria-label', X('적정 곡선. ', 'Titration curve. ') + tName(e) + ' ' + f2(v) + ' mL, pH ' + f2(S.pH));
    if (mode === 'all') $('gr').insertAdjacentHTML('beforeend', '<text x="' + (W - r - 4) + '" y="' + y(13.35) + '" text-anchor="end">' + (hi >= 0 ? (hi + 1) + '. ' + xName(exp(hi)) + ' + ' + tName(exp(hi)) : X('회색: 나머지 7가지', 'Grey: the other seven')) + '</text>');
  }
  $('gr').addEventListener('pointermove', function (ev) {
    var b = this.getBoundingClientRect(), v = (ev.clientX - b.left - G.l) / (G.W - G.l - G.r) * G.xm, m = mode === 'live' ? vol() : G.xm, tip = $('tip'), c = $('cur');
    if (v < 0 || v > m + G.xm * .03 || !c) { tip.hidden = true; if (c) c.innerHTML = ''; return; }
    v = Math.min(m, Math.round(v / DROP) * DROP); var p = C.at(e, v).pH, X0 = G.x(v);
    c.innerHTML = '<path d="M' + X0 + ' 12V' + (G.H - 38) + '" stroke="#fff" opacity=".5"/><circle cx="' + X0 + '" cy="' + G.y(p) + '" r="4" fill="#fff"/>';
    tip.hidden = false; tip.textContent = f2(v) + ' mL · pH ' + f2(p); tip.style.left = Math.max(0, Math.min(G.W - tip.offsetWidth, X0 - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(0, G.y(p) - 40) + 'px';
  });
  $('gr').addEventListener('pointerleave', function () { $('tip').hidden = true; var c = $('cur'); if (c) c.innerHTML = ''; });
  function log() {
    if (!$('dl').open) return; var h = '<table><tr><th>' + tName(e) + ' (mL)</th><th>pH</th></tr>', v = vol(), a = [], i;
    for (i = 0; i <= v + 1e-9; i++) a.push(i);
    [-.5, -.1, -.05, 0, .05, .1, .5].forEach(function (d) { var z = Math.round((veq + d) / DROP) * DROP; if (z > 0 && z <= v + 1e-9) a.push(z); }); a.push(v);
    a = a.map(f2).filter(function (z, i, s) { return s.indexOf(z) === i; }).sort(function (p, q) { return p - q; });
    $('log').innerHTML = h + a.map(function (z) { return '<tr><td>' + z + '</td><td>' + f2(C.at(e, +z).pH) + '</td></tr>'; }).join('') + '</table>';
  }
  $('dl').addEventListener('toggle', log);

  /* ───────── 입자 모형: 플라스크 속 물질의 양(mmol)에 비례하는 개수 ───────── */
  var ions = [], KIND = { h: ['H⁺', '#f0524f'], oh: ['OH⁻', '#4d8dff'], HA: ['CH₃COOH', '#ffb35c'], A: ['CH₃COO⁻', '#f5df8a'], B: ['NH₃', '#5fd3c4'], BH: ['NH₄⁺', '#b7a0ff'], Na: ['Na⁺', '#9c929c'], Cl: ['Cl⁻', '#6d626e'] }, ix = $('ions').getContext('2d');
  function counts() {
    var u = e.Cx * e.Vx / 10, n = function (c) { return Math.round(c * S.V / u); }, o = { h: n(S.h), oh: n(S.oh) };
    if (e.acid === 's') o.Cl = n(S.A); else { o.HA = n(S.HA); o.A = n(S.A); }
    if (e.base === 's') o.Na = n(S.BH); else { o.B = n(S.B); o.BH = n(S.BH); }
    return o;
  }
  function particles() {
    var o = counts(), have = {}, h = '';
    ions = ions.filter(function (p) { have[p.k] = (have[p.k] || 0) + 1; return have[p.k] <= (o[p.k] || 0); });
    Object.keys(o).forEach(function (k) {
      for (var i = Math.min(have[k] || 0, o[k]); i < o[k]; i++) { var a = Math.random() * 6.3; ions.push({ k: k, x: Math.random(), y: Math.random(), vx: Math.cos(a), vy: Math.sin(a), g: 0 }); }
      if (o[k] || (k !== 'h' && k !== 'oh')) h += '<span><i style="background:' + KIND[k][1] + '"></i>' + KIND[k][0] + ' ' + o[k] + '</span>';
    });
    h += '<span style="color:var(--soft)">' + X('입자 1개 = ' + (e.Cx * e.Vx / 10).toFixed(2) + ' mmol. 물 분자와 이보다 적은 이온은 그리지 않았어요.', '1 particle = ' + (e.Cx * e.Vx / 10).toFixed(2) + ' mmol. Water and scarcer ions are not drawn.') + '</span>';
    if ($('leg').innerHTML !== h) $('leg').innerHTML = h;
    $('ions').setAttribute('aria-label', Object.keys(o).map(function (k) { return KIND[k][0] + ' ' + o[k]; }).join(', '));
  }
  function fitCv(c) { var d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return { d: d, w: w, h: h }; }
  function drawIons(dt) {
    var z = fitCv($('ions')); if (!z.w) return; ix.setTransform(z.d, 0, 0, z.d, 0, 0); ix.clearRect(0, 0, z.w, z.h); ix.textAlign = 'center'; ix.textBaseline = 'middle';
    ions.forEach(function (p) {
      var big = p.k === 'HA' || p.k === 'A', R = big ? 13 : 10; p.g = Math.min(1, p.g + dt * 4);
      p.x += p.vx * dt * 22 / z.w; p.y += p.vy * dt * 22 / z.h; if (p.x < 0 || p.x > 1) { p.vx = -p.vx; p.x = Math.max(0, Math.min(1, p.x)); } if (p.y < 0 || p.y > 1) { p.vy = -p.vy; p.y = Math.max(0, Math.min(1, p.y)); }
      var x = 16 + p.x * (z.w - 32), y = 16 + p.y * (z.h - 32); ix.fillStyle = KIND[p.k][1]; ix.beginPath(); ix.arc(x, y, R * p.g, 0, 7); ix.fill();
      ix.fillStyle = p.k === 'Cl' || p.k === 'oh' || p.k === 'h' ? '#fff' : '#1a1018'; ix.font = '600 ' + (big ? 9 : 10) + 'px "IBM Plex Sans KR",sans-serif';
      ix.fillText({ h: 'H⁺', oh: 'OH⁻', HA: 'HA', A: 'A⁻', B: 'NH₃', BH: 'NH₄⁺', Na: 'Na⁺', Cl: 'Cl⁻' }[p.k], x, y + .5);
    });
  }

  /* ───────── 실험대 그림 (가상 좌표 480 × 720) ───────── */
  var lx = $('lab').getContext('2d'), CX = 240, tm = 0;
  function rr(x, y, w, h, r) { lx.beginPath(); lx.roundRect(x, y, w, h, r); }
  function hw(y) { return y < 494 ? 26 : 26 + (y - 494) / (618 - 494) * 60; } // 플라스크 안쪽 반너비
  var LV = (function () { var a = [], s = 0, y; for (y = 618; y > 470; y--) { a.push([s, y]); s += hw(y) * hw(y); } var k = 92 / s; return a.map(function (p) { return [p[0] * k, p[1]]; }); })();
  function level(v) { for (var i = 1; i < LV.length; i++) if (LV[i][0] >= v) return LV[i][1]; return 472; }
  function flaskPath(top) { lx.beginPath(); lx.moveTo(CX - hw(top), top); if (top < 494) lx.lineTo(CX - 26, 494); lx.lineTo(CX - 84, 610); lx.quadraticCurveTo(CX - 88, 622, CX - 74, 622); lx.lineTo(CX + 74, 622); lx.quadraticCurveTo(CX + 88, 622, CX + 84, 610); if (top < 494) lx.lineTo(CX + 26, 494); lx.lineTo(CX + hw(top), top); }
  function rgba(c, k) { return 'rgba(' + c.slice(0, 3).map(Math.round) + ',' + c[3] * (k === undefined ? 1 : k) + ')'; }
  function lab(dt) {
    var z = fitCv($('lab')), s = Math.min(z.w / 480, z.h / 716), ox = (z.w - 480 * s) / 2, oy = (z.h - 716 * s), x = lx, g, i, y, w = still.matches ? 0 : tm;
    x.setTransform(z.d, 0, 0, z.d, 0, 0);
    g = x.createLinearGradient(0, 0, 0, z.h); g.addColorStop(0, '#d9cdd6'); g.addColorStop(1, '#f7f1f4'); x.fillStyle = g; x.fillRect(0, 0, z.w, z.h);
    x.fillStyle = '#6d5566'; x.fillRect(0, oy + 668 * s, z.w, z.h); x.fillStyle = '#8b7083'; x.fillRect(0, oy + 668 * s, z.w, 7 * s);
    x.setTransform(z.d * s, 0, 0, z.d * s, z.d * ox, z.d * oy); x.lineCap = 'round'; x.lineJoin = 'round';
    // 받침대
    g = x.createLinearGradient(348, 0, 358, 0); g.addColorStop(0, '#77727c'); g.addColorStop(.4, '#f4f2f6'); g.addColorStop(1, '#827c87');
    x.fillStyle = '#4a3d49'; rr(318, 656, 66, 12, 4); x.fill(); x.fillStyle = g; x.fillRect(348, 20, 10, 638);
    x.fillStyle = '#8d8791'; x.fillRect(256, 196, 96, 8); x.fillStyle = '#4a3d49'; rr(343, 188, 20, 24, 4); x.fill(); rr(222, 190, 36, 20, 5); x.fill();
    // 시약병(뷰렛 용액)
    x.fillStyle = '#5b2f1c'; rr(38, 572, 76, 96, 12); x.fill(); rr(60, 548, 32, 30, 4); x.fill(); x.fillStyle = '#2c2430'; rr(56, 536, 40, 18, 4); x.fill();
    x.fillStyle = 'rgba(255,255,255,.18)'; rr(44, 580, 8, 80, 4); x.fill(); x.fillStyle = '#fbf7f9'; x.fillRect(38, 596, 76, 44); x.textAlign = 'center'; x.fillStyle = '#2b1a29'; x.font = '600 15px "IBM Plex Sans KR",sans-serif'; x.fillText(tName(e), 76, 615); x.font = '13px "IBM Plex Sans KR",sans-serif'; x.fillText(f2(e.Ct) + ' M', 76, 632);
    // 뷰렛: 0 mL 눈금 y=48, 50 mL 눈금 y=348
    var ly = 48 + out * DROP * 6;
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(CX - 12, 28, 24, 344);
    x.fillStyle = 'rgba(120,170,205,.45)'; x.fillRect(CX - 12, ly, 24, 372 - ly); x.fillStyle = 'rgba(70,120,160,.8)'; x.beginPath(); x.ellipse(CX, ly, 12, 2.6, 0, 0, 7); x.fill();
    x.strokeStyle = '#5a4a58'; x.lineWidth = 1; x.font = '11px "IBM Plex Sans KR",sans-serif'; x.textAlign = 'right'; x.fillStyle = '#3a2937';
    for (i = 0; i <= 50; i++) { y = 48 + i * 6; x.beginPath(); x.moveTo(CX - 12, y); x.lineTo(CX - 12 + (i % 10 ? i % 5 ? 6 : 9 : 14), y); x.stroke(); if (i % 10 === 0) x.fillText(i, CX - 17, y + 4); }
    x.strokeStyle = 'rgba(90,74,88,.75)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(CX - 12, 26); x.lineTo(CX - 12, 370); x.lineTo(CX - 5, 382); x.lineTo(CX - 5, 404); x.lineTo(CX - 2.5, 436); x.moveTo(CX + 12, 26); x.lineTo(CX + 12, 370); x.lineTo(CX + 5, 382); x.lineTo(CX + 5, 404); x.lineTo(CX + 2.5, 436); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(CX + 5, 30, 3, 338);
    // 콕: 잠그면 가로, 열면 세로
    var rt = rate(), op = rt ? auto ? Math.sqrt(rt / 2.5) : +$('valve').value / 100 : 0;
    x.fillStyle = '#f5f2f6'; rr(CX - 11, 385, 22, 16, 4); x.fill(); x.stroke();
    x.save(); x.translate(CX, 393); x.rotate(op * Math.PI / 2); x.fillStyle = '#d6336c'; rr(-25, -5, 50, 10, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; rr(-22, -3.5, 44, 3, 2); x.fill(); x.restore();
    // 교반기
    g = x.createLinearGradient(0, 626, 0, 668); g.addColorStop(0, '#fff'); g.addColorStop(1, '#cfc3cc'); x.fillStyle = '#b7a9b4'; rr(CX - 100, 622, 200, 9, 3); x.fill(); x.fillStyle = g; rr(CX - 94, 630, 188, 38, 6); x.fill();
    x.fillStyle = '#4a3d49'; x.beginPath(); x.arc(CX + 68, 649, 9, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(CX + 68, 649); x.lineTo(CX + 73, 643); x.stroke();
    x.fillStyle = '#4a3d49'; x.textAlign = 'left'; x.font = '12.5px "IBM Plex Sans KR",sans-serif'; x.fillText(xName(e) + ' ' + f2(e.Cx) + ' M, ' + e.Vx + ' mL', CX - 84, 654);
    // 흐름
    if (rt >= .6 && out < nmax && (!auto || out < Math.round(veq / DROP))) { x.strokeStyle = 'rgba(110,160,200,.75)'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(CX, 436); x.lineTo(CX, level(S.V)); x.stroke(); }
    drops.forEach(function (d) { var yy = 440 + 900 * d.t * d.t; x.fillStyle = 'rgba(90,145,190,.95)'; x.beginPath(); x.arc(CX, yy, 3.4, 0, 7); x.moveTo(CX - 2.4, yy - 2); x.lineTo(CX, yy - 8); x.lineTo(CX + 2.4, yy - 2); x.fill(); });
    // 용액
    var top = level(S.V), col = C.color(ind, S.pH);
    x.save(); flaskPath(top); x.closePath(); x.fillStyle = 'rgba(165,195,215,.4)'; x.fill(); x.fillStyle = rgba(col); x.fill(); x.clip();
    var pc = C.color(ind, tpH), W = hw(top);
    puffs.forEach(function (p) { p.t += dt; var u = p.t / p.life; if (u >= 1) return; var R = (10 + 34 * u) * p.z, a = p.a + w * 3, px = CX + Math.cos(a) * 14 * u, py = top + 8 + 34 * u, q = x.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, rgba(pc, (1 - u) * 1.1)); q.addColorStop(1, rgba(pc, 0)); x.fillStyle = q; x.fillRect(px - R, py - R, 2 * R, 2 * R); });
    puffs = puffs.filter(function (p) { return p.t < p.life; });
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; for (i = 0; i < 3; i++) { var yy = top + 14 + i * (600 - top) / 3, a0 = w * 5 + i * 2; x.beginPath(); x.ellipse(CX, yy, hw(yy) * .62, 5, 0, a0, a0 + 2.1); x.stroke(); }
    x.restore();
    x.fillStyle = col[3] > .05 ? rgba(col, .9) : 'rgba(150,185,210,.5)'; x.beginPath(); x.ellipse(CX, top, W - 1, Math.max(3, W * .09), 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.2; x.stroke();
    x.save(); x.translate(CX, 614); x.scale(Math.max(.25, Math.abs(Math.cos(w * 11))), 1); x.fillStyle = '#fff'; rr(-20, -4, 40, 8, 4); x.fill(); x.strokeStyle = '#a597a2'; x.lineWidth = 1; x.stroke(); x.restore();
    // pH 전극과 미터
    x.strokeStyle = '#3a2f3b'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 424); x.bezierCurveTo(262, 380, 420, 400, 424, 596); x.stroke();
    x.strokeStyle = 'rgba(80,68,82,.9)'; x.lineWidth = 7; x.beginPath(); x.moveTo(256, 428); x.lineTo(270, 588); x.stroke(); x.strokeStyle = 'rgba(210,225,235,.95)'; x.lineWidth = 4; x.beginPath(); x.moveTo(259, 470); x.lineTo(270, 588); x.stroke(); x.fillStyle = '#e9f2f7'; x.beginPath(); x.arc(270.5, 593, 5, 0, 7); x.fill();
    x.fillStyle = '#3a2f3b'; rr(380, 596, 90, 72, 8); x.fill(); x.fillStyle = '#cfe3cf'; rr(388, 604, 74, 36, 4); x.fill(); x.fillStyle = '#1b2a1e'; x.textAlign = 'center'; x.font = '600 23px "IBM Plex Sans KR",sans-serif'; x.fillText(f2(S.pH), 425, 630); x.fillStyle = '#e9dfe7'; x.font = '12px "IBM Plex Sans KR",sans-serif'; x.fillText(X('pH 미터', 'pH meter'), 425, 657);
    // 플라스크 유리
    flaskPath(462); x.strokeStyle = 'rgba(90,74,88,.8)'; x.lineWidth = 2.4; x.stroke(); x.beginPath(); x.ellipse(CX, 462, 28, 4.5, 0, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 4; x.beginPath(); x.moveTo(CX - 34, 520); x.lineTo(CX - 68, 592); x.stroke();
  }

  /* ───────── 갱신과 시간 ───────── */
  function update() {
    var v = vol(); S = C.at(e, v);
    $('rP').textContent = 'pH ' + f2(S.pH); $('rV').textContent = X('넣은 ' + tName(e) + ' ', tName(e) + ' added ') + f2(v) + ' mL'; $('rT').textContent = X('전체 ', 'Total ') + f2(S.V) + ' mL';
    $('lab').setAttribute('aria-label', X('뷰렛과 플라스크. ', 'Burette and flask. ') + $('rP').textContent + ', ' + $('rV').textContent);
    if (veq <= CAP && got >= Math.round(veq / DROP) && !done[idx()]) { done[idx()] = 1; put('chem-done', JSON.stringify(done)); controls(); }
    graph(); explain(); particles(); log(); valveText(); buttons();
  }
  var last = 0;
  function tick(n) {
    requestAnimationFrame(tick); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; tm += dt;
    var r = rate(), ch = false, k;
    if (r) {
      carry += r * dt / DROP; k = Math.floor(carry); carry -= k; k = Math.min(k, nmax - out); if (auto) k = Math.min(k, Math.round(veq / DROP) - out);
      if (k > 0) { if (r >= .6) { out += k; got += k; ch = true; if (Math.random() < .35) puff(1.3); } else release(k); }
      if (auto && out >= Math.round(veq / DROP)) { auto = false; valveText(); buttons(); }
      if (out >= nmax) { $('valve').value = 0; valveText(); buttons(); }
    }
    var end = level(S.V);
    drops = drops.filter(function (d) { d.t += dt; if (440 + 900 * d.t * d.t < end) return true; got++; ch = true; puff(1); return false; });
    if (ch) update();
    lab(dt); drawIons(still.matches ? 0 : dt);
    if (still.matches) ions.forEach(function (p) { p.g = 1; });
  }
  function lang() {
    document.documentElement.lang = L; document.title = X('중화적정 · 종합 학습용 시뮬레이션', 'Titration · Learning simulations');
    els.forEach(function (x) { var k = x.getAttribute('data-t'); x.textContent = L === 'en' ? EN[k] : KO[k]; });
    $('lang').textContent = L === 'en' ? '한국어' : 'English'; $('lang').lang = L === 'en' ? 'ko' : 'en'; $('home').textContent = X('← 화학', '← Chemistry'); $('home').href = '../../?lang=' + L + '&f=chemistry';
    controls(); if (S) update();
  }
  lang(); reset();
  new ResizeObserver(function () { graph(); }).observe($('gwrap'));
  requestAnimationFrame(tick);
  if (typeof window !== 'undefined') window.__chem = { get: function () { return { v: vol(), pH: S.pH, idx: idx(), veq: veq }; } }; // 점검용
})();
