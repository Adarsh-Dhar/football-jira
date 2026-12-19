export const migration = {
  id: "013_jira_coordination_lock_and_event_order",
  name: "Coordination-issue reservation and Jira event ordering",
  up: [
    // Short-lived reservation so two departments approving at the
    // same moment cannot each create the fixture-change coordination
    // issue. Only the token holder may persist the key.
    `ALTER TABLE impact_change_events
       ADD COLUMN jira_coordination_token uuid,
       ADD COLUMN jira_coordination_started_at timestamptz`,

    // Timestamp of the newest Jira event applied to a plan; older
    // (out-of-order) events are ignored.
    `ALTER TABLE impact_action_plans
       ADD COLUMN jira_event_at timestamptz`,
  ],
  down: [
    `ALTER TABLE impact_action_plans DROP COLUMN IF EXISTS jira_event_at`,
    `ALTER TABLE impact_change_events
       DROP COLUMN IF EXISTS jira_coordination_started_at,
       DROP COLUMN IF EXISTS jira_coordination_token`,
  ],
} as const;
