# 평행우주 시뮬레이션 · Parallel Universe Simulation

물리 법칙을 직접 정하고, 빅뱅부터 우주의 끝까지 한 우주의 일생을 지켜보는 브라우저 시뮬레이션입니다.
Set the laws of physics yourself and watch one universe's life from the Big Bang to its end.

- 설치나 로그인 없이 `index.html` 하나로 동작합니다 (외부 요청은 Google Fonts뿐).
- 근사 모델이며, 실제 우주론 수치 시뮬레이션이 아닙니다.
- Claude 아티팩트에서만 되는 "Claude에게 묻기" 기능은 이 사이트에서는 자동으로 숨겨지고, 내장 질문·답변은 그대로 쓸 수 있습니다.

## 배포 (GitHub Pages)
Settings → Pages → Source: **Deploy from a branch**, Branch: **main** / **(root)** → Save.
몇 분 뒤 `https://<사용자명>.github.io/<저장소명>/` 에서 열립니다.

## 사이트 코멘트
아티팩트의 '코멘트' 창은 Claude 로그인 사용자만 보낼 수 있지만, 이 사이트에서는 `site-comments.js`가 전송을 가로채 로그인 없이 누구나 보낼 수 있게 합니다. 코멘트는 Web3Forms를 거쳐 개발자 이메일로 전달됩니다. 아티팩트를 새 버전으로 바꿀 때는 `index.html`의 `</body>` 바로 앞에 `<script src="site-comments.js"></script>`를 다시 넣어야 합니다.
