import { migration as m0 } from "./001_create_disc_policies.ts";
import { migration as m1 } from "./002_create_disc_categories.ts";
import { migration as m2 } from "./003_create_disc_incidents.ts";
import { migration as m3 } from "./004_create_disc_sanctions.ts";
import { migration as m4 } from "./005_create_disc_sanction_notifications.ts";
import { migration as m5 } from "./006_create_disc_appeals.ts";
import { migration as m6 } from "./007_create_disc_exemptions.ts";
import { migration as m7 } from "./008_create_disc_fine_fund_entries.ts";
import { migration as m8 } from "./009_create_disc_reports.ts";
import { migration as m9 } from "./010_create_disc_audit_logs.ts";
import { migration as m10 } from "./011_create_disc_event_outbox.ts";

import { migration as m12 } from "./012_extend_disc_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m12];
