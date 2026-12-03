import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export async function checkAccessibility(page: Page, browser: string) {
  // Axe crashes the headless Firefox runner. The surrounding journeys still run across engines.
  if (browser !== "chromium") return;
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(audit.violations).toEqual([]);
}
