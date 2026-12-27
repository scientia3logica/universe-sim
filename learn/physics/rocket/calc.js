/* 로켓방정식 계산(화면과 무관). node 에서도 require 로 시험할 수 있다. 단위는 SI(kg, m, s).
     치올콥스키: Δv = ve ln(m0/mf),  ve = Isp·g0
   수직 비행을 적분해 이상 Δv = 실제 속도 + 중력 손실 + 공기 저항 손실 이 되도록 나눠 적는다(올라가는 동안은 정확히 성립). */
(function (root) {
  'use strict';
  var G0 = 9.80665;
  var FUEL = { solid: 270, kero: 310, meth: 340, hyd: 430 }; // 비추력(초), 대표값
  // need: 지표 → 낮은 궤도에 필요한 Δv(손실 포함 어림), out: 탈출까지
  var WORLD = { earth: { g: 9.80665, R: 6371e3, orbit: 9400, out: 12600 }, moon: { g: 1.62, R: 1737.4e3, orbit: 1870, out: 2600 }, mars: { g: 3.721, R: 3389.5e3, orbit: 4100, out: 5500 } };
  var LAY = [[0, 288.15, -.0065, 101325], [11e3, 216.65, 0, 22632.1], [20e3, 216.65, .001, 5474.89], [32e3, 228.65, .0028, 868.02], [47e3, 270.65, 0, 110.91], [51e3, 270.65, -.0028, 66.94], [71e3, 214.65, -.002, 3.956]];
  function air(w, h) { // 밀도와 음속. 지구는 표준 대기(86 km 위는 지수 감소), 화성은 지수 모형, 달은 없음
    if (w === 'moon') return { rho: 0, a: 300 }; if (w === 'mars') return { rho: .02 * Math.exp(-h / 11100), a: 240 };
    if (h > 86e3) return { rho: 6.96e-6 * Math.exp(-(h - 86e3) / 6500), a: 274 }; var z = 6356766 * h / (6356766 + h), i = LAY.length - 1; while (LAY[i][0] > z) i--;
    var L = LAY[i], T = L[1] + L[2] * (z - L[0]), p = L[2] ? L[3] * Math.pow(T / L[1], -.0341632 / L[2]) : L[3] * Math.exp(-.0341632 * (z - L[0]) / T); return { rho: p / (287.053 * T), a: Math.sqrt(1.4 * 287.053 * T) };
  }
  function cd(M) { return M < .8 ? .3 : M < 1.1 ? .3 + (M - .8) / .3 * .25 : .25 + .3 * Math.exp(-(M - 1.1) / 1.2); }
  function plan(o) { // o: {m0, pay, eps, n, fuel} (kg). 단마다 질량비가 같게 나눈다(ve·구조비가 같을 때 가장 좋은 나누기)
    var ve = FUEL[o.fuel] * G0, r = Math.pow(o.pay / o.m0, 1 / o.n), S = [], m = o.m0, i, up, prop, dry;
    for (i = 0; i < o.n; i++) { up = i === o.n - 1 ? o.pay : m * r; dry = (m - up) * o.eps; prop = m - up - dry; S.push({ m0: m, mf: m - prop, prop: prop, dry: dry, dv: ve * Math.log(m / (m - prop)) }); m = up; }
    return { ve: ve, S: S, dv: S.reduce(function (a, s) { return a + s.dv; }, 0), prop: S.reduce(function (a, s) { return a + s.prop; }, 0) };
  }
  function start(o) { return { o: o, P: plan(o), i: 0, left: plan(o).S[0].prop, m: o.m0, t: 0, h: 0, v: 0, ideal: 0, gl: 0, dl: 0, g: 0, gmax: 0, q: 0, qmax: 0, hold: 0, done: false, log: [[0, 0, 0, 0]], ev: null }; }
  function step(s, dt) { // s 를 dt 초 진행. 한 단이 다 타면 버리고 다음 단에 불을 붙인다
    var o = s.o, W = WORLD[o.world], T = o.twr * G0, n = Math.max(1, Math.ceil(dt / .05)), h = dt / n; // 추력 = 추력비 × (그 단 점화 때 지구에서의 무게)
    s.ev = null;
    while (n--) {
      if (s.done && s.v < 0) return s; var st = s.P.S[s.i], F = 0, dm = 0, m = s.m, k = h;
      if (!s.done) { F = T * st.m0; dm = F / s.P.ve; if (dm * h > s.left) k = s.left / dm; }
      var g = o.grav ? W.g * Math.pow(W.R / (W.R + s.h), 2) : 0, A = air(o.world, s.h), D = 0;
      if (o.air) { s.q = .5 * A.rho * s.v * s.v; D = s.q * cd(Math.abs(s.v) / A.a) * 1.57e-3 * Math.pow(o.m0, 2 / 3); if (!s.done) s.qmax = Math.max(s.qmax, s.q); }
      if (dm) { var m2 = m - dm * k, dv = s.P.ve * Math.log(m / m2); s.ideal += dv; s.m = m2; s.left -= dm * k; } else dv = 0;
      var am = (m + s.m) / 2, dg = g * k, dd = D / am * k * (s.v < 0 ? -1 : 1), nv = s.v + dv - dg - dd;
      if (s.h <= 0 && nv <= 0 && s.v <= 0) { s.gl += dv; s.hold += k; s.v = 0; nv = 0; } else { if (!s.done) { s.gl += dg; s.dl += dd; } s.h = Math.max(0, s.h + (s.v + nv) / 2 * k); s.v = nv; }
      s.g = k ? (dv - dd) / k / G0 : 0; if (!s.done) s.gmax = Math.max(s.gmax, s.g); s.t += k;
      if (!s.done && s.left <= 1e-6 * st.prop) { s.log.push([s.t, s.v, s.ideal, s.h]); if (s.i < o.n - 1) { s.m -= st.dry; s.i++; s.left = s.P.S[s.i].prop; s.ev = 'sep'; } else { s.done = true; s.end = { v: s.v, h: s.h, t: s.t }; s.ev = 'end'; } }
    }
    if (s.t - s.log[s.log.length - 1][0] > .5) s.log.push([s.t, s.v, s.ideal, s.h]); return s;
  }
  function top(s) { // 엔진이 꺼진 뒤 공기 없이 계속 오를 때의 최고 높이(m). 탈출하면 Infinity
    var W = WORLD[s.o.world]; if (!s.o.grav) return Infinity; var r = W.R + s.h, mu = W.g * W.R * W.R, e = s.v * s.v / 2 - mu / r; return e >= 0 ? Infinity : -mu / e - W.R;
  }
  function vesc(w, h) { var W = WORLD[w]; return Math.sqrt(2 * W.g * W.R * W.R / (W.R + h)); }
  var api = { G0: G0, FUEL: FUEL, WORLD: WORLD, air: air, plan: plan, start: start, step: step, top: top, vesc: vesc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ROCKET = api;
})(this);
