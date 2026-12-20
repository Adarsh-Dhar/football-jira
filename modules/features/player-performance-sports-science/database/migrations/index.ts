import { migration as m0 } from "./001_create_perf_gps_imports.ts";
import { migration as m1 } from "./002_create_perf_training_loads.ts";
import { migration as m2 } from "./003_create_perf_workload_alerts.ts";
import { migration as m3 } from "./004_create_perf_fitness_tests.ts";
import { migration as m4 } from "./005_create_perf_fitness_results.ts";
import { migration as m5 } from "./006_create_perf_programmes.ts";
import { migration as m6 } from "./007_create_perf_objectives.ts";
import { migration as m7 } from "./008_create_perf_review_meetings.ts";
import { migration as m8 } from "./009_create_perf_recovery_activities.ts";
import { migration as m9 } from "./010_create_perf_match_summaries.ts";
import { migration as m10 } from "./011_create_perf_audit_logs.ts";
import { migration as m11 } from "./012_create_perf_event_outbox.ts";
import { migration as m12 } from "./013_extend_perf_event_outbox.ts";
import { migration as m13 } from "./014_create_perf_reference_data.ts";
import { migration as m14 } from "./015_create_perf_metric_tables.ts";
import { migration as m15 } from "./016_recruitment_target_metrics.ts";
import { migration as m16 } from "./017_perf_csv_column_profiles.ts";

export const migrations = [
  m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16,
];
