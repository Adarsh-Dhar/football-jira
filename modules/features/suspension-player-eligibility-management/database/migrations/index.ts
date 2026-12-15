import { migration as m0 } from "./001_create_elig_card_events.ts";
import { migration as m1 } from "./002_create_elig_threshold_rules.ts";
import { migration as m2 } from "./003_create_elig_suspensions.ts";
import { migration as m3 } from "./004_create_elig_suspension_matches.ts";
import { migration as m4 } from "./005_create_elig_appeals.ts";
import { migration as m5 } from "./006_create_elig_eligibility_checks.ts";
import { migration as m6 } from "./007_create_elig_internal_restrictions.ts";
import { migration as m7 } from "./008_create_elig_squad_alerts.ts";
import { migration as m8 } from "./009_create_elig_reports.ts";
import { migration as m9 } from "./010_create_elig_audit_logs.ts";
import { migration as m10 } from "./011_create_elig_event_outbox.ts";
import { migration as m11 } from "./012_extend_elig_event_outbox.ts";
import { migration as m12 } from "./013_extend_rules_and_restrictions.ts";

import { migration as m13 } from "./014_player_reference_fk.ts";
import { migration as m14 } from "./015_suspension_scope_and_dates.ts";
export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14
];;
