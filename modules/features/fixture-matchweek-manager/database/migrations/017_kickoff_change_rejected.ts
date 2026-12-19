export const migration = {
  id: "017_kickoff_change_rejected",
  name: "Allow rejected status on fixt_kickoff_changes",
  up: [
    `ALTER TABLE fixt_kickoff_changes
       DROP CONSTRAINT fixt_kickoff_changes_status_check`,
    `ALTER TABLE fixt_kickoff_changes
       ADD CONSTRAINT fixt_kickoff_changes_status_check
       CHECK (status IN ('proposed', 'confirmed', 'rejected'))`,
  ],
  down: [
    `ALTER TABLE fixt_kickoff_changes
       DROP CONSTRAINT fixt_kickoff_changes_status_check`,
    `ALTER TABLE fixt_kickoff_changes
       ADD CONSTRAINT fixt_kickoff_changes_status_check
       CHECK (status IN ('proposed', 'confirmed'))`,
  ],
} as const;
