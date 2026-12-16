// Event-triggered automation rule engine.
//
// Every domain event flowing through the shared event relay is
// offered to this engine. Enabled automation rules whose
// trigger_event matches are evaluated: conditions in the rule
// definition must hold against the event payload, then a workflow
// run is created (idempotent via dedupe_key) and the rule's action
// either executes immediately (allowlisted, non-sensitive types)
// or parks as a proposed action until a human approves it.
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import type { DomainEventEnvelope } from "../../../shared/events/envelope.ts";
import {
  getActionHandler,
  isAutoExecutable,
  isRegisteredAction,
} from "./action-handlers.ts";

interface AutomationRuleRow {
  id: string;
  club_id: string;
  title: string;
  trigger_event: string | null;
  definition: string | null;
  status: string;
}

interface WorkflowRunRow {
  id: string;
  status: string;
}

export interface RuleDefinition {
  /** All conditions must equal the event payload value at the path. */
  conditions?: Record<string, unknown>;
  /** The permitted operation to perform. */
  action?: { type?: string; params?: Record<string, unknown> };
  /** Force human approval even for auto-executable action types. */
  requiresApproval?: boolean;
}

export interface EngineResult {
  rulesMatched: number;
  runsCreated: number;
  executed: number;
  awaitingApproval: number;
  failed: number;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * trigger_event matching: exact event name, "prefix.*" / "prefix."
 * wildcard, or "*" for every event.
 */
export function triggerMatches(
  trigger: string | null | undefined,
  eventName: string,
): boolean {
  if (!trigger) return false;
  const t = trigger.trim();
  if (t === "*" || t === eventName) return true;
  if (t.endsWith(".*")) return eventName.startsWith(t.slice(0, -1));
  if (t.endsWith(".")) return eventName.startsWith(t);
  return false;
}

/** Dot-path lookup into the event payload ("payload" root implied). */
function lookupPath(root: unknown, path: string): unknown {
  let current: unknown = root;
  for (const part of path.split(".")) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/** Resolve "$.some.path" param references against the event. */
function resolveValue(value: unknown, event: DomainEventEnvelope): unknown {
  if (typeof value === "string" && value.startsWith("$.")) {
    const direct = lookupPath(event.payload ?? {}, value.slice(2));
    if (direct !== undefined) return direct;
    return lookupPath(event, value.slice(2));
  }
  if (Array.isArray(value)) {
    return value.map((v) => resolveValue(v, event));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = resolveValue(v, event);
    }
    return out;
  }
  return value;
}

function parseDefinition(raw: string | null): RuleDefinition | null {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as RuleDefinition;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    // Malformed legacy definitions are skipped rather than silently
    // treated as empty rules; writes are validated upstream.
    return null;
  }
}

function conditionsMatch(
  conditions: Record<string, unknown> | undefined,
  event: DomainEventEnvelope,
): boolean {
  if (!conditions) return true;
  for (const [path, expected] of Object.entries(conditions)) {
    const actual = path.startsWith("payload.")
      ? lookupPath(event.payload ?? {}, path.slice("payload.".length))
      : lookupPath(event.payload ?? {}, path);
    if (actual !== expected) return false;
  }
  return true;
}

async function markRun(
  db: SqlClient,
  clubId: string,
  runId: string,
  fields: {
    status: string;
    result?: unknown;
    lastError?: string | null;
    finished?: boolean;
  },
): Promise<void> {
  await db.query(
    `UPDATE autom_workflow_runs
     SET status = $3,
         result = COALESCE($4::jsonb, result),
         last_error = $5,
         attempts = attempts + 1,
         finished_at = CASE WHEN $6 THEN now() ELSE finished_at END,
         started_at = COALESCE(started_at, now()),
         updated_at = now()
     WHERE club_id = $1 AND id = $2`,
    [
      clubId,
      runId,
      fields.status,
      fields.result === undefined ? null : JSON.stringify(fields.result),
      fields.lastError ?? null,
      Boolean(fields.finished),
    ],
  );
}

/**
 * Execute an allowlisted action and record the outcome on the
 * workflow run. Never throws - failures are captured on the run
 * so the caller (event dispatch or approval flow) stays clean.
 */
