import { migration as m0 } from "./001_create_hr_staff.ts";
import { migration as m1 } from "./002_create_hr_contracts.ts";
import { migration as m2 } from "./003_create_hr_leave_requests.ts";
import { migration as m3 } from "./004_create_hr_shifts.ts";
import { migration as m4 } from "./005_create_hr_training_records.ts";
import { migration as m5 } from "./006_create_hr_performance_reviews.ts";
import { migration as m6 } from "./007_create_hr_feedback.ts";
import { migration as m7 } from "./008_create_hr_grievances.ts";
import { migration as m8 } from "./009_create_hr_disciplinary_cases.ts";
import { migration as m9 } from "./010_create_hr_onboarding_tasks.ts";
import { migration as m10 } from "./011_create_hr_offboarding_tasks.ts";
import { migration as m11 } from "./012_create_hr_department_transfers.ts";
import { migration as m12 } from "./013_create_hr_documents.ts";
import { migration as m13 } from "./014_create_hr_audit_logs.ts";
import { migration as m14 } from "./015_create_hr_event_outbox.ts";

import { migration as m16 } from "./016_extend_hr_event_outbox.ts";

import { migration as m17 } from "./017_reference_unique_constraints.ts";
export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m16, m17
];;
