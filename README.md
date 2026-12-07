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
- `life/` — 생명 진화 시뮬레이션 (아티팩트 https://claude.ai/artifact/KvXDboG7UQFqAT2RmxA9Gq 의 모든 파일 그대로: `index.html`, `boot.js`, `sound.js`, `timelapse.js`(엔딩 창·기록 타임랩스), 한국어 `engine.js`·`draw.js`·`ui.js`, 영어 `*.en.js`)

## 사이트 전용 조정
- `site-overrides.js` — 우주 시뮬에서 Claude 저장소를 쓰는 '코멘트'·'관리자 코드'를 숨기고, 위쪽 메뉴와 시작 화면에 '생명 진화 시뮬 →' 버튼을 넣습니다.
- `life/site-overrides.js` — 생명 진화 시뮬의 시작 화면(언어 선택)과 시뮬 화면에 '← 우주 시뮬' 버튼을 넣습니다.

- 우주 시뮬의 행성 정보 창에는 **'이 조건으로 항성/행성 생성'** 버튼이 붙습니다(살아 있는 보통 별의 행성만). 누르면 모항성의 질량·나이·금속 함량과 행성의 궤도 반지름·질량·자전·조석 고정을 브라우저 저장소(`uni-life-import`)에 적고 `life/`를 엽니다.
- `life/site-preload.js` — 생명 시뮬의 `ui.js`(또는 `ui.en.js`)가 실행되기 직전에, 넘어온 값을 생명 시뮬의 저장된 설정(`evo-life-sim-v2`)에 반영합니다. 대기·바다·유전체·시뮬 설정은 이전 값을 그대로 둡니다.

아티팩트를 새 버전으로 바꿀 때는 각 `index.html`의 `</body>` 바로 앞에 `<script src="site-overrides.js"></script>`를 다시 넣고, `life/index.html`에는 `<script src="boot.js"></script>` 바로 앞에 `<script src="site-preload.js"></script>`도 넣습니다.
