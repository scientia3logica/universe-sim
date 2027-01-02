/* 학습용 시뮬레이션이 함께 쓰는 화면 부품(window.KIT): 레버·슬라이더·선택 단추·그래프·표. 모양은 lab.css.
   글은 X(한국어, 영어)로 고른다. 언어는 <html lang>. 새 시뮬레이션을 만들 때 물리/로켓(physics/rocket)을 본보기로 쓰면 된다. */
window.KIT = (function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  function en() { return document.documentElement.lang === 'en'; }
  function X(k, e) { return en() ? e : k; }
  function f(x, n) { return (x < 0 && +x.toFixed(n) !== 0 ? '−' : '') + Math.abs(x).toFixed(n); }
  function sup(n) { return String(n).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }); }
  function sci(x, n) { if (!x) return '0'; var p = Math.floor(Math.log10(Math.abs(x)) + 1e-9); return p >= -2 && p < 4 ? f(x, Math.max(0, (n || 2) - p)) : f(x / Math.pow(10, p), n || 2) + '×10' + sup(p); }
  /* ───────── 화면 부품 ───────── */
  function seg(g, items, cur) { return '<div class="seg" data-g="' + g + '">' + items.map(function (i) { return '<button type="button" data-v="' + i[0] + '" aria-pressed="' + (String(i[0]) === String(cur)) + '">' + i[1] + '</button>'; }).join('') + '</div>'; }
  function press(m, g, v) { m.querySelectorAll('[data-g="' + g + '"] button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(v)); }); }
  function slider(id, name, lo, hi, st) { return '<label class="sl"><span>' + name + '</span><output id="o-' + id + '"></output><input type="range" id="' + id + '" min="' + lo + '" max="' + hi + '" step="' + st + '"></label>'; }
  /* 숫자를 직접 적을 수도, 막대로 움직일 수도 있는 칸. bind(id, 읽기, 쓰기)로 값과 잇고 sync(id, 값)으로 화면을 맞춘다 */
  function num(id, name, unit, lo, hi, st) { return '<div class="num"><label for="' + id + '">' + name + '</label><span><input type="number" inputmode="decimal" id="' + id + '" min="' + lo + '" max="' + hi + '" step="any"><i>' + unit + '</i></span><input type="range" id="' + id + '-s" min="' + lo + '" max="' + hi + '" step="' + st + '" aria-label="' + name.replace(/<[^>]*>/g, '') + '"></div>'; }
  function bind(id, set) { var n = $(id), s = $(id + '-s'), lo = +n.min, hi = +n.max; s.oninput = function () { n.value = s.value; set(+s.value); }; n.oninput = function () { var v = parseFloat(n.value); if (isFinite(v) && v >= lo && v <= hi) { s.value = v; set(v); } }; n.onchange = function () { var v = parseFloat(n.value); v = isFinite(v) ? Math.max(lo, Math.min(hi, v)) : +s.value; n.value = v; s.value = v; set(v); }; }
  function sync(id, v, d) { var n = $(id); if (document.activeElement !== n) n.value = +v.toFixed(d === undefined ? 2 : d); $(id + '-s').value = v; }
  function lever(id, a, b, k, d) { return '<button type="button" class="lv" id="' + id + '" role="switch" aria-checked="false" style="--k:' + k + ';--d:' + d + '"><b>' + a + '</b><span class="slot"><i class="arm"></i></span><b>' + b + '</b></button>'; }
  function lay(p, ctl, flow, modes, cur, more, first) { // 세 칸 틀. first = 그래프보다 먼저 보일 것(계산기의 결과)
    return '<section class="ctl">' + ctl + '</section><div class="mid"><div class="stage"><canvas class="lab" id="' + p + '-cv" role="img"></canvas><div class="read"><b id="' + p + '-r0"></b><span id="' + p + '-r1"></span><span id="' + p + '-r2"></span></div></div><div class="flow">' + flow + '</div></div>' +
      '<section class="rt">' + (first || '') + '<h2>' + X('그래프', 'Graph') + '</h2>' + seg('mode', modes, cur) + '<div class="gwrap" id="' + p + '-gw"><svg class="gr" id="' + p + '-gr" role="img"></svg><div class="tip" id="' + p + '-tip" hidden></div></div><p class="hint" id="' + p + '-gn" style="margin:6px 0 0"></p><h2>' + X('지금 일어나는 일', 'What is happening') + '</h2><p class="st" id="' + p + '-st"></p><p class="tx" id="' + p + '-tx"></p><p class="fx" id="' + p + '-fx"></p>' + more + '</section>';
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
    h += '<defs><linearGradient id="' + p + '-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="' + p + '-msk" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '"><rect x="0" y="' + t + '" width="' + W + '" height="' + (H - t - b) + '" fill="url(#' + p + '-fade)"/></mask></defs>'; // 선 아래를 옅게 물들인다
    (o.lines || []).forEach(function (s) { if (s.p.length > 1 && !s.dash && s.fill !== false && o.y[0] >= 0) h += '<path mask="url(#' + p + '-msk)" d="M' + x(s.p[0][0]).toFixed(1) + ' ' + y(o.y[0]) + s.p.map(function (q) { return 'L' + x(q[0]).toFixed(1) + ' ' + y(Math.max(o.y[0], Math.min(o.y[1], q[1]))).toFixed(1); }).join('') + 'L' + x(s.p[s.p.length - 1][0]).toFixed(1) + ' ' + y(o.y[0]) + 'z" fill="' + s.c + '"/>'; });
    (o.lines || []).forEach(function (s) { if (s.p.length > 1) h += '<path d="' + s.p.map(function (q, i) { return (i ? 'L' : 'M') + x(q[0]).toFixed(1) + ' ' + y(Math.max(o.y[0], Math.min(o.y[1], q[1]))).toFixed(1); }).join('') + '" fill="none" stroke="' + s.c + '" stroke-width="' + (s.w || 2.5) + '" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="4 5"' : '') + '/>'; });
    (o.dots || []).forEach(function (d) { h += '<circle cx="' + x(d.x) + '" cy="' + y(d.y) + '" r="' + (d.r || 5) * 2.3 + '" fill="' + d.c + '" opacity=".22"/><circle cx="' + x(d.x) + '" cy="' + y(d.y) + '" r="' + (d.r || 5) + '" fill="' + d.c + '" stroke="var(--pan)" stroke-width="2"/>'; });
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


  /* 언어: ?lang= > evo-lang(사이트 공통) > 브라우저 */
  function lang(go) {
    var ok = function (l) { return l === 'ko' || l === 'en'; }, L = new URLSearchParams(location.search).get('lang');
    if (!ok(L)) try { L = localStorage.getItem('evo-lang'); } catch (e) {}
    if (!ok(L)) L = /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en';
    var b = $('lang'), set = function () { document.documentElement.lang = L; b.textContent = L === 'en' ? '한국어' : 'English'; b.lang = L === 'en' ? 'ko' : 'en'; go(L); };
    b.addEventListener('click', function () { L = L === 'en' ? 'ko' : 'en'; try { localStorage.setItem('evo-lang', L); } catch (e) {} set(); }); set();
  }
  return { $: $, X: X, f: f, sup: sup, sci: sci, seg: seg, press: press, slider: slider, num: num, bind: bind, sync: sync, lever: lever, lay: lay, how: how, chart: chart, hover: hover, near: near, vals: vals, table: table, say: say, read: read, lang: lang };
})();
