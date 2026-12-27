/* 로켓방정식 화면. 계산은 calc.js(ROCKET), 레버·그래프 같은 부품은 ../../kit.js(KIT). */
(function () {
  'use strict';
  var K = window.KIT, R = window.ROCKET, $ = K.$, X = K.X, f = K.f, p = 'r', FONT = '"IBM Plex Sans KR",sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)');
  var C1 = '#d97f1e', C2 = '#3d8ee8', C3 = '#d0579a';
  var o = { m0: 5e5, pay: 1e4, eps: .08, n: 2, fuel: 'kero', world: 'earth', grav: true, air: true, twr: 1.4 }, S, on = false, sp = 10, mode = 'v', junk = [], tm = 0;
  var FN = { solid: ['고체 연료', 'Solid'], kero: ['케로신', 'Kerosene'], meth: ['메테인', 'Methane'], hyd: ['액체 수소', 'Hydrogen'] }, WN = { earth: ['지구', 'Earth'], moon: ['달', 'Moon'], mars: ['화성', 'Mars'] };
  function nm(t, k) { return X(t[k][0], t[k][1]); }
  function km(v) { return f(v / 1000, 2) + ' km/s'; }
  function tn(m) { return m < 1e5 ? f(m / 1000, 1) : f(m / 1000, 0); }
  function dist(h) { return h < 1000 ? f(h, 0) + ' m' : f(h / 1000, h < 1e5 ? 1 : 0).replace(/\B(?=(\d{3})+$)/g, ',') + ' km'; }

  function build() {
    $('rk').innerHTML = K.lay(p, '<h2>' + X('단 나누기', 'Stages') + '</h2>' + K.seg('n', [[1, X('1단', '1 stage')], [2, X('2단', '2 stages')], [3, X('3단', '3 stages')]], o.n) +
      '<h2>' + X('연료', 'Propellant') + '</h2>' + K.seg('fuel', Object.keys(FN).map(function (k) { return [k, nm(FN, k)]; }), o.fuel) + '<p class="hint" id="r-ve" style="margin:8px 0 0"></p>' +
      '<h2>' + X('로켓 무게', 'Rocket mass') + '</h2>' + K.slider('r-m0', X('출발할 때 전체', 'Total at lift-off'), 100, 1000, 10) + K.slider('r-pay', X('실어 나를 짐', 'Payload'), 1, 50, 1) + K.slider('r-eps', X('빈 통이 차지하는 비율', 'Empty-tank share'), 4, 20, 1) + K.slider('r-twr', X('추력 ÷ 지구에서의 무게', 'Thrust ÷ weight on Earth'), .8, 3, .1) +
      '<h2>' + X('출발하는 곳', 'Launch site') + '</h2>' + K.seg('world', Object.keys(WN).map(function (k) { return [k, nm(WN, k)]; }), o.world) + '<div style="height:10px"></div>' +
      K.lever('r-g', X('중력 있음', 'Gravity on'), X('중력 없음', 'Gravity off'), '#ffb45c', '#8a4a00') + K.lever('r-a', X('공기 있음', 'Air on'), X('공기 없음', 'Air off'), '#4d8dff', '#152f7e'),
      '<div class="sl" style="margin:0"><span>' + X('시간 빠르기', 'Time speed') + '</span></div>' + K.seg('sp', [[1, '×1'], [10, '×10'], [30, '×30']], sp) + '<div class="row"><button type="button" class="pri" id="r-go"></button><button type="button" id="r-rs">' + X('처음부터', 'Start over') + '</button></div>',
      [['v', X('속도–시간', 'Speed–time')], ['e', X('로켓방정식', 'Equation')], ['n', X('단 수 비교', 'Stages')]], mode, '<div id="r-v"></div>' +
      K.how([X('Δv = ve ln(m₀/mf)를 단마다 더합니다. ve는 가스가 뿜어져 나오는 속도로, 비추력(고체 270초, 케로신 310초, 메테인 340초, 액체 수소 430초의 대표값) × 9.807 m/s²입니다. 무게는 단마다 질량비가 같아지게 나눕니다.', 'It adds Δv = ve ln(m₀/mf) over the stages. ve is the exhaust speed: specific impulse (representative 270 s solid, 310 s kerosene, 340 s methane, 430 s hydrogen) × 9.807 m/s². Mass is split so every stage has the same mass ratio.'),
        X('비행은 똑바로 위로만 올라간다고 보고 0.05초 간격으로 계산합니다. 중력은 높이에 따라 약해지고, 지구 공기는 표준 대기를 씁니다. 실제 로켓은 옆으로 기울여 궤도에 오르므로 중력 손실이 여기보다 작습니다. 높이에 따른 추력 변화와 가속도 제한은 넣지 않았고, 공기 저항 계수는 대표값입니다.', 'The flight goes straight up, computed in 0.05 s steps. Gravity weakens with height and Earth air follows the standard atmosphere. Real rockets tilt sideways into orbit, so their gravity loss is smaller than here. Thrust change with altitude and g-limits are left out, and the drag coefficient is representative.'),
        X('목표 Δv(지구 궤도 약 9.4, 달 궤도 1.9, 화성 궤도 4.1 km/s)는 손실까지 넣은 어림값입니다.', 'Target Δv values (Earth orbit about 9.4, lunar orbit 1.9, Mars orbit 4.1 km/s) are approximate and include losses.')]));
    [['m0', 1000], ['pay', 1000], ['eps', .01], ['twr', 1]].forEach(function (a) { var e = $('r-' + a[0]); e.value = o[a[0]] / a[1]; e.oninput = function () { o[a[0]] = +(this.value * a[1]).toFixed(4); reset(); }; });
    $('r-g').onclick = function () { o.grav = !o.grav; reset(); }; $('r-a').onclick = function () { o.air = !o.air; reset(); };
    $('r-go').onclick = function () { if (S.done) reset(); on = !on; upd(); }; $('r-rs').onclick = reset;
    K.hover(p); new ResizeObserver(graph).observe($('r-gw'));
  }
  $('rk').addEventListener('click', function (ev) { var b = ev.target.closest('[data-g] button'); if (!b) return; var g = b.parentNode.dataset.g, v = b.dataset.v; K.press($('rk'), g, v); if (g === 'sp') sp = +v; else if (g === 'mode') { mode = v; graph(); } else { o[g] = g === 'n' ? +v : v; reset(); } });
  function reset() { S = R.start(o); on = false; junk = []; upd(); }

  /* ───────── 그래프 ───────── */
  function graph() {
    if (!S) return; var gn, P = S.P, W = R.WORLD[o.world];
    if (mode === 'v') {
      var l = S.log.concat([[S.t, S.v, S.ideal, S.h]]), burn = P.S.length * P.ve / (o.twr * R.G0) * (1 - P.S[0].mf / P.S[0].m0);
      K.chart(p, { x: [0, Math.max(burn, S.t)], y: [Math.min(0, Math.floor(S.v / 1000)), Math.ceil(P.dv / 1000 + .3)], xl: X('시간 (초)', 'Time (s)'), yl: 'km/s', lines: [{ p: l.map(function (q) { return [q[0], q[2] / 1000]; }), c: C2, n: X('방정식의 Δv', 'Ideal Δv'), dash: true }, { p: l.map(function (q) { return [q[0], q[1] / 1000]; }), c: C1, w: 3, n: X('실제 속도', 'Actual speed') }], dots: [{ x: S.t, y: S.v / 1000, c: C1, r: 6 }],
        hov: function (v) { var q = K.near(l, v); return { x: q[0], t: f(q[0], 0) + ' s · ' + f(q[1] / 1000, 2) + ' / ' + f(q[2] / 1000, 2) + ' km/s · ' + dist(q[3]) }; } });
      gn = o.grav || o.air ? X('두 선의 벌어진 틈이 중력과 공기에 빼앗긴 속도예요.', 'The gap between the lines is the speed lost to gravity and air.') : X('중력과 공기가 없으면 두 선이 정확히 겹쳐요.', 'Without gravity and air the two lines coincide exactly.');
    } else if (mode === 'e') {
      var pts = [], i, st = P.S[0], rr = st.m0 / st.mf, mx = Math.max(12, Math.ceil(rr + 2)), now = S.done ? rr : P.S[S.i].m0 / S.m; for (i = 0; i <= 80; i++) { var r = 1 + (mx - 1) * i / 80; pts.push([r, P.ve * Math.log(r) / 1000]); }
      K.chart(p, { x: [1, mx], y: [0, Math.ceil(P.ve * Math.log(mx) / 1000 + .5)], xl: X('질량비 m₀ / mf', 'Mass ratio m₀ / mf'), yl: 'Δv (km/s)', lines: [{ p: pts, c: C2 }], dots: [{ x: rr, y: P.ve * Math.log(rr) / 1000, c: '#8fa0c4', r: 6 }, { x: now, y: P.ve * Math.log(now) / 1000, c: C1, r: 7 }], hov: function (v) { return { x: v, t: 'm₀/mf ' + f(v, 1) + ' → ' + f(P.ve * Math.log(v) / 1000, 2) + ' km/s' }; } });
      gn = X('한 단의 곡선이에요. 회색 점은 연료를 다 쓴 때(질량비 ' + f(rr, 1) + ')예요. 오른쪽으로 갈수록 눕기 때문에, 연료만 늘려서는 속도가 잘 늘지 않아요.', 'The curve for one stage. The grey dot is burnout (mass ratio ' + f(rr, 1) + '). It flattens to the right, so piling on propellant alone gains little speed.');
    } else {
      var A = [1, 2, 3].map(function (n) { return R.plan(Object.assign({}, o, { n: n })).dv; }), top = Math.max(W.orbit, A[2]) * 1.2 / 1000;
      K.chart(p, { x: [0, 3], y: [0, top], xl: '', yl: 'Δv (km/s)', extra: function (x, y, w) {
        return '<rect x="30" y="257" width="' + w + '" height="22" fill="var(--pan)"/>' + A.map(function (v, i) { var a = x(i + .22), b = x(i + .78), q = y(v / 1000); return '<path d="M' + a + ' ' + y(0) + 'V' + (q + 4) + 'q0 -4 4 -4H' + (b - 4) + 'q4 0 4 4V' + y(0) + 'z" fill="' + (i + 1 === o.n ? C1 : '#56648a') + '"/>'; }).join('') + '<path d="M' + x(0) + ' ' + y(W.orbit / 1000) + 'H' + x(3) + '" stroke="#fff" stroke-dasharray="4 4"/>' + A.map(function (v, i) { var a = x(i + .22), b = x(i + .78), q = y(v / 1000); return '<text class="hl" x="' + (a + b) / 2 + '" y="' + (q - 7) + '" text-anchor="middle">' + f(v / 1000, 2) + '</text><text x="' + (a + b) / 2 + '" y="268" text-anchor="middle">' + X((i + 1) + '단', (i + 1) + '-stage') + '</text>'; }).join('') +
          '<text class="hl" x="' + (x(0) + 4) + '" y="' + (y(W.orbit / 1000) - 6) + '">' + X('궤도에 필요 ', 'Needed for orbit ') + f(W.orbit / 1000, 1) + '</text>'; } });
      gn = X('무게, 짐, 연료가 모두 같고 단 수만 다른 로켓이에요. 빈 통을 버리면 남은 연료가 더 가벼운 로켓을 밀게 돼요.', 'Same mass, payload and fuel; only the number of stages differs. Dropping empty tanks lets the remaining fuel push a lighter rocket.');
    }
    $('r-gn').textContent = gn;
  }

  /* ───────── 설명 ───────── */
  function upd() {
    var P = S.P, W = R.WORLD[o.world], w = nm(WN, o.world), st, tx, fly = S.t > 0;
    $('r-g').setAttribute('aria-checked', !o.grav); $('r-a').setAttribute('aria-checked', !o.air); $('r-g').setAttribute('aria-label', X('중력 레버: ', 'Gravity lever: ') + X(o.grav ? '있음' : '없음', o.grav ? 'on' : 'off')); $('r-a').setAttribute('aria-label', X('공기 레버: ', 'Air lever: ') + X(o.air ? '있음' : '없음', o.air ? 'on' : 'off'));
    $('o-r-m0').textContent = f(o.m0 / 1000, 0) + ' t'; $('o-r-pay').textContent = f(o.pay / 1000, 0) + ' t'; $('o-r-eps').textContent = f(o.eps * 100, 0) + ' %'; $('o-r-twr').textContent = f(o.twr, 1); $('r-ve').textContent = X('가스가 뿜어지는 속도 ve = ', 'Exhaust speed ve = ') + km(P.ve);
    $('r-go').textContent = S.done ? X('다시 발사', 'Launch again') : on ? X('잠깐 멈추기', 'Pause') : fly ? X('이어서', 'Resume') : X('발사', 'Launch');
    K.read(p, km(S.v), X('높이 ', 'Altitude ') + dist(S.h), X('무게 ', 'Mass ') + tn(S.m) + ' t · ' + f(S.g, 1) + ' g');
    var can = P.dv >= W.out ? X('탈출할 만큼 충분해요', 'enough to escape') : P.dv >= W.orbit ? X('궤도에 오를 만큼 충분해요', 'enough for orbit') : X('궤도에 오르기엔 모자라요', 'not enough for orbit');
    if (!fly) {
      st = X('이 로켓이 낼 수 있는 Δv는 ' + km(P.dv), 'This rocket can deliver Δv = ' + km(P.dv)); tx = X(w + '에서 궤도에 오르려면 손실까지 넣어 약 ' + f(W.orbit / 1000, 1) + ' km/s가 필요해서, ' + can + '. 로켓은 가스를 뒤로 던진 반동으로 나아가요. 전체 무게의 ' + f(P.prop / o.m0 * 100, 0) + '%가 연료이고, 짐은 ' + f(o.pay / o.m0 * 100, 1) + '%뿐이에요.', 'Reaching orbit from ' + (o.world === 'moon' ? 'the ' : '') + w + ' takes about ' + f(W.orbit / 1000, 1) + ' km/s including losses, so this is ' + can + '. A rocket moves by the recoil of the gas it throws back. ' + f(P.prop / o.m0 * 100, 0) + '% of the mass is propellant and only ' + f(o.pay / o.m0 * 100, 1) + '% is payload.');
    } else if (S.done) {
      var T = R.top(S), end = S.end.v < 0 ? X('떨어지는 중에 연료가 다 떨어졌어요.', 'Fuel ran out while falling.') : T === Infinity ? X(o.grav ? w + '의 중력을 벗어나 돌아오지 않아요.' : '중력이 없어서 이 속도 그대로 영원히 날아가요.', o.grav ? 'It escapes and never comes back.' : 'With no gravity it coasts at this speed forever.') : X('이대로 두면 ' + dist(T) + '까지 올랐다가 다시 떨어져요. 위로만 쏘았기 때문이에요. 궤도에 머물려면 옆으로 빨라야 해요.', 'Left alone it rises to ' + dist(T) + ' and falls back, because it went straight up. Staying in orbit needs sideways speed.');
      st = X('연료를 다 썼어요: ', 'Burnout: ') + km(S.end.v); tx = (S.gl + S.dl > 1 ? X('방정식이 말한 ' + km(S.ideal) + ' 가운데 중력이 ' + km(S.gl) + ', 공기가 ' + km(S.dl) + '를 가져갔어요. ', 'Of the ideal ' + km(S.ideal) + ', gravity took ' + km(S.gl) + ' and air ' + km(S.dl) + '. ') : X('빼앗긴 속도가 없어 방정식의 값과 똑같아요. ', 'Nothing was lost, so it matches the equation exactly. ')) + end;
    } else if (S.h <= 0 && S.hold > 0) { st = X('추력이 무게보다 작아 못 떠요', 'Thrust is below weight: no lift-off'); tx = X('연료를 태워 가벼워질 때까지 제자리에서 버티고 있어요. 그동안 쓴 연료는 모두 낭비, 곧 중력 손실이에요.', 'It sits and burns until light enough. All that propellant is wasted as gravity loss.'); }
    else { st = X((S.i + 1) + '단 엔진이 타는 중', 'Stage ' + (S.i + 1) + ' burning'); tx = X('추력은 그대로인데 연료가 줄어 로켓이 가벼워지니 가속이 점점 세져요. 지금 몸이 느끼는 힘은 평소 무게의 ' + f(S.g, 1) + '배예요.', 'Thrust stays the same while the rocket gets lighter, so acceleration keeps growing. Riders now feel ' + f(S.g, 1) + ' times their weight.') + (S.i ? X(' 다 쓴 아랫단은 버렸어요.', ' The spent lower stage is gone.') : ''); }
    K.say(p, st, tx, 'Δv = ve · ln(m₀ / mf)<br>' + P.S.map(function (s, i) { return X((i + 1) + '단: ', 'Stage ' + (i + 1) + ': ') + f(P.ve / 1000, 2) + ' × ln(' + tn(s.m0) + ' / ' + tn(s.mf) + ') = ' + f(s.dv / 1000, 2); }).join('<br>') + '<br>' + X('합계 ', 'Total ') + '<b>' + km(P.dv) + '</b>');
    $('r-v').innerHTML = K.vals([[X('방정식의 Δv(지금까지)', 'Ideal Δv so far'), km(S.ideal)], [X('− 중력 손실', '− gravity loss'), km(S.gl)], [X('− 공기 저항 손실', '− drag loss'), km(S.dl)], [X('= 엔진이 낸 실제 속도', '= actual speed gained'), km(S.ideal - S.gl - S.dl)], [X('가장 셌던 가속', 'Peak acceleration'), f(S.gmax, 1) + ' g'], [X('여기서의 탈출 속도', 'Escape speed here'), o.grav ? km(R.vesc(o.world, S.h)) : '0']]);
    graph();
  }

  /* ───────── 그림 ───────── */
  var x, stars = []; (function () { var r = 7, i; function q() { r = r * 16807 % 2147483647; return r / 2147483647; } for (i = 0; i < 130; i++) stars.push([q(), q(), .5 + q() * 1.3]); })();
  function mix(a, b, u) { u = Math.max(0, Math.min(1, u)); return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * u); }) + ')'; }
  function shape() { // 단마다 크기: 부피가 무게에 비례하도록 세제곱근
    var a = S.P.S.map(function (s) { return Math.cbrt(s.prop + s.dry); }), pw = Math.cbrt(o.pay) * 1.15, tot = a.reduce(function (t, w) { return t + w * 2.5 + w * .3; }, 0) + pw * 1.9, k = 330 / tot; return { w: a.map(function (w) { return w * k; }), p: pw * k };
  }
  function body(cx, bot, w, h, lvl, col) { // 연료 통이 들여다보이는 한 단. bot 은 통 바닥
    var g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, '#9aa4b8'); g.addColorStop(.35, '#fff'); g.addColorStop(1, '#8390aa');
    x.fillStyle = '#3a4258'; x.beginPath(); x.moveTo(cx - w * .16, bot); x.lineTo(cx + w * .16, bot); x.lineTo(cx + w * .27, bot + w * .3); x.lineTo(cx - w * .27, bot + w * .3); x.fill();
    x.fillStyle = g; x.beginPath(); x.roundRect(cx - w / 2, bot - h, w, h, [w * .08, w * .08, w * .05, w * .05]); x.fill();
    var a = cx - w * .3, b = w * .6, t = bot - h + w * .16, d = h - w * .32; x.fillStyle = '#1b2336'; x.beginPath(); x.roundRect(a, t, b, d, w * .2); x.fill(); x.save(); x.clip(); x.fillStyle = col; x.fillRect(a, t + d * (1 - lvl), b, d * lvl); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(a, t + d * (1 - lvl), b, 2); x.restore();
  }
  var FC = { solid: ['255,240,190', '255,150,60', '#c98b52'], kero: ['255,235,170', '255,120,30', '#e8973c'], meth: ['225,225,255', '120,110,255', '#8f86f0'], hyd: ['235,250,255', '110,190,255', '#74c4ee'] };
  function draw(dt) {
    var c = $('r-cv'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); var h = S.h, e = o.world, dark = !o.air || e === 'moon' ? 1 : Math.min(1, h / 6e4), g = x.createLinearGradient(0, 0, 0, H), T = e === 'mars' ? [[150, 96, 74], [222, 170, 130]] : [[38, 98, 170], [150, 200, 235]], N = [[4, 6, 14], [10, 15, 32]], i;
    g.addColorStop(0, mix(T[0], N[0], dark)); g.addColorStop(1, mix(T[1], N[1], dark * dark)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (dark > .3) { x.fillStyle = '#fff'; stars.forEach(function (s) { x.globalAlpha = (dark - .3) * 1.2 * (.4 + .4 * s[2] / 1.8); x.fillRect(s[0] * W, (s[1] * H + h * 2e-5) % H, s[2], s[2]); }); x.globalAlpha = 1; }
    var s = Math.min(W / 420, H / 540), cx = W / 2 + 20 * s, base = H - 72 * s, col = e === 'mars' ? ['#a4573a', '#7d3c27'] : e === 'moon' ? ['#9a9ca3', '#6d6f78'] : ['#4f8a4c', '#2f5e38'];
    // 행성 가장자리(높이 올라가면 둥글게 보인다)
    if (h > 3e4) { var u = Math.min(1, (h - 3e4) / 1e5), rad = Math.max(W * .35, W * 2.4 * R.WORLD[e].R / (R.WORLD[e].R + h * 4)), ty = H - 60 * s * u * Math.min(1, 3e6 / (h + 1)) - 4; g = x.createRadialGradient(W / 2, ty + rad, rad * .97, W / 2, ty + rad, rad * 1.03); g.addColorStop(0, e === 'earth' ? '#2f6db4' : col[0]); g.addColorStop(.5, e === 'earth' ? '#9fd2f5' : col[0]); g.addColorStop(.52, e === 'moon' ? 'rgba(0,0,0,0)' : 'rgba(150,200,240,.4)'); g.addColorStop(1, 'rgba(120,180,240,0)'); x.fillStyle = g; x.beginPath(); x.arc(W / 2, ty + rad, rad * 1.03, 0, 7); x.fill(); }
    // 구름
    if (o.air && e === 'earth' && h < 14e3) for (i = 0; i < 6; i++) { var y = ((i * 173 + h * .25) % (H + 160)) - 80, xx = 190 + (i * 211 % 100) / 100 * (W - 190); /* 왼쪽 위 숫자를 가리지 않게 */ x.fillStyle = 'rgba(255,255,255,' + .55 * (1 - h / 14e3) + ')'; x.beginPath(); [[0, 0, 34], [28, -9, 26], [-28, 4, 22], [52, 5, 18]].forEach(function (q) { x.moveTo(xx + q[0] * s + q[2] * s, y + q[1] * s); x.arc(xx + q[0] * s, y + q[1] * s, q[2] * s, 0, 6.2832); }); x.fill(); }
    // 땅과 발사대
    var gy = base + 24 * s + h * 1.6 * s; if (gy < H + 400 * s) { x.fillStyle = '#5b6478'; x.fillRect(cx - 118 * s, gy - 372 * s, 14 * s, 372 * s); x.strokeStyle = '#7f8aa3'; x.lineWidth = 2 * s; x.beginPath(); for (i = 0; i < 12; i++) { x.moveTo(cx - 118 * s, gy - i * 31 * s); x.lineTo(cx - 104 * s, gy - (i + 1) * 31 * s); } x.stroke(); if (!on && !S.t) { x.fillStyle = '#5b6478'; x.fillRect(cx - 106 * s, gy - 250 * s, 66 * s, 6 * s); } x.fillStyle = col[1]; x.fillRect(0, gy + 8 * s, W, H + 400); x.fillStyle = col[0]; x.fillRect(0, gy + 8 * s, W, 9 * s); x.fillStyle = '#8b94a8'; x.fillRect(cx - 78 * s, gy, 156 * s, 10 * s); }
    // 로켓
    var F = shape(), burn = on && !S.done, bot = base, k, sh = burn && !still.matches ? Math.sin(tm * 60) * .8 : 0; x.save(); x.translate(cx + sh, 0); x.scale(s, s); var y0 = bot / s, ys = [];
    F.w.forEach(function (w) { ys.push(y0 - w * .3); y0 -= w * 2.8; });
    if (burn) { var w = F.w[S.i], L = w * (1.9 + .25 * Math.sin(tm * 47)) * (1 + dark * .5), q = FC[o.fuel], yb = ys[S.i] + w * .28; g = x.createLinearGradient(0, yb, 0, yb + L); g.addColorStop(0, 'rgba(' + q[0] + ',1)'); g.addColorStop(.35, 'rgba(' + q[1] + ',.85)'); g.addColorStop(1, 'rgba(' + q[1] + ',0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-w * .24, yb); x.quadraticCurveTo(-w * (.42 + dark * .4), yb + L * .45, 0, yb + L); x.quadraticCurveTo(w * (.42 + dark * .4), yb + L * .45, w * .24, yb); x.fill(); }
    for (k = S.i; k < F.w.length; k++) body(0, ys[k], F.w[k], F.w[k] * 2.5, S.done && k === S.i ? 0 : k === S.i ? S.left / S.P.S[k].prop : 1, FC[o.fuel][2]);
    var pt = y0, pw = F.p, bw = F.w[F.w.length - 1]; g = x.createLinearGradient(-pw / 2, 0, pw / 2, 0); g.addColorStop(0, '#c98220'); g.addColorStop(.35, '#ffd592'); g.addColorStop(1, '#a86512'); x.fillStyle = '#6b7690'; x.beginPath(); x.moveTo(-bw * .46, pt + 1); x.lineTo(-pw * .5, pt - pw * .25); x.lineTo(pw * .5, pt - pw * .25); x.lineTo(bw * .46, pt + 1); x.fill(); x.fillStyle = g; x.beginPath(); x.moveTo(-pw * .5, pt - pw * .25); x.lineTo(-pw * .5, pt - pw * .8); x.quadraticCurveTo(-pw * .42, pt - pw * 1.6, 0, pt - pw * 1.95); x.quadraticCurveTo(pw * .42, pt - pw * 1.6, pw * .5, pt - pw * .8); x.lineTo(pw * .5, pt - pw * .25); x.fill();
    // 이름표
    function tag(t, yy, w) { x.font = '500 13px ' + FONT; x.textAlign = 'left'; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(w / 2 + 3, yy); x.lineTo(62, yy); x.stroke(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 5; x.fillStyle = '#fff'; x.fillText(t, 67, yy + 4.5); x.shadowBlur = 0; }
    tag(X('짐 ', 'Payload ') + tn(o.pay) + ' t', pt - pw * .8, pw); for (k = S.i; k < F.w.length; k++) tag(X((k + 1) + '단 ', 'Stage ' + (k + 1) + ' ') + (k === S.i ? f((S.done ? 0 : S.left / S.P.S[k].prop) * 100, 0) + '%' : tn(S.P.S[k].prop) + ' t'), ys[k] - F.w[k] * 1.25, F.w[k]);
    // 버린 단
    junk.forEach(function (j) { j.t += dt; x.save(); x.globalAlpha = Math.max(0, 1 - j.t / 3); x.translate(-j.t * 26, ys[j.k] - F.w[j.k] * 1.2 + 45 * j.t + 60 * j.t * j.t); x.rotate(-j.t * .5); body(0, F.w[j.k] * 1.25, F.w[j.k], F.w[j.k] * 2.5, 0, '#000'); x.restore(); }); junk = junk.filter(function (j) { return j.t < 3; }); x.restore();
  }
  var last = 0, acc = 0;
  function tick(n) {
    requestAnimationFrame(tick); var dt = Math.min(.1, (n - last) / 1000 || 0); last = n; tm += dt;
    if (on) { var i0 = S.i, d0 = S.done, left = dt * sp; while (left > 1e-9) { var q = Math.min(1, left); R.step(S, q); left -= q; } for (; i0 < S.i; i0++) junk.push({ k: i0, t: 0 }); if (S.done && (S.t > S.end.t + 100 || S.v < 0 && S.h <= 0)) on = false; acc += dt; if (acc > .05 || S.done !== d0) { acc = 0; upd(); } }
    draw(dt);
  }
  K.lang(function (L) { document.title = X('로켓방정식 · 종합 학습용 시뮬레이션', 'Rocket equation · Learning simulations'); $('ttl').textContent = X('로켓방정식', 'Rocket equation'); $('beta').textContent = X('베타', 'Beta'); $('home').textContent = X('← 물리', '← Physics'); $('home').href = '../../?lang=' + L + '&f=physics'; build(); if (S) upd(); else reset(); });
  requestAnimationFrame(tick);
  window.__rk = function () { return S; }; // 점검용
})();
