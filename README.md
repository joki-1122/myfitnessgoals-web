# MyFitnessGoals

Fitness management platform connecting trainers with athletes. Built with Next.js 15.

## Getting Started

```bash
cp env.example .env.local   # then fill in the values
pnpm install
pnpm dev
```

The app talks to the MyFitnessGoals API. Its source is at
[joki-1122/myfitnessgoals-backend](https://github.com/joki-1122/myfitnessgoals-backend);
point `NEXT_PUBLIC_API_URL` at a running instance.

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Scripts

| Command      | Description              |
| ------------ | ------------------------ |
| `pnpm dev`   | Start development server |
| `pnpm build` | Production build         |
| `pnpm start` | Start production server  |
| `pnpm lint`  | Run ESLint               |

## Releasing

Releases go from `dev` to `main` through a release PR, followed by a version tag. Merging to `main` deploys
to production. See [RELEASING.md](RELEASING.md) for the full step-by-step process.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS 4
- **Language**: TypeScript
- **i18n**: next-intl (English, Croatian)
- **Auth**: JWT (app), Azure AD (admin)

## License

MIT. See [LICENSE](LICENSE).
