import { migration as m0 } from "./001_create_ppr_brand_profiles.ts";
import { migration as m1 } from "./002_create_ppr_media_requests.ts";
import { migration as m2 } from "./003_create_ppr_media_appearances.ts";
import { migration as m3 } from "./004_create_ppr_briefings.ts";
import { migration as m4 } from "./005_create_ppr_media_training.ts";
import { migration as m5 } from "./006_create_ppr_content_calendar.ts";
import { migration as m6 } from "./007_create_ppr_reputation_incidents.ts";
import { migration as m7 } from "./008_create_ppr_statements.ts";
import { migration as m8 } from "./009_create_ppr_sponsor_obligations.ts";
import { migration as m9 } from "./010_create_ppr_brand_partnerships.ts";
import { migration as m10 } from "./011_create_ppr_asset_library.ts";
import { migration as m11 } from "./012_create_ppr_image_rights_consents.ts";
import { migration as m12 } from "./013_create_ppr_audit_logs.ts";
import { migration as m13 } from "./014_create_ppr_event_outbox.ts";

import { migration as m15 } from "./015_extend_ppr_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m15];
