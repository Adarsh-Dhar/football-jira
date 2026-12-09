# Backup & Recovery

## Database

- Back up the Academy schema with the shared platform database
  strategy (PITR preferred).
- Migrations are forward-only in production; test `down` paths
  only in development.
- Before major migrations, take a snapshot — several tables are
  append-heavy (audit_logs, event_outbox).

## Documents

- S3 objects under `academy/` prefix should have versioning or
  cross-region replication per platform policy.
- `documents` rows reference `storage_key`; orphaned objects are
  cleaned by `documents.temporary-file-cleanup`.

## Recovery drills

- Verify restore of: players/guardians/consents, safeguarding
  cases, contracts, audit_logs.
- Confirm outbox republishes pending events after restore
  (idempotent handlers make replay safe).
