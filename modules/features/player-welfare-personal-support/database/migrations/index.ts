import { migration as m0 } from "./001_create_welf_profiles.ts";
import { migration as m1 } from "./002_create_welf_check_ins.ts";
import { migration as m2 } from "./003_create_welf_support_requests.ts";
import { migration as m3 } from "./004_create_welf_counselling_appointments.ts";
import { migration as m4 } from "./005_create_welf_workload_concerns.ts";
import { migration as m5 } from "./006_create_welf_family_support.ts";
import { migration as m6 } from "./007_create_welf_relocation_assistance.ts";
import { migration as m7 } from "./008_create_welf_language_support.ts";
import { migration as m8 } from "./009_create_welf_financial_education.ts";
import { migration as m9 } from "./010_create_welf_career_development.ts";
import { migration as m10 } from "./011_create_welf_retirement_transition.ts";
import { migration as m11 } from "./012_create_welf_grievances.ts";
import { migration as m12 } from "./013_create_welf_audit_logs.ts";
import { migration as m13 } from "./014_create_welf_event_outbox.ts";

import { migration as m15 } from "./015_extend_welf_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m15];
