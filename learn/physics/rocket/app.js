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
  function reset() { S = R.start(o); on = false; junk = []; puffs = []; upd(); }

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
  var x, E = window.SCENE, puffs = [], emit = 0;
  function shape() { // 단마다 크기: 부피가 무게에 비례하도록 세제곱근
    var a = S.P.S.map(function (s) { return Math.cbrt(s.prop + s.dry); }), pw = Math.cbrt(o.pay) * 1.15, tot = a.reduce(function (t, w) { return t + w * 2.5 + w * .3; }, 0) + pw * 1.9, k = 330 / tot; return { w: a.map(function (w) { return w * k; }), p: pw * k };
  }
  function metal(w, a, m, b) { var g = x.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, a); g.addColorStop(.18, m); g.addColorStop(.34, '#ffffff'); g.addColorStop(.55, m); g.addColorStop(.85, a); g.addColorStop(1, b); return g; }
  function body(cx, bot, w, h, lvl, col, fin) { // 연료 통이 들여다보이는 한 단. bot 은 통 바닥
    x.save(); x.translate(cx, 0); var i, g, bell = function (q, r) { x.fillStyle = (g = x.createLinearGradient(q - r, 0, q + r, 0), g.addColorStop(0, '#171b26'), g.addColorStop(.35, '#8d95a8'), g.addColorStop(.6, '#434a5c'), g.addColorStop(1, '#12151e'), g); x.beginPath(); x.moveTo(q - r * .5, bot - 1); x.bezierCurveTo(q - r * .55, bot + w * .1, q - r, bot + w * .16, q - r, bot + w * .29); x.lineTo(q + r, bot + w * .29); x.bezierCurveTo(q + r, bot + w * .16, q + r * .55, bot + w * .1, q + r * .5, bot - 1); x.fill(); x.fillStyle = 'rgba(255,170,90,.35)'; x.fillRect(q - r, bot + w * .27, 2 * r, w * .02); };
    if (fin) { bell(-w * .27, w * .14); bell(w * .27, w * .14); bell(0, w * .16); [-1, 1].forEach(function (d) { x.fillStyle = d < 0 ? '#c9d0dd' : '#6c7690'; x.beginPath(); x.moveTo(d * w * .49, bot - w * .75); x.lineTo(d * w * .82, bot - w * .08); x.lineTo(d * w * .82, bot + w * .1); x.lineTo(d * w * .49, bot - w * .06); x.fill(); x.fillStyle = '#c8402f'; x.beginPath(); x.moveTo(d * w * .74, bot - w * .24); x.lineTo(d * w * .82, bot - w * .08); x.lineTo(d * w * .82, bot + w * .1); x.lineTo(d * w * .74, bot + w * .06); x.fill(); }); } else bell(0, w * .26);
    x.fillStyle = metal(w, '#8f99ad', '#e3e8f0', '#5f6980'); x.beginPath(); x.roundRect(-w / 2, bot - h, w, h, [w * .06, w * .06, w * .03, w * .03]); x.fill();
    x.fillStyle = 'rgba(20,28,48,.8)'; x.fillRect(-w / 2, bot - w * .1, w, w * .1); x.fillRect(-w / 2, bot - h + w * .02, w, w * .05); x.fillStyle = metal(w, '#8c2a1e', '#d84c38', '#6b1c13'); x.fillRect(-w / 2, bot - h + w * .09, w, w * .035); // 단 사이의 띠
    x.strokeStyle = 'rgba(40,52,80,.28)'; x.lineWidth = .7; for (i = 1; i < 5; i++) { var yy = bot - h * i / 5; x.beginPath(); x.moveTo(-w / 2, yy); x.lineTo(w / 2, yy); x.stroke(); }
    var a = -w * .3, b = w * .6, t = bot - h + w * .18, d = h - w * .36, ly = t + d * (1 - lvl); x.fillStyle = '#0d1322'; x.beginPath(); x.roundRect(a - 1.5, t - 1.5, b + 3, d + 3, w * .22); x.fill(); x.beginPath(); x.roundRect(a, t, b, d, w * .2); x.save(); x.clip(); x.fillStyle = '#1b2438'; x.fillRect(a, t, b, d); x.fillStyle = col; x.fillRect(a, ly, b, d * lvl + 1);
    g = x.createLinearGradient(a, 0, a + b, 0); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.28, 'rgba(255,255,255,.34)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = g; x.fillRect(a, t, b, d); if (lvl > 0) { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(0, ly, b / 2, w * .035, 0, 0, 7); x.fill(); } x.restore(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.roundRect(a + b * .12, t + w * .12, b * .09, d - w * .24, 3); x.fill(); x.restore();
  }
  function smoke(i) { return E.keep('smk' + i, function () { return E.pixels(96, 96, function (u, v) { var a = u / 48 - 1, b = v / 48 - 1, r = Math.hypot(a, b), n = E.fbm(u / 18 + i * 9, v / 18 + i * 5, 4), k = E.step(1, .25, r + (n - .5) * .9), l = 175 + 80 * E.step(.9, -.9, b + a * .5) * (.6 + n * .6); return [Math.min(255, l), Math.min(255, l), Math.min(255, l * 1.02), 255 * k]; }); }); }
  var FC = { solid: ['255,240,190', '255,150,60', '#c98b52'], kero: ['255,235,170', '255,120,30', '#e8973c'], meth: ['225,225,255', '120,110,255', '#8f86f0'], hyd: ['235,250,255', '110,190,255', '#74c4ee'] };
  /* 하늘, 먼 산, 별은 높이에 따라 섞는다. dark 0 = 땅 위의 낮, 1 = 우주 */
  function planet(W, H, h, s, col) { // 높이 오르면 둥근 가장자리와 구름 낀 표면이 보인다
    var e = o.world, u = Math.min(1, (h - 2e4) / 9e4), rad = Math.max(W * .35, W * 2.4 * R.WORLD[e].R / (R.WORLD[e].R + h * 4)), ty = H - 74 * s * u * Math.min(1, 3e6 / (h + 1)) - 4, cy = ty + rad, cx = W / 2, g, k, A = e === 'earth' ? [110, 185, 255] : [235, 170, 120];
    x.save(); x.globalAlpha = u; if (e !== 'moon') { g = x.createRadialGradient(cx, cy, rad * .985, cx, cy, rad + 46 * s); g.addColorStop(0, E.rgb(A, .95)); g.addColorStop(.3, E.rgb(A, .4)); g.addColorStop(1, E.rgb(A, 0)); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad + 46 * s, 0, 7); x.fill(); }
    x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.clip(); var tx = E.ground(e), tw = 1500 * s, th = tw * 220 / 1024, sh = (S.t * 1.4 * s) % tw; for (k = -1; k < W / tw + 1; k++) for (var n = 0; n < 2; n++) x.drawImage(tx, k * tw - sh + n * 311, ty - 20 + n * th, tw + 1, th + 1);
    if (e === 'earth') { x.globalAlpha = u * .75; for (k = 0; k < 9; k++) { var q = ((k * 397 * s - S.t * 2.1 * s) % (W + 340 * s) + W + 340 * s) % (W + 340 * s) - 300 * s; x.drawImage(E.cloud(k % 3), q, ty + (6 + k * 37 % 60) * s, 250 * s, 52 * s); } x.globalAlpha = u; }
    g = x.createLinearGradient(0, ty, 0, H + 10); g.addColorStop(0, e === 'moon' ? 'rgba(255,255,255,.25)' : E.rgb(A, .5)); g.addColorStop(.35, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,4,20,.35)'); x.fillStyle = g; x.fillRect(0, ty - 10, W, H); x.restore();
  }
  function tower(cx, gy, s, col, W, H) { var e = o.world, i, g = x.createLinearGradient(0, gy + 8 * s, 0, gy + 130 * s), q = e === 'earth' ? ['#6aa84f', '#2c5a2f'] : e === 'mars' ? ['#b0613f', '#5f2d1c'] : ['#a3a4a8', '#56575c']; g.addColorStop(0, q[0]); g.addColorStop(1, q[1]); x.fillStyle = g; x.fillRect(0, gy + 8 * s, W, H + 400); g = x.createLinearGradient(0, gy, 0, gy + 15 * s); g.addColorStop(0, '#c3cad6'); g.addColorStop(1, '#5f6879'); x.fillStyle = g; x.beginPath(); x.moveTo(cx - 128 * s, gy + 14 * s); x.lineTo(cx - 116 * s, gy); x.lineTo(cx + 78 * s, gy); x.lineTo(cx + 90 * s, gy + 14 * s); x.fill();
    for (i = 0; i < 70; i++) { var px = (i * 197.3) % W, py = gy + (20 + (i * 53) % 60) * s; x.fillStyle = e === 'earth' ? 'rgba(20,60,25,.35)' : 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(px, py, (4 + i % 5 * 2) * s, 1.8 * s, 0, 0, 7); x.fill(); }
    var a = cx - 120 * s, b = cx - 102 * s, t = gy - 380 * s; x.lineWidth = 3 * s; x.strokeStyle = '#8d3325'; x.beginPath(); x.moveTo(b, gy); x.lineTo(b, t); x.stroke(); x.strokeStyle = '#d3543e'; x.beginPath(); x.moveTo(a, gy); x.lineTo(a, t); x.stroke(); x.strokeStyle = '#b9452f'; x.lineWidth = 1.5 * s; x.beginPath(); for (i = 0; i < 19; i++) { var y = gy - i * 20 * s; x.moveTo(a, y); x.lineTo(b, y); x.lineTo(a, y - 20 * s); x.lineTo(b, y - 20 * s); x.lineTo(a, y); } x.stroke(); x.fillStyle = '#ffd35c'; x.beginPath(); x.arc((a + b) / 2, t - 5 * s, 2.6 * s, 0, 7); x.fill(); E.glow(x, (a + b) / 2, t - 5 * s, 16 * s, [255, 90, 60], .5 + .4 * Math.sin(tm * 4));
    var op = S.t || on ? Math.min(1, S.t / 2) : 0; [250, 120].forEach(function (v) { x.save(); x.translate(b, gy - v * s); x.rotate(-op * 1.1); x.fillStyle = '#8b2f22'; x.fillRect(0, 0, 62 * s, 6 * s); x.fillStyle = '#e06a50'; x.fillRect(0, 0, 62 * s, 2 * s); x.restore(); }); }
  function draw(dt) {
    var z = E.fit($('r-cv')); if (!z) return; x = z.x; var W = z.W, H = z.H, h = S.h, e = o.world, dark = !o.air || e === 'moon' ? 1 : Math.min(1, h / 6e4), T = e === 'mars' ? [[126, 74, 52], [233, 189, 146]] : [[34, 98, 180], [190, 222, 240]], N = [[3, 5, 13], [10, 15, 34]], g = x.createLinearGradient(0, 0, 0, H), i, k;
    g.addColorStop(0, E.rgb(E.mix(T[0], N[0], dark), 1)); g.addColorStop(1, E.rgb(E.mix(T[1], N[1], dark * dark), 1)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (dark > .25) { x.save(); x.translate(0, Math.min(60, h * 2e-5) - 60); E.stars(x, W, H + 60, (dark - .25) * 1.33); x.restore(); }
    var s = Math.min(W / 420, H / 540), cx = W / 2 + 20 * s, base = H - (72 + (still.matches ? 0 : 62 * E.step(0, 7, S.t))) * s, col = 0, sx = W * .16, sy = H * .34; E.glow(x, sx, sy, 190 * s, dark > .9 ? [255, 255, 255] : [255, 246, 214], .7); x.fillStyle = '#fffdf2'; x.beginPath(); x.arc(sx, sy, 11 * s, 0, 7); x.fill();
    if (e === 'moon') { k = 74 * s; x.drawImage(E.globe('earth', 220), W - k * 1.5, H * .5, k, k); }
    if (h > 2e4) planet(W, H, h, s, col);
    // 구름: 먼 것은 느리고 작게, 가까운 것은 빠르고 크게
    if (o.air && e === 'earth' && h < 14e3) for (i = 0; i < 8; i++) { var dp = .5 + (i % 4) * .22, cw = 250 * s * dp, y = ((i * 173 + h * .22 * dp) % (H + 260 * s)) - 180 * s; x.globalAlpha = (.5 + .12 * (i % 4)) * (1 - h / 14e3); x.drawImage(E.cloud(i % 3), (i * 211 % 100) / 100 * (W + 60 * s) - 90 * s, y, cw, cw / 2); } x.globalAlpha = 1;
    // 땅과 발사대
    var gy = base + 24 * s + h * 1.6 * s; if (gy < H + 400 * s) { var R1 = e === 'mars' ? ['#b8795a', '#97573c'] : e === 'moon' ? ['#6a6b71', '#85868b'] : ['#8fb4cb', '#5f8f78']; E.ridge(x, W, H + 400, gy - 30 * s, 76 * s, 190 * s, 4, R1[0]); E.ridge(x, W, H + 400, gy - 6 * s, 44 * s, 120 * s, 13, R1[1]); tower(cx, gy, s, col, W, H); }
    // 로켓
    var F = shape(), burn = on && !S.done, bot = base, sh = burn && !still.matches ? Math.sin(tm * 60) * .8 : 0, y0 = bot / s, ys = []; F.w.forEach(function (w) { ys.push(y0 - w * .3); y0 -= w * 2.8; });
    // 연기(공기가 있을 때)와 먼지
    var thick = o.air && e !== 'moon' ? Math.max(0, 1 - h / 3e4) : 0, near = h < 120; if (burn && !still.matches && (thick > 0 || near)) { emit += dt * 46; while (emit > 1 && puffs.length < 150) { emit--; k = F.w[S.i]; puffs.push({ x: (Math.random() - .5) * k * .5, y: ys[S.i] + k * .5, vx: (Math.random() - .5) * 26, vy: 210 + Math.random() * 90, r: k * (.3 + Math.random() * .25), t: 0, l: 1.5 + Math.random() * 1.3, i: Math.random() * 3 | 0, a: Math.random() * 6 }); } emit %= 1; }
    var fl = gy / s + 4; puffs.forEach(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > fl) { p.y = fl - Math.random() * 3; if (p.vy > 0) { p.vx = (p.x < 0 ? -1 : 1) * (70 + Math.random() * 190); p.vy = -8 - Math.random() * 22; } } else if (p.vy < 0) p.vx *= 1 - dt * .9; p.r += dt * 26; var u = p.t / p.l; if (u >= 1) return; x.save(); x.translate(cx + p.x * s, p.y * s); x.rotate(p.a + p.t * .4); x.globalAlpha = (near ? Math.max(.5, thick) : thick) * .62 * Math.min(1, p.t * 9) * (1 - u); var r = p.r * s; x.drawImage(smoke(p.i), -r, -r, 2 * r, 2 * r); x.restore(); }); puffs = puffs.filter(function (p) { return p.t < p.l; });
    x.save(); x.translate(cx + sh, 0); x.scale(s, s);
    if (burn) { var w = F.w[S.i], L = w * (2.1 + .22 * Math.sin(tm * 47) + .12 * Math.sin(tm * 83)) * (1 + dark * .6), q = FC[o.fuel], yb = ys[S.i] + w * .28, n = S.i ? [0] : [-w * .27, w * .27, 0], wide = .2 + dark * .5; E.glow(x, 0, yb + L * .25, w * 2.2, q[1].split(',').map(Number), .5);
      var plume = function (d, a, M, c, al) { g = x.createLinearGradient(0, yb, 0, yb + M); g.addColorStop(0, 'rgba(' + c + ',' + al + ')'); g.addColorStop(.5, 'rgba(' + c + ',' + al * .6 + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.beginPath(); x.moveTo(d - a, yb); x.bezierCurveTo(d - a * (1 + wide), yb + M * .3, d - a * .75, yb + M * .7, d * .5, yb + M); x.bezierCurveTo(d + a * .75, yb + M * .7, d + a * (1 + wide), yb + M * .3, d + a, yb); x.fill(); };
      plume(0, w * (S.i ? .27 : .44), L * 1.15, q[1], .95); x.globalCompositeOperation = 'lighter'; n.forEach(function (d) { plume(d, w * (n.length > 1 ? .13 : .2), L * .7, q[0], .7); plume(d, w * (n.length > 1 ? .07 : .11), L * .42, '255,255,255', .95);
        if (thick > .3) for (i = 1; i < 5; i++) { x.fillStyle = 'rgba(255,255,255,' + .4 / i * thick + ')'; x.beginPath(); x.ellipse(d, yb + L * .13 * i, w * .07, w * .035, 0, 0, 7); x.fill(); } }); x.globalCompositeOperation = 'source-over'; } // 마지막은 공기 속 배기가스의 충격파 마디
    for (k = S.i; k < F.w.length; k++) body(0, ys[k], F.w[k], F.w[k] * 2.5, S.done && k === S.i ? 0 : k === S.i ? S.left / S.P.S[k].prop : 1, FC[o.fuel][2], k === 0);
    var pt = y0, pw = F.p, bw = F.w[F.w.length - 1]; x.fillStyle = metal(bw, '#5a647c', '#a9b3c6', '#3d465c'); x.beginPath(); x.moveTo(-bw * .46, pt + 1); x.lineTo(-pw * .5, pt - pw * .25); x.lineTo(pw * .5, pt - pw * .25); x.lineTo(bw * .46, pt + 1); x.fill(); x.fillStyle = metal(pw, '#a8690f', '#f3b54a', '#7c4704'); x.beginPath(); x.moveTo(-pw * .5, pt - pw * .25); x.lineTo(-pw * .5, pt - pw * .8); x.quadraticCurveTo(-pw * .42, pt - pw * 1.6, 0, pt - pw * 1.95); x.quadraticCurveTo(pw * .42, pt - pw * 1.6, pw * .5, pt - pw * .8); x.lineTo(pw * .5, pt - pw * .25); x.fill(); x.strokeStyle = 'rgba(90,50,0,.45)'; x.lineWidth = .8; x.beginPath(); x.moveTo(0, pt - pw * .25); x.lineTo(0, pt - pw * 1.9); x.moveTo(-pw * .5, pt - pw * .8); x.lineTo(pw * .5, pt - pw * .8); x.stroke();
    // 이름표
    function tag(t, yy, w) { x.font = '500 13px ' + FONT; x.textAlign = 'left'; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(w / 2 + 3, yy); x.lineTo(62, yy); x.stroke(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 5; x.fillStyle = '#fff'; x.fillText(t, 67, yy + 4.5); x.shadowBlur = 0; }
    tag(X('짐 ', 'Payload ') + tn(o.pay) + ' t', pt - pw * .8, pw); for (k = S.i; k < F.w.length; k++) tag(X((k + 1) + '단 ', 'Stage ' + (k + 1) + ' ') + (k === S.i ? f((S.done ? 0 : S.left / S.P.S[k].prop) * 100, 0) + '%' : tn(S.P.S[k].prop) + ' t'), ys[k] - F.w[k] * 1.25, F.w[k]);
    // 버린 단
    junk.forEach(function (j) { j.t += dt; x.save(); x.globalAlpha = Math.max(0, 1 - j.t / 3); x.translate(-j.t * 26, ys[j.k] - F.w[j.k] * 1.2 + 45 * j.t + 60 * j.t * j.t); x.rotate(-j.t * .5); body(0, F.w[j.k] * 1.25, F.w[j.k], F.w[j.k] * 2.5, 0, '#000', j.k === 0); x.restore(); }); junk = junk.filter(function (j) { return j.t < 3; }); x.restore(); E.shade(x, W, H, .2);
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
