# Production readiness

LifeCanvas is ready for owner review as a static MVP. Public deployment requires the owner's approval and chosen origin.

| Area                      | Verified in this workspace                                                                                                                                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build and dependencies    | Clean lockfile installation, production build, type checking, lint, formatting, and zero known npm audit findings at check time.                                                                                                                                           |
| Automated coverage        | 17 unit and IndexedDB integration tests and three SEO artifact tests. 12 end-to-end journeys in Chromium, Firefox, and WebKit.                                                                                                                                             |
| Functional review         | Timer pause and reload recovery, linked goal credit and deduplication, native audio controls, fullscreen, milestones and priorities, sharing, PNG export, workspace import and deletion.                                                                                   |
| Accessibility and visuals | Chromium screenshot review at desktop and mobile widths. Viewport checks at 320, 390, 800, and 1440 px. Chromium keyboard checks for the skip link and timer controls. Automated WCAG A/AA scans for Focus Studio in light and dark themes and the dark mobile visualizer. |
| Security and privacy      | Validated shared settings, required explicit inclusion of event details, bounded and versioned workspace imports, local persistence, and a static-host response header template.                                                                                           |
| Discovery                 | 16 standalone tools plus the directory and home. Example-origin metadata, 18 sitemap entries, and internal destinations verified.                                                                                                                                          |
| Performance               | A throttled 390 px Chromium sample on the optimized build measured 2.05 s LCP, 0.001 CLS, and 263 KiB transferred, with no off-origin requests.                                                                                                                            |
| Asset provenance          | Original generated scenes and derivatives, a locally generated brand and preview card, procedural audio, and locally served fonts with bundled OFL notices. See the [manifest](ASSETS.md).                                                                                 |

## Remaining launch gates

- Approve production publication and the public HTTPS origin. Build with `SITE_URL`, then verify the actual host's headers, social previews, robots rules, sitemap, caching, and rollback. See [Deployment](DEPLOYMENT.md).
- Verify iOS and Android device behavior for fullscreen, audio, backgrounding, and locked-screen recovery. Browsers can delay completion cues until the page resumes, even though the elapsed time recovers.
- Complete manual keyboard, zoom, and assistive-technology review. The automated scans cover selected routes and do not certify conformance.
- Retest performance with a deployed HTTPS origin and observe real-user Core Web Vitals after approval. The workspace measurement is a local lab sample.
- Review commercial distribution terms for generated imagery if required by the publishing entity. No third-party source photos or streaming audio were included.
- Search and revenue outcomes remain unmeasured. Ads, payments, accounts, and cloud synchronization require separate implementation and approval.
