/* 업데이트 알림은 꺼졌다(2026-12-19). 예전에 이 서비스 워커를 등록한 브라우저에서 스스로 등록을 풀고 사라진다. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.registration.unregister()); });
