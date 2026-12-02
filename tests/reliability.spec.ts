import { expect, test } from "@playwright/test";

test("completed focus releases ambient audio and metronome exactly once", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/?minutes=1");
  await page.getByRole("button", { name: "Ambient sounds" }).click();
  await page.getByLabel("Enable metronome").check();
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.getByRole("button", { name: "Ambient sounds" }).click();
  await expect(page.getByRole("button", { name: "Stop audio" })).toBeVisible();
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.clock.fastForward(61_000);
  await expect(page.getByText("Time well spent.")).toBeVisible();
  await expect(page.getByText("You focused for 01:00.")).toBeVisible();
  await page.getByRole("button", { name: "Ambient sounds" }).click();
  await expect(page.getByRole("button", { name: "Play audio" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Time well spent.")).toBeVisible();
});

test("audio survives internal navigation and closes on pause, completion and reset", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = async function () {
      await resume.call(this);
      document.documentElement.dataset.sessionAudio = this.state;
    };
    const close = AudioContext.prototype.close;
    AudioContext.prototype.close = async function () {
      await close.call(this);
      document.documentElement.dataset.sessionAudio = this.state;
    };
  });
  await page.clock.install();
  await page.goto("/focus/?minutes=1&sound=rain");
  const root = page.locator("html");
  const timer = page.getByRole("timer");
  await page.getByRole("button", { name: "Start focus" }).click();
  await expect(root).toHaveAttribute("data-session-audio", "running");
  await page.clock.fastForward(10_000);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(root).toHaveAttribute("data-session-audio", "closed");
  const paused = await timer.textContent();
  await page.clock.fastForward(20_000);
  await expect(timer).toHaveText(paused ?? "");
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await expect(root).toHaveAttribute("data-session-audio", "running");
  await page.getByRole("link", { name: "Today" }).click();
  await expect(root).toHaveAttribute("data-session-audio", "running");
  await page.getByRole("link", { name: "Focus Studio" }).click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await expect(root).toHaveAttribute("data-session-audio", "running");
  await page.getByRole("link", { name: "Today" }).click();
  await page.clock.fastForward(60_000);
  await expect(
    page.getByRole("status").filter({ hasText: "Focus session complete" }),
  ).toBeVisible();
  await page.clock.fastForward(4000);
  await page.getByRole("link", { name: "Open Focus Studio" }).click();
  await expect(page.getByText("Time well spent.")).toBeVisible();
  await expect(root).toHaveAttribute("data-session-audio", "closed");
  await page.getByRole("button", { name: "Prepare another session" }).click();
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.getByRole("button", { name: "Reset timer" }).click();
  await expect(root).toHaveAttribute("data-session-audio", "closed");
  await expect(timer).toHaveText("01:00");
});
