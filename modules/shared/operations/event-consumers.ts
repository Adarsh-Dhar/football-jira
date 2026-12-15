// Shared-operations event consumers.
//
// Domain modules emit lifecycle events for the records a club
// cares about centrally. These consumers project them into the
// shared_* tables so every department sees one task list, one
// calendar and one notification inbox without each module
// writing to the shared tables itself.
//
// Projections are deliberately defensive: a payload that does not
// carry the expected fields is skipped (the event still counts as
// delivered - it simply has nothing to project). Upserts key on
// (source_module, source_ref[, event_type]) so lifecycle events
// update the existing shared row instead of duplicating it.
//
// Shared rows are mirrors for cross-department visibility - the
// domain record remains the source of truth and is reachable via
// (source_module, source_ref).
import type { SqlClient } from "../eligibility/sql-client.ts";
import type { SharedConsumerRegistry } from "../events/consumer.ts";
import type { DomainEventEnvelope } from "../events/envelope.ts";
import type { TaskPriority, TaskStatus } from "./services.ts";

// Each projection is its own consumer id: dispatchDomainEvent
// claims processed_events per consumer, so two projections that
// both match an event (e.g. fixt.fixture.postponed hits the
// calendar AND notification projectors) must not share an id or
// the second would be skipped as a duplicate.
const CONSUMER_PREFIX = "shared:ops";

function str(v: unknown): string | undefined {
  return typeof v === "string" && v.length > 0 ? v : undefined;
}

