export const migration = {
  id: "014_jira_staff_invites",
  name: "Jira staff mapping invite/accept flow",
  up: [
    // Pending department -> Atlassian account invitations. An admin
    // invites by email; the mapping only becomes active in
    // impact_jira_staff_map after the invitee accepts. At most one
    // pending invite per (club, department).
    `CREATE TABLE impact_jira_staff_invites (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       club_id uuid NOT NULL,
       department_key text NOT NULL,
       invite_email text NOT NULL,
       atlassian_account_id text NOT NULL,
       status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'accepted', 'declined')),
       invited_by text,
       created_at timestamptz NOT NULL DEFAULT now(),
       updated_at timestamptz NOT NULL DEFAULT now(),
       responded_at timestamptz
     )`,
    `CREATE UNIQUE INDEX impact_jira_staff_invites_pending_uq
       ON impact_jira_staff_invites (club_id, department_key)
       WHERE status = 'pending'`,
  ],
  down: [
    `DROP TABLE IF EXISTS impact_jira_staff_invites`,
  ],
} as const;
