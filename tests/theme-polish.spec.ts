import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { workspaceThemes } from "../src/data";

const namedThemes = workspaceThemes.filter(([key]) => key !== "system");

test("applies each workspace theme across routes and immersive controls", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/settings/");
  const routes = [
    "/today/",
    "/focus/",
    "/investments/",
    "/visualizer/",
    "/countdown/",
  ];
  const colors = new Set<string>();
  for (const [key] of namedThemes) {
    await page.getByLabel("Color theme").selectOption(key);
    await expect(page.locator("html")).toHaveAttribute("data-theme", key);
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", key);
      if (route === "/focus/") {
        const selected = page.locator(
          ".lc-focus-modes button[aria-pressed=true]",
        );
        await expect(selected).toBeVisible();
        colors.add(
          await selected.evaluate(
            (button) => getComputedStyle(button).backgroundColor,
          ),
        );
        await page.getByRole("button", { name: "Minimal timer mode" }).click();
        await expect(page.getByRole("timer")).toBeVisible();
        await page
          .getByRole("button", { name: "Show all timer controls" })
          .click();
        await page.getByRole("button", { name: "Enter fullscreen" }).click();
        await expect(
          page.getByRole("button", { name: "Exit fullscreen" }),
        ).toBeVisible();
        await page.getByRole("button", { name: "Exit fullscreen" }).click();
      }
    }
    await page.goto("/settings/");
    await expect(page.getByLabel("Color theme")).toHaveValue(key);
  }
  expect(colors.size).toBe(6);
  await page.reload();
  await expect(page.getByLabel("Color theme")).toHaveValue("mono");
});

test("imports legacy themed records and preserves them in backup v2", async ({
  page,
}) => {
  const timestamp = Date.UTC(2026, 11, 1, 12);
  const backup = {
    version: 1,
    workspace: {
      theme: "lavender",
      profile: {
        name: "Alex",
        priorities: ["Read", "", ""],
        birthDate: "1994-05-18",
        horizonYears: 85,
        dailyFocusMinutes: 45,
        wisdom: {
          enabled: true,
          inFocus: false,
          categories: ["stoic"],
          favorites: [],
        },
        lifeChapters: [
          {
            id: "chapter",
            title: "Work",
            color: "jade",
            start: "2026-09-01",
            end: "2026-11-30",
          },
        ],
        milestones: [
          {
            id: "moment",
            title: "Completed the first project",
            date: "2026-12-01",
          },
        ],
      },
      goals: [
        {
          id: "goal",
          title: "Learn Spanish",
          targetHours: 100,
          createdAt: timestamp,
        },
      ],
      sessions: [
        {
          id: "session",
          goalId: "goal",
          category: "Spanish",
          durationMs: 1800000,
          completedAt: timestamp,
        },
      ],
      events: [],
    },
  };
  await page.goto("/settings/");
  await page.locator('input[type="file"]').setInputFiles({
    name: "workspace.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.getByRole("button", { name: "Replace workspace" }).click();
  await expect(page.getByRole("status")).toHaveText("Workspace restored.");
  await expect(page.getByLabel("Color theme")).toHaveValue("lavender");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const exported = JSON.parse(
    await readFile((await (await pending).path())!, "utf8"),
  );
  expect(exported.version).toBe(2);
  expect(exported.workspace).toEqual(backup.workspace);
  await page.goto("/investments/");
  await expect(
    page.getByRole("heading", { name: "Learn Spanish" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Recent sessions" })
      .getByText("Spanish", { exact: true }),
  ).toBeVisible();
  await page.goto("/visualizer/");
  await expect(page.getByText("Work", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Chapters and milestones" })
      .getByText("Completed the first project", { exact: true }),
  ).toBeVisible();
});
