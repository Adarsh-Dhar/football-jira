export const migration = {
  id: "012_jira_sync_and_staff_map",
  name: "Jira execution sync columns, coordination issue link and staff-to-Atlassian map",
  up: [
    // Canonical Jira state mirrored onto the action plan. The plan's
    // own status stays authoritative for sign-off; these columns are
    // execution metadata refreshed from Jira events.
    `ALTER TABLE impact_action_plans
       ADD COLUMN jira_issue_id text,
       ADD COLUMN jira_status text,
       ADD COLUMN jira_status_category text
         CHECK (jira_status_category IS NULL
           OR jira_status_category IN ('new', 'indeterminate', 'done')),
       ADD COLUMN jira_assignee_account_id text,
       ADD COLUMN jira_due_on date,
       ADD COLUMN jira_synced_at timestamptz,
       ADD COLUMN jira_needs_review boolean NOT NULL DEFAULT false`,

    // One coordination (parent) issue per significant fixture change.
    `ALTER TABLE impact_change_events
       ADD COLUMN jira_coordination_key text`,

    // department -> Atlassian account id. Display names are never
    // used as Jira assignee identifiers.
    `CREATE TABLE impact_jira_staff_map (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       club_id uuid NOT NULL,
       department_key text NOT NULL,
       atlassian_account_id text NOT NULL,
       created_at timestamptz NOT NULL DEFAULT now(),
       updated_at timestamptz NOT NULL DEFAULT now(),
       UNIQUE (club_id, department_key)
     )`,
  ],
  down: [
    `DROP TABLE IF EXISTS impact_jira_staff_map`,
    `ALTER TABLE impact_change_events DROP COLUMN IF EXISTS jira_coordination_key`,
    `ALTER TABLE impact_action_plans
       DROP COLUMN IF EXISTS jira_needs_review,
       DROP COLUMN IF EXISTS jira_synced_at,
       DROP COLUMN IF EXISTS jira_due_on,
       DROP COLUMN IF EXISTS jira_assignee_account_id,
       DROP COLUMN IF EXISTS jira_status_category,
       DROP COLUMN IF EXISTS jira_status,
       DROP COLUMN IF EXISTS jira_issue_id`,
  ],
} as const;
