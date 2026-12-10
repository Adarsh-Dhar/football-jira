import { migration as m0 } from "./001_create_tact_game_plans.ts";
import { migration as m1 } from "./002_create_tact_formations.ts";
import { migration as m2 } from "./003_create_tact_set_pieces.ts";
import { migration as m3 } from "./004_create_tact_opposition_analyses.ts";
import { migration as m4 } from "./005_create_tact_player_roles.ts";
import { migration as m5 } from "./006_create_tact_lineups.ts";
import { migration as m6 } from "./007_create_tact_video_sessions.ts";
import { migration as m7 } from "./008_create_tact_decisions.ts";
import { migration as m8 } from "./009_create_tact_decision_options.ts";
import { migration as m9 } from "./010_create_tact_audit_logs.ts";
import { migration as m10 } from "./011_create_tact_event_outbox.ts";
import { migration as m11 } from "./012_extend_tact_event_outbox.ts";
import { migration as m12 } from "./013_create_tact_reference_data.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12];
