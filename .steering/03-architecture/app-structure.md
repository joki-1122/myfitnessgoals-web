# App Structure

High-level architecture reference for repo work.

## Stack

- Next.js 15 frontend
- External REST API backend
- No local database in this repo

## Route Shape

- `src/app/[locale]/(auth)/`
  Localized public auth routes.
- `src/app/(main)/`
  Protected application routes without locale prefix.
- `src/app/admin/`
  Admin area.
- `src/app/api/`
  Route handlers.

## Auth Model

- Main app uses backend-issued JWT-style auth flows through the frontend service layer.
- Admin uses NextAuth with Azure AD.

## API Layer

- Route calls go through the shared client and service abstractions in `src/lib/`.
- Respect existing service patterns instead of fetching ad hoc inside random components.

## Frontend Boundaries

- Prefer Server Components by default.
- Add client components only when interactivity or browser APIs require them.
- Keep business logic out of presentational components when possible.
