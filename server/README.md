# 로그인·기록 동기화 서버 세우기

사이트는 GitHub Pages라 서버가 없습니다. 로그인과 기기 사이의 기록 맞추기는 Cloudflare Worker(`worker.js`) + D1 데이터베이스(`schema.sql`)가 맡습니다. 무료 요금제로 충분하고, 서버가 없거나 멈춰도 사이트와 게스트 기록은 그대로 됩니다.

**비밀 값과 관리자 주소는 이 공개 저장소에 적지 않습니다.** 모두 Cloudflare 대시보드의 Secret으로만 넣습니다.

## 1. Worker와 데이터베이스
1. Cloudflare 계정을 만들고 D1 데이터베이스 `sim-records`를 만든 뒤 콘솔에서 `schema.sql`을 실행합니다.
2. Worker `sim-records`를 만들어 `worker.js`를 넣고, D1을 `DB`라는 이름으로 연결(Binding)합니다.
3. 변수 `SITE` = `https://scientia3logica.github.io/universe-sim/` (끝의 `/`까지)
4. Secret `SESSION_KEY` = 무작위 글자 40자 이상

## 2. 구글 로그인
1. Google Cloud Console → Google Auth Platform에서 앱을 등록합니다(대상: 외부). 권한은 `openid`, `email`, `profile`만 씁니다.
2. Clients → Create client → Web application. 승인된 리디렉션 URI: `https://<worker 주소>/auth/google/cb`
3. 클라이언트 ID와 보안 비밀을 Secret `GOOGLE_ID`, `GOOGLE_SECRET`에 넣습니다.
4. Audience에서 앱을 게시(In production)해야 다른 사람도 로그인할 수 있습니다.
5. Secret `ADMIN_EMAIL`에 관리자로 쓸 구글 계정 주소를 넣습니다. 바꾸면 다시 로그인할 때 반영됩니다.

## 3. 네이버 로그인
1. 네이버 개발자 센터 → 애플리케이션 등록 → 네이버 로그인. 제공 정보는 별명만 고릅니다.
2. PC 웹 서비스 URL: 사이트 주소, Callback URL: `https://<worker 주소>/auth/naver/cb`
3. Client ID와 Client Secret을 Secret `NAVER_ID`, `NAVER_SECRET`에 넣습니다.
4. 검수를 통과하기 전에는 등록한 테스트 아이디만 로그인할 수 있습니다.

## 4. 사이트에 연결
`https://<worker 주소>/health`가 `{"google":true,"naver":true}`이면 `acct/config.js`의 `ACCT_API`에 Worker 주소(끝에 `/` 없이)를 적고, 네 화면(`index.html`, `universe/`, `life/`, `duel/`)이 부르는 `acct/config.js?v=`를 바꿉니다. 비워 두면 로그인 단추가 숨고 기록은 그 기기에만 남습니다.

## 동작
- 로그인: 사이트 → `/auth/<회사>/start` → 회사 → `/auth/<회사>/cb` → 사이트 `#acct=<일회용 표>` → `/auth/exchange`. 표는 2분 동안 한 번만 쓸 수 있고, 처음 누른 브라우저만 아는 값(PKCE와 같은 방식)이 있어야 토큰으로 바뀝니다. 토큰은 해시로만 저장하고 180일 뒤 끝납니다.
- 관리자: 구글이 확인한 이메일이 `ADMIN_EMAIL`과 같을 때만 서버가 정합니다. 이메일은 저장하지 않습니다. 사이트는 정적 파일이라 관리자 표시가 여는 것은 '개발 중' 화면뿐이고, 숨겨야 할 비밀을 사이트 코드에 두면 안 됩니다.
- 한도: 계정마다 기록 400개, 40 MB.
