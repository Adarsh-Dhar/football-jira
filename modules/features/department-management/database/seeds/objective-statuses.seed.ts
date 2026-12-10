import type { Seed } from "./seed.types.ts";

const OBJECTIVE_STATUSES = [
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In Progress" },
  { key: "achieved", label: "Achieved" },
  { key: "dropped", label: "Dropped" },
] as const;

/** Department objective statuses (global reference data). */
export const seed: Seed = {
  id: "objective-statuses",
  name: "Objective statuses",
  statements: OBJECTIVE_STATUSES.map((status, index) => ({
    text: `INSERT INTO dept_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'objective_status', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [status.key, status.label, index],
  })),
};
