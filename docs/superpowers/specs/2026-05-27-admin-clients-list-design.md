# Admin Clients List Page — Design

**Issue:** [your-org/myfitnessgoals-multiplatform#239](https://github.com/your-org/myfitnessgoals-multiplatform/issues/239)
**Branches:** `feat/admin-clients-list` on `myfitnessgoals-backend` and `myfitnessgoals`
**Author:** Claude (autonomous, user said "figure it out yourself")

## Why

Admins have no centralized view of the client base. They can't tell how many clients exist, who's assigned to a trainer, or whether new signups are trending. The current admin sidebar covers trainers, exercise templates, billing, and webhooks — but the user-side of the platform is invisible.

## What ships

A new `/admin/clients` page with:

1. **Stats strip** at the top: total clients, new (last 30d), new (last 7d), 30-day acquisition mini chart.
2. **Paginated clients table**: avatar/initials, name, email, sex, date of birth, assigned trainer (or `Unassigned`), signup date.
3. **Trainer filter dropdown**: all trainers + `Unassigned` + `All`.
4. **Search input**: by first/last name, by email.
5. **Sidebar link** under Management group.

Out of scope: editing clients, deleting clients, viewing client details, exporting CSV. Read-only browse only.

## Backend

### Domain semantics

A client is _assigned_ if they have a `training_contracts` row where:

- `contract_status = 'active'`
- `deleted_at IS NULL`

If multiple active contracts exist, show the trainer from the most recently created contract. The other trainer count is exposed as `additional_trainers_count` so the UI can render `+N more`.

### Schema

No migrations. All needed tables (`clients`, `accounts`, `trainers`, `training_contracts`) exist.

### Endpoints

```
GET /api/v1/admin/clients
  ?page=1
  &page_size=20
  &search=<string>          # matches name OR email, ILIKE %search%
  &trainer_id=<uuid>        # filter to clients assigned to this trainer
  &unassigned=true          # filter to clients with no active contract
                            # (trainer_id and unassigned are mutually exclusive)
→ 200 PaginatedResponse[AdminClientDto]

GET /api/v1/admin/clients/stats?days=30
→ 200 AdminClientStatsDto {
    total_clients: int,
    new_last_7_days: int,
    new_last_30_days: int,
    daily_signups: [{ date: "2026-05-27", count: 3 }, ...]   # length = days
  }
```

### DTO

```go
type AdminClientDto struct {
    Id                        uuid.UUID  `json:"id"`
    FirstName                 string     `json:"first_name"`
    LastName                  string     `json:"last_name"`
    Email                     string     `json:"email"`
    Sex                       string     `json:"sex"`
    DateOfBirth               time.Time  `json:"date_of_birth"`
    CreatedAt                 time.Time  `json:"created_at"`
    AssignedTrainerId         *uuid.UUID `json:"assigned_trainer_id,omitempty"`
    AssignedTrainerName       *string    `json:"assigned_trainer_name,omitempty"`
    AdditionalTrainersCount   int        `json:"additional_trainers_count"`
}
```

### Repository

`ClientRepository` gains two methods. The first uses a LATERAL subquery to fetch the most recent active contract per client — avoids N+1 and handles the multi-trainer case in one query.

```go
GetPaginatedAdmin(ctx, page, pageSize int, search string, trainerId *uuid.UUID, unassignedOnly bool) ([]AdminClientRow, int64, error)
GetDailyAcquisitionStats(ctx, days int) (totalAllTime int64, last7, last30 int, daily []DailySignup, err error)
```

`AdminClientRow` is a DB-layer struct holding the client + denormalized assigned trainer columns. Converted to `AdminClientDto` in the service.

### Query sketch

```sql
-- list
SELECT
  c.id, c.first_name, c.last_name, a.email, c.sex, c.date_of_birth, c.created_at,
  tc.trainer_id, t.first_name || ' ' || t.last_name AS trainer_name,
  active_contract_count.total
FROM clients c
JOIN accounts a ON a.id = c.id
LEFT JOIN LATERAL (
  SELECT tc.trainer_id, tc.created_at
  FROM training_contracts tc
  WHERE tc.client_id = c.id AND tc.contract_status = 'active' AND tc.deleted_at IS NULL
  ORDER BY tc.created_at DESC LIMIT 1
) tc ON true
LEFT JOIN trainers t ON t.id = tc.trainer_id
LEFT JOIN LATERAL (
  SELECT COUNT(*) AS total
  FROM training_contracts WHERE client_id = c.id AND contract_status = 'active' AND deleted_at IS NULL
) active_contract_count ON true
WHERE c.deleted_at IS NULL
  AND (... search/trainer/unassigned filters ...)
ORDER BY c.created_at DESC
LIMIT $1 OFFSET $2;

-- daily stats (last N days, gap-filled)
SELECT d::date AS day, COALESCE(s.count, 0) AS count
FROM generate_series(CURRENT_DATE - ($1::int - 1), CURRENT_DATE, '1 day') d
LEFT JOIN (
  SELECT DATE_TRUNC('day', created_at)::date AS day, COUNT(*) AS count
  FROM clients
  WHERE deleted_at IS NULL AND created_at >= CURRENT_DATE - ($1::int - 1)
  GROUP BY 1
) s ON s.day = d.date
ORDER BY day ASC;
```

### Service

`AdminClientService` with two methods. Mirrors `AdminExerciseTemplateService` shape — same constructor pattern, same logger usage, same error translation.

### Controller

`AdminClientController` registers two routes under `RequireAdmin` middleware. Reuses `PaginationRequest` (already has `TrainerId` would need adding — currently has `UserId` but not `TrainerId`; we'll add `TrainerId` and `Unassigned` fields). Wait — `PaginationRequest` already has `Assigned *string` and `UserId`. We'll add `TrainerId` (string) and `Unassigned` (\*bool). Simple additive change.

### Wiring

In `cmd/api/main.go`:

```go
adminClientSvc := services.NewAdminClient(clients, trainers, accounts, contracts, logger)
controllers.NewAdminClient(e, adminClientSvc)
```

### Tests

- `admin_client_service_test.go`: happy paths for paginated list (with/without filters) and stats. Use a new `adminClientRepoStub`.
- Existing test stubs that implement `ClientRepository` (7 files): add no-op stubs for the new methods to keep compilation green.

## Frontend

### Files

- New page: `src/app/admin/(dashboard)/clients/page.tsx` — wraps the client component, passes admin token from context.
- New component: `src/app/admin/_components/admin-clients-page.tsx` — table, filters, stats card.
- Modify: `src/lib/adminServices.ts` — add `getAdminClients`, `getAdminClientStats`. Reuse existing `getAdminTrainers` for the filter dropdown.
- Modify: `src/app/admin/_components/admin-sidebar.tsx` — add `{ title: 'Clients', url: '/admin/clients', icon: User }` to `managementItems`.
- New model: `src/models/admin-client.ts` — `AdminClient`, `AdminClientStats` types matching the backend DTOs.

### UX rules

- Search debounced 400ms (mirror exercise templates page).
- Filter changes reset to page 1.
- `Unassigned` selection in trainer dropdown sends `unassigned=true`; specific trainer sends `trainer_id=<uuid>`; `All` sends neither.
- Daily chart is a minimal bar/sparkline (CSS-only, no chart lib for now — keeps bundle small; can upgrade later if needed).
- Stats strip uses the same Card pattern as the existing admin dashboard.
- Page size: 20 (matches exercise templates).

## Acceptance criteria mapping

| Acceptance criterion (from #239)                         | Where implemented                                          |
| -------------------------------------------------------- | ---------------------------------------------------------- |
| Paginated client list loads and navigates without errors | Page + `PaginationControls`                                |
| Total client count is displayed                          | Stats card (`total_clients`)                               |
| Each row shows assigned trainer name (or `Unassigned`)   | Table column, LATERAL subquery in repo                     |
| Trainer filter dropdown filters list in real time        | Select component; reload on change                         |
| Pagination updates correctly when filters applied        | `setPage(1)` on filter change; backend returns true totals |
| Daily client acquisition stats displayed                 | Stats endpoint + sparkline                                 |
| Stats section shows trends over reasonable time range    | 30-day window                                              |

## Risks

- LATERAL subquery on `training_contracts` needs `(client_id, contract_status, deleted_at)` index for big tables. Looking at the schema, `idx_client_updated_deleted` already covers `(client_id, updated_at, deleted_at)` — close enough; if perf becomes an issue we add `(client_id, contract_status) WHERE deleted_at IS NULL`.
- `daily_signups` query gap-fills with `generate_series` — Postgres-only, fine for this stack.
- No client edits ship → cannot test "trainer assignment reflects fresh data" beyond seed; acceptable for read-only browse.

## Deployment order

Backend first (additive — no breaking changes to existing endpoints). Frontend second. Either order is safe since frontend gracefully handles a 404 from `/admin/clients` (NextAuth-protected route, won't render before backend deploys).
