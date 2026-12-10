import { migration as m0 } from "./001_create_comms_message_threads.ts";
import { migration as m1 } from "./002_create_comms_announcements.ts";
import { migration as m2 } from "./003_create_comms_meetings.ts";
import { migration as m3 } from "./004_create_comms_action_items.ts";
import { migration as m4 } from "./005_create_comms_shared_documents.ts";
import { migration as m5 } from "./006_create_comms_escalations.ts";
import { migration as m6 } from "./007_create_comms_acknowledgements.ts";
import { migration as m7 } from "./008_create_comms_audit_logs.ts";
import { migration as m8 } from "./009_create_comms_event_outbox.ts";

import { migration as m10 } from "./010_extend_comms_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m10];
