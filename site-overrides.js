/* 사이트 전용 조정 (GitHub Pages)
   - 아티팩트의 '코멘트' 보내기와 '관리자 코드' 화면은 Claude 저장소를 쓰는 기능이라 이 사이트에서는 숨긴다.
   - 생명 진화 시뮬레이션(life/)으로 가는 버튼을 위쪽 메뉴와 시작 화면에 넣는다.
   아티팩트를 새 버전으로 바꿀 때마다 index.html의 </body> 바로 앞에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  if (window.claude) return;
  var st = document.createElement('style');
  st.textContent = '#cmtBtn,#cmtDlg,.hmAdm{display:none!important}' +
    'a.tb.lifeGo{text-decoration:none;color:#7ff0c4;border-color:rgba(79,227,176,.55)}a.tb.lifeGo:hover{border-color:#4fe3b0}' +
    '#lifeGoHome{position:fixed;left:max(12px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));z-index:71;display:none;' +
    'padding:8px 13px;border-radius:999px;border:1px solid rgba(79,227,176,.55);background:rgba(6,16,14,.75);color:#7ff0c4;' +
    'font:500 13px/1.2 "IBM Plex Sans KR",system-ui,sans-serif;text-decoration:none;backdrop-filter:blur(8px)}' +
    '#lifeGoHome:hover{border-color:#4fe3b0;background:rgba(10,30,24,.85)}' +
    'body:has(#home:not([hidden])) #lifeGoHome{display:inline-block}';
  document.head.appendChild(st);

  var label = function () { return document.documentElement.lang === 'en' ? 'Life evolution sim →' : '생명 진화 시뮬 →'; };
  var top = document.createElement('a');
  top.className = 'tb lifeGo'; top.href = 'life/'; top.title = '생명 진화 시뮬레이션으로 이동';
  var home = document.createElement('a');
  home.id = 'lifeGoHome'; home.href = 'life/'; home.title = top.title;
  var bar = document.getElementById('topbtns');
  if (bar) bar.insertBefore(top, bar.firstChild);
  document.body.appendChild(home);
  var sync = function () { top.textContent = label(); home.textContent = label(); };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
