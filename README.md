# 평행우주 시뮬레이션 · Parallel Universe Simulation

물리 법칙을 직접 정하고, 빅뱅부터 우주의 끝까지 한 우주의 일생을 지켜보는 브라우저 시뮬레이션입니다.
Set the laws of physics yourself and watch one universe's life from the Big Bang to its end.

- 설치나 로그인 없이 `index.html` 하나로 동작합니다 (외부 요청은 Google Fonts뿐).
- 근사 모델이며, 실제 우주론 수치 시뮬레이션이 아닙니다.
- Claude 아티팩트에서만 되는 "Claude에게 묻기" 기능은 이 사이트에서는 자동으로 숨겨지고, 내장 질문·답변은 그대로 쓸 수 있습니다.

## 배포 (GitHub Pages)
Settings → Pages → Source: **Deploy from a branch**, Branch: **main** / **(root)** → Save.
몇 분 뒤 `https://<사용자명>.github.io/<저장소명>/` 에서 열립니다.

## 구성
- `index.html` — 평행우주 시뮬레이션 (아티팩트 https://claude.ai/artifact/F35FUrDRaUV11UC2QBskxt 그대로)
- `life/` — 생명 진화 시뮬레이션 (아티팩트 https://claude.ai/artifact/KvXDboG7UQFqAT2RmxA9Gq 의 `index.html`, `engine.js`, `draw.js`, `ui.js` 그대로)

## 사이트 전용 조정
- `site-overrides.js` — 우주 시뮬에서 Claude 저장소를 쓰는 '코멘트'·'관리자 코드'를 숨기고, 위쪽 메뉴와 시작 화면에 '생명 진화 시뮬 →' 버튼을 넣습니다.
- `life/site-overrides.js` — 생명 진화 시뮬의 설정 화면과 시뮬 화면에 '← 우주 시뮬' 버튼을 넣습니다.

아티팩트를 새 버전으로 바꿀 때는 각 `index.html`의 `</body>` 바로 앞에 `<script src="site-overrides.js"></script>`를 다시 넣습니다.
