export const migration = {
  id: "006_create_squad_onboarding_tasks",
  name: "Create squad_onboarding_tasks",
  up: [
    `CREATE TABLE squad_onboarding_tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      department text NOT NULL,
      title text NOT NULL,
      status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'blocked')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX squad_onboarding_tasks_club_idx ON squad_onboarding_tasks (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS squad_onboarding_tasks"],
} as const;
