# MyNextSelf production release candidate

## Executive summary

**READY WITH CONDITIONS.** MyNextSelf is implemented as a static release candidate under the feature freeze. The app keeps the existing Focus workspace, local data model, audio engine and production hardening. The new static homepage, Inner Compass brand assets, legal and support pages and production SEO are ready for owner review. Cloudflare account changes, DNS, deployment, analytics and branch merge were outside this implementation.

## Repository and change scope

- Repository `rmavuru/lifecanvas`, branch `feature/lifecanvas-mvp`, starting revision `1d93159`. Application revision `473c96c`. Existing draft PR #1 holds the release candidate.
- Added `scripts/release-pages.mjs`, `tests/release.spec.ts`, the deployment runbook and launch checklist, `public/brand/`, raster favicons, Apple touch and maskable icons.
- Updated the brand configuration, page generator and styles, HTML shell, manifest, SVG and raster brand assets, image and backup filenames, public attribution text, headers, test expectations and asset inventory.
- Preserved the repository and npm names, IndexedDB database `lifecanvas`, schema, object stores and keys, `lifecanvas.focus.v1`, `lifecanvas.goal-view`, `lifecanvas.backup-reminder`, `lifecanvas.workspace-generation`, the `lifecanvas-workspace` channel and backup v1/v2 readers. Historical documents retain their original brand where they describe a prior build.

## Branding and compatibility

The homepage uses the approved headline, CTAs, trust statement, editorial typography and feature descriptions. The supplied Inner Compass geometry is available as light and dark symbols, horizontal and stacked outlined Fraunces lockups, SVG and ICO favicons, 16/32 px PNGs, 180 px Apple icon, 192/512 px install icons and a padded 512 px maskable icon. Verified raster dimensions include 1200 × 630 for Open Graph and 1080 × 1080 for the profile image. Public assets use local Inter and Fraunces. Canvas exports and backup filenames use MyNextSelf.

Workspace routes remain on the same paths. The former root's timer query parameters and environment share fragments forward to Focus Studio without changing their values. New environment links target Focus Studio directly. Existing same-origin user data remains available under the internal storage identifiers above. Across origins, export from the original site, import on the new site and verify records before retiring the original origin. Keep the original backups. New downloads remain version 2 and valid legacy version 1 workspaces remain importable.

## Legal, support and privacy

Privacy Policy, Terms of Service, Support and Third-party Notices are static and directly navigable. The first three contain substantive review copy. Support uses `mynextself.app@gmail.com` and includes privacy-conscious issue-report guidance. The source includes no acceptance popup. The documents omit an effective date until `RELEASE_EFFECTIVE_DATE` receives an approved ISO calendar date. The public candidate must not be released before the operator approves the policies, supplies any legally required identity or address, confirms actual support retention and confirms or rejects the proposed Indiana jurisdiction. No unsupported retention period or governing law statement was inserted.

The established CSP remains same-origin for scripts, fonts and connections and excludes framing. Existing inline style permission supports dynamic application controls. No eval permission, analytics script or new external runtime API was added. Countdown sharing still encodes user values in a fragment. The local static harness observed no off-origin requests or page errors during the sampled loads. The isolated build credential-pattern scan found no matches. This is a limited check, not a history or secret-store audit. Production hosting headers, analytics payloads, and physical mobile behavior require separate verification.

## Production build and SEO

Use Node 24, the committed lockfile and `npm ci`. Build with `SITE_URL=https://mynextself.app npm run build` and deploy `dist/` through Cloudflare Pages only after authorization. Omit `SITE_URL` for previews. Invalid non-HTTPS origins fail the build. The production sitemap has 18 entries (root, tool index, 16 tools). All six workspace routes and the static legal/support pages retain noindex. The root serves crawlable HTML and WebApplication JSON-LD. A real `404.html` suppresses the host's broad SPA fallback. The static host configuration remains unactivated.

The runbook describes Cloudflare domain attachment, production branch, build and environment configuration, preview controls, www 301 redirect, certificates, DNSSEC, monitoring, Search Console and rollback. No Search Console verification or submission occurred. Cloudflare Web Analytics remains disabled pending owner approval and a network-level privacy review.

## Verification

| Check                            | Command or method                                                                                               | Actual result                                                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Starting baseline                | `npm run lint`, `npm run format:check`, `npm test`, `npm run test:seo`, `npm run build`                         | Passed with 36 unit tests and five SEO tests.                                                                                                                                                     |
| Final quality                    | Same commands and CI `npm ci`                                                                                   | Clean install, lint, formatting, TypeScript and build passed. 36 unit tests and six SEO tests. The new homepage initially missed the manifest link. It was restored and the test passed on rerun. |
| Canonical production artifact    | `SITE_URL=https://mynextself.app npm run build` in a clean archive of the implementation revision               | Passed. 116 files and 6.61 MB. Confirmed 18 sitemap URLs.                                                                                                                                         |
| Dependency advisories            | `npm audit --json` and `npm audit --omit=dev --json`                                                            | Zero known vulnerabilities reported in either graph.                                                                                                                                              |
| Local browser and static routing | Chromium with a local static harness applying the repository security headers                                   | Tested 11 routes at widths 360, 390, 768, 1024, 1440 and 1920. No horizontal overflow, off-origin requests or console errors appeared in these samples. A missing route returned HTTP 404.        |
| Accessibility                    | CI Axe checks for representative existing workspace states and local responsive/semantic review of public pages | Automated checks are representative. Full WCAG conformance, screen-reader testing and physical iOS/Android behavior were outside this run.                                                        |
| Cross-engine regression          | GitHub Actions Playwright matrix, including hardening, legacy backup and Focus recovery tests                   | 43 tests passed in each of Chromium, Firefox and WebKit on [CI run 47136743868](https://github.com/rmavuru/lifecanvas/actions/runs/47136743868).                                                  |

## Performance

Main JavaScript is 317.90 kB raw and 101.11 kB gzip, compared with 317.59/100.95 kB in the hardening build. Main CSS remains 30.95/7.27 kB. The photographs and their responsive variants were retained. No runtime dependency was added.

The prior architecture audit's cold Chromium method was repeated using a local gzip static server. At 390 px, 2× DPR, 1.6 Mbps downstream, 150 ms latency and 4× CPU slowdown, mobile Focus transferred about 248 kB with 1,984 ms LCP, versus 240 kB and 1,688 ms in the prior audit. Desktop Focus transferred about 494 kB with 880 ms LCP, versus 486 kB and 640 ms. The Pomodoro utility page transferred about 96 kB on a cold load versus 3.9 kB previously, primarily from the two bundled brand fonts and ICO. Its LCP was 808 ms versus 628 ms. These are single local smoke samples, not field results. The larger utility transfer is a measurable typography trade-off. Confirm cold loads on the approved host and profile font prioritization if needed.

## Screenshots

The accompanying screenshot ZIP contains the homepage, desktop light and dark, Focus Studio, mobile Today, Privacy Policy, Terms of Service, Support and an Inner Compass board with both backgrounds and social assets.

## Remaining release gates

- **P0** Confirm commercial asset provenance and brand clearance, approve operator and policy details including date and correspondence retention, and authorize the initial deployment. Review proposed jurisdiction before adding it.
- **P1** Complete final-host security, TLS, redirects, preview access and cache checks, old-origin migration rehearsal and physical mobile acceptance. Run the Search Console and launch checklist only after approval.
- **P2** Evaluate analytics separately with consent and payload verification, add privacy-conscious production monitoring and use field data to evaluate the added marketing font transfer.
