export const migration = {
  id: "015_matchday_squad_classification_and_slot_uniqueness",
  name: "Add squad classification, backfill, and unique slot constraint",
  up: [
    `ALTER TABLE fixt_matchday_squads
       ADD COLUMN IF NOT EXISTS classification text
         CHECK (classification IN ('starter', 'substitute', 'reserve', 'excluded'))`,
    // Backfill from the legacy status + role pair:
    //   selected + role    -> starter   (occupied a pitch slot)
    //   selected, no role  -> substitute (in the matchday squad, not on the pitch)
    //   bench              -> reserve    (outside the matchday squad)
    //   excluded           -> excluded
    `UPDATE fixt_matchday_squads
       SET classification = CASE
         WHEN status = 'excluded' THEN 'excluded'
         WHEN status = 'bench' THEN 'reserve'
         WHEN role IS NOT NULL THEN 'starter'
         ELSE 'substitute'
       END
       WHERE classification IS NULL`,
    `ALTER TABLE fixt_matchday_squads
       ALTER COLUMN classification SET DEFAULT 'substitute',
       ALTER COLUMN classification SET NOT NULL`,
    // A pitch slot may be held by at most one player per fixture.
    // Duplicated roles (possible before slot assignment became
    // transactional) keep the earliest row; the rest drop to the
    // substitute pool so the unique index can be created.
    `UPDATE fixt_matchday_squads s
       SET role = NULL,
           classification = CASE WHEN classification = 'starter' THEN 'substitute' ELSE classification END
       WHERE s.role IS NOT NULL
         AND s.id <> (
           SELECT s2.id FROM fixt_matchday_squads s2
           WHERE s2.club_id = s.club_id
             AND s2.fixture_id = s.fixture_id
             AND s2.role = s.role
           ORDER BY s2.created_at, s2.id
           LIMIT 1
         )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS fixt_matchday_squads_slot_key
       ON fixt_matchday_squads (club_id, fixture_id, role)
       WHERE role IS NOT NULL`,
  ],
  down: [
    `DROP INDEX IF EXISTS fixt_matchday_squads_slot_key`,
    `ALTER TABLE fixt_matchday_squads
       DROP COLUMN IF EXISTS classification`,
  ],
} as const;
