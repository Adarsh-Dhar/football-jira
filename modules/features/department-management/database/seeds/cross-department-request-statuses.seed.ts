import type { Seed } from "./seed.types.ts";

const REQUEST_STATUSES = [
  { key: "open", label: "Open" },
  { key: "accepted", label: "Accepted" },
  { key: "completed", label: "Completed" },
  { key: "declined", label: "Declined" },
] as const;

/** Cross-department request statuses (global reference data). */
export const seed: Seed = {
  id: "cross-department-request-statuses",
  name: "Cross-department request statuses",
  statements: REQUEST_STATUSES.map((status, index) => ({
    text: `INSERT INTO dept_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'cross_department_request_status', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [status.key, status.label, index],
  })),
};
