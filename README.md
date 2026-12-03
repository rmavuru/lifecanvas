# MyNextSelf

**Become who you want to be.**

MyNextSelf is a personal space for focus, time management, and meaningful life progress. Start a session, set an intention, and optionally connect that time to a goal you care about.

## Development

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Vite prints the development URL. Build the static output with `npm run build`. Use `npm run preview` to inspect the production build locally.

## Verification

```sh
npm run lint
npm run format:check
npm test
npm run test:seo
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

The build includes TypeScript checking and static search page generation. Set `LIFECANVAS_BROWSER=chromium` to run only Chromium and optionally set `LIFECANVAS_CHROMIUM` to its installed executable.

The [product requirements](docs/REQUIREMENTS.md) describe the intended experience. The [progress log](docs/PROGRESS.md) records completed and verified work.

## Project records

| Area        | Records                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product     | [Vision](docs/VISION.md), [requirements](docs/REQUIREMENTS.md), [roadmap and backlog](docs/ROADMAP.md), [acceptance criteria](docs/ACCEPTANCE.md) |
| Engineering | [Architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md), [design system](docs/DESIGN.md), [asset licensing](docs/ASSETS.md)          |
| Growth      | [SEO strategy](docs/SEO.md), [search research](docs/SEARCH-RESEARCH.md), [monetization hypotheses](docs/MONETIZATION.md)                          |
| Release     | [Progress](docs/PROGRESS.md), [deployment](docs/DEPLOYMENT.md), [production readiness](docs/READINESS.md)                                         |

## MyNextSelf release candidate

Use the [deployment runbook](docs/MYNEXTSELF-DEPLOYMENT.md), [launch checklist](docs/MYNEXTSELF-LAUNCH-CHECKLIST.md) and [release report](docs/MYNEXTSELF-PRODUCTION-RELEASE.md) for the controlled Cloudflare Pages release. Earlier LifeCanvas documents record historical implementation and approval decisions. The repository name and existing browser storage keys retain their original names for compatibility.
