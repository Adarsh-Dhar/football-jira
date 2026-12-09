#!/bin/bash
# Runs once, on first start of an empty data volume (docker-entrypoint-initdb.d).
# Creates the restricted role the application connects as. It cannot
# bypass row-level security and cannot change the schema.
set -euo pipefail

psql -v ON_ERROR_STOP=1 -v app_pw="$APP_DB_PASSWORD" \
     --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
CREATE ROLE matchday_app LOGIN PASSWORD :'app_pw'
  NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
REVOKE ALL ON DATABASE matchday FROM PUBLIC;
GRANT CONNECT ON DATABASE matchday TO matchday_app;
SQL
# Table-level grants are applied by `npm run db:migrate`, so they also
# cover tables created later and databases this script never ran on.
