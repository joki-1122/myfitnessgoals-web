# Admin dashboard visual audit

A Playwright harness that boots the admin dashboard without Azure AD or the
real Go backend, then walks every page and screenshots it. Use it whenever
you change layout, sticky headers, table styling, or any shared admin UI.

## Running

```bash
pnpm exec playwright test
```

Screenshots land in `tests/admin/screenshots/` (one per page, plus a
`-scrolled` variant per page that has a sticky table header so we can verify
the header stays opaque when rows scroll under it).

## Pieces

- `playwright.config.ts` — starts two servers: the mock backend on `:4555`
  and `next dev` on `:3000` with `API_URL_INTERNAL` + `NEXT_PUBLIC_API_URL`
  pointing at the mock. Reads `NEXTAUTH_SECRET` from `.env.local` so the
  test process can mint cookies that the dev server will decrypt.
- `mockServer.ts` — tiny Node HTTP server that fulfils every admin endpoint
  used by the dashboard. Serves the static fixtures in `fixtures/mockData.ts`.
- `fixtures/adminSession.ts` — encodes a NextAuth JWE for an
  `isAdmin: true, azureAccessToken: <stub>` session and writes it as the
  `next-auth.session-token` cookie. The dashboard layout exchanges the stub
  Azure token via the mock for a backend token, so SSR boots cleanly.
- `dashboard.spec.ts` — visits each admin page, waits for every `Loading…`
  element to detach, screenshots, then scrolls any sticky table header and
  screenshots again. Fails if a page shows the Next.js "Application error"
  splash. **No `page.route()` interceptor** — both SSR and client traffic
  go through the Node mock, so there's a single source of truth.

## Adding pages

1. Append to the `PAGES` array in `dashboard.spec.ts`.
2. If the page hits a new backend endpoint, add a handler to `mockServer.ts`
   and a matching fixture in `fixtures/mockData.ts`. Most admin endpoints
   already fall through the paginated catch-all.
3. Re-run `pnpm exec playwright test` and review the new screenshots.

## Why a mock server, not just `page.route()`

The admin dashboard layout calls `exchangeAzureToken` during SSR — that's
server-side and Playwright's route handler only intercepts the browser.
The Node mock fulfils both SSR and client traffic from a single source.
