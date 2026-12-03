import { fillBirthDate } from "./birth-date";
import { readFile } from "node:fs/promises";
import { checkAccessibility } from "./accessibility";
import { expect, test } from "@playwright/test";

test("persists daily priorities and adds milestones to the timeline", async ({
  page,
  browserName,
}, testInfo) => {
  await page.goto("/today/");
  await page
    .getByRole("textbox", { name: "Priority 1", exact: true })
    .fill("Plan the next chapter");
  await expect(
    page.getByRole("region", { name: "Today’s priorities" }),
  ).toHaveAttribute("aria-busy", "false");
  await page.reload();
  await expect(
    page.getByRole("textbox", { name: "Priority 1", exact: true }),
  ).toHaveValue("Plan the next chapter");
  await checkAccessibility(page, browserName);
  await page.screenshot({
    path: testInfo.outputPath("today-desktop.png"),
    fullPage: true,
  });
  await page.getByRole("link", { name: "Life Journey" }).click();
  await expect(page.getByRole("heading", { name: "Your story" })).toBeVisible();
  const editing = page.getByRole("button", {
    name: "Add moment",
  });
  await editing.click();
  await page.getByRole("button", { name: "Milestones", exact: true }).click();
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByLabel("Milestone name").fill("Launch a reading club");
  await page.getByLabel("Milestone date").fill("2090-03-19");
  await page.getByRole("button", { name: "Save milestone" }).click();
  await editing.click();
  await expect(page.getByText("Launch a reading club")).toBeVisible();
});

test("completes daily priorities, sets a focus target and rolls priorities over", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 7, 23, 59, 50) });
  await page.goto("/today/");
  const priority = page.getByRole("textbox", {
    name: "Priority 1",
    exact: true,
  });
  await priority.fill("Write tomorrow’s outline");
  const complete = page.getByRole("checkbox", { name: "Complete priority 1" });
  await complete.check();
  await page.getByRole("button", { name: "Set daily target" }).click();
  await page.getByLabel("Daily target in minutes").fill("45");
  await page.getByRole("button", { name: "Save target" }).click();
  await expect(
    page.getByRole("progressbar", { name: "Daily focus target" }),
  ).toBeVisible();
  await page.reload();
  await expect(complete).toBeChecked();
  await page.clock.fastForward(20_000);
  await expect(complete).not.toBeChecked();
  await expect(priority).toHaveValue("");
  await expect(
    page.getByRole("progressbar", { name: "Daily focus target" }),
  ).toBeVisible();
});

test("logs past work against a goal and starts a linked session", async ({
  page,
  browserName,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 9, 12) });
  await page.goto("/investments/");
  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Read more books");
  await page.getByLabel("Target hours").fill("2");
  await page.getByRole("button", { name: "Create goal" }).click();
  await page
    .getByRole("button", { name: "Log time for Read more books" })
    .click();
  await page.getByLabel("Activity", { exact: true }).fill("Reading");
  await page.getByLabel("Minutes", { exact: true }).fill("30");
  await page.getByLabel("Session date").fill("2026-12-08");
  await page.getByLabel("Session note (optional)").fill("Read on the train");
  await page.getByRole("button", { name: "Save time entry" }).click();
  await expect(page.getByText("Time entry saved.")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("progressbar", { name: "2 hr target" }),
  ).toHaveAttribute("value", "25");
  await expect(page.getByText("A quarter of the way")).toBeVisible();
  await expect(page.getByText("Read on the train")).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Include goal name" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await expect(page.getByText("1 active day", { exact: true })).toBeVisible();
  await checkAccessibility(page, browserName);
  await page
    .getByRole("button", { name: "Start focus for Read more books" })
    .click();
  await expect(page).toHaveURL(/\/focus\//);
  await expect(
    page.getByRole("button", { name: "Start focus", exact: true }),
  ).toBeVisible();
});

