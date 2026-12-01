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
