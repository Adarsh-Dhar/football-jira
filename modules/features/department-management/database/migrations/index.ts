import { migration as m0 } from "./001_create_dept_departments.ts";
import { migration as m1 } from "./002_create_dept_members.ts";
import { migration as m2 } from "./003_create_dept_responsibilities.ts";
import { migration as m3 } from "./004_create_dept_objectives.ts";
import { migration as m4 } from "./005_create_dept_cross_department_requests.ts";
import { migration as m5 } from "./006_create_dept_audit_logs.ts";
import { migration as m6 } from "./007_create_dept_event_outbox.ts";
import { migration as m7 } from "./008_create_dept_reference_data_and_outbox_columns.ts";

import { migration as m8 } from "./009_reference_unique_constraints.ts";
export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8
];;
