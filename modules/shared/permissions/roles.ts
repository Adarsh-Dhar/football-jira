// Reference role -> permission bundles.
//
// The identity provider (Forge membership roles/permissions stored
// on platform_forge_user_access) remains the authority; this map is
// the canonical DEFAULT a club expects when an administrator grants
// a role without explicit permission strings, and the vocabulary the
// frontend uses to decide what to render. It is deliberately
// conservative: viewers get reads only, and every confidential
// class stays behind its restricted.* permission.
import type { ConfidentialClass } from "./actions.ts";
import {
  restrictedFieldPermission,
  restrictedFieldWritePermission,
} from "./actions.ts";

export const CLUB_ROLE_NAMES = [
  "admin",
  "staff",
  "coach",
  "medical",
  "finance",
  "media",
  "viewer",
  "head_scout",
  "scout",
  "recruitment_director",
] as const;

export type ClubRoleName = (typeof CLUB_ROLE_NAMES)[number];

/**
 * Read AND write grants for the confidential classes a role owns.
 * Reads and writes are separate permissions
 * ("<domain>.restricted.<class>.read" / ".update"); a role that
 * may view a class but not change it would list the read grant
 * alone here instead.
 */
function restrictedAccess(
  domain: string,
  classes: readonly ConfidentialClass[],
): string[] {
  return classes.flatMap((cls) => [
    restrictedFieldPermission(domain, cls),
    restrictedFieldWritePermission(domain, cls),
  ]);
}

/**
 * Read-only confidential grants: the role may VIEW the class but
 * not change it (e.g. finance reading employment terms on a
 * contract without being able to rewrite them).
 */
function restrictedReads(
  domain: string,
  classes: readonly ConfidentialClass[],
): string[] {
  return classes.map((cls) => restrictedFieldPermission(domain, cls));
}

