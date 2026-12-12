# Payments & Subscriptions

These rules apply to any work involving subscriptions, billing, or payment flows.

## Platform Boundary

- Payment flows are **web-only**. Stripe Checkout, Customer Portal, and any card-entry, plan-change, or upgrade UI must live in the web app.
- Mobile clients must **not** host payment UI. Instead, display a "Required Action" prompt that directs the user to complete payment on the web.

## Why

- Keeps the app outside Apple's in-app purchase requirements (no 30% cut, no IAP review pitfalls).
- Lets us keep Stripe as the single integration and source of truth for billing.

## Applies To

- Subscription start, upgrade, downgrade, reactivation, cancel.
- Card add, update, or remove.
- Invoices, receipts, and dunning recovery flows.

## Landing Page Surface

The public landing page (`src/app/[locale]/` and everything under `src/components/landing/`) is linked from the App Store and Google Play listings as the developer website. Apple reviewers visit it during app review.

**Hard rule: do NOT expose payment, pricing, plan, or subscription information on any landing or marketing page reachable from `myfitnessgoals.app` without authentication.**

Concretely, the following are forbidden on landing / marketing surfaces:

- Plan names with prices (`"Pro — €X/month"`, `"Starter — €Y"`).
- Currency amounts of any kind, including `tax_notice`-style fine print that references VAT or fees.
- "Subscribe", "Buy", "Upgrade", "Start trial", or "Choose plan" CTAs.
- Links to `/billing`, `/subscribe`, Stripe Checkout URLs, or Customer Portal URLs.
- `Offer` / `Product` / `PriceSpecification` Schema.org JSON-LD with non-zero `price` values for paid plans.
- Comparison tables that imply tiered paid plans, even without exact prices.

Permitted (positioning copy, not payment surface):

- "MyFitnessGoals is free for athletes."
- "Trainers manage clients on the web app."
- Feature descriptions of what the product does, without dollar amounts or tier names.
- The existing `SoftwareApplication` JSON-LD `Offer` with `price: '0'` (the app itself is free to install — this reflects reality, not a paid offer).

### Why this extends beyond the mobile binary

The mobile-only rule in the section above already protects the iOS binary. But:

1. The App Store listing links to the developer website, so Apple reviewers see the landing page.
2. Apple's anti-steering provisions (App Store Review Guideline 3.1.3) historically restrict in-app references to external payment. Reviewers have flagged developer websites that present clear "subscribe outside the app" funnels.
3. Even if the current letter of the rules allows external pricing pages (post-2024 settlements), the practical risk of review rejection is lowest when the website avoids being read as a steering surface.

The safe posture: landing pages describe the product and route users into the apps; payment lives behind authentication.

### What this means in practice

- Keep pricing copy out of `src/components/landing/` and the `Landing.*` namespaces in `messages/*.json`. If pricing copy is ever needed (for a trainer-only subdomain — see below), put it under a non-`Landing.*` namespace such as `Trainers.pricing` or `Billing.pricing` so its scope is unambiguous from the key path alone.
- If a public pricing page is ever needed for B2B trainer outreach, build it on a separate subdomain (e.g. `partners.myfitnessgoals.app` or `trainers.myfitnessgoals.app`) that is **not** linked from the App Store / Play Store listing. Document that decision back into this file.
- Authenticated billing routes (`/billing`, `/admin/(dashboard)/billing`) are unaffected — they live behind login and are not part of the landing surface.

## Related

- Backend canonical rule: [myfitnessgoals-backend `.steering/workflows/payments.md`](../../../myfitnessgoals-backend/.steering/workflows/payments.md) — defines how the API never returns Stripe identifiers, amounts, or payment-required error codes to mobile clients. This frontend rule is the landing-page complement of that boundary.
