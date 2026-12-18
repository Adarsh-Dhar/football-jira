import { migration as m0 } from "./001_create_impact_change_events.ts";
import { migration as m1 } from "./002_create_impact_impact_assessments.ts";
import { migration as m2 } from "./003_create_impact_affected_modules.ts";
import { migration as m3 } from "./004_create_impact_action_plans.ts";
import { migration as m4 } from "./005_create_impact_rules.ts";
import { migration as m5 } from "./006_create_impact_workflow_templates.ts";
import { migration as m6 } from "./007_create_impact_workflow_runs.ts";
import { migration as m7 } from "./008_create_impact_audit_logs.ts";
import { migration as m8 } from "./009_create_impact_event_outbox.ts";
import { migration as m9 } from "./010_add_fixture_provenance_and_jira_link.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9];