function payloadOf(event: DomainEventEnvelope): Record<string, unknown> {
  return (event.payload ?? {}) as Record<string, unknown>;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ------------------------------------------------------------------
// Calendar projections
// ------------------------------------------------------------------

type CalendarStatus = "scheduled" | "completed" | "cancelled";

interface CalendarProjection {
  title: string;
  eventType: string;
  startsAt: string;
  endsAt?: string;
  allDay?: boolean;
  location?: string;
  status: CalendarStatus;
  sourceModule: string;
  sourceRef: string;
}

function fixtureStatus(eventName: string): CalendarStatus {
  if (
    eventName.endsWith(".played") ||
    eventName.endsWith(".result_recorded") ||
    eventName.endsWith(".held")
  ) {
    return "completed";
  }
  if (eventName.endsWith(".postponed") || eventName.endsWith(".cancelled")) {
    return "cancelled";
  }
  return "scheduled";
}

/** fixt.fixture.* - senior fixture payload (FixtureRepository.toFixture). */
function fixtFixture(
  event: DomainEventEnvelope,
): CalendarProjection | null {
  const p = payloadOf(event);
  const kickoffAt = str(p.kickoffAt);
  const opponent = str(p.opponent);
  if (!kickoffAt) return null;
  const home = str(p.homeAway)?.toLowerCase() === "home";
  const title = opponent
    ? `${home ? "vs" : "@"} ${opponent}`
    : "Fixture";
  return {
    title: `Match: ${title}`,
    eventType: "fixture",
    startsAt: kickoffAt,
    location: str(p.venue),
    status: fixtureStatus(event.eventName),
    sourceModule: "fixture-matchweek-manager",
    sourceRef: str(p.id) ?? event.aggregateId,
  };
}

/** academy.fixture.* - youth fixture payload (toFixture). */
function academyFixture(
  event: DomainEventEnvelope,
): CalendarProjection | null {
  const p = payloadOf(event);
  const startsAt = str(p.scheduledAt);
  if (!startsAt) return null;
  const opponent = str(p.opponentName);
  const isHome = p.isHome === true;
  const title = opponent
    ? `Academy ${isHome ? "vs" : "@"} ${opponent}`
    : "Academy fixture";
  return {
    title,
    eventType: "academy_fixture",
    startsAt,
    location: str(p.venue),
    status: fixtureStatus(event.eventName),
    sourceModule: "academy-youth-development",
    sourceRef: str(p.id) ?? event.aggregateId,
  };
}

/** comms.meetings.* - meeting payload (MeetingsRepository.toMeetings). */
function commsMeeting(
  event: DomainEventEnvelope,
): CalendarProjection | null {
  const p = payloadOf(event);
  const startsAt = str(p.startsAt);
  if (!startsAt) return null;
  const name = event.eventName;
  return {
    title: str(p.title) ?? "Meeting",
    eventType: "meeting",
    startsAt,
    endsAt: str(p.endsAt),
    location: str(p.location),
    status: fixtureStatus(name),
    sourceModule: "communication-internal-collaboration",
    sourceRef: str(p.id) ?? event.aggregateId,
  };
}

/** gov.governance_calendar.* - all-day governance entries (dueOn date). */
function governanceCalendar(
  event: DomainEventEnvelope,
): CalendarProjection | null {
  const p = payloadOf(event);
  const dueOn = str(p.dueOn);
  if (!dueOn) return null;
  return {
    title: str(p.title) ?? "Governance item",
    eventType: "governance",
    startsAt: allDayStart(dueOn),
    allDay: true,
    status: event.eventName.endsWith(".done")
      ? "completed"
      : "scheduled",
    sourceModule: "club-structure-hierarchy-governance",
    sourceRef: str(p.id) ?? event.aggregateId,
  };
}

/** fac.maintenance_schedules.* - all-day maintenance due dates. */
function maintenanceSchedule(
  event: DomainEventEnvelope,
): CalendarProjection | null {
  const p = payloadOf(event);
  const due = str(p.nextDueOn);
  if (!due) return null;
  const task = str(p.task);
  return {
    title: task ? `Maintenance: ${task}` : "Maintenance",
    eventType: "maintenance",
    startsAt: allDayStart(due),
    allDay: true,
    status: event.eventName.endsWith(".done")
      ? "completed"
      : "scheduled",
    sourceModule: "facilities-infrastructure-maintenance",
    sourceRef: str(p.id) ?? event.aggregateId,
  };
}

/** Accepts YYYY-MM-DD or an ISO timestamp; returns a timestamptz. */
function allDayStart(value: string): string {
  return value.includes("T") ? value : `${value}T00:00:00.000Z`;
}

const CALENDAR_PROJECTORS: ReadonlyArray<{
  pattern: string;
  project: (event: DomainEventEnvelope) => CalendarProjection | null;
}> = [
  { pattern: "fixt.fixture.", project: fixtFixture },
  { pattern: "academy.fixture.", project: academyFixture },
  { pattern: "comms.meetings.", project: commsMeeting },
  { pattern: "gov.governance_calendar.", project: governanceCalendar },
  { pattern: "fac.maintenance_schedules.", project: maintenanceSchedule },
];

// ------------------------------------------------------------------
// Task projections
// ------------------------------------------------------------------

interface TaskProjection {
  title: string;
  description?: string;
  priority: TaskPriority;
  dueOn?: string;
  assigneeUserId?: string;
  status: TaskStatus;
  sourceModule: string;
  sourceRef: string;
}

const TITLE_FIELDS = ["title", "task", "name", "label"] as const;
const DUE_FIELDS = [
  "dueOn",
  "due_on",
  "dueAt",
  "due_at",
  "nextDueOn",
  "deadline",
  "dueDate",
  "scheduledAt",
] as const;
const DESC_FIELDS = ["description", "notes", "details"] as const;
const ASSIGNEE_FIELDS = [
  "assigneeUserId",
  "assigneeId",
  "approverId",
  "ownerId",
  "assignedTo",
] as const;

function firstString(
  p: Record<string, unknown>,
  fields: readonly string[],
): string | undefined {
  for (const f of fields) {
    const v = str(p[f]);
    if (v) return v;
  }
  return undefined;
}

/** due_on is a SQL date: keep YYYY-MM-DD, slice timestamps. */
function toDateOnly(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return m?.[1];
}

/** Status implied by the event name suffix. */
function statusFromEventName(eventName: string): TaskStatus | null {
  if (
    /\.(approved|done|completed|held|submitted|generated|closed|resolved)$/.test(
      eventName,
    )
  ) {
    return "completed";
  }
  if (
    /\.(rejected|cancelled|canceled|expired|missed|failed|terminated)$/.test(
      eventName,
    )
  ) {
    return "cancelled";
  }
  if (/\.(created|pending|requested|open|upcoming|proposed|submitted_for_approval)$/.test(eventName)) {
    return "open";
  }
  return null;
}

/** Status carried on the record payload itself (update events). */
function statusFromPayload(
  p: Record<string, unknown>,
): TaskStatus | null {
  const s = str(p.status)?.toLowerCase();
  if (!s) return null;
  if (["completed", "done", "approved", "held", "closed", "resolved"].includes(s)) {
    return "completed";
  }
  if (["cancelled", "canceled", "rejected", "expired", "missed", "failed", "terminated"].includes(s)) {
    return "cancelled";
  }
  if (["open", "pending", "requested", "in_progress", "queued", "running", "awaiting_approval", "submitted", "scheduled", "active", "proposed", "draft"].includes(s)) {
    return s === "in_progress" ? "in_progress" : "open";
  }
  return null;
}

interface TaskRule {
  pattern: string;
  sourceModule: string;
  /** Optional per-rule title prefix, e.g. "Approval: ". */
  titlePrefix?: string;
  priority?: TaskPriority | ((event: DomainEventEnvelope) => TaskPriority);
  /** When true, update events also sync payload status. */
  syncStatus?: boolean;
}

/**
 * Task projections: domain work items mirrored into shared_tasks.
 * "created/pending/requested/open/upcoming" open a task, terminal
 * suffixes close or cancel it, and *.updated/*.status_changed
 * re-sync the mirror (title/due/assignee, plus status when the
 * payload carries a mappable one).
 */
const TASK_RULES: readonly TaskRule[] = [
  // Approvals -> shared tasks (the approval itself still happens
  // in the owning module; the shared task is the cross-dept to-do).
  { pattern: "mktg.approvals.", sourceModule: "media-marketing-club-communications", titlePrefix: "Approval: " },
  { pattern: "nutr.supplement_approvals.", sourceModule: "nutrition-catering-management", titlePrefix: "Supplement approval: " },
  { pattern: "recruit.approvals.", sourceModule: "recruitment-scouting-talent-identification", titlePrefix: "Approval: " },
  // Deadlines and governance/maintenance due work.
  { pattern: "comp.deadlines.", sourceModule: "match-officials-competition-administration" },
  { pattern: "comp.appeal_deadlines.", sourceModule: "match-officials-competition-administration", titlePrefix: "Appeal deadline: " },
  { pattern: "gov.governance_calendar.", sourceModule: "club-structure-hierarchy-governance" },
  {
    pattern: "fac.maintenance_schedules.",
    sourceModule: "facilities-infrastructure-maintenance",
    titlePrefix: "Maintenance: ",
    priority: (e) =>
      e.eventName.endsWith(".overdue") ? "urgent" : "normal",
  },
  // Operational task lists mirrored for cross-department view.
  { pattern: "fixt.matchweek_task.", sourceModule: "fixture-matchweek-manager" },
  { pattern: "squad.onboarding_task.", sourceModule: "squad-player-coordination", titlePrefix: "Onboarding: " },
  { pattern: "hr.onboarding_tasks.", sourceModule: "staff-management-human-resources", titlePrefix: "Onboarding: " },
  { pattern: "hr.offboarding_tasks.", sourceModule: "staff-management-human-resources", titlePrefix: "Offboarding: " },
  { pattern: "accom.relocation_tasks.", sourceModule: "travel-accommodation-relocation", titlePrefix: "Relocation: " },
  { pattern: "medp.coordination_task.", sourceModule: "medical-performance-coordination" },
  // Contract renewals and work permits need cross-department
  // follow-up (sporting decision, HR/legal, registration).
  { pattern: "ctr.renewal.", sourceModule: "contracts-transfers-registration", titlePrefix: "Contract renewal: " },
  { pattern: "ctr.work_permit.", sourceModule: "contracts-transfers-registration", titlePrefix: "Work permit: " },
];

function taskProjection(
  rule: TaskRule,
  event: DomainEventEnvelope,
): { proj: TaskProjection; syncStatus: boolean } | null {
  const p = payloadOf(event);
  const title = firstString(p, TITLE_FIELDS);
  if (!title) return null;

  const fromName = statusFromEventName(event.eventName);
  const isUpdate = /\.(updated|status_changed)$/.test(event.eventName);
  const fromPayload = isUpdate ? statusFromPayload(p) : null;
  const status = fromName ?? fromPayload ?? "open";

  const assignee = firstString(p, ASSIGNEE_FIELDS);
  const priority =
    typeof rule.priority === "function"
      ? rule.priority(event)
      : (rule.priority ?? "normal");

  return {
    proj: {
      title: `${rule.titlePrefix ?? ""}${title}`,
      description: firstString(p, DESC_FIELDS),
      priority,
      dueOn: toDateOnly(firstString(p, DUE_FIELDS)),
      assigneeUserId: assignee && UUID_RE.test(assignee) ? assignee : undefined,
      status,
      sourceModule: rule.sourceModule,
      sourceRef: str(p.id) ?? event.aggregateId,
    },
    // Update events with an unmappable payload status keep the
    // existing shared status rather than resetting to "open".
    syncStatus: !(isUpdate && fromName === null && fromPayload === null),
  };
}

// ------------------------------------------------------------------
// Derived task projectors
// ------------------------------------------------------------------
//
// Some events require SEVERAL downstream actions (a postponed
// fixture must reschedule training, travel, staffing and catering;
// an approved transfer must finish the contract, registration and
// onboarding). The generic TASK_RULES mirror one record into one
// shared task; these rules fan one event out into several tasks.
// Each derived task gets a deterministic source_ref
// ("<recordKey>#<taskKey>") so repeat occurrences of the same
// trigger UPDATE the existing shared task instead of duplicating
// it, while distinct triggers on the same record stay separate.

interface DerivedTaskSpec {
  /** Stable slug making this task's source_ref unique per record. */
  key: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueOn?: string;
}

type DerivedTaskProjector = (
  event: DomainEventEnvelope,
) => DerivedTaskSpec[] | null;

/** Best stable record key for derived source_refs. */
function recordKeyOf(event: DomainEventEnvelope): string {
  const p = payloadOf(event);
  return (
    str(p.id) ??
    str(p.fixtureId) ??
    str(p.transferId) ??
    str(p.playerId) ??
    str(p.staffId) ??
    str(p.incidentId) ??
    event.aggregateId ??
    event.eventId
  );
}

function playerLabel(p: Record<string, unknown>): string {
  const name = str(p.playerName) ?? str(p.name);
  const id = str(p.playerId);
  if (name) return name;
  return id ? `player ${id.slice(0, 8)}` : "player";
}

const DERIVED_TASK_PROJECTORS: ReadonlyArray<{
  pattern: string;
  sourceModule: string;
  project: DerivedTaskProjector;
}> = [
  {
    // Player injured -> medical assessment, availability update and
    // a selection review for the coaching staff.
    pattern: "injury.player.injured",
    sourceModule: "injury-management-rehabilitation",
    project: (e) => {
      const p = payloadOf(e);
      const who = playerLabel(p);
      const ret = str(p.expectedReturnOn);
      return [
        {
          key: "medical-assessment",
          title: `Medical assessment: ${who}`,
          description: ret
            ? `Injury reported; expected return ${ret}.`
            : "Injury reported; assessment and return plan required.",
          priority: "high",
        },
        {
          key: "availability-update",
          title: `Update availability for ${who}`,
          description: "Reflect the injury in squad availability.",
        },
        {
          key: "selection-review",
          title: `Review selections for ${who}`,
          description: "Check proposed/pending selections against availability.",
        },
      ];
    },
  },
  {
    // Player cleared -> restore availability, recalculate
    // eligibility and notify selection staff.
    pattern: "injury.player.cleared",
    sourceModule: "injury-management-rehabilitation",
    project: (e) => {
      const who = playerLabel(payloadOf(e));
      return [
        {
          key: "availability-restore",
          title: `Restore availability for ${who}`,
          description: "Medical clearance received; make the player selectable.",
        },
        {
          key: "eligibility-recalc",
          title: `Recalculate eligibility for ${who}`,
          description: "Clearance may change registration/selection eligibility.",
        },
      ];
    },
  },
  {
    // Transfer approved -> contract finalisation, registration and
    // first-team onboarding.
    pattern: "ctr.transfer.approved",
    sourceModule: "contracts-transfers-registration",
    project: (e) => {
      const p = payloadOf(e);
      const who = playerLabel(p);
      return [
        {
          key: "contract-finalisation",
          title: `Finalise contract for ${who}`,
          description: "Transfer approved; complete and activate the contract.",
          priority: "high",
        },
        {
          key: "registration",
          title: `Complete registration for ${who}`,
          description: "Submit registration with the relevant authority.",
        },
        {
          key: "onboarding",
          title: `Onboarding for ${who}`,
          description: "First-team onboarding: kit, medical, profile setup.",
        },
      ];
    },
  },
  {
    // Contract expired -> sporting decision plus HR/legal follow-up.
    pattern: "ctr.contract.expired",
    sourceModule: "contracts-transfers-registration",
    project: (e) => {
      const p = payloadOf(e);
      const who = str(p.playerName) ?? playerLabel(p);
      return [
        {
          key: "sporting-decision",
          title: `Sporting decision: ${who} contract expired`,
          description: "Decide on renewal, release or replacement.",
          priority: "high",
        },
        {
          key: "hr-legal",
          title: `HR/legal follow-up: ${who} contract expired`,
          description: "Close out employment and eligibility records.",
        },
      ];
    },
  },
  {
    // Fixture created -> full matchweek preparation task set.
    pattern: "fixt.fixture.created",
    sourceModule: "fixture-matchweek-manager",
    project: (e) => {
      const p = payloadOf(e);
      const opp = str(p.opponent);
      const label = opp ? ` vs ${opp}` : "";
      const kickoff = str(p.kickoffAt);
      return [
        {
          key: "ops-plan",
          title: `Matchday operations plan${label}`,
          description: kickoff ? `Kickoff ${kickoff}` : undefined,
        },
        {
          key: "travel",
          title: `Travel & accommodation${label}`,
        },
        {
          key: "catering",
          title: `Catering & hospitality${label}`,
        },
        {
          key: "staffing",
          title: `Matchday staffing & stewards${label}`,
        },
        {
          key: "medical-cover",
          title: `Medical cover${label}`,
        },
      ];
    },
  },
  {
    // Fixture postponed -> reschedule the dependent arrangements.
    pattern: "fixt.fixture.postponed",
    sourceModule: "fixture-matchweek-manager",
    project: (e) => {
      const p = payloadOf(e);
      const opp = str(p.opponent);
      const label = opp ? ` vs ${opp}` : "";
      return [
        {
          key: "reschedule-training",
          title: `Reschedule training${label}`,
          description: "Postponed fixture - adjust the training week.",
        },
        {
          key: "reschedule-travel",
          title: `Rebook travel${label}`,
          description: "Confirm or cancel travel and accommodation.",
        },
        {
          key: "reschedule-staffing",
          title: `Reconfirm matchday staffing${label}`,
        },
        {
          key: "reschedule-catering",
          title: `Reconfirm catering numbers${label}`,
        },
      ];
    },
  },
  {
    // Purchase approved -> committed-expenditure reconciliation.
    pattern: "fin.purchase_requests.approved",
    sourceModule: "finance-budgets-club-expenditure",
    project: (e) => {
      const p = payloadOf(e);
      const title =
        str(p.title) ?? str(p.description) ?? str(p.requestNumber);
      return [
        {
          key: "expenditure-reconciliation",
          title: `Record committed expenditure${title ? `: ${title}` : ""}`,
          description: "Approved purchase - update budget commitment.",
        },
      ];
    },
  },
  {
    // Academy promotion -> first-team onboarding and profile link.
    pattern: "academy.player.promoted",
    sourceModule: "academy-youth-development",
    project: (e) => {
      const who = playerLabel(payloadOf(e));
      return [
        {
          key: "first-team-onboarding",
          title: `First-team onboarding: ${who}`,
          description: "Promoted from the academy - complete onboarding.",
          priority: "high",
        },
        {
          key: "profile-linkage",
          title: `Verify profile linkage: ${who}`,
          description: "Confirm academy and first-team profiles are joined.",
        },
      ];
    },
  },
  {
    // Staff departure -> revoke access and reassign outstanding work.
    pattern: "hr.staff.left",
    sourceModule: "staff-management-human-resources",
    project: (e) => {
      const p = payloadOf(e);
      const who = str(p.staffName) ?? str(p.name) ?? "departed staff member";
      return [
        {
          key: "revoke-access",
          title: `Revoke system access: ${who}`,
          description: "Deactivate accounts and credentials.",
          priority: "high",
        },
        {
          key: "reassign-tasks",
          title: `Reassign outstanding tasks: ${who}`,
          description: "Move open tasks and approvals to a successor.",
        },
      ];
    },
  },
  {
    // Matchday incident -> medical, security and operations
    // escalation. Covers all three incident-reporting modules.
    pattern: "mday.incidents.reported",
    sourceModule: "matchday-operations-incident-centre",
    project: incidentProjector,
  },
  {
    pattern: "sec.incidents.reported",
    sourceModule: "security-safety-risk-management",
    project: incidentProjector,
  },
  {
    pattern: "disc.incidents.reported",
    sourceModule: "player-discipline-fines-behaviour-management",
    project: incidentProjector,
  },
];

function incidentProjector(
  e: DomainEventEnvelope,
): DerivedTaskSpec[] {
  const p = payloadOf(e);
  const what =
    str(p.title) ?? str(p.description) ?? str(p.incidentType) ?? "incident";
  return [
    {
      key: "medical-assessment",
      title: `Medical assessment: ${what}`,
      description: "Check for injuries and arrange treatment if needed.",
      priority: "urgent",
    },
    {
      key: "security-followup",
      title: `Security follow-up: ${what}`,
      description: "Review crowd/venue safety implications.",
      priority: "high",
    },
    {
      key: "ops-review",
      title: `Operations review: ${what}`,
      description: "Match control room review and any escalation.",
    },
  ];
}

// ------------------------------------------------------------------
// Notification projections
// ------------------------------------------------------------------

interface NotificationProjection {
  type: string;
  title: string;
  body?: string;
  sourceModule: string;
  sourceRef: string;
}

/**
 * Club-wide (recipient_user_id NULL) notifications for events that
 * affect the whole matchday operation. Kept deliberately small -
 * per-user notifications need recipient data the events do not
 * carry.
 */
const NOTIFICATION_PROJECTORS: ReadonlyArray<{
  pattern: string;
  project: (event: DomainEventEnvelope) => NotificationProjection | null;
}> = [
  {
    pattern: "fixt.fixture.postponed",
    project: (e) => {
      const p = payloadOf(e);
      const opp = str(p.opponent);
      return {
        type: "match",
        title: "Fixture postponed",
        body: opp ? `Match against ${opp} has been postponed.` : undefined,
        sourceModule: "fixture-matchweek-manager",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "fixt.fixture.cancelled",
    project: (e) => {
      const p = payloadOf(e);
      const opp = str(p.opponent);
      return {
        type: "match",
        title: "Fixture cancelled",
        body: opp ? `Match against ${opp} has been cancelled.` : undefined,
        sourceModule: "fixture-matchweek-manager",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "fixt.kickoff_change.confirmed",
    project: (e) => {
      const p = payloadOf(e);
      const kickoff = str(p.newKickoffAt) ?? str(p.kickoffAt);
      return {
        type: "match",
        title: "Kickoff time changed",
        body: kickoff ? `New kickoff: ${kickoff}` : undefined,
        sourceModule: "fixture-matchweek-manager",
        sourceRef: str(p.fixtureId) ?? str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "injury.player.injured",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "medical",
        title: "Player injured",
        body: `Injury reported for ${playerLabel(p)}.`,
        sourceModule: "injury-management-rehabilitation",
        sourceRef: str(p.playerId) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "injury.player.cleared",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "medical",
        title: "Player cleared",
        body: `${playerLabel(p)} has been medically cleared.`,
        sourceModule: "injury-management-rehabilitation",
        sourceRef: str(p.playerId) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "ctr.transfer.approved",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "contract",
        title: "Transfer approved",
        body: `Transfer for ${playerLabel(p)} approved - start onboarding.`,
        sourceModule: "contracts-transfers-registration",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "ctr.contract.expired",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "contract",
        title: "Contract expired",
        body: `Contract for ${str(p.playerName) ?? playerLabel(p)} has expired.`,
        sourceModule: "contracts-transfers-registration",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "academy.player.promoted",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "academy",
        title: "Academy player promoted",
        body: `${playerLabel(p)} promoted to the first team.`,
        sourceModule: "academy-youth-development",
        sourceRef: str(p.playerId) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "hr.staff.left",
    project: (e) => {
      const p = payloadOf(e);
      const who = str(p.staffName) ?? str(p.name) ?? "A staff member";
      return {
        type: "hr",
        title: "Staff departure",
        body: `${who} has left the club - revoke access and reassign tasks.`,
        sourceModule: "staff-management-human-resources",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "mday.incidents.reported",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "incident",
        title: "Matchday incident reported",
        body: str(p.title) ?? str(p.description),
        sourceModule: "matchday-operations-incident-centre",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "sec.incidents.reported",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "incident",
        title: "Security incident reported",
        body: str(p.title) ?? str(p.description),
        sourceModule: "security-safety-risk-management",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
  {
    pattern: "disc.incidents.reported",
    project: (e) => {
      const p = payloadOf(e);
      return {
        type: "incident",
        title: "Disciplinary incident reported",
        body: str(p.title) ?? str(p.description),
        sourceModule: "player-discipline-fines-behaviour-management",
        sourceRef: str(p.id) ?? e.aggregateId,
      };
    },
  },
];

// ------------------------------------------------------------------
// Upserts
// ------------------------------------------------------------------

async function upsertSharedCalendarProjection(
  db: SqlClient,
  clubId: string,
  proj: CalendarProjection,
): Promise<void> {
  const updated = await db.query<{ id: string }>(
    `UPDATE shared_calendar_events
        SET title = $2,
            event_type = $3,
            starts_at = $4::timestamptz,
            ends_at = $5::timestamptz,
            all_day = $6,
            location = $7,
            status = $8,
            updated_at = now()
      WHERE club_id = $1
        AND source_module = $9
        AND source_ref = $10
        AND event_type = $3
      RETURNING id`,
    [
      clubId,
      proj.title,
      proj.eventType,
      proj.startsAt,
      proj.endsAt ?? null,
      proj.allDay ?? false,
      proj.location ?? null,
      proj.status,
      proj.sourceModule,
      proj.sourceRef,
    ],
  );
  if ((updated.rows ?? []).length > 0) return;

  await db.query(
    `INSERT INTO shared_calendar_events
       (club_id, title, event_type, starts_at, ends_at, all_day,
        location, source_module, source_ref, status)
     VALUES ($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7,$8,$9,$10)`,
    [
      clubId,
      proj.title,
      proj.eventType,
      proj.startsAt,
      proj.endsAt ?? null,
      proj.allDay ?? false,
      proj.location ?? null,
      proj.sourceModule,
      proj.sourceRef,
      proj.status,
    ],
  );
}

async function upsertSharedTaskProjection(
  db: SqlClient,
  clubId: string,
  proj: TaskProjection,
  syncStatus: boolean,
): Promise<void> {
  const updated = await db.query<{ id: string }>(
    `UPDATE shared_tasks
        SET title = $2,
            description = $3,
            priority = $4,
            due_on = $5::date,
            assignee_user_id = $6,
            status = CASE WHEN $7 THEN $8 ELSE status END,
            completed_at = CASE
              WHEN $7 AND $8 = 'completed' THEN now()
              WHEN $7 AND $8 <> 'completed' THEN NULL
              ELSE completed_at END,
            updated_at = now()
      WHERE club_id = $1
        AND source_module = $9
        AND source_ref = $10
      RETURNING id`,
    [
      clubId,
      proj.title,
      proj.description ?? null,
      proj.priority,
      proj.dueOn ?? null,
      proj.assigneeUserId ?? null,
      syncStatus,
      proj.status,
      proj.sourceModule,
      proj.sourceRef,
    ],
  );
  if ((updated.rows ?? []).length > 0) return;

  await db.query(
    `INSERT INTO shared_tasks
       (club_id, title, description, status, priority,
        assignee_user_id, due_on, source_module, source_ref)
     VALUES ($1,$2,$3,$4,$5,$6,$7::date,$8,$9)`,
    [
      clubId,
      proj.title,
      proj.description ?? null,
      proj.status,
      proj.priority,
      proj.assigneeUserId ?? null,
      proj.dueOn ?? null,
      proj.sourceModule,
      proj.sourceRef,
    ],
  );
}

async function insertSharedNotificationProjection(
  db: SqlClient,
  clubId: string,
  proj: NotificationProjection,
): Promise<void> {
  await db.query(
    `INSERT INTO shared_notifications
       (club_id, recipient_user_id, type, title, body,
        source_module, source_ref)
     VALUES ($1, NULL, $2, $3, $4, $5, $6)`,
    [
      clubId,
      proj.type,
      proj.title,
      proj.body ?? null,
      proj.sourceModule,
      proj.sourceRef,
    ],
  );
}

// ------------------------------------------------------------------
// Registration
// ------------------------------------------------------------------

/**
 * Registers every shared-ops projection on the consumer registry.
 * One consumer id ("shared:ops") covers all projections;
 * processed_events claims each event once per consumer.
 */
export function registerSharedOpsConsumers(
  registry: SharedConsumerRegistry,
  db: SqlClient,
): void {
  const register = (
    consumerId: string,
    pattern: string,
    handler: (event: DomainEventEnvelope) => Promise<void>,
  ) =>
    registry.register({
      id: `${CONSUMER_PREFIX}:${consumerId}`,
      pattern,
      handler,
    });

  for (const { pattern, project } of CALENDAR_PROJECTORS) {
    register(`calendar:${pattern}`, pattern, async (event) => {
      const proj = project(event);
      if (proj) await upsertSharedCalendarProjection(db, event.clubId, proj);
    });
  }

  for (const rule of TASK_RULES) {
    register(`task:${rule.pattern}`, rule.pattern, async (event) => {
      const out = taskProjection(rule, event);
      if (out) {
        await upsertSharedTaskProjection(db, event.clubId, out.proj, out.syncStatus);
      }
    });
  }

  // Derived rules fan one event out into several downstream tasks.
  // Each task upserts on its own "<recordKey>#<taskKey>" source_ref
  // so repeated triggers update rather than duplicate.
  for (const rule of DERIVED_TASK_PROJECTORS) {
    register(`derived:${rule.pattern}`, rule.pattern, async (event) => {
      const specs = rule.project(event);
      if (!specs || specs.length === 0) return;
      const recordKey = recordKeyOf(event);
      for (const spec of specs) {
        await upsertSharedTaskProjection(
          db,
          event.clubId,
          {
            title: spec.title,
            description: spec.description,
            priority: spec.priority ?? "normal",
            dueOn: spec.dueOn,
            status: "open",
            sourceModule: rule.sourceModule,
            sourceRef: `${recordKey}#${spec.key}`,
          },
          // Point-in-time triggers always (re)open the task: a
          // completed reschedule task must not silently stay done
          // when the fixture is postponed again.
          true,
        );
      }
    });
  }

  for (const { pattern, project } of NOTIFICATION_PROJECTORS) {
    register(`notify:${pattern}`, pattern, async (event) => {
      const proj = project(event);
      if (proj) {
        await insertSharedNotificationProjection(db, event.clubId, proj);
      }
    });
  }
}

/** @deprecated use registerSharedOpsConsumers */
export const registerSharedCalendarConsumers = registerSharedOpsConsumers;
