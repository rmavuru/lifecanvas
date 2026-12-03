# Final prelaunch refinement

## Scope delivered

- **Daily Wisdom** uses a local calendar-day rotation and eighteen original reflections and attributed paraphrases. Religious and tradition-based categories require explicit selection. Favorites, multiple categories, disable and optional scene or clock display use existing local workspace records. Quote cards are generated locally.
- **Environments** retain the cinematic direction. Seven earlier scenes were about 436 pixels wide and were being enlarged to cover a viewport. The new individually generated WebPs are native 1672 × 941. Responsive portrait crops and landscape sizes load one selected scene, with separate gallery thumbnails. Adjustable dimming and a localized gradient maintain timer readability. Existing optional scene motion and reduced-motion behavior remain.
- **Metronome** starts disabled at 60 BPM, supports 30–180 BPM, four synthesized tones and separate volume, and follows the existing master gain and mute. A looping Web Audio sample buffer gives sample-level intervals without a main-thread tick loop. Changing tempo or tone replaces and fades the beat. Real listening comfort remains unverified.
- **Life Map** retains `/visualizer/` and existing data. It adds clearer framing, temporary sample data, an explorable week grid, color-coded dated chapters, personal milestones, existing goal and countdown context, and a Time That Matters projection. A horizon is an editable planning window. Existing year view and poster export remain. Chapter names are local and absent from automatic poster output.

## Life Map research

This review is based on accessible public product pages. It does not claim mobile app or account-only testing.

| Reference                                                                   | Decision                                                                                                                                            |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Life in Weeks](https://lifeweeks.app/)                                     | Use labeled periods and events. Keep Life Map records browser-local.                                                                                |
| [Life Calendar](https://lifecal.me/)                                        | Leave photos, weekly notes, moods and tags outside the feature freeze.                                                                              |
| [Your Life Weekly](https://www.yourlifeweekly.com/)                         | Explain the perspective clearly and preserve posters. Use a chosen horizon and concrete plans for the future.                                       |
| [My Life in Pixels](https://mylifeinpixels.com/)                            | Make weeks explorable by pointer and with a keyboard-accessible slider. Give chapter editing a normal form for mobile and assistive technology.     |
| [Michael Herold’s Life in Weeks](https://michaeljherold.com/life-in-weeks/) | Project time from user-supplied minutes and frequency over a chosen interval. Leave estimates of remaining lifetime experiences out of the feature. |

## Feature freeze and post-launch backlog

Limit subsequent changes to defects, accessibility, performance, and release preparation. After launch, reconsider higher native resolution masters and scene-specific atmospheric effects, optional chapter coloring in downloaded posters, chapter editing directly on the grid, and additional verified wisdom entries. Defer journaling, photo memories, and expansive retrospective or planning features.

## Gates before public launch

- Confirm the approved HTTPS origin, review the final private build, and approve publication and merge separately.
- On physical iOS and Android devices, verify audio interruptions, long-running timers, fullscreen affordances, and input ergonomics. Listen to the four ticks and combined ambient mix through speakers and headphones over a longer session.
- Verify keyboard and screen reader behavior on representative devices and inspect scene clarity at larger screen resolutions. Native 4K masters were unavailable from the chosen generation workflow.
- Confirm publishing rights for generated artwork and smoke-test final-origin metadata, headers, links, and backup instructions.

## Visual and performance verification

All eight scenes were reviewed at 1440 × 900 and 2560 × 1440 desktop and at a 390 × 844 mobile viewport with device pixel ratio 2. The native landscapes render at both desktop widths. Fullscreen at 2560 pixels visibly stretches fine detail, particularly in foliage and distant architecture. The mobile browser selected dedicated portrait crops. Across scenes the measured compressed image sizes were about 292–548 kB on desktop and 46–146 kB on mobile.

In a single cold-start Chromium mobile lab sample with 4× CPU throttling, 85 ms latency and a 200 kB/s download cap, the home screen measured 2.26 s largest contentful paint, 0.021 cumulative layout shift, and 224 KiB transferred. The prior Phase 2 sample was 1.91 s and 199 KiB. There were zero off-origin requests. The added image detail comes with a measurable first-load cost. Automated Axe scans reported no A/AA violations across 28 desktop and mobile scans, including ten checks for newly revised experiences. Device and assistive-technology verification remain launch checks.

The browser suite found a pre-existing goal persistence race during prelaunch CI. Goal creation and editing now wait for the IndexedDB transaction before confirming success, and the form remains available for retry on storage failure.
