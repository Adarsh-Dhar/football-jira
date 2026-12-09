import { migration as m001 } from "./001_create_academy_players.ts";
import { migration as m002 } from "./002_create_guardians.ts";
import { migration as m003 } from "./003_create_player_guardians.ts";
import { migration as m004 } from "./004_create_guardian_consents.ts";
import { migration as m005 } from "./005_create_academy_teams.ts";
import { migration as m006 } from "./006_create_team_players.ts";
import { migration as m007 } from "./007_create_academy_coaches.ts";
import { migration as m008 } from "./008_create_coach_qualifications.ts";
import { migration as m009 } from "./009_create_training_sessions.ts";
import { migration as m010 } from "./010_create_training_plans.ts";
import { migration as m011 } from "./011_create_attendance.ts";
import { migration as m012 } from "./012_create_development_plans.ts";
import { migration as m013 } from "./013_create_development_goals.ts";
import { migration as m014 } from "./014_create_development_reviews.ts";
import { migration as m015 } from "./015_create_assessments.ts";
import { migration as m016 } from "./016_create_assessment_templates.ts";
import { migration as m017 } from "./017_create_trials.ts";
import { migration as m018 } from "./018_create_trial_feedback.ts";
import { migration as m019 } from "./019_create_registrations.ts";
import { migration as m020 } from "./020_create_contracts.ts";
import { migration as m021 } from "./021_create_pathways.ts";
import { migration as m022 } from "./022_create_player_transitions.ts";
import { migration as m023 } from "./023_create_safeguarding_cases.ts";
import { migration as m024 } from "./024_create_documents.ts";
import { migration as m025 } from "./025_create_academy_events.ts";
import { migration as m026 } from "./026_create_event_participants.ts";
import { migration as m027 } from "./027_create_notifications.ts";
import { migration as m028 } from "./028_create_audit_logs.ts";
import { migration as m029 } from "./029_create_integration_sync_records.ts";
import { migration as m030 } from "./030_create_event_outbox.ts";
import { migration as m031 } from "./031_extend_players_guardians_consents.ts";
import { migration as m032 } from "./032_domain_gaps_and_new_features.ts";
import { migration as m033 } from "./033_create_player_availability.ts";
import { migration as m034 } from "./034_create_guardian_device_tokens.ts";

export interface Migration {
  id: string;
  name: string;
  up: readonly string[];
  down: readonly string[];
}

/**
 * Ordered migration list. Run in array order; each entry is
 * idempotent only within its own transaction boundary, so the
 * runner must apply `up` statements sequentially.
 */
export const migrations: readonly Migration[] = [
  m001, m002, m003, m004, m005, m006, m007, m008, m009, m010,
  m011, m012, m013, m014, m015, m016, m017, m018, m019, m020,
  m021, m022, m023, m024, m025, m026, m027, m028, m029, m030,
  m031, m032, m033, m034,
];
