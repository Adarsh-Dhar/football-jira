export const migration = {
  id: "007_extend_autom_execution",
  name: "Extend autom execution tracking for the rule engine",
  up: [
    // Rule-engine execution bookkeeping: dedupe_key makes event
    // handling idempotent, attempts/last_error drive retry and
    // failure visibility, result stores the handler outcome.
    `ALTER TABLE autom_workflow_runs
       ADD COLUMN IF NOT EXISTS dedupe_key text,
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS last_error text,
       ADD COLUMN IF NOT EXISTS result jsonb`,
    `CREATE UNIQUE INDEX IF NOT EXISTS autom_workflow_runs_dedupe_uk
       ON autom_workflow_runs (club_id, dedupe_key)
       WHERE dedupe_key IS NOT NULL`,
    // Proposed actions carry the full action payload so an approved
    // action can actually execute its permitted operation.
    `ALTER TABLE autom_proposed_actions
       ADD COLUMN IF NOT EXISTS payload jsonb`,
  ],
  down: [
    `DROP INDEX IF EXISTS autom_workflow_runs_dedupe_uk`,
    `ALTER TABLE autom_workflow_runs
       DROP COLUMN IF EXISTS dedupe_key,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS last_error,
       DROP COLUMN IF EXISTS result`,
    `ALTER TABLE autom_proposed_actions
       DROP COLUMN IF EXISTS payload`,
  ],
} as const;
