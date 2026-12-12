# SEO Strategy: Balkan Market Focus

Read this whenever planning new SEO content, landing pages, blog posts, or
marketing copy. Pair with [seo.md](./seo.md) (technical rules) and
[../03-architecture/payments.md](../03-architecture/payments.md) (Apple IAP
boundary).

## The Decision

**Primary SEO target market**: Croatia + Bosnia & Herzegovina + Serbia + Montenegro.
**Secondary**: English-speaking markets (long-tail variants only).

This was decided in May 2026 after analysing 90 days of Google Search Console
data alongside competitor research.

### Evidence

GSC (Feb–May 2026):

- Croatia: 21 clicks / 588 impressions, average position 16
- US: 6 clicks / 975 impressions, average position 45
- UK: 1 click / 280 impressions, average position 50
- Croatian landing pages hit position 6–10 on multiple queries; English
  pages are stuck at position 45–65 on saturated commercial keywords

Croatian/Bosnian/Serbian (Latin) form a dialect continuum with ~95% mutual
intelligibility. Bosnian and Serbian searchers already consume Croatian
content; this is normal in the market (see Fit Alert at fitalert.me using a
Montenegrin TLD to list gyms across the region, Musclemind explicitly
positioning as the "best fitness app in the Balkans").

### Why English is deprioritised (not abandoned)

English commercial keywords ("personal trainer software", "workout tracker",
"client progress tracking") are dominated by well-funded SaaS competitors
(Trainerize, TrueCoach, MyPTHub, PT Distinction). The site cannot win those
SERPs without significant backlink investment and content depth. English SEO
is a paid-acquisition channel for this product right now, not an organic
channel. Long-tail English variants where competition is thin are still fair
game.

## Implementation Rules

### Hreflang for Balkan reach

Croatian content is exposed under regional variants pointing at the same
`/hr/` URL:

- `hr` (the base — already emitted by the `routing.locales` loop) covers all
  Croatian speakers globally including Croatia. **Do not also add `hr-HR`** —
  Google explicitly warns against duplicating a base language code with the
  default region pointing at the same URL.
- `hr-BA` — Croatian language used by the Bosnian Croat community
  (a genuinely distinct signal from base `hr`)
- `bs`, `bs-BA` — Bosnian
- `sr-Latn`, `sr-Latn-RS`, `sr-Latn-ME` — Serbian Latin script in Serbia and
  Montenegro

Latin script only. `sr-Cyrl-*` is intentionally not declared — the site
publishes no Cyrillic content, so declaring it would lie to Google.

The helper lives at [`src/lib/hreflang.ts`](../../src/lib/hreflang.ts) and
applies to every localized public page. When adding a new locale-aware page,
use `buildHreflangLanguages()` instead of hand-rolling
`Object.fromEntries(...)` + `'x-default'`.

### Dialect bridging in body content

Croatian, Bosnian, Serbian (Latin), and Montenegrin are intelligible but
spelling drifts (`tijelo` vs `telo`, `vježba` vs `vežba`, `kruh` vs `hleb`).
The pattern:

1. **One Croatian page per topic.** Never create separate `sr` or `bs`
   locales — duplicate content risk, no architecture support, and the
   dialect-bridge technique covers the demand efficiently.
2. **Schema.org `alternateName`** in JSON-LD with 4–5 variant phrasings per
   article. Implemented via the optional `alternateNames` field on
   `BlogPostContent` in `src/data/blog/posts.ts`.
3. **One FAQ question per article uses the alternate spelling naturally** —
   no parenthetical translation announcements ("u srpskoj varijanti…"
   reads as unprofessional and is unnecessary; the words are mutually
   intelligible).
4. **Vary internal anchor text** when linking between articles — this is
   normal editorial behaviour, not localisation.

### Content priorities (ranked)

Where to invest content time:

1. **Croatian blog posts on near-breakthrough topics** — rekompozicija, zona
   2, walking pad, hyrox, kreatin already rank position 6–10 in HR. One
   round of depth + dialect bridge per post pushes them into top 5.
