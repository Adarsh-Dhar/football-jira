# Migrations — player pr personal branding reputation

15 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_ppr_brand_profiles`
- `002_create_ppr_media_requests`
- `003_create_ppr_media_appearances`
- `004_create_ppr_briefings`
- `005_create_ppr_media_training`
- `006_create_ppr_content_calendar`
- `007_create_ppr_reputation_incidents`
- `008_create_ppr_statements`
- `009_create_ppr_sponsor_obligations`
- `010_create_ppr_brand_partnerships`
- `011_create_ppr_asset_library`
- `012_create_ppr_image_rights_consents`
- `013_create_ppr_audit_logs`
- `014_create_ppr_event_outbox`
- `015_extend_ppr_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
