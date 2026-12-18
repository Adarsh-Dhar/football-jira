export const migration = {
  id: "010_add_fixture_provenance_and_jira_link",
  name: "Add fixture provenance and Jira issue links",
  up: [
    `ALTER TABLE impact_change_events
       ADD COLUMN source_entity_id text`,

    `ALTER TABLE impact_action_plans
       ADD COLUMN jira_issue_key text`,

    `CREATE INDEX impact_change_events_fixture_idx
       ON impact_change_events
       (club_id, source_module, source_entity_id, occurred_at DESC)`,

    `CREATE UNIQUE INDEX impact_action_plans_jira_unique_idx
       ON impact_action_plans (club_id, jira_issue_key)
       WHERE jira_issue_key IS NOT NULL`,
  ],
  down: [
    `DROP INDEX IF EXISTS impact_action_plans_jira_unique_idx`,
    `DROP INDEX IF EXISTS impact_change_events_fixture_idx`,
    `ALTER TABLE impact_action_plans DROP COLUMN IF EXISTS jira_issue_key`,
    `ALTER TABLE impact_change_events DROP COLUMN IF EXISTS source_entity_id`,
  ],
} as const;