test("marks milestones and remembers the grid color", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 7, 12) });
  await page.goto("/visualizer/?view=year");
  await page.getByRole("button", { name: "Add moment" }).click();
  await page.getByRole("button", { name: "Milestones", exact: true }).click();
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByLabel("Milestone name").fill("Reading club");
  await page.getByLabel("Milestone date").fill("2026-12-15");
  await page.getByRole("button", { name: "Save milestone" }).click();
  await page.getByRole("button", { name: "Customize" }).click();
  await page.getByLabel("Grid color").selectOption("indigo");
  await page.getByLabel("Show personal milestones").check();
  await expect(page.locator(".retention-month-days [data-marked]")).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: "Export poster" }).click();
  await expect(page.getByLabel("Include milestone markers")).not.toBeChecked();
  await page.reload();
  await page.getByRole("button", { name: "Customize" }).click();
  await expect(page.getByLabel("Grid color")).toHaveValue("indigo");
  await expect(page.getByLabel("Show personal milestones")).toBeChecked();
  await expect(page.locator(".retention-month-days [data-marked]")).toHaveCount(
    1,
  );
});

test("edits an investment target and persists the new value", async ({
  page,
}) => {
  await page.goto("/investments/");
  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Read widely");
  await page.getByLabel("Target hours").fill("100");
  await page.getByRole("button", { name: "Create goal" }).click();
  await page.getByRole("button", { name: "Edit Read widely" }).click();
  await page.getByLabel("Target hours").fill("125");
  await page.getByRole("button", { name: "Save goal" }).click();
  const progress = page.getByRole("progressbar", { name: "125 hr target" });
  await expect(progress).toBeVisible();
  await page.reload();
  await expect(progress).toBeVisible();
});

test("downloads a planning poster and renders the grid on a dark mobile screen", async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/visualizer/");
  await page.getByRole("button", { name: "My lifetime" }).click();
  await fillBirthDate(page, "1995-06-05");
  await page.getByRole("button", { name: "Customize" }).click();
  const horizon = page.getByLabel("Planning horizon in years");
  await horizon.fill("94");
  await horizon.press("Enter");
  await expect(page.getByText("94 years", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("img", { name: /completed weeks/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Export poster" }).click();
  await page.getByLabel("Image format").selectOption("landscape");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save planning poster" }).click();
  const download = await downloading;
  const png = await readFile(await download.path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(675);

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await checkAccessibility(page, browserName);
  await page.screenshot({
    path: testInfo.outputPath("life-weeks-mobile.png"),
    fullPage: true,
  });
});

test("opens the weeks view directly from its utility page", async ({
  page,
}) => {
  await page.goto("/tools/life-in-weeks-calendar/");
  await page
    .getByRole("link", { name: "Open the life-in-weeks calendar" })
    .click();
  await expect(page.getByRole("group", { name: "Birth date" })).toBeVisible();
});

test("completes and reopens a minute-based goal with the saved list layout", async ({
  page,
}) => {
  await page.goto("/investments/");
  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Practice flash cards");
  await page.getByLabel("Target unit").selectOption("minutes");
  await page.getByLabel("Target minutes").fill("1");
  await page.getByRole("button", { name: "Create goal" }).click();
  await page
    .getByRole("button", { name: "Log time for Practice flash cards" })
    .click();
  await page.getByLabel("Activity", { exact: true }).fill("Practice");
  await page.getByLabel("Minutes", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Save time entry" }).click();
  await expect(page.getByText("1 min beyond target")).toBeVisible();
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await expect(page.getByText("No active goals yet.")).toBeVisible();
  await page.getByRole("button", { name: "List", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "List", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Completed (1)" }).click();
  await expect(
    page.getByRole("heading", { name: "Practice flash cards" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reopen goal" }).click();
  await expect(page.getByText("No completed goals yet.")).toBeVisible();
  await page.getByRole("button", { name: "Active (1)" }).click();
  await expect(page.getByText("1 min beyond target")).toBeVisible();
});
