export const migration = {
  id: "002_rls_helpers",
  name: "Row-level security helper: app_current_club_id()",
  up: [
    // NULL when app.club_id is unset or empty, so a missing tenant
    // context matches no rows (fail closed) instead of raising.
    `CREATE FUNCTION app_current_club_id() RETURNS uuid
       LANGUAGE sql STABLE
       AS $$ SELECT NULLIF(current_setting('app.club_id', true), '')::uuid $$`,
  ],
  down: ["DROP FUNCTION IF EXISTS app_current_club_id()"],
} as const;
