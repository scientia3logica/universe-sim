/* 포물선 투사 운동 계산(window.SHOT). 화면과 떨어져 있어 node 에서도 require 할 수 있다. 단위는 m, s, kg, 각도는 도.
   q = { v: 처음 속력, a: 각도, h: 처음 높이, g: 중력 가속도, k: 공기 저항 계수(0 이면 공기 없음) }
   공기가 없으면 공식 그대로, 있으면 속력의 제곱에 비례하는 저항(가속도 = −k·v·v벡터)을 4차 룽게·쿠타로 적분한다. 공기 밀도는 높이와 상관없이 같다고 본다. */
(function (root) {
  'use strict';
  var D = Math.PI / 180;
  // [질량 kg, 지름 m, 항력 계수]. 계수는 회전이 없을 때의 대표값
  var BALL = { base: [.145, .0735, .35], soccer: [.43, .22, .25], golf: [.0459, .0427, .25], shot: [7.26, .125, .47], pong: [.0027, .04, .45] };
  var RHO = { earth: 1.225, mars: .020, moon: 0 };
  function drag(ball, world) { var b = BALL[ball]; return RHO[world] * b[2] * Math.PI * b[1] * b[1] / 8 / b[0]; } // ½ρCdA/m
  function start(q) { return { vx: q.v * Math.cos(q.a * D), vy: q.v * Math.sin(q.a * D) }; }
  /* 공기가 없을 때의 정확한 값 */
  function ideal(q) {
    var s = start(q), up = Math.max(0, s.vy), rt = Math.sqrt(s.vy * s.vy + 2 * q.g * q.h), T = Math.max(0, (s.vy + rt) / q.g);
    return { vx: s.vx, vy: s.vy, T: T, R: s.vx * T, H: q.h + up * up / 2 / q.g, tH: up / q.g, xH: s.vx * up / q.g, ve: Math.hypot(s.vx, s.vy - q.g * T), vex: s.vx, vey: s.vy - q.g * T };
  }
  function acc(q, vx, vy) { var w = q.k * Math.hypot(vx, vy); return [-w * vx, -q.g - w * vy]; }
  function rk(q, s, dt) { // s = [x, y, vx, vy]
    function f(u) { var a = acc(q, u[2], u[3]); return [u[2], u[3], a[0], a[1]]; }
    function add(u, k, c) { return u.map(function (v, i) { return v + k[i] * c; }); }
    var a = f(s), b = f(add(s, a, dt / 2)), c = f(add(s, b, dt / 2)), d = f(add(s, c, dt)); return s.map(function (v, i) { return v + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]); });
  }
  /* 한 번 던진 결과. p = [[t, x, y, vx, vy]…] 는 땅에 닿을 때까지의 자취 */
  function fly(q, n) {
    var I = ideal(q), p = [], i, t, N = n || 240; I.ideal = I; I.q = q;
    if (I.T < 1e-6) { I.p = [[0, 0, q.h, I.vx, I.vy]]; return I; }
    if (!q.k) { for (i = 0; i <= N; i++) { t = I.T * i / N; p.push([t, I.vx * t, q.h + I.vy * t - q.g * t * t / 2, I.vx, I.vy - q.g * t]); } I.p = p; return I; }
    var dt = I.T / N, s = [0, q.h, I.vx, I.vy], u, lo, hi, m, r = { vx: I.vx, vy: I.vy, H: q.h, tH: 0, xH: 0, ideal: I, q: q };
    function cut(s, ok) { lo = 0; hi = dt; for (var j = 0; j < 40; j++) { m = (lo + hi) / 2; if (ok(rk(q, s, m))) lo = m; else hi = m; } return lo; } // 한 걸음 안에서 조건이 깨지는 때
    p.push([0, 0, q.h, I.vx, I.vy]);
    for (i = 0, t = 0; i < 2e4; i++) { dt = Math.min(I.T / N, .12 / (q.k * Math.max(1e-9, Math.hypot(s[2], s[3])))); u = rk(q, s, dt); // 저항이 셀 때는 걸음을 줄인다(k·v·dt ≤ 0.12)
      if (s[3] > 0 && u[3] <= 0) { m = cut(s, function (z) { return z[3] > 0; }); var top = rk(q, s, m); r.tH = t + m; r.xH = top[0]; r.H = top[1]; }
      if (u[1] <= 0) { m = cut(s, function (z) { return z[1] > 0; }); u = rk(q, s, m); p.push([t + m, u[0], 0, u[2], u[3]]); break; }
      t += dt; p.push([t, u[0], u[1], u[2], u[3]]); s = u; }
    u = p[p.length - 1]; r.T = u[0]; r.R = u[1]; r.vex = u[3]; r.vey = u[4]; r.ve = Math.hypot(u[3], u[4]); r.p = p; return r;
  }
  function at(r, t) { // 시각 t 의 [t, x, y, vx, vy]. 공기가 없으면 공식, 있으면 바로 앞 점에서 한 걸음 더 적분한다
    var p = r.p, a = 0, b = p.length - 1, m, q = r.q, I = r.ideal; if (t <= 0 || !b) return p[0]; if (t >= p[b][0]) return p[b];
    if (!q.k) return [t, I.vx * t, q.h + I.vy * t - q.g * t * t / 2, I.vx, I.vy - q.g * t];
    while (b - a > 1) { m = a + b >> 1; if (p[m][0] <= t) a = m; else b = m; } return [t].concat(rk(q, p[a].slice(1), t - p[a][0]));
  }
  function cross(q, X) { // 수평 거리 X 를 지날 때의 높이(못 미치면 null)
    if (!q.k) { var s = start(q), t = X / s.vx; return s.vx > 1e-9 ? q.h + s.vy * t - q.g * t * t / 2 : null; }
    var p = fly(q, 90).p, i; for (i = 1; i < p.length; i++) if (p[i][1] >= X) { var w = (X - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); return p[i - 1][2] + (p[i][2] - p[i - 1][2]) * w; } return null;
  }
  function w(q, o) { var r = {}, k; for (k in q) r[k] = q[k]; for (k in o) r[k] = o[k]; return r; }
  /* 목표 (X, Y)에 맞는 각도들(작은 것부터). 공기가 없으면 근의 공식, 있으면 각도를 훑어 부호가 바뀌는 곳을 좁힌다 */
  function aim(q, X, Y) {
    if (X <= 0) return [];
    if (!q.k) { var c = q.g * X * X / 2 / q.v / q.v, d = X * X - 4 * c * (c + Y - q.h); if (!(d >= -1e-9 * X * X)) return []; d = Math.sqrt(Math.max(0, d)); var z = [Math.atan((X - d) / 2 / c) / D, Math.atan((X + d) / 2 / c) / D]; return z[1] - z[0] < 1e-3 ? [z[0]] : z; }
    var out = [], e = function (a) { var y = cross(w(q, { a: a }), X); return y === null ? -1e9 : y - Y; }, a0 = -89, f0 = e(a0), a, f1, lo, hi, m;
    for (a = -88; a <= 89; a++) { f1 = e(a); if (f0 < 0 !== f1 < 0) { lo = a - 1; hi = a; for (var j = 0; j < 24; j++) { m = (lo + hi) / 2; if (e(m) < 0 === f0 < 0) lo = m; else hi = m; } if (Math.abs(e(f0 < 0 ? hi : lo)) < 1 + X * .02) out.push((lo + hi) / 2); } f0 = f1; }
    return out;
  }
  function least(q, X, Y) { // 목표에 닿는 가장 작은 처음 속력과 그때의 각도
    var dy = Y - q.h, v = Math.sqrt(q.g * (dy + Math.hypot(X, dy))), a = Math.atan2(dy + Math.hypot(X, dy), X) / D; if (!q.k) return { v: v, a: a };
    var lo = v * .98, hi = v, i, m; while (!aim(w(q, { v: hi }), X, Y).length) { lo = hi; hi *= 1.5; if (hi > 3000) return null; } for (i = 0; i < 16; i++) { m = (lo + hi) / 2; if (aim(w(q, { v: m }), X, Y).length) hi = m; else lo = m; } var s = aim(w(q, { v: hi }), X, Y); return { v: hi, a: (s[0] + s[s.length - 1]) / 2 };
  }
  function best(q) { // 가장 멀리 가는 각도
    if (!q.k) { var a = Math.atan(q.v / Math.sqrt(q.v * q.v + 2 * q.g * q.h)) / D; return { a: a, R: ideal(w(q, { a: a })).R }; }
    var lo = 0, hi = 60, i, m, n, R = function (a) { return fly(w(q, { a: a }), 120).R; }; for (i = 0; i < 24; i++) { m = lo + (hi - lo) / 3; n = hi - (hi - lo) / 3; if (R(m) < R(n)) lo = m; else hi = n; } m = (lo + hi) / 2; return { a: m, R: R(m) };
  }
  var api = { BALL: BALL, RHO: RHO, drag: drag, ideal: ideal, fly: fly, at: at, aim: aim, least: least, best: best, terminal: function (q) { return q.k ? Math.sqrt(q.g / q.k) : Infinity; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SHOT = api;
})(typeof window !== 'undefined' ? window : this);
