import { migration as m0 } from "./001_create_autom_automation_rules.ts";
import { migration as m1 } from "./002_create_autom_workflow_runs.ts";
import { migration as m2 } from "./003_create_autom_proposed_actions.ts";
import { migration as m3 } from "./004_create_autom_audit_logs.ts";
import { migration as m4 } from "./005_create_autom_event_outbox.ts";

import { migration as m6 } from "./006_extend_autom_event_outbox.ts";
import { migration as m7 } from "./007_extend_autom_execution.ts";

export const migrations = [m0, m1, m2, m3, m4, m6, m7];
