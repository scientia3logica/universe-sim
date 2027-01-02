/* 학습용 시뮬레이션이 함께 쓰는 그림 부품(window.SCENE): 구름·별밭·언덕·행성 결·빛 번짐. 무거운 것은 한 번만 그려 두고 꺼내 쓴다. */
window.SCENE = (function () {
  'use strict';
  var TAU = Math.PI * 2, store = {}, P = [];
  function rnd(s) { return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  (function () { var r = rnd(20270102), i; for (i = 0; i < 512; i++) P.push(r()); })();
  function buf(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), c); return c; }
  function keep(k, fn) { return store[k] || (store[k] = fn()); }
  function at(i, j) { return P[(P[(i % 509 + 509) % 509] * 509 + j * 7.13 + 1e5 | 0) % 509]; }
  function noise(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); var a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function fbm(x, y, n) { var s = 0, a = .5, t = 0; while (n--) { s += a * noise(x, y); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / t; }
  function mix(a, b, u) { u = Math.max(0, Math.min(1, u)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function step(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
  function pixels(w, h, fn) { return buf(w, h, function (x) { var im = x.createImageData(w, h), d = im.data, i = 0, j, k, c; for (j = 0; j < h; j++) for (k = 0; k < w; k++, i += 4) { c = fn(k, j); if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3]; } } x.putImageData(im, 0, 0); }); }
  function glow(x, cx, cy, r, c, a) { var g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgb(c, a)); g.addColorStop(.25, rgb(c, a * .42)); g.addColorStop(.55, rgb(c, a * .12)); g.addColorStop(1, rgb(c, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  /* 뭉게구름 한 장(340×170). 위에서 빛을 받아 아래가 어둡다 */
  function cloud(i) { return keep('cloud' + i, function () { var w = 340, h = 170, z = i * 31.7, den = function (x, y) { var u = (x - w / 2) / (w * .46), v = (y - h * .62) / (y > h * .62 ? h * .2 : h * .52); return 1 - u * u - v * v + (fbm(x / 46 + z, y / 40 + z, 5) - .5) * 1.9; };
    return pixels(w, h, function (x, y) { var d = den(x, y); if (d <= .02) return null; var s = step(-.1, 1.1, den(x - 7, y - 16)), c = mix([255, 255, 255], [150, 170, 198], s * .85 * step(h * .2, h * .8, y)); return [c[0], c[1], c[2], 255 * step(.02, .75, d) * .96]; }); }); }
  /* 별밭과 은하수. 화면을 덮게 늘려 쓴다 */
  function sky() { return keep('sky', function () { return buf(1100, 1100, function (x) { var r = rnd(7), i, a, b, s, c, col = [[255, 255, 255], [190, 212, 255], [255, 228, 190], [255, 205, 170]];
    var mw = pixels(275, 275, function (i, j) { var u = (i + j * .55 - 210) / 46, d = Math.exp(-u * u) * (.35 + .9 * fbm(i / 26, j / 26, 5)) * (1 - .75 * step(.5, .68, fbm(i / 18 + 40, j / 18, 4)) * Math.exp(-u * u * 5)); return [176, 184, 226, 90 * Math.max(0, d - .06)]; }); x.drawImage(mw, 0, 0, 1100, 1100);
    for (i = 0; i < 1500; i++) { a = r() * 1100; b = r() * 1100; s = Math.pow(r(), 9) * 1.9 + .35; c = col[r() * 4 | 0]; x.fillStyle = rgb(c, .3 + r() * .65); x.beginPath(); x.arc(a, b, s, 0, TAU); x.fill(); if (s > 1.35) glow(x, a, b, s * 6, c, .5); } }); }); }
  function stars(x, W, H, a, dy) { if (a <= 0) return; var c = sky(), s = Math.max(W, H) / 1100, h = 1100 * s, y = ((dy || 0) % h + h) % h; if (s < .6) s = .6; h = 1100 * s; x.save(); x.globalAlpha *= Math.min(1, a); x.drawImage(c, 0, y, 1100 * s, h); if (y > 0) x.drawImage(c, 0, y - h, 1100 * s, h); x.restore(); }
  /* 능선 하나를 채운다. y0 = 평균 높이, amp = 오르내림 */
  function ridge(x, W, bot, y0, amp, len, seed, fill, off) { x.fillStyle = fill; x.beginPath(); x.moveTo(0, bot); for (var i = 0; i <= W + 6; i += 6) x.lineTo(i, y0 - amp * (fbm((i + (off || 0)) / len + seed, seed * 3.1, 4) - .35) * 1.5); x.lineTo(W + 6, bot); x.fill(); }
  /* 행성 겉면 결(가로로 이어지는 띠). 궤도에서 내려다본 모습에 쓴다 */
  function ground(kind) { return keep('ground' + kind, function () { var w = 1024, h = 220; return pixels(w, h, function (i, j) {
    var t = i / w, f = function (sx, sy, z, n) { var a = fbm(i / sx + z, j / sy + z, n), b = fbm((i - w) / sx + z, j / sy + z, n); return a + (b - a) * step(.75, 1, t); }, c, k;
    if (kind === 'earth') { k = f(120, 52, 3, 6); c = k > .53 ? mix([62, 104, 58], [170, 146, 96], step(.55, .68, f(60, 30, 61, 4))) : mix([10, 42, 96], [30, 104, 150], step(.42, .53, k)); k = step(.5, .74, f(74, 24, 21, 6)); c = mix(c, [250, 252, 255], k * .95); }
    else if (kind === 'moon') { k = f(90, 36, 5, 6); c = mix([92, 93, 98], [188, 187, 184], step(.32, .68, k)); k = f(13, 6, 33, 3); c = mix(c, [60, 60, 66], step(.6, .75, k) * .5); }
    else { k = f(130, 30, 8, 6); c = mix([118, 58, 36], [214, 138, 92], step(.3, .7, k)); k = f(40, 16, 44, 4); c = mix(c, [82, 42, 32], step(.56, .76, k) * .6); }
    return [c[0], c[1], c[2], 255]; }); }); }
  /* 행성 공(정사영). 왼쪽 위에서 빛을 받는다 */
  function globe(kind, N) { return keep('globe' + kind + N, function () { var g = ground(kind), d = g.getContext('2d').getImageData(0, 0, 1024, 220).data; return pixels(N, N, function (i, j) {
    var u = (i + .5) / N * 2 - 1, v = (j + .5) / N * 2 - 1, r = u * u + v * v; if (r >= 1) return null; var z = Math.sqrt(1 - r), a = Math.atan2(u, z) / Math.PI, p = Math.asin(v) / Math.PI + .5, k = ((Math.min(219, p * 220 | 0)) * 1024 + ((a * 512 + 1200 | 0) % 1024)) * 4, l = Math.max(.03, step(-.25, 1, -.5 * u - .45 * v + .74 * z)), e = step(1, .965, Math.sqrt(r)), h = kind === 'earth' ? Math.pow(1 - z, 3) * l : 0;
    return [d[k] * l + 90 * h, d[k + 1] * l + 150 * h, d[k + 2] * l + 230 * h, 255 * e]; }); }); }
  /* 캔버스를 화면 배율에 맞추고 [그리기 도구, 너비, 높이] 를 준다. 안 보이면 null */
  function fit(c) { var d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return null; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } var x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return { x: x, W: W, H: H, d: d }; }
  function shade(x, W, H, a) { var g = x.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .35, W / 2, H * .5, Math.hypot(W, H) * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + a + ')'); x.fillStyle = g; x.fillRect(0, 0, W, H); } // 가장자리를 살짝 어둡게
  return { TAU: TAU, rnd: rnd, buf: buf, keep: keep, noise: noise, fbm: fbm, mix: mix, rgb: rgb, step: step, pixels: pixels, glow: glow, cloud: cloud, stars: stars, ridge: ridge, ground: ground, globe: globe, fit: fit, shade: shade };
})();
