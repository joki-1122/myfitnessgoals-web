---
version: alpha
name: MyFitnessGoals Design System
description: A Stripe-inspired design language adapted for MyFitnessGoals — using the app's signature deep ocean blue primary, a teal accent, and the existing Geist/DM Serif Display type stack. Retains Stripe's weight-300 editorial elegance, tight-radius pill buttons, near-white card surfaces, and structured data density, but swaps the purple-indigo palette for the brand's ocean-blue and teal fitness identity.
---

## Overview

This design system draws inspiration from Stripe's clean, data-dense aesthetic — editorial-density display type at thin weights, structured card layouts, pill CTAs, and generous whitespace — but is grounded in MyFitnessGoals' own color identity. The deep ocean blue (`#0e5d8f`) serves as the primary CTA and brand anchor, while the teal accent (`#16b8b0`) provides a vibrant secondary energy appropriate for a fitness platform. The dark-mode shell uses the app's deep blue-black (`#0d141b`) for a sophisticated dashboard experience.

**Key Principles:**

- **Ocean blue is the brand.** `#0e5d8f` is the signature CTA color — used sparingly, one filled pill per section.
- **Teal is the energy accent.** `#16b8b0` adds fitness vitality as a secondary highlight, chart color, and interactive state.
- **Thin weight typography** — display tiers at weight 300 with tight letter-spacing for editorial elegance.
- **Data-density** — tabular figures for numeric data (workout stats, weights, reps, durations).
- **Stripe-style depth** — subtle blue-tinted shadows, not heavy drop shadows. Cards float gently.
- **Pill buttons** — tight-radius pills with `8px 16px` padding as the primary CTA shape.
- **Dark dashboard shell** — the app's dark mode (`#0d141b` / `#18222c`) mirrors Stripe's dark-app polarity.

## Colors

### Brand & Primary

- **Ocean Blue** (`#0e5d8f`): The brand's signature CTA color. Filled-pill buttons, link emphasis, active states, sidebar highlight.
- **Ocean Blue Deep** (`#0a4e78`): Hover state, press state, gradient mid-stop.
- **Ocean Blue Press** (`#0b3554`): Pressed/active-state lift. Used in `on-primary-container` role.
- **Ocean Blue Soft** (`#67b8e8`): Light blue for dark-mode primary, chart highlights, soft accents.
- **Ocean Blue Subdued** (`#dceffd`): Pale blue fill for tag backgrounds, container surfaces.
- **Teal Accent** (`#16b8b0`): Secondary brand energy — chart color, badge accent, progress indicators, gradient end-stop.
- **Teal Soft** (`#62e3da`): Light-mode teal for dark backgrounds.
- **Teal Subdued** (`#ddf8f5`): Pale teal tag/background fill.

### Surface

- **Canvas** (`#ffffff`): Default card/popover surface.
- **Background** (`#f6f9fc`): Page background — cool-tinted off-white.
- **Canvas Soft** (`#eaf1f7`): Secondary/muted surface, input backgrounds, subtle bands.
- **Hairline** (`#d4dfe8`): 1px borders on cards, tables, dividers.
- **Hairline Input** (`#a8c3de`): Slightly darker border for focused/active inputs.

### Text

- **Ink** (`#13212e`): Default body text. Deep navy, never pure black.
- **Ink Secondary** (`#4d6275`): Secondary/helper text on light surfaces.
- **Ink Mute** (`#6e8192`): Tertiary text, captions, table labels, placeholder text.
- **On Primary** (`#ffffff`): Text on blue/teal/dark surfaces.

### Dark Mode Surface

- **Dark Background** (`#0d141b`): Dark mode page background.
- **Dark Card** (`#18222c`): Dark mode card/popover surface.
- **Dark Secondary** (`#22313d`): Dark mode muted/secondary surface.
- **Dark Border** (`#314351`): Dark mode borders.

### Semantic

- **Success** (`#1fa971`): Positive states, completed workouts, PRs.
- **Warning** (`#a36b0f`): Caution states, expiring contracts.
- **Error** (`#b83b3b`): Error states, failed actions.
- **Info** (`#2b7fc5`): Informational states, tips.

## Typography

### Font Family

