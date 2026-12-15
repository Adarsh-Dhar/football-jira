export const migration = {
  id: "017_reference_unique_constraints",
  name: "Composite unique key on hr_staff for cross-module references",
  up: [
    `ALTER TABLE hr_staff
       ADD CONSTRAINT hr_staff_club_id_id_key
       UNIQUE (club_id, id)`,
  ],
  down: [
    `ALTER TABLE hr_staff
       DROP CONSTRAINT IF EXISTS hr_staff_club_id_id_key`,
  ],
} as const;
