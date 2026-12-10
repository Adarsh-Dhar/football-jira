# Migrations — club events hospitality community engagement

11 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_cevent_events`
- `002_create_cevent_registrations`
- `003_create_cevent_guests`
- `004_create_cevent_appearances`
- `005_create_cevent_hospitality_packages`
- `006_create_cevent_partners`
- `007_create_cevent_expenditure`
- `008_create_cevent_event_reports`
- `009_create_cevent_audit_logs`
- `010_create_cevent_event_outbox`
- `011_extend_cevent_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
