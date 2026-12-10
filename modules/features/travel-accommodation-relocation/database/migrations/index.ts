import { migration as m0 } from "./001_create_accom_accommodations.ts";
import { migration as m1 } from "./002_create_accom_reservations.ts";
import { migration as m2 } from "./003_create_accom_room_allocations.ts";
import { migration as m3 } from "./004_create_accom_relocation_cases.ts";
import { migration as m4 } from "./005_create_accom_relocation_tasks.ts";
import { migration as m5 } from "./006_create_accom_visa_applications.ts";
import { migration as m6 } from "./007_create_accom_family_travel.ts";
import { migration as m7 } from "./008_create_accom_housing_support.ts";
import { migration as m8 } from "./009_create_accom_audit_logs.ts";
import { migration as m9 } from "./010_create_accom_event_outbox.ts";

import { migration as m11 } from "./011_extend_accom_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m11];
