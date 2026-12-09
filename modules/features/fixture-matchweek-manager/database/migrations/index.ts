import { migration as m0 } from "./001_create_fixt_competitions.ts";
import { migration as m1 } from "./002_create_fixt_fixtures.ts";
import { migration as m2 } from "./003_create_fixt_matchweeks.ts";
import { migration as m3 } from "./004_create_fixt_matchweek_tasks.ts";
import { migration as m4 } from "./005_create_fixt_kickoff_changes.ts";
import { migration as m5 } from "./006_create_fixt_matchday_squads.ts";
import { migration as m6 } from "./007_create_fixt_match_reports.ts";
import { migration as m7 } from "./008_create_fixt_audit_logs.ts";
import { migration as m8 } from "./009_create_fixt_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8];
