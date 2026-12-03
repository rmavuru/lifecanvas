import { defineConfig, devices } from "@playwright/test";

const chromium = process.env.LIFECANVAS_CHROMIUM;
const browser = process.env.LIFECANVAS_BROWSER;
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  reporter: process.env.GITHUB_ACTIONS ? [["list"], ["github"]] : "list",
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { executablePath: chromium },
      },
    },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ].filter((project) => !browser || project.name === browser),
  webServer: {
    command:
      "npm run preview -- --host 127.0.0.1 --strictPort --port 4173 --bypass-lock",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
  },
});
