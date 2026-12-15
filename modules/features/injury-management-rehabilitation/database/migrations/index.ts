import { migration as m0 } from "./001_create_injury_injuries.ts";
import { migration as m1 } from "./002_create_injury_assessments.ts";
import { migration as m2 } from "./003_create_injury_treatment_plans.ts";
import { migration as m3 } from "./004_create_injury_rehab_plans.ts";
import { migration as m4 } from "./005_create_injury_rehab_sessions.ts";
import { migration as m5 } from "./006_create_injury_milestones.ts";
import { migration as m6 } from "./007_create_injury_training_restrictions.ts";
import { migration as m7 } from "./008_create_injury_availability.ts";
import { migration as m8 } from "./009_create_injury_return_to_training.ts";
import { migration as m9 } from "./010_create_injury_clearances.ts";
import { migration as m10 } from "./011_create_injury_staff_assignments.ts";
import { migration as m11 } from "./012_create_injury_reports.ts";
import { migration as m12 } from "./013_create_injury_audit_logs.ts";
import { migration as m13 } from "./014_create_injury_event_outbox.ts";
import { migration as m14 } from "./015_create_injury_reference_data.ts";
import { migration as m15 } from "./016_extend_injury_event_outbox.ts";

import { migration as m16 } from "./017_player_reference_fk.ts";
export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16
];;
