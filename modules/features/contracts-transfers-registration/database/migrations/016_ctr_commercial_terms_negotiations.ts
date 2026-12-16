export const migration = {
  id: "016_ctr_commercial_terms_negotiations",
  name: "Add commercial terms to contracts/transfers and negotiation history",
  up: [
    // Contract commercial terms
    `ALTER TABLE ctr_contracts
       ADD COLUMN IF NOT EXISTS weekly_salary numeric,
       ADD COLUMN IF NOT EXISTS currency text,
       ADD COLUMN IF NOT EXISTS signing_bonus numeric,
       ADD COLUMN IF NOT EXISTS performance_bonus numeric,
       ADD COLUMN IF NOT EXISTS release_clause text,
       ADD COLUMN IF NOT EXISTS agent_id uuid`,
    // Transfer commercial terms
    `ALTER TABLE ctr_transfers
       ADD COLUMN IF NOT EXISTS transfer_fee numeric,
       ADD COLUMN IF NOT EXISTS currency text,
       ADD COLUMN IF NOT EXISTS payment_terms text,
       ADD COLUMN IF NOT EXISTS sell_on_percent numeric,
       ADD COLUMN IF NOT EXISTS loan_fee numeric,
       ADD COLUMN IF NOT EXISTS wage_contribution_percent numeric,
       ADD COLUMN IF NOT EXISTS milestones jsonb`,
    // Negotiation history: every offer/change recorded against a
    // contract or transfer, with actor and notes.
    `CREATE TABLE IF NOT EXISTS ctr_negotiation_entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      club_id uuid NOT NULL,
      contract_id uuid REFERENCES ctr_contracts(id) ON DELETE CASCADE,
      transfer_id uuid REFERENCES ctr_transfers(id) ON DELETE CASCADE,
      actor_user_id uuid,
      offer jsonb,
      notes text,
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (contract_id IS NOT NULL OR transfer_id IS NOT NULL)
    )`,
    `CREATE INDEX IF NOT EXISTS ctr_negotiation_contract_idx
       ON ctr_negotiation_entries (club_id, contract_id, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS ctr_negotiation_transfer_idx
       ON ctr_negotiation_entries (club_id, transfer_id, created_at DESC)`,
  ],
  down: [
    "DROP TABLE IF EXISTS ctr_negotiation_entries",
    `ALTER TABLE ctr_transfers
       DROP COLUMN IF EXISTS transfer_fee,
       DROP COLUMN IF EXISTS currency,
       DROP COLUMN IF EXISTS payment_terms,
       DROP COLUMN IF EXISTS sell_on_percent,
       DROP COLUMN IF EXISTS loan_fee,
       DROP COLUMN IF EXISTS wage_contribution_percent,
       DROP COLUMN IF EXISTS milestones`,
    `ALTER TABLE ctr_contracts
       DROP COLUMN IF EXISTS weekly_salary,
       DROP COLUMN IF EXISTS currency,
       DROP COLUMN IF EXISTS signing_bonus,
       DROP COLUMN IF EXISTS performance_bonus,
       DROP COLUMN IF EXISTS release_clause,
       DROP COLUMN IF EXISTS agent_id`,
  ],
} as const;
