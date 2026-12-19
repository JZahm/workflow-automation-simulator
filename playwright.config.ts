import { defineConfig } from "@playwright/test";
export default defineConfig({
  workers: 3,
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:4277/workflow-automation-simulator/",
    viewport: { width: 1440, height: 970 },
  },
  webServer: { command: "node preview.mjs", port: 4277 },
  projects: [
    { name: "Chrome", use: { channel: "chrome" } },
    { name: "Firefox", use: { browserName: "firefox" } },
    { name: "WebKit", use: { browserName: "webkit" } },
  ],
});
