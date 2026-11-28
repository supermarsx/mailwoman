import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'.',outputDir:'../.orchestration/remote-image-reader-results',testMatch:'remote-image-reader.spec.ts',workers:1,expect:{timeout:15000},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'firefox',use:{...devices['Desktop Firefox']}}],reporter:'list'});
