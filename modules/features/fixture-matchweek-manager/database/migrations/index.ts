import { migration as m0 } from "./001_create_fixt_competitions.ts";
import { migration as m1 } from "./002_create_fixt_fixtures.ts";
import { migration as m2 } from "./003_create_fixt_matchweeks.ts";
import { migration as m3 } from "./004_create_fixt_matchweek_tasks.ts";
import { migration as m4 } from "./005_create_fixt_kickoff_changes.ts";
import { migration as m5 } from "./006_create_fixt_matchday_squads.ts";
import { migration as m6 } from "./007_create_fixt_match_reports.ts";
import { migration as m7 } from "./008_create_fixt_audit_logs.ts";
import { migration as m8 } from "./009_create_fixt_event_outbox.ts";
import { migration as m9 } from "./010_create_fixt_reference_data.ts";
import { migration as m10 } from "./011_extend_outbox_and_matchday_squads.ts";

export interface Migration {
  id: string;
  name: string;
  up: readonly string[];
  down: readonly string[];
}

/**
 * Ordered migration list. Run in array order; each entry is
 * applied sequentially by the migration runner.
 */
import { migration as m11 } from "./012_reference_unique_constraints.ts";
import { migration as m12 } from "./013_persist_matchday_eligibility.ts";
import { migration as m13 } from "./014_create_fixt_matchday_team_sheets.ts";
import { migration as m14 } from "./015_matchday_squad_classification.ts";
import { migration as m15 } from "./016_create_fixt_matchweek_signoffs.ts";
import { migration as m16 } from "./017_kickoff_change_rejected.ts";
export const migrations: readonly Migration[] = [
  m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16,
];
