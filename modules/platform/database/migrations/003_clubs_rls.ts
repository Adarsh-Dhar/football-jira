export const migration = {
  id: "003_clubs_rls",
  name: "Row-level security on clubs",
  up: [
    `ALTER TABLE clubs ENABLE ROW LEVEL SECURITY`,
    `ALTER TABLE clubs FORCE ROW LEVEL SECURITY`,
    // A request may read only its own club row. There is no
    // INSERT/UPDATE/DELETE policy: clubs are provisioned with the
    // owner role, never by the app role.
    `CREATE POLICY club_self_read ON clubs
       FOR SELECT USING (id = app_current_club_id())`,
  ],
  down: [
    `DROP POLICY IF EXISTS club_self_read ON clubs`,
    `ALTER TABLE clubs NO FORCE ROW LEVEL SECURITY`,
    `ALTER TABLE clubs DISABLE ROW LEVEL SECURITY`,
  ],
} as const;
