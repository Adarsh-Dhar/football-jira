# Database schema — player pr personal branding reputation

12 domain tables, plus `ppr_audit_logs` and `ppr_event_outbox`.

Domain tables:

- `ppr_brand_profiles`
- `ppr_media_requests`
- `ppr_media_appearances`
- `ppr_briefings`
- `ppr_media_training`
- `ppr_content_calendar`
- `ppr_reputation_incidents`
- `ppr_statements`
- `ppr_sponsor_obligations`
- `ppr_brand_partnerships`
- `ppr_asset_library`
- `ppr_image_rights_consents`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
