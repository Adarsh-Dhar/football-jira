export const migration = {
  id: "008_forge_club_invitations",
  name: "Invitation-only joining of existing clubs; close the public club directory",
  up: [
    // A verified Atlassian account may only join an EXISTING club by
    // redeeming an invitation that a club administrator created for
    // that exact (installation, cloud, account) triple. Creating a
    // brand-new club stays self-service.
    `CREATE TABLE platform_forge_club_invitations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      installation_id text NOT NULL,
      cloud_id text NOT NULL,
      invitee_account_id text NOT NULL,
      club_ref uuid NOT NULL
        REFERENCES clubs(id)
        ON DELETE CASCADE,
      roles text[] NOT NULL DEFAULT '{}',
      permissions text[] NOT NULL DEFAULT '{}',
      invited_by_user_id uuid NOT NULL,
      expires_at timestamptz NOT NULL,
      accepted_at timestamptz,
      revoked_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (cardinality(roles) > 0)
    )`,
    `CREATE UNIQUE INDEX platform_forge_club_invitations_pending_idx
       ON platform_forge_club_invitations (
         installation_id,
         cloud_id,
         invitee_account_id,
         club_ref
       )
       WHERE accepted_at IS NULL AND revoked_at IS NULL`,
    `CREATE INDEX platform_forge_club_invitations_lookup_idx
       ON platform_forge_club_invitations (
         installation_id,
         cloud_id,
         invitee_account_id
       )`,
    // Global control-plane table, like platform_forge_user_access.
    // Every query in /forge/* scopes by the verified token triple.
    `ALTER TABLE platform_forge_club_invitations ENABLE ROW LEVEL SECURITY`,
    `ALTER TABLE platform_forge_club_invitations FORCE ROW LEVEL SECURITY`,
    `CREATE POLICY platform_forge_club_invitations_read
       ON platform_forge_club_invitations
       FOR SELECT TO matchday_app USING (true)`,
    `CREATE POLICY platform_forge_club_invitations_insert
       ON platform_forge_club_invitations
       FOR INSERT TO matchday_app WITH CHECK (true)`,
    `CREATE POLICY platform_forge_club_invitations_update
       ON platform_forge_club_invitations
       FOR UPDATE TO matchday_app USING (true) WITH CHECK (true)`,
    // The directory of every club is no longer readable by the app
    // role: it let any provisioned-less account enumerate clubs.
    `DROP POLICY IF EXISTS club_directory_read ON clubs`,
  ],
  down: [
    `CREATE POLICY club_directory_read ON clubs
       FOR SELECT USING (true)`,
    `DROP TABLE IF EXISTS platform_forge_club_invitations`,
  ],
} as const;
