import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";
import { backendPort, backendUrl, frontendUrl } from "./test-e2e/servers";

const isCI = Boolean(process.env.CI);

const htmlReport = ["html", { outputFolder: "./test-e2e/playwright-report", open: "never" }] as const;
const githubReport = ["github"] as const;

const reporter: PlaywrightTestConfig["reporter"] = isCI ? [githubReport, htmlReport] : [htmlReport];

export default defineConfig({
  testDir: "./test-e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  maxFailures: isCI ? 10 : undefined,
  ...(isCI && { workers: 1 }),
  reporter,
  outputDir: "./test-e2e/test-results",
  use: {
    baseURL: frontendUrl,
    locale: "fr-FR",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: "unauthenticated",
      use: { ...devices["Desktop Chrome"] },
      testMatch: "**/specs/unauthenticated/**/*.spec.ts",
    },
    {
      name: "authenticated",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "./test-e2e/.auth/user.json",
      },
      dependencies: ["setup", "unauthenticated"],
      testMatch: "**/specs/authenticated/**/*.spec.ts",
    },
    {
      name: "globalSettings",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "./test-e2e/.auth/user.json",
      },
      dependencies: ["authenticated"],
      testMatch: "**/specs/globalSettings/**/*.spec.ts",
      workers: 1,
    },
  ],
  webServer: [
    {
      name: "Backend",
      command: `pnpm --filter @live24hisere/backend run ${isCI ? "start:prod" : "start:e2e"}`,
      url: `${backendUrl}/app-data`,
      env: {
        NODE_ENV: "test",
        PORT: String(backendPort),
        FRONTEND_URL: frontendUrl,
      },
      reuseExistingServer: !isCI,
      stdout: "pipe",
      timeout: 120_000,
    },
    {
      name: "Frontend",
      command: isCI ? "pnpm run preview:e2e" : "pnpm run dev:e2e",
      url: frontendUrl,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
  ],
});
