import { migration as m0 } from "./001_create_culture_events.ts";
import { migration as m1 } from "./002_create_culture_dinner_plans.ts";
import { migration as m2 } from "./003_create_culture_rsvps.ts";
import { migration as m3 } from "./004_create_culture_dietary_requirements.ts";
import { migration as m4 } from "./005_create_culture_transport.ts";
import { migration as m5 } from "./006_create_culture_expenses.ts";
import { migration as m6 } from "./007_create_culture_birthdays.ts";
import { migration as m7 } from "./008_create_culture_celebrations.ts";
import { migration as m8 } from "./009_create_culture_feedback.ts";
import { migration as m9 } from "./010_create_culture_traditions.ts";
import { migration as m10 } from "./011_create_culture_recognitions.ts";
import { migration as m11 } from "./012_create_culture_social_budgets.ts";
import { migration as m12 } from "./013_create_culture_audit_logs.ts";
import { migration as m13 } from "./014_create_culture_event_outbox.ts";

import { migration as m15 } from "./015_extend_culture_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m15];
