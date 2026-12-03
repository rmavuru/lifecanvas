# MyNextSelf deployment runbook

These steps require owner approval. The GitHub repository remains `rmavuru/lifecanvas`. The intended production branch is `main` after authorized review and merge. Domain purchase through Porkbun and Cloudflare DNS activation are owner-reported. This implementation did not verify account configuration or change infrastructure.

## Approved Cloudflare Pages configuration

| Setting                   | Value                                                                  |
| ------------------------- | ---------------------------------------------------------------------- |
| Plan and project          | Cloudflare Pages Free, Git integration with `rmavuru/lifecanvas`       |
| Production branch         | `main` after authorized merge                                          |
| Framework preset and root | Vite/React, repository root (blank or `/`)                             |
| Node runtime              | Node 24 via `.node-version` or `NODE_VERSION=24`                       |
| Build and output          | `npm run build`, `dist`                                                |
| Production environment    | `SITE_URL=https://mynextself.app`, `RELEASE_EFFECTIVE_DATE=2026-12-03` |
| Protected previews        | Leave `SITE_URL` unset and verify authentication before sharing        |
| Analytics                 | Cloudflare automatic injection, subject to protected verification      |

If launch slips, confirm the new policy date and update the repository and production environment together. For a controlled rehearsal, verify authentication before any reviewer receives the URL. Keep the public custom domain and any unrestricted production `pages.dev` URL unavailable until launch gates close.

## Build and initial deployment

1. **Dashboard** In Cloudflare Workers & Pages, create a Pages project using the Git import workflow. Select the approved GitHub repository and grant access only to it. Use the Pages product instead of a Worker or Function.
2. **Dashboard** Select `main` as production branch after release approval. Restrict preview branches and protect previews with Cloudflare Access if they are enabled. Leave `SITE_URL` unset in preview environments. Navigation labels may vary by account.
3. **Dashboard** Select the Vite/React preset, repository root, `npm run build` as build command, and `dist` as output directory. Use Node 24 via `.node-version` or `NODE_VERSION=24` in the Pages build environment. Verify the build log actually resolves Node 24 and the committed lockfile.
4. **Dashboard** Set production-only `SITE_URL=https://mynextself.app`. Set `RELEASE_EFFECTIVE_DATE=2026-12-03` in production. It is a public build-time value. Keep analytics under the existing owner-approved configuration and verify it behind Access.
5. Reproduce locally with `npm ci` followed by `SITE_URL=https://mynextself.app RELEASE_EFFECTIVE_DATE=2026-12-03 npm run build`. Inspect `dist/`, metadata and static routes. Keep that verified artifact and its commit for rollback.
6. **Dashboard** Start the initial deployment after explicit authorization. Review the install/build logs and test the deployment URL. Avoid exposing the deployment URL as a second indexed origin. Do not add a catch-all status-200 rewrite.

## Domain and HTTPS

7. **Dashboard** In the Pages project’s Custom domains section add `mynextself.app`. Let Pages propose and validate the necessary DNS record. Review conflicts before changing an existing record.
8. **Dashboard** Add a proxied DNS record for `www` if needed and verify certificate coverage. In Rules → Redirect Rules → Single Redirect, match hostname `www.mynextself.app`. Use HTTP 301, dynamic target `concat("https://mynextself.app", http.request.uri.path)`, and preserve query string. Verify on a nested path as well as the homepage.
9. **Dashboard** Check SSL/TLS → Edge Certificates and the Pages domain status. Confirm Universal SSL and the certificate cover the active hosts before announcing them. The .app TLD is HTTPS-only in mainstream browsers. Do not enable additional HSTS or preload options during this step.
10. **Dashboard** Verify DNSSEC status in Cloudflare and at Porkbun. If disabled during migration, re-enable only once DNS is stable. Publish the Cloudflare-provided DS details at the registrar and independently verify the chain. Avoid a stale or mismatched DS record.

## Acceptance and monitoring

11. Inspect HTTPS status, response headers, CSP, framing policy and cache-control. A hashed asset should be immutable, while HTML and common unversioned assets should revalidate. Test direct refresh for app routes, all public pages and status 404 for unknown URLs.
12. Check desktop and physical mobile Focus, ambient sound and restoration after refresh. Use a disposable workspace for backup/import/delete and cross-tab checks. Export from the old origin, import on the canonical origin and verify records before retiring the old preview.
13. **Dashboard** Verify the existing automatic injection on the protected canonical host. The CSP allows scripts from `https://static.cloudflareinsights.com` and keeps `connect-src 'self'` for `/cdn-cgi/rum`. Check DevTools after navigation and on tab hide. Inspect request bodies and referrers using disposable query, countdown fragment and workspace markers. Verify no private data is transmitted. Confirm the EU exclusion setting in the dashboard and reflect it in Privacy before public launch if enabled. Keep analytics off if the owner cannot verify the intended scope or applicable requirements. Do not manually embed the beacon.
14. **Dashboard** Verify the canonical property in Google Search Console, submit `https://mynextself.app/sitemap.xml`, inspect the homepage and representative tools, and check that the workspace and previews remain noindex. Verify the social card and trailing-slash canonical URLs.
15. Monitor aggregate uptime and release failures without private data. If rollback is required, restore the prior verified Pages deployment or artifact. Preserve the approved origin and existing browser storage keys. Back up first and account for version 2 backups when rolling back to a reader that predates them.

References: [Cloudflare Pages build image and Node overrides](https://developers.cloudflare.com/pages/configuration/build-image/) · [Static serving and 404 behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Web Analytics data collection and beacon endpoints](https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/).
