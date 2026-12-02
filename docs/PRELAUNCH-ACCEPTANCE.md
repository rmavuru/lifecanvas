# LifeCanvas pre-launch acceptance

The existing feature branch and draft PR carry the pre-launch changes. The release candidate preserves the LifeCanvas brand, workspace themes, photography and browser-local data model.

## Implementation status

- Implemented and verified — Goal cards have direct edit and confirmed delete controls. Deleting a goal leaves recorded sessions in history. Routine values save on blur or before the goal starts. Valid per-goal durations override the next countdown without changing the workspace default. The grid keeps neighboring cards compact, and the inline export controls have been removed.
- Implemented and verified — The existing application-level Focus controller continues across internal navigation. A focus record retains its captured goal and actual active duration. Starting an independent session clears previous goal context. An early exit displays the actual duration and neutral messaging.
- Implemented and verified — Pomodoro uses the timestamp-based timer and snapshots each cycle's settings. Classic starts at 25 minutes of focus, 5-minute short breaks and a 15-minute final break across four rounds. Breaks start automatically by default. Subsequent focus rounds and cycles wait by default. Actual focus and break time appear separately in the cycle summary. The Playwright cycle recorded two focus rounds and zero breaks.
- Implemented and verified — Birth-date segments accept complete US or ISO date pastes and offer a native calendar. Chapter dates, milestones, session history and Countdown Studio accept validated paste through the existing date controls.
- Implemented and verified — Life Journey posters use the visible year or lifetime interval, with elapsed cells, the current cell and month labels for the year. Milestones, chapter bars and story details are separate opt-ins. The shared card renderer measures wrapped copy and reports a size limit explicitly.
- Already implemented and verified — Time in perspective fills the content area on desktop, tablet and mobile in all six themes. Focus remains mounted across routes. Existing backup and restore still use the original workspace schema. Existing image assets and synthetic audio provenance are unchanged.
- Implemented but requires manual verification — The default metronome volume is higher for new settings. Existing saved levels are retained. Physical-device listening, OS audio interruption, extended background and sleep behavior, and assistive technology walkthroughs remain manual acceptance items.
- Partially implemented — Calendar presentation is provided by the browser and varies by OS. Automated tests cover representative layout and accessibility states. A blind visual parity check of every state on all six themes, physical displays and portrait fullscreen is still outstanding.

## Verification and release readiness

- Production TypeScript and Vite build, ESLint, formatting, 34 Vitest tests four SEO integration tests and all 35 local Chromium journeys passed. GitHub Actions passed quality and the 35 browser journeys in Chromium, Firefox and WebKit on application commit daaa0bf (run 46982452967).
- A real 30-second Chromium countdown completed from another route. Automation observed completion after 30.893 seconds including navigation and recorded one session. Four alert tones spanned 2.67 seconds, and the AudioContext closed.
- The evidence archive contains 21 application screenshots of goals, immersive controls, completion, all Pomodoro phases, Life Journey and mobile Today. The five PNG exports include a long quote, a countdown, a focus achievement and two story posters. Screenshots use synthetic workspace data.
- A Chromium overflow audit checked five routes at seven viewport sizes, including 375 × 812 through 1920 × 1080 and a 1080 × 1920 portrait monitor. No horizontal document overflow was detected.
- Browser audio can suspend with the operating system or require a user gesture after reload. The timer reconciles the expired phase without inventing focus time for unattended intervals. Oversized stories can exceed the image size limit.
- Public release remains subject to owner acceptance of the physical-device, listening and accessibility checks.

## Changed files and commits

- Goals and local navigation — LifeMap.tsx, Retention.tsx, retention.css, main.tsx. Focus and audio — Focus.tsx, focus.css, pomodoro.ts, ambient.ts, metronome.ts. Dates and exports — BirthDateField.tsx, date-entry.ts, SessionHistory.tsx, Countdown.tsx, share.ts. Playwright tests cover the workflows in their existing suites.
- Application commits 4246eb7, c10fda3 and daaa0bf on feature/lifecanvas-mvp. Draft PR #1 remains open.
