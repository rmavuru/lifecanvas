# Working on LifeCanvas

LifeCanvas helps people connect intentional time today with progress toward goals they choose. Keep the first session usable without registration. Follow the [product vision](docs/VISION.md) and [acceptance criteria](docs/ACCEPTANCE.md).

## Development

- Use TypeScript for application code and keep timer, calendar, data validation, and export logic testable independently of UI state.
- Reuse the shared timer engine for activity presets. Use persisted timestamps to recover from background throttling and reload.
- Keep personal data in the browser. Preserve existing supported data when changing schemas and validate imports before replacing stored records.
- Preserve keyboard access, visible focus, responsive layouts, and reduced-motion support.
- Record visual and audio asset provenance in the [manifest](docs/ASSETS.md) before adding an asset.
- Run the relevant checks in the [README](README.md). Record commands and observed results in [the progress log](docs/PROGRESS.md).
- Use coherent feature branches and commits. Keep production deployment, costs, paid infrastructure, and access changes subject to owner approval.

Start follow-up work from the [roadmap and prioritized backlog](docs/ROADMAP.md). Capture durable technical tradeoffs in [architecture decisions](docs/DECISIONS.md).

## Phase 2 · Premium consumer experience

- Start from the [prioritized backlog](docs/PHASE-2-BACKLOG.md) and compare ideas against the [baseline review](docs/EVALUATION.md). Improve the existing implementation in place and deliver Priority 0 before adding retention scope.
- Keep the scene and one-action Start central to Focus Studio. Preserve access to timer and exit controls across immersive modes, with keyboard, reduced-motion, and mobile support.
- Preserve browser-local data and compatibility with existing workspace backups, Focus preferences, shared links, and session history. Verify schema changes with earlier records.
- Run the existing verification suites and add focused regression tests for new behavior. Compare screenshots of actual desktop and mobile builds. Record observed results, any unverified cases, and audio listening limitations.
- Use the existing draft pull request and the owner-only preview. Public deployment, PR merge, spending, paid services, and access changes require explicit owner approval.

## Prelaunch feature freeze

The [prelaunch review](docs/PRELAUNCH.md) defines the feature freeze and post-launch backlog. Limit work to release verification, fixes, accessibility and performance until launch. Keep source attribution with Daily Wisdom, preserve religious opt-in, and record true native scene dimensions and provenance.
