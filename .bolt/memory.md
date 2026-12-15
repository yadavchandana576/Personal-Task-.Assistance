# Project memory

## Product intent & audience

- "Personal Task Assistance – AI-Powered Smart Task and Calendar Manager": production-quality SaaS web app combining task management, calendar, and an AI natural-language assistant.
- Audience: individuals wanting AI-assisted scheduling and productivity tracking.
- Core pillars: working CRUD, AI assistant with preview-before-save, calendar with conflict detection, and a strict user-confirmation system for all calendar mutations (never modify events without explicit approval).

## Brand personality & voice

- Premium, professional, polished SaaS product feel; helpful and proactive (assistant tone); no fake integrations or simulated AI passed off as real — demo modes are clearly labelled in the UI.

## Visual design & UX direction

- White + soft lavender theme; purple/indigo gradients on accents; rounded cards with subtle shadows; modern typography; smooth animations; fully responsive layouts.
- Dashboard: stat cards (total/pending/completed/overdue), Recharts productivity charts (weekly trend, priority breakdown), today's schedule, upcoming events, category overview; stats/charts recompute live from task/event lists.
- AI chat: extracted tasks/events shown as editable preview cards requiring per-item approval before saving.
- Calendar: month/week/day views; overlapping events flagged in amber.
- Confirmation dialog previews title, date, time (and location) before any calendar create/update/delete; cancel leaves state untouched.
- Sidebar shows a small storage-mode label ("Demo storage: this browser" vs. "Synced with Supabase"); otherwise UI design is treated as fixed — avoid design drift when fixing bugs.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript, Tailwind, lucide-react icons, Recharts, Supabase; modular structure (components / pages / services / hooks / types).
- Storage is dual-mode: app uses Supabase automatically when frontend credentials exist; otherwise falls back to persistent localStorage with seeded sample data. Chosen because no Supabase credentials are exposed to the frontend (fixed the "Database not configured" dashboard error).
- Fallback seeds 8 tasks + 8 events on first run, including one overdue task and overlapping events today so conflict detection is visible; all changes survive reloads.
- Supabase tables `tasks` and `events` exist and are migrated/seeded with realistic sample data (events seeded with explicit time casts).
- AI extraction uses OpenAI when a user-supplied key is configured via Settings; otherwise a clearly labelled demo-mode parser handles relative dates ("tomorrow", "Friday", "in 3 days"), times, and priorities. Keys are entered at runtime only — never hardcode tokens.
- No fake integrations: no Google Calendar, no simulated AI responses presented as real.
- Typecheck and production build verified passing; runtime click-through testing must be done in preview (assistant can't do it) — user reports issues for fixes.

## Open questions & assumptions

- Single-user model assumed; no auth/multi-tenancy implemented — may need Supabase Auth if multi-user is required; localStorage fallback is inherently per-browser.
- OpenAI key availability is unknown; demo parser must remain functional and clearly labelled.
- Bundle size slightly large due to Recharts; acceptable, could lazy-load charts if needed.
- Supabase credentials may be provided later; when they are, verify the auto-switch path works end-to-end.