export const migration = {
  id: "015_add_ctr_rejected_statuses",
  name: "Add rejected status and rejection audit fields to contracts and transfers",
  up: [
    // Contracts can now be rejected while still in draft; transfers
    // while still negotiating. The CHECK constraints are recreated
    // because Postgres cannot alter an existing CHECK in place.
    `ALTER TABLE ctr_contracts
       DROP CONSTRAINT IF EXISTS ctr_contracts_status_check`,
    `ALTER TABLE ctr_contracts
       ADD CONSTRAINT ctr_contracts_status_check
       CHECK (status IN ('draft', 'approved', 'active', 'expired', 'rejected'))`,
    `ALTER TABLE ctr_contracts
       ADD COLUMN IF NOT EXISTS rejection_reason text,
       ADD COLUMN IF NOT EXISTS rejected_by_user_id uuid,
       ADD COLUMN IF NOT EXISTS rejected_at timestamptz`,
    `ALTER TABLE ctr_transfers
       DROP CONSTRAINT IF EXISTS ctr_transfers_status_check`,
    `ALTER TABLE ctr_transfers
       ADD CONSTRAINT ctr_transfers_status_check
       CHECK (status IN ('negotiating', 'approved', 'completed', 'cancelled', 'rejected'))`,
    `ALTER TABLE ctr_transfers
       ADD COLUMN IF NOT EXISTS rejection_reason text,
       ADD COLUMN IF NOT EXISTS rejected_by_user_id uuid,
       ADD COLUMN IF NOT EXISTS rejected_at timestamptz`,
  ],
  down: [
    `ALTER TABLE ctr_transfers
       DROP COLUMN IF EXISTS rejection_reason,
       DROP COLUMN IF EXISTS rejected_by_user_id,
       DROP COLUMN IF EXISTS rejected_at`,
    `ALTER TABLE ctr_transfers
       DROP CONSTRAINT IF EXISTS ctr_transfers_status_check`,
    `ALTER TABLE ctr_transfers
       ADD CONSTRAINT ctr_transfers_status_check
       CHECK (status IN ('negotiating', 'approved', 'completed', 'cancelled'))`,
    `ALTER TABLE ctr_contracts
       DROP COLUMN IF EXISTS rejection_reason,
       DROP COLUMN IF EXISTS rejected_by_user_id,
       DROP COLUMN IF EXISTS rejected_at`,
    `ALTER TABLE ctr_contracts
       DROP CONSTRAINT IF EXISTS ctr_contracts_status_check`,
    `ALTER TABLE ctr_contracts
       ADD CONSTRAINT ctr_contracts_status_check
       CHECK (status IN ('draft', 'approved', 'active', 'expired'))`,
  ],
} as const;
