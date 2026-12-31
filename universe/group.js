/* 단체 실행 (Group play) — 평행우주 시뮬레이션 사이트 전용
   ─────────────────────────────────────────────────────────────
   시작 화면의 '단체 실행' 버튼 → 관리/관전자(MS) 코드 만들기 또는 그룹 입장하기.

   연결: 서버 없이 브라우저끼리 직접 잇는다(WebRTC, PeerJS 공개 중계 서버로 처음 연결만 주선).
         MS의 브라우저가 코드 이름('uvsim-g-코드')으로 대기하고, 팀원은 그 이름으로 접속한다.
         MS가 창을 닫으면 그 이름이 사라지므로 코드는 그 순간 무효가 된다.

   관전: 팀원 우주의 '계산 기록'(한 프레임에 몇 년씩 진행했는지, 그때의 시각, 개입·신의 행동 등)만 MS에게 보내고,
         MS 브라우저가 같은 씨앗·같은 법칙으로 그 기록을 그대로 다시 계산해 똑같은 우주를 만든다(index.html의 __GRPI 연결 고리).
         그래서 MS는 그 우주의 검색·문명·사건 기록 등 모든 탭을 쓰고 과거를 재생할 수 있지만, 우주 자체는 팀원 쪽 기록대로만 흐른다.
         분할 화면에는 팀원 화면을 작은 사진으로 받아 보여 준다.

   주소 끝 ?grpView=1 은 MS 화면 안의 관전용 틀(iframe)이다. 직접 열 일은 없다.
   혼자 실행: 같은 계산 기록을 ../acct/acct.js(window.SIMREC)에 넘겨 '내 기록'으로 저장하고, 리플레이도 같은 관전 틀(?grpView=1&rp=1)에서 다시 계산한다.
   테스트용: ?grpHost=호스트&grpPort=포트 로 PeerJS 중계 서버를 바꿀 수 있다. */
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
  var PEER_PREFIX = 'uvsim-g-';
  var PEER_LIB = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
  var LOGGED = ['ivApply', 'civEvent', 'createCustomStar', 'godMeet', 'godCreate', 'godSmite', 'godProtect', 'reviveCiv', 'reviveDeadStar', 'releaseShadow'];

  /* ---------- 공통: 시뮬 시작(APP 실행) ---------- */
  var G = null, readyCbs = [];
  window.__GRP_READY = function (g) { G = g; var c = readyCbs; readyCbs = []; c.forEach(function (f) { try { f(g); } catch (e) { console.error(e); } }); };
  function whenReady(f) { if (G) f(G); else readyCbs.push(f); }
  function homeLang() { var b = document.querySelector('#homeBody [data-lang].on'); return b ? b.getAttribute('data-lang') : (document.documentElement.lang === 'en' ? 'en' : 'ko'); }
  function startApp(lang) { // 시작 화면의 언어·'바로 시작' 버튼을 눌러 시뮬(APP)을 띄운다 (튜토리얼 없이)
    if (G) return;
    var lb = document.querySelector('#homeBody [data-lang="' + lang + '"]'); if (lb && !lb.classList.contains('on')) lb.click();
    var nb = document.querySelector('#homeBody [data-b="no"]'); if (nb) nb.click();
  }
  function hideSetupScreens() {
    ['laws', 'modes', 'xtScr', 'lawDoc', 'lawInfo', 'atomPop', 'ivWarn'].forEach(function (id) { var e = $(id); if (e) e.hidden = true; });
  }

  /* ---------- 공통: 디지스트 (재현이 어긋났는지 확인) ---------- */
  function digest(S) { return [S.t, S.oid, S.eid, S.galaxies.length, S.stars.length, S.civs.length, S.log.length, S.nebulae.length]; }

  /* ---------- 공통: 천체 참조 (id로 주고받음) ---------- */
  function encRef(o) {
    if (!o || typeof o !== 'object') return null;
    if (o.kind === 'planet' && o.star) { var pl = o.star._pl || []; return { k: 'pl', s: o.star.id, i: pl.indexOf(o.pl) }; }
    if (o.kind === 'smbh' && o.g) return { k: 'smbh', g: o.g.id };
    if (o.kind === 'god') return { k: 'god' };
    if (o.id != null) return { id: o.id };
    return { k: '?' };
  }
  function encArg(v) {
    if (v && typeof v === 'object' && v.kind) return { $r: encRef(v) };
    if (v === undefined) return { $u: 1 };
    if (typeof v === 'number' && !isFinite(v)) return { $n: isNaN(v) ? 'N' : v > 0 ? 'I' : '-I' };
    try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; }
  }

  /* ---------- 공통: 시간 표시 ---------- */
  function fmtYears(y) { // y: 년
    if (!isFinite(y)) return '∞';
    var a = Math.abs(y);
    if (a === 0) return '0';
    if (a < 1 / 3.156e7) return L((y * 3.156e7).toPrecision(2) + '초', (y * 3.156e7).toPrecision(2) + ' s');
    if (a < 1) return L((y * 365.25).toPrecision(2) + '일', (y * 365.25).toPrecision(2) + ' d');
    if (a < 1e4) return L(Math.round(y).toLocaleString() + '년', Math.round(y).toLocaleString() + ' yr');
    if (a < 1e8) return L(+(y / 1e4).toPrecision(3) + '만 년', +(y / 1e6).toPrecision(3) + ' Myr');
    if (a < 1e12) return L(+(y / 1e8).toPrecision(3) + '억 년', +(y / 1e9).toPrecision(3) + ' Gyr');
    var e = Math.floor(Math.log10(a)), m = a / Math.pow(10, e);
    return (m.toFixed(1)) + '×10' + sup(e) + L('년', ' yr');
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

  /* ==================================================================
     관전 틀 (MS 화면 안의 iframe): 팀원 우주를 기록대로 다시 계산한다
     ================================================================== */
  if (VIEW) { viewMain(); return; }
  function viewMain() {
    LANG = Q.get('lang') === 'en' ? 'en' : 'ko';
    var st = document.createElement('style');
    st.textContent = (RP ? '#slower,#faster,#autoBtn,#autoMode,' : '#endAnim,.end3d,#end3dGo,') + '#topbtns [data-panel="xt"],#tbIv,.ivb,#ivp,.shb,#mkGo,#mkPlace,#endRestart,#endLaws,[data-nav="reset"],[data-nav="laws"],[data-nav="now"],' +
      '.lifeMk,a.superGo,#superGoHome,#cmtBtn,#home,#coach,#laws,#modes,#xtScr{display:none!important}' +
      'body.gvSync #bottom .ctrl{opacity:.5;pointer-events:none}';
    document.head.appendChild(st);
    var pending = [], applying = 0, ended = false, ctlCb = null, lastLocal = 0, idMap = null, mismatch = false;
    var api = {
      ready: false,
      init: function (info) {
        var g = G; hideSetupScreens();
        Object.assign(g.MODE, info.mode); deepAssign(g.XT, info.xt);
        g.pendingLaw = Object.assign({}, info.law); g.seed = info.seed;
        g.GT.acc = 0; g.GT.wander = null; g.GT.prot = null;
        window.__GWALL = info.wall0; applying++;
        try { g.fn.startUniverse(g.pendingLaw, false); } finally { applying--; }
        g.V.playing = false; g.syncPlay(); ended = false; pending = []; idMap = null; mismatch = false;
        document.body.classList.add('gvSync');
      },
      /* log: {b:[Float64Array...], x:[...]} · cur: {b,i} (이 함수가 옮김) · 예산(ms) 안에서 최대한 진행. 끝까지 따라잡으면 true */
      apply: function (log, cur, budget) {
        var g = G, S = g.S, t0 = now(), n = 0;
        if (g.V.ff) { g.V.ff = null; noFF(); }
        applying++;
        try {
          while (cur.b < log.b.length) {
            var a = log.b[cur.b];
            while (cur.i < a.length) {
              var op = a[cur.i];
              if (op === 0 && g.webHold && g.webHold(a[cur.i + 1])) return false; /* 우주 거미줄 계산(작업자 스레드)을 기다림 */
              if (op === 0) { var ch = a[cur.i + 1], rd = a[cur.i + 2]; try { g.step(ch, rd); } catch (err) { S.t = Math.min(S.t + ch, g.T_END); } cur.i += 3; }
              else if (op === 1) { window.__GWALL = a[cur.i + 1]; cur.i += 2; }
              else if (op === 2) { var f = g.takeFresh(); if (f.length) { pending = pending.concat(f); if (pending.length > 60) pending = pending.slice(-60); } cur.i += 1; }
              else if (op === 8) { cur.i += 1; doEnd(); }
              else { opX(op, log.x[a[cur.i + 1]]); cur.i += 2; }
              if ((++n & 7) === 0 && now() - t0 > budget) return false;
            }
            cur.b++; cur.i = 0;
          }
          return true;
        } finally { applying--; }
      },
      setMirror: function (m) { // 팀원 쪽 재생·속도 상태를 화면에 반영 (MS가 방금 바꾼 직후에는 덮어쓰지 않음)
        if (now() - lastLocal < 1500) return;
        var V = G.V;
        if (V.playing !== m.playing) { V.playing = m.playing; G.syncPlay(); }
        if (V.auto !== m.auto) G.setAuto(m.auto);
        if (!m.auto && Math.abs(V.sv - m.sv) > 1e-9) { V.sv = m.sv; G.syncSpeed(); }
        if (V.autoMode !== m.autoMode) { V.autoMode = m.autoMode; var s = $('autoMode'); if (s) s.value = String(m.autoMode); }
      },
      onCtl: function (f) { ctlCb = f; },
      synced: function (on) { document.body.classList.toggle('gvSync', !on); },
      mismatch: function () { return mismatch; },
      ended: function () { return ended; }
    };
    function deepAssign(dst, src) { for (var k in src) { if (src[k] && typeof src[k] === 'object' && dst[k] && typeof dst[k] === 'object') deepAssign(dst[k], src[k]); else dst[k] = src[k]; } }
    function noFF() { G.toast(RP ? L('앞으로 넘기려면 맨 위 막대를 쓰세요', 'Use the bar at the top to skip ahead') : L('관전 중에는 빨리 감기를 할 수 없어요 (과거 재생은 가능)', 'You can replay the past while spectating, but not fast-forward')); }
    function findObj(r) {
      if (!r) return null;
      var S = G.S;
      if (r.k === 'god') return G.GOD;
      if (r.k === '?') return null;
      var get = function (id) {
        if (idMap && idMap.has(id)) return idMap.get(id);
        idMap = new Map();
        var add = function (o) { if (o && o.id != null && !idMap.has(o.id)) idMap.set(o.id, o); };
        S.galaxies.forEach(add); S.stars.forEach(add); S.nebulae.forEach(add); (S.civs || []).forEach(add); (S.rels || []).forEach(add);
        S.log.forEach(function (e) { add(e.ref); add(e.gal); });
        (S.civs || []).forEach(function (c) { add(c.star); });
        return idMap.get(id) || null;
      };
      if (r.k === 'pl') { var s = get(r.s); if (!s) return null; var pl = (s._pl || [])[r.i]; return pl ? { kind: 'planet', star: s, pl: pl } : null; }
      if (r.k === 'smbh') { var gg = get(r.g); return gg ? { kind: 'smbh', g: gg } : null; }
      return get(r.id);
    }
    function decArg(v) {
      if (v && typeof v === 'object') { if (v.$r) return findObj(v.$r); if (v.$u) return undefined; if (v.$n) return v.$n === 'N' ? NaN : v.$n === 'I' ? Infinity : -Infinity; }
      return v;
    }
    function opX(op, p) {
      var g = G;
      if (op === 3) {
        var fn = g.fn[p.f]; if (!fn) return;
        if (p.f === 'ivApply') { var o = findObj(p.o); if (!o) return; g.IVD.o = o; g.IVD.p = p.p; fn(p.a[0]); }
        else fn.apply(null, p.a.map(decArg));
        idMap = null;
      } else if (op === 4) g.S.selected = findObj(p);
      else if (op === 5) deepAssign(g.XT, p);
      else if (op === 6) Object.assign(g.MODE, p);
      else if (op === 7) { var d = digest(g.S); for (var i = 0; i < d.length; i++) if (d[i] !== p[i]) { if (!mismatch) console.warn('[group] replica mismatch', d, p); mismatch = true; break; } }
    }
    function doEnd() {
      var g = G, V = g.V; if (ended) return; ended = true;
      V.ended = true; V.playing = false; V.ff = null; g.syncPlay();
      try { g.record(now(), true); } catch (e) {}
      var C = g.COS, ft = C.crunch ? 'crunch' : C.rip ? 'rip' : 'freeze';
      try { g.fxStart(ft, now()); } catch (e) {}
      setTimeout(function () { try { g.showEnding(); } catch (e) {} }, 1800);
    }
    window.__GVIEW = { fresh: function () { var f = pending; pending = []; return f; }, noFF: noFF };
    // MS의 재생·속도 조작을 팀원에게 넘긴다
    var ctlIds = ['play', 'slower', 'faster', 'speed', 'autoBtn', 'autoMode'];
    var emitCtl = function () { lastLocal = now(); setTimeout(function () { var V = G && G.V; if (V && ctlCb) ctlCb({ playing: V.playing, sv: V.sv, auto: V.auto, autoMode: V.autoMode }); }, 0); };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (b && ctlIds.indexOf(b.id) >= 0) emitCtl(); }, true);
    document.addEventListener('input', function (e) { if (e.target && ctlIds.indexOf(e.target.id) >= 0) emitCtl(); }, true);
    document.addEventListener('change', function (e) { if (e.target && ctlIds.indexOf(e.target.id) >= 0) emitCtl(); }, true);
    window.addEventListener('keydown', function (e) { if (e.code === 'Space' || e.key === '+' || e.key === '=' || e.key === '-') emitCtl(); if (e.key === 'ArrowRight') { /* 과거 재생 중 앞으로 넘기기는 재생 범위 안에서만 동작 */ } }, true);
    whenReady(function (g) {
      hideSetupScreens();
      // MS 화면에서는 우주에 직접 손대는 기능을 막는다 (기록을 재현할 때만 실행)
      LOGGED.forEach(function (n) {
        var f = g.fn[n]; if (!f) return;
        g.setFn(n, function () { if (applying) return f.apply(this, arguments); g.toast(RP ? L('리플레이에서는 우주에 개입할 수 없어요', 'You cannot interfere during a replay') : L('관전 중에는 우주에 개입할 수 없어요', 'Spectators cannot interfere with this universe')); return n === 'ivApply' ? undefined : (n === 'civEvent' ? { ok: false } : null); });
      });
      g.setFn('startUniverse', function (Lw, ns) { if (applying) return g.fn.startUniverse(Lw, ns); g.toast(RP ? L('리플레이를 닫은 뒤에 새 우주를 시작하세요', 'Close the replay to start a new universe') : L('관전 중에는 새 우주를 시작할 수 없어요', 'Spectators cannot start a new universe')); });
      api.ready = true;
    });
    window.__GREPL = api;
    // 시작 화면을 건너뛰고 바로 시뮬을 띄움
    var go = function () { startApp(LANG); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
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

  /* ==================================================================
     화면 (스타일 + 겹쳐 띄우는 창)
     ================================================================== */
  var css = document.createElement('style');
  css.textContent = [
    '#gHomeBtn{display:block;margin:14px auto 0;padding:10px 22px;border-radius:10px;border:1px solid rgba(140,200,255,.5);background:rgba(20,40,70,.55);color:#bfe0ff;font-weight:600;font-size:14px}',
    '#gHomeBtn:hover{border-color:#8cc8ff;background:rgba(30,60,100,.7)}',
    '#gRoot{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(ellipse at 50% 35%,rgba(30,45,95,.6),rgba(3,4,10,.97) 70%),#03040a;font-family:var(--sans)}',
    '#gRoot[hidden]{display:none}',
    '.gCard{width:min(620px,100%);max-height:100%;overflow:auto;padding:26px 26px 20px;border-radius:16px;background:rgba(10,14,25,.9);border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 80px rgba(0,0,0,.6)}',
    '.gCard h2{margin:0 0 6px;font-size:22px;text-align:center}.gCard .gSub{text-align:center;color:var(--muted);font-size:13px;margin:0 0 16px;line-height:1.55}',
    '.gKick{font-family:var(--mono);font-size:11px;letter-spacing:.3em;color:#8cc8ff;text-align:center;margin-bottom:8px}',
    '.gBtns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:16px}.gBtns button{padding:10px 18px;font-size:14px;border-radius:10px}',
    '.gChoice{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:520px){.gChoice{grid-template-columns:1fr}}',
    '.gChoice button{text-align:left;padding:16px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.03)}.gChoice button:hover{border-color:var(--accent)}',
    '.gChoice b{display:block;font-size:15px;margin-bottom:6px;color:var(--text)}.gChoice span{font-size:12.5px;color:var(--muted);line-height:1.5}',
    '.gField{display:block;margin:12px 0}.gField span{display:block;font-size:12px;color:var(--muted);margin-bottom:5px}',
    '.gField input{width:100%;padding:11px 12px;border-radius:9px;border:1px solid var(--line);background:#060912;color:var(--text);font:600 18px var(--mono);letter-spacing:.12em}',
    '.gField input.nick{font:500 15px var(--sans);letter-spacing:0}',
    '.gErr{color:#ff8f7a;font-size:12.5px;min-height:1.2em;margin:4px 0 0;text-align:center}',
    '.gCode{font:700 clamp(40px,9vw,64px)/1.1 var(--mono);letter-spacing:.18em;text-align:center;color:#ffcf7a;margin:6px 0 4px;user-select:all}',
    '.gNote{font-size:12px;color:var(--muted);text-align:center;line-height:1.55;margin:6px 0}',
    '.gList{list-style:none;margin:14px 0 0;padding:0;border-top:1px solid var(--line)}',
    '.gList li{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid var(--line);font-size:14px}',
    '.gList li .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gList li .tg{font-size:11.5px;color:var(--muted)}',
    '.gList li .ms{font-size:11px;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,207,122,.5);color:#ffcf7a}',
    '.gList li .ok{color:#7ff0c4}.gList li .me{color:#8cc8ff;font-size:11px}',
    '.gList li button.x{border:1px solid var(--line);background:none;border-radius:7px;padding:3px 9px;font-size:12px;color:#ff8f7a;white-space:nowrap;flex:none}',
    '#gRoot button:disabled,#gGrid button:disabled{opacity:.4;cursor:not-allowed}',
    '.gSpin{display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid rgba(140,200,255,.3);border-top-color:#8cc8ff;animation:gsp 1s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes gsp{to{transform:rotate(360deg)}}',
    /* 분할 화면 */
    '#gGrid{position:fixed;inset:0;z-index:88;display:flex;flex-direction:column;background:#03050b;font-family:var(--sans)}#gGrid[hidden]{display:none}',
    '.gBar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px max(14px,env(safe-area-inset-left));border-bottom:1px solid var(--line);background:rgba(9,12,22,.95)}',
    '.gBar .t{font-weight:600;font-size:14px}.gBar .t em{font-style:normal;font-family:var(--mono);color:#ffcf7a;margin-left:6px;letter-spacing:.1em}.gBar .s{color:var(--muted);font-size:12.5px;flex:1;min-width:120px}',
    '.gBar button{padding:7px 12px;font-size:13px;border-radius:8px}',
    '.gTiles{flex:1;overflow:auto;display:grid;gap:8px;padding:8px;grid-auto-rows:minmax(0,1fr)}',
    '.gTile{position:relative;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#000;cursor:pointer;min-height:120px;padding:0;text-align:left}',
    '.gTile:hover,.gTile:focus-visible{border-color:var(--accent)}',
    '.gTile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.gTile .lb{position:absolute;left:8px;top:8px;right:8px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;pointer-events:none}',
    '.gTile .nm{font-weight:600;font-size:14px;padding:3px 9px;border-radius:999px;background:rgba(5,8,16,.78);border:1px solid rgba(255,255,255,.18)}',
    '.gTile .st{font-size:11.5px;padding:3px 8px;border-radius:999px;background:rgba(5,8,16,.78);color:var(--muted)}',
    '.gTile .st.end{color:#7ff0c4}.gTile .st.off{color:#ff8f7a}.gTile .st.pz{color:#ffcf7a}',
    '.gTile .ag{position:absolute;left:8px;bottom:8px;font:600 16px var(--sans);text-shadow:0 1px 6px #000;pointer-events:none}.gTile .ag small{display:block;font:400 11.5px var(--sans);color:#ffcf7a}',
    '.gTile .wait{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:13px}',
    /* 한 팀원 자세히 보기 */
    '#gFocus{position:fixed;inset:0;z-index:89;display:flex;flex-direction:column;background:#03050b}#gFocus[hidden]{display:none}',
    '#gFocus .gFrames{position:relative;flex:1}#gFocus iframe{position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden}#gFocus iframe.on{visibility:visible}',
    '.gSyncBox{position:absolute;inset:0;display:grid;place-items:center;background:rgba(3,5,11,.86);z-index:2;text-align:center;font-size:14px}.gSyncBox[hidden]{display:none}',
    '.gProg{width:min(320px,70vw);height:6px;border-radius:3px;background:rgba(255,255,255,.1);margin:12px auto 0;overflow:hidden}.gProg i{display:block;height:100%;background:#8cc8ff;width:0}',
    '.gWarn{color:#ffcf7a;font-size:12px}',
    /* 팀원 화면 */
    '#gChip{position:fixed;left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));z-index:65;padding:5px 12px;border-radius:999px;background:rgba(6,12,24,.85);border:1px solid rgba(140,200,255,.45);color:#cfe6ff;font:500 12px/1.3 var(--sans);pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}',
    '#gChip[hidden],body:has(#ending:not([hidden])) #gChip,body:has(#anim:not([hidden])) #gChip,body:has(#ivp:not([hidden])) #gChip{display:none}',
    'body.gSetup #lawClose{display:none!important}#gChip b{color:#ffcf7a;font-family:var(--mono);letter-spacing:.08em}',
    'body.gLocked #play,body.gLocked #slower,body.gLocked #faster,body.gLocked #speed,body.gLocked #autoBtn,body.gLocked #autoMode,body.gLocked #tl,body.gLocked #liveBtn{pointer-events:none!important;opacity:.4}',
    'body.gMember #endRestart,body.gMember #endLaws,body.gMember [data-nav="reset"],body.gMember [data-nav="laws"]{display:none!important}',
    '#xtStart.gReady{background:#7ff0c4;color:#062016}',
    /* 통계 */
    '#gStats{position:fixed;inset:0;z-index:91;overflow:auto;background:#03050b;font-family:var(--sans);--s1:#338ced;--s2:#e76624;--s3:#00a888;--s4:#d28e05;--s5:#e24d8b;--s6:#0aac23;--s7:#9887ef;--s8:#eb6263}#gStats[hidden]{display:none}',
    '#gStats .in{max-width:1180px;margin:0 auto;padding:16px max(14px,env(safe-area-inset-left)) 40px}',
    '#gStats h2{font-size:22px;margin:6px 0 4px}#gStats h3{font-size:16px;margin:28px 0 6px}#gStats p.n{color:var(--muted);font-size:12.5px;line-height:1.55;margin:4px 0 10px;max-width:820px}',
    '.gTblW{overflow:auto;border:1px solid var(--line);border-radius:10px}',
    '.gTbl{border-collapse:collapse;font-size:12.5px;min-width:100%;font-variant-numeric:tabular-nums}.gTbl th,.gTbl td{padding:7px 10px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}',
    '.gTbl th{color:var(--muted);font-weight:500;position:sticky;top:0;background:#0a0e19}.gTbl td:first-child,.gTbl th:first-child{text-align:left;position:sticky;left:0;background:#070a14}',
    '.gTbl tr.sum td{color:#ffcf7a;background:rgba(255,207,122,.04)}.gTbl tr.sum td:first-child{background:#0d0f14}',
    '.gTbl td.lw{text-align:left;white-space:normal;min-width:240px;color:var(--muted)}',
    '.gChips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.gChips button{padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.03);font-size:12.5px}.gChips button.on{border-color:var(--accent);color:var(--accent)}',
    '.gChart{position:relative;border:1px solid var(--line);border-radius:10px;background:#070a14;padding:8px 8px 4px}.gChart svg{display:block;width:100%;height:auto;overflow:visible}',
    '.gChart .ax{stroke:rgba(160,180,220,.35);stroke-width:1}.gChart .gr{stroke:rgba(160,180,220,.1);stroke-width:1}.gChart text{fill:var(--muted);font:11px var(--sans)}',
    '.gChart .ln{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.gChart .band{opacity:.16}',
    '.gChart .ln.dim{opacity:.18}.gChart .cross{stroke:rgba(232,236,245,.5);stroke-width:1}',
    '.gTip{position:absolute;pointer-events:none;background:rgba(9,12,22,.96);border:1px solid var(--line);border-radius:8px;padding:7px 9px;font-size:12px;line-height:1.5;min-width:150px;z-index:3}.gTip[hidden]{display:none}',
    '.gTip .r{display:flex;gap:8px;align-items:center;justify-content:space-between}.gTip i{display:inline-block;width:10px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}',
    '.gLeg{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12px;margin:8px 2px 2px}.gLeg span{display:inline-flex;align-items:center;gap:6px;cursor:pointer}.gLeg i{width:14px;height:3px;border-radius:2px;display:inline-block}',
    '.gGrid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}',
    '.gDot{border:1px solid var(--line);border-radius:10px;background:#070a14;padding:10px}.gDot b{font-size:13px;font-weight:600}.gDot .m{font-size:11.5px;color:var(--muted);margin-top:2px}',
    '.gDot svg{display:block;width:100%;height:46px;margin-top:6px;overflow:visible}'
  ].join('\n');
  document.head.appendChild(css);

  var root = document.createElement('div'); root.id = 'gRoot'; root.hidden = true; document.body.appendChild(root);
  var chip = document.createElement('div'); chip.id = 'gChip'; chip.hidden = true; chip.setAttribute('role', 'status'); document.body.appendChild(chip);
  function show(html) {
    var fresh = root.hidden || root.dataset.k !== html.slice(0, 60); root.dataset.k = html.slice(0, 60);
    var sc = root.firstChild ? root.firstChild.scrollTop : 0;
    root.innerHTML = '<div class="gCard" role="dialog" aria-modal="true">' + html + '</div>'; root.hidden = false;
    if (!fresh) { root.firstChild.scrollTop = sc; return; }
    var f = root.querySelector('input,button.primary'); if (f) setTimeout(function () { try { f.focus(); } catch (e) {} }, 30);
  }
  function hideRoot() { root.hidden = true; root.innerHTML = ''; }

  /* ---------- 시작 화면에 '단체 실행' 버튼 ---------- */
  function addHomeBtn() {
    var hb = document.querySelector('#homeBody .hmBtns'); if (!hb || $('gHomeBtn')) return;
    var b = document.createElement('button'); b.id = 'gHomeBtn'; b.type = 'button';
    b.textContent = homeLang() === 'en' ? '👥 Group play' : '👥 단체 실행';
    b.title = homeLang() === 'en' ? 'Play together: one managing spectator watches everyone\'s universe' : '여럿이 함께: 관리/관전자 한 명이 모든 팀원의 우주를 지켜봅니다';
    hb.parentNode.insertBefore(b, hb.nextSibling);
    b.addEventListener('click', function () { LANG = homeLang(); openChoose(); });
  }
  var hbody = $('homeBody');
  if (hbody) { new MutationObserver(addHomeBtn).observe(hbody, { childList: true }); addHomeBtn(); }

  function openChoose() {
    show('<div class="gKick">GROUP PLAY</div><h2>' + L('단체 실행', 'Group play') + '</h2>' +
      '<p class="gSub">' + L('관리/관전자(MS) 한 명이 코드를 만들고, 팀원들이 그 코드로 들어옵니다. 팀원은 각자 물리 법칙을 정해 자기 우주를 돌리고, MS는 모든 우주를 한 화면에서 지켜봅니다.', 'One managing spectator (MS) creates a code and teammates join with it. Each teammate sets their own laws and runs their own universe while the MS watches every universe on one screen.') + '</p>' +
      '<div class="gChoice"><button type="button" data-g="host"><b>' + L('관리/관전자 코드 만들기', 'Create a managing spectator code') + '</b><span>' + L('새 그룹을 만들고 MS가 됩니다. 이 창을 닫으면 코드가 사라집니다.', 'Create a new group and become its MS. Closing this page cancels the code.') + '</span></button>' +
      '<button type="button" data-g="join"><b>' + L('그룹 입장하기', 'Join a group') + '</b><span>' + L('MS에게 받은 5자리 코드와 닉네임을 입력합니다.', 'Enter the 5-character code from your MS and a nickname.') + '</span></button></div>' +
      '<div class="gBtns"><button type="button" class="act" data-g="back">' + L('← 돌아가기', '← Back') + '</button></div>');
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
    show('<div class="gKick">GROUP PLAY</div><h2>' + L('그룹 입장하기', 'Join a group') + '</h2>' +
      '<label class="gField"><span>' + L('그룹 코드 (대문자 영어 + 숫자 5자리)', 'Group code (5 letters and digits)') + '</span><input id="gCodeIn" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(code || '') + '" placeholder="A1B2C"></label>' +
      '<label class="gField"><span>' + L('닉네임', 'Nickname') + '</span><input id="gNickIn" class="nick" maxlength="16" autocomplete="nickname" value="' + esc(nick || localStorage.getItem('grp-nick') || '') + '" placeholder="' + L('예: 별빛', 'e.g. Stardust') + '"></label>' +
      '<p class="gErr" id="gErr">' + esc(err || '') + '</p>' +
      '<div class="gBtns"><button type="button" class="act" data-g="back">' + L('취소', 'Cancel') + '</button><button type="button" class="primary" data-g="joinGo">' + L('입장', 'Join') + '</button></div>');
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
    show('<h2>' + L('그룹을 만들지 못했어요', 'Could not create the group') + '</h2><p class="gSub">' + esc(netErr(e)) + '</p><div class="gBtns"><button type="button" class="act" data-g="back">' + L('닫기', 'Close') + '</button><button type="button" class="primary" data-g="host">' + L('다시 시도', 'Try again') + '</button></div>');
  }
  function hostOpen(tries) {
    var code = genCode();
    var peer = new window.Peer(PEER_PREFIX + code, peerOpts());
    var opened = false;
    peer.on('open', function () {
      opened = true;
      H = { peer: peer, code: code, members: new Map(), phase: 'lobby', focus: null, reps: new Map(), stats: null, game: 0 };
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
    var m = { id: 'm' + (nextId++), conn: conn, nick: '?', ok: false, part: false, phase: 'lobby', ready: false, scr: 'laws', st: null, img: null, gen: 0, init: null, log: null, fin: null, gone: false };
    conn.on('data', function (d) { recvRaw(conn, d, function (msg) { hostMsg(m, msg); }); });
    conn.on('close', function () { hostGone(m); });
    conn.on('error', function () { hostGone(m); });
  }
  function hostGone(m) {
    if (m.gone) return; m.gone = true;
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
    if (msg.t === 'init') { m.gen = msg.gen; m.init = msg.info; m.log = { b: [], x: [], n: 0 }; m.fin = null; m.phase = 'sim'; dropRep(m.id); renderHost(); return; }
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
  function hostSetup() {
    var n = 0;
    H.members.forEach(function (m) { if (m.ok && !m.gone) { m.part = true; m.ready = false; m.scr = 'laws'; m.phase = 'setup'; m.fin = null; m.init = null; m.log = null; m.st = null; m.img = null; n++; sendRaw(m.conn, { t: 'setup' }); } });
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
    H.phase = 'sim'; H.stats = null;
    parts().forEach(function (m) { if (!m.gone) { m.phase = 'sim'; sendRaw(m.conn, { t: 'start' }); } });
    renderHost();
  }
  function hostNewGame() {
    closeFocus(); closeStats();
    H.reps.forEach(function (r, id) { dropRep(id); });
    H.members.forEach(function (m) { if (m.ok && !m.gone) { m.part = true; m.ready = false; m.scr = 'laws'; m.phase = 'setup'; m.fin = null; m.init = null; m.log = null; m.st = null; m.img = null; sendRaw(m.conn, { t: 'new' }); } });
    H.members.forEach(function (m, id) { if (m.gone) H.members.delete(id); });
    H.phase = 'setup'; H.game++; broadcastRoster(); renderHost();
  }
  function allEnded() { var p = parts().filter(function (m) { return !m.gone || m.fin; }); return p.length > 0 && p.every(function (m) { return m.fin || m.gone; }) && p.some(function (m) { return m.fin; }); }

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
          else if (m.gone) tag = '<span class="tg" style="color:#ff8f7a">' + L('연결 끊김', 'Disconnected') + '</span>';
          else { nP++; if (m.ready) nReady++; tag = m.ready ? '<span class="tg ok">✓ ' + L('조정 완료', 'Ready') + '</span>' : '<span class="tg">' + L('조정 중', 'Adjusting') + ' · ' + scrName(m.scr) + '</span>'; }
        } else if (m.gone) tag = '<span class="tg" style="color:#ff8f7a">' + L('연결 끊김', 'Disconnected') + '</span>';
        rows += '<li><span class="nm">' + esc(m.nick) + '</span>' + tag + '<button type="button" class="x" data-g="kick" data-id="' + m.id + '" aria-label="' + esc(m.nick) + ' ' + L('추방', 'remove') + '">' + L('추방', 'Remove') + '</button></li>';
      });
      var cnt = 0; H.members.forEach(function (m) { if (m.ok && !m.gone) cnt++; });
      var head = '<div class="gKick">GROUP PLAY · MANAGING SPECTATOR</div><h2>' + (H.phase === 'lobby' ? L('그룹 코드', 'Group code') : L('법칙 조정 중', 'Teammates are setting their laws')) + '</h2>' +
        '<div class="gCode" aria-label="' + L('그룹 코드', 'Group code') + '">' + H.code + '</div>' +
        '<p class="gNote">' + L('팀원에게 이 코드를 알려 주세요. 이 창을 닫으면 코드가 사라지고 그룹이 끝납니다.', 'Share this code with your teammates. Closing this page cancels the code and ends the group.') + '</p>';
      var btns = H.phase === 'lobby'
        ? '<div class="gBtns"><button type="button" class="primary" data-g="setup"' + (cnt ? '' : ' disabled') + '>' + L('시뮬 설정 시작', 'Start simulation setup') + (cnt ? ' (' + cnt + L('명', '') + ')' : '') + '</button></div>' + (cnt ? '' : '<p class="gNote"><span class="gSpin"></span>' + L('팀원을 기다리는 중…', 'Waiting for teammates…') + '</p>')
        : '<p class="gNote">' + L('팀원은 물리 법칙 → 모드 → 초월적 능력 화면을 자유롭게 오가며 조정하고, 끝나면 \'조정 완료\'를 누릅니다. 모두 조정을 마치면 자동으로 함께 시작합니다.', 'Teammates move freely between laws, modes and transcendent abilities, then press "Ready". Everyone starts together once all are ready.') + ' <b>' + nReady + ' / ' + nP + '</b></p>' +
          '<div class="gBtns"><button type="button" class="primary" data-g="force">' + L('지금 모두 강제 시작', 'Force start everyone now') + '</button></div>';
      show(head + '<ul class="gList">' + ms + rows + '</ul>' + btns);
      return;
    }
    hideRoot(); renderGrid();
  }
  function scrName(s) { return s === 'modes' ? L('모드 선택', 'Modes') : s === 'xt' ? L('초월적 능력', 'Transcendent abilities') : L('물리 법칙', 'Laws'); }
  function renderGrid() {
    if (!gridEl) {
      gridEl = document.createElement('div'); gridEl.id = 'gGrid'; document.body.appendChild(gridEl);
      gridEl.addEventListener('click', function (e) {
        var t = e.target.closest('[data-m]'); if (t) { openFocus(t.getAttribute('data-m')); return; }
        var b = e.target.closest('button'); if (!b) return;
        if (b.id === 'gStatsBtn') openStats(); else if (b.id === 'gNewBtn') hostNewGame();
      });
      window.addEventListener('resize', function () { if (gridEl && !gridEl.hidden) layoutTiles(); });
    }
    gridEl.hidden = false;
    var p = parts(), done = allEnded();
    var nEnd = p.filter(function (m) { return m.fin; }).length;
    gridEl.innerHTML = '<div class="gBar"><span class="t">' + L('단체 실행', 'Group play') + '<em>' + H.code + '</em></span><span class="s">' +
      (done ? L('모든 팀원의 우주가 끝났어요', 'Every universe has ended') : L('팀원 화면을 누르면 그 우주를 자세히 볼 수 있어요', 'Click a teammate to explore their universe')) + ' · ' + L('종료', 'ended') + ' ' + nEnd + ' / ' + p.length + '</span>' +
      '<button type="button" class="act" id="gStatsBtn"' + (done ? '' : ' disabled title="' + L('모든 우주가 끝나면 볼 수 있어요', 'Available once every universe has ended') + '"') + '>📊 ' + L('통계 보기', 'View statistics') + '</button>' +
      '<button type="button" class="primary" id="gNewBtn"' + (done ? '' : ' disabled') + '>' + L('새 게임 시작', 'Start a new game') + '</button></div>' +
      '<div class="gTiles" id="gTiles">' + p.map(function (m) { return '<button type="button" class="gTile" data-m="' + m.id + '" id="gt-' + m.id + '" aria-label="' + esc(m.nick) + '"><div class="wait">' + L('화면을 받는 중…', 'Waiting for screen…') + '</div><img alt="" hidden><div class="lb"><span class="nm">' + esc(m.nick) + '</span><span class="st"></span></div><div class="ag"></div></button>'; }).join('') + '</div>';
    layoutTiles(); p.forEach(updTile);
  }
  var thumbW = 360;
  function layoutTiles() {
    var el = $('gTiles'); if (!el) return; var n = Math.max(1, el.children.length);
    var W = el.clientWidth || innerWidth, Hh = el.clientHeight || innerHeight, best = 1, bs = 0;
    for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), w = (W - 8 * (c + 1)) / c, h = (Hh - 8 * (r + 1)) / r, s = Math.min(w, h * 16 / 9); if (s > bs) { bs = s; best = c; } }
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
    else if (st.playing === false) { tx = '⏸ ' + L('일시정지', 'Paused'); cl = 'pz'; }
    else if (st.age) tx = '▶ ' + L('진행 중', 'Running');
    if (H.focus === m.id) tx += ' · ' + L('보는 중', 'Watching');
    s.textContent = tx; s.className = 'st ' + cl;
    a.innerHTML = st.age ? esc(st.age) + '<small>' + esc(st.era || '') + '</small>' : '';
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
    ifr.title = m.nick; ifr.src = 'index.html?grpView=1&lang=' + LANG;
    r = { ifr: ifr, gen: m.gen, cur: { b: 0, i: 0 }, api: null, inited: false, used: now(), caught: false };
    focusEl.querySelector('.gFrames').appendChild(ifr);
    H.reps.set(m.id, r);
    return r;
  }
  function openFocus(id) {
    var m = H.members.get(id); if (!m || !m.init) { toast(L('이 팀원의 우주는 아직 시작 전이에요', 'This universe has not started yet')); return; }
    if (!focusEl) {
      focusEl = document.createElement('div'); focusEl.id = 'gFocus';
      focusEl.innerHTML = '<div class="gBar"><button type="button" class="act" id="gBack">← ' + L('분할 화면으로', 'Back to split view') + '</button><span class="t" id="gFName"></span><span class="s"><span id="gFInfo"></span><span id="gFLag" class="gWarn"></span></span></div><div class="gFrames"><div class="gSyncBox" id="gSync"><div><span class="gSpin"></span><span id="gSyncT"></span><div class="gProg"><i id="gSyncP"></i></div></div></div></div>';
      document.body.appendChild(focusEl);
      focusEl.querySelector('#gBack').addEventListener('click', closeFocus);
    }
    H.focus = id;
    var r = ensureRep(m); r.used = now();
    H.reps.forEach(function (x) { x.ifr.classList.toggle('on', x === r); });
    focusEl.hidden = false; gridEl.hidden = true;
    $('gFName').textContent = m.nick;
    $('gFInfo').textContent = L('재생·속도는 지금 MS가 조절합니다 (팀원 쪽은 잠김) · 과거 재생 가능 · 빨리 감기·개입 불가', 'You control play and speed now (locked for the teammate) · Replay the past · No fast-forward or interference');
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
    var behind = !r.inited || (!r.first && tot - pos > 3000);
    if (r.inited && tot - pos <= 3000) r.first = true;
    box.hidden = !behind;
    var lag = $('gFLag'); if (lag) lag.textContent = r.first && tot - pos > 3000 ? ' · ' + L('팀원보다 조금 늦게 따라가는 중…', 'catching up with the teammate…') : '';
    if (behind) { $('gSyncT').textContent = r.inited ? L('팀원의 우주를 따라 계산하는 중…', 'Catching up with this universe…') : L('관전 화면을 준비하는 중…', 'Preparing the spectator view…'); $('gSyncP').style.width = (tot ? Math.round(100 * pos / tot) : 0) + '%'; }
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
  var toastT = 0;
  function toast(msg) { var t = $('toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  /* ==================================================================
     통계 (모든 팀원의 우주를 비교)
     ================================================================== */
  var SER = [ // 시간에 따른 값 (팀원이 기록해 보냄)
    ['ms', '주계열성 수', 'Main-sequence stars', '개별 추적하는 별 가운데 지금 주계열 단계인 별의 수', 'Tracked stars currently on the main sequence'],
    ['gal', '은하 수', 'Galaxies', '형성되어 살아 있는 은하의 수', 'Formed, surviving galaxies'],
    ['Ms', '별 질량 합 (M☉)', 'Total stellar mass (M☉)', '모든 은하의 별 질량을 더한 값', 'Stellar mass summed over all galaxies'],
    ['sfr', '별 형성률 (M☉/년)', 'Star formation rate (M☉/yr)', '모든 은하에서 1년에 새로 생기는 별의 질량', 'New stellar mass per year, all galaxies'],
    ['wd', '백색왜성 수', 'White dwarfs', '추적하는 별 가운데 백색왜성', 'Tracked white dwarfs'],
    ['nsN', '중성자별 수', 'Neutron stars', '추적하는 별 가운데 중성자별', 'Tracked neutron stars'],
    ['bh', '블랙홀 수', 'Black holes', '항성 블랙홀(추적) + 10⁵ M☉ 이상 초대질량 블랙홀', 'Stellar black holes (tracked) + supermassive (≥10⁵ M☉)'],
    ['civ', '살아 있는 문명 수', 'Living civilizations', '그 시점에 존재하는 문명', 'Civilizations alive at that time'],
    ['K', '가장 높은 카르다쇼프 K', 'Highest Kardashev K', '살아 있는 문명 가운데 가장 높은 K', 'Highest K among living civilizations'],
    ['sn', '누적 초신성', 'Cumulative supernovae', '빅뱅부터 그때까지 일어난 초신성', 'Supernovae since the Big Bang'],
    ['gm', '누적 은하 병합', 'Cumulative galaxy mergers', '빅뱅부터 그때까지 합쳐진 은하', 'Galaxy mergers since the Big Bang'],
    ['neb', '성운 수', 'Nebulae', 'HII 영역·행성상 성운·초신성 잔해 등', 'HII regions, planetary nebulae, SN remnants and more'],
    ['T', '우주배경복사 온도 (K)', 'Background temperature (K)', '그 시점 우주의 복사 온도', 'Radiation temperature of the universe']
  ];
  var FIN = [ // 끝난 뒤의 기록
    ['life', '우주의 수명 (년)', 'Lifetime (yr)', 1], ['sn', '초신성 (총)', 'Supernovae (total)'], ['gm', '은하 병합 (총)', 'Galaxy mergers (total)'], ['gw', '중력파 사건', 'Gravitational-wave events'],
    ['born', '태어난 추적 별', 'Tracked stars born'], ['ngal', '최대 은하 수', 'Peak galaxy count'], ['sfr', '최대 별 형성률 (M☉/년)', 'Peak SFR (M☉/yr)'],
    ['msMax', '최대 주계열성 수', 'Peak main-sequence stars'], ['civN', '생긴 문명 (총)', 'Civilizations (total)'], ['Kmax', '최고 K', 'Highest K'],
    ['bhMax', '가장 무거운 블랙홀 (M☉)', 'Heaviest black hole (M☉)'], ['galMax', '가장 무거운 은하 (M☉)', 'Heaviest galaxy (M☉)'], ['bigStar', '가장 무거운 별 (M☉)', 'Heaviest star (M☉)'],
    ['tStar', '첫 별 (년)', 'First star (yr)', 1], ['tCiv', '첫 문명 (년)', 'First civilization (yr)', 1]
  ];
  var COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)', 'var(--s8)'];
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
    statsEl._data = data; statsEl._ser = statsEl._ser || 'ms'; statsEl._rng = statsEl._rng || '11';
    var many = data.length > 8;
    data.forEach(function (d, i) { d.color = many ? 'rgba(200,210,230,.55)' : COLORS[i]; });
    var h = '<div class="in"><div class="gBar" style="border:0;padding:0 0 8px;background:none"><span class="t">📊 ' + L('그룹 통계', 'Group statistics') + '<em>' + H.code + '</em></span><span class="s">' + data.length + L('개 우주 비교', ' universes compared') + '</span>' +
      '<button type="button" class="act" id="gsCsv">' + L('CSV로 저장', 'Save as CSV') + '</button><button type="button" class="act" id="gsClose">' + L('← 분할 화면', '← Split view') + '</button><button type="button" class="primary" id="gsNew">' + L('새 게임 시작', 'Start a new game') + '</button></div>';
    // 1. 시간에 따른 변화
    h += '<h3>' + L('시간에 따른 변화', 'Change over time') + '</h3><p class="n">' + L('가로축은 빅뱅 뒤 흐른 시간(로그 눈금)입니다. 선 위에 마우스를 올리면 그 시점의 값이 팀원별로 나옵니다. 팀원이 고른 속도와 관계없이 우주 시간 기준으로 맞춰 그렸습니다.', 'The horizontal axis is time since the Big Bang (log scale). Hover to read each universe\'s value at that time. Universes are aligned by cosmic time, regardless of playback speed.') + '</p>' +
      '<div class="gChips" id="gsSer">' + SER.map(function (s) { return '<button type="button" data-ser="' + s[0] + '">' + esc(L(s[1], s[2])) + '</button>'; }).join('') + '<button type="button" data-band="1" id="gsBand">' + L('평균 ± 표준편차 띠', 'Mean ± SD band') + '</button></div>' +
      '<div class="gChips" role="group" aria-label="' + L('기간', 'Range') + '"><button type="button" data-rng="11">' + L('처음 1000억 년', 'First 100 Gyr') + '</button><button type="button" data-rng="14">' + L('처음 100조 년', 'First 100 trillion yr') + '</button><button type="button" data-rng="all">' + L('전체 기간', 'Whole lifetime') + '</button></div>' +
      '<div class="gChart" id="gsChart"></div><p class="n" id="gsSerDesc"></p>';
    // 2. 최종 기록 표 + 요약 통계
    var cols = FIN.filter(function (c) { return data.some(function (d) { return d.f.fin[c[0]] != null; }); });
    h += '<h3>' + L('최종 기록과 요약 통계', 'Final records and summary statistics') + '</h3><p class="n">' + L('아래 다섯 줄은 우주들 사이의 평균·중앙값·표준편차(표본)·최솟값·최댓값입니다. 시각과 질량처럼 자릿수가 크게 다른 값은 로그 평균(기하 평균)을 함께 봐야 합니다: 표 아래 분포 그림에 표시했습니다.', 'The last five rows give the mean, median, sample standard deviation, minimum and maximum across universes. For quantities spanning many orders of magnitude (times, masses), see the geometric mean in the distribution strips below.') + '</p>';
    h += '<div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('팀원', 'Teammate') + '</th><th>' + L('결말', 'Ending') + '</th>' + cols.map(function (c) { return '<th>' + esc(L(c[1], c[2])) + '</th>'; }).join('') + '</tr></thead><tbody>';
    data.forEach(function (d) { h += '<tr><td>' + (many ? '' : '<i style="display:inline-block;width:10px;height:3px;border-radius:2px;margin-right:7px;vertical-align:middle;background:' + d.color + '"></i>') + esc(d.nick) + '</td><td>' + esc(d.f.ending || '') + '</td>' + cols.map(function (c) { var v = d.f.fin[c[0]]; return '<td>' + (v == null ? '—' : c[3] ? fmtYears(v) : fmtNum(v)) + '</td>'; }).join('') + '</tr>'; });
    var agg = [['평균', 'Mean', mean], ['중앙값', 'Median', median], ['표준편차', 'SD', sd], ['최솟값', 'Min', function (a) { return Math.min.apply(null, a); }], ['최댓값', 'Max', function (a) { return Math.max.apply(null, a); }]];
    agg.forEach(function (g) { h += '<tr class="sum"><td>' + L(g[0], g[1]) + '</td><td></td>' + cols.map(function (c) { var a = data.map(function (d) { return d.f.fin[c[0]]; }).filter(function (v) { return v != null && isFinite(v); }); if (!a.length) return '<td>—</td>'; var v = g[2](a); return '<td>' + (!isFinite(v) ? '—' : c[3] ? fmtYears(v) : fmtNum(v)) + '</td>'; }).join('') + '</tr>'; });
    h += '</tbody></table></div>';
    // 3. 분포 (점 그림)
    h += '<h3>' + L('우주마다 얼마나 다른가 (분포)', 'How much the universes differ (distribution)') + '</h3><p class="n">' + L('점 하나가 우주 하나입니다. 세로 금색 선은 기하 평균, 옅은 띠는 로그 값의 ±1 표준편차입니다. 띠가 넓을수록 법칙 차이가 결과를 크게 갈랐다는 뜻입니다.', 'Each dot is one universe. The gold line is the geometric mean and the pale band spans ±1 SD of the log values. A wider band means the law choices split the outcomes more.') + '</p><div class="gGrid2">';
    cols.forEach(function (c) { h += dotStrip(c, data); });
    h += '</div>';
    // 4. 법칙과 결과의 상관
    h += corrSection(data, cols);
    // 5. 법칙 표
    h += '<h3>' + L('팀원이 고른 법칙', 'Laws each teammate chose') + '</h3><div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('팀원', 'Teammate') + '</th><th style="text-align:left">' + L('기본값(관측된 우주)과 다른 법칙', 'Laws that differ from the observed universe') + '</th><th style="text-align:left">' + L('모드', 'Modes') + '</th></tr></thead><tbody>' +
      data.map(function (d) { return '<tr><td>' + esc(d.nick) + '</td><td class="lw">' + esc(d.f.lawText || '') + '</td><td class="lw">' + esc(d.f.modeText || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    // 6. 첫 사건 시각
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
    var fmt = function (x) { var v = logS ? Math.pow(10, x) : x; return c[3] ? fmtYears(v) : fmtNum(v); };
    var svg = '<svg viewBox="0 0 300 46" role="img" aria-label="' + esc(L(c[1], c[2])) + '">' +
      (isFinite(s) && s > 0 ? (function () { var a = Math.max(8, X(m - s)), b = Math.min(292, X(m + s)); return b > a ? '<rect x="' + a.toFixed(1) + '" y="8" width="' + (b - a).toFixed(1) + '" height="22" rx="4" fill="rgba(255,207,122,.12)"/>' : ''; })() : '') +
      '<line x1="8" x2="292" y1="19" y2="19" stroke="rgba(160,180,220,.3)"/><line x1="' + X(m).toFixed(1) + '" x2="' + X(m).toFixed(1) + '" y1="5" y2="33" stroke="#ffcf7a" stroke-width="2"/>' +
      pts.map(function (p, i) { return '<circle cx="' + X(f(p.v)).toFixed(1) + '" cy="19" r="5" fill="' + p.d.color + '" stroke="#070a14" stroke-width="2"><title>' + esc(p.d.nick + ': ' + fmt(f(p.v))) + '</title></circle>'; }).join('') +
      '<text x="8" y="44">' + esc(fmt(lo + pad)) + '</text><text x="292" y="44" text-anchor="end">' + esc(fmt(hi - pad)) + '</text></svg>';
    return '<div class="gDot"><b>' + esc(L(c[1], c[2])) + '</b><div class="m">' + (logS ? L('기하 평균 ', 'Geometric mean ') : L('평균 ', 'Mean ')) + esc(fmt(m)) + (isFinite(s) ? ' · ' + (logS ? L('로그 표준편차 ', 'log SD ') + s.toFixed(2) + L(' 자릿수', ' dex') : L('표준편차 ', 'SD ') + fmtNum(s)) : '') + '</div>' + svg + '</div>';
  }
  function corrSection(data, cols) {
    var h = '<h3>' + L('법칙과 결과의 상관관계', 'How the laws relate to the outcomes') + '</h3>';
    if (data.length < 3) return h + '<p class="n">' + L('상관계수는 우주가 3개 이상일 때 계산합니다.', 'Correlations need at least three universes.') + '</p>';
    var keys = {}; data.forEach(function (d) { for (var k in (d.f.lawNum || {})) keys[k] = d.f.lawNum[k].name; });
    var lawKeys = Object.keys(keys).filter(function (k) { var vs = data.map(function (d) { var x = d.f.lawNum && d.f.lawNum[k]; return x ? x.v : d.f.lawDef && d.f.lawDef[k]; }); return vs.every(function (v) { return typeof v === 'number' && isFinite(v); }) && Math.max.apply(null, vs) > Math.min.apply(null, vs); });
    if (!lawKeys.length) return h + '<p class="n">' + L('모든 팀원이 같은 법칙(숫자 값)을 골라 비교할 차이가 없어요.', 'Every teammate chose the same numeric laws, so there is nothing to correlate.') + '</p>';
    var outs = cols.filter(function (c) { return data.every(function (d) { var v = d.f.fin[c[0]]; return v != null && isFinite(v); }); });
    var tv = function (v) { return v > 0 ? Math.log10(v) : v; };
    h += '<p class="n">' + L('피어슨 상관계수 r (−1 ~ +1). 법칙 값과 결과는 양수면 로그를 취해 계산했습니다. 우주 수가 ' + data.length + '개뿐이라 |r|이 커도 우연일 수 있으니, ', 'Pearson r (−1 to +1), computed on log values where positive. With only ' + data.length + ' universes, even a large |r| can be chance; ') +
      L('|r| ≥ 0.7은 굵게 표시만 했습니다. 색은 방향(파랑 +, 빨강 −)과 세기를 나타냅니다.', 'cells with |r| ≥ 0.7 are bold. Color shows direction (blue +, red −) and strength.') + '</p>';
    h += '<div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('법칙 \\ 결과', 'Law \\ outcome') + '</th>' + outs.map(function (c) { return '<th>' + esc(L(c[1], c[2])) + '</th>'; }).join('') + '</tr></thead><tbody>';
    lawKeys.forEach(function (k) {
      var x = data.map(function (d) { var q = d.f.lawNum && d.f.lawNum[k]; return tv(q ? q.v : d.f.lawDef[k]); });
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
    var cnt = {}; data.forEach(function (d) { for (var k in (d.f.firsts || {})) cnt[k] = (cnt[k] || 0) + 1; });
    var ks = Object.keys(cnt).filter(function (k) {
      if (cnt[k] < Math.max(2, Math.ceil(data.length / 2))) return false;
      var vs = data.map(function (d) { return d.f.firsts && d.f.firsts[k]; });
      return vs.some(function (v) { return v == null; }) || Math.max.apply(null, vs) - Math.min.apply(null, vs) > 1e-9 * Math.max(1e-30, Math.abs(Math.max.apply(null, vs)));
    });
    if (!ks.length) return '';
    ks.sort(function (a, b) { return median(data.map(function (d) { return d.f.firsts[a]; }).filter(isFinite)) - median(data.map(function (d) { return d.f.firsts[b]; }).filter(isFinite)); });
    ks = ks.slice(0, 24);
    var h = '<h3>' + L('처음 일어난 시각', 'When things first happened') + '</h3><p class="n">' + L('절반 이상의 우주에서 일어난 사건만, 중앙값이 이른 순서로 보여 줍니다. 모든 우주에서 같은 시각에 일어난 사건(빅뱅 핵합성처럼 법칙이 같으면 똑같이 정해지는 사건)은 뺐습니다. — 는 그 우주에서 일어나지 않은 사건입니다.', 'Events that happened in at least half the universes, ordered by median time. Events that happened at exactly the same time everywhere (such as Big Bang nucleosynthesis under identical laws) are left out. A dash means it never happened in that universe.') + '</p>' +
      '<div class="gTblW"><table class="gTbl"><thead><tr><th>' + L('사건', 'Event') + '</th>' + data.map(function (d) { return '<th>' + esc(d.nick) + '</th>'; }).join('') + '<th>' + L('중앙값', 'Median') + '</th></tr></thead><tbody>';
    ks.forEach(function (k) {
      var vs = data.map(function (d) { var v = d.f.firsts && d.f.firsts[k]; return v != null ? v : null; });
      h += '<tr><td>' + esc(k) + '</td>' + vs.map(function (v) { return '<td>' + (v == null ? '—' : fmtYears(v * 1e9)) + '</td>'; }).join('') + '<td>' + fmtYears(median(vs.filter(function (v) { return v != null; })) * 1e9) + '</td></tr>';
    });
    return h + '</tbody></table></div>';
  }
  function drawSeries(data) {
    var key = statsEl._ser, band = !!statsEl._band, si = SER.findIndex(function (s) { return s[0] === key; }), S0 = SER[si];
    statsEl.querySelectorAll('#gsSer [data-ser]').forEach(function (b) { b.classList.toggle('on', b.dataset.ser === key); b.setAttribute('aria-pressed', b.dataset.ser === key); });
    var bb = $('gsBand'); if (bb) { bb.classList.toggle('on', band); bb.setAttribute('aria-pressed', band); }
    $('gsSerDesc').textContent = L(S0[3], S0[4]);
    var ki = -1;
    var series = data.map(function (d) {
      var f = d.f; ki = f.keys.indexOf(key);
      return { d: d, pts: f.samples.map(function (r) { return [Math.log10(Math.max(r[0], 1e-30) * 1e9), r[f.keys.indexOf(key)]]; }).filter(function (p) { return p[1] != null && isFinite(p[1]); }) };
    }).filter(function (s) { return s.pts.length; });
    var el = $('gsChart');
    if (!series.length) { el.innerHTML = '<p class="n" style="padding:20px">' + L('기록이 없어요', 'No data') + '</p>'; return; }
    var rng = statsEl._rng || 'all', xcap = rng === 'all' ? Infinity : +rng;
    statsEl.querySelectorAll('[data-rng]').forEach(function (b) { b.classList.toggle('on', b.dataset.rng === rng); b.setAttribute('aria-pressed', b.dataset.rng === rng); });
    series.forEach(function (s) { s.pts = s.pts.filter(function (p) { return p[0] <= xcap + 1e-9; }); }); series = series.filter(function (s) { return s.pts.length; });
    if (!series.length) { el.innerHTML = '<p class="n" style="padding:20px">' + L('이 기간에는 기록이 없어요', 'No data in this range') + '</p>'; return; }
    var all = []; series.forEach(function (s) { s.pts.forEach(function (p) { all.push(p); }); });
    var xmin = Math.min.apply(null, all.map(function (p) { return p[0]; })), xmax = Math.max.apply(null, all.map(function (p) { return p[0]; }));
    var vals = all.map(function (p) { return p[1]; }), vmax = Math.max.apply(null, vals), vmin = Math.min.apply(null, vals);
    var pos = vals.filter(function (v) { return v > 0; }), pmin = pos.length ? Math.min.apply(null, pos) : 1;
    var logY = vmin >= 0 && vmax > 0 && vmax / Math.max(pmin, vmax * 1e-9) > 1e2 && key !== 'K';
    var yf = logY ? function (v) { return Math.log10(Math.max(v, vmax * 1e-9, 1e-300)); } : function (v) { return v; };
    var ylo = logY ? Math.floor(yf(Math.max(pmin, vmax * 1e-9))) : Math.min(0, vmin), yhi = logY ? Math.ceil(yf(vmax)) : (vmax > 0 ? vmax * 1.06 : 1);
    if (yhi <= ylo) yhi = ylo + 1;
    var W = 900, Hh = 340, ml = 64, mr = 18, mt = 12, mb = 34;
    var X = function (x) { return ml + (x - xmin) / Math.max(1e-9, xmax - xmin) * (W - ml - mr); }, Y = function (v) { return mt + (1 - (yf(v) - ylo) / (yhi - ylo)) * (Hh - mt - mb); };
    var g = '';
    // 눈금
    var xt = [], st = Math.max(1, Math.ceil((xmax - xmin) / 8)); for (var x = Math.ceil(xmin); x <= xmax; x += st) xt.push(x);
    xt.forEach(function (x) { g += '<line class="gr" x1="' + X(x) + '" x2="' + X(x) + '" y1="' + mt + '" y2="' + (Hh - mb) + '"/><text x="' + X(x) + '" y="' + (Hh - mb + 16) + '" text-anchor="middle">' + esc(fmtYears(Math.pow(10, x))) + '</text>'; });
    var yt = []; if (logY) { var ys = Math.max(1, Math.ceil((yhi - ylo) / 6)); for (var y = ylo; y <= yhi; y += ys) yt.push(Math.pow(10, y)); } else { var span = yhi - ylo, step = Math.pow(10, Math.floor(Math.log10(span / 5))); var mul = [1, 2, 5, 10].find(function (k) { return span / (step * k) <= 6; }) || 10; step *= mul; for (var v = Math.ceil(ylo / step) * step; v <= yhi; v += step) yt.push(v); }
    yt.forEach(function (v) { g += '<line class="gr" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (ml - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + esc(fmtNum(v)) + '</text>'; });
    g += '<line class="ax" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (Hh - mb) + '" y2="' + (Hh - mb) + '"/>';
    // 평균 ± 표준편차 (공통 시간 격자에서, 2개 이상 우주에 값이 있는 곳만)
    var grid = []; for (var i = 0; i <= 120; i++) grid.push(xmin + (xmax - xmin) * i / 120);
    var interp = function (pts, x) { if (x < pts[0][0] || x > pts[pts.length - 1][0]) return null; var lo = 0, hi = pts.length - 1; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (pts[mid][0] <= x) lo = mid; else hi = mid; } var a = pts[lo], b = pts[hi]; if (b[0] === a[0]) return a[1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
    var agg = grid.map(function (x) { var a = series.map(function (s) { return interp(s.pts, x); }).filter(function (v) { return v != null; }); return a.length >= 2 ? { x: x, m: mean(a), s: sd(a) } : null; });
    if (band) {
      var up = [], dn = [];
      agg.forEach(function (q) { if (q) { up.push([X(q.x), Y(q.m + q.s)]); dn.push([X(q.x), Y(Math.max(q.m - q.s, logY ? vmax * 1e-9 : -Infinity))]); } });
      if (up.length > 1) g += '<path class="band" fill="#ffcf7a" d="M' + up.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'L' + dn.reverse().map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'Z"/>';
    }
    var pathD = function (pts) { var d = '', pen = false; pts.forEach(function (p) { if (logY && !(p[1] > 0)) { pen = false; return; } d += (pen ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); pen = true; }); return d || 'M0,0'; };
    series.forEach(function (s, i) { g += '<path class="ln" data-i="' + i + '" stroke="' + s.d.color + '" d="' + pathD(s.pts) + '"/>'; });
    if (band || series.length > 8) { var mp = agg.filter(Boolean); if (mp.length > 1) g += '<path class="ln" stroke="#ffcf7a" stroke-dasharray="6 4" d="M' + mp.map(function (q) { return X(q.x).toFixed(1) + ',' + Y(q.m).toFixed(1); }).join('L') + '"/>'; }
    g += '<line class="cross" id="gsX" y1="' + mt + '" y2="' + (Hh - mb) + '" visibility="hidden"/>';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(L(S0[1], S0[2])) + '">' + g + '<rect x="' + ml + '" y="' + mt + '" width="' + (W - ml - mr) + '" height="' + (Hh - mt - mb) + '" fill="transparent" id="gsHit"/></svg><div class="gTip" id="gsTip" hidden></div>' +
      '<div class="gLeg">' + (series.length <= 8 ? series.map(function (s, i) { return '<span data-i="' + i + '"><i style="background:' + s.d.color + '"></i>' + esc(s.d.nick) + '</span>'; }).join('') : '<span><i style="background:rgba(200,210,230,.55)"></i>' + L('각 우주', 'Each universe') + '</span>') +
      ((band || series.length > 8) ? '<span><i style="background:#ffcf7a"></i>' + L('평균', 'Mean') + (band ? ' ± ' + L('표준편차', 'SD') : '') + '</span>' : '') + '</div>';
    var svg = el.querySelector('svg'), tip = $('gsTip'), cx = $('gsX');
    var hl = function (i) { el.querySelectorAll('path.ln[data-i]').forEach(function (p) { p.classList.toggle('dim', i != null && +p.dataset.i !== i); }); };
    el.querySelectorAll('.gLeg span[data-i]').forEach(function (s) { s.addEventListener('mouseenter', function () { hl(+s.dataset.i); }); s.addEventListener('mouseleave', function () { hl(null); }); });
    var move = function (ev) {
      var r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * W; if (sx < ml || sx > W - mr) { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); return; }
      var x = xmin + (sx - ml) / (W - ml - mr) * (xmax - xmin);
      cx.setAttribute('x1', sx); cx.setAttribute('x2', sx); cx.setAttribute('visibility', 'visible');
      var rows = series.map(function (s) { return { s: s, v: interp(s.pts, x) }; }).filter(function (q) { return q.v != null; }).sort(function (a, b) { return b.v - a.v; });
      tip.innerHTML = '<b>' + esc(fmtYears(Math.pow(10, x))) + '</b>' + rows.slice(0, 12).map(function (q) { return '<div class="r"><span><i style="background:' + q.s.d.color + '"></i>' + esc(q.s.d.nick) + '</span><span>' + esc(fmtNum(q.v)) + '</span></div>'; }).join('') + (rows.length > 12 ? '<div class="r mut">+' + (rows.length - 12) + '</div>' : '') + (rows.length ? '' : '<div class="mut">' + L('값 없음', 'No value') + '</div>');
      tip.hidden = false;
      var px = ev.clientX - el.getBoundingClientRect().left, py = ev.clientY - el.getBoundingClientRect().top;
      tip.style.left = Math.min(px + 14, el.clientWidth - tip.offsetWidth - 6) + 'px'; tip.style.top = Math.max(4, py - tip.offsetHeight - 10) + 'px';
    };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerleave', function () { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); });
  }
  function downloadCsv(data) {
    var lines = ['member,' + ['t_yr'].concat(SER.map(function (s) { return s[0]; })).join(',')];
    data.forEach(function (d) { var f = d.f; f.samples.forEach(function (r) { lines.push('"' + d.nick.replace(/"/g, '""') + '",' + [r[0] * 1e9].concat(SER.map(function (s) { var v = r[f.keys.indexOf(s[0])]; return v == null ? '' : v; })).join(',')); }); });
    lines.push(''); lines.push('member,ending,' + FIN.map(function (c) { return c[0]; }).join(','));
    data.forEach(function (d) { lines.push('"' + d.nick.replace(/"/g, '""') + '","' + (d.f.ending || '') + '",' + FIN.map(function (c) { var v = d.f.fin[c[0]]; return v == null ? '' : v; }).join(',')); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' })); a.download = 'group-' + H.code + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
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
        '<p class="gNote">' + (M.phase === 'wait' ? L('지금 진행 중인 게임이 끝나면 다음 게임부터 함께합니다.', 'A game is in progress. You will join from the next game.') : L('관리/관전자가 시뮬 설정을 시작하면 자동으로 물리 법칙 화면으로 넘어갑니다.', 'When the managing spectator starts the setup, you move to the physics-laws screen automatically.')) + '</p>' +
        '<ul class="gList"><li><span class="nm">' + L('관리/관전자', 'Managing spectator') + '</span><span class="ms">MS</span></li>' + list + '</ul>');
    } else hideRoot();
    updChip();
  }
  function updChip() {
    if (!M) { chip.hidden = true; return; }
    var t = L('단체 실행', 'Group') + ' <b>' + esc(M.code) + '</b> · ' + esc(M.nick);
    if (M.phase === 'setup') t += ' · ' + (M.ready ? '✓ ' + L('조정 완료 · 다른 팀원 기다리는 중', 'Ready · waiting for others') : L('법칙을 조정한 뒤 \'조정 완료\'를 누르세요', 'Set your laws, then press "Ready"'));
    else if (M.phase === 'sim' && M.locked) t += ' · 👁 ' + L('MS 관전 중 · 재생/속도는 MS가', 'MS watching · MS has play/speed');
    else if (M.phase === 'sim') t += ' · ' + L('진행 중', 'Running');
    else if (M.phase === 'ended') t += ' · ' + L('우주가 끝났어요 · 다시 보기와 3D 하이라이트를 볼 수 있어요', 'Your universe has ended · replay and the 3D highlight are available');
    chip.innerHTML = t; chip.hidden = M.phase === 'lobby' || M.phase === 'wait';
    var bt = $('bottom'), inSim = M.phase === 'sim' || M.phase === 'ended';
    chip.style.bottom = inSim && bt ? (bt.offsetHeight + 10) + 'px' : 'max(10px,env(safe-area-inset-bottom))';
    chip.style.top = 'auto';
    document.body.classList.toggle('gSetup', M.phase === 'setup');
  }
  function memberLost() {
    if (!M) return;
    var wasSim = M.phase === 'sim' || M.phase === 'ended';
    memberLeave();
    if (wasSim && G && G.V.started) { G.toast(L('관리/관전자가 나가 그룹이 끝났어요. 이 우주는 혼자 이어서 볼 수 있어요.', 'The managing spectator left and the group ended. You can keep exploring this universe on your own.')); return; }
    show('<h2>' + L('그룹이 끝났어요', 'The group has ended') + '</h2><p class="gSub">' + L('관리/관전자가 창을 닫아 코드가 무효가 되었어요.', 'The managing spectator closed the page, so the code is no longer valid.') + '</p><div class="gBtns"><button type="button" class="primary" data-g="retry">' + L('처음 화면으로', 'Back to start') + '</button></div>');
  }
  function memberLeave() {
    if (!M) return;
    try { M.peer.destroy(); } catch (e) {}
    REC.on = false; window.__GWALL = null; document.body.classList.remove('gLocked', 'gMember');
    var xs = $('xtStart'); if (xs && xs.dataset.orig) { xs.textContent = xs.dataset.orig; xs.classList.remove('gReady'); }
    M = null; chip.hidden = true; document.body.classList.remove('gSetup');
  }
  function memberMsg(msg) {
    var g = G;
    switch (msg.t) {
      case 'roster': M.roster = msg.list; if (M.phase === 'lobby' || M.phase === 'wait') renderMember(); break;
      case 'kick': memberLeave(); show('<h2>' + L('그룹에서 나가게 되었어요', 'You were removed from the group') + '</h2><p class="gSub">' + L('관리/관전자가 그룹에서 내보냈어요.', 'The managing spectator removed you from the group.') + '</p><div class="gBtns"><button type="button" class="primary" data-g="retry">' + L('처음 화면으로', 'Back to start') + '</button></div>'); break;
      case 'bye': memberLost(); break;
      case 'setup': case 'new': whenReady(function () { memberToSetup(); }); break;
      case 'start': whenReady(function () { memberStart(); }); break;
      case 'thumb': M.thumbW = msg.w || 0; break;
      case 'lock': M.locked = !!msg.on; document.body.classList.toggle('gLocked', M.locked); updChip(); if (g) g.toast(M.locked ? L('MS가 내 우주를 보고 있어요. 그동안 재생·일시정지와 속도는 MS가 정합니다.', 'The MS is watching your universe. Until they leave, they control play/pause and speed.') : L('MS가 분할 화면으로 돌아갔어요. 다시 직접 조절할 수 있어요.', 'The MS went back to the split view. You have control again.')); break;
      case 'ctl': if (g && M.locked) applyCtl(msg); break;
    }
  }
  function applyCtl(c) {
    var g = G, V = g.V;
    if (V.auto !== c.auto) g.setAuto(c.auto);
    if (!c.auto) V.sv = c.sv;
    V.autoMode = c.autoMode; var am = $('autoMode'); if (am) am.value = String(c.autoMode);
    V.ff = null; V.tDebt = 0; V.realRate = null;
    if (!(c.playing && !V.replay && g.S.t >= g.T_END)) V.playing = c.playing;
    g.syncPlay(); g.syncSpeed();
  }
  function memberToSetup() {
    var g = G, V = g.V;
    soloStop(); M.phase = 'setup'; M.ready = false; REC.on = false; window.__GWALL = null;
    hideRoot();
    try { var A = g.ANIM; if (A && A.running) { var c = $('aClose'); if (c) c.click(); var sc = $('svClose'); if (sc && !$('anim').hidden) sc.click(); } } catch (e) {}
    var en = $('ending'); if (en) en.hidden = true;
    try { g.closePanel(); g.hideInfo(); g.closeIv(); } catch (e) {}
    V.playing = false; g.syncPlay();
    hideSetupScreens(); g.openLaws();
    readyBtn(); sendScr(); updChip();
  }
  function readyBtn() {
    var b = $('xtStart'); if (!b) return;
    if (!b.dataset.orig) b.dataset.orig = b.textContent;
    if (!M || M.phase !== 'setup') { b.textContent = b.dataset.orig; b.classList.remove('gReady'); return; }
    b.textContent = M.ready ? L('✓ 조정 완료 (다시 누르면 취소)', '✓ Ready (press again to cancel)') : L('조정 완료', 'Ready');
    b.classList.toggle('gReady', M.ready); b.setAttribute('aria-pressed', M.ready);
  }
  function curScr() { if ($('xtScr') && !$('xtScr').hidden) return 'xt'; if ($('modes') && !$('modes').hidden) return 'modes'; return 'laws'; }
  function sendScr() { if (M) sendRaw(M.conn, { t: 'scr', scr: curScr(), ready: M.ready }); }
  // 마지막 단계의 '빅뱅 시작' 버튼 → '조정 완료'
  document.addEventListener('click', function (e) {
    if (!M) return;
    var b = e.target.closest && e.target.closest('#xtStart'); if (!b) { if (M.phase === 'setup') setTimeout(sendScr, 0); return; }
    e.stopImmediatePropagation(); e.preventDefault();
    if (M.phase === 'setup') { M.ready = !M.ready; readyBtn(); sendScr(); updChip(); }
    else if (G) G.toast(L('단체 실행 중에는 MS만 새 우주를 시작할 수 있어요', 'In group play, only the MS can start a new universe'));
  }, true);
  // MS가 보는 동안 재생·속도 키보드 조작도 막음
  window.addEventListener('keydown', function (e) {
    if (!M || !M.locked) return;
    if (e.target && (e.target.tagName === 'INPUT' && e.target.type !== 'range')) return;
    if (e.code === 'Space' || e.key === '+' || e.key === '=' || e.key === '-' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener('click', function (e) {
    if (!M || !M.locked) return;
    var b = e.target.closest && e.target.closest('[data-nav="now"],[data-nav="live"],#liveBtn,#play,#slower,#faster,#autoBtn');
    if (b) { e.stopImmediatePropagation(); e.preventDefault(); if (G) G.toast(L('MS가 보는 동안에는 재생·속도를 MS가 정해요', 'While the MS is watching, they control play and speed')); }
  }, true);

  /* 팀원: 계산 기록 (MS 화면에서 같은 우주를 다시 계산하는 데 쓰임) */
  var REC = { on: false, gen: 0, n: [], x: [], xSent: 0, wall: null, lastWall: null, inStep: 0, inCall: 0, sel: undefined, xt: '', mode: '', frames: 0, endSent: false, samples: [], nextT: 0, lastLog: -99, startT: 0 };
  function recW() { if (REC.wall !== REC.lastWall) { REC.n.push(1, REC.wall); REC.lastWall = REC.wall; } }
  function recX(code, payload) { recW(); REC.n.push(code, REC.x.length); REC.x.push(payload); }
  function recSync() {
    var g = G, S = g.S;
    if (S.selected !== REC.sel) { REC.sel = S.selected; recX(4, encRef(S.selected)); }
    var xs = JSON.stringify(g.XT); if (xs !== REC.xt) { REC.xt = xs; recX(5, JSON.parse(xs)); }
    var ms = JSON.stringify(g.MODE); if (ms !== REC.mode) { REC.mode = ms; recX(6, JSON.parse(ms)); }
  }
  window.__GREC = {
    on: function () { return REC.on && !REC.solo; }, /* 단체 실행을 이끄는 중인지 (혼자 실행의 기록은 아님) */
    s: function (chunk, rd, step) {
      if (!REC.on) { step(chunk, rd); return; }
      if (REC.solo) { chunk = trim(chunk); rd = trim(rd); }
      recW(); REC.n.push(0, chunk, rd); REC.inStep++;
      try { step(chunk, rd); } finally { REC.inStep--; }
    },
    t: function () { if (!REC.on) return; var S = G.S; if (!S.fresh.length && !S.freshLogged) return; recW(); REC.n.push(2); }
  };
  window.__GFRAME = function (t) {
    if (!REC.on || !G) return;
    if (REC.solo) t = Math.round(t);
    window.__GWALL = t; REC.wall = t;
    recSync();
    if (++REC.frames % 90 === 0) recX(7, digest(G.S));
    sampleMaybe(false);
    if (REC.solo) { if (G.V.ended) { recW(); REC.n.push(8); soloStop(); } return; }
    if (G.V.ended && !REC.endSent) { REC.endSent = true; sampleMaybe(true); recW(); REC.n.push(8); flushOps(); M && sendRaw(M.conn, { t: 'fin', gen: REC.gen, stats: finStats() }); M.phase = 'ended'; updChip(); }
  };
  /* ---------- 혼자 실행: 계산 기록을 '내 기록'(../acct/acct.js)으로 넘긴다 ---------- */
  // 저장 크기를 줄이려고 시간 간격의 유효숫자를 23비트로 자른다. 자른 값으로 계산하므로 리플레이와 어긋나지 않는다
  var tF = new Float64Array(1), tU = new Uint32Array(tF.buffer);
  function trim(v) { tF[0] = v; tU[0] &= 0xE0000000; return tF[0]; }
  var solo = null;
  function soloStop() {
    if (!solo) return;
    var r = solo; soloFlush(); solo = null;
    r.end(soloStat()); REC.on = false; REC.solo = false; window.__GWALL = null;
  }
  function soloFlush() {
    if (!solo || !REC.n.length && REC.xSent >= REC.x.length) return;
    solo.push(REC.n, REC.x.slice(REC.xSent)); REC.n = []; REC.xSent = REC.x.length;
  }
  function soloStat() {
    var g = G, S = g.S, f = finStats(), C = g.COS;
    return { yrs: S.t * 1e9, ended: !!g.V.ended, ending: g.V.ended ? (C.crunch ? 'crunch' : C.rip ? 'rip' : 'freeze') : '', cond: f.lawText, mode: f.modeText,
      nums: { gal: f.fin.ngal, sn: f.fin.sn, civ: f.fin.civN, K: f.fin.Kmax } };
  }
  function soloStart(orig, law) {
    var g = G; LANG = document.documentElement.lang === 'en' ? 'en' : 'ko';
    g.GT.acc = 0; g.GT.wander = null; g.GT.prot = null;
    law = Object.assign({}, law);
    var info = { law: law, mode: JSON.parse(JSON.stringify(g.MODE)), xt: JSON.parse(JSON.stringify(g.XT)), wall0: Math.round(now()) };
    REC.on = false; REC.n = []; REC.x = []; REC.xSent = 0; REC.frames = 0; REC.endSent = false; REC.samples = []; REC.lastLog = -99; REC.lastT = 0;
    window.__GWALL = info.wall0;
    orig(law, true);
    info.seed = g.seed;
    REC.sel = g.S.selected; REC.xt = JSON.stringify(g.XT); REC.mode = JSON.stringify(g.MODE); REC.wall = REC.lastWall = info.wall0; REC.law = law;
    solo = window.SIMREC.begin({ sim: 'universe', ver: window.UNI_VER || '', lang: document.documentElement.lang === 'en' ? 'en' : 'ko', info: info, stat: soloStat, canvas: function () { return $('cv'); }, flush: soloFlush });
    if (!solo) { window.__GWALL = null; return; }
    REC.solo = true; REC.on = true;
  }
  var wrappedCalls = false;
  function wrapCalls(g) { // 기록해야 하는 사용자 조작(개입·신의 행동·그림자 등)을 감싼다
    if (wrappedCalls) return; wrappedCalls = true;
    LOGGED.forEach(function (n) {
      var f = g.fn[n]; if (!f) return;
      g.setFn(n, function () {
        if (REC.on && !REC.inStep && !REC.inCall && !(g.isW2 && g.isW2(n, arguments))) { // 가운데 500 Mpc 밖의 천체는 기록에 담지 않음
          recSync();
          var p = n === 'ivApply' ? { f: n, a: [!!arguments[0]], o: encRef(g.IVD.o), p: encArg(g.IVD.p) } : { f: n, a: Array.prototype.map.call(arguments, encArg) };
          recX(3, p); REC.inCall++;
          try { return f.apply(this, arguments); } finally { REC.inCall--; }
        }
        return f.apply(this, arguments);
      });
    });
    g.setFn('startUniverse', function (law, fresh) {
      if (M) { g.toast(L('단체 실행 중에는 MS만 새 우주를 시작할 수 있어요', 'In group play, only the MS can start a new universe')); return; }
      soloStop();
      if (fresh && window.SIMREC) soloStart(g.fn.startUniverse, law); // 튜토리얼의 예시 우주(fresh = false)는 기록하지 않음
      else g.fn.startUniverse(law, fresh);
    });
  }
  whenReady(function (g) { wrapCalls(g); setInterval(soloFlush, 250); });

  function memberAttach(g) {
    wrapCalls(g);
    if (M && M.phase === 'lobby') { hideSetupScreens(); }
    setInterval(memberTick, 250);
  }
  function memberStart() {
    var g = G; if (!M) return;
    if (M.phase !== 'setup') return;
    hideSetupScreens(); try { g.closeIv(); } catch (e) {}
    g.GT.acc = 0; g.GT.wander = null; g.GT.prot = null;
    var law = Object.assign({}, g.pendingLaw);
    var info = { law: law, mode: JSON.parse(JSON.stringify(g.MODE)), xt: JSON.parse(JSON.stringify(g.XT)) };
    soloStop(); REC.on = false; REC.solo = false; REC.n = []; REC.x = []; REC.xSent = 0; REC.lastWall = null; REC.frames = 0; REC.endSent = false; REC.samples = []; REC.lastLog = -99; REC.nextLin = 0;
    window.__GWALL = now(); info.wall0 = window.__GWALL;
    g.fn.startUniverse(law, true);
    info.seed = g.seed; info.wall0 = info.wall0;
    REC.gen++; REC.sel = g.S.selected; REC.xt = JSON.stringify(g.XT); REC.mode = JSON.stringify(g.MODE); REC.wall = REC.lastWall = info.wall0;
    REC.law = law; REC.on = true;
    M.phase = 'sim'; M.ready = false; readyBtn(); updChip();
    sendRaw(M.conn, { t: 'init', gen: REC.gen, info: info });
  }
  function flushOps() {
    if (!M || !REC.on && !REC.endSent) return;
    if (!REC.n.length && REC.xSent >= REC.x.length) return;
    sendRaw(M.conn, { t: 'ops', gen: REC.gen, n: REC.n, xf: REC.xSent, x: REC.x.slice(REC.xSent) });
    REC.n = []; REC.xSent = REC.x.length;
  }
  var lastSt = 0, lastImg = 0;
  function memberTick() {
    if (!M || !G) return;
    if (M.phase === 'setup') { var s = curScr(); if (s !== M.lastScr) { M.lastScr = s; sendScr(); } return; }
    if (M.phase !== 'sim' && M.phase !== 'ended') return;
    flushOps();
    var t = now(), V = G.V;
    if (t - lastSt > 480) {
      lastSt = t;
      sendRaw(M.conn, { t: 'st', gen: REC.gen, age: ($('age') || {}).textContent || '', era: ($('era') || {}).textContent || '', playing: !!V.playing, sv: V.sv, auto: !!V.auto, autoMode: V.autoMode, ended: !!V.ended });
    }
    if (M.thumbW && t - lastImg > 650 && buffered(M.conn) < 300000) {
      lastImg = t;
      try {
        var cv = $('cv'), A = G.ANIM, src = (A && A.running && $('animCv') && !$('anim').hidden) ? $('animCv') : cv;
        if (src && src.width) {
          var w = M.thumbW, h = Math.round(w * src.height / src.width), c = memberTick.c || (memberTick.c = document.createElement('canvas'));
          c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#03050b'; x.fillRect(0, 0, w, h); x.drawImage(src, 0, 0, w, h);
          sendRaw(M.conn, { t: 'img', d: c.toDataURL('image/jpeg', 0.62) });
        }
      } catch (e) {}
    }
  }
  /* 팀원: 통계용 표본 (우주 시간 기준, 로그 간격 + 처음 300억 년은 2.5억 년 간격) */
  function sampleMaybe(force) {
    var S = G.S, t = S.t; if (!(t > 1e-3) && !force) return;
    var lg = Math.log10(Math.max(t, 1e-30));
    if (!force && lg - REC.lastLog < 0.025 && !(t < 30 && t - (REC.lastT || 0) >= 0.25)) return;
    REC.lastLog = lg; REC.lastT = t;
    var ms = 0, wd = 0, nsN = 0, bh = 0, gal = 0, Ms = 0, sfr = 0, civ = 0, K = null;
    for (var i = 0; i < S.stars.length; i++) { var s = S.stars[i]; if (s.dead) continue; if (s.kind === 'star') { var stg = s.st && s.st[s.si]; if (stg && stg.k === 'ms') ms++; } else if (s.kind === 'wd') wd++; else if (s.kind === 'ns') nsN++; else if (s.kind === 'bh') bh++; }
    for (var j = 0; j < S.galaxies.length; j++) { var g = S.galaxies[j]; if (g.dead || !g.formed) continue; gal++; Ms += g.Ms || 0; sfr += g.sfr || 0; if ((g.Mbh || 0) >= 1e5) bh++; }
    (S.civs || []).forEach(function (c) { if (c.dead || c.t0 > t || t >= c.tEnd) return; civ++; try { var k = G.civPower(c, t).K; if (isFinite(k) && (K == null || k > K)) K = k; } catch (e) {} });
    REC.samples.push([t, ms, gal, Ms, sfr, wd, nsN, bh, civ, K, S.stats.sn, S.stats.gmerge, S.nebulae.length, S.Tc != null ? S.Tc : null]);
    if (REC.samples.length > 2000) REC.samples = REC.samples.filter(function (_, k) { return k % 2 === 0 || k === REC.samples.length - 1; });
  }
  function finStats() {
    var g = G, S = g.S, R = S.rec || {}, st = S.stats || {}, C = g.COS;
    var keys = ['t', 'ms', 'gal', 'Ms', 'sfr', 'wd', 'nsN', 'bh', 'civ', 'K', 'sn', 'gm', 'neb', 'T'];
    var sm = REC.samples, col = function (k) { var i = keys.indexOf(k); return sm.map(function (r) { return r[i]; }).filter(function (v) { return v != null && isFinite(v); }); };
    var mx = function (a) { return a.length ? Math.max.apply(null, a) : null; };
    var firsts = {}; for (var k in (S.firsts || {})) { var v = S.firsts[k]; if (typeof v === 'number' && isFinite(v)) firsts[k] = v; }
    var fin = {
      life: g.T_END * 1e9, sn: st.sn, gm: st.gmerge, gw: st.gw, born: st.born,
      ngal: R.ngal && R.ngal.v || mx(col('gal')), sfr: R.sfr && R.sfr.v || mx(col('sfr')), msMax: mx(col('ms')),
      civN: (S.civs || []).length, Kmax: mx(col('K')),
      bhMax: R.bh && R.bh.v || null, galMax: R.gal && R.gal.v || null, bigStar: R.bigStar && R.bigStar.v || null,
      tStar: S.flags && typeof S.flags.firstStar === 'number' ? S.flags.firstStar * 1e9 : null,
      tCiv: (S.civs || []).length ? Math.min.apply(null, S.civs.map(function (c) { return c.t0; })) * 1e9 : null
    };
    var LAW = REC.law || g.LAW, lawNum = {}, lawDef = {};
    (g.LAWS || []).forEach(function (d) { if (!d.k || typeof g.LAW_DEF[d.k] !== 'number') return; lawDef[d.k] = g.LAW_DEF[d.k]; if (LAW[d.k] !== g.LAW_DEF[d.k] && (!d.sw || LAW[d.sw])) lawNum[d.k] = { v: LAW[d.k], name: String(d.name).split(' (')[0] }; });
    for (var dk in g.DRAKE_DEF) { lawDef[dk] = g.DRAKE_DEF[dk]; if (LAW[dk] !== g.DRAKE_DEF[dk]) lawNum[dk] = { v: LAW[dk], name: 'Drake ' + dk.slice(1) }; }
    var MO = g.MODE, mt = [];
    if (MO.xa) mt.push(L('극한 적응', 'Extreme adaptation')); if (MO.god) mt.push(L('신', 'God') + ' (' + MO.godGoal + ')'); if (MO.iv) mt.push(L('개입', 'Interference'));
    var XT = g.XT; if (XT.ftl && XT.ftl.on) mt.push(L('초광속', 'FTL')); if (XT.tm && XT.tm.on) mt.push(L('타임머신', 'Time machine')); if (XT.fw && XT.fw.on) mt.push(L('초월 무기', 'Transcendent weapon'));
    var lt = ''; try { lt = g.lawSummary(LAW); } catch (e) {}
    return { keys: keys, samples: sm, fin: fin, firsts: firsts, ending: C.crunch ? L('빅 크런치', 'Big Crunch') : C.rip ? L('빅 립', 'Big Rip') : L('열적 죽음', 'Heat death'), lawText: lt, lawNum: lawNum, lawDef: lawDef, modeText: mt.join(' · ') || L('일반', 'Normal') };
  }
})();
