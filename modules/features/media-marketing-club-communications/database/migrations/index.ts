import { migration as m0 } from "./001_create_mktg_content_items.ts";
import { migration as m1 } from "./002_create_mktg_calendar_entries.ts";
import { migration as m2 } from "./003_create_mktg_campaigns.ts";
import { migration as m3 } from "./004_create_mktg_interviews.ts";
import { migration as m4 } from "./005_create_mktg_production_requests.ts";
import { migration as m5 } from "./006_create_mktg_approvals.ts";
import { migration as m6 } from "./007_create_mktg_crisis_cases.ts";
import { migration as m7 } from "./008_create_mktg_performance_reports.ts";
import { migration as m8 } from "./009_create_mktg_audit_logs.ts";
import { migration as m9 } from "./010_create_mktg_event_outbox.ts";

import { migration as m11 } from "./011_extend_mktg_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m11];
