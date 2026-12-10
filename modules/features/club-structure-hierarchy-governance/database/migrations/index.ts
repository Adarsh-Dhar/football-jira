import { migration as m0 } from "./001_create_gov_organisation_units.ts";
import { migration as m1 } from "./002_create_gov_roles.ts";
import { migration as m2 } from "./003_create_gov_role_assignments.ts";
import { migration as m3 } from "./004_create_gov_raci_assignments.ts";
import { migration as m4 } from "./005_create_gov_decision_rights.ts";
import { migration as m5 } from "./006_create_gov_delegations.ts";
import { migration as m6 } from "./007_create_gov_policies.ts";
import { migration as m7 } from "./008_create_gov_governance_calendar.ts";
import { migration as m8 } from "./009_create_gov_board_reports.ts";
import { migration as m9 } from "./010_create_gov_org_changes.ts";
import { migration as m10 } from "./011_create_gov_audit_logs.ts";
import { migration as m11 } from "./012_create_gov_event_outbox.ts";

import { migration as m13 } from "./013_extend_gov_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m13];
