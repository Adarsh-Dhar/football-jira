import { migration as m0 } from "./001_create_recruit_scouting_assignments.ts";
import { migration as m1 } from "./002_create_recruit_targets.ts";
import { migration as m2 } from "./003_create_recruit_scouting_reports.ts";
import { migration as m3 } from "./004_create_recruit_shortlists.ts";
import { migration as m4 } from "./005_create_recruit_meetings.ts";
import { migration as m5 } from "./006_create_recruit_approvals.ts";
import { migration as m6 } from "./007_create_recruit_trials.ts";
import { migration as m7 } from "./008_create_recruit_due_diligence.ts";
import { migration as m8 } from "./009_create_recruit_medical_requests.ts";
import { migration as m9 } from "./010_create_recruit_reports.ts";
import { migration as m10 } from "./011_create_recruit_audit_logs.ts";
import { migration as m11 } from "./012_create_recruit_event_outbox.ts";

import { migration as m13 } from "./013_extend_recruit_event_outbox.ts";
import { migration as m14 } from "./014_link_recruit_targets_to_squad_players.ts";
import { migration as m15 } from "./015_extend_recruit_targets_profile.ts";
import { migration as m16 } from "./016_scout_accounts_and_evaluations.ts";
import { migration as m17 } from "./017_report_recommendation_enum.ts";
import { migration as m18 } from "./018_create_recruit_shortlist_targets.ts";
import { migration as m19 } from "./019_jira_links.ts";
import { migration as m20 } from "./020_external_player_data.ts";
import { migration as m21 } from "./021_scout_evaluation_templates.ts";
import { migration as m22 } from "./022_scout_video_library.ts";
import { migration as m23 } from "./023_scout_observation_source_refs.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m13, m14, m15, m16, m17, m18, m19, m20, m21, m22, m23];
