import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
  addSession,
  emptyWorkspace,
  loadWorkspace,
  parseBackup,
  updateWorkspace,
} from "./data";

describe("workspace backups", () => {
  const backup = { version: 1, workspace: emptyWorkspace };

  it("accepts the current backup format and rejects incompatible versions", () => {
    expect(parseBackup(backup)).toEqual(emptyWorkspace);
    expect(() => parseBackup({ ...backup, version: 2 })).toThrow();
  });

  it("preserves old backups and validates optional Phase 2 preferences", () => {
    const profile = {
      ...emptyWorkspace.profile,
      priorities: ["Read", "Walk", "Plan"],
      completedPriorities: [true, false, false],
      dailyFocusMinutes: 45,
      visualizerPalette: "indigo",
      showVisualizerMilestones: true,
    };
    const manual = {
      id: "manual-time",
      category: "Reading",
      completedAt: 1000,
      durationMs: 60000,
      source: "manual",
    };
    const workspace = { ...emptyWorkspace, profile, sessions: [manual] };
    expect(parseBackup({ version: 1, workspace })).toEqual(workspace);
    expect(parseBackup(backup).profile.completedPriorities).toBeUndefined();
    for (const invalid of [
      { completedPriorities: [true] },
      { dailyFocusMinutes: 721 },
      { visualizerPalette: "unknown" },
    ]) {
      expect(() =>
        parseBackup({
          version: 1,
          workspace: { ...workspace, profile: { ...profile, ...invalid } },
        }),
      ).toThrow();
    }
  });

  it("rejects noncanonical themes, impossible dates, and duplicate ids", () => {
    expect(() =>
      parseBackup({
        ...backup,
        workspace: { ...emptyWorkspace, theme: ["dark"] },
      }),
    ).toThrow();
    const event = {
      id: "one",
      title: "Trip",
      theme: "moss",
      date: "2028-02-29T12:00:00.000Z",
    };
    expect(
      parseBackup({
        ...backup,
        workspace: { ...emptyWorkspace, events: [event] },
      }).events,
    ).toEqual([event]);
    expect(() =>
      parseBackup({
        ...backup,
        workspace: { ...emptyWorkspace, events: [event, event] },
      }),
    ).toThrow();
    expect(() =>
      parseBackup({
        ...backup,
        workspace: {
          ...emptyWorkspace,
          events: [{ ...event, date: "2027-02-29T12:00" }],
        },
      }),
    ).toThrow();
  });
});

describe("IndexedDB integration", () => {
  it("retains concurrent independent writes and deduplicates replayed sessions", async () => {
    const session = {
      id: "recovered",
      category: "Study",
      completedAt: 100000,
      durationMs: 60000,
    };
    await Promise.all([
      updateWorkspace((workspace) => addSession(workspace, session)),
      updateWorkspace((workspace) => ({ ...workspace, theme: "dark" })),
      updateWorkspace((workspace) => addSession(workspace, session)),
    ]);
    expect(await loadWorkspace()).toMatchObject({
      theme: "dark",
      sessions: [session],
    });
    await updateWorkspace(() => emptyWorkspace);
    expect(await loadWorkspace()).toEqual(emptyWorkspace);
  });
});

it("rejects queued writes from a replaced workspace generation", async () => {
  await updateWorkspace(() => emptyWorkspace, undefined, "old");
  await updateWorkspace(() => emptyWorkspace, "old", "new");
  await expect(
    updateWorkspace(
      (workspace) =>
        addSession(workspace, {
          id: "stale",
          completedAt: 1000,
          durationMs: 60_000,
          category: "Deep work",
        }),
      "old",
    ),
  ).rejects.toThrow("workspace changed");
  expect(await loadWorkspace()).toEqual(emptyWorkspace);
});
