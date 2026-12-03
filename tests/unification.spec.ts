import { expect, test } from "@playwright/test";

test("edits countdown digits, validates zero, and resets to the selected duration", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/focus/");
  const edit = page.getByRole("button", { name: "Edit duration" });
  await edit.click();
  await page.getByLabel("Minutes", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Set duration" }).click();
  await expect(page.getByRole("alert")).toContainText("1 second to 3 hours");
  await page.getByLabel("Seconds", { exact: true }).fill("30");
  await page.getByRole("button", { name: "Set duration" }).click();
  await expect(page.getByRole("timer")).toHaveText("00:30");
  await page.getByRole("button", { name: "Start focus" }).click();
  await expect(edit).toHaveCount(0);
  await page.clock.fastForward(5000);
  await page.mouse.move(300, 150);
  await page.getByRole("button", { name: "Reset timer" }).click();
  await expect(page.getByRole("timer")).toHaveText("00:30");
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText("00:30");
  await edit.click();
  await page.getByLabel("Hours", { exact: true }).fill("2");
  await page.getByLabel("Minutes", { exact: true }).fill("1");
  await page.getByLabel("Seconds", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Set duration" }).click();
  await expect(page.getByRole("timer")).toHaveText("02:01:10");
  await page.getByRole("button", { name: "90 min", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("01:30:00");
});

test("shows the owner's Work chapter and December milestone in the default year", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 2, 12) });
  await page.goto("/visualizer/");
  await expect(
    page.getByRole("heading", { name: "2026 in days" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add moment" }).click();
  await page.getByRole("button", { name: "Chapters", exact: true }).click();
  await page.getByRole("button", { name: "Add chapter" }).click();
  await page.getByLabel("Chapter title").fill("Work");
  await page.getByLabel("Start date").fill("2026-09-01");
  await page.getByLabel("End date").fill("2026-11-30");
  await page.getByRole("button", { name: "Save chapter" }).click();
  await expect(
    page.locator(".retention-month-days [data-chapter]"),
  ).toHaveCount(91);
  await page.getByRole("button", { name: "Milestones", exact: true }).click();
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByLabel("Milestone name").fill("Testing the app");
  await page.getByLabel("Milestone date").fill("2026-12-01");
  await page.getByRole("button", { name: "Save milestone" }).click();
  await expect(page.locator(".retention-month-days [data-marked]")).toHaveCount(
    1,
  );
  await expect(
    page.getByRole("img", { name: /Testing the app/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Previous year" }).click();
  await expect(
    page.locator(".retention-month-days [data-chapter]"),
  ).toHaveCount(0);
  await expect(page.locator(".retention-month-days [data-today]")).toHaveCount(
    0,
  );
});

test("keeps year boundaries, overlapping chapters, leap day, and poster privacy intact", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 2, 12) });
  await page.goto("/visualizer/");
  await page.getByRole("button", { name: "Previous year" }).click();
  await page.getByRole("button", { name: "Previous year" }).click();
  await expect(page.locator(".retention-month-days > span")).toHaveCount(366);
  await page.getByRole("button", { name: "Add moment" }).click();
  await page.getByRole("button", { name: "Chapters", exact: true }).click();
  for (const [name, start, end] of [
    ["Across years", "2023-12-28", "2024-03-02"],
    ["Leap moment", "2024-02-29", "2024-03-01"],
  ]) {
    await page.getByRole("button", { name: "Add chapter" }).click();
    await page.getByLabel("Chapter title").fill(name);
    await page.getByLabel("Start date").fill(start);
    await page.getByLabel("End date").fill(end);
    await page.getByRole("button", { name: "Save chapter" }).click();
  }
  await expect(
    page.locator(".retention-month-days [data-chapter]"),
  ).toHaveCount(62);
  await expect(
    page.getByRole("img", { name: /Feb 29.*Across years.*Leap moment/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Milestones", exact: true }).click();
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByLabel("Milestone name").fill("A private milestone");
  await page.getByLabel("Milestone date").fill("2024-02-29");
  await page.getByRole("button", { name: "Save milestone" }).click();
  await expect(
    page.locator(".retention-month-days [data-chapter][data-marked]"),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Export poster" }).click();
  await expect(page.getByLabel("Include milestone markers")).not.toBeChecked();
  await page.getByLabel("Image format").selectOption("story");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save year poster" }).click();
  await expect((await download).suggestedFilename()).toBe(
    "mynextself-card.png",
  );
});

test("bounds and filters large local histories and edits records", async ({
  page,
}) => {
  await page.goto("/investments/");
  await expect(
    page.getByRole("heading", { name: "Life Investments" }),
  ).toBeVisible();
  for (const count of [100, 1000, 10_000]) {
    await page.evaluate(
      (size) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.open("lifecanvas", 1);
          request.onsuccess = () => {
            const database = request.result;
            const transaction = database.transaction("workspace", "readwrite");
            transaction.oncomplete = () => {
              database.close();
              resolve();
            };
            transaction.onabort = () => reject(transaction.error);
            const store = transaction.objectStore("workspace");
            const read = store.get("current");
            read.onsuccess = () => {
              const now = Date.now();
              store.put(
                {
                  sessions: Array.from({ length: size }, (_, index) => ({
                    id: `fixture-${index}`,
                    category: index === 0 ? "Unique activity" : "Reading",
                    durationMs: 180_000,
                    completedAt: now - index * 3_600_000,
                  })),
                  events: [],
                  goals: [],
                  theme: "system",
                  profile: {
                    name: "",
                    priorities: ["", "", ""],
                    milestones: [],
                    birthDate: "",
                    horizonYears: 85,
                  },
                },
                "current",
              );
            };
          };
          request.onerror = () => reject(request.error);
        }),
      count,
    );
    await page.reload();
    const recent = page.getByRole("region", { name: "Recent sessions" });
    await expect(recent.getByRole("listitem")).toHaveCount(5);
    await recent.getByRole("button", { name: "View all history" }).click();
    const history = page.getByRole("region", { name: "Full session history" });
    await expect(history.getByRole("listitem")).toHaveCount(25);
    await expect(history.getByText(`Page 1 of ${count / 25}`)).toBeVisible();
    await history.getByRole("button", { name: "Next page" }).click();
    await expect(history.getByText(`Page 2 of ${count / 25}`)).toBeVisible();
  }
  const history = page.getByRole("region", { name: "Full session history" });
  await history.getByRole("textbox", { name: "Activity" }).fill("Unique");
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await history
    .getByRole("button", { name: "Edit Unique activity session" })
    .click();
  await history.getByLabel("Duration in seconds").fill("240");
  await history.getByRole("button", { name: "Save session" }).click();
  await expect(history.getByText("04:00")).toBeVisible();
  await history
    .getByRole("button", { name: "Delete Unique activity session" })
    .click();
  await history.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(
    history.getByText("No sessions match these filters."),
  ).toBeVisible();
});
