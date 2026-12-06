import { defineConfig, devices } from '@playwright/test';
// Screenshots of the composer's attachment area (t124). One worker: the spec builds the fixture once.
export default defineConfig({
  testDir: '.', testMatch: 'compose-attachments-shots.spec.ts', timeout: 600_000, expect: { timeout: 15_000 }, reporter: 'list', workers: 1,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
