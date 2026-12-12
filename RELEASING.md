# Releasing

How a release of the MyFitnessGoals web app is cut. This file is written for AI agents as well as people:
follow it step by step and don't improvise.

> **Confirmation rule:** steps 2–4 change shared branches or ship to production. Show the user what will
> happen (a dry run where one exists) and get an explicit "yes" **before each step**. A "yes" for one step
> does not cover the next.

## TL;DR

```
dev ──(1) pre-flight──(2) release PR dev → main──(3) merge commit──(4) tag vX.Y.Z on main
                                                       │
                                                       └─ push to main → Vercel production deploy
```

| #   | Step                                | How                                    | Outward-facing?           |
| --- | ----------------------------------- | -------------------------------------- | ------------------------- |
| 1   | Pre-flight checks                   | commands below                         | no                        |
| 2   | Open the release PR `dev → main`    | `release-pr-dev-main` skill            | opens a PR                |
| 3   | Merge the release PR (merge commit) | `gh pr merge --merge`                  | **deploys to production** |
| 4   | Tag the release commit on `main`    | `git tag -a` + `git push origin <tag>` | pushes a tag              |
| 5   | Verify production                   | Vercel + smoke test                    | no                        |
| 6   | Release notes (only if asked)       | `partner-changelog` skill              | no                        |

## Branch model and conventions

- All work lands on **`dev`** through PRs (see the `pr-workflow` skill). **`main`** only receives release
  merges from `dev`, and the rare hotfix.
- A release is a **merge commit** on `main` titled `release: vX.Y.Z - <short summary>`, plus an
  **annotated** tag `vX.Y.Z` on that commit.
- Titles always start with lowercase `release:`. Keep the summary short, outcome-focused and lowercase
  except product names (e.g. `release: v1.0.2 - hreflang fix and body metrics graph`).
- `main` is **never** merged back into `dev`. Old release merge commits showing up in
  `git log origin/dev..origin/main` is expected; don't "fix" it.
- Versions use semver with a leading `v`:
  - **patch** (`v1.0.1 → v1.0.2`) for fixes and small polish. This is the default.
  - **minor** (`v1.0.2 → v1.1.0`) for new user-facing features.
  - **major** for big breaking changes or redesigns (rare).
- **There is no version file to bump.** `package.json` stays at `0.1.0`; the git tag is the version.

### Where things deploy

| Ref            | Deploys to                                     | Mechanism                                                                                      |
| -------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| push to `dev`  | dev server                                     | `.github/workflows/deploy.yml` builds and pushes `ghcr.io/your-org/myfitnessgoals-web:latest` |
| push to `main` | **production**, https://www.myfitnessgoals.app | Vercel Git integration (`vercel.json`), automatic                                              |
| tag `vX.Y.Z`   | nothing                                        | version record only, used as the anchor for the next release PR and the partner changelog      |

**Merging the release PR is what ships to production.** There is no extra deploy step and no staging stop
on `main`.

CI (`.github/workflows/ci.yml`: lint, typecheck, Prettier, build) and the AI PR review only run on PRs
**into `dev`**. The release PR into `main` gets **no CI checks**, so the pre-flight below is the gate.

## 1. Pre-flight

```bash
git fetch origin --tags
git switch dev && git pull --ff-only origin dev
git status                                     # must be clean
git describe --tags --abbrev=0 origin/main     # last release tag, e.g. v1.0.1
git log -1 --format='%s' --grep='^release:' origin/main   # last release merge, e.g. "release: v1.0.2 - ..."
git log --oneline origin/main..origin/dev      # what is about to ship
```

- **The last two commands must agree.** If the latest `release:` commit on `main` has a higher version
  than the latest tag, the previous release was never tagged. Stop and tell the user; offer to tag that
  commit first (step 4). Otherwise the release script will propose a version that already shipped.
- If `origin/main..origin/dev` is empty, there is nothing to release. Stop.
- Run the same checks CI runs, on the `dev` you are about to ship:

  ```bash
  pnpm install --frozen-lockfile
  pnpm format:check
  pnpm lint
  pnpm tsc --noEmit
  pnpm build
  ```

- Check that the PRs merged into `dev` since the last release had green CI
  (`gh pr list --base dev --state merged --limit 20`, then `gh pr checks <PR#>` for anything doubtful).
