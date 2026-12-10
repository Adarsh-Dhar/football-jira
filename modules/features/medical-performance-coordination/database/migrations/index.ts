import { migration as m0 } from "./001_create_medp_appointments.ts";
import { migration as m1 } from "./002_create_medp_staff_rosters.ts";
import { migration as m2 } from "./003_create_medp_availability_feed.ts";
import { migration as m3 } from "./004_create_medp_clearance_requests.ts";
import { migration as m4 } from "./005_create_medp_screening_schedules.ts";
import { migration as m5 } from "./006_create_medp_matchday_cover.ts";
import { migration as m6 } from "./007_create_medp_treatment_rooms.ts";
import { migration as m7 } from "./008_create_medp_supplies.ts";
import { migration as m8 } from "./009_create_medp_system_links.ts";
import { migration as m9 } from "./010_create_medp_coordination_tasks.ts";
import { migration as m10 } from "./011_create_medp_audit_logs.ts";
import { migration as m11 } from "./012_create_medp_event_outbox.ts";
import { migration as m12 } from "./013_extend_outbox_and_reference_data.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12];
