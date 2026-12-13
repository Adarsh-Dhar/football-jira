import { migration as m001 } from "./001_create_clubs.ts";
import { migration as m002 } from "./002_rls_helpers.ts";
import { migration as m003 } from "./003_clubs_rls.ts";
import { migration as m004 } from "./004_create_processed_events.ts";
import { migration as m005 } from "./005_create_forge_user_access.ts";

export const migrations = [m001, m002, m003, m004, m005];
