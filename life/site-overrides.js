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

  /* 우주 시뮬에서 넘어온 조건을 적용했다는 안내 (site-preload.js 가 남긴 표시) */
  var d = null;
  try { d = JSON.parse(sessionStorage.getItem('uni-life-imported') || 'null'); sessionStorage.removeItem('uni-life-imported'); } catch (e) {}
  if (d && d.st && d.pl) {
    var f = function (v, n) { return (+v).toFixed(n); };
    var age = d.st.age0 >= 0.1 ? f(d.st.age0 * 10, d.st.age0 < 1 ? 1 : 0) + '억 년' : f(d.st.age0 * 1e4, 0) + '만 년';
    var box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);z-index:50;' +
      'width:min(560px,calc(100vw - 24px));background:rgba(9,22,20,.97);border:1px solid #4fe3b0;border-radius:12px;padding:10px 40px 10px 14px;' +
      'font:13.5px/1.55 "IBM Plex Sans KR",system-ui,sans-serif;color:#e6eef3;box-shadow:0 8px 30px rgba(0,0,0,.55)';
    var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    box.innerHTML = '<b style="color:#7ff0c4">우주 시뮬에서 조건을 가져왔습니다</b><br>' +
      (d.name ? '행성 <b>' + esc(d.name) + '</b>' + (d.star ? ' · 모항성 ' + esc(d.star) : '') + '<br>' : '') +
      '<span style="color:#8fa2b0">항성 ' + f(d.st.mass, 2) + ' M☉ · 나이 ' + age + ' · [Fe/H] ' + (d.st.metal >= 0 ? '+' : '') + f(d.st.metal, 2) +
      ' / 궤도 ' + f(d.pl.a, 3) + ' AU · ' + f(d.pl.mass, 2) + ' M⊕' + (d.pl.lock ? ' · 조석 고정' : ' · 하루 ' + f(d.pl.rot, 1) + '시간') +
      '<br>대기·바다·유전체는 이전 설정을 그대로 씁니다. 필요하면 각 단계에서 바꾸세요.</span>' +
      '<button type="button" aria-label="닫기" style="position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:8px;border:1px solid rgba(150,190,210,.3);background:none;color:inherit;font-size:16px;cursor:pointer">×</button>';
    box.querySelector('button').onclick = function () { box.remove(); };
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 12000);
  }
})();
