/* 포물선 투사 운동 계산기 화면. 계산은 calc.js(SHOT), 부품은 ../../kit.js(KIT), 배경 그림은 ../../scene.js(SCENE). */
(function () {
  'use strict';
  var K = window.KIT, P = window.SHOT, E = window.SCENE, $ = K.$, X = K.X, f = K.f, FONT = '"IBM Plex Sans KR",sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)');
  var CX = '#3d8ee8', CY = '#d97f1e', CV = '#d0579a';
  var o = { v: 20, a: 45, h: 0, g: 9.8, world: 'earth', air: false, ball: 'base', want: 'go', X: 30, Y: 3, vec: true };
  var r, hits = [], low = null, t = 0, on = false, mode = 'p', old = [], view = null, tail = [];
  var G = { earth: 9.8, moon: 1.62, mars: 3.72 }, BN = { base: ['야구공', 'Baseball'], soccer: ['축구공', 'Soccer'], golf: ['골프공', 'Golf'], shot: ['투포환', 'Shot'], pong: ['탁구공', 'Ping-pong'] };
  function q() { return { v: o.v, a: o.a, h: o.h, g: o.g, k: o.air ? P.drag(o.ball, o.world) : 0 }; }
  function n3(v) { return !isFinite(v) ? '∞' : Math.abs(v) < 1e-9 ? '0' : f(v, Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 100 ? 1 : 2); }

  /* ───────── 계산 ───────── */
  function solve() { // 조건이 바뀔 때마다 다시 계산한다
    if (o.want === 'hit') { var c = q(); hits = P.aim(c, o.X, o.Y); low = P.least(c, o.X, o.Y); if (hits.length) { var k = o.pick && hits.length > 1 ? 1 : 0; o.a = hits[k]; } }
    r = P.fly(q());
  }
  function change(rerun) { solve(); if (rerun !== false) { on = false; t = r.T; tail = []; } upd(); }
  function launch() { if (r.T < 1e-6) return; if (on) { on = false; return upd(); } if (t >= r.T - 1e-6) t = 0; on = true; upd(); }
  function pace() { return Math.max(1, r.T / 7); } // 오래 나는 공은 빨리 돌려 7초 안에 보여 준다

  /* ───────── 그림 ───────── */
  var x, W, H;
  function ballArt(k) { return E.keep('ball' + k, function () { return E.buf(96, 96, function (c) { c.translate(48, 48); var B = { base: ['#fffdf7', '#c9bfb0'], soccer: ['#ffffff', '#aeb6c0'], golf: ['#ffffff', '#b9c2c9'], shot: ['#9aa3ad', '#2b3036'], pong: ['#ffe0a3', '#e08a1e'] }[k], g = c.createRadialGradient(-14, -16, 3, 0, 0, 42), i, j; g.addColorStop(0, B[0]); g.addColorStop(.55, B[0]); g.addColorStop(1, B[1]); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.save(); c.clip();
    if (k === 'base') { c.strokeStyle = '#cf3b34'; c.lineWidth = 3; [-1, 1].forEach(function (d) { c.beginPath(); c.arc(d * 50, 0, 33, 0, 7); c.stroke(); for (i = -6; i <= 6; i++) { var a = (d < 0 ? 0 : Math.PI) + i * .17; c.beginPath(); c.moveTo(d * 50 + Math.cos(a) * 28, Math.sin(a) * 28); c.lineTo(d * 50 + Math.cos(a + .1) * 38, Math.sin(a + .1) * 38); c.stroke(); } }); }
    if (k === 'soccer') { c.fillStyle = '#22272e'; c.strokeStyle = '#58606b'; c.lineWidth = 2; var pent = function (px, py, s, a0) { c.beginPath(); for (i = 0; i < 5; i++) c.lineTo(px + s * Math.cos(a0 + i * 1.2566), py + s * Math.sin(a0 + i * 1.2566)); c.closePath(); c.fill(); }; pent(0, 0, 13, -1.57); for (j = 0; j < 5; j++) { var b = -1.57 + j * 1.2566; c.beginPath(); c.moveTo(13 * Math.cos(b), 13 * Math.sin(b)); c.lineTo(27 * Math.cos(b), 27 * Math.sin(b)); c.stroke(); pent(38 * Math.cos(b), 38 * Math.sin(b), 13, b + 3.14); } }
    if (k === 'golf') for (i = -5; i <= 5; i++) for (j = -5; j <= 5; j++) { c.fillStyle = 'rgba(120,135,150,.32)'; c.beginPath(); c.arc(i * 9 + (j & 1) * 4.5, j * 8, 2.8, 0, 7); c.fill(); }
    c.restore(); c.fillStyle = k === 'shot' ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-15, -18, 9, 6, -.7, 0, 7); c.fill(); g = c.createRadialGradient(-10, -12, 18, 0, 0, 41); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,20,45,.42)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); }); }); }
  function scene() { // 배경은 크기나 장소가 바뀔 때만 다시 그린다
    var k = o.world + W + 'x' + H; if (scene.k === k) return scene.c; scene.k = k; var d = Math.min(2, devicePixelRatio || 1);
    return scene.c = E.buf(Math.round(W * d), Math.round(H * d), function (c) { c.scale(d, d); var gy = H - 52, w = o.world, g = c.createLinearGradient(0, 0, 0, gy), i, R = E.rnd(11);
      (w === 'earth' ? [[0, '#2767b8'], [.45, '#5fa3dd'], [.8, '#b7daf0'], [1, '#f6e9cf']] : w === 'mars' ? [[0, '#7d4a33'], [.5, '#b87a55'], [1, '#e9bd92']] : [[0, '#02030a'], [1, '#0a0d18']]).forEach(function (s) { g.addColorStop(s[0], s[1]); }); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (w === 'moon') { E.stars(c, W, gy, 1); c.drawImage(E.globe('earth', 220), W * .72, H * .1, Math.min(96, W * .2), Math.min(96, W * .2)); E.glow(c, W * .72 + Math.min(48, W * .1), H * .1 + Math.min(48, W * .1), Math.min(100, W * .22), [120, 170, 255], .28);
        E.ridge(c, W, H, gy - 26, 74, 170, 3, '#55565c'); E.ridge(c, W, H, gy - 6, 42, 110, 9, '#77787d'); }
      else if (w === 'mars') { E.glow(c, W * .78, H * .2, 120, [255, 240, 225], .75); c.fillStyle = '#fff8ef'; c.beginPath(); c.arc(W * .78, H * .2, 11, 0, 7); c.fill(); E.ridge(c, W, H, gy - 34, 90, 210, 5, '#a8694a'); E.ridge(c, W, H, gy - 12, 58, 130, 12, '#8d5038'); }
      else { E.glow(c, W * .8, H * .17, 210, [255, 246, 214], .95); c.fillStyle = '#fffdf2'; c.beginPath(); c.arc(W * .8, H * .17, 17, 0, 7); c.fill(); for (i = 0; i < 5; i++) { var s = (.5 + .5 * R()) * Math.max(.75, W / 700), cw = 300 * s; c.globalAlpha = .88; c.drawImage(E.cloud(i % 3), W * (i * .27 - .12) + R() * 40, H * (.1 + .34 * R()), cw, cw / 2); } c.globalAlpha = 1;
        E.ridge(c, W, H, gy - 46, 120, 230, 4, '#8fb4cb'); E.ridge(c, W, H, gy - 26, 84, 170, 8, '#6d9b9a'); E.ridge(c, W, H, gy - 8, 46, 120, 15, '#4c7f5c'); }
      // 땅
      g = c.createLinearGradient(0, gy, 0, H); (w === 'earth' ? ['#6aa84f', '#2f5f30'] : w === 'mars' ? ['#b0613f', '#64301f'] : ['#a3a4a8', '#56575c']).forEach(function (s, i) { g.addColorStop(i, s); }); c.fillStyle = g; c.fillRect(0, gy, W, H - gy);
      for (i = 0; i < W * .9; i++) { var px = R() * W, py = gy + 2 + R() * R() * (H - gy), z = .4 + (py - gy) / (H - gy); if (w === 'earth') { c.strokeStyle = R() < .5 ? 'rgba(160,215,110,.5)' : 'rgba(20,60,25,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py); c.lineTo(px + R() * 3 - 1.5, py - 6 * z); c.stroke(); } else if (i % 4 === 0) { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(px, py, 5 * z * (1 + R() * 1.6), 1.7 * z, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(px, py + 1.3, 5 * z, 1, 0, 0, 7); c.fill(); } }
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, gy, W, 1); });
  }
  function nice(v) { var p = Math.pow(10, Math.floor(Math.log10(v))), k = v / p; return p * (k < 1.5 ? 1 : k < 3.5 ? 2 : k < 7.5 ? 5 : 10); }
  function path(p, T) { x.beginPath(); for (var i = 0; i < p.length && p[i][0] <= T + 1e-9; i++) x.lineTo(view.x(p[i][1]), view.y(p[i][2])); }
  function arrow(ax, ay, dx, dy, col, name) {
    var L = Math.hypot(dx, dy); if (L < 7) return; var u = dx / L, v = dy / L, bx = ax + dx, by = ay + dy; x.lineCap = 'round'; [['rgba(0,0,0,.45)', 6], [col, 3.5]].forEach(function (s) { x.strokeStyle = x.fillStyle = s[0]; x.lineWidth = s[1]; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx - u * 8, by - v * 8); x.stroke(); x.beginPath(); x.moveTo(bx, by); x.lineTo(bx - u * 12 - v * 6, by - v * 12 + u * 6); x.lineTo(bx - u * 12 + v * 6, by - v * 12 - u * 6); x.closePath(); x.fill(); });
  }
  function tag(s, tx, ty, al, col) { x.font = '600 13.5px ' + FONT; x.textAlign = al || 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,14,22,.78)'; x.lineWidth = 4; var w = x.measureText(s).width, l = al === 'left' ? 0 : al === 'right' ? w : w / 2; tx = Math.max(6 + l, Math.min(W - 6 - w + l, tx)); x.strokeText(s, tx, ty); x.fillStyle = '#fff'; x.fillText(s, tx, ty); }
  function draw(dt) {
    var z = E.fit($('p-cv')); if (!z) return; x = z.x; W = z.W; H = z.H; if (on) { t += dt * pace(); if (t >= r.T) { t = r.T; on = false; } times(); }
    var bg = scene(), gy = H - 52, aim = o.want === 'hit', I = r.ideal, far = Math.max(r.R, o.air ? Math.min(I.R, r.R * 2.2) : 0, aim ? o.X * 1.06 : 0, 1), up = Math.max(r.H, o.air ? Math.min(I.H, r.H * 1.8) : 0, aim ? o.Y : 0, 1), L = 64, s = Math.min((W - L - 34) / far, (gy - 118) / up);
    if (view && !on && Math.abs(view.s / s - 1) < 4) s = view.s + (s - view.s) * (still.matches ? 1 : Math.min(1, dt * 9)); else if (view && on) s = view.s; view = { s: s, x: function (v) { return L + v * s; }, y: function (v) { return gy - v * s; } };
    x.drawImage(bg, 0, 0, W, H);
    // 거리 자
    var st = nice((W - L) / s / (W < 420 ? 4 : 7)), i; x.font = '500 12.5px ' + FONT; x.textAlign = 'center'; for (i = 0; view.x(i * st) < W - 8; i++) { x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(view.x(i * st) - .75, gy, 1.5, 9); x.fillText(+(i * st).toPrecision(3) + (i ? '' : ' m'), view.x(i * st), gy + 25); }
    // 높은 곳에서 던지면 받침대
    var bx = L, by = view.y(o.h); if (o.h * s > 3) { var g = x.createLinearGradient(bx - 34, 0, bx + 16, 0); g.addColorStop(0, '#5b6570'); g.addColorStop(.5, '#a7b1bb'); g.addColorStop(1, '#4c555f'); x.fillStyle = g; x.fillRect(bx - 32, by + 16, 46, gy - by - 16); x.fillStyle = 'rgba(0,0,0,.16)'; for (i = by + 30; i < gy; i += 15) x.fillRect(bx - 32, i, 46, 1.5); x.fillStyle = '#d5dbe1'; x.fillRect(bx - 38, by + 12, 58, 6); }
    // 남겨 둔 자취, 공기가 없을 때의 자취
    x.lineCap = 'round'; x.lineJoin = 'round'; old.forEach(function (p) { x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; path(p.p, 1e9); x.stroke(); });
    if (o.air) { if (!I.p) I.p = P.fly({ v: o.v, a: o.a, h: o.h, g: o.g, k: 0 }).p; x.setLineDash([2, 8]); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2.5; path(I.p, 1e9); x.stroke(); x.setLineDash([]); }
    // 예상 자취와 지나온 자취
    x.setLineDash([7, 7]); x.strokeStyle = 'rgba(255,255,255,.42)'; x.lineWidth = 2; path(r.p, 1e9); x.stroke(); x.setLineDash([]); var c = P.at(r, t), px = view.x(c[1]), py = view.y(c[2]);
    path(r.p, t); x.lineTo(px, py); x.strokeStyle = 'rgba(10,20,35,.35)'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#ffc247'; x.lineWidth = 3.5; x.stroke();
    // 같은 시간 간격으로 찍은 공(다중 섬광 사진)
    var R = Math.max(9, Math.min(15, W / 48)), dtm = nice(r.T / 9), a; for (i = 1; i * dtm < t - dtm * .25; i++) { a = P.at(r, i * dtm); x.globalAlpha = .6; x.drawImage(ballArt(o.ball), view.x(a[1]) - R * .62, view.y(a[2]) - R * .62, R * 1.24, R * 1.24); } x.globalAlpha = 1;
    // 최고점과 떨어진 곳
    if (r.tH > 0 && r.H * s > 30) { var hx = view.x(r.xH), hy = view.y(r.H); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.2; x.setLineDash([3, 5]); x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx, gy); x.stroke(); x.setLineDash([]); tag(X('최고 ', 'Peak ') + n3(r.H) + ' m', hx, hy - 36); }
    if (r.T > 0) { a = view.x(r.R); x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(a, gy + 3, 14, 4, 0, 0, 7); x.fill(); tag(n3(r.R) + ' m', a, gy + 44); }
    // 목표
    if (aim) { var ax = view.x(o.X), ay = view.y(o.Y); x.strokeStyle = '#dfe6ec'; x.lineWidth = 4; x.beginPath(); x.moveTo(ax, gy); x.lineTo(ax, ay); x.stroke(); ['#e2483d', '#fff', '#e2483d', '#fff', '#e2483d'].forEach(function (q, i) { x.fillStyle = q; x.beginPath(); x.ellipse(ax, ay, (17 - i * 3.4) * .55, 17 - i * 3.4, 0, 0, 7); x.fill(); }); }
    // 발사대
    var ang = -o.a * Math.PI / 180; x.save(); x.translate(bx, by); x.rotate(ang); g = x.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#39424c'); g.addColorStop(.3, '#c6d0d9'); g.addColorStop(.55, '#7f8b96'); g.addColorStop(1, '#262d35'); x.fillStyle = g; x.beginPath(); x.roundRect(-18, -11, 52, 22, [10, 3, 3, 10]); x.fill(); x.fillStyle = '#20262d'; x.fillRect(30, -13, 6, 26); x.fillStyle = '#ffc247'; x.fillRect(4, -11.5, 4, 23); x.restore();
    g = x.createRadialGradient(bx - 4, by + 4, 1, bx, by + 8, 15); g.addColorStop(0, '#aab5bf'); g.addColorStop(1, '#2d353d'); x.fillStyle = g; x.beginPath(); x.arc(bx, by + 7, 12, 0, 7); x.fill(); x.fillStyle = '#ffc247'; x.beginPath(); x.arc(bx, by + 7, 3.4, 0, 7); x.fill();
    if (Math.abs(o.a) > 4) { x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(bx + 44, by); x.lineTo(bx + 74, by); x.moveTo(bx + 58, by); x.arc(bx, by, 58, 0, ang, o.a > 0); x.stroke(); }
    var hd = $('p-h'), rad = 78; hd.style.left = bx + Math.cos(ang) * rad + 'px'; hd.style.top = by + Math.sin(ang) * rad + 'px';
    // 지금의 높이 h(세로)와 수평 거리 x(가로)
    if (t > 0 && t < r.T) [[px, py, px, gy, CY], [L, gy, px, gy, CX]].forEach(function (l) { [['rgba(0,0,0,.4)', 5], [l[4], 3]].forEach(function (k) { x.strokeStyle = k[0]; x.lineWidth = k[1]; x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); }); });
    // 공과 속도
    if (t > 0 || r.T === 0) { x.fillStyle = 'rgba(0,0,0,.28)'; var hh = Math.min(1, c[2] * s / 300); x.beginPath(); x.ellipse(px, gy + 4, R * (1 - .5 * hh), 3.5 * (1 - .5 * hh), 0, 0, 7); x.fill(); x.save(); x.translate(px, py - (t >= r.T ? R * .6 : 0)); x.rotate(o.ball === 'shot' ? 0 : c[1] * .25 + t * 2); x.drawImage(ballArt(o.ball), -R * 1.2, -R * 1.2, R * 2.4, R * 2.4); x.restore(); }
    if (t > 0 && t < r.T) {
      var sc = Math.min(78, W * .17) / Math.max(o.v, r.ve, 1), ux = c[3] * sc, uy = -c[4] * sc, up1 = c[4] >= 0, yv = null;
      if (o.vec) { arrow(px, py, ux, 0, CX); arrow(px, py, 0, uy, CY); arrow(px, py, ux, uy, CV); if (Math.hypot(ux, uy) > 7) tag('v', px + ux + 10, py + uy + (up1 ? -8 : 20)); if (Math.abs(uy) > 7) tag('vy ' + f(c[4], 1), px - 10, yv = py + uy + (up1 ? 4 : 8), 'right'); if (ux > 7) tag('vx ' + f(c[3], 1), px + Math.max(ux, 14) + 8, py + (up1 ? 20 : -9), 'left'); }
      if (gy - py > 74) { var yh = (py + R + gy) / 2 + 5; if (yv !== null && !up1 && Math.abs(yh - yv) < 19) yh = yv + 19; if (yh < gy - 27) tag('h ' + f(c[2], dg(r.H)) + ' m', px - 10, yh, 'right'); }
      if (px - L > 150 && !(yv > gy - 28 && (px - L) / 2 < 150)) tag('x ' + f(c[1], dg(r.R)) + ' m', (L + px) / 2, gy - 8);
    }
    E.shade(x, W, H, .2);
  }

  /* ───────── 조절판 ───────── */
  function build() {
    var T = function (a, b) { return '<h2>' + X(a, b) + '</h2>'; }, hit = o.want === 'hit', h = T('무엇을 구할까요', 'What to find') + K.seg('want', [['go', X('던진 결과', 'Where it lands')], ['hit', X('목표에 맞는 각도', 'Angle to a target')]], o.want) + T('던지는 조건', 'Launch') +
      K.num('p-v', X('처음 속력 v₀', 'Initial speed v₀'), 'm/s', 1, 200, .5) + (hit ? '' : K.num('p-a', X('던지는 각도 θ', 'Launch angle θ'), '°', -90, 90, 1)) + K.num('p-hh', X('던지는 높이 h₀', 'Launch height h₀'), 'm', 0, 300, .5) +
      (hit ? T('목표의 위치', 'Target') + K.num('p-X', X('수평 거리', 'Distance'), 'm', 1, 500, 1) + K.num('p-Y', X('높이', 'Height'), 'm', 0, 200, .5) + '<div class="row hits" id="p-hits"></div>' : '') +
      T('중력', 'Gravity') + K.seg('world', [['earth', X('지구', 'Earth')], ['moon', X('달', 'Moon')], ['mars', X('화성', 'Mars')]], o.world) + K.num('p-g', X('중력 가속도 g', 'Gravity g'), 'm/s²', .1, 30, .01) +
      T('공기 저항', 'Air resistance') + K.lever('p-air', X('없음<small>공식 그대로</small>', 'Off<small>exact formulas</small>'), X('있음<small>속력의 제곱</small>', 'On<small>speed squared</small>'), '#7cc4ff', '#1c4d86') + K.seg('ball', Object.keys(BN).map(function (k) { return [k, X(BN[k][0], BN[k][1])]; }), o.ball).replace('"seg"', '"seg balls"') + '<p class="hint" id="p-an" style="margin:8px 0 0"></p>';
    $('pj').innerHTML = K.lay('p', h, '<p class="nowt" id="p-nt"></p><dl class="now">' + [['vx', 'v<sub>x</sub>', X('수평 속도', 'horizontal velocity'), 'm/s', CX], ['vy', 'v<sub>y</sub>', X('수직 속도', 'vertical velocity'), 'm/s', CY], ['h', 'h', X('지금 높이', 'height now'), 'm', CY], ['x', 'x', X('지금 수평 거리', 'distance now'), 'm', CX]].map(function (c) { return '<div style="--k:' + c[4] + '"><dt><b>' + c[1] + '</b> <span>' + c[2] + '</span></dt><dd><output id="p-n-' + c[0] + '"></output> <small>' + c[3] + '</small></dd><i id="p-f-' + c[0] + '"></i></div>'; }).join('') + '</dl><div class="time"><span>' + X('시간', 'Time') + '</span><input type="range" id="p-t" min="0" max="1000" step="1" aria-label="' + X('시간', 'Time') + '"><output id="p-to"></output></div><div class="row"><button type="button" class="pri" id="p-go"></button><button type="button" id="p-vec"></button><button type="button" id="p-keep"></button></div>',
      [['p', X('높이–시간', 'Height')], ['v', X('속도–시간', 'Velocity')], ['a', X('각도–거리', 'Angle')], ['e', X('에너지', 'Energy')]], mode, '<div id="p-v2"></div>' + K.how([
        X('공기 저항이 없으면 수평 방향은 속도가 일정하고, 수직 방향은 가속도가 −g로 일정해요. 결과는 공식으로 바로 구한 정확한 값이에요.', 'Without air, horizontal velocity is constant and vertical acceleration is −g. Results come straight from the exact formulas.'),
        X('공기 저항은 ½ρC<sub>d</sub>Av²로 놓고 짧은 시간마다 나눠 계산했어요(4차 룽게·쿠타 방법). 공기 밀도는 지구 1.225, 화성 0.020 kg/m³이고 달에는 공기가 없어요.', 'Drag is ½ρC<sub>d</sub>Av², integrated in small steps (4th-order Runge–Kutta). Air density: Earth 1.225, Mars 0.020 kg/m³, none on the Moon.'),
        X('공의 회전(휘는 공), 바람, 높이에 따른 공기 밀도와 중력의 변화, 땅의 둥근 모양은 넣지 않았어요. 항력 계수는 대표값이라 실제 공의 거리와는 차이가 날 수 있어요.', 'Spin, wind, changes of air density and gravity with height, and the curve of the ground are left out. Drag coefficients are typical values, so real balls will differ.')]),
      '<h2>' + X('계산 결과', 'Results') + '</h2><dl class="out" id="p-out"></dl>');
    $('pj').querySelector('.stage').insertAdjacentHTML('beforeend', '<button type="button" id="p-h" tabindex="-1" aria-hidden="true"></button>');
    K.hover('p'); K.bind('p-v', function (v) { o.v = v; change(); }); K.bind('p-hh', function (v) { o.h = v; change(); }); K.bind('p-g', function (v) { o.g = v; change(); });
    if (hit) { K.bind('p-X', function (v) { o.X = v; change(); }); K.bind('p-Y', function (v) { o.Y = v; change(); }); } else K.bind('p-a', function (v) { o.a = v; change(); });
    $('p-t').oninput = function () { on = false; t = r.T * this.value / 1000; times(); upd(); }; // 시간을 직접 옮겨 그때의 값을 본다
    var hd = $('p-h'), drag = false; hd.style.display = hit ? 'none' : ''; hd.onpointerdown = function (e) { drag = true; hd.setPointerCapture(e.pointerId); e.preventDefault(); }; hd.onpointerup = hd.onpointercancel = function () { drag = false; };
    hd.onpointermove = function (e) { if (!drag) return; var b = $('p-cv').getBoundingClientRect(), a = Math.atan2(view.y(o.h) - (e.clientY - b.top), e.clientX - b.left - 64) * 180 / Math.PI; o.a = Math.round(Math.max(-90, Math.min(90, a))); change(); };
  }
  $('pj').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var g = b.closest('[data-g]'), v = b.dataset.v;
    if (b.id === 'p-go') return launch(); if (b.id === 'p-vec') { o.vec = !o.vec; return upd(); } if (b.id === 'p-keep') { if (old.length) old = []; else old = [{ p: r.p }]; return upd(); }
    if (b.id === 'p-air') { o.air = !o.air; return change(); } if (b.dataset.hit) { o.pick = +b.dataset.hit; change(); return launch(); } if (b.dataset.least) { o.v = Math.ceil(low.v * 100 + .5) / 100; return change(); }
    if (!g) return; g = g.dataset.g; if (g === 'mode') { mode = v; return upd(); } if (g === 'want') { if (v === o.want) return; o.want = v; if (v === 'go') o.a = Math.round(o.a * 10) / 10; build(); change(); return document.querySelector('[data-g=want] [aria-pressed=true]').focus({ preventScroll: true }); }
    if (g === 'world') { o.world = v; o.g = G[v]; } else if (g === 'ball') o.ball = v; change();
  });
  function times() { $('p-t').value = r.T ? t / r.T * 1000 : 0; $('p-to').textContent = f(t, 2) + X('초', ' s'); head(); live(); if (on && mode !== 'a') graph(); }
  /* 지금 값: 공이 나는 동안 매 순간의 vx, vy, h, x. 자릿수는 그 값의 가장 큰 크기로 정해 나는 동안 흔들리지 않게 한다 */
  function dg(m) { return m >= 100 ? 1 : 2; }
  function live() {
    var c = P.at(r, t), I = r.ideal, vm = Math.max(Math.abs(I.vy), Math.abs(r.vey)), end = t >= r.T - 1e-9, put = function (k, v) { var e = $('p-' + k); if (e.textContent !== v) e.textContent = v; };
    put('n-vx', f(c[3], dg(I.vx))); put('n-vy', f(c[4], dg(vm))); put('n-h', f(c[2], dg(r.H))); put('n-x', f(c[1], dg(r.R)));
    put('nt', X('t = ' + f(t, 2) + '초, ', 't = ' + f(t, 2) + ' s, ') + (end ? X('땅에 닿는 순간', 'touching the ground') : t <= 0 ? X('던지는 순간', 'at launch') : r.tH > 0 && Math.abs(t - r.tH) < r.T / 150 ? X('가장 높은 곳(vy ≈ 0)', 'at the peak (vy ≈ 0)') : c[4] > 0 ? X('올라가는 중(vy > 0)', 'rising (vy > 0)') : X('내려오는 중(vy < 0)', 'falling (vy < 0)')));
    var k = q().k; put('f-vx', k ? X('공기 때문에 줄어요', 'slowed by air') : X('v₀cosθ, 늘 일정', 'v₀cosθ, constant')); put('f-vy', k ? X('중력과 공기가 바꿔요', 'gravity and air') : 'v₀sinθ − gt'); put('f-h', k ? 'h₀ + ∫vy dt' : 'h₀ + v₀sinθ·t − ½gt²'); put('f-x', k ? '∫vx dt' : 'v₀cosθ·t');
  }
  function head() { var c = P.at(r, t), end = t >= r.T - 1e-9; K.read('p', end ? X('거리 ', 'Range ') + n3(r.R) + ' m' : f(t, 2) + X('초', ' s'), end ? X('나는 시간 ', 'Flight ') + n3(r.T) + X('초', ' s') : X('속력 v ', 'Speed v ') + f(Math.hypot(c[3], c[4]), dg(Math.max(o.v, r.ve))) + ' m/s', end ? '' : (pace() > 1.01 ? X('실제보다 ', '') + f(pace(), 1) + X('배 빠르게 보는 중', '× real time') : '')); }

  /* ───────── 그래프 ───────── */
  function graph() {
    var T = Math.max(r.T, .01), p = r.p, c = P.at(r, t), xl = X('시간 (초)', 'Time (s)'), hv = function (i, u) { return function (v) { var a = P.at(r, v); return { x: v, t: f(v, 2) + X('초: ', ' s: ') + i.map(function (k) { return n3(a[k]); }).join(' / ') + ' ' + u }; }; };
    if (mode === 'p') K.chart('p', { x: [0, T], y: [0, Math.max(r.H * 1.15, .1)], xl: xl, yl: X('높이 (m)', 'Height (m)'), lines: [{ p: p.map(function (a) { return [a[0], a[2]]; }), c: CX }], dots: [{ x: t, y: c[2], c: CX }], hov: hv([2], 'm') });
    else if (mode === 'v') { var m = 0; p.forEach(function (a) { m = Math.max(m, Math.abs(a[3]), Math.abs(a[4])); }); m *= 1.1; var lo = Math.min(0, r.vey) * 1.1; K.chart('p', { x: [0, T], y: [lo, Math.max(.1, Math.max(r.ideal.vx, r.ideal.vy) * 1.15)], xl: xl, yl: 'm/s', lines: [{ p: p.map(function (a) { return [a[0], a[3]]; }), c: CX, n: X('수평 vx', 'vx') }, { p: p.map(function (a) { return [a[0], a[4]]; }), c: CY, n: X('수직 vy', 'vy') }], dots: [{ x: t, y: c[3], c: CX }, { x: t, y: c[4], c: CY }], extra: function (a, b) { return lo < 0 ? '<path d="M' + a(0) + ' ' + b(0) + 'H' + a(T) + '" stroke="rgba(255,255,255,.4)"/>' : ''; }, hov: hv([3, 4], 'm/s') }); }
    else if (mode === 'a') { var b = P.best(q()), key = JSON.stringify(q()).replace(/"a":[^,]*,/, ''); if (graph.k !== key) { graph.k = key; graph.a = []; for (var i = 0; i <= 90; i += 2) { var z = q(); z.a = i; graph.a.push([i, P.fly(z, 90).R]); } } K.chart('p', { x: [0, 90], y: [0, Math.max(.1, b.R * 1.15)], xl: X('던지는 각도 (°)', 'Launch angle (°)'), yl: X('날아간 거리 (m)', 'Range (m)'), lines: [{ p: graph.a, c: CX }], dots: [{ x: b.a, y: b.R, c: '#8fa3b5' }].concat(o.a >= 0 ? [{ x: o.a, y: r.R, c: CY }] : []), hov: function (v) { var n = K.near(graph.a, v); return { x: n[0], t: n[0] + '°: ' + n3(n[1]) + ' m' }; } }); }
    else { var E0 = o.v * o.v / 2 + o.g * o.h; K.chart('p', { x: [0, T], y: [0, Math.max(E0 * 1.15, .1)], xl: xl, yl: X('1 kg당 에너지 (J)', 'Energy per kg (J)'), lines: [[function (a) { return (a[3] * a[3] + a[4] * a[4]) / 2; }, CY, X('운동', 'Kinetic')], [function (a) { return o.g * a[2]; }, CX, X('위치', 'Potential')], [function (a) { return (a[3] * a[3] + a[4] * a[4]) / 2 + o.g * a[2]; }, CV, X('합', 'Total')]].map(function (s) { return { p: p.map(function (a) { return [a[0], s[0](a)]; }), c: s[1], n: s[2], fill: false }; }), hov: function (v) { var a = P.at(r, v), k = (a[3] * a[3] + a[4] * a[4]) / 2, u = o.g * a[2]; return { x: v, t: f(v, 2) + X('초: ', ' s: ') + n3(k) + ' + ' + n3(u) + ' = ' + n3(k + u) + ' J' }; } }); }
  }
  function upd() {
    var hit = o.want === 'hit', c = q(), I = r.ideal, b = P.best(c), a, s, z, ok = !hit || hits.length, moon = o.air && o.world === 'moon', an = f(o.a, o.a % 1 ? 1 : 0), va = Math.atan2(-r.vey, r.vex) * 180 / Math.PI;
    K.sync('p-v', o.v); K.sync('p-hh', o.h); K.sync('p-g', o.g); if (hit) { K.sync('p-X', o.X); K.sync('p-Y', o.Y); } else K.sync('p-a', o.a, 1); $('p-air').setAttribute('aria-checked', o.air);
    [['want', o.want], ['world', o.g === G[o.world] ? o.world : ''], ['ball', o.ball], ['mode', mode]].forEach(function (v) { K.press($('pj'), v[0], v[1]); });
    $('p-an').textContent = moon ? X('달에는 공기가 없어서 결과가 달라지지 않아요.', 'The Moon has no air, so nothing changes.') : o.air ? X('이 공의 종단 속력은 ', 'Terminal speed of this ball: ') + n3(P.terminal(c)) + X(' m/s예요.', ' m/s.') : X('공기가 없으면 공의 종류와 상관없이 같은 포물선을 그려요.', 'Without air, every ball follows the same parabola.');
    $('p-go').textContent = on ? X('잠깐 멈추기', 'Pause') : X('던지기', 'Launch'); $('p-vec').textContent = o.vec ? X('속도 화살표 끄기', 'Hide arrows') : X('속도 화살표 켜기', 'Show arrows'); $('p-keep').textContent = old.length ? X('남긴 자취 지우기', 'Clear kept path') : X('자취 남겨 비교', 'Keep path');
    if (hit) $('p-hits').innerHTML = hits.length ? hits.map(function (v, i) { z = q(); z.a = v; z = P.fly(z); return '<button type="button" data-hit="' + i + '" aria-pressed="' + (Math.abs(v - o.a) < 1e-9) + '">' + (hits.length > 1 ? i ? X('높은 각 ', 'High ') : X('낮은 각 ', 'Low ') : X('각도 ', 'Angle ')) + f(v, 2) + '°<small>' + X('최고 ', 'peak ') + n3(z.H) + ' m</small></button>'; }).join('') : '<button type="button" data-least="1">' + (low ? X('이 속력으로는 닿지 않아요<small>최소 속력 ', 'Out of reach<small>Use the least speed, ') + f(low.v, 2) + X(' m/s로 바꾸기</small>', ' m/s</small>') : X('닿을 수 없어요', 'Unreachable')) + '</button>';
    $('p-out').innerHTML = [[X('날아간 거리 R', 'Range R'), n3(r.R), 'm'], [X('최고 높이 H', 'Peak height H'), n3(r.H), 'm'], [X('나는 시간 T', 'Flight time T'), n3(r.T), X('초', 's')], [X('땅에 닿는 속력', 'Landing speed'), n3(r.ve), 'm/s']].map(function (v) { return '<div><dt>' + v[0] + '</dt><dd>' + v[1] + ' <small>' + v[2] + '</small></dd></div>'; }).join('');
    times(); graph();
    if (!ok) { a = X('이 속력으로는 목표에 닿지 않아요', 'The target is out of reach'); s = low ? X('목표까지 가려면 적어도 ' + f(low.v, 2) + ' m/s가 필요해요. 그때의 각도는 ' + f(low.a, 1) + '°예요.', 'You need at least ' + f(low.v, 2) + ' m/s, launched at ' + f(low.a, 1) + '°.') : ''; z = c.k ? '' : 'v<sub>min</sub> = √( g·( Δy + √(x² + Δy²) ) )<br>Δy = ' + n3(o.Y - o.h) + ' m, x = ' + n3(o.X) + ' m'; }
    else if (r.T < 1e-6) { a = X('던지자마자 땅이에요', 'It hits the ground at once'); s = X('각도를 0°보다 크게 하거나 던지는 높이를 올려 보세요.', 'Raise the angle above 0° or launch from higher up.'); z = ''; }
    else if (hit) { a = hits.length > 1 ? X('맞히는 길이 두 가지예요', 'There are two ways to hit it') : X('맞히는 각도를 찾았어요', 'Found the angle'); s = hits.length > 1 ? X('낮은 각으로 던지면 빨리 도착하고, 높은 각으로 던지면 더 오래 날아요. 속력을 줄이면 두 각도가 점점 가까워지다가 최소 속력 ' + f(low.v, 2) + ' m/s에서 하나가 돼요.', 'The low path arrives sooner; the high one stays up longer. As speed drops the two angles merge, at ' + f(low.v, 2) + ' m/s.') : ''; z = c.k ? X('공기 저항이 있으면 공식이 없어서, 각도를 바꿔 가며 목표를 지나는 값을 찾았어요.', 'With drag there is no formula, so the angle is found by search.') : 'h = h₀ + x·tanθ − g·x² / (2·v₀²·cos²θ)<br>' + X('이 식을 tanθ의 이차방정식으로 풀면<br>', 'Solve as a quadratic in tanθ:<br>') + 'θ = ' + hits.map(function (v) { return f(v, 2) + '°'; }).join(', '); }
    else if (c.k) { a = X('공기 때문에 거리가 ' + f((1 - r.R / (I.R || 1)) * 100, 0) + '% 줄었어요', 'Air cuts the range by ' + f((1 - r.R / (I.R || 1)) * 100, 0) + '%'); s = X('공기가 없다면 ' + n3(I.R) + ' m를 날아가요(점선). 공기는 늘 움직이는 방향의 반대로 밀기 때문에, 올라갈 때보다 내려올 때 더 가파르게 떨어져요. 가장 멀리 가는 각도도 ' + f(b.a, 1) + '°로 바뀌어요.', 'Without air it would reach ' + n3(I.R) + ' m (dotted). Drag always pushes against the motion, so the fall is steeper than the climb. The best angle becomes ' + f(b.a, 1) + '°.'); z = X('공기 저항 = ½·ρ·C<sub>d</sub>·A·v²<br>던지는 순간의 저항 = 공 무게의 ', 'Drag = ½·ρ·C<sub>d</sub>·A·v²<br>Drag at launch = ') + n3(c.k * o.v * o.v / o.g) + X('배', ' × the ball’s weight'); }
    else { a = o.a === 90 ? X('똑바로 위로 던졌어요', 'Straight up') : o.a === 0 ? X('수평으로 던졌어요', 'Thrown horizontally') : X('수평으로는 등속, 수직으로는 등가속', 'Steady sideways, accelerating downward'); s = o.h ? X('높은 곳에서 던지면 내려오는 시간이 더 길어요. 그래서 가장 멀리 가는 각도는 45°보다 작은 ' + f(b.a, 1) + '°이고, 그때 ' + n3(b.R) + ' m를 가요.', 'From a height the fall lasts longer, so the best angle drops below 45° to ' + f(b.a, 1) + '°, reaching ' + n3(b.R) + ' m.') : X('수평 방향에는 힘이 없어서 속도가 그대로예요. 수직 방향만 중력이 잡아당겨요. 가장 멀리 가는 각도는 45°이고, 더해서 90°가 되는 두 각도(예: 30°와 60°)는 거리가 같아요.', 'No force acts sideways, so that velocity stays constant; gravity changes only the vertical part. 45° goes farthest, and angles adding to 90° (30° and 60°) land at the same spot.');
      z = 'v<sub>0x</sub> = v₀·cosθ = ' + n3(o.v) + ' × cos ' + an + '° = <b>' + n3(I.vx) + '</b> m/s<br>v<sub>0y</sub> = v₀·sinθ = ' + n3(o.v) + ' × sin ' + an + '° = <b>' + n3(I.vy) + '</b> m/s<br>' + (o.h ? 'T = ( v<sub>0y</sub> + √(v<sub>0y</sub>² + 2gh₀) ) / g = <b>' + n3(r.T) + '</b>' : 'T = 2v<sub>0y</sub> / g = <b>' + n3(r.T) + '</b>') + X(' 초', ' s') + '<br>H = ' + (o.h ? 'h₀ + ' : '') + 'v<sub>0y</sub>² / 2g = <b>' + n3(r.H) + '</b> m<br>R = v<sub>0x</sub>·T = ' + n3(I.vx) + ' × ' + n3(r.T) + ' = <b>' + n3(r.R) + '</b> m'; }
    K.say('p', a, s, z); $('p-fx').hidden = !z;
    $('p-gn').textContent = mode === 'a' ? X('주황 점이 지금 각도, 회색 점이 가장 멀리 가는 각도(' + f(b.a, 1) + '°)예요.', 'Orange is your angle; gray is the best one (' + f(b.a, 1) + '°).') : mode === 'v' ? (c.k ? X('공기 저항이 있으면 수평 속도도 줄어요.', 'With air, horizontal velocity falls too.') : X('수평 속도는 수평선, 수직 속도는 기울기가 −g인 직선이에요.', 'vx is flat; vy is a straight line with slope −g.')) : mode === 'e' ? (c.k ? X('줄어든 합만큼이 공기를 데우는 열로 빠져나가요.', 'The lost total goes into heating the air.') : X('운동 에너지와 위치 에너지의 합은 늘 같아요.', 'Kinetic plus potential energy never changes.')) : X('꼭대기에서도 가속도는 그대로 −g예요.', 'Even at the top, acceleration is still −g.');
    $('p-v2').innerHTML = K.vals([[X('최고점에 이르는 시간', 'Time to peak'), n3(r.tH) + X(' 초', ' s')], [X('땅에 닿는 각도', 'Landing angle'), r.T ? f(va, 1) + '°' : '–'], [X('처음 속력', 'Initial speed'), f(o.v * 3.6, 1) + ' km/h'], [X('가장 멀리 가는 각도', 'Best angle'), f(b.a, 1) + '° (' + n3(b.R) + ' m)']]);
  }
  var last = 0, was = false; function tick(n) { requestAnimationFrame(tick); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; draw(dt); if (was && !on) upd(); was = on; }
  K.lang(function (L) { document.title = X('포물선 투사 운동 계산기 · 종합 학습용 시뮬레이션', 'Projectile calculator · Learning simulations'); $('ttl').textContent = X('포물선 투사 운동 계산기', 'Projectile calculator'); $('beta').textContent = X('베타', 'Beta'); $('home').textContent = X('← 물리', '← Physics'); $('home').href = '../../?lang=' + L + '&f=physics'; build(); if (r) upd(); else change(); });
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(graph, 120); });
  requestAnimationFrame(tick); window.__pj = function () { return { o: o, r: r, t: t, on: on, hits: hits, low: low }; }; // 점검용
})();
