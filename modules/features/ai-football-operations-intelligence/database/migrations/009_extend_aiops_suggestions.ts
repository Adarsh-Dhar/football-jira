export const migration = {
  id: "009_extend_aiops_suggestions",
  name: "Extend aiops_suggestions with AI recommendation fields",
  up: [
    `ALTER TABLE aiops_suggestions
       ADD COLUMN IF NOT EXISTS explanation text,
       ADD COLUMN IF NOT EXISTS category text,
       ADD COLUMN IF NOT EXISTS supporting_refs jsonb`,
  ],
  down: [
    `ALTER TABLE aiops_suggestions
       DROP COLUMN IF EXISTS explanation,
       DROP COLUMN IF EXISTS category,
       DROP COLUMN IF EXISTS supporting_refs`,
  ],
} as const;
