# SEO Rules

Use this file for landing-page and marketing-page work.

## Apply This Whenever You Touch

- `src/components/landing/`
- localized landing routes
- pricing, FAQ, features, testimonials, contact, or legal marketing copy
- metadata, canonical URLs, alternate locales, Open Graph, or structured data

## Rules

- Keep page metadata accurate to the visible page content.
- Maintain unique titles and descriptions for distinct pages.
- Preserve canonical URLs and locale alternates.
- Update structured data when pricing, FAQ answers, or page meaning changes.
- Avoid accidental regressions such as broken canonicals, stale descriptions, or mismatched schema content.
- Keep landing pages lightweight and avoid unnecessary client-side behavior.

## Pricing And FAQ Changes

When pricing or FAQ content changes:

- Update visible copy.
- Update metadata if the page positioning changed.
- Update JSON-LD if offer ranges, counts, or FAQ answers changed.

## Testimonials And Reviews

The landing page renders App Store reviews as plain DOM text. Some quotes shown on `/hr` are Croatian translations of reviews originally written in English (Jack Nickols, FantasticFour1234, Ivka123zt). The originals live on the App Store.

**Hard rule: do NOT add `Review`, `AggregateRating`, or any review-related Schema.org JSON-LD for translated quotes.**

[Google's structured data policy](https://developers.google.com/search/docs/appearance/structured-data/sd-policies#reviews) requires review markup to contain the author's verbatim words. Marking up a translated quote with the original author's name would violate that policy — risking rich-result demotion or structured-data spam penalties.

If real `Review`-schema social proof is ever needed:

- Mark up only the same-language original reviews (e.g. the 3 Croatian originals on `/hr`, the 3 English originals on `/en`).
- Never wrap a translated quote in `Review` markup, even with a disclosure label.
- Prefer linking out to the App Store / Play Store listing for the canonical aggregate rating.

This rule applies to anything in `src/components/landing/Testimonials.tsx`, any future testimonial component, and any page that quotes user reviews.

## Definition Of Done

- Page copy is correct.
- Metadata is still accurate.
- Structured data matches the rendered content.
- English and Croatian content both exist.
