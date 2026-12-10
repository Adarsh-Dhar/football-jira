import type { Seed } from "./seed.types.ts";

const DEPARTMENT_STATUSES = [
  { key: "active", label: "Active" },
  { key: "archived", label: "Archived" },
] as const;

/** Department lifecycle statuses (global reference data). */
export const seed: Seed = {
  id: "department-statuses",
  name: "Department statuses",
  statements: DEPARTMENT_STATUSES.map((status, index) => ({
    text: `INSERT INTO dept_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'department_status', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [status.key, status.label, index],
  })),
};
