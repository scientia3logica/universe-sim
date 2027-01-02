/* 천구 계산(window.SKY). 화면과 떨어져 있어 node 에서도 require 할 수 있다. 각도는 모두 도(°), 시각은 시간(h), 경도는 동경이 +.
   해: Meeus 25장의 낮은 정밀도 식(약 0.01°), 달: Meeus 47장의 큰 항만(약 0.02°), 행성: JPL 근사 궤도 요소(1800–2050년, 약 0.01–0.2°)
   별: J2000 좌표에 세차만 더한다. 장동(최대 17″)과 별의 광행차(최대 20″), 고유 운동은 넣지 않았다 */
(function (root) {
  'use strict';
  var D = Math.PI / 180, S = function (a) { return Math.sin(a * D); }, C = function (a) { return Math.cos(a * D); }, AT = function (y, x) { return Math.atan2(y, x) / D; }, AS = function (v) { return Math.asin(Math.max(-1, Math.min(1, v))) / D; };
  function mod(a, n) { return ((a % n) + n) % n; }
  function pm(a) { return mod(a + 180, 360) - 180; }
  /* ───────── 시간 ───────── */
  function jd(y, m, d, h) { return Date.UTC(y, m - 1, d) / 864e5 + 2440587.5 + h / 24; } // 그레고리력, 세계시
  function ymd(j) { var t = new Date(Math.round((j - 2440587.5) * 864e5)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
  var DT = [[1900, -3], [1920, 21], [1940, 24], [1960, 33], [1980, 51], [2000, 64], [2020, 69], [2050, 75]]; // 역학시와 세계시의 차이(초), 2020년 뒤는 어림
  function dT(j) { var y = 2000 + (j - 2451545) / 365.25, i; if (y <= 1900) return -3; for (i = 1; i < DT.length; i++) if (y <= DT[i][0]) return DT[i - 1][1] + (DT[i][1] - DT[i - 1][1]) * (y - DT[i - 1][0]) / (DT[i][0] - DT[i - 1][0]); return 75; }
  function cen(j) { return (j + dT(j) / 86400 - 2451545) / 36525; }
  function gmst(j) { var d = j - 2451545, T = d / 36525; return mod(280.46061837 + 360.98564736629 * d + .000387933 * T * T - T * T * T / 38710000, 360); }
  function lst(j, lon) { return mod(gmst(j) + lon, 360); }
  function obl(T) { return 23.4392911 - .0130042 * T; } // 황도 경사
  /* ───────── 좌표 ───────── */
  function vec(ra, dec, r) { r = r || 1; return [r * C(dec) * C(ra), r * C(dec) * S(ra), r * S(dec)]; }
  function sph(v) { var r = Math.hypot(v[0], v[1], v[2]); return { ra: mod(AT(v[1], v[0]), 360), dec: AS(v[2] / r), r: r }; }
  function ecl(v, e) { return [v[0], v[1] * C(e) - v[2] * S(e), v[1] * S(e) + v[2] * C(e)]; } // 황도 → 적도
  function mul(M, v) { return [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]]; }
  function prec(T) { // J2000 → 그날의 적도(세차)
    var a = (2306.2181 * T + .30188 * T * T + .017998 * T * T * T) / 3600, z = (2306.2181 * T + 1.09468 * T * T + .018203 * T * T * T) / 3600, t = (2004.3109 * T - .42665 * T * T - .041833 * T * T * T) / 3600;
    return [C(a) * C(t) * C(z) - S(a) * S(z), -S(a) * C(t) * C(z) - C(a) * S(z), -S(t) * C(z), C(a) * C(t) * S(z) + S(a) * C(z), -S(a) * C(t) * S(z) + C(a) * C(z), -S(t) * S(z), C(a) * S(t), -S(a) * S(t), C(t)];
  }
  function horM(ls, lat) { return [-S(ls), C(ls), 0, -S(lat) * C(ls), -S(lat) * S(ls), C(lat), C(lat) * C(ls), C(lat) * S(ls), S(lat)]; } // 적도 → [동, 북, 위]
  function azalt(v) { var r = Math.hypot(v[0], v[1], v[2]); return { az: mod(AT(v[0], v[1]), 360), alt: AS(v[2] / r) }; } // 방위각은 북쪽에서 시계 방향
  /* ───────── 해, 달, 행성 ───────── */
  function sun(T) { var L = 280.46646 + 36000.76983 * T + .0003032 * T * T, M = 357.52911 + 35999.05029 * T - .0001537 * T * T, e = .016708634 - .000042037 * T, c = (1.914602 - .004817 * T) * S(M) + (.019993 - .000101 * T) * S(2 * M) + .000289 * S(3 * M); return { lon: mod(L + c - .00569, 360), lat: 0, r: 1.000001018 * (1 - e * e) / (1 + e * C(M + c)) }; }
  // [D, M, M′, F, 경도(10⁻⁶도), 거리(m)]
  var ML = [[0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743], [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831], [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884]];
  var MB = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828]];
  function moon(T) {
    var L = 218.3164477 + 481267.88123421 * T - .0015786 * T * T, d = 297.8501921 + 445267.1114034 * T - .0018819 * T * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T + .0087414 * T * T, F = 93.272095 + 483202.0175233 * T - .0036539 * T * T, E = 1 - .002516 * T;
    var l = 3958 * S(119.75 + 131.849 * T) + 1962 * S(L - F) + 318 * S(53.09 + 479264.29 * T), r = 0, b = -2235 * S(L) + 382 * S(313.45 + 481266.484 * T) + 175 * S(119.75 + 131.849 * T - F) + 175 * S(119.75 + 131.849 * T + F) + 127 * S(L - m) - 115 * S(L + m);
    ML.forEach(function (q) { var a = q[0] * d + q[1] * M + q[2] * m + q[3] * F, k = Math.pow(E, Math.abs(q[1])); l += k * q[4] * S(a); r += k * q[5] * C(a); }); MB.forEach(function (q) { b += Math.pow(E, Math.abs(q[1])) * q[4] * S(q[0] * d + q[1] * M + q[2] * m + q[3] * F); });
    return { lon: mod(L + l / 1e6, 360), lat: b / 1e6, r: 385000.56 + r / 1000 }; // r 은 km
  }
  // JPL 근사 요소: [a, e, i, L, ϖ, Ω] 와 100년마다의 변화(J2000 황도)
  var EL = { mercury: [[.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [.00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081]], venus: [[.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [.0000039, -.00004107, -.0007889, 58517.81538729, .00268329, -.27769418]], earth: [[1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0], [.00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0]], mars: [[1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [.00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343]], jupiter: [[5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106]], saturn: [[9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794]] };
  function helio(p, T) { var q = EL[p][0].map(function (v, i) { return v + EL[p][1][i] * T; }), M = pm(q[3] - q[4]) * D, e = q[1], E = M + e * Math.sin(M), i; for (i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); var x = q[0] * (Math.cos(E) - e), y = q[0] * Math.sqrt(1 - e * e) * Math.sin(E), w = q[4] - q[5], n = q[5], I = q[2]; return [(C(w) * C(n) - S(w) * S(n) * C(I)) * x + (-S(w) * C(n) - C(w) * S(n) * C(I)) * y, (C(w) * S(n) + S(w) * C(n) * C(I)) * x + (-S(w) * S(n) + C(w) * C(n) * C(I)) * y, S(w) * S(I) * x + C(w) * S(I) * y]; }
  function planet(p, T) { var e = helio('earth', T), v = helio(p, T), i, k; for (i = 0; i < 2; i++) { k = Math.hypot(v[0] - e[0], v[1] - e[1], v[2] - e[2]) * .0057755 / 36525; v = helio(p, T - k); } return [v[0] - e[0], v[1] - e[1], v[2] - e[2]]; } // 빛이 오는 동안 움직인 만큼을 뺀다
  /* 천체의 적경·적위(그날의 적도). b = 'sun' | 'moon' | 행성 이름 | { ra, dec }(그날의 좌표) | { ra, dec, j2000: true } */
  function pos(b, j) {
    var T = cen(j), e = obl(T), s, v;
    if (b === 'sun') { s = sun(T); v = sph(ecl(vec(s.lon, 0), e)); v.r = s.r; v.lon = s.lon; return v; }
    if (b === 'moon') { s = moon(T); v = sph(ecl(vec(s.lon, s.lat), e)); v.r = s.r; v.lon = s.lon; return v; }
    if (typeof b === 'string') { v = planet(b, T); return sph(mul(prec(T), ecl(v, 23.4392911))); }
    return b.j2000 ? sph(mul(prec(T), vec(b.ra, b.dec))) : { ra: mod(b.ra, 360), dec: b.dec, r: 1 };
  }
  /* 보는 곳에서의 고도·방위각. 달은 가까워서 지구 중심이 아니라 땅 위에서 본 방향(시차)으로 고친다 */
  function see(b, j, lat, lon) {
    var p = pos(b, j), ls = lst(j, lon), M = horM(ls, lat), v = mul(M, vec(p.ra, p.dec)), a = azalt(v), r = { ra: p.ra, dec: p.dec, r: p.r, lon: p.lon, lst: ls, H: pm(ls - p.ra), geo: a.alt, par: 0 };
    if (b === 'moon') { var u = Math.atan(.99664719 * Math.tan(lat * D)) / D, c = C(u), s = .99664719 * S(u), k = 6378.137 / p.r, q = vec(p.ra, p.dec); q[0] -= k * c * C(ls); q[1] -= k * c * S(ls); q[2] -= k * s; r.par = AS(k); v = mul(M, q); a = azalt(v); }
    r.alt = a.alt; r.az = a.az; r.v = v; return r;
  }
  function dip(b, j) { return b === 'sun' ? -.8333 : b === 'moon' ? -.5667 - .2725 * AS(6378.137 / pos('moon', j).r) : -.5667; } // 뜨고 지는 순간의 고도: 대기 굴절 34′와 해·달의 반지름
  function find(f, a, b) { var i, m, s = f(a) > 0; for (i = 0; i < 26; i++) { m = (a + b) / 2; if ((f(m) > 0) === s) a = m; else b = m; } return (a + b) / 2; }
  /* 하루(그곳 시계로 0–24시)의 뜨고 지고 남중하는 시각. j0 = 그날 0시 */
  function day(b, j0, lat, lon, n) {
    n = n || 96; var i, t, k = 24 / n, pts = [], up = [], dn = [], tr = null, al = function (h) { return see(b, j0 + h / 24, lat, lon).alt - dip(b, j0 + h / 24); }, hr = function (h) { var p = pos(b, j0 + h / 24); return pm(lst(j0 + h / 24, lon) - p.ra); }, pa, pH;
    for (i = 0; i <= n; i++) { t = i * k; var q = see(b, j0 + t / 24, lat, lon), A = q.alt - dip(b, j0 + t / 24); pts.push([t, q.alt, q.az]); if (i) { if (pa <= 0 && A > 0) up.push(find(al, t - k, t)); if (pa > 0 && A <= 0) dn.push(find(al, t - k, t)); if (tr === null && pH < 0 && q.H >= 0 && q.H - pH < 90) tr = find(hr, t - k, t); } pa = A; pH = q.H; }
    var w = 0, on = al(0) > 0, last = 0; up.map(function (v) { return [v, 1]; }).concat(dn.map(function (v) { return [v, 0]; })).sort(function (a, c) { return a[0] - c[0]; }).forEach(function (e) { if (!e[1]) { w += e[0] - last; on = false; } else { last = e[0]; on = true; } }); if (on) w += 24 - last;
    return { p: pts, rise: up, set: dn, tr: tr, top: tr === null ? null : see(b, j0 + tr / 24, lat, lon), up: w };
  }
  /* 위도와 적위만으로 나누는 별의 종류 */
  function kind(lat, dec) { var s = lat * dec >= 0, k = Math.abs(lat) + Math.abs(dec); return k > 90 ? (s ? 'never-sets' : 'never-rises') : 'rises'; }
  /* 절기: 해의 황경이 lon 이 되는 순간(세계시). 지정한 해 안에서 찾는다 */
  function season(y, lon) { var a = jd(y, 1, 1, 0) + mod(lon - 280, 360) / .98565 - 6, f = function (j) { return pm(sun(cen(j)).lon - lon); }; return find(f, a, a + 12); }
  /* 달의 모습: 비친 비율과 해에서 동쪽으로 떨어진 각(0 삭, 90 상현, 180 망, 270 하현) */
  function phase(j) { var T = cen(j), m = moon(T), s = sun(T), e = mod(m.lon - s.lon, 360), g = Math.acos(C(m.lat) * C(e)) / D; return { e: e, lit: (1 - Math.cos(g * D)) / 2 }; }
  var api = { jd: jd, ymd: ymd, cen: cen, gmst: gmst, lst: lst, obl: obl, vec: vec, sph: sph, ecl: ecl, mul: mul, prec: prec, horM: horM, azalt: azalt, sun: sun, moon: moon, pos: pos, see: see, dip: dip, day: day, kind: kind, season: season, phase: phase, mod: mod, pm: pm };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SKY = api;
})(this);
