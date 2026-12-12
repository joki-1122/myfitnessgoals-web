# Working Rules

These rules apply to every task unless a more specific steering document adds detail.

## Required

- Follow the guidance in `AGENTS.md` first.
- Keep changes scoped to the task.
- Do not introduce conflicting patterns when an existing repo pattern already exists.
- Update related documentation when you add a new durable rule or workflow.

## User-Facing Copy

- Any user-facing copy change must be reflected in both English and Croatian.
- Do not leave one locale behind, even for small UI text changes.

## Marketing And Landing Work

- Treat SEO as part of the acceptance criteria for landing-page changes.
- Visible content, metadata, and structured data must stay aligned.

## Quality Bar

- Prefer small, composable changes.
- Preserve type safety and existing architectural boundaries.
- Verify changes locally when practical.

## Before Commit

- Always run formatting checks or formatting fixes as appropriate.
- Always run linting.
- Always run `pnpm build`.
