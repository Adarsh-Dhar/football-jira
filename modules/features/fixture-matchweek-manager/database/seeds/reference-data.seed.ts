import type { Seed } from "./seed.types.ts";

interface ReferenceEntry {
  domain: string;
  key: string;
  label: string;
  sortOrder: number;
}

/**
 * Status/category reference data for every fixt_* domain.
 * Global rows use club_id NULL; club-scoped overrides can be
 * added per club by the seed context.
 */
const REFERENCE_DATA: readonly ReferenceEntry[] = [
  // Competition
  { domain: "competition_status", key: "active", label: "Active", sortOrder: 1 },
  { domain: "competition_status", key: "completed", label: "Completed", sortOrder: 2 },
  { domain: "competition_type", key: "league", label: "League", sortOrder: 1 },
  { domain: "competition_type", key: "cup", label: "Cup", sortOrder: 2 },
  { domain: "competition_type", key: "friendly", label: "Friendly", sortOrder: 3 },
  { domain: "competition_type", key: "tournament", label: "Tournament", sortOrder: 4 },

  // Fixture
  { domain: "fixture_status", key: "scheduled", label: "Scheduled", sortOrder: 1 },
  { domain: "fixture_status", key: "postponed", label: "Postponed", sortOrder: 2 },
  { domain: "fixture_status", key: "played", label: "Played", sortOrder: 3 },
  { domain: "fixture_status", key: "cancelled", label: "Cancelled", sortOrder: 4 },
  { domain: "fixture_home_away", key: "home", label: "Home", sortOrder: 1 },
  { domain: "fixture_home_away", key: "away", label: "Away", sortOrder: 2 },
  { domain: "fixture_home_away", key: "neutral", label: "Neutral", sortOrder: 3 },

  // Matchweek
  { domain: "matchweek_status", key: "planning", label: "Planning", sortOrder: 1 },
  { domain: "matchweek_status", key: "active", label: "Active", sortOrder: 2 },
  { domain: "matchweek_status", key: "completed", label: "Completed", sortOrder: 3 },

  // Matchweek tasks
  { domain: "matchweek_task_status", key: "open", label: "Open", sortOrder: 1 },
  { domain: "matchweek_task_status", key: "done", label: "Done", sortOrder: 2 },
  { domain: "matchweek_task_status", key: "blocked", label: "Blocked", sortOrder: 3 },

  // Kickoff changes
  { domain: "kickoff_change_status", key: "proposed", label: "Proposed", sortOrder: 1 },
  { domain: "kickoff_change_status", key: "confirmed", label: "Confirmed", sortOrder: 2 },

  // Matchday squads
  { domain: "matchday_squad_status", key: "selected", label: "Selected", sortOrder: 1 },
  { domain: "matchday_squad_status", key: "bench", label: "Bench", sortOrder: 2 },
  { domain: "matchday_squad_status", key: "excluded", label: "Excluded", sortOrder: 3 },
  { domain: "matchday_squad_approval_status", key: "pending", label: "Pending", sortOrder: 1 },
  { domain: "matchday_squad_approval_status", key: "approved", label: "Approved", sortOrder: 2 },
  { domain: "matchday_squad_approval_status", key: "rejected", label: "Rejected", sortOrder: 3 },
  { domain: "matchday_squad_role", key: "captain", label: "Captain", sortOrder: 1 },
  { domain: "matchday_squad_role", key: "vice_captain", label: "Vice captain", sortOrder: 2 },
  { domain: "matchday_squad_role", key: "player", label: "Player", sortOrder: 3 },
  { domain: "matchday_squad_role", key: "goalkeeper", label: "Goalkeeper", sortOrder: 4 },

  // Match reports
  { domain: "match_report_status", key: "draft", label: "Draft", sortOrder: 1 },
  { domain: "match_report_status", key: "final", label: "Final", sortOrder: 2 },
];

/** Reference data seeds (global, club_id NULL). */
export const seed: Seed = {
  id: "fixt-reference-data",
  name: "Fixture & matchweek reference data",
  statements: REFERENCE_DATA.map((entry) => ({
    text: `INSERT INTO fixt_reference_data
             (club_id, domain, key, label, sort_order)
           VALUES (NULL, $1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
    params: [entry.domain, entry.key, entry.label, entry.sortOrder],
  })),
};