The type stack uses **Geist Sans** (primary UI font) and **DM Serif Display** (display headings), with **Geist Mono** for code and tabular data. This replaces Stripe's proprietary Sohne with the app's existing, well-matched stack.

- **Display/Heading**: DM Serif Display for hero headlines, Geist Sans at weight 300 for section headings.
- **Body/UI**: Geist Sans at weight 300 for body (matching Stripe's thin-weight editorial feel), weight 400 for buttons and captions.
- **Monospace/Tabular**: Geist Mono for code snippets and tabular numeric data.

### Hierarchy

| Token          | Font             | Size | Weight | Line Height | Letter Spacing | Use                                     |
| -------------- | ---------------- | ---- | ------ | ----------- | -------------- | --------------------------------------- |
| `display-xxl`  | DM Serif Display | 48px | 400    | 1.05        | -0.5px         | Hero headline                           |
| `display-xl`   | DM Serif Display | 40px | 400    | 1.1         | -0.4px         | Section opener                          |
| `display-lg`   | Geist Sans       | 32px | 300    | 1.1         | -0.5px         | Card title / sub-section                |
| `display-md`   | Geist Sans       | 26px | 300    | 1.15        | -0.3px         | Compact card title                      |
| `heading-lg`   | Geist Sans       | 22px | 300    | 1.3         | -0.2px         | Page section heading                    |
| `heading-md`   | Geist Sans       | 20px | 300    | 1.4         | -0.1px         | Section sub-heading                     |
| `heading-sm`   | Geist Sans       | 18px | 300    | 1.4         | 0              | Mini-section label                      |
| `body-lg`      | Geist Sans       | 16px | 300    | 1.5         | 0              | Marketing body lead                     |
| `body-md`      | Geist Sans       | 15px | 300    | 1.5         | 0              | Default UI body                         |
| `body-tabular` | Geist Mono       | 14px | 400    | 1.4         | -0.4px         | Numeric data (weights, reps, durations) |
| `button-md`    | Geist Sans       | 16px | 400    | 1.0         | 0              | Pill button label                       |
| `button-sm`    | Geist Sans       | 14px | 400    | 1.0         | 0              | Compact pill label                      |
| `caption`      | Geist Sans       | 13px | 400    | 1.4         | -0.3px         | Helper, table labels                    |
| `micro`        | Geist Sans       | 11px | 300    | 1.4         | 0              | Fine print                              |
| `micro-cap`    | Geist Sans       | 10px | 500    | 1.15        | 0.5px          | All-caps eyebrow, badge text            |

### Principles

- **Thin weight for body/display.** Body and display tiers at weight 300 — the editorial-light feel inspired by Stripe's Sohne thin.
- **Tight letter-spacing on display.** Negative tracking on larger sizes for density and sophistication.
- **Tabular figures for fitness data.** Any cell rendering weights, reps, sets, durations, or numeric stats uses `font-variant-numeric: tabular-nums` with tight tracking.
- **DM Serif Display for impact.** Used sparingly on hero headlines and key marketing moments — the serif brings warmth and personality to the fitness brand.

## Layout

### Spacing System

- **Base unit**: 4px (Tailwind default scale).
- **Key tokens**: `1px` · `2px` · `4px` · `8px` · `12px` · `16px` · `20px` · `24px` · `32px` · `48px` · `64px`.
- **Section padding**: 48–64px on internal pages; 24–32px within dashboard/card surfaces.
- **Card internal padding**: 24px on standard cards; 32px on feature/hero cards.

### Grid & Container

- Internal pages use the sidebar + main content layout with `container mx-auto` and `px-4 lg:px-6`.
- Card grids: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`.
- Stat grids: `grid grid-cols-2 lg:grid-cols-4 gap-4`.

### Whitespace Philosophy

Generous whitespace between sections (`space-y-6` / `space-y-8`). Cards breathe with `p-5` or `p-6` internal padding. The dashboard uses subtle gradient backgrounds to differentiate content zones without heavy borders.

## Elevation & Depth

| Level | Treatment                                                                       | Use                          |
| ----- | ------------------------------------------------------------------------------- | ---------------------------- |
| 0     | Flat                                                                            | Default surface              |
| 1     | `shadow-subtle`: `0 1px 2px rgba(19,33,46,0.04), 0 1px 3px rgba(19,33,46,0.06)` | Card resting state           |
| 2     | `shadow-card`: `0 1px 3px rgba(19,33,46,0.04), 0 4px 12px rgba(19,33,46,0.04)`  | Elevated cards, hover states |
| 3     | `shadow-lg` with `-translate-y-0.5`                                             | Card hover lift              |

### Shadow Philosophy

Shadows are blue-tinted (using the ink color `rgba(19,33,46,...)`) not pure black — this gives the depth system a warm, cohesive feel that matches the navy text color. Dark mode shadows shift to darker `rgba(0,0,0,...)` values.

## Shapes

### Border Radius Scale

| Token  | Value           | Use                                    |
| ------ | --------------- | -------------------------------------- |
| `xs`   | 4px             | Tags, small elements                   |
| `sm`   | 6px             | Form inputs, small cards               |
| `md`   | 8px             | Compact cards, alerts                  |
| `lg`   | 10px (0.625rem) | Default card radius, primary container |
| `xl`   | 14px            | Feature cards, large containers        |
| `pill` | 9999px          | All buttons, badges, tags              |

## Components

### Buttons

**`button-primary-pill`** — the dominant CTA.

- Background `#0e5d8f`, text `#ffffff`, Geist Sans 16px weight 400, padding `8px 16px`, rounded pill (9999px).
- Hover: background `#0a4e78` with elevated shadow.
- Pressed: background `#0b3554`.

**`button-secondary`** — outline-style alternative.

- Background `#ffffff`, text `#0e5d8f`, 1px solid `#0e5d8f` border, same pill geometry.

**`button-teal`** — secondary CTA with brand energy.

- Background `#16b8b0`, text `#103a37`, same pill geometry. Used for positive/fitness actions.

**`button-ghost`** — minimal inline action.

- Background transparent, text `#13212e`, hover background `#eaf1f7`.

**`button-on-dark`** — for dark surfaces.

- Background `#18222c`, text `#e7f0f7`, same pill geometry. Border `1px solid #314351`.

### Cards & Containers

**`card-feature`** — standard content card.

- Background `#ffffff`, padding `24px`, rounded `lg` (10px), 1px `#d4dfe8` border, shadow-subtle.
- Hover: shadow-card with `-translate-y-0.5` lift.

**`card-stat`** — dashboard stat card.

- Background `#ffffff`, padding `20px`, rounded `lg`, 1px `#d4dfe8` border.
- Contains: icon container (colored bg at 10% opacity) + value (heading-lg) + label (caption).

**`card-highlighted`** — featured/emphasized card.

- Background `#0e5d8f`, text `#ffffff`, padding `24px`, rounded `lg`.
- The inverted ocean-blue card — used for featured items, onboarding CTAs.

**`card-teal-band`** — warm teal interlude.

- Background `#ddf8f5`, text `#13212e`, padding `24px`, rounded `lg`. Breaks up the blue/white rhythm with teal energy.

### Inputs & Forms

**`text-input`** — standard form field.

- Background `#eaf1f7` (modern variant) or `#ffffff`, text `#13212e`, padding `12px 16px`, rounded `xl` (14px), height `48px`.
- Focus: background `#ffffff`, border `#0e5d8f`, ring `2px #0e5d8f/20`.

### Navigation

**`sidebar`** — left sidebar navigation.

- Background `#ffffff` (light) / `#18222c` (dark).
- Active item: background `#0e5d8f`, text `#ffffff`.
- Hover: background `#eaf1f7` (light) / `#22313d` (dark).
- Collapsible to icon-only mode.

### Badges & Pills

**`badge-default`** — standard badge.

- Rounded-full pill, text `11px weight 500`, colored background at 10% opacity + matching text.
- Variants: success (green), warning (amber), error (red), info (blue), neutral (gray).

**`pill-tag-soft`** — subdued tag.

- Background `#dcefdc`, text `#0e5d8f`, Geist Sans 10px weight 500, padding `4px 8px`, rounded pill.

### Signature Patterns

**Stat Card Grid** — 4-column grid of stat cards, each with colored icon container, large numeric value, and muted label. The primary data-dense pattern for dashboard surfaces.

**Tabbed Interface** — clean tab bar for detail views (Overview / Routines / Workouts). Active tab: bottom border `#0e5d8f`, bold text. Inactive: muted text, no border.

**Search + Table** — search input with debouncing above a clean data table. Sticky headers, hover rows, pagination controls. The primary pattern for client/trainer list views.

**Profile Header** — avatar + name + role badge + quick-stat pills. Used at the top of client and trainer detail pages.

## Animation

### Motion

- **Framer Motion** with stagger children (0.03s delay between siblings).
- **Item entrance**: fade-in + slide-up (8px) over 250ms ease-out.
- **Card hover**: `transition-all duration-200` with shadow and transform.
- **Respects `prefers-reduced-motion`** — no animation when user prefers reduced motion.

### Transitions

- All interactive elements: `transition-all duration-200`.
- Smooth color transitions on themed elements.
- Collapsible sidebar: 200ms ease animation.

## Do's and Don'ts

### Do

- Reserve `#0e5d8f` for filled CTAs and active states — it should appear sparingly, one filled primary button per section.
- Use `#16b8b0` as the energy accent — charts, progress indicators, positive fitness highlights.
- Render display headings at weight 300 with tight letter-spacing for editorial elegance.
- Use `font-variant-numeric: tabular-nums` on every numeric cell (weights, reps, sets, durations).
- Pair data-dense tables with clean search and filter controls.
- Use blue-tinted shadows (`rgba(19,33,46,...)`) for cohesive depth.
- Apply consistent `rounded-lg` (10px) on cards and `rounded-pill` on buttons.

### Don't

- Don't use `#0e5d8f` as body text color — it's a CTA and accent color, not a reading color.
- Don't add colors outside the documented palette without updating this file.
- Don't use heavy drop shadows — the system relies on subtle, blue-tinted elevation.
- Don't shrink button padding below `8px 16px` — the tight pill is part of the brand feel.
- Don't render numeric data without tabular figures — it breaks the data-density signature.
- Don't mix border-radius values on the same element type — cards are always `rounded-lg`, buttons always `pill`.

## Responsive Behavior

### Breakpoints

| Name    | Width       | Key Changes                                     |
| ------- | ----------- | ----------------------------------------------- |
| Wide    | ≥ 1440px    | Full sidebar + content; 4-column stat grids     |
| Desktop | 1024–1439px | Default layout; 3-column card grids             |
| Tablet  | 768–1023px  | Sidebar collapses to icons; 2-column grids      |
| Mobile  | < 768px     | No sidebar (hamburger); 1-column stacked layout |

### Touch Targets

- Buttons hit >= 40x40px on mobile.
- Form fields stay at 44px minimum height on mobile.
- Card tap targets have adequate padding for touch.

### Collapsing Strategy

- Display sizes stair-step through breakpoints (48 -> 40 -> 32 -> 26px).
- Stat grids collapse: 4 -> 2 -> 1 column.
- Sidebar: full -> icons only -> hidden (hamburger menu).
- Tabbed interfaces stack vertically on mobile.

## Dark Mode

The dark mode shell inverts to deep blue-black surfaces while maintaining the same structural patterns:

- **Background**: `#0d141b`
- **Cards**: `#18222c`
- **Primary**: `#67b8e8` (lighter ocean blue for dark surfaces)
- **Text**: `#e7f0f7` (off-white)
- **Borders**: `#314351`
- **Shadows**: Darker, using `rgba(0,0,0,...)` values
- **Teal accent**: `#62e3da` (lighter teal for dark surfaces)

All component patterns apply identically in dark mode — only colors change, not structure or spacing.

## Iteration Guide

1. Focus on ONE component at a time.
2. Reference color hex values directly from this document.
3. Use the app's CSS custom properties (`var(--primary)`, `var(--teal-accent)`, etc.) in implementation — the hex values here are the source-of-truth reference.
4. Default body to Geist Sans 15px weight 300; use Geist Mono for any numeric/stat cell.
5. Test all changes in both light and dark mode.
6. Maintain the pill shape for all buttons — no rounded-rectangle buttons.
7. Keep the data-dense philosophy: clean tables, stat cards, and tabbed interfaces over decorative elements.
