import { expect, test, type Page } from "@playwright/test";
import { emptyWorkspace } from "../src/data";

async function expectNoticeAboveTools(page: Page, message: string) {
  const notice = page.getByRole("status").filter({ hasText: message });
  const dock = page.getByRole("group", { name: "Focus tools" });
  await expect(notice).toBeVisible();
  await expect(dock).toBeVisible();
  const box = await notice.locator("..").boundingBox();
  const tools = await dock.boundingBox();
  expect(box).not.toBeNull();
  expect(tools).not.toBeNull();
  const gap = tools!.y - (box!.y + box!.height);
  expect(gap).toBeGreaterThanOrEqual(12);
  expect(gap).toBeLessThanOrEqual(16);
  return box!;
}

test("runs a Pomodoro break and saves a stopwatch session with a custom category", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/?mode=pomodoro&minutes=1");
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("01:00");

  await page.getByRole("button", { name: "Session settings" }).click();
  await page.getByLabel("Break minutes", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.clock.fastForward(61_000);
  await expect(
    page.getByText(/Short break · 1 of 4 focus rounds/),
  ).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.getByRole("button", { name: "Start focus" })).toBeVisible();
  await expect(page.getByText(/Focus 2 of 4/)).toBeVisible();
  await expectNoticeAboveTools(page, "Break complete");
  await page.getByRole("button", { name: "Session history" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Deep work" }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Close panel" }).click();

  await page.getByRole("button", { name: "End cycle" }).click();
  await page.getByRole("button", { name: "Stopwatch", exact: true }).click();
  await page.getByRole("button", { name: "Session settings" }).click();
  await page.getByLabel("Add category", { exact: true }).fill("Drawing");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Category", exact: true }),
  ).toHaveValue("Drawing");
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await page.getByRole("button", { name: "Start stopwatch" }).click();
  await page.clock.fastForward(10_000);
  await page.getByRole("timer").hover();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(timer).toHaveText("00:10");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Session history" }).click();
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
    const close = AudioContext.prototype.close;
    AudioContext.prototype.close = async function () {
      await close.call(this);
      document.documentElement.dataset.audioState = this.state;
    };
  });
  await page.goto("/focus/?environment=ocean-escape&sound=ocean");
  await expect(
    page.getByRole("region", { name: "Focus timer" }),
  ).toHaveAttribute("data-scene", "ocean-escape");
  await page
    .getByRole("button", { name: "Ambient sounds", exact: true })
    .click();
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
    "closed",
  );

  await page.getByRole("button", { name: "Close panel" }).click();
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
    await page
      .getByRole("button", { name: "Environments", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Zen Garden Garden", exact: true })
      .click();
    await page.getByRole("button", { name: "Use matching mix" }).click();
    await page.getByRole("button", { name: "Close panel" }).click();
    await expect(
      page.getByRole("region", { name: "Focus timer" }),
    ).toHaveAttribute("data-scene", "zen-garden");
    await page
      .getByRole("button", { name: "Ambient sounds", exact: true })
      .click();
    await expect(page.getByRole("slider", { name: "Forest" })).toHaveValue(
      "42",
    );
    await page.getByRole("button", { name: "Close panel" }).click();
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
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Session settings" }),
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

test("favorites and appearance persist and normal controls hide and return with keyboard", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/");
  const scene = page.getByRole("region", { name: "Focus timer" });
  await page.getByRole("button", { name: "Environments", exact: true }).click();
  await page.getByRole("button", { name: "Favorite Ocean Escape" }).click();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  const ocean = page
    .getByRole("dialog")
    .getByRole("button", { name: "Ocean Escape Water" });
  await ocean.click();
  await expect(ocean).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Session settings" }).click();
  await page.getByLabel("Timer typography").selectOption("mono");
  await page.getByLabel("Hide controls during a session").check();
  await page.getByLabel(/Gentle scene motion/).check();
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.reload();
  await expect(scene).toHaveAttribute("data-scene", "ocean-escape");
  await expect(scene).toHaveAttribute("data-timer-font", "mono");
  await page.getByRole("button", { name: "Environments", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Favorite Ocean Escape" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Close panel" }).click();
  await scene.focus();
  await page.keyboard.press("Space");
  await page.clock.fastForward(3100);
  await expect(page.getByRole("group", { name: "Focus tools" })).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Enter fullscreen" }),
  ).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enter fullscreen" }),
  ).toBeVisible();
  await page.clock.fastForward(3100);
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await scene.focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Resume", exact: true }),
  ).toBeVisible();
});

test("offers immersive fallback when native fullscreen is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Document.prototype, "fullscreenEnabled", {
      get: () => false,
    });
  });
  await page.goto("/focus/");
  await page.getByRole("button", { name: "Enter fullscreen" }).click();
  const scene = page.getByRole("region", { name: "Focus timer" });
  await expect(scene).toHaveClass(/lc-focus-immersive/);
  await page
    .getByRole("button", { name: "Ambient sounds", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Ambient sounds" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "Ambient sounds" }),
  ).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(scene).not.toHaveClass(/lc-focus-immersive/);
});

