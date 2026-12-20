import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'mcp',
  testMatch: /.*\.e2e\.spec\.ts$/,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mcp-widget-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 780, height: 640 } },
    },
    {
      name: 'mcp-widget-narrow',
      use: { ...devices['Desktop Chrome'], viewport: { width: 420, height: 760 } },
    },
  ],
})
