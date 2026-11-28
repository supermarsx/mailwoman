import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'.',outputDir:'../.orchestration/search-text-results',testMatch:'search-text.spec.ts',workers:1,expect:{timeout:10000},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'firefox',use:{...devices['Desktop Firefox']}}],reporter:'list'});
