import { randomUUID } from "node:crypto";

import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ActionPlanRepository,
  AffectedModuleRepository,
  AssessmentRepository,
  ChangeEventRepository,
  RuleRepository,
  WorkflowRunRepository,
  WorkflowTemplateRepository,
} from "../repositories/index.ts";
import type {
  ChangeEventRow,
  ImpactRuleRow,
} from "../repositories/index.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  createActionPlanEvent,
  createAssessmentEvent,
  createAffectedModuleEvent,
  createRuleEvent,
  createWorkflowRunEvent,
} from "../events/index.ts";
import type { WorkflowStep } from "../types/index.ts";
import { orderedSteps } from "../utils/index.ts";

function eventMeta(
  clubId: string,
  actorId: string | undefined,
  aggregateType: string,
  aggregateId: string,
) {
  return {
    clubId,
    aggregateType,
    aggregateId,
    correlationId: randomUUID(),
    actorId,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : undefined;
}

/**
 * The rescheduled kickoff carried on a fixture change event
 * (details.newKickoff). Returns null when the event has no new
 * fixture date - postponements without a replacement land here.
 */
export function newKickoffFromDetails(
  details: unknown,
): Date | null {
  const record = asRecord(details);
  const raw = record.newKickoff;
  if (typeof raw !== "string" || !raw.trim()) {
    return null;
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Due date for an action that must be completed `days` before
 * kickoff. Never lands in the past: an already-imminent fixture
 * produces a same-day deadline rather than an instantly-overdue
 * one.
 */
export function dueDateBeforeKickoff(
  kickoff: Date,
  days: number,
): string {
  const due = new Date(kickoff.getTime() - days * 86_400_000);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const effective = due < today ? today : due;
  return effective.toISOString().slice(0, 10);
}

/**
 * Rule condition evaluation. `condition` is a flat object whose
 * keys are matched against the change-event context; every
 * entry must be equal (string comparison, case-insensitive).
 * An empty condition matches everything.
 */
export function conditionMatches(
  condition: unknown,
  context: Record<string, string>,
): boolean {
  const entries = Object.entries(asRecord(condition));
  if (entries.length === 0) {
    return true;
  }

  return entries.every(([key, expected]) => {
    const actual = context[key];
    if (actual === undefined) {
      return false;
    }
    return (
      String(actual).toLowerCase() ===
      String(expected).toLowerCase()
    );
  });
}

/**
 * Engine that reacts to a persisted change event: evaluates
 * active impact rules and fires their actions (assessment,
 * affected-module records, action plans) plus any active
 * workflow templates triggered by the change type.
 */
export class ImpactEngineService {
  private readonly rules: RuleRepository;
  private readonly events: ChangeEventRepository;
  private readonly assessments: AssessmentRepository;
  private readonly affectedModules: AffectedModuleRepository;
  private readonly actionPlans: ActionPlanRepository;
  private readonly templates: WorkflowTemplateRepository;
  private readonly runs: WorkflowRunRepository;
  private readonly outbox: EventOutboxWriter;

  constructor(private readonly db: SqlClient) {
    this.rules = new RuleRepository(db);
    this.events = new ChangeEventRepository(db);
    this.assessments = new AssessmentRepository(db);
    this.affectedModules = new AffectedModuleRepository(db);
    this.actionPlans = new ActionPlanRepository(db);
    this.templates = new WorkflowTemplateRepository(db);
    this.runs = new WorkflowRunRepository(db);
    this.outbox = new EventOutboxWriter(db);
  }

  /** Mirrors ActionPlanService.APPROVAL_LOCK_TTL_MS: a Jira
   * approval reservation is live for ten minutes. */
  private approvalLockFresh(row: {
    jira_approval_started_at?: string | Date | null;
  }): boolean {
    if (!row.jira_approval_started_at) return false;
    const started = new Date(row.jira_approval_started_at).getTime();
    if (Number.isNaN(started)) return false;
    return Date.now() - started < 10 * 60 * 1000;
  }

  private eventContext(event: ChangeEventRow) {
    return {
      changeType: event.change_type,
      sourceModule: event.source_module,
      title: event.title,
    };
  }

  /**
   * Reconcile repeated fixture changes: when a NEW change event
   * for the same source entity (e.g. a fixture) produces follow-up
   * action plans, every still-unresolved plan generated by EARLIER
   * events for that entity is superseded (cancelled). Without this
   * a postponement followed by a reschedule would leave the old
   * "waiting" plans open forever alongside the new ones.
   * Plans that already reached a terminal state are untouched.
   */
  private async supersedePriorEntityPlans(
    clubId: string,
    event: ChangeEventRow,
    actorId?: string,
  ): Promise<number> {
    if (!event.source_entity_id || !event.source_module) {
      return 0;
    }

    const { rows: siblings } = await this.events.list(clubId, {
      sourceModule: event.source_module,
      sourceEntityId: event.source_entity_id,
      page: 1,
      limit: 100,
    });
    const priorEventIds = siblings
      .filter((sibling) => sibling.id !== event.id)
      .map((sibling) => sibling.id);
    if (!priorEventIds.length) {
      return 0;
    }

    let cancelled = 0;
    for (const priorEventId of priorEventIds) {
      const { rows: assessments } = await this.assessments.list(
        clubId,
        { changeEventId: priorEventId, page: 1, limit: 100 },
      );
      for (const assessment of assessments) {
        for (const status of [
          "open",
          "in_progress",
          "waiting",
        ] as const) {
          const { rows: plans } = await this.actionPlans.list(
            clubId,
            {
              assessmentId: assessment.id,
              status,
              page: 1,
              limit: 100,
            },
          );
          for (const plan of plans) {
            // A plan already tracked as a Jira issue represents
            // committed operational work - leave it for humans to
            // close rather than silently cancelling tracked work.
            if (plan.jira_issue_key) {
              continue;
            }
            // A plan with a LIVE Jira-approval reservation is
            // mid-flight: an approver is creating the issue right
            // now. Cancelling it would orphan that Jira issue, so
            // reconciliation leaves it alone (stale locks expire
            // after the approval TTL and can be superseded then).
            if (this.approvalLockFresh(plan)) {
              continue;
            }
            const updated = await this.actionPlans.update(
              clubId,
              plan.id,
              { status: "cancelled" },
            );
            if (!updated) {
              continue;
            }
            cancelled += 1;
            await this.outbox.append(
              createActionPlanEvent(
                "cancelled",
                {
                  actionPlanId: plan.id,
                  assessmentId: assessment.id,
                  title: plan.title,
                  status: "cancelled",
                  supersededByChangeEventId: event.id,
                },
                eventMeta(
                  clubId,
                  actorId,
                  "action_plan",
                  plan.id,
                ),
              ),
            );
          }
        }
      }
    }
    return cancelled;
  }

  /**
   * Evaluate all active rules for the event's change type and
   * apply their actions. Returns the ids of artefacts created.
   */
  async evaluateRules(
    clubId: string,
    event: ChangeEventRow,
    actorId?: string,
  ): Promise<{
    matchedRules: string[];
    assessmentIds: string[];
    actionPlanIds: string[];
    runIds: string[];
  }> {
    const matchedRules: string[] = [];
    const assessmentIds: string[] = [];
    const actionPlanIds: string[] = [];
    const runIds: string[] = [];

    const candidates = await this.rules.listActiveForTrigger(
      clubId,
      event.change_type,
    );

    const context = this.eventContext(event);

    for (const rule of candidates) {
      if (!conditionMatches(rule.condition, context)) {
        continue;
      }

      matchedRules.push(rule.id);
      await this.outbox.append(
        createRuleEvent(
          "matched",
          {
            ruleId: rule.id,
            ruleName: rule.name,
            changeEventId: event.id,
            changeType: event.change_type,
          },
          eventMeta(clubId, actorId, "rule", rule.id),
        ),
      );

      const actions = asRecord(rule.actions);

      // Action: create an impact assessment for the event.
      if (actions.createAssessment === true) {
        const assessment = await this.assessments.create({
          clubId,
          changeEventId: event.id,
          summary:
            asString(actions.summary) ??
            `Auto-assessment for ${event.title}`,
          severity: asString(actions.severity),
        });
        assessmentIds.push(assessment.id);

        await this.outbox.append(
          createAssessmentEvent(
            "created",
            {
              assessmentId: assessment.id,
              changeEventId: event.id,
              ruleId: rule.id,
              severity: assessment.severity ?? undefined,
            },
            eventMeta(clubId, actorId, "assessment", assessment.id),
          ),
        );

        // Optional affected-module declarations.
        for (const module of asArray(actions.affectedModules)) {
          const spec = asRecord(module);
          const moduleKey = asString(spec.moduleKey);
          if (!moduleKey) {
            continue;
          }
          const affected =
            await this.affectedModules.create({
              clubId,
              assessmentId: assessment.id,
              moduleKey,
              impactDescription: asString(
                spec.impactDescription,
              ),
              requiredAction: asString(spec.requiredAction),
            });
          await this.outbox.append(
            createAffectedModuleEvent(
              "created",
              {
                moduleId: affected.id,
                assessmentId: assessment.id,
                moduleKey,
                ruleId: rule.id,
              },
              eventMeta(
                clubId,
                actorId,
                "affected_module",
                affected.id,
              ),
            ),
          );
        }

        // Optional follow-up action plans. Deadlines are anchored
        // to the NEW kickoff carried in the change-event details
        // (daysBeforeKickoff lead time); a plan that needs a fixture
        // date the event does not carry yet - e.g. a postponement
        // with no replacement - is parked in "waiting" instead of
        // inventing a deadline.
        const kickoffAt = newKickoffFromDetails(event.details);
        // Reconciliation runs once per evaluation, just before the
        // first new plan is written: earlier unresolved plans for
        // the same fixture are superseded so the Action Queue only
        // ever shows work for the LATEST change.
        let reconciled = false;
        for (const plan of asArray(actions.actionPlans)) {
          const spec = asRecord(plan);
          const title = asString(spec.title);
          if (!title) {
            continue;
          }
          if (!reconciled) {
            reconciled = true;
            await this.supersedePriorEntityPlans(
              clubId,
              event,
              actorId,
            );
          }
          const daysBeforeKickoff =
            typeof spec.daysBeforeKickoff === "number"
              ? spec.daysBeforeKickoff
              : undefined;
          const dueInDays =
            typeof spec.dueInDays === "number"
              ? spec.dueInDays
              : undefined;
          const departmentKey = asString(spec.departmentKey);

          let dueOn: string | undefined;
          let status: "waiting" | undefined;
          if (daysBeforeKickoff !== undefined) {
            if (kickoffAt) {
              dueOn = dueDateBeforeKickoff(kickoffAt, daysBeforeKickoff);
            } else {
              // No new fixture date yet: park the plan instead of
              // guessing a deadline.
              status = "waiting";
            }
          } else if (dueInDays !== undefined) {
            dueOn = new Date(Date.now() + dueInDays * 86_400_000)
              .toISOString()
              .slice(0, 10);
          }

          const actionPlan = await this.actionPlans.create({
            clubId,
            assessmentId: assessment.id,
            title,
            departmentKey,
            dueOn,
          });
          if (status) {
            const parked = await this.actionPlans.update(
              clubId,
              actionPlan.id,
              { status },
            );
            if (parked) {
              Object.assign(actionPlan, parked);
            }
          }
          actionPlanIds.push(actionPlan.id);
          await this.outbox.append(
            createActionPlanEvent(
              "created",
              {
                actionPlanId: actionPlan.id,
                assessmentId: assessment.id,
                ruleId: rule.id,
                title,
              },
              eventMeta(
                clubId,
                actorId,
                "action_plan",
                actionPlan.id,
              ),
            ),
          );
        }
      }
    }

    // Start active workflow templates triggered by this change.
    const templates = await this.templates.listActiveForTrigger(
      clubId,
      event.change_type,
    );

    for (const template of templates) {
      const run = await this.runs.create({
        clubId,
        templateId: template.id,
        subjectRef: `change-event:${event.id}`,
        startedAt: new Date().toISOString(),
      });
      runIds.push(run.id);

      await this.outbox.append(
        createWorkflowRunEvent(
          "started",
          {
            runId: run.id,
            templateId: template.id,
            templateName: template.name,
            changeEventId: event.id,
            steps: orderedSteps(
              (Array.isArray(template.steps)
                ? template.steps
                : []) as WorkflowStep[],
            ).length,
          },
          eventMeta(clubId, actorId, "workflow_run", run.id),
        ),
      );
    }

    return { matchedRules, assessmentIds, actionPlanIds, runIds };
  }

  /** Rules that would match, without applying actions. */
  async previewRules(
    clubId: string,
    event: ChangeEventRow,
  ): Promise<ImpactRuleRow[]> {
    const candidates = await this.rules.listActiveForTrigger(
      clubId,
      event.change_type,
    );
    const context = this.eventContext(event);
    return candidates.filter((rule) =>
      conditionMatches(rule.condition, context),
    );
  }
}
