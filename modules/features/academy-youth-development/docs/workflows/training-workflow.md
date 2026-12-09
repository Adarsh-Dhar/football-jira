# Training Workflow

## Entities

- `training_sessions` — scheduled sessions (time, location,
  team, status).
- `training_plans` — period plans with objectives (JSONB).
- `session_participants` — invited players per session.

## Flow

1. Coach/staff creates sessions (single or recurring — recurring
   expansion is a service/job concern).
2. Session linked to team and optionally a training plan.
3. Participants invited; attendance register generated.
4. Session completed → attendance closed; cancelled sessions
   set `cancelled_at` + reason and emit notifications.

## Rules

- Schedule conflicts → 409 `ACADEMY_TRAINING_SESSION_CONFLICT`.
- Operations on cancelled sessions → 409
  `ACADEMY_TRAINING_SESSION_CANCELLED`.
- Session changes sync to calendars via integration handlers
  (`events/handlers/calendar-sync.handler.ts`).
