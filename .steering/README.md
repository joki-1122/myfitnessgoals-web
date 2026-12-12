# Steering

This folder holds repo-specific guidance for agents and contributors.

The structure is intentionally organized for progressive disclosure: read the least you need, in order, based on the task.

## Reading Order

1. Read [.steering/00-core/working-rules.md](/Users/joki/Projects/myfitnessgoals/.steering/00-core/working-rules.md) for rules that apply to every task.
2. Read [.steering/01-product/overview.md](/Users/joki/Projects/myfitnessgoals/.steering/01-product/overview.md) when you need product context, audience context, or business rules.
3. Read [.steering/02-frontend/seo.md](/Users/joki/Projects/myfitnessgoals/.steering/02-frontend/seo.md) for landing-page, metadata, structured-data, or marketing work.
4. Read [.steering/02-frontend/seo-strategy.md](/Users/joki/Projects/myfitnessgoals/.steering/02-frontend/seo-strategy.md) when planning new SEO content, blog topics, or market positioning — documents the Balkan-market focus and Croatian content priorities.
5. Read [.steering/02-frontend/i18n.md](/Users/joki/Projects/myfitnessgoals/.steering/02-frontend/i18n.md) for any copy or locale-sensitive UI change.
6. Read [.steering/03-architecture/app-structure.md](/Users/joki/Projects/myfitnessgoals/.steering/03-architecture/app-structure.md) for route layout, auth boundaries, and service-layer expectations.
7. Read [.steering/03-architecture/payments.md](/Users/joki/Projects/myfitnessgoals/.steering/03-architecture/payments.md) for any subscription, billing, or payment work — including mobile-vs-web flow boundaries.

## Index

- `00-core/working-rules.md`
  Repo-wide rules that should be applied by default.
- `01-product/overview.md`
  Product shape, user roles, and current trainer pricing model.
- `02-frontend/seo.md`
  SEO guardrails for landing and marketing pages.
- `02-frontend/seo-strategy.md`
  Balkan-market SEO focus (Croatia + BiH + Serbia + Montenegro), Croatian
  content priorities, dialect-bridge content rules, and competitor map.
- `02-frontend/i18n.md`
  Translation requirements for English and Croatian.
- `03-architecture/app-structure.md`
  High-level architecture, routes, auth model, and API layer notes.
- `03-architecture/payments.md`
  Payments are web-only; mobile shows a "Required Action" prompt directing users to the web (avoids Apple IAP, keeps Stripe direct).

## Update Rule

When adding new recurring guidance:

- Put it in the narrowest relevant steering file.
- Keep the root index updated.
- Prefer short, enforceable rules over long narrative text.
