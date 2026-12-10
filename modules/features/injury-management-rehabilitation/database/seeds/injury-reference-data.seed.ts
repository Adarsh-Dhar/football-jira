import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every injury_* domain.
 * Values mirror the CHECK constraints in the migrations.
 * Global rows use club_id NULL; club-scoped overrides can be
 * added per club by the seed context.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Injuries
  { domain: "injury_status", key: "reported", label: "Reported", sortOrder: 1 },
  { domain: "injury_status", key: "assessing", label: "Assessing", sortOrder: 2 },
  { domain: "injury_status", key: "rehabilitating", label: "Rehabilitating", sortOrder: 3 },
  { domain: "injury_status", key: "modified_training", label: "Modified training", sortOrder: 4 },
  { domain: "injury_status", key: "recovered", label: "Recovered", sortOrder: 5 },
  { domain: "injury_classification", key: "muscle", label: "Muscle", sortOrder: 1 },
  { domain: "injury_classification", key: "joint", label: "Joint", sortOrder: 2 },
  { domain: "injury_classification", key: "bone", label: "Bone", sortOrder: 3 },
  { domain: "injury_classification", key: "ligament", label: "Ligament", sortOrder: 4 },
  { domain: "injury_classification", key: "tendon", label: "Tendon", sortOrder: 5 },
  { domain: "injury_classification", key: "other", label: "Other", sortOrder: 6 },

  // Assessments
  { domain: "assessment_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "assessment_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "assessment_status", key: "cancelled", label: "Cancelled", sortOrder: 3 },
  { domain: "assessment_type", key: "initial", label: "Initial", sortOrder: 1 },
  { domain: "assessment_type", key: "follow_up", label: "Follow-up", sortOrder: 2 },
  { domain: "assessment_type", key: "clearance", label: "Clearance", sortOrder: 3 },

  // Treatment plans
  { domain: "treatment_plan_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "treatment_plan_status", key: "active", label: "Active", sortOrder: 2 },
  { domain: "treatment_plan_status", key: "completed", label: "Completed", sortOrder: 3 },

  // Rehab plans
  { domain: "rehab_plan_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "rehab_plan_status", key: "active", label: "Active", sortOrder: 2 },
  { domain: "rehab_plan_status", key: "completed", label: "Completed", sortOrder: 3 },

  // Rehab sessions
  { domain: "rehab_session_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "rehab_session_status", key: "attended", label: "Attended", sortOrder: 2 },
  { domain: "rehab_session_status", key: "missed", label: "Missed", sortOrder: 3 },

  // Milestones
  { domain: "milestone_status", key: "pending", label: "Pending", sortOrder: 1 },
  { domain: "milestone_status", key: "achieved", label: "Achieved", sortOrder: 2 },

  // Training restrictions
  { domain: "training_restriction_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "training_restriction_status", key: "lifted", label: "Lifted", sortOrder: 2 },
  { domain: "training_restriction_scope", key: "full_training", label: "Full training", sortOrder: 1 },
  { domain: "training_restriction_scope", key: "partial", label: "Partial", sortOrder: 2 },
  { domain: "training_restriction_scope", key: "pitch_only", label: "Pitch sessions only", sortOrder: 3 },

  // Availability
  { domain: "availability_status", key: "available", label: "Available", sortOrder: 1 },
  { domain: "availability_status", key: "restricted", label: "Restricted", sortOrder: 2 },
  { domain: "availability_status", key: "unavailable", label: "Unavailable", sortOrder: 3 },
  { domain: "availability_record_status", key: "current", label: "Current", sortOrder: 1 },
  { domain: "availability_record_status", key: "superseded", label: "Superseded", sortOrder: 2 },

  // Return to training
  { domain: "return_to_training_status", key: "planned", label: "Planned", sortOrder: 1 },
  { domain: "return_to_training_status", key: "in_progress", label: "In progress", sortOrder: 2 },
  { domain: "return_to_training_status", key: "completed", label: "Completed", sortOrder: 3 },
  { domain: "return_to_training_stage", key: "light", label: "Light", sortOrder: 1 },
  { domain: "return_to_training_stage", key: "modified", label: "Modified", sortOrder: 2 },
  { domain: "return_to_training_stage", key: "full", label: "Full", sortOrder: 3 },

  // Clearances
  { domain: "clearance_status", key: "pending", label: "Pending", sortOrder: 1 },
  { domain: "clearance_status", key: "cleared", label: "Cleared", sortOrder: 2 },
  { domain: "clearance_status", key: "withheld", label: "Withheld", sortOrder: 3 },

  // Staff assignments
  { domain: "staff_assignment_status", key: "assigned", label: "Assigned", sortOrder: 1 },
  { domain: "staff_assignment_status", key: "ended", label: "Ended", sortOrder: 2 },
  { domain: "staff_responsibility", key: "medical", label: "Medical", sortOrder: 1 },
  { domain: "staff_responsibility", key: "physio", label: "Physiotherapist", sortOrder: 2 },
  { domain: "staff_responsibility", key: "coach", label: "Coach", sortOrder: 3 },
  { domain: "staff_responsibility", key: "rehab", label: "Rehab", sortOrder: 4 },

  // Reports
  { domain: "report_status", key: "requested", label: "Requested", sortOrder: 1 },
  { domain: "report_status", key: "generated", label: "Generated", sortOrder: 2 },
  { domain: "report_type", key: "injury_summary", label: "Injury summary", sortOrder: 1 },
  { domain: "report_type", key: "rehab_progress", label: "Rehab progress", sortOrder: 2 },
  { domain: "report_type", key: "availability", label: "Availability", sortOrder: 3 },
  { domain: "report_type", key: "departmental", label: "Departmental", sortOrder: 4 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "injury-reference-data",
  name: "Injury management & rehabilitation reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO injury_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
