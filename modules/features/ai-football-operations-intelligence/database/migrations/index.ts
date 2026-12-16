import { migration as m0 } from "./001_create_aiops_agents.ts";
import { migration as m1 } from "./002_create_aiops_queries.ts";
import { migration as m2 } from "./003_create_aiops_suggestions.ts";
import { migration as m3 } from "./004_create_aiops_briefings.ts";
import { migration as m4 } from "./005_create_aiops_audit_logs.ts";
import { migration as m5 } from "./006_create_aiops_event_outbox.ts";

import { migration as m7 } from "./007_extend_aiops_event_outbox.ts";
import { migration as m8 } from "./008_extend_aiops_briefings.ts";
import { migration as m9 } from "./009_extend_aiops_suggestions.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m7, m8, m9];
