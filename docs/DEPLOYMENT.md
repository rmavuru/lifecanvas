# Deployment

Deploy the static output only after owner approval. The initial app needs a static host with HTTPS. Local records are tied to the host origin, so changing domains affects access to existing records. Provide export/import instructions if moving origins.

## Prepare the release

1. Install from the lockfile and run the repository build and verification scripts in a clean environment.
2. Build with `SITE_URL=https://your-approved-domain.example npm run build`. Confirm that canonical URLs, sitemap entries, and social previews point to HTTPS URLs on that domain.
3. Publish the contents of `dist/` to the chosen host after approval. Serve generated pages and assets directly. If the host needs a route fallback, preserve real static page responses and configure fallback only for client-side app routes.
4. Serve hashed assets with long-lived immutable caching and HTML with revalidation. Use the included `public/_headers` on compatible hosts or configure equivalent headers. Configure HTTPS and review HTTPS redirection and response headers for framing, MIME sniffing, referrers, and content restrictions. Confirm policies permit the browser APIs and asset URLs in use.
5. Run a production smoke test for main navigation, a complete focus session, audio, backup, a copied countdown link, direct entry to standalone search pages, sitemap, and social metadata.
6. Keep the previous build available for rollback. Verify data compatibility before rolling back a schema change.

## Operational limits

A static host does not back up browser data. Background timer cues depend on platform scheduling and permissions. Review the [production readiness report](READINESS.md) before requesting publication.

## Cloudflare Pages release rehearsal

- Use Node 24 and `npm ci`. Run `SITE_URL=https://<approved-host> npm run build` and deploy only the verified `dist/` artifact. Keep pre-production builds with `SITE_URL` unset. Confirm direct status 200 for real routes and 404 for an unknown path. The top-level `404.html` allows Pages to serve 404s without its default SPA fallback. Avoid a broad status-200 rewrite.
- Verify apex DNS and alternate-host redirects, managed certificates and HTTPS, then review HSTS at the edge before enabling it. Confirm CSP on the actual host, including same-origin assets, Web Audio and Canvas, and inspect the generated JSON-LD with search tooling. Keep immutable cache only on hashed assets. Check revalidation of HTML, the manifest and unversioned assets.
- Keep the previous verified artifact and host configuration. Roll back via Pages or redeploy the prior artifact, then verify metadata, headers and data compatibility. An older reader may reject backup v2, so retain the current export path and original backups during rollback.
- After approval and launch, verify the canonical property in Search Console, submit the generated sitemap, inspect root and representative tool URLs, review private route exclusions and check Open Graph image retrieval and canonical redirects.

## Origin migration

Export from the existing preview before any DNS or routing change. Keep the preview accessible and preserve the original data. On the final HTTPS origin, import the JSON in Settings and compare the profile, goal routines, sessions, chapters, milestones, saved countdowns, theme and supported Focus preferences. Export a fresh copy from the final origin and only consider retirement after owner verification. Keep the same IndexedDB and localStorage identifiers through a future name change.

## Monitoring and recurring checks

Start with a static uptime check for the homepage, a known utility and a known 404 path, then a deploy smoke check for canonical URLs, cache and security headers. Use aggregate status and latency. Do not log request fragments or queries, birth dates, user content, backup files or workspace records. Keep retention minimal and add monitoring only after owner approval. Review lockfile audit and repository secret-scan results before each release and on a recurring schedule. Follow reviewed upstream updates to immutable CI references.
