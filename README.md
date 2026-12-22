# sanbal.me

[sanbal.me](https://sanbal.me)에서 앱 소개, 다운로드, 지원, 개인정보처리방침과 이용약관을 제공하는 Astro 사이트입니다.

## Environment

- Node.js: v24 (`fnm use`)
- Package manager: pnpm

## Commands

| Command | Action |
| :-- | :-- |
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start local dev server at `localhost:4321` |
| `pnpm build` | Build production site to `./dist/` |
| `pnpm preview` | Preview the production build locally |
| `pnpm astro ...` | Run Astro CLI commands |

## Languages

한국어 주소는 그대로 유지하고 영어 페이지는 `/en/` 아래에 만든다. 주소의 언어를 유지한다. 헤더에서 언어를 선택하면 해당 언어의 같은 문서로 이동한다. 앱이 전달한 문의 언어와 기존 볼티팝 #english 경로는 명시적 선택으로 처리한다.

앱의 공통 정보는 `src/data/apps.json`, 영어 문구와 이미지 설명은 `src/data/en.json`에서 관리한다. 영문 본문은 각 앱의 `*.en.mdx` 파일에 둔다. `localizedScreenshots`가 켜진 앱은 설명 순서에 맞춰 `screenshot_1-en.png`와 660·990px WebP 파일을 사용한다.

## 검색과 공유

빌드가 생성한 한영 문서로 sitemap.xml을 만든다. `pnpm build`에서 내부 링크, 대표 URL, 언어 쌍, 제목과 설명, 구조화 데이터, 공유 이미지 파일을 검증한다. 앱을 추가할 때 두 언어의 searchTitle, summary, supportSummary, privacySummary와 public/social의 1200×630 JPG를 함께 준비한다. 사이트맵에는 문의 선택값과 API 주소를 넣지 않는다.

## App listing API

공개 중인 Sanbal Studio 앱 목록은 아래 정적 JSON API로 조회할 수 있습니다. 각 항목의 detailUrl, supportUrl, privacyUrl은 한국어 문서이고 english에 대응하는 영문 주소가 있습니다. `comingSoon` 상태의 앱은 포함하지 않습니다.

```sh
curl https://sanbal.me/api/apps.json
```

```json
{
  "apps": [
    {
      "name": "Picmory",
      "iconUrl": "https://sanbal.me/assets/apps/picmory/icon.png",
      "appstoreUrl": "https://apps.apple.com/kr/app/picmory/id6476240673",
      "playstoreUrl": "https://play.google.com/store/apps/details?id=com.sanbalstudio.picmory"
    }
  ]
}
```

## Deployment

운영 사이트 https://sanbal.me 는 Cloudflare Workers Builds에서 [Sanbal-Studio/sanbal.me](https://github.com/Sanbal-Studio/sanbal.me)의 `main` 브랜치를 연결해 배포합니다.
기존 Worker `sanbal-studio`의 Settings → Builds에서 다음과 같이 설정합니다.

- Production branch: `main`
- Root directory: `/`
- Build command: `pnpm run build`
- Deploy command: `npx --yes cf@1.1.0 deploy ./dist`

GitHub Pages에서 제공하는 프로젝트 경로는 `https://sanbal-studio.github.io/sanbal.me/`입니다. 저장소 이름 변경으로 기존 루트 경로는 더 이상 제공되지 않습니다. 앱에는 `https://sanbal.me`를 기준으로 한 URL을 사용합니다.
Cloudflare 배포용 인증 정보는 GitHub에 저장할 필요가 없습니다.

## 공통 문의

앱별 지원 페이지는 `/contact/?app=seureuk` 형식으로 연결한다. 영어는 `/en/contact/`다. 앱은 `app`에 apps.json의 공개 slug를 넣고, 필요하면 `platform=ios&version=1.0.2&build=8`을 추가한다. `appLang=ko` 또는 `appLang=en`은 사이트의 언어 설정을 바꾸지 않고 해당 폼에만 적용한다. 버전은 숫자와 점만 지원한다. 이름, 사용자 ID, 이메일, 문의 내용은 URL에 넣지 않는다. 새 앱은 스토어 링크와 함께 공개하면 폼과 서버가 같은 카탈로그를 사용한다.

웹은 기존 사이트 배포를 따른다. `contact/`의 API는 별도 Worker다. Worker 변경 시 이 디렉터리에서 `wrangler deploy --config contact/wrangler.jsonc`로 배포한다. 새 환경에는 먼저 D1에 `contact/schema.sql`을 적용하고 비공개 R2 버킷에 30일 만료 규칙을 설정한다. Worker 비밀 값은 `TURNSTILE_SECRET`과 sanbal.me 발송 전용 `RESEND_API_KEY`다. Turnstile은 sanbal.me의 contact 동작만 허용한다. 로컬 dev의 테스트 키를 운영 빌드에 사용하지 않는다.

문의는 D1의 inquiries에 저장된다. 메일에서 접수 번호를 확인하고 첨부파일은 Cloudflare 로그인 후 R2의 sanbal-contact-files에서 메일에 적힌 키로 찾는다. R2 공개 액세스는 끈 상태로 유지한다. 답변이 끝나면 status를 closed로 표시한다. 삭제 요청이 오면 신청인 확인 후 해당 접수 번호의 이미지와 행, 관련 메일을 정리한다. 알림 전송이 실패해도 접수는 유지된다. 15분마다 최대 23시간 동안 재시도하며, 이후에는 notified_at이 비어 있는 행을 직접 확인한다. 접수 자료는 365일, 이미지 30일, 문의 메일은 처리 완료 후 최대 1년 보관한다.
