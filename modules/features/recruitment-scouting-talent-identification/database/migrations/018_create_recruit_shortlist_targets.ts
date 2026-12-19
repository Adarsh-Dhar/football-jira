export const migration = {
  id: "018_create_recruit_shortlist_targets",
  name: "Create recruit_shortlist_targets (shortlist membership)",
  up: [
    // Composite keys so a membership row can only ever join a
    // shortlist and a target of the SAME club (same convention as
    // recruit_targets -> squad_players in migration 014).
    `ALTER TABLE recruit_shortlists
       ADD CONSTRAINT recruit_shortlists_club_id_id_key UNIQUE (club_id, id)`,
    `ALTER TABLE recruit_targets
       ADD CONSTRAINT recruit_targets_club_id_id_key UNIQUE (club_id, id)`,
    `CREATE TABLE recruit_shortlist_targets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      shortlist_id uuid NOT NULL,
      target_id uuid NOT NULL,
      added_by uuid,
      note text,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT recruit_shortlist_targets_member_key
        UNIQUE (shortlist_id, target_id),
      CONSTRAINT recruit_shortlist_targets_shortlist_fk
        FOREIGN KEY (club_id, shortlist_id)
        REFERENCES recruit_shortlists (club_id, id) ON DELETE CASCADE,
      CONSTRAINT recruit_shortlist_targets_target_fk
        FOREIGN KEY (club_id, target_id)
        REFERENCES recruit_targets (club_id, id) ON DELETE CASCADE
    )`,
    `CREATE INDEX recruit_shortlist_targets_shortlist_idx
       ON recruit_shortlist_targets (club_id, shortlist_id, created_at)`,
    `CREATE INDEX recruit_shortlist_targets_target_idx
       ON recruit_shortlist_targets (club_id, target_id)`,
  ],
  down: [
    `DROP TABLE IF EXISTS recruit_shortlist_targets`,
    `ALTER TABLE recruit_targets
       DROP CONSTRAINT IF EXISTS recruit_targets_club_id_id_key`,
    `ALTER TABLE recruit_shortlists
       DROP CONSTRAINT IF EXISTS recruit_shortlists_club_id_id_key`,
  ],
} as const;
