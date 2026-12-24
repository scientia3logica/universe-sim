# 코스믹 듀얼 글꼴 / Fonts

`*.woff2` 는 IBM Plex Sans KR 과 IBM Plex Mono(© IBM Corp., SIL Open Font License 1.1, 전문은 `OFL.txt`)에서 **이 게임에 쓰인 글자만** 남긴 글꼴입니다. 'Plex' 가 예약된 이름이라 이름을 `Duel Sans KR`, `Duel Mono` 로 바꿨습니다.
Subsets of IBM Plex Sans KR and IBM Plex Mono with only the characters this game uses, renamed as the licence requires.

- `kr400a` · `kr600a`: 제목·도감·대전 화면에 나오는 글자(`core.txt`). 첫 화면에서는 이것만 받습니다.
- `kr400b` · `kr600b`: 나머지 글자. 필요한 화면을 열 때 브라우저가 알아서 받습니다.

## 게임 글을 고쳤을 때
새 글자가 생기면 다시 만들어야 합니다(안 만들면 그 글자만 기기 글꼴로 보입니다).

1. 원본 글꼴 네 개(`IBMPlexSansKR-Regular` `-SemiBold`, `IBMPlexMono-Regular` `-SemiBold`, 모두 `.woff2`)를 한 폴더에 둡니다. https://github.com/IBM/plex 에서 받을 수 있습니다.
2. `pip install fonttools brotli` 뒤 `python3 fonts.py <그 폴더>` 를 실행하면 글꼴 파일과 `../index.html` 의 `@font-face` 가 함께 바뀝니다.