test("finishes a full Pomodoro cycle without recording breaks or waiting time", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    localStorage.setItem(
      "lifecanvas.focus.v1",
      JSON.stringify({
        timer: {
          id: "fixture",
          mode: "pomodoro",
          phase: "work",
          status: "idle",
          limitMs: 60_000,
          elapsedMs: 0,
          startedAt: null,
        },
        work: 1,
        rest: 1,
        longRest: 2,
        workPerLongRest: 2,
        mute: true,
      }),
    );
  });
  await page.goto("/focus/");
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/Short break · 1 of 2/)).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/Focus 2 of 2/)).toBeVisible();
  await page.clock.fastForward(10 * 60_000);
  await expect(page.getByRole("timer")).toHaveText("01:00");
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/Long break · 2 of 2/)).toBeVisible();
  await page.clock.fastForward(121_000);
  await expect(
    page.getByText("Pomodoro cycle complete", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/02:00 focused · 03:00 on breaks · 05:00 total active/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Session history" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Deep work" }),
  ).toHaveCount(2);
});

test("immersive controls hide and reveal without moving the running timer", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/");
  await page.getByRole("button", { name: "Minimal timer mode" }).click();
  await page.getByRole("button", { name: "Start focus", exact: true }).click();
  const timer = page.getByRole("timer");
  const pause = page.getByRole("button", { name: "Pause", exact: true });
  await pause.hover();
  const visibleBox = await timer.boundingBox();
  await page.clock.fastForward(3500);
  await expect(pause).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Show all timer controls" }),
  ).toBeHidden();
  expect(await timer.boundingBox()).toEqual(visibleBox);
  await timer.hover();
  await expect(pause).toBeVisible();
  await pause.click();
  await page.clock.fastForward(3500);
  await expect(
    page.getByRole("button", { name: "Resume", exact: true }),
  ).toBeVisible();
});

test.describe("touch presentation controls", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("taps reveal fullscreen fallback controls for a fresh inactivity interval", async ({
    page,
  }) => {
    await page.clock.install();
    await page.addInitScript(() => {
      Object.defineProperty(document, "fullscreenEnabled", { value: false });
    });
    await page.goto("/focus/");
    const scene = page.getByRole("region", { name: "Focus timer" });
    const timer = page.getByRole("timer");
    const pause = page.getByRole("button", { name: "Pause", exact: true });
    const resume = page.getByRole("button", { name: "Resume", exact: true });
    const exit = page.getByRole("button", { name: "Exit fullscreen" });
    await page.getByRole("button", { name: "Start focus", exact: true }).tap();
    await page.getByRole("button", { name: "Enter fullscreen" }).tap();
    await expect(scene).toHaveAttribute("data-presentation", "fullscreen");
    await page.clock.fastForward(3100);
    await expect(pause).toBeHidden();
    await expect(exit).toBeHidden();

    await timer.tap();
    await timer.dispatchEvent("pointerout", {
      pointerType: "touch",
      relatedTarget: null,
      bubbles: true,
    });
    await expect(pause).toBeVisible();
    await page.clock.fastForward(2500);
    await expect(pause).toBeVisible();
    await timer.tap();
    await page.clock.fastForward(2500);
    await expect(pause).toBeVisible();
    await page.clock.fastForward(600);
    await expect(pause).toBeHidden();

    await timer.tap();
    await pause.tap();
    await page.clock.fastForward(3100);
    await expect(resume).toBeVisible();
    await resume.tap();
    await page.clock.fastForward(3100);
    await expect(pause).toBeHidden();
    await timer.tap();
    await exit.tap();
    await expect(scene).toHaveAttribute("data-presentation", "workspace");
    await page.clock.fastForward(3100);
    await expect(pause).toBeHidden();
  });
});