- **Backend dependency:** if any commit relies on new API endpoints or fields, check those are already
  live on the production backend (`myfitnessgoals-backend`, see its `RELEASING.md`). The web app must not
  ship ahead of the API it calls. Ask the user if you are not sure.
- Show the user the commit list and agree on **patch / minor / major** and the version.

## 2. Open the release PR (`dev → main`)

Use the **`release-pr-dev-main`** skill. Always dry-run first and show the user the title and body:

```bash
python3 ~/.claude/skills/release-pr-dev-main/scripts/create_release_pr.py --base main --head dev --version vX.Y.Z --dry-run
python3 ~/.claude/skills/release-pr-dev-main/scripts/create_release_pr.py --base main --head dev --version vX.Y.Z \
  --title-summary "<short outcome-focused summary>"
```

- Always pass `--version` so the PR matches the version agreed in step 1.
- The script refuses to open a duplicate PR if one is already open for `dev → main`.
- The body may say `fallback because vX.Y.Z is not in dev history`. That is normal: the tag sits on the
  release merge commit on `main`, which `dev` never contains.

If the skill isn't available:

```bash
gh pr create --base main --head dev --title "release: vX.Y.Z - <short summary>" --body-file <notes.md>
```

## 3. Merge the release PR → production deploy

Warn the user that **merging deploys to production**, then, after an explicit "yes":

```bash
gh pr merge <PR#> --merge --subject "release: vX.Y.Z - <short summary>"
git fetch origin
git log -1 --oneline origin/main               # must show the release: merge commit
```

- Always a **merge commit**. Never squash or rebase.
- Never pass `--delete-branch` (it would delete `dev`).
- Never push directly to `main` or force-push it.

## 4. Tag the release commit

Do this right after the merge. Don't skip it: the next release PR and the partner changelog both read the
latest tag.

```bash
git fetch origin
git log -1 --oneline origin/main               # must be the release: merge commit from step 3
git tag -a vX.Y.Z -m "vX.Y.Z" origin/main
git push origin vX.Y.Z
```

- Tags are annotated, with the bare version as the message (matches every existing tag).
- Tag `origin/main`, never `dev` or a local commit.
- Never move, delete or force-push a tag. If a tag points at the wrong commit, stop and ask the user.
- Pushing a tag triggers nothing. GitHub Releases are not used in this repo; only create one if the user
  asks (`gh release create vX.Y.Z --title "vX.Y.Z" --notes-file <notes.md>`).

## 5. Verify production

- Check the production deployment for the release commit in the Vercel dashboard (project
  `myfitnessgoals`), or with `vercel ls --prod` if the CLI is logged in. Wait for it to be **Ready**; if
  the build failed, read the build log and report it before doing anything else.
- Smoke-test https://www.myfitnessgoals.app: landing page in English and Croatian (`/hr`), sign-in, and the
  main page or flow each shipped change touched. Check the browser console for errors.
- **Rollback**, only after the user agrees: use Vercel's instant rollback to the previous production
  deployment (dashboard, or `vercel rollback`), then fix forward through `dev` with a patch release. Don't
  revert commits on `main` by hand.

## 6. Release notes

Only when the user asks:

- **`partner-changelog`** skill: a non-technical "what's new" for partners covering all three repos. It
  relies on the tags from step 4.

## Hotfix

1. **Preferred:** land the fix on `dev` through a normal PR, then run steps 1–5 as a **patch** release.
2. If `dev` holds unreleased work that must not ship yet, **stop and ask the user**. With their go-ahead:
   branch `hotfix/<slug>` from `origin/main`, run the pre-flight checks locally (there is no CI on PRs to
   `main`), open a PR to `main`, merge it with a merge commit, then tag a **patch** version (step 4).
3. Make sure the same fix also lands on `dev` (a PR to `dev`, or a cherry-pick the user approves),
   because `main` is never merged back into `dev`.

## Don'ts

- ❌ Don't merge to `main`, push a tag or roll back production without an explicit "yes" for that step.
- ❌ Don't squash- or rebase-merge the release PR, and don't pass `--delete-branch`.
- ❌ Don't push to `main` directly or force-push it.
- ❌ Don't tag `dev`, a local commit, or a version that was already used.
- ❌ Don't move, delete or force-push tags.
- ❌ Don't merge `main` back into `dev`.
- ❌ Don't bump `package.json` or write a `CHANGELOG.md` (e.g. via gstack `/ship`). The tag is the version.
- ❌ Don't ship web changes that depend on backend changes that aren't in production yet.
