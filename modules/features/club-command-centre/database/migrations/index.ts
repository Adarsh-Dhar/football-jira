import { migration as m0 } from "./001_create_cmd_briefings.ts";
import { migration as m1 } from "./002_create_cmd_calendar_events.ts";
import { migration as m2 } from "./003_create_cmd_notifications.ts";
import { migration as m3 } from "./004_create_cmd_kpis.ts";
import { migration as m4 } from "./005_create_cmd_widgets.ts";
import { migration as m5 } from "./006_create_cmd_reports.ts";
import { migration as m6 } from "./007_create_cmd_audit_logs.ts";
import { migration as m7 } from "./008_create_cmd_event_outbox.ts";
import { migration as m8 } from "./009_extend_cmd_outbox_audit_reports_reference.ts";

export interface Migration {
  id: string;
  name: string;
  up: readonly string[];
  down: readonly string[];
}

export const migrations: readonly Migration[] = [m0, m1, m2, m3, m4, m5, m6, m7, m8];
