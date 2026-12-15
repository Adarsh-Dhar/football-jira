// Shared tasks overdue escalation: a timestamp marking that the
// overdue-escalation sweep has already acted on this task, so the
// sweep notifies once per task rather than every tick. Reset to
// NULL when the due date moves (services.ts update()).

export const migration = {
  id: "018_shared_tasks_overdue_escalation",
  name: "Shared tasks overdue escalation marker",
  up: [
    `ALTER TABLE shared_tasks
       ADD COLUMN IF NOT EXISTS overdue_escalated_at timestamptz`,
    `CREATE INDEX IF NOT EXISTS shared_tasks_overdue_idx
       ON shared_tasks (club_id, due_on)
       WHERE status IN ('open', 'in_progress', 'blocked')`,
  ],
  down: [
    `DROP INDEX IF EXISTS shared_tasks_overdue_idx`,
    `ALTER TABLE shared_tasks DROP COLUMN IF EXISTS overdue_escalated_at`,
  ],
} as const;
