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
