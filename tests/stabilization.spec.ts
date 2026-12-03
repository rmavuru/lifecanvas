import { expect, test } from "@playwright/test";
import { emptyWorkspace } from "../src/data";

test("goal routines persist separately and load a ready countdown with actual time credit", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/settings/");
  const goals = ["Launch", "Spanish", "Reading"].map((title, index) => ({
    title,
    id: String(index),
    createdAt: 1760000000000,
    targetHours: 5,
    ...(index === 1 ? { routine: { minutes: 45, sessionsPerWeek: 3 } } : {}),
  }));
  await page.locator('input[type="file"]').setInputFiles({
    name: "workspace.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ version: 1, workspace: { ...emptyWorkspace, goals } }),
    ),
  });
  await page.getByRole("button", { name: "Replace workspace" }).click();
  await expect(page.getByText("Workspace restored.")).toBeVisible();
  await page.goto("/investments/");
  const launch = page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: "Launch", exact: true }),
  });
  await launch.getByText("Plan my routine", { exact: true }).click();
  await launch.getByLabel("Minutes per session").fill("10");
  await launch
    .getByRole("button", { name: "Start 10-minute focus for Launch" })
    .click();
  await expect(page.getByRole("timer")).toHaveText("10:00");
  await page.getByRole("link", { name: "Life Investments" }).click();
  await launch.getByText("Plan my routine", { exact: true }).click();
  await launch.getByLabel("Minutes per session").fill("30");
  await launch.getByLabel("Minutes per session").press("Tab");
  await launch.getByLabel("Sessions per week").press("Tab");
  await expect(launch.getByText(/2 hr 30 min per week.*2 weeks/)).toBeVisible();
  await expect(
    launch.getByRole("button", { name: "Start 30-minute focus for Launch" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start 30-minute focus for Launch" })
    .click();
  await expect(page.getByRole("timer")).toHaveText("30:00");
  await expect(
    page.getByRole("button", { name: "Start focus", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "5 min", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("05:00");
  await page.getByRole("button", { name: "Start focus", exact: true }).click();
  await page.clock.fastForward(60_000);
  await page.mouse.move(300, 150);
  await page.getByRole("button", { name: "End session", exact: true }).click();
  await expect(page.getByText("Session ended", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Life Investments" }).click();
  const history = page.getByRole("region", { name: "Recent sessions" });
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await expect(history.getByText(/Launch/)).toBeVisible();
  await expect(history.getByText("01:00", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start 30-minute focus for Launch" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start 45-minute focus for Spanish" })
    .click();
  await expect(page.getByRole("timer")).toHaveText("45:00");
  await page.getByRole("link", { name: "Life Investments" }).click();
  await page.getByRole("button", { name: "Start focus for Reading" }).click();
  await expect(page.getByRole("timer")).toHaveText("25:00");
  await page.getByRole("link", { name: "Today" }).click();
  await page
    .getByRole("button", { name: "Start focusing", exact: true })
    .click();
  await page.getByRole("button", { name: "Start focus", exact: true }).click();
  await page.clock.fastForward(23_000);
  await page.mouse.move(301, 150);
  await page.getByRole("button", { name: "End session", exact: true }).click();
  await expect(page.getByText(/You focused for 23 seconds/)).toBeVisible();
  await page.getByRole("link", { name: "Life Investments" }).click();
  await expect(history.getByRole("listitem")).toHaveCount(2);
  await expect(history.getByText("00:23", { exact: true })).toBeVisible();
  await expect(history.getByText(/Reading/)).toHaveCount(0);
});

test("birth date uses complete civil dates and rejects impossible or future entries", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 2, 12) });
  await page.goto("/visualizer/?view=weeks");
  const group = page.getByRole("group", { name: "Birth date" });
  await group.getByRole("button", { name: "Enter date manually" }).click();
  const fill = async (month: string, day: string, year: string) => {
    await group.getByLabel("Month", { exact: true }).fill(month);
    await group.getByLabel("Day", { exact: true }).fill(day);
    await group.getByLabel("Year", { exact: true }).fill(year);
  };
  const save = group.getByRole("button", { name: "Save birth date" });
  await fill("12", "12", "199");
  await expect(group.getByLabel("Year", { exact: true })).toHaveValue("199");
  await group.getByLabel("Year", { exact: true }).fill("1990");
  await save.click();
  await expect(
    page.getByRole("img", { name: /completed weeks/ }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Customize" }).click();
  await group.getByRole("button", { name: "Enter date manually" }).click();
  await expect(group.getByLabel("Year", { exact: true })).toHaveValue("1990");
  await expect(group.getByLabel("Month", { exact: true })).toHaveValue("12");
  await expect(group.getByLabel("Day", { exact: true })).toHaveValue("12");
  await fill("2", "29", "1990");
  await save.click();
  await expect(group.getByRole("alert")).toContainText("Enter a valid date");
  await fill("12", "3", "2026");
  await save.click();
  await expect(group.getByRole("alert")).toContainText("Enter a valid date");
  await fill("2", "29", "2000");
  await save.click();
  await group.getByRole("button", { name: "Use calendar" }).click();
  await expect(group.getByLabel("Calendar year")).toHaveValue("2000");
  await expect(group.getByRole("alert")).toHaveCount(0);
  await expect(save).toBeDisabled();
});

test("Time in perspective fills the card across widths and themes", async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const theme of ["light", "dark", "ocean", "lavender", "earth", "mono"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/settings/");
    await page.getByLabel("Color theme").selectOption(theme);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.getByRole("link", { name: "Today", exact: true }).click();
    await page.getByText("Time in perspective", { exact: true }).click();
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const measurements = await page
        .locator(".today-perspective")
        .evaluate((card) => {
          const css = getComputedStyle(card);
          const inner =
            card.clientWidth -
            parseFloat(css.paddingLeft) -
            parseFloat(css.paddingRight);
          return {
            inner,
            tracks: [...card.querySelectorAll("progress")].map(
              (bar) => bar.getBoundingClientRect().width,
            ),
            overflow: document.documentElement.scrollWidth > innerWidth,
          };
        });
      expect(measurements.overflow).toBe(false);
      expect(measurements.tracks).toHaveLength(3);
      for (const width of measurements.tracks)
        expect(Math.abs(width - measurements.inner)).toBeLessThan(1.5);
    }
  }
});

test("downloads the complete reported Daily Wisdom quote and attribution", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const drawn: string[] = [];
    Object.defineProperty(window, "exportedCardText", { value: drawn });
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (
      text,
      x,
      y,
      maxWidth,
    ) {
      drawn.push(text);
      if (maxWidth === undefined) fillText.call(this, text, x, y);
      else fillText.call(this, text, x, y, maxWidth);
    };
  });
  await page.clock.install({ time: new Date(2020, 0, 2, 12) });
  await page.goto("/settings/");
  const workspace = {
    ...emptyWorkspace,
    profile: {
      ...emptyWorkspace.profile,
      wisdom: {
        enabled: true,
        inFocus: false,
        categories: ["life"],
        favorites: [],
      },
    },
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: "workspace.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, workspace })),
  });
  await page.getByRole("button", { name: "Replace workspace" }).click();
  await expect(page.getByText("Workspace restored.")).toBeVisible();
  await page.goto("/today/");
  const quote = "Let something ordinary be enough to make today memorable.";
  await expect(page.getByText(quote, { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download quote card" }).click();
  expect((await download).suggestedFilename()).toBe("lifecanvas-card.png");
  const text = await page.evaluate(() =>
    (window as Window & { exportedCardText?: string[] }).exportedCardText?.join(
      " ",
    ),
  );
  expect(text?.replace(/\s+/g, " ")).toContain(quote);
  expect(text).toContain("Original LifeCanvas reflection");
  expect(text).not.toContain("…");
});
