import { defineConfig } from '@playwright/test'

const localAuth = process.env.COR_AUTH_TESTS === 'true'
const baseURL = localAuth ? 'http://127.0.0.1:5173' : 'http://127.0.0.1:4173'

export default defineConfig({
  // Both viewports use one disposable local Auth/Firestore project per invocation.
  // Keep one writer per emulator. Jobs with independent emulator processes may run in parallel.
  workers: localAuth ? 1 : 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  testDir: 'tests',
  expect: { timeout: 10000 },
  testMatch: localAuth ? '**/*.auth.spec.ts' : '**/*.spec.ts',
  testIgnore: localAuth ? [] : ['**/*.auth.spec.ts'],
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    env: { VITE_USE_EMULATORS: String(localAuth) },
    command: localAuth ? 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort' : 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
  },
})
