/* 움직이는 배경 그림: 나선 은하(galaxy)와 원형 계통수(tree), 적정 플라스크(flask)와 그 둘레를 도는 과목 그림(learn, 슈퍼 홈만).
   슈퍼 홈(../index.html), 우주 시뮬 시작 화면(universe/site-overrides.js), 생명 시뮬 시작 화면(life/boot.js)이 함께 쓴다.
   HOME_ART.galaxy(캔버스, 위치 함수, 별 개수) · HOME_ART.tree(캔버스, 위치 함수) · HOME_ART.learn(캔버스, 위치 함수) → { size(): 크기 맞추기, draw(t): t초의 그림 } */
window.HOME_ART = (function () {
  'use strict';
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var TAU = Math.PI * 2;
  function glow(rgb) { // 별빛 하나: 미리 그려 두고 찍는다
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(' + rgb + ',.85)'); g.addColorStop(.4, 'rgba(' + rgb + ',.18)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  }
  function layer(cv, place) { // 화면 크기에 맞춘 캔버스와, place(너비, 높이)가 정한 그림 중심(cx, cy)·반지름(R)
    var d = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, p = place(W, H);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    var x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    return { x: x, W: W, H: H, cx: p.cx, cy: p.cy, R: p.R };
  }

  // 우주: 로그 나선팔 은하. 바깥 별일수록 천천히 돈다(회전 곡선이 평탄 → 각속도 ∝ 1/r)
  function galaxy(cv, place, n) { // n: 별 개수
    var v, r = rng(41), i, S = [], B = [];
    var sp = [glow('255,206,140'), glow('190,214,255'), glow('255,140,170'), glow('235,238,255')];
    for (i = 0; i < 420; i++) B.push([r(), r(), .4 + r() * r() * 1.5, r() * TAU]);
    var gs = function () { return (r() + r() + r() - 1.5) / 1.5; };
    for (i = 0; i < n; i++) {
      var core = i < n * .21, q = core ? Math.pow(r(), 1.7) * .3 : .1 + Math.pow(r(), .8) * 1.05, arm = Math.floor(r() * 2) * Math.PI;
      var th = core ? r() * TAU : arm + Math.log(q / .1) / Math.tan(25 * Math.PI / 180) + gs() * (r() < .3 ? 2.2 : .75);
      var hii = !core && r() < .022;
      S.push({ q: q, th: th, z: gs() * (core ? .1 * (1 - q * 2) : .018), s: hii ? 7 + r() * 5 : 1.6 + r() * r() * 5, a: hii ? .5 : (core ? .5 : .28 + r() * .5) * (1 - q * .45), k: hii ? 2 : core ? 0 : r() < .28 ? 0 : r() < .75 ? 1 : 3 });
    }
    return { size: function () { v = layer(cv, place); }, draw: function (t) {
      var x = v.x, tilt = .42, rot = -.42, c = Math.cos(rot), s = Math.sin(rot), R = v.R, m = Math.max(1, Math.pow(R / 230, .7)), i, b, z; // m: 크게 그릴 때 별도 조금 키운다
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#03050b'; x.fillRect(0, 0, v.W, v.H);
      x.fillStyle = '#dfe7ff';
      for (i = 0; i < B.length; i++) { b = B[i]; x.globalAlpha = .28 + .3 * Math.sin(t * .7 + b[3]); if (x.globalAlpha > 0) x.fillRect(b[0] * v.W, b[1] * v.H, b[2], b[2]); }
      x.globalCompositeOperation = 'lighter';
      x.save(); x.translate(v.cx, v.cy); x.rotate(rot); x.scale(1, tilt); x.globalAlpha = 1;
      var g = x.createRadialGradient(0, 0, 0, 0, 0, R * 1.15); g.addColorStop(0, 'rgba(255,214,150,.6)'); g.addColorStop(.14, 'rgba(240,170,110,.26)'); g.addColorStop(.45, 'rgba(90,110,200,.13)'); g.addColorStop(1, 'rgba(40,60,140,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * 1.15, 0, TAU); x.fill(); x.restore();
      for (i = 0; i < S.length; i++) {
        var p = S[i], a = p.th - t * .022 / Math.max(p.q, .22) , px = Math.cos(a) * p.q * R, py = Math.sin(a) * p.q * R * tilt - p.z * R;
        z = p.s * m; x.globalAlpha = p.a; x.drawImage(sp[p.k], v.cx + px * c - py * s - z, v.cy + px * s + py * c - z, z * 2, z * 2);
      }
      x.globalAlpha = .9; x.drawImage(sp[0], v.cx - R * .3, v.cy - R * .3, R * .6, R * .6);
    } };
  }

  // 생명: 원형 계통수. 가운데가 첫 생명, 바깥쪽이 현재. 갈라진 가지 일부는 도중에 멸종한다
  function tree(cv, place) {
    var v, r = rng(77), E = [], cols = ['79,227,176', '108,198,255', '255,179,107', '255,134,200', '201,167,255'], sp = cols.map(glow), GROW = 9;
    function clade(lo, hi, k) { // t0: 갈라진 때(0~1), a: 방향, lo~hi: 자손이 차지할 각도
      (function grow(t0, a, lo, hi, d) {
        var span = hi - lo, end = span < .055 || d > 9, dead = d > 2 && t0 < .85 && r() < .18, mid = (lo + hi) / 2, t1 = end ? 1 : Math.min(1, t0 + (d === 0 ? .2 : .06 + r() * .16));
        if (dead) t1 = Math.min(.93, t0 + .05 + r() * .2);
        E.push({ t0: t0, t1: t1, a0: a, a1: mid, k: k, w: Math.max(.9, 3.6 - d * .38), dead: dead, tip: dead || t1 >= 1, ph: r() });
        if (dead || t1 >= 1) return;
        var f = lo + span * (.36 + r() * .28);
        grow(t1, mid, lo, f, d + 1); grow(t1, mid, f, hi, d + 1);
      })(0, (lo + hi) / 2, lo, hi, 0);
    }
    for (var n = 0; n < 5; n++) clade(n / 5 * TAU - .3, (n + 1) / 5 * TAU - .3, n);
    function at(e, u) { // 가지 위의 점(u: 0~1)
      var q = e.t0 + (e.t1 - e.t0) * u, w = Math.min(1, u * 1.6), a = e.a0 + (e.a1 - e.a0) * w * w * (3 - 2 * w);
      return [v.cx + Math.cos(a) * q * v.R, v.cy + Math.sin(a) * q * v.R];
    }
    return { size: function () { v = layer(cv, place); }, draw: function (t) {
      var x = v.x, now = Math.min(1, t / GROW), i, j, e, p; now = 1 - Math.pow(1 - now, 1.8);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#04100f'; x.fillRect(0, 0, v.W, v.H);
      var g = x.createRadialGradient(v.cx, v.cy, 0, v.cx, v.cy, v.R * 1.7); g.addColorStop(0, 'rgba(50,170,130,.3)'); g.addColorStop(.55, 'rgba(20,90,80,.16)'); g.addColorStop(1, 'rgba(4,16,15,0)');
      x.fillStyle = g; x.fillRect(0, 0, v.W, v.H);
      x.strokeStyle = 'rgba(160,230,210,.1)'; x.lineWidth = 1;
      for (i = 1; i <= 4; i++) { x.beginPath(); x.arc(v.cx, v.cy, v.R * i / 4, 0, TAU); x.stroke(); }
      x.lineCap = 'round';
      for (i = 0; i < E.length; i++) {
        e = E[i]; if (e.t0 >= now) continue;
        var m = Math.min(1, (now - e.t0) / (e.t1 - e.t0));
        x.strokeStyle = 'rgba(' + cols[e.k] + ',' + (e.dead ? .34 : .82) + ')'; x.lineWidth = e.w * (v.R < 260 ? Math.max(.6, v.R / 260) : Math.sqrt(v.R / 260));
        x.beginPath(); p = at(e, 0); x.moveTo(p[0], p[1]);
        for (j = 1; j <= 10; j++) { p = at(e, m * j / 10); x.lineTo(p[0], p[1]); }
        x.stroke();
      }
      x.globalCompositeOperation = 'lighter';
      for (i = 0; i < E.length; i++) {
        e = E[i]; if (e.t0 >= now) continue;
        if (now < e.t1) { p = at(e, (now - e.t0) / (e.t1 - e.t0)); x.globalAlpha = .9; j = 7; } // 자라는 끝
        else if (e.tip && !e.dead) { p = at(e, 1); x.globalAlpha = .55 + .4 * Math.sin(t * 1.4 + e.ph * TAU); j = 7; } // 살아 있는 종
        else continue;
        x.drawImage(sp[e.k], p[0] - j, p[1] - j, j * 2, j * 2);
      }
      j = v.R * .16; x.globalAlpha = .9 + .1 * Math.sin(t * 2); x.drawImage(sp[0], v.cx - j, v.cy - j, j * 2, j * 2);
    } };
  }

  // 화학: 적정 중인 삼각 플라스크. 방울이 떨어진 자리에 분홍이 번졌다 사라지다가, 당량점을 넘으면 전체가 분홍으로 남는다
  function flask(cv, place) {
    var v, r = rng(23), CY = 16, B = [], i; for (i = 0; i < 26; i++) B.push([r() * 2 - 1, r(), .4 + r(), r() * TAU]);
    return { size: function () { v = layer(cv, place); }, draw: function (t) {
      var x = v.x, R = v.R, cx = v.cx, cy = v.cy, u = (t % CY) / CY, k, g, a;
      var pink = u < .62 ? 0 : u < .7 ? (u - .62) / .08 : u < .94 ? 1 : 1 - (u - .94) / .06, top = cy - R * .02, base = cy + R * .86, neck = R * .2, wide = R * .78, sh = cy - R * .34;
      var hw = function (y) { return y < sh ? neck : neck + (y - sh) / (base - sh) * (wide - neck); };
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#16070f'; x.fillRect(0, 0, v.W, v.H);
      g = x.createRadialGradient(cx, cy + R * .3, 0, cx, cy + R * .3, R * 1.9); g.addColorStop(0, 'rgba(255,90,160,' + (.2 + .22 * pink) + ')'); g.addColorStop(1, 'rgba(22,7,15,0)'); x.fillStyle = g; x.fillRect(0, 0, v.W, v.H);
      var body = function (y0) { x.beginPath(); x.moveTo(cx - hw(y0), y0); if (y0 < sh) x.lineTo(cx - neck, sh); x.lineTo(cx - wide * .97, base - R * .07); x.quadraticCurveTo(cx - wide, base, cx - wide * .9, base); x.lineTo(cx + wide * .9, base); x.quadraticCurveTo(cx + wide, base, cx + wide * .97, base - R * .07); if (y0 < sh) x.lineTo(cx + neck, sh); x.lineTo(cx + hw(y0), y0); };
      x.save(); body(top); x.closePath(); x.clip();
      g = x.createLinearGradient(0, top, 0, base); g.addColorStop(0, 'rgba(190,215,255,.2)'); g.addColorStop(1, 'rgba(150,180,240,.34)'); x.fillStyle = g; x.fillRect(cx - wide, top, wide * 2, base - top);
      g = x.createLinearGradient(0, top, 0, base); g.addColorStop(0, 'rgba(255,120,185,' + .85 * pink + ')'); g.addColorStop(1, 'rgba(214,20,110,' + .95 * pink + ')'); x.fillStyle = g; x.fillRect(cx - wide, top, wide * 2, base - top);
      for (k = 0; k < 4; k++) { // 번지는 색
        a = (t * .8 + k * .25) % 1; if (u > .7) break; var st = .35 + u * .9, px = cx + Math.sin(t * 1.7 + k * 1.6) * R * .3 * a, py = top + R * (.06 + .5 * a), q = R * (.1 + .42 * a);
        g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, 'rgba(255,70,155,' + st * (1 - a) + ')'); g.addColorStop(1, 'rgba(255,70,155,0)'); x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2);
      }
      x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = Math.max(1, R * .012);
      for (k = 0; k < 4; k++) { var y = top + (base - top) * (.2 + k * .2); a = t * 2.4 + k * 1.7; x.beginPath(); x.ellipse(cx, y, hw(y) * (.45 + k * .1), R * .05, 0, a, a + 2.2); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.5)'; for (i = 0; i < B.length; i++) { a = (B[i][1] + t * .05 * B[i][2]) % 1; y = base - a * (base - top); x.beginPath(); x.arc(cx + B[i][0] * hw(y) * .85, y, R * .009 * B[i][2] + .4, 0, TAU); x.fill(); }
      x.restore();
      x.fillStyle = pink > .02 ? 'rgba(255,165,208,' + (.35 + .5 * pink) + ')' : 'rgba(215,230,255,.35)'; x.beginPath(); x.ellipse(cx, top, hw(top), R * .055, 0, 0, TAU); x.fill();
      // 뷰렛 끝과 방울
      var tip = cy - R * 1.02; x.strokeStyle = 'rgba(235,240,255,.75)'; x.lineWidth = Math.max(1.4, R * .016); x.lineCap = x.lineJoin = 'round';
      x.fillStyle = 'rgba(180,210,255,.22)'; x.fillRect(cx - R * .075, 0, R * .15, Math.max(0, tip - R * .2));
      x.beginPath(); x.moveTo(cx - R * .075, 0); x.lineTo(cx - R * .075, tip - R * .2); x.lineTo(cx - R * .018, tip); x.moveTo(cx + R * .075, 0); x.lineTo(cx + R * .075, tip - R * .2); x.lineTo(cx + R * .018, tip); x.stroke();
      if (u < .64) { a = (t * .8) % 1; y = tip + R * .05 + (top - tip) * a * a; x.fillStyle = 'rgba(215,232,255,.95)'; x.beginPath(); x.arc(cx, y, R * .032, 0, TAU); x.moveTo(cx - R * .026, y - R * .015); x.lineTo(cx, y - R * .085); x.lineTo(cx + R * .026, y - R * .015); x.fill(); }
      // 유리
      body(cy - R * .72); x.strokeStyle = 'rgba(240,244,255,.8)'; x.stroke(); x.beginPath(); x.ellipse(cx, cy - R * .72, neck * 1.1, R * .035, 0, 0, TAU); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = R * .03; x.beginPath(); x.moveTo(cx - neck * 1.25, sh + R * .2); x.lineTo(cx - wide * .76, base - R * .2); x.stroke();
    } };
  }

  // 종합 학습: 플라스크 둘레를 로켓(물리)·잎(생명과학)·행성(지구과학)이 돈다. 뒤로 가면 작고 흐려진다
  function learn(cv, place) {
    var v, base = flask(cv, function (W, H) { var p = place(W, H); return { cx: p.cx, cy: p.cy, R: p.R * .74 }; });
    var draw = [function (x, s) { // 로켓
      x.rotate(.6); x.fillStyle = '#ffb14a'; x.beginPath(); x.moveTo(-s * .22, s * .55); x.lineTo(0, s * 1.15); x.lineTo(s * .22, s * .55); x.fill(); x.fillStyle = '#ff7f4a'; x.beginPath(); x.moveTo(-s * .3, s * .1); x.lineTo(-s * .62, s * .62); x.lineTo(s * .62, s * .62); x.lineTo(s * .3, s * .1); x.fill();
      x.fillStyle = '#f4f6ff'; x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(s * .55, -s * .4, s * .3, s * .58); x.lineTo(-s * .3, s * .58); x.quadraticCurveTo(-s * .55, -s * .4, 0, -s); x.fill(); x.fillStyle = '#2f5fc4'; x.beginPath(); x.arc(0, -s * .18, s * .17, 0, TAU); x.fill();
    }, function (x, s) { // 잎
      x.rotate(-.5); x.fillStyle = '#7fe08a'; x.beginPath(); x.moveTo(0, s); x.quadraticCurveTo(-s * 1.05, 0, 0, -s); x.quadraticCurveTo(s * 1.05, 0, 0, s); x.fill(); x.fillStyle = '#4fbf6c'; x.beginPath(); x.moveTo(0, s); x.lineTo(0, -s); x.quadraticCurveTo(s * 1.05, 0, 0, s); x.fill(); x.strokeStyle = '#14562f'; x.lineWidth = s * .09; x.beginPath(); x.moveTo(0, s * 1.25); x.lineTo(0, -s * .6); x.moveTo(0, s * .3); x.lineTo(s * .32, -s * .02); x.moveTo(0, s * .3); x.lineTo(-s * .32, -s * .02); x.stroke();
    }, function (x, s) { // 행성
      var g = x.createRadialGradient(-s * .3, -s * .35, s * .1, 0, 0, s * .85); g.addColorStop(0, '#a9dcff'); g.addColorStop(.6, '#3f8fe0'); g.addColorStop(1, '#173a78'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s * .8, 0, TAU); x.fill(); x.strokeStyle = '#ffe2a8'; x.lineWidth = s * .12; x.beginPath(); x.ellipse(0, 0, s * 1.3, s * .34, -.35, -.35, Math.PI + .35); x.stroke();
    }];
    return { size: function () { base.size(); v = layer(cv, place); }, draw: function (t) {
      base.draw(t); var x = v.x, rx = v.R * .9, ry = v.R * .34, cy = v.cy + v.R * .1, i, a, k, s; x.lineWidth = 1.2; x.strokeStyle = 'rgba(255,215,235,.28)'; x.beginPath(); x.ellipse(v.cx, cy, rx, ry, -.12, 0, TAU); x.stroke();
      for (i = 0; i < 3; i++) { a = t * .28 + i * TAU / 3 + .5; k = Math.sin(a); s = v.R * (.135 + .045 * k); x.save(); x.globalAlpha = .72 + .28 * k; x.translate(v.cx + Math.cos(a) * rx * Math.cos(.12) + k * ry * Math.sin(.12), cy - Math.cos(a) * rx * Math.sin(.12) + k * ry * Math.cos(.12)); draw[i](x, s); x.restore(); }
    } };
  }

  return { galaxy: galaxy, tree: tree, flask: flask, learn: learn };
})();
