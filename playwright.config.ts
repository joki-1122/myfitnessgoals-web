import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Pull NEXTAUTH_SECRET (and friends) out of .env.local so the test process
// can mint cookies that the dev server will decrypt.
try {
  const envText = readFileSync(resolve(__dirname, '.env.local'), 'utf8');
  for (const line of envText.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (!(key in process.env)) process.env[key] = value;
  }
} catch {
  // .env.local missing — tests will surface a clear error when minting cookies.
}

const MOCK_PORT = 4555;
const MOCK_URL = `http://localhost:${MOCK_PORT}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      // Tiny mock that stands in for the Go admin backend.
      command: `pnpm exec tsx tests/admin/mockServer.ts`,
      url: `${MOCK_URL}/api/v1/admin/stats`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: { MOCK_PORT: String(MOCK_PORT) },
    },
    {
      // Next dev server pointed at the mock instead of the real backend.
      command: 'pnpm dev',
      url: 'http://localhost:3000',
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
      env: {
        API_URL_INTERNAL: MOCK_URL,
        NEXT_PUBLIC_API_URL: MOCK_URL,
      },
    },
  ],
});
