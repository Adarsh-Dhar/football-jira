import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every coach_* domain.
 * Values mirror the CHECK constraints in the coach_*
 * migrations exactly. Global rows use club_id NULL; club-scoped
 * overrides can be added per club by the seed context.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Sessions
  { domain: "session_status", key: "planned", label: "Planned", sortOrder: 1 },
  { domain: "session_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "session_status", key: "cancelled", label: "Cancelled", sortOrder: 3 },

  // Session plans
  { domain: "session_plan_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "session_plan_status", key: "approved", label: "Approved", sortOrder: 2 },

  // Drills
  { domain: "drill_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "drill_status", key: "retired", label: "Retired", sortOrder: 2 },
  { domain: "drill_category", key: "warm_up", label: "Warm up", sortOrder: 1 },
  { domain: "drill_category", key: "technical", label: "Technical", sortOrder: 2 },
  { domain: "drill_category", key: "tactical", label: "Tactical", sortOrder: 3 },
  { domain: "drill_category", key: "small_sided", label: "Small sided", sortOrder: 4 },
  { domain: "drill_category", key: "condition", label: "Conditioning", sortOrder: 5 },
  { domain: "drill_category", key: "recovery", label: "Recovery", sortOrder: 6 },
  { domain: "drill_category", key: "game", label: "Game", sortOrder: 7 },

  // Attendance
  { domain: "attendance_status", key: "expected", label: "Expected", sortOrder: 1 },
  { domain: "attendance_status", key: "present", label: "Present", sortOrder: 2 },
  { domain: "attendance_status", key: "absent", label: "Absent", sortOrder: 3 },
  { domain: "attendance_status", key: "late", label: "Late", sortOrder: 4 },
  { domain: "attendance_status", key: "excused", label: "Excused", sortOrder: 5 },

  // Training groups
  { domain: "training_group_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "training_group_status", key: "archived", label: "Archived", sortOrder: 2 },

  // Coach assignments
  { domain: "coach_assignment_status", key: "assigned", label: "Assigned", sortOrder: 1 },
  { domain: "coach_assignment_status", key: "confirmed", label: "Confirmed", sortOrder: 2 },
  { domain: "coach_assignment_status", key: "declined", label: "Declined", sortOrder: 3 },
  { domain: "coach_assignment_role", key: "head_coach", label: "Head coach", sortOrder: 1 },
  { domain: "coach_assignment_role", key: "assistant_coach", label: "Assistant coach", sortOrder: 2 },
  { domain: "coach_assignment_role", key: "goalkeeping_coach", label: "Goalkeeping coach", sortOrder: 3 },
  { domain: "coach_assignment_role", key: "fitness_coach", label: "Fitness coach", sortOrder: 4 },

  // Development objectives
  { domain: "development_objective_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "development_objective_status", key: "achieved", label: "Achieved", sortOrder: 2 },
  { domain: "development_objective_status", key: "dropped", label: "Dropped", sortOrder: 3 },

  // Training programmes
  { domain: "training_programme_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "training_programme_status", key: "active", label: "Active", sortOrder: 2 },
  { domain: "training_programme_status", key: "completed", label: "Completed", sortOrder: 3 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "coach-reference-data",
  name: "Coaching & training reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO coach_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
