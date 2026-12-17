import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: ["**/*.spec.ts", "**/*.spec.mjs"],
  workers: 1,
  timeout: 45000,
  expect: { timeout: 6000 },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8793",
    channel: "chrome",
    viewport: { width: 1360, height: 940 },
    actionTimeout: 6000,
  },
  globalSetup: "./tests/local/start.mjs",
});
