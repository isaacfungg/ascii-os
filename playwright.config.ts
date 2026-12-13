import { defineConfig } from "@playwright/test";

const port = 48371;

export default defineConfig({
  testDir: "./browser-tests",
  timeout: 25_000,
  workers: 2,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    browserName: "chromium",
    channel: process.env.ASCII_SMOKE_CHANNEL || undefined,
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure"
  },
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}/`
  }
});
