# Progress log

## Milestone 0 · Foundation

- Started from the README-only repository and added the product, design, architecture, release, and growth records, together with CI and the prioritized backlog.
- Chose a static Vite, React, and TypeScript app. It needs one static host, can publish crawlable utilities, and keeps workspace records in IndexedDB.
- Verified a clean `npm ci`, the production build, formatting, lint, and the lockfile audit. The audit reported zero known vulnerabilities at the time of the check.

## Milestone 1 · Focus Studio

- Delivered countdown, Pomodoro, stopwatch, and clock modes with custom intentions, activity presets and categories, linked goals, history, completion notifications, fullscreen, and minimal controls.
- Used persisted wall-clock timestamps to recover running timers after reload. Completed sessions are queued until IndexedDB confirms the write and credited once by session ID.
- Included eight generated WebP scenes, six generated audio layers, independent levels and presets, master volume, and mute. Playwright exercised native audio start and stop, fullscreen, the full work and break cycle, stopwatch logging, and reload recovery.

## Milestone 2 · Daily Dashboard, Life Investments, and Life Visualizer

- Today shows local time, intentional time, three priorities, upcoming milestones, and day, week, and year progress. Investments links sessions to goals and aggregates effort and consistency. The Visualizer offers year and life views, configurable planning assumptions, age, and a milestone timeline.
- Browser journeys covered completing a linked session while on Today, creating and editing a goal, keeping priorities and milestones after reload, and generating a life-weeks poster.
- Calendar tests ran under `TZ=America/New_York` to cover civil dates, leap days, and daylight saving behavior.

## Milestone 3 · Countdown, sharing, and discovery

- Delivered saved countdowns with themes and consent-based sharing. Links keep explicitly selected event details in the fragment. Recipients can preview and save a shared event.
- Added local PNG exports for daily achievements, focus sessions, investment progress, visualizations, and countdowns. Environment links include the selected scene.
- Added a crawlable directory and 16 standalone utility landing pages based on [search intent research](SEARCH-RESEARCH.md). Verified an example-origin build emitted 18 indexed URLs, each with the expected canonical, Open Graph URL, and valid internal destinations. Preview builds suppress indexing. A browser with JavaScript disabled loaded the directory and Pomodoro landing page.

## Milestone 4 · Release verification

- `TZ=America/New_York npm test` passed 17 tests across timer, calendar, countdown, backup validation, and IndexedDB behavior. The optimized app passed all 12 journeys in local Chromium and in the Firefox and WebKit CI jobs. The same tests cover each engine. Axe scans run in Chromium because the Firefox runner crashed inside Axe.
- Reviewed actual Chromium screenshots at 390 px and 1440 px. Layout checks covered the six workspace routes at 320 px, 800 px and 1440 px. A separate 320 px keyboard check verified the skip link and timer start and pause with reduced motion enabled. Axe WCAG A/AA scans covered Focus in both themes and the dark mobile life-weeks view.
- Reviewed shared links, backup validation, session replay, local data privacy, WebP and font provenance, and response headers for a compatible static host.
- Split secondary routes into on-demand bundles and resized scene images. In two local 390 px Chromium samples with 4× CPU slowdown, 1.6 Mbps downstream and 85 ms added latency, transfer fell from 716 to 263 KiB and LCP from 4.89 to 2.05 seconds. CLS was 0.001 in both samples. The final page made zero off-origin requests.
- Continue with the remaining release gates in the [readiness report](READINESS.md). Public deployment requires owner approval.

## Release follow-up

- Added `npm run test:seo` to CI. Three integration tests generate isolated production and preview artifacts and cover metadata, all 18 sitemap entries, internal link destinations, and invalid origins.

## Independent product review

- Reviewed eight surfaces at desktop and mobile widths and captured 16 screenshots. Added direct settings and sound access, nearby audio status, countdown save focus, and better search landing handoffs.
- Reviewed asset provenance and competitor documentation. Findings, a free hosting estimate, and the launch checklist are in [the evaluation](EVALUATION.md).

## Phase 2 · Premium consumer experience

- The owner brief and the independent review at `4abcad3` define the baseline. The [Phase 2 backlog](PHASE-2-BACKLOG.md) records existing functionality, the intended changes, and what to verify.
- The owner-only preview and existing draft PR are the continuity points for review. See the Phase 2 delivery report for verified implementation, evidence, remaining items, and current launch gates.

## Final prelaunch refinements

Added local Daily Wisdom, an opt-in Web Audio metronome, individually generated responsive scene replacements, and Life Map. Further product features are frozen in favor of release preparation. See [the review and post-launch backlog](PRELAUNCH.md).
