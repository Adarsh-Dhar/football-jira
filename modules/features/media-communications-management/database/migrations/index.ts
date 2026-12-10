import { migration as m0 } from "./001_create_media_media_requests.ts";
import { migration as m1 } from "./002_create_media_press_conferences.ts";
import { migration as m2 } from "./003_create_media_accreditations.ts";
import { migration as m3 } from "./004_create_media_statements.ts";
import { migration as m4 } from "./005_create_media_audit_logs.ts";
import { migration as m5 } from "./006_create_media_event_outbox.ts";

import { migration as m7 } from "./007_extend_media_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m7];
