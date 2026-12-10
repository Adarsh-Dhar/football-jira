# Module overview

**player pr personal branding reputation** (`player-pr-personal-branding-reputation`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/player-pr-personal-branding-reputation`.

## Responsibilities

- BrandProfiles domain (`brand-profiles` routes, backed by `ppr_brand_profiles`)
- MediaRequests domain (`media-requests` routes, backed by `ppr_media_requests`)
- MediaAppearances domain (`media-appearances` routes, backed by `ppr_media_appearances`)
- Briefings domain (`briefings` routes, backed by `ppr_briefings`)
- MediaTraining domain (`media-training` routes, backed by `ppr_media_training`)
- ContentCalendar domain (`content-calendar` routes, backed by `ppr_content_calendar`)
- ReputationIncidents domain (`reputation-incidents` routes, backed by `ppr_reputation_incidents`)
- Statements domain (`statements` routes, backed by `ppr_statements`)
- SponsorObligations domain (`sponsor-obligations` routes, backed by `ppr_sponsor_obligations`)
- BrandPartnerships domain (`brand-partnerships` routes, backed by `ppr_brand_partnerships`)
- AssetLibrary domain (`asset-library` routes, backed by `ppr_asset_library`)
- ImageRightsConsents domain (`image-rights-consents` routes, backed by `ppr_image_rights_consents`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `brand-profiles` | `brand-profiles` | 4 endpoints |
| `media-requests` | `media-requests` | 6 endpoints |
| `media-appearances` | `media-appearances` | 4 endpoints |
| `briefings` | `briefings` | 4 endpoints |
| `media-training` | `media-training` | 4 endpoints |
| `content-calendar` | `content-calendar` | 6 endpoints |
| `reputation-incidents` | `reputation-incidents` | 4 endpoints |
| `statements` | `statements` | 6 endpoints |
| `sponsor-obligations` | `sponsor-obligations` | 4 endpoints |
| `brand-partnerships` | `brand-partnerships` | 4 endpoints |
| `asset-library` | `asset-library` | 4 endpoints |
| `image-rights-consents` | `image-rights-consents` | 4 endpoints |

## Data

12 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `ppr_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createPprJobSystem`.
