/* 단체 실행 (Group play) — 생명 진화 시뮬레이션 사이트 전용
   ─────────────────────────────────────────────────────────────
   우주 시뮬의 ../group.js 와 같은 흐름을 생명 시뮬에 맞춘 것이다.
   시작 화면의 '단체 실행' 버튼 → 관리/관전자(MS) 코드 만들기 또는 그룹 입장하기.

   연결: 서버 없이 브라우저끼리 직접 잇는다(WebRTC, PeerJS 공개 중계 서버로 처음 연결만 주선).
         MS의 브라우저가 코드 이름('evosim-g-코드')으로 대기하고, 팀원은 그 이름으로 접속한다.
         MS가 창을 닫으면 그 이름이 사라지므로 코드는 그 순간 무효가 된다.

   관전: 생명 시뮬 엔진(engine.js)은 시드로 정해진 난수만 쓰므로, 같은 설정에서 같은 순서로 같은 일을 하면 같은 행성이 된다.
         그래서 팀원은 '계산 기록'만 보낸다 — 시작 순간의 설정(+ 엔진에 영향을 주는 저장값),
         한 번에 몇 단계씩 진행했는지(E.step), 화면 갱신(afterSteps) 시점, 결정·사건·유전자 편집 같은 엔진 호출,
         그리고 화면이 직접 바꾸는 몇 가지 값(실시간 행성 환경, 선택 사건 켜기/끄기).
         MS 브라우저는 관전 틀(iframe) 안에서 그 기록을 그대로 다시 계산해 똑같은 행성을 만든다.
         MS는 그 행성의 모든 탭(종·계통수·기록·생태계·사건·문명…)과 기록 타임랩스(과거 재생)를 쓸 수 있지만,
         행성 자체는 팀원 쪽 기록대로만 흐르고 MS는 개입할 수 없다.

   관전 틀은 index.html?grpView=1 로 열리고, 팀원의 저장값을 담은 가짜 localStorage 를 써서
   MS 자신의 설정을 건드리지 않는다. 직접 열 일은 없다.
   혼자 실행: 같은 계산 기록을 ../acct/acct.js(window.SIMREC)에 넘겨 '내 기록'으로 저장하고, 리플레이도 같은 관전 틀(?grpView=1&rp=1)에서 다시 계산한다.
   테스트용: ?grpHost=호스트&grpPort=포트 로 PeerJS 중계 서버를 바꿀 수 있다.
   ui.js / ui.en.js 의 window.__GRPL 연결 고리와 __GSTART · __GREC · __GVIEW 를 쓴다. */
