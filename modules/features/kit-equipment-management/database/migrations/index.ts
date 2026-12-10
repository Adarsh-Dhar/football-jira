import { migration as m0 } from "./001_create_kit_items.ts";
import { migration as m1 } from "./002_create_kit_stock_levels.ts";
import { migration as m2 } from "./003_create_kit_issues.ts";
import { migration as m3 } from "./004_create_kit_matchday_kit_plans.ts";
import { migration as m4 } from "./005_create_kit_readiness_checklists.ts";
import { migration as m5 } from "./006_create_kit_laundry_batches.ts";
import { migration as m6 } from "./007_create_kit_repairs.ts";
import { migration as m7 } from "./008_create_kit_orders.ts";
import { migration as m8 } from "./009_create_kit_audit_logs.ts";
import { migration as m9 } from "./010_create_kit_event_outbox.ts";

import { migration as m11 } from "./011_extend_kit_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m11];
