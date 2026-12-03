# LifeCanvas production hardening

The implementation follows the production architecture audit and stays within the feature freeze. The app remains a static, browser-local workspace. No cloud resources, DNS records, deployment, brand changes or legal approvals were made.

## Audit closure

| Audit finding                       | Implementation and evidence                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 third-party notices missing      | The build copies full notices from the exact installed versions and links them from `/notices/` and Settings. A temporary source-map inventory identified React, React DOM, Scheduler and Lucide in the JS chunks. Lucide's full notice includes Feather. Vite's notice covers build helper provenance and the two existing font notices are retained. The SEO integration test compares generated notices byte-for-byte with installed licenses.             |
| P1 deletion and stale writers       | A transactional generation value changes on delete and import. Writes from an earlier generation are rejected inside IndexedDB. Tabs refresh on broadcast, storage change or becoming visible, and the app remounts Focus on generation changes. Controlled deletion removes Focus, goal layout and reminder preferences, preserves unrelated data, and stops active Focus. The generation marker contains no personal information and prevents stale writes. |
| P1 backup and origin recovery       | Version 2 carries workspace records, goal layout and a validated allowlist of Focus settings. Imports accept v1 and keep the receiving browser's supported preferences when no preference payload exists. Restore reconstructs an idle timer. The 20 MiB file limit and existing schema caps are checked in both directions.                                                                                                                                  |
| P1 legal and privacy infrastructure | Static Privacy, Terms, Support and Notices routes are linked from the app and static pages. Unapproved policy and terms drafts remain outside the build. Their routes show holding information and are excluded from indexing.                                                                                                                                                                                                                                |
| P1 host preparation                 | Node 24 is declared, release build still takes the canonical origin through `SITE_URL`, a top-level `404.html` is generated, and static headers include immutable hashed asset caching alongside revalidation for common unversioned surfaces. Deployment, migration, DNS, rollback and Search Console are documented.                                                                                                                                        |
| P2 supply-chain controls            | CI remains read-only and pins checkout, setup-node and the Playwright container to immutable Git and registry references. npm audit reported no known vulnerabilities in full and production graphs. A limited credential-pattern scan of the build returned no matches.                                                                                                                                                                                      |

## Backup and deletion details

Version 2 is JSON with `version`, the existing `workspace` shape, a `focus` preferences object and `goalView`. Focus includes timer mode and prepared durations, Pomodoro options, environment and favorites, mixer volumes, mute, chime, metronome and supported appearance settings. It excludes active or paused timers, pending writes, session-specific goal links and intentions, and transient audio playback state. Reminder preferences remain browser-local. Saved session IDs are preserved. Import replaces the workspace after confirmation. A failed IndexedDB transaction leaves saved data unchanged. If IndexedDB succeeds and localStorage changes fail, Settings explicitly reports a partial operation because the two storage engines cannot share a transaction.

A 30-day backup reminder appears in Settings while no Focus timer is running. It can be dismissed or disabled. The app keeps independent JSON downloads, PNG exports and shared links outside the reach of local deletion, and the confirmation communicates that scope.

Tests cover v1 compatibility, v2 with 10,000 sessions, import validation, an injected transaction failure, idle timer restore, dismissal and disablement, a stale generation write and deletion with an active Focus session in another tab.

## Measurements and verification

[GitHub Actions](https://github.com/rmavuru/lifecanvas/actions/runs/47037219327) passed all 42 browser tests in each of Chromium, Firefox and WebKit on implementation revision `f134c66`. TypeScript, ESLint, formatting, 36 Vitest tests, five SEO integration tests and the production build passed. The final focused local Chromium run passed nine cases. The earlier local suite exposed an outdated equality assertion that expected exports to remain v1. The revised regression checks that a v1 import preserves the exact workspace in the new v2 export.

The clean build with a placeholder HTTPS origin produced 101 files totaling 6,237,344 bytes. Main JS is 317.59 kB raw and 100.95 kB gzip. Main CSS is 30.95 kB raw and 7.27 kB gzip. The artifact retains all 16 utility pages, six workspace routes and the 18-entry production sitemap. In a local static-routing harness valid routes returned 200 and an unknown route returned 404 using the generated document. The actual Cloudflare edge behavior, DNS, TLS and HSTS await an approved release environment.

## Owner decisions and remaining gates

- **P0** Approve the launch identity and canonical host. MyNextSelf remains pending trademark clearance. Complete commercial provenance review for the generated environments and social image before release.
- **P1** Approve the privacy disclosures and terms, name an authorized support contact, and authorize a deployment. Confirm the approved host's headers, redirects, previews, routing and rollback. Rehearse export/import from the old origin before switching DNS or retiring the existing preview.
- **P2** Adopt privacy-conscious uptime and deployment monitoring only after approval, and schedule recurring advisory, license and secret checks. Run further real-device and large-workspace verification where release traffic or support experience indicates.

The static artifact is prepared for launch review. Public release remains gated on these decisions and environment checks.

## Modified areas

- `src/main.tsx`, `src/Focus.tsx`, `src/Retention.tsx`, `src/data.ts` and `src/local-preferences.ts` cover storage, deletion and backup.
- `scripts/generate-seo.mjs`, `public/_headers` and `.node-version` cover the production artifact.
- `.github/workflows/ci.yml` includes infrastructure pins.
- `src/data.test.ts`, `tests/production-hardening.spec.ts`, `tests/seo.integration.mjs`, `tests/theme-polish.spec.ts` and `tests/workspace.spec.ts` cover verification.
- [Asset notices and provenance](ASSETS.md), [deployment and monitoring](DEPLOYMENT.md) and [private legal drafts](LEGAL-DRAFTS.md) record outstanding decisions.
