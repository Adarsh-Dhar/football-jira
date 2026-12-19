export const migration = {
  id: "019_jira_links",
  name: "Jira issue links and sync state on scouting assignments",
  up: [
    // Canonical Jira state mirrored onto the scouting assignment.
    // The assignment's own status stays authoritative - completion
    // still requires a submitted scouting report. These columns are
    // execution metadata refreshed from Jira events, mirroring the
    // impact_action_plans Jira columns.
    `ALTER TABLE recruit_scouting_assignments
       ADD COLUMN IF NOT EXISTS jira_issue_id text,
       ADD COLUMN IF NOT EXISTS jira_issue_key text,
       ADD COLUMN IF NOT EXISTS jira_status text,
       ADD COLUMN IF NOT EXISTS jira_status_category text
         CHECK (jira_status_category IS NULL
           OR jira_status_category IN ('new', 'indeterminate', 'done')),
       ADD COLUMN IF NOT EXISTS jira_assignee_account_id text,
       ADD COLUMN IF NOT EXISTS jira_due_on date,
       ADD COLUMN IF NOT EXISTS jira_needs_review boolean NOT NULL DEFAULT false,
       ADD COLUMN IF NOT EXISTS jira_event_at timestamptz,
       ADD COLUMN IF NOT EXISTS jira_synced_at timestamptz`,

    // One Jira issue per assignment per club. The deduplication
    // label (`scout-desk-assignment-<id>`) prevents duplicate
    // issues; this index prevents two assignments claiming the
    // same issue key.
    `CREATE UNIQUE INDEX IF NOT EXISTS recruit_scouting_assignments_jira_key_idx
       ON recruit_scouting_assignments (club_id, jira_issue_key)
       WHERE jira_issue_key IS NOT NULL`,
  ],
  down: [
    `DROP INDEX IF EXISTS recruit_scouting_assignments_jira_key_idx`,
    `ALTER TABLE recruit_scouting_assignments
       DROP COLUMN IF EXISTS jira_synced_at,
       DROP COLUMN IF EXISTS jira_event_at,
       DROP COLUMN IF EXISTS jira_needs_review,
       DROP COLUMN IF EXISTS jira_due_on,
       DROP COLUMN IF EXISTS jira_assignee_account_id,
       DROP COLUMN IF EXISTS jira_status_category,
       DROP COLUMN IF EXISTS jira_status,
       DROP COLUMN IF EXISTS jira_issue_key,
       DROP COLUMN IF EXISTS jira_issue_id`,
  ],
} as const;
