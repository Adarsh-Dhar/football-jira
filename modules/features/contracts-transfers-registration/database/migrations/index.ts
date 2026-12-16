import { migration as m0 } from "./001_create_ctr_contracts.ts";
import { migration as m1 } from "./002_create_ctr_renewals.ts";
import { migration as m2 } from "./003_create_ctr_loans.ts";
import { migration as m3 } from "./004_create_ctr_transfers.ts";
import { migration as m4 } from "./005_create_ctr_registrations.ts";
import { migration as m5 } from "./006_create_ctr_transfer_windows.ts";
import { migration as m6 } from "./007_create_ctr_agents.ts";
import { migration as m7 } from "./008_create_ctr_obligations.ts";
import { migration as m8 } from "./009_create_ctr_work_permits.ts";
import { migration as m9 } from "./010_create_ctr_audit_logs.ts";
import { migration as m10 } from "./011_create_ctr_event_outbox.ts";
import { migration as m11 } from "./012_extend_ctr_event_outbox.ts";

import { migration as m12 } from "./013_player_reference_fk.ts";
import { migration as m13 } from "./014_ctr_eligibility_history_fields.ts";
import { migration as m14 } from "./015_add_ctr_rejected_statuses.ts";
import { migration as m15 } from "./016_ctr_commercial_terms_negotiations.ts";
export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15
];
