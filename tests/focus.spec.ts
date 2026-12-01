import { expect, test } from "@playwright/test";

test("runs a Pomodoro break and saves a stopwatch session with a custom category", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/?mode=pomodoro&minutes=1");
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("01:00");

  await page.getByLabel("Break minutes").fill("1");
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.clock.fastForward(61_000);
  await expect(
    page.getByRole("button", { name: "Prepare break" }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Deep work" }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Prepare break" }).click();
  await expect(timer).toHaveText("01:00");

  await page.getByRole("button", { name: "Start break" }).click();
  await page.clock.fastForward(61_000);
  await expect(
    page.getByRole("button", { name: "Prepare work" }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Deep work" }),
  ).toHaveCount(1);

  await page.getByRole("button", { name: "Stopwatch", exact: true }).click();
  await page.getByLabel("Add category", { exact: true }).fill("Drawing");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Category", exact: true }),
  ).toHaveValue("Drawing");
  await page.getByRole("button", { name: "Start stopwatch" }).click();
  await page.clock.fastForward(10_000);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(timer).toHaveText("00:10");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Drawing" }),
  ).toContainText("00:10");
});

test("starts native ambient audio and controls the scene presentation", async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => {
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = async function () {
      await resume.call(this);
      document.documentElement.dataset.audioState = this.state;
    };
    const suspend = AudioContext.prototype.suspend;
    AudioContext.prototype.suspend = async function () {
      await suspend.call(this);
      document.documentElement.dataset.audioState = this.state;
    };
  });
  await page.goto("/focus/?environment=ocean-escape&sound=ocean");
  await expect(
    page.getByRole("button", { name: /Ocean Escape/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Play audio" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-audio-state",
    "running",
  );
  await page.getByRole("button", { name: "Ocean hush" }).click();
  await expect(page.getByRole("slider", { name: "Brown noise" })).toHaveValue(
    "24",
  );
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Unmute", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Stop audio" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-audio-state",
    "suspended",
  );

  await page.getByRole("button", { name: "Minimal timer mode" }).click();
  await expect(page.getByRole("group", { name: "Timer mode" })).toBeHidden();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: "Show all timer controls" }).click();
  await expect(page.getByRole("group", { name: "Timer mode" })).toBeVisible();

  if (
    browserName === "chromium" &&
    (await page.evaluate(() => document.fullscreenEnabled))
  ) {
    await page.getByRole("button", { name: "Enter fullscreen" }).click();
    await expect(
      page.getByRole("button", { name: "Exit fullscreen" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Exit fullscreen" }).click();
    await expect(
      page.getByRole("button", { name: "Enter fullscreen" }),
    ).toBeVisible();
  }
});

test("surfaces Focus settings and opens the mixer from its utility page", async ({
  page,
}) => {
  await page.goto("/focus/");
  await page.getByRole("button", { name: "Session settings" }).click();
  await expect(
    page.getByRole("heading", { name: "Session settings" }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Ambient sounds", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Ambient sounds" }),
  ).toBeFocused();
  await page.goto("/tools/ambient-sound-mixer/");
  await page.getByRole("link", { name: "Open the sound mixer" }).click();
  await expect(
    page.getByRole("heading", { name: "Ambient sounds" }),
  ).toBeFocused();
});
