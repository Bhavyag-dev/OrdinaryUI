import { defineConfig } from "@playwright/test";

const port = Number(process.env.ORDINARY_TEST_PORT || 3217);
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  workers: 2,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: `pnpm --filter @ordinary/site start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium", viewport: { width: 1180, height: 840 } } },
    {
      name: "webkit",
      use: {
        browserName: "webkit",
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        reducedMotion: "reduce",
      },
    },
  ],
});
