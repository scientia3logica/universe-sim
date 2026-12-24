/* 엔딩(행성 개척 성공 · 생명 멸종)과 기록 타임랩스
   - 시뮬이 도는 동안 장면을 조금씩 적어 둡니다: 지도(지형 그림 + 개체군 점), 생태계 분석, 계통(살아 있는 종), 문명 상태.
   - 문명이 다른 별로 이주하면 '행성을 성공적으로 일궈냈습니다' 창을 띄웁니다.
   - 기록 타임랩스: 화면을 2×2로 나눠 지도 · 기록 그래프 2개 · 생태계 · 문명를 시간 순서대로 다시 보여 줍니다.
   ui.js 가 window.EVO_UI 로 내부 함수를 빌려줍니다. */
(function () {
  'use strict';
  const EN = () => window.EVO_LANG === 'en';
  const T = (ko, en) => (EN() ? en : ko);
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const MAXF = 720;          // 저장하는 장면 수 상한(넘으면 절반으로 솎습니다)
  const TEX_GAP = 400;       // 지형 그림은 최소 이 간격(ms)마다만 새로 굽습니다

  let rec = null;
  function reset(S) {
    rec = { S, frames: [], every: 2, lastT: -1e9, lastTexAt: -1e9, tex: null, civKey: '', winShown: false, overRec: false, ended: false };
    syncHeadBtn();
  }

  /* ---------- 기록 ---------- */
  let texCv = null, smallCv = null;
  function bakeTex(S) {
    const D = window.DRAW;
    if (!texCv) { texCv = document.createElement('canvas'); smallCv = document.createElement('canvas'); smallCv.width = 384; smallCv.height = 192; }
    // 지도가 방금 구운 지형 그림이 있으면 그것을 씁니다(같은 768×384 그림을 두 번 굽지 않습니다)
    const L = D.lastTex, gap = TEX_GAP * (1 + ((window.EVO_PERF && window.EVO_PERF.lv) || 0));
    const U = window.EVO_UI, chip = U && U.S === S && U.mapShot ? U.mapShot(smallCv.width, smallCv.height) : null;
    const src = chip || (L && L.s === S && L.layer === 'terrain' && performance.now() - L.at < gap && L.cv.width ? L.cv : D.texture(S, 'terrain', texCv));
    const c = smallCv.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, smallCv.width, smallCv.height);
    const ref = { blob: null, bmp: null, cv: null };
    if (smallCv.toBlob) {
      smallCv.toBlob(b => { if (b) ref.blob = b; else ref.cv = copyCv(smallCv); }, 'image/jpeg', 0.82);
    } else ref.cv = copyCv(smallCv);
    return ref;
  }
  function copyCv(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
  const cloneObj = o => { if (!o || typeof o !== 'object') return o; const r = {}; for (const k in o) { const v = o[k]; r[k] = v && typeof v === 'object' && !Array.isArray(v) && !(ArrayBuffer.isView(v)) ? Object.assign({}, v) : v; } return r; };

  function capture(S, key) {
    const D = window.DRAW, E = window.EVO;
    const now = performance.now();
    if (!rec.tex || key || now - rec.lastTexAt > TEX_GAP * (1 + ((window.EVO_PERF && window.EVO_PERF.lv) || 0))) { rec.tex = bakeTex(S); rec.lastTexAt = now; }
    const A = S.agents, n = A.length, sw = S.W, sh = S.H;
    const pos = new Uint16Array(n * 2), col = new Uint8Array(n * 5);
    const many = (S.civs || []).length > 1; // 문명 빛: 아래 3비트 = 단계 + 1(0이면 없음), 위 비트 = 문명 색
    const hue = new Map();
    for (let i = 0; i < n; i++) {
      const a = A[i];
      const x = ((a.c % sw) + 0.15 + (a.jx || 0.5) * 0.7) / sw, y = (Math.floor(a.c / sw) + 0.15 + (a.jy || 0.5) * 0.7) / sh;
      pos[2 * i] = clamp(x, 0, 1) * 65535; pos[2 * i + 1] = clamp(y, 0, 1) * 65535;
      let c = hue.get(a.sp); if (!c) { c = D.agentRGB(a, S, 'species'); hue.set(a.sp, c); }
      const o = 5 * i;
      col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
      col[o + 3] = clamp(((a.ph && a.ph.ls != null ? a.ph.ls : -4) + 6) / 7.5, 0, 2.5) * 100;
      const cv = a.civ && S.civM && S.civM[a.civ]; col[o + 4] = cv && (cv.stage >= 1 || many) ? (cv.col << 3) | (cv.stage + 1) : 0;
    }
    const f = {
      t: S.t, y: S.years, key: !!key, tex: rec.tex, pos, col, dust: S.fx ? S.fx.dust || 0 : 0,
      eco: S.eco, reg: cloneObj(S.reg), flw: S.flw ? { lv: S.flw.lv.slice(), det: S.flw.det } : null, tip: cloneObj(S.tip), humMean: S.humMean, O2: S.atm.O2, oceanFrac: S.oceanFrac, n,
      Ts: S.clim.Ts, P: S.P,
      civ: S.civ ? Object.assign({}, S.civ, { log: S.civ.log.slice(-40), risk: Object.assign({}, S.civ.risk || {}) }) : null,
      civs: (S.civs || []).map(c => ({ id: c.id, col: c.col, name: c.name, stage: c.stage, pop: c.pop, block: c.block, parent: c.parent, parentName: c.parentName, lord: c.lord, sub: c.sub, taught: c.taught })),
      dip: Object.assign({}, ...Object.entries(S.dip || {}).map(([k, d]) => ({ [k]: Object.assign({}, d, { loss: Object.assign({}, d.loss) }) }))),
      civHist: S.civHist || null, civWin: S.civWin || null,
      alive: Int32Array.from(S.alive), spn: Int32Array.from(S.alive, id => S.species[id].n)
    };
    const prev = rec.frames[rec.frames.length - 1];
    if (prev && 'cand' in prev && rec.frames.length % 4 && !key) f.cand = prev.cand;
    else if (!S.civ && !S.civWin) {
      try { const c = E.civCandidate(S); f.cand = c ? { sp: Object.assign(Object.create(c.sp), { n: c.sp.n }), V: c.V, score: c.score } : null; } catch (e) { f.cand = null; }
    }
    rec.frames.push(f); rec.lastT = S.t;
    if (rec.frames.length > MAXF) {
      const fr = rec.frames, last = fr.length - 1;
      rec.frames = fr.filter((x, i) => x.key || i % 2 === 0 || i === last);
      rec.every *= 2;
    }
  }

  function after(S) {
    if (!S) return;
    if (!rec || rec.S !== S) reset(S);
    const civKey = S.civ ? S.civ.name + S.civ.stage + '|' + S.civ.collapses + '|' + S.civs.length : S.civWin ? 'win' : (S.civHist ? 'h' + S.civHist.length : '');
    const key = civKey !== rec.civKey; rec.civKey = civKey;
    const dt = S.civ ? Math.max(1, rec.every >> 3) : rec.every;
    if (S.t - rec.lastT >= dt || key || (S.over && !rec.overRec)) {
      if (S.over) rec.overRec = true;
      capture(S, key || !!S.over);
    }
    if (S.over && !rec.ended) { rec.ended = true; syncHeadBtn(); }
    maybeWin();
  }

  /* ---------- 성공 엔딩 ---------- */
  function maybeWin() {
    const U = window.EVO_UI; if (!U || !rec || rec.winShown) return;
    const S = U.S; if (!S || S !== rec.S || !S.civWin || S.over) return;
    if (U.tourI >= 0 || !$('sheetbg').hidden || S.pending || $('sim').hidden || $('tlv')) return;
    rec.winShown = true; rec.ended = true; syncHeadBtn();
    U.running = false;
    showWin();
  }
  setInterval(() => { try { maybeWin(); } catch (e) {} }, 600);

  function showWin() {
    const U = window.EVO_UI, E = window.EVO, S = U.S; if (!S) return;
    const w = S.civWin || {}; const esc = U.esc;
    const peakSp = S.hist.reduce((m, h) => Math.max(m, h.sp), 0);
    const nm = w.name || T('문명', 'The civilization');
    const html = `<div class="dectag" style="color:var(--acc)">${esc(T('성공', 'Success'))} · ${esc(E.fmtYears(w.y != null ? w.y : S.years))}</div>
      <h2 class="np tlwin">${esc(T('행성을 성공적으로 일궈냈습니다', 'You have successfully cultivated this planet'))}</h2>
      <p class="sdesc">${esc(EN() ? `${nm} reached another star and settled new worlds. Life born on this planet is now spreading into the galaxy.` : `${nm}이(가) 다른 별에 닿아 새 행성으로 이주했습니다. 이 행성에서 태어난 생명이 이제 은하로 퍼져 나갑니다.`)}</p>
      <dl class="kv" style="margin-top:6px"><dt>${esc(T('생명 탄생부터 이주까지', 'From the origin of life to migration'))}</dt><dd>${esc(E.fmtYears(w.y != null ? w.y : S.years))}</dd>
      <dt>${esc(T('출현한 종', 'Species that appeared'))}</dt><dd>${S.species.length}${T('종', '')}</dd><dt>${esc(T('동시에 살았던 최대 종 수', 'Most species alive at once'))}</dt><dd>${peakSp}${T('종', '')}</dd>
      <dt>${esc(T('점수 · 칭호', 'Score · title'))}</dt><dd>${S.score.toLocaleString()} · ${esc(E.rankOf(S.score))}</dd></dl>
      <div class="endbtns"><button class="btn" id="wTL">${esc(T('기록 타임랩스', 'Record timelapse'))}</button><button class="btn" id="wGo">${esc(T('시뮬레이션 계속하기', 'Continue simulation'))}</button><button class="btn pri" id="wNew">${esc(T('다른 환경으로 새 생명체 생성하기', 'Create new life in a different environment'))}</button></div>`;
    U.openSheet(html, sh => {
      const done = () => { U.unlockSheet(); U.closeSheet(); };
      sh.querySelector('#wTL').onclick = () => { done(); open(showWin); };
      sh.querySelector('#wGo').onclick = () => { done(); U.running = true; };
      sh.querySelector('#wNew').onclick = () => { done(); $('bSetup').click(); };
    }, true);
  }

  /* ---------- 위쪽 버튼(엔딩 뒤에만) ---------- */
  let headBtn = null;
  function syncHeadBtn() {
    if (!headBtn) {
      const r = $('bRestart'); if (!r || !r.parentNode) return;
      headBtn = document.createElement('button');
      headBtn.className = 'btn sm'; headBtn.id = 'bTL'; headBtn.type = 'button';
      headBtn.onclick = () => open(null);
      r.parentNode.insertBefore(headBtn, r.nextSibling);
    }
    headBtn.textContent = T('기록 타임랩스', 'Record timelapse');
    headBtn.hidden = !(rec && rec.ended);
  }

  /* ---------- 타임랩스 ---------- */
  const FIXED = [['_T', '표면 평균 기온', 'Mean surface temperature'], ['_A', '대기 — 산소 · CO₂ · 메탄', 'Atmosphere — O₂ · CO₂ · CH₄'], ['_N', '생물 — 개체군 수 · 종 수', 'Life — populations · species'], ['_F', '영양 방식 구성', 'Trophic make-up']];
  const LSK = 'evo-tl-ch';
  let chSel = ['_A', '_N'];
  try { const v = JSON.parse(localStorage.getItem(LSK) || 'null'); if (Array.isArray(v) && v.length === 2) chSel = v; } catch (e) {}
  let V = null; // 재생 상태

  function chartOpts(sel) {
    const U = window.EVO_UI, esc = U.esc;
    const gs = []; U.MET.forEach(m => { if (!gs.includes(m.g)) gs.push(m.g); });
    return `<optgroup label="${esc(T('기록 탭 그래프', 'Records tab charts'))}">${FIXED.map(([k, ko, en]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(T(ko, en))}</option>`).join('')}</optgroup>` +
      gs.map(g => `<optgroup label="${esc(g)}">${U.MET.filter(m => m.g === g).map(m => `<option value="${m.k}"${m.k === sel ? ' selected' : ''}>${esc(m.n)}</option>`).join('')}</optgroup>`).join('');
  }
  // 고른 그래프의 전체 계열(한 번만 계산) → 재생 중에는 앞부분만 잘라서 그립니다
  function chartModel(k, h) {
    const U = window.EVO_UI, fx = U.fx;
    const P = v => Math.max(1e-7, v);
    if (k === '_T') return { kind: 'line', s: [{ d: h.map(r => [r.y, r.T - 273.15]), c: '#ffd27a' }], o: { fmt: v => fx(v, 0) + '°' } };
    if (k === '_A') return { kind: 'line', s: [{ d: h.map(r => [r.y, P(r.O2)]), c: '#6cc6ff' }, { d: h.map(r => [r.y, P(r.CO2)]), c: '#ffb36b' }, { d: h.map(r => [r.y, P(r.CH4)]), c: '#c9a7ff' }], o: { log: 1, fmt: v => U.fmtP(v) } };
    if (k === '_N') return { kind: 'line', s: [{ d: h.map(r => [r.y, r.n]), c: '#4fe3b0' }, { d: h.map(r => [r.y, r.sp]), c: '#ff86c8', right: 1 }], o: { fmt: v => Math.round(v) } };
    if (k === '_F') return { kind: 'stack' };
    const m = U.MET.find(x => x.k === k); if (!m) return null;
    const d = [], band = [], idx = [];
    h.forEach((r, j) => { const v = m.f(r); if (Number.isFinite(v)) { d.push([r.y, v]); idx.push(j); if (m.band) band.push(m.band(r)); } });
    return { kind: 'line', one: true, idx, s: [{ d, c: '#ffd27a', band: m.band ? band : null }], o: { log: m.log, fmt: m.fmt } };
  }
  const LEG = {
    _A: () => [['#6cc6ff', T('산소', 'O₂')], ['#ffb36b', 'CO₂'], ['#c9a7ff', T('메탄', 'CH₄')]],
    _N: () => [['#4fe3b0', T('개체군 수', 'Populations')], ['#ff86c8', T('종 수(오른쪽)', 'Species (right)')]],
    _F: () => { const S = window.EVO_UI.SHC; return [[S[0], T('광합성', 'Photosynthesis')], [S[1], T('화학합성', 'Chemosynthesis')], [S[2], T('섭취', 'Ingestion')]]; }
  };

  function open(ret) {
    const U = window.EVO_UI; if (!U || !U.S) return;
    if (!rec || rec.S !== U.S || rec.frames.length < 2) {
      U.toast({ kind: 'ms', y: U.S.years, text: T('아직 기록이 충분하지 않습니다. 조금 더 진행한 뒤 다시 보세요.', 'Not enough has been recorded yet. Run a little longer and try again.') });
      if (ret) ret(); return;
    }
    if ($('tlv')) return;
    const wasRunning = U.running; U.running = false;
    const pane = $('pane'); if (pane) pane.innerHTML = ''; // 같은 id가 겹치지 않게 오른쪽 패널을 잠시 비웁니다
    const esc = U.esc;
    const ov = document.createElement('div');
    ov.id = 'tlv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', T('기록 타임랩스', 'Record timelapse'));
    ov.innerHTML = `<div class="tlg">
      <section class="tlq"><h5>${esc(T('행성 서식 지도', 'Planet habitat map'))}</h5><div class="tlfig"><canvas id="tlMap"></canvas></div></section>
      <section class="tlq tlch">${[0, 1].map(j => `<div class="tlc"><div class="tlch1"><select id="tlS${j}" aria-label="${esc(T('그래프', 'Chart'))} ${j + 1}">${chartOpts(chSel[j])}</select><span class="tlleg" id="tlL${j}"></span></div><div class="tlcv"><canvas id="tlC${j}"></canvas></div></div>`).join('')}</section>
      <section class="tlq"><h5>${esc(T('생태계', 'Ecosystem'))}</h5><div class="pane tlsc" id="tlEco"><div id="tlEcoA"></div><h5>${esc(T('피드백', 'Feedback'))}</h5><div id="tlEcoB"></div></div></section>
      <section class="tlq"><h5 id="tlBRh"></h5><div class="pane tlsc" id="tlBR"></div></section>
    </div>
    <div class="tlbar"><button type="button" class="btn sm" id="tlPlay"></button><button type="button" class="btn sm" id="tlRe" aria-label="${esc(T('처음부터', 'From the start'))}">⟲</button>
      <input type="range" id="tlPos" min="0" max="${rec.frames.length - 1}" step="1" value="0" aria-label="${esc(T('재생 위치', 'Position'))}">
      <select id="tlSpd" aria-label="${esc(T('재생 속도', 'Playback speed'))}"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select>
      <button type="button" class="btn sm" id="tlX">${esc(T('닫기', 'Close'))}</button>
      <div class="tlyr mono" id="tlYr"></div></div>`;
    document.body.appendChild(ov);
    // 안쪽 패널을 눌러 종 정보 창이 뒤에서 열리지 않도록(스크롤과 접기/펼치기는 그대로)
    for (const id of ['tlEco', 'tlBR']) $(id).addEventListener('click', e => { if (e.target.closest('summary')) return; e.stopPropagation(); e.preventDefault(); }, true);
    const fr = rec.frames;
    V = { ret, wasRunning, i: 0, acc: 0, play: true, spd: 1, raf: 0, last: performance.now(), fps: clamp(fr.length / 45, 6, 24),
      frames: fr, S: U.S, hist: U.S.hist, models: [null, null], drawn: {}, bmpCache: new Map(), curBmp: null };
    for (const j of [0, 1]) {
      $('tlS' + j).onchange = e => { chSel[j] = e.target.value; try { localStorage.setItem(LSK, JSON.stringify(chSel)); } catch (er) {} V.models[j] = null; drawCharts(true); };
    }
    $('tlPlay').onclick = () => { if (V.i >= V.frames.length - 1 && !V.play) V.i = 0; V.play = !V.play; syncPlay(); };
    $('tlRe').onclick = () => { V.i = 0; V.acc = 0; V.play = true; syncPlay(); show(true); };
    $('tlPos').oninput = e => { V.i = +e.target.value; V.acc = 0; show(false); };
    $('tlSpd').onchange = e => { V.spd = +e.target.value; };
    $('tlX').onclick = close;
    V.onKey = e => { if (e.key === 'Escape') close(); else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $('tlPlay').click(); } };
    document.addEventListener('keydown', V.onKey);
    V.onResize = () => show(true); window.addEventListener('resize', V.onResize);
    syncPlay(); show(true);
    const loop = now => {
      if (!V) return;
      const dt = Math.min(0.1, (now - V.last) / 1000); V.last = now;
      if (V.play) {
        V.acc += dt * V.fps * V.spd;
        if (V.acc >= 1) { const k = Math.floor(V.acc); V.acc -= k; V.i = Math.min(V.frames.length - 1, V.i + k); show(false); if (V.i >= V.frames.length - 1) { V.play = false; syncPlay(); } }
      }
      V.raf = requestAnimationFrame(loop);
    };
    V.raf = requestAnimationFrame(loop);
  }
  function syncPlay() { const b = $('tlPlay'); if (b && V) b.textContent = V.play ? T('❚❚ 정지', '❚❚ Pause') : T('▶ 재생', '▶ Play'); }
  function close() {
    if (!V) return;
    const U = window.EVO_UI;
    cancelAnimationFrame(V.raf); document.removeEventListener('keydown', V.onKey); window.removeEventListener('resize', V.onResize);
    for (const k of V.bmpCache.keys()) k.bmp = null;
    const ret = V.ret, wr = V.wasRunning; V = null;
    const ov = $('tlv'); if (ov) ov.remove();
    try { U.renderPanel(true); U.renderHUD(); } catch (e) {}
    if (ret) ret(); else if (wr) U.running = true;
  }

  // 장면 하나를 그립니다. full=true면 모든 칸을 다시 만듭니다
  function show(full) {
    if (!V) return;
    const f = V.frames[V.i];
    $('tlPos').value = V.i;
    const E = window.EVO;
    const civTxt = f.civ ? ` · ${f.civ.name} ${E.CIV_ST[f.civ.stage].n}${f.civs && f.civs.length > 1 ? T(` 외 ${f.civs.length - 1}개 문명`, ` +${f.civs.length - 1} more`) : ''}` : '';
    $('tlYr').textContent = T('생명 탄생 후 ', 'After the origin of life · ') + E.fmtYears(f.y) + civTxt;
    drawMap(f);
    drawCharts(full);
    drawEco(f, full);
    drawBR(f, full);
  }

  function bmpOf(tex, cb) {
    if (!tex) return null;
    if (tex.cv) return tex.cv;
    if (tex.bmp) return tex.bmp;
    if (tex.blob && !tex.loading && window.createImageBitmap) {
      tex.loading = true;
      createImageBitmap(tex.blob).then(b => {
        tex.bmp = b; tex.loading = false;
        if (V) { V.bmpCache.set(tex, b); if (V.bmpCache.size > 12) { const k = V.bmpCache.keys().next().value; V.bmpCache.delete(k); if (k !== tex) k.bmp = null; } }
        cb();
      }).catch(() => { tex.loading = false; });
    }
    return null;
  }
  function fitCv(cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d; }
    const ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0); return { ctx, W, H };
  }
  function drawMap(f) {
    const cv = $('tlMap'); if (!cv) return;
    const { ctx, W, H } = fitCv(cv);
    ctx.fillStyle = '#01040a'; ctx.fillRect(0, 0, W, H);
    const mw = Math.min(W, H * 2), mh = mw / 2, ox = (W - mw) / 2, oy = (H - mh) / 2;
    const img = bmpOf(f.tex, () => { if (V && V.frames[V.i] && V.frames[V.i].tex === f.tex) drawMap(V.frames[V.i]); });
    if (img) V.curBmp = img;
    const bg = img || V.curBmp;
    if (bg) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bg, ox, oy, mw, mh); }
    const S = V.S;
    if (S.p && S.p.lock > 0.5) { const g = ctx.createLinearGradient(ox, 0, ox + mw, 0); g.addColorStop(0, 'rgba(0,0,10,.55)'); g.addColorStop(0.25, 'rgba(0,0,10,0)'); g.addColorStop(0.75, 'rgba(0,0,10,0)'); g.addColorStop(1, 'rgba(0,0,10,.55)'); ctx.fillStyle = g; ctx.fillRect(ox, oy, mw, mh); }
    const k = clamp(mw / 760, 0.5, 1), n = f.n, pos = f.pos, col = f.col;
    for (let i = 0; i < n; i++) {
      const v = col[5 * i + 4]; if (!v) continue;
      const st = (v & 7) - 1, rgb = window.EVO.CIV_COL[v >> 3];
      const x = ox + pos[2 * i] / 65535 * mw, y = oy + pos[2 * i + 1] / 65535 * mh, r = (2.5 + st * 1.3) * k * 2.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${(0.35 + 0.08 * st).toFixed(2)})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    for (let i = 0; i < n; i++) {
      const o = 5 * i, x = ox + pos[2 * i] / 65535 * mw, y = oy + pos[2 * i + 1] / 65535 * mh;
      const sz = (1.1 + col[o + 3] / 100 * 2.6) * k;
      ctx.fillStyle = `rgba(${col[o]},${col[o + 1]},${col[o + 2]},.92)`; ctx.beginPath(); ctx.arc(x, y, sz, 0, 7); ctx.fill();
    }
    if (f.dust > 0.01) { ctx.fillStyle = `rgba(70,52,34,${(f.dust * 0.3).toFixed(3)})`; ctx.fillRect(ox, oy, mw, mh); }
    if (!n) { ctx.fillStyle = '#ff9a8b'; ctx.font = '13px IBM Plex Sans KR, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(T('살아 있는 생명이 없습니다', 'No life remains'), W / 2, oy + mh / 2); }
  }

  function histIdx(t) { const h = V.hist; let lo = 0, hi = h.length - 1; if (!h.length || h[0].t > t) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (h[m].t <= t) lo = m; else hi = m - 1; } return lo; }
  function drawCharts(full) {
    const U = window.EVO_UI, h = V.hist; if (!h.length) return;
    const f = V.frames[V.i]; const idx = histIdx(f.t);
    const lastY = Math.max(h[h.length - 1].y, V.frames[V.frames.length - 1].y);
    const xr = [h[0].y, Math.max(h[0].y + 1, lastY)];
    for (const j of [0, 1]) {
      const cv = $('tlC' + j); if (!cv) continue;
      if (!V.models[j]) { V.models[j] = chartModel(chSel[j], h); const L = LEG[chSel[j]]; $('tlL' + j).innerHTML = L ? L().map(([c, t]) => `<span><i style="background:${c}"></i>${U.esc(t)}</span>`).join('') : ''; }
      const M = V.models[j];
      if (!M || idx < 1) { const { ctx, W, H } = fitCv(cv); ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#8fa2b0'; ctx.font = '12px IBM Plex Sans KR, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(T('기록 쌓는 중…', 'Recording…'), W / 2, H / 2); continue; }
      if (M.kind === 'stack') { U.stack(cv, h.slice(0, idx + 1), [['fP', U.SHC[0]], ['fC', U.SHC[1]], ['fH', U.SHC[2]]], xr); continue; }
      let cut = idx + 1;
      if (M.one) { let c = 0; while (c < M.idx.length && M.idx[c] <= idx) c++; cut = c; }
      if (cut < 2) { const { ctx, W, H } = fitCv(cv); ctx.clearRect(0, 0, W, H); continue; }
      const s = M.s.map(x => ({ d: x.d.slice(0, cut), c: x.c, right: x.right, band: x.band ? x.band.slice(0, cut) : null }));
      U.line(cv, s, Object.assign({}, M.o, { x0: xr[0], x1: xr[1], full: M.s }));
    }
  }

  // 그 장면 시점의 S를 흉내 내는 가벼운 보기 객체
  function viewOf(f) {
    const S = V.S;
    return { eco: f.eco, reg: f.reg, flw: f.flw, tip: f.tip, humMean: f.humMean, atm: { O2: f.O2 }, oceanFrac: f.oceanFrac, agents: { length: f.n },
      species: S.species, years: f.y, t: f.t, clim: { Ts: f.Ts }, P: f.P, civ: f.civ, civs: f.civs, dip: f.dip, civHist: f.civHist, civWin: f.civWin, cand: f.cand || null, alive: Array.from(f.alive) };
  }
  function drawEco(f, full) {
    const P = $('tlEco'); if (!P) return;
    if (!full && V.drawn.eco === f.eco && V.drawn.ecoReg === f.reg) return;
    const first = !V.drawn.ecoInit || !$('tlEcoA').firstChild;
    V.drawn.eco = f.eco; V.drawn.ecoReg = f.reg;
    const U = window.EVO_UI;
    const st = P.scrollTop;
    try { U.withView(viewOf(f), () => { const re = first || (full && !$('cvWeb')); U.paneEco($('tlEcoA'), re); U.paneFb($('tlEcoB'), re); }); V.drawn.ecoInit = true; } catch (e) { console.error(e); }
    P.scrollTop = st;
  }
  function treeView(f) {
    const S = V.S, t = f.t, sp = S.species, nmap = new Map();
    for (let i = 0; i < f.alive.length; i++) nmap.set(f.alive[i], f.spn[i]);
    const out = new Array(sp.length);
    for (let i = 0; i < sp.length; i++) {
      const s = sp[i]; if (!s) continue;
      const v = Object.create(s);
      if (s.born > t) { v.died = s.born; v.peak = 0; v.n = 0; }
      else if (nmap.has(s.id != null ? s.id : i)) { v.died = -1; v.n = nmap.get(s.id != null ? s.id : i); }
      else { v.died = s.died >= 0 && s.died <= t ? s.died : Math.min(t, s.died >= 0 ? s.died : t); v.n = 0; }
      out[i] = v;
    }
    return out;
  }
  function drawBR(f, full) {
    const P = $('tlBR'), hd = $('tlBRh'); if (!P) return;
    const U = window.EVO_UI;
    const civMode = true; // 오른쪽 아래 칸은 처음부터 끝까지 문명 탭(계통수는 쓰지 않음)
    const mode = civMode ? 'civ' : 'tree';
    if (mode !== V.drawn.brMode) { full = true; V.drawn.brMode = mode; P.innerHTML = ''; hd.textContent = civMode ? T('문명', 'Civilization') : T('계통수 — 살아 있는 종의 계통', 'Tree of life — lineages of living species'); }
    if (mode === 'civ') {
      const sig = f.civ ? f.civ.name + f.civ.stage + '|' + f.civ.log.length + '|' + f.civ.pop + '|' + f.civs.length + '|' + Math.round(f.y / 50) : 'w' + (f.civWin ? 1 : 0) + (f.civHist ? f.civHist.length : 0);
      if (!full && V.drawn.civSig === sig) return; V.drawn.civSig = sig;
      const st = P.scrollTop;
      try { U.withView(viewOf(f), () => U.paneCiv(P)); } catch (e) { console.error(e); }
      P.scrollTop = st;
    } else {
      const now = performance.now();
      if (!full && (V.drawn.treeT === f.t || now - (V.drawn.treeAt || 0) < 140)) { if (V.drawn.treeT !== f.t) setTimeout(() => { if (V && V.frames[V.i] === f) drawBR(f, false); }, 150); return; }
      V.drawn.treeT = f.t; V.drawn.treeAt = now;
      const v = viewOf(f); v.species = treeView(f);
      const st = P.scrollTop;
      try { U.withView(v, () => U.paneTree(P, !$('cvTree'))); } catch (e) { console.error(e); }
      const m = $('trMode'); if (m) m.hidden = true;
      P.scrollTop = st;
    }
  }

  /* ---------- 모양 ---------- */
  const css = document.createElement('style');
  css.textContent = `
#tlv{position:fixed;inset:0;z-index:45;background:#03070b;display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) 0 max(8px,env(safe-area-inset-left))}
#tlv .tlg{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:8px}
#tlv .tlq{min-height:0;display:flex;flex-direction:column;background:var(--bg2,#08111a);border:1px solid var(--line,rgba(150,190,210,.16));border-radius:12px;overflow:hidden}
#tlv .tlq>h5{margin:0;padding:6px 10px;font-size:12.5px;font-weight:500;color:var(--muted,#8fa2b0);border-bottom:1px solid var(--line,rgba(150,190,210,.16));flex:none}
#tlv .tlfig{flex:1;min-height:0;position:relative}
#tlv .tlfig canvas,#tlv .tlcv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#tlv .tlch{padding:6px 8px;gap:6px}
#tlv .tlc{flex:1;min-height:0;display:flex;flex-direction:column}
#tlv .tlch1{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none}
#tlv select{width:auto;min-height:0;height:30px;flex:none;background:#0a131c;border:1px solid var(--line2,rgba(150,190,210,.3));border-radius:8px;padding:2px 6px;font-size:12.5px}
#tlv .tlch1 select{max-width:62%}
#tlv .tlleg{display:flex;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--muted,#8fa2b0)}
#tlv .tlleg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:3px;vertical-align:0}
#tlv .tlcv{flex:1;min-height:40px;position:relative}
#tlv .tlsc{flex:1;min-height:0;overflow:auto;padding:8px 10px 14px;font-size:13px}
#tlv .tlsc h4{font-size:13.5px}
#tlv .tlbar{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 2px calc(4px + env(safe-area-inset-bottom))}
#tlv .tlbar input[type=range]{flex:1;min-width:120px;height:24px;margin:0}
#tlv .tlyr{flex-basis:100%;text-align:center;font-size:11.5px;color:var(--muted,#8fa2b0);line-height:1.3}
@media(max-width:760px){#tlv select{font-size:16px}#tlv .tlg{grid-template-columns:1fr;grid-template-rows:200px 330px 400px 400px;overflow:auto}}
.endbtns{display:flex;gap:6px;flex-wrap:wrap;margin-top:14px}
.sheet h2.tlwin{color:var(--acc,#4fe3b0)}`;
  document.head.appendChild(css);

  window.TL = { after, open, showWin };
})();
