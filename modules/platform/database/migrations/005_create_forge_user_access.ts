export const migration = {
  id: "005_create_forge_user_access",
  name: "Create Forge user access mapping",
  up: [
    `CREATE TABLE platform_forge_user_access (
      installation_id text NOT NULL,
      cloud_id text NOT NULL,
      atlassian_account_id text NOT NULL,
      internal_user_id uuid NOT NULL,
      club_ref uuid NOT NULL
        REFERENCES clubs(id)
        ON DELETE CASCADE,
      roles text[] NOT NULL DEFAULT '{}',
      permissions text[] NOT NULL DEFAULT '{}',
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (
        installation_id,
        atlassian_account_id,
        club_ref
      )
    )`,
    `CREATE INDEX platform_forge_access_lookup_idx
      ON platform_forge_user_access (
        installation_id,
        cloud_id,
        atlassian_account_id,
        is_active
      )`,
    // This is a global control-plane mapping table.
    // It is deliberately not a tenant-owned table.
    // Runtime access is read-only.
    `ALTER TABLE platform_forge_user_access
      ENABLE ROW LEVEL SECURITY`,
    `ALTER TABLE platform_forge_user_access
      FORCE ROW LEVEL SECURITY`,
    `CREATE POLICY platform_forge_user_access_read
      ON platform_forge_user_access
      FOR SELECT
      TO matchday_app
      USING (true)`,
  ],
  down: [
    `DROP TABLE IF EXISTS platform_forge_user_access`,
  ],
} as const;
