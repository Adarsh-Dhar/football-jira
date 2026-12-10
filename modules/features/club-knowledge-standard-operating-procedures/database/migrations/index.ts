import { migration as m0 } from "./001_create_sop_documents.ts";
import { migration as m1 } from "./002_create_sop_document_versions.ts";
import { migration as m2 } from "./003_create_sop_procedures.ts";
import { migration as m3 } from "./004_create_sop_checklists.ts";
import { migration as m4 } from "./005_create_sop_templates.ts";
import { migration as m5 } from "./006_create_sop_acknowledgements.ts";
import { migration as m6 } from "./007_create_sop_audit_logs.ts";
import { migration as m7 } from "./008_create_sop_event_outbox.ts";

import { migration as m9 } from "./009_extend_sop_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m9];
