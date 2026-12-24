/* 사이트 전용: 평행우주 시뮬에서 '생명 시뮬로 가져가기'(또는 '이 조건으로 항성/행성 생성')를 누르면 넘어온 값을 적용한다.
   생명 시뮬은 시작 화면(boot.js)에서 언어를 고른 뒤 engine → draw → ui 순서로 스크립트를 불러온다.
   ui(.en).js 가 저장된 설정(evo-life-sim-v2)을 읽기 직전에 값을 써 넣어야 하므로,
   ui 스크립트 태그가 문서에 붙는 순간(아직 실행 전, engine 은 이미 실행됨)을 지켜보다가 적용한다.
   life/index.html 의 boot.js 바로 앞에 연결한다.

   바꾸는 값
     항성: 질량·금속 함량·나이(플레어는 질량에 맞춰 자동). 수명은 우주 시뮬의 값을 그대로 쓴다(아래 '수명 덮어쓰기').
     행성: 궤도 반지름·질량·자전·조석 고정, 바다 비율, 위성 조석 세기, 그리고 표면 온도가 우주 시뮬과 같아지도록 CO₂(필요하면 메테인) 비율.
     기압·다른 기체·유전체·시뮬 설정은 이전에 쓰던 값(없으면 기본값)을 그대로 둔다.

   수명 덮어쓰기: 생명 시뮬은 별의 수명을 질량으로 계산(E.starBase)하는데, 우주 시뮬은 물리 법칙에 따라 수명이 달라진다.
   가져온 별의 질량과 정확히 같은 질량일 때만 E.starBase 의 수명(tau)을 우주 시뮬의 주계열 수명으로 바꾼다.
   (uni-life-star 에 남겨 다시 열어도 유지되고, 사용자가 질량을 바꾸면 저절로 원래 계산으로 돌아간다) */
