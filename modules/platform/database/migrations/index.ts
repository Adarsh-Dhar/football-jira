import { migration as m001 } from "./001_create_clubs.ts";
import { migration as m002 } from "./002_rls_helpers.ts";
import { migration as m003 } from "./003_clubs_rls.ts";
import { migration as m004 } from "./004_create_processed_events.ts";
import { migration as m005 } from "./005_create_forge_user_access.ts";
import { migration as m006 } from "./006_one_active_club_per_forge_user.ts";
import { migration as m007 } from "./007_forge_club_linking.ts";
import { migration as m008 } from "./008_forge_club_invitations.ts";
import { migration as m009 } from "./009_multi_club_membership.ts";
import { migration as m010 } from "./010_shared_operations.ts";
import { migration as m011 } from "./011_clubs_provision_scope.ts";
import { migration as m012 } from "./012_forge_control_plane_security.ts";
import { migration as m013 } from "./013_shared_event_relay.ts";
import { migration as m014 } from "./014_forge_control_plane_grants.ts";
import { migration as m015 } from "./015_shared_event_relay_claimed_by.ts";
import { migration as m016 } from "./016_shared_operations_extensions.ts";
import { migration as m017 } from "./017_shared_event_outbox.ts";
import { migration as m018 } from "./018_shared_tasks_overdue_escalation.ts";
import { migration as m019 } from "./019_shared_document_family.ts";
import { migration as m020 } from "./020_shared_approval_policies.ts";
import { migration as m021 } from "./021_shared_notification_delivery.ts";

export const migrations = [
  m001,
  m002,
  m003,
  m004,
  m005,
  m006,
  m007,
  m008,
  m009,
  m010,
  m011,
  m012,
  m013,
  m014,
  m015,
  m016,
  m017,
  m018,
  m019,
  m020,
  m021,
];
