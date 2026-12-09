export const migration = {
  id: "005_create_accom_relocation_tasks",
  name: "Create accom_relocation_tasks",
  up: [
    `CREATE TABLE accom_relocation_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      case_id uuid NOT NULL,
      title text NOT NULL,
      due_on date,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX accom_relocation_tasks_club_idx ON accom_relocation_tasks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS accom_relocation_tasks"],
} as const;