/**
 * Default permission patterns per role. "*" is only ever granted to
 * admin. Domain wildcards ("squad.*") keep bundles readable; the
 * matcher expands them.
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<
  ClubRoleName,
  readonly string[]
> = {
  admin: ["*"],
  staff: [
    "squad.*",
    "fixture.*",
    "injury.*",
    "medical.*",
    "coaching.*",
    "tactical.*",
    "performance.*",
    "ctr.*",
    "recruit.*",
    // Recruitment confidential classes: staff run scouting, so they
    // work targets and scouting reports. The restricted.* segment is
    // never implied by "recruit.*" - each grant must be explicit.
    // Approvals, due diligence and medical stay admin-only.
    "recruit.restricted.targets.read",
    "recruit.restricted.targets.manage",
    "recruit.restricted.scouting-reports.read",
    "recruit.restricted.scouting-reports.manage",
    // Author-level: lets a scout create, edit their own draft and
    // submit their own report without reviewer (manage) rights.
    "recruit.restricted.scouting-reports.submit",
    "fin.*",
    // Shared club operations: staff run cross-department tasks,
    // calendar and notifications for the whole club.
    "shared.tasks.*",
    "shared.calendar.*",
    "shared.notifications.*",
    "shared.documents.read",
    "shared.audit.read",
    // Matchweek fixtures and kickoff changes: staff run match
    // operations, including proposing and confirming kickoff
    // changes that feed the Change Impact Engine. The module's
    // permission prefix is "fixt." - the legacy "fixture.*" grant
    // above does not cover it. Restricted matchday-squad grants
    // (fixt.restricted.*) stay out of this bundle.
    "fixt.competitions.*",
    "fixt.fixtures.*",
    "fixt.matchweeks.*",
    "fixt.matchweek-tasks.*",
    "fixt.match-reports.*",
    "fixt.kickoff-changes.*",
    // Matchweek sign-offs: staff run club operations readiness.
    "fixt.matchweek-signoffs.read",
    "fixt.matchweek-signoffs.operations.manage",
    // Changes workflow: staff review fixture-change impact and
    // approve the operational action plans it generates.
    "impact.change-events.read",
    "impact.impact-assessments.read",
    "impact.affected-modules.read",
    "impact.action-plans.read",
    "impact.action-plans.manage",
    // No blanket confidential reads: clinical, safeguarding,
    // welfare, financial and employment fields each require the
    // dedicated role that owns them (medical, finance, hr, ...).
  ],
  coach: [
    "squad.players.read",
    "squad.squads.read",
    "squad.availability.read",
    "squad.selections.*",
    "fixture.*",
    "injury.*.read",
    "injury.clearances.read",
    "coaching.*",
    "tactical.*",
    "performance.*.read",
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
    "fixt.matchweek-signoffs.read",
    "fixt.matchweek-signoffs.tactical.manage",
    // Matchweek fixtures: coaches review fixtures, matchweeks,
    // tasks and kickoff changes but cannot mutate them.
    "fixt.*.read",
    // Changes workflow: coaches can review fixture-change impact
    // but cannot approve operational Jira actions.
    "impact.change-events.read",
    "impact.impact-assessments.read",
    "impact.affected-modules.read",
    "impact.action-plans.read",
  ],
  medical: [
    "squad.players.read",
    "squad.availability.*",
    "injury.*",
    "medical.*",
    ...restrictedAccess("medical", ["clinical", "welfare"]),
    ...restrictedAccess("injury", ["clinical"]),
    ...restrictedAccess("welfare", ["welfare", "personal"]),
    ...restrictedAccess("medp", ["clinical", "welfare"]),
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
    "fixt.matchweek-signoffs.read",
    "fixt.matchweek-signoffs.medical.manage",
    "fixt.*.read",
  ],
  finance: [
    "squad.players.read",
    "fin.*",
    "ctr.contracts.*",
    "ctr.transfers.*",
    ...restrictedAccess("finance", ["financial"]),
    ...restrictedAccess("fin", ["financial"]),
    // Finance owns the money fields on contracts but only READS
    // employment terms - rewriting them belongs to HR/admin.
    ...restrictedAccess("contracts", ["financial"]),
    ...restrictedReads("contracts", ["employment"]),
    ...restrictedAccess("ctr", ["financial"]),
    ...restrictedReads("ctr", ["employment"]),
    ...restrictedReads("hr", ["employment"]),
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
    "shared.documents.read",
  ],
  media: [
    "media.*",
    "mktg.*",
    "ppr.*",
    "club-events.*",
    "squad.players.read",
    "shared.calendar.read",
    "shared.documents.read",
    "shared.notifications.read",
  ],
  viewer: [
    "squad.players.read",
    "fixture.*.read",
    "fixt.*.read",
    "injury.*.read",
    "coaching.*.read",
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
  ],
  // Scouting roles (Phase 11). Every bundle also carries the shared
  // calendar/tasks/notifications reads every club role is expected
  // to hold (enforced by shared/operations/event-consumers.test.ts).
  // None of them receives recruit.restricted.medical-requests.* -
  // medical stays admin-only, matching the staff bundle.
  head_scout: [
    // Runs the scouting workflow end to end: creates and manages
    // assignments, owns shortlists and the scout register, reviews
    // and manages scouting reports, and manages (but does not
    // approve - that is the recruitment director's call)
    // recruitment approvals.
    "recruit.scouting-assignments.*",
    "recruit.shortlists.*",
    "recruit.scouts.*",
    "recruit.reports.*",
    "recruit.restricted.targets.read",
    "recruit.restricted.targets.manage",
    "recruit.restricted.scouting-reports.read",
    "recruit.restricted.scouting-reports.manage",
    "recruit.restricted.scouting-reports.submit",
    "recruit.restricted.approvals.read",
    "recruit.restricted.approvals.manage",
    // SCOUT DESK v27: the head scout owns evaluation templates,
    // the video library and department evidence review.
    "recruit.evaluation-templates.*",
    "recruit.external-players.*",
    "recruit.scout-videos.*",
    "recruit.scout-observations.*",
    // Approved squad plans are the club's positional requirements;
    // the head scout needs them for recruitment coverage analysis.
    "season.restricted.squad-plans.read",
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
  ],
  scout: [
    // Field role: reads the players they are cleared to view, sees
    // only their own assignments and reports (the services scope
    // rows server-side; there is deliberately no .manage grant,
    // which the codebase treats as reviewer rights), and submits
    // their own evaluations.
    "recruit.scouting-assignments.read",
    "recruit.restricted.targets.read",
    "recruit.restricted.scouting-reports.read",
    "recruit.restricted.scouting-reports.submit",
    "recruit.shortlists.read",
    "recruit.scouts.read",
    // Scouts search external players, read active evaluation
    // templates, view permitted videos and record their own
    // observations. Video-library management stays with the head
    // scout; observation services still scope writes to the author.
    "recruit.evaluation-templates.read",
    "recruit.external-players.read",
    "recruit.scout-videos.read",
    "recruit.scout-observations.read",
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
  ],
  recruitment_director: [
    // Reviews the shortlist evidence and records the final
    // recruitment decision. Read-only everywhere else: no
    // assignment, target-edit or report-manage grants.
    "recruit.shortlists.read",
    "recruit.restricted.targets.read",
    "recruit.restricted.scouting-reports.read",
    "recruit.restricted.approvals.read",
    "recruit.restricted.approvals.approve",
    "recruit.reports.read",
    // Read-only access to scouting evidence for recruitment
    // decisions: templates, external stats, videos, observations.
    "recruit.evaluation-templates.read",
    "recruit.external-players.read",
    "recruit.scout-videos.read",
    "recruit.scout-observations.read",
    "recruit.scout-observations.review",
    // Recruitment leadership reviews the same approved squad plans
    // the head scout uses for positional coverage analysis.
    "season.restricted.squad-plans.read",
    "shared.calendar.read",
    "shared.tasks.read",
    "shared.notifications.read",
  ],
};

/**
 * Expand role names into the union of their default permission
 * patterns. Unknown roles contribute nothing - callers must still
 * enforce whatever permissions the membership row actually stores.
 */
export function permissionsForRoles(
  roles: readonly string[] | null | undefined,
): string[] {
  const out = new Set<string>();
  for (const role of roles ?? []) {
    const bundle = DEFAULT_ROLE_PERMISSIONS[role as ClubRoleName];
    if (bundle) {
      for (const p of bundle) out.add(p);
    }
  }
  return [...out];
}
