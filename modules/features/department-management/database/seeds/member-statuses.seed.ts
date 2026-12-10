import type { Seed } from "./seed.types.ts";

const MEMBER_STATUSES = [
  { key: "active", label: "Active" },
  { key: "ended", label: "Ended" },
] as const;

/** Department membership statuses (global reference data). */
export const seed: Seed = {
  id: "member-statuses",
  name: "Member statuses",
  statements: MEMBER_STATUSES.map((status, index) => ({
    text: `INSERT INTO dept_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'member_status', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [status.key, status.label, index],
  })),
};
