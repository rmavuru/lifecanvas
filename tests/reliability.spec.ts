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
  await expect(
    page.getByText("Session complete", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("You focused for 01:00.")).toBeVisible();
  await page.getByRole("button", { name: "Ambient sounds" }).click();
  await expect(page.getByRole("button", { name: "Play audio" })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Session complete", { exact: true }),
  ).toBeVisible();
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
  await page.getByRole("timer").hover();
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
  await expect(
    page.getByText("Session complete", { exact: true }),
  ).toBeVisible();
  await expect(root).toHaveAttribute("data-session-audio", "closed");
  await page.getByRole("button", { name: "Prepare another session" }).click();
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.getByRole("button", { name: "Reset timer" }).click();
  await expect(root).toHaveAttribute("data-session-audio", "closed");
  await expect(timer).toHaveText("01:00");
});

test("restores blocked audio after refresh without restarting the countdown", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    let unlocked = false;
    window.addEventListener(
      "pointerdown",
      () => {
        unlocked = true;
      },
      { capture: true },
    );
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function () {
      // Browsers can defer resume until user activation instead of rejecting.
      if (!unlocked) return new Promise<void>(() => {});
      return resume.call(this).then(() => {
        document.documentElement.dataset.recoveryAudio = this.state;
      });
    };
    const startLoop = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) {
        const root = document.documentElement;
        root.dataset.recoveryLoops = String(
          Number(root.dataset.recoveryLoops ?? 0) + 1,
        );
      }
      return startLoop.apply(this, args);
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      const root = document.documentElement;
      root.dataset.recoveryChimes = String(
        Number(root.dataset.recoveryChimes ?? 0) + 1,
      );
      return start.call(this, when);
    };
  });
  await page.goto("/focus/?minutes=1&sound=rain");
  await page.getByRole("button", { name: "Start focus", exact: true }).click();
  const timer = page.getByRole("timer");
  await page.clock.fastForward(20_000);
  await page.reload();
  const restore = page.getByRole("button", { name: "Restore audio" });
  await page.clock.runFor(350);
  await expect(restore).toBeEnabled();
  const before = await timer.textContent();
  await restore.click();
  await expect(restore).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute(
    "data-recovery-audio",
    "running",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-recovery-loops",
    "1",
  );
  expect(Number((await timer.textContent())?.slice(-2))).toBeLessThanOrEqual(
    Number(before?.slice(-2)),
  );
  await page.clock.fastForward(39_000);
  await page.clock.runFor(1500);
  await expect(page.locator("html")).toHaveAttribute(
    "data-recovery-chimes",
    "4",
  );
  await page.reload();
  await expect(restore).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-recovery-chimes",
    /./,
  );
});
