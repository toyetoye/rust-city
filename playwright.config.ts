import { defineConfig, devices } from '@playwright/test';

// QA_PORT picks the dev server to check: 5173 for Claude's lane, 5174 for Codex's.
const port = Number(process.env.QA_PORT ?? 5173);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './qa',
  testMatch: '**/*.spec.ts',
  outputDir: './qa-output/results',
  reporter: 'list',
  fullyParallel: false,
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    trace: 'off',
    // Headless Chromium otherwise falls back to software WebGL (about 2 fps at 1920×1080, which
    // stretches every walk past the timeouts). These flags let it use the GPU through ANGLE.
    launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] },
  },
  // Uses the dev server already running on the port, or starts one for the run.
  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
