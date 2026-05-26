/**
 * FILE: playwright.config.ts
 * PURPOSE: The master configuration file for Playwright. It controls how tests run.
 * 
 * HOW TO WRITE/EDIT THIS:
 * - Update `baseURL` if the server URL changes.
 * - Add global headers under `extraHTTPHeaders` if every API endpoint needs a specific header.
 * - Change `workers` or `fullyParallel` to speed up tests or debug sequentially.
 */
import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, 'config', '.env') });

export default defineConfig({
  testDir: './tests', // Where Playwright looks for files ending in .spec.ts
  fullyParallel: true, // Run tests simultaneously
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html'],
    ['./reporter/perf-reporter.ts'],
    ...(process.env.CI ? [['junit', { outputFile: 'test-results/junit.xml' }]] : []),
  ],
  use: {
    baseURL: process.env.BASE_URL || 'https://staging.blu-ev.com', // The default URL prepended to all API calls
    trace: 'on-first-retry',
    extraHTTPHeaders: {
      'Accept': 'application/json',
    },
  },
  projects: [
    {
      name: 'api',
      testMatch: /.*\.spec\.ts/,
    },
  ],
});
