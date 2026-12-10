import { migration as m0 } from "./001_create_sec_access_passes.ts";
import { migration as m1 } from "./002_create_sec_visitors.ts";
import { migration as m2 } from "./003_create_sec_security_plans.ts";
import { migration as m3 } from "./004_create_sec_incidents.ts";
import { migration as m4 } from "./005_create_sec_inspections.ts";
import { migration as m5 } from "./006_create_sec_procedures.ts";
import { migration as m6 } from "./007_create_sec_risks.ts";
import { migration as m7 } from "./008_create_sec_audit_logs.ts";
import { migration as m8 } from "./009_create_sec_event_outbox.ts";

import { migration as m10 } from "./010_extend_sec_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m10];
