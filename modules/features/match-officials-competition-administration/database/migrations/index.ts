import { migration as m0 } from "./001_create_comp_competition_registrations.ts";
import { migration as m1 } from "./002_create_comp_match_officials.ts";
import { migration as m2 } from "./003_create_comp_correspondence.ts";
import { migration as m3 } from "./004_create_comp_match_documents.ts";
import { migration as m4 } from "./005_create_comp_competition_rules.ts";
import { migration as m5 } from "./006_create_comp_disciplinary_notices.ts";
import { migration as m6 } from "./007_create_comp_appeal_deadlines.ts";
import { migration as m7 } from "./008_create_comp_eligibility_checks.ts";
import { migration as m8 } from "./009_create_comp_deadlines.ts";
import { migration as m9 } from "./010_create_comp_admin_reports.ts";
import { migration as m10 } from "./011_create_comp_audit_logs.ts";
import { migration as m11 } from "./012_create_comp_event_outbox.ts";

import { migration as m13 } from "./013_extend_comp_event_outbox.ts";
import { migration as m14 } from "./014_comp_rule_competition_id.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m13, m14];
