// t120: self-contained sidebar timing spec (builds and previews the app itself;
// no server stack). Run from apps/web:
//   pnpm exec playwright test -c e2e/sidebar-perf.config.ts --project=chromium
import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'.',outputDir:'../.orchestration/sidebar-perf-results',testMatch:'sidebar-perf.spec.ts',workers:1,fullyParallel:false,retries:0,expect:{timeout:15000},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],reporter:'list'});
