/* 내 기록과 계정 (슈퍼 홈·우주 시뮬·생명 시뮬·카드 대전이 함께 쓴다)
   ─────────────────────────────────────────────────────────────
   1. 기록: 혼자 돌린 우주와 행성의 '시작 조건'과 '계산 기록'(group.js 가 넘겨줌)을 이 브라우저의 IndexedDB 에 저장한다.
      영상이 아니라 조건과 조작 순서만 적으므로 작다. 리플레이는 같은 조건에서 같은 순서로 다시 계산해 보여 준다.
   2. 리플레이: <시뮬>/index.html?grpView=1&rp=1 을 iframe 으로 열고 기록을 원래 박자로 흘려 넣는다.
      기록을 만든 뒤 시뮬이 바뀌었으면 play.html 로 그때의 코드를 불러온다.
   3. 계정: 로그인(구글·네이버)하면 기록을 서버(server/worker.js)에 올리고 다른 기기에서 받는다. 로그인하지 않으면 게스트.
   서버 주소는 config.js 의 ACCT_API. 비어 있으면 게스트만 쓴다. */
(function () {
  'use strict';
  if (window.claude || /[?&]grpView=1/.test(location.search)) return;
  var me0 = document.currentScript, ROOT = new URL('../', me0.src).href, API = String(window.ACCT_API || '').replace(/\/$/, '');
  if (!window.indexedDB || !window.CompressionStream || !/^http/.test(location.protocol)) return;
  var KEEP = 60, MAX_REC = 12e6, SAVE_MS = 15000, MIN_MS = 5000;
  var en = function () { var h = document.querySelector('#home:not([hidden]) [data-lang].on'); return (h ? h.getAttribute('data-lang') : document.documentElement.lang) === 'en'; };
  var T = function (ko, e) { return en() ? e : ko; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
  var newId = function () { var a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };

  /* ───────── 저장소 ───────── */
  var dbP = null;
  function db() {
    return dbP || (dbP = new Promise(function (ok, no) {
      var r = indexedDB.open('sim-records', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('recs', { keyPath: 'id' }); r.result.createObjectStore('segs'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { dbP = null; no(r.error); };
    }));
  }
  function tx(store, mode, f) {
    return db().then(function (d) { return new Promise(function (ok, no) {
      var t = d.transaction(store, mode), q = f(t); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { no(t.error); };
    }); });
  }
  var getRec = function (id) { return tx('recs', 'readonly', function (t) { return t.objectStore('recs').get(id); }); };
  var allRecs = function () { return tx('recs', 'readonly', function (t) { return t.objectStore('recs').getAll(); }); };
  var putRec = function (r) { return tx('recs', 'readwrite', function (t) { t.objectStore('recs').put(r); }); };
  var getSeg = function (id, i) { return tx('segs', 'readonly', function (t) { return t.objectStore('segs').get(id + '/' + i); }); };
  var segRange = function (id) { return IDBKeyRange.bound(id + '/', id + '/\uffff'); };
  // 저장된 값을 읽어 고쳐 쓰는 일을 한 트랜잭션에서 끝낸다 (이름 바꾸기와 자동 저장이 겹쳐도 서로 덮지 않게)
  function editRec(id, f) {
    return tx('recs', 'readwrite', function (t) { var s = t.objectStore('recs'), q = s.get(id); q.onsuccess = function () { var r = q.result; if (r && f(r) !== false) s.put(r); }; return q; });
  }
  function wipe(id) { return tx(['recs', 'segs'], 'readwrite', function (t) { t.objectStore('recs').delete(id); t.objectStore('segs').delete(segRange(id)); }); }

  /* ───────── 압축: 숫자는 바이트 자리끼리 모은 뒤 gzip (시간 간격의 아래 자리는 0 이라 잘 줄어든다) ───────── */
  var pipe = function (data, s) { return new Response(new Blob([data]).stream().pipeThrough(s)).arrayBuffer(); };
  function pack(sim, bl) {
    var tot = 0, k = 0, wall = 0; bl.forEach(function (b) { tot += b.n.length; });
    var f = new Float64Array(tot);
    bl.forEach(function (b) { f.set(b.n, k); k += b.n.length; });
    if (sim === 'universe') ops(sim, f, function (op, i) { if (op === 1) { var v = f[i + 1]; f[i + 1] = v - wall; wall = v; } });
    var u = new Uint8Array(f.buffer), h = new TextEncoder().encode(JSON.stringify({ v: 1, n: tot, d: bl.map(function (b) { return b.d; }), c: bl.map(function (b) { return b.n.length; }), x: bl.map(function (b) { return b.x; }) }));
    var out = new Uint8Array(4 + h.length + u.length); new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4);
    for (var p = 0, o = 4 + h.length; p < 8; p++) for (var i = p; i < u.length; i += 8) out[o++] = u[i];
    return pipe(out, new CompressionStream('gzip'));
  }
  function unpack(sim, buf) {
    return pipe(buf, new DecompressionStream('gzip')).then(function (ab) {
      var a = new Uint8Array(ab), hl = new DataView(ab).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + hl))), u = new Uint8Array(h.n * 8), o = 4 + hl;
      for (var p = 0; p < 8; p++) for (var i = p; i < u.length; i += 8) u[i] = a[o++];
      var f = new Float64Array(u.buffer), wall = 0, k = 0;
      if (sim === 'universe') ops(sim, f, function (op, i) { if (op === 1) { wall += f[i + 1]; f[i + 1] = wall; } });
      return h.d.map(function (d, i) { var n = f.subarray(k, k += h.c[i]); return { d: d, n: n, x: h.x[i] }; });
    });
  }
  // 계산 기록을 명령 하나씩 훑는다. 명령의 길이는 group.js 와 같다
  function ops(sim, a, f) {
    for (var i = 0; i < a.length;) { var op = a[i]; f(op, i); i += op === 8 ? 1 : sim === 'universe' ? (op === 0 ? 3 : op === 2 ? 1 : 2) : op === 1 ? 1 : 2; }
  }

  /* ───────── 기록하기 (group.js 의 혼자 실행이 부른다) ───────── */
  var live = null;
  function shot(cs) {
    try {
      cs = [].concat(cs).filter(function (c) { return c && c.width; }); if (!cs.length) return '';
      var w = 240, h = 135, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.fillStyle = '#03050b'; x.fillRect(0, 0, w, h);
      cs.forEach(function (s) { if (s.redraw) s.redraw(); var k = Math.max(w / s.width, h / s.height); x.drawImage(s, (w - s.width * k) / 2, (h - s.height * k) / 2, s.width * k, s.height * k); });
      return c.toDataURL('image/jpeg', .7);
    } catch (e) { return ''; }
  }
  window.SIMREC = {
    begin: function (o) {
      var id = newId(), at = Date.now(), buf = [], last = performance.now(), dur = 0, seg = 0, bytes = 0, made = false, full = false, done = false, chain = Promise.resolve(), info = o.info;
      function save(st, final) {
        if (Date.now() - at < MIN_MS && !(st && st.ended)) return chain;
        var bl = buf, th = shot(o.canvas()); buf = [];
        chain = chain.then(function () { return bl.length ? pack(o.sim, bl) : null; }).then(function (z) {
          var i = seg; if (z) { seg++; bytes += z.byteLength; if (bytes > MAX_REC) full = true; }
          return tx(['recs', 'segs'], 'readwrite', function (t) {
            if (z) t.objectStore('segs').put(z, id + '/' + i);
            var s = t.objectStore('recs'), q = s.get(id);
            q.onsuccess = function () {
              var r = q.result; if (!r && made) { if (z) t.objectStore('segs').delete(id + '/' + i); done = true; return; } // 돌리는 도중에 지운 기록
              r = r || { id: id, sim: o.sim, at: at, ver: o.ver, lang: o.lang, info: info, owner: ME ? ME.uid : '', name: '', up: 0 };
              r.stat = st; if (th) r.thumb = th; r.dur = dur; r.nseg = seg; r.bytes = bytes; r.full = full; r.live = !final; r.upd = Date.now(); r.dirty = 1; made = true; s.put(r);
            };
          });
        }).then(function () { if (final) { prune(o.sim); sync(); } }).catch(function (e) { console.warn('[records] save', e); });
        return chain;
      }
      var r = {
        push: function (n, x) {
          if (done || full) return;
          var t = performance.now(), d = Math.min(1000, Math.round(t - last)); last = t; dur += d; buf.push({ d: d, n: n, x: x });
        },
        end: function (st) { if (done) return; save(st, true); done = true; clearInterval(iv); if (live === r) live = null; },
        save: function () { if (done) return chain; try { o.flush(); } catch (e) {} return buf.length ? save(o.stat(), false) : chain; }
      };
      var iv = setInterval(r.save, SAVE_MS); live = r; return r;
    }
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && live) live.save().then(sync); });
  addEventListener('pagehide', function () { if (live) live.save(); });
  function mine(r) { return !r.deleted && (r.owner || '') === (ME ? ME.uid : ''); }
  function prune(sim) { // 이름을 붙이지 않은 오래된 기록부터 지운다
    return allRecs().then(function (a) { a = a.filter(function (r) { return mine(r) && r.sim === sim && !r.name; }).sort(function (x, y) { return y.at - x.at; }); return Promise.all(a.slice(KEEP).map(function (r) { return remove(r.id); })); });
  }
  function remove(id) {
    return getRec(id).then(function (r) {
      if (!r) return; if (!r.owner || !r.up && !r.synced) return wipe(id);
      return tx(['recs', 'segs'], 'readwrite', function (t) { t.objectStore('segs').delete(segRange(id)); t.objectStore('recs').put({ id: id, sim: r.sim, owner: r.owner, deleted: 1, dirty: 1, upd: Date.now() }); });
    });
  }

  /* ───────── 계정과 동기화 ───────── */
  var ME = null; try { ME = API ? JSON.parse(ls.get('acct-me') || 'null') : null; } catch (e) {}
  var state = '', stateAt = 0;
  function setState(s) { state = s; if (s === 'ok') stateAt = Date.now(); drawAcct(); }
  function call(path, o) {
    o = o || {}; var h = {}; if (ME) h.Authorization = 'Bearer ' + ME.token; if (o.json) { h['Content-Type'] = 'application/json'; o.body = JSON.stringify(o.json); }
    return fetch(API + path, { method: o.method || 'GET', headers: h, body: o.body }).then(function (r) {
      if (r.status === 401 && ME) { signedOut(); throw new Error('401'); }
      if (!r.ok) { var e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
      return o.raw ? r.arrayBuffer() : r.json();
    });
  }
  function b64(u) { return btoa(String.fromCharCode.apply(null, u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); }
  function login(prov) {
    var a = new Uint8Array(32); crypto.getRandomValues(a); var v = b64(a);
    try { sessionStorage.setItem('acct-v', v); } catch (e) { return; }
    (live ? live.save() : Promise.resolve()).then(function () { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)); }).then(function (d) {
      location.href = API + '/auth/' + prov + '/start?ch=' + b64(new Uint8Array(d)) + '&ret=' + encodeURIComponent(location.origin + location.pathname);
    });
  }
  function signedOut() { // 이 기기에 있는 계정 기록 가운데 서버에 올라간 것은 치운다 (다음 사람이 보지 못하게)
    var uid = ME && ME.uid; ME = null; ls.set('acct-me', null); ls.set('acct-cur', null); state = '';
    return allRecs().then(function (a) { a = a.filter(function (r) { return r.owner === uid && !r.dirty; }); duelDrop(a.filter(function (r) { return r.sim === 'duel'; }).map(function (r) { return r.at; })); return Promise.all(a.map(function (r) { return wipe(r.id); })); }).then(refresh);
  }
  function finishLogin() {
    var m = /[#&]acct=([\w-]+)/.exec(location.hash), er = /[#&]accterr=(\w+)/.exec(location.hash); if (!API || !m && !er) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (er) { open(); note(er[1] === 'cancel' ? T('로그인을 취소했어요.', 'Sign-in was cancelled.') : T('로그인하지 못했어요. 다시 시도해 주세요.', 'Could not sign in. Please try again.')); return; }
    var v = null; try { v = sessionStorage.getItem('acct-v'); sessionStorage.removeItem('acct-v'); } catch (e) {} if (!v) return;
    call('/auth/exchange', { method: 'POST', json: { t: m[1], v: v } }).then(function (r) { ME = r; ls.set('acct-me', JSON.stringify(r)); ls.set('acct-cur', null); open(); return document.body.dataset.sim === 'duel' ? duelOut() : sync(); })
      .catch(function () { open(); note(T('로그인하지 못했어요. 다시 시도해 주세요.', 'Could not sign in. Please try again.')); });
  }
  var syncing = null, again = false;
  function sync() {
    if (!API || !ME) return Promise.resolve();
    if (syncing) { again = true; return syncing; }
    setState('busy');
    var bad = null; // 올리지 못한 것이 있어도 다른 기기의 기록은 받는다
    syncing = push().catch(function (e) { bad = e; }).then(function () { if (ME) return pull(); }).then(function () { if (bad) throw bad; setState('ok'); }, function (e) { console.warn('[records] sync', e); setState(e.status === 413 ? 'full' : 'err'); })
      .then(function () { syncing = null; refresh(); if (again) { again = false; return sync(); } });
    return syncing;
  }
  var META = ['sim', 'at', 'ver', 'lang', 'info', 'name', 'stat', 'thumb', 'dur', 'nseg', 'bytes', 'full'];
  function push() {
    var uid = ME.uid;
    return allRecs().then(function (a) {
      return a.filter(function (r) { return r.dirty && r.owner === uid; }).reduce(function (p, r) { return p.then(function () { return push1(r); }); }, Promise.resolve());
    });
  }
  function push1(r) {
    if (r.deleted) return call('/recs/' + r.id, { method: 'DELETE' }).then(function () { return wipe(r.id); });
    var i = r.up || 0;
    function next() {
      if (i >= r.nseg) return Promise.resolve();
      return getSeg(r.id, i).then(function (z) { return z && call('/recs/' + r.id + '/' + i, { method: 'PUT', body: z }); }).then(function () { i++; return editRec(r.id, function (q) { q.up = i; }); }).then(next);
    }
    return next().then(function () { var m = {}; META.forEach(function (k) { m[k] = r[k]; }); return call('/recs/' + r.id, { method: 'PUT', json: { upd: r.upd, meta: m } }); })
      .then(function () { return editRec(r.id, function (q) { q.synced = 1; if (q.upd === r.upd) q.dirty = 0; }); });
  }
  function pull() {
    var uid = ME.uid, cur = +ls.get('acct-cur') || 0;
    return call('/recs?since=' + cur).then(function (o) {
      return o.recs.reduce(function (p, s) {
        return p.then(function () { return getRec(s.id); }).then(function (r) {
          if (s.deleted) { if (/^d\d{13}$/.test(s.id)) duelDrop([+s.id.slice(1)]); return r && wipe(s.id); }
          if (r && (r.dirty || r.upd >= s.upd)) return;
          var m = Object.assign({}, r, { id: s.id, owner: uid, upd: s.upd, dirty: 0, synced: 1, up: s.meta.nseg }); META.forEach(function (k) { m[k] = s.meta[k]; }); return putRec(m);
        });
      }, Promise.resolve()).then(function () { ls.set('acct-cur', String(o.cur)); if (o.more) return pull(); });
    }).then(duelIn);
  }
  function segs(r) { // 이 기기에 없는 조각은 서버에서 받아 저장해 둔다
    var out = [], i = 0;
    return (function next() {
      if (i >= r.nseg) return Promise.resolve(out);
      return getSeg(r.id, i).then(function (z) {
        return z || (r.owner && API ? call('/recs/' + r.id + '/' + i, { raw: 1 }).then(function (b) { return tx('segs', 'readwrite', function (t) { t.objectStore('segs').put(b, r.id + '/' + i); }).then(function () { return b; }); }) : Promise.reject(new Error('missing')));
      }).then(function (z) { return unpack(r.sim, z); }).then(function (b) { out = out.concat(b); i++; return next(); });
    })();
  }

  /* ───────── 카드 대전의 기보: 원래 자리(localStorage duel-records)와 맞춘다 ───────── */
  var DK = 'duel-records', duelLoad = function () { try { var a = JSON.parse(ls.get(DK)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  function duelDrop(at) { if (!at.length) return; var a = duelLoad(), n = a.filter(function (r) { return at.indexOf(r.at) < 0; }); if (n.length !== a.length) window.DUEL_RECS ? window.DUEL_RECS(n) : ls.set(DK, JSON.stringify(n)); }
  function duelOut(prev) { // 기보가 바뀐 뒤: 새 기보와 바뀐 이름을 계정에 담고, 사람이 지운 기보는 계정에서도 지운다
    if (!ME) return Promise.resolve();
    var uid = ME.uid, a = duelLoad(), have = {};
    a.forEach(function (r) { have[r.at] = 1; });
    var gone = (prev || []).filter(function (r) { return !have[r.at] && a.length < 19; }).map(function (r) { return remove('d' + r.at); });
    return Promise.all(gone.concat(a.map(function (r) {
      var id = 'd' + r.at;
      return getRec(id).then(function (q) {
        if (q && q.deleted) return;
        if (q) return (q.name || '') !== (r.name || '') && editRec(id, function (z) { z.name = r.name || ''; z.upd = Date.now(); z.dirty = 1; });
        return pipe(new TextEncoder().encode(JSON.stringify(r)), new CompressionStream('gzip')).then(function (z) {
          return tx(['recs', 'segs'], 'readwrite', function (t) { t.objectStore('segs').put(z, id + '/0'); t.objectStore('recs').put({ id: id, sim: 'duel', at: r.at, owner: uid, name: r.name || '', nseg: 1, up: 0, bytes: z.byteLength, upd: Date.now(), dirty: 1 }); });
        });
      });
    }))).then(sync);
  }
  function duelIn() {
    if (!window.DUEL_RECS) return;
    var uid = ME && ME.uid;
    return allRecs().then(function (q) {
      var want = q.filter(function (r) { return r.sim === 'duel' && r.owner === uid && !r.deleted; }).sort(function (x, y) { return y.at - x.at; }).slice(0, 20), a = duelLoad(), by = {};
      a.forEach(function (r) { by[r.at] = r; });
      return want.reduce(function (p, r) { return p.then(function () {
        if (by[r.at]) { if (r.name) by[r.at].name = r.name; else delete by[r.at].name; return; }
        return getSeg(r.id, 0).then(function (z) { return z || call('/recs/' + r.id + '/0', { raw: 1 }); }).then(function (z) { return pipe(z, new DecompressionStream('gzip')); }).then(function (b) { var o = JSON.parse(new TextDecoder().decode(b)); if (r.name) o.name = r.name; by[r.at] = o; });
      }); }, Promise.resolve()).then(function () {
        var n = Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return y.at - x.at; }).slice(0, 20);
        if (JSON.stringify(n) !== JSON.stringify(a)) window.DUEL_RECS(n);
      });
    });
  }

  /* ───────── 화면 ───────── */
  var css = document.createElement('style');
  css.textContent = '.acBtn{display:block;margin:10px auto 0;padding:10px 22px;min-height:44px;border-radius:10px;border:1px solid rgba(200,212,240,.35);background:rgba(20,28,48,.6);color:#e4ebf9;font:600 14px/1.3 var(--sans,system-ui);cursor:pointer}.acBtn:hover{border-color:#e4ebf9}.hmBtns .acBtn{width:min(340px,100%);margin:0;min-height:46px;font-size:15px}' +
    '#acTop{position:fixed;z-index:5;left:max(14px,env(safe-area-inset-left));top:max(14px,env(safe-area-inset-top));min-height:40px;max-width:46vw;padding:8px 16px;border-radius:999px;border:1px solid rgba(200,212,240,.35);background:rgba(6,8,18,.6);color:#eef2fa;font:500 14px/1.2 var(--sans,system-ui);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#acTop:hover{border-color:#eef2fa}' +
    '#acBg,#acPl{position:fixed;inset:0;z-index:120;font:14px/1.5 "IBM Plex Sans KR",system-ui,sans-serif;color:#e9eef9;color-scheme:dark;text-align:left;word-break:keep-all}#acBg{display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(2,4,10,.78)}#acBg[hidden]{display:none}' +
    '#acBg *,#acPl *{box-sizing:border-box}#acBg button,#acPl button{font:500 13.5px/1.3 inherit;font-family:inherit;min-height:40px;padding:8px 14px;border-radius:9px;border:1px solid rgba(180,196,230,.28);background:rgba(255,255,255,.05);color:inherit;cursor:pointer}#acBg button:hover,#acPl button:hover{border-color:#cfdaf2}#acBg button:focus-visible,#acPl button:focus-visible,.acBtn:focus-visible,#acTop:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '#acBg .ac-bx{width:min(760px,100%);max-height:100%;display:flex;flex-direction:column;background:#0b101d;border:1px solid rgba(180,196,230,.2);border-radius:16px;overflow:hidden}#acBg header{display:flex;align-items:center;gap:10px;padding:16px 18px 10px}#acBg h2{flex:1;max-width:none;margin:0;font-size:20px;font-weight:600;color:#fff;background:none;letter-spacing:0;text-align:left}' +
    '#acBg .ac-who{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 18px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.045);font-size:13.5px}#acBg .ac-who p{flex:1 1 220px;margin:0;color:#b9c5dc}#acBg .ac-who a{color:#9cc4ff}#acBg .ac-who p b{color:#fff;font-weight:600}#acBg .ac-adm{display:inline-block;padding:1px 8px;border-radius:99px;background:#ffd84d;color:#241c00;font-size:12px;font-weight:600}' +
    '#acBg button.ac-go{background:#fff;color:#1f1f1f;border-color:#fff}#acBg button.ac-na{background:#03c75a;color:#fff;border-color:#03c75a}#acBg .ac-nt{margin:10px 18px 0;color:#ffd27a;font-size:13.5px}#acBg .ac-nt:empty{display:none}' +
    '#acBg nav{display:flex;gap:6px;padding:12px 18px 8px}#acBg nav button{border-radius:99px;min-height:36px;padding:6px 14px}#acBg nav button[aria-pressed=true]{background:#e9eef9;color:#0b101d;border-color:#e9eef9}' +
    '#acBg ul{flex:1;min-height:120px;margin:0;padding:0 18px 18px;overflow:auto;list-style:none}#acBg li{display:grid;grid-template-columns:148px 1fr;gap:4px 14px;padding:14px 0;border-top:1px solid rgba(180,196,230,.14)}#acBg li:first-child{border:0}#acBg li .ac-th{grid-row:span 2;width:148px;aspect-ratio:16/9;border-radius:9px;background:#03050b;object-fit:cover}' +
    '#acBg li b{font-weight:600;color:#fff;font-size:15px}#acBg li p{margin:2px 0 0;color:#aab6ce;font-size:13px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}#acBg li .ac-ac{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#acBg li .ac-pl{background:#e9eef9;color:#0b101d;border-color:#e9eef9}#acBg li button{min-height:36px;padding:6px 12px;font-size:13px}#acBg li input{width:100%;min-height:36px;padding:6px 10px;border-radius:8px;border:1px solid #8ea2c8;background:#060a14;color:#fff;font:inherit}' +
    '#acBg .ac-em{padding:36px 10px;text-align:center;color:#aab6ce}@media(max-width:560px){#acBg{padding:0}#acBg .ac-bx{height:100%;border:0;border-radius:0}#acBg li{grid-template-columns:104px 1fr}#acBg li .ac-th{width:104px;grid-row:auto}#acBg li .ac-ac{grid-column:1/-1}}' +
    '#acPl{z-index:130;display:flex;flex-direction:column;background:#03050b}#acPl .ac-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left));padding-top:max(8px,env(safe-area-inset-top));background:#0b101d;border-bottom:1px solid rgba(180,196,230,.2)}#acPl .ac-bar input{flex:1 1 160px;min-width:90px;height:32px;accent-color:#ffc873}#acPl .ac-nm{flex:0 1 220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}#acPl .ac-tm{font-variant-numeric:tabular-nums;color:#b9c5dc;font-size:13px;white-space:nowrap}#acPl .ac-wn{flex-basis:100%;margin:0;color:#ffd27a;font-size:12.5px}#acPl .ac-wn:empty{display:none}' +
    '#acPl .ac-fr{position:relative;flex:1;min-height:0}#acPl iframe{position:absolute;inset:0;width:100%;height:100%;border:0}#acPl .ac-ov{position:absolute;inset:0;z-index:2;display:grid;place-items:center;text-align:center;padding:20px;background:rgba(3,5,11,.86)}#acPl .ac-ov[hidden]{display:none}@media(max-width:560px){#acPl .ac-nm{display:none}#acPl button{padding:8px 11px}}';
  document.head.appendChild(css);

  var bg = null, tab = '', noteT = '', editing = '', sure = '', foc = null;
  function note(s) { noteT = s; var n = bg && bg.querySelector('.ac-nt'); if (n) n.textContent = s; }
  function fmtY(y) { // 년
    if (!(y >= 0) || !isFinite(y)) return '';
    if (en()) return y >= 1e12 ? '10^' + Math.log10(y).toFixed(1) + ' yr' : y >= 1e9 ? (y / 1e9).toFixed(2) + ' billion yr' : y >= 1e6 ? (y / 1e6).toFixed(1) + ' million yr' : Math.round(y).toLocaleString('en-US') + ' yr';
    return y >= 1e12 ? '10^' + Math.log10(y).toFixed(1) + '년' : y >= 1e8 ? (y / 1e8).toFixed(1) + '억 년' : y >= 1e4 ? Math.round(y / 1e4).toLocaleString('ko-KR') + '만 년' : Math.round(y).toLocaleString('ko-KR') + '년';
  }
  var ENDS = { crunch: ['빅 크런치', 'Big Crunch'], rip: ['빅 립', 'Big Rip'], freeze: ['열적 죽음', 'Heat death'], engulf: ['항성에 삼켜짐', 'Engulfed by the star'], sn: ['초신성 폭발', 'Supernova'], extinct: ['생명 멸종', 'Extinction'], end: ['끝', 'Ended'] };
  function clock(ms) { var s = Math.round(ms / 1000), m = Math.floor(s / 60); return m + ':' + ('0' + s % 60).slice(-2); }
  function when(t) { var d = new Date(t), z = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '.' + z(d.getMonth() + 1) + '.' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  function title(r) { return r.name || (r.sim === 'universe' ? T('우주', 'Universe') : T('행성', 'Planet')) + ' · ' + when(r.at); }
  function item(r) {
    var s = r.stat || {}, n = s.nums || {}, e = ENDS[s.ending], bits = [r.name ? when(r.at) : '', fmtY(s.yrs), e ? T(e[0], e[1]) : '', s.win ? T('항성 간 문명 달성', 'Interstellar civilization') : '',
      r.sim === 'universe' ? (n.civ ? T('문명 ' + n.civ + '개', n.civ + ' civilizations') : '') : (n.sp ? T('종 ' + n.sp.toLocaleString() + '개', n.sp.toLocaleString() + ' species') : ''), T('리플레이 ' + clock(r.dur), 'replay ' + clock(r.dur))].filter(Boolean);
    var th = /^data:image\/jpeg;base64,[\w+/=]+$/.test(r.thumb || '') ? '<img class="ac-th" alt="" src="' + r.thumb + '">' : '<span class="ac-th"></span>';
    var nm = editing === r.id ? '<input maxlength="40" aria-label="' + T('기록 이름', 'Record name') + '" value="' + esc(r.name) + '" placeholder="' + T('기록 이름', 'Record name') + '">' : '<b>' + esc(title(r)) + '</b>';
    return '<li data-id="' + r.id + '">' + th + '<div>' + nm + '<p>' + esc(bits.join(' · ')) + '</p><p>' + esc([s.cond, s.life, s.mode].filter(Boolean).join(' · ')) + '</p></div><div class="ac-ac"><button type="button" class="ac-pl" data-a="play">' + T('▶ 리플레이', '▶ Replay') + '</button><button type="button" data-a="load">' + T('이 조건으로 새로 시작', 'Start with these conditions') + '</button>' +
      '<button type="button" data-a="name">' + (editing === r.id ? T('저장', 'Save') : T('이름', 'Rename')) + '</button><button type="button" data-a="del">' + (sure === r.id ? T('한 번 더 누르면 지워요', 'Press again to delete') : T('지우기', 'Delete')) + '</button></div></li>';
  }
  function drawAcct() {
    var top = document.getElementById('acTop'); if (top) top.textContent = ME ? '👤 ' + ME.name : API ? T('로그인 · 내 기록', 'Sign in · My records') : T('📼 내 기록', '📼 My records');
    [].forEach.call(document.querySelectorAll('.acBtn'), function (b) { b.textContent = T('📼 내 기록 · 리플레이', '📼 My records · Replays'); });
    var w = bg && bg.querySelector('.ac-who'); if (!w) return;
    if (!API) { w.innerHTML = '<p>' + T('기록은 이 기기의 브라우저에 저장돼요. 브라우저 데이터를 지우면 함께 사라져요.', 'Records are kept in this browser. Clearing browser data removes them.') + '</p>'; return; }
    if (!ME) { w.innerHTML = '<p>' + T('<b>게스트</b>로 쓰는 중이에요. 기록이 이 기기에만 남아요. 로그인하면 다른 기기에서도 볼 수 있어요.', 'You are a <b>guest</b>, so records stay on this device. Sign in to see them on your other devices.') + ' <a target="_blank" rel="noopener" href="' + ROOT + 'privacy.html">' + T('개인정보 안내', 'Privacy') + '</a></p><button type="button" class="ac-go" data-in="google">' + T('Google로 로그인', 'Sign in with Google') + '</button><button type="button" class="ac-na" data-in="naver">' + T('네이버로 로그인', 'Sign in with Naver') + '</button>'; return; }
    var st = state === 'busy' ? T('맞추는 중…', 'Syncing…') : state === 'err' ? T('서버와 연결하지 못했어요. 기록은 이 기기에 있어요.', 'Could not reach the server. Your records are safe on this device.') : state === 'full' ? T('계정 저장 공간이 가득 찼어요. 오래된 기록을 지워 주세요.', 'Account storage is full. Delete some old records.') : stateAt ? T('모든 기기와 맞췄어요.', 'In sync across your devices.') : '';
    w.innerHTML = '<p><b>' + esc(ME.name) + '</b> (' + (ME.prov === 'naver' ? T('네이버', 'Naver') : 'Google') + ') ' + (ME.admin ? '<span class="ac-adm">' + T('관리자', 'Admin') + '</span> ' : '') + '<br>' + st + '</p><button type="button" data-ac="out">' + T('로그아웃', 'Sign out') + '</button><button type="button" data-ac="bye">' + (sure === 'bye' ? T('한 번 더 누르면 계정과 서버 기록이 지워져요', 'Press again to delete the account and its records') : T('계정 삭제', 'Delete account')) + '</button>';
  }
  function refresh() {
    drawAcct(); if (!bg || bg.hidden) return Promise.resolve();
    return allRecs().then(function (a) {
      var guests = a.filter(function (r) { return !r.owner && !r.deleted; }).length, list = a.filter(function (r) { return mine(r) && r.sim !== 'duel' && (!tab || r.sim === tab); }).sort(function (x, y) { return y.at - x.at; }), ul = bg.querySelector('ul'), y = ul.scrollTop;
      ul.innerHTML = (ME && guests ? '<li style="display:block"><p style="margin:0 0 8px">' + T('이 기기에 게스트로 만든 기록이 ' + guests + '개 있어요.', 'This device has ' + guests + ' guest records.') + '</p><button type="button" data-ac="adopt">' + T('내 계정에 담기', 'Move them to my account') + '</button></li>' : '') +
        (list.map(item).join('') || '<li class="ac-em" style="display:block">' + T('아직 기록이 없어요. 우주나 행성을 돌리면 조건과 과정이 여기에 저절로 쌓여요.', 'No records yet. Run a universe or a planet and its conditions and history are saved here automatically.') + '</li>');
      ul.scrollTop = y; var i = ul.querySelector('input'); if (i) i.focus();
      [].forEach.call(bg.querySelectorAll('[data-tab]'), function (b) { b.setAttribute('aria-pressed', b.dataset.tab === tab); });
    });
  }
  function open(t) {
    if (t != null) tab = t; foc = document.activeElement; editing = sure = '';
    if (bg) bg.remove();
    bg = document.createElement('div'); bg.id = 'acBg'; noteT = '';
    bg.innerHTML = '<div class="ac-bx" role="dialog" aria-modal="true" aria-label="' + T('내 기록', 'My records') + '"><header><h2>' + T('내 기록', 'My records') + '</h2><button type="button" data-ac="x">' + T('닫기', 'Close') + '</button></header><div class="ac-who"></div><p class="ac-nt" role="status"></p><nav><button type="button" data-tab="">' + T('전체', 'All') + '</button><button type="button" data-tab="universe">' + T('우주', 'Universe') + '</button><button type="button" data-tab="life">' + T('생명', 'Life') + '</button></nav><ul></ul></div>';
    bg.addEventListener('click', onClick); bg.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') rename(e.target.closest('li').dataset.id); });
    document.body.appendChild(bg); bg.querySelector('[data-ac=x]').focus(); (live ? live.save() : Promise.resolve()).then(refresh); sync();
  }
  function close() { if (bg) bg.hidden = true; if (foc && foc.focus) foc.focus(); }
  function rename(id) {
    var i = bg.querySelector('li[data-id="' + id + '"] input'), v = i ? i.value.trim().slice(0, 40) : ''; editing = '';
    return editRec(id, function (r) { r.name = v; r.upd = Date.now(); r.dirty = 1; }).then(refresh).then(sync);
  }
  function onClick(e) {
    if (e.target === bg) return close();
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset, li = b.closest('li[data-id]'), id = li && li.dataset.id, was = sure; sure = '';
    if (d.in) return login(d.in);
    if (d.tab != null) { tab = d.tab; return refresh(); }
    if (d.ac === 'x') return close();
    if (d.ac === 'out') { b.disabled = true; return push().catch(function () {}).then(function () { return call('/auth/logout', { method: 'POST' }); }).catch(function () {}).then(function () { if (ME) return signedOut(); }); }
    if (d.ac === 'bye') { if (was !== 'bye') { sure = 'bye'; return drawAcct(); } return call('/me', { method: 'DELETE' }).then(function () { return allRecs(); }).then(function (a) { var u = ME.uid; return Promise.all(a.filter(function (r) { return r.owner === u; }).map(function (r) { return wipe(r.id); })); }).then(signedOut).catch(function () { note(T('지우지 못했어요. 다시 시도해 주세요.', 'Could not delete. Please try again.')); }); }
    if (d.ac === 'adopt') return allRecs().then(function (a) { return Promise.all(a.filter(function (r) { return !r.owner && !r.deleted; }).map(function (r) { return editRec(r.id, function (q) { q.owner = ME.uid; q.dirty = 1; q.upd = Date.now(); }); })); }).then(refresh).then(sync);
    if (d.a === 'play') return getRec(id).then(play);
    if (d.a === 'load') return getRec(id).then(function (r) { try { sessionStorage.setItem('acct-load', JSON.stringify({ sim: r.sim, info: r.info })); } catch (x) { return; } return (live ? live.save() : Promise.resolve()).then(function () { location.href = ROOT + r.sim + '/?lang=' + (en() ? 'en' : 'ko') + '&load=1'; }); });
    if (d.a === 'name') { if (editing === id) return rename(id); editing = id; return refresh(); }
    if (d.a === 'del') { if (was !== id) { sure = id; return refresh(); } return remove(id).then(refresh).then(sync); }
  }

  /* ───────── 리플레이 ───────── */
  function curVer(sim) { return fetch(ROOT + sim + '/index.html', { cache: 'no-cache' }).then(function (r) { return r.text(); }); }
  function oldSha(r) { // 기록을 만들 때 쓰던 버전 번호가 들어 있는 커밋을 찾는다
    var gh = 'https://api.github.com/repos/scientia3logica/universe-sim/commits?per_page=30&path=' + r.sim + '&until=' + new Date(r.at).toISOString();
    return fetch(gh).then(function (x) { if (!x.ok) throw new Error('gh ' + x.status); return x.json(); }).then(function (cs) {
      var i = 0; return (function next() {
        if (i >= Math.min(cs.length, 8)) throw new Error('version not found');
        var sha = cs[i++].sha; return fetch('https://cdn.jsdelivr.net/gh/scientia3logica/universe-sim@' + sha + '/' + r.sim + '/index.html').then(function (x) { return x.text(); }).then(function (t) { return t.indexOf(r.ver) >= 0 ? sha : next(); });
      })();
    });
  }
  function play(r) {
    if (!r) return;
    var sim = r.sim, el = document.createElement('div'), SP = [1, 2, 4, 8, 16, 32], sp = 0, bl = null, src = '', ifr = null, api = null, inited = false, alive = true, playing = true, caught = true, head = 0, bi = 0, part = null, log, cur, last = performance.now(), xn = 0, seekTo = 0, warn = '', drag = false, t0s = [], tot = 0;
    el.id = 'acPl';
    el.innerHTML = '<div class="ac-bar"><button type="button" data-p="x">' + T('← 닫기', '← Close') + '</button><span class="ac-nm">' + esc(title(r)) + '</span><button type="button" data-p="pp" aria-label="' + T('재생/멈춤', 'Play/pause') + '">❚❚</button><button type="button" data-p="sp" aria-label="' + T('재생 속도', 'Replay speed') + '">1×</button><input type="range" min="0" max="1000" value="0" aria-label="' + T('리플레이 위치', 'Replay position') + '"><span class="ac-tm"></span><p class="ac-wn" role="status"></p></div><div class="ac-fr"><div class="ac-ov"><span>' + T('리플레이를 준비하는 중…', 'Preparing the replay…') + '</span></div></div>';
    document.body.appendChild(el); if (bg) bg.hidden = true;
    var q = function (s) { return el.querySelector(s); }, ov = q('.ac-ov'), rng = q('input'), say = function (s) { ov.hidden = !s; if (s) ov.firstChild.textContent = s; };
    var LS = null; try { LS = window.__GRPI && window.__GRPI.V; } catch (e) {} var wasP = LS && LS.playing; if (LS && wasP) { LS.playing = false; window.__GRPI.syncPlay(); }
    var LG = window.__GRPL, wasL = LG && LG.running; if (wasL) LG.running = false;
    function build() { // 처음부터 다시 계산할 틀을 새로 연다
      if (ifr) ifr.remove(); api = null; inited = false; caught = true; head = 0; bi = 0; part = null; xn = 0; log = { b: [], x: [] }; cur = { b: 0, i: 0, k: 0 };
      ifr = document.createElement('iframe'); ifr.title = title(r); if (sim === 'life') ifr.__gls = r.info.ls || {}; ifr.src = src; q('.ac-fr').appendChild(ifr);
    }
    // 0.25초 묶음을 한 프레임 몫으로 잘게 나눠, 원래 흐르던 대로 부드럽게 보이게 한다
    function split(b) {
      var at = [], w0 = null; ops(sim, b.n, function (op, i) { if (op === 1) at.push(sim === 'universe' ? i : i + 1); });
      if (sim === 'universe') { at = at.map(function (i) { var w = b.n[i + 1]; if (w0 == null) w0 = w; return { i: i, t: Math.min(b.d, w - w0) }; }); at.shift(); }
      else at = at.map(function (i, k) { return { i: i, t: b.d * (k + 1) / at.length }; });
      return { b: b, at: at, k: 0, p: 0 };
    }
    function feed(to) {
      while (bi < bl.length && t0s[bi] <= to) {
        var b = bl[bi]; if (!part) { part = split(b); b.x.forEach(function (x) { log.x[xn++] = x; }); }
        var whole = to >= t0s[bi] + b.d, e = part.p;
        if (whole) e = b.n.length; else while (part.k < part.at.length && t0s[bi] + part.at[part.k].t <= to) e = part.at[part.k++].i;
        if (e > part.p) { log.b.push(b.n.subarray(part.p, e)); part.p = e; }
        if (!whole) return; part = null; bi++;
      }
    }
    function mirror() { if (api) try { api.setMirror({ playing: playing, auto: true, sv: 0, autoMode: 1, spd: 6 }); } catch (e) {} q('[data-p=pp]').textContent = playing ? '❚❚' : '▶'; }
    function loop() {
      if (!alive) return; requestAnimationFrame(loop);
      var t = performance.now(), dt = Math.min(100, t - last); last = t; if (!bl) return;
      if (!api) { try { var a = ifr.contentWindow && ifr.contentWindow.__GREPL; if (a && a.ready) { api = a; a.onCtl(function (c) { if (c.playing !== playing) { playing = !!c.playing; mirror(); } }); } } catch (e) {} if (!api) return; }
      if (!inited) { try { api.init(r.info); inited = true; mirror(); } catch (e) { console.error(e); say(T('이 기록은 리플레이할 수 없어요.', 'This record cannot be replayed.')); alive = false; return; } }
      if (seekTo > head) { if (caught) { head = Math.min(seekTo, head + 4000); feed(head); } say(T('다시 계산하는 중… ', 'Recomputing… ') + Math.round(100 * head / Math.max(1, seekTo)) + '%'); }
      else if (playing && caught && head < tot) { head = Math.min(tot, head + dt * SP[sp]); feed(head); }
      try { caught = api.apply(log, cur, seekTo ? 40 : 24); } catch (e) { console.error('[replay]', e); caught = true; }
      if (cur.b > 200) { log.b.splice(0, cur.b); cur.b = 0; }
      if (seekTo && head >= seekTo && caught) { seekTo = 0; say(''); } else if (!seekTo && !ov.hidden) say('');
      api.synced(!seekTo);
      if (!warn && api.mismatch()) { warn = T('⚠ 원래 결과와 조금 달라졌어요. 기기나 프로그램 버전이 달라서일 수 있어요. 시작 조건은 그대로예요.', '⚠ This replay drifted from the original, probably because the device or version differs. The starting conditions are the same.'); q('.ac-wn').textContent = warn; }
      if (!drag) rng.value = tot ? 1000 * head / tot : 0; q('.ac-tm').textContent = clock(head) + ' / ' + clock(tot);
    }
    function shut() { alive = false; el.remove(); if (wasP) { LS.playing = true; window.__GRPI.syncPlay(); } if (wasL) LG.running = true; if (bg) { bg.hidden = false; refresh(); } }
    el.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') shut(); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var p = b.dataset.p;
      if (p === 'x') shut(); else if (p === 'sp') { sp = (sp + 1) % SP.length; b.textContent = SP[sp] + '×'; }
      else if (p === 'pp') { if (!playing && head >= tot && bl) build(); playing = !playing || head >= tot; mirror(); }
    });
    rng.addEventListener('input', function () { drag = true; });
    rng.addEventListener('change', function () { drag = false; if (!bl) return; var t = tot * rng.value / 1000; if (t < head) build(); seekTo = Math.max(1, t); });
    segs(r).then(function (b) {
      b.forEach(function (x) { t0s.push(tot); tot += x.d; }); if (!b.length) throw new Error('empty');
      return curVer(sim).then(function (h) { return h.indexOf(r.ver) >= 0 ? null : oldSha(r).catch(function (e) { console.warn('[replay] old version', e); return null; }).then(function (s) { if (!s) { warn = T('⚠ 이 기록을 만든 버전을 찾지 못해 지금 버전으로 재생해요. 결과가 다를 수 있어요.', '⚠ The version that made this record was not found, so the current one is used. Results may differ.'); q('.ac-wn').textContent = warn; } return s; }); })
        .then(function (s) { if (!alive) return; var qs = 'grpView=1&rp=1&lang=' + (r.lang === 'en' ? 'en' : 'ko'); src = s ? ROOT + 'acct/play.html?sim=' + sim + '&sha=' + s + '&' + qs : ROOT + sim + '/index.html?' + qs; build(); bl = b; loop(); });
    }).catch(function (e) { console.warn('[replay]', e); say(T('기록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.', 'Could not load this record. Check your connection and try again.')); });
  }

  /* ───────── '이 조건으로 새로 시작': 시뮬 페이지가 열리면서 조건을 설정 화면에 채운다 ───────── */
  var loadGo = null;
  function applyLoad() { // 생명 시뮬의 site-preload.js 가 저장값을 읽기 전에 끝나야 해서, 이 파일이 실행되는 즉시 부른다
    var q = new URLSearchParams(location.search), sim = document.body && document.body.dataset.sim; if (q.get('load') !== '1' || !sim) return;
    q.delete('load'); var o = null; try { o = JSON.parse(sessionStorage.getItem('acct-load')); sessionStorage.removeItem('acct-load'); } catch (e) {}
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); if (!o || o.sim !== sim) return;
    var no = function () { var l = q.get('lang'), b = l && document.querySelector('#home [data-lang="' + l + '"]'); if (b && !b.classList.contains('on')) b.click(); b = document.querySelector('#hmNo,#homeBody [data-b="no"]'); if (b) b.click(); };
    if (sim === 'life') { ['evo-life-sim-v2', 'uni-life-star', 'uni-life-species'].forEach(function (k) { ls.set(k, (o.info.ls || {})[k] || null); }); loadGo = no; return; }
    loadGo = function () { no(); wait(); };
    var wait = function () {
    var iv = setInterval(function () {
      var g = window.__GRPI; if (!g) return; clearInterval(iv);
      Object.keys(o.info.mode || {}).forEach(function (k) { if (k in g.MODE) g.MODE[k] = o.info.mode[k]; });
      (function mix(d, s) { for (var k in s) if (k in d) { if (s[k] && typeof s[k] === 'object' && d[k] && typeof d[k] === 'object') mix(d[k], s[k]); else d[k] = s[k]; } })(g.XT, o.info.xt || {});
      g.openLaws(); var L = Object.assign({}, g.LAW_DEF, g.DRAKE_DEF); for (var k in o.info.law) if (k in L || k in g.pendingLaw) L[k] = o.info.law[k]; g.pendingLaw = L; g.renderLaws(); g.toast(T('기록의 조건을 불러왔어요', 'Conditions loaded from the record'));
    }, 60);
    };
  }

  /* ───────── 단추 달기 ───────── */
  function addBtn() {
    var h = document.querySelector('#home .hmBtns'); if (!h || document.querySelector('.acBtn')) return;
    var b = document.createElement('button'), sim = document.body.dataset.sim; b.type = 'button'; b.className = 'acBtn'; b.addEventListener('click', function (e) { e.stopPropagation(); open(sim); });
    if (sim === 'life') { if (!document.getElementById('hmNo')) return; h.appendChild(b); } else { var g = document.getElementById('gHomeBtn') || h; g.parentNode.insertBefore(b, g.nextSibling); }
    drawAcct();
  }
  function boot() {
    var sim = document.body.dataset.sim, h = document.getElementById('home');
    if (sim === 'home') { var t = document.createElement('button'); t.type = 'button'; t.id = 'acTop'; t.addEventListener('click', function () { open(''); }); document.body.appendChild(t); new MutationObserver(drawAcct).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); }
    else if (h) { new MutationObserver(addBtn).observe(h, { childList: true, subtree: true }); addBtn(); }
    drawAcct(); if (loadGo) loadGo(); finishLogin(); if (ME) sim === 'duel' ? duelOut() : sync();
    // 갑자기 닫힌 탭이 남긴 '진행 중' 표시는 무시해도 된다: 저장된 데까지 그대로 재생된다
  }
  window.ACCT = { get me() { return ME; }, get admin() { return !!(ME && ME.admin); }, open: open, sync: sync, duelChanged: function (prev) { duelOut(prev).catch(function (e) { console.warn('[records] duel', e); }); } };
  applyLoad();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
