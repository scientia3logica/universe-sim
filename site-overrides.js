/* 사이트 전용 조정 (GitHub Pages)
   아티팩트의 '코멘트' 보내기와 '관리자 코드' 화면은 Claude 저장소를 쓰는 기능이라, 이 사이트에서는 숨긴다.
   아티팩트를 새 버전으로 바꿀 때마다 index.html의 </body> 바로 앞에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  if (window.claude) return;
  var st = document.createElement('style');
  st.textContent = '#cmtBtn,#cmtDlg,.hmAdm{display:none!important}';
  document.head.appendChild(st);
})();
