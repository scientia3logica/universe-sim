/* 중화적정 계산 (화면과 무관한 순수 함수). node 에서도 require 로 시험할 수 있다.
   25 °C, 활동도 계수 = 1(묽은 용액), 부피는 더해진다고 본다. pH 는 근사식이 아니라 전하 균형식을 이분법으로 풀어 구한다.
     [H⁺] + [B 양이온] = [OH⁻] + [A 음이온],  [HA]+[A⁻] = Ca,  [B]+[BH⁺] = Cb */
(function (root) {
  'use strict';
  var KW = 1e-14;
  var ACID = { s: { K: Infinity, pK: null }, w: { K: 1.75e-5, pK: 4.757 } };   // HCl, CH₃COOH(Ka)
  var BASE = { s: { K: Infinity, pK: null }, w: { K: 1.76e-5, pK: 4.754 } };   // NaOH, NH₃(Kb)
  // 지시약의 변색 범위(pH)와 양쪽 색 [r,g,b,진하기]
  var IND = {
    pp: { lo: 8.2, hi: 10.0, a: [255, 255, 255, 0], b: [226, 30, 128, .8] },
    btb: { lo: 6.0, hi: 7.6, a: [240, 205, 40, .72], b: [32, 100, 205, .74] },
    mr: { lo: 4.4, hi: 6.2, a: [222, 42, 52, .74], b: [246, 205, 60, .7] },
    mo: { lo: 3.1, hi: 4.4, a: [226, 58, 38, .74], b: [250, 186, 40, .72] }
  };
  function species(acid, base, Ca, Cb) { // 전체 농도(mol/L) → 평형 조성
    var Ka = ACID[acid].K, Kb = BASE[base].K, lo = -2, hi = 16, m, h, oh, A, BH;
    for (var i = 0; i < 70; i++) {
      m = (lo + hi) / 2; h = Math.pow(10, -m); oh = KW / h;
      A = Ka === Infinity ? Ca : Ca * Ka / (Ka + h);
      BH = Kb === Infinity ? Cb : Cb * Kb / (Kb + oh);
      if (h + BH > oh + A) lo = m; else hi = m; // 양전하가 남으면 실제 pH 는 더 높다
    }
    return { pH: m, h: h, oh: oh, A: A, HA: Ca - A, BH: BH, B: Cb - BH };
  }
  /* 실험: { acid:'s'|'w', base:'s'|'w', dir:'ab'(산에 염기를 넣음)|'ba'(염기에 산을 넣음), Cx: 플라스크 농도, Vx: 플라스크 부피(mL), Ct: 뷰렛 농도 } */
  function at(e, v) { // 적정액을 v mL 넣었을 때
    var V = e.Vx + v, x = e.Cx * e.Vx / V, t = e.Ct * v / V;
    var s = e.dir === 'ab' ? species(e.acid, e.base, x, t) : species(e.acid, e.base, t, x);
    s.V = V; return s;
  }
  function veq(e) { return e.Cx * e.Vx / e.Ct; }
  function volAt(e, pH) { // 어떤 pH 를 지나는 부피(mL). 지나지 않으면 -1(처음부터 지나 있음) 또는 Infinity
    var up = e.dir === 'ab' ? 1 : -1, lo = 0, hi = veq(e) * 20, m;
    if ((at(e, 0).pH - pH) * up >= 0) return -1;
    if ((at(e, hi).pH - pH) * up < 0) return Infinity;
    for (var i = 0; i < 50; i++) { m = (lo + hi) / 2; if ((at(e, m).pH - pH) * up < 0) lo = m; else hi = m; }
    return m;
  }
  function jump(e) { var q = veq(e); return Math.abs(at(e, q * 1.01).pH - at(e, q * .99).pH); } // 당량점 ±1 % 에서 pH 가 뛰는 크기
  function fit(e, k) { // 지시약 판정: 변색이 시작·끝나는 부피가 당량점에서 몇 % 벗어나나
    var I = IND[k], q = veq(e), f = function (p) { var v = volAt(e, p); return v < 0 ? -100 : v === Infinity ? 100 : Math.max(-100, Math.min(100, (v / q - 1) * 100)); };
    var a = f(e.dir === 'ab' ? I.lo : I.hi), b = f(e.dir === 'ab' ? I.hi : I.lo), far = Math.max(Math.abs(a), Math.abs(b)), near = a * b <= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b));
    return { from: a, to: b, g: jump(e) < 1.5 ? 'bad' : far <= 2 ? 'good' : near <= .5 && far <= 8 ? 'soso' : 'bad' };
  }
  function color(k, pH) { // 지시약 색 [r,g,b,a]
    var I = IND[k], u = Math.max(0, Math.min(1, (pH - I.lo) / (I.hi - I.lo)));
    var A = I.a, B = I.b; if (!A[3]) A = [B[0], B[1], B[2], 0];
    return A.map(function (x, i) { return x + (B[i] - x) * u; });
  }
  var api = { KW: KW, ACID: ACID, BASE: BASE, IND: IND, species: species, at: at, veq: veq, volAt: volAt, jump: jump, fit: fit, color: color };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CHEM = api;
})(this);