test("desktop exits hide all presentation controls and keyboard focus reveals them", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/?minutes=1");
  const scene = page.getByRole("region", { name: "Focus timer" });
  const timer = page.getByRole("timer");
  const pause = page.getByRole("button", { name: "Pause", exact: true });
  const tools = page.getByRole("group", { name: "Focus tools" });
  const display = page.getByRole("group", { name: "Display controls" });
  await page.getByRole("button", { name: "Minimal timer mode" }).click();
  await page.getByRole("button", { name: "Start focus", exact: true }).click();
  await expect(pause).toBeVisible();

  await timer.dispatchEvent("pointerout", {
    pointerType: "mouse",
    relatedTarget: null,
    bubbles: true,
  });
  await expect(pause).toBeHidden();
  await expect(tools).toBeHidden();
  await expect(display).toBeHidden();
  await expect(timer).toBeVisible();

  await timer.hover();
  await expect(pause).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(pause).toBeHidden();

  await scene.focus();
  await page.keyboard.press("Tab");
  await expect(display).toBeVisible();
  await page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(document, "hidden");
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    if (original) Object.defineProperty(document, "hidden", original);
    else Reflect.deleteProperty(document, "hidden");
  });
  await expect(pause).toBeHidden();
  await expect(display).toBeHidden();
  await timer.hover({ position: { x: 2, y: 2 } });
  await expect(pause).toBeVisible();

  await page.getByRole("button", { name: "Show all timer controls" }).click();
  await expect(scene).toHaveAttribute("data-presentation", "workspace");
  await page.getByRole("button", { name: "Enter fullscreen" }).click();
  await expect(scene).toHaveAttribute("data-presentation", "fullscreen");
  await page.clock.fastForward(3100);
  await expect(pause).toBeHidden();
  await page.clock.fastForward(61_000);
  await expect(
    page.getByText("Session complete", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Finish for now" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exit fullscreen" }).click();
  await expect(scene).toHaveAttribute("data-presentation", "workspace");
});

test.describe("goal-linked touch presentation", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("stacks a multiline notice above the dock and records the original goal once", async ({
    page,
  }) => {
    await page.clock.install();
    await page.addInitScript(() => {
      Object.defineProperty(document, "fullscreenEnabled", { value: false });
    });
    await page.goto("/settings/");
    const goals = ["Original goal", "Different goal"].map((title, index) => ({
      id: String(index),
      title,
      targetHours: 5,
      createdAt: 1760000000000,
    }));
    await page.locator('input[type="file"]').setInputFiles({
      name: "goals.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({ version: 1, workspace: { ...emptyWorkspace, goals } }),
      ),
    });
    await page.getByRole("button", { name: "Replace workspace" }).click();
    await expect(page.getByText("Workspace restored.")).toBeVisible();
    await page.goto("/investments/");
    await page
      .getByRole("button", { name: "Start focus for Original goal" })
      .tap();
    const badge = page.locator(".lc-focus-scene-intention");
    const timer = page.getByRole("timer");
    await expect(badge).toHaveText("Original goal");
    await page.getByRole("button", { name: "5 min", exact: true }).tap();
    await page.getByRole("button", { name: "Start focus", exact: true }).tap();
    await page.getByRole("button", { name: "Enter fullscreen" }).tap();
    await page.clock.fastForward(3100);
    await expect(badge).toBeHidden();
    await timer.tap();
    await expect(badge).toHaveText("Original goal");
    await page.getByRole("button", { name: "Exit fullscreen" }).tap();
    await page.goto("/investments/");
    await page
      .getByRole("button", { name: "Start focus for Different goal" })
      .tap();

    const message =
      "Finish or reset the current session before starting another goal.";
    const portrait = await expectNoticeAboveTools(page, message);
    expect(portrait.height).toBeGreaterThan(40);
    await page.getByRole("button", { name: "Enter fullscreen" }).tap();
    await page.setViewportSize({ width: 720, height: 320 });
    await timer.tap();
    const landscape = await expectNoticeAboveTools(page, message);
    const pause = await page
      .getByRole("button", { name: "Pause", exact: true })
      .boundingBox();
    expect(pause).not.toBeNull();
    expect(pause!.y + pause!.height).toBeLessThan(landscape.y);
    const dock = page.getByRole("group", { name: "Focus tools" });
    const dockBounds = await dock.boundingBox();
    expect(dockBounds).not.toBeNull();
    expect(dockBounds!.y + dockBounds!.height).toBeLessThanOrEqual(313);
    await page.getByRole("button", { name: "Ambient sounds" }).tap();
    await page.clock.fastForward(3500);
    await expect(
      page.getByRole("dialog", { name: "Ambient sounds" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close panel" }).tap();
    await page.clock.fastForward(3100);
    await expect(page.getByRole("group", { name: "Focus tools" })).toBeHidden();
    await expect(badge).toBeHidden();
    const settled = await page
      .getByRole("status")
      .filter({ hasText: message })
      .locator("..")
      .boundingBox();
    expect(settled).not.toBeNull();
    expect(320 - (settled!.y + settled!.height)).toBeGreaterThanOrEqual(7);
    expect(320 - (settled!.y + settled!.height)).toBeLessThan(25);

    await page.clock.fastForward(300_000);
    await expect(
      page.getByText("Session complete", { exact: true }),
    ).toBeVisible();
    await expect(badge).toHaveText("Original goal");
    await page.goto("/investments/");
    const history = page.getByRole("region", { name: "Recent sessions" });
    await expect(history.getByRole("listitem")).toHaveCount(1);
    await expect(history.getByText(/Original goal/)).toBeVisible();
    await expect(history.getByText("05:00", { exact: true })).toBeVisible();
    await page.reload();
    await expect(history.getByRole("listitem")).toHaveCount(1);
  });
});
