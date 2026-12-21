import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'.',outputDir:'../.orchestration/list-cache-results',testMatch:['list-cache.spec.ts','persistent-mail.spec.ts'],workers:1,expect:{timeout:15000},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'firefox',use:{...devices['Desktop Firefox']}}],reporter:'list'});
