import { migration as m0 } from "./001_create_coach_sessions.ts";
import { migration as m1 } from "./002_create_coach_session_plans.ts";
import { migration as m2 } from "./003_create_coach_drills.ts";
import { migration as m3 } from "./004_create_coach_attendance.ts";
import { migration as m4 } from "./005_create_coach_training_groups.ts";
import { migration as m5 } from "./006_create_coach_coach_assignments.ts";
import { migration as m6 } from "./007_create_coach_development_objectives.ts";
import { migration as m7 } from "./008_create_coach_training_programmes.ts";
import { migration as m8 } from "./009_create_coach_audit_logs.ts";
import { migration as m9 } from "./010_create_coach_event_outbox.ts";
import { migration as m10 } from "./011_create_coach_reference_data.ts";
import { migration as m11 } from "./012_extend_coach_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11];
