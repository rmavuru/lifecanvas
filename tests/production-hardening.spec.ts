import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { emptyWorkspace } from "../src/data";

test("clears the workspace and fences out an active session in another tab", async ({
  page,
  context,
}) => {
  await page.goto("/settings/");
  await page.getByLabel("Your name").fill("Delete me");
  await expect(page.getByLabel("Your name")).toHaveValue("Delete me");
  await page.evaluate(() => {
    localStorage.setItem("lifecanvas.goal-view", "list");
    localStorage.setItem("lifecanvas.backup-reminder", "off");
    localStorage.setItem("unrelated-demo", "keep");
  });
  const focus = await context.newPage();
  await focus.clock.install();
  await focus.goto("/focus/?minutes=1");
  await focus.getByRole("button", { name: "Start focus", exact: true }).click();
  await expect(
    focus.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete all local data" }).click();
  await page.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "MyNextSelf data cleared in this browser.",
  );
  await expect(
    focus.getByRole("button", { name: "Pause", exact: true }),
  ).toHaveCount(0);
  await focus.clock.fastForward(70_000);
  await page.reload();
  await expect(page.getByLabel("Your name")).toHaveValue("");
  const state = await page.evaluate(
    () =>
      new Promise<{
        count: number;
        goalView: string | null;
        other: string | null;
      }>((resolve, reject) => {
        const db = indexedDB.open("lifecanvas", 1);
        db.onerror = () => reject(db.error);
        db.onsuccess = () => {
          const access = db.result
            .transaction("workspace")
            .objectStore("workspace")
            .get("current");
          access.onsuccess = () => {
            resolve({
              count: access.result.sessions.length,
              goalView: localStorage.getItem("lifecanvas.goal-view"),
              other: localStorage.getItem("unrelated-demo"),
            });
            db.result.close();
          };
        };
      }),
  );
  expect(state).toEqual({ count: 0, goalView: null, other: "keep" });
});

test("round-trips a large v2 workspace and restores preferences with an idle timer", async ({
  page,
}) => {
  await page.goto("/settings/");
  const workspace = {
    ...emptyWorkspace,
    sessions: Array.from({ length: 10_000 }, (_, index) => ({
      id: String(index),
      durationMs: 60_000,
      completedAt: 1760000000000 + index,
      category: "Writing",
    })),
  };
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        version: 2,
        workspace,
        focus: { mode: "timer", countdown: 12, volume: 34 },
        goalView: "list",
      }),
    ),
  });
  await page.getByRole("button", { name: "Replace workspace" }).click();
  await expect(page.getByRole("status")).toHaveText("Workspace restored.");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const backup = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(backup.version).toBe(2);
  expect(backup.workspace.sessions).toHaveLength(10_000);
  expect(backup.focus).toMatchObject({ countdown: 12, volume: 34 });
  expect(backup.focus.timer).toBeUndefined();
  expect(backup.goalView).toBe("list");
  await input.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        ...backup,
        workspace: emptyWorkspace,
        focus: { volume: 101 },
      }),
    ),
  });
  await expect(page.getByRole("status")).toContainText("Invalid Focus");
  await expect(
    page.getByRole("button", { name: "Replace workspace" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Focus Studio" }).click();
  await expect(page.getByRole("timer")).toHaveText("12:00");
  await expect(
    page.getByRole("button", { name: "Start focus", exact: true }),
  ).toBeVisible();
});

test("a failed storage transaction preserves the saved workspace", async ({
  page,
}) => {
  await page.goto("/settings/");
  await page.getByLabel("Your name").fill("Original profile");
  await page.reload();
  await expect(page.getByLabel("Your name")).toHaveValue("Original profile");
  await page.locator('input[type="file"]').setInputFiles({
    name: "workspace.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ version: 1, workspace: emptyWorkspace }),
    ),
  });
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException(
        "Simulated storage quota exceeded",
        "QuotaExceededError",
      );
    };
  });
  await page.getByRole("button", { name: "Replace workspace" }).click();
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "Your saved workspace was not replaced" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your name")).toHaveValue("Original profile");
});

test("the Settings backup reminder is dismissible and can be disabled", async ({
  page,
}) => {
  await page.goto("/settings/");
  await page.evaluate(() =>
    localStorage.setItem(
      "lifecanvas.backup-reminder",
      String(Date.now() - 31 * 86_400_000),
    ),
  );
  await page.reload();
  await page.getByRole("button", { name: "Dismiss reminder" }).click();
  await expect(
    page.getByRole("button", { name: "Dismiss reminder" }),
  ).toHaveCount(0);
  await page
    .getByRole("checkbox", {
      name: "Show periodic backup reminders in Settings",
    })
    .uncheck();
  await page.reload();
  await expect(
    page.getByRole("checkbox", {
      name: "Show periodic backup reminders in Settings",
    }),
  ).not.toBeChecked();
});
