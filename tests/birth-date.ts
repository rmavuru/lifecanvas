import { expect, type Page } from "@playwright/test";

export async function fillBirthDate(page: Page, value: string) {
  const [year, month, day] = value.split("-");
  const field = page.getByRole("group", { name: "Birth date" });
  await field.getByRole("button", { name: "Enter date manually" }).click();
  await field.getByLabel("Month", { exact: true }).fill(month);
  await field.getByLabel("Day", { exact: true }).fill(day);
  await field.getByLabel("Year", { exact: true }).fill(year);
  await field.getByRole("button", { name: "Save birth date" }).click();
  await expect(
    field.getByRole("button", { name: "Save birth date" }),
  ).toBeHidden();
}
