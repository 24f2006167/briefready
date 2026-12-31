import { defineConfig, devices } from "@playwright/test";

/** Two copies of the production build: one with a stand-in AI, one with no key at all. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 40_000,
  reporter: "list",
  use: { channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    { command: "node tests/e2e/mock-gemini.mjs", url: "http://localhost:4010/health" },
    { command: "npx next start --port 3211", url: "http://localhost:3211", env: { GEMINI_API_KEY: "test-only", GEMINI_BASE_URL: "http://localhost:4010" } },
    { command: "npx next start --port 3212", url: "http://localhost:3212", env: { GEMINI_API_KEY: "" } },
  ],
});