2. **Croatian landing pages for commercial queries** — `aplikacija za
teretane`, `softver za osobne trenere`, `online treninzi`,
   `aplikacija za personalne/privatne trenere`. Exact-match HR slugs sit at
   position 12–30 with thin competition.
3. **Topical Croatian content with regulatory/local hooks** — Fiskalizacija
   2.0, Croatian sport/fitness scene specifics, local Hyrox events.
4. **EN long-tail variants** — e.g. "personal trainer software for small
   studios", "client invoicing software for coaches". Only worth it if
   competition is thin.
5. **EN head terms** — do not invest organic SEO time here. Pursue paid
   acquisition for the English market instead.

### What NOT to do

- **Don't create new locales** (`sr`, `bs`, `sr-Cyrl`). Dialect bridges +
  hreflang variants cover the same demand without doubling the page count.
- **Don't write English content that goes head-to-head** with Trainerize,
  TrueCoach, MyPTHub, etc. on commercial keywords. You'll burn content
  budget for ranking that does not come.
- **Don't surface MFG plan pricing on any public page.** See
  [payments.md](../03-architecture/payments.md) — Apple IAP boundary.
- **Don't write comparison pages that include MFG's pricing.** Feature-only
  comparisons are fine; pricing comparisons are not.
- **Don't translate Croatian content into Bosnian or Serbian as separate
  pages.** Google treats them as duplicates and ranks neither well.

## Apple IAP intersection (read both)

The Apple IAP guardrail (see payments.md) intersects with SEO content. The
line:

| Money flow                                      | IAP applies?               | Safe on marketing site?      |
| ----------------------------------------------- | -------------------------- | ---------------------------- |
| Trainer → MFG (subscription)                    | ✅ Yes — IAP territory     | ❌ Avoid in public copy      |
| Trainer ↔ MFG plan tiers, checkout copy         | ✅ Yes                     | ❌ Stays in `/billing/` only |
| Trainer → end-client (coaching session billing) | ❌ No — real-world service | ✅ Market freely             |
| Feature-only competitor comparisons             | —                          | ✅ Fine                      |
| Comparisons that include MFG's prices           | ✅ Yes                     | ❌ Out                       |

The fiskalizacija landing page (`/hr/fiskalna-aplikacija-za-trenere`) is
explicitly trainer→end-client invoicing — a real coaching service —
which is outside IAP scope (same carve-out as Uber, Mindbody, Booksy).

## Competitor map (May 2026)

Reference; update when the landscape shifts.

| SERP category                                           | Top competitors                                                               | MFG fit                                  |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------- |
| Gym management software (`aplikacija za teretane`)      | GYM-DESK, Fitovision, GoFitness, GymAdmin.hr, Fitbrry                         | ❌ Wrong category — pivot or accept loss |
| Personal trainer software (`softver za osobne trenere`) | Smart Training Online (local); Trainerize, TrueCoach, MyPTHub (international) | ✅ MFG's category                        |
| Consumer fitness app                                    | Musclemind.app (€12/mo, Balkan-targeted)                                      | Different game — B2C                     |
| Client invoicing for trainers                           | None obviously targeting from PT-software angle (May 2026)                    | ✅ Open moat                             |

## Operational

- After deploying new SEO content, submit the sitemap in Google Search
  Console for faster pickup.
- Re-validate "Not found (404)" and "Page with redirect" GSC groups after
  any middleware redirect changes.
- If a Croatian page gets stuck in "Crawled - currently not indexed" for
  more than a month, the content quality signal is the problem, not the
  technical setup. Improve depth or remove the page from the sitemap.

## Related

- [seo.md](./seo.md) — technical SEO rules (metadata, canonicals, schema)
- [i18n.md](./i18n.md) — translation requirements
- [../03-architecture/payments.md](../03-architecture/payments.md) — Apple IAP
  boundary; payments are web-only
- [`src/lib/hreflang.ts`](../../src/lib/hreflang.ts) — Balkan hreflang helper
- [`src/lib/slug-recovery.ts`](../../src/lib/slug-recovery.ts) — cross-locale
  slug recovery middleware
