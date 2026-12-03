# Phase 2 product review

The baseline is `4abcad3`. The scene-led Focus Studio carries the premium treatment. The other workspace pages retain the editorial typography and their existing routes.

## Experience and release decisions

- The full-bleed Focus scene presents the timer and start action immediately. Compact in-scene drawers keep audio, environments and settings reachable, including during fullscreen. Minimal mode removes workspace navigation. Optional control hiding keeps the timer and pause or exit affordances available.
- Environment favorites, timer typography, scene motion preferences, and the current scene remain device-local. Optional motion respects reduced motion. Sound suggestions only change the mix by explicit action.
- Mobile has bottom navigation for Focus, Today and Goals. More exposes the full workspace. Its panel manages keyboard focus and prevents interaction with covered content.
- Calendar and workspace records use the existing version 1 format. Priority checkmarks, targets, manual session sources, planning preferences and countdown occasions are optional additions. Earlier backups remain importable with their original meaning.
- Social cards use existing generated artwork and three formats. Countdown link sharing preserves its explicit disclosure. Previews use the repository address on exported cards until a canonical public origin is configured.
- Home-screen assets and a manifest enable browser-supported standalone installation. A service worker was deferred to avoid stale or protected preview assets being served by a shared cache. Document Picture-in-Picture was deferred because browser support varies. Minimal and fullscreen presentation cover the core use case.

## Launch blockers

- Approve the production origin, publication, and PR merge separately.
- Check actual iOS and Android devices for screen lock, long-running timers, audio interruptions, home-screen installation, and fullscreen fallbacks. Browser viewport emulation does not reproduce OS behavior.
- Verify keyboard and assistive-technology experiences on physical devices. Audition the procedural mix on headphones and mobile speakers. Automated playback and signal checks do not establish perceived sound quality.
- Confirm commercial image-use approval and verify final-origin headers, canonical metadata, share exports and data transfer instructions. [Asset provenance](ASSETS.md) · [Production readiness](READINESS.md)
