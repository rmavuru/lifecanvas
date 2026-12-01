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
