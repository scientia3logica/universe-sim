/* 사이트 전용 조정: 생명 진화 시뮬레이션 → 평행우주 시뮬레이션으로 돌아가는 버튼
   설정 화면 머리글(튜토리얼 버튼 옆)과 시뮬 화면 위쪽(설정으로 버튼 옆)에 넣는다.
   아티팩트를 새 버전으로 바꿀 때마다 life/index.html의 </body> 바로 앞에 이 파일을 다시 연결한다. */
(function () {
  'use strict';
  var mk = function () {
    var a = document.createElement('a');
    a.className = 'btn sm'; a.href = '../'; a.textContent = '← 우주 시뮬';
    a.title = '평행우주 시뮬레이션으로 이동';
    a.style.cssText = 'flex:none;text-decoration:none;display:inline-flex;align-items:center;color:var(--star,#ffd27a);border-color:rgba(255,210,122,.45)';
    return a;
  };
  var t = document.getElementById('bTour');
  if (t && t.parentNode) {
    var w = document.createElement('div');
    w.style.cssText = 'display:flex;gap:6px;flex:none;margin-top:4px';
    t.parentNode.insertBefore(w, t);
    t.style.marginTop = '0';
    w.appendChild(mk()); w.appendChild(t);
  }
  var s = document.getElementById('bSetup');
  if (s && s.parentNode) s.parentNode.insertBefore(mk(), s);
})();
