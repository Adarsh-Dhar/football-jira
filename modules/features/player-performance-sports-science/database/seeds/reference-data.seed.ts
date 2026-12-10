import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every perf_* domain.
 * The values mirror the CHECK constraints in
 * database/migrations; alert types and GPS sources are the
 * canonical vocabulary used across the module (free-text
 * columns validated at the service boundary).
 * Global rows use club_id NULL; club-scoped overrides can be
 * added per club by the seed context.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // GPS imports
  { domain: "gps_import_status", key: "pending", label: "Pending", sortOrder: 1 },
  { domain: "gps_import_status", key: "processed", label: "Processed", sortOrder: 2 },
  { domain: "gps_import_status", key: "failed", label: "Failed", sortOrder: 3 },
  { domain: "gps_import_source", key: "gps_tracker", label: "GPS tracker", sortOrder: 1 },
  { domain: "gps_import_source", key: "wearable", label: "Wearable device", sortOrder: 2 },
  { domain: "gps_import_source", key: "manual_import", label: "Manual import", sortOrder: 3 },
  { domain: "gps_import_source", key: "sports_science_system", label: "Sports science system", sortOrder: 4 },

  // Training loads
  { domain: "training_load_unit", key: "au", label: "Arbitrary units (AU)", sortOrder: 1 },
  { domain: "training_load_unit", key: "session_rpe", label: "Session RPE", sortOrder: 2 },
  { domain: "training_load_unit", key: "distance_km", label: "Distance (km)", sortOrder: 3 },
  { domain: "training_load_unit", key: "duration_min", label: "Duration (min)", sortOrder: 4 },

  // Workload alerts
  { domain: "workload_alert_status", key: "open", label: "Open", sortOrder: 1 },
  { domain: "workload_alert_status", key: "acknowledged", label: "Acknowledged", sortOrder: 2 },
  { domain: "workload_alert_status", key: "resolved", label: "Resolved", sortOrder: 3 },
  { domain: "workload_alert_type", key: "high_training_load", label: "High training load", sortOrder: 1 },
  { domain: "workload_alert_type", key: "low_recovery", label: "Low recovery", sortOrder: 2 },
  { domain: "workload_alert_type", key: "fatigue_risk", label: "Fatigue risk", sortOrder: 3 },
  { domain: "workload_alert_type", key: "workload_spike", label: "Workload spike", sortOrder: 4 },

  // Fitness tests
  { domain: "fitness_test_status", key: "planned", label: "Planned", sortOrder: 1 },
  { domain: "fitness_test_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "fitness_test_status", key: "cancelled", label: "Cancelled", sortOrder: 3 },

  // Programmes
  { domain: "programme_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "programme_status", key: "active", label: "Active", sortOrder: 2 },
  { domain: "programme_status", key: "completed", label: "Completed", sortOrder: 3 },

  // Objectives
  { domain: "objective_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "objective_status", key: "achieved", label: "Achieved", sortOrder: 2 },
  { domain: "objective_status", key: "dropped", label: "Dropped", sortOrder: 3 },

  // Review meetings
  { domain: "review_meeting_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "review_meeting_status", key: "held", label: "Held", sortOrder: 2 },

  // Recovery activities
  { domain: "recovery_activity_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "recovery_activity_status", key: "done", label: "Done", sortOrder: 2 },
  { domain: "recovery_activity_status", key: "skipped", label: "Skipped", sortOrder: 3 },
  { domain: "recovery_activity_type", key: "compression", label: "Compression", sortOrder: 1 },
  { domain: "recovery_activity_type", key: "cryotherapy", label: "Cryotherapy", sortOrder: 2 },
  { domain: "recovery_activity_type", key: "physiotherapy", label: "Physiotherapy", sortOrder: 3 },
  { domain: "recovery_activity_type", key: "active_recovery", label: "Active recovery", sortOrder: 4 },
  { domain: "recovery_activity_type", key: "sleep_protocol", label: "Sleep protocol", sortOrder: 5 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "perf-reference-data",
  name: "Player performance & sports science reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO perf_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
