import type { Seed } from "./seed.types.ts";

const REGISTRATION_STATUSES = [
  { key: "draft", label: "Draft" },
  { key: "submitted", label: "Submitted" },
  { key: "under_review", label: "Under Review" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "withdrawn", label: "Withdrawn" },
] as const;

/** Registration workflow statuses (global reference data). */
export const seed: Seed = {
  id: "registration-statuses",
  name: "Registration statuses",
  statements: REGISTRATION_STATUSES.map((status, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'registration_status', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [status.key, status.label, index],
  })),
};
