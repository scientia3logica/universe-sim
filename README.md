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

## 유전체 맞춤 (`life/tailor.js`)
생명 시뮬에서 **도우미** 버튼(또는 도우미 카드 제목)을 두 번 누르면 열립니다. 적은 글(한국어/영어)을 낱말 규칙으로 44개 형질에 대응시켜 유전체를 맞추고, 알아들은 낱말과 바뀌는 형질을 먼저 보여 준 뒤 적용합니다. 서버·AI 호출 없이 브라우저 안에서만 동작합니다. 설정 화면은 첫 생명, 시뮬 화면은 고른 종을 바꾸며, 도전 과제의 시작 상한과 ±10%·한 칸 편집 제한을 따릅니다. `boot.js`가 `ui.js`(또는 `ui.en.js`) 다음에 불러오고, 두 ui 파일 끝의 `window.EVO_TL` 연결 고리를 씁니다.

## 사이트 전용 조정
- `site-overrides.js` — 우주 시뮬에서 Claude 저장소를 쓰는 '코멘트'·'관리자 코드'를 숨기고, 위쪽 메뉴와 시작 화면에 '생명 진화 시뮬 →' 버튼을 넣습니다.
- `life/site-overrides.js` — 생명 진화 시뮬의 시작 화면(언어 선택)과 시뮬 화면에 '← 우주 시뮬' 버튼을 넣습니다.

- 우주 시뮬의 행성 정보 창에는 살아 있는 보통 별의 행성마다 생명 시뮬로 가는 버튼이 붙습니다. 행성 정보에 생명이 살고 있다고 표시된 행성은 **'🧬 생명 거주 행성을 생명 시뮬로 가져가기'**로 강조되고, 그 밖의 행성은 '이 조건으로 항성/행성 생성'입니다. 누르면 아래 값을 브라우저 저장소(`uni-life-import`)에 적고 `life/`를 엽니다.
  - 모항성: 질량·금속 함량, 이 우주에서의 주계열 수명, 지금까지 지난 나이(수명 중 몇 %), 진화 단계·광도·온도·반지름
  - 행성: 지금 궤도 반지름·질량·자전(조석 고정이면 공전 주기)·바다 비율·위성·표면 온도, 생명 단계와 문명 이름
- `life/site-preload.js` — 생명 시뮬의 `ui.js`(또는 `ui.en.js`)가 실행되기 직전에, 넘어온 값을 생명 시뮬의 저장된 설정(`evo-life-sim-v2`)에 반영합니다.
  - 별의 수명은 우주 시뮬의 값을 그대로 씁니다: 가져온 질량과 같은 질량일 때만 `EVO.starBase`의 수명을 바꿉니다(`uni-life-star`에 남아 다시 열어도 유지, 질량을 바꾸면 원래 계산). 나이는 수명 중 지난 비율이 같도록 넣고, 생명 시뮬의 나이 상한(140억 년)을 넘으면 비율을 지키며 줄입니다.
  - 표면 온도가 우주 시뮬과 같아지도록 CO₂ 비율을 맞춥니다(0.03% 밑으로는 내리지 않고, 그래도 더우면 메테인을 줄임). 기압·다른 기체·유전체·시뮬 설정은 이전 값을 그대로 둡니다.
  - 지적 생명이 사는 행성이면 우주 시뮬의 종족 특징(중력에 따른 체격, 별빛에 맞춘 눈·피부, 기후에 맞춘 대사, 바다 기원, 사회 구조, 수명, 문명 성향)을 생명 시뮬 유전자로 옮겨 첫 유전체로 넣습니다. 종이 혼자면 굶어 죽으므로, 그 유전체 그대로 시작하면 행성에 맞춘 원시 생산자(시드 시험으로 살아남는 후보)를 먼저 심고 생산자가 퍼지면 종이 도착합니다(`uni-life-species`). 산소는 21%로 맞춥니다.
- 우주 시뮬 `index.html`에는 `window.__V=V;window.__SNAP=()=>SNAP;` 바로 뒤에 `window.__UNI={...}`(행성 정보 계산, '지금 생명이 사는지' 판정, 종족 특징 코드) 한 줄을 넣었습니다.

아티팩트를 새 버전으로 바꿀 때는 각 `index.html`의 `</body>` 바로 앞에 `<script src="site-overrides.js"></script>`를 다시 넣고, 우주 시뮬에는 위의 `window.__UNI` 줄도 다시 넣고, `life/index.html`에는 `<script src="boot.js"></script>` 바로 앞에 `<script src="site-preload.js"></script>`도 넣습니다.