(function () {
  'use strict';
  if (window.claude) return;
  var Q = new URLSearchParams(location.search);
  var VIEW = Q.get('grpView') === '1', RP = VIEW && Q.get('rp') === '1'; // RP = 내 기록의 리플레이
  if (VIEW) window.__SIM_UPD = true; // 관전 틀 안에서는 업데이트 알림을 띄우지 않음

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var LANG = 'ko';
  var L = function (ko, en) { return LANG === 'en' ? en : ko; };
  var now = function () { return performance.now(); };
  var PEER_PREFIX = 'evosim-g-';
  var PEER_LIB = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
  // 화면에서 부르는, 행성을 바꾸는 엔진 함수 (기록·재현 대상)
  var MUT = ['resolve', 'spend', 'trigger', 'editSpecies', 'rename', 'addSelection', 'stopSelection', 'logEv', 'interCheck', 'updateClimate', 'civFocus'];
  // 관전 틀에 넘길 저장값: 엔진 계산에 영향을 주는 것(설정, 유전자 범위 확장, 유전체 맞춤, 우주 시뮬에서 가져온 별·종)
  var LS_KEYS = /^(evo-life-sim-v2|evo-tailor-sp|uni-life-star|uni-life-species)$/;

  /* ---------- 공통: 앱 연결 고리 (ui.js 끝에서 __GRP_READY 호출, 나머지 스크립트까지 다 불러오면 준비 완료) ---------- */
  var G = null, readyCbs = [], allLoaded = false;
  window.__GRP_READY = function (g) {
    G = g;
    var t = setInterval(function () {
      var hm = $('home');
      if (hm && !hm.classList.contains('out') && !hm.hidden) return;
      clearInterval(t); allLoaded = true;
      var c = readyCbs; readyCbs = []; c.forEach(function (f) { try { f(g); } catch (e) { console.error(e); } });
    }, 60);
  };
  function whenReady(f) { if (G && allLoaded) f(G); else readyCbs.push(f); }
  function homeLang() { var b = document.querySelector('#home [data-lang].on'); return b ? b.getAttribute('data-lang') : (document.documentElement.lang === 'en' ? 'en' : 'ko'); }
  function startApp(lang) { // 시작 화면의 언어·'바로 시작' 버튼을 눌러 앱을 띄운다 (튜토리얼 없이)
    if (G) return;
    var lb = document.querySelector('#home [data-lang="' + lang + '"]'); if (lb && !lb.classList.contains('on')) lb.click();
    var nb = $('hmNo'); if (nb) nb.click();
  }
  function E() { return window.EVO; }

  /* ---------- 공통: 디지스트 (재현이 어긋났는지 확인) ---------- */
  function digest(S) { return [S.t, S.agents.length, S.species.length, S.alive.length, S.events.length, S.score]; }

  /* ---------- 공통: 인수 주고받기 ---------- */
  function encArg(v, S) {
    if (v === S) return { $S: 1 };
    if (v === undefined) return { $u: 1 };
    if (typeof v === 'number' && !isFinite(v)) return { $n: isNaN(v) ? 'N' : v > 0 ? 'I' : '-I' };
    if (v && ArrayBuffer.isView(v)) return { $f: Array.prototype.slice.call(v), $k: v.constructor && v.constructor.name };
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; }
  }
  function decArg(v, S) {
    if (v && typeof v === 'object') {
      if (v.$S) return S; if (v.$u) return undefined;
      if (v.$n) return v.$n === 'N' ? NaN : v.$n === 'I' ? Infinity : -Infinity;
      if (v.$f) { var C = window[v.$k] || Float32Array; return C.from(v.$f); }
    }
    return v;
  }

  /* ---------- 공통: 시간·숫자 표시 ---------- */
  function fmtYears(y) {
    if (y == null || !isFinite(y)) return '—';
    var a = Math.abs(y);
    if (a === 0) return '0';
    if (a < 1e4) return L(Math.round(y).toLocaleString() + '년', Math.round(y).toLocaleString() + ' yr');
    if (a < 1e8) return L(+(y / 1e4).toPrecision(3) + '만 년', +(y / 1e6).toPrecision(3) + ' Myr');
    if (a < 1e12) return L(+(y / 1e8).toPrecision(3) + '억 년', +(y / 1e9).toPrecision(3) + ' Gyr');
    return L(+(y / 1e12).toPrecision(3) + '조 년', +(y / 1e12).toPrecision(3) + ' Tyr');
  }
  function sup(n) { return String(n).split('').map(function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] || (c === '-' ? '⁻' : c); }).join(''); }
  function fmtNum(v) {
    if (v == null || !isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a === 0) return '0';
    if (a >= 1e6 || a < 1e-2) { var e = Math.floor(Math.log10(a)); return (v / Math.pow(10, e)).toFixed(2) + '×10' + sup(e); }
    if (a >= 100) return Math.round(v).toLocaleString();
    return (+v.toPrecision(3)).toLocaleString();
  }
  function fmtP(p) { return p == null || !isFinite(p) ? '—' : p < 1e-6 ? '≈0' : p < 0.001 ? (p * 1e6).toFixed(0) + ' µbar' : p < 0.1 ? (p * 1000).toFixed(1) + ' mbar' : p.toFixed(2) + ' bar'; }

  /* ==================================================================
     관전 틀 (MS 화면 안의 iframe): 팀원 행성을 기록대로 다시 계산한다
     ================================================================== */
  if (VIEW) { viewMain(); return; }
  function viewMain() {
    LANG = Q.get('lang') === 'en' ? 'en' : 'ko';
    // 팀원의 저장값만 담은 가짜 저장소 (MS 자신의 설정은 건드리지 않음)
    var seed = {}; try { var fe = window.frameElement; if (fe && fe.__gls) seed = fe.__gls; } catch (e) {}
    var mem = Object.assign({}, seed); mem['evo-lang'] = LANG; mem['evo-life-tour-seen'] = '1'; mem.evoSnd = JSON.stringify({ on: false });
    var fake = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; },
      clear: function () { mem = {}; }, key: function (i) { return Object.keys(mem)[i] || null; }, get length() { return Object.keys(mem).length; }
    };
    try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return fake; } }); } catch (e) { console.warn('[group] storage', e); }
    var st = document.createElement('style');
    st.textContent = (RP ? '.ctl #speed,.ctl .spd,' : '') + '#home,#coach,#setup,#bSetup,#bRestart,#bTour,#bTour2,#bTour3,#stepB,[data-tab="act"],[data-st="edit"],#bRen,#renBox,#bUse,#eSet,#wNew,#cAgain,#cOther,#ssGenome,#ssPlanet,.apl,.apl2{display:none!important}' +
      'a[href^="../"]{display:none!important}#bTL[hidden]{display:inline-flex!important}body.gvSync .ctl{opacity:.5;pointer-events:none}';
    document.head.appendChild(st);
    var applying = 0, ended = false, ctlCb = null, lastLocal = 0, mismatch = false, pendShown = null;
    var api = {
      ready: false,
      init: function (info) {
        var g = G, c = g.cfg, En = E();
        c.star = info.cfg.star; c.planet = info.cfg.planet; c.sim = info.cfg.sim; if (info.cfg.ext) c.ext = info.cfg.ext;
        c.genome = Float32Array.from(info.genome);
        try { if (En.setGeneExt) En.setGeneExt(!!(c.ext && c.ext.gene)); } catch (e) {}
        applying++;
        try { g.startSim(true); } finally { applying--; }
        g.running = false; ended = false; mismatch = false; pendShown = null;
        document.body.classList.add('gvSync');
      },
      /* log: {b:[Float64Array...], x:[...]} · cur: {b,i,k} (이 함수가 옮김) · 예산(ms) 안에서 최대한 진행. 끝까지 따라잡으면 true */
      apply: function (log, cur, budget) {
        var g = G, En = E(), t0 = now(), n = 0;
        applying++;
        try {
          while (cur.b < log.b.length) {
            var a = log.b[cur.b];
            while (cur.i < a.length) {
              var op = a[cur.i], S = g.S;
              if (op === 0) { // 단계 n번
                var cnt = a[cur.i + 1];
                while ((cur.k || 0) < cnt) { En.step(S); cur.k = (cur.k || 0) + 1; if (now() - t0 > budget) return false; }
                cur.k = 0; cur.i += 2;
              }
              else if (op === 1) { g.afterSteps(); cur.i += 1; }
              else if (op === 8) { ended = true; cur.i += 1; }
              else { opX(op, log.x[a[cur.i + 1]]); cur.i += 2; }
              if ((++n & 3) === 0 && now() - t0 > budget) return false;
            }
            cur.b++; cur.i = 0;
          }
          return true;
        } finally { applying--; }
      },
      setMirror: function (m) { // 팀원 쪽 재생·속도 상태를 화면에 반영 (MS가 방금 바꾼 직후에는 덮어쓰지 않음)
        if (now() - lastLocal < 1500) return;
        var g = G;
        if (g.running !== !!m.playing) g.running = !!m.playing;
        if (g.speedIdx !== m.spd) g.speedIdx = m.spd;
      },
      onCtl: function (f) { ctlCb = f; },
      synced: function (on) { document.body.classList.toggle('gvSync', !on); },
      mismatch: function () { return mismatch; },
      ended: function () { return ended; }
    };
    function opX(op, p) {
      var g = G, S = g.S, En = E();
      if (op === 2) { S.noInteract = !!p[0]; if (S.cfg) S.cfg.inter = p[1]; if (p[2]) S.live = p[2]; }
      else if (op === 3) { var fn = En[p.f]; if (fn) { try { fn.apply(En, p.a.map(function (v) { return decArg(v, S); })); } catch (e) { console.warn('[group] replay', p.f, e); } } }
      else if (op === 7) { var d = digest(S); for (var i = 0; i < d.length; i++) if (d[i] !== p[i]) { if (!mismatch) console.warn('[group] replica mismatch', d, p); mismatch = true; break; } }
    }
    window.__GVIEW = {
      pending: function (S) { // 팀원이 결정의 순간을 고르는 동안 (관전 틀은 고를 수 없음)
        if (pendShown === S.pending) return; pendShown = S.pending;
        try { G.toast({ kind: 'choice', y: S.years, text: (RP ? L('결정의 순간: ', 'Decision point: ') : L('결정의 순간 — 팀원이 고르는 중: ', 'Decision point — the teammate is choosing: ')) + (S.pending.t || '') }); } catch (e) {}
      }
    };
    // MS의 재생·속도 조작을 팀원에게 넘긴다
    var emitCtl = function () { lastLocal = now(); setTimeout(function () { if (G && ctlCb) ctlCb({ playing: !!G.running, spd: G.speedIdx }); }, 0); };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#play'); if (b) emitCtl(); }, true);
    document.addEventListener('input', function (e) { if (e.target && e.target.id === 'speed') emitCtl(); }, true);
    whenReady(function (g) {
      // MS 화면에서는 행성에 직접 손대는 기능을 막는다 (기록을 재현할 때만 실행)
      var En = E();
      MUT.concat(['step']).forEach(function (n) {
        var f = En[n]; if (!f) return;
        En[n] = function () {
          if (applying || arguments[0] !== g.S) return f.apply(this, arguments);
          g.toast({ kind: 'bad', y: g.S ? g.S.years : 0, text: RP ? L('리플레이에서는 행성에 개입할 수 없어요', 'You cannot interfere during a replay') : L('관전 중에는 이 행성에 개입할 수 없어요', 'Spectators cannot interfere with this planet') });
          return n === 'spend' ? false : n === 'rename' ? 'blocked' : null;
        };
      });
      try { if (window.SND) window.SND.set('on', false); } catch (e) {}
      api.ready = true;
    });
    window.__GREPL = api;
    var go = function () { startApp(LANG); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 0);
  }

  /* ==================================================================
     네트워크: PeerJS (서버 없이 브라우저끼리 직접 연결)
     ================================================================== */
  var peerLibP = null;
  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    if (peerLibP) return peerLibP;
    peerLibP = new Promise(function (res, rej) {
      var i = 0;
      var tryNext = function () {
        if (i >= PEER_LIB.length) { peerLibP = null; rej(new Error('lib')); return; }
        var s = document.createElement('script'); s.src = PEER_LIB[i++]; s.async = true;
        s.onload = function () { window.Peer ? res() : tryNext(); }; s.onerror = function () { s.remove(); tryNext(); };
        document.head.appendChild(s);
      };
      tryNext();
    });
    return peerLibP.then(function () { return iceP; });
  }
  /* 중계(TURN) 서버: 모바일 데이터·회사망처럼 직접 연결이 막힌 곳에서는 두 기기가 서로를 찾아도 데이터를 주고받지 못한다.
     그때는 공개 중계 서버(Open Relay, staticauth.openrelay.metered.ca)를 거친다. 비밀값으로 하루짜리 임시 계정을 만든다(TURN REST 방식). */
  var ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }];
  var iceP = (function () {
    try {
      var host = 'staticauth.openrelay.metered.ca', user = (Math.floor(Date.now() / 1000) + 86400) + ':sim', enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode('openrelayprojectsecret'), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign'])
        .then(function (k) { return crypto.subtle.sign('HMAC', k, enc.encode(user)); })
        .then(function (sig) { ICE.push({ urls: ['turn:' + host + ':80', 'turn:' + host + ':80?transport=tcp', 'turn:' + host + ':443', 'turns:' + host + ':443?transport=tcp'], username: user, credential: btoa(String.fromCharCode.apply(null, new Uint8Array(sig))) }); })
        .catch(function () {});
    } catch (e) { return Promise.resolve(); }
  })();
  function peerOpts() {
    var o = { debug: 1, config: { iceServers: ICE } };
    if (Q.get('grpHost')) { o.host = Q.get('grpHost'); o.port = +(Q.get('grpPort') || 9000); o.path = Q.get('grpPath') || '/'; o.secure = Q.get('grpSecure') === '1'; }
    return o;
  }
  /* 큰 메시지는 잘라 보낸다 (데이터 채널 한 번에 보낼 수 있는 크기 제한) */
  var CHUNK = 60000, chunkSeq = 0;
  function sendRaw(conn, obj) {
    if (!conn || !conn.open) return false;
    var s = JSON.stringify(obj);
    try {
      if (s.length <= CHUNK) conn.send(s);
      else { var id = ++chunkSeq, n = Math.ceil(s.length / CHUNK); for (var i = 0; i < n; i++) conn.send(JSON.stringify({ t: '_c', id: id, i: i, n: n, d: s.slice(i * CHUNK, (i + 1) * CHUNK) })); }
      return true;
    } catch (e) { return false; }
  }
  function recvRaw(conn, data, cb) {
    var m; try { m = typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { return; }
    if (m && m.t === '_c') {
      var B = conn._gBuf || (conn._gBuf = {}); var b = B[m.id] || (B[m.id] = []); b[m.i] = m.d;
      var c = 0; for (var i = 0; i < m.n; i++) if (b[i] != null) c++;
      if (c === m.n) { delete B[m.id]; try { cb(JSON.parse(b.join(''))); } catch (e) {} }
      return;
    }
    cb(m);
  }
  function buffered(conn) { try { return conn.dataChannel ? conn.dataChannel.bufferedAmount : 0; } catch (e) { return 0; } }
  function genCode() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; var r = new Uint32Array(5); crypto.getRandomValues(r); for (var i = 0; i < 5; i++) s += A[r[i] % A.length]; return /[A-Z]/.test(s) && /[0-9]/.test(s) ? s : genCode(); }
  function netErr(err) {
    var t = err && err.type;
    if (t === 'peer-unavailable') return L('그 코드의 그룹을 찾을 수 없어요. 코드를 확인하거나, 관리/관전자의 창이 열려 있는지 확인해 주세요.', 'No group found for that code. Check the code, and make sure the managing spectator still has the page open.');
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return L('연결 중계 서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.', 'Could not reach the connection server. Check your internet connection and try again.');
    if (t === 'browser-incompatible') return L('이 브라우저는 단체 실행(WebRTC)을 지원하지 않아요.', 'This browser does not support group play (WebRTC).');
    if (err && err.message === 'lib') return L('연결 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', 'Could not load the connection library. Check your internet connection.');
    return L('연결에 문제가 생겼어요', 'Connection problem') + (t ? ' (' + t + ')' : '');
  }
  function stepNames() { return LANG === 'en' ? ['Star', 'Planet', 'Genome', 'Simulation'] : ['항성', '행성', '유전체', '시뮬레이션']; }

  /* ==================================================================
     화면 (스타일 + 겹쳐 띄우는 창)
     ================================================================== */
  var css = document.createElement('style');
  css.textContent = [
    '#gHomeBtn{width:min(340px,100%);min-height:44px;font-size:14.5px;border-color:rgba(108,198,255,.55);background:rgba(20,50,70,.45);color:#cfeaff}',
    '#gHomeBtn:hover{border-color:#6cc6ff;background:rgba(30,70,100,.6)}',
    '#gRoot{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(ellipse at 50% 35%,rgba(20,70,60,.45),rgba(2,5,8,.97) 70%),#020508;font-family:var(--sans);color:var(--ink)}',
    '#gRoot[hidden]{display:none}',
    '.gCard{width:min(620px,100%);max-height:100%;overflow:auto;padding:26px 26px 20px;border-radius:16px;background:rgba(8,17,26,.94);border:1px solid var(--line2);box-shadow:0 24px 80px rgba(0,0,0,.6)}',
    '.gCard h2{margin:0 0 6px;font-size:22px;text-align:center}.gCard .gSub{text-align:center;color:var(--muted);font-size:13px;margin:0 0 16px;line-height:1.55}',
    '.gKick{font-family:var(--mono);font-size:11px;letter-spacing:.3em;color:var(--acc);text-align:center;margin-bottom:8px}',
    '.gBtns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px}',
    '.gChoice{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:520px){.gChoice{grid-template-columns:1fr}}',
    '.gChoice button{text-align:left;padding:16px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.03);color:var(--ink);font:inherit;cursor:pointer}.gChoice button:hover{border-color:var(--acc)}',
    '.gChoice b{display:block;font-size:15px;margin-bottom:6px}.gChoice span{font-size:12.5px;color:var(--muted);line-height:1.5}',
    '.gField{display:block;margin:12px 0}.gField span{display:block;font-size:12px;color:var(--muted);margin-bottom:5px}',
    '.gField input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:9px;border:1px solid var(--line2);background:#03080d;color:var(--ink);font:600 18px var(--mono);letter-spacing:.12em}',
    '.gField input.nick{font:500 15px var(--sans);letter-spacing:0}',
    '.gErr{color:var(--bad);font-size:12.5px;min-height:1.2em;margin:4px 0 0;text-align:center}',
    '.gCode{font:700 clamp(40px,9vw,64px)/1.1 var(--mono);letter-spacing:.18em;text-align:center;color:var(--star);margin:6px 0 4px;user-select:all}',
    '.gNote{font-size:12px;color:var(--muted);text-align:center;line-height:1.55;margin:6px 0}',
    '.gList{list-style:none;margin:14px 0 0;padding:0;border-top:1px solid var(--line)}',
    '.gList li{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid var(--line);font-size:14px}',
    '.gList li .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gList li .tg{font-size:11.5px;color:var(--muted)}',
    '.gList li .ms{font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,210,122,.5);color:var(--star)}',
    '.gList li .ok{color:var(--acc)}.gList li .me{color:var(--t);font-size:11px}',
    '.gList li button.x{border:1px solid var(--line2);background:none;border-radius:7px;padding:3px 9px;font-size:12px;color:var(--bad);white-space:nowrap;flex:none;min-height:0}',
    '#gRoot button:disabled,#gGrid button:disabled,#gStats button:disabled{opacity:.4;cursor:not-allowed}',
    '.gSpin{display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid rgba(79,227,176,.3);border-top-color:var(--acc);animation:gsp 1s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes gsp{to{transform:rotate(360deg)}}',
    /* 분할 화면 */
    '#gGrid{position:fixed;inset:0;z-index:88;display:flex;flex-direction:column;background:#020508;font-family:var(--sans);color:var(--ink)}#gGrid[hidden]{display:none}',
    '.gBar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px max(14px,env(safe-area-inset-left));border-bottom:1px solid var(--line);background:rgba(8,17,26,.96)}',
    '.gBar .t{font-weight:600;font-size:14px}.gBar .t em{font-style:normal;font-family:var(--mono);color:var(--star);margin-left:6px;letter-spacing:.1em}.gBar .s{color:var(--muted);font-size:12.5px;flex:1;min-width:120px}',
    '.gBar .btn{min-height:34px;padding:6px 12px;font-size:13px}',
    '.gTiles{flex:1;overflow:auto;display:grid;gap:8px;padding:8px;grid-auto-rows:minmax(0,1fr)}',
    '.gTile{position:relative;border:1px solid var(--line2);border-radius:10px;overflow:hidden;background:#000;cursor:pointer;min-height:120px;padding:0;text-align:left;color:var(--ink);font:inherit}',
    '.gTile:hover,.gTile:focus-visible{border-color:var(--acc)}',
    '.gTile img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}',
    '.gTile .lb{position:absolute;left:8px;top:8px;right:8px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;pointer-events:none}',
    '.gTile .nm{font-weight:600;font-size:14px;padding:3px 9px;border-radius:999px;background:rgba(4,8,12,.8);border:1px solid rgba(255,255,255,.18)}',
    '.gTile .st{font-size:11.5px;padding:3px 8px;border-radius:999px;background:rgba(4,8,12,.8);color:var(--muted)}',
    '.gTile .st.end{color:var(--acc)}.gTile .st.off{color:var(--bad)}.gTile .st.pz{color:var(--warn)}',
    '.gTile .ag{position:absolute;left:8px;bottom:8px;font:600 16px var(--sans);text-shadow:0 1px 6px #000;pointer-events:none}.gTile .ag small{display:block;font:400 11.5px var(--sans);color:var(--star)}',
    '.gTile .wait{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:13px}',
    /* 한 팀원 자세히 보기 */
    '#gFocus{position:fixed;inset:0;z-index:89;display:flex;flex-direction:column;background:#020508;font-family:var(--sans);color:var(--ink)}#gFocus[hidden]{display:none}',
    '#gFocus .gFrames{position:relative;flex:1}#gFocus iframe{position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden}#gFocus iframe.on{visibility:visible}',
    '.gSyncBox{position:absolute;inset:0;display:grid;place-items:center;background:rgba(2,5,8,.88);z-index:2;text-align:center;font-size:14px}.gSyncBox[hidden]{display:none}',
    '.gProg{width:min(320px,70vw);height:6px;border-radius:3px;background:rgba(255,255,255,.1);margin:12px auto 0;overflow:hidden}.gProg i{display:block;height:100%;background:var(--acc);width:0}',
    '.gWarn{color:var(--warn);font-size:12px}',
    '#gToast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:95;padding:8px 14px;border-radius:9px;background:rgba(8,17,26,.97);border:1px solid var(--line2);color:var(--ink);font:13px var(--sans);opacity:0;transition:opacity .2s;pointer-events:none;max-width:90vw}#gToast.on{opacity:1}',
    /* 팀원 화면 */
    '#gChip{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:14;padding:5px 12px;border-radius:999px;background:rgba(6,14,20,.9);border:1px solid rgba(108,198,255,.45);color:#d6ecff;font:500 12px/1.3 var(--sans);pointer-events:none;white-space:nowrap;max-width:min(92vw,560px);overflow:hidden;text-overflow:ellipsis}',
    'body.gSetup #gChip{top:max(8px,env(safe-area-inset-top));bottom:auto;right:auto;left:50%;transform:translateX(-50%)}',
    '#gChip[hidden],body:has(#tlv) #gChip{display:none}#gChip b{color:var(--star);font-family:var(--mono);letter-spacing:.08em}',
    'body.gLocked #play,body.gLocked #stepB,body.gLocked #speed,body.gForced #play,body.gForced #stepB,body.gForced #speed{pointer-events:none!important;opacity:.4}',
    'body.gForced #bTL[hidden]{display:inline-flex!important}',
    '#gEndBtn.arm{background:var(--bad);border-color:var(--bad);color:#1a0604}',
    'body.gMember #bSetup,body.gMember #bRestart,body.gMember #bTour,body.gMember #bTour2,body.gMember #bTour3,body.gMember #eSet,body.gMember #wNew,body.gMember #cAgain,body.gMember #cOther,body.gMember #bUse,body.gMember #ssGenome,body.gMember #ssPlanet{display:none!important}',
    '#bGo.gReady{background:var(--star);border-color:var(--star);color:#1a1204}',
    /* 통계 */
    '#gStats{position:fixed;inset:0;z-index:91;overflow:auto;background:#020508;color:var(--ink);font-family:var(--sans);--s1:#338ced;--s2:#e76624;--s3:#00a888;--s4:#d28e05;--s5:#e24d8b;--s6:#0aac23;--s7:#9887ef;--s8:#eb6263}#gStats[hidden]{display:none}',
    '#gStats .in{max-width:1180px;margin:0 auto;padding:16px max(14px,env(safe-area-inset-left)) 40px}',
    '#gStats h3{font-size:16px;margin:28px 0 6px}#gStats p.n{color:var(--muted);font-size:12.5px;line-height:1.55;margin:4px 0 10px;max-width:820px}',
    '.gTblW{overflow:auto;border:1px solid var(--line);border-radius:10px}',
    '.gTbl{border-collapse:collapse;font-size:12.5px;min-width:100%;font-variant-numeric:tabular-nums}.gTbl th,.gTbl td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}',
    '.gTbl th{color:var(--muted);font-weight:500;position:sticky;top:0;background:#0a0e19}.gTbl td:first-child,.gTbl th:first-child{text-align:left;position:sticky;left:0;background:#070a14}',
    '.gTbl tr.sum td{color:var(--star);background:rgba(255,210,122,.04)}.gTbl tr.sum td:first-child{background:#0d0f14}',
    '.gTbl td.lw{text-align:left;white-space:normal;min-width:240px;color:var(--muted)}',
    '.gChips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.gChips button{padding:5px 10px;border-radius:999px;border:1px solid var(--line2);background:rgba(255,255,255,.03);font:12.5px var(--sans);color:var(--ink);cursor:pointer}.gChips button.on{border-color:var(--acc);color:var(--acc)}',
    '.gChips .gl{font-size:11.5px;color:var(--muted);align-self:center;margin:0 2px 0 6px}',
    '.gChart{position:relative;border:1px solid var(--line);border-radius:10px;background:#0a0e19;padding:8px 8px 4px}.gChart svg{display:block;width:100%;height:auto;overflow:visible}',
    '.gChart .ax{stroke:rgba(160,180,220,.35);stroke-width:1}.gChart .gr{stroke:rgba(160,180,220,.1);stroke-width:1}.gChart text{fill:var(--muted);font:11px var(--sans)}',
    '.gChart .ln{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.gChart .band{opacity:.16}',
    '.gChart .ln.dim{opacity:.18}.gChart .cross{stroke:rgba(232,236,245,.5);stroke-width:1}',
    '.gTip{position:absolute;pointer-events:none;background:rgba(8,12,20,.97);border:1px solid var(--line2);border-radius:8px;padding:7px 9px;font-size:12px;line-height:1.5;min-width:150px;z-index:3}.gTip[hidden]{display:none}',
    '.gTip .r{display:flex;gap:8px;align-items:center;justify-content:space-between}.gTip i{display:inline-block;width:10px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}.gTip .mut{color:var(--muted)}',
    '.gLeg{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12px;margin:8px 2px 2px}.gLeg span{display:inline-flex;align-items:center;gap:6px;cursor:pointer}.gLeg i{width:14px;height:3px;border-radius:2px;display:inline-block}',
    '.gGrid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}',
    '.gDot{border:1px solid var(--line);border-radius:10px;background:#0a0e19;padding:10px}.gDot b{font-size:13px;font-weight:600}.gDot .m{font-size:11.5px;color:var(--muted);margin-top:2px}',
    '.gDot svg{display:block;width:100%;height:46px;margin-top:6px;overflow:visible}.gDot text{fill:var(--muted);font:10.5px var(--sans)}'
  ].join('\n');
  document.head.appendChild(css);

  var root = document.createElement('div'); root.id = 'gRoot'; root.hidden = true; document.body.appendChild(root);
  var chip = document.createElement('div'); chip.id = 'gChip'; chip.hidden = true; chip.setAttribute('role', 'status'); document.body.appendChild(chip);
  var gToast = document.createElement('div'); gToast.id = 'gToast'; gToast.setAttribute('aria-live', 'polite'); document.body.appendChild(gToast);
  var toastT = 0;
  function toast(msg) { // 앱이 떠 있으면 앱의 알림, 아니면 단체 실행 알림
    if (G && allLoaded && $('sim') && !$('sim').hidden) { try { G.toast({ kind: 'ms', y: G.S ? G.S.years : 0, text: msg }); return; } catch (e) {} }
    gToast.textContent = msg; gToast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { gToast.classList.remove('on'); }, 2800);
  }
  function show(html) {
    var fresh = root.hidden || root.dataset.k !== html.slice(0, 60); root.dataset.k = html.slice(0, 60);
    var sc = root.firstChild ? root.firstChild.scrollTop : 0;
    root.innerHTML = '<div class="gCard" role="dialog" aria-modal="true">' + html + '</div>'; root.hidden = false;
    if (!fresh) { root.firstChild.scrollTop = sc; return; }
    var f = root.querySelector('input,button.pri'); if (f) setTimeout(function () { try { f.focus(); } catch (e) {} }, 30);
  }
  function hideRoot() { root.hidden = true; root.innerHTML = ''; }

  /* ---------- 시작 화면에 '단체 실행' 버튼 ---------- */
  function addHomeBtn() {
    var hb = document.querySelector('#home .hmBtns'); if (!hb || $('gHomeBtn') || !$('hmNo')) return;
    var b = document.createElement('button'); b.id = 'gHomeBtn'; b.type = 'button'; b.className = 'btn';
    b.textContent = homeLang() === 'en' ? '👥 Group play' : '👥 단체 실행';
    b.title = homeLang() === 'en' ? 'Play together: one managing spectator watches everyone\'s planet' : '여럿이 함께: 관리/관전자 한 명이 모든 팀원의 행성을 지켜봅니다';
    hb.appendChild(b);
    b.addEventListener('click', function () { LANG = homeLang(); openChoose(); });
  }
  var hm0 = $('home');
  if (hm0) { new MutationObserver(addHomeBtn).observe(hm0, { childList: true, subtree: true }); addHomeBtn(); }

  function openChoose() {
    show('<div class="gKick">GROUP PLAY</div><h2>' + L('단체 실행', 'Group play') + '</h2>' +
      '<p class="gSub">' + L('관리/관전자(MS) 한 명이 코드를 만들고, 팀원들이 그 코드로 들어옵니다. 팀원은 각자 항성·행성·첫 생명을 정해 자기 행성의 진화를 돌리고, MS는 모든 행성을 한 화면에서 지켜봅니다.', 'One managing spectator (MS) creates a code and teammates join with it. Each teammate sets up their own star, planet and first life and runs its evolution while the MS watches every planet on one screen.') + '</p>' +
      '<div class="gChoice"><button type="button" data-g="host"><b>' + L('관리/관전자 코드 만들기', 'Create a managing spectator code') + '</b><span>' + L('새 그룹을 만들고 MS가 됩니다. 이 창을 닫으면 코드가 사라집니다.', 'Create a new group and become its MS. Closing this page cancels the code.') + '</span></button>' +
      '<button type="button" data-g="join"><b>' + L('그룹 입장하기', 'Join a group') + '</b><span>' + L('MS에게 받은 5자리 코드와 닉네임을 입력합니다.', 'Enter the 5-character code from your MS and a nickname.') + '</span></button></div>' +
      '<div class="gBtns"><button type="button" class="btn" data-g="back">' + L('← 돌아가기', '← Back') + '</button></div>');
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var g = b.getAttribute('data-g');
    if (g === 'back') { hideRoot(); return; }
    if (g === 'host') { hostCreate(); return; }
    if (g === 'join') { openJoin(); return; }
    if (g === 'joinGo') { memberJoin(); return; }
    if (g === 'kick') { hostKick(b.getAttribute('data-id')); return; }
    if (g === 'setup') { hostSetup(); return; }
    if (g === 'force') { hostStartAll(); return; }
    if (g === 'retry') { location.reload(); return; }
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); memberJoin(); } });
  root.addEventListener('input', function (e) { if (e.target.id === 'gCodeIn') { var v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (v !== e.target.value) e.target.value = v; } });

  function openJoin(err, code, nick) {
    var saved = ''; try { saved = localStorage.getItem('grp-nick') || ''; } catch (e) {}
    show('<div class="gKick">GROUP PLAY</div><h2>' + L('그룹 입장하기', 'Join a group') + '</h2>' +
      '<label class="gField"><span>' + L('그룹 코드 (대문자 영어 + 숫자 5자리)', 'Group code (5 letters and digits)') + '</span><input id="gCodeIn" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(code || '') + '" placeholder="A1B2C"></label>' +
      '<label class="gField"><span>' + L('닉네임', 'Nickname') + '</span><input id="gNickIn" class="nick" maxlength="16" autocomplete="nickname" value="' + esc(nick || saved) + '" placeholder="' + L('예: 바다세균', 'e.g. Algae') + '"></label>' +
      '<p class="gErr" id="gErr">' + esc(err || '') + '</p>' +
      '<div class="gBtns"><button type="button" class="btn" data-g="back">' + L('취소', 'Cancel') + '</button><button type="button" class="btn pri" data-g="joinGo">' + L('입장', 'Join') + '</button></div>');
  }

  /* ==================================================================
     MS (관리/관전자)
     ================================================================== */
  var H = null; // MS 상태
  function hostCreate() {
    show('<p class="gNote"><span class="gSpin"></span>' + L('그룹을 만드는 중…', 'Creating the group…') + '</p>');
    loadPeer().then(function () { hostOpen(0); }, function (e) { hostFail(e); });
  }
  function hostFail(e) {
    show('<h2>' + L('그룹을 만들지 못했어요', 'Could not create the group') + '</h2><p class="gSub">' + esc(netErr(e)) + '</p><div class="gBtns"><button type="button" class="btn" data-g="back">' + L('닫기', 'Close') + '</button><button type="button" class="btn pri" data-g="host">' + L('다시 시도', 'Try again') + '</button></div>');
  }
  function hostOpen(tries) {
    var code = genCode();
    var peer = new window.Peer(PEER_PREFIX + code, peerOpts());
    var opened = false;
    peer.on('open', function () {
      opened = true;
      H = { peer: peer, code: code, members: new Map(), phase: 'lobby', focus: null, reps: new Map(), game: 0 };
      document.body.classList.add('gHost');
      var hm = $('home'); if (hm) hm.hidden = true;
      window.addEventListener('beforeunload', function () { H.members.forEach(function (m) { sendRaw(m.conn, { t: 'bye' }); }); try { peer.destroy(); } catch (e) {} });
      renderHost();
      requestAnimationFrame(pump);
      setInterval(hostTick, 500);
    });
    peer.on('connection', function (conn) { hostConn(conn); });
    peer.on('disconnected', function () { if (H && !peer.destroyed) setTimeout(function () { try { peer.reconnect(); } catch (e) {} }, 1000); });
    peer.on('error', function (err) {
      if (!opened && err.type === 'unavailable-id' && tries < 5) { try { peer.destroy(); } catch (e) {} hostOpen(tries + 1); return; }
      if (!opened) { try { peer.destroy(); } catch (e) {} hostFail(err); return; }
      console.warn('[group] peer error', err.type);
    });
  }
  var nextId = 1;
  function hostConn(conn) {
    var m = { id: 'm' + (nextId++), conn: conn, nick: '?', ok: false, part: false, phase: 'lobby', ready: false, scr: 0, st: null, img: null, gen: 0, init: null, log: null, fin: null, gone: false };
    conn.on('data', function (d) { recvRaw(conn, d, function (msg) { hostMsg(m, msg); }); });
    conn.on('close', function () { hostGone(m); });
    conn.on('error', function () { hostGone(m); });
  }
  function hostGone(m) {
    if (m.gone || !H) return; m.gone = true;
    if (!m.part || H.phase === 'lobby') H.members.delete(m.id);
    if (H.focus === m.id) closeFocus();
    renderHost(); broadcastRoster(); maybeAutoStart();
  }
  function roster() { var a = []; H.members.forEach(function (m) { if (m.ok && !m.gone) a.push({ id: m.id, nick: m.nick, part: m.part }); }); return a; }
  function broadcastRoster() { if (!H) return; var r = roster(); H.members.forEach(function (m) { if (m.ok) sendRaw(m.conn, { t: 'roster', list: r }); }); }
  function hostMsg(m, msg) {
    if (!msg || !msg.t) return;
    if (msg.t === 'hello') {
      var nick = String(msg.nick || '').trim().slice(0, 16) || L('팀원', 'Member');
      var taken = false; H.members.forEach(function (o) { if (o !== m && o.ok && !o.gone && o.nick === nick) taken = true; });
      if (taken) { sendRaw(m.conn, { t: 'deny', why: 'nick' }); setTimeout(function () { try { m.conn.close(); } catch (e) {} }, 400); return; }
      m.nick = nick; m.ok = true; H.members.set(m.id, m);
      sendRaw(m.conn, { t: 'welcome', you: m.id, code: H.code, phase: H.phase === 'lobby' ? 'lobby' : 'wait' });
      broadcastRoster(); renderHost(); return;
    }
    if (!m.ok) return;
    if (msg.t === 'scr') { m.scr = msg.scr; m.ready = !!msg.ready; renderHost(); maybeAutoStart(); return; }
    if (msg.t === 'init') { m.gen = msg.gen; m.init = msg.info; m.log = { b: [], x: [], n: 0 }; m.fin = null; m.phase = 'sim'; dropRep(m.id); if (H.focus === m.id) openFocus(m.id); else renderHost(); return; }
    if (msg.t === 'ops') {
      if (!m.log || msg.gen !== m.gen) return;
      if (msg.n.length) { m.log.b.push(Float64Array.from(msg.n)); m.log.n += msg.n.length; }
      for (var i = 0; i < msg.x.length; i++) m.log.x[msg.xf + i] = msg.x[i];
      return;
    }
    if (msg.t === 'st') { m.st = msg; if (msg.ended) m.phase = 'ended'; var rp = H.reps.get(m.id); if (rp && rp.api && rp.inited && msg.gen === m.gen) try { rp.api.setMirror(msg); } catch (e) {} updTile(m); return; }
    if (msg.t === 'img') { m.img = msg.d; updTile(m); return; }
    if (msg.t === 'fin') { if (msg.gen === m.gen) { m.fin = msg.stats; m.phase = 'ended'; renderHost(); } return; }
  }
  function hostKick(id) {
    var m = H.members.get(id); if (!m) return;
    sendRaw(m.conn, { t: 'kick' });
    m.part = false; H.members.delete(id);
    setTimeout(function () { try { m.conn.close(); } catch (e) {} }, 400);
    if (H.focus === id) closeFocus();
    dropRep(id); broadcastRoster(); renderHost(); maybeAutoStart();
  }
  function parts() { var a = []; H.members.forEach(function (m) { if (m.part && m.ok) a.push(m); }); return a; }
  function resetMember(m) { m.skip = false; m.part = true; m.ready = false; m.scr = 0; m.phase = 'setup'; m.fin = null; m.init = null; m.log = null; m.st = null; m.img = null; }
  function hostSetup() {
    var n = 0;
    H.members.forEach(function (m) { if (m.ok && !m.gone) { resetMember(m); n++; sendRaw(m.conn, { t: 'setup' }); } });
    if (!n) return;
    H.phase = 'setup'; H.game++; broadcastRoster(); renderHost();
  }
  function maybeAutoStart() {
    if (!H || H.phase !== 'setup') return;
    var p = parts().filter(function (m) { return !m.gone; }); if (!p.length) return;
    if (p.every(function (m) { return m.ready; })) hostStartAll();
  }
  function hostStartAll() {
    if (H.phase !== 'setup') return;
    H.phase = 'sim';
    parts().forEach(function (m) { if (!m.gone) { m.phase = 'sim'; sendRaw(m.conn, { t: 'start' }); } });
    renderHost();
  }
  function hostNewGame() {
    closeFocus(); closeStats();
    H.reps.forEach(function (r, id) { dropRep(id); });
    H.members.forEach(function (m, id) { if (m.gone) H.members.delete(id); });
    H.members.forEach(function (m) { if (m.ok && !m.gone) { resetMember(m); sendRaw(m.conn, { t: 'new' }); } });
    H.phase = 'setup'; H.game++; broadcastRoster(); renderHost();
  }
  function hostEndAll(b) { // 두 번 눌러야 실행 (실수 방지)
    if (!b.classList.contains('arm')) {
      b.classList.add('arm'); b.textContent = '⏹ ' + L('한 번 더 누르면 모두 끝냅니다', 'Press again to end all');
      clearTimeout(b._t); b._t = setTimeout(function () { if (b.isConnected) { b.classList.remove('arm'); b.textContent = '⏹ ' + L('모두 지금 끝내기', 'End all now'); } }, 3500);
      return;
    }
    parts().forEach(function (m) { if (m.gone || m.fin) return; if (!m.init) m.skip = true; sendRaw(m.conn, { t: 'end' }); });
    toast(L('모든 팀원의 행성을 끝내는 중…', 'Ending every planet…')); renderGrid();
  }
  function allEnded() { var p = parts().filter(function (m) { return !m.gone || m.fin; }); return p.length > 0 && p.every(function (m) { return m.fin || m.gone || m.skip; }) && p.some(function (m) { return m.fin; }); }

  /* MS 화면 그리기 */
  var gridEl = null, focusEl = null, statsEl = null;
  function renderHost() {
    if (!H) return;
    if (H.phase === 'lobby' || H.phase === 'setup') {
      if (gridEl) gridEl.hidden = true;
      var ms = '<li><span class="nm">' + L('나 (관리/관전자)', 'Me (managing spectator)') + '</span><span class="ms">MS</span></li>';
      var rows = '', nReady = 0, nP = 0;
      H.members.forEach(function (m) {
        if (!m.ok) return;
        var tag = '';
        if (H.phase === 'setup') {
          if (!m.part) tag = '<span class="tg">' + L('다음 게임부터 참여', 'Joins next game') + '</span>';
          else if (m.gone) tag = '<span class="tg" style="color:var(--bad)">' + L('연결 끊김', 'Disconnected') + '</span>';
          else { nP++; if (m.ready) nReady++; tag = m.ready ? '<span class="tg ok">✓ ' + L('조정 완료', 'Ready') + '</span>' : '<span class="tg">' + L('조정 중', 'Adjusting') + ' · ' + esc(stepNames()[m.scr] || '') + '</span>'; }
        } else if (m.gone) tag = '<span class="tg" style="color:var(--bad)">' + L('연결 끊김', 'Disconnected') + '</span>';
        rows += '<li><span class="nm">' + esc(m.nick) + '</span>' + tag + '<button type="button" class="x" data-g="kick" data-id="' + m.id + '" aria-label="' + esc(m.nick) + ' ' + L('추방', 'remove') + '">' + L('추방', 'Remove') + '</button></li>';
      });
      var cnt = 0; H.members.forEach(function (m) { if (m.ok && !m.gone) cnt++; });
      var head = '<div class="gKick">GROUP PLAY · MANAGING SPECTATOR</div><h2>' + (H.phase === 'lobby' ? L('그룹 코드', 'Group code') : L('팀원들이 설정하는 중', 'Teammates are setting up')) + '</h2>' +
        '<div class="gCode" aria-label="' + L('그룹 코드', 'Group code') + '">' + H.code + '</div>' +
        '<p class="gNote">' + L('팀원에게 이 코드를 알려 주세요. 이 창을 닫으면 코드가 사라지고 그룹이 끝납니다.', 'Share this code with your teammates. Closing this page cancels the code and ends the group.') + '</p>';
      var btns = H.phase === 'lobby'
        ? '<div class="gBtns"><button type="button" class="btn pri" data-g="setup"' + (cnt ? '' : ' disabled') + '>' + L('시뮬 설정 시작', 'Start simulation setup') + (cnt ? ' (' + cnt + L('명', '') + ')' : '') + '</button></div>' + (cnt ? '' : '<p class="gNote"><span class="gSpin"></span>' + L('팀원을 기다리는 중…', 'Waiting for teammates…') + '</p>')
        : '<p class="gNote">' + L('팀원은 항성 → 행성 → 유전체 → 시뮬레이션 설정을 자유롭게 오가며 조정하고, 끝나면 \'조정 완료\'를 누릅니다. 모두 조정을 마치면 자동으로 함께 시작합니다.', 'Teammates move freely between the star, planet, genome and simulation steps, then press "Ready". Everyone starts together once all are ready.') + ' <b>' + nReady + ' / ' + nP + '</b></p>' +
          '<div class="gBtns"><button type="button" class="btn pri" data-g="force">' + L('지금 모두 강제 시작', 'Force start everyone now') + '</button></div>';
      show(head + '<ul class="gList">' + ms + rows + '</ul>' + btns);
      return;
    }
    hideRoot(); if (!statsEl || statsEl.hidden) renderGrid();
  }
  function renderGrid() {
    if (!gridEl) {
      gridEl = document.createElement('div'); gridEl.id = 'gGrid'; document.body.appendChild(gridEl);
      gridEl.addEventListener('click', function (e) {
        var t = e.target.closest('[data-m]'); if (t) { openFocus(t.getAttribute('data-m')); return; }
        var b = e.target.closest('button'); if (!b) return;
        if (b.id === 'gStatsBtn') openStats(); else if (b.id === 'gNewBtn') hostNewGame(); else if (b.id === 'gEndBtn') hostEndAll(b);
      });
      window.addEventListener('resize', function () { if (gridEl && !gridEl.hidden) layoutTiles(); });
    }
    if (focusEl && !focusEl.hidden) return;
    gridEl.hidden = false;
    var p = parts(), done = allEnded();
    var nEnd = p.filter(function (m) { return m.fin; }).length;
    gridEl.innerHTML = '<div class="gBar"><span class="t">' + L('단체 실행', 'Group play') + '<em>' + H.code + '</em></span><span class="s">' +
      (done ? L('모든 팀원의 행성이 끝났어요', 'Every planet has ended') : L('팀원 화면을 누르면 그 행성을 자세히 볼 수 있어요', 'Click a teammate to explore their planet')) + ' · ' + L('종료', 'ended') + ' ' + nEnd + ' / ' + p.length + '</span>' +
      (done ? '' : '<button type="button" class="btn" id="gEndBtn" title="' + L('아직 진행 중인 모든 행성을 지금 상태에서 끝내고 통계를 엽니다', 'End every running planet as it is now, so the statistics can open') + '">⏹ ' + L('모두 지금 끝내기', 'End all now') + '</button>') +
      '<button type="button" class="btn" id="gStatsBtn"' + (done ? '' : ' disabled title="' + L('모든 행성이 끝나면 볼 수 있어요', 'Available once every planet has ended') + '"') + '>📊 ' + L('통계 보기', 'View statistics') + '</button>' +
      '<button type="button" class="btn pri" id="gNewBtn"' + (done ? '' : ' disabled') + '>' + L('새 게임 시작', 'Start a new game') + '</button></div>' +
      '<div class="gTiles" id="gTiles">' + p.map(function (m) { return '<button type="button" class="gTile" data-m="' + m.id + '" id="gt-' + m.id + '" aria-label="' + esc(m.nick) + '"><div class="wait">' + L('화면을 받는 중…', 'Waiting for screen…') + '</div><img alt="" hidden><div class="lb"><span class="nm">' + esc(m.nick) + '</span><span class="st"></span></div><div class="ag"></div></button>'; }).join('') + '</div>';
    layoutTiles(); p.forEach(updTile);
  }
  var thumbW = 360;
  function layoutTiles() {
    var el = $('gTiles'); if (!el) return; var n = Math.max(1, el.children.length);
    var W = el.clientWidth || innerWidth, Hh = el.clientHeight || innerHeight, best = 1, bs = 0;
    for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), w = (W - 8 * (c + 1)) / c, h = (Hh - 8 * (r + 1)) / r, s = Math.min(w, h * 2); if (s > bs) { bs = s; best = c; } }
    el.style.gridTemplateColumns = 'repeat(' + best + ',minmax(0,1fr))';
    thumbW = Math.max(240, Math.min(720, Math.round(bs * Math.min(2, devicePixelRatio || 1))));
  }
  function updTile(m) {
    var el = $('gt-' + m.id); if (!el) return;
    var img = el.querySelector('img'), w = el.querySelector('.wait'), s = el.querySelector('.st'), a = el.querySelector('.ag');
    if (m.img && img.getAttribute('src') !== m.img) { img.src = m.img; img.hidden = false; w.hidden = true; }
    var st = m.st || {};
    var tx = '', cl = '';
    if (m.gone) { tx = L('연결 끊김', 'Disconnected'); cl = 'off'; }
    else if (m.fin || st.ended) { tx = '✓ ' + L('종료', 'Ended'); cl = 'end'; }
    else if (st.pend) { tx = '❓ ' + L('결정 고르는 중', 'Choosing a decision'); cl = 'pz'; }
    else if (st.playing === false) { tx = '⏸ ' + L('일시정지', 'Paused'); cl = 'pz'; }
    else if (st.yrs != null) tx = '▶ ' + L('진행 중', 'Running');
    if (H.focus === m.id) tx += ' · ' + L('보는 중', 'Watching');
    s.textContent = tx; s.className = 'st ' + cl;
    a.innerHTML = st.yrs != null ? esc(fmtYears(st.yrs)) + '<small>' + L('살아 있는 종 ', 'Living species ') + st.sp + ' · ' + L('개체군 ', 'Populations ') + st.pop + '</small>' : '';
  }
  function hostTick() {
    if (!H) return;
    var gridOn = gridEl && !gridEl.hidden && (!focusEl || focusEl.hidden) && (!statsEl || statsEl.hidden);
    H.members.forEach(function (m) {
      if (!m.ok || m.gone || !m.part) return;
      var want = gridOn && (m.phase === 'sim' || m.phase === 'ended') ? thumbW : 0;
      if (m.thumbW !== want) { m.thumbW = want; sendRaw(m.conn, { t: 'thumb', w: want }); }
    });
    if (gridOn) { var sb = $('gStatsBtn'); if (sb && sb.disabled === allEnded()) renderGrid(); }
  }

  /* 한 팀원 자세히 보기: 관전 틀(iframe)에서 기록을 다시 계산 */
  var MAX_REPS = 3;
  function dropRep(id) { var r = H && H.reps.get(id); if (!r) return; try { r.ifr.remove(); } catch (e) {} H.reps.delete(id); }
  function ensureRep(m) {
    var r = H.reps.get(m.id);
    if (r && r.gen === m.gen) return r;
    if (r) dropRep(m.id);
    if (H.reps.size >= MAX_REPS) { var old = null; H.reps.forEach(function (x, id) { if (id !== H.focus && (!old || x.used < old.used)) old = { id: id, used: x.used }; }); if (old) dropRep(old.id); }
    var ifr = document.createElement('iframe');
    ifr.title = m.nick;
    ifr.__gls = m.init.ls || {};
    ifr.src = 'index.html?grpView=1&lang=' + (m.init.lang === 'en' ? 'en' : 'ko') + (Q.get('grpHost') ? '&grpHost=' + encodeURIComponent(Q.get('grpHost')) : '');
    r = { ifr: ifr, gen: m.gen, cur: { b: 0, i: 0, k: 0 }, api: null, inited: false, used: now(), caught: false };
    focusEl.querySelector('.gFrames').appendChild(ifr);
    H.reps.set(m.id, r);
    return r;
  }
  function openFocus(id) {
    var m = H.members.get(id); if (!m || !m.init) { toast(L('이 팀원의 행성은 아직 시작 전이에요', 'This planet has not started yet')); return; }
    if (!focusEl) {
      focusEl = document.createElement('div'); focusEl.id = 'gFocus';
      focusEl.innerHTML = '<div class="gBar"><button type="button" class="btn" id="gBack">← ' + L('분할 화면으로', 'Back to split view') + '</button><span class="t" id="gFName"></span><span class="s"><span id="gFInfo"></span><span id="gFLag" class="gWarn"></span></span></div><div class="gFrames"><div class="gSyncBox" id="gSync"><div><span class="gSpin"></span><span id="gSyncT"></span><div class="gProg"><i id="gSyncP"></i></div></div></div></div>';
      document.body.appendChild(focusEl);
      focusEl.querySelector('#gBack').addEventListener('click', closeFocus);
    }
    if (H.focus && H.focus !== id) { var pm = H.members.get(H.focus); if (pm) sendRaw(pm.conn, { t: 'lock', on: false }); }
    H.focus = id;
    var r = ensureRep(m); r.used = now();
    H.reps.forEach(function (x) { x.ifr.classList.toggle('on', x === r); });
    focusEl.hidden = false; if (gridEl) gridEl.hidden = true;
    $('gFName').textContent = m.nick;
    var inf = $('gFInfo'); delete inf.dataset.mm;
    inf.textContent = L('재생·속도는 지금 MS가 조절합니다 (팀원 쪽은 잠김) · \'기록 타임랩스\'로 지난 진화 다시 보기 가능 · 개입 불가', 'You control play and speed now (locked for the teammate) · Use "Record timelapse" to replay the past · No interference');
    sendRaw(m.conn, { t: 'lock', on: true });
    syncBox(r, m);
    try { r.ifr.contentWindow.focus(); } catch (e) {}
  }
  function closeFocus() {
    if (!H || !H.focus) { if (focusEl) focusEl.hidden = true; return; }
    var m = H.members.get(H.focus); if (m) sendRaw(m.conn, { t: 'lock', on: false });
    H.focus = null; if (focusEl) focusEl.hidden = true;
    if (H.phase === 'sim') renderGrid();
  }
  function syncBox(r, m) {
    var box = $('gSync'); if (!box || H.focus !== m.id) return;
    var tot = m.log ? m.log.n : 0, pos = 0;
    for (var i = 0; i < r.cur.b && m.log; i++) pos += m.log.b[i].length; pos += r.cur.i;
    var behind = !r.inited || (!r.first && tot - pos > 600);
    if (r.inited && tot - pos <= 600) r.first = true;
    box.hidden = !behind;
    var lag = $('gFLag'); if (lag) lag.textContent = r.first && tot - pos > 600 ? ' · ' + L('팀원보다 조금 늦게 따라가는 중…', 'catching up with the teammate…') : '';
    if (behind) { $('gSyncT').textContent = r.inited ? L('팀원의 행성을 따라 계산하는 중…', 'Catching up with this planet…') : L('관전 화면을 준비하는 중…', 'Preparing the spectator view…'); $('gSyncP').style.width = (tot ? Math.round(100 * pos / tot) : 0) + '%'; }
    if (r.api) try { r.api.synced(!behind); } catch (e) {}
    var inf = $('gFInfo');
    if (inf && r.api && r.api.mismatch && r.api.mismatch() && !inf.dataset.mm) { inf.dataset.mm = 1; inf.innerHTML = esc(inf.textContent) + ' · <span class="gWarn">' + L('⚠ 기기 차이로 이 화면이 팀원 화면과 조금 다를 수 있어요', '⚠ Device differences: this view may drift slightly from the teammate\'s') + '</span>'; }
  }
  function pump() {
    requestAnimationFrame(pump);
    if (!H) return;
    var t0 = now();
    H.reps.forEach(function (r, id) {
      var m = H.members.get(id); if (!m || !m.log) return;
      if (!r.api) { try { var a = r.ifr.contentWindow && r.ifr.contentWindow.__GREPL; if (a && a.ready) { r.api = a; a.onCtl(function (c) { var mm = H.members.get(id); if (mm && H.focus === id) sendRaw(mm.conn, Object.assign({ t: 'ctl' }, c)); }); } } catch (e) {} }
      if (!r.api) return;
      if (!r.inited) { try { r.api.init(m.init); r.inited = true; } catch (e) { console.error(e); return; } }
      var focused = H.focus === id;
      var budget = focused ? (r.caught ? 12 : 28) : Math.max(0, Math.min(3, 18 - (now() - t0)));
      if (budget > 0) try { r.caught = r.api.apply(m.log, r.cur, budget); } catch (e) { console.error('[group] apply', e); }
      if (focused) syncBox(r, m);
    });
  }

  /* ==================================================================
     통계 (모든 팀원의 행성을 비교)
     ================================================================== */
  var SER = [ // 시간에 따른 값 (엔진의 기록 S.hist 에서)  [키, 이름(ko), 이름(en), 설명(ko), 설명(en), 형식]
    ['sp', '살아 있는 종 수', 'Living species', '그 시점에 살아 있던 종의 수', 'Species alive at that time', 'n'],
    ['n', '개체군 수', 'Populations', '지도 위 개체군(같은 유전형 무리)의 수', 'Number of populations (groups of the same genotype) on the map', 'n'],
    ['bio', '총 생물량', 'Total biomass', '모든 개체군의 생물량 합', 'Biomass summed over all populations', 'n'],
    ['T', '표면 기온 (°C)', 'Surface temperature (°C)', '행성 전체 평균 표면 온도', 'Global mean surface temperature', 'n'],
    ['O2', '산소 분압', 'Oxygen (partial pressure)', '대기 산소. 0.002 bar를 넘으면 대산화 사건', 'Atmospheric oxygen. Above 0.002 bar counts as the Great Oxidation Event', 'p'],
    ['CO2', '이산화탄소 분압', 'CO₂ (partial pressure)', '대표 온실기체이자 광합성 재료', 'Main greenhouse gas and the raw material of photosynthesis', 'p'],
    ['CH4', '메탄 분압', 'Methane (partial pressure)', '강한 온실기체. 산소가 늘면 파괴됨', 'Strong greenhouse gas, destroyed as oxygen rises', 'p'],
    ['P', '지표 기압 (bar)', 'Surface pressure (bar)', '모든 기체를 합친 총 기압', 'Total pressure of all gases', 'n'],
    ['land', '육지 개체군 비율 (%)', 'Populations on land (%)', '전체 개체군 가운데 뭍에 사는 비율', 'Share of populations living on land', 'n'],
    ['fP', '광합성 생물량 비율 (%)', 'Photosynthetic biomass (%)', '생물량 가운데 광합성으로 사는 몫', 'Share of biomass living by photosynthesis', 'n'],
    ['fH', '소비자 생물량 비율 (%)', 'Consumer biomass (%)', '생물량 가운데 다른 생물을 먹고 사는 몫', 'Share of biomass living by eating others', 'n'],
    ['H', '다양성 지수 (섀넌 H)', 'Diversity (Shannon H)', '종이 많고 고르게 퍼질수록 큼', 'Larger when there are more species, more evenly spread', 'n'],
    ['xTL', '먹이사슬 길이', 'Food-chain length', '가장 높은 영양 단계', 'Highest trophic level', 'n'],
    ['stab', '생태계 안정성 (점)', 'Ecosystem stability (pts)', '0–100', '0–100', 'n']
  ];
  var FIN = [ // 끝난 뒤의 기록 [키, ko, en, 형식(y: 시간, p: 압력, 그 밖: 수)]
    ['life', '생명이 이어진 시간', 'Life lasted', 'y'], ['spTot', '출현한 종 (총)', 'Species that appeared'], ['spMax', '동시에 살았던 최대 종 수', 'Most species at once'],
    ['nMax', '최대 개체군 수', 'Peak populations'], ['bioMax', '최대 생물량', 'Peak biomass'], ['xTL', '가장 긴 먹이사슬', 'Longest food chain'],
    ['Hmax', '최대 다양성 지수', 'Peak diversity (H)'], ['O2max', '최대 산소 분압', 'Peak oxygen', 'p'], ['Tmin', '최저 기온 (°C)', 'Coldest (°C)'], ['Tmax', '최고 기온 (°C)', 'Hottest (°C)'],
    ['msN', '도달한 이정표', 'Milestones reached'], ['ach', '업적', 'Achievements'], ['score', '점수', 'Score'],
    ['tGoe', '대산화 사건', 'Great Oxidation', 'y'], ['tMulti', '다세포 생물', 'Multicellular life', 'y'], ['tLand', '육지 진출', 'Life on land', 'y'], ['tSmart', '지적 생명체', 'Intelligent life', 'y']
  ];
  var COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
  function fmtCol(c, v) { return v == null || !isFinite(v) ? '—' : c[3] === 'y' ? fmtYears(v) : c[3] === 'p' ? fmtP(v) : fmtNum(v); }
  function closeStats() { if (statsEl) statsEl.hidden = true; }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sd(a) { if (a.length < 2) return NaN; var m = mean(a); return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (a.length - 1)); }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; }
  function pearson(x, y) { var n = x.length; if (n < 3) return NaN; var mx = mean(x), my = mean(y), a = 0, b = 0, c = 0; for (var i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) * (x[i] - mx); c += (y[i] - my) * (y[i] - my); } return b && c ? a / Math.sqrt(b * c) : NaN; }
  function openStats() {
    var data = parts().filter(function (m) { return m.fin; }).map(function (m, i) { return { m: m, nick: m.nick, f: m.fin, col: i }; });
    if (!data.length) return;
    if (!statsEl) {
      statsEl = document.createElement('div'); statsEl.id = 'gStats'; statsEl.setAttribute('role', 'dialog'); statsEl.setAttribute('aria-label', L('그룹 통계', 'Group statistics')); document.body.appendChild(statsEl);
      statsEl.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.id === 'gsClose') { closeStats(); if (H.phase === 'sim') renderGrid(); }
        else if (b.id === 'gsNew') hostNewGame();
        else if (b.id === 'gsCsv') downloadCsv(statsEl._data);
        else if (b.dataset.ser) { statsEl._ser = b.dataset.ser; drawSeries(statsEl._data); }
        else if (b.dataset.band) { statsEl._band = !statsEl._band; drawSeries(statsEl._data); }
        else if (b.dataset.rng) { statsEl._rng = b.dataset.rng; drawSeries(statsEl._data); }
      });
    }
    if (gridEl) gridEl.hidden = true;
    statsEl._data = data; statsEl._ser = statsEl._ser || 'sp'; statsEl._rng = statsEl._rng || 'all';
    var many = data.length > 8;
    data.forEach(function (d, i) { d.color = many ? 'rgba(200,210,230,.55)' : COLORS[i]; });
    var h = '<div class="in"><div class="gBar" style="border:0;padding:0 0 8px;background:none"><span class="t">📊 ' + L('그룹 통계', 'Group statistics') + '<em>' + H.code + '</em></span><span class="s">' + data.length + L('개 행성 비교', ' planets compared') + '</span>' +
      '<button type="button" class="btn" id="gsCsv">' + L('CSV로 저장', 'Save as CSV') + '</button><button type="button" class="btn" id="gsClose">' + L('← 분할 화면', '← Split view') + '</button><button type="button" class="btn pri" id="gsNew">' + L('새 게임 시작', 'Start a new game') + '</button></div>';
    // 1. 시간에 따른 변화
    h += '<h3>' + L('시간에 따른 변화', 'Change over time') + '</h3><p class="n">' + L('가로축은 첫 생명이 생긴 뒤 흐른 시간입니다. 선 위에 마우스를 올리면 그 시점의 값이 팀원별로 나옵니다. 팀원이 고른 재생 속도와 관계없이 행성 시간 기준으로 맞춰 그렸습니다.', 'The horizontal axis is time since the first life appeared. Hover to read each planet\'s value at that time. Planets are aligned by planet time, regardless of playback speed.') + '</p>' +
      '<div class="gChips" id="gsSer">' + SER.map(function (s) { return '<button type="button" data-ser="' + s[0] + '">' + esc(L(s[1], s[2])) + '</button>'; }).join('') + '<button type="button" data-band="1" id="gsBand">' + L('평균 ± 표준편차 띠', 'Mean ± SD band') + '</button></div>' +
      '<div class="gChips" role="group" aria-label="' + L('기간', 'Range') + '"><span class="gl">' + L('기간', 'Range') + '</span><button type="button" data-rng="1e9">' + L('처음 10억 년', 'First 1 Gyr') + '</button><button type="button" data-rng="3e9">' + L('처음 30억 년', 'First 3 Gyr') + '</button><button type="button" data-rng="all">' + L('전체 기간', 'Whole run') + '</button></div>' +
      '<div class="gChart" id="gsChart"></div><p class="n" id="gsSerDesc"></p>';
    // 2. 최종 기록 표 + 요약 통계
    var cols = FIN.filter(function (c) { return data.some(function (d) { return d.f.fin[c[0]] != null; }); });
    h += '<h3>' + L('최종 기록과 요약 통계', 'Final records and summary statistics') + '</h3><p class="n">' + L('아래 다섯 줄은 행성들 사이의 평균·중앙값·표준편차(표본)·최솟값·최댓값입니다. 시각 열(대산화 사건 등)은 그 일이 처음 일어난 때이고, — 는 일어나지 않았다는 뜻입니다.', 'The last five rows give the mean, median, sample standard deviation, minimum and maximum across planets. Time columns (Great Oxidation and so on) show when it first happened; a dash means it never happened.') + '</p>';
    h += '<div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('팀원', 'Teammate') + '</th><th>' + L('결말', 'Ending') + '</th>' + cols.map(function (c) { return '<th>' + esc(L(c[1], c[2])) + '</th>'; }).join('') + '</tr></thead><tbody>';
    data.forEach(function (d) { h += '<tr><td>' + (many ? '' : '<i style="display:inline-block;width:10px;height:3px;border-radius:2px;margin-right:7px;vertical-align:middle;background:' + d.color + '"></i>') + esc(d.nick) + '</td><td>' + esc(d.f.ending || '') + '</td>' + cols.map(function (c) { return '<td>' + fmtCol(c, d.f.fin[c[0]]) + '</td>'; }).join('') + '</tr>'; });
    var agg = [['평균', 'Mean', mean], ['중앙값', 'Median', median], ['표준편차', 'SD', sd], ['최솟값', 'Min', function (a) { return Math.min.apply(null, a); }], ['최댓값', 'Max', function (a) { return Math.max.apply(null, a); }]];
    agg.forEach(function (g) { h += '<tr class="sum"><td>' + L(g[0], g[1]) + '</td><td></td>' + cols.map(function (c) { var a = data.map(function (d) { return d.f.fin[c[0]]; }).filter(function (v) { return v != null && isFinite(v); }); if (!a.length) return '<td>—</td>'; return '<td>' + fmtCol(c, g[2](a)) + '</td>'; }).join('') + '</tr>'; });
    h += '</tbody></table></div>';
    // 3. 분포 (점 그림)
    h += '<h3>' + L('행성마다 얼마나 다른가 (분포)', 'How much the planets differ (distribution)') + '</h3><p class="n">' + L('점 하나가 행성 하나입니다. 세로 금색 선은 평균(값이 30배 넘게 벌어지면 로그 눈금의 기하 평균), 옅은 띠는 ±1 표준편차입니다. 띠가 넓을수록 설정 차이가 결과를 크게 갈랐다는 뜻입니다.', 'Each dot is one planet. The gold line is the mean (the geometric mean on a log scale when values span more than 30×) and the pale band spans ±1 SD. A wider band means the settings split the outcomes more.') + '</p><div class="gGrid2">';
    cols.forEach(function (c) { h += dotStrip(c, data); });
    h += '</div>';
    // 4. 설정과 결과의 상관
    h += corrSection(data, cols);
    // 5. 설정 표
    h += '<h3>' + L('팀원이 고른 설정', 'Settings each teammate chose') + '</h3><div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('팀원', 'Teammate') + '</th><th style="text-align:left">' + L('항성 · 행성', 'Star · planet') + '</th><th style="text-align:left">' + L('첫 생명', 'First life') + '</th><th style="text-align:left">' + L('시뮬레이션', 'Simulation') + '</th></tr></thead><tbody>' +
      data.map(function (d) { return '<tr><td>' + esc(d.nick) + '</td><td class="lw">' + esc(d.f.lawText || '') + '</td><td class="lw">' + esc(d.f.lifeText || '') + '</td><td class="lw">' + esc(d.f.modeText || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    // 6. 이정표 시각
    h += firstsSection(data);
    h += '</div>';
    statsEl.innerHTML = h; statsEl.hidden = false; statsEl.scrollTop = 0;
    drawSeries(data);
  }
  function dotStrip(c, data) {
    var pts = data.map(function (d) { return { v: d.f.fin[c[0]], d: d }; }).filter(function (p) { return p.v != null && isFinite(p.v); });
    if (!pts.length) return '';
    var logS = pts.every(function (p) { return p.v > 0; }) && Math.max.apply(null, pts.map(function (p) { return p.v; })) / Math.max(1e-300, Math.min.apply(null, pts.map(function (p) { return p.v; }))) > 30;
    var f = logS ? function (v) { return Math.log10(v); } : function (v) { return v; };
    var xs = pts.map(function (p) { return f(p.v); }), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs); if (!(hi - lo > 1e-9 * Math.max(1, Math.abs(hi)))) { var w = Math.max(1, Math.abs(hi) * 0.1); lo -= w; hi += w; }
    var pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    var X = function (x) { return 8 + (x - lo) / (hi - lo) * 284; };
    var m = mean(xs), s = sd(xs); if (!isFinite(m) || !isFinite(lo) || !isFinite(hi)) return '';
    var fmt = function (x) { return fmtCol(c, logS ? Math.pow(10, x) : x); };
    var svg = '<svg viewBox="0 0 300 46" role="img" aria-label="' + esc(L(c[1], c[2])) + '">' +
      (isFinite(s) && s > 0 ? (function () { var a = Math.max(8, X(m - s)), b = Math.min(292, X(m + s)); return b > a ? '<rect x="' + a.toFixed(1) + '" y="8" width="' + (b - a).toFixed(1) + '" height="22" rx="4" fill="rgba(255,210,122,.12)"/>' : ''; })() : '') +
      '<line x1="8" x2="292" y1="19" y2="19" stroke="rgba(160,180,220,.3)"/><line x1="' + X(m).toFixed(1) + '" x2="' + X(m).toFixed(1) + '" y1="5" y2="33" stroke="#ffd27a" stroke-width="2"/>' +
      pts.map(function (p) { return '<circle cx="' + X(f(p.v)).toFixed(1) + '" cy="19" r="5" fill="' + p.d.color + '" stroke="#0a0e19" stroke-width="2"><title>' + esc(p.d.nick + ': ' + fmtCol(c, p.v)) + '</title></circle>'; }).join('') +
      '<text x="8" y="44">' + esc(fmt(lo + pad)) + '</text><text x="292" y="44" text-anchor="end">' + esc(fmt(hi - pad)) + '</text></svg>';
    return '<div class="gDot"><b>' + esc(L(c[1], c[2])) + '</b><div class="m">' + (logS ? L('기하 평균 ', 'Geometric mean ') : L('평균 ', 'Mean ')) + esc(fmt(m)) + (isFinite(s) ? ' · ' + (logS ? L('로그 표준편차 ', 'log SD ') + s.toFixed(2) + L(' 자릿수', ' dex') : L('표준편차 ', 'SD ') + fmtNum(s)) : '') + ' · n=' + pts.length + '</div>' + svg + '</div>';
  }
  function corrSection(data, cols) {
    var h = '<h3>' + L('설정과 결과의 상관관계', 'How the settings relate to the outcomes') + '</h3>';
    if (data.length < 3) return h + '<p class="n">' + L('상관계수는 행성이 3개 이상일 때 계산합니다.', 'Correlations need at least three planets.') + '</p>';
    var keys = {}; data.forEach(function (d) { for (var k in (d.f.lawNum || {})) keys[k] = d.f.lawNum[k].name; });
    var lawKeys = Object.keys(keys).filter(function (k) { var vs = data.map(function (d) { var x = d.f.lawNum && d.f.lawNum[k]; return x ? x.v : null; }); return vs.every(function (v) { return typeof v === 'number' && isFinite(v); }) && Math.max.apply(null, vs) > Math.min.apply(null, vs); });
    if (!lawKeys.length) return h + '<p class="n">' + L('모든 팀원이 같은 항성·행성 값을 골라 비교할 차이가 없어요.', 'Every teammate chose the same star and planet values, so there is nothing to correlate.') + '</p>';
    var outs = cols.filter(function (c) { return data.every(function (d) { var v = d.f.fin[c[0]]; return v != null && isFinite(v); }); });
    var tv = function (v) { return v > 0 ? Math.log10(v) : v; };
    h += '<p class="n">' + L('피어슨 상관계수 r (−1 ~ +1). 값이 양수면 로그를 취해 계산했습니다. 행성 수가 ' + data.length + '개뿐이라 |r|이 커도 우연일 수 있으니, ', 'Pearson r (−1 to +1), computed on log values where positive. With only ' + data.length + ' planets, even a large |r| can be chance; ') +
      L('|r| ≥ 0.7은 굵게 표시만 했습니다. 색은 방향(파랑 +, 빨강 −)과 세기를 나타냅니다. 모든 행성에서 값이 있는 결과만 넣었습니다.', 'cells with |r| ≥ 0.7 are bold. Color shows direction (blue +, red −) and strength. Only outcomes every planet has are included.') + '</p>';
    if (!outs.length) return h;
    h += '<div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('설정 \\ 결과', 'Setting \\ outcome') + '</th>' + outs.map(function (c) { return '<th>' + esc(L(c[1], c[2])) + '</th>'; }).join('') + '</tr></thead><tbody>';
    lawKeys.forEach(function (k) {
      var x = data.map(function (d) { return tv(d.f.lawNum[k].v); });
      h += '<tr><td>' + esc(keys[k]) + '</td>' + outs.map(function (c) {
        var y = data.map(function (d) { return tv(d.f.fin[c[0]]); }), r = pearson(x, y);
        if (!isFinite(r)) return '<td>—</td>';
        var a = Math.min(1, Math.abs(r)), bg = r >= 0 ? 'rgba(51,140,237,' + (a * 0.5).toFixed(2) + ')' : 'rgba(235,98,99,' + (a * 0.5).toFixed(2) + ')';
        return '<td style="background:' + bg + (Math.abs(r) >= 0.7 ? ';font-weight:700;color:#fff' : '') + '">' + (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(2) + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function firstsSection(data) {
    var cnt = {}, name = {}; data.forEach(function (d) { for (var k in (d.f.firsts || {})) { cnt[k] = (cnt[k] || 0) + 1; name[k] = name[k] || d.f.firsts[k].n; } });
    var ks = Object.keys(cnt).filter(function (k) { return cnt[k] >= Math.max(1, Math.ceil(data.length / 2)); });
    if (!ks.length) return '';
    var val = function (d, k) { var x = d.f.firsts && d.f.firsts[k]; return x ? x.y : null; };
    ks.sort(function (a, b) { return median(data.map(function (d) { return val(d, a); }).filter(function (v) { return v != null; })) - median(data.map(function (d) { return val(d, b); }).filter(function (v) { return v != null; })); });
    var h = '<h3>' + L('이정표에 처음 닿은 시각', 'When each milestone was first reached') + '</h3><p class="n">' + L('절반 이상의 행성에서 일어난 이정표만, 중앙값이 이른 순서로 보여 줍니다. 시각은 첫 생명이 생긴 뒤 흐른 시간이고, — 는 그 행성에서 일어나지 않은 일입니다.', 'Milestones reached on at least half of the planets, ordered by median time. Times are measured from the first life; a dash means it never happened on that planet.') + '</p>' +
      '<div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('이정표', 'Milestone') + '</th>' + data.map(function (d) { return '<th>' + esc(d.nick) + '</th>'; }).join('') + '<th>' + L('중앙값', 'Median') + '</th></tr></thead><tbody>';
    ks.forEach(function (k) {
      var vs = data.map(function (d) { return val(d, k); });
      h += '<tr><td>' + esc(name[k] || k) + '</td>' + vs.map(function (v) { return '<td>' + (v == null ? '—' : fmtYears(v)) + '</td>'; }).join('') + '<td>' + fmtYears(median(vs.filter(function (v) { return v != null; }))) + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function drawSeries(data) {
    var key = statsEl._ser, band = !!statsEl._band, si = SER.findIndex(function (s) { return s[0] === key; }), S0 = SER[si];
    statsEl.querySelectorAll('#gsSer [data-ser]').forEach(function (b) { b.classList.toggle('on', b.dataset.ser === key); b.setAttribute('aria-pressed', b.dataset.ser === key); });
    var bb = $('gsBand'); if (bb) { bb.classList.toggle('on', band); bb.setAttribute('aria-pressed', band); }
    $('gsSerDesc').textContent = L(S0[3], S0[4]);
    var vfmt = S0[5] === 'p' ? fmtP : fmtNum;
    var series = data.map(function (d) {
      var f = d.f, ki = f.keys.indexOf(key);
      return { d: d, pts: f.samples.map(function (r) { return [r[0], r[ki]]; }).filter(function (p) { return p[1] != null && isFinite(p[1]); }) };
    }).filter(function (s) { return s.pts.length; });
    var el = $('gsChart');
    if (!series.length) { el.innerHTML = '<p class="n" style="padding:20px">' + L('기록이 없어요', 'No data') + '</p>'; return; }
    var rng = statsEl._rng || 'all', xcap = rng === 'all' ? Infinity : +rng;
    statsEl.querySelectorAll('[data-rng]').forEach(function (b) { b.classList.toggle('on', b.dataset.rng === rng); b.setAttribute('aria-pressed', b.dataset.rng === rng); });
    series.forEach(function (s) { s.pts = s.pts.filter(function (p) { return p[0] <= xcap; }); }); series = series.filter(function (s) { return s.pts.length; });
    if (!series.length) { el.innerHTML = '<p class="n" style="padding:20px">' + L('이 기간에는 기록이 없어요', 'No data in this range') + '</p>'; return; }
    var all = []; series.forEach(function (s) { s.pts.forEach(function (p) { all.push(p); }); });
    var xmin = 0, xmax = Math.max.apply(null, all.map(function (p) { return p[0]; })) || 1;
    var vals = all.map(function (p) { return p[1]; }), vmax = Math.max.apply(null, vals), vmin = Math.min.apply(null, vals);
    var pos = vals.filter(function (v) { return v > 0; }), pmin = pos.length ? Math.min.apply(null, pos) : 1;
    var logY = S0[5] === 'p' || (vmin >= 0 && vmax > 0 && vmax / Math.max(pmin, vmax * 1e-9) > 1e3);
    var floor = S0[5] === 'p' ? Math.max(1e-7, vmax * 1e-9) : vmax * 1e-9;
    var yf = logY ? function (v) { return Math.log10(Math.max(v, floor, 1e-300)); } : function (v) { return v; };
    var ylo = logY ? Math.floor(yf(Math.max(pmin, floor))) : Math.min(0, vmin), yhi = logY ? Math.ceil(yf(Math.max(vmax, floor))) : (vmax > 0 ? vmax * 1.06 : (vmax < 0 ? vmax * 0.94 : 1));
    if (!logY && vmin < 0) ylo = vmin - Math.abs(vmax - vmin) * 0.06;
    if (yhi <= ylo) yhi = ylo + 1;
    var W = 900, Hh = 340, ml = 70, mr = 18, mt = 12, mb = 34;
    var X = function (x) { return ml + (x - xmin) / Math.max(1e-9, xmax - xmin) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (yf(v) - ylo) / (yhi - ylo)) * (Hh - mt - mb); };
    var g = '';
    // 눈금 (가로: 시간, 1·2·5 단위)
    var nice = function (span, n) { var st = Math.pow(10, Math.floor(Math.log10(span / n))); var mul = [1, 2, 5, 10].find(function (k) { return span / (st * k) <= n; }) || 10; return st * mul; };
    var xs = nice(xmax - xmin, 7); for (var x = 0; x <= xmax + 1e-9; x += xs) g += '<line class="gr" x1="' + X(x) + '" x2="' + X(x) + '" y1="' + mt + '" y2="' + (Hh - mb) + '"/><text x="' + X(x) + '" y="' + (Hh - mb + 16) + '" text-anchor="middle">' + esc(fmtYears(x)) + '</text>';
    var yt = []; if (logY) { var ys = Math.max(1, Math.ceil((yhi - ylo) / 6)); for (var y = ylo; y <= yhi; y += ys) yt.push(Math.pow(10, y)); } else { var ystep = nice(yhi - ylo, 6); for (var v = Math.ceil(ylo / ystep) * ystep; v <= yhi; v += ystep) yt.push(v); }
    yt.forEach(function (v) { g += '<line class="gr" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (ml - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + esc(vfmt(v)) + '</text>'; });
    g += '<line class="ax" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (Hh - mb) + '" y2="' + (Hh - mb) + '"/>';
    // 평균 ± 표준편차 (공통 시간 격자에서, 2개 이상 행성에 값이 있는 곳만)
    var grid = []; for (var i = 0; i <= 120; i++) grid.push(xmin + (xmax - xmin) * i / 120);
    var interp = function (pts, x) { if (x < pts[0][0] || x > pts[pts.length - 1][0]) return null; var lo = 0, hi = pts.length - 1; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (pts[mid][0] <= x) lo = mid; else hi = mid; } var a = pts[lo], b = pts[hi]; if (b[0] === a[0]) return a[1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
    var agg = grid.map(function (x) { var a = series.map(function (s) { return interp(s.pts, x); }).filter(function (v) { return v != null; }); return a.length >= 2 ? { x: x, m: mean(a), s: sd(a) } : null; });
    if (band) {
      var up = [], dn = [];
      agg.forEach(function (q) { if (q) { up.push([X(q.x), Y(q.m + q.s)]); dn.push([X(q.x), Y(logY ? Math.max(q.m - q.s, floor) : q.m - q.s)]); } });
      if (up.length > 1) g += '<path class="band" fill="#ffd27a" d="M' + up.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'L' + dn.reverse().map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'Z"/>';
    }
    var pathD = function (pts) { var d = '', pen = false; pts.forEach(function (p) { if (logY && !(p[1] > 0)) { pen = false; return; } d += (pen ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); pen = true; }); return d || 'M0,0'; };
    series.forEach(function (s, i) { g += '<path class="ln" data-i="' + i + '" stroke="' + s.d.color + '" d="' + pathD(s.pts) + '"/>'; });
    if (band || series.length > 8) { var mp = agg.filter(Boolean); if (mp.length > 1) g += '<path class="ln" stroke="#ffd27a" stroke-dasharray="6 4" d="M' + mp.map(function (q) { return X(q.x).toFixed(1) + ',' + Y(q.m).toFixed(1); }).join('L') + '"/>'; }
    g += '<line class="cross" id="gsX" y1="' + mt + '" y2="' + (Hh - mb) + '" visibility="hidden"/>';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(L(S0[1], S0[2])) + '">' + g + '<rect x="' + ml + '" y="' + mt + '" width="' + (W - ml - mr) + '" height="' + (Hh - mt - mb) + '" fill="transparent" id="gsHit"/></svg><div class="gTip" id="gsTip" hidden></div>' +
      '<div class="gLeg">' + (series.length <= 8 ? series.map(function (s, i) { return '<span data-i="' + i + '"><i style="background:' + s.d.color + '"></i>' + esc(s.d.nick) + '</span>'; }).join('') : '<span><i style="background:rgba(200,210,230,.55)"></i>' + L('각 행성', 'Each planet') + '</span>') +
      ((band || series.length > 8) ? '<span><i style="background:#ffd27a"></i>' + L('평균', 'Mean') + (band ? ' ± ' + L('표준편차', 'SD') : '') + '</span>' : '') + '</div>';
    var svg = el.querySelector('svg'), tip = $('gsTip'), cx = $('gsX');
    var hl = function (i) { el.querySelectorAll('path.ln[data-i]').forEach(function (p) { p.classList.toggle('dim', i != null && +p.dataset.i !== i); }); };
    el.querySelectorAll('.gLeg span[data-i]').forEach(function (s) { s.addEventListener('mouseenter', function () { hl(+s.dataset.i); }); s.addEventListener('mouseleave', function () { hl(null); }); });
    var move = function (ev) {
      var r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * W; if (sx < ml || sx > W - mr) { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); return; }
      var x = xmin + (sx - ml) / (W - ml - mr) * (xmax - xmin);
      cx.setAttribute('x1', sx); cx.setAttribute('x2', sx); cx.setAttribute('visibility', 'visible');
      var rows = series.map(function (s) { return { s: s, v: interp(s.pts, x) }; }).filter(function (q) { return q.v != null; }).sort(function (a, b) { return b.v - a.v; });
      tip.innerHTML = '<b>' + esc(fmtYears(x)) + '</b>' + rows.slice(0, 12).map(function (q) { return '<div class="r"><span><i style="background:' + q.s.d.color + '"></i>' + esc(q.s.d.nick) + '</span><span>' + esc(vfmt(q.v)) + '</span></div>'; }).join('') + (rows.length > 12 ? '<div class="r mut">+' + (rows.length - 12) + '</div>' : '') + (rows.length ? '' : '<div class="mut">' + L('값 없음 (이미 끝난 행성)', 'No value (planet already ended)') + '</div>');
      tip.hidden = false;
      var px = ev.clientX - el.getBoundingClientRect().left, py = ev.clientY - el.getBoundingClientRect().top;
      tip.style.left = Math.max(4, Math.min(px + 14, el.clientWidth - tip.offsetWidth - 6)) + 'px'; tip.style.top = Math.max(4, py - tip.offsetHeight - 10) + 'px';
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerleave', function () { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); });
  }
  function downloadCsv(data) {
    var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
    var lines = ['member,' + ['years'].concat(SER.map(function (s) { return s[0]; })).join(',')];
    data.forEach(function (d) { var f = d.f; f.samples.forEach(function (r) { lines.push(q(d.nick) + ',' + [r[0]].concat(SER.map(function (s) { var v = r[f.keys.indexOf(s[0])]; return v == null ? '' : v; })).join(',')); }); });
    lines.push(''); lines.push('member,ending,' + FIN.map(function (c) { return c[0]; }).join(','));
    data.forEach(function (d) { lines.push(q(d.nick) + ',' + q(d.f.ending) + ',' + FIN.map(function (c) { var v = d.f.fin[c[0]]; return v == null ? '' : v; }).join(',')); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' })); a.download = 'life-group-' + H.code + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ==================================================================
     팀원
     ================================================================== */
  var M = null; // 팀원 상태
  function memberJoin() {
    var ci = $('gCodeIn'), ni = $('gNickIn'); if (!ci || !ni) return;
    var code = ci.value.trim().toUpperCase(), nick = ni.value.trim();
    var err = $('gErr');
    if (!/^[A-Z0-9]{5}$/.test(code)) { err.textContent = L('코드는 영어 대문자와 숫자 5자리예요', 'The code is 5 capital letters and digits'); ci.focus(); return; }
    if (!nick) { err.textContent = L('닉네임을 입력해 주세요', 'Enter a nickname'); ni.focus(); return; }
    try { localStorage.setItem('grp-nick', nick); } catch (e) {}
    show('<p class="gNote"><span class="gSpin"></span>' + L('그룹에 연결하는 중…', 'Connecting to the group…') + '</p>');
    var fail = function (e) { openJoin(typeof e === 'string' ? e : netErr(e), code, nick); };
    loadPeer().then(function () {
      var peer = new window.Peer(peerOpts()), done = false;
      var to = setTimeout(function () { if (!done) { done = true; try { peer.destroy(); } catch (e) {} fail(L('연결 시간이 초과됐어요. 코드를 확인하고 다시 시도해 주세요.', 'Connection timed out. Check the code and try again.')); } }, 30000);
      peer.on('error', function (err) { if (done) { if (M) console.warn('[group] peer error', err.type); return; } done = true; clearTimeout(to); try { peer.destroy(); } catch (e) {} fail(err); });
      peer.on('open', function () {
        var conn = peer.connect(PEER_PREFIX + code, { reliable: true, serialization: 'raw' });
        conn.on('open', function () { sendRaw(conn, { t: 'hello', nick: nick }); });
        conn.on('data', function (d) {
          recvRaw(conn, d, function (msg) {
            if (!M) {
              if (msg.t === 'deny') { done = true; clearTimeout(to); try { peer.destroy(); } catch (e) {} fail(L('같은 닉네임이 이미 그룹에 있어요. 다른 닉네임을 써 주세요.', 'That nickname is already taken in this group.')); return; }
              if (msg.t !== 'welcome') return;
              done = true; clearTimeout(to);
              M = { peer: peer, conn: conn, code: code, nick: nick, id: msg.you, roster: [], phase: msg.phase, ready: false, locked: false, thumbW: 0 };
              memberWelcome();
              return;
            }
            memberMsg(msg);
          });
        });
        conn.on('close', function () { if (M && M.conn === conn) memberLost(); });
      });
      peer.on('disconnected', function () { if (M && !peer.destroyed) try { peer.reconnect(); } catch (e) {} });
    }, fail);
  }
  function memberWelcome() {
    document.body.classList.add('gMember');
    whenReady(memberAttach);
    startApp(LANG);
    renderMember();
  }
  function renderMember() {
    if (!M) return;
    var list = M.roster.map(function (r) { return '<li><span class="nm">' + esc(r.nick) + '</span>' + (r.id === M.id ? '<span class="me">' + L('나', 'me') + '</span>' : '') + (M.phase !== 'lobby' && !r.part ? '<span class="tg">' + L('다음 게임부터', 'next game') + '</span>' : '') + '</li>'; }).join('');
    if (M.phase === 'lobby' || M.phase === 'wait') {
      show('<div class="gKick">GROUP PLAY</div><h2>' + L('그룹에 들어왔어요', 'You joined the group') + '</h2><div class="gCode" style="font-size:34px">' + esc(M.code) + '</div>' +
        '<p class="gNote">' + (M.phase === 'wait' ? L('지금 진행 중인 게임이 끝나면 다음 게임부터 함께합니다.', 'A game is in progress. You will join from the next game.') : L('관리/관전자가 시뮬 설정을 시작하면 자동으로 항성 설정 화면으로 넘어갑니다.', 'When the managing spectator starts the setup, you move to the star setup screen automatically.')) + '</p>' +
        '<ul class="gList"><li><span class="nm">' + L('관리/관전자', 'Managing spectator') + '</span><span class="ms">MS</span></li>' + list + '</ul>');
    } else hideRoot();
    updChip();
  }
  function updChip() {
    if (!M) { chip.hidden = true; return; }
    var t = L('단체 실행', 'Group') + ' <b>' + esc(M.code) + '</b> · ' + esc(M.nick);
    if (M.phase === 'setup') t += ' · ' + (M.ready ? '✓ ' + L('조정 완료 · 다른 팀원 기다리는 중', 'Ready · waiting for others') : L('설정을 마친 뒤 \'조정 완료\'를 누르세요', 'Finish setting up, then press "Ready"'));
    else if (M.phase === 'sim' && M.locked) t += ' · 👁 ' + L('MS 관전 중 · 재생/속도는 MS가', 'MS watching · MS has play/speed');
    else if (M.phase === 'sim') t += ' · ' + L('진행 중', 'Running');
    else if (M.phase === 'ended') t += ' · ' + L('행성이 끝났어요 · 기록 타임랩스로 다시 볼 수 있어요', 'Your planet has ended · replay it with the record timelapse');
    chip.innerHTML = t; chip.hidden = M.phase === 'lobby' || M.phase === 'wait';
    document.body.classList.toggle('gSetup', M.phase === 'setup');
  }
  function memberLost() {
    if (!M) return;
    var wasSim = M.phase === 'sim' || M.phase === 'ended';
    memberLeave();
    if (wasSim && G && G.S) { toast(L('관리/관전자가 나가 그룹이 끝났어요. 이 행성은 혼자 이어서 볼 수 있어요.', 'The managing spectator left and the group ended. You can keep exploring this planet on your own.')); return; }
    show('<h2>' + L('그룹이 끝났어요', 'The group has ended') + '</h2><p class="gSub">' + L('관리/관전자가 창을 닫아 코드가 무효가 되었어요.', 'The managing spectator closed the page, so the code is no longer valid.') + '</p><div class="gBtns"><button type="button" class="btn pri" data-g="retry">' + L('처음 화면으로', 'Back to start') + '</button></div>');
  }
  function memberLeave() {
    if (!M) return;
    try { M.peer.destroy(); } catch (e) {}
    REC.on = false; REC.armed = false; document.body.classList.remove('gLocked', 'gMember', 'gForced'); REC.forced = false;
    M = null; readyBtn(); chip.hidden = true; document.body.classList.remove('gSetup'); window.__GNOPAUSE = false;
  }
  function memberMsg(msg) {
    switch (msg.t) {
      case 'roster': M.roster = msg.list; if (M.phase === 'lobby' || M.phase === 'wait') renderMember(); break;
      case 'kick': memberLeave(); show('<h2>' + L('그룹에서 나가게 되었어요', 'You were removed from the group') + '</h2><p class="gSub">' + L('관리/관전자가 그룹에서 내보냈어요.', 'The managing spectator removed you from the group.') + '</p><div class="gBtns"><button type="button" class="btn pri" data-g="retry">' + L('처음 화면으로', 'Back to start') + '</button></div>'); break;
      case 'bye': memberLost(); break;
      case 'setup': case 'new': whenReady(function () { memberToSetup(); }); break;
      case 'start': whenReady(function () { memberStart(); }); break;
      case 'thumb': M.thumbW = msg.w || 0; break;
      case 'lock': M.locked = !!msg.on; window.__GNOPAUSE = M.locked; document.body.classList.toggle('gLocked', M.locked); updChip(); if (G && G.S) toast(M.locked ? L('MS가 내 행성을 보고 있어요. 그동안 재생·일시정지와 속도는 MS가 정합니다.', 'The MS is watching your planet. Until they leave, they control play/pause and speed.') : L('MS가 분할 화면으로 돌아갔어요. 다시 직접 조절할 수 있어요.', 'The MS went back to the split view. You have control again.')); break;
      case 'ctl': if (G && M.locked) applyCtl(msg); break;
      case 'end': whenReady(memberForceEnd); break;
    }
  }
  function memberForceEnd() { // MS가 '모두 지금 끝내기'를 눌렀을 때: 지금 상태로 끝내고 통계를 보냄
    var g = G; if (!M) return;
    if (M.phase === 'setup' || M.phase === 'starting') { M.phase = 'ended'; REC.armed = false; updChip(); return; }
    if (!REC.on || REC.endSent || !REC.S) return;
    g.running = false; REC.endSent = true; REC.forced = true;
    recX(7, digest(REC.S)); REC.n.push(8); flushOps();
    sendRaw(M.conn, { t: 'fin', gen: REC.gen, stats: finStats() });
    M.phase = 'ended'; document.body.classList.add('gForced'); updChip();
    toast(L('MS가 모든 행성을 끝냈어요. 기록 타임랩스로 지난 진화를 다시 볼 수 있어요.', 'The MS ended every planet. You can replay the evolution with the record timelapse.'));
  }
  function applyCtl(c) {
    var g = G, S = g.S;
    if (typeof c.spd === 'number') g.speedIdx = c.spd;
    if (!(c.playing && S && S.over)) g.running = !!c.playing;
  }
  function closeOverlays() {
    var g = G;
    try { var tx = $('tlX'); if (tx && $('tlv')) tx.click(); } catch (e) {}
    try { g.unlockSheet(); g.closeSheet(); } catch (e) {}
  }
  function memberToSetup() {
    var g = G;
    M.phase = 'setup'; M.ready = false; REC.on = false; REC.armed = false; REC.forced = false; document.body.classList.remove('gForced');
    hideRoot(); closeOverlays();
    g.running = false;
    $('sim').hidden = true; $('setup').hidden = false; g.goStep(0);
    readyBtn(); sendScr(); updChip();
  }
  function readyBtn() {
    var b = $('bGo'); if (!b) return;
    if (!b.dataset.orig) b.dataset.orig = b.textContent;
    if (!M || M.phase !== 'setup') { b.textContent = b.dataset.orig; b.classList.remove('gReady'); b.removeAttribute('aria-pressed'); return; }
    b.textContent = M.ready ? L('✓ 조정 완료 (다시 누르면 취소)', '✓ Ready (press again to cancel)') : L('조정 완료', 'Ready');
    b.classList.toggle('gReady', M.ready); b.setAttribute('aria-pressed', M.ready);
  }
  function curScr() { return G ? G.step : 0; }
  function sendScr() { if (M) sendRaw(M.conn, { t: 'scr', scr: curScr(), ready: M.ready }); }
  // 마지막 단계의 '생명 탄생' 버튼 → '조정 완료'. 새 행성을 시작하는 다른 버튼은 막는다.
  document.addEventListener('click', function (e) {
    if (!M) return;
    var t = e.target.closest && e.target.closest('#bGo,#bSetup,#bRestart,#bTour,#bTour2,#bTour3,#eSet,#wNew,#cAgain,#cOther,#bUse,#ssGenome,#ssPlanet');
    if (!t) { if (M.phase === 'setup') setTimeout(sendScr, 0); return; }
    e.stopImmediatePropagation(); e.preventDefault();
    if (t.id === 'bGo' && M.phase === 'setup') { M.ready = !M.ready; readyBtn(); sendScr(); updChip(); }
    else toast(L('단체 실행 중에는 MS만 새 행성을 시작할 수 있어요', 'In group play, only the MS can start a new planet'));
  }, true);
  // MS가 보는 동안 재생·속도 조작을 막음
  document.addEventListener('click', function (e) {
    if (!M || !(M.locked || REC.forced)) return;
    var b = e.target.closest && e.target.closest('#play,#stepB');
    if (b) { e.stopImmediatePropagation(); e.preventDefault(); toast(L('MS가 보는 동안에는 재생·속도를 MS가 정해요', 'While the MS is watching, they control play and speed')); }
  }, true);
  document.addEventListener('input', function (e) {
    if (!M || !(M.locked || REC.forced) || !e.target || e.target.id !== 'speed') return;
    e.stopImmediatePropagation(); if (G) e.target.value = G.speedIdx;
  }, true);

  /* 팀원: 계산 기록 (MS 화면에서 같은 행성을 다시 계산하는 데 쓰임)
     REC.n 의 숫자 기록: 0,n = 단계 n번 · 1 = 화면 갱신(afterSteps) · 2,x = 화면이 직접 바꾼 값 · 3,x = 엔진 호출 · 7,x = 디지스트 · 8 = 끝 */
  var REC = { on: false, armed: false, gen: 0, S: null, n: [], x: [], xSent: 0, depth: 0, fs: '', lastStep: -1, nAS: 0, endSent: false };
  function recX(code, payload) { REC.n.push(code, REC.x.length); REC.x.push(payload); REC.lastStep = -1; }
  function recFields() {
    var S = REC.S, s = JSON.stringify([S.noInteract ? 1 : 0, S.cfg ? S.cfg.inter : null, S.live || null]);
    if (s !== REC.fs) { REC.fs = s; recX(2, JSON.parse(s)); }
  }
  var wrapped = false;
  function wrapEngine() {
    if (wrapped) return; wrapped = true;
    var En = E();
    MUT.concat(['step']).forEach(function (name) {
      var f = En[name]; if (!f) return;
      En[name] = function (s) {
        if (REC.on && REC.depth === 0 && s === REC.S) {
          recFields();
          if (name === 'step') { var L2 = REC.n.length; if (REC.lastStep === L2 - 2 && REC.lastStep >= 0) REC.n[L2 - 1]++; else { REC.n.push(0, 1); REC.lastStep = REC.n.length - 2; } }
          else { var a = []; for (var i = 0; i < arguments.length; i++) a.push(encArg(arguments[i], s)); recX(3, { f: name, a: a }); }
          REC.depth++;
          try { return f.apply(this, arguments); } finally { REC.depth--; }
        }
        return f.apply(this, arguments);
      };
    });
  }
  window.__GREC = {
    a: function (fn) { // 화면 갱신(afterSteps): 관전 틀도 같은 자리에서 부른다 (도전 과제 판정 등이 여기서 행성을 바꾸므로)
      if (!REC.on || REC.depth !== 0 || !G || G.S !== REC.S) { fn(); return; }
      recFields(); REC.n.push(1); REC.lastStep = -1;
      REC.depth++;
      try { fn(); } finally { REC.depth--; }
      var S = REC.S;
      if (++REC.nAS % 40 === 0) recX(7, digest(S));
      if (REC.solo) { if (S.over && !REC.endSent) { REC.endSent = true; recX(7, digest(S)); REC.n.push(8); soloStop(); } return; }
      if (S.over && !REC.endSent) {
        REC.endSent = true; recX(7, digest(S)); REC.n.push(8); flushOps();
        if (M) { sendRaw(M.conn, { t: 'fin', gen: REC.gen, stats: finStats() }); M.phase = 'ended'; updChip(); }
      }
    }
  };
  window.__GSTART = function (S) { // ui.js 의 startSim 에서 새 행성이 만들어진 순간
    if (!M) soloStop();
    if (M ? !REC.armed : !window.SIMREC || !G || S.noInteract) return; // 튜토리얼의 예시 행성은 기록하지 않음
    if (!M) { wrapEngine(); LANG = window.EVO_LANG === 'en' ? 'en' : 'ko'; }
    var g = G, c = g.cfg;
    var ls = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (LS_KEYS.test(k)) ls[k] = localStorage.getItem(k); } } catch (e) {}
    var info = { cfg: JSON.parse(JSON.stringify({ star: c.star, planet: c.planet, sim: c.sim, ext: c.ext })), genome: Array.prototype.slice.call(c.genome), ls: ls, lang: window.EVO_LANG === 'en' ? 'en' : 'ko' };
    REC.n = []; REC.x = []; REC.xSent = 0; REC.depth = 0; REC.fs = ''; REC.lastStep = -1; REC.nAS = 0; REC.endSent = false;
    REC.S = S; REC.gen++; REC.on = true; REC.forced = false; REC.cfg = info.cfg; REC.genome = info.genome;
    if (!M) {
      var bt = document.querySelector('script[src*="boot.js?v="]');
      solo = window.SIMREC.begin({ sim: 'life', ver: bt ? bt.getAttribute('src').split('?v=')[1] : '', lang: info.lang, info: info, stat: soloStat, canvas: function () { return [$('mapbg'), $('map')]; }, flush: soloFlush });
      REC.solo = !!solo; REC.on = !!solo; return;
    }
    REC.solo = false; M.phase = 'sim'; M.ready = false; readyBtn(); updChip();
    sendRaw(M.conn, { t: 'init', gen: REC.gen, info: info });
  };
  /* ---------- 혼자 실행: 계산 기록을 '내 기록'(../acct/acct.js)으로 넘긴다 ---------- */
  var solo = null;
  function soloStop() {
    if (!solo) return;
    var r = solo; soloFlush(); solo = null; r.end(soloStat()); REC.on = false; REC.solo = false;
  }
  function soloFlush() {
    if (!solo || !REC.n.length && REC.xSent >= REC.x.length) return;
    solo.push(REC.n, REC.x.slice(REC.xSent)); REC.n = []; REC.lastStep = -1; REC.xSent = REC.x.length;
  }
  function soloStat() {
    var S = REC.S, f = finStats(), o = S.over || {};
    return { yrs: S.years, ended: !!S.over, ending: S.over ? o.kind || 'end' : '', win: !!S.civWin, cond: f.lawText, life: f.lifeText, ch: (REC.cfg.sim || {}).ch || '', nums: { sp: f.fin.spTot, spMax: f.fin.spMax, score: S.score, civ: (S.civs || []).length } };
  }
  setInterval(soloFlush, 250);
  function memberAttach() {
    if (M && M.phase === 'lobby') { /* 로비: 앱은 뒤에서 설정 화면으로 기다림 */ }
    setInterval(memberTick, 250);
  }
  function memberStart() {
    var g = G; if (!M || M.phase !== 'setup') return;
    soloStop();
    wrapEngine();
    closeOverlays();
    M.phase = 'starting'; M.ready = false; readyBtn(); updChip();
    REC.armed = true;
    try { g.startSim(); } catch (e) { console.error(e); }
    // 시드 찾기에서 '위태롭다'고 나와도 단체 실행에서는 가장 나은 시드로 그대로 시작
    var t0 = now(), iv = setInterval(function () {
      var b = $('ssGo'); if (b) { clearInterval(iv); b.click(); return; }
      if ((REC.on && REC.S) || now() - t0 > 60000) clearInterval(iv);
    }, 200);
  }
  function flushOps() {
    if (!M || !REC.on) return;
    if (!REC.n.length && REC.xSent >= REC.x.length) return;
    sendRaw(M.conn, { t: 'ops', gen: REC.gen, n: REC.n, xf: REC.xSent, x: REC.x.slice(REC.xSent) });
    REC.n = []; REC.lastStep = -1; REC.xSent = REC.x.length;
  }
  var lastSt = 0, lastImg = 0, lastScr = -1;
  function memberTick() {
    if (!M || !G) return;
    if (M.phase === 'setup') { var s = curScr(); if (s !== lastScr) { lastScr = s; sendScr(); } return; }
    lastScr = -1;
    if (M.phase !== 'sim' && M.phase !== 'ended') return;
    flushOps();
    var t = now(), S = G.S; if (!S) return;
    if (t - lastSt > 480) {
      lastSt = t;
      sendRaw(M.conn, { t: 'st', gen: REC.gen, yrs: S.years, sp: S.alive.length, pop: S.agents.length, playing: !!G.running, spd: G.speedIdx, ended: !!S.over, pend: !!S.pending });
    }
    if (M.thumbW && t - lastImg > 650 && buffered(M.conn) < 300000) {
      lastImg = t;
      try {
        var src = $('map');
        if (src && src.width) {
          var w = M.thumbW, h = Math.round(w * src.height / src.width), c = memberTick.c || (memberTick.c = document.createElement('canvas'));
          c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#02050a'; x.fillRect(0, 0, w, h); var bg = $('mapbg'); if (bg && bg.width) { if (bg.redraw) bg.redraw(); x.drawImage(bg, 0, 0, w, h); } x.drawImage(src, 0, 0, w, h);
          sendRaw(M.conn, { t: 'img', d: c.toDataURL('image/jpeg', 0.62) });
        }
      } catch (e) {}
    }
  }
  /* 팀원: 끝난 뒤 통계 (엔진이 남긴 기록 S.hist 를 500개 안쪽으로 솎아 보냄) */
  function finStats() {
    var g = G, S = REC.S, En = E();
    var keys = ['y', 'sp', 'n', 'bio', 'T', 'O2', 'CO2', 'CH4', 'P', 'land', 'fP', 'fH', 'H', 'xTL', 'stab'];
    var hist = S.hist || [], step = Math.max(1, Math.ceil(hist.length / 500)), sm = [];
    var row = function (r) { return [r.y, r.sp, r.n, r.bio, r.T - 273.15, r.O2, r.CO2, r.CH4, r.P, r.land * 100, r.fP * 100, r.fH * 100, r.H, r.xTL, r.stab * 100]; };
    for (var i = 0; i < hist.length; i += step) sm.push(row(hist[i]));
    if (hist.length && (hist.length - 1) % step) sm.push(row(hist[hist.length - 1]));
    var mx = function (k) { var v = null; hist.forEach(function (r) { var x = r[k]; if (isFinite(x) && (v == null || x > v)) v = x; }); return v; };
    var mn = function (k) { var v = null; hist.forEach(function (r) { var x = r[k]; if (isFinite(x) && (v == null || x < v)) v = x; }); return v; };
    var msY = function (k) { return S.ms && S.ms[k] ? S.ms[k].y : null; };
    var Tmin = mn('T'), Tmax = mx('T');
    var fin = {
      life: S.years, spTot: S.species.length, spMax: mx('sp'), nMax: mx('n'), bioMax: mx('bio'), xTL: mx('xTL'), Hmax: mx('H'), O2max: mx('O2'),
      Tmin: Tmin == null ? null : Tmin - 273.15, Tmax: Tmax == null ? null : Tmax - 273.15,
      msN: Object.keys(S.ms || {}).filter(function (k) { return k.charAt(0) !== '_'; }).length, ach: Object.keys(S.ach || {}).length, score: S.score,
      tGoe: msY('goe'), tMulti: msY('multi'), tLand: msY('land'), tSmart: msY('smart')
    };
    var firsts = {};
    for (var k in (S.ms || {})) {
      if (k.charAt(0) === '_' || !S.ms[k] || typeof S.ms[k].y !== 'number') continue;
      var ev = null; for (var j = 0; j < S.events.length; j++) if (S.events[j].key === k) { ev = S.events[j]; break; }
      var nm = ev ? String(ev.text).replace(/^\[[^\]]*\]\s*/, '').split(/ — | - /)[0] : k;
      firsts[k] = { y: S.ms[k].y, n: nm.length > 48 ? nm.slice(0, 46) + '…' : nm };
    }
    var c = REC.cfg || {}, lawNum = {}, parts2 = [];
    (g.STAR_P || []).forEach(function (p) { if (p.tog || typeof c.star[p.k] !== 'number') return; lawNum['star.' + p.k] = { v: c.star[p.k], name: L('항성 ', 'Star ') + p.n }; if (p.k === 'mass' || p.k === 'age0') parts2.push(p.n + ' ' + (p.f ? p.f(c.star[p.k]) : c.star[p.k])); });
    (g.PLANET_G || []).forEach(function (grp) { (grp.items || []).forEach(function (p) {
      var v = c.planet[p.k]; if (p.tog) { if (v > 0.5) parts2.push(p.n); return; } if (typeof v !== 'number') return;
      lawNum['planet.' + p.k] = { v: v, name: L('행성 ', 'Planet ') + p.n };
      if (['a', 'mass', 'pres', 'co2', 'o2', 'ocean'].indexOf(p.k) >= 0) parts2.push(p.n + ' ' + (p.f ? p.f(v) : v));
    }); });
    var life = ''; try { life = En.describe(En.decode(Float32Array.from(REC.genome))); } catch (e) {}
    var mt = [], sim = c.sim || {};
    if (sim.ch) mt.push(L('도전 과제', 'Challenge') + ': ' + sim.ch);
    mt.push(L('신의 힘 ', 'God power ') + (sim.power ? L('켬', 'on') : L('끔', 'off')));
    mt.push(L('선택 사건 ', 'Decision events ') + (sim.inter ? L('켬', 'on') : L('끔', 'off')));
    mt.push(L('무작위 사건 ', 'Random events ') + (sim.events ? L('켬', 'on') : L('끔', 'off')));
    mt.push(L('시드 ', 'seed ') + sim.seed);
    var o = S.over || {}, ending = o.kind === 'engulf' ? L('항성에 삼켜짐', 'Engulfed by the star') : o.kind === 'sn' ? L('초신성 폭발', 'Supernova') : o.kind === 'extinct' ? L('생명 멸종', 'Extinction') : L('끝', 'Ended');
    if (!S.over && REC.forced) ending = L('MS가 끝냄 (생명 ' + (S.alive.length ? '살아 있음' : '없음') + ')', 'Ended by the MS (life ' + (S.alive.length ? 'still alive' : 'gone') + ')');
    if (S.civWin) ending += ' · ' + L('항성 간 문명 달성', 'Interstellar civilization');
    return { keys: keys, samples: sm, fin: fin, firsts: firsts, ending: ending, lawText: parts2.join(' · '), lifeText: life, lawNum: lawNum, modeText: mt.join(' · ') };
  }
})();
