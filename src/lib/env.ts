// Production detection for internal-only tooling (e.g. the Jobs / QA panel).
//
// The hosting platform injects VERCEL_ENV ('production' | 'preview' |
// 'development') at runtime. This is read ONLY in server components: the Docker
// image is built in CI (where VERCEL_ENV is unset), so a NEXT_PUBLIC_ variant
// would be inlined as undefined at build time and is unusable on the client.
// Server components read process.env at runtime, where the value is present.
//
// Unset (e.g. local dev) is treated as non-production so the tooling stays
// available outside the live deployment.
export const isProductionEnv = process.env.VERCEL_ENV === 'production';
