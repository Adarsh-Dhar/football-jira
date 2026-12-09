import type { Seed } from "./seed.types.ts";

const ATTENDANCE_STATUSES = [
  { key: "present", label: "Present" },
  { key: "absent", label: "Absent" },
  { key: "late", label: "Late" },
  { key: "excused", label: "Excused" },
] as const;

/** Attendance statuses (global reference data). */
export const seed: Seed = {
  id: "attendance-statuses",
  name: "Attendance statuses",
  statements: ATTENDANCE_STATUSES.map((status, index) => ({
    text: `INSERT INTO academy_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, 'attendance_status', $1, $2, $3)
           ON CONFLICT DO NOTHING`,
    params: [status.key, status.label, index],
  })),
};
