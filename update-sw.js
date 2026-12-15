/* 업데이트 알림용 서비스 워커 (update-notify.js가 등록).
   페이지 요청은 건드리지 않고(fetch 처리 없음), 시스템 알림을 띄우고 누르면 해당 시뮬 탭으로 보내는 일만 한다.
   (안드로이드 크롬 등은 페이지에서 바로 new Notification()을 쓸 수 없어 서비스 워커가 필요하다) */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (cs[i].url.split('#')[0] === url.split('#')[0] && 'focus' in cs[i]) return cs[i].focus();
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
