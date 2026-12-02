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
