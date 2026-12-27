/* 심화 실험 3가지의 계산(화면과 무관). node 에서도 require 로 시험할 수 있다. 농도 M, 온도 K, 시간 s.
   출처: E° = CRC/OpenStax 표(25 °C). ε(FeSCN²⁺, 447 nm) = 4700 (Frank & Oswalt). k₂₅·Ea 는 학생 실험 보고값(약 5~6×10⁻³, 약 50~53 kJ/mol) 안의 대표값,
   K = 138·ΔH = −6 kJ/mol 와 촉매 값은 경향을 보이기 위한 대표값이다. */
(function (root) {
  'use strict';
  var R = 8.314462, F = 96485.33, T0 = 298.15;
  /* ── 1. 화학 전지 ── */
  var METAL = { Zn: { E: -.7618, n: 2, M: 65.38 }, Fe: { E: -.447, n: 2, M: 55.845 }, Ni: { E: -.257, n: 2, M: 58.693 }, Pb: { E: -.1262, n: 2, M: 207.2 }, Cu: { E: .3419, n: 2, M: 63.546 }, Ag: { E: .7996, n: 1, M: 107.868 } };
  function half(m, c) { return METAL[m].E + R * T0 / (METAL[m].n * F) * Math.log(Math.max(c, 1e-12)); }
  function cell(s) { // s: {L,R,cL,cR} → E = E(오른쪽) − E(왼쪽). 전위가 높은 쪽이 (+)극 = 환원
    var E = half(s.R, s.cR) - half(s.L, s.cL), right = E >= 0, c = right ? s.R : s.L, a = right ? s.L : s.R, cc = right ? s.cR : s.cL, ca = right ? s.cL : s.cR;
    var N = METAL[c].n === METAL[a].n ? METAL[c].n : 2, E0 = METAL[c].E - METAL[a].E;
    return { E: E, emf: Math.abs(E), right: right, cat: c, an: a, cc: cc, ca: ca, N: N, E0: E0, Q: Math.pow(ca, N / METAL[a].n) / Math.pow(Math.max(cc, 1e-12), N / METAL[c].n) };
  }
  var RIN = 2, LIM = 1.35, VOL = .1; // 내부 저항(Ω), 확산 한계 전류(A/M: 10 cm², 확산층 0.1 mm, D≈7×10⁻⁶ cm²/s), 용액 부피(L)
  function current(s, load) { var c = cell(s); return Math.min(c.emf / (load + RIN), LIM * c.cc); }
  function discharge(s, load, dt) { // 상태를 dt 초만큼 진행
    var m = Math.max(1, Math.min(400, Math.ceil(dt / 20))), h = dt / m, i, c, I, q, a, k;
    for (i = 0; i < m; i++) {
      c = cell(s); if (c.emf < 5e-4 || c.cc < 1e-6) return true; I = current(s, load); q = I * h / F;
      q = Math.min(q, c.cc * VOL * METAL[c.cat].n * .1); a = c.right ? 'L' : 'R'; k = c.right ? 'R' : 'L';
      s['c' + a] += q / METAL[c.an].n / VOL; s['c' + k] -= q / METAL[c.cat].n / VOL;
      s['m' + a] -= q / METAL[c.an].n * METAL[c.an].M; s['m' + k] += q / METAL[c.cat].n * METAL[c.cat].M; s.q += q * F; s.t += h;
    }
    return false;
  }
  /* ── 2. 아이오딘 시계: S₂O₈²⁻ + 3I⁻ → 2SO₄²⁻ + I₃⁻,  I₃⁻ + 2S₂O₃²⁻ → 3I⁻ + S₄O₆²⁻(순식간) ── */
  var EA = 52e3, K25 = 5e-3, EAC = 40e3, KC25 = 1.5e-2;
  function kT(T, cat) { return cat ? KC25 * Math.exp(-EAC / R * (1 / T - 1 / T0)) : K25 * Math.exp(-EA / R * (1 / T - 1 / T0)); }
  function clock(p) { return Math.log(p.S / (p.S - p.X / 2)) / (kT(p.T, p.cat) * p.I); } // S₂O₃²⁻ 가 떨어지는 때. 그때까지 I⁻ 는 되살아나 일정
  function after(p, t) { // 시각 t 의 농도
    var k = kT(p.T, p.cat), tc = clock(p), S, a, b, u, z;
    if (t <= tc) { S = p.S * Math.exp(-k * p.I * t); return { S: S, X: Math.max(0, p.X - 2 * (p.S - S)), I3: 0, I: p.I }; }
    a = p.S - p.X / 2; b = p.I; t -= tc; // da/dt = −k a (b − 3z),  z = 생긴 I₃⁻
    if (Math.abs(b - 3 * a) < 1e-9 * b) z = a * (1 - 1 / (1 + 3 * k * a * t)); else { u = Math.exp(-k * (b - 3 * a) * t); z = a * b * (1 - u) / (b - 3 * a * u); }
    return { S: a - z, X: 0, I3: z, I: b - 3 * z };
  }
  function fit(pts) { // 직선 맞춤 [x,y]
    var n = pts.length, sx = 0, sy = 0, xx = 0, xy = 0; pts.forEach(function (p) { sx += p[0]; sy += p[1]; xx += p[0] * p[0]; xy += p[0] * p[1]; });
    var d = n * xx - sx * sx; if (n < 2 || Math.abs(d) < 1e-12) return null; var m = (n * xy - sx * sy) / d; return { m: m, b: (sy - m * sx) / n };
  }
  /* ── 3. Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺ ── */
  var KF25 = 138, DH = -6e3, EPS = 4700, LMAX = 447;
  function KT(T) { return KF25 * Math.exp(-DH / R * (1 / T - 1 / T0)); }
  function eq(a, b, K) { var s = a + b + 1 / K; return 2 * a * b / (s + Math.sqrt(s * s - 4 * a * b)); }
  function eps(l) { var s = l < LMAX ? 46 : 62; return EPS * Math.exp(-.5 * Math.pow((l - LMAX) / s, 2)); }
  function relax(a, b, x, K, dt) { // 화면용 속도: 역반응 1.2 s⁻¹ (실제로는 훨씬 빠르다)
    var kr = 1.2, kf = K * kr, n = Math.ceil(dt / .01), h = dt / n; while (n--) x += (kf * (a - x) * (b - x) - kr * x) * h; return Math.max(0, Math.min(x, a, b));
  }
  var api = { R: R, F: F, T0: T0, METAL: METAL, half: half, cell: cell, current: current, discharge: discharge, RIN: RIN, LIM: LIM, kT: kT, clock: clock, after: after, fit: fit, KT: KT, eq: eq, eps: eps, relax: relax, LMAX: LMAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LABC = api;
})(this);
