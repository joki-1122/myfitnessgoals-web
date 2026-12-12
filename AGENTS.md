# AGENTS.md

This is the primary instruction file for repository agents.

Start here, then follow the progressive-disclosure guidance in [.steering/README.md](/Users/joki/Projects/myfitnessgoals/.steering/README.md).

## Core Rules

- Treat `.steering` as the source of truth for repo-specific guidance.
- Read the smallest amount of guidance needed for the task, starting from the root index and then the relevant topic file.
- Preserve existing architecture and patterns unless the task explicitly requires a refactor.

## Non-Negotiable Rules

- Always add or update translations in both English and Croatian for any user-facing copy change.
- When working on the landing page or marketing pages, be careful about SEO every time.
- **DESIGN.md is required** for all pages. Read `DESIGN.md` before building or modifying any page to ensure visual consistency with the design system.
- Before committing, always run formatting, linting, and `pnpm build`.

## What Counts As Translation Work

- UI labels, buttons, headings, helper text, empty states, errors, validation text, metadata, FAQ content, pricing copy, legal copy, and marketing copy.
- If copy is visible to a user in one locale, it must exist in both `messages/en.json` and `messages/hr.json`.

## Landing Page SEO Rule

When changing landing-page content, routes, metadata, or structured data:

- Keep titles and descriptions accurate and specific.
- Maintain canonical URLs and locale alternates.
- Check Open Graph and other metadata when page meaning changes.
- Keep structured data aligned with visible page content.
- Avoid introducing crawl blockers such as accidental `noindex` behavior.

## Pre-Commit Verification

Before creating a commit, run the relevant repo checks:

- Formatting
- Linting
- `pnpm build`

## Releasing

To cut a release (`dev → main` PR, merge, tag, production check), follow [RELEASING.md](RELEASING.md) step by step.

## Steering Map

- Root index: [.steering/README.md](/Users/joki/Projects/myfitnessgoals/.steering/README.md)
- Core rules: [.steering/00-core/working-rules.md](/Users/joki/Projects/myfitnessgoals/.steering/00-core/working-rules.md)
- Product context: [.steering/01-product/overview.md](/Users/joki/Projects/myfitnessgoals/.steering/01-product/overview.md)
- Frontend SEO: [.steering/02-frontend/seo.md](/Users/joki/Projects/myfitnessgoals/.steering/02-frontend/seo.md)
- i18n rules: [.steering/02-frontend/i18n.md](/Users/joki/Projects/myfitnessgoals/.steering/02-frontend/i18n.md)
- App structure: [.steering/03-architecture/app-structure.md](/Users/joki/Projects/myfitnessgoals/.steering/03-architecture/app-structure.md)