export async function executeRunAction(input: {
  db: SqlClient;
  clubId: string;
  runId: string;
  actionType?: string;
  params?: Record<string, unknown>;
  refs?: { ruleId?: string; eventName?: string };
  event?: DomainEventEnvelope;
}): Promise<{ ok: boolean; result?: unknown; error?: string }> {
  const { db, clubId, runId } = input;
  const handler = getActionHandler(input.actionType);
  if (!handler) {
    const error = `Action type '${input.actionType ?? "(none)"}' is not in the automation allowlist`;
    await markRun(db, clubId, runId, {
      status: "failed",
      lastError: error,
      finished: true,
    });
    return { ok: false, error };
  }

  try {
    const params = resolveValue(input.params ?? {}, input.event ?? ({
      clubId,
      eventName: input.refs?.eventName ?? "",
    } as DomainEventEnvelope));
    const result = await handler({
      db,
      clubId,
      params: params as Record<string, unknown>,
      refs: {
        runId,
        ruleId: input.refs?.ruleId,
        eventName: input.refs?.eventName,
      },
    });
    await markRun(db, clubId, runId, {
      status: "completed",
      result: result ?? { ok: true },
      finished: true,
    });
    return { ok: true, result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await markRun(db, clubId, runId, {
      status: "failed",
      lastError: message,
      finished: true,
    });
    return { ok: false, error: message };
  }
}

/**
 * Evaluate one domain event against every enabled automation rule
 * for the event's club. Safe to call for every event: rules that
 * do not match, fail conditions, or produce no action are skipped.
 */
export async function evaluateDomainEvent(
  db: SqlClient,
  event: DomainEventEnvelope,
): Promise<EngineResult> {
  const result: EngineResult = {
    rulesMatched: 0,
    runsCreated: 0,
    executed: 0,
    awaitingApproval: 0,
    failed: 0,
  };
  if (!event?.clubId || !event.eventName) return result;

  const rules = await db.query<AutomationRuleRow>(
    `SELECT id, club_id, title, trigger_event, definition, status
     FROM autom_automation_rules
     WHERE club_id = $1 AND status = 'enabled'`,
    [event.clubId],
  );

  for (const rule of rules.rows ?? []) {
    if (!triggerMatches(rule.trigger_event, event.eventName)) continue;
    const definition = parseDefinition(rule.definition);
    if (definition === null) continue;
    if (!conditionsMatch(definition.conditions, event)) continue;
    result.rulesMatched += 1;

    const actionType = definition.action?.type;
    const dedupeKey = `${rule.id}:${event.eventId ?? `${event.eventName}:${event.aggregateId ?? "na"}`}`;
    const subjectId =
      event.aggregateId && UUID_RE.test(event.aggregateId)
        ? event.aggregateId
        : null;

    // Idempotent run creation: a redelivered event hits the unique
    // (club_id, dedupe_key) index and is skipped.
    const inserted = await db.query<WorkflowRunRow>(
      `INSERT INTO autom_workflow_runs
         (club_id, title, rule_id, subject_id, status, dedupe_key,
          started_at)
       VALUES ($1, $2, $3, $4, 'running', $5, now())
       ON CONFLICT (club_id, dedupe_key) WHERE dedupe_key IS NOT NULL
       DO NOTHING
       RETURNING id, status`,
      [
        event.clubId,
        `Automation: ${rule.title}`,
        rule.id,
        subjectId,
        dedupeKey,
      ],
    );
    const run = (inserted.rows ?? [])[0];
    if (!run) continue; // already handled for this event
    result.runsCreated += 1;

    const needsApproval =
      definition.requiresApproval === true ||
      !isAutoExecutable(actionType) ||
      !isRegisteredAction(actionType);

    if (needsApproval) {
      // Park the run and raise a proposed action carrying the full
      // payload; a human decision executes or discards it.
      await db.query(
        `INSERT INTO autom_proposed_actions
           (club_id, title, run_id, action_type, payload)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          event.clubId,
          `Approve automation action: ${actionType ?? "unknown"} (${rule.title})`,
          run.id,
          actionType ?? null,
          JSON.stringify({
            // Params are resolved against the triggering event now,
            // so an approved action executes with concrete values
            // even though the event is long gone.
            action: {
              ...(definition.action ?? {}),
              params: resolveValue(
                definition.action?.params ?? {},
                event,
              ),
            },
            eventName: event.eventName,
            aggregateId: event.aggregateId ?? null,
          }),
        ],
      );
      await markRun(db, event.clubId, run.id, {
        status: "awaiting_approval",
      });
      result.awaitingApproval += 1;
      continue;
    }

    const outcome = await executeRunAction({
      db,
      clubId: event.clubId,
      runId: run.id,
      actionType,
      params: definition.action?.params,
      refs: { ruleId: rule.id, eventName: event.eventName },
      event,
    });
    if (outcome.ok) {
      result.executed += 1;
    } else {
      result.failed += 1;
    }
  }

  return result;
}
