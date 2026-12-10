import { migration as m0 } from "./001_create_ethics_policies.ts";
import { migration as m1 } from "./002_create_ethics_acknowledgements.ts";
import { migration as m2 } from "./003_create_ethics_declarations.ts";
import { migration as m3 } from "./004_create_ethics_gifts_hospitality.ts";
import { migration as m4 } from "./005_create_ethics_whistleblowing_reports.ts";
import { migration as m5 } from "./006_create_ethics_investigations.ts";
import { migration as m6 } from "./007_create_ethics_safeguarding_cases.ts";
import { migration as m7 } from "./008_create_ethics_integrity_reports.ts";
import { migration as m8 } from "./009_create_ethics_training_courses.ts";
import { migration as m9 } from "./010_create_ethics_training_completions.ts";
import { migration as m10 } from "./011_create_ethics_audits.ts";
import { migration as m11 } from "./012_create_ethics_audit_actions.ts";
import { migration as m12 } from "./013_create_ethics_audit_logs.ts";
import { migration as m13 } from "./014_create_ethics_event_outbox.ts";

import { migration as m15 } from "./015_extend_ethics_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m15];
