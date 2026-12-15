export const migration = {
  id: "011_clubs_provision_scope",
  name: "Restrict club provisioning to pre-context requests",
  up: [
    // Migration 007 allowed INSERT ... WITH CHECK (true) so
    // /forge/claim-club can provision a club before any tenant
    // context exists. That also let a request already scoped to a
    // club insert arbitrary club rows. Provisioning only ever
    // happens without app.club_id set, so require exactly that.
    // /forge/claim-club inserts the club row inside
    // runWithClubContext(newId), so the legitimate write always has
    // app.club_id equal to the row's own id (or no context at all).
    // Any other id under a club context is rejected.
    `DROP POLICY IF EXISTS clubs_forge_provision ON clubs`,
    `CREATE POLICY clubs_forge_provision ON clubs
       FOR INSERT
       WITH CHECK (
         app_current_club_id() IS NULL
         OR id = app_current_club_id()
       )`,
  ],
  down: [
    `DROP POLICY IF EXISTS clubs_forge_provision ON clubs`,
    `CREATE POLICY clubs_forge_provision ON clubs
       FOR INSERT
       WITH CHECK (true)`,
  ],
} as const;