(function () {
  'use strict';
  var IMPORT_KEY = 'uni-life-import', STAR_KEY = 'uni-life-star', SP_KEY = 'uni-life-species', LSK = 'evo-life-sim-v2';
  var d = null, ov = null, spo = null;
  try {
    var raw = localStorage.getItem(IMPORT_KEY); localStorage.removeItem(IMPORT_KEY);
    if (raw) d = JSON.parse(raw);
  } catch (e) { d = null; }
  if (d && (!d.st || !d.pl || Date.now() - (d.at || 0) > 10 * 60 * 1000)) d = null; // 10분 지난 요청은 무시
  if (d) {
    window.__UNI_IMPORT = d; // 안내 표시용 (life/site-overrides.js)
    ov = isFinite(d.st.tau) && d.st.tau > 0 ? { mass: d.st.mass, tau: d.st.tau, name: d.star || '' } : null;
    try { if (ov) localStorage.setItem(STAR_KEY, JSON.stringify(ov)); else localStorage.removeItem(STAR_KEY); } catch (e) {}
  } else {
    try { ov = JSON.parse(localStorage.getItem(STAR_KEY) || 'null'); } catch (e) { ov = null; }
  }
  if (!d) { try { spo = JSON.parse(localStorage.getItem(SP_KEY) || 'null'); } catch (e) { spo = null; } }
  if (!d && !ov && !spo) return;

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  function hookStar(E) {
    if (!ov || !E.starBase || E.starBase.__uni) return;
    var orig = E.starBase;
    var f = function (M) {
      var b = orig.apply(this, arguments);
      if (b && Math.abs(M - ov.mass) < 1e-9) b.tau = ov.tau;
      return b;
    };
    f.__uni = true;
    E.starBase = f;
  }

  /* ---------- 우주 시뮬의 종족 특징 → 생명 시뮬 형질(유전자) ----------
     우주 시뮬은 종족 특징을 행성 조건으로 정한다(중력·별빛·조석 고정·바다·기후, 문명이면 사회 구조·수명·성향).
     같은 조건을 받아(d.sp.k) 생명 시뮬 유전자의 실제 값으로 옮긴다. 값은 우주 시뮬의 설명 문장과 1:1로 대응한다. */
  // 별빛의 광자 수가 가장 많은 파장(≈ 3.67×10⁶ nm·K / T) 바로 위를 흡수하도록 광합성 색소를 맞춘다(지구: 5772 K → 약 680 nm)
  var pigFor = function (T) { return clamp(3.67e6 / (T || 5772) + 45, 400, 1050); };
  function producerGenes(k, o2) {
    var T = k.T || 288, aer = o2 > 1;
    return { photo: 0.9, chemo: 0.03, hetero: 0.07, oxygenic: aer ? 1 : 0, aerobic: aer ? 1 : 0, o2tol: aer ? 0.7 : 0.15,
      pigment: pigFor(k.starT), topt: clamp(T + 12, 240, 370), ttol: k.clim === 'mild' ? 20 : 26, depth: 0.12,
      radres: k.eye === 'uv' ? 0.75 : 0.45, nfix: 0.4, hgt: 0.4, saltopt: 35 };
  }
  // 생산자 후보: 얕은 물 광합성 → 광합성+화학합성(중간 깊이) → 열수구 화학합성. 얼음이 덮인 추운 행성 등에서는 앞쪽이 살아남지 못하므로
  // 생명 시뮬의 시드 시험(E.trySeed)으로 실제로 살아남는 첫 후보를 고른다.
  function producerCands(k, o2) {
    var a = producerGenes(k, o2), T = k.T || 288;
    var b = Object.assign({}, a, { photo: 0.3, chemo: 0.65, hetero: 0.05, depth: 0.6, topt: clamp(T + 25, 250, 370), ttol: 30 });
    var c = Object.assign({}, a, { photo: 0.05, chemo: 0.85, hetero: 0.1, depth: 0.8, pigment: 850, topt: clamp(Math.max(T + 40, 300), 250, 380), ttol: 25, dormancy: 0.5 });
    return [a, b, c];
  }
  function pickProducer(E, saved, k) {
    var cands = producerCands(k, saved.planet.o2), sim = Object.assign({ tick: 1e6, seeds: 12, start: 'auto', cap: 2200, impact: 0.4, events: 1, inter: 1, power: 1, autoSeed: 1, evo: 1, spec: 0.12, seed: 1 }, saved.sim || {}, { ch: '' });
    var best = null;
    for (var i = 0; i < cands.length; i++) {
      var g = genome(E, cands[i]), n = 0;
      try {
        var cfg = { star: saved.star, planet: saved.planet, sim: sim, genome: Array.from(g) };
        for (var sd = 1; sd <= 2 && !n; sd++) n = E.trySeed(cfg, sd, E.seedTicks(sim.tick || 1e6)).n;
      } catch (e) { n = 0; }
      if (n > 0) return g;
      if (!best) best = g;
    }
    return best;
  }
  function speciesGenes(k) {
    if (k.human) return { photo: 0, chemo: 0, hetero: 1, cell: 1, multicell: 0.95, size: 1.7, skeleton: 3, armor: 0.1, motility: 0.8, sensing: 0.9,
      neural: 0.95, thermo: 2, symmetry: 2, aerobic: 2, o2tol: 0.8, topt: 310, ttol: 20, habitat: 0.95, saltopt: 8, dryTol: 0.3, repro: 32,
      fecund: 1, parental: 0.95, maturity: 0.12, social: 0.85, aggress: 0.4, vasc: 2, growth: 0.35, storage: 0.4, radres: 0.4, depth: 0.05,
      hgt: 0, dormancy: 0.02, hue: 28, dispersal: 0.35, migrate: 0.15, symbio: 0.1, camo: 0.05, toxin: 0 };
    var T = k.T || 288, g = {
      cell: 1, multicell: 0.95, symmetry: 2, vasc: 2, neural: 0.95, aerobic: 2, o2tol: 0.8, hgt: 0, dormancy: 0.02, camo: 0.1, toxin: 0, mutrate: 1e-8, nfix: 0,
      // 중력: 강하면 작고 단단한 몸에 다리 여섯 개, 약하면 3 m 넘는 가늘고 긴 몸, 보통이면 직립 보행과 촉수
      size: k.grav === 'hi' ? 0.9 : k.grav === 'lo' ? 3.2 : 1.7, skeleton: 3, armor: k.grav === 'hi' ? 0.45 : 0.12,
      motility: k.grav === 'hi' ? 0.85 : k.grav === 'lo' ? 0.7 : 0.8,
      // 별빛: 붉은 별 → 적외선까지 보는 큰 눈, 뜨거운 별 → 자외선을 반사하는 은빛 피부, 태양형 → 엽록소 비슷한 색소의 피부(광합성 겸용)
      sensing: k.eye === 'ir' ? 0.95 : 0.88, radres: k.eye === 'uv' ? 0.85 : 0.4, hue: k.eye === 'ir' ? 270 : k.eye === 'uv' ? 205 : 110,
      photo: k.eye === 'vis' ? 0.3 : 0, chemo: 0, hetero: k.eye === 'vis' ? 0.7 : 1, oxygenic: k.eye === 'vis' ? 1 : 0, pigment: pigFor(k.starT),
      // 기후: 추우면 두꺼운 지방층과 느린 대사, 더우면 열을 식히는 넓은 막과 빠른 대사, 온화하면 잡식성 대사
      thermo: k.clim === 'hot' ? 1 : 2, growth: k.clim === 'cold' ? 0.25 : k.clim === 'hot' ? 0.65 : 0.4, storage: k.clim === 'cold' ? 0.8 : 0.35,
      topt: clamp(T + 22, k.nh3 ? 230 : 262, 330), ttol: k.nh3 ? 32 : k.clim === 'mild' ? 20 : 27,
      // 바다에서 기원한 반수생 종(전기 신호로 의사소통) / 육상 종
      habitat: k.aqua ? 0.5 : 0.95, depth: 0.05, saltopt: k.aqua ? 30 : 8, dryTol: k.aqua ? 0.1 : 0.35,
      migrate: k.tidal ? 0.05 : 0.15, dispersal: 0.3 };
    if (k.aqua) g.sensing = 0.95;
    // 사회 구조: 벌집형 분업 · 작은 무리의 개체주의 · 모계 씨족 · 화학 신호로 생각을 나누는 집단지성
    var S = { hive: [0.95, 60, 0.5, 0.1], indiv: [0.5, 2, 0.85, 0.1], matri: [0.8, 2, 0.95, 0.15], mind: [1, 4, 0.7, 0.5] }[k.soc] || [0.75, 2, 0.9, 0.15];
    g.social = S[0]; g.fecund = S[1]; g.parental = S[2]; g.symbio = S[3];
    g.repro = 32 | (k.aqua ? 16 : 0); // 체내수정(+ 반수생이면 체외수정)
    // 평균 수명이 길수록 늦게 성숙한다(세대가 길다)
    var life = k.life || (k.human ? 73 : 80);
    g.maturity = clamp(0.3 - 0.3 * Math.log10(life / 20), 0.03, 0.4);
    // 문명의 성향 → 포식성
    g.aggress = { peace: 0.2, expand: 0.6, hermit: 0.25, trade: 0.3, science: 0.3, faith: 0.4, home: 0.35 }[k.att] || 0.35;
    return g;
  }
  var genome = function (E, v) { var b = {}; (E.GENES || []).forEach(function (g) { b[g.k] = g.def; }); for (var x in v) b[x] = v[x]; return E.genomeFromReal(b); };

  /* 종이 혼자 시작하면 먹이가 없어 곧바로 굶어 죽는다(생명 시뮬의 섭취형 생물은 다른 생물을 먹어야 함).
     그래서 가져온 종이 첫 유전체로 설정돼 있으면(유전체를 바꾸지 않았으면) 시작할 때 그 행성의 1차 생산자(광합성 미생물)를 먼저 심고,
     생산자가 충분히 퍼지면(개체군 수가 상한의 35%) 가장 큰 생산자 개체군 절반을 가져온 종으로 바꿔 '도착'시킨다. */
  function hookSpecies(E) {
    if (!spo || !E.init || E.init.__uni) return;
    var oInit = E.init, oStep = E.step;
    var dnaOf = function (g) { try { return E.toDNA(g); } catch (e) { return ''; } };
    var EN = E.LANG === 'en';
    var dropLast = function (s) { var ev = s.events[s.events.length - 1]; if (ev && /^\[(유전자 조작|Genetic engineering)\]/.test(ev.text)) { s.events.pop(); var i = s.newEv.indexOf(ev); if (i >= 0) s.newEv.splice(i, 1); } };
    var fi = function (cfg, opts) {
      var on = false;
      try { on = !!(spo && !(opts && opts.noLife) && cfg && cfg.genome && dnaOf(cfg.genome) === spo.dna); } catch (e) {}
      if (!on) return oInit.apply(this, arguments);
      // 시작 자리도 생산자에 맞게 고르도록, 첫 유전체를 생산자로 바꿔 시작한다(설정 자체는 그대로)
      var c2 = Object.assign({}, cfg, { genome: Array.from(E.fromDNA(spo.prod)) });
      var s = oInit.call(this, c2, opts);
      try { if (s.species[0]) E.rename(s, 0, EN ? 'Primordial producer' : '원시 생산자'); s._uniSp = { g: E.fromDNA(spo.dna), name: spo.name || '' }; } catch (e) {}
      return s;
    };
    fi.__uni = true; E.init = fi;
    E.step = function (s) {
      var r = oStep.apply(this, arguments);
      var u = s && s._uniSp;
      if (u) u.n = (u.n || 0) + 1;
      var cap = (s.cfg && s.cfg.sim && s.cfg.sim.cap) || 2200;
      // 생산자가 상한의 35%까지 퍼지면, 늦어도 150단계가 지나 생산자 개체군이 80개 이상이면 도착
      if (u && !u.done && (s.agents.length >= Math.max(300, cap * 0.35) || (u.n >= 150 && s.agents.length >= 80))) {
        u.done = true;
        try {
          var cnt = {}; s.agents.forEach(function (a) { cnt[a.sp] = (cnt[a.sp] || 0) + 1; });
          var big = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; })[0];
          var t = E.editSpecies(s, +big, u.g, 'split');
          if (t) {
            dropLast(s);
            // 생산자는 물에 사니, 육상 종이면 해안의 뭍(없으면 아무 뭍)으로 옮겨 놓는다
            try {
              var C = s.cell, hab = E.decode(u.g).habitat;
              if (C && hab > 0.6) {
                var land = [], coast = [];
                for (var c = 0; c < C.ocean.length; c++) if (!C.ocean[c]) { land.push(c); if (C.coast && C.coast[c]) coast.push(c); }
                var pool = coast.length ? coast : land;
                if (pool.length) s.agents.forEach(function (a) { if (a.sp === t.id && C.ocean[a.c]) a.c = pool[Math.floor(s.rng() * pool.length)]; });
              }
            } catch (e) {}
            if (u.name) E.rename(s, t.id, u.name);
            E.logEv(s, 'birth', EN ? 'Arrival from the universe sim — ' + (u.name || 'the imported species') + ' settles on top of the producers (' + cnt[big] / 2 + ' populations)'
              : '우주 시뮬에서 온 종 도착 — ' + (u.name || '가져온 종') + ' 개체군 ' + Math.floor(cnt[big] / 2) + '개가 1차 생산자 위에 자리 잡음');
          }
        } catch (e) {}
      }
      return r;
    };
  }

  // 표면 온도를 우주 시뮬의 값에 맞추는 CO₂ 비율(%)을 찾는다. 생명 시뮬의 전 지구 기후 식(E.globalClimate)을 그대로 쓴다.
  // CO₂는 광합성 재료이기도 해서 0.03%(산업화 이전 지구 수준) 밑으로는 내리지 않고, 그래도 더우면 메테인을 줄인다.
  var CO2_MIN = 0.03;
  function fitCO2(E, cfg, Tgoal) {
    if (!E.globalClimate || !E.starAt || !isFinite(Tgoal)) return null;
    var pl = cfg.planet, P = +pl.pres || 1, ch4 = +pl.ch4 || 0, o2 = +pl.o2 || 0;
    var star = E.starAt(E.starBase(cfg.star.mass, +cfg.star.metal || 0), cfg.star.age0), S = star.L / (pl.a * pl.a), pb = E.planetBasic(pl);
    var Ts = function (co2, m) {
      return E.globalClimate({ S: S, P: P, pCO2: P * co2 / 100, pCH4: P * m / 100, pH2O: 0, cloud: pl.cloud == null ? 0.6 : +pl.cloud,
        ocean: clamp((pl.ocean == null ? 71 : +pl.ocean) / 100, 0, 1), ecc: +pl.ecc || 0, tilt: +pl.tilt || 0,
        lock: pl.lock > 0.5, rot: +pl.rot || 24, g: pb.g, R: pb.R, Tstar: star.T, Porb: Math.sqrt(Math.pow(pl.a, 3) / cfg.star.mass) * 8766 }).Ts;
    };
    var bis = function (lo, hi, fn) { for (var i = 0; i < 22; i++) { var m = (lo + hi) / 2; if (fn(m) < Tgoal) lo = m; else hi = m; } return (lo + hi) / 2; };
    var cMin = Math.log(CO2_MIN), cMax = Math.log(Math.max(CO2_MIN, Math.min(100, 100 - ch4 - o2)));
    var tLo = Ts(CO2_MIN, ch4), tHi = Ts(Math.exp(cMax), ch4), res;
    if (Tgoal >= tHi) res = { co2: Math.exp(cMax), ch4: ch4, T: tHi, miss: 'cold' };
    else if (Tgoal > tLo) { var c = Math.exp(bis(cMin, cMax, function (x) { return Ts(Math.exp(x), ch4); })); res = { co2: c, ch4: ch4, T: Ts(c, ch4), miss: '' }; }
    else { // CO₂를 최소로 해도 더움 → 메테인을 줄인다
      var t0 = Ts(CO2_MIN, 0);
      if (Tgoal <= t0) res = { co2: CO2_MIN, ch4: 0, T: t0, miss: 'hot' };
      else { var mm = bis(0, ch4, function (x) { return Ts(CO2_MIN, x); }); res = { co2: CO2_MIN, ch4: mm, T: Ts(CO2_MIN, mm), miss: '' }; }
    }
    res.co2 = +res.co2.toPrecision(3); res.ch4 = +res.ch4.toPrecision(3);
    return res;
  }

  function apply() {
    var E = window.EVO; if (!E) return false;
    hookStar(E);
    if (!d) { hookSpecies(E); return true; }
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LSK) || 'null'); } catch (e) {}
    var ok = false;
    try { ok = !!(saved && saved.star && saved.planet && saved.sim && E.fromDNA(saved.dna)); } catch (e) {}
    if (!ok) {
      var base = {}; (E.GENES || []).forEach(function (g) { base[g.k] = g.def; });
      var dna; try { dna = E.toDNA(E.genomeFromReal(base)); } catch (e) { return false; }
      saved = { star: {}, planet: {}, sim: {}, dna: dna };
    }
    // 처음 쓰는 사람: 기압·기체 등은 생명 시뮬의 기본값('원시 지구형', 산소 없는 초기 대기)에서 시작한다
    var P0 = { ecc: 0.017, tilt: 23.4, ocean: 82, grow: 0, salinity: 35, ph: 7, pres: 1, co2: 6, ch4: 0.12, o2: 0, mag: 1, volc: 1.5, cloud: 0.6, moon: 1, iron: 50, phos: 2 };
    for (var k in P0) if (saved.planet[k] == null) saved.planet[k] = P0[k];
    saved.star.mass = d.st.mass; saved.star.age0 = d.st.age0; saved.star.metal = d.st.metal;
    try { saved.star.flare = E.flareAuto(d.st.mass); } catch (e) {}
    var pl = saved.planet;
    pl.a = d.pl.a; pl.mass = d.pl.mass; pl.rot = d.pl.rot; pl.lock = d.pl.lock;
    if (d.pl.ocean != null) pl.ocean = clamp(d.pl.ocean, 0, 100);
    if (d.pl.moon != null) pl.moon = d.pl.moon;
    if (d.pl.lock) pl.tilt = Math.min(+pl.tilt || 0, 5); // 조석 고정 행성은 자전축이 거의 서 있다
    // 지적 생명(호기성 대형 동물)이 사는 행성은 산소가 풍부한 대기여야 한다: 산소 21%(지구 수준)
    if (d.life && d.life.level >= 2) pl.o2 = Math.max(+pl.o2 || 0, 21);
    if (d.pl.T != null) {
      var fit = null; try { fit = fitCO2(E, saved, d.pl.T); } catch (e) {}
      if (fit) { pl.co2 = fit.co2; pl.ch4 = fit.ch4; d.fit = fit; }
      // 그 기온이 오래 이어지려면 화산이 얼마나 세야 하는지 거꾸로 셈해 넣는다(탄소 순환: 화산의 CO₂ = 풍화)
      try { var v0 = E.volcFor(E.init({ star: saved.star, planet: pl, sim: { tick: 1e6, seeds: 0, start: 'auto', cap: 500, evo: 1, spec: 0.12, seed: 1 }, genome: E.fromDNA(saved.dna) })); if (v0 > 0) pl.volc = clamp(+v0.toPrecision(2), 0.05, 3); } catch (e) {}
    }
    saved.sim.ch = ''; // 도전 과제는 항성·행성을 고정하므로 자유 실험 모드로
    // 첫 생명: 지적 생명이 사는 행성이면 그 종족(형질을 옮긴 유전체), 미생물만 사는 행성이면 그 행성에 맞춘 원시 미생물
    var k = d.sp && d.sp.k;
    try {
      if (k && (d.life && d.life.level >= 2 || k.human)) {
        var gs = genome(E, speciesGenes(k)), gp = pickProducer(E, saved, k);
        saved.dna = E.toDNA(gs);
        spo = { dna: saved.dna, prod: E.toDNA(gp), name: d.sp.name || '' };
        d.spInfo = { name: d.sp.name, desc: E.describe ? E.describe(E.decode(gs)) : '', lines: d.sp.lines || [] };
      } else {
        if (k) saved.dna = E.toDNA(pickProducer(E, saved, k));
        spo = null;
      }
      if (spo) localStorage.setItem(SP_KEY, JSON.stringify(spo)); else localStorage.removeItem(SP_KEY);
    } catch (e) {}
    hookSpecies(E);
    try { localStorage.setItem(LSK, JSON.stringify(saved)); } catch (e) { return false; }
    d.applied = true;
    return true;
  }

  var done = false;
  window.__uniApply = function () { if (done) return; done = true; apply(); };
  var isUi = function (n) { return n && n.tagName === 'SCRIPT' && /(^|\/)ui(\.en)?\.js(\?|$)/.test(n.getAttribute('src') || ''); };
  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var add = list[i].addedNodes;
      for (var j = 0; j < add.length; j++) if (isUi(add[j])) { mo.disconnect(); window.__uniApply(); return; }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  // 한 파일 오프라인판: ui 코드가 <script type="text/plain" id="src-ui.js"> 에 들어 있고 붙이는 즉시 실행되므로,
  // 그 코드 맨 앞에 적용 호출을 붙여 둔다.
  var prefix = function () {
    ['src-ui.js', 'src-ui.en.js'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.textContent.indexOf('__uniApply') >= 0) return;
      var t = el.textContent, k = t.indexOf("'use strict';"), at = k >= 0 && k < 400 ? k + 13 : 0; // 'use strict' 지시문은 맨 앞에 남긴다
      el.textContent = t.slice(0, at) + 'window.__uniApply&&window.__uniApply();' + t.slice(at);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prefix); else prefix();
})();
