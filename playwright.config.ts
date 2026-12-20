import { defineConfig } from "@playwright/test";
const live = process.env.TEST_PAGES === "1";
export default defineConfig({
  workers: 3,
  timeout: 30000,
  use: {
    baseURL: live
      ? "https://jzahm.github.io/workflow-automation-simulator/"
      : "http://127.0.0.1:4277/workflow-automation-simulator/",
    viewport: { width: 1440, height: 970 },
  },
  grepInvert: live ? /standalone offline build/ : undefined,
  webServer: live ? undefined : { command: "node preview.mjs", port: 4277 },
  projects: [
    { name: "Chrome", use: { channel: "chrome" } },
    { name: "Firefox", use: { browserName: "firefox" } },
    { name: "WebKit", use: { browserName: "webkit" } },
  ],
});
