# Backup & recovery — match officials competition administration

Covered by the platform Postgres backup strategy — all module
tables live in the shared database. Migrations are forward-only;
rollback uses each migration's `down` statements.
