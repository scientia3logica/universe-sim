/* 유전과 형질 화면. 계산은 gen.js(GEN), 레버·그래프 같은 부품은 ../../kit.js(KIT).
   주제: two(형질 1~10개: 독립·연관·교차), sex(성염색체), abo·rab(복대립: 혈액형·토끼 털색), dog(상위: 리트리버 털색), poly(다인자) */
(function () {
  'use strict';
  var K = window.KIT, E = window.SCENE, G = window.GEN, $ = K.$, X = K.X, f = K.f, FONT = '"IBM Plex Sans KR",sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)');
  var o = { topic: 'two', t: 2, lk: [], rep: false, inter: false, r: .1, g1: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], g2: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // t = 형질 수, lk[i] = i 번째와 다음 유전자가 연관인가, g = 형질마다 대문자 수
     x: true, mo: 'Aa', fa: 'A', b1: 'AO', b2: 'BO', kind: 'abo', ra: 'C', rb: 'c', rc: 'h', rd: 'm', db1: 'Bb', de1: 'Ee', db2: 'Bb', de2: 'Ee', nose: false, n: 3, q1: 1, q2: 1, sd: 0, ps: 200, mate: 'any', s: 0, aim: '' };
  var mode = 'n', M, obs, N, rec, dom, list, an = null, tm = 0, x;
  var AZ = 'ABCDEFGHIJ', TR = [ // [형질, 우성, 열성]
    [['몸 색', 'Body'], ['빨간 몸', 'red'], ['흰 몸', 'white']], [['귀', 'Ears'], ['긴 귀', 'long ears'], ['짧은 귀', 'short ears']], [['무늬', 'Pattern'], ['점무늬', 'spots'], ['민무늬', 'plain']], [['뿔', 'Horn'], ['뿔 있음', 'horn'], ['뿔 없음', 'no horn']], [['꼬리', 'Tail'], ['긴 꼬리', 'long tail'], ['짧은 꼬리', 'short tail']],
    [['눈 색', 'Eyes'], ['검은 눈', 'black eyes'], ['파란 눈', 'blue eyes']], [['수염', 'Whiskers'], ['수염 있음', 'whiskers'], ['수염 없음', 'no whiskers']], [['날개', 'Wings'], ['날개 있음', 'wings'], ['날개 없음', 'no wings']], [['앞머리', 'Tuft'], ['앞머리 있음', 'tuft'], ['앞머리 없음', 'no tuft']], [['발', 'Feet'], ['큰 발', 'big feet'], ['작은 발', 'small feet']]];
  var ORD = { sex: ['f0', 'f1', 'm0', 'm1'], abo: ['A', 'B', 'AB', 'O'], rab: ['C', 'h', 'm', 'c'], dog: ['K', 'C', 'Y', 'y'] };
  var RB = { C: 'C', h: 'cᶜʰ', m: 'cʰ', c: 'c' }, RH = { C: 'C', h: 'c<sup>ch</sup>', m: 'c<sup>h</sup>', c: 'c' }; // 토끼 대립유전자: 그림용, 글용
  var view = 'one', ov = [null, null], gn = 1, sel = [], geo = null; // ov = 자손을 부모로 삼았을 때의 실제 염색체, gn = 몇 세대째, sel = 고른 자손
  var CP = [['#f2a13c', '#ffe08a'], ['#4f9df0', '#a8e0ff']]; // 부모 1, 2 의 상동 염색체 색

  /* ───────── 지금 고른 교배 ───────── */
  function hap(g) { // 유전자형 → 염색체 두 가닥. 상반이면 이형접합 자리마다 대문자를 번갈아 놓는다
    var a = '', b = '', z = 0, i, c; for (i = 0; i < o.t; i++) { c = AZ[i]; if (g[i] === 1) { var up = !(o.rep && z++ % 2); a += up ? c : c.toLowerCase(); b += up ? c.toLowerCase() : c; } else { c = g[i] ? c : c.toLowerCase(); a += c; b += c; } } return [a, b];
  }
  function anyLink() { return o.topic === 'two' && o.lk.slice(0, o.t - 1).some(Boolean); }
  function allLink() { for (var i = 0; i < o.t - 1; i++) if (!o.lk[i]) return false; return true; }
  function works() { // 연관이 결과를 바꾸는가: 한 부모에서 연관된 두 자리가 모두 이형접합
    return o.topic === 'two' && [o.g1, o.g2].some(function (g) { for (var i = 0; i < o.t - 1; i++) for (var j = i; j < o.t - 1 && o.lk[j]; j++) if (g[i] === 1 && g[j + 1] === 1) return true; return false; });
  }
  function model() {
    var P, r = [], i, L = 'ABCD'.slice(0, o.n), pl = function (q) { return q === 2 ? [L, L] : q ? [L, L.toLowerCase()] : [L.toLowerCase(), L.toLowerCase()]; };
    if (o.topic === 'two') { P = [ov[0] || hap(o.g1), ov[1] || hap(o.g2)]; for (i = 1; i < o.t; i++) r.push(o.lk[i - 1] ? o.r : .5); }
    else if (o.topic === 'sex') P = [[o.mo[0], o.mo[1]], o.x ? [o.fa, 'Y'] : [o.af[0], o.af[1]]];
    else if (o.topic === 'abo') P = [[o.b1[0], o.b1[1]], [o.b2[0], o.b2[1]]];
    else if (o.topic === 'rab') P = [[o.ra, o.rb], [o.rc, o.rd]];
    else if (o.topic === 'dog') { P = [[o.db1[0] + o.de1[0], o.db1[1] + o.de1[1]], [o.db2[0] + o.de2[0], o.db2[1] + o.de2[1]]]; r = [.5]; }
    else { P = [ov[0] || pl(o.q1), ov[1] || pl(o.q2)]; for (i = 1; i < o.n; i++) r.push(.5); }
    var c, ks; if (o.topic === 'two') { c = G.traits(P[0], P[1], r, o.inter); c.A = G.gam(P[0], r); c.B = G.gam(P[1], r); } else { c = G.cross(o, P[0], P[1], r); c.gt = Object.keys(c.gt).length; }
    if (o.topic === 'two') ks = order(Object.keys(c.ph)); else ks = ORD[o.topic] || Object.keys(c.ph).map(Number).sort(function (a, b) { return a - b; });
    ks = ks.filter(function (k) { return c.ph[k] > (o.sd && o.topic === 'poly' ? 2e-4 : 0); });
    return { P: P, r: r, c: c, k: ks, p: ks.map(function (k) { return c.ph[k]; }), ratio: G.ratio(ks.map(function (k) { return c.ph[k]; })) };
  }
  o.af = 'Aa';
  function low(k) { return k.replace(/[^0W]/g, '').length; }
  function order(ks) { // 열성이 적은 것부터(27 : 9 : 9 : 9 : 3 …). 중간 유전이면 색끼리 묶는다
    var rev = function (k) { return k.split('').reverse().join('').replace(/1/g, 'a').replace(/0/g, 'b').replace('R', 'a').replace('P', 'b').replace('W', 'c'); };
    return ks.sort(function (a, b) { return (o.inter ? 0 : low(a) - low(b)) || (rev(a) < rev(b) ? -1 : 1); });
  }
  function wide() { return o.topic === 'two' && M.k.length > 12; } // 표현형이 많아 하나씩 그릴 수 없을 때
  function born(P) { // 자손 하나: 두 생식세포를 뽑아 합친다
    P = P || M.P; var a = G.pick(P[0], M.r, Math.random), b = G.pick(P[1], M.r, Math.random), k = G.pheno(o, a.g, b.g), v = k;
    if (o.topic === 'sex' && !o.x) k = (Math.random() < .5 ? 'f' : 'm') + k;
    if (o.topic === 'poly' && o.sd) { var u = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); v = k + o.sd * u; k = G.bin(v, o.n); }
    return { a: a, b: b, k: k, v: v, s: o.topic === 'dog' ? full(a.g, b.g) : k };
  }
  function add(c) {
    obs[c.k] = (obs[c.k] || 0) + 1; N++; list.unshift(c); if (list.length > 40) list.pop(); sel = sel.filter(function (q) { return list.indexOf(q) >= 0; });
    if (o.topic !== 'two') return; if (wide()) for (var t = 0; t < o.t; t++) if (c.k[t] !== '0' && c.k[t] !== 'W') dom[t]++;
    [[M.P[0], c.a.path], [M.P[1], c.b.path]].forEach(function (q) { // 이형접합인 자리끼리만 재조합을 알아볼 수 있다
      for (var i = 0; i < o.t; i++) if (q[0][0][i] !== q[0][1][i]) for (var j = i + 1; j < o.t; j++) if (q[0][0][j] !== q[0][1][j]) { var z = rec[i * 10 + j] || (rec[i * 10 + j] = [0, 0]); z[1]++; if (q[1][i] !== q[1][j]) z[0]++; } });
  }
  function many(n) { flush(); while (n--) add(born()); upd(); }
  function one() { flush(); an = { c: born(), t: 0 }; if (still.matches) flush(); }
  function flush() { if (an) { if (!an.in) add(an.c); an = null; upd(); } }
  /* 고른 자손(없으면 최근 자손 가운데 아무 둘)을 다음 부모로. 하나만 고르면 부모 1 자리에 들어가 부모 2 와 교배한다(여교배) */
  function girl(c) { return c.k[0] === 'f'; }
  function choose(c) {
    var i = sel.indexOf(c); if (i >= 0) sel.splice(i, 1); else { if (o.topic === 'sex') sel = sel.filter(function (q) { return girl(q) !== girl(c); }); sel.push(c); if (sel.length > 2) sel.shift(); } upd();
  }
  function nextPair() {
    flush(); var two = sel.slice(), l = list.slice(), c, g0 = gn; if (!two.length) { while (two.length < 2 && l.length) { c = l.splice(Math.floor(Math.random() * l.length), 1)[0]; if (o.topic !== 'sex' || !two.length || girl(c) !== girl(two[0])) two.push(c); } }
    two.forEach(function (c, i) { var q = o.topic === 'sex' ? (girl(c) ? 0 : 1) : i, h = [c.a.g, c.b.g], so = function (j) { return [h[0][j], h[1][j]].sort().join(''); };
      if (o.topic === 'two') { ov[q] = h; for (var j = 0; j < o.t; j++) o[q ? 'g2' : 'g1'][j] = G.count(so(j)); } else if (o.topic === 'poly') ov[q] = h;
      else if (o.topic === 'sex') { if (!q) o.mo = so(0); else if (o.x) o.fa = h[0]; else o.af = so(0); } else if (o.topic === 'abo') o[q ? 'b2' : 'b1'] = so(0);
      else if (o.topic === 'rab') { o[q ? 'rc' : 'ra'] = h[0]; o[q ? 'rd' : 'rb'] = h[1]; } else { o[q ? 'db2' : 'db1'] = so(0); o[q ? 'de2' : 'de1'] = so(1); } });
    reset(true); gn = g0 + 1; upd();
  }
  function reset(keep) { if (!keep) { ov = [null, null]; gn = 1; } sel = []; pop = null; auto = false; an = null; M = model(); obs = {}; N = 0; rec = {}; dom = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; list = []; upd(); }

  /* ───────── 이름 ───────── */
  function unit(n) { return n + (o.topic === 'sex' || o.topic === 'abo' ? X('명', '') : X('마리', '')); }
  function name(k) {
    if (o.topic === 'two' && o.t > 3) return k.split('').map(function (c, i) { return c === '0' || c === 'W' ? AZ[i].toLowerCase() + AZ[i].toLowerCase() : c === 'P' ? 'Aa' : o.inter && !i ? 'AA' : AZ[i] + '_'; }).join(' ');
    if (o.topic === 'two') return k.split('').map(function (c, i) { return c === 'P' ? X('분홍 몸', 'pink') : X.apply(null, TR[i][c === '0' || c === 'W' ? 2 : 1]); }).join(X(' · ', ', '));
    if (o.topic === 'sex') return (k[0] === 'f' ? X('딸', 'daughter') : X('아들', 'son')) + ' · ' + (k[1] === '0' ? X('정상', 'normal') : X('색맹', 'color-blind'));
    if (o.topic === 'abo') return X(k + '형', 'type ' + k);
    if (o.topic === 'rab') return { C: X('야생색(갈색)', 'agouti'), h: X('친칠라(은회색)', 'chinchilla'), m: X('히말라얀(귀와 발만 검정)', 'himalayan'), c: X('알비노(흰색, 붉은 눈)', 'albino') }[k];
    if (o.topic === 'dog') return { K: X('검정', 'black'), C: X('초콜릿', 'chocolate'), Y: o.nose ? X('노랑, 검은 코', 'yellow, black nose') : X('노랑', 'yellow'), y: X('노랑, 갈색 코', 'yellow, brown nose') }[k];
    return o.sd ? X('진하기 ', 'shade ') + f(k / 2, 1) : X('대문자 ' + k + '개', k + ' capital' + (k === 1 ? '' : 's'));
  }
  var XC = { A: 'Xᴬ', a: 'Xᵃ' };
  function geno(h) { // 부모·자손의 유전자형(글)
    if (o.topic === 'sex' && o.x) return h[1] === 'Y' ? XC[h[0]] + 'Y' : h[0] <= h[1] ? XC[h[0]] + XC[h[1]] : XC[h[1]] + XC[h[0]];
    if (o.topic === 'rab') return h.slice().sort(function (a, b) { return 'Chmc'.indexOf(a) - 'Chmc'.indexOf(b); }).map(function (c) { return RB[c]; }).join(' ');
    if (o.topic === 'abo') return h[0] <= h[1] ? h[0] + h[1] : h[1] + h[0];
    return h[0].split('').map(function (c, i) { return c <= h[1][i] ? c + h[1][i] : h[1][i] + c; }).join('');
  }
  function gname(g) { return o.topic === 'sex' && o.x ? (g === 'Y' ? 'Y' : XC[g]) : o.topic === 'rab' ? RB[g] : g; }
  function pct(p) { return +(p * 100).toFixed(p < .1 && p * 1000 % 10 > .05 ? 2 : 1) + '%'; }

  /* ───────── 그림: 동물, 사람 ───────── */
  function hue(v) { var u = Math.max(0, Math.min(1, v / (2 * o.n))), a = [214, 236, 250], b = [22, 52, 120]; return 'rgb(' + a.map(function (q, i) { return Math.round(q + (b[i] - q) * u); }) + ')'; }
  function critter(c, col, long, dark, m) { // 가상의 동물. 중심 (0,0), 높이 약 100. m = 셋째 형질부터의 모습(없으면 기본 모습)
    m = m || {}; var line = 'rgba(20,30,40,.55)', pair = function (fn) { [-1, 1].forEach(function (d) { c.save(); c.scale(d, 1); fn(); c.restore(); }); }; c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = line;
    if (m.wing) { c.fillStyle = '#bfe3ff'; pair(function () { c.beginPath(); c.moveTo(16, 26); c.bezierCurveTo(30, 2, 54, 2, 55, 14); c.bezierCurveTo(56, 22, 50, 24, 47, 25); c.bezierCurveTo(48, 33, 38, 38, 18, 37); c.closePath(); c.fill(); c.stroke(); }); }
    if (m.tail !== undefined) { var tl = function () { c.beginPath(); c.moveTo(18, 42); if (m.tail) c.bezierCurveTo(44, 50, 50, 30, 38, 26); else c.lineTo(27, 40); }; tl(); c.strokeStyle = '#4b2f35'; c.lineWidth = 12; c.stroke(); tl(); c.strokeStyle = col; c.lineWidth = 7.5; c.stroke(); c.strokeStyle = line; c.lineWidth = 3; }
    c.fillStyle = col;
    [-1, 1].forEach(function (d) { c.save(); c.translate(d * 14, -14); c.rotate(d * (long ? .16 : .3)); if (m.ear) c.fillStyle = m.ear; c.beginPath(); c.ellipse(0, long ? -22 : -13, long ? 8 : 9, long ? 27 : 12, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,150,170,.55)'; c.beginPath(); c.ellipse(0, long ? -22 : -14, 3.6, long ? 18 : 6, 0, 0, 7); c.fill(); c.fillStyle = col; c.restore(); });
    c.beginPath(); c.ellipse(0, 32, 23, 17, 0, 0, 7); c.fill(); c.stroke();
    if (m.belly) { c.fillStyle = m.belly; c.beginPath(); c.ellipse(0, 35, 12, 11, 0, 0, 7); c.fill(); c.fillStyle = col; }
    if (m.foot !== undefined) pair(function () { if (m.paw) c.fillStyle = m.paw; c.beginPath(); c.ellipse(m.foot ? 15 : 10, 47, m.foot ? 13 : 6, m.foot ? 6 : 4, 0, 0, 7); c.fill(); c.stroke(); });
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 3, 29, 25, 0, 0, 7); c.fill(); c.stroke();
    if (m.nose) { c.fillStyle = m.nose; c.beginPath(); c.ellipse(0, 9, 9, 7.5, 0, 0, 7); c.fill(); }
    if (m.spot) { c.fillStyle = 'rgba(60,40,70,.5)'; [[-19, -7, 5], [18, -10, 4.5], [-13, 33, 5], [9, 38, 4.5], [11, 27, 3.5], [22, 3, 3.2]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, 7); c.fill(); }); }
    if (m.horn) { c.fillStyle = '#ffd35c'; c.beginPath(); c.moveTo(-6, -20); c.lineTo(0, -44); c.lineTo(6, -20); c.closePath(); c.fill(); c.stroke(); }
    if (m.hair) { c.fillStyle = '#5b3a8c'; c.beginPath(); c.moveTo(-15, -17); c.quadraticCurveTo(-9, -31, 2, -25); c.quadraticCurveTo(14, -29, 15, -16); c.quadraticCurveTo(9, -16, 7, -8); c.quadraticCurveTo(2, -16, -3, -8); c.quadraticCurveTo(-7, -16, -15, -17); c.fill(); }
    if (m.blue) { c.fillStyle = '#fff'; [-11, 11].forEach(function (d) { c.beginPath(); c.arc(d, 0, 6.4, 0, 7); c.fill(); }); }
    c.fillStyle = m.blue ? '#1f7fe8' : m.red ? '#d83b4b' : dark ? '#fff' : '#17202b'; [-11, 11].forEach(function (d) { c.beginPath(); c.arc(d, 0, m.blue ? 4.4 : 3.8, 0, 7); c.fill(); }); c.strokeStyle = dark || m.nose ? '#fff' : '#17202b'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 7, 6, .3, Math.PI - .3); c.stroke();
    if (m.hairs) { c.lineWidth = 1.8; c.strokeStyle = '#17202b'; pair(function () { [-3, 2, 7].forEach(function (y) { c.beginPath(); c.moveTo(17, 9 + y * .4); c.lineTo(36, 7 + y * 1.5); c.stroke(); }); }); }
    else { c.fillStyle = 'rgba(255,110,130,.4)'; [-19, 19].forEach(function (d) { c.beginPath(); c.arc(d, 9, 4.5, 0, 7); c.fill(); }); }
  }
  function dog(c, k) { // 리트리버. K 검정, C 초콜릿, Y 노랑(검은 코), y 노랑(갈색 코)
    var P = { K: ['#34323a', '#55525e', '#1d1c21', '#121114'], C: ['#74462a', '#936040', '#50301c', '#472816'], Y: ['#ebc678', '#f7e2b0', '#cf9f4c', '#1d1a1c'], y: ['#ebc678', '#f7e2b0', '#cf9f4c', '#a0603c'] }[k], pair = function (fn) { [-1, 1].forEach(function (d) { c.save(); c.scale(d, 1); fn(); c.restore(); }); };
    c.lineWidth = 2.6; c.strokeStyle = k === 'K' ? 'rgba(200,205,225,.55)' : 'rgba(40,22,10,.55)'; c.lineCap = 'round';
    c.save(); c.beginPath(); c.moveTo(20, 40); c.bezierCurveTo(42, 40, 50, 26, 46, 16); c.lineWidth = 12; c.strokeStyle = P[2]; c.stroke(); c.lineWidth = 7.5; c.strokeStyle = P[0]; c.stroke(); c.restore();
    c.fillStyle = P[0]; c.beginPath(); c.moveTo(-17, 12); c.bezierCurveTo(-27, 26, -26, 50, -20, 50); c.lineTo(20, 50); c.bezierCurveTo(26, 50, 27, 26, 17, 12); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = P[1]; c.beginPath(); c.ellipse(0, 33, 10, 14, 0, 0, 7); c.fill(); c.fillStyle = P[0]; pair(function () { c.beginPath(); c.ellipse(11, 49, 9, 5, 0, 0, 7); c.fill(); c.stroke(); });
    c.beginPath(); c.moveTo(-23, -18); c.bezierCurveTo(-20, -42, 20, -42, 23, -18); c.bezierCurveTo(26, 2, 15, 19, 0, 19); c.bezierCurveTo(-15, 19, -26, 2, -23, -18); c.fill(); c.stroke();
    c.fillStyle = P[2]; pair(function () { c.beginPath(); c.moveTo(16, -33); c.bezierCurveTo(33, -36, 39, -14, 33, 5); c.bezierCurveTo(29, 11, 23, 5, 22, -5); c.bezierCurveTo(21, -16, 18, -22, 16, -33); c.fill(); c.stroke(); });
    c.fillStyle = P[1]; c.beginPath(); c.ellipse(0, 5, 14, 12, 0, 0, 7); c.fill();
    c.fillStyle = '#ef7f8d'; c.beginPath(); c.moveTo(-4.5, 11); c.lineTo(4.5, 11); c.lineTo(4.5, 17); c.arc(0, 17, 4.5, 0, Math.PI); c.fill();
    c.lineWidth = 2; c.strokeStyle = P[3]; c.beginPath(); c.moveTo(0, 3); c.lineTo(0, 8); c.moveTo(-8, 9); c.quadraticCurveTo(-3, 13, 0, 8); c.quadraticCurveTo(3, 13, 8, 9); c.stroke();
    c.fillStyle = P[3]; c.beginPath(); c.ellipse(0, -1, 7, 5.2, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-2, -3, 2.2, 1.2, 0, 0, 7); c.fill();
    pair(function () { c.fillStyle = k === 'K' ? '#b9793a' : '#2a1710'; c.beginPath(); c.arc(10.5, -13, 4.2, 0, 7); c.fill(); c.fillStyle = '#100b09'; c.beginPath(); c.arc(10.5, -13, 2.5, 0, 7); c.fill(); }); c.fillStyle = '#fff'; [-9, 12].forEach(function (d) { c.beginPath(); c.arc(d, -14.5, 1.3, 0, 7); c.fill(); });
  }
  function looks(k) { var m = {}, v = function (i) { return i < k.length ? k[i] === '1' : undefined; }; m.spot = v(2); m.horn = v(3); m.tail = v(4); m.blue = v(5) === false; m.hairs = v(6); m.wing = v(7); m.hair = v(8); m.foot = v(9); return m; }
  function person(c, girl) { // 머리와 어깨
    c.fillStyle = '#4a3b36'; c.beginPath(); if (girl) c.roundRect(-27, -40, 54, 62, [27, 27, 12, 12]); else c.roundRect(-25, -40, 50, 38, [24, 24, 6, 6]); c.fill();
    c.fillStyle = girl ? '#e58aa8' : '#6aa6d8'; c.beginPath(); c.roundRect(-30, 24, 60, 26, [20, 20, 4, 4]); c.fill(); c.fillStyle = '#eec39f'; c.fillRect(-7, 12, 14, 16); c.beginPath(); c.ellipse(0, -5, 21, 24, 0, 0, 7); c.fill();
    c.fillStyle = '#4a3b36'; c.beginPath(); c.ellipse(0, -25, 21, 9, 0, Math.PI, 0); c.fill(); c.fillStyle = '#2b2220'; [-8, 8].forEach(function (d) { c.beginPath(); c.arc(d, -5, 2.9, 0, 7); c.fill(); }); c.strokeStyle = '#a5563f'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4, 6, .35, Math.PI - .35); c.stroke();
  }
  function eye(c, bad) { // 그 사람이 보는 빨강·초록 점판
    var d = [[0, -7], [7, -3], [6, 5], [-1, 8], [-7, 4], [-7, -4], [0, 0]]; c.fillStyle = '#fff'; c.beginPath(); c.arc(28, 26, 19, 0, 7); c.fill(); d.forEach(function (q, i) { c.fillStyle = bad ? (i % 2 ? '#a08a3c' : '#b39b4a') : (i % 2 ? '#d8402f' : '#35a04a'); c.beginPath(); c.arc(28 + q[0] * 1.55, 26 + q[1] * 1.45, 4.4, 0, 7); c.fill(); });
  }
  function drop(c, k) { c.fillStyle = '#d3303c'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(27, -2); c.bezierCurveTo(33, 11, 49, 20, 49, 32); c.arc(27, 32, 22, 0, Math.PI); c.bezierCurveTo(5, 20, 21, 11, 27, -2); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '600 ' + (k === 'AB' ? 22 : 27) + 'px ' + FONT; c.textAlign = 'center'; c.fillText(k, 27, 42); }
  var cache = {}, held = 0;
  /* 납작한 그림에 입체감을 준다: 그려진 곳에만 털결과 빛, 그늘을 얹고(source-atop) 뒤에 그림자를 깐다 */
  function plush(c, parts, fur) {
    c.save(); c.globalCompositeOperation = 'source-atop'; var q = E.rnd(9), i, g;
    if (fur) for (i = 0; i < 620; i++) { var a = q() * 110 - 55, b = q() * 116 - 60, n = Math.atan2(b, a) + .5 * (q() - .5); c.strokeStyle = q() < .5 ? 'rgba(255,255,255,.13)' : 'rgba(20,10,20,.11)'; c.lineWidth = .9; c.beginPath(); c.moveTo(a, b); c.lineTo(a + Math.cos(n) * 4.5, b + Math.sin(n) * 4.5 + 1); c.stroke(); }
    parts.forEach(function (p) { g = c.createRadialGradient(p[0] - p[2] * .38, p[1] - p[2] * .5, 0, p[0], p[1], p[2] * 1.12); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.4, 'rgba(255,255,255,.06)'); g.addColorStop(.7, 'rgba(25,10,30,.03)'); g.addColorStop(1, 'rgba(25,10,30,.34)'); c.fillStyle = g; c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, 7); c.fill(); });
    g = c.createLinearGradient(-30, -40, 34, 52); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(15,5,30,.24)'); c.fillStyle = g; c.fillRect(-60, -66, 120, 120);
    c.globalCompositeOperation = 'destination-over'; c.translate(0, 50); c.scale(1, .2); g = c.createRadialGradient(0, 0, 4, 0, 0, 34); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-36, -36, 72, 72); c.restore();
  }
  function glint(c, x1, y1, s) { [-1, 1].forEach(function (d) { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(d * x1 - s * .4, y1 - s * .45, s * .42, 0, 7); c.fill(); }); }
  function sprite(k) { // 표현형 하나의 그림(120×120, 2배 해상도)
    var id = o.topic + k + '/' + o.n; if (cache[id]) return cache[id]; if (++held > 260) { cache = {}; held = 1; } var e = document.createElement('canvas'), c = e.getContext('2d'); e.width = e.height = 240; c.scale(2, 2); c.translate(60, 66);
    if (o.topic === 'dog') { dog(c, k); plush(c, [[0, -10, 25, 29], [0, 34, 24, 18]], true); }
    else if (o.topic === 'rab') critter(c, { C: '#a9794c', h: '#b4bac4', m: '#f8f5ef', c: '#ffffff' }[k], true, false, { C: { belly: '#ecd9bd', foot: true }, h: { belly: '#f1f3f6', foot: true }, m: { ear: '#43342f', foot: true, paw: '#43342f', nose: '#43342f', red: true }, c: { foot: true, red: true } }[k]);
    else if (o.topic === 'two') critter(c, { R: '#e8524a', P: '#f4a3b4', W: '#f7f4ee' }[k[0]], k[1] !== '0', false, looks(k));
    else if (o.topic === 'poly') critter(c, hue(o.sd ? k / 2 : k), false, (o.sd ? k / 2 : k) > o.n);
    else if (o.topic === 'sex') { person(c, k[0] === 'f'); plush(c, [[0, -5, 21, 24]]); glint(c, 8, -5, 2.9); eye(c, k[1] === '1'); } else { person(c, false); plush(c, [[0, -5, 21, 24]]); glint(c, 8, -5, 2.9); drop(c, k); }
    if (o.topic === 'rab' || o.topic === 'two' || o.topic === 'poly') { plush(c, [[0, 32, 23, 17], [0, 3, 29, 25]], true); glint(c, 11, 0, 3.8); }
    return cache[id] = e;
  }
  function url(k) { var e = sprite(k); return e.url || (e.url = e.toDataURL()); }
  function full(a, b) { return o.topic === 'dog' ? G.pheno({ topic: 'dog', nose: true }, a, b) : G.pheno(o, a, b); } // 개는 털색으로만 세더라도 코는 유전자대로 그린다
  function pk(h) { // 부모의 표현형 그림
    var a = h[0], b = h[1], k = full(a, b); return o.topic === 'poly' && o.sd ? k * 2 : k; }

  /* ───────── 염색체 ───────── */
  function groups() { // 염색체 쌍마다 { i: 유전자 자리들, L: 길이 }
    if (o.topic === 'two') { var g = [[0]], i; for (i = 1; i < o.t; i++) if (o.lk[i - 1]) g[g.length - 1].push(i); else g.push([i]); return g.map(function (a, j) { return { i: a, L: a.length > 1 ? (a.length === 2 ? 84 : 24 + a.length * 20) : o.t > 4 ? 48 : [78, 54, 66, 48][j] }; }); }
    if (o.topic === 'dog') return [{ i: [0], L: 62 }, { i: [1], L: 78 }];
    if (o.topic === 'poly') return M.r.concat(0).map(function (_, i) { return { i: [i], L: 74 - i * 9 }; });
    return [{ i: [0], L: 70 }];
  }
  /* 한 개체(그림 + 염색체들)를 놓는 법: 줄 수와 그림 자리를 바꿔 보고 가장 크게 그릴 수 있는 것을 고른다 */
  function pack(gs, w, h) {
    var best = null; for (var cols = gs.length; cols >= 1; cols--) for (var up = 0; up < 2; up++) {
      var gap = cols > 2 ? 4 : 12, gw = cols * 42 + (cols - 1) * gap, gh = 0, at = [], j, top; for (j = 0; j < gs.length; j += cols) { top = gh; gs.slice(j, j + cols).forEach(function (g, k) { at.push([k * (42 + gap) + 21, top]); gh = Math.max(gh, top + g.L); }); gh += 8; } gh -= 8;
      var bw = up ? Math.max(84, gw) : 82 + gw, bh = up ? 82 + gh : Math.max(84, gh), s = Math.min(w / bw, h / bh, 1.9);
      if (!best || s > best.s * 1.04) best = { s: s, w: bw, h: bh, px: up ? bw / 2 : 36, py: up ? 40 : bh > 84 ? Math.min(bh / 2, 60) : 42, at: at.map(function (q) { return up ? [q[0] + (bw - gw) / 2, q[1] + 82] : [q[0] + 82, q[1]]; }) };
    } return best;
  }
  function band(cx, y, al, Y, small) { var hh = small ? 7 : 9; x.fillStyle = Y ? 'rgba(0,0,0,.5)' : '#10201a'; x.beginPath(); x.roundRect(cx - (small ? 7 : 9.5), y - hh, small ? 14 : 19, hh * 2, 5); x.fill(); if (o.topic === 'rab') al = RB[al]; x.fillStyle = '#fff'; x.font = '600 ' + (al.length > 2 ? 11.5 : 14) + 'px ' + FONT; x.textAlign = 'center'; x.fillText(al, cx, y + 5); }
  /* 염색체 한 가닥. part[i] = { x, col, al }: 유전자 자리마다 한 토막이라 교차할 때 토막째 옮겨 갈 수 있다. 위쪽 잘록한 곳이 동원체 */
  function rod(part, L) {
    var n = part.length, Y = part[0].al === 'Y', at, i, cut; if (Y) L = 34;
    at = part.map(function (_, i) { return Y ? L - 11 : n === 1 ? L * .62 : n === 2 ? L * (i ? .8 : .36) : 25 + (L - 36) * i / (n - 1); }); cut = function (i) { return i ? i === n ? L : (at[i - 1] + at[i]) / 2 : 12; };
    x.fillStyle = part[0].col; x.beginPath(); x.roundRect(part[0].x - 8, 0, 16, 13, 7); x.fill();
    for (i = 0; i < n; i++) { var q = part[i], a = cut(i), b = cut(i + 1); if (i && Math.abs(q.x - part[i - 1].x) > .5) { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(part[i - 1].x, a - 1); x.lineTo(q.x, a + 1); x.stroke(); } x.fillStyle = q.col; x.beginPath(); x.roundRect(q.x - 8, a, 16, b - a + (i < n - 1 ? .5 : 0), [i ? 0 : 7, i ? 0 : 7, i < n - 1 ? 0 : 8, i < n - 1 ? 0 : 8]); x.fill(); }
    for (i = 0; i < n; i++) { var z = part[i], t0 = i ? cut(i) : 0, t1 = cut(i + 1), v; x.save(); x.beginPath(); x.roundRect(z.x - 8, t0, 16, t1 - t0, [i ? 0 : 7, i ? 0 : 7, i < n - 1 ? 0 : 8, i < n - 1 ? 0 : 8]); x.clip(); x.fillStyle = 'rgba(30,10,40,.2)'; for (v = 3; v < L; v += 9.5) if (v + 3 > t0 && v < t1) x.fillRect(z.x - 8, v, 16, 2 + (v * 7 | 0) % 4); var g = x.createLinearGradient(z.x - 8, 0, z.x + 8, 0); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = g; x.fillRect(z.x - 8, t0, 16, t1 - t0); if (!i) { g = x.createLinearGradient(0, 8, 0, 17); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(z.x - 8, 8, 16, 9); } x.restore(); } // 둥근 막대처럼 보이는 빛과 줄무늬
    part.forEach(function (q, i) { band(q.x, at[i], q.al, Y, n > 3); });
  }
  function scene(W, H) { // 배경: 흐린 DNA 이중 나선과 빛망울
    var id = W + 'x' + H; if (scene.k === id) return scene.c; scene.k = id; return scene.c = E.buf(W, H, function (b) {
      var g = b.createRadialGradient(W * .5, H * .3, 0, W * .5, H * .4, Math.hypot(W, H) * .65), q = E.rnd(17), i; g.addColorStop(0, '#2f6b4c'); g.addColorStop(.5, '#1c4431'); g.addColorStop(1, '#0c1f17'); b.fillStyle = g; b.fillRect(0, 0, W, H);
      var k = 9, sm = E.buf(Math.ceil(W / k), Math.ceil(H / k), function (c) { c.scale(1 / k, 1 / k); c.translate(W / 2, H / 2); c.rotate(-.5); var L = Math.hypot(W, H), A = Math.min(W, H) * .16, t, n = 46; c.lineCap = 'round'; for (i = 0; i <= n; i++) { t = i / n * 13; var u = (i / n - .5) * L, a = Math.sin(t) * A; c.strokeStyle = 'rgba(150,235,190,.5)'; c.lineWidth = A * .09; c.beginPath(); c.moveTo(u, a); c.lineTo(u, -a); c.stroke(); } [1, -1].forEach(function (d) { c.strokeStyle = d > 0 ? 'rgba(165,255,205,.9)' : 'rgba(120,205,225,.8)'; c.lineWidth = A * .2; c.beginPath(); for (i = 0; i <= 160; i++) c.lineTo((i / 160 - .5) * L, d * Math.sin(i / 160 * 13) * A); c.stroke(); }); });
      b.imageSmoothingQuality = 'high'; b.globalAlpha = .17; b.drawImage(sm, 0, 0, W, H); b.globalAlpha = 1; b.globalCompositeOperation = 'lighter'; for (i = 0; i < 26; i++) E.glow(b, q() * W, q() * H, (.02 + q() * .07) * Math.max(W, H), [90, 210, 140], .05 + q() * .1); b.globalCompositeOperation = 'source-over'; E.shade(b, W, H, .32); }); }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function pic(k, cx, cy, s) { x.drawImage(sprite(k), cx - s / 2, cy - s / 2, s, s); }
  function label(t, cx, y, al, size, col) { x.font = (al || 400) + ' ' + (size || 14) + 'px ' + FONT; x.fillStyle = col || '#fff'; x.textAlign = 'center'; x.fillText(t, cx, y); }

  function draw(dt) {
    if (view === 'gen') return drawPop(dt);
    var c = $('g-cv'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, i; if (!W) return; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.drawImage(scene(c.width, c.height), 0, 0, W, H); var g;
    var gs = groups(), top = 92, rows = H > (o.topic === 'two' && o.t > 5 ? 860 : 560) ? 2 : 1, cell = Math.max(44, Math.min(62, W / 9)), strip = rows * cell + 34, half = W / 2, free = H - top - strip;
    var B = pack(gs, half - 22, (free - 62) / 2), s = B.s, yP = top + 22, room = free - 62 - 2 * B.h * s, yC = yP + B.h * s + 32 + room * .5, t = an ? (an.t += dt) / 2.6 : 0, C = an ? an.c : list[0], brief = o.topic === 'two' && o.t > 4, mv = an ? ease((t - .42) / .36) : 0;
    var put = function (px, py, fn) { x.save(); x.translate(px, py); x.scale(s, s); fn(); x.restore(); }, XK = half - B.w * s / 2;
    // 부모
    [0, 1].forEach(function (q) {
      var cx = half * (q + .5), h = M.P[q], G1 = C && C[q ? 'b' : 'a'].path, X0 = cx - B.w * s / 2, dim = an && t > .42 ? .35 : 1, cs = CP[q], crossed = 0, nm = o.topic === 'sex' ? (q ? X('아버지', 'Father') : X('어머니', 'Mother')) : X('부모 ', 'Parent ') + (q + 1);
      pic(o.topic === 'sex' ? (q ? 'm' : 'f') + (o.x ? pk(h)[1] : G.pheno(o, h[0], h[1])) : pk(h), X0 + B.px * s, yP + B.py * s, 84 * s);
      gs.forEach(function (g, j) {
        var x0 = X0 + B.at[j][0] * s, y0 = yP + B.at[j][1] * s, st = G1 ? G1[g.i[0]] : 0, sw = g.i.map(function (l) { return G1 && G1[l] !== st; }), w = an ? ease((t - .1) / .24) : 0;
        g.i.forEach(function (l, i) { if (i && G1 && G1[l] !== G1[g.i[i - 1]]) crossed++; });
        [0, 1].forEach(function (k) { // 상동 염색체 두 가닥. 교차하면 해당 토막만 옆 가닥으로 옮겨 간다
          var mine = an && k === st; if (mine && mv > 0) return; x.globalAlpha = an && !mine ? dim : 1; var side = k ? 11 : -11;
          if (w < 1 || !an) put(x0, y0, function () { rod(g.i.map(function (l, i) { return { x: side * (sw[i] && an ? 1 - 2 * w : 1), col: cs[k], al: h[k][l] }; }), g.L); });
          else put(x0, y0, function () { rod(g.i.map(function (l, i) { var z = sw[i] ? 1 - k : k; return { x: side, col: cs[z], al: h[z][l] }; }), g.L); });
        }); x.globalAlpha = 1;
        if (C && (!an || mv > 0)) { var u = an ? mv : 1, a = x0 + (st ? 11 : -11) * s, b = XK + (B.at[j][0] + (q ? 11 : -11)) * s, c0 = yC + B.at[j][1] * s; put(a + (b - a) * u, y0 + (c0 - y0) * u, function () { rod(g.i.map(function (l) { return { x: 0, col: cs[G1[l]], al: h[G1[l]][l] }; }), g.L); }); }
      });
      if (an && crossed && t > .08 && t < .62) label(nm + '  ' + (crossed > 1 ? X('교차 ' + crossed + '번!', crossed + ' crossovers!') : X('교차!', 'Crossover!')), cx, top + 10, 600, 15, '#ffe08a'); else label(nm + (brief ? '' : '  ' + geno(h)), cx, top + 10, 500, 15);
    });
    // 자손
    var pop = an ? ease((t - .78) / .14) : 1; if (C && pop > 0) { pic(C.s, XK + B.px * s, yC + B.py * s, 88 * s * pop); if (pop === 1) label(X('자손', 'Offspring') + (brief ? '' : '  ' + geno([C.a.g, C.b.g])), half, yC - 10, 500, 15); }
    if (!C) label(X('아래 단추를 누르면 자손이 태어나요', 'Press a button below to make offspring'), half, yC + 40 * s, 400, 15, '#cfe6d8');
    if (an && t >= .92 && !an.in) { an.in = true; add(an.c); upd(); } if (an && t >= 1) an = null;
    // 최근 자손
    g = x.createLinearGradient(0, H - strip, 0, H); g.addColorStop(0, 'rgba(4,16,11,.62)'); g.addColorStop(1, 'rgba(4,16,11,.42)'); x.fillStyle = g; x.fillRect(0, H - strip, W, strip); x.fillStyle = 'rgba(190,255,215,.22)'; x.fillRect(0, H - strip, W, 1); x.textAlign = 'left'; x.font = '400 13.5px ' + FONT; x.fillStyle = '#cfe6d8'; x.fillText(N ? X('최근 자손. 누르면 다음 부모로 고를 수 있어요', 'Latest offspring. Tap to pick the next parents') : X('태어난 자손이 여기에 모여요', 'Offspring gather here'), 12, H - strip + 19);
    var per = Math.floor((W - 16) / cell); geo = { y: H - strip + 28, cell: cell, per: per, n: Math.min(list.length, per * rows) };
    sel.forEach(function (c, j) { i = list.indexOf(c); if (i < 0 || i >= geo.n) return; var sx = 8 + cell * (i % per), sy = geo.y + cell * Math.floor(i / per); x.fillStyle = 'rgba(255,224,138,.25)'; x.strokeStyle = '#ffe08a'; x.lineWidth = 2; x.beginPath(); x.roundRect(sx + 1, sy + 1, cell - 2, cell - 2, 8); x.fill(); x.stroke(); });
    for (i = 0; i < Math.min(list.length, per * rows); i++) pic(list[i].s, 8 + cell * (i % per + .5), H - strip + 28 + cell * (Math.floor(i / per) + .5), cell);
  }

  /* ───────── 조절판 ───────── */
  function build() {
    var h = '<h2>' + X('무엇을 알아볼까요', 'Topic') + '</h2>' + K.seg('topic', [['two', X('여러 형질, 연관', 'Many traits, linkage')], ['sex', X('성염색체 유전', 'Sex-linked')], ['abo', X('복대립 유전', 'Multiple alleles')], ['dog', X('상위 유전', 'Epistasis')], ['poly', X('다인자 유전', 'Polygenic')]], o.topic === 'rab' ? 'abo' : o.topic).replace('"seg"', '"seg wrap"');
    var S3 = function (a) { return [a + a, a + a.toLowerCase(), a.toLowerCase() + a.toLowerCase()].map(function (v) { return [v, v]; }); }, T = function (a, b) { return '<h2>' + X(a, b) + '</h2>'; }, KS = K.seg('kind', [['abo', X('ABO 혈액형', 'ABO blood type')], ['rab', X('토끼 털색', 'Rabbit coat')]], o.kind);
    if (o.topic === 'two') {
      h += T('함께 볼 형질 수', 'Number of traits') + K.seg('t', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return [n, n]; }), o.t).replace('"seg"', '"seg ten"');
      if (o.t > 1) h += T('유전자가 있는 곳', 'Where the genes are') + K.lever('g-link', X('독립<small>다른 염색체</small>', 'Independent<small>different chromosomes</small>'), X('연관<small>같은 염색체</small>', 'Linked<small>same chromosome</small>'), '#7fe0a0', '#1d6b3a') + K.lever('g-rep', o.t > 2 ? X('상인<small>대문자끼리</small>', 'Coupling<small>capitals together</small>') : X('상인<small>AB / ab</small>', 'Coupling<small>AB / ab</small>'), o.t > 2 ? X('상반<small>번갈아</small>', 'Repulsion<small>alternating</small>') : X('상반<small>Ab / aB</small>', 'Repulsion<small>Ab / aB</small>'), '#ffc36b', '#8a4a10') + K.slider('g-r', o.t > 2 ? X('이웃한 유전자의 재조합률', 'Recombination between neighbors') : X('교차로 섞이는 비율(재조합률)', 'Recombination rate'), 0, 50, 1);
      h += T('부모의 유전자형', "Parents' genotypes") + '<p class="hint">' + X('유전자형을 누르면 바뀌어요.' + (o.t > 2 ? ' 오른쪽 단추로는 바로 아래 유전자와 묶을지 정해요.' : ''), 'Tap a genotype to change it.' + (o.t > 2 ? ' The right-hand button links a gene to the one below.' : '')) + '</p><div class="gt' + (o.t > 2 ? ' lk' : '') + '"><span></span><small>' + X('부모 1', 'Parent 1') + '</small><small>' + X('부모 2', 'Parent 2') + '</small>' + (o.t > 2 ? '<small></small>' : '');
      for (var i = 0; i < o.t; i++) h += '<span><b>' + AZ[i] + '</b> ' + X.apply(null, TR[i][0]) + '<small>' + X.apply(null, TR[i][1]) + ' / ' + X.apply(null, TR[i][2]) + '</small></span><button type="button" data-gt="1" data-i="' + i + '"></button><button type="button" data-gt="2" data-i="' + i + '"></button>' + (o.t > 2 ? i < o.t - 1 ? '<button type="button" class="tie" data-tie="' + i + '"></button>' : '<i></i>' : '');
      h += '</div><div class="row"><button type="button" data-pre="f">' + X('모두 이형접합', 'All hetero') + '</button><button type="button" data-pre="t">' + X('검정교배', 'Testcross') + '</button><button type="button" data-pre="r">' + X('무작위', 'Random') + '</button></div>' +
        T('몸 색의 우열', 'Dominance of body color') + K.lever('g-int', X('완전 우성<small>Aa는 빨강</small>', 'Complete<small>Aa is red</small>'), X('중간 유전<small>Aa는 분홍</small>', 'Incomplete<small>Aa is pink</small>'), '#ff8fa8', '#8a1f3c');
    }
    else if (o.topic === 'sex') { var s = function (a, b) { return [[a, 'X<sup>A</sup>X<sup>A</sup>'], [b, 'X<sup>A</sup>X<sup>a</sup>'], ['aa', 'X<sup>a</sup>X<sup>a</sup>']]; };
      h += T('유전자가 있는 곳', 'Where the gene is') + K.lever('g-x', X('X 염색체<small>실제 적록 색맹</small>', 'X chromosome<small>real color blindness</small>'), X('상염색체<small>만약에</small>', 'Autosome<small>what if</small>'), '#ff9cca', '#7c1d52') + T('어머니', 'Mother') + K.seg('mo', o.x ? s('AA', 'Aa') : S3('A'), o.mo) + T('아버지', 'Father') + (o.x ? K.seg('fa', [['A', 'X<sup>A</sup>Y'], ['a', 'X<sup>a</sup>Y']], o.fa) : K.seg('af', S3('A'), o.af)) + '<p class="hint" style="margin-top:12px">' + X('A는 정상, a는 적록 색맹 유전자예요. 그림 속 동그란 판은 그 사람 눈에 보이는 빨강과 초록이에요.', 'A is the normal allele and a is red–green color blindness. The round plate shows how that person sees red and green.') + '</p>'; }
    else if (o.topic === 'dog') { h += T('부모 1', 'Parent 1') + K.seg('db1', S3('B'), o.db1) + K.seg('de1', S3('E'), o.de1) + T('부모 2', 'Parent 2') + K.seg('db2', S3('B'), o.db2) + K.seg('de2', S3('E'), o.de2) +
      '<div class="row"><button type="button" data-dog="BbEe,BbEe">' + X('이형접합끼리', 'Both BbEe') + '</button><button type="button" data-dog="bbEE,BBee">' + X('초콜릿 × 노랑', 'Chocolate × yellow') + '</button><button type="button" data-dog="BBee,Bbee">' + X('골든끼리(ee)', 'Goldens (ee)') + '</button></div>' +
      T('무엇을 구별할까요', 'What to count') + K.lever('g-nose', X('털색만<small>코는 무시</small>', 'Coat only<small>ignore noses</small>'), X('코 색까지<small>가려진 B 찾기</small>', 'Noses too<small>find the hidden B</small>'), '#ffd36e', '#8a5a10') +
      '<p class="hint" style="margin-top:12px">' + X('B는 색소의 종류를 정해요. B가 있으면 검정, bb면 초콜릿이에요. E는 그 색을 털에 나타나게 하는 스위치예요. ee면 스위치가 꺼져 노란 털이 돼요.', 'B sets the pigment: black with B, chocolate with bb. E is the switch that lets it show in the coat. With ee the switch is off and the coat is yellow.') + '</p>'; }
    else if (o.topic === 'rab') { var R4 = ['C', 'h', 'm', 'c'].map(function (v) { return [v, RH[v]]; }); h += T('예시', 'Example') + KS + T('부모 1의 두 대립유전자', "Parent 1's two alleles") + K.seg('ra', R4, o.ra) + K.seg('rb', R4, o.rb) + T('부모 2의 두 대립유전자', "Parent 2's two alleles") + K.seg('rc', R4, o.rc) + K.seg('rd', R4, o.rd) + '<p class="hint" style="margin-top:12px">' + X('한 유전자 자리에 대립유전자가 네 가지나 있어요. 우열은 C > c<sup>ch</sup> > c<sup>h</sup> > c 순서예요. C는 야생색, c<sup>ch</sup>는 친칠라, c<sup>h</sup>는 히말라얀, c는 알비노예요.', 'One gene has four alleles, dominant in the order C > c<sup>ch</sup> > c<sup>h</sup> > c: agouti, chinchilla, himalayan, albino.') + '</p>'; }
    else if (o.topic === 'abo') { var B = ['AA', 'AO', 'BB', 'BO', 'AB', 'OO'].map(function (v) { return [v, v]; }); h += T('예시', 'Example') + KS + T('부모 1', 'Parent 1') + K.seg('b1', B, o.b1) + T('부모 2', 'Parent 2') + K.seg('b2', B, o.b2) + '<p class="hint" style="margin-top:12px">' + X('대립유전자가 A, B, O 세 가지인 복대립 유전이에요. A와 B는 우열이 없고(공동 우성), 둘 다 O에 대해 우성이에요.', 'There are three alleles: A, B and O. A and B are codominant, and both are dominant over O.') + '</p>'; }
    else { var Q = [[2, X('모두 우성', 'All capital')], [1, X('모두 이형', 'All hetero')], [0, X('모두 열성', 'All small')]]; h += T('털색을 정하는 유전자 쌍', 'Gene pairs for fur shade') + K.seg('n', [1, 2, 3, 4].map(function (n) { return [n, X(n + '쌍', String(n))]; }), o.n) + T('부모 1', 'Parent 1') + K.seg('q1', Q, o.q1) + T('부모 2', 'Parent 2') + K.seg('q2', Q, o.q2) + T('환경의 영향', 'Environment') + K.slider('g-sd', X('환경이 바꾸는 정도', 'Spread from environment'), 0, 1, .1) + '<p class="hint">' + X('대문자 유전자가 하나 늘 때마다 털색이 한 단계 진해져요.', 'Each capital allele makes the fur one step darker.') + '</p>'; }
    if (view === 'gen') h = popCtl() + h;
    var modes = view === 'gen' ? [['h', X('모습의 변화', 'Phenotypes')], ['f', X('대립유전자 빈도', 'Allele frequency')]] : [['n', X('자손 비율', 'Ratio')], ['q', X('퍼넷 사각형', 'Punnett square')]]; if (view === 'gen') { if (mode !== 'f') mode = 'h'; } else if (o.topic === 'two' && o.t > 1) modes.push(['r', o.t > 2 ? X('연관 지도', 'Linkage map') : X('재조합률', 'Recombination')]); else if (mode === 'r') mode = 'n'; if (view === 'one' && (mode === 'h' || mode === 'f')) mode = 'n';
    $('ge').classList.toggle('many', o.topic === 'two' && o.t > 4); $('ge').innerHTML = K.lay('g', h, K.seg('view', [['one', X('한 번 교배', 'One cross')], ['gen', X('여러 세대', 'Generations')]], view) + (view === 'gen' ? '<div class="row"><button type="button" class="pri" data-gen="1">' + X('다음 세대', 'Next generation') + '</button><button type="button" id="g-au"></button><button type="button" data-gen="10">' + X('+10세대', '+10') + '</button><button type="button" id="g-rs">' + X('처음부터', 'Start over') + '</button></div>' : '<div class="row"><button type="button" class="pri" data-add="1">' + X('자손 하나 보기', 'Watch one') + '</button><button type="button" data-add="10">+10</button><button type="button" data-add="100">+100</button><button type="button" data-add="1000">+1000</button><button type="button" id="g-rs">' + X('처음부터', 'Start over') + '</button><button type="button" id="g-nx"></button></div>'), modes, mode, '<div id="g-v"></div>' + K.how([
      X('부모마다 생식세포를 하나씩 확률대로 뽑아 합쳐요. 예상 비율은 가능한 생식세포 조합을 모두 더한 정확한 값이에요.', 'Each parent contributes one random gamete. Expected ratios add up every possible pair of gametes exactly.'),
      X('여러 형질과 다인자의 동물은 가상의 동물이에요. 실제로는 완두의 씨 모양과 색이 독립유전, 스위트피의 꽃 색과 꽃가루 모양이 연관의 대표 예예요. 초파리의 검은 몸과 흔적 날개 유전자는 재조합률이 약 17%예요.', 'The animal is made up. Real examples: pea seed shape and color assort independently; sweet pea flower color and pollen shape are linked. Black body and vestigial wings in fruit flies recombine about 17% of the time.'),
      X('연관된 유전자가 셋 이상이면 구간마다 교차가 서로 상관없이 일어난다고 놓았어요. 실제로는 한 곳에서 교차하면 가까운 곳의 교차가 줄어드는 간섭이 있어요.', 'With three or more linked genes, crossovers in each interval are independent here. Real chromosomes show interference: one crossover makes another nearby less likely.'),
      X('재조합률은 아무리 멀어도 50%를 넘지 않아요. 한 번의 교차에는 염색 분체 4개 가운데 2개만 참여하기 때문이에요. 두 부모의 재조합률이 같다고 놓았어요(수컷 초파리는 교차가 거의 없어요).', 'Recombination never exceeds 50%, since one crossover involves only 2 of the 4 chromatids. Both parents get the same rate here (male fruit flies hardly recombine at all).'),
      X('리트리버의 E 유전자는 MC1R, B 유전자는 TYRP1이고 서로 다른 염색체에 있어요. 골든 리트리버는 모두 ee예요. 노란 털의 진하기를 정하는 다른 유전자는 넣지 않았어요. 토끼는 교과서처럼 대립유전자를 네 가지로, 우열은 완전하다고 단순화했어요(친칠라를 진한 것과 옅은 것으로 나눠 다섯 가지로 보는 자료도 있어요).', 'In retrievers E is MC1R and B is TYRP1, on different chromosomes. Golden retrievers are all ee. Genes that set the depth of yellow are left out. Rabbits use the textbook four alleles with complete dominance; some sources split chinchilla into dark and light, making five.'),
      X('여러 세대에서는 세대가 겹치지 않고, 한 세대의 수가 늘 일정하다고 놓았어요. 자가 교배는 실제로는 식물에서 볼 수 있어요. 돌연변이와 다른 집단에서 들어오는 유전자는 없어요.', 'Across generations, generations do not overlap and the size stays fixed. Selfing really happens in plants. There is no mutation or migration.'),
      X('돌연변이, 색맹의 여러 종류는 넣지 않았어요. 다인자 유전은 모든 유전자의 효과가 같고 서로 독립이라고 단순화했어요.', 'Mutation and the several kinds of color blindness are left out. Polygenic effects are taken as equal and independent.')]));
    K.hover('g'); $('g-cv').addEventListener('click', function (e) { if (view !== 'one' || !geo) return; var q = this.getBoundingClientRect(), a = Math.floor((e.clientX - q.left - 8) / geo.cell), b = Math.floor((e.clientY - q.top - geo.y) / geo.cell), i = b * geo.per + a; if (a >= 0 && a < geo.per && b >= 0 && i < geo.n) choose(list[i]); });
  }
  $('ge').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var q = b.closest('[data-g]'), id = b.id;
    if (b.dataset.add) return b.dataset.add === '1' ? one() : many(+b.dataset.add);
    if (id === 'g-rs') return reset(); if (id === 'g-nx') return nextPair(); if (b.dataset.gen) { auto = false; for (var gi0 = +b.dataset.gen; gi0--;) breed(); return upd(); } if (id === 'g-au') { auto = !auto; since = 9; return upd(); }
    if (b.dataset.pre) { var pre = b.dataset.pre, rn = function () { return Math.floor(Math.random() * 3); }; o.g1 = o.g1.map(pre === 'r' ? rn : function () { return 1; }); o.g2 = o.g2.map(pre === 'r' ? rn : function () { return pre === 'f' ? 1 : 0; }); return reset(); }
    if (b.dataset.dog) { var dg = b.dataset.dog; o.db1 = dg.slice(0, 2); o.de1 = dg.slice(2, 4); o.db2 = dg.slice(5, 7); o.de2 = dg.slice(7); return reset(); }
    if (b.dataset.gt) { var gg = o['g' + b.dataset.gt], gi = +b.dataset.i; gg[gi] = (gg[gi] + 2) % 3; return reset(); }
    if (b.dataset.tie) { o.lk[b.dataset.tie] = !o.lk[b.dataset.tie]; return reset(true); }
    if (id === 'g-link') { var on = !allLink(); for (var z = 0; z < 9; z++) o.lk[z] = on; return reset(true); } else if (id === 'g-rep') o.rep = !o.rep; else if (id === 'g-int') o.inter = !o.inter; else if (id === 'g-nose') { o.nose = !o.nose; return reset(true); } else if (id === 'g-x') { o.x = !o.x; build(); reset(); $('g-x').focus({ preventScroll: true }); return; }
    else if (q) { var k = q.dataset.g, v = b.dataset.v;
      if (k === 'mode') { mode = v; return upd(); }
      if (k === 'ps' || k === 'mate') { o[k] = k === 'ps' ? +v : v; return upd(); }
      if (k === 'view') { if (v === view) return; flush(); view = v; auto = false; build(); upd(); return document.querySelector('[data-g=view] [aria-pressed=true]').focus({ preventScroll: true }); }
      if (k === 'topic' || k === 'kind') { if (k === 'kind') o.kind = v; else if (v === 'abo') v = o.kind; if (v === o.topic) return; o.topic = v; build(); reset(); q = document.querySelector('[data-g=' + k + '] [aria-pressed=true]'); return q.focus({ preventScroll: true }); }
      if (k === 't') { o.t = +v; build(); reset(); return document.querySelector('[data-g=t] [aria-pressed=true]').focus({ preventScroll: true }); }
      o[k] = k === 'n' || k === 'q1' || k === 'q2' ? +v : v;
    } else return;
    reset();
  });
  $('ge').addEventListener('input', function (e) { if (e.target.id === 'g-r') o.r = e.target.value / 100; else if (e.target.id === 'g-sd') o.sd = +e.target.value; else if (e.target.id === 'g-s') { o.s = e.target.value / 100; return upd(); } else return; reset(true); });
  $('ge').addEventListener('change', function (e) { if (e.target.id === 'g-aim') { o.aim = e.target.value; upd(); } });

  /* ───────── 그래프 ───────── */
  function marg() { return M.P[0][0].split('').map(function (_, i) { var a = 0, b = 0; [0, 1].forEach(function (k) { a += M.P[0][k][i] !== AZ[i]; b += M.P[1][k][i] !== AZ[i]; }); return 1 - a * b / 4; }); } // 형질마다 우성이 나올 확률
  function bars() { // 막대 = 태어난 자손, 흰 선 = 예상. 표현형이 너무 많으면 형질마다 우성이 나온 비율로 바꿔 그린다
    var many = wide(), K0 = many ? AZ.slice(0, o.t).split('') : M.k, P0 = many ? marg() : M.p, V0 = K0.map(function (k, i) { return many ? dom[i] : obs[k] || 0; });
    var g = $('g-gr'), W = g.clientWidth, H = 290, l = 44, r = 8, t = 28, b = many ? 30 : 74, n = K0.length, bw = (W - l - r) / n, mx = 0, h = ''; if (!W) return;
    K0.forEach(function (k, i) { mx = Math.max(mx, P0[i], N ? V0[i] / N : 0); }); mx = Math.min(1, Math.ceil(mx * 1.12 * 10) / 10); var y = function (v) { return t + (H - t - b) * (1 - v / mx); };
    for (var i = 0; i <= 4; i++) h += '<path d="M' + l + ' ' + y(mx * i / 4) + 'H' + (W - r) + '" stroke="rgba(205,240,220,' + (i ? .13 : .45) + ')"/><text x="' + (l - 6) + '" y="' + (y(mx * i / 4) + 4) + '" text-anchor="end">' + +(mx * 25 * i).toFixed(1) + '%</text>';
    K0.forEach(function (k, i) { var a = l + bw * i, c = a + bw / 2, w = Math.min(54, bw * .66), v = N ? V0[i] / N : 0, q = y(v), rr = Math.min(4, y(0) - q), im = Math.min(52, bw * 1.04);
      if (v > 0) h += '<path d="M' + (c - w / 2) + ' ' + y(0) + 'V' + (q + rr) + 'q0 -' + rr + ' ' + rr + ' -' + rr + 'H' + (c + w / 2 - rr) + 'q' + rr + ' 0 ' + rr + ' ' + rr + 'V' + y(0) + 'z" fill="#199e70"/>';
      h += '<path d="M' + (c - w / 2 - 3) + ' ' + y(P0[i]) + 'H' + (c + w / 2 + 3) + '" stroke="#fff" stroke-width="2.5"/>';
      if (n < 8 || many) h += '<text class="hl" x="' + c + '" y="' + (Math.min(q, y(P0[i])) - 7) + '" text-anchor="middle">' + (N && !many ? V0[i] : pct(N ? v : P0[i]).replace(/\.\d+/, many ? '' : '$&').replace(n > 6 && many ? '%' : /$^/, '')) + '</text>';
      if (many) im = 0; else if (n >= 13) im = k % 2 ? 0 : Math.min(44, bw * 2.1); if (im) h += '<image href="' + url(k) + '" x="' + (c - im / 2) + '" y="' + (H - b + 2) + '" width="' + im + '" height="' + im + '"/>';
      if (many) h += '<text class="hl on" x="' + c + '" y="' + (H - b + 19) + '" text-anchor="middle">' + k + '</text>'; else if (n >= 13 ? k % 2 === 0 : true) h += '<text x="' + c + '" y="' + (H - 6) + '" text-anchor="middle">' + (o.topic === 'poly' ? (o.sd ? k / 2 : k) : M.ratio ? M.ratio[i] : pct(P0[i])) + '</text>'; });
    h += '<path d="M' + (W - r - 150) + ' 7h12v9h-12z" fill="#199e70"/><text class="hl" x="' + (W - r - 133) + '" y="16">' + X('태어난 자손', 'Born') + '</text><path d="M' + (W - r - 52) + ' 12h16" stroke="#fff" stroke-width="2.5"/><text class="hl" x="' + (W - r - 32) + '" y="16">' + X('예상', 'Exp.') + '</text>';
    svg(h, W, H, X('자손 비율 막대그래프', 'Bar chart of offspring ratios'));
  }
  function svg(h, W, H, t) { var g = $('g-gr'); g.setAttribute('viewBox', '0 0 ' + W + ' ' + H); g.style.height = H + 'px'; g.innerHTML = h; g.setAttribute('aria-label', t); }
  function square() { // 퍼넷 사각형: 칸 = 가로 생식세포 × 세로 생식세포
    var g = $('g-gr'), W = g.clientWidth; if (!W) return; if (o.topic === 'two' && Math.max(M.c.A.length, M.c.B.length) > 8) { svg('<text class="hl on" x="' + W / 2 + '" y="66" text-anchor="middle" style="font-size:24px">' + num(M.c.A.length) + ' × ' + num(M.c.B.length) + X('칸', ' cells') + '</text><text x="' + W / 2 + '" y="96" text-anchor="middle">' + X('칸이 너무 많아 그릴 수 없어요', 'Too many cells to draw') + '</text>', W, 130, X('퍼넷 사각형을 그릴 수 없음', 'Punnett square too large')); return true; } var fold = function (a) { if (o.topic !== 'poly') return a; var m = {}; a.forEach(function (q) { var k = G.count(q.g); m[k] = (m[k] || 0) + q.p; }); return Object.keys(m).map(function (k) { return { g: +k, p: m[k] }; }); };
    var srt = function (a) { return a.slice().sort(function (p, q) { return p.g < q.g ? -1 : 1; }); }, A = srt(fold(M.c.A)), B = srt(fold(M.c.B)), l = 58, t = 62, cw = Math.min((W - l - 2) / B.length, 130), tiny = cw < 56 && o.topic === 'two', ch = tiny ? cw : Math.min(cw, 86), h = '', gn = function (q) { return o.topic === 'poly' ? X(q.g + '개', String(q.g)) : gname(q.g); };
    h += '<text x="' + (l + cw * B.length / 2) + '" y="14" text-anchor="middle">' + (o.topic === 'sex' ? X('아버지의 생식세포', "Father's gametes") : X('부모 2의 생식세포', "Parent 2's gametes")) + '</text><text x="2" y="' + (t - 22) + '">' + (o.topic === 'sex' ? X('어머니', 'Mother') : X('부모 1', 'Parent 1')) + '</text>';
    B.forEach(function (b, j) { h += '<text class="hl on" x="' + (l + cw * (j + .5)) + '" y="' + (t - 24) + '" text-anchor="middle"' + (tiny ? ' style="font-size:11.5px"' : '') + '>' + gn(b) + '</text><text' + (tiny ? ' display="none"' : '') + ' x="' + (l + cw * (j + .5)) + '" y="' + (t - 8) + '" text-anchor="middle">' + pct(b.p) + '</text>'; });
    A.forEach(function (a, i) { var y = t + ch * i; h += '<text class="hl on" x="' + (l - 8) + '" y="' + (y + ch / 2 - 2) + '" text-anchor="end">' + gn(a) + '</text><text x="' + (l - 8) + '" y="' + (y + ch / 2 + 14) + '" text-anchor="end">' + pct(a.p) + '</text>';
      B.forEach(function (b, j) { var X1 = l + cw * j, k = o.topic === 'poly' ? a.g + b.g : full(a.g, b.g), im = tiny ? cw - 4 : Math.min(cw * .74, ch - 24); if (o.topic === 'sex' && !o.x) k = 'f' + k; if (o.topic === 'poly' && o.sd) k *= 2;
        h += '<rect x="' + (X1 + 1) + '" y="' + (y + 1) + '" width="' + (cw - 2) + '" height="' + (ch - 2) + '" rx="6" fill="#20342a"/><image href="' + url(k) + '" x="' + (X1 + cw / 2 - im / 2) + '" y="' + (y + 2) + '" width="' + im + '" height="' + im + '"/><text' + (tiny ? ' display="none"' : '') + ' x="' + (X1 + cw / 2) + '" y="' + (y + ch - 7) + '" text-anchor="middle">' + pct(a.p * b.p) + '</text>'; }); });
    svg(h, W, t + ch * A.length + 4, X('퍼넷 사각형', 'Punnett square'));
  }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  function map() { // 연관 지도: 두 유전자마다 재조합률. 오른쪽 위 = 자손에서 센 값, 왼쪽 아래 = 예상
    var W = $('g-gr').clientWidth, n = o.t, c = Math.min((W - 28) / n, 54), l = 26, t = 24, h = '', i, j; if (!W) return '';
    for (i = 0; i < n; i++) { h += '<text class="hl on" x="' + (l + c * (i + .5)) + '" y="15" text-anchor="middle">' + AZ[i] + '</text><text class="hl on" x="10" y="' + (t + c * (i + .5) + 4) + '" text-anchor="middle">' + AZ[i] + '</text>';
      for (j = 0; j < n; j++) { var a = Math.min(i, j), b = Math.max(i, j), z = rec[a * 10 + b], v = i === j ? null : j > i ? (z ? z[0] / z[1] : null) : G.between(M.r, a, b), u = v === null ? 0 : Math.max(0, 1 - v / .5);
        h += '<rect x="' + (l + c * j + 1) + '" y="' + (t + c * i + 1) + '" width="' + (c - 2) + '" height="' + (c - 2) + '" rx="4" fill="' + (v === null ? 'rgba(255,255,255,.05)' : 'rgb(' + [32 + 107 * u, 52 + 188 * u, 42 + 128 * u].map(Math.round) + ')') + '"/>' + (i === j ? '' : '<text x="' + (l + c * (j + .5)) + '" y="' + (t + c * (i + .5) + 4) + '" text-anchor="middle" style="font-size:' + (c < 34 ? 11 : 13) + 'px;fill:' + (u > .45 ? '#08250f' : '#eefaf2') + '">' + (v === null ? '–' : Math.round(v * 100)) + '</text>'); } }
    svg(h, W, t + c * n + 4, X('유전자 쌍마다 재조합률을 나타낸 연관 지도', 'Linkage map of recombination rates for each gene pair'));
    return X('숫자는 두 유전자의 재조합률(%)이에요. 오른쪽 위는 자손에서 센 값, 왼쪽 아래는 예상이에요. 밝을수록 가까이 연관되어 있고, 50에 가까우면 독립이에요.', 'Numbers are recombination rates (%). Upper right is counted from offspring, lower left is expected. Brighter means closer linkage; near 50 means independent.');
  }
  function rate() { // 재조합률에 따라 표현형 비율이 어떻게 바뀌나
    var L = {}, ks = [], r; for (r = 0; r <= 50; r += 2) { var c = G.traits(M.P[0], M.P[1], [r / 100], o.inter).ph, all = o.inter ? ['R1', 'P1', 'W1', 'R0', 'P0', 'W0'] : ['R1', 'W1', 'R0', 'W0']; all.forEach(function (k) { if (c[k] > 0 && ks.indexOf(k) < 0) ks.push(k); (L[k] = L[k] || []).push([r, (c[k] || 0) * 100]); }); }
    ks = all.filter(function (k) { return ks.indexOf(k) >= 0; }); var grp = [], col = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#9085e9'];
    ks.forEach(function (k) { var s = grp.filter(function (q) { return q.p.every(function (v, i) { return Math.abs(v[1] - L[k][i][1]) < 1e-9; }); })[0]; if (s) s.k.push(k); else grp.push({ k: [k], p: L[k] }); });
    var mx = 0; grp.forEach(function (s) { s.p.forEach(function (q) { mx = Math.max(mx, q[1]); }); }); var now = o.lk[0] ? o.r * 100 : 50; $('g-gr').style.height = '290px';
    K.chart('g', { x: [0, 50], y: [0, Math.min(100, Math.ceil(mx / 10 + .5) * 10)], xl: X('재조합률 (%)', 'Recombination rate (%)'), yl: X('자손 가운데 비율 (%)', 'Share of offspring (%)'),
      lines: grp.map(function (s, i) { return { p: s.p, c: col[i] }; }), dots: grp.map(function (s, i) { return { x: now, y: G.traits(M.P[0], M.P[1], [now / 100], o.inter).ph[s.k[0]] * 100 || 0, c: col[i], r: 6 }; }),
      extra: function (X0, Y0) { return '<path d="M' + X0(now) + ' 26V' + Y0(0) + '" stroke="#fff" stroke-dasharray="4 4" opacity=".6"/>'; },
      hov: function (v) { v = Math.round(v / 2) * 2; return { x: v, t: v + '%: ' + grp.map(function (s) { return f(K.near(s.p, v)[1], 1) + '%'; }).join(' / ') }; } });
    return '<span id="leg">' + grp.map(function (s, i) { return '<span><i style="background:' + col[i] + '"></i>' + s.k.map(name).join(X(' 그리고 ', ' and ')) + '</span>'; }).join('') + '</span>';
  }

  /* ───────── 설명 ───────── */
  function rt() { if (M.k.length > 12 && o.topic === 'two') return X('표현형 ', '') + num(M.k.length) + X('가지', ' phenotypes'); return M.ratio ? M.ratio.join(' : ') : M.p.map(pct).join(' : '); }
  function say() {
    var T = o.topic, a = '', b = '', c = '', d = works();
    if (T === 'two') {
      var gl = function (a) { return a.length > 8 ? num(a.length) + X('가지', ' kinds') : a.map(function (q) { return q.g + ' ' + pct(q.p); }).join(', '); }, A = gl(M.c.A), B = gl(M.c.B), hh = [o.g1, o.g2].every(function (g) { return g.slice(0, o.t).every(function (v) { return v === 1; }); });
      if (o.t === 1) { a = X('분리의 법칙: ' + rt(), 'Law of segregation: ' + rt()); b = X('쌍으로 있던 대립유전자가 생식세포로 하나씩 나뉘어 들어가요. Aa끼리 교배하면 유전자형은 AA : Aa : aa = 1 : 2 : 1이에요.', 'Paired alleles separate, one into each gamete. Crossing Aa with Aa gives genotypes AA : Aa : aa = 1 : 2 : 1.'); }
      else if (o.t > 2) {
        a = (!anyLink() ? X('독립유전: ', 'Independent: ') : allLink() ? X('모두 연관: ', 'All linked: ') : X('일부만 연관: ', 'Partly linked: ')) + rt();
        b = !anyLink() ? (hh && !o.inter ? X('형질마다 3 : 1로 나뉘고 서로 상관이 없으니, (3 : 1)을 ' + o.t + '번 곱한 비율이 돼요. 모든 형질이 우성일 확률은 (3/4)<sup>' + o.t + '</sup> = ' + pct(Math.pow(.75, o.t)) + '예요.', 'Each trait splits 3 : 1 on its own, so the ratio is (3 : 1) multiplied ' + o.t + ' times. All-dominant offspring: (3/4)<sup>' + o.t + '</sup> = ' + pct(Math.pow(.75, o.t)) + '.') : X('형질끼리 서로 상관이 없으니, 형질마다 확률을 구해서 모두 곱하면 돼요.', 'Traits do not affect each other, so find each probability and multiply them all.')) :
          !d ? X('연관된 두 유전자가 모두 이형접합인 부모가 없어서, 지금은 연관이 결과를 바꾸지 않아요.', 'No parent is heterozygous at two linked genes, so linkage changes nothing here.') :
          o.r === 0 ? X('같은 염색체에 묶인 형질은 통째로 함께 전해져요. 그래서 표현형 가짓수가 독립일 때보다 크게 줄어요.', 'Traits on one chromosome are inherited as a block, so there are far fewer phenotypes than with independence.') : X('같은 염색체의 형질은 함께 다니다가 교차가 일어난 자리에서만 갈라져요. 멀리 떨어진 유전자일수록 사이에서 교차할 기회가 많아 재조합률이 커져요. 그래프의 "연관 지도"에서 확인해 보세요.', 'Traits on one chromosome travel together and split only where a crossover falls. Genes farther apart recombine more often; see the linkage map.');
      } else if (!d && anyLink()) { a = X('예상 비율 ' + rt(), 'Expected ratio ' + rt()); b = X('두 부모 모두 AaBb가 아니라서 연관이든 독립이든 결과가 같아요. 한쪽을 Aa와 Bb로 바꾸면 연관의 효과가 보여요.', 'Neither parent is AaBb, so linkage changes nothing here. Set one parent to Aa and Bb to see its effect.'); }
      else if (!anyLink()) { a = X('독립유전: ' + rt(), 'Independent: ' + rt()); b = X('A와 B가 다른 염색체에 있어서 서로 상관없이 나뉘어요. 그래서 한 형질의 확률과 다른 형질의 확률을 곱하면 돼요.', 'A and B sit on different chromosomes and separate independently, so you multiply the two probabilities.'); }
      else if (o.r === 0) { a = X('완전 연관: ' + rt(), 'Complete linkage: ' + rt()); b = X('A와 B가 한 염색체에 묶여 함께 움직여요. 교차가 없으면 AaBb가 만드는 생식세포는 네 종류가 아니라 두 종류뿐이에요.', 'A and B travel together on one chromosome. Without crossing over, an AaBb parent makes only two kinds of gametes, not four.'); }
      else if (o.r >= .5) { a = X('재조합률 50%: 독립유전과 똑같아요', 'At 50% it looks independent'); b = X('같은 염색체에 있어도 아주 멀리 떨어져 있으면 교차가 잦아서 독립유전과 구별할 수 없어요.', 'Even on one chromosome, genes that lie far apart cross over so often that they look independent.'); }
      else { a = X('연관과 교차: 재조합률 ' + f(o.r * 100, 0) + '%', 'Linkage with crossing over: ' + f(o.r * 100, 0) + '%'); b = X('감수 분열 때 상동 염색체가 토막을 맞바꾸면 부모에게 없던 조합이 생겨요. 두 유전자가 멀수록 재조합률이 커서, 유전자 지도에서는 이 값을 거리로 써요(약 ' + f(o.r * 100, 0) + ' cM).', 'When homologs swap segments in meiosis, new combinations appear. The farther apart two genes are, the higher the rate, so maps use it as distance (about ' + f(o.r * 100, 0) + ' cM).'); }
      c = X('부모 1의 생식세포: ', "Parent 1's gametes: ") + A + '<br>' + X('부모 2의 생식세포: ', "Parent 2's gametes: ") + B + (anyLink() && d ? '<br>' + X('재조합률 = 재조합된 생식세포 ÷ 전체 생식세포', 'Recombination rate = recombinant gametes ÷ all gametes') : '');
    } else if (T === 'sex') {
      var ps = M.c.ph, sb = 2 * (ps.m1 || 0), db = 2 * (ps.f1 || 0);
      a = X('색맹일 확률: 아들 ' + pct(sb) + ', 딸 ' + pct(db), 'Color-blind: sons ' + pct(sb) + ', daughters ' + pct(db));
      b = o.x ? X('아들은 X 염색체를 어머니에게서만 받아요. 하나뿐인 X에 a가 있으면 바로 색맹이 돼요. 딸은 두 X에 모두 a가 있어야 색맹이라서, 색맹은 남자에게 더 많아요.', 'Sons get their only X from their mother, so a single a causes color blindness. Daughters need a on both X chromosomes, which is why it is more common in men.') : X('상염색체에 있다면 아들과 딸의 확률이 똑같아져요. 성별에 따라 비율이 다르면 성염색체 유전을 의심할 수 있어요.', 'On an autosome, sons and daughters would have equal chances. A ratio that differs by sex points to a sex chromosome.');
      var all = M.c.ph.m1 || 0, car = 0; if (o.x) M.c.A.forEach(function (q) { M.c.B.forEach(function (w) { if (w.g !== 'Y' && q.g !== w.g) car += 2 * q.p * w.p; }); });
      c = X('전체 자손 가운데 색맹 아들은 ' + pct(all) + ', 아들만 놓고 보면 ' + pct(sb) + '예요.', 'Color-blind sons are ' + pct(all) + ' of all children, but ' + pct(sb) + ' of sons.') + (o.x ? '<br>' + X('딸 가운데 보인자(X<sup>A</sup>X<sup>a</sup>)는 ' + pct(car) + '예요. 정상으로 보이지만 a를 물려줄 수 있어요.', 'Carriers (X<sup>A</sup>X<sup>a</sup>) are ' + pct(car) + ' of daughters: normal vision, yet able to pass on a.') : '');
    } else if (T === 'dog') {
      var ph = M.c.ph, hid = M.k.length === 3 && M.ratio && M.ratio.join() === '9,3,4', yel = (ph.Y || 0) + (ph.y || 0), sk = o.de1 === 'ee' && o.de2 === 'ee';
      a = sk ? X('부모가 모두 ee라서 자손도 모두 노랑이에요', 'Both parents are ee, so every puppy is yellow') : M.k.length === 1 ? X('자손이 모두 ' + name(M.k[0]) + '이에요', 'Every puppy is ' + name(M.k[0])) : X('상위 유전: ' + rt(), 'Epistasis: ' + rt());
      b = X('E 유전자는 "마스터 스위치"예요. E가 하나라도 있으면 B가 정한 검정이나 초콜릿이 털에 나타나요. ee면 털에 검은 색소 대신 노란 색소만 쌓여서, B가 무엇이든 노란 털이 돼요. 이렇게 한 유전자가 다른 유전자의 효과를 가리는 것을 상위라고 해요.', 'E is a master switch. With at least one E, the black or chocolate set by B shows in the coat. With ee, only yellow pigment reaches the hair, whatever B says. One gene masking another is called epistasis.');
      c = (hid ? X('B_E_ 9 검정, bbE_ 3 초콜릿<br>B_ee 3 + bbee 1 = 4 노랑<br>', 'B_E_ 9 black, bbE_ 3 chocolate<br>B_ee 3 + bbee 1 = 4 yellow<br>') : '') + X('노란 개도 B 유전자를 똑같이 물려받고 물려줘요. 털에서만 가려질 뿐이고, 코 색(B는 검정, bb는 갈색)에 흔적이 남아요.', 'Yellow dogs still inherit and pass on B. It is only hidden in the coat; the nose (black with B, brown with bb) gives it away.') + (yel > 0 && !o.nose && !sk ? '<br>' + X('노랑일 확률 = ee일 확률 = ', 'P(yellow) = P(ee) = ') + pct(yel) : '');
    } else if (T === 'rab') {
      var al = [o.ra, o.rb, o.rc, o.rd].filter(function (v, i, z) { return z.indexOf(v) === i; }).length;
      a = X('복대립 유전: ' + rt(), 'Multiple alleles: ' + rt());
      b = X('대립유전자는 집단 전체에 네 가지가 있지만, 토끼 한 마리는 그중 두 개만 가져요. 둘 가운데 우열이 높은 쪽의 색이 나타나요. 지금 부모는 ' + al + '가지를 가지고 있어요.', 'The population has four alleles, but each rabbit carries only two. The more dominant of the two sets the color. These parents carry ' + al + ' different alleles.');
      c = X('대립유전자가 n가지면 유전자형은 n(n+1)/2가지<br>토끼 털색: 4 × 5 ÷ 2 = 10가지, 표현형 4가지<br>ABO: 3 × 4 ÷ 2 = 6가지, 표현형 4가지', 'n alleles give n(n+1)/2 genotypes<br>Rabbit coat: 4 × 5 ÷ 2 = 10, with 4 phenotypes<br>ABO: 3 × 4 ÷ 2 = 6, with 4 phenotypes');
    } else if (T === 'abo') {
      a = X('나올 수 있는 혈액형: ', 'Possible types: ') + M.k.join(', '); var no = ORD.abo.filter(function (k) { return M.k.indexOf(k) < 0; });
      b = X('부모는 두 대립유전자 가운데 하나씩만 물려줘요. ', 'Each parent passes on just one of two alleles. ') + (no.length ? X(no.join('형, ') + '형 자녀는 태어날 수 없어요.', 'A child of type ' + no.join(' or ') + ' is not possible.') : X('이 부부에게서는 네 가지 혈액형이 모두 나올 수 있어요.', 'This couple can have children of all four types.'));
      c = 'A' + X('형', '') + ' = AA, AO<br>B' + X('형', '') + ' = BB, BO<br>AB' + X('형', '') + ' = AB, O' + X('형', '') + ' = OO';
    } else {
      a = o.sd ? X('환경까지 더해지면 이어진 종 모양이 돼요', 'With environment, a smooth bell curve') : X('표현형 ' + M.k.length + '가지, 가운데가 가장 많아요', M.k.length + (M.k.length === 1 ? ' phenotype' : ' phenotypes, most in the middle')); if (!o.sd && M.k.length === 1) a = X('모두 같은 털색이에요', 'All have the same shade');
      b = X('여러 쌍의 유전자가 한 형질을 함께 정해요. 유전자 쌍이 많을수록 단계가 촘촘해져서 키나 피부색처럼 이어진 분포에 가까워져요.', 'Several gene pairs shape one trait. More pairs mean finer steps, approaching the continuous spread seen in height or skin color.');
      c = !ov[0] && !ov[1] && o.q1 === 1 && o.q2 === 1 ? X('대문자가 k개일 확률 = ', 'P(k capitals) = ') + '<sub>' + 2 * o.n + '</sub>C<sub>k</sub> ÷ 2<sup>' + 2 * o.n + '</sup><br>' + (o.sd ? '' : rt() + X(' (합 ', ' (total ') + Math.pow(4, o.n) + ')') : X('이형접합 유전자 쌍만 자손의 차이를 만들어요.', 'Only heterozygous pairs create differences among offspring.');
    }
    K.say('g', a, b, c.replace(/<br>$/, ''));
  }
  function upd() {
    var T = o.topic, set = function (id, on, dis) { var e = $(id); if (e) { e.setAttribute('aria-checked', on); e.disabled = !!dis; } };
    set('g-link', T === 'two' && allLink()); set('g-rep', o.rep, !works()); set('g-int', o.inter); set('g-x', !o.x); set('g-nose', o.nose);
    if ($('g-r')) { $('g-r').value = o.r * 100; $('g-r').disabled = !anyLink(); $('o-g-r').textContent = anyLink() ? f(o.r * 100, 0) + '%' : X('연관일 때만', 'linked only'); }
    if ($('g-sd')) { $('g-sd').value = o.sd; $('o-g-sd').textContent = o.sd ? X('±' + f(o.sd, 1) + '단계', '±' + f(o.sd, 1) + ' step') : X('없음', 'none'); }
    [['topic', T === 'rab' ? 'abo' : T], ['kind', o.kind], ['ra', o.ra], ['rb', o.rb], ['rc', o.rc], ['rd', o.rd], ['db1', o.db1], ['de1', o.de1], ['db2', o.db2], ['de2', o.de2], ['mode', mode], ['t', o.t], ['mo', o.mo], ['fa', o.fa], ['af', o.af], ['b1', o.b1], ['b2', o.b2], ['n', o.n], ['q1', ov[0] ? '' : o.q1], ['q2', ov[1] ? '' : o.q2], ['view', view], ['ps', o.ps], ['mate', mating()]].forEach(function (a) { K.press($('ge'), a[0], a[1]); });
    document.querySelectorAll('[data-gt]').forEach(function (b) { var i = +b.dataset.i, v = o['g' + b.dataset.gt][i], c = AZ[i], l = c.toLowerCase(), t = v === 2 ? c + c : v ? c + l : l + l; b.textContent = t; b.dataset.v = v; b.setAttribute('aria-label', X('부모 ', 'Parent ') + b.dataset.gt + ' ' + X.apply(null, TR[i][0]) + ' ' + t); });
    document.querySelectorAll('[data-tie]').forEach(function (b) { var i = +b.dataset.tie, on = !!o.lk[i]; b.setAttribute('aria-pressed', on); b.textContent = on ? X('연관', 'linked') : X('독립', 'free'); b.setAttribute('aria-label', AZ[i] + ', ' + AZ[i + 1] + ' ' + b.textContent); });
    if (view === 'gen') return updPop();
    var nx = $('g-nx'); nx.disabled = list.length < 2 && !sel.length; nx.textContent = sel.length > 1 ? X('고른 둘을 다음 부모로', 'Breed the two picked') : sel.length ? X('고른 자손을 다음 부모로', 'Breed the one picked') : X('아무 둘이나 다음 부모로', 'Breed any two');
    K.read('g', (gn > 1 ? X(gn + '세대 ', 'Gen ' + gn + ': ') : '') + X('자손 ', '') + unit(N) + X('', ' offspring'), T === 'poly' && M.k.length > 9 ? X('유전자와 환경이 함께 정하는 털색', 'Fur shade from genes and environment') : X('예상 ', 'Expected ') + rt(), N && wide() ? X('지금까지 나온 표현형 ', 'Seen so far: ') + num(Object.keys(obs).length) + X('가지', '') : N && M.k.length <= 12 ? X('실제 ', 'Observed ') + M.k.map(function (k) { return obs[k] || 0; }).join(' : ') : '');
    var hint = ''; $('g-tip').hidden = true;
    if (mode === 'n') { bars(); hint = wide() ? X('표현형이 ' + num(M.k.length) + '가지라서, 형질마다 우성 형질이 나온 비율로 그렸어요.', 'With ' + num(M.k.length) + ' phenotypes, bars show how often each trait came out dominant.') : T === 'poly' ? X('아래 숫자는 ' + (o.sd ? '털색의 진하기' : '대문자 유전자의 수') + '예요.', 'Numbers below are ' + (o.sd ? 'the fur shade.' : 'the count of capital alleles.')) : X('아래 숫자는 예상 비율이에요. 자손이 적으면 우연 때문에 많이 어긋나고, 많아질수록 예상에 가까워져요.', 'Numbers below are the expected ratio. Small samples stray by chance; large ones close in.'); }
    else if (mode === 'q') { var big = square(); hint = big ? X('이럴 때는 형질마다 확률을 구해서 곱하는 방법이 훨씬 빨라요. 연관된 유전자는 생식세포 확률로 계산해요.', 'Multiplying the probability of each trait is far quicker. Linked genes need gamete probabilities.') : T === 'poly' ? X('생식세포에 든 대문자 유전자 수로 묶은 표예요.', 'Gametes are grouped by their number of capital alleles.') : T === 'sex' && !o.x ? X('칸마다 아들과 딸이 반반이라 딸로만 그렸어요.', 'Each cell is half sons and half daughters; only daughters are drawn.') : X('칸의 확률 = 가로 생식세포의 확률 × 세로 생식세포의 확률', 'Cell = probability of the row gamete × probability of the column gamete'); if (T === 'poly' && o.sd) hint += X(' 그림은 환경의 영향을 뺀 털색이에요.', ' Colors ignore the environment.'); }
    else hint = o.t > 2 ? map() : rate();
    $('g-gn').innerHTML = hint; say();
    var ch = N >= 10 ? G.chi(M.k.map(function (k) { return obs[k] || 0; }), M.p) : null, V = [[X('표현형', 'Phenotypes'), T === 'poly' && o.sd ? X('이어진 값', 'continuous') : X(num(M.k.length) + '가지', num(M.k.length))], [X('유전자형', 'Genotypes'), X(num(M.c.gt) + '가지', num(M.c.gt))]];
    if (T === 'two' && o.t === 2 && works()) { var rc = rec[1]; V.push([X('실제로 재조합된 생식세포', 'Recombinant gametes seen'), rc ? rc[0] + ' / ' + rc[1] + ' = ' + pct(rc[0] / rc[1]) : '–']); }
    if (M.k.length > 1) V.push([X('예상과 맞나(카이제곱 검정)', 'Fit to expected (chi-square)'), ch ? 'χ² ' + f(ch.x, 2) + ', p ' + (ch.p < .001 ? '< 0.001' : f(ch.p, 3)) : X('자손이 더 필요해요', 'needs more offspring')]);
    var h = K.vals(V); if (ch) h += '<p class="hint" style="margin:6px 0 0">' + (ch.p >= .05 ? X('p가 0.05 이상이라 우연히 생길 만한 차이예요.', 'p is 0.05 or more, so chance easily explains the gap.') : X('p가 0.05보다 작아요. 예상이 맞아도 20번에 1번쯤은 이런 결과가 우연히 나와요.', 'p is below 0.05. Even when the model is right, about 1 run in 20 does this by chance.')) + '</p>';
    if (wide()) { var mg = marg(), top = M.k.map(function (k, i) { return [k, M.p[i]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
      h += K.table([X('우성 형질', 'Dominant trait'), X('실제', 'Seen'), X('예상', 'Expected')], mg.map(function (p, i) { return [AZ[i] + ' ' + (o.inter && !i ? X('빨강이나 분홍', 'red or pink') : X.apply(null, TR[i][1])), dom[i], N ? f(p * N, 1) : pct(p)]; })) + K.table([X('가장 흔한 표현형', 'Most likely phenotypes'), X('실제', 'Seen'), X('예상', 'Expected')], top.map(function (q) { return [name(q[0]), obs[q[0]] || 0, N ? f(q[1] * N, 1) : pct(q[1])]; }));
    } else if (!(T === 'poly' && o.sd)) h += K.table([X('표현형', 'Phenotype'), X('실제', 'Seen'), X('예상', 'Expected')], M.k.map(function (k, i) { return [name(k), obs[k] || 0, N ? f(M.p[i] * N, 1) : pct(M.p[i])]; }));
    if ($('g-v')._h !== h) { $('g-v')._h = h; $('g-v').innerHTML = h; }
  }
  /* ───────── 여러 세대: 집단을 이어서 교배한다 ─────────
     pop = { g 세대, a 개체들 { h 두 염색체, k 표현형, s 그림 }, log 세대마다의 통계 }. 1세대는 모두 처음 두 부모의 자손이다 */
  function aims() { // 자연 선택의 대상으로 고를 수 있는 모습: [이름표, 이름]
    var T = o.topic, i, a = []; if (T === 'two') { for (i = 0; i < o.t; i++) (i || !o.inter ? [[0, 2], [1, 1]] : [['W', 2], ['P', 0], ['R', 1]]).forEach(function (q) { a.push([i + ':' + q[0], q[0] === 'P' ? X('분홍 몸', 'pink') : X.apply(null, TR[i][q[1]])]); }); return a; }
    if (T === 'sex') return [['1', X('색맹', 'color-blind')], ['0', X('정상', 'normal vision')]];
    if (T === 'poly') return [['lo', X('옅은 털', 'light fur')], ['hi', X('진한 털', 'dark fur')]];
    return ORD[T].filter(function (k) { return T !== 'dog' || k !== 'y' || o.nose; }).map(function (k) { return [k, name(k)]; });
  }
  function hit(c) { var T = o.topic, k = c.k, q; if (T === 'two') { q = o.aim.split(':'); k = k[q[0]]; return q[1] === '0' ? k === '0' || k === 'W' : q[1] === '1' ? k !== '0' && k !== 'W' : k === q[1]; } if (T === 'sex') return k[1] === o.aim; if (T === 'poly') { q = o.sd ? k / 2 : k; return o.aim === 'lo' ? q < o.n : q > o.n; } return k === o.aim; }
  function human() { return o.topic === 'sex' || o.topic === 'abo'; } // 사람 주제에는 자가 교배와 자연 선택을 두지 않는다
  function mating() { return human() && o.mate === 'self' ? 'any' : o.mate; }
  function press1() { return human() ? 0 : o.s; } // 선택의 세기
  function popCtl() {
    var a = aims(); if (!a.some(function (q) { return q[0] === o.aim; })) o.aim = a[0][0];
    return '<h2>' + X('한 세대의 수', 'Size of each generation') + '</h2>' + K.seg('ps', [[10, 10], [50, 50], [200, 200], [1000, 1000]], o.ps) + '<h2>' + X('누구와 교배할까요', 'Who mates with whom') + '</h2>' +
      K.seg('mate', [['any', X('무작위', 'Random')], ['like', X('같은 모습끼리', 'Look-alikes')]].concat(human() ? [] : [['self', X('자가 교배', 'Selfing')]]), o.mate) +
      (human() ? '' : '<h2>' + X('자연 선택', 'Natural selection') + '</h2><label class="aim"><span>' + X('불리한 모습', 'Disadvantaged') + '</span><select id="g-aim">' + a.map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === o.aim ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select></label>' + K.slider('g-s', X('부모가 되지 못할 확률', 'Chance of not breeding'), 0, 100, 5)) + '<p class="hint" style="margin-top:10px">' + X('세대를 이어 가는 도중에 바꿔도 돼요. 아래에서 처음 두 부모를 바꾸면 1세대부터 다시 시작해요.', 'You can change these midway. Changing the first two parents below starts over.') + '</p>';
  }
  var pop = null, auto = false, since = 0, shot = null, old = null, fade = 1;
  function draws(a) { // 살아남을 확률에 비례해 하나를 뽑는 함수. 뽑을 개체가 없으면 null
    var c = [], t = 0; a.forEach(function (q) { t += press1() && hit(q) ? 1 - press1() : 1; c.push(t); }); if (t < 1e-9) return null;
    return function () { var u = Math.random() * t, l = 0, r = c.length - 1, m; while (l < r) { m = l + r >> 1; if (c[m] > u) r = m; else l = m + 1; } return a[l]; };
  }
  function kin(c) { return o.topic === 'sex' ? c.k[1] : o.topic === 'two' && o.t > 3 ? c.k[0] : String(c.k); }
  function breed() {
    if (pop && (pop.dead || pop.g >= 500)) { auto = false; return; } var a = pop ? pop.a : [], n = [], i, P, w, m, g, f, tr, G2 = {}, sx = o.topic === 'sex', mate = mating();
    if (pop) {
      w = draws(sx ? a.filter(girl) : a); m = sx ? draws(a.filter(function (c) { return !girl(c); })) : w; if (!w || !m || a.length < 2 && mate !== 'self') { pop.dead = true; auto = false; return; }
      if (mate === 'like') { a.forEach(function (c) { if (!sx || !girl(c)) (G2[kin(c)] = G2[kin(c)] || []).push(c); }); Object.keys(G2).forEach(function (k) { G2[k] = { n: G2[k].length, f: draws(G2[k]) }; }); }
    }
    for (i = 0; i < o.ps; i++) {
      if (!pop) P = M.P; else { f = w(); if (mate === 'self') g = f; else { g = null; tr = 0; if (mate === 'like' && G2[kin(f)] && G2[kin(f)].f && (sx || G2[kin(f)].n > 1)) do g = G2[kin(f)].f(); while (g === f && ++tr < 40); if (!g || g === f) { tr = 0; do g = m(); while (g === f && ++tr < 40); } } P = [f.h, g.h]; }
      var c = born(P); n.push({ h: [c.a.g, c.b.g], k: c.k, s: c.s });
    }
    pop = { g: pop ? pop.g + 1 : 1, a: n, log: pop ? pop.log : [] }; pop.log.push(stats(n)); fade = 0; old = shot; shot = null;
  }
  function stats(a) { // 표현형 수, 대립유전자 빈도, 이형접합 비율(본 값, 하디·바인베르크 예상)
    var ph = {}, L = a[0].h[0].length, al = [], i, ho = 0, he = 0, d = 0, S = { n: a.length, ph: ph, al: al, f: 0, fb: 0, mb: 0 };
    for (i = 0; i < L; i++) al.push({}); a.forEach(function (c) { ph[c.k] = (ph[c.k] || 0) + 1; if (o.topic === 'sex') { if (girl(c)) { S.f++; S.fb += c.k[1] === '1'; } else S.mb += c.k[1] === '1'; } var hemi = c.h[1] === 'Y'; for (var i = 0; i < L; i++) { al[i][c.h[0][i]] = (al[i][c.h[0][i]] || 0) + 1; if (!hemi) { al[i][c.h[1][i]] = (al[i][c.h[1][i]] || 0) + 1; ho += c.h[0][i] !== c.h[1][i]; d++; } } });
    al.forEach(function (m) { var t = 0, q = 1, k; for (k in m) t += m[k]; for (k in m) { m[k] /= t; q -= m[k] * m[k]; } he += q / L; }); S.ho = d ? ho / d : 0; S.he = he;
    if (o.topic === 'two') { S.dom = []; for (i = 0; i < o.t; i++) { d = 0; a.forEach(function (c) { d += c.k[i] !== '0' && c.k[i] !== 'W'; }); S.dom.push(d / a.length); } } return S;
  }
  function series() { // 그래프에 그릴 줄: { n 이름, v(통계) → 0~1 }
    var T = o.topic, i, a = [], at = function (i, c) { return function (S) { return S.al[i][c] || 0; }; };
    if (mode === 'f') { if (T === 'abo' || T === 'rab') return (T === 'abo' ? 'ABO' : 'Chmc').split('').map(function (c) { return { n: T === 'rab' ? RH[c] : c, v: at(0, c) }; }); if (T === 'sex') return [{ n: 'A', v: at(0, 'A') }, { n: 'a', v: at(0, 'a') }]; var L = T === 'dog' ? 'BE' : AZ.slice(0, T === 'two' ? o.t : o.n); if (L.length === 1) return [{ n: 'A', v: at(0, 'A') }, { n: 'a', v: at(0, 'a') }]; return L.split('').map(function (c, i) { return { n: c, v: at(i, c) }; }); }
    if (T === 'sex') return [{ n: X('남자 가운데 색맹', 'color-blind males'), v: function (S) { return S.n > S.f ? S.mb / (S.n - S.f) : 0; } }, { n: X('여자 가운데 색맹', 'color-blind females'), v: function (S) { return S.f ? S.fb / S.f : 0; } }];
    if (T === 'two' && o.t > 2) { for (i = 0; i < o.t; i++) a.push({ n: AZ[i] + ' ' + (o.inter && !i ? X('빨강·분홍', 'red or pink') : X.apply(null, TR[i][1])), s: AZ[i], v: (function (i) { return function (S) { return S.dom[i]; }; })(i) }); return a; }
    var ks = T === 'two' ? (o.t === 1 ? ['R', 'P', 'W'] : ['R1', 'P1', 'W1', 'R0', 'P0', 'W0']).filter(function (k) { return o.inter || k[0] !== 'P'; }) : ORD[T] ? ORD[T].filter(function (k) { return T !== 'dog' || k !== 'y' || o.nose; }) : null; if (!ks) { ks = []; for (i = o.sd ? -2 : 0; i <= (o.sd ? 4 * o.n + 2 : 2 * o.n); i++) ks.push(i); }
    return ks.map(function (k) { return { n: name(k), s: T === 'poly' ? String(o.sd ? k / 2 : k) : '', v: function (S) { return (S.ph[k] || 0) / S.n; } }; });
  }
  var COL = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#9085e9'];
  function trend() {
    var q = series(), log = pop ? pop.log : [], g = $('g-gr'), W = g.clientWidth, h = ''; if (!W) return '';
    if (q.length <= 6) { g.style.height = '290px';
      K.chart('g', { x: [1, Math.max(10, log.length)], y: [0, 100], xl: X('세대', 'Generation'), yl: mode === 'f' ? X('대립유전자 빈도 (%)', 'Allele frequency (%)') : X('비율 (%)', 'Share (%)'), lines: q.map(function (s, i) { return { p: log.map(function (S, j) { return [j + 1, s.v(S) * 100]; }), c: COL[i] }; }), dots: log.length ? q.map(function (s, i) { return { x: log.length, y: s.v(log[log.length - 1]) * 100, c: COL[i] }; }) : [],
        hov: function (v) { v = Math.round(v); if (!log[v - 1]) return null; return { x: v, t: X(v + '세대: ', 'Gen ' + v + ': ') + q.map(function (s) { return f(s.v(log[v - 1]) * 100, 0) + '%'; }).join(' / ') }; } });
      return '<span id="leg">' + q.map(function (s, i) { return '<span><i style="background:' + COL[i] + '"></i>' + s.n + (log.length ? ' ' + pct(s.v(log[log.length - 1])) : '') + '</span>'; }).join('') + '</span>'; }
    if (o.topic === 'poly' && mode === 'h') q.reverse(); // 줄이 많으면 색칠한 표: 가로 = 세대, 세로 = 형질(또는 진하기)
    var l = 30, t = 20, n = Math.max(20, Math.min(log.length, 60)), from = Math.max(0, log.length - n), cw = (W - l - 4) / n, ch = Math.min(26, 270 / q.length), mx = mode === 'h' && o.topic === 'poly' ? Math.max.apply(null, [.2].concat(log.slice(from).map(function (S) { return Math.max.apply(null, q.map(function (s) { return s.v(S); })); }))) : 1;
    q.forEach(function (s, i) { if (!s.s || ch >= 12 || i % 2 === 0) h += '<text class="hl on" x="' + (l - 8) + '" y="' + (t + ch * (i + .5) + 4) + '" text-anchor="end">' + (s.s || s.n) + '</text>'; for (var j = 0; j < n; j++) { var S = log[from + j], u = S ? s.v(S) / mx : 0; h += '<rect x="' + (l + cw * j).toFixed(1) + '" y="' + (t + ch * i + .5).toFixed(1) + '" width="' + Math.max(1, cw - 1).toFixed(1) + '" height="' + (ch - 1).toFixed(1) + '" fill="' + (S ? 'rgb(' + [30 + 109 * u, 48 + 192 * u, 40 + 130 * u].map(Math.round) + ')' : 'rgba(255,255,255,.04)') + '"/>'; } });
    for (var j = 0; j < n; j++) if ((from + j + 1) % (n > 30 ? 10 : 5) === 0 || !j) h += '<text x="' + (l + cw * (j + .5)) + '" y="' + (t + ch * q.length + 16) + '" text-anchor="middle">' + (from + j + 1) + '</text>';
    h += '<text x="' + l + '" y="13">' + (mode === 'f' ? X('대문자 유전자의 빈도', 'Frequency of the capital allele') : o.topic === 'poly' ? X('털색 진하기마다의 비율', 'Share of each fur shade') : X('우성 형질이 나타난 비율', 'Share showing the dominant trait')) + '</text><text x="' + (W - 4) + '" y="' + (t + ch * q.length + 32) + '" text-anchor="end">' + X('세대', 'Generation') + '</text>';
    svg(h, W, t + ch * q.length + 38, X('세대마다의 변화', 'Change over generations')); return X('가로는 세대예요. 칸이 밝을수록 비율이 높아요' + (mx === 1 ? '(가장 어두운 칸 0%, 가장 밝은 칸 100%).' : '.'), 'Generations run left to right. Brighter means a higher share' + (mx === 1 ? ' (darkest 0%, brightest 100%).' : '.'));
  }
  function updPop() {
    var S = pop && pop.log[pop.log.length - 1], S1 = pop && pop.log[0], a, b, c, drift = 0, sx = o.topic === 'sex', mate = mating(), aim = aims().filter(function (q) { return q[0] === o.aim; })[0], gone = [], sh = pop ? pop.a.filter(hit).length / pop.a.length : 0;
    if ($('g-s')) $('g-s').value = o.s * 100; if ($('g-s')) $('o-g-s').textContent = o.s ? f(o.s * 100, 0) + '%' : X('선택 없음', 'none'); $('g-au').textContent = auto ? X('멈춤', 'Pause') : X('자동으로 계속', 'Auto-run'); $('g-au').setAttribute('aria-pressed', auto);
    if (S) M.P[0][0].split('').forEach(function (_, i) { var was = {}; M.P.forEach(function (h) { h.forEach(function (g) { if (g !== 'Y') was[g[i]] = 1; }); }); Object.keys(was).forEach(function (k) { if (!S.al[i][k]) gone.push(o.topic === 'rab' ? RH[k] : k); }); });
    if (S) S.al.forEach(function (m, i) { for (var k in S1.al[i]) drift = Math.max(drift, Math.abs((m[k] || 0) - S1.al[i][k])); });
    K.read('g', pop ? X(pop.g + '세대', 'Generation ' + pop.g) : X('처음 두 부모', 'The first two parents'), pop ? unit(S.n) + X(', ', ' offspring, ') + { any: X('무작위 교배', 'random mating'), like: X('같은 모습끼리 교배', 'look-alikes mate'), self: X('자가 교배', 'selfing') }[mate] : X('"다음 세대"를 누르면 자손끼리 계속 교배해요', 'Press "Next generation" to keep breeding'), pop ? aim[1] + ' ' + pct(sh) : '');
    if (!pop) { a = X('두 부모에서 시작해요', 'Start from two parents'); b = X('1세대는 모두 이 두 부모의 자손이에요. 2세대부터는 그 자손들끼리 교배해요. 대립유전자의 비율이 세대마다 어떻게 바뀌는지 보세요.', 'Generation 1 all come from these two parents. From generation 2 on, they breed among themselves. Watch how allele frequencies change.'); }
    else if (pop.dead) { a = X('더 이어 갈 수 없어요', 'The line has ended'); b = X('부모가 될 수 있는 개체가 남지 않았어요. 선택을 약하게 하거나 한 세대의 수를 늘려 보세요.', 'No individuals are left to breed. Weaken selection or use a larger generation.'); }
    else if (press1() && o.topic === 'poly') { a = X('자연 선택: ' + aim[1] + ' ' + pct(sh), 'Selection against ' + aim[1] + ': ' + pct(sh)); b = X('불리한 쪽이 부모가 되기 어려워서 분포 전체가 반대쪽으로 옮겨 가요. 이것을 방향성 선택이라고 해요. 여러 유전자가 조금씩 바뀌어서, 처음 두 부모보다 훨씬 진하거나 옅은 자손도 흔해져요.', 'The disadvantaged side rarely breeds, so the whole distribution shifts the other way: directional selection. Many genes change a little each, so shades far beyond the first parents become common.'); }
    else if (press1()) { a = X('자연 선택: ' + aim[1] + ' ' + pct(sh), 'Selection against ' + aim[1] + ': ' + pct(sh)); b = X('불리한 모습은 부모가 되기 어려워서 그 유전자가 점점 줄어요. 하지만 열성 유전자는 이형접합(Aa) 속에 숨어 선택을 피하기 때문에, 드물어질수록 줄어드는 속도가 느려지고 좀처럼 사라지지 않아요. 우성 유전자는 숨지 못해 훨씬 빨리 사라져요.', 'The disadvantaged form rarely breeds, so its alleles decline. A recessive allele hides inside heterozygotes (Aa), so it declines ever more slowly and rarely vanishes. A dominant allele cannot hide and disappears much faster.'); }
    else if (mate === 'self') { a = X('자가 교배: 이형접합 ' + pct(S.ho), 'Selfing: ' + pct(S.ho) + ' heterozygous'); b = X('자가 교배를 하면 이형접합 비율이 세대마다 절반으로 줄어요. 대립유전자의 빈도는 거의 그대로인데 AA와 aa로 갈라져서, 순종만 남게 돼요. 품종을 만들 때 쓰는 원리예요.', 'Selfing halves heterozygosity every generation. Allele frequencies hardly change, but the line splits into AA and aa: pure-breeding lines. Plant breeders rely on this.'); }
    else if (mate === 'like') { a = X('같은 모습끼리: 이형접합 ' + pct(S.ho), 'Look-alikes: ' + pct(S.ho) + ' heterozygous'); b = X('비슷한 개체끼리 교배하면 대립유전자 빈도는 크게 바뀌지 않아도 이형접합이 줄고 동형접합이 늘어요. 자가 교배보다는 느려요.', 'When look-alikes mate, allele frequencies change little but heterozygotes decline and homozygotes grow, more slowly than with selfing.') + (o.topic === 'two' && o.t > 3 ? X(' 형질이 많아서 몸 색이 같은 것끼리 짝지었어요.', ' With this many traits, matching is by body color.') : ''); }
    else if (drift < .06) { a = X('빈도가 거의 그대로예요', 'Frequencies barely change'); b = X('집단이 크고, 무작위로 교배하고, 선택이 없으면 대립유전자의 빈도가 세대가 지나도 유지돼요. 이것이 <b>하디·바인베르크 평형</b>이에요. 우성이라고 해서 저절로 늘어나지 않아요. 한 세대의 수가 적으면 달라져요. 10으로 줄여 비교해 보세요.', 'In a large, randomly mating population without selection, allele frequencies stay put. This is <b>Hardy–Weinberg equilibrium</b>. Being dominant does not make an allele spread. Try a generation size of 10.'); }
    else { a = X('우연만으로 빈도가 흔들려요', 'Chance alone shifts frequencies'); b = X('선택이 없어도 누가 부모가 되는지의 우연 때문에 빈도가 조금씩 옮겨 가요. 이것이 <b>유전적 부동</b>이에요. 집단이 작을수록, 세대가 길어질수록 크게 흔들리고, 한쪽 유전자가 완전히 사라지기도 해요. 한 세대의 수를 바꿔 비교해 보세요.', 'Even without selection, luck over who breeds shifts frequencies. This is <b>genetic drift</b>. It is stronger in small populations and over many generations, and an allele can vanish altogether. Try another generation size.'); }
    if (gone.length && !pop.dead) b += '<br>' + X('사라진 유전자: ', 'Lost alleles: ') + '<b>' + gone.join(', ') + '</b>. ' + X('돌연변이가 없어서 다시 생기지 않아요.', 'Without mutation they cannot return.');
    c = mate === 'self' && !press1() ? X('n세대 뒤 이형접합 비율 = 처음 비율 × (1/2)<sup>n</sup>', 'Heterozygosity after n generations = initial × (1/2)<sup>n</sup>') : X('무작위 교배의 예상: p² + 2pq + q² = 1<br>p, q는 두 대립유전자의 빈도, 2pq는 이형접합의 비율', 'Random mating predicts p² + 2pq + q² = 1<br>p and q are allele frequencies; 2pq is the heterozygote share'); if (o.topic === 'abo' || o.topic === 'rab') c = X('대립유전자가 여럿이면 이형접합의 예상 비율 = 1 − (빈도 제곱의 합)', 'With several alleles, expected heterozygotes = 1 − (sum of squared frequencies)');
    K.say('g', a, b, c); $('g-tip').hidden = true; $('g-gn').innerHTML = trend();
    var h = '', sr; if (S) { h = K.vals([[X('이형접합 비율(실제)', 'Heterozygotes (actual)') + (sx && o.x ? X(', 여자만', ', females') : ''), pct(S.ho)], [X('무작위 교배일 때의 예상', 'Expected with random mating'), pct(S.he)]].concat(M.P[0][0].length > 1 ? [[X('유전자가 여럿이라 평균값이에요', 'Averaged over all genes'), '']] : []));
      sr = series(); h += K.table([mode === 'f' ? X('대립유전자', 'Allele') : X('모습', 'Phenotype'), X('1세대', 'Gen 1'), X(pop.g + '세대', 'Gen ' + pop.g)], sr.map(function (q) { return [q.n, pct(q.v(S1)), pct(q.v(S))]; })); }
    if ($('g-v')._h !== h) { $('g-v')._h = h; $('g-v').innerHTML = h; }
  }
  function snap(W, H, d) { // 이번 세대를 한 장에 그려 둔다(개체가 많아 매번 그리지 않는다). 모습 순서로 늘어놓아 비율이 넓이로 보인다
    var e = document.createElement('canvas'), top = 96, A = pop ? pop.a : M.P.map(function (h, q) { var k = pk(h); if (o.topic === 'sex') k = (q ? 'm' : 'f') + (o.x ? k[1] : G.pheno(o, h[0], h[1])); return { k: k, s: k }; }), n = Math.min(A.length, 200), w = W - 20, hh = H - top - 12, c = 1, i, od = {}, z; e.width = Math.round(W * d); e.height = Math.round(H * d); z = e.getContext('2d'); z.scale(d, d);
    var ks = ORD[o.topic] || null; A.forEach(function (q) { od[q.s] = ks ? ks.indexOf(q.k) * 10 + (q.s !== q.k) : o.topic === 'poly' ? +q.s : q.s.replace(/1/g, 'a').replace(/0/g, 'b').replace('R', 'a').replace('P', 'b').replace('W', 'c'); });
    var step = A.length / n, B = A.slice().sort(function (p, q) { return od[p.s] < od[q.s] ? -1 : od[p.s] > od[q.s] ? 1 : 0; }), cs = 8; for (i = 130; i >= 8; i--) if (Math.floor(w / i) * Math.floor(hh / i) >= n) { cs = i; break; } c = Math.min(n, Math.floor(w / cs)); var rw = Math.ceil(n / c), x0 = (W - c * cs) / 2, y0 = top + (hh - rw * cs) / 2;
    for (i = 0; i < n; i++) z.drawImage(sprite(B[Math.floor(i * step)].s), x0 + cs * (i % c), y0 + cs * Math.floor(i / c), cs, cs); if (A.length > n) { z.font = '400 13.5px ' + FONT; z.fillStyle = '#cfe6d8'; z.textAlign = 'right'; z.fillText(X(num(A.length) + '마리 가운데 ' + n + '마리'.replace('마리', '') + ' 표시', n + ' of ' + num(A.length) + ' shown').replace(/마리/g, o.topic === 'sex' || o.topic === 'abo' ? '명' : '마리'), W - 14, 82); }
    e.W = W; e.H = H; return e;
  }
  function drawPop(dt) {
    var c = $('g-cv'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    if (auto && (since += dt) > .7) { since = 0; breed(); upd(); }
    if (!shot || shot.W !== W || shot.H !== H || shot.of !== (pop ? pop.a : M)) { shot = snap(W, H, d); shot.of = pop ? pop.a : M; }
    fade = still.matches ? 1 : Math.min(1, fade + dt / .35); x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(scene(c.width, c.height), 0, 0);
    if (fade < 1 && old && old.W === W && old.H === H) { x.globalAlpha = 1 - fade; x.drawImage(old, 0, 0); } x.globalAlpha = fade; x.drawImage(shot, 0, 0); x.globalAlpha = 1;
  }

  var last = 0; function tick(n) { requestAnimationFrame(tick); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; tm += dt; draw(dt); }
  K.lang(function (L) { document.title = X('유전과 형질 · 종합 학습용 시뮬레이션', 'Genes and traits · Learning simulations'); $('ttl').textContent = X('유전과 형질', 'Genes and traits'); $('beta').textContent = X('베타', 'Beta'); $('home').textContent = X('← 생명과학', '← Life science'); $('home').href = '../../?lang=' + L + '&f=biology'; build(); if (M) upd(); else reset(); });
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(upd, 120); });
  requestAnimationFrame(tick); window.__ge = function () { return { o: o, M: M, N: N, obs: obs, an: an, rec: rec, list: list, one: one, pop: pop, breed: breed, geo: geo, gn: gn, sel: sel }; }; // 점검용
})();
