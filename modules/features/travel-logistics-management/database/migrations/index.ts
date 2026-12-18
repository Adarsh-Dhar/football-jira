import { migration as m0 } from "./001_create_logi_trips.ts";
import { migration as m1 } from "./002_create_logi_itineraries.ts";
import { migration as m2 } from "./003_create_logi_bookings.ts";
import { migration as m3 } from "./004_create_logi_traveller_manifest.ts";
import { migration as m4 } from "./005_create_logi_transfers.ts";
import { migration as m5 } from "./006_create_logi_equipment_shipments.ts";
import { migration as m6 } from "./007_create_logi_travel_documents.ts";
import { migration as m7 } from "./008_create_logi_disruptions.ts";
import { migration as m8 } from "./009_create_logi_travel_safety_plans.ts";
import { migration as m9 } from "./010_create_logi_audit_logs.ts";
import { migration as m10 } from "./011_create_logi_event_outbox.ts";

import { migration as m12 } from "./012_extend_logi_event_outbox.ts";
import { migration as m13 } from "./013_link_logi_trips_to_fixtures.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m12, m13];
