import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every tact_* domain.
 * Values mirror the CHECK constraints in migrations 001-009.
 * Global rows use club_id NULL; club-scoped overrides can be
 * added per club by the seed context.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Game plans
  { domain: "game_plan_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "game_plan_status", key: "approved", label: "Approved", sortOrder: 2 },
  { domain: "game_plan_status", key: "archived", label: "Archived", sortOrder: 3 },

  // Formation library
  { domain: "formation_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "formation_status", key: "retired", label: "Retired", sortOrder: 2 },

  // Lineups (restricted until announced)
  { domain: "lineup_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "lineup_status", key: "confirmed", label: "Confirmed", sortOrder: 2 },

  // Video analysis sessions
  { domain: "video_session_status", key: "planned", label: "Planned", sortOrder: 1 },
  { domain: "video_session_status", key: "held", label: "Held", sortOrder: 2 },

  // Decision management
  { domain: "decision_status", key: "proposed", label: "Proposed", sortOrder: 1 },
  { domain: "decision_status", key: "approved", label: "Approved", sortOrder: 2 },
  { domain: "decision_status", key: "rejected", label: "Rejected", sortOrder: 3 },
  { domain: "decision_status", key: "superseded", label: "Superseded", sortOrder: 4 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "tact-reference-data",
  name: "Tactical strategy & decision reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO tact_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
