import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every medp_* domain.
 * Values mirror the CHECK constraints in the migrations.
 * Global rows use club_id NULL; club-scoped overrides can be
 * added per club by the seed context.
 *
 * NOTE: no clinical reference data is seeded - this module
 * only coordinates scheduling and workflow metadata.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Appointments (scheduling metadata only - no clinical content)
  { domain: "appointment_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "appointment_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "appointment_status", key: "cancelled", label: "Cancelled", sortOrder: 3 },
  { domain: "appointment_status", key: "no_show", label: "No show", sortOrder: 4 },
  { domain: "appointment_type", key: "physio", label: "Physiotherapy", sortOrder: 1 },
  { domain: "appointment_type", key: "medical_review", label: "Medical review", sortOrder: 2 },
  { domain: "appointment_type", key: "fitness_test", label: "Fitness test", sortOrder: 3 },
  { domain: "appointment_type", key: "rehab_session", label: "Rehabilitation session", sortOrder: 4 },

  // Staff rosters
  { domain: "staff_roster_role", key: "doctor", label: "Doctor", sortOrder: 1 },
  { domain: "staff_roster_role", key: "physiotherapist", label: "Physiotherapist", sortOrder: 2 },
  { domain: "staff_roster_role", key: "sports_scientist", label: "Sports scientist", sortOrder: 3 },
  { domain: "staff_roster_role", key: "soft_tissue_therapist", label: "Soft tissue therapist", sortOrder: 4 },

  // Authorised availability feed
  { domain: "availability_feed_status", key: "received", label: "Received", sortOrder: 1 },
  { domain: "availability_feed_status", key: "applied", label: "Applied", sortOrder: 2 },
  { domain: "availability_feed_status", key: "rejected", label: "Rejected", sortOrder: 3 },

  // Clearance requests
  { domain: "clearance_request_status", key: "requested", label: "Requested", sortOrder: 1 },
  { domain: "clearance_request_status", key: "scheduled", label: "Scheduled", sortOrder: 2 },
  { domain: "clearance_request_status", key: "completed", label: "Completed", sortOrder: 3 },
  { domain: "clearance_request_status", key: "cancelled", label: "Cancelled", sortOrder: 4 },
  { domain: "clearance_request_type", key: "promotion_medical", label: "Promotion medical", sortOrder: 1 },
  { domain: "clearance_request_type", key: "signing", label: "Signing medical", sortOrder: 2 },
  { domain: "clearance_request_type", key: "return_to_play", label: "Return to play", sortOrder: 3 },
  { domain: "clearance_request_type", key: "annual_review", label: "Annual review", sortOrder: 4 },

  // Screening schedules
  { domain: "screening_schedule_status", key: "planned", label: "Planned", sortOrder: 1 },
  { domain: "screening_schedule_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "screening_schedule_status", key: "cancelled", label: "Cancelled", sortOrder: 3 },

  // Matchday cover
  { domain: "matchday_cover_status", key: "requested", label: "Requested", sortOrder: 1 },
  { domain: "matchday_cover_status", key: "confirmed", label: "Confirmed", sortOrder: 2 },
  { domain: "matchday_cover_type", key: "physiotherapist", label: "Physiotherapist", sortOrder: 1 },
  { domain: "matchday_cover_type", key: "doctor", label: "Doctor", sortOrder: 2 },
  { domain: "matchday_cover_type", key: "soft_tissue_therapist", label: "Soft tissue therapist", sortOrder: 3 },

  // Treatment rooms
  { domain: "treatment_room_status", key: "booked", label: "Booked", sortOrder: 1 },
  { domain: "treatment_room_status", key: "released", label: "Released", sortOrder: 2 },

  // Supplies
  { domain: "supply_category", key: "consumables", label: "Consumables", sortOrder: 1 },
  { domain: "supply_category", key: "equipment", label: "Equipment", sortOrder: 2 },
  { domain: "supply_category", key: "rehab_kit", label: "Rehabilitation kit", sortOrder: 3 },

  // System links
  { domain: "system_link_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "system_link_status", key: "revoked", label: "Revoked", sortOrder: 2 },
  { domain: "system_link_system", key: "medical-platform", label: "Medical platform", sortOrder: 1 },
  { domain: "system_link_system", key: "performance-platform", label: "Performance platform", sortOrder: 2 },

  // Coordination tasks
  { domain: "coordination_task_status", key: "open", label: "Open", sortOrder: 1 },
  { domain: "coordination_task_status", key: "done", label: "Done", sortOrder: 2 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "medp-reference-data",
  name: "Medical performance coordination reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO medp_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
