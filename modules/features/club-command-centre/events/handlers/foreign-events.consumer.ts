import type { SqlClient } from "../../database/index.ts";
import { NotificationRepository } from "../../repositories/notifications.repository.ts";
import type { CommandCentreDomainEvent } from "../event.types.ts";

/**
 * Internal plumbing events that must never surface in the
 * leadership inbox. These fire on every job tick (workflow runs,
 * dependency dispatches, report retries) and would bury real
 * club activity under hundreds of machine-generated rows.
 */
const INTERNAL_EVENT_PREFIXES = [
  "impact.", // change-impact engine workflow/assessment internals
  "dep.", // cross-department dependency dispatch internals
  "cmd.", // command centre's own report/job lifecycle events
] as const;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TECHNICAL_SUBJECT_RE = /^[a-z][a-z0-9_]*:[0-9a-f-]{8,}$/i;

const DOMAIN_LABELS: Record<string, string> = {
  academy: "Academy",
  coach: "Training",
  fixt: "Fixture",
  injury: "Injury",
  ctr: "Contract",
  elig: "Eligibility",
  squad: "Squad",
  hr: "Staff",
  comms: "Communication",
  gov: "Governance",
  fac: "Facilities",
  fin: "Finance",
  comp: "Competition",
  mday: "Matchday",
  sec: "Security",
  disc: "Discipline",
  kit: "Kit",
  media: "Media",
  mktg: "Marketing",
  nutr: "Nutrition",
  medp: "Medical",
  perf: "Performance",
  ppr: "Player PR",
  rel: "Player relations",
  welf: "Welfare",
  recruit: "Recruitment",
  season: "Season",
  tact: "Tactics",
  culture: "Culture",
  accom: "Accommodation",
  logi: "Travel",
  aiops: "AI operations",
  autom: "Automation",
  ethics: "Ethics",
  cevent: "Club events",
  sop: "Standards",
  dep: "Dependencies",
  impact: "Impact",
  cmd: "Command centre",
};

const EVENT_LABEL_OVERRIDES: Record<string, string> = {
  "coach.session.created": "Training session created",
  "coach.session.updated": "Training session updated",
  "coach.session.cancelled": "Training session cancelled",
  "coach.session.completed": "Training session completed",
  "coach.session.rescheduled": "Training session rescheduled",
  "coach.session.reinstated": "Training session reinstated",
  "coach.session_plan.created": "Training session plan created",
  "coach.session_plan.updated": "Training session plan updated",
  "coach.session_plan.approved": "Training session plan approved",
  "coach.session_plan.rejected": "Training session plan rejected",
  "academy.report.generated": "Academy report generated",
  "academy.report.requested": "Academy report requested",
  "academy.report.failed": "Academy report generation failed",
  "academy.report.delivery_requested": "Academy report delivery requested",
  "elig.report.generated": "Eligibility report generated",
  "injury.player.injured": "Player injury reported",
  "injury.player.cleared": "Player cleared",
  "fixt.fixture.created": "Fixture created",
  "fixt.fixture.updated": "Fixture updated",
  "fixt.fixture.postponed": "Fixture postponed",
  "fixt.fixture.cancelled": "Fixture cancelled",
  "fixt.kickoff_change.confirmed": "Kickoff change confirmed",
};

const SUBJECT_FIELDS = [
  "title",
  "name",
  "label",
  "subject",
  "playerName",
  "staffName",
  "teamName",
  "opponent",
  "opponentName",
  "reportTitle",
  "summary",
  "description",
] as const;

const NESTED_SUBJECT_KEYS = [
  "report",
  "event",
  "data",
  "payload",
  "summary",
  "details",
] as const;

function humanizeToken(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sentenceCase(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function cleanSubject(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed || trimmed.length > 120) return undefined;
  if (UUID_RE.test(trimmed) || TECHNICAL_SUBJECT_RE.test(trimmed)) {
    return undefined;
  }
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return undefined;
  }
  return trimmed;
}

function subjectFromValue(
  value: unknown,
  depth = 0,
): string | undefined {
  if (depth > 2 || value === null || typeof value !== "object") {
    return undefined;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const subject = subjectFromValue(item, depth + 1);
      if (subject) return subject;
    }
    return undefined;
  }

  const record = value as Record<string, unknown>;
  for (const field of SUBJECT_FIELDS) {
    const subject = cleanSubject(record[field]);
    if (subject) return subject;
  }

  for (const key of NESTED_SUBJECT_KEYS) {
    const subject = subjectFromValue(record[key], depth + 1);
    if (subject) return subject;
  }

  const reportType = cleanSubject(
    record.reportType ?? record.report_type,
  );
  return reportType ? sentenceCase(humanizeToken(reportType)) : undefined;
}

