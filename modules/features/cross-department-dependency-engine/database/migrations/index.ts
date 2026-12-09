import { migration as m0 } from "./001_create_dep_event_types.ts";
import { migration as m1 } from "./002_create_dep_dependency_rules.ts";
import { migration as m2 } from "./003_create_dep_dependencies.ts";
import { migration as m3 } from "./004_create_dep_occurrences.ts";
import { migration as m4 } from "./005_create_dep_audit_logs.ts";
import { migration as m5 } from "./006_create_dep_event_outbox.ts";

export const migrations = [m0, m1, m2, m3, m4, m5];
