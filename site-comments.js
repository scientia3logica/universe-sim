/* 사이트 전용 코멘트 전송 (GitHub Pages)
   아티팩트 안에서는 Claude 로그인 사용자의 비공개 저장소로 보내지만, 이 사이트에는 window.claude가 없다.
   그래서 같은 '코멘트' 창을 그대로 쓰되, 전송만 Web3Forms(폼 → 개발자 이메일)로 보낸다.
   - 누구나 로그인 없이 보낼 수 있다. 이름·이메일은 보내지 않는다.
   - ACCESS_KEY는 Web3Forms가 공개 페이지에 넣도록 만든 값이라 비밀이 아니다(받는 이메일 주소는 드러나지 않음).
   - 아티팩트를 새 버전으로 바꿀 때마다 index.html 끝에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  var ACCESS_KEY = ''; // Web3Forms access key (web3forms.com에서 발급)
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var MIN_GAP_MS = 30000; // 같은 브라우저에서 30초에 한 번까지

  if (window.claude) return; // 아티팩트 안이면 원래 기능을 그대로 쓴다

  var $ = function (id) { return document.getElementById(id); };
  var en = function () { return document.documentElement.lang === 'en'; };
  var T = {
    noTitle: ['제목을 적어 주세요.', 'Please enter a title.'],
    noBody: ['내용을 적어 주세요.', 'Please enter a message.'],
    notReady: ['사이트 코멘트 기능을 준비하는 중입니다. 잠시 후 다시 시도해 주세요.', 'Comments are not set up on this site yet. Please try again later.'],
    tooFast: ['조금 전에 보냈어요. 30초 뒤에 다시 보내 주세요.', 'You just sent one. Please wait 30 seconds.'],
    sending: ['보내는 중…', 'Sending…'],
    ok: ['보냈습니다. 고마워요!', 'Sent. Thank you!'],
    fail: ['보내지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not send. Please try again later.']
  };
  var t = function (k) { return T[k][en() ? 1 : 0]; };

  // 관리자 코드 화면은 Claude 저장소를 읽는 기능이라 사이트에서는 숨긴다
  var st = document.createElement('style');
  st.textContent = '.hmAdm{display:none!important}';
  document.head.appendChild(st);

  var busy = false, last = 0;
  function stat(msg, cls) { var s = $('cmtS'); if (s) { s.textContent = msg; s.className = cls || ''; } }

  async function send() {
    if (busy) return;
    var title = ($('cmtT').value || '').trim(), body = ($('cmtB').value || '').trim();
    if (!title) { stat(t('noTitle'), 'bad'); $('cmtT').focus(); return; }
    if (!body) { stat(t('noBody'), 'bad'); $('cmtB').focus(); return; }
    if (!ACCESS_KEY) { stat(t('notReady'), 'bad'); return; }
    if (Date.now() - last < MIN_GAP_MS) { stat(t('tooFast'), 'bad'); return; }
    busy = true; $('cmtSend').disabled = true; stat(t('sending'));
    try {
      var r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: ACCESS_KEY,
          subject: '[평행우주 사이트 코멘트] ' + title.slice(0, 100),
          from_name: '평행우주 시뮬레이션 사이트',
          title: title.slice(0, 100),
          message: body.slice(0, 3000),
          lang: en() ? 'en' : 'ko',
          botcheck: ''
        })
      });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || j.success === false) throw new Error(j.message || r.status);
      last = Date.now();
      $('cmtT').value = ''; $('cmtB').value = '';
      var n = $('cmtN'); if (n) n.textContent = '0 / 3000';
      stat(t('ok'), 'ok');
      setTimeout(function () { var d = $('cmtDlg'); if (d && !d.hidden && $('cmtS').className === 'ok') d.hidden = true; }, 1600);
    } catch (e) {
      stat(t('fail'), 'bad');
    } finally {
      busy = false; $('cmtSend').disabled = false;
    }
  }

  // 원래 전송 버튼 동작보다 먼저 가로채서 사이트용 전송으로 바꾼다
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#cmtSend') : null;
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    send();
  }, true);
})();
