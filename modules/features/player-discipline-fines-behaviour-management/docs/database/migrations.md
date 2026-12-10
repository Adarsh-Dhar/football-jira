# Migrations — player discipline fines behaviour management

12 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_disc_policies`
- `002_create_disc_categories`
- `003_create_disc_incidents`
- `004_create_disc_sanctions`
- `005_create_disc_sanction_notifications`
- `006_create_disc_appeals`
- `007_create_disc_exemptions`
- `008_create_disc_fine_fund_entries`
- `009_create_disc_reports`
- `010_create_disc_audit_logs`
- `011_create_disc_event_outbox`
- `012_extend_disc_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
