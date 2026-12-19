# CampusPulse AI

**One campus. One platform. Smarter solutions.**

CampusPulse AI is a Next.js campus operations app with a distinctive Forest/Ivory editorial design system. Phase 2 turns the Phase 1 foundation into a real, database-backed issue-management workflow: students report and track issues, campus operations reviews and assigns them, and maintenance staff works them to closure.

---

## What works now

- **Student reporting** — validated title, description, category, building, area, floor, room and landmark, plus up to four photos (JPG/PNG/WebP, 5 MB each).
- **Real issue records** — monthly `CP-YYMM-NNN` complaint IDs allocated inside the create transaction; images stored under `uploads/` and served only through an authenticated route.
- **Automated triage abstraction** — `src/lib/ai/analyze-issue.ts` returns a clearly labelled rule-based fallback (`mode: "rules"`) when no AI provider is configured. It never claims to be AI. Suggestions are stored separately from the admin's final decision.
- **Status lifecycle** — `REPORTED → UNDER_REVIEW → APPROVED → ASSIGNED → IN_PROGRESS → ON_HOLD | RESOLVED`, plus `REJECTED`. Transitions are validated server-side and written to a timeline with actor, timestamp, from/to status and notes.
- **Student tracking** — own issues only, with search, status/priority/category/building filters, photo gallery, status stepper, department/assignee, public timeline and resolution details.
- **Admin operations** — real dashboard metrics, all/new/in-review/high-priority/to-assign/assigned/active/resolved views, search and filters, category/priority/department editing, internal notes, approve/reject with reason, and department + staff assignment.
- **Staff portal** — only assigned tasks; accept/start, work notes, hold with reason, resume, resolve with a mandatory fix note and optional completion photos.
- **Admin-provisioned maintenance access** — administrators create maintenance usernames and passwords at `/admin/maintenance-workers`; workers sign in at `/maintenance/login`.
- **Notifications** — in-app inbox with unread badge, mark-one and mark-all-read, and notifications for submission, approval, rejection, assignment, progress, hold and resolution. Admins are notified of new reports; new assignees are notified of assignments.
- **Role-scoped detail page** — one reusable `/issues/[id]` view with role-specific actions. Students cannot see other students' reports or internal notes; staff cannot see unrelated assignments.
- **Live campus map** — schematic building map fed by real issues, with role-scoped markers, search, filters and links to the underlying reports.
- **Night theme**, responsive layout from 375px, visible focus states, 44px touch targets and `prefers-reduced-motion` support carried over from Phase 1.

The Lost & Found surfaces remain Phase 1 previews. They are not part of the Phase 2 workflow.

---

## Quick start

Requirements: Node.js 20+, npm 10+, and PostgreSQL. On a machine without a local PostgreSQL install, the repo includes embedded PostgreSQL for development.

## Deploy on Vercel

1. Create a Postgres database (Neon/Vercel Postgres/Supabase) and copy its connection string.
2. In Vercel, import the repo and set **Root Directory** to `campuspulse-ai` (this folder is the app root).
3. Add environment variables:
   - `DATABASE_URL` = your hosted Postgres connection string
   - `SESSION_SECRET` = a long random string
   - `AI_PROVIDER` = `none`
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` = a Google Maps JavaScript API key (optional; without it the map shows a "key not configured" notice). Restrict the key by HTTP referrer.
4. Deploy. The `vercel-build` script runs `prisma generate && prisma migrate deploy && next build --turbopack`, so pending migrations are applied during the build.
5. (Optional) Seed demo data once from your machine against the hosted DB: set `DATABASE_URL` to the hosted DB and run `npm run db:setup`.

**Note:** report photos and lost-item photos are stored on local disk (`uploads/`). On Vercel this storage is ephemeral, so uploaded images may not persist across deploys/instances. Use Railway/Render/Fly with persistent disk if you need durable uploads before blob storage is added.

```bash
git clone https://github.com/syedfaizan-123/campuspules-AI.git
cd campuspules-AI/campuspulse-ai
npm install
cp .env.example .env

# Terminal 1 — start the embedded database on port 55432
npm run db

