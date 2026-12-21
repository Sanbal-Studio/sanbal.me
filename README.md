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

한국어 주소는 그대로 유지하고 영어 페이지는 `/en/` 아래에 만든다. 저장한 언어가 없으면 브라우저 언어 목록에서 한국어와 영어 중 먼저 나오는 언어를 사용하며, 둘 다 없으면 영어로 표시한다. 헤더에서 언어를 선택하면 브라우저에 저장된다. `/en/` 직접 링크는 항상 영어로 열린다.

앱의 공통 정보는 `src/data/apps.json`, 영어 문구와 이미지 설명은 `src/data/en.json`에서 관리한다. 영문 본문은 각 앱의 `*.en.mdx` 파일에 둔다. `localizedScreenshots`가 켜진 앱은 설명 순서에 맞춰 `screenshot_1-en.png`와 660·990px WebP 파일을 사용한다.

## App listing API

공개 중인 Sanbal Studio 앱 목록은 아래 정적 JSON API로 조회할 수 있습니다. `comingSoon` 상태의 앱은 포함하지 않습니다.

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
