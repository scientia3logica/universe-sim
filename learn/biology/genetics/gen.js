/* 유전 계산(window.GEN). 화면과 떨어져 있어 node 에서도 require 할 수 있다.
   염색체 한 벌(반수체)은 글자열로 적는다: 두 형질 'AB'·'ab', X 연관 'A'·'a'·'Y', 혈액형 'A'·'B'·'O', 다인자 'ABC'·'abc'(대문자 수를 센다).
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
  function up(c) { return c !== c.toLowerCase(); }
  function count(g) { var n = 0; for (var i = 0; i < g.length; i++) if (up(g[i])) n++; return n; }
  /* 표현형 이름표. o = { topic, inter(중간 유전) } */
  function pheno(o, a, b) {
    if (o.topic === 'two') { var n = (a[0] === 'A') + (b[0] === 'A'); return (n === 2 ? 'R' : n === 1 ? (o.inter ? 'P' : 'R') : 'W') + (a[1] === 'B' || b[1] === 'B' ? 'L' : 'S'); }
    if (o.topic === 'sex') { if (!o.x) return (a[0] === 'A' || b[0] === 'A' ? '0' : '1'); var boy = b === 'Y'; return (boy ? 'm' : 'f') + (a === 'A' || b === 'A' ? '0' : '1'); }
    if (o.topic === 'abo') { var s = a + b, A = s.indexOf('A') >= 0, B = s.indexOf('B') >= 0; return A && B ? 'AB' : A ? 'A' : B ? 'B' : 'O'; }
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
  var api = { gam: gam, pick: pick, pheno: pheno, cross: cross, ratio: ratio, chi: chi, count: count, bin: bin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GEN = api;
})(typeof window !== 'undefined' ? window : this);
