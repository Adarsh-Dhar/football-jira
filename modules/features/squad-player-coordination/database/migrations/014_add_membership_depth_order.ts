export const migration = {
  id: "014_add_membership_depth_order",
  name: "Add manager-defined depth order to squad memberships",
  up: [
    // depth_order lets a manager rank players within a squad
    // (first choice, second choice, ...) independently of the
    // canonical position fallback ordering. 0 means "unordered".
    `ALTER TABLE squad_memberships
       ADD COLUMN IF NOT EXISTS depth_order integer NOT NULL DEFAULT 0`,
    `CREATE INDEX IF NOT EXISTS squad_memberships_depth_idx
       ON squad_memberships (club_id, squad_id, status, depth_order)`,
  ],
  down: [
    `DROP INDEX IF EXISTS squad_memberships_depth_idx`,
    `ALTER TABLE squad_memberships
       DROP COLUMN IF EXISTS depth_order`,
  ],
} as const;
