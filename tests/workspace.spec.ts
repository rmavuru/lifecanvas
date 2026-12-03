import { fillBirthDate } from "./birth-date";
import { readFile } from "node:fs/promises";
import { checkAccessibility } from "./accessibility";
import { expect, test } from "@playwright/test";

test("recovers a running countdown and records it only once", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/?minutes=1");
  await expect(page.getByRole("timer")).toHaveText("01:00");
  await page
    .getByRole("button", { name: "Session settings", exact: true })
    .click();
  await page.getByLabel("Intention").fill("Read a chapter");
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.clock.fastForward(12000);
  await expect(page.getByRole("button", { name: "Pause" })).toBeHidden();
  await page.getByRole("timer").hover();
  await page.getByRole("button", { name: "Pause" }).click();
  const paused = await page.getByRole("timer").textContent();
  await page.clock.fastForward(15000);
  await expect(page.getByRole("timer")).toHaveText(paused!);
  await page.getByRole("button", { name: "Resume" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.clock.fastForward(60000);
  await page
    .getByRole("button", { name: "Session history", exact: true })
    .click();
  await expect(
    page.getByText("Read a chapter", { exact: true }).last(),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Session history", exact: true })
    .click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Read a chapter" }),
  ).toHaveCount(1);
});

test("links a completed session to an investment and updates Today", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/investments/");
  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Read 100 hours");
  await page.getByLabel("Target hours").fill("100");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(
    page.getByRole("heading", { name: "Read 100 hours" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Focus Studio" }).click();
  await page
    .getByRole("button", { name: "Session settings", exact: true })
    .click();
  await page.getByLabel("Work minutes").fill("1");
  await page
    .getByRole("combobox", { name: "Life Investment", exact: true })
    .selectOption({ label: "Read 100 hours" });
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Start focus" }).click();
  const badge = page.locator(".lc-focus-scene-intention");
  await expect(badge).toHaveText("Read 100 hours");
  await page.clock.fastForward(3100);
  await expect(badge).toBeHidden();
  await page.getByRole("timer").hover();
  await expect(badge).toHaveText("Read 100 hours");
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await page.clock.fastForward(61000);
  await page.getByRole("button", { name: "Export achievement" }).click();
  const achievement = page.getByRole("dialog", { name: "Export achievement" });
  await achievement.getByLabel("Image format").selectOption("story");
  const achievementDownload = page.waitForEvent("download");
  await achievement
    .getByRole("button", { name: "Save achievement card" })
    .click();
  expect((await achievementDownload).suggestedFilename()).toBe(
    "mynextself-card.png",
  );
  await achievement.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("link", { name: "Life Investments" }).click();
  await expect(
    page.getByRole("button", { name: "Save progress card" }),
  ).toHaveCount(0);
});

test("creates, shares and persists a countdown", async ({
  page,
  browserName,
}) => {
  await page.goto("/countdown/?type=vacation");
  await expect(page.getByLabel("Occasion")).toHaveValue("Vacation");
  await expect(page.getByLabel("Color theme")).toHaveValue("ocean");
  await page.getByLabel("Event title").fill("Summer trip");
  await page.getByLabel("Date and time").fill("2030-07-01T09:30");
  await page
    .getByRole("button", { name: "Create countdown", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Summer trip" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Summer trip" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByLabel("Share link")).toHaveCount(0);
  await checkAccessibility(page, browserName);
  await expect(
    page.locator(".lc-countdown-card .lc-countdown-artwork"),
  ).toHaveAttribute("src", "/environments/ocean-escape.webp");
  for (const [format, width, height] of [
    ["square", 1080, 1080],
    ["portrait", 1080, 1350],
    ["landscape", 1200, 675],
  ] as const) {
    await page.getByLabel("Image format").selectOption(format);
    const cardDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download card" }).click();
    const image = await cardDownload;
    expect(image.suggestedFilename()).toBe("mynextself-card.png");
    const png = await readFile(await image.path());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      width,
      height,
    ]);
  }
  await page
    .getByRole("button", { name: "Include event details and copy link" })
    .click();
  const link = await page.getByLabel("Share link").inputValue();
  const recipient = await page.context().browser()!.newPage();
  try {
    await recipient.goto(link);
    await expect(
      recipient.getByRole("heading", { name: "Shared countdown" }),
    ).toBeVisible();
    await expect(
      recipient.getByRole("heading", { name: "Summer trip" }),
    ).toBeVisible();
    await expect(
      recipient.getByText("Vacation", { exact: true }).first(),
    ).toBeVisible();
    await recipient
      .getByRole("button", { name: "Fullscreen", exact: true })
      .click();
    const presentation = recipient.getByRole("dialog", { name: "Summer trip" });
    await expect(presentation).toBeVisible();
    await presentation
      .getByRole("button", { name: "Close fullscreen" })
      .click();
    await expect(presentation).toHaveCount(0);
    await recipient
      .getByRole("button", { name: "Save countdown", exact: true })
      .click();
    await expect(
      recipient.getByRole("heading", { name: "Shared countdown" }),
    ).toHaveCount(0);
    await recipient.reload();
    await expect(
      recipient.getByRole("heading", { name: "Summer trip" }),
    ).toBeVisible();
  } finally {
    await recipient.close();
  }
});

test("exports, deletes and restores local profile data", async ({ page }) => {
  await page.goto("/settings/");
  await page.getByLabel("Your name").fill("Alex");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const path = await (await download).path();
  await page.getByRole("button", { name: "Delete all local data" }).click();
  await page.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "MyNextSelf data cleared in this browser.",
  );
  await expect(page.getByLabel("Your name")).toHaveValue("");
  await page.locator('input[type="file"]').setInputFiles(path!);
  await page.getByRole("button", { name: "Replace workspace" }).click();
  await expect(page.getByRole("status")).toHaveText("Workspace restored.");
  await page.goto("/settings/");
  await expect(page.getByLabel("Your name")).toHaveValue("Alex");
});

test("mobile navigation, layout and core accessibility", async ({
  page,
  browserName,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/focus/");
  await expect(
    page.getByRole("heading", { name: "Focus Studio" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: testInfo.outputPath("focus-mobile.png"),
    fullPage: true,
  });
  await checkAccessibility(page, browserName);
  const quickNav = page.getByRole("navigation", { name: "Quick navigation" });
  await expect(
    quickNav.getByRole("link", { name: "Focus Studio" }),
  ).toHaveAttribute("aria-current", "page");
  await quickNav.getByRole("link", { name: "Today" }).click();
  await expect(quickNav.getByRole("link", { name: "Today" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("button", { name: "More navigation" }).click();
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Focus Studio" }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Life Journey" }).click();
  await expect(
    page.getByRole("heading", { name: "Life Journey" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "My lifetime" }).click();
  await fillBirthDate(page, "1995-06-05");
  await expect(
    page.getByRole("img", { name: /completed weeks/ }),
  ).toBeVisible();
});

test("renders SEO tool pages without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    const result = await page.goto(baseURL + "/tools/");
    expect(result?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /tools/i,
    );
    await page
      .getByRole("link", { name: "Pomodoro timer", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Pomodoro timer", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open a Pomodoro timer" }),
    ).toHaveAttribute("href", "/focus/?mode=pomodoro");
  } finally {
    await page.close();
  }
});

test("desktop and tablet layouts stay usable in light and dark themes", async ({
  page,
  browserName,
}, testInfo) => {
  const pages = [
    "/focus/",
    "/today/",
    "/investments/",
    "/visualizer/",
    "/countdown/",
    "/settings/",
  ];
  for (const width of [1440, 800]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of pages) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        route,
      ).toBeLessThanOrEqual(width);
      if (
        width === 1440 &&
        ["/focus/", "/today/", "/investments/"].includes(route)
      ) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: testInfo.outputPath(route.split("/")[1] + "-desktop.png"),
        });
      }
    }
  }
  await page.getByLabel("Color theme").selectOption("dark");
  await page.getByRole("link", { name: "Focus Studio" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await checkAccessibility(page, browserName);
});
