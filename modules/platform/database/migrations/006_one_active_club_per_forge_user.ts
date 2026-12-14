export const migration = {
  id: "006_one_active_club_per_forge_user",

  name: "Enforce one active club per Forge user installation",

  up: [
    `
    CREATE UNIQUE INDEX
      platform_forge_user_access_one_active_club_idx

    ON platform_forge_user_access (
      installation_id,
      cloud_id,
      atlassian_account_id
    )

    WHERE is_active = true
    `,
  ],

  down: [
    `
    DROP INDEX IF EXISTS
      platform_forge_user_access_one_active_club_idx
    `,
  ],
} as const;
