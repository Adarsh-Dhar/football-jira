export const migration = {
  id: "011_create_welf_retirement_transition",
  name: "Create welf_retirement_transition",
  up: [
    `CREATE TABLE welf_retirement_transition (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      player_id uuid NOT NULL,
      plan_ref text,
      status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed')),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    `CREATE INDEX welf_retirement_transition_club_idx ON welf_retirement_transition (club_id, status)`
  ],
  down: ["DROP TABLE IF EXISTS welf_retirement_transition"],
} as const;