# Terminal 2 — migrate, seed and run the app
npm run db:setup
npm run dev
```

Open <http://localhost:3000>. `npm run db:reset` recreates the schema and reseeds demo data. Production uses a standard `DATABASE_URL` and does not need `npm run db`.

### Seeded accounts

| Role | Sign in at | Email | Password |
| --- | --- | --- | --- |
| Student | `/login` | `student@campuspulse.demo` | `Campus@2026` |
| Administrator | `/login` | `admin@campuspulse.demo` | `Campus@2026` |
| Maintenance | `/maintenance/login` | `staff@campuspulse.demo` | `Campus@2026` |
| Plumbing staff | `/maintenance/login` | `plumbing@campuspulse.demo` | `Campus@2026` |

These accounts are created by `prisma/seed.ts` and sign in with their username or email plus the password above; there are no one-click demo logins. Administrators can create and deactivate maintenance accounts at `/admin/maintenance-workers`; the seeded maintenance users support the demo issue assignments and can be deactivated from that page.

### Environment

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:55432/campuspulse?schema=public"
SESSION_SECRET="replace-with-a-long-random-string"
AI_PROVIDER="none"
```

- `SESSION_SECRET` must be a long random value in deployment; a dev-only fallback exists for local use.
- `AI_PROVIDER="none"` selects the explicit rule-based fallback. No external AI calls are made.
- Never commit `.env`, `.pgdata/` or `uploads/`; all are gitignored.

---

## Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Any | Redirects to `/dashboard` |
| `/login` | Public | Student and administrator sign-in |
| `/maintenance/login` | Public | Maintenance worker sign-in (admin-created accounts) |
| `/dashboard` | Signed in | Redirects by role |
| `/student` | `STUDENT` | Own reports, search and filters |
| `/report` | `STUDENT` | Live report form with photo upload |
| `/issues/[id]` | Authorized | Shared detail page with role-specific actions |
| `/admin` | `ADMIN` | Issue operations center and real metrics |
| `/admin/maintenance-workers` | `ADMIN` | Create and deactivate maintenance worker accounts |
| `/staff` | `MAINTENANCE` | Assigned work queue |
| `/notifications` | Signed in | In-app notification inbox |
| `/map` | Signed in | Live issue map, scoped by role |
| `/profile` | Signed in | Database-backed account summary |
| `/lost-found` | Signed in | Phase 1 preview |
| `/api/issues/[id]/images/[imageId]` | Authorized | Authenticated image serving |

Role dashboards are guarded server-side. Server actions re-check authentication and authorization on every mutation.

---

## Database

`prisma/schema.prisma` is the source of truth. Phase 2 added departments, location fields, assignment details, resolution/rejection fields, status history with `fromStatus`/`isInternal`, new notification types and query indexes while preserving existing data and Phase 1 models.

Key models: `User`, `Department`, `Issue`, `IssueImage`, `IssueUpdate`, `MaintenanceAssignment`, `Notification`, `Location`, `LostItem`, `Claim`.

The migration lives in `prisma/migrations/20261128141647_phase2_issue_management/`. The seed is idempotent for departments, locations and users, and skips issues when any already exist.

---

## AI: implemented vs deferred

**Implemented:** a service abstraction with a deterministic fallback that records suggested category, priority, summary, improved title, suggested department and safety note, each explicitly marked `mode: "rules"` with the reason no provider is configured. Reporting does not depend on AI being available.

**Deferred:** real text/vision model integration. `AI_PROVIDER` and the service boundary are ready; adding a provider does not require rewriting the report form or workflow actions.

---

## Security

- Signed, HttpOnly session cookie; role and active state are read from the database on every request.
- Client-supplied roles are never trusted; all server actions call the same role guards.
- Student, staff and admin queries are scoped by reporter/assignee/role before data leaves the server.
- Internal notes are filtered out for non-admins server-side.
- Uploads are validated by magic bytes, size and count; paths are constrained to the uploads directory and served through an authenticated route.
- Status transitions and assignment rules are validated inside transactions; invalid transitions are rejected.

---

## Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
npx prisma validate
npx prisma generate
```

Browser checks covered report creation with photo, review → approve → assign → start → hold → resume → resolve with completion photo, student tracking, notifications and mark-all-read, cross-student and cross-staff access denial, short-note validation, authenticated image serving, and 375px geometry.

---

## Known limits

- Lost & Found and its matching preview are still Phase 1 demo surfaces.
- The local database uses embedded PostgreSQL in the foreground; production should use a managed PostgreSQL instance.
- Notification delivery is in-app only; there is no email or push channel.
- The dev session secret fallback and shared demo password are not production auth.
- Heatmaps, recurrence trends and live AI classification remain deferred until a real provider and more accumulated data exist.

---

## Status

Phase 2 issue management is complete and verified. Phase 3 has not been started.
