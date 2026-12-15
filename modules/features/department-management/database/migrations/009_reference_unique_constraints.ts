export const migration = {
  id: "009_reference_unique_constraints",
  name: "Composite unique key on dept_departments for cross-module references",
  up: [
    `ALTER TABLE dept_departments
       ADD CONSTRAINT dept_departments_club_id_id_key
       UNIQUE (club_id, id)`,
  ],
  down: [
    `ALTER TABLE dept_departments
       DROP CONSTRAINT IF EXISTS dept_departments_club_id_id_key`,
  ],
} as const;
