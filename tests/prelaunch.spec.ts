import { fillBirthDate } from "./birth-date";
import { expect, test } from "@playwright/test";

test("wisdom preferences, favorite, and private focus display survive reload", async ({
  page,
}) => {
  await page.goto("/today/");
  const wisdom = page.getByRole("region", { name: "Daily Wisdom" });
  await wisdom.getByText("Wisdom preferences", { exact: true }).click();
  const gita = wisdom.getByLabel("Bhagavad Gita (opt-in)");
  await expect(gita).not.toBeChecked();
  await gita.check();
  await wisdom.getByLabel("Show in Focus Studio and clock mode").check();
  await wisdom.getByRole("button", { name: "Favorite quote" }).click();
  await expect(wisdom.getByText("Favorites (1)")).toBeVisible();
  const download = page.waitForEvent("download");
  await wisdom.getByRole("button", { name: "Download quote card" }).click();
  expect((await download).suggestedFilename()).toBe("lifecanvas-card.png");
  await page.reload();
  await wisdom.getByText("Wisdom preferences", { exact: true }).click();
  await expect(gita).toBeChecked();
  await expect(wisdom.getByText("Favorites (1)")).toBeVisible();
  await page.goto("/focus/?mode=clock");
  await expect(page.locator(".lc-focus-wisdom blockquote")).toBeVisible();
  await page.goto("/today/");
  await wisdom.getByText("Wisdom preferences", { exact: true }).click();
  await wisdom.getByLabel("Show Daily Wisdom").uncheck();
  await expect(
    wisdom.getByRole("button", { name: "Favorite quote" }),
  ).toHaveCount(0);
});

test("metronome and scene dimming persist without enabling mixer playback on reload", async ({
  page,
}) => {
  await page.goto("/focus/");
  await page.getByRole("button", { name: "Ambient sounds" }).click();
  const toggle = page.getByLabel("Enable metronome");
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(page.getByText("60 BPM", { exact: true })).toBeVisible();
  await page.getByRole("slider", { name: "Metronome tempo" }).fill("137");
  await page
    .getByRole("combobox", { name: "Metronome tone" })
    .selectOption("wood");
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Environments", exact: true }).click();
  await page.getByRole("slider", { name: "Background dimming" }).fill("38");
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Focus timer" }),
  ).toHaveAttribute("style", /--scene-dim: 0.38/);
  await page.getByRole("button", { name: "Ambient sounds" }).click();
  await expect(toggle).toBeChecked();
  await expect(page.getByText("137 BPM", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Metronome tone" }),
  ).toHaveValue("wood");
  await expect(page.getByRole("button", { name: "Play audio" })).toBeVisible();
});

test("Life Journey sample stays temporary and chapters annotate selected weeks", async ({
  page,
}) => {
  await page.goto("/visualizer/?view=weeks");
  await page.getByRole("button", { name: "Try a sample map" }).click();
  await expect(page.getByRole("slider", { name: "Select week" })).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Birth date" }).getByLabel("Year"),
  ).toHaveValue("");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Try a sample map" }),
  ).toBeVisible();
  await fillBirthDate(page, "1994-05-18");
  await page.getByRole("button", { name: "Add moment" }).click();
  await page.getByRole("button", { name: "Chapters", exact: true }).click();
  await page.getByRole("button", { name: "Add chapter" }).click();
  await page.getByLabel("Chapter title").fill("First home");
  await page.getByLabel("Start date").fill("1994-05-18");
  await page.getByLabel("End date").fill("1995-05-18");
  await page.getByRole("button", { name: "Save chapter" }).click();
  await page.reload();
  await page.getByRole("slider", { name: "Select week" }).fill("1");
  await expect(page.locator(".life-map-week + p output")).toContainText(
    "First home",
  );
  await page.goto("/investments/");
  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Learn Spanish");
  await page.getByLabel("Target hours").fill("100");
  await page.getByRole("button", { name: "Create goal" }).click();
  await page.getByText("Plan my routine", { exact: true }).click();
  await page.getByLabel("Minutes per session").fill("60");
  await expect(
    page.getByText("260 hours per year", { exact: true }),
  ).toBeVisible();
});
