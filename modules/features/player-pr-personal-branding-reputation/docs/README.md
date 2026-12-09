# player-pr-personal-branding-reputation

Status: scaffold (all endpoints return 501).
Guide source: Section 5 - Player PR, Personal Branding & Reputation.
Permission prefix: `ppr.` (restricted resources use `ppr.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Individual player brand profiles | `/brand-profiles` | `ppr_brand_profiles` |  |
| Interview calendar; Interview approval workflows | `/media-requests` | `ppr_media_requests` |  + approval |
| TV, podcast, press conference scheduling | `/media-appearances` | `ppr_media_appearances` |  |
| Interview briefing documents | `/briefings` | `ppr_briefings` |  |
| Media training sessions | `/media-training` | `ppr_media_training` |  |
| Social media content planning and approval | `/content-calendar` | `ppr_content_calendar` |  + approval |
| Controversy reporting; Reputation incident management | `/reputation-incidents` | `ppr_reputation_incidents` | restricted |
| Public statement preparation and approval | `/statements` | `ppr_statements` | restricted + approval |
| Sponsor appearances; Contractual appearance tracking | `/sponsor-obligations` | `ppr_sponsor_obligations` |  |
| Brand partnership tracking | `/brand-partnerships` | `ppr_brand_partnerships` |  |
| Approved photography and video libraries | `/asset-library` | `ppr_asset_library` |  |
| Image rights and consent | `/image-rights-consents` | `ppr_image_rights_consents` | restricted |

Also generated: `ppr_audit_logs`, `ppr_event_outbox`.

## Notes

Must respect image rights, consent, confidentiality and approved spokesperson responsibilities.

Not built: services, repositories, jobs, events, integrations, tests.
