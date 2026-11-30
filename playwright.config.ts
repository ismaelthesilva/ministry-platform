import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests against an app that is already running with published Bible text
 * and seeded plans. Nothing is started here on purpose, so a test run can never
 * pick up a production DATABASE_URL by accident.
 *
 *   E2E_BASE_URL=http://localhost:3000 npm run test:e2e
 *
 * Uses the installed Google Chrome. The tests run as a guest and write nothing
 * to the database.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    channel: "chrome",
    locale: "en-US",
  },
  projects: [
    {
      name: "phone",
      use: {
        ...devices["Pixel 7"],
        channel: "chrome",
      },
    },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
