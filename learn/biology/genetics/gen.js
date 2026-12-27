/* 유전 계산(window.GEN). 화면과 떨어져 있어 node 에서도 require 할 수 있다.
   염색체 한 벌(반수체)은 글자열로 적는다: 여러 형질 'AB'·'ab'(최대 10개), X 연관 'A'·'a'·'Y', 혈액형 'A'·'B'·'O', 토끼 털색 'C'·'h'(친칠라)·'m'(히말라얀)·'c', 리트리버 'BE'·'be', 다인자 'ABC'·'abc'(대문자 수를 센다).
   r[i] = i 번째와 i+1 번째 유전자 사이의 재조합률(다른 염색체면 0.5) */
(function (root) {
  'use strict';
  /* 부모 한 명이 만드는 생식세포와 확률 */
  function gam(h, r) {
    var m = {}, n = h[0].length, i, s, k, p, g, c;
    for (s = 0; s < 1 << n; s++) { // s 의 i 번째 비트 = i 번째 유전자를 어느 쪽 염색체에서 받았나
      p = .5; g = ''; for (i = 0; i < n; i++) { c = s >> i & 1; g += h[c][i]; if (i) p *= c === (s >> (i - 1) & 1) ? 1 - r[i - 1] : r[i - 1]; }
      if (p > 0) m[g] = (m[g] || 0) + p;
    }
    k = Object.keys(m); return k.map(function (g) { return { g: g, p: m[g] }; });
  }
  /* 생식세포 하나를 뽑는다. path[i] = i 번째 유전자가 온 염색체(0, 1) */
  function pick(h, r, rnd) { var c = rnd() < .5 ? 0 : 1, g = h[c][0], path = [c]; for (var i = 1; i < h[0].length; i++) { if (rnd() < r[i - 1]) c = 1 - c; g += h[c][i]; path.push(c); } return { g: g, path: path }; }
  function up(c) { return c !== c.toLowerCase() ? 1 : 0; }
  function count(g) { var n = 0; for (var i = 0; i < g.length; i++) if (up(g[i])) n++; return n; }
  /* 표현형 이름표. o = { topic, inter(중간 유전), nose(코 색까지 구별) } */
  function pheno(o, a, b) {
    if (o.topic === 'two') { var n = (a[0] === 'A') + (b[0] === 'A'); return (n === 2 ? 'R' : n === 1 ? (o.inter ? 'P' : 'R') : 'W') + a.slice(1).split('').map(function (c, i) { return up(c) || up(b[i + 1]) ? 1 : 0; }).join(''); }
    if (o.topic === 'sex') { if (!o.x) return (a[0] === 'A' || b[0] === 'A' ? '0' : '1'); var boy = b === 'Y'; return (boy ? 'm' : 'f') + (a === 'A' || b === 'A' ? '0' : '1'); }
    if (o.topic === 'abo') { var s = a + b, A = s.indexOf('A') >= 0, B = s.indexOf('B') >= 0; return A && B ? 'AB' : A ? 'A' : B ? 'B' : 'O'; }
    if (o.topic === 'rab') return 'Chmc'[Math.min('Chmc'.indexOf(a), 'Chmc'.indexOf(b))]; // 우열: C > 친칠라 > 히말라얀 > c
    if (o.topic === 'dog') { var bk = a[0] === 'B' || b[0] === 'B'; return a[1] === 'E' || b[1] === 'E' ? (bk ? 'K' : 'C') : bk || !o.nose ? 'Y' : 'y'; } // ee 면 B 가 가려져 노랑. 코 색까지 보면 y = 갈색 코
    return count(a) + count(b);
  }
  function erfc(x) { var z = Math.abs(x), t = 1 / (1 + z / 2), y = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? y : 2 - y; }
  function cdf(z) { return erfc(-z / Math.SQRT2) / 2; }
  /* 환경 영향(표준편차 sd)이 있으면 다인자 형질의 값은 이어진다: 너비 0.5 인 칸 i 는 [i/2 − 0.25, i/2 + 0.25) */
  function bin(v, n) { return Math.max(-4, Math.min(4 * n + 4, Math.round(v * 2))); }
  /* 두 부모의 자손 표현형 확률 { 이름표: 확률 } */
  function cross(o, P1, P2, r) {
    var A = gam(P1, r), B = gam(P2, r), m = {}, gt = {}, n = P1[0].length;
    A.forEach(function (a) { B.forEach(function (b) {
      var p = a.p * b.p, k = pheno(o, a.g, b.g), t = a.g.split('').map(function (c, i) { return [c, b.g[i]].sort().join(''); }).join(' '); gt[t] = (gt[t] || 0) + p;
      if (o.topic === 'sex' && !o.x) { m['f' + k] = (m['f' + k] || 0) + p / 2; m['m' + k] = (m['m' + k] || 0) + p / 2; }
      else if (o.topic === 'poly' && o.sd > 0) for (var i = -4; i <= 4 * n + 4; i++) { var q = (i === 4 * n + 4 ? 1 : cdf((i / 2 + .25 - k) / o.sd)) - (i === -4 ? 0 : cdf((i / 2 - .25 - k) / o.sd)); m[i] = (m[i] || 0) + p * q; }
      else m[k] = (m[k] || 0) + p;
    }); });
    return { ph: m, gt: gt, A: A, B: B };
  }
  /* 여러 형질의 표현형 확률. 생식세포를 모두 짝지으면 형질 10개에서 백만 쌍이라, 유전자 자리를 차례로 지나며
     "지금 두 부모의 어느 염색체를 읽고 있나" 네 상태의 확률만 들고 간다. ph 의 이름표는 pheno 와 같고 gt 는 유전자형 가짓수 */
  function traits(P1, P2, r, inter) {
    var n = P1[0].length, ph = {}, gt = 0, i, T = [];
    for (i = 0; i < n; i++) T.push([0, 1, 2, 3].map(function (c) { return up(P1[c & 1][i]) + up(P2[c >> 1][i]); })); // 상태마다 대문자 수
    function step(v, i) { if (!i) return v; var q = r[i - 1], w = [0, 0, 0, 0], a, b; for (a = 0; a < 4; a++) if (v[a]) for (b = 0; b < 4; b++) w[b] += v[a] * ((a ^ b) & 1 ? q : 1 - q) * ((a ^ b) & 2 ? q : 1 - q); return w; }
    function keep(v, i, f) { var s = 0, w = v.map(function (x, c) { x = f(T[i][c]) ? x : 0; s += x; return x; }); return s > 0 ? w : null; }
    function look(v, i, k) { if (i === n) { ph[k] = v[0] + v[1] + v[2] + v[3]; return; } v = step(v, i);
      (i ? [['1', function (c) { return c > 0; }], ['0', function (c) { return !c; }]] : inter ? [['R', function (c) { return c === 2; }], ['P', function (c) { return c === 1; }], ['W', function (c) { return !c; }]] : [['R', function (c) { return c > 0; }], ['W', function (c) { return !c; }]]).forEach(function (q) { var w = keep(v, i, q[1]); if (w) look(w, i + 1, k + q[0]); }); }
    function types(v, i) { if (i === n) { gt++; return; } v = step(v, i); for (var c = 0; c < 3; c++) { var w = keep(v, i, function (x) { return x === c; }); if (w) types(w, i + 1); } }
    var v0 = [.25, .25, .25, .25]; look(v0, 0, ''); types(v0, 0); return { ph: ph, gt: gt };
  }
  /* 떨어진 두 유전자(i < j) 사이의 재조합률: 사이 구간에서 자리가 홀수 번 바뀔 확률 */
  function between(r, i, j) { for (var k = 1; i < j; i++) k *= 1 - 2 * r[i]; return (1 - k) / 2; }
  /* 확률을 작은 정수의 비로. 안 떨어지면 null */
  function ratio(ps) {
    var d = [1, 2, 4, 8, 16, 32, 64, 256], i; function g(a, b) { return b ? g(b, a % b) : a; }
    for (i = 0; i < d.length; i++) if (ps.every(function (p) { return Math.abs(p * d[i] - Math.round(p * d[i])) < 1e-9; })) { var n = ps.map(function (p) { return Math.round(p * d[i]); }), k = n.reduce(g); return n.map(function (v) { return v / k; }); }
    return null;
  }
  /* 카이제곱 적합도 검정. 기댓값이 5보다 작은 칸은 합쳐서 센다 */
  function chi(ob, ps) {
    var N = ob.reduce(function (a, b) { return a + b; }, 0), c = [], lo = [0, 0], x = 0;
    ps.forEach(function (p, i) { if (p * N >= 5) c.push([ob[i], p * N]); else { lo[0] += ob[i]; lo[1] += p * N; } });
    if (lo[1] >= 5) c.push(lo); else if (lo[1] > 0 && c.length) { c.sort(function (a, b) { return a[1] - b[1]; }); c[0][0] += lo[0]; c[0][1] += lo[1]; }
    if (c.length < 2) return null;
    c.forEach(function (q) { x += (q[0] - q[1]) * (q[0] - q[1]) / q[1]; }); var df = c.length - 1, h = x / 2, d, q, t;
    if (df % 2) { q = erfc(Math.sqrt(h)); t = Math.sqrt(h) * Math.exp(-h) / (Math.sqrt(Math.PI) / 2); d = 1; } else { q = Math.exp(-h); t = q * h; d = 2; }
    for (; d < df; d += 2) { q += t; t *= h / (d / 2 + 1); }
    return { x: x, df: df, p: Math.min(1, q) };
  }
  var api = { gam: gam, pick: pick, pheno: pheno, cross: cross, traits: traits, between: between, ratio: ratio, chi: chi, count: count, bin: bin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GEN = api;
})(typeof window !== 'undefined' ? window : this);
