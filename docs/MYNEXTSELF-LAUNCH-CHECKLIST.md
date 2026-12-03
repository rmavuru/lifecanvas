# MyNextSelf launch checklist

## Pre-deployment

- [x] Retain static hosting, browser-local persistence and storage names.
- [x] Generate Inner Compass assets, public pages and notice routes.
- [x] Record owner approval of the reviewed brand visuals, December 3, 2026 policy date, support retention wording and qualified Indiana terms.
- [x] Verify approval-build quality and all three browser jobs in CI.
- [ ] Confirm trademark clearance and commercial publication rights for generated scenes.
- [ ] Supply and approve legally required operator disclosures and confirm actual support retention practice.
- [ ] Confirm the effective date again if launch slips.

## Initial deployment

- [ ] Authorize merge and the first Cloudflare Pages deployment.
- [ ] After authorization, connect the repository, select the production branch and verify authentication before any protected rehearsal. Keep unrestricted hostnames unavailable until public launch is approved.
- [ ] Review Node 24 build logs and archive the verified artifact.

## Custom domain and DNS

- [ ] Attach the apex domain and verify the generated record.
- [ ] Configure and test the www redirect and DNSSEC.

## HTTPS and security

- [ ] Verify certificate readiness, CSP, framing, cache headers and real 404 responses.

## Production functional testing

- [ ] Verify Focus, backup, sharing, direct deep links and rollback on the release origin.
- [ ] Export from the previous origin and verify imported records before retiring it.

## Mobile testing

- [ ] Check physical iOS and Android devices for audio gestures, safe areas and immersive controls.

## Privacy verification

- [ ] Confirm published policy matches actual provider behavior and approved support practices.
- [ ] Verify local data deletion using a disposable production-origin workspace.

## Analytics verification

- [x] Leave analytics disabled in the release candidate.
- [ ] If approved, verify native analytics fields, consent handling and absence of private payloads.

## SEO verification

- [ ] Verify the canonical property and submit the sitemap.
- [ ] Check public indexability, preview restrictions and social card rendering.

## Owner approval

- [ ] Approve controlled deployment and acceptance results.

## Soft launch

- [ ] Invite a limited group to verify auth-free access, data migration and reporting instructions.

## Public launch

- [ ] Confirm no P0 or P1 release gate remains and authorize announcement.

## Post-launch monitoring

- [ ] Review aggregate uptime, response status and browser issue reports without private content.
