# Architecture

LifeCanvas is a static React and TypeScript application built with Vite. Static delivery keeps deployment independent of databases and application servers. Each public acquisition page should contain crawlable content and route into a relevant utility.

## State and persistence

IndexedDB stores personal records on the current browser origin. The domain includes focus sessions, goals, daily priorities, milestones, countdowns, and theme. Focus settings, the current timer and pending session writes use localStorage to recover quickly after refresh. Workspace backups include the IndexedDB records. Timer state records wall-clock timing so the view can derive elapsed or remaining time after a delayed callback. Local persistence must recover on refresh and surface storage errors.

Credit completed sessions by stable ID so repeated completion callbacks cannot add time twice. Aggregate durations as numeric values and round only for display. Derive period boundaries in the user's local calendar. Compare calendar dates by calendar units across daylight saving changes.

Use explicit export schemas. Parse, validate and check compatibility before import changes existing data. Clearing local data should require an intentional action. Document failure modes from quota, browser eviction, privacy modes, and changing hostnames.

## Browser boundaries

- Fullscreen and Web Audio depend on user gestures and browser support.
- Background callbacks may be delayed, especially on locked mobile screens. A timestamp preserves elapsed-time calculations even if the completion cue cannot fire immediately.
- System notifications require permission and may depend on platform or browser policy.
- Client-generated image cards and configuration links need no sharing service. Treat all imported and URL-supplied data as untrusted. Validate schema and bounds before display or persistence.

## Evolution

Keep storage and time calculations independent from view components. Future synchronization needs its own identity, conflict-resolution rules, and migration plan. Future entitlement checks need a clear source of truth before payments are introduced.
