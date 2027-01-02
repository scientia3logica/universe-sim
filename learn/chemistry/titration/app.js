/* 중화적정 시뮬레이션 화면. 계산은 chem.js(CHEM), 글은 아래 T(ko/en). 떨어뜨린 양은 방울 수로 센다.
   농도와 부피를 넓게 바꿀 수 있어서 기구도 조건에 맞춰 커지거나 작아진다: 뷰렛은 50·U mL(한 방울 0.05·U mL), 플라스크는 기본 크기의 F 배. U·F 는 1-2-5 단계 */
(function () {
  'use strict';
  var C = window.CHEM, E = window.SCENE, $ = function (i) { return document.getElementById(i); }, DROP = .05, CAP = 50, U = 1, F = 1;
  var RANGE = { Cx: [.005, 2], Vx: [1, 300], Ct: [.005, 2] }; // M, mL, M. 막대는 로그 눈금
  var still = matchMedia('(prefers-reduced-motion:reduce)');
  /* ───────── 언어: ?lang= > evo-lang(사이트 공통) > 브라우저 ───────── */
  var EN = {
    chem: '8 titrations', beta: 'Beta', pick: 'Pick an experiment with the levers and switch', sa: 'Strong acid', wa: 'Weak acid', sb: 'Strong base', wb: 'Weak base',
    ab: 'Add base to acid', ba: 'Add acid to base', why8: 'Three two-way controls give 2 × 2 × 2 = 8 experiments. You can also press a number directly.', ind: 'Indicator', conc: 'Concentration and volume',
    span: 'The sliders use a log scale, so equal steps multiply by the same factor. You can also type a number.',
    cock: 'Stopcock lever', auto: 'Run to equivalence', reset: 'Start over', curve: 'Titration curve', now: 'What is happening in the flask', ion: 'Particle model', log: 'Reading log', how: 'Method and limits',
    how1: 'pH is not taken from approximations: it comes from solving the charge balance (sum of positive charge = sum of negative charge). 25 °C, Kw = 1.0×10⁻¹⁴, Ka(CH₃COOH) = 1.75×10⁻⁵, Kb(NH₃) = 1.76×10⁻⁵.',
    how2: 'Attraction between ions (activity), CO₂ from the air and temperature change are left out, so real readings can differ by about 0.1, and by more in concentrated solutions near 1 M and above (where the heat of neutralisation also matters). Indicator colours are representative, and dripping is sped up.'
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
  function step125(x) { var p = Math.pow(10, Math.floor(Math.log10(x) + 1e-9)), m = x / p; return p * (m <= 1.0000001 ? 1 : m <= 2.0000001 ? 2 : m <= 5.0000001 ? 5 : 10); } // x 이상인 가장 작은 1·2·5×10ⁿ
  function step125n(x) { var p = Math.pow(10, Math.floor(Math.log10(x) + 1e-9)), m = x / p; return p * (m >= 5 ? 5 : m >= 2 ? 2 : 1); } // x 이하인 가장 큰 것
  function reset() { // 실험 조건이 바뀌거나 '처음부터'
    veq = C.veq(e); U = veq > 50 ? step125(veq / 50) : veq < 2.5 ? 1 / step125(2.5 / veq) : 1; CAP = 50 * U; DROP = CAP / 1000; // 당량점이 눈금 안에 오도록 뷰렛을 고른다
    nmax = Math.round(Math.min(CAP, Math.max(veq * 2.5, 10 * U)) / DROP); var T = e.Vx + nmax * DROP; F = T <= 90 && T >= 15 ? 1 : T > 90 ? step125(T / 90) : 1 / step125n(90 / T);
    out = got = carry = 0; auto = false; drops = []; puffs = []; $('valve').value = 0;
    curve = sample(e); tpH = e.dir === 'ab' ? C.species(e.acid, e.base, 0, e.Ct).pH : C.species(e.acid, e.base, e.Ct, 0).pH;
    ions = []; controls(); update();
  }

  /* ───────── 조작부 ───────── */
  function jo(n, a, b) { return n + (n === 'HCl' ? a : b); } // 조사: 'HCl은', 'NaOH는'
  function f2(x) { return x.toFixed(2).replace('-', '−'); }
  function unit(m) { return m >= 1000 ? [.001, 'L'] : m < 1 ? [1000, 'µL'] : [1, 'mL']; } // m = 그 눈금의 끝(mL)
  function dec(x) { var n = 0; while (n < 4 && Math.abs(x * Math.pow(10, n) - Math.round(x * Math.pow(10, n))) > 1e-6 * Math.max(1, x * Math.pow(10, n))) n++; return n; } // 필요한 소수 자릿수
  function fv(v, m) { var q = unit(m || CAP), d = dec(DROP * q[0]); if (m) d = Math.max(d, dec(e.Vx * q[0])); return (v * q[0]).toFixed(d) + ' ' + q[1]; } // 부피. 한 방울까지 읽히는 자릿수로
  function short(v, m) { var q = unit(m || v); return +(v * q[0]).toPrecision(3) + ' ' + q[1]; }
  function cf(c) { c = +c.toPrecision(3); return c.toFixed(Math.max(2, dec(c))); } // 농도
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
    Object.keys(RANGE).forEach(function (k) { var q = RANGE[k], t = k === 'Vx' ? String(+e[k].toPrecision(3)) : cf(e[k]), i = $('i' + k); i.value = Math.round(Math.log(e[k] / q[0]) / Math.log(q[1] / q[0]) * 1000); i.setAttribute('aria-valuetext', t + (k === 'Vx' ? ' mL' : ' M')); i.setAttribute('aria-label', $('n' + k).textContent); if (document.activeElement !== $('v' + k)) $('v' + k).value = t; });
    $('b1').textContent = X('한 방울 ', 'One drop, ') + short(DROP, CAP); $('b2').textContent = '+' + short(20 * DROP, CAP);
    // 지시약 판정
    var f = C.fit(e, ind), I = C.IND[ind], n = X(IN[ind][0], IN[ind][1]), J = C.jump(e), v = $('verdict'), p = function (x) { return Math.abs(x) >= 100 ? null : sg(x) + '%'; };
    var span = Math.max(Math.abs(f.from), Math.abs(f.to)) < .05 ? X('당량점과 거의 동시에 색이 변해요.', 'It changes colour almost exactly at equivalence.') : p(f.from) && p(f.to) ? X('당량점 기준 ' + p(f.from) + ' ~ ' + p(f.to) + '에서 색이 변해요.', 'It changes colour from ' + p(f.from) + ' to ' + p(f.to) + ' of the equivalence volume.') : X('색 변화가 당량점에서 크게 벗어나요.', 'Its colour change falls far from the equivalence point.');
    var w = f.g === 'good' ? ['✓ 알맞은 지시약', '✓ Good choice'] : f.g === 'soso' ? ['△ 쓸 수는 있지만 덜 정확', '△ Usable but less accurate'] : ['✕ 맞지 않는 지시약', '✕ Poor choice'];
    v.innerHTML = '<b>' + X(w[0], w[1]) + '</b><br>' + n + ' (pH ' + I.lo.toFixed(1) + '~' + I.hi.toFixed(1) + '): ' + (J < 1.5 ? X('이 실험은 당량점 ±1%에서 pH가 ' + J.toFixed(1) + '밖에 변하지 않아 어떤 지시약도 색이 흐릿하게 바뀌어요. 그래서 pH 미터를 씁니다.', 'here pH moves only ' + J.toFixed(1) + ' within ±1% of equivalence, so every indicator changes gradually. Use a pH meter instead.') : span);
    $('warn').textContent = U >= 5 ? X('당량점까지 ' + short(veq) + '가 들어가요. 실제 뷰렛은 보통 100 mL까지라서 그림의 뷰렛은 ' + short(CAP) + '짜리로 키웠어요. 실험실에서는 뷰렛 농도를 높이거나 플라스크 쪽을 줄여요.', 'Equivalence needs ' + short(veq) + '. Real burettes usually stop at 100 mL, so this one is scaled up to ' + short(CAP) + '. In a lab you would raise the burette concentration or use less in the flask.')
      : U <= .05 ? X('당량점이 ' + short(veq) + '뿐이라 그림의 뷰렛을 ' + short(CAP) + '짜리로 줄였어요. 실험실에서는 눈금을 읽는 오차가 커지므로 뷰렛 농도를 낮추거나 플라스크 쪽을 늘려요.', 'Equivalence comes at only ' + short(veq) + ', so this burette is scaled down to ' + short(CAP) + '. In a lab, reading errors would be large, so you would dilute the burette solution or use more in the flask.') : '';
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
  Object.keys(RANGE).forEach(function (k) { var q = RANGE[k], n = $('v' + k); // 막대는 유효 숫자 2자리, 직접 적으면 3자리
    $('i' + k).addEventListener('input', function () { e[k] = Math.max(q[0], Math.min(q[1], +(q[0] * Math.pow(q[1] / q[0], this.value / 1000)).toPrecision(2))); reset(); });
    n.addEventListener('input', function () { var v = +parseFloat(n.value).toPrecision(3); if (v >= q[0] && v <= q[1]) { e[k] = v; reset(); } });
    n.addEventListener('change', function () { var v = +parseFloat(n.value).toPrecision(3); if (isFinite(v)) { e[k] = Math.max(q[0], Math.min(q[1], v)); } n.value = k === 'Vx' ? e[k] : cf(e[k]); reset(); }); });
  $('valve').addEventListener('input', function () { auto = false; valveText(); buttons(); });
  $('b1').onclick = function () { auto = false; release(1); };
  $('b2').onclick = function () { auto = false; pour(20); };
  $('bAuto').onclick = function () { auto = !auto; $('valve').value = 0; valveText(); buttons(); };
  $('bR').onclick = reset;
  $('lang').onclick = function () { L = L === 'en' ? 'ko' : 'en'; put('evo-lang', L); lang(); };
  function rate() { // 1초에 떨어지는 양. 50 mL 뷰렛일 때의 mL/s(실제로는 U 배)
    if (auto) { var r = Math.round(veq / DROP) - out; return r > 40 ? 2.5 : r > 10 ? .5 : .15; }
    var u = +$('valve').value / 100; return u < .02 ? 0 : 2.5 * u * u;
  }
  function valveText() { var r = rate(), s = auto ? X('자동', 'Auto') : !r ? X('잠김', 'Closed') : r < .6 ? X('방울방울', 'Dripping') : X('줄줄', 'Streaming'); $('vtxt').textContent = s; $('valve').setAttribute('aria-valuetext', s); }
  function buttons() {
    var full = out >= nmax; $('b1').disabled = $('b2').disabled = $('valve').disabled = full;
    $('bAuto').disabled = !auto && out >= Math.round(veq / DROP); $('bAuto').textContent = auto ? X('멈추기', 'Stop') : X(KO.auto, EN.auto);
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
    var lg = function (c, h) { return h ? -Math.log10(c) : 14 + Math.log10(c); }, ex = function (c, h) { return h ? 'pH = −log ' + sup(c) : 'pH = 14 + log ' + sup(c); }, mk = Math.max(0, Math.min(6, 3 - Math.floor(Math.log10(n0)))), m = function (x) { return x.toFixed(mk); }, vm = +V.toPrecision(5) + ' mL';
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
      if (xs) { d = X(jo(xn, '은','는') + ' 물에서 거의 100% 이온으로 나뉘어요. 그래서 농도가 그대로 ' + ion + ' 농도입니다. 콕 레버를 열어 ' + jo(tn, '을','를') + ' 넣어 보세요.', xn + ' splits almost 100% into ions, so its concentration is the ' + ion + ' concentration. Open the stopcock to add ' + tn + '.'); f = '[' + ion + '] = ' + sup(c) + ' M, ' + ex(c, acidX); ap = lg(c, acidX); }
      else { var K = acidX ? C.ACID.w.K : C.BASE.w.K; q = Math.sqrt(K * c); var z0 = C.at(e, 0), al = ((acidX ? z0.A : z0.BH) / e.Cx * 100).toFixed(1); d = X(jo(xn, '은','는') + ' 약 ' + al + '%만 이온이 되고 나머지는 분자로 남아 있어요. 그래서 같은 농도의 강' + (acidX ? '산' : '염기') + '보다 중성에 가깝습니다.', 'Only about ' + al + '% of ' + xn + ' ionises; the rest stays as molecules. So it sits closer to neutral than a strong ' + (acidX ? 'acid' : 'base') + ' of the same concentration.'); f = v ? '' : '[' + ion + '] ≈ √(' + (acidX ? 'Ka' : 'Kb') + ' × C) = ' + sup(q) + ' M'; ap = v ? null : lg(q, acidX); }
    } else if (r < 1) {
      var half = !xs && Math.abs(r - .5) < .013, near = r > .97 && C.jump(e) > 1.5;
      if (xs) { d = X('넣은 ' + jo(tn, '이','가') + ' ' + ion + '를 하나씩 없애고 있어요. 아직 ' + ion + '가 많이 남아 pH는 천천히 변합니다. pH는 로그 눈금이라 ' + ion + '가 10분의 1로 줄어야 1 변하거든요.', 'Added ' + tn + ' removes ' + ion + ' one by one. Plenty of ' + ion + ' remains, so pH moves slowly: pH is a log scale, and ' + ion + ' must drop tenfold to shift it by 1.'); c = (n0 - nt) / V; f = '[' + ion + '] = (' + m(n0) + ' − ' + m(nt) + ') mmol / ' + vm + ' = ' + sup(c) + ' M<br>' + ex(c, acidX); ap = lg(c, acidX); t = X('남은 ' + ion + '가 줄어드는 중', 'Remaining ' + ion + ' is shrinking'); }
      else {
        t = X('완충 구간: pH가 잘 변하지 않아요', 'Buffer region: pH resists change'); d = X('약한 산과 염기 짝(' + (acidX ? 'CH₃COOH와 CH₃COO⁻' : 'NH₃와 NH₄⁺') + ')이 함께 있어서, 들어온 ' + oion + '를 받아 내며 pH를 지켜요.', 'A weak acid–base pair (' + (acidX ? 'CH₃COOH and CH₃COO⁻' : 'NH₃ and NH₄⁺') + ') is present and absorbs the incoming ' + oion + ', holding pH steady.');
        f = acidX ? hh(true, nt, n0 - nt) : hh(false, n0 - nt, nt);
        if (half) { t = X('반당량점: pH = pKa', 'Half-equivalence point: pH = pKa'); d = X('딱 절반이 반응해 짝을 이루는 두 물질의 양이 같아요. log 1 = 0이므로 pH가 곧 pKa입니다. 완충 작용이 가장 강한 지점이고, 실험으로 pKa를 구하는 방법이기도 해요.', 'Half has reacted, so the two partners are equal. Since log 1 = 0, pH equals pKa. Buffering is strongest here, and this is how pKa is measured.'); }
      }
      if (near) { q = Math.abs(C.at(e, v + DROP).pH - S.pH); t = X('당량점이 코앞이에요', 'Equivalence is very close'); d = X('남은 ' + jo(xn, '이','가') + ' 거의 없어서 한 방울에도 pH가 크게 뛰어요. 다음 한 방울이면 ' + f2(q) + '만큼 변합니다. 천천히 떨어뜨리세요.', 'Almost no ' + xn + ' is left, so each drop moves pH a lot: the next one shifts it by ' + f2(q) + '. Go slowly.'); }
    } else {
      if (ts) { c = (nt - n0) / V; t = X('당량점을 지났어요: ' + oion + '가 남아요', 'Past equivalence: ' + oion + ' in excess'); d = X('반응할 ' + jo(xn, '이','가') + ' 없어서 넣는 ' + jo(tn, '이','가') + ' 그대로 쌓여요. pH는 뷰렛 속 용액의 pH(' + f2(tpH) + ')에 점점 가까워집니다.', 'No ' + xn + ' is left to react, so added ' + tn + ' simply builds up. pH creeps toward that of the burette solution (' + f2(tpH) + ').'); f = '[' + oion + '] = (' + m(nt) + ' − ' + m(n0) + ') mmol / ' + vm + ' = ' + sup(c) + ' M<br>' + ex(c, !acidX); ap = lg(c, !acidX); }
      else { t = X('당량점을 지났어요: 다시 완충 용액', 'Past equivalence: a buffer again'); d = X('넣는 ' + jo(tn, '이','가') + ' 약해서 대부분 분자로 남고, 이미 생긴 ' + (acidX ? 'NH₄⁺' : 'CH₃COO⁻') + '와 짝을 이뤄요. 그래서 pH가 ' + f2(acidX ? pKn : pKa) + ' 근처에서 완만해집니다.', 'The added ' + tn + ' is weak, stays mostly as molecules and pairs with the ' + (acidX ? 'NH₄⁺' : 'CH₃COO⁻') + ' already formed. So pH levels off near ' + f2(acidX ? pKn : pKa) + '.'); f = acidX ? hh(false, nt - n0, n0) : hh(true, n0, nt - n0); }
    }
    var off = eq && Math.abs(r - 1) > 2e-5, qs = off && C.at(e, veq).pH; // 당량점이 방울과 방울 사이에 있을 때
    if (off) { t = X('당량점에 가장 가까운 방울이에요', 'This is the drop closest to equivalence'); d = X('정확한 당량점은 ' + short(veq, CAP) + '인데 한 방울이 ' + short(DROP, CAP) + '라서 딱 맞출 수 없어요. 그래서 지금 pH는 ' + f2(S.pH) + '이고, 당량점의 이론값은 ' + f2(qs) + '이에요. ', 'Exact equivalence is ' + short(veq, CAP) + ', but one drop is ' + short(DROP, CAP) + ', so it cannot be hit exactly: pH is now ' + f2(S.pH) + ', while the theoretical value is ' + f2(qs) + '. ') + (e.acid === 's' && e.base === 's' ? '' : d); }
    // 근사식이 잘 맞지 않는 곳(당량점 바로 옆 등)에서는 식을 숨기고 정확한 값만 보여 준다
    var good = f && ap !== null && Math.abs(ap - S.pH) < .06;
    $('st').textContent = t; $('tx').textContent = d;
    $('fx').innerHTML = off ? X('당량점의 이론값: ', 'At exact equivalence: ') + f + ' → <b>pH ' + f2(qs) + '</b><br>' + X('지금 방울에서: pH ', 'At this drop: pH ') + f2(S.pH) : good ? f + (/pH ≈ 7 \+|= √Kw/.test(f) || /√\(/.test(f) || /log/.test(f) ? ' → ' : ' ') + '<b>pH ' + f2(ap) + '</b><br>' + X('정확한 계산: pH ', 'Exact solution: pH ') + f2(S.pH)
      : X('여기서는 약산·약염기나 물의 이온화까지 함께 따져야 해서 간단한 식이 잘 맞지 않아요.<br>정확한 계산: <b>pH ', 'Ionisation of the weak acid or base, or of water itself, matters here, so the simple formula is off.<br>Exact solution: <b>pH ') + f2(S.pH) + '</b>';
    $('rx').textContent = e.acid === 's' ? (e.base === 's' ? 'H⁺ + OH⁻ → H₂O' : 'H⁺ + NH₃ → NH₄⁺') : (e.base === 's' ? 'CH₃COOH + OH⁻ → CH₃COO⁻ + H₂O' : 'CH₃COOH + NH₃ ⇌ CH₃COO⁻ + NH₄⁺');
  }

  /* ───────── 그래프 ───────── */
  var G = {};
  function graph() {
    var g = $('gr'), W = g.clientWidth, H = 290; if (!W) return;
    var l = 30, r = 12, t = 12, b = 38, xm = nmax * DROP, x = function (v) { return l + (W - l - r) * v / xm; }, p0 = Math.min(S.pH, tpH, curve[0][1]) < 0 ? -1 : 0, p1 = Math.max(S.pH, tpH, curve[0][1]) > 14 ? 15 : 14, UN = unit(CAP), y = function (p) { return t + (H - t - b) * (1 - (p - p0) / (p1 - p0)); }, h = '', i, I = C.IND[ind], v = vol();
    var line = function (a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join(''); };
    G = { x: x, y: y, l: l, r: r, W: W, H: H, xm: xm };
    h += '<defs><linearGradient id="ig" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + css(ind, 'a') + '"/><stop offset="1" stop-color="' + css(ind, 'b') + '"/></linearGradient></defs>';
    h += '<rect x="' + l + '" width="' + (W - l - r) + '" y="' + y(I.hi) + '" height="' + (y(I.lo) - y(I.hi)) + '" fill="url(#ig)" opacity=".38"/>';
    for (i = 0; i <= 14; i += 2) h += '<path d="M' + l + ' ' + y(i) + 'H' + (W - r) + '" stroke="rgba(240,215,235,' + (i ? .1 : .4) + ')"/><text x="' + (l - 7) + '" y="' + (y(i) + 4) + '" text-anchor="end">' + i + '</text>';
    var st = (xm > 30 * U ? 10 : 5) * U; for (i = 0; i * st <= xm * 1.0001; i++) h += '<text x="' + x(i * st) + '" y="' + (H - b + 17) + '" text-anchor="middle">' + +(i * st * UN[0]).toPrecision(4) + '</text>';
    h += '<text x="' + (W - r) + '" y="' + (H - 4) + '" text-anchor="end">' + X('넣은 ' + tName(e) + ' 부피 (' + UN[1] + ')', tName(e) + ' added (' + UN[1] + ')') + '</text><text x="' + (l + 5) + '" y="' + (t + 9) + '">pH</text>';
    if (mode === 'all') { var me = idx(); for (i = 0; i < 8; i++) if (i !== me) h += '<path d="' + line(sample(exp(i))) + '" fill="none" stroke="' + (i === hi ? '#fff' : '#8a7787') + '" stroke-width="' + (i === hi ? 2.5 : 1.3) + '"/>'; }
    if (mode !== 'live') h += '<path d="' + line(curve) + '" fill="none" stroke="#ff8fc0" stroke-width="2" ' + (mode === 'ghost' ? 'stroke-dasharray="4 5" opacity=".75"' : 'opacity=".75"') + '/>';
    var pass = got >= Math.round(veq / DROP), shown = mode !== 'live' || pass, qp = C.at(e, veq).pH, xs = (e.dir === 'ab' ? e.acid : e.base) === 's';
    if (shown && veq <= xm) {
      var up = e.dir === 'ab';
      h += '<path d="M' + x(veq) + ' ' + t + 'V' + (H - b) + '" stroke="#f7eff5" stroke-dasharray="2 4" opacity=".6"/><circle cx="' + x(veq) + '" cy="' + y(qp) + '" r="4.5" fill="#1e1520" stroke="#fff" stroke-width="2"/>';
      h += '<text class="hl" x="' + (x(veq) + 10) + '" y="' + (up ? y(1.7) : y(12.6)) + '">' + X('당량점 ', 'Equivalence ') + fv(veq) + '</text><text class="hl" x="' + (x(veq) + 10) + '" y="' + (up ? y(.6) : y(11.5)) + '">pH ' + f2(qp) + '</text>';
    }
    if (!xs && (mode === 'ghost' || (mode === 'live' && v >= veq / 2))) { var hp = C.at(e, veq / 2).pH; h += '<circle cx="' + x(veq / 2) + '" cy="' + y(hp) + '" r="4" fill="#1e1520" stroke="#fff" stroke-width="2"/><text class="hl" x="' + x(veq / 2) + '" y="' + (y(hp) + (e.dir === 'ab' ? 21 : -12)) + '" text-anchor="middle">' + X('반당량점 ', 'Half-eq. ') + f2(hp) + '</text>'; }
    var tr = curve.filter(function (p) { return p[0] < v; }); tr.push([v, S.pH]);
    h += '<path d="' + line(tr) + '" fill="none" stroke="#ff8fc0" stroke-width="3" stroke-linejoin="round"/><circle cx="' + x(v) + '" cy="' + y(S.pH) + '" r="6" fill="#ff8fc0" stroke="#1e1520" stroke-width="2"/><g id="cur"></g>';
    g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.innerHTML = h;
    g.setAttribute('aria-label', X('적정 곡선. ', 'Titration curve. ') + tName(e) + ' ' + fv(v) + ', pH ' + f2(S.pH));
    if (mode === 'all') $('gr').insertAdjacentHTML('beforeend', '<text x="' + (W - r - 4) + '" y="' + y(13.35) + '" text-anchor="end">' + (hi >= 0 ? (hi + 1) + '. ' + xName(exp(hi)) + ' + ' + tName(exp(hi)) : X('회색: 나머지 7가지', 'Grey: the other seven')) + '</text>');
  }
  $('gr').addEventListener('pointermove', function (ev) {
    var b = this.getBoundingClientRect(), v = (ev.clientX - b.left - G.l) / (G.W - G.l - G.r) * G.xm, m = mode === 'live' ? vol() : G.xm, tip = $('tip'), c = $('cur');
    if (v < 0 || v > m + G.xm * .03 || !c) { tip.hidden = true; if (c) c.innerHTML = ''; return; }
    v = Math.min(m, Math.round(v / DROP) * DROP); var p = C.at(e, v).pH, X0 = G.x(v);
    c.innerHTML = '<path d="M' + X0 + ' 12V' + (G.H - 38) + '" stroke="#fff" opacity=".5"/><circle cx="' + X0 + '" cy="' + G.y(p) + '" r="4" fill="#fff"/>';
    tip.hidden = false; tip.textContent = fv(v) + ' · pH ' + f2(p); tip.style.left = Math.max(0, Math.min(G.W - tip.offsetWidth, X0 - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(0, G.y(p) - 40) + 'px';
  });
  $('gr').addEventListener('pointerleave', function () { $('tip').hidden = true; var c = $('cur'); if (c) c.innerHTML = ''; });
  function log() {
    if (!$('dl').open) return; var q = unit(CAP), d = dec(DROP * q[0]), h = '<table><tr><th>' + tName(e) + ' (' + q[1] + ')</th><th>pH</th></tr>', n = got, a = [], i, k0 = Math.round(veq / DROP);
    for (i = 0; i <= n; i += 20) a.push(i);
    [-10, -2, -1, 0, 1, 2, 10].forEach(function (z) { z += k0; if (z > 0 && z <= n) a.push(z); }); a.push(n); // 방울 수로 세어 반올림으로 줄이 겹치지 않게 한다
    a = a.filter(function (z, i, s) { return s.indexOf(z) === i; }).sort(function (p, q) { return p - q; });
    $('log').innerHTML = h + a.map(function (z) { return '<tr><td>' + (z * DROP * q[0]).toFixed(d) + '</td><td>' + f2(C.at(e, z * DROP).pH) + '</td></tr>'; }).join('') + '</table>';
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
    h += '<span style="color:var(--soft)">' + X('입자 1개 = ' + +(e.Cx * e.Vx / 10).toPrecision(2) + ' mmol. 물 분자와 이보다 적은 이온은 그리지 않았어요.', '1 particle = ' + +(e.Cx * e.Vx / 10).toPrecision(2) + ' mmol. Water and scarcer ions are not drawn.') + '</span>';
    if ($('leg').innerHTML !== h) $('leg').innerHTML = h;
    $('ions').setAttribute('aria-label', Object.keys(o).map(function (k) { return KIND[k][0] + ' ' + o[k]; }).join(', '));
  }
  function fitCv(c) { var d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return { d: d, w: w, h: h }; }
  function drawIons(dt) {
    var z = fitCv($('ions')); if (!z.w) return; ix.setTransform(z.d, 0, 0, z.d, 0, 0); ix.clearRect(0, 0, z.w, z.h); ix.textAlign = 'center'; ix.textBaseline = 'middle';
    ions.forEach(function (p) {
      var big = p.k === 'HA' || p.k === 'A', R = big ? 13 : 10; p.g = Math.min(1, p.g + dt * 4);
      p.x += p.vx * dt * 22 / z.w; p.y += p.vy * dt * 22 / z.h; if (p.x < 0 || p.x > 1) { p.vx = -p.vx; p.x = Math.max(0, Math.min(1, p.x)); } if (p.y < 0 || p.y > 1) { p.vy = -p.vy; p.y = Math.max(0, Math.min(1, p.y)); }
      var x = 16 + p.x * (z.w - 32), y = 16 + p.y * (z.h - 32); var q = ix.createRadialGradient(x - R * .35, y - R * .4, 0, x, y, Math.max(.1, R * p.g)); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(.35, 'rgba(255,255,255,.12)'); q.addColorStop(.7, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.42)'); ix.fillStyle = KIND[p.k][1]; ix.beginPath(); ix.arc(x, y, R * p.g, 0, 7); ix.fill(); ix.fillStyle = q; ix.fill();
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
  /* 실험실 배경(흐린 창문, 선반, 시약병)과 실험대 상판. 작은 그림을 늘려서 초점이 나간 것처럼 보이게 한다 */
  function room(W, H, ty) { var id = 'room' + W + 'x' + H; if (room.k === id) return room.c; room.k = id; return room.c = E.buf(W, H, function (c) {
    var sm = E.buf(Math.ceil(W / 14), Math.ceil(H / 14), function (b) { b.scale(1 / 14, 1 / 14); var q = E.rnd(5), g = b.createLinearGradient(0, 0, 0, ty), i, k, X0, u = Math.max(1, H / 620); g.addColorStop(0, '#cfc4d2'); g.addColorStop(1, '#f1e9ef'); b.fillStyle = g; b.fillRect(0, 0, W, H);
      b.fillStyle = '#fbfdff'; for (i = 0; i < 2; i++) b.fillRect(W * .62 + i * 118 * u, -10, 100 * u, ty * .6); b.fillStyle = '#cfe6f2'; for (i = 0; i < 2; i++) b.fillRect(W * .62 + i * 118 * u, ty * .34, 100 * u, ty * .26);
      [.42, .74].forEach(function (y, r) { var x1 = r ? W : W * .55; b.fillStyle = '#9d8698'; b.fillRect(-10, ty * y, x1 * (r ? 1.1 : 1), 11 * u); for (X0 = 8; X0 < x1 - 30 * u; X0 += (34 + q() * 34) * u) { var w = (18 + q() * 16) * u, h = (40 + q() * 46) * u; if (q() < .18) continue; b.fillStyle = ['#8a5436', '#7fa9c9', '#d8698f', '#e0b45a', '#6fae9c', '#ece6ee', '#8d78b8'][q() * 7 | 0]; b.fillRect(X0, ty * y - h, w, h); b.fillRect(X0 + w * .3, ty * y - h - 9 * u, w * .4, 10 * u); b.fillStyle = 'rgba(255,255,255,.55)'; b.fillRect(X0 + w * .15, ty * y - h * .6, w * .7, h * .3); } }); });
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(sm, 0, 0, W, H); var g = c.createLinearGradient(0, 0, 0, ty); g.addColorStop(0, 'rgba(244,238,243,.62)'); g.addColorStop(1, 'rgba(250,245,248,.46)'); c.fillStyle = g; c.fillRect(0, 0, W, ty); E.glow(c, W * .84, ty * .2, Math.max(W, H) * .55, [255, 250, 240], .75);
    g = c.createLinearGradient(0, ty, 0, H); g.addColorStop(0, '#8d7486'); g.addColorStop(.12, '#6b5364'); g.addColorStop(1, '#40303d'); c.fillStyle = g; c.fillRect(0, ty, W, H - ty); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, ty, W, 1.5); E.shade(c, W, H, .16); }); }
  function tube(a, b, m, c0) { var g = lx.createLinearGradient(a, 0, b, 0); m.forEach(function (q) { g.addColorStop(q[0], q[1]); }); return g; }
  function soft(cx, cy, rx, ry, a) { var x = lx, g; x.save(); x.translate(cx, cy); x.scale(1, ry / rx); g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(25,10,24,' + a + ')'); g.addColorStop(.6, 'rgba(25,10,24,' + a * .45 + ')'); g.addColorStop(1, 'rgba(25,10,24,0)'); x.fillStyle = g; x.fillRect(-rx, -rx, 2 * rx, 2 * rx); x.restore(); }
  function lab(dt) {
    var z = fitCv($('lab')), s = Math.min(z.w / 480, z.h / 716), ox = (z.w - 480 * s) / 2, oy = (z.h - 716 * s), x = lx, g, i, y, w = still.matches ? 0 : tm, FT = '"IBM Plex Sans KR",sans-serif', chrome = [[0, '#5d5964'], [.22, '#e9e7ec'], [.38, '#ffffff'], [.62, '#9d98a4'], [.85, '#6a6571'], [1, '#aaa5b1']]; if (!z.w) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(room($('lab').width, $('lab').height, (oy + 668 * s) * z.d), 0, 0);
    x.setTransform(z.d * s, 0, 0, z.d * s, z.d * ox, z.d * oy); x.lineCap = 'round'; x.lineJoin = 'round';
    var top = level(S.V / F), col = C.color(ind, S.pH), W = hw(top), tint = col[3] > .05;
    // 그림자
    soft(76, 670, 62, 9, .6); soft(CX, 670, 132, 11, .6); soft(425, 670, 66, 9, .6); soft(360, 670, 60, 8, .5);
    // 받침대
    g = x.createLinearGradient(0, 656, 0, 668); g.addColorStop(0, '#6b5c69'); g.addColorStop(1, '#2e242d'); x.fillStyle = g; rr(314, 656, 76, 12, 4); x.fill(); x.fillStyle = 'rgba(255,255,255,.3)'; rr(317, 657, 70, 1.6, 1); x.fill();
    x.fillStyle = tube(348, 358, chrome); rr(348, 18, 10, 640, 5); x.fill();
    g = x.createLinearGradient(0, 195, 0, 205); chrome.forEach(function (q) { g.addColorStop(q[0], q[1]); }); x.fillStyle = g; x.fillRect(254, 195, 98, 10);
    [[342, 187, 22, 26], [220, 189, 40, 22]].forEach(function (q) { g = x.createLinearGradient(0, q[1], 0, q[1] + q[3]); g.addColorStop(0, '#75666f'); g.addColorStop(.3, '#4a3d49'); g.addColorStop(1, '#251c25'); x.fillStyle = g; rr(q[0], q[1], q[2], q[3], 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; rr(q[0] + 2, q[1] + 1.5, q[2] - 4, 2, 1); x.fill(); }); x.fillStyle = tube(364, 376, chrome); rr(364, 195, 12, 10, 3); x.fill();
    // 시약병(뷰렛 용액): 갈색 유리
    g = tube(38, 114, [[0, '#2b1108'], [.14, '#8d4f2c'], [.3, '#6a3219'], [.7, '#4a2110'], [.92, '#7c4223'], [1, '#26100a']]); x.fillStyle = g; x.beginPath(); x.moveTo(60, 552); x.lineTo(92, 552); x.lineTo(92, 562); x.bezierCurveTo(94, 574, 114, 572, 114, 590); x.lineTo(114, 658); x.quadraticCurveTo(114, 668, 104, 668); x.lineTo(48, 668); x.quadraticCurveTo(38, 668, 38, 658); x.lineTo(38, 590); x.bezierCurveTo(38, 572, 58, 574, 60, 562); x.closePath(); x.fill();
    x.fillStyle = 'rgba(20,6,2,.35)'; x.fillRect(41, 584, 70, 80); x.fillStyle = tube(56, 96, [[0, '#17121a'], [.25, '#5d5562'], [.5, '#2f2833'], [1, '#120d14']]); rr(56, 534, 40, 20, 4); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; for (i = 60; i < 95; i += 4) { x.beginPath(); x.moveTo(i, 537); x.lineTo(i, 551); x.stroke(); }
    x.fillStyle = tube(38, 114, [[0, '#b9aeb6'], [.16, '#fffdfe'], [.7, '#f4eef2'], [1, '#a79aa4']]); x.fillRect(38, 597, 76, 44); x.fillStyle = '#d6336c'; x.fillRect(38, 597, 76, 3.5); x.textAlign = 'center'; x.fillStyle = '#2b1a29'; x.font = '600 15px ' + FT; x.fillText(tName(e), 76, 617); x.font = '13px ' + FT; x.fillText(cf(e.Ct) + ' M', 76, 634); x.fillStyle = 'rgba(255,255,255,.3)'; rr(45, 582, 5, 80, 3); x.fill();
    // 뷰렛: 0 mL 눈금 y=48, 50 mL 눈금 y=348
    var bu0 = unit(CAP), ly = 48 + out * .3, body = function () { x.beginPath(); x.moveTo(CX - 12, 26); x.lineTo(CX - 12, 370); x.lineTo(CX - 5, 382); x.lineTo(CX - 5, 404); x.lineTo(CX - 2.5, 436); x.lineTo(CX + 2.5, 436); x.lineTo(CX + 5, 404); x.lineTo(CX + 5, 382); x.lineTo(CX + 12, 370); x.lineTo(CX + 12, 26); };
    body(); x.fillStyle = 'rgba(255,255,255,.62)'; x.fill(); x.save(); body(); x.clip(); x.fillStyle = tube(CX - 12, CX + 12, [[0, 'rgba(70,130,175,.75)'], [.25, 'rgba(165,210,235,.6)'], [.6, 'rgba(120,175,212,.6)'], [1, 'rgba(60,115,160,.8)']]); x.fillRect(CX - 12, ly, 24, 440 - ly); x.restore();
    g = x.createLinearGradient(0, ly - 3, 0, ly + 3); g.addColorStop(0, '#3f7ba6'); g.addColorStop(1, '#b6dcf0'); x.fillStyle = g; x.beginPath(); x.ellipse(CX, ly, 11.5, 2.8, 0, 0, 7); x.fill();
    x.strokeStyle = '#4b3d49'; x.lineWidth = 1; x.font = '500 11px ' + FT; x.textAlign = 'right'; x.fillStyle = '#2f2030'; x.save(); x.shadowColor = 'rgba(255,255,255,.95)'; x.shadowBlur = 4;
    for (i = 0; i <= 50; i++) { y = 48 + i * 6; x.beginPath(); x.moveTo(CX - 12, y); x.lineTo(CX - 12 + (i % 10 ? i % 5 ? 6 : 9 : 14), y); x.stroke(); if (i % 10 === 0) x.fillText(+(i * U * bu0[0]).toPrecision(4), CX - 17, y + 4); } x.fillText(bu0[1], CX - 17, 36); x.restore();
    body(); x.strokeStyle = 'rgba(84,72,92,.8)'; x.lineWidth = 1.7; x.stroke(); x.fillStyle = 'rgba(255,255,255,.85)'; rr(CX + 5.5, 32, 2.6, 334, 1.3); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; rr(CX - 9.5, 32, 1.6, 334, .8); x.fill(); x.strokeStyle = 'rgba(84,72,92,.8)'; x.beginPath(); x.ellipse(CX, 26, 13, 2.6, 0, 0, 7); x.stroke();
    // 콕: 잠그면 가로, 열면 세로
    var rt = rate(), op = rt ? auto ? Math.sqrt(rt / 2.5) : +$('valve').value / 100 : 0;
    g = x.createLinearGradient(0, 384, 0, 402); g.addColorStop(0, '#fff'); g.addColorStop(1, '#bdb4c0'); x.fillStyle = g; rr(CX - 12, 384, 24, 18, 5); x.fill(); x.strokeStyle = 'rgba(84,72,92,.6)'; x.lineWidth = 1.2; x.stroke();
    x.save(); x.translate(CX, 393); x.rotate(op * Math.PI / 2); x.shadowColor = 'rgba(40,5,25,.45)'; x.shadowBlur = 5; x.shadowOffsetY = 2; g = x.createLinearGradient(0, -6, 0, 6); g.addColorStop(0, '#ff78a8'); g.addColorStop(.45, '#d6336c'); g.addColorStop(1, '#8c1440'); x.fillStyle = g; rr(-26, -5.5, 52, 11, 5.5); x.fill(); x.restore(); g = x.createRadialGradient(CX - 2, 391, 0, CX, 393, 6); g.addColorStop(0, '#fff'); g.addColorStop(1, '#a01a4c'); x.fillStyle = g; x.beginPath(); x.arc(CX, 393, 5, 0, 7); x.fill();
    // 교반기
    x.fillStyle = tube(CX - 100, CX + 100, chrome); rr(CX - 100, 620, 200, 11, 4); x.fill(); x.fillStyle = 'rgba(40,20,40,.28)'; x.beginPath(); x.ellipse(CX, 623, 84, 3, 0, 0, 7); x.fill();
    g = x.createLinearGradient(0, 630, 0, 668); g.addColorStop(0, '#fffdfe'); g.addColorStop(.7, '#ddd3db'); g.addColorStop(1, '#a89aa5'); x.fillStyle = g; rr(CX - 95, 630, 190, 38, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(CX - 92, 630, 184, 2.5);
    g = x.createRadialGradient(CX + 65, 645, 1, CX + 68, 649, 11); g.addColorStop(0, '#9a8d98'); g.addColorStop(1, '#2c222b'); x.fillStyle = g; x.beginPath(); x.arc(CX + 68, 649, 10, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(CX + 69, 648); x.lineTo(CX + 74, 643); x.stroke(); x.fillStyle = '#3ddc84'; x.beginPath(); x.arc(CX + 84, 659, 2, 0, 7); x.fill();
    x.fillStyle = '#4a3d49'; x.textAlign = 'left'; x.font = '12.5px ' + FT; x.fillText(xName(e) + ' ' + cf(e.Cx) + ' M, ' + +e.Vx.toPrecision(3) + ' mL', CX - 84, 654);
    // 플라스크 뒤쪽 유리
    flaskPath(462); x.closePath(); x.fillStyle = tube(CX - 86, CX + 86, [[0, 'rgba(130,120,150,.3)'], [.16, 'rgba(255,255,255,.28)'], [.5, 'rgba(255,255,255,.1)'], [.84, 'rgba(255,255,255,.26)'], [1, 'rgba(110,100,130,.34)']]); x.fill();
    // 흐름
    if (rt >= .6 && out < nmax && (!auto || out < Math.round(veq / DROP))) { x.strokeStyle = 'rgba(95,150,195,.85)'; x.lineWidth = 2.8; x.beginPath(); x.moveTo(CX, 436); x.lineTo(CX, top); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = .9; x.stroke(); }
    drops.forEach(function (d) { var yy = 440 + 900 * d.t * d.t, q = x.createRadialGradient(CX - 1.2, yy - 1, .2, CX, yy, 4); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#9ccbe8'); q.addColorStop(1, '#3f7ba6'); x.fillStyle = q; x.beginPath(); x.arc(CX, yy, 3.5, 0, 7); x.moveTo(CX - 2.6, yy - 2); x.lineTo(CX, yy - 9); x.lineTo(CX + 2.6, yy - 2); x.fill(); });
    // 용액
    x.save(); flaskPath(top); x.closePath(); x.fillStyle = 'rgba(165,195,215,.4)'; x.fill(); x.fillStyle = rgba(col); x.fill(); x.clip();
    g = x.createLinearGradient(0, top, 0, 618); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(50,15,60,.2)'); x.fillStyle = g; x.fillRect(CX - 90, top, 180, 150); x.fillStyle = tube(CX - 88, CX + 88, [[0, 'rgba(40,20,60,.3)'], [.2, 'rgba(255,255,255,.1)'], [.75, 'rgba(255,255,255,0)'], [1, 'rgba(40,20,60,.34)']]); x.fillRect(CX - 90, top, 180, 150);
    var pc = C.color(ind, tpH);
    puffs.forEach(function (p) { p.t += dt; var u = p.t / p.life; if (u >= 1) return; for (var k = 0; k < 3; k++) { var R = (8 + 30 * u) * p.z * (1 - k * .22), a = p.a + w * 3 + k * 2.1, px = CX + Math.cos(a) * (16 + k * 7) * u, py = top + 8 + 34 * u + Math.sin(a) * 7 * k * u, q = x.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, rgba(pc, (1 - u) * (k ? .6 : 1.05))); q.addColorStop(1, rgba(pc, 0)); x.fillStyle = q; x.fillRect(px - R, py - R, 2 * R, 2 * R); } }); // 떨어진 자리에서 소용돌이치며 퍼지는 색
    puffs = puffs.filter(function (p) { return p.t < p.life; });
    x.lineWidth = 1.8; for (i = 0; i < 4; i++) { var yy = top + 12 + i * (600 - top) / 4, a0 = w * 5 + i * 1.7; x.strokeStyle = 'rgba(255,255,255,' + (.16 + .2 * (i % 2)) + ')'; x.beginPath(); x.ellipse(CX, yy, hw(yy) * (.72 - .12 * i), 5.5, 0, a0, a0 + 2.1); x.stroke(); }
    for (i = 0; i < 9; i++) { var bu = (w * .22 + i * .37) % 1, by = 612 - bu * (612 - top), bx = CX + Math.sin(i * 2.4 + w * .8) * hw(by) * .6; x.strokeStyle = 'rgba(255,255,255,' + .5 * (1 - bu) + ')'; x.lineWidth = .9; x.beginPath(); x.arc(bx, by, 1.2 + i % 3 * .6, 0, 7); x.stroke(); }
    x.restore();
    g = x.createLinearGradient(CX - W, 0, CX + W, 0); g.addColorStop(0, tint ? rgba(col, .75) : 'rgba(125,165,195,.55)'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, tint ? rgba(col, .95) : 'rgba(130,170,200,.6)'); x.fillStyle = g; x.beginPath(); x.ellipse(CX, top, W - 1, Math.max(3, W * .09), 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.1; x.stroke();
    x.save(); x.translate(CX, 614); x.scale(Math.max(.25, Math.abs(Math.cos(w * 11))), 1); g = x.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, '#fff'); g.addColorStop(1, '#b9adb7'); x.fillStyle = g; rr(-20, -4, 40, 8, 4); x.fill(); x.restore();
    // pH 전극과 미터
    x.strokeStyle = '#241b25'; x.lineWidth = 3.6; x.beginPath(); x.moveTo(256, 424); x.bezierCurveTo(262, 380, 420, 400, 424, 596); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 1; x.stroke();
    x.strokeStyle = '#3b303c'; x.lineWidth = 8; x.beginPath(); x.moveTo(256, 428); x.lineTo(260.5, 476); x.stroke(); x.strokeStyle = 'rgba(95,110,130,.75)'; x.lineWidth = 7; x.beginPath(); x.moveTo(260.5, 478); x.lineTo(270, 588); x.stroke(); x.strokeStyle = 'rgba(222,236,246,.9)'; x.lineWidth = 4.6; x.stroke(); x.strokeStyle = 'rgba(190,150,90,.9)'; x.lineWidth = 1.2; x.stroke(); g = x.createRadialGradient(269, 591, 0, 270.5, 593, 5.5); g.addColorStop(0, '#fff'); g.addColorStop(1, '#9fb9c9'); x.fillStyle = g; x.beginPath(); x.arc(270.5, 593, 5.2, 0, 7); x.fill();
    g = x.createLinearGradient(0, 596, 0, 668); g.addColorStop(0, '#5a4b5a'); g.addColorStop(.1, '#3d313d'); g.addColorStop(1, '#1f171f'); x.fillStyle = g; rr(380, 596, 90, 72, 9); x.fill(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.stroke(); g = x.createLinearGradient(0, 604, 0, 640); g.addColorStop(0, '#a9d9b4'); g.addColorStop(1, '#dff6df'); x.fillStyle = g; rr(388, 604, 74, 36, 4); x.fill(); x.fillStyle = 'rgba(0,30,10,.22)'; x.fillRect(388, 604, 74, 2.5); x.fillStyle = '#12251a'; x.textAlign = 'center'; x.font = '600 23px ' + FT; x.fillText(f2(S.pH), 425, 630); x.fillStyle = '#e9dfe7'; x.font = '12px ' + FT; x.fillText(X('pH 미터', 'pH meter'), 425, 657); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(440, 604); x.lineTo(462, 604); x.lineTo(462, 622); x.closePath(); x.fill();
    // 플라스크 앞쪽 유리
    flaskPath(462); x.strokeStyle = 'rgba(86,74,96,.85)'; x.lineWidth = 2.6; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; x.strokeStyle = 'rgba(86,74,96,.85)'; x.lineWidth = 2; x.beginPath(); x.ellipse(CX, 462, 29, 4.8, 0, 0, 7); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(CX, 462.6, 27, 3.8, 0, .3, 2.4); x.stroke();
    x.save(); x.globalAlpha = .85; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(CX - 35, 522); x.lineTo(CX - 69, 594); x.stroke(); x.lineWidth = 2; x.beginPath(); x.moveTo(CX - 20, 470); x.lineTo(CX - 20, 492); x.moveTo(CX + 42, 540); x.lineTo(CX + 66, 590); x.stroke(); x.globalAlpha = .3; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(CX - 18, 524); x.lineTo(CX - 4, 524); x.lineTo(CX - 22, 600); x.lineTo(CX - 48, 600); x.closePath(); x.fill(); x.restore();
    x.strokeStyle = 'rgba(86,74,96,.5)'; x.fillStyle = 'rgba(70,58,80,.75)'; x.font = '500 11px ' + FT; x.textAlign = 'left'; x.lineWidth = 1; y = level(50); x.beginPath(); x.moveTo(CX - hw(y) + 4, y); x.lineTo(CX - hw(y) + 12, y); x.stroke(); x.fillText(short(50 * F), CX - hw(y) + 15, y + 4);
    // 상판에 비친 모습과 용액의 빛깔
    if (tint) { x.save(); x.translate(CX, 682); x.scale(1, .16); g = x.createRadialGradient(0, 0, 0, 0, 0, 120); g.addColorStop(0, rgba(col, .6)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(-120, -120, 240, 240); x.restore(); }
    var cv = $('lab'), T = Math.round((oy + 668 * s) * z.d), n = Math.min(cv.height - T, T); if (n > 4) { x.setTransform(1, 0, 0, -1, 0, 2 * T); x.globalAlpha = .17; x.drawImage(cv, 0, T - n, cv.width, n, 0, T - n, cv.width, n); x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0); }
  }

  /* ───────── 갱신과 시간 ───────── */
  function update() {
    var v = vol(); S = C.at(e, v);
    $('rP').textContent = 'pH ' + f2(S.pH); $('rV').textContent = X('넣은 ' + tName(e) + ' ', tName(e) + ' added ') + fv(v); $('rT').textContent = X('전체 ', 'Total ') + fv(S.V, e.Vx + CAP);
    $('lab').setAttribute('aria-label', X('뷰렛과 플라스크. ', 'Burette and flask. ') + $('rP').textContent + ', ' + $('rV').textContent);
    if (got >= Math.round(veq / DROP) && !done[idx()]) { done[idx()] = 1; put('chem-done', JSON.stringify(done)); controls(); }
    graph(); explain(); particles(); log(); valveText(); buttons();
  }
  var last = 0;
  function tick(n) {
    requestAnimationFrame(tick); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; tm += dt;
    var r = rate(), ch = false, k;
    if (r) {
      carry += r * dt / .05; k = Math.floor(carry); carry -= k; k = Math.min(k, nmax - out); if (auto) k = Math.min(k, Math.round(veq / DROP) - out);
      if (k > 0) { if (r >= .6) { out += k; got += k; ch = true; if (Math.random() < .35) puff(1.3); } else release(k); }
      if (auto && out >= Math.round(veq / DROP)) { auto = false; valveText(); buttons(); }
      if (out >= nmax) { $('valve').value = 0; valveText(); buttons(); }
    }
    var end = level(S.V / F);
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
  if (typeof window !== 'undefined') window.__chem = { get: function () { return { v: vol(), pH: S.pH, idx: idx(), veq: veq, e: e, U: U, F: F, nmax: nmax, drop: DROP }; } }; // 점검용
})();
