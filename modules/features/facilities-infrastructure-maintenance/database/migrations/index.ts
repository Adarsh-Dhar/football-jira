import { migration as m0 } from "./001_create_fac_facilities.ts";
import { migration as m1 } from "./002_create_fac_bookings.ts";
import { migration as m2 } from "./003_create_fac_repair_requests.ts";
import { migration as m3 } from "./004_create_fac_maintenance_schedules.ts";
import { migration as m4 } from "./005_create_fac_inspections.ts";
import { migration as m5 } from "./006_create_fac_assets.ts";
import { migration as m6 } from "./007_create_fac_contractors.ts";
import { migration as m7 } from "./008_create_fac_incidents.ts";
import { migration as m8 } from "./009_create_fac_cleaning_schedules.ts";
import { migration as m9 } from "./010_create_fac_vehicles.ts";
import { migration as m10 } from "./011_create_fac_audit_logs.ts";
import { migration as m11 } from "./012_create_fac_event_outbox.ts";

import { migration as m13 } from "./013_extend_fac_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m13];
