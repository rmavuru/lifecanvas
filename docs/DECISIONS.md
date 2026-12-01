# Architecture decisions

## ADR 001 · Static build with Vite and React

**Decision.** Use Vite and React with TypeScript for the interactive application. Build standalone search entry pages as static artifacts.

**Reason.** Most work happens in browser APIs and local storage. A static build fits the hosting and maintenance constraints and allows simple testing of production output. Framework-level server rendering would help at greater content scale and remains an option if the acquisition architecture outgrows the current approach.

## ADR 002 · Browser-first persistence

**Decision.** Keep personal records in the browser with IndexedDB and provide portable backups.

**Reason.** Immediate access and low operating cost matter to the initial product. Records stay available across reloads in the same browser origin. User-controlled backups address portability, while browser eviction and device loss remain practical limits.

## ADR 003 · Timestamp-based timing

**Decision.** Derive timer state from wall-clock anchors and persisted duration. Treat rendering ticks as view updates.

**Reason.** Browsers slow or suspend callbacks in background tabs. Storing a clock anchor allows the app to reconcile elapsed time when execution resumes. A large system clock correction may still affect a running timer and belongs in test coverage.

## ADR 004 · Original scene art and synthesized audio

**Decision.** Generate scene art for LifeCanvas and use browser-native procedural audio.

**Reason.** The app can deliver a distinct atmosphere without recurring streaming costs or ambiguous third-party media rights. Procedural sound must still be tested for audible quality, clipping, and performance.
