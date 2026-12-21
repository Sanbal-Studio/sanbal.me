# sanbal.me

[Carme](https://carme.framer.website/)의 중앙 정렬 소개문, 세로선과 원, 비대칭 작품 목록에서 영감을 받은 앱 포트폴리오다. 실제 제품 화면은 앱 상세 페이지에서 보여준다.

## 공통 스타일

`src/layouts/site.css`에서 두 테마의 색과 공통 레이아웃을 관리한다. 검은 배경을 기본으로 사용하고, 사용자가 바꾼 테마는 브라우저에 저장한다.

| 용도 | 변수 | 기본 | 라이트 |
| --- | --- | --- | --- |
| 배경 | `--paper` | #000 | #fff |
| 본문 | `--ink` | #fff | #111 |
| 보조 정보 | `--muted` | #aaa | #616161 |
| 컨트롤 | `--surface` | #1b1b1b | #f0f0f0 |
| 구분선 | `--rule` | #343434 | #d9d9d9 |

- Wanted Sans Variable을 사용한다. 소개문은 최대 32px, 문서 본문은 16~17px이다.
- 전체 폭은 최대 1520px, 긴 본문은 740px로 제한한다. 표와 스크린샷 목록은 내부에서 가로로 스크롤한다.
- 760px 이하에서 메뉴를 접고, 700px 이하에서 앱 목록을 한 열로 표시한다. 터치 화면에서는 스토어와 지원 링크를 항상 노출한다.
- 키보드로 앱에 초점을 옮겨도 마우스를 올렸을 때와 같은 링크가 나타난다. 동작 줄이기 설정에서는 등장 효과와 전환을 끈다.

## 앱 표지

`public/assets/apps/<slug>/cover.webp`는 장식용 배경이다. 앱 이름과 설명은 HTML로 제공하고, 아이콘과 제품 화면은 각 앱의 실제 자산을 사용한다.

| 앱 | 표지 출처 |
| --- | --- |
| seureuk | [스륵 1.0.1](https://apps.apple.com/kr/app/id6835862875)의 한국어·영어 스토어 화면을 언어별로 배치 |
| picmory | [Picmory 1.1.1](https://apps.apple.com/kr/app/id6476240673)의 앨범, 사진, 영상과 QR 스캔 화면 |
| not-todo | 1.1.0 정원 일러스트 `midnight.webp` |
| walk-bingo | 1.1.0 산책 배경 `day.webp` |
| voltipop | 게임 배경 `ArenaWide.png` |
| frep | [Frep 1.0.6](https://apps.apple.com/kr/app/frep/id6791351095)의 공식 스토어 제작용 페스티벌 목록, 플레이리스트와 시간표 캡처 |

2026-12-21에 한국 App Store의 [Not Todo 1.1.0](https://apps.apple.com/kr/app/id6769456683), [산책빙고 1.1.0](https://apps.apple.com/kr/app/id6774197634), [볼티팝 1.0](https://apps.apple.com/kr/app/id6848911944) 아이콘과 스크린샷을 확인했다. 볼티팝과 스륵의 영문 갤러리는 미국 App Store의 영어 이미지를 사용한다.
