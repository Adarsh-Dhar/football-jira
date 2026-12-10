import { migration as m0 } from "./001_create_mday_matchday_plans.ts";
import { migration as m1 } from "./002_create_mday_checklist_items.ts";
import { migration as m2 } from "./003_create_mday_incidents.ts";
import { migration as m3 } from "./004_create_mday_emergency_procedures.ts";
import { migration as m4 } from "./005_create_mday_audit_logs.ts";
import { migration as m5 } from "./006_create_mday_event_outbox.ts";

import { migration as m7 } from "./007_extend_mday_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m7];
