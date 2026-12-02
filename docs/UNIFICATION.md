# Release unification

## Baseline

The clean worktree was `/workspace/lifecanvas` on `feature/lifecanvas-mvp` at `9b94a1f`, matching the GitHub feature branch. The prior checkpoint documented the timer/audio teardown, six workspace themes and source evidence for BetterDays. [Baseline cross-browser run](https://github.com/rmavuru/lifecanvas/actions/runs/46921114698)

The old timer duration inputs lived in Session settings and accepted whole minutes. Focus Studio already had a shared navigation list, but focus-specific CSS turned it into a fixed green horizontal bar. The chime had at most 0.54 seconds of scheduled tone. Chapters were drawn by the life-in-weeks canvas and were absent from the year grid. The visible calendar therefore reflected milestone dots but gave no visual result for a new year chapter. Investment history initially showed ten rows, and the expanded lists in Investments and Focus could render the whole history.

## Implementation

- The focus timer face opens an hours, minutes and seconds editor when idle. The range is one second through three hours. Countdown duration persists separately from advanced Pomodoro preferences, and the previous work duration provides a compatibility default. Paused sessions retain their elapsed time until resumed or reset.
- Focus uses the same themed desktop sidebar and mobile menu as the other workspace areas. Desktop Focus starts with the icon rail. Minimal and fullscreen remain immersive.
- The four-note completion pattern schedules 2.67 seconds of overlapping tones. The previous lifecycle still stops native looping audio and fades before the alert. Preview uses a separate, explicitly activated graph. Completion volume zero or master mute suppresses the alert. Starting another playback or leaving the view closes a retiring graph.
- Today opens with wisdom and priorities, keeps a small live clock and weekly view, and only shows upcoming countdowns when present. Greeting personalization is in Settings. Achievement format settings are inside the export dialog.
- Goals use name and target hours, with contextual options and an optional annual routine estimate. The main calculator card is gone.
- Both history entry points use one component. Five recent rows link to a 25-row page, with date, goal and activity filters, editing, and confirmation before deleting. Existing IndexedDB data remains the source of truth for totals, graphs and exports.
- Life Journey opens on the year calendar and can switch to the lifetime view. Chapter bars leave day/week status and milestone shape visible. Overlapping chapters prefer the latest start. The story lists chapters and milestones together. Type-specific forms are available from Add moment. Export and customization use compact disclosure panels. Posters keep sensitive labels private and exclude milestone markers unless requested. Story format is available alongside portrait, square and landscape.
- First Light has a staged standalone app icon. The live brand and preview URL remain LifeCanvas. [Brand research](BRAND-REVIEW.md)

## Evidence and pending checks

- A Chromium stream capture of the preview at default volume measured 2.55 seconds of contiguous signal above −50 dBFS using 10 ms RMS windows. Peak was −17.7 dBFS. This measures the rendered signal before physical speakers or headphones.
- Regression fixtures exercise the owner's 91-day Work chapter, December 1 milestone, a leap-year boundary, overlapping chapters, and stored histories of 100, 1,000 and 10,000 records. Fixtures are isolated from real profiles.
- Current limitations include physical mobile sleep and audio interruption behavior, subjective sound quality, native 4K scene assets, and screen reader walkthroughs. Existing native 1672 × 941 scenes and responsive variants were retained. System restrictions can delay or suppress sound and notifications.
- Keep public launch, name migration, additional spending and PR merge subject to owner approval. See the checkpoint for exact final test results and preview delivery.
