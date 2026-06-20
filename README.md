# Quality Complaint Investigation & Response Tool

A QMS-style workbench for handling product quality complaints end to end: triage by severity, drive a root-cause investigation (5-Whys + fishbone), build a CAPA action plan, and draft a customer response — all governed by a strict, unit-tested complaint lifecycle and severity-driven SLAs.

Built as a self-contained Next.js demo: `npm install` → `db:push` → `db:seed` → `dev`. **No Docker, no external services, no API keys required.**

## Screenshots

**Dashboard** — open volume, breached SLAs, monthly throughput, and complaints needing attention.

![Quality dashboard](docs/01-dashboard.png)

**Complaint queue** — severity/status pills and a live SLA countdown, filterable.

![Complaint queue](docs/02-queue.png)

**Complaint detail** — the full lifecycle workbench (Details / Triage / Investigation / CAPA / Response / Audit).

![Complaint detail](docs/03-detail.png)

**Investigation** — the 5-Whys ladder and fishbone (Ishikawa 6M) root-cause analysis.

![Root-cause investigation](docs/04-investigation-tab.png)

## Features

- **Complaint queue** — Filterable table with severity/status pills and live **SLA countdown** ("3 days left" / "2 days overdue" / "SLA met"). StatCards summarize open volume, breached SLAs, monthly throughput, and average resolution time.
- **Severity-driven SLAs** — Critical = 3 days, Major = 7, Minor = 14. The due date is derived from the complaint's creation time; changing severity re-derives the deadline. Keyword triage suggests a severity from the complaint text (e.g. "injury", "recall" → Critical).
- **Strict lifecycle state machine** — `OPEN → TRIAGED → INVESTIGATING → ACTION_PLAN → RESPONDED → CLOSED`, plus a `CLOSED → REOPENED → INVESTIGATING` recurrence loop. Illegal transitions are rejected both client- and server-side.
- **Root-cause investigation** — A 5-Whys ladder (normalized and capped at 5) and a fishbone (Ishikawa 6M) category, culminating in a confirmed root-cause statement.
- **CAPA engine** — Corrective and preventive actions with owners, due dates, and status (open / in progress / done). A progress summary gates "ready to respond" until at least one corrective **and** one preventive action exist.
- **AI response drafting (dual mode)** — Generates a customer response letter from the root cause + CAPA. Works fully offline with a deterministic template; polishes via Anthropic or OpenAI when a key is set. A source badge shows which mode produced the draft.
- **Append-only audit trail** — Every triage, edit, transition, and response is logged to an immutable timeline.

## Run it

```bash
npm install
npm run db:push    # create the SQLite schema (dev.db)
npm run db:seed    # 14 realistic complaints across every status/severity
npm run dev        # http://localhost:3000

npm run test       # Vitest unit tests for the lifecycle/CAPA engine
npm run build      # production build
```

The only required environment variable is `DATABASE_URL="file:./dev.db"` (see `.env.example`). AI keys are optional.

## Tech stack

| Category    | Technology                                            |
| ----------- | ----------------------------------------------------- |
| Framework   | Next.js 15 (App Router), React 19                     |
| Language    | TypeScript 5.7 (strict)                               |
| Database    | SQLite + Prisma 6                                      |
| Styling     | Tailwind CSS 3, lucide-react icons, sonner toasts     |
| Validation  | Zod                                                   |
| AI          | Anthropic / OpenAI behind an abstraction, mock fallback |
| Unit tests  | Vitest (+ @vitest/coverage-v8)                        |
| E2E         | Playwright (one smoke spec)                           |

## Data model

Four tables (SQLite has no native enums, so unions are stored as `String` and validated with Zod):

- **Complaint** — `ref`, `customer`, `product`, `description`, `severity`, `status`, `fishbone`, `rootCause`, `responseLetter`, `createdAt`, `slaDueAt`, `closedAt`.
- **Why** — ordered 1..5 entries belonging to a complaint (the 5-Whys chain).
- **CapaAction** — `type` (corrective/preventive), `description`, `owner`, `status`, `dueDate`.
- **AuditEntry** — append-only `{ actor, action, detail, at }` log.

`Why`, `CapaAction`, and `AuditEntry` cascade-delete with their complaint.

## Architecture — the signature feature

The heart of the app is **`src/lib/complaint.ts`**: a pure, framework-free domain module with no dependency on Prisma, Next, or the DOM. That isolation is deliberate — it makes the rules trivially unit-testable and reusable on both server and client.

It owns:

- **The state machine** — a `TRANSITIONS` map plus `canTransition` / `assertTransition` (which throws a typed `InvalidTransitionError`). The same `nextStatuses()` drives the UI's "Advance to…" buttons and the server's transition guard, so the client can never offer an illegal move and the server enforces it regardless.
- **Severity → SLA derivation** — `SLA_DAYS`, `slaDueDate()`, and `slaStatus()` (on-time / due-soon / breached / met). Closed complaints get a historical verdict from `closedAt`; open ones a live countdown.
- **5-Whys normalization** — `normalizeWhys()` trims blanks, caps at 5, and re-numbers densely so stored order is always `1..n`.
- **CAPA summary** — `summarizeCapa()` counts by type, computes completion %, and gates `readyToRespond`.

Mutations flow through thin App Router route handlers (`src/app/api/complaints/...`) that validate with Zod, call into this module, persist via Prisma, and append to the audit log. The detail page is a server component that serializes to plain DTOs across the client boundary; the tabbed UI (`complaint-detail.tsx`) is a client component.

### Dual AI mode

`src/lib/ai.ts` always builds a deterministic template letter first. If no `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` is set, it returns that template (`source: "mock"`). If a key is present it asks the model to polish the same draft — and on **any** failure (network, auth, quota) it silently falls back to the template. The feature therefore never crashes and is fully demoable offline.

## Tests

`src/lib/__tests__/complaint.test.ts` covers the domain logic with meaningful cases:

- Lifecycle: the full canonical forward path, rejected skips/backwards moves, the reopen loop, and `assertTransition` success + throw.
- Severity → SLA: the day windows, due-date derivation, and keyword triage.
- SLA breach: breached/due-soon/on-time states, historical met/breached via `closedAt`, and resolution-day rounding.
- 5-Whys normalization and CAPA summary (including the response-readiness gate).

## What I'd add next

- **Role-based actors & sign-off** — require a different actor to verify/close than the one who investigated, enforced in the transition guard.
- **Effectiveness checks** — a post-closure verification window per CAPA action, surfacing overdue effectiveness reviews on the dashboard.
- **SLA pause/clock management** — pause the SLA while awaiting customer info, with the paused interval reflected in `slaStatus`.
- **Pareto & trend analytics** — complaint volume by product/fishbone category over time to drive systemic prevention.
- **Attachments & PDF export** — evidence photos on complaints and a one-click export of the closed-complaint record (root cause + CAPA + response).
