export const migration = {
  id: "008_extend_aiops_briefings",
  name: "Extend aiops_briefings with generated content",
  up: [
    `ALTER TABLE aiops_briefings
       ADD COLUMN IF NOT EXISTS content text`,
  ],
  down: [
    `ALTER TABLE aiops_briefings DROP COLUMN IF EXISTS content`,
  ],
} as const;
