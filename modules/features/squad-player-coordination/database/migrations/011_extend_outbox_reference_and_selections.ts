export const migration = {
  id: "011_extend_outbox_reference_and_selections",
  name: "Extend squad_event_outbox, add squad_reference_data, allow rejected selections",
  up: [
    // Relay semantics for the transactional outbox (same shape the
    // fixture-matchweek-manager module adopted in its 011 migration).
    `ALTER TABLE squad_event_outbox
       ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'
         CHECK (status IN ('pending', 'published', 'failed')),
       ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
       ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz NOT NULL DEFAULT now(),
       ADD COLUMN IF NOT EXISTS last_error text`,
    `CREATE INDEX IF NOT EXISTS squad_event_outbox_pending_idx
       ON squad_event_outbox (status, next_attempt_at)`,

    // Lookup/reference data for every squad_* status, category and
    // policy value (mirrors fixt_reference_data / academy_reference_data).
    `CREATE TABLE squad_reference_data (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid,
      domain text NOT NULL,
      key text NOT NULL,
      label text NOT NULL,
      sort_order integer NOT NULL DEFAULT 0,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (club_id, domain, key)
    )`,
    `CREATE INDEX squad_reference_data_domain_idx
       ON squad_reference_data (domain, active)`,

    // Selection approval workflow: 'rejected' is a terminal state
    // alongside 'confirmed' (approve/reject endpoints).
    `ALTER TABLE squad_selections
       DROP CONSTRAINT IF EXISTS squad_selections_status_check`,
    `ALTER TABLE squad_selections
       ADD CONSTRAINT squad_selections_status_check
         CHECK (status IN ('proposed', 'confirmed', 'rejected'))`,
  ],
  down: [
    `ALTER TABLE squad_selections
       DROP CONSTRAINT IF EXISTS squad_selections_status_check`,
    `ALTER TABLE squad_selections
       ADD CONSTRAINT squad_selections_status_check
         CHECK (status IN ('proposed', 'confirmed'))`,
    `DROP TABLE IF EXISTS squad_reference_data`,
    `ALTER TABLE squad_event_outbox
       DROP COLUMN IF EXISTS status,
       DROP COLUMN IF EXISTS attempts,
       DROP COLUMN IF EXISTS next_attempt_at,
       DROP COLUMN IF EXISTS last_error`,
  ],
} as const;
