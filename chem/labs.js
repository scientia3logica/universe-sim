/* 심화 실험 3가지 화면: 화학 전지(cell)·아이오딘 시계 반응(clock)·착이온 평형(eq). 계산은 labs-calc.js(LABC).
   실험마다 <main id="lab-…"> 하나를 쓰고, 언어가 바뀌면 글만 다시 만든다. 적정(app.js)과는 탭으로 바꾼다. 주소의 ?lab=cell|clock|eq 로 바로 열 수 있다. */
(function () {
  'use strict';
  var C = window.LABC, $ = function (i) { return document.getElementById(i); }, FONT = '"IBM Plex Sans KR",sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)');
  var P1 = '#e0609a', P2 = '#3d8ee8', P3 = '#c08418', SOFT = '#c9b8c6';
  function en() { return document.documentElement.lang === 'en'; }
  function X(k, e) { return en() ? e : k; }
  function f(x, n) { return (x < 0 && +x.toFixed(n) !== 0 ? '−' : '') + Math.abs(x).toFixed(n); }
  function sup(n) { return String(n).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }
  function sci(x, n) { if (!x) return '0'; var p = Math.floor(Math.log10(Math.abs(x)) + 1e-9); return p >= -2 && p < 4 ? f(x, Math.max(0, (n || 2) - p)) : f(x / Math.pow(10, p), n || 2) + '×10' + sup(p); }
  function M(c) { return c >= .1 ? f(c, 2) + ' M' : c >= 1e-3 ? sci(c * 1e3, 1) + ' mM' : c < 1e-6 ? '< 1 µM' : sci(c * 1e6, 1) + ' µM'; }

  /* ───────── 화면 부품 ───────── */
  function seg(g, items, cur) { return '<div class="seg" data-g="' + g + '">' + items.map(function (i) { return '<button type="button" data-v="' + i[0] + '" aria-pressed="' + (String(i[0]) === String(cur)) + '">' + i[1] + '</button>'; }).join('') + '</div>'; }
  function press(m, g, v) { m.querySelectorAll('[data-g="' + g + '"] button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(v)); }); }
  function slider(id, name, lo, hi, st) { return '<label class="sl"><span>' + name + '</span><output id="o-' + id + '"></output><input type="range" id="' + id + '" min="' + lo + '" max="' + hi + '" step="' + st + '"></label>'; }
  function lever(id, a, b, k, d) { return '<button type="button" class="lv" id="' + id + '" role="switch" aria-checked="false" style="--k:' + k + ';--d:' + d + '"><b>' + a + '</b><span class="slot"><i class="arm"></i></span><b>' + b + '</b></button>'; }
  function lay(p, ctl, flow, modes, cur, more) { // 세 칸 틀
    return '<section class="ctl">' + ctl + '</section><div class="mid"><div class="stage"><canvas class="lab" id="' + p + '-cv" role="img"></canvas><div class="read"><b id="' + p + '-r0"></b><span id="' + p + '-r1"></span><span id="' + p + '-r2"></span></div></div><div class="flow">' + flow + '</div></div>' +
      '<section class="rt"><h2>' + X('그래프', 'Graph') + '</h2>' + seg('mode', modes, cur) + '<div class="gwrap" id="' + p + '-gw"><svg class="gr" id="' + p + '-gr" role="img"></svg><div class="tip" id="' + p + '-tip" hidden></div></div><p class="hint" id="' + p + '-gn" style="margin:6px 0 0"></p><h2>' + X('지금 일어나는 일', 'What is happening') + '</h2><p class="st" id="' + p + '-st"></p><p class="tx" id="' + p + '-tx"></p><p class="fx" id="' + p + '-fx"></p>' + more + '</section>';
  }
  function how(t) { return '<details><summary>' + X('계산 방법과 한계', 'Method and limits') + '</summary>' + t.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</details>'; }
  function ticks(a, b, n) { var s = Math.pow(10, Math.floor(Math.log10((b - a) / n))), k = (b - a) / n / s, d = s * (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10), r = [], v; for (v = Math.ceil(a / d - 1e-9) * d; v <= b + d * 1e-6; v += d) r.push(Math.abs(v) < d * 1e-6 ? 0 : v); return { v: r, d: Math.max(0, -Math.floor(Math.log10(d) + 1e-9)) }; }
  /* 그래프: o = { x:[최소,최대], y:[..], xl, yl, lines:[{p:[[x,y]],c,w,dash,n(이름)}], dots:[{x,y,c,r}], extra(X,Y) , hov(x)→[글, y들] } */
  var charts = {};
  function chart(p, o) {
    var g = $(p + '-gr'), W = g.clientWidth, H = 290; if (!W) return; var l = 46, r = 12, t = 26, b = 40;
    var x = function (v) { return l + (W - l - r) * (v - o.x[0]) / (o.x[1] - o.x[0]); }, y = function (v) { return t + (H - t - b) * (1 - (v - o.y[0]) / (o.y[1] - o.y[0])); }, h = '', a;
    a = ticks(o.y[0], o.y[1], 5); a.v.forEach(function (v) { h += '<path d="M' + l + ' ' + y(v) + 'H' + (W - r) + '" stroke="rgba(240,215,235,.12)"/><text x="' + (l - 7) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + f(v, a.d) + '</text>'; });
    a = ticks(o.x[0], o.x[1], W < 380 ? 4 : 6); a.v.forEach(function (v) { h += '<text x="' + x(v) + '" y="' + (H - b + 17) + '" text-anchor="middle">' + f(v, a.d) + '</text>'; });
    h += '<path d="M' + l + ' ' + (H - b) + 'H' + (W - r) + '" stroke="rgba(240,215,235,.4)"/><text x="' + (W - r) + '" y="' + (H - 5) + '" text-anchor="end">' + o.xl + '</text><text x="4" y="13">' + o.yl + '</text>';
    if (o.extra) h += o.extra(x, y, W);
    (o.lines || []).forEach(function (s) { if (s.p.length > 1) h += '<path d="' + s.p.map(function (q, i) { return (i ? 'L' : 'M') + x(q[0]).toFixed(1) + ' ' + y(Math.max(o.y[0], Math.min(o.y[1], q[1]))).toFixed(1); }).join('') + '" fill="none" stroke="' + s.c + '" stroke-width="' + (s.w || 2.5) + '" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="4 5"' : '') + '/>'; });
    (o.dots || []).forEach(function (d) { h += '<circle cx="' + x(d.x) + '" cy="' + y(d.y) + '" r="' + (d.r || 5) + '" fill="' + d.c + '" stroke="#1e1520" stroke-width="2"/>'; });
    var nm = (o.lines || []).filter(function (s) { return s.n; }), lx = W - r; // 이름표는 위쪽 한 줄(범례)
    for (var i = nm.length - 1; i >= 0; i--) { var w = nm[i].n.length * 7.6 + (nm[i].n.match(/[가-힣]/g) || []).length * 4.5 + 26; lx -= w; h += '<path d="M' + lx + ' 9h13" stroke="' + nm[i].c + '" stroke-width="3"' + (nm[i].dash ? ' stroke-dasharray="4 3"' : '') + '/><text class="hl" x="' + (lx + 17) + '" y="13">' + nm[i].n + '</text>'; }
    h += '<g class="cur"></g>'; g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.innerHTML = h; g.setAttribute('aria-label', o.yl + ' / ' + o.xl); charts[p] = { o: o, x: x, y: y, l: l, r: r, W: W, H: H, t: t, b: b };
  }
  function hover(p) {
    var g = $(p + '-gr'), tip = $(p + '-tip'), off = function () { tip.hidden = true; var c = g.querySelector('.cur'); if (c) c.innerHTML = ''; };
    g.addEventListener('pointerleave', off);
    g.addEventListener('pointermove', function (ev) {
      var c = charts[p]; if (!c || !c.o.hov) return off(); var q = g.getBoundingClientRect(), v = c.o.x[0] + (ev.clientX - q.left - c.l) / (c.W - c.l - c.r) * (c.o.x[1] - c.o.x[0]);
      if (v < c.o.x[0] || v > c.o.x[1]) return off(); var z = c.o.hov(v); if (!z) return off();
      g.querySelector('.cur').innerHTML = '<path d="M' + c.x(z.x) + ' ' + c.t + 'V' + (c.H - c.b) + '" stroke="#fff" opacity=".45"/>'; tip.textContent = z.t; tip.hidden = false;
      tip.style.left = Math.max(0, Math.min(c.W - tip.offsetWidth, c.x(z.x) - tip.offsetWidth / 2)) + 'px'; tip.style.top = '30px';
    });
  }
  function near(a, v) { var b = null; a.forEach(function (q) { if (!b || Math.abs(q[0] - v) < Math.abs(b[0] - v)) b = q; }); return b; }
  function vals(a) { return '<dl class="vals">' + a.map(function (q) { return '<dt>' + q[0] + '</dt><dd>' + q[1] + '</dd>'; }).join('') + '</dl>'; }
  function table(head, rows) { return '<div class="tbl"><table><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; }
  function say(p, st, tx, fx) { [['st', st], ['tx', tx], ['fx', fx]].forEach(function (a) { var e = $(p + '-' + a[0]); if (e._h !== a[1]) { e._h = a[1]; e.innerHTML = a[1]; } }); }
  function read(p, a, b, c) { [a, b, c].forEach(function (t, i) { var e = $(p + '-r' + i); if (e.textContent !== t) e.textContent = t; }); $(p + '-cv').setAttribute('aria-label', [a, b, c].join(', ')); }

  /* ───────── 그림 공통 ───────── */
  var x, tm = 0; // 지금 그리는 캔버스
  function begin(p, W, H, bench) { // 가상 좌표 W×H 를 가운데에, 아래쪽을 맞춘다
    var c = $(p + '-cv'), d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return false;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); var s = Math.min(w / W, h / H), ox = (w - W * s) / 2, oy = (h - H * s) * .72, g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#d9cdd6'); g.addColorStop(1, '#f7f1f4'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6d5566'; x.fillRect(0, oy + bench * s, w, h); x.fillStyle = '#8b7083'; x.fillRect(0, oy + bench * s, w, 7 * s);
    x.setTransform(d * s, 0, 0, d * s, d * ox, d * oy); x.lineCap = x.lineJoin = 'round'; return true;
  }
  function rr(a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
  function txt(s, a, b, px, col, al, wt) { x.font = (wt || 500) + ' ' + px + 'px ' + FONT; x.textAlign = al || 'center'; x.fillStyle = col || '#2b1a29'; x.fillText(s, a, b); }
  function beaker(a, top, w, bot, lv, col) { // 비커: 왼쪽 a, 위 top, 너비 w, 바닥 bot, 수면 lv
    x.save(); rr(a, top, w, bot - top, [0, 0, 14, 14]); x.clip(); x.fillStyle = 'rgba(165,195,215,.35)'; x.fillRect(a, lv, w, bot - lv); x.fillStyle = col; x.fillRect(a, lv, w, bot - lv); x.restore();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(a + w / 2, lv, w / 2 - 1, 5, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(90,74,88,.8)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(a - 5, top - 3); x.lineTo(a, top + 3); x.lineTo(a, bot - 14); x.quadraticCurveTo(a, bot, a + 14, bot); x.lineTo(a + w - 14, bot); x.quadraticCurveTo(a + w, bot, a + w, bot - 14); x.lineTo(a + w, top); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 4; x.beginPath(); x.moveTo(a + 9, top + 16); x.lineTo(a + 9, bot - 24); x.stroke();
  }
  function box(a, b, w, h, big, small) { x.fillStyle = '#3a2f3b'; rr(a, b, w, h, 8); x.fill(); x.fillStyle = '#cfe3cf'; rr(a + 8, b + 8, w - 16, h - 34, 4); x.fill(); txt(big, a + w / 2, b + 8 + (h - 34) / 2 + 8, 22, '#1b2a1e', 'center', 600); txt(small, a + w / 2, b + h - 9, 12.5, '#e9dfe7'); }

  var LABS = {};

  /* ═════════ 1. 화학 전지 ═════════ */
  (function () {
    var p = 'cell', S, on = false, load = 20, sp = 600, mode = 'E', L = 'Zn', Rr = 'Cu', lL = -1, lR = -1, hist, dead, bulk = 0, ang = 0;
    var ION = { Zn: 'Zn²⁺', Fe: 'Fe²⁺', Ni: 'Ni²⁺', Pb: 'Pb²⁺', Cu: 'Cu²⁺', Ag: 'Ag⁺' }, MET = { Zn: ['#8d97a5', '#c4ccd6'], Fe: ['#565a60', '#8a9097'], Ni: ['#9b978a', '#d0ccbd'], Pb: ['#5a6272', '#858fa3'], Cu: ['#a34f22', '#e59a63'], Ag: ['#a9abb3', '#f2f3f7'] };
    var COL = { Cu: [40, 120, 220, .62], Ni: [50, 165, 95, .5], Fe: [150, 195, 130, .34] }, NAME = { Zn: ['아연', 'zinc'], Fe: ['철', 'iron'], Ni: ['니켈', 'nickel'], Pb: ['납', 'lead'], Cu: ['구리', 'copper'], Ag: ['은', 'silver'] };
    function nm(m) { return X(NAME[m][0] + '(' + m + ')', NAME[m][1] + ' (' + m + ')'); }
    function ga(m) { return nm(m) + (m === 'Cu' ? '가' : '이'); } // 조사: 구리가, 아연이
    function reset() { S = { L: L, R: Rr, cL: Math.pow(10, lL), cR: Math.pow(10, lR), mL: 20, mR: 20, q: 0, t: 0 }; hist = [[0, C.cell(S).emf]]; dead = false; upd(); }
    function hms(t) { return t < 60 ? f(t, 0) + X('초', ' s') : t < 3600 ? f(t / 60, 1) + X('분', ' min') : f(t / 3600, 1) + X('시간', ' h'); }
    function eq(m, red) { var n = C.METAL[m].n, e = (n > 1 ? n : '') + 'e⁻'; return red ? ION[m] + ' + ' + e + ' → ' + m : m + ' → ' + ION[m] + ' + ' + e; }
    function build(m) {
      var ms = Object.keys(C.METAL).map(function (k) { return [k, k]; });
      m.innerHTML = lay(p, '<h2>' + X('회로 레버', 'Circuit lever') + '</h2>' + lever(p + '-sw', X('열림<small>전압만 재기</small>', 'Open<small>measure voltage</small>'), X('닫힘<small>전류 흐름</small>', 'Closed<small>current flows</small>'), '#ffc24d', '#8a5200') +
        '<h2>' + X('왼쪽 전극', 'Left electrode') + '</h2>' + seg('L', ms, L) + '<div style="height:8px"></div>' + slider(p + '-cL', X('왼쪽 이온 농도', 'Left ion concentration'), -3, 0, .1) + '<h2>' + X('오른쪽 전극', 'Right electrode') + '</h2>' + seg('R', ms, Rr) + '<div style="height:8px"></div>' + slider(p + '-cR', X('오른쪽 이온 농도', 'Right ion concentration'), -3, 0, .1) +
        '<p class="hint">' + X('양쪽을 같은 금속으로 놓고 농도만 다르게 하면 <b>농도차 전지</b>가 돼요.', 'Use the same metal on both sides with different concentrations to make a <b>concentration cell</b>.') + '</p><h2>' + X('전구 저항', 'Bulb resistance') + '</h2>' + slider(p + '-load', X('저항', 'Resistance'), 5, 100, 5),
        '<div class="sl" style="margin:0"><span>' + X('시간 빠르기', 'Time speed') + '</span></div>' + seg('sp', [[60, '×60'], [600, '×600'], [3600, '×3600']], sp) + '<div class="row"><button type="button" id="' + p + '-dan">' + X('다니엘 전지', 'Daniell cell') + '</button><button type="button" id="' + p + '-con">' + X('농도차 전지', 'Concentration cell') + '</button><button type="button" id="' + p + '-rs">' + X('새 전지로', 'Fresh cell') + '</button></div>',
        [['E', X('기전력–시간', 'EMF–time')], ['N', X('네른스트', 'Nernst')], ['V', X('환원 전위', 'Potentials')]], mode, '<div id="' + p + '-v"></div>' +
        how([X('E = E° − (RT/NF) ln Q (25 °C)로 매 순간 기전력을 구하고, 옮겨 간 전하 Q = It를 패러데이 상수 96485 C/mol로 나눠 이온 농도와 전극 질량을 바꿉니다. 양쪽 용액은 100 mL, 전극은 20 g, 전지 안쪽 저항은 2 Ω입니다.', 'The EMF follows E = E° − (RT/NF) ln Q at 25 °C. Charge passed, It, divided by 96485 C/mol changes the ion concentrations and electrode masses. Each side has 100 mL and a 20 g electrode; internal resistance is 2 Ω.'),
          X('활동도 대신 농도를 썼고, 이온이 거의 없어지면 확산이 전류를 막는 효과를 간단히 넣었습니다. 전극 두께 변화와 전구 밝기는 알아보기 쉽게 과장했습니다.', 'Concentration replaces activity, and a simple diffusion limit caps the current when ions run low. Electrode thickness and bulb brightness are exaggerated.')]));
      $(p + '-cL').value = lL; $(p + '-cR').value = lR; $(p + '-load').value = load;
      $(p + '-cL').oninput = function () { lL = +this.value; reset(); }; $(p + '-cR').oninput = function () { lR = +this.value; reset(); }; $(p + '-load').oninput = function () { load = +this.value; upd(); };
      $(p + '-sw').onclick = function () { on = !on; upd(); };
      function preset(a, b, c, d) { L = a; Rr = b; lL = c; lR = d; press(m, 'L', L); press(m, 'R', Rr); $(p + '-cL').value = c; $(p + '-cR').value = d; reset(); }
      $(p + '-dan').onclick = function () { preset('Zn', 'Cu', 0, 0); }; $(p + '-con').onclick = function () { preset('Cu', 'Cu', -2, 0); }; $(p + '-rs').onclick = reset;
      if (S) upd();
    }
    function pick(g, v) { if (g === 'L') { L = v; reset(); } else if (g === 'R') { Rr = v; reset(); } else if (g === 'sp') sp = +v; else { mode = v; graph(); } }
    function I() { return on && !dead ? C.current(S, load) : 0; }
    function step(dt) {
      if (on && !dead && C.cell(S).emf > 5e-4) { dead = C.discharge(S, load, dt * sp); var z = hist[hist.length - 1]; if (S.t - z[0] > Math.max(30, S.t / 400)) hist.push([S.t, C.cell(S).emf]); upd(); }
      ang += dt * Math.min(1, I() * 14);
    }
    function graph() {
      var c = C.cell(S), gn = '';
      if (mode === 'E') {
        var u = S.t > 7200 ? 3600 : 60, pts = hist.concat([[S.t, c.emf]]).map(function (q) { return [q[0] / u, q[1]]; }), top = Math.max(.1, hist[0][1] * 1.15);
        chart(p, { x: [0, Math.max(S.t / u, u === 60 ? 30 : 2)], y: [0, top], xl: u === 60 ? X('흐른 시간 (분)', 'Time (min)') : X('흐른 시간 (시간)', 'Time (h)'), yl: X('기전력 E (V)', 'EMF E (V)'), lines: [{ p: pts, c: P1, w: 3 }], dots: [{ x: S.t / u, y: c.emf, c: P1, r: 6 }], hov: function (v) { var q = near(pts, v); return { x: q[0], t: f(q[0], 1) + (u === 60 ? X('분', ' min') : X('시간', ' h')) + ' · ' + f(q[1], 3) + ' V' }; } });
        gn = on ? '' : X('회로 레버를 닫으면 방전이 시작되고 그래프가 그려져요.', 'Close the circuit lever to start discharging and draw the graph.');
      } else if (mode === 'N') {
        var lq = Math.log10(c.Q), a = Math.min(-4, Math.floor(lq - 1)), b = Math.max(4, Math.ceil(lq + 1)), e = function (z) { return c.E0 - .05916 / c.N * z; }, y0 = Math.min(e(a), e(b)), y1 = Math.max(e(a), e(b)), pad = (y1 - y0) * .25;
        chart(p, { x: [a, b], y: [y0 - pad, y1 + pad], xl: 'log Q', yl: 'E (V)', lines: [{ p: [[a, e(a)], [b, e(b)]], c: P2 }], dots: [{ x: lq, y: c.emf, c: P1, r: 7 }], extra: function (q, r) { return '<path d="M' + q(0) + ' ' + r(y0 - pad) + 'V' + r(y1 + pad) + '" stroke="#fff" opacity=".35" stroke-dasharray="2 4"/><text class="hl" x="' + (q(0) + 6) + '" y="' + (r(e(0)) - 8) + '">E° = ' + f(c.E0, 3) + ' V</text>'; }, hov: function (v) { return { x: v, t: 'log Q ' + f(v, 1) + ' · E ' + f(e(v), 3) + ' V' }; } });
        gn = X('직선의 기울기는 −0.0592/' + c.N + ' V예요. 분홍 점이 지금 전지예요.', 'The slope is −0.0592/' + c.N + ' V. The pink dot is your cell now.');
      } else {
        var ks = Object.keys(C.METAL), hi = C.METAL[c.cat].E, lo = C.METAL[c.an].E;
        chart(p, { x: [0, 1], y: [-1, 1], xl: '', yl: X('표준 환원 전위 E° (V)', 'Standard reduction potential E° (V)'), extra: function (q, r, W) {
          return '<rect x="' + (q(0) - 8) + '" y="252" width="' + W + '" height="20" fill="#1e1520"/>' + ks.map(function (k) { var s = k === c.cat || k === c.an; return '<path d="M' + q(.12) + ' ' + r(C.METAL[k].E) + 'H' + q(.42) + '" stroke="' + (s ? P1 : '#8a7787') + '" stroke-width="' + (s ? 4 : 2) + '"/><text class="hl" x="' + q(.45) + '" y="' + (r(C.METAL[k].E) + (k === 'Pb' ? -1 : k === 'Ni' ? 9 : 4)) + '" ' + (s ? 'font-weight="600"' : 'opacity=".75"') + '>' + ION[k] + ' / ' + k + '  ' + (C.METAL[k].E > 0 ? '+' : '') + f(C.METAL[k].E, 3) + '</text>'; }).join('') +
            (hi - lo > .01 ? '<path d="M' + q(.06) + ' ' + r(lo) + 'V' + r(hi) + '" stroke="#fff" stroke-width="2"/><path d="M' + (q(.06) - 5) + ' ' + (r(hi) + 8) + 'L' + q(.06) + ' ' + r(hi) + 'L' + (q(.06) + 5) + ' ' + (r(hi) + 8) + '" fill="none" stroke="#fff" stroke-width="2"/>' : ''); } });
        gn = X('두 전극의 높이 차이가 E° = ' + f(c.E0, 3) + ' V예요. 위에 있는 쪽이 전자를 받아요(환원).', 'The height difference is E° = ' + f(c.E0, 3) + ' V. The higher one gains electrons (reduction).');
      }
      $(p + '-gn').textContent = gn;
    }
    function upd() {
      var c = C.cell(S), i = I(), conc = L === Rr, bal = c.emf < 5e-4, m = $('lab-cell');
      $(p + '-sw').setAttribute('aria-checked', on); $(p + '-sw').setAttribute('aria-label', X('회로 레버: ', 'Circuit lever: ') + X(on ? '닫힘' : '열림', on ? 'closed' : 'open'));
      $('o-' + p + '-cL').textContent = ION[L] + ' ' + M(Math.pow(10, lL)); $('o-' + p + '-cR').textContent = ION[Rr] + ' ' + M(Math.pow(10, lR)); $('o-' + p + '-load').textContent = load + ' Ω';
      read(p, f(c.E, 3) + ' V', on ? X('전류 ', 'Current ') + f(i * 1000, 1) + ' mA' : X('회로 열림', 'Circuit open'), X('흐른 시간 ', 'Elapsed ') + hms(S.t));
      var st, tx, a = nm(c.an), k = nm(c.cat);
      if (bal) { st = X('전압이 0이에요: 평형', 'Zero volts: equilibrium'); tx = conc && S.t === 0 ? X('양쪽의 금속과 농도가 모두 같아서 전자를 밀 이유가 없어요. 농도를 다르게 해 보세요.', 'Same metal and same concentration, so nothing pushes the electrons. Try different concentrations.') : X('양쪽 농도가 같아져 더 이상 전자를 밀 힘이 없어요. 건전지가 다 닳은 상태가 바로 화학 평형입니다.', 'The concentrations have evened out, so nothing pushes the electrons any more. A flat battery is a cell at equilibrium.'); }
      else if (dead) { st = X('전지가 다 닳았어요', 'The cell is spent'); tx = X('(+)극에서 전자를 받을 ' + ION[c.cat] + ' 이온이 거의 남지 않아 전류가 흐르지 않아요.', 'Almost no ' + ION[c.cat] + ' is left to take electrons at the (+) electrode, so the current stops.'); }
      else if (on) { st = c.right ? X('방전 중: 전자는 왼쪽 ' + c.an + '에서 오른쪽 ' + c.cat + '로', 'Discharging: electrons flow from ' + c.an + ' on the left to ' + c.cat + ' on the right') : X('방전 중: 전자는 오른쪽 ' + c.an + '에서 왼쪽 ' + c.cat + '로', 'Discharging: electrons flow from ' + c.an + ' on the right to ' + c.cat + ' on the left'); tx = X(a + ' 전극은 녹아서 가벼워지고, ' + k + ' 전극에는 금속이 붙어 무거워져요. 염다리의 음이온은 (−)극 쪽으로, 양이온은 (+)극 쪽으로 가서 용액의 전하 균형을 맞춥니다.', 'The ' + a + ' electrode dissolves and gets lighter while metal deposits on ' + k + '. In the salt bridge, anions drift to the (−) side and cations to the (+) side to keep each solution neutral.'); }
      else if (conc) { st = X('농도차 전지', 'Concentration cell'); tx = X('금속은 같지만 농도가 달라서 전압이 생겨요. 진한 쪽 이온은 줄고 묽은 쪽 이온은 늘어, 두 농도가 같아지려는 방향으로 전자가 흐릅니다.', 'The metal is the same, yet a concentration difference creates a voltage. Electrons flow in the direction that evens out the two concentrations.'); }
      else { st = X(ga(c.cat) + ' (+)극, ' + ga(c.an) + ' (−)극', k + ' is (+), ' + a + ' is (−)'); tx = X('환원 전위가 높은 쪽이 전자를 더 세게 당겨요. 그래서 ' + a + ' 쪽은 전자를 내놓고(산화), ' + k + ' 쪽은 전자를 받습니다(환원). 전압계의 빨간 선은 오른쪽 전극에 연결돼 있어, 왼쪽이 (+)극이면 값이 음수로 나와요.', 'The side with the higher reduction potential pulls electrons harder. So ' + a + ' gives them up (oxidation) and ' + k + ' takes them (reduction). The red lead is on the right, so the reading is negative when the left side is (+).'); }
      say(p, st, tx, 'E = E° − (0.0592/N) log Q<br>= ' + f(c.E0, 3) + ' − (0.0592/' + c.N + ') × log ' + sci(c.Q) + ' = <b>' + f(c.emf, 3) + ' V</b>');
      var g = -c.N * C.F * c.emf / 1000, lk = c.N * c.E0 / .05916;
      $(p + '-v').innerHTML = vals([[X('(−)극, 산화', '(−) oxidation'), eq(c.an, false)], [X('(+)극, 환원', '(+) reduction'), eq(c.cat, true)], ['ΔG = −NFE', f(g, 1) + ' kJ/mol'], [X('평형 상수 K', 'Equilibrium constant K'), Math.abs(lk) < .01 ? '1' : '10' + sup(Math.round(lk))], [X('왼쪽 ', 'Left ') + ION[L], M(S.cL) + ' · ' + f(S.mL, 2) + ' g'], [X('오른쪽 ', 'Right ') + ION[Rr], M(S.cR) + ' · ' + f(S.mR, 2) + ' g'], [X('흐른 전하', 'Charge passed'), f(S.q, 0) + ' C']]);
      graph();
    }
    function draw() {
      if (!begin(p, 480, 480, 446)) return; var c = C.cell(S), i = I(), glow = Math.min(1, Math.sqrt(i * i * load / .12)), dir = c.right ? 1 : -1;
      // 전선과 전자
      var path = [[112, 230], [112, 118], [240, 118], [368, 118], [368, 230]], seglen = [112, 128, 128, 112], tot = 480;
      x.strokeStyle = '#3a2f3b'; x.lineWidth = 4; x.beginPath(); x.moveTo(112, 230); x.lineTo(112, 118); if (on) x.lineTo(368, 118); else { x.lineTo(172, 118); x.lineTo(203, 92); x.moveTo(208, 118); x.lineTo(368, 118); } x.lineTo(368, 230); x.stroke();
      if (!on) { x.fillStyle = '#3a2f3b'; [172, 208].forEach(function (q) { x.beginPath(); x.arc(q, 118, 4.5, 0, 7); x.fill(); }); }
      function pt(u) { u *= tot; for (var k = 0; k < 4; k++) { if (u <= seglen[k]) { var w = u / seglen[k]; return [path[k][0] + (path[k + 1][0] - path[k][0]) * w, path[k][1] + (path[k + 1][1] - path[k][1]) * w]; } u -= seglen[k]; } return path[4]; }
      if (i > 1e-5) for (var k = 0; k < 12; k++) { var u = (k / 12 + ang * .35) % 1, q = pt(dir > 0 ? u : 1 - u); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(q[0], q[1], 6, 0, 7); x.fill(); x.strokeStyle = '#6b4a00'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(q[0] - 3, q[1]); x.lineTo(q[0] + 3, q[1]); x.stroke(); }
      // 전구
      if (glow > .01) { var g = x.createRadialGradient(290, 92, 4, 290, 92, 74); g.addColorStop(0, 'rgba(255,215,90,' + .95 * glow + ')'); g.addColorStop(1, 'rgba(255,215,90,0)'); x.fillStyle = g; x.fillRect(210, 12, 160, 160); }
      x.fillStyle = 'rgba(255,' + Math.round(245 - 25 * glow) + ',' + Math.round(235 - 150 * glow) + ',.92)'; x.beginPath(); x.arc(290, 88, 19, 0, 7); x.fill(); x.strokeStyle = 'rgba(90,74,88,.8)'; x.lineWidth = 2; x.stroke(); x.strokeStyle = glow > .05 ? '#ff8a00' : '#6d5f6b'; x.beginPath(); x.moveTo(283, 104); x.lineTo(285, 88); x.lineTo(290, 94); x.lineTo(295, 88); x.lineTo(297, 104); x.stroke(); x.fillStyle = '#77727c'; rr(281, 105, 18, 17, 3); x.fill();
      // 전압계
      x.strokeStyle = '#2f2a35'; x.lineWidth = 2; x.beginPath(); x.moveTo(112, 190); x.lineTo(186, 190); x.stroke(); x.strokeStyle = '#d1303f'; x.beginPath(); x.moveTo(368, 190); x.lineTo(294, 190); x.stroke(); box(186, 146, 108, 72, f(c.E, 3), X('전압계 (V)', 'Voltmeter (V)'));
      // 비커
      function side(a, m, conc, mass, plus) {
        var col = COL[m], al = col ? col[3] * Math.min(1, Math.pow(conc, .45)) : 0, tk = 26 + Math.max(-15, Math.min(12, (mass - 20) * 9)), cx = a + 74;
        x.fillStyle = MET[m][0]; rr(cx + 0 - tk / 2 - 0, 216, tk, 196, 3); var gg = x.createLinearGradient(cx - tk / 2, 0, cx + tk / 2, 0); gg.addColorStop(0, MET[m][0]); gg.addColorStop(.35, MET[m][1]); gg.addColorStop(1, MET[m][0]); x.fillStyle = gg; x.fill();
        beaker(a, 262, 148, 446, 298, col ? 'rgba(' + col.slice(0, 3) + ',' + al + ')' : 'rgba(255,255,255,0)');
        txt(m, cx, 244, 17, m === 'Ag' || m === 'Zn' || m === 'Ni' ? '#1d1620' : '#fff', 'center', 600); txt(plus ? '(+)' : '(−)', a + (a < 200 ? 22 : 126), 250, 18, plus ? '#c0182b' : '#1b4fae', 'center', 600);
        txt(ION[m] + ' ' + M(conc), cx, 432, 14.5, al > .4 ? '#fff' : '#2b1a29', 'center', 600);
      }
      // 염다리
      x.lineCap = 'butt'; x.strokeStyle = 'rgba(90,74,88,.75)'; x.lineWidth = 28; x.beginPath(); x.moveTo(166, 360); x.lineTo(166, 262); x.quadraticCurveTo(166, 240, 188, 240); x.lineTo(292, 240); x.quadraticCurveTo(314, 240, 314, 262); x.lineTo(314, 360); x.stroke(); x.strokeStyle = '#f3e9d7'; x.lineWidth = 23; x.stroke(); x.lineCap = 'round';
      side(38, L, S.cL, S.mL, !c.right); side(294, Rr, S.cR, S.mR, c.right);
      for (k = 0; k < 3; k++) { var w = i > 1e-5 ? (k / 3 + ang * .12) % 1 : (k + .5) / 3, b = 196 + 92 * (dir > 0 ? w : 1 - w), d2 = 196 + 92 * (dir > 0 ? 1 - w : w); txt('K⁺', b, 238, 11.5, '#6a37b0', 'center', 600); txt('NO₃⁻', d2, 250, 11.5, '#23684f', 'center', 600); }
    }
    LABS.cell = { name: ['화학 전지', 'Galvanic cell'], build: build, pick: pick, step: step, draw: draw, graph: graph, reset: reset };
  })();

  /* ═════════ 2. 아이오딘 시계 반응 ═════════ */
  (function () {
    var p = 'clock', q = { S: .04, I: .08, X: .002, T: 25, cat: false }, run = null, rec = [], mode = 'c', sp = 5, pour = 0, auto = 0;
    function P(o) { o = o || q; return { S: o.S, I: o.I, X: o.X, T: o.T + 273.15, cat: o.cat }; }
    function save(o) { var t = C.clock(P(o)), r = o.X / 2 / t; o = { S: o.S, I: o.I, X: o.X, T: o.T, cat: o.cat, t: t, r: r, k: r / (o.S * o.I) }; rec = rec.filter(function (z) { return !(z.S === o.S && z.I === o.I && z.X === o.X && z.T === o.T && z.cat === o.cat); }); rec.push(o); if (rec.length > 40) rec.shift(); }
    function stop() { run = null; pour = 0; upd(); }
    function build(m) {
      m.innerHTML = lay(p, '<h2>' + X('촉매 레버', 'Catalyst lever') + '</h2>' + lever(p + '-cat', X('촉매 없음', 'No catalyst'), X('Cu²⁺ 한 방울', 'A drop of Cu²⁺'), '#4d8dff', '#152f7e') + '<h2>' + X('섞은 직후의 농도', 'Concentrations just after mixing') + '</h2>' +
        slider(p + '-I', X('아이오딘화 이온 I⁻', 'Iodide I⁻'), .02, .16, .01) + slider(p + '-S', X('과산화이황산 이온 S₂O₈²⁻', 'Persulfate S₂O₈²⁻'), .01, .08, .01) + slider(p + '-X', X('싸이오황산 이온 S₂O₃²⁻', 'Thiosulfate S₂O₃²⁻'), .001, .004, .0005) + '<h2>' + X('온도', 'Temperature') + '</h2>' + slider(p + '-T', X('물중탕', 'Water bath'), 5, 50, 1) +
        '<h2>' + X('여러 번 자동으로 실험', 'Run a series automatically') + '</h2><p class="hint">' + X('나머지 조건은 그대로 두고 하나만 바꿔 5번 재요.', 'Changes one condition five times and keeps the rest.') + '</p><div class="row gap"><button type="button" data-a="I">' + X('I⁻ 농도', 'I⁻') + '</button><button type="button" data-a="S">S₂O₈²⁻</button><button type="button" data-a="T">' + X('온도', 'Temperature') + '</button></div>',
        '<div class="sl" style="margin:0"><span>' + X('시간 빠르기', 'Time speed') + '</span></div>' + seg('sp', [[1, '×1'], [5, '×5'], [20, '×20']], sp) + '<div class="row"><button type="button" class="pri" id="' + p + '-go"></button><button type="button" id="' + p + '-rs">' + X('처음부터', 'Start over') + '</button></div>',
        [['c', X('농도–시간', 'Conc.–time')], ['o', X('반응 차수', 'Order')], ['a', X('아레니우스', 'Arrhenius')]], mode, '<details open><summary>' + X('실험 기록', 'Lab record') + '</summary><div id="' + p + '-rec"></div><div class="row"><button type="button" id="' + p + '-clr">' + X('기록 지우기', 'Clear record') + '</button></div></details>' +
        how([X('느린 반응 S₂O₈²⁻ + 3I⁻ → 2SO₄²⁻ + I₃⁻의 속도식 v = k[S₂O₈²⁻][I⁻]를 풀고, 뒤따르는 I₃⁻ + 2S₂O₃²⁻ → 3I⁻ + S₄O₆²⁻는 순식간에 끝난다고 봅니다. k(25 °C) = 5.0×10⁻³ M⁻¹s⁻¹, Ea = 52 kJ/mol로, 여러 실험 보고값(약 5~6×10⁻³, 약 50~53)에 맞춘 대표값입니다.', 'It solves v = k[S₂O₈²⁻][I⁻] for the slow step S₂O₈²⁻ + 3I⁻ → 2SO₄²⁻ + I₃⁻, and treats I₃⁻ + 2S₂O₃²⁻ → 3I⁻ + S₄O₆²⁻ as instant. k(25 °C) = 5.0×10⁻³ M⁻¹s⁻¹ and Ea = 52 kJ/mol are representative of reported values (about 5–6×10⁻³ and 50–53).'),
          X('촉매의 값(25 °C에서 3배, Ea 40 kJ/mol)은 경향을 보여 주려고 정한 가상 값입니다. 이온 세기의 영향은 넣지 않았습니다.', 'The catalysed values (3× at 25 °C, Ea 40 kJ/mol) are made up to show the trend. Ionic strength effects are left out.')]));
      ['I', 'S', 'X', 'T'].forEach(function (k) { $(p + '-' + k).value = q[k]; $(p + '-' + k).oninput = function () { q[k] = +this.value; stop(); }; });
      $(p + '-cat').onclick = function () { q.cat = !q.cat; stop(); }; $(p + '-rs').onclick = stop; $(p + '-clr').onclick = function () { rec = []; upd(); };
      $(p + '-go').onclick = function () { if (run) return; run = { t: 0, done: false, tc: C.clock(P()) }; pour = 0; upd(); };
      m.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { var k = b.dataset.a, v = k === 'I' ? [.02, .04, .08, .12, .16] : k === 'S' ? [.01, .02, .04, .06, .08] : [5, 15, 25, 35, 45]; v.forEach(function (z) { var o = { S: q.S, I: q.I, X: q.X, T: q.T, cat: q.cat }; o[k] = z; save(o); }); save(q); mode = k === 'T' ? 'a' : 'o'; press(m, 'mode', mode); upd(); }; });
      upd();
    }
    function pick(g, v) { if (g === 'sp') sp = +v; else { mode = v; graph(); } }
    function step(dt) {
      if (!run) return; if (pour < 1) { pour = Math.min(1, pour + dt / .8); if (pour < 1) return; }
      if (run.t > run.tc * 1.35 + 5) return; run.t += dt * sp; if (!run.done && run.t >= run.tc) { run.done = true; save(q); } upd();
    }
    function groups(k) { return rec.filter(function (o) { return ['S', 'I', 'X', 'T', 'cat'].every(function (z) { return z === k || o[z] === q[z]; }); }).map(function (o) { return [Math.log10(o[k]), Math.log10(o.r)]; }).sort(function (a, b) { return a[0] - b[0]; }); }
    function graph() {
      var gn = '', L = [], D = [], F = [];
      if (mode === 'c') {
        var tc = C.clock(P()), end = tc * 1.35 + 5, t = run ? Math.min(run.t, end) : 0, a = [], b = [], i, z;
        if (run) for (i = 0; i <= 80; i++) { z = C.after(P(), t * i / 80); a.push([t * i / 80, z.X * 1000]); b.push([t * i / 80, z.I3 * 1000]); }
        var z1 = C.after(P(), end);
        chart(p, { x: [0, end], y: [0, Math.max(q.X, z1.I3) * 1100], xl: X('시간 (초)', 'Time (s)'), yl: 'mM', lines: [{ p: a, c: P2, n: 'S₂O₃²⁻' }, { p: b, c: P1, n: 'I₃⁻' }], hov: function (v) { if (!run) return null; v = Math.min(v, t); var c = C.after(P(), v); return { x: v, t: f(v, 1) + ' s · S₂O₃²⁻ ' + f(c.X * 1000, 2) + ' · I₃⁻ ' + f(c.I3 * 1000, 2) + ' mM' }; } });
        if (!run) $(p + '-gr').querySelectorAll('.cur').forEach(function (e) { e.innerHTML = ''; });
        gn = X('파란 선이 0에 닿는 순간 분홍 선(I₃⁻)이 생기고 색이 변해요.', 'When the blue line hits zero, I₃⁻ (pink) appears and the colour changes.');
      } else if (mode === 'o') {
        [['I', P1, 'I⁻'], ['S', P2, 'S₂O₈²⁻']].forEach(function (g) { var d = groups(g[0]), l = C.fit(d); d.forEach(function (e) { D.push({ x: e[0], y: e[1], c: g[1] }); }); if (l) { L.push({ p: [[d[0][0], l.m * d[0][0] + l.b], [d[d.length - 1][0], l.m * d[d.length - 1][0] + l.b]], c: g[1], n: g[2] }); F.push(g[2] + X('의 기울기 ', ' slope ') + f(l.m, 2) + X(' → ' + Math.round(l.m) + '차', ' → order ' + Math.round(l.m))); } });
        var ys = D.map(function (d) { return d.y; }), lo = ys.length ? Math.min.apply(0, ys) : -6, hi = ys.length ? Math.max.apply(0, ys) : -4;
        chart(p, { x: [-2.1, -.7], y: [lo - .3, hi + .3], xl: X('log [농도]', 'log [concentration]'), yl: X('log 속도 v', 'log rate v'), lines: L, dots: D, hov: function (v) { var e = near(D.map(function (d) { return [d.x, d.y]; }), v); return e && { x: e[0], t: f(Math.pow(10, e[0]), 3) + ' M · v = ' + sci(Math.pow(10, e[1])) + ' M/s' }; } });
        gn = F.length ? F.join(', ') + X('. 기울기가 1이면 농도가 2배일 때 속도도 2배예요.', '. Slope 1 means doubling the concentration doubles the rate.') : X('"I⁻ 농도"나 "S₂O₈²⁻" 자동 실험 버튼을 누르면 직선의 기울기로 차수를 구해요.', 'Run the I⁻ or S₂O₈²⁻ series: the slope gives the reaction order.');
      } else {
        [[false, P1, X('촉매 없음', 'no catalyst')], [true, P2, 'Cu²⁺']].forEach(function (g) { var d = rec.filter(function (o) { return o.cat === g[0]; }).map(function (o) { return [1000 / (o.T + 273.15), Math.log(o.k)]; }).sort(function (a, b) { return a[0] - b[0]; }), l = C.fit(d); d.forEach(function (e) { D.push({ x: e[0], y: e[1], c: g[1] }); }); if (l && d[d.length - 1][0] - d[0][0] > .02) { L.push({ p: [[d[0][0], l.m * d[0][0] + l.b], [d[d.length - 1][0], l.m * d[d.length - 1][0] + l.b]], c: g[1], n: g[2] }); F.push(g[2] + ': Ea = ' + f(-l.m * C.R, 1) + ' kJ/mol'); } });
        chart(p, { x: [3.05, 3.65], y: [-8, -2], xl: '1000 / T (1/K)', yl: 'ln k', lines: L, dots: D, hov: function (v) { var e = near(D.map(function (d) { return [d.x, d.y]; }), v); return e && { x: e[0], t: f(1000 / e[0] - 273.15, 0) + ' °C · k = ' + sci(Math.exp(e[1])) }; } });
        gn = F.length ? F.join(', ') + X('. 기울기 = −Ea/R로 구했어요.', '. From slope = −Ea/R.') : X('"온도" 자동 실험 버튼을 누르면 직선의 기울기로 활성화 에너지를 구해요.', 'Run the temperature series: the slope gives the activation energy.');
      }
      $(p + '-gn').textContent = gn;
    }
    var rh = '';
    function upd() {
      $(p + '-cat').setAttribute('aria-checked', q.cat); $(p + '-cat').setAttribute('aria-label', X('촉매 레버: ', 'Catalyst lever: ') + (q.cat ? 'Cu²⁺' : X('없음', 'none')));
      $('o-' + p + '-I').textContent = f(q.I, 2) + ' M'; $('o-' + p + '-S').textContent = f(q.S, 2) + ' M'; $('o-' + p + '-X').textContent = f(q.X * 1000, 1) + ' mM'; $('o-' + p + '-T').textContent = q.T + ' °C';
      var g = $(p + '-go'), k = C.kT(q.T + 273.15, q.cat), tc = C.clock(P()), st, tx; g.disabled = !!run; g.textContent = X('두 용액 섞기', 'Mix the solutions');
      read(p, run ? f(Math.min(run.t, run.tc), 1) + X('초', ' s') : X('0.0초', '0.0 s'), run ? run.done ? X('색이 변했어요!', 'Colour change!') : X('무색, 기다리는 중', 'Colourless, waiting') : X('섞기 전', 'Not mixed yet'), q.T + ' °C');
      if (!run) { st = X('두 용액을 섞으면 시계가 시작돼요', 'Mixing starts the clock'); tx = X('한쪽에는 I⁻, S₂O₃²⁻, 녹말이, 다른 쪽에는 S₂O₈²⁻가 들어 있어요. 섞어도 한동안 무색이다가, 어느 순간 갑자기 진한 남색으로 변합니다.', 'One side holds I⁻, S₂O₃²⁻ and starch, the other S₂O₈²⁻. The mix stays colourless for a while, then suddenly turns deep blue-black.'); }
      else if (!run.done) { st = X('겉으로는 조용하지만 반응하는 중', 'Quiet on the outside, reacting inside'); tx = X('느린 반응이 I₃⁻를 만들면 S₂O₃²⁻가 곧바로 없애요. S₂O₃²⁻가 모두 떨어질 때까지 색이 보이지 않습니다. S₂O₃²⁻는 "얼마나 반응했는지"를 재는 모래시계인 셈이에요.', 'The slow step makes I₃⁻, and S₂O₃²⁻ removes it at once, so no colour shows until S₂O₃²⁻ runs out. Thiosulfate is the hourglass that measures how much has reacted.'); }
      else { st = X('S₂O₃²⁻가 다 떨어졌어요', 'S₂O₃²⁻ has run out'); tx = X('이제 I₃⁻가 사라지지 않고 남아 녹말과 만나 남색이 돼요. 색이 변할 때까지 S₂O₈²⁻가 [S₂O₃²⁻]의 절반만큼 줄었으니, 걸린 시간으로 나누면 반응 속도입니다.', 'Now I₃⁻ survives and turns starch blue-black. By this moment S₂O₈²⁻ has dropped by half of [S₂O₃²⁻], so dividing by the time gives the rate.'); }
      var r = q.X / 2 / tc; say(p, st, tx, run && run.done ? 'v = ½[S₂O₃²⁻] / t = ' + f(q.X * 500, 2) + ' mM / ' + f(tc, 1) + ' s = ' + sci(r) + ' M/s<br>k = v / ([S₂O₈²⁻][I⁻]) = <b>' + sci(r / q.S / q.I) + ' M⁻¹s⁻¹</b>' : 'v = k[S₂O₈²⁻][I⁻]<br>k = A·e<sup>−Ea/RT</sup> = ' + sci(k) + ' M⁻¹s⁻¹ (' + q.T + ' °C)');
      var h = rec.length ? table(['I⁻', 'S₂O₈²⁻', 'S₂O₃²⁻', '°C', X('시간(초)', 'time (s)'), 'k'], rec.slice().reverse().map(function (o) { return [f(o.I, 2), f(o.S, 2), f(o.X * 1000, 1) + ' mM', o.T + (o.cat ? ' Cu' : ''), f(o.t, 1), sci(o.k)]; })) : '<p>' + X('아직 기록이 없어요.', 'No runs yet.') + '</p>'; if (h !== rh || !$(p + '-rec').innerHTML) { rh = h; $(p + '-rec').innerHTML = h; }
      graph();
    }
    function draw() {
      if (!begin(p, 480, 480, 446)) return; var z = run && pour >= 1 ? C.after(P(), run.t) : null, d = z ? 1 - Math.exp(-z.I3 / 2.5e-5) : 0, w = still.matches ? 0 : tm, k;
      // 물중탕
      x.fillStyle = '#b9adb8'; rr(118, 404, 236, 42, 8); x.fill(); x.fillStyle = '#4a3d49'; rr(118, 396, 236, 11, 4); x.fill(); txt(q.T + ' °C', 236, 434, 17, '#2b1a29', 'center', 600);
      var lv = run ? 268 - 32 * (pour < 1 ? pour : 1) : 268, c = 'rgba(' + [Math.round(200 - 185 * d), Math.round(215 - 195 * d), Math.round(235 - 165 * d)] + ',' + (.05 + .92 * d) + ')'; beaker(136, 190, 200, 396, lv, c);
      x.strokeStyle = 'rgba(255,255,255,' + (.6 - .35 * d) + ')'; x.lineWidth = 2; if (run) for (k = 0; k < 3; k++) { var a = w * 4 + k * 2; x.beginPath(); x.ellipse(236, 300 + k * 32, 66 - k * 8, 7, 0, a, a + 2.2); x.stroke(); }
      x.save(); x.translate(236, 385); x.scale(run ? Math.max(.25, Math.abs(Math.cos(w * 10))) : 1, 1); x.fillStyle = '#fff'; rr(-24, -5, 48, 10, 5); x.fill(); x.restore();
      if (!run) txt('I⁻ + S₂O₃²⁻', 236, 326, 16, '#2b1a29', 'center', 600), txt(X('+ 녹말', '+ starch') + (q.cat ? ' + Cu²⁺' : ''), 236, 347, 14.5); else if (d < .5) txt(X('무색', 'colourless'), 236, 344, 15);
      else txt(X('녹말–아이오딘', 'starch–iodine'), 236, 344, 15, '#fff');
      // 온도계
      x.strokeStyle = 'rgba(90,74,88,.7)'; x.lineWidth = 9; x.beginPath(); x.moveTo(312, 150); x.lineTo(300, 366); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); var u = .75 - q.T / 50 * .6; x.strokeStyle = '#d1303f'; x.lineWidth = 3; x.beginPath(); x.moveTo(312 - 12 * u, 150 + 216 * u); x.lineTo(300, 366); x.stroke(); x.fillStyle = '#d1303f'; x.beginPath(); x.arc(300, 368, 6, 0, 7); x.fill();
      // 붓는 비커
      if (!run || pour < 1) { x.save(); var e = run ? pour : 0; x.translate(70 + 62 * Math.min(1, e * 3), 330 - 200 * Math.min(1, e * 3)); x.rotate(e > .3 ? 1.35 * Math.min(1, (e - .3) * 3) : 0); if (e < .75) beaker(-36, -44, 72, 60, e > .3 ? 4 + 50 * (e - .3) / .45 : 4, 'rgba(200,215,235,.1)'); else beaker(-36, -44, 72, 60, 58, 'rgba(0,0,0,0)'); txt('S₂O₈²⁻', 0, 36, 14, '#2b1a29', 'center', 600); x.restore(); if (e > .45) { x.strokeStyle = 'rgba(150,185,210,.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(178, 128); x.quadraticCurveTo(196, 160, 198, lv); x.stroke(); } if (!run) { x.fillStyle = '#8b7083'; rr(26, 390, 88, 8, 3); x.fill(); x.fillStyle = '#a597a2'; rr(34, 398, 72, 48, 3); x.fill(); } }
      // 초시계
      x.fillStyle = '#77727c'; rr(410, 270, 14, 14, 3); x.fill(); x.fillStyle = '#3a2f3b'; x.beginPath(); x.arc(417, 330, 50, 0, 7); x.fill(); x.fillStyle = '#fbf7f9'; x.beginPath(); x.arc(417, 330, 42, 0, 7); x.fill();
      var s = run ? Math.min(run.t, run.tc) : 0; x.strokeStyle = '#8a7787'; x.lineWidth = 1.5; for (k = 0; k < 12; k++) { x.beginPath(); x.moveTo(417 + 41 * Math.sin(k * Math.PI / 6), 330 - 41 * Math.cos(k * Math.PI / 6)); x.lineTo(417 + 36 * Math.sin(k * Math.PI / 6), 330 - 36 * Math.cos(k * Math.PI / 6)); x.stroke(); }
      x.strokeStyle = '#d1303f'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(417, 330); x.lineTo(417 + 32 * Math.sin(s / 60 * 6.2832), 330 - 32 * Math.cos(s / 60 * 6.2832)); x.stroke(); txt(f(s, 1), 417, 356, 15, '#2b1a29', 'center', 600); x.fillStyle = '#a597a2'; rr(380, 380, 74, 66, 4); x.fill();
    }
    LABS.clock = { name: ['시계 반응', 'Iodine clock'], build: build, pick: pick, step: step, draw: draw, graph: graph, reset: stop };
  })();

  /* ═════════ 3. 착이온 평형과 분광기 ═════════ */
  (function () {
    var p = 'eq', a0 = 1e-3, b0 = 1e-3, T = 25, lam = 447, a, b, c, ag, x0, hist, t, mode = 't', rec = [], last = '';
    function K() { return C.KT(T + 273.15); }
    function reset() { a = a0; b = b0; ag = 0; c = C.eq(a, b, K()); x0 = c; t = 0; hist = [[0, c, a - c, b - c]]; last = ''; upd(); }
    function jump(n, fn) { hist.push([t, c, a - c, b - c]); fn(); c = Math.max(0, Math.min(c, a, b)); hist.push([t + 1e-4, c, a - c, b - c]); last = n; upd(); }
    function A(l) { return C.eps(l) * c; }
    function tint(cc) { // 비커를 5 cm 두께로 볼 때 빨강·초록·파랑 빛의 투과율
      return [612, 545, 450].map(function (l) { return Math.round(250 * Math.pow(10, -C.eps(l) * cc * 5)); });
    }
    function rgb(l) { var r = 0, g = 0, v = 0; if (l < 440) { r = (440 - l) / 60; v = 1; } else if (l < 490) { g = (l - 440) / 50; v = 1; } else if (l < 510) { g = 1; v = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1; return [r, g, v].map(function (z) { return Math.round(255 * Math.pow(Math.max(0, Math.min(1, z)), .8)); }); }
    function meas(a1, b1, x1) { var s = Math.round(C.eps(447) * x1 * 1000) / 1000, z = s / C.eps(447); return { a: a1, b: b1, A: s, x: z, K: z / ((a1 - z) * (b1 - z)), T: T }; }
    function build(m) {
      m.innerHTML = lay(p, '<h2>' + X('처음 농도', 'Starting concentrations') + '</h2>' + slider(p + '-a', 'Fe³⁺', .2, 2, .1) + slider(p + '-b', 'SCN⁻', .2, 2, .1) + '<h2>' + X('온도', 'Temperature') + '</h2>' + slider(p + '-T', X('물중탕', 'Water bath'), 5, 60, 1) +
        '<h2>' + X('분광기 빛의 파장', 'Spectrophotometer wavelength') + '</h2>' + slider(p + '-l', X('파장 λ', 'Wavelength λ'), 380, 650, 1),
        '<div class="sl"><span>' + X('평형 흔들기', 'Disturb the equilibrium') + '</span></div><div class="row gap" style="margin-top:0"><button type="button" data-d="Fe">+ Fe³⁺</button><button type="button" data-d="SCN">+ SCN⁻</button><button type="button" data-d="Ag">+ Ag⁺ (' + X('SCN⁻ 제거', 'removes SCN⁻') + ')</button><button type="button" data-d="W">' + X('물로 2배 묽히기', 'Dilute 2× with water') + '</button></div>' + '<div class="row"><button type="button" class="pri" id="' + p + '-m">' + X('흡광도로 K 구하기', 'Get K from absorbance') + '</button><button type="button" id="' + p + '-5">' + X('농도 5가지 자동 측정', 'Measure 5 mixtures') + '</button><button type="button" id="' + p + '-rs">' + X('처음부터', 'Start over') + '</button></div>',
        [['t', X('농도–시간', 'Conc.–time')], ['s', X('흡수 스펙트럼', 'Spectrum')], ['k', X('K 구하기', 'Find K')]], mode, '<div id="' + p + '-v"></div><details><summary>' + X('측정 기록', 'Measurements') + '</summary><div id="' + p + '-rec"></div></details>' +
        how([X('평형 농도는 K = [FeSCN²⁺]/([Fe³⁺][SCN⁻])의 이차방정식을 풀어 구합니다. 흡광도는 비어–람베르트 법칙 A = εcl(셀 두께 1 cm, 447 nm에서 ε = 4700 M⁻¹cm⁻¹)을 씁니다. K = 138(25 °C)은 대표값이고, ΔH = −6 kJ/mol은 방향(발열)을 보여 주는 대표값이라 온도 효과의 크기는 참고만 하세요.', 'Equilibrium concentrations solve the quadratic from K = [FeSCN²⁺]/([Fe³⁺][SCN⁻]). Absorbance follows Beer–Lambert, A = εcl (1 cm cell, ε = 4700 M⁻¹cm⁻¹ at 447 nm). K = 138 at 25 °C is a representative value, and ΔH = −6 kJ/mol only shows the direction (exothermic), so treat the size of the temperature effect as a guide.'),
          X('실제 반응은 1초도 안 돼 끝나지만, 농도가 바뀌는 모습을 보려고 느리게 했습니다. 스펙트럼 모양은 단순한 종 모양으로 그렸고, Fe(SCN)₂⁺ 같은 다른 착이온은 넣지 않았습니다. 시약은 아주 진한 용액 한 방울이라 부피는 그대로라고 봅니다.', 'The real reaction finishes in well under a second; it is slowed so you can watch. The spectrum is a simple bell shape, and other complexes such as Fe(SCN)₂⁺ are left out. Added reagents are concentrated drops, so volume stays the same.')]));
      $(p + '-a').value = a0 * 1e3; $(p + '-b').value = b0 * 1e3; $(p + '-T').value = T; $(p + '-l').value = lam;
      $(p + '-a').oninput = function () { a0 = this.value / 1e3; reset(); }; $(p + '-b').oninput = function () { b0 = this.value / 1e3; reset(); }; $(p + '-l').oninput = function () { lam = +this.value; upd(); };
      $(p + '-T').oninput = function () { var o = T, n = +this.value; if (n === o) return; T = n; last = n > o ? 'hot' : 'cold'; upd(); };
      m.querySelectorAll('[data-d]').forEach(function (z) { z.onclick = function () { var d = z.dataset.d; jump(d, function () { if (d === 'Fe') a = Math.min(6e-3, a + 5e-4); else if (d === 'SCN') { var n = 5e-4, u = Math.min(ag, n); ag -= u; b = Math.min(6e-3, b + n - u); } else if (d === 'Ag') { var r = Math.min(b, 4e-4); ag += 4e-4 - r; b -= r; } else { a /= 2; b /= 2; c /= 2; ag /= 2; } }); }; });
      $(p + '-rs').onclick = reset; $(p + '-m').onclick = function () { if (b > 1e-6) rec.push(meas(a, b, C.eq(a, b, K()))); mode = 'k'; press(m, 'mode', mode); upd(); };
      $(p + '-5').onclick = function () { [.4, .8, 1.2, 1.6, 2].forEach(function (s) { rec.push(meas(1e-3, s * 1e-3, C.eq(1e-3, s * 1e-3, K()))); }); mode = 'k'; press(m, 'mode', mode); upd(); };
      if (hist) upd();
    }
    function pick(g, v) { mode = v; graph(); }
    function step(dt) { var e = C.eq(a, b, K()); if (Math.abs(c - e) < 1e-8 && t > (hist[hist.length - 1][0]) + 3) return; t += dt; c = C.relax(a, b, c, K(), dt); if (t - hist[hist.length - 1][0] > .06) { hist.push([t, c, a - c, b - c]); if (hist.length > 900) hist.shift(); } upd(); }
    function graph() {
      var gn = '';
      if (mode === 't') {
        var s = Math.max(0, t - 20), h = hist.filter(function (q) { return q[0] >= s; }).concat([[t, c, a - c, b - c]]), top = 0, col = function (k) { return h.map(function (q) { top = Math.max(top, q[k] * 1e3); return [q[0], q[k] * 1e3]; }); }, l = [{ p: col(1), c: P1, n: 'FeSCN²⁺' }, { p: col(2), c: P3, n: 'Fe³⁺' }, { p: col(3), c: P2, n: 'SCN⁻', dash: Math.abs(a - b) < 1e-9 }];
        chart(p, { x: [s, s + 20], y: [0, top * 1.15], xl: X('시간 (느리게 보기)', 'Time (slowed)'), yl: 'mM', lines: l, hov: function (v) { var q = near(h, v); return { x: q[0], t: 'FeSCN²⁺ ' + f(q[1] * 1e3, 3) + ' · Fe³⁺ ' + f(q[2] * 1e3, 3) + ' · SCN⁻ ' + f(q[3] * 1e3, 3) + ' mM' }; } });
        gn = X('농도를 흔들면 선이 뛰었다가 새 평형으로 평평해져요.', 'After a disturbance the lines jump, then level off at a new equilibrium.');
      } else if (mode === 's') {
        var pts = []; for (var i = 380; i <= 650; i += 3) pts.push([i, A(i)]);
        chart(p, { x: [380, 650], y: [0, Math.max(.6, A(447) * 1.2)], xl: X('파장 λ (nm)', 'Wavelength λ (nm)'), yl: X('흡광도 A', 'Absorbance A'), lines: [{ p: pts, c: P1, w: 3 }], dots: [{ x: lam, y: A(lam), c: '#fff', r: 6 }], extra: function (q, r, W) { var s = '<defs><linearGradient id="sp">'; for (var j = 0; j <= 9; j++) s += '<stop offset="' + j / 9 + '" stop-color="rgb(' + rgb(380 + 30 * j) + ')"/>'; return s + '</linearGradient></defs><rect x="' + q(380) + '" y="' + (r(0) - 7) + '" width="' + (q(650) - q(380)) + '" height="7" fill="url(#sp)"/><path d="M' + q(lam) + ' ' + r(0) + 'V' + r(A(lam)) + '" stroke="#fff" opacity=".5"/>'; }, hov: function (v) { return { x: v, t: f(v, 0) + ' nm · A = ' + f(A(v), 3) }; } });
        gn = X('파란빛(447 nm)을 가장 많이 흡수하고 빨간빛은 통과시켜서 용액이 붉게 보여요.', 'It absorbs blue light (447 nm) most and lets red through, so the solution looks red.');
      } else {
        var D = rec.map(function (r) { return { x: (r.a - r.x) * (r.b - r.x) * 1e6, y: r.x * 1e3, c: r.T === T ? P1 : '#8a7787' }; }), same = D.filter(function (d) { return d.c === P1; }), sxy = 0, sxx = 0; same.forEach(function (d) { sxy += d.x * d.y; sxx += d.x * d.x; }); var m = sxx ? sxy / sxx : 0;
        var mx = Math.max.apply(0, [.5].concat(D.map(function (d) { return d.x * 1.15; }))), my = Math.max.apply(0, [.1].concat(D.map(function (d) { return d.y * 1.25; })));
        chart(p, { x: [0, mx], y: [0, my], xl: '[Fe³⁺][SCN⁻] (10⁻⁶ M²)', yl: '[FeSCN²⁺] (mM)', lines: m ? [{ p: [[0, 0], [Math.min(mx, my / m), Math.min(mx * m, my)]], c: P1 }] : [], dots: D, hov: function (v) { var e = near(D.map(function (d, i) { return [d.x, i]; }), v); return e && { x: e[0], t: 'K = ' + f(rec[e[1]].K, 1) + ' (' + rec[e[1]].T + ' °C)' }; } });
        gn = m ? X('직선의 기울기가 평형 상수예요: K = ' + f(m * 1e3, 1) + ' (' + T + ' °C). 회색 점은 다른 온도에서 잰 값이에요.', 'The slope is the equilibrium constant: K = ' + f(m * 1e3, 1) + ' (' + T + ' °C). Grey dots are from other temperatures.') : X('"농도 5가지 자동 측정"을 누르면 점들이 한 직선에 놓이고, 그 기울기가 K예요.', 'Press "Measure 5 mixtures": the points fall on one line and its slope is K.');
      }
      $(p + '-gn').textContent = gn;
    }
    function upd() {
      $('o-' + p + '-a').textContent = f(a0 * 1e3, 1) + ' mM'; $('o-' + p + '-b').textContent = f(b0 * 1e3, 1) + ' mM'; $('o-' + p + '-T').textContent = T + ' °C'; $('o-' + p + '-l').textContent = lam + ' nm';
      var k = K(), fe = a - c, s = b - c, none = b < 1e-7, Q = none ? 0 : c / Math.max(1e-12, fe * s), r = Q / k, st, tx, w = { Fe: X('Fe³⁺를 넣었어요. ', 'You added Fe³⁺. '), SCN: X('SCN⁻를 넣었어요. ', 'You added SCN⁻. '), Ag: X('Ag⁺가 SCN⁻를 흰 앙금 AgSCN으로 붙잡았어요. ', 'Ag⁺ locked SCN⁻ away as white AgSCN. '), W: X('물을 넣어 모든 농도가 반이 됐어요. ', 'Water halved every concentration. '), hot: X('온도를 올려 K가 작아졌어요. ', 'Warming made K smaller. '), cold: X('온도를 내려 K가 커졌어요. ', 'Cooling made K larger. ') }[last] || '';
      read(p, 'A = ' + f(A(lam), 3), lam + ' nm', 'FeSCN²⁺ ' + f(c * 1e3, 3) + ' mM');
      if (none) { st = X('SCN⁻가 모두 앙금이 됐어요', 'All SCN⁻ has precipitated'); tx = w + X('붉은 착이온이 풀려 색이 사라졌습니다. SCN⁻를 다시 넣어 보세요.', 'The red complex fell apart and the colour is gone. Add SCN⁻ again.'); }
      else if (r < .985) { st = X('Q < K: 정반응 쪽으로 이동 중', 'Q < K: shifting forward'); tx = w + X('Q가 K보다 작아서, 붉은 FeSCN²⁺를 만드는 쪽이 더 빨라요. 색이 진해집니다.', 'Q is below K, so forming red FeSCN²⁺ is faster. The colour deepens.'); }
      else if (r > 1.015) { st = X('Q > K: 역반응 쪽으로 이동 중', 'Q > K: shifting backward'); tx = w + X('Q가 K보다 커서, 붉은 FeSCN²⁺가 풀리는 쪽이 더 빨라요. 색이 옅어집니다.', 'Q is above K, so red FeSCN²⁺ breaks apart faster. The colour fades.'); }
      else { st = X('평형: 멈춘 게 아니라 비긴 상태', 'Equilibrium: a tie, not a standstill'); tx = w + X('만들어지는 속도와 풀리는 속도가 같아서 농도가 변하지 않아요. ', 'Formation and breakup run at the same speed, so concentrations hold steady. ') + (last ? X('르샤틀리에 원리대로, 바꾼 것을 일부만 되돌리고 새 평형에 도착했습니다. K는 온도가 바뀔 때만 달라져요.', 'As Le Chatelier says, the system undid part of the change and settled at a new equilibrium. K changes only with temperature.') : X('그림 아래 버튼으로 평형을 흔들어 보세요.', 'Disturb it with the buttons under the picture.')); }
      say(p, st, tx, 'Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺<br>Q = ' + f(c * 1e3, 3) + '×10⁻³ / (' + f(fe * 1e3, 3) + '×10⁻³ × ' + f(s * 1e3, 3) + '×10⁻³) = <b>' + (none ? '–' : f(Q, 0)) + '</b><br>K(' + T + ' °C) = ' + f(k, 0));
      $(p + '-v').innerHTML = vals([[X('흡광도 A = εcl', 'Absorbance A = εcl'), f(C.eps(lam), 0) + ' × ' + sci(c) + ' × 1 = ' + f(A(lam), 3)], [X('빛 투과율', 'Light transmitted'), f(100 * Math.pow(10, -A(lam)), 1) + ' %'], [X('반응한 Fe³⁺', 'Fe³⁺ converted'), f(100 * c / a, 1) + ' %']]);
      var h = rec.length ? table(['Fe³⁺ (mM)', 'SCN⁻ (mM)', '°C', 'A (447 nm)', 'K'], rec.slice(-20).reverse().map(function (o) { return [f(o.a * 1e3, 2), f(o.b * 1e3, 2), o.T, f(o.A, 3), f(o.K, 1)]; })) : '<p>' + X('아직 측정이 없어요.', 'No measurements yet.') + '</p>'; var e = $(p + '-rec'); if (e._h !== h) { e._h = h; e.innerHTML = h; }
      graph();
    }
    function draw() {
      if (!begin(p, 480, 480, 446)) return; var q = tint(c), k, w = still.matches ? 0 : tm;
      function sol(v) { return 'rgba(' + v + ',' + .82 + ')'; }
      // 비커
      x.fillStyle = '#4a3d49'; rr(38, 246, 176, 9, 4); x.fill(); x.fillStyle = '#b9adb8'; rr(44, 254, 164, 32, 6); x.fill(); txt(T + ' °C', 126, 276, 15.5, '#2b1a29', 'center', 600); beaker(56, 92, 140, 246, 134, sol(q));
      if (ag > 0 || last === 'Ag') { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(126, 240, 52, 5, 0, 0, 7); x.fill(); }
      for (k = 0; k < 3; k++) { var a1 = w * 3 + k * 2; x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2; x.beginPath(); x.ellipse(126, 158 + k * 26, 46, 6, 0, a1, a1 + 2.1); x.stroke(); }
      // 비교 시험관: 처음 색과 지금 색
      [[268, tint(x0), X('처음', 'Start')], [330, q, X('지금', 'Now')]].forEach(function (z) { x.save(); rr(z[0], 104, 34, 142, [0, 0, 17, 17]); x.clip(); x.fillStyle = 'rgba(165,195,215,.35)'; x.fillRect(z[0], 134, 34, 120); x.fillStyle = sol(z[1]); x.fillRect(z[0], 134, 34, 120); x.restore(); x.strokeStyle = 'rgba(90,74,88,.8)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(z[0] - 3, 102); x.lineTo(z[0], 104); x.lineTo(z[0], 229); x.arc(z[0] + 17, 229, 17, Math.PI, 0, true); x.lineTo(z[0] + 34, 102); x.stroke(); txt(z[2], z[0] + 17, 276, 14.5); });
      x.fillStyle = '#8a6a4c'; rr(248, 176, 136, 12, 3); x.fill(); rr(248, 250, 136, 10, 3); x.fill(); x.fillRect(250, 180, 7, 76); x.fillRect(375, 180, 7, 76);
      // 분광기: 램프 → 셀 → 검출기
      var li = rgb(lam), T1 = Math.pow(10, -A(lam)); x.fillStyle = '#4a3d49'; rr(20, 326, 440, 120, 10); x.fill(); x.fillStyle = '#2a2030'; rr(30, 336, 296, 88, 6); x.fill();
      x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(56, 380, 13, 0, 7); x.fill(); txt(X('램프', 'Lamp'), 56, 415, 12.5, '#e9dfe7');
      var g = x.createLinearGradient(69, 0, 112, 0); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, 'rgb(' + li + ')'); x.fillStyle = g; x.fillRect(69, 374, 43, 12); x.fillStyle = '#8d8791'; rr(108, 352, 10, 56, 2); x.fill(); txt(lam + ' nm', 128, 354, 13, '#fff', 'left', 600);
      x.fillStyle = 'rgb(' + li + ')'; x.fillRect(118, 374, 76, 12); g = x.createLinearGradient(194, 0, 234, 0); g.addColorStop(0, 'rgb(' + li + ')'); g.addColorStop(1, 'rgba(' + li + ',' + Math.max(.03, T1) + ')');
      x.fillStyle = 'rgba(235,240,250,.9)'; x.fillRect(194, 350, 40, 64); x.fillStyle = sol(tint(c / 5)); x.fillRect(194, 358, 40, 56); x.fillStyle = g; x.fillRect(194, 374, 40, 12); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(194, 350, 40, 64);
      x.fillStyle = 'rgba(' + li + ',' + Math.max(.03, T1) + ')'; x.fillRect(235, 374, 56, 12); x.fillStyle = '#c9b8c6'; rr(290, 356, 26, 48, 4); x.fill(); txt(X('검출기', 'Detector'), 288, 419, 12, '#e9dfe7');
      x.fillStyle = '#cfe3cf'; rr(338, 342, 110, 50, 5); x.fill(); txt(f(A(lam), 3), 393, 376, 26, '#1b2a1e', 'center', 600); txt(X('흡광도 A', 'Absorbance A'), 393, 415, 13.5, '#e9dfe7');
    }
    LABS.eq = { name: ['평형과 색', 'Equilibrium'], build: build, pick: pick, step: step, draw: draw, graph: graph, reset: reset };
  })();

  /* ───────── 탭과 시간 ───────── */
  var cur = 'titration', TAB = [['titration', ['중화적정', 'Titration']]].concat(Object.keys(LABS).map(function (k) { return [k, LABS[k].name]; }));
  function show(k, push) {
    if (k !== 'titration' && !Object.prototype.hasOwnProperty.call(LABS, k)) k = 'titration'; cur = k;
    TAB.forEach(function (t) { $('lab-' + t[0]).hidden = t[0] !== k; }); $('tabs').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === k); });
    if (LABS[k]) LABS[k].graph();
    if (push) try { var u = new URLSearchParams(location.search); u.set('lab', k); history.replaceState(null, '', '?' + u + location.hash); scrollTo(0, 0); } catch (e) {}
  }
  function words() {
    $('tabs').innerHTML = TAB.map(function (t) { return '<button type="button" data-v="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '">' + X(t[1][0], t[1][1]) + '</button>'; }).join(''); $('tabs').setAttribute('aria-label', X('실험 고르기', 'Choose an experiment'));
    Object.keys(LABS).forEach(function (k) { LABS[k].build($('lab-' + k)); hover(k); new ResizeObserver(function () { if (cur === k) LABS[k].graph(); }).observe($(k + '-gw')); });
  }
  $('tabs').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) show(b.dataset.v, true); });
  Object.keys(LABS).forEach(function (k) { $('lab-' + k).addEventListener('click', function (ev) { var b = ev.target.closest('[data-g] button'); if (!b) return; var g = b.parentNode.dataset.g; press($('lab-' + k), g, b.dataset.v); LABS[k].pick(g, b.dataset.v); }); });
  words(); Object.keys(LABS).forEach(function (k) { LABS[k].reset(); }); show(new URLSearchParams(location.search).get('lab') || 'titration');
  new MutationObserver(function () { words(); show(cur); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  var last = 0;
  requestAnimationFrame(function loop(n) { requestAnimationFrame(loop); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; if (!LABS[cur]) return; tm += dt; LABS[cur].step(dt); LABS[cur].draw(); });
})();
