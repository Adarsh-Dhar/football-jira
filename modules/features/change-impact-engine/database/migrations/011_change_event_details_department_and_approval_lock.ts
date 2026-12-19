export const migration = {
  id: "011_change_event_details_department_and_approval_lock",
  name: "Add change event details, action plan department and Jira approval lock",
  up: [
    // Structured payload from the originating module (e.g. a
    // fixture's previous/new kickoff) so the Changes screen can
    // explain WHAT changed, not just that something did.
    `ALTER TABLE impact_change_events
       ADD COLUMN details jsonb NOT NULL DEFAULT '{}'::jsonb`,

    // Departmental accountability for rule-generated action
    // plans plus an explicit waiting state for plans whose
    // deadline depends on a fixture date that does not exist yet
    // (e.g. a postponement with no replacement kickoff).
    `ALTER TABLE impact_action_plans
       ADD COLUMN department_key text`,
    `ALTER TABLE impact_action_plans
       DROP CONSTRAINT impact_action_plans_status_check`,
    `ALTER TABLE impact_action_plans
       ADD CONSTRAINT impact_action_plans_status_check
       CHECK (status IN ('open', 'in_progress', 'waiting', 'done', 'cancelled'))`,

    // Server-side Jira approval reservation: only the holder of
    // the token may persist a jira_issue_key, so two approvers
    // cannot create duplicate issues for the same plan.
    `ALTER TABLE impact_action_plans
       ADD COLUMN jira_approval_token uuid`,
    `ALTER TABLE impact_action_plans
       ADD COLUMN jira_approval_actor_id text`,
    `ALTER TABLE impact_action_plans
       ADD COLUMN jira_approval_started_at timestamptz`,
  ],
  down: [
    `ALTER TABLE impact_action_plans
       DROP COLUMN IF EXISTS jira_approval_started_at`,
    `ALTER TABLE impact_action_plans
       DROP COLUMN IF EXISTS jira_approval_actor_id`,
    `ALTER TABLE impact_action_plans
       DROP COLUMN IF EXISTS jira_approval_token`,
    `UPDATE impact_action_plans SET status = 'open' WHERE status = 'waiting'`,
    `ALTER TABLE impact_action_plans
       DROP CONSTRAINT impact_action_plans_status_check`,
    `ALTER TABLE impact_action_plans
       ADD CONSTRAINT impact_action_plans_status_check
       CHECK (status IN ('open', 'in_progress', 'done', 'cancelled'))`,
    `ALTER TABLE impact_action_plans
       DROP COLUMN IF EXISTS department_key`,
    `ALTER TABLE impact_change_events
       DROP COLUMN IF EXISTS details`,
  ],
} as const;
