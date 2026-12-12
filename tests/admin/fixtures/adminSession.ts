/**
 * Helpers that turn a Playwright BrowserContext into an authenticated
 * admin session without touching Azure AD.
 *
 * Strategy: write a JWE next-auth.session-token cookie signed with the
 * project's NEXTAUTH_SECRET so `getServerSession` in the admin layout
 * decodes a valid `isAdmin: true` payload.
 */

import { encode } from 'next-auth/jwt';
import type { BrowserContext } from '@playwright/test';
import { fakeValue } from './fakeValues';

const ADMIN_EMAIL = 'admin@example.com';
// The admin layout exchanges this azureAccessToken for a backend token via
// the API; with API mocking on, the value just needs to be a non-empty string.
const FAKE_AZURE_TOKEN = fakeValue('azure-id');

export async function attachAdminSession(context: BrowserContext) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error(
      'NEXTAUTH_SECRET is required to mint a mock admin session. Run the dev server env (e.g. via `dotenv -e .env.local`).',
    );
  }

  const token = {
    name: 'Admin User',
    email: ADMIN_EMAIL,
    sub: 'mock-admin-sub',
    isAdmin: true,
    azureAccessToken: FAKE_AZURE_TOKEN,
    roles: ['admin'],
  };

  // 30-day expiry, mirrors NextAuth default.
  const maxAge = 30 * 24 * 60 * 60;
  const value = await encode({ token, secret, maxAge });

  await context.addCookies([
    {
      name: 'next-auth.session-token',
      value,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
      expires: Math.floor(Date.now() / 1000) + maxAge,
    },
  ]);
}
