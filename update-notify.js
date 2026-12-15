/* 업데이트 알림 (사이트 전용, 두 시뮬이 함께 씀)
   - updates.json(사이트 맨 위 폴더)의 업데이트 내역을 읽어, 지난번에 본 뒤로 새 버전이 나왔으면 버전명과 바뀐 점을 화면에 보여 준다.
   - 페이지를 열어 둔 동안에도 10분마다(그리고 탭으로 돌아올 때) 다시 확인한다. 브라우저 알림을 허용했으면 시스템 알림도 띄운다.
   - 🔔 버튼: 업데이트 내역 창을 열고, 그 안에서 브라우저 알림을 켜고 끈다(권한 요청은 버튼을 누를 때만).
   - 우주(uni)·생명(life) 두 시뮬의 업데이트를 따로 기억하고, 어느 시뮬을 열어 두었든 둘 다 알린다.
   - 브라우저를 완전히 닫은 동안에는 알릴 수 없다(알림 서버 없음). 다음에 열 때 밀린 업데이트를 모아 보여 준다.
   연결: <script src="update-notify.js" data-sim="uni"></script> (생명 시뮬은 src="../update-notify.js" data-sim="life") */
(function () {
  'use strict';
  if (window.claude || window.__SIM_UPD) return;
  window.__SIM_UPD = 1;
  var me = document.currentScript;
  if (!me || !me.src || !window.fetch) return;
  var SIM = me.getAttribute('data-sim') === 'life' ? 'life' : 'uni';
  var ROOT = new URL('.', me.src).href;
  var PAGE = { uni: ROOT, life: ROOT + 'life/' };
  var K_SEEN = 'sim-upd-seen', K_ON = 'sim-upd-notify', K_ASK = 'sim-upd-asked';
  var POLL = 10 * 60 * 1000;

  var en = function () { return document.documentElement.lang === 'en'; };
  var T = function (ko, e) { return en() ? e : ko; };
  var NAME = function (s) { return s === 'life' ? T('생명 진화 시뮬레이션', 'Life evolution sim') : T('평행우주 시뮬레이션', 'Parallel universe sim'); };
  var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var getSeen = function () { try { return JSON.parse(ls.get(K_SEEN)) || {}; } catch (e) { return {}; } };
  var canNotify = 'Notification' in window && window.isSecureContext;
  var perm = function () { return canNotify ? Notification.permission : 'unsupported'; };
  var wantOn = function () { return ls.get(K_ON) !== '0'; };
  var active = function () { return perm() === 'granted' && wantOn(); };

  var DATA = null, LOADED = null; // LOADED: 이 페이지를 열 때의 최신 버전(그 뒤 새 버전이 나오면 새로고침 안내)
  var swReg = null;
  if (canNotify && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register(ROOT + 'update-sw.js', { scope: ROOT }).then(function (r) { swReg = r; }, function () {});
  }

  /* ---------- 모양 ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.updBell{position:relative}.updBell[data-on="1"]::after{content:"";position:absolute;right:3px;top:3px;width:6px;height:6px;border-radius:50%;background:#4fe3b0}' +
    '.updBell[data-new="1"]::after{content:"";position:absolute;right:3px;top:3px;width:7px;height:7px;border-radius:50%;background:#ff8a5c;box-shadow:0 0 6px #ff8a5c}' +
    '#updBox{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483000;width:min(520px,calc(100vw - 24px));' +
    'max-height:calc(100vh - 24px);overflow:auto;background:rgba(10,16,26,.97);border:1px solid rgba(127,200,255,.5);border-radius:14px;padding:14px 16px 12px;' +
    'font:13.5px/1.55 "IBM Plex Sans KR",system-ui,sans-serif;color:#e6eef3;box-shadow:0 10px 36px rgba(0,0,0,.6);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
    '#updBox h3{margin:0 34px 8px 0;font-size:15.5px;color:#9fd6ff}#updBox h4{margin:12px 0 4px;font-size:13.5px;color:#cfe3f0}' +
    '#updBox .u-x{position:absolute;right:8px;top:8px;width:30px;height:30px;border-radius:8px;border:1px solid rgba(150,190,210,.3);background:none;color:inherit;font-size:16px;cursor:pointer}' +
    '#updBox .u-ver{margin:6px 0 0;padding:7px 10px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}' +
    '#updBox .u-ver.new{background:rgba(79,227,176,.08);border-color:rgba(79,227,176,.45)}' +
    '#updBox .u-vn{font-weight:600;color:#fff}#updBox .u-vd{color:#8fa2b0;font-size:12px;margin-left:6px}' +
    '#updBox .u-tag{display:inline-block;margin-left:6px;padding:0 6px;border-radius:6px;background:#4fe3b0;color:#04201a;font-size:11px;font-weight:700;vertical-align:1px}' +
    '#updBox ul{margin:4px 0 0;padding-left:18px}#updBox li{margin:2px 0;color:#c9d6df}' +
    '#updBox .u-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 2px;padding:8px 10px;border-radius:9px;background:rgba(127,200,255,.07)}' +
    '#updBox .u-row span{flex:1 1 200px;color:#b8c7d1;font-size:12.5px}' +
    '#updBox button.b,#updAsk button{padding:6px 12px;border-radius:8px;border:1px solid rgba(127,200,255,.55);background:rgba(127,200,255,.12);color:#dff1ff;font:inherit;font-size:12.5px;cursor:pointer}' +
    '#updBox button.b.go{border-color:#4fe3b0;background:rgba(79,227,176,.18);color:#c9ffec}' +
    '#updBox .u-more{display:block;margin:10px auto 0;background:none;border:0;color:#8fb8d6;font:inherit;font-size:12.5px;cursor:pointer;text-decoration:underline}' +
    '#updAsk{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147482999;display:flex;flex-wrap:wrap;gap:8px;align-items:center;' +
    'width:max-content;max-width:calc(100vw - 24px);padding:9px 12px;border-radius:12px;background:rgba(10,16,26,.95);border:1px solid rgba(127,200,255,.45);' +
    'font:13px/1.4 "IBM Plex Sans KR",system-ui,sans-serif;color:#dfe9f0;box-shadow:0 8px 26px rgba(0,0,0,.5)}' +
    '#updAsk button.no{border-color:rgba(150,170,190,.35);background:none;color:#a9b8c4}';
  document.head.appendChild(css);

  /* ---------- 🔔 버튼 ---------- */
  var bells = [];
  var mkBell = function (cls) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls + ' updBell'; b.textContent = '🔔';
    b.onclick = function () { openBox(false); };
    bells.push(b); return b;
  };
  var syncBells = function () {
    var nw = DATA && hasNew();
    bells.forEach(function (b) {
      b.title = T('업데이트 내역 · 업데이트 알림', 'Updates · update notifications');
      b.setAttribute('aria-label', b.title);
      b.setAttribute('data-on', active() ? '1' : '0');
      b.setAttribute('data-new', nw ? '1' : '0');
    });
  };
  // 시작 화면에서는 위쪽 메뉴가 가려지므로 오른쪽 위에 따로 둔다
  var hb = mkBell('updHome');
  document.body.appendChild(hb);
  css.textContent += '.updHome{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:72;display:none;' +
    'width:38px;height:34px;border-radius:999px;border:1px solid rgba(127,200,255,.45);background:rgba(8,14,22,.75);color:#dff1ff;font-size:15px;cursor:pointer;' +
    '-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.updHome:hover{border-color:#9fd6ff}' +
    'body:has(#home:not([hidden]):not(.out)) .updHome{display:block}';
  var snd = document.getElementById('hmSnd'); // 생명 시뮬 시작 화면 오른쪽 위의 소리 버튼: 그 왼쪽에 놓는다
  if (snd) {
    var place = function () { var r = snd.getBoundingClientRect(); if (r.width) { hb.style.right = Math.round(innerWidth - r.left + 8) + 'px'; hb.style.top = Math.round(r.top + (r.height - 34) / 2) + 'px'; } };
    addEventListener('resize', place); setTimeout(place, 50);
    new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  if (SIM === 'uni') {
    var bar = document.getElementById('topbtns');
    if (bar) { var lg = bar.querySelector('.lifeGo'); bar.insertBefore(mkBell('tb'), lg ? lg.nextSibling : bar.firstChild); }
  } else {
    var bs = document.getElementById('bSetup');
    if (bs && bs.parentNode) { var lb = mkBell('btn sm'); lb.style.flex = 'none'; bs.parentNode.insertBefore(lb, bs); }
  }

  /* ---------- 내역 비교 ---------- */
  var list = function (s) { return (DATA && Array.isArray(DATA[s])) ? DATA[s] : []; };
  var newOf = function (s, seen) { // 지난번에 본 버전보다 새 항목들 (목록은 최신이 앞)
    var L = list(s), v = (seen || getSeen())[s];
    if (!L.length || !v) return [];
    for (var i = 0; i < L.length; i++) if (L[i].v === v) return L.slice(0, i);
    return L.slice(0, 1);
  };
  var hasNew = function () { return newOf('uni').length + newOf('life').length > 0; };
  var markSeen = function () {
    var s = getSeen();
    ['uni', 'life'].forEach(function (k) { if (list(k).length) s[k] = list(k)[0].v; });
    ls.set(K_SEEN, JSON.stringify(s));
  };
  var lines = function (e) { return (en() ? e.en : e.ko) || e.ko || e.en || []; };

  /* ---------- 내역 창 ---------- */
  var box = null;
  var closeBox = function () { if (box) { box.remove(); box = null; } markSeen(); syncBells(); };
  function openBox(auto, seenBefore) {
    if (box) box.remove();
    var seen = seenBefore || getSeen();
    var order = SIM === 'life' ? ['life', 'uni'] : ['uni', 'life'];
    var news = { uni: newOf('uni', seen), life: newOf('life', seen) };
    var anyNew = news.uni.length + news.life.length > 0;
    box = document.createElement('div');
    box.id = 'updBox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T('업데이트', 'Updates'));
    var h = '<button type="button" class="u-x" aria-label="' + T('닫기', 'Close') + '">×</button>';
    h += '<h3>' + (anyNew ? T('🔔 새 업데이트가 나왔습니다', '🔔 New update available') : T('🔔 업데이트 내역', '🔔 Updates')) + '</h3>';
    var stale = LOADED && list(SIM).length && list(SIM)[0].v !== LOADED;
    if (stale) h += '<div class="u-row"><span>' + T('지금 열린 화면은 이전 버전입니다. 새로고침하면 새 버전이 열립니다(진행 중인 시뮬은 처음부터 다시 시작).',
      'This page is running an older version. Reload to open the new one (a running sim starts over).') + '</span><button type="button" class="b go" data-act="reload">' + T('새로고침', 'Reload') + '</button></div>';
    h += '<div class="u-row"><span>' + notifyText() + '</span>' + notifyBtn() + '</div>';
    var full = !auto;
    order.forEach(function (s) {
      var L = list(s), n = news[s].length;
      if (!L.length || (!full && !n)) return;
      var show = full ? L.slice(0, Math.max(n, 3)) : news[s];
      h += '<h4>' + esc(NAME(s)) + (s !== SIM ? ' <a href="' + esc(PAGE[s]) + '" style="color:#8fb8d6;font-weight:400;font-size:12px">' + T('열기', 'open') + '</a>' : '') + '</h4>';
      show.forEach(function (e, i) {
        h += '<div class="u-ver' + (i < n ? ' new' : '') + '"><span class="u-vn">v' + esc(e.v) + '</span>' + (i < n ? '<span class="u-tag">NEW</span>' : '') +
          (e.date ? '<span class="u-vd">' + esc(e.date) + '</span>' : '') +
          '<ul>' + lines(e).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      });
      if (full && L.length > show.length) h += '<div class="u-older" data-sim="' + s + '" hidden></div><button type="button" class="u-more" data-act="more" data-sim="' + s + '">' + T('이전 내역 더 보기', 'Show older') + '</button>';
    });
    box.innerHTML = h;
    box.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-act],.u-x');
      if (!t) return;
      if (t.classList.contains('u-x')) return closeBox();
      var a = t.getAttribute('data-act');
      if (a === 'reload') { markSeen(); location.reload(); }
      else if (a === 'perm') togglePerm(function () { openBox(auto, seen); });
      else if (a === 'more') {
        var s = t.getAttribute('data-sim'), L = list(s);
        var d = box.querySelector('.u-older[data-sim="' + s + '"]'), start = Math.max(news[s].length, 3);
        d.innerHTML = L.slice(start).map(function (e) {
          return '<div class="u-ver"><span class="u-vn">v' + esc(e.v) + '</span>' + (e.date ? '<span class="u-vd">' + esc(e.date) + '</span>' : '') +
            '<ul>' + lines(e).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
        }).join('');
        d.hidden = false; t.remove();
      }
    });
    document.body.appendChild(box);
    var ask = document.getElementById('updAsk'); if (ask) ask.remove();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box) closeBox(); });

  function notifyText() {
    var p = perm();
    if (p === 'unsupported') return T('이 브라우저에서는 시스템 알림을 쓸 수 없어, 새 버전은 이 화면에서만 알려 드립니다. (iPhone·iPad는 홈 화면에 추가한 뒤 가능)',
      'This browser cannot show system notifications, so new versions are announced on this page only. (On iPhone/iPad, add to Home Screen first.)');
    if (p === 'denied') return T('브라우저에서 이 사이트의 알림이 차단되어 있습니다. 주소창의 사이트 설정에서 알림을 허용하면 켤 수 있습니다.',
      'Notifications for this site are blocked. Allow them in the site settings next to the address bar to turn them on.');
    if (active()) return T('브라우저 알림 켜짐: 이 사이트가 열려 있으면(다른 탭에 있어도) 새 버전이 나올 때 알려 드립니다.',
      'Browser notifications on: while this site is open (even in another tab) you are notified when a new version is out.');
    return T('브라우저 알림을 켜면, 이 사이트가 열려 있는 동안(다른 탭에 있어도) 새 버전이 나올 때 알려 드립니다.',
      'Turn on browser notifications to be told about new versions while this site is open (even in another tab).');
  }
  function notifyBtn() {
    var p = perm();
    if (p === 'unsupported' || p === 'denied') return '';
    return '<button type="button" class="b' + (active() ? '' : ' go') + '" data-act="perm">' + (active() ? T('알림 끄기', 'Turn off') : T('알림 켜기', 'Turn on')) + '</button>';
  }
  function togglePerm(done) {
    ls.set(K_ASK, '1');
    if (active()) { ls.set(K_ON, '0'); syncBells(); done && done(); return; }
    ls.set(K_ON, '1');
    var fin = function () {
      syncBells(); done && done();
      if (perm() === 'granted') show(T('업데이트 알림이 켜졌습니다', 'Update notifications are on'),
        T('새 버전이 나오면 이렇게 알려 드립니다.', 'You will be notified like this when a new version is out.'), 'sim-upd-test', location.href);
    };
    if (perm() === 'granted') return fin();
    try {
      var r = Notification.requestPermission(fin);
      if (r && r.then) r.then(fin);
    } catch (e) { fin(); }
  }

  /* ---------- 시스템 알림 ---------- */
  function show(title, body, tag, url) {
    if (perm() !== 'granted') return;
    var opt = { body: body, tag: tag, data: { url: url }, lang: en() ? 'en' : 'ko' };
    var plain = function () {
      try { var n = new Notification(title, opt); n.onclick = function () { window.focus(); n.close(); }; } catch (e) {}
    };
    if (swReg && swReg.showNotification) swReg.showNotification(title, opt).catch(plain);
    else plain();
  }
  function notifyNew(seenBefore) {
    if (!active()) return;
    ['uni', 'life'].forEach(function (s) {
      var n = newOf(s, seenBefore);
      if (!n.length) return;
      var e = n[0];
      var body = lines(e).slice(0, 4).map(function (x) { return '• ' + x; }).join('\n') + (n.length > 1 ? '\n' + T('(그 밖에 이전 버전 ' + (n.length - 1) + '개)', '(+' + (n.length - 1) + ' earlier)') : '');
      show(NAME(s) + ' v' + e.v + T(' 업데이트', ' update'), body, 'sim-upd-' + s + '-' + e.v, PAGE[s]);
    });
  }

  /* ---------- 확인 ---------- */
  var busy = false, lastCheck = 0;
  function check(fromPoll) {
    if (busy) return;
    busy = true; lastCheck = Date.now();
    fetch(ROOT + 'updates.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        busy = false;
        if (!d || !Array.isArray(d.uni) || !Array.isArray(d.life)) return;
        DATA = d;
        if (LOADED == null) LOADED = list(SIM).length ? list(SIM)[0].v : '';
        var seen = getSeen();
        if (!seen.uni && !seen.life) { markSeen(); syncBells(); maybeAsk(); return; } // 처음 온 사람: 지난 내역은 띄우지 않는다
        ['uni', 'life'].forEach(function (k) { if (!seen[k] && list(k).length) seen[k] = list(k)[0].v; });
        ls.set(K_SEEN, JSON.stringify(seen));
        syncBells();
        if (hasNew()) {
          if (fromPoll) notifyNew(seen);
          openBox(true, seen);
          markSeen();
        } else maybeAsk();
      })
      .catch(function () { busy = false; });
  }
  // 처음 한 번만: 알림을 켤지 작게 묻는다 (권한 요청은 사람이 버튼을 누를 때만)
  function maybeAsk() {
    if (perm() !== 'default' || ls.get(K_ASK) || document.getElementById('updAsk')) return;
    setTimeout(function () {
      if (box || perm() !== 'default' || ls.get(K_ASK) || document.getElementById('updAsk')) return;
      var a = document.createElement('div');
      a.id = 'updAsk'; a.setAttribute('role', 'status');
      a.innerHTML = '<span>🔔 ' + T('두 시뮬에 새 버전이 나오면 알려 드릴까요?', 'Get notified when either sim has a new version?') + '</span>' +
        '<button type="button" class="yes">' + T('알림 켜기', 'Turn on') + '</button><button type="button" class="no">' + T('나중에', 'Not now') + '</button>';
      a.querySelector('.yes').onclick = function () { a.remove(); togglePerm(); };
      a.querySelector('.no').onclick = function () { a.remove(); ls.set(K_ASK, '1'); };
      document.body.appendChild(a);
      setTimeout(function () { if (a.parentNode) a.remove(); }, 20000);
    }, 6000);
  }

  syncBells();
  new MutationObserver(syncBells).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  check(false);
  setInterval(function () { check(true); }, POLL);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > 2 * 60 * 1000) check(true);
  });
  window.__SIM_UPD_CHECK = function () { lastCheck = 0; check(true); }; // 확인용
})();
