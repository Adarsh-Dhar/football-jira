import { migration as m0 } from "./001_create_rel_meetings.ts";
import { migration as m1 } from "./002_create_rel_feedback_sessions.ts";
import { migration as m2 } from "./003_create_rel_concerns_requests.ts";
import { migration as m3 } from "./004_create_rel_grievances.ts";
import { migration as m4 } from "./005_create_rel_leadership_group.ts";
import { migration as m5 } from "./006_create_rel_development_objectives.ts";
import { migration as m6 } from "./007_create_rel_mentoring.ts";
import { migration as m7 } from "./008_create_rel_agent_communications.ts";
import { migration as m8 } from "./009_create_rel_contract_discussions.ts";
import { migration as m9 } from "./010_create_rel_surveys.ts";
import { migration as m10 } from "./011_create_rel_survey_responses.ts";
import { migration as m11 } from "./012_create_rel_recognitions.ts";
import { migration as m12 } from "./013_create_rel_exit_interviews.ts";
import { migration as m13 } from "./014_create_rel_audit_logs.ts";
import { migration as m14 } from "./015_create_rel_event_outbox.ts";

import { migration as m16 } from "./016_extend_rel_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m16];
