import { migration as m0 } from "./001_create_squad_players.ts";
import { migration as m1 } from "./002_create_squad_squads.ts";
import { migration as m2 } from "./003_create_squad_memberships.ts";
import { migration as m3 } from "./004_create_squad_availability.ts";
import { migration as m4 } from "./005_create_squad_selections.ts";
import { migration as m5 } from "./006_create_squad_onboarding_tasks.ts";
import { migration as m6 } from "./007_create_squad_calendars.ts";
import { migration as m7 } from "./008_create_squad_emergency_contacts.ts";
import { migration as m8 } from "./009_create_squad_audit_logs.ts";
import { migration as m9 } from "./010_create_squad_event_outbox.ts";
import { migration as m10 } from "./011_extend_outbox_reference_and_selections.ts";

export interface Migration {
  id: string;
  name: string;
  up: readonly string[];
  down: readonly string[];
}

/**
 * Ordered migration list. Run in array order; each entry is
 * applied sequentially by the migration runner.
 */
import { migration as m11 } from "./012_reference_unique_constraints.ts";
import { migration as m12 } from "./013_persist_selection_eligibility.ts";
import { migration as m13 } from "./014_add_membership_depth_order.ts";
export const migrations: readonly Migration[] = [
  m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13,
];
