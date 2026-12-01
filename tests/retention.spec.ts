import { readFile } from "node:fs/promises";
import { checkAccessibility } from "./accessibility";
import { expect, test } from "@playwright/test";

test("persists daily priorities and adds milestones to the timeline", async ({
  page,
}, testInfo) => {
  await page.goto("/today/");
  await page.getByLabel("Priority 1").fill("Plan the next chapter");
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByLabel("Milestone name").fill("Launch a reading club");
  await page.getByLabel("Milestone date").fill("2090-03-19");
  await page.getByRole("button", { name: "Save milestone" }).click();
  await expect(page.getByText("Launch a reading club")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Priority 1")).toHaveValue(
    "Plan the next chapter",
  );
  await expect(page.getByText("Launch a reading club")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("today-desktop.png"),
    fullPage: true,
  });
  await page.getByRole("link", { name: "Life Visualizer" }).click();
  await expect(
    page.getByRole("heading", { name: "Milestone timeline" }),
  ).toBeVisible();
  await expect(page.getByText("Launch a reading club")).toBeVisible();
});

test("edits an investment target and persists the new value", async ({
  page,
}) => {
  await page.goto("/investments/");
  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Read widely");
  await page.getByLabel("Target hours").fill("100");
  await page.getByRole("button", { name: "Save goal" }).click();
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
  await page.getByRole("button", { name: "Life in weeks" }).click();
  await page.getByLabel("Birth date").fill("1995-06-05");
  const horizon = page.getByLabel("Planning horizon in years");
  await horizon.fill("94");
  await horizon.press("Enter");
  await expect(page.getByText("94 years", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("img", { name: /completed weeks/ }),
  ).toBeVisible();

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save planning poster" }).click();
  const download = await downloading;
  const png = await readFile(await download.path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBeGreaterThan(400);
  expect(png.readUInt32BE(20)).toBeGreaterThan(300);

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
  await expect(page.getByLabel("Birth date")).toBeVisible();
});
