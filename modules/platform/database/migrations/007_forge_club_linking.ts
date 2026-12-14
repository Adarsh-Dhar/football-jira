export const migration = {
  id: "007_forge_club_linking",
  name: "Allow Forge self-service club linking and admin rename",
  up: [
    // The clubs table intentionally stays small (id, name, slug,
    // timestamps). Reading the whole directory lets a verified Forge
    // user pick which existing club to link to during onboarding;
    // tenant data remains protected by each module's own RLS.
    `DROP POLICY IF EXISTS club_directory_read ON clubs`,
    `CREATE POLICY club_directory_read ON clubs
       FOR SELECT USING (true)`,
    // Club creation only happens inside /forge/claim-club after a
    // Forge Invocation Token has been verified. There is no club
    // context yet at that point, so the check cannot be
    // tenant-scoped; the endpoint is the only code path that
    // inserts here.
    `CREATE POLICY clubs_forge_provision ON clubs
       FOR INSERT WITH CHECK (true)`,
    // Renaming is restricted to the caller's own club by
    // app_current_club_id(); the route additionally requires the
    // admin role before issuing the UPDATE.
    `CREATE POLICY clubs_self_update ON clubs
       FOR UPDATE
       USING (id = app_current_club_id())
       WITH CHECK (id = app_current_club_id())`,
    // platform_forge_user_access is a global control-plane table.
    // Rows may only be created by /forge/claim-club for the exact
    // (installation, cloud, account) triple taken from the verified
    // token - never from request input.
    `CREATE POLICY platform_forge_user_access_insert
      ON platform_forge_user_access
      FOR INSERT
      WITH CHECK (true)`,
  ],
  down: [
    `DROP POLICY IF EXISTS platform_forge_user_access_insert
      ON platform_forge_user_access`,
    `DROP POLICY IF EXISTS clubs_self_update ON clubs`,
    `DROP POLICY IF EXISTS clubs_forge_provision ON clubs`,
    `DROP POLICY IF EXISTS club_directory_read ON clubs`,
  ],
} as const;
