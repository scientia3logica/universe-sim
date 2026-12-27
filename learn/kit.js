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


  /* 언어: ?lang= > evo-lang(사이트 공통) > 브라우저 */
  function lang(go) {
    var ok = function (l) { return l === 'ko' || l === 'en'; }, L = new URLSearchParams(location.search).get('lang');
    if (!ok(L)) try { L = localStorage.getItem('evo-lang'); } catch (e) {}
    if (!ok(L)) L = /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en';
    var b = $('lang'), set = function () { document.documentElement.lang = L; b.textContent = L === 'en' ? '한국어' : 'English'; b.lang = L === 'en' ? 'ko' : 'en'; go(L); };
    b.addEventListener('click', function () { L = L === 'en' ? 'ko' : 'en'; try { localStorage.setItem('evo-lang', L); } catch (e) {} set(); }); set();
  }
  return { $: $, X: X, f: f, sup: sup, sci: sci, seg: seg, press: press, slider: slider, lever: lever, lay: lay, how: how, chart: chart, hover: hover, near: near, vals: vals, table: table, say: say, read: read, lang: lang };
})();