/**
 * Converts machine event names such as `coach.session.created` into a
 * leadership-readable label. Exact overrides cover the high-volume
 * events; the generic path still removes dotted technical names for
 * every other module.
 */
export function humanizeForeignEventName(eventName: string): string {
  const override = EVENT_LABEL_OVERRIDES[eventName];
  if (override) return override;

  const parts = eventName
    .split(".")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return "Club update";

  const action = parts[parts.length - 1] ?? "update";
  const entityParts = parts.slice(1, -1);
  const domain = parts[0] ?? "club";

  const domainLabel =
    DOMAIN_LABELS[domain] ?? humanizeToken(domain);
  const entityLabel = entityParts.map(humanizeToken).join(" ");
  const actionLabel = humanizeToken(action);

  const phrase = [domainLabel, entityLabel, actionLabel]
    .filter(Boolean)
    .join(" ");
  return sentenceCase(phrase) || "Club update";
}

function firstString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = cleanSubject(record[key]);
    if (value) return value;
  }
  return undefined;
}

function foreignNotificationBody(
  event: CommandCentreDomainEvent,
): string | undefined {
  const payload = (event.payload ?? {}) as Record<string, unknown>;
  const sentences: string[] = [];

  const when = firstString(payload, [
    "sessionDate",
    "session_date",
    "scheduledAt",
    "scheduled_at",
    "startsAt",
    "starts_at",
    "kickoffAt",
    "kickoff_at",
    "dueOn",
    "due_on",
    "dueAt",
    "due_at",
  ]);
  const where = firstString(payload, ["location", "venue", "address"]);
  if (when) {
    sentences.push(`Scheduled for ${when}${where ? ` at ${where}` : ""}.`);
  } else if (where) {
    sentences.push(`Location: ${where}.`);
  }

  const reportType = cleanSubject(
    payload.reportType ?? payload.report_type,
  );
  const rowCount = payload.rowCount ?? payload.row_count;
  if (reportType) {
    const count =
      typeof rowCount === "number" || typeof rowCount === "string"
        ? ` with ${rowCount} row${String(rowCount) === "1" ? "" : "s"}`
        : "";
    sentences.push(
      `Generated ${sentenceCase(humanizeToken(reportType))} report${count}.`,
    );
  }

  const report = payload.report;
  const reportRecord =
    report && typeof report === "object" && !Array.isArray(report)
      ? (report as Record<string, unknown>)
      : undefined;
  const reportTitle = reportRecord
    ? cleanSubject(reportRecord.title)
    : undefined;
  if (reportTitle) sentences.push(`${reportTitle}.`);

  const summary = payload.summary ?? reportRecord?.summary;
  if (summary && typeof summary === "object" && !Array.isArray(summary)) {
    const summaryRecord = summary as Record<string, unknown>;
    const warnings = summaryRecord.warnings;
    const ineligible = summaryRecord.ineligible;
    if (
      (typeof warnings === "number" || typeof warnings === "string") &&
      (typeof ineligible === "number" || typeof ineligible === "string")
    ) {
      sentences.push(
        `Eligibility check found ${warnings} warning${String(warnings) === "1" ? "" : "s"} and ${ineligible} ineligible player${String(ineligible) === "1" ? "" : "s"}.`,
      );
    }
  }

  const status = firstString(payload, ["status", "state"]);
  if (status && !when && !reportType) {
    sentences.push(`Status: ${sentenceCase(humanizeToken(status))}.`);
  }

  return sentences.length ? sentences.join(" ") : undefined;
}

export function buildForeignNotification(event: CommandCentreDomainEvent): {
  title: string;
  body?: string;
} {
  const eventName = String(event.eventName ?? "update");
  const label = humanizeForeignEventName(eventName);
  const payload = event.payload as Record<string, unknown> | undefined;
  const subject = payload ? subjectFromValue(payload) : undefined;

  return {
    title: subject ? `${label}: ${subject}` : label,
    body: foreignNotificationBody(event),
  };
}

/**
 * Foreign-event consumer: every sibling-module outbox event
 * drained by drainForeignOutboxes becomes a command-centre
 * notification so leadership sees cross-module activity in one
 * feed. processed_events claiming in foreign-outbox.ts makes
 * redelivery safe. Internal infrastructure events (see
 * INTERNAL_EVENT_PREFIXES) are claimed but never notified.
 */
export function createForeignEventConsumer(db: SqlClient) {
  const notifications = new NotificationRepository(db);
  return async (event: CommandCentreDomainEvent): Promise<void> => {
    const clubId = event.clubId;
    if (!clubId) {
      return;
    }
    const name = String(event.eventName ?? "unknown");
    if (INTERNAL_EVENT_PREFIXES.some((p) => name.startsWith(p))) {
      return;
    }

    const { title, body } = buildForeignNotification(event);
    await notifications.create({
      clubId,
      title,
      body,
      severity: "info",
    });
  };
}
