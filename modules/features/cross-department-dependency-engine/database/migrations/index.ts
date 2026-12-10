import { migration as m0 } from "./001_create_dep_event_types.ts";
import { migration as m1 } from "./002_create_dep_dependency_rules.ts";
import { migration as m2 } from "./003_create_dep_dependencies.ts";
import { migration as m3 } from "./004_create_dep_occurrences.ts";
import { migration as m4 } from "./005_create_dep_audit_logs.ts";
import { migration as m5 } from "./006_create_dep_event_outbox.ts";
import { migration as m6 } from "./007_align_dep_event_outbox.ts";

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
export const migrations: readonly Migration[] = [
  m0, m1, m2, m3, m4, m5, m6,
];
