import { expect, test } from "@playwright/test";

test("serves branded public pages and preserves former root timer links", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Become who you want to be.",
  );
  await expect(
    page.getByRole("link", { name: "Start Your Journey" }),
  ).toHaveAttribute("href", "/today/");
  await page.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Privacy Policy",
  );
  await page
    .getByRole("navigation", { name: "About and support" })
    .getByRole("link", { name: "Terms of Service" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Terms of Service",
  );
  await page.goto("/support/");
  await expect(
    page.getByRole("link", { name: "mynextself.app@gmail.com" }).first(),
  ).toHaveAttribute("href", "mailto:mynextself.app@gmail.com");
  await page.goto("/?mode=timer&minutes=5");
  await expect(page).toHaveURL(/\/focus\/\?mode=timer&minutes=5$/);
  await expect(page.getByRole("timer")).toHaveText("05:00");
});
