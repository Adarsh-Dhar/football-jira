import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every squad_* domain.
 * Keys mirror the CHECK constraints in migrations 001-008
 * exactly. Global rows use club_id NULL; club-scoped
 * overrides can be added per club by the seed context.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Players (squad_players.status)
  { domain: "player_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "player_status", key: "on_loan", label: "On loan", sortOrder: 2 },
  { domain: "player_status", key: "inactive", label: "Inactive", sortOrder: 3 },
  { domain: "player_status", key: "departed", label: "Departed", sortOrder: 4 },

  // Squads (squad_squads.status, squad_squads.squad_type)
  { domain: "squad_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "squad_status", key: "archived", label: "Archived", sortOrder: 2 },
  { domain: "squad_type", key: "first_team", label: "First team", sortOrder: 1 },
  { domain: "squad_type", key: "reserve", label: "Reserve team", sortOrder: 2 },
  { domain: "squad_type", key: "academy", label: "Academy", sortOrder: 3 },
  { domain: "squad_type", key: "youth", label: "Youth", sortOrder: 4 },
  { domain: "squad_type", key: "women", label: "Women's", sortOrder: 5 },
  { domain: "squad_type", key: "other", label: "Other", sortOrder: 6 },

  // Memberships (squad_memberships.status)
  { domain: "membership_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "membership_status", key: "ended", label: "Ended", sortOrder: 2 },

  // Availability (squad_availability.status + availability_status values
  // written by injury/suspension consumers)
  { domain: "availability_record_status", key: "current", label: "Current", sortOrder: 1 },
  { domain: "availability_record_status", key: "superseded", label: "Superseded", sortOrder: 2 },
  { domain: "availability_status", key: "available", label: "Available", sortOrder: 1 },
  { domain: "availability_status", key: "restricted", label: "Restricted", sortOrder: 2 },
  { domain: "availability_status", key: "unavailable", label: "Unavailable", sortOrder: 3 },
  { domain: "availability_source", key: "injury", label: "Injury & rehabilitation", sortOrder: 1 },
  { domain: "availability_source", key: "suspension", label: "Suspension & eligibility", sortOrder: 2 },
  { domain: "availability_source", key: "manual", label: "Manual entry", sortOrder: 3 },
  { domain: "availability_source", key: "contracts", label: "Contracts & registration", sortOrder: 4 },
  { domain: "availability_source", key: "medical", label: "Medical performance", sortOrder: 5 },

  // Selections (squad_selections.status + selection_type)
  { domain: "selection_status", key: "proposed", label: "Proposed", sortOrder: 1 },
  { domain: "selection_status", key: "confirmed", label: "Confirmed", sortOrder: 2 },
  { domain: "selection_status", key: "rejected", label: "Rejected", sortOrder: 3 },
  { domain: "selection_type", key: "starter", label: "Starter", sortOrder: 1 },
  { domain: "selection_type", key: "substitute", label: "Substitute", sortOrder: 2 },
  { domain: "selection_type", key: "bench", label: "Bench", sortOrder: 3 },
  { domain: "selection_type", key: "reserve", label: "Reserve", sortOrder: 4 },

  // Onboarding tasks (squad_onboarding_tasks.status + department)
  { domain: "onboarding_task_status", key: "open", label: "Open", sortOrder: 1 },
  { domain: "onboarding_task_status", key: "done", label: "Done", sortOrder: 2 },
  { domain: "onboarding_task_status", key: "blocked", label: "Blocked", sortOrder: 3 },
  { domain: "onboarding_department", key: "kit", label: "Kit & equipment", sortOrder: 1 },
  { domain: "onboarding_department", key: "travel", label: "Travel & logistics", sortOrder: 2 },
  { domain: "onboarding_department", key: "player_relations", label: "Player relations & media", sortOrder: 3 },
  { domain: "onboarding_department", key: "coaching", label: "Coaching staff", sortOrder: 4 },
  { domain: "onboarding_department", key: "medical", label: "Medical & performance", sortOrder: 5 },
  { domain: "onboarding_department", key: "registration", label: "Registration & eligibility", sortOrder: 6 },
  { domain: "onboarding_department", key: "facilities", label: "Facilities & access", sortOrder: 7 },

  // Calendars / emergency contacts have no status columns; the
  // reference rows document the accepted event/contact categories.
  { domain: "calendar_event_type", key: "training", label: "Training", sortOrder: 1 },
  { domain: "calendar_event_type", key: "match", label: "Match", sortOrder: 2 },
  { domain: "calendar_event_type", key: "medical", label: "Medical", sortOrder: 3 },
  { domain: "calendar_event_type", key: "meeting", label: "Meeting", sortOrder: 4 },
  { domain: "calendar_event_type", key: "other", label: "Other", sortOrder: 5 },
  { domain: "emergency_contact_relationship", key: "parent", label: "Parent", sortOrder: 1 },
  { domain: "emergency_contact_relationship", key: "guardian", label: "Guardian", sortOrder: 2 },
  { domain: "emergency_contact_relationship", key: "spouse", label: "Spouse", sortOrder: 3 },
  { domain: "emergency_contact_relationship", key: "sibling", label: "Sibling", sortOrder: 4 },
  { domain: "emergency_contact_relationship", key: "agent", label: "Agent", sortOrder: 5 },
  { domain: "emergency_contact_relationship", key: "other", label: "Other", sortOrder: 6 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "squad-reference-data",
  name: "Squad & player coordination reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO squad_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
