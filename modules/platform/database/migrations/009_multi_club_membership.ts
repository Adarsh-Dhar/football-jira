export const migration = {
  id: "009_multi_club_membership",
  name: "Allow multiple club memberships per Forge user with one active selection",
  up: [
    // A revoked membership keeps its row for audit but stops
    // counting as a membership everywhere.
    `ALTER TABLE platform_forge_user_access
       ADD COLUMN IF NOT EXISTS revoked_at timestamptz`,
    // The old index enforced ONE active row per account, which made
    // multi-club membership impossible. Replace it with a partial
    // unique index that still guarantees exactly one ACTIVE club
    // selection per account while allowing any number of inactive
    // memberships.
    `DROP INDEX IF EXISTS platform_forge_user_access_one_active_club_idx`,
    `CREATE UNIQUE INDEX platform_forge_user_access_single_active_idx
       ON platform_forge_user_access (
         installation_id,
         cloud_id,
         atlassian_account_id
       )
       WHERE is_active = true AND revoked_at IS NULL`,
    // Fast lookup of every live membership for the switcher and
    // the principal resolver.
    `CREATE INDEX platform_forge_user_access_memberships_idx
       ON platform_forge_user_access (
         installation_id,
         cloud_id,
         atlassian_account_id
       )
       WHERE revoked_at IS NULL`,
    // Membership administration (active-club switch, role changes,
    // revocation) issues UPDATEs against this control-plane table.
    // Every /forge/* query scopes by the verified token triple, so
    // the policy stays broad like the existing INSERT policy.
    `CREATE POLICY platform_forge_user_access_update
       ON platform_forge_user_access
       FOR UPDATE
       USING (true)
       WITH CHECK (true)`,
  ],
  down: [
    `DROP POLICY IF EXISTS platform_forge_user_access_update
       ON platform_forge_user_access`,
    `DROP INDEX IF EXISTS platform_forge_user_access_memberships_idx`,
    `DROP INDEX IF EXISTS platform_forge_user_access_single_active_idx`,
    `ALTER TABLE platform_forge_user_access
       DROP COLUMN IF EXISTS revoked_at`,
    // Restoring the old index only succeeds while every account has
    // at most one active row; deactivate extras first if needed.
    `CREATE UNIQUE INDEX platform_forge_user_access_one_active_club_idx
       ON platform_forge_user_access (
         installation_id,
         cloud_id,
         atlassian_account_id
       )
       WHERE is_active = true`,
  ],
} as const;
