# 코스믹 듀얼 그림 출처 / Artwork sources

같은 그림이 세 가지로 들어 있습니다. 이름은 카드 id, 영역은 `dom_<과학자 id>` 입니다.
Each picture comes in three files, named by card id or `dom_<scientist id>`.

| 폴더 | 크기 | 쓰는 곳 |
|---|---|---|
| `s/*.avif` | 384×413 (영역 384×461), 평균 14 KB | 도감·손패·전장의 카드 |
| `l/*.avif` | 640×688 (영역 640×768), 평균 30 KB | 크게 볼 때 |
| `*.webp` | 640×688 (영역 640×768) | AVIF 를 못 읽는 오래된 브라우저 |

그림을 바꾸면 세 파일을 모두 바꾸고 `index.html` 의 `ARTV` 를 1 올립니다(저장해 둔 옛 그림을 버리게 하는 번호).

## 움직임 / Motion
**움직임은 실제 영상이 아닙니다.** 정지 그림 한 장을 기기의 그래픽 칩(WebGL2)이 매 순간 조금씩 밀고, 돌리고, 밝기를 바꿔 계산합니다. 영상 파일은 없습니다. 방향과 빠르기는 보기 좋게 정했으며 실제 속도가 아닙니다(예: 은하의 한 바퀴는 실제로 수억 년).
The motion is computed live from the still picture and is not footage. Speeds are not to scale.

그림마다 `index.html` 의 `MV` 표에 한 줄씩 움직임이 적혀 있고, 쓰는 말은 그 표 위에 있습니다. 주소 끝에 `?mv=0` 을 붙이면 자동 화질 조절을 끄고 가장 좋은 화질로 볼 수 있습니다.

## 1. 실제 관측 자료 / Real observations
공개 원본 자료(FITS)를 내려받아 이 프로젝트에서 직접 색을 입히고 잘랐습니다. 색은 파장 순서에 맞춘 대표색입니다.
Composited here from public raw data; colours are representative, ordered by wavelength.

| 그림 | 대상 | 망원경·자료 |
|---|---|---|
| hcloud | 용골자리 성운 "우주 절벽" (NGC 3324) | JWST NIRCam, 프로그램 2731 |
| dust | 독수리 성운 "창조의 기둥" (M16) | JWST NIRCam, 2739 (모자란 모서리는 옆 하늘을 접어 채움) |
| protostar | 원시별 L1527 | JWST NIRCam, 2739 |
| pnebula | 남쪽 고리 성운 (NGC 3132) | JWST NIRCam, 2733 |
| nova | 초신성 잔해 카시오페이아 A | JWST NIRCam, 1947 |
| lens, hubble, emptiness, vacuum(배경) | 은하단 SMACS 0723 과 그 옆 빈 하늘 | JWST NIRCam, 2736 |
| dom_hubble | 스테판 5중 은하 | JWST NIRCam, 2732 |
| dom_chandra | 고리 성운 (M57) | JWST NIRCam, 1558 |
| galaxy | 막대 나선은하 NGC 1300 | HST ACS |
| whitedwarf(배경) | 나비 성운 (NGC 6302) | HST WFC3 |
| cepheid | 세페이드 변광성 고물자리 RS | HST ACS (렌즈 안에서 생긴 반사 고리는 지움) |
| crab | 게 성운 (M1) | HST WFPC2 |
| globular | 구상 성단 M15 | HST WFC3 |
| gasgiant | 목성, 2014년 4월 21일 | HST WFC3 |
| rocky | 화성, 2016년 5월 | HST WFC3 |
| moon | 달 | LRO WAC 지도에 햇빛 방향을 계산해 입힘 |
| sun, flare, cme | 태양 2014년 10월 24일, 필라멘트 분출 2012년 8월 31일 | SDO/AIA |
| rna | 효모 운반 RNA 의 X선 결정 구조 | PDB 1EHZ 좌표를 3D 로 그림 |

자료 제공: NASA, ESA, CSA, STScI(MAST) · NASA/SDO 와 AIA 과학팀 · NASA/GSFC/애리조나 주립대(LRO) · wwPDB.
이 기관들이 이 게임을 만들거나 보증한 것은 아닙니다. / These agencies did not make or endorse this game.

## 2. 직접 계산한 그림 / Computed here
blackhole · dom_hawking (슈바르츠실트 시공간의 빛 경로), wormhole (모리스-손 웜홀, 건너편 하늘은 hcloud), gwave (블랙홀 두 개의 중력 렌즈), dark · dom_rubin · bigbang (입자 1,124만 개의 중력 계산), tunnel (구리 표면 철 원자 48개가 만든 전자 물결), nucleo, neutron, pulsar, magnetar, kilonova, grb, quasar, whitehole, binary (로슈 퍼텐셜), redgiant, bluegiant (빠른 자전으로 납작해진 별: 중력·가장자리 어두워짐을 계산, 무늬 대비와 푸른색은 과장), rogue, tidal, hotjup, doppler (빛의 속력의 절반으로 움직이는 근원의 물결을 지연 시각 식으로 계산), observe (단일 슬릿 회절 무늬 sinc²), dom_einstein (중력 퍼텐셜로 휜 격자와 그 위에서 휘는 빛).
원자·분자 그림은 실제 결합 길이와 각도로 좌표를 만들어 3D 로 그렸습니다. strong(원자핵)도 3D 로 그렸습니다. 배경 사진은 생성 그림입니다.

## 3. 생성 그림 / Generated images
나머지 생명·문명·법칙·사건·영역 그림과 아이템전 모드의 아이템 그림 100장(it_*)은 공개 이미지 생성 모델(Z-Image-Turbo, Apache-2.0)로 만들고, 과학적으로 틀린 그림은 버리고 다시 만들었습니다. 실제 사진이 아닙니다.
The rest, including the 100 item pictures of Item Battle (it_*), were made with an open image generation model and are not real photographs.
