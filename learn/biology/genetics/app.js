/* 유전과 형질 화면. 계산은 gen.js(GEN), 레버·그래프 같은 부품은 ../../kit.js(KIT).
   주제 넷: two(두 형질: 독립·연관·교차), sex(성염색체), abo(복대립), poly(다인자) */
(function () {
  'use strict';
  var K = window.KIT, G = window.GEN, $ = K.$, X = K.X, f = K.f, FONT = '"IBM Plex Sans KR",sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)');
  var o = { topic: 'two', link: false, rep: false, inter: false, r: .1, g1: ['Aa', 'Bb'], g2: ['Aa', 'Bb'], x: true, mo: 'Aa', fa: 'A', b1: 'AO', b2: 'BO', n: 3, q1: 1, q2: 1, sd: 0 };
  var mode = 'n', M, obs, N, rec, list, an = null, tm = 0, x;
  var ORD = { two: ['RL', 'PL', 'WL', 'RS', 'PS', 'WS'], sex: ['f0', 'f1', 'm0', 'm1'], abo: ['A', 'B', 'AB', 'O'] };
  var CP = [['#f2a13c', '#ffe08a'], ['#4f9df0', '#a8e0ff']]; // 부모 1, 2 의 상동 염색체 색

  /* ───────── 지금 고른 교배 ───────── */
  function hap(g) { // 유전자형 → 염색체 두 가닥
    var a = g[0], b = g[1], two = a === 'Aa' && b === 'Bb'; return two && o.rep ? ['Ab', 'aB'] : [a[0] + b[0], a[1] + b[1]];
  }
  function both() { return [o.g1, o.g2].filter(function (g) { return g[0] === 'Aa' && g[1] === 'Bb'; }).length; }
  function model() {
    var P, r = [], i, L = 'ABCD'.slice(0, o.n), pl = function (q) { return q === 2 ? [L, L] : q ? [L, L.toLowerCase()] : [L.toLowerCase(), L.toLowerCase()]; };
    if (o.topic === 'two') { P = [hap(o.g1), hap(o.g2)]; r = [o.link ? o.r : .5]; }
    else if (o.topic === 'sex') P = [[o.mo[0], o.mo[1]], o.x ? [o.fa, 'Y'] : [o.af[0], o.af[1]]];
    else if (o.topic === 'abo') P = [[o.b1[0], o.b1[1]], [o.b2[0], o.b2[1]]];
    else { P = [pl(o.q1), pl(o.q2)]; for (i = 1; i < o.n; i++) r.push(.5); }
    var c = G.cross(o, P[0], P[1], r), ks = ORD[o.topic] || Object.keys(c.ph).map(Number).sort(function (a, b) { return a - b; });
    ks = ks.filter(function (k) { return c.ph[k] > (o.sd && o.topic === 'poly' ? 2e-4 : 0); });
    return { P: P, r: r, c: c, k: ks, p: ks.map(function (k) { return c.ph[k]; }), ratio: G.ratio(ks.map(function (k) { return c.ph[k]; })) };
  }
  o.af = 'Aa';
  function linked() { return o.topic === 'two' && o.link; }
  function born() { // 자손 하나: 두 생식세포를 뽑아 합친다
    var a = G.pick(M.P[0], M.r, Math.random), b = G.pick(M.P[1], M.r, Math.random), k = G.pheno(o, a.g, b.g), v = k;
    if (o.topic === 'sex' && !o.x) k = (Math.random() < .5 ? 'f' : 'm') + k;
    if (o.topic === 'poly' && o.sd) { var u = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); v = k + o.sd * u; k = G.bin(v, o.n); }
    return { a: a, b: b, k: k, v: v };
  }
  function add(c) {
    obs[c.k] = (obs[c.k] || 0) + 1; N++; list.unshift(c); if (list.length > 40) list.pop();
    if (linked()) [[M.P[0], c.a], [M.P[1], c.b]].forEach(function (q) { if (q[0][0][0] !== q[0][1][0] && q[0][0][1] !== q[0][1][1]) { rec[1]++; if (q[1].path[0] !== q[1].path[1]) rec[0]++; } });
  }
  function many(n) { flush(); while (n--) add(born()); upd(); }
  function one() { flush(); an = { c: born(), t: 0 }; if (still.matches) flush(); }
  function flush() { if (an) { if (!an.in) add(an.c); an = null; upd(); } }
  function reset() { an = null; M = model(); obs = {}; N = 0; rec = [0, 0]; list = []; upd(); }

  /* ───────── 이름 ───────── */
  function unit(n) { return n + (o.topic === 'two' || o.topic === 'poly' ? X('마리', '') : X('명', '')); }
  function name(k) {
    if (o.topic === 'two') return { R: X('빨간 몸', 'red'), P: X('분홍 몸', 'pink'), W: X('흰 몸', 'white') }[k[0]] + X(' · ', ', ') + (k[1] === 'L' ? X('긴 귀', 'long ears') : X('짧은 귀', 'short ears'));
    if (o.topic === 'sex') return (k[0] === 'f' ? X('딸', 'daughter') : X('아들', 'son')) + ' · ' + (k[1] === '0' ? X('정상', 'normal') : X('색맹', 'color-blind'));
    if (o.topic === 'abo') return X(k + '형', 'type ' + k);
    return o.sd ? X('진하기 ', 'shade ') + f(k / 2, 1) : X('대문자 ' + k + '개', k + ' capital' + (k === 1 ? '' : 's'));
  }
  var XC = { A: 'Xᴬ', a: 'Xᵃ' };
  function geno(h) { // 부모·자손의 유전자형(글)
    if (o.topic === 'sex' && o.x) return h[1] === 'Y' ? XC[h[0]] + 'Y' : h[0] <= h[1] ? XC[h[0]] + XC[h[1]] : XC[h[1]] + XC[h[0]];
    if (o.topic === 'abo') return h[0] <= h[1] ? h[0] + h[1] : h[1] + h[0];
    return h[0].split('').map(function (c, i) { return c <= h[1][i] ? c + h[1][i] : h[1][i] + c; }).join('');
  }
  function gname(g) { return o.topic === 'sex' && o.x ? (g === 'Y' ? 'Y' : XC[g]) : g; }
  function pct(p) { return +(p * 100).toFixed(p < .1 && p * 1000 % 10 > .05 ? 2 : 1) + '%'; }

  /* ───────── 그림: 동물, 사람 ───────── */
  function hue(v) { var u = Math.max(0, Math.min(1, v / (2 * o.n))), a = [214, 236, 250], b = [22, 52, 120]; return 'rgb(' + a.map(function (q, i) { return Math.round(q + (b[i] - q) * u); }) + ')'; }
  function critter(c, col, long, dark) { // 가상의 동물. 중심 (0,0), 높이 약 100
    c.lineWidth = 3; c.strokeStyle = 'rgba(20,30,40,.55)'; c.fillStyle = col;
    [-1, 1].forEach(function (d) { c.save(); c.translate(d * 14, -14); c.rotate(d * (long ? .16 : .3)); c.beginPath(); c.ellipse(0, long ? -22 : -13, long ? 8 : 9, long ? 27 : 12, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,150,170,.55)'; c.beginPath(); c.ellipse(0, long ? -22 : -14, 3.6, long ? 18 : 6, 0, 0, 7); c.fill(); c.fillStyle = col; c.restore(); });
    c.beginPath(); c.ellipse(0, 32, 23, 17, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, 3, 29, 25, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = dark ? '#fff' : '#17202b'; [-11, 11].forEach(function (d) { c.beginPath(); c.arc(d, 0, 3.8, 0, 7); c.fill(); }); c.strokeStyle = c.fillStyle; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(0, 7, 6, .3, Math.PI - .3); c.stroke();
    c.fillStyle = 'rgba(255,110,130,.4)'; [-19, 19].forEach(function (d) { c.beginPath(); c.arc(d, 9, 4.5, 0, 7); c.fill(); });
  }
  function person(c, girl) { // 머리와 어깨
    c.fillStyle = '#4a3b36'; c.beginPath(); if (girl) c.roundRect(-27, -40, 54, 62, [27, 27, 12, 12]); else c.roundRect(-25, -40, 50, 38, [24, 24, 6, 6]); c.fill();
    c.fillStyle = girl ? '#e58aa8' : '#6aa6d8'; c.beginPath(); c.roundRect(-30, 24, 60, 26, [20, 20, 4, 4]); c.fill(); c.fillStyle = '#eec39f'; c.fillRect(-7, 12, 14, 16); c.beginPath(); c.ellipse(0, -5, 21, 24, 0, 0, 7); c.fill();
    c.fillStyle = '#4a3b36'; c.beginPath(); c.ellipse(0, -25, 21, 9, 0, Math.PI, 0); c.fill(); c.fillStyle = '#2b2220'; [-8, 8].forEach(function (d) { c.beginPath(); c.arc(d, -5, 2.9, 0, 7); c.fill(); }); c.strokeStyle = '#a5563f'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4, 6, .35, Math.PI - .35); c.stroke();
  }
  function eye(c, bad) { // 그 사람이 보는 빨강·초록 점판
    var d = [[0, -7], [7, -3], [6, 5], [-1, 8], [-7, 4], [-7, -4], [0, 0]]; c.fillStyle = '#fff'; c.beginPath(); c.arc(28, 26, 19, 0, 7); c.fill(); d.forEach(function (q, i) { c.fillStyle = bad ? (i % 2 ? '#a08a3c' : '#b39b4a') : (i % 2 ? '#d8402f' : '#35a04a'); c.beginPath(); c.arc(28 + q[0] * 1.55, 26 + q[1] * 1.45, 4.4, 0, 7); c.fill(); });
  }
  function drop(c, k) { c.fillStyle = '#d3303c'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(27, -2); c.bezierCurveTo(33, 11, 49, 20, 49, 32); c.arc(27, 32, 22, 0, Math.PI); c.bezierCurveTo(5, 20, 21, 11, 27, -2); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '600 ' + (k === 'AB' ? 22 : 27) + 'px ' + FONT; c.textAlign = 'center'; c.fillText(k, 27, 42); }
  var cache = {};
  function sprite(k) { // 표현형 하나의 그림(120×120, 2배 해상도)
    var id = o.topic + k + '/' + o.n; if (cache[id]) return cache[id]; var e = document.createElement('canvas'), c = e.getContext('2d'); e.width = e.height = 240; c.scale(2, 2); c.translate(60, 66);
    if (o.topic === 'two') critter(c, { R: '#e8524a', P: '#f4a3b4', W: '#f7f4ee' }[k[0]], k[1] === 'L');
    else if (o.topic === 'poly') critter(c, hue(o.sd ? k / 2 : k), false, (o.sd ? k / 2 : k) > o.n);
    else if (o.topic === 'sex') { person(c, k[0] === 'f'); eye(c, k[1] === '1'); } else { person(c, false); drop(c, k); }
    return cache[id] = e;
  }
  function url(k) { var e = sprite(k); return e.url || (e.url = e.toDataURL()); }
  function pk(h) { // 부모의 표현형 그림
    var a = h[0], b = h[1], k = G.pheno(o, a, b); return o.topic === 'poly' && o.sd ? k * 2 : k; }

  /* ───────── 염색체 ───────── */
  function pairs() { // 염색체 쌍마다 { loci: 유전자 자리 번호들, L: 길이 }
    if (o.topic === 'two') return o.link ? [{ i: [0, 1], L: 84 }] : [{ i: [0], L: 78 }, { i: [1], L: 54 }];
    if (o.topic === 'poly') return M.r.concat(0).map(function (_, i) { return { i: [i], L: 74 - i * 9 }; });
    return [{ i: [0], L: 70 }];
  }
  function width(ps) { return ps.length * 42 + (ps.length - 1) * (ps.length > 2 ? 4 : 12); }
  function rod(cx, y, L, col, al) { // 유전자 자리가 하나인 염색체. 잘록한 곳이 동원체
    var Y = al === 'Y', l = Y ? 34 : L; seg(cx, y, y + l, col, 3); if (al) band(cx, Y ? y + l - 11 : y + l * .62, al, Y);
  }
  function seg(cx, a, b, col, r) { var g = x.createLinearGradient(cx - 8, 0, cx + 8, 0); g.addColorStop(0, col); g.addColorStop(.35, '#fff'); g.addColorStop(.6, col); g.addColorStop(1, col); x.fillStyle = col; if (r === 3) { x.beginPath(); x.roundRect(cx - 8, a, 16, 13, 7); x.fill(); x.beginPath(); x.roundRect(cx - 8, a + 12, 16, b - a - 12, 7); x.fill(); } else { x.beginPath(); x.roundRect(cx - 8, a, 16, b - a, r); x.fill(); } x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(cx - 4, a + 5, 2.5, b - a - 10); }
  function band(cx, y, al, Y) { x.fillStyle = Y ? 'rgba(0,0,0,.5)' : '#10201a'; x.beginPath(); x.roundRect(cx - 9.5, y - 9, 19, 18, 5); x.fill(); x.fillStyle = '#fff'; x.font = '600 14px ' + FONT; x.textAlign = 'center'; x.fillText(al, cx, y + 5); }
  /* 두 유전자가 함께 있는 염색체: 위 토막과 아래 토막의 x 와 색을 따로 받는다(교차하면 달라진다) */
  function duo(ux, lx, y, L, uc, lc, ua, la) { var m = y + L * .58; if (Math.abs(ux - lx) > .5) { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(ux, m - 2); x.lineTo(lx, m + 2); x.stroke(); } x.fillStyle = uc; x.beginPath(); x.roundRect(ux - 8, y, 16, 13, 7); x.fill(); x.beginPath(); x.roundRect(ux - 8, y + 12, 16, m - y - 12, [7, 7, 0, 0]); x.fill(); x.fillStyle = lc; x.beginPath(); x.roundRect(lx - 8, m, 16, y + L - m, [0, 0, 8, 8]); x.fill(); band(ux, y + L * .36, ua); band(lx, y + L * .8, la); }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function pic(k, cx, cy, s) { x.drawImage(sprite(k), cx - s / 2, cy - s / 2, s, s); }
  function label(t, cx, y, al, size, col) { x.font = (al || 400) + ' ' + (size || 14) + 'px ' + FONT; x.fillStyle = col || '#fff'; x.textAlign = 'center'; x.fillText(t, cx, y); }

  function draw(dt) {
    var c = $('g-cv'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, i; if (!W) return; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1f4a35'); g.addColorStop(1, '#12291e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    var ps = pairs(), wd = width(ps), top = 92, rows = H > 520 ? 2 : 1, cell = Math.max(44, Math.min(62, W / 9)), strip = rows * cell + 34, half = W / 2, free = H - top - strip;
    var s = Math.min((free - 34) / 196, (half - 14) / (wd + 84), 1.9), yP = top + 22, yC = yP + 92 * s + Math.max(20, (free - 34 - 184 * s) * .6) + 10, t = an ? (an.t += dt) / 2.6 : 0, C = an ? an.c : list[0];
    // 부모
    [0, 1].forEach(function (q) {
      var cx = half * (q + .5), h = M.P[q], z = q ? 'b' : 'a', G1 = C && C[z], X0 = cx - (wd + 70) / 2 * s, dim = an && t > .42 ? .35 : 1, nm = o.topic === 'sex' ? (q ? X('아버지', 'Father') : X('어머니', 'Mother')) : X('부모 ', 'Parent ') + (q + 1);
      label(nm + '  ' + geno(h), cx, top + 10, 500, 15);
      pic(o.topic === 'sex' ? (q ? 'm' : 'f') + (o.x ? pk(h)[1] : G.pheno(o, h[0], h[1])) : pk(h), X0 + 30 * s, yP + 42 * s, 84 * s);
      ps.forEach(function (p, j) {
        var bx = X0 + 70 * s + (j * 42 + j * (ps.length > 2 ? 4 : 12) + 21) * s, gap = 11 * s, xs = [bx - gap, bx + gap], cs = CP[q], L = p.L;
        // 자손에게 가는 자리
        var tx = half + ((j - (ps.length - 1) / 2) * (42 + (ps.length > 2 ? 4 : 12)) + (q ? 11 : -11) + 32) * s, mv = an ? ease((t - .42) / .36) : 0;
        x.save(); var sc = function (px, py, fn) { x.save(); x.translate(px, py); x.scale(s, s); fn(); x.restore(); };
        if (p.i.length === 2) {
          var cr = an && G1.path[0] !== G1.path[1], w = cr ? ease((t - .1) / .24) : 0, st = G1 ? G1.path[0] : 0;
          [0, 1].forEach(function (k) { var mine = an && k === st, al = mine ? 1 : dim; x.globalAlpha = al; var ux = xs[k], dn = xs[1 - k]; // 교차하면 아래 토막만 반대쪽으로 옮겨 간다
            if (!cr || w < 1e-3) { if (!mine || mv === 0) sc(ux, yP, function () { duo(0, 0, 0, L, cs[k], cs[k], h[k][0], h[k][1]); }); }
            else if (w < 1) sc(0, yP, function () { duo(ux / s, (ux + (dn - ux) * w) / s, 0, L, cs[k], cs[k], h[k][0], h[k][1]); });
            else if (!mine || mv === 0) sc(ux, yP, function () { duo(0, 0, 0, L, cs[k], cs[1 - k], h[k][0], h[1 - k][1]); }); });
          if (cr && t > .08 && t < .5) { x.globalAlpha = 1; label(X('교차!', 'Crossover!'), bx, yP + L * s + 18, 600, 15, '#ffe08a'); }
          x.globalAlpha = 1;
          if (C) kid(p, C, q, tx, xs[st], mv, L, sc, cs);
        } else {
          var ch = G1 ? G1.path[p.i[0]] : 0; [0, 1].forEach(function (k) { if (an && k === ch && mv > 0) return; x.globalAlpha = an && k !== ch ? dim : 1; sc(xs[k], yP, function () { rod(0, 0, L, cs[k], h[k][p.i[0]]); }); }); x.globalAlpha = 1;
          if (C && (!an || mv > 0)) { var u = an ? mv : 1; sc(xs[ch] + (tx - xs[ch]) * u, yP + (yC - yP) * u, function () { rod(0, 0, L, cs[ch], h[ch][p.i[0]]); }); }
        }
        x.restore();
      });
    });
    function kid(p, C, q, tx, from, mv, L, sc, cs) { if (an && !mv) return; var u = an ? mv : 1, P = C[q ? 'b' : 'a'], h = M.P[q]; sc(from + (tx - from) * u, yP + (yC - yP) * u, function () { duo(0, 0, 0, L, cs[P.path[0]], cs[P.path[1]], h[P.path[0]][0], h[P.path[1]][1]); }); }
    // 자손
    var pop = an ? ease((t - .78) / .14) : 1; if (C && pop > 0) { var kx = half - (wd / 2 + 18) * s; pic(C.k, kx, yC + 40 * s, 88 * s * pop); if (pop === 1) label(X('자손  ', 'Offspring  ') + geno([C.a.g, C.b.g]), half, yC - 10, 500, 15); }
    if (!C) label(X('아래 단추를 누르면 자손이 태어나요', 'Press a button below to make offspring'), half, yC + 40 * s, 400, 15, '#cfe6d8');
    if (an && t >= .92 && !an.in) { an.in = true; add(an.c); upd(); } if (an && t >= 1) an = null;
    // 최근 자손
    x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, H - strip, W, strip); x.textAlign = 'left'; x.font = '400 13.5px ' + FONT; x.fillStyle = '#cfe6d8'; x.fillText(N ? X('최근 자손(왼쪽이 가장 새로 태어난 자손)', 'Latest offspring (newest on the left)') : X('태어난 자손이 여기에 모여요', 'Offspring gather here'), 12, H - strip + 19);
    var per = Math.floor((W - 16) / cell); for (i = 0; i < Math.min(list.length, per * rows); i++) pic(list[i].k, 8 + cell * (i % per + .5), H - strip + 28 + cell * (Math.floor(i / per) + .5), cell);
  }

  /* ───────── 조절판 ───────── */
  function build() {
    var h = '<h2>' + X('무엇을 알아볼까요', 'Topic') + '</h2>' + K.seg('topic', [['two', X('두 형질, 연관', 'Two traits, linkage')], ['sex', X('성염색체 유전', 'Sex-linked')], ['abo', X('ABO 혈액형', 'ABO blood type')], ['poly', X('다인자 유전', 'Polygenic')]], o.topic).replace('"seg"', '"seg wrap"');
    var S3 = function (a) { return [a + a, a + a.toLowerCase(), a.toLowerCase() + a.toLowerCase()].map(function (v) { return [v, v]; }); }, T = function (a, b) { return '<h2>' + X(a, b) + '</h2>'; };
    if (o.topic === 'two') h += T('유전자가 있는 곳', 'Where the genes are') + K.lever('g-link', X('독립<small>다른 염색체</small>', 'Independent<small>different chromosomes</small>'), X('연관<small>같은 염색체</small>', 'Linked<small>same chromosome</small>'), '#7fe0a0', '#1d6b3a') + K.lever('g-rep', X('상인<small>AB / ab</small>', 'Coupling<small>AB / ab</small>'), X('상반<small>Ab / aB</small>', 'Repulsion<small>Ab / aB</small>'), '#ffc36b', '#8a4a10') + K.slider('g-r', X('교차로 섞이는 비율(재조합률)', 'Recombination rate'), 0, 50, 1) +
      T('몸 색의 우열', 'Dominance of body color') + K.lever('g-int', X('완전 우성<small>Aa는 빨강</small>', 'Complete<small>Aa is red</small>'), X('중간 유전<small>Aa는 분홍</small>', 'Incomplete<small>Aa is pink</small>'), '#ff8fa8', '#8a1f3c') +
      T('부모 1', 'Parent 1') + K.seg('g1a', S3('A'), o.g1[0]) + K.seg('g1b', S3('B'), o.g1[1]) + T('부모 2', 'Parent 2') + K.seg('g2a', S3('A'), o.g2[0]) + K.seg('g2b', S3('B'), o.g2[1]) +
      '<div class="row"><button type="button" data-pre="f">' + X('이형접합끼리', 'Both AaBb') + '</button><button type="button" data-pre="t">' + X('검정교배', 'Testcross') + '</button></div>';
    else if (o.topic === 'sex') { var s = function (a, b) { return [[a, 'X<sup>A</sup>X<sup>A</sup>'], [b, 'X<sup>A</sup>X<sup>a</sup>'], ['aa', 'X<sup>a</sup>X<sup>a</sup>']]; };
      h += T('유전자가 있는 곳', 'Where the gene is') + K.lever('g-x', X('X 염색체<small>실제 적록 색맹</small>', 'X chromosome<small>real color blindness</small>'), X('상염색체<small>만약에</small>', 'Autosome<small>what if</small>'), '#ff9cca', '#7c1d52') + T('어머니', 'Mother') + K.seg('mo', o.x ? s('AA', 'Aa') : S3('A'), o.mo) + T('아버지', 'Father') + (o.x ? K.seg('fa', [['A', 'X<sup>A</sup>Y'], ['a', 'X<sup>a</sup>Y']], o.fa) : K.seg('af', S3('A'), o.af)) + '<p class="hint" style="margin-top:12px">' + X('A는 정상, a는 적록 색맹 유전자예요. 그림 속 동그란 판은 그 사람 눈에 보이는 빨강과 초록이에요.', 'A is the normal allele and a is red–green color blindness. The round plate shows how that person sees red and green.') + '</p>'; }
    else if (o.topic === 'abo') { var B = ['AA', 'AO', 'BB', 'BO', 'AB', 'OO'].map(function (v) { return [v, v]; }); h += T('부모 1', 'Parent 1') + K.seg('b1', B, o.b1) + T('부모 2', 'Parent 2') + K.seg('b2', B, o.b2) + '<p class="hint" style="margin-top:12px">' + X('대립유전자가 A, B, O 세 가지인 복대립 유전이에요. A와 B는 우열이 없고(공동 우성), 둘 다 O에 대해 우성이에요.', 'There are three alleles: A, B and O. A and B are codominant, and both are dominant over O.') + '</p>'; }
    else { var Q = [[2, X('모두 우성', 'All capital')], [1, X('모두 이형', 'All hetero')], [0, X('모두 열성', 'All small')]]; h += T('털색을 정하는 유전자 쌍', 'Gene pairs for fur shade') + K.seg('n', [1, 2, 3, 4].map(function (n) { return [n, X(n + '쌍', String(n))]; }), o.n) + T('부모 1', 'Parent 1') + K.seg('q1', Q, o.q1) + T('부모 2', 'Parent 2') + K.seg('q2', Q, o.q2) + T('환경의 영향', 'Environment') + K.slider('g-sd', X('환경이 바꾸는 정도', 'Spread from environment'), 0, 1, .1) + '<p class="hint">' + X('대문자 유전자가 하나 늘 때마다 털색이 한 단계 진해져요.', 'Each capital allele makes the fur one step darker.') + '</p>'; }
    var modes = [['n', X('자손 비율', 'Ratio')], ['q', X('퍼넷 사각형', 'Punnett square')]]; if (o.topic === 'two') modes.push(['r', X('재조합률', 'Recombination')]); else if (mode === 'r') mode = 'n';
    $('ge').innerHTML = K.lay('g', h, '<div class="row" style="margin-top:0"><button type="button" class="pri" data-add="1">' + X('자손 하나 보기', 'Watch one') + '</button><button type="button" data-add="10">+10</button><button type="button" data-add="100">+100</button><button type="button" data-add="1000">+1000</button><button type="button" id="g-rs">' + X('처음부터', 'Start over') + '</button></div>', modes, mode, '<div id="g-v"></div>' + K.how([
      X('부모마다 생식세포를 하나씩 확률대로 뽑아 합쳐요. 예상 비율은 가능한 생식세포 조합을 모두 더한 정확한 값이에요.', 'Each parent contributes one random gamete. Expected ratios add up every possible pair of gametes exactly.'),
      X('두 형질과 다인자의 동물은 가상의 동물이에요. 실제로는 완두의 씨 모양과 색이 독립유전, 스위트피의 꽃 색과 꽃가루 모양이 연관의 대표 예예요. 초파리의 검은 몸과 흔적 날개 유전자는 재조합률이 약 17%예요.', 'The animal is made up. Real examples: pea seed shape and color assort independently; sweet pea flower color and pollen shape are linked. Black body and vestigial wings in fruit flies recombine about 17% of the time.'),
      X('재조합률은 아무리 멀어도 50%를 넘지 않아요. 한 번의 교차에는 염색 분체 4개 가운데 2개만 참여하기 때문이에요. 두 부모의 재조합률이 같다고 놓았어요(수컷 초파리는 교차가 거의 없어요).', 'Recombination never exceeds 50%, since one crossover involves only 2 of the 4 chromatids. Both parents get the same rate here (male fruit flies hardly recombine at all).'),
      X('돌연변이, 생존율 차이, 색맹의 여러 종류는 넣지 않았어요. 다인자 유전은 모든 유전자의 효과가 같고 서로 독립이라고 단순화했어요.', 'Mutation, survival differences and the several kinds of color blindness are left out. Polygenic effects are taken as equal and independent.')]));
    K.hover('g');
  }
  var KEY = { g1a: ['g1', 0], g1b: ['g1', 1], g2a: ['g2', 0], g2b: ['g2', 1] };
  $('ge').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var q = b.closest('[data-g]'), id = b.id;
    if (b.dataset.add) return b.dataset.add === '1' ? one() : many(+b.dataset.add);
    if (id === 'g-rs') return reset();
    if (b.dataset.pre) { o.g1 = ['Aa', 'Bb']; o.g2 = b.dataset.pre === 'f' ? ['Aa', 'Bb'] : ['aa', 'bb']; return reset(); }
    if (id === 'g-link') o.link = !o.link; else if (id === 'g-rep') o.rep = !o.rep; else if (id === 'g-int') o.inter = !o.inter; else if (id === 'g-x') { o.x = !o.x; build(); reset(); $('g-x').focus({ preventScroll: true }); return; }
    else if (q) { var k = q.dataset.g, v = b.dataset.v;
      if (k === 'mode') { mode = v; return upd(); }
      if (k === 'topic') { if (v === o.topic) return; o.topic = v; build(); reset(); q = document.querySelector('[data-g=topic] [aria-pressed=true]'); return q.focus({ preventScroll: true }); }
      if (KEY[k]) o[KEY[k][0]][KEY[k][1]] = v; else o[k] = k === 'n' || k === 'q1' || k === 'q2' ? +v : v;
    } else return;
    reset();
  });
  $('ge').addEventListener('input', function (e) { if (e.target.id === 'g-r') o.r = e.target.value / 100; else if (e.target.id === 'g-sd') o.sd = +e.target.value; else return; reset(); });

  /* ───────── 그래프 ───────── */
  function bars() { // 막대 = 태어난 자손, 흰 선 = 예상
    var g = $('g-gr'), W = g.clientWidth, H = 290, l = 44, r = 8, t = 28, b = 74, n = M.k.length, bw = (W - l - r) / n, mx = 0, h = ''; if (!W) return;
    M.k.forEach(function (k, i) { mx = Math.max(mx, M.p[i], N ? (obs[k] || 0) / N : 0); }); mx = Math.min(1, Math.ceil(mx * 1.12 * 10) / 10); var y = function (v) { return t + (H - t - b) * (1 - v / mx); };
    for (var i = 0; i <= 4; i++) h += '<path d="M' + l + ' ' + y(mx * i / 4) + 'H' + (W - r) + '" stroke="rgba(205,240,220,' + (i ? .13 : .45) + ')"/><text x="' + (l - 6) + '" y="' + (y(mx * i / 4) + 4) + '" text-anchor="end">' + +(mx * 25 * i).toFixed(1) + '%</text>';
    M.k.forEach(function (k, i) { var a = l + bw * i, c = a + bw / 2, w = Math.min(54, bw * .66), v = N ? (obs[k] || 0) / N : 0, q = y(v), rr = Math.min(4, y(0) - q), im = Math.min(52, bw * 1.04);
      if (v > 0) h += '<path d="M' + (c - w / 2) + ' ' + y(0) + 'V' + (q + rr) + 'q0 -' + rr + ' ' + rr + ' -' + rr + 'H' + (c + w / 2 - rr) + 'q' + rr + ' 0 ' + rr + ' ' + rr + 'V' + y(0) + 'z" fill="#199e70"/>';
      h += '<path d="M' + (c - w / 2 - 3) + ' ' + y(M.p[i]) + 'H' + (c + w / 2 + 3) + '" stroke="#fff" stroke-width="2.5"/>';
      if (n < 8) h += '<text class="hl" x="' + c + '" y="' + (Math.min(q, y(M.p[i])) - 7) + '" text-anchor="middle">' + (N ? obs[k] || 0 : pct(M.p[i])) + '</text>';
      if (n >= 10) im = k % 2 ? 0 : Math.min(44, bw * 2.1); if (im) h += '<image href="' + url(k) + '" x="' + (c - im / 2) + '" y="' + (H - b + 2) + '" width="' + im + '" height="' + im + '"/>';
      if (n >= 10 ? k % 2 === 0 : true) h += '<text x="' + c + '" y="' + (H - 6) + '" text-anchor="middle">' + (o.topic === 'poly' ? (o.sd ? k / 2 : k) : M.ratio ? M.ratio[i] : pct(M.p[i])) + '</text>'; });
    h += '<path d="M' + (W - r - 150) + ' 7h12v9h-12z" fill="#199e70"/><text class="hl" x="' + (W - r - 133) + '" y="16">' + X('태어난 자손', 'Born') + '</text><path d="M' + (W - r - 52) + ' 12h16" stroke="#fff" stroke-width="2.5"/><text class="hl" x="' + (W - r - 32) + '" y="16">' + X('예상', 'Exp.') + '</text>';
    svg(h, W, H, X('자손 비율 막대그래프', 'Bar chart of offspring ratios'));
  }
  function svg(h, W, H, t) { var g = $('g-gr'); g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.style.height = H + 'px'; g.innerHTML = h; g.setAttribute('aria-label', t); }
  function square() { // 퍼넷 사각형: 칸 = 가로 생식세포 × 세로 생식세포
    var g = $('g-gr'), W = g.clientWidth; if (!W) return; var fold = function (a) { if (o.topic !== 'poly') return a; var m = {}; a.forEach(function (q) { var k = G.count(q.g); m[k] = (m[k] || 0) + q.p; }); return Object.keys(m).map(function (k) { return { g: +k, p: m[k] }; }); };
    var srt = function (a) { return a.slice().sort(function (p, q) { return p.g < q.g ? -1 : 1; }); }, A = srt(fold(M.c.A)), B = srt(fold(M.c.B)), l = 58, t = 62, cw = Math.min((W - l - 2) / B.length, 130), ch = Math.min(cw, 86), h = '', gn = function (q) { return o.topic === 'poly' ? X(q.g + '개', String(q.g)) : gname(q.g); };
    h += '<text x="' + (l + cw * B.length / 2) + '" y="14" text-anchor="middle">' + (o.topic === 'sex' ? X('아버지의 생식세포', "Father's gametes") : X('부모 2의 생식세포', "Parent 2's gametes")) + '</text><text x="2" y="' + (t - 22) + '">' + (o.topic === 'sex' ? X('어머니', 'Mother') : X('부모 1', 'Parent 1')) + '</text>';
    B.forEach(function (b, j) { h += '<text class="hl on" x="' + (l + cw * (j + .5)) + '" y="' + (t - 24) + '" text-anchor="middle">' + gn(b) + '</text><text x="' + (l + cw * (j + .5)) + '" y="' + (t - 8) + '" text-anchor="middle">' + pct(b.p) + '</text>'; });
    A.forEach(function (a, i) { var y = t + ch * i; h += '<text class="hl on" x="' + (l - 8) + '" y="' + (y + ch / 2 - 2) + '" text-anchor="end">' + gn(a) + '</text><text x="' + (l - 8) + '" y="' + (y + ch / 2 + 14) + '" text-anchor="end">' + pct(a.p) + '</text>';
      B.forEach(function (b, j) { var X1 = l + cw * j, k = o.topic === 'poly' ? a.g + b.g : G.pheno(o, a.g, b.g), im = Math.min(cw * .74, ch - 24); if (o.topic === 'sex' && !o.x) k = 'f' + k; if (o.topic === 'poly' && o.sd) k *= 2;
        h += '<rect x="' + (X1 + 1) + '" y="' + (y + 1) + '" width="' + (cw - 2) + '" height="' + (ch - 2) + '" rx="6" fill="#20342a"/><image href="' + url(k) + '" x="' + (X1 + cw / 2 - im / 2) + '" y="' + (y + 2) + '" width="' + im + '" height="' + im + '"/><text x="' + (X1 + cw / 2) + '" y="' + (y + ch - 7) + '" text-anchor="middle">' + pct(a.p * b.p) + '</text>'; }); });
    svg(h, W, t + ch * A.length + 4, X('퍼넷 사각형', 'Punnett square'));
  }
  function rate() { // 재조합률에 따라 표현형 비율이 어떻게 바뀌나
    var L = {}, ks = [], r; for (r = 0; r <= 50; r += 2) { var c = G.cross(o, M.P[0], M.P[1], [r / 100]).ph; ORD.two.forEach(function (k) { if (c[k] > 0 && ks.indexOf(k) < 0) ks.push(k); (L[k] = L[k] || []).push([r, (c[k] || 0) * 100]); }); }
    ks = ORD.two.filter(function (k) { return ks.indexOf(k) >= 0; }); var grp = [], col = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#9085e9'];
    ks.forEach(function (k) { var s = grp.filter(function (q) { return q.p.every(function (v, i) { return Math.abs(v[1] - L[k][i][1]) < 1e-9; }); })[0]; if (s) s.k.push(k); else grp.push({ k: [k], p: L[k] }); });
    var mx = 0; grp.forEach(function (s) { s.p.forEach(function (q) { mx = Math.max(mx, q[1]); }); }); var now = o.link ? o.r * 100 : 50; $('g-gr').style.height = '290px';
    K.chart('g', { x: [0, 50], y: [0, Math.min(100, Math.ceil(mx / 10 + .5) * 10)], xl: X('재조합률 (%)', 'Recombination rate (%)'), yl: X('자손 가운데 비율 (%)', 'Share of offspring (%)'),
      lines: grp.map(function (s, i) { return { p: s.p, c: col[i] }; }), dots: grp.map(function (s, i) { return { x: now, y: G.cross(o, M.P[0], M.P[1], [now / 100]).ph[s.k[0]] * 100 || 0, c: col[i], r: 6 }; }),
      extra: function (X0, Y0) { return '<path d="M' + X0(now) + ' 26V' + Y0(0) + '" stroke="#fff" stroke-dasharray="4 4" opacity=".6"/>'; },
      hov: function (v) { v = Math.round(v / 2) * 2; return { x: v, t: v + '%: ' + grp.map(function (s) { return f(K.near(s.p, v)[1], 1) + '%'; }).join(' / ') }; } });
    return '<span id="leg">' + grp.map(function (s, i) { return '<span><i style="background:' + col[i] + '"></i>' + s.k.map(name).join(X(' 그리고 ', ' and ')) + '</span>'; }).join('') + '</span>';
  }

  /* ───────── 설명 ───────── */
  function rt() { return M.ratio ? M.ratio.join(' : ') : M.p.map(pct).join(' : '); }
  function say() {
    var T = o.topic, a = '', b = '', c = '', d = both();
    if (T === 'two') {
      var A = M.c.A.map(function (q) { return q.g + ' ' + pct(q.p); }).join(', '), B = M.c.B.map(function (q) { return q.g + ' ' + pct(q.p); }).join(', ');
      if (!d) { a = X('예상 비율 ' + rt(), 'Expected ratio ' + rt()); b = X('두 부모 모두 AaBb가 아니라서 연관이든 독립이든 결과가 같아요. 한쪽을 Aa와 Bb로 바꾸면 연관의 효과가 보여요.', 'Neither parent is AaBb, so linkage changes nothing here. Set one parent to Aa and Bb to see its effect.'); }
      else if (!o.link) { a = X('독립유전: ' + rt(), 'Independent: ' + rt()); b = X('A와 B가 다른 염색체에 있어서 서로 상관없이 나뉘어요. 그래서 한 형질의 확률과 다른 형질의 확률을 곱하면 돼요.', 'A and B sit on different chromosomes and separate independently, so you multiply the two probabilities.'); }
      else if (o.r === 0) { a = X('완전 연관: ' + rt(), 'Complete linkage: ' + rt()); b = X('A와 B가 한 염색체에 묶여 함께 움직여요. 교차가 없으면 AaBb가 만드는 생식세포는 네 종류가 아니라 두 종류뿐이에요.', 'A and B travel together on one chromosome. Without crossing over, an AaBb parent makes only two kinds of gametes, not four.'); }
      else if (o.r >= .5) { a = X('재조합률 50%: 독립유전과 똑같아요', 'At 50% it looks independent'); b = X('같은 염색체에 있어도 아주 멀리 떨어져 있으면 교차가 잦아서 독립유전과 구별할 수 없어요.', 'Even on one chromosome, genes that lie far apart cross over so often that they look independent.'); }
      else { a = X('연관과 교차: 재조합률 ' + f(o.r * 100, 0) + '%', 'Linkage with crossing over: ' + f(o.r * 100, 0) + '%'); b = X('감수 분열 때 상동 염색체가 토막을 맞바꾸면 부모에게 없던 조합이 생겨요. 두 유전자가 멀수록 재조합률이 커서, 유전자 지도에서는 이 값을 거리로 써요(약 ' + f(o.r * 100, 0) + ' cM).', 'When homologs swap segments in meiosis, new combinations appear. The farther apart two genes are, the higher the rate, so maps use it as distance (about ' + f(o.r * 100, 0) + ' cM).'); }
      c = X('부모 1의 생식세포: ', "Parent 1's gametes: ") + A + '<br>' + X('부모 2의 생식세포: ', "Parent 2's gametes: ") + B + (o.link && d ? '<br>' + X('재조합률 = 재조합된 생식세포 ÷ 전체 생식세포', 'Recombination rate = recombinant gametes ÷ all gametes') : '');
    } else if (T === 'sex') {
      var ps = M.c.ph, sb = 2 * (ps.m1 || 0), db = 2 * (ps.f1 || 0);
      a = X('색맹일 확률: 아들 ' + pct(sb) + ', 딸 ' + pct(db), 'Color-blind: sons ' + pct(sb) + ', daughters ' + pct(db));
      b = o.x ? X('아들은 X 염색체를 어머니에게서만 받아요. 하나뿐인 X에 a가 있으면 바로 색맹이 돼요. 딸은 두 X에 모두 a가 있어야 색맹이라서, 색맹은 남자에게 더 많아요.', 'Sons get their only X from their mother, so a single a causes color blindness. Daughters need a on both X chromosomes, which is why it is more common in men.') : X('상염색체에 있다면 아들과 딸의 확률이 똑같아져요. 성별에 따라 비율이 다르면 성염색체 유전을 의심할 수 있어요.', 'On an autosome, sons and daughters would have equal chances. A ratio that differs by sex points to a sex chromosome.');
var all = M.c.ph.m1 || 0, car = 0; if (o.x) M.c.A.forEach(function (q) { M.c.B.forEach(function (w) { if (w.g !== 'Y' && q.g !== w.g) car += 2 * q.p * w.p; }); });
      c = X('전체 자손 가운데 색맹 아들은 ' + pct(all) + ', 아들만 놓고 보면 ' + pct(sb) + '예요.', 'Color-blind sons are ' + pct(all) + ' of all children, but ' + pct(sb) + ' of sons.') + (o.x ? '<br>' + X('딸 가운데 보인자(X<sup>A</sup>X<sup>a</sup>)는 ' + pct(car) + '예요. 정상으로 보이지만 a를 물려줄 수 있어요.', 'Carriers (X<sup>A</sup>X<sup>a</sup>) are ' + pct(car) + ' of daughters: normal vision, yet able to pass on a.') : '');
    } else if (T === 'abo') {
      a = X('나올 수 있는 혈액형: ', 'Possible types: ') + M.k.join(', '); var no = ORD.abo.filter(function (k) { return M.k.indexOf(k) < 0; });
      b = X('부모는 두 대립유전자 가운데 하나씩만 물려줘요. ', 'Each parent passes on just one of two alleles. ') + (no.length ? X(no.join('형, ') + '형 자녀는 태어날 수 없어요.', 'A child of type ' + no.join(' or ') + ' is not possible.') : X('이 부부에게서는 네 가지 혈액형이 모두 나올 수 있어요.', 'This couple can have children of all four types.'));
      c = 'A' + X('형', '') + ' = AA, AO<br>B' + X('형', '') + ' = BB, BO<br>AB' + X('형', '') + ' = AB, O' + X('형', '') + ' = OO';
    } else {
      a = o.sd ? X('환경까지 더해지면 이어진 종 모양이 돼요', 'With environment, a smooth bell curve') : X('표현형 ' + M.k.length + '가지, 가운데가 가장 많아요', M.k.length + (M.k.length === 1 ? ' phenotype' : ' phenotypes, most in the middle')); if (!o.sd && M.k.length === 1) a = X('모두 같은 털색이에요', 'All have the same shade');
      b = X('여러 쌍의 유전자가 한 형질을 함께 정해요. 유전자 쌍이 많을수록 단계가 촘촘해져서 키나 피부색처럼 이어진 분포에 가까워져요.', 'Several gene pairs shape one trait. More pairs mean finer steps, approaching the continuous spread seen in height or skin color.');
      c = o.q1 === 1 && o.q2 === 1 ? X('대문자가 k개일 확률 = ', 'P(k capitals) = ') + '<sub>' + 2 * o.n + '</sub>C<sub>k</sub> ÷ 2<sup>' + 2 * o.n + '</sup><br>' + (o.sd ? '' : rt() + X(' (합 ', ' (total ') + Math.pow(4, o.n) + ')') : X('이형접합 유전자 쌍만 자손의 차이를 만들어요.', 'Only heterozygous pairs create differences among offspring.');
    }
    K.say('g', a, b, c.replace(/<br>$/, ''));
  }
  function upd() {
    var T = o.topic, set = function (id, on, dis) { var e = $(id); if (e) { e.setAttribute('aria-checked', on); e.disabled = !!dis; } };
    set('g-link', o.link); set('g-rep', o.rep, !o.link || !both()); set('g-int', o.inter); set('g-x', !o.x);
    if ($('g-r')) { $('g-r').value = o.r * 100; $('g-r').disabled = !o.link; $('o-g-r').textContent = o.link ? f(o.r * 100, 0) + '%' : X('연관일 때만', 'linked only'); }
    if ($('g-sd')) { $('g-sd').value = o.sd; $('o-g-sd').textContent = o.sd ? X('±' + f(o.sd, 1) + '단계', '±' + f(o.sd, 1) + ' step') : X('없음', 'none'); }
    [['topic', T], ['mode', mode], ['g1a', o.g1[0]], ['g1b', o.g1[1]], ['g2a', o.g2[0]], ['g2b', o.g2[1]], ['mo', o.mo], ['fa', o.fa], ['af', o.af], ['b1', o.b1], ['b2', o.b2], ['n', o.n], ['q1', o.q1], ['q2', o.q2]].forEach(function (a) { K.press($('ge'), a[0], a[1]); });
    K.read('g', X('자손 ', '') + unit(N) + X('', ' offspring'), M.k.length > 9 ? X('유전자와 환경이 함께 정하는 털색', 'Fur shade from genes and environment') : X('예상 ', 'Expected ') + rt(), N && M.k.length <= 9 ? X('실제 ', 'Observed ') + M.k.map(function (k) { return obs[k] || 0; }).join(' : ') : '');
    var hint = ''; $('g-tip').hidden = true;
    if (mode === 'n') { bars(); hint = T === 'poly' ? X('아래 숫자는 ' + (o.sd ? '털색의 진하기' : '대문자 유전자의 수') + '예요.', 'Numbers below are ' + (o.sd ? 'the fur shade.' : 'the count of capital alleles.')) : X('아래 숫자는 예상 비율이에요. 자손이 적으면 우연 때문에 많이 어긋나고, 많아질수록 예상에 가까워져요.', 'Numbers below are the expected ratio. Small samples stray by chance; large ones close in.'); }
    else if (mode === 'q') { square(); hint = T === 'poly' ? X('생식세포에 든 대문자 유전자 수로 묶은 표예요.', 'Gametes are grouped by their number of capital alleles.') : T === 'sex' && !o.x ? X('칸마다 아들과 딸이 반반이라 딸로만 그렸어요.', 'Each cell is half sons and half daughters; only daughters are drawn.') : X('칸의 확률 = 가로 생식세포의 확률 × 세로 생식세포의 확률', 'Cell = probability of the row gamete × probability of the column gamete'); if (T === 'poly' && o.sd) hint += X(' 그림은 환경의 영향을 뺀 털색이에요.', ' Colors ignore the environment.'); }
    else hint = rate();
    $('g-gn').innerHTML = hint; say();
    var ch = N >= 10 ? G.chi(M.k.map(function (k) { return obs[k] || 0; }), M.p) : null, V = [[X('표현형', 'Phenotypes'), T === 'poly' && o.sd ? X('이어진 값', 'continuous') : X(M.k.length + '가지', String(M.k.length))], [X('유전자형', 'Genotypes'), X(Object.keys(M.c.gt).length + '가지', String(Object.keys(M.c.gt).length))]];
    if (linked() && both()) V.push([X('실제로 재조합된 생식세포', 'Recombinant gametes seen'), rec[1] ? rec[0] + ' / ' + rec[1] + ' = ' + pct(rec[0] / rec[1]) : '–']);
    if (M.k.length > 1) V.push([X('예상과 맞나(카이제곱 검정)', 'Fit to expected (chi-square)'), ch ? 'χ² ' + f(ch.x, 2) + ', p ' + (ch.p < .001 ? '< 0.001' : f(ch.p, 3)) : X('자손이 더 필요해요', 'needs more offspring')]);
    var h = K.vals(V); if (ch) h += '<p class="hint" style="margin:6px 0 0">' + (ch.p >= .05 ? X('p가 0.05 이상이라 우연히 생길 만한 차이예요.', 'p is 0.05 or more, so chance easily explains the gap.') : X('p가 0.05보다 작아요. 예상이 맞아도 20번에 1번쯤은 이런 결과가 우연히 나와요.', 'p is below 0.05. Even when the model is right, about 1 run in 20 does this by chance.')) + '</p>';
    if (!(T === 'poly' && o.sd)) h += K.table([X('표현형', 'Phenotype'), X('실제', 'Seen'), X('예상', 'Expected')], M.k.map(function (k, i) { return [name(k), obs[k] || 0, N ? f(M.p[i] * N, 1) : pct(M.p[i])]; }));
    if ($('g-v')._h !== h) { $('g-v')._h = h; $('g-v').innerHTML = h; }
  }
  var last = 0; function tick(n) { requestAnimationFrame(tick); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; tm += dt; draw(dt); }
  K.lang(function (L) { document.title = X('유전과 형질 · 종합 학습용 시뮬레이션', 'Genes and traits · Learning simulations'); $('ttl').textContent = X('유전과 형질', 'Genes and traits'); $('beta').textContent = X('베타', 'Beta'); $('home').textContent = X('← 생명과학', '← Life science'); $('home').href = '../../?lang=' + L + '&f=biology'; build(); if (M) upd(); else reset(); });
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(upd, 120); });
  requestAnimationFrame(tick); window.__ge = function () { return { o: o, M: M, N: N, obs: obs, an: an, rec: rec, list: list, one: one }; }; // 점검용
})();
