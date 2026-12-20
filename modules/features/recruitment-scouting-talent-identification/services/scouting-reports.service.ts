import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import {
  ScoutingReportsRepository,
  toScoutingReports,
} from "../repositories/scouting-reports.repository.ts";
import {
  EvaluationTemplatesRepository,
  toEvaluationAttribute,
} from "../repositories/evaluation-templates.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  accessDenied,
  invalidInput,
  scoutingReportsNotFound,
  scoutingReportsInvalidTransition,
} from "../errors/index.ts";
import { createScoutingReportsEvent, scoutingReportsEventNames } from "../events/index.ts";
import { Permission } from "../policies/permissions.ts";
import {
  SCOUTING_REPORTS_STATUSES,
  SCOUTING_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  evaluateAttributes,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";
import { ScoutingAssignmentsService } from "./scouting-assignments.service.ts";
import { ScoutAccountsRepository } from "../repositories/scout-accounts.repository.ts";

export interface ScoutingReportsListQuery {
  status?: string;
  targetId?: string;
  assignmentId?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface ScoutingReportRatingsInput {
  firstTouch?: number;
  passing?: number;
  dribbling?: number;
  finishing?: number;
  tacticalUnderstanding?: number;
  physical?: number;
  mental?: number;
  positionalSuitability?: number;
  potential?: number;
}

export interface ScoutingReportAttributeRatingInput {
  key: string;
  rating: number;
  comment?: string;
}

export interface CreateScoutingReportsInput extends ScoutingReportRatingsInput {
  title: string;
  targetId?: string;
  assignmentId?: string;
  templateId?: string;
  attributeRatings?: ScoutingReportAttributeRatingInput[];
  technical?: string;
  tactical?: string;
  summary?: string;
  strengths?: string;
  weaknesses?: string;
  matchEvidence?: string;
  recommendation?: string;
  confidence?: string;
}

export type UpdateScoutingReportsInput = CreateScoutingReportsInput;

const RATING_KEYS = [
  "firstTouch",
  "passing",
  "dribbling",
  "finishing",
  "tacticalUnderstanding",
  "physical",
  "mental",
  "positionalSuitability",
  "potential",
] as const;

function canManageReports(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  return hasPermission(
    caller.permissions ?? [],
    Permission.ScoutingReportsManage,
  );
}

/**
 * Read-side reviewer check: report managers AND recruitment
 * approvers (the recruitment director) see every scout's submitted
 * reports. Write checks keep using canManageReports so approvers
 * cannot edit or submit other people's reports.
 */
function canReviewReports(caller?: ScoutingCaller): boolean {
  if (!caller) return true;
  const permissions = caller.permissions ?? [];
  return (
    hasPermission(permissions, Permission.ScoutingReportsManage) ||
    hasPermission(permissions, Permission.ApprovalsApprove)
  );
}

/**
 * Row visibility for one report:
 * - unrestricted internal callers see everything
 * - reviewers (manage or approvals.approve permission) see submitted
 *   reports plus their own drafts
 * - everyone else sees only reports they authored
 */
function visibleToCaller(
  row: { status: string; author_id: string | null },
  caller?: ScoutingCaller,
): boolean {
  if (!caller) return true;
  if (canReviewReports(caller)) {
    return (
      row.status === "submitted" ||
      (caller.userId != null && row.author_id === caller.userId)
    );
  }
  return caller.userId != null && row.author_id === caller.userId;
}

/**
 * A report may only reference an assignment the caller owns (managers
 * of assignments excepted), and its player must match the
 * assignment's player. Without this a scout could close a colleague's
 * assignment by putting its id on their own report.
 */
async function assertAssignmentUsable(
  db: SqlClient,
  clubId: string,
  assignmentId: string,
  targetId: string | null | undefined,
  caller?: ScoutingCaller,
) {
  const result = await db.query<{
    id: string;
    scout_id: string | null;
    target_id: string | null;
  }>(
    `SELECT * FROM recruit_scouting_assignments
     WHERE club_id = $1 AND id = $2`,
    [clubId, assignmentId],
  );
  const assignment = result.rows[0];
  if (!assignment) {
    throw invalidInput("The assignment does not belong to this club");
  }
  if (!caller) return;

  const isAssignmentManager = hasPermission(
    caller.permissions ?? [],
    Permission.ScoutingAssignmentsManage,
  );
  if (!isAssignmentManager) {
    const account = caller.userId
      ? await new ScoutAccountsRepository(db).findByUser(clubId, caller.userId)
      : null;
    if (!account || assignment.scout_id !== account.staff_id) {
      throw accessDenied("This assignment is not assigned to you");
    }
  }
  if (
    targetId &&
    assignment.target_id &&
    assignment.target_id !== targetId
  ) {
    throw invalidInput(
      "The report's player does not match the assignment's player",
    );
  }
}

/** Only the author may edit a draft; a submitted report is locked. */
function assertEditable(
  row: { status: string; author_id: string | null },
  caller?: ScoutingCaller,
) {
  if (row.status !== "draft") {
    throw invalidInput("A submitted scouting report is locked");
  }
  if (!caller) return;
  const isAuthor =
    caller.userId != null && row.author_id === caller.userId;
  if (!isAuthor && !canManageReports(caller)) {
    throw accessDenied("Only the report author can edit this draft");
  }
}

interface ResolvedEvaluation {
  templateId: string;
  templateVersion: number;
  templatePositionKey: string;
  weightedScore: number | null;
  evaluationComplete: boolean;
  /** Rated attributes only - the immutable snapshot rows. */
  snapshot: {
    templateAttributeId?: string;
    attributeKey: string;
    attributeName: string;
    category: string;
    weight: number;
    rating: number;
    comment?: string;
  }[];
}

export class ScoutingReportsService {
  private readonly repo: ScoutingReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ScoutingReportsRepository(db);
  }

  /**
   * Resolve the evaluation template and score for a report.
   *
   * Template selection order: an explicit templateId wins; otherwise
   * the target's position picks the active positional template (with
   * the generic template as fallback). Returns null when the caller
   * supplied no evaluation input and there is nothing to preserve.
   */
  private async resolveEvaluation(
    db: SqlClient,
    clubId: string,
    input: {
      templateId?: string;
      targetId?: string | null;
      attributeRatings?: ScoutingReportAttributeRatingInput[];
      /** Existing snapshot ratings carried over on template change. */
      carryOverRatings?: {
        attribute_key: string;
        rating: number;
        comment: string | null;
      }[];
      /** Existing template kept when only ratings are resubmitted. */
      existingTemplateId?: string | null;
    },
  ): Promise<ResolvedEvaluation | null> {
    const templates = new EvaluationTemplatesRepository(db);

    let template = null;
    if (input.templateId) {
      template = await templates.findById(clubId, input.templateId);
      if (!template) {
        throw invalidInput("The evaluation template does not belong to this club");
      }
    } else if (input.targetId) {
      // Position-driven resolution: look up the target's position.
      const positionKey = await this.targetPositionKey(
        db,
        clubId,
        input.targetId,
      );
      template = await templates.resolveForPosition(clubId, positionKey);
    } else if (input.existingTemplateId) {
      template = await templates.findById(clubId, input.existingTemplateId);
    } else if (input.attributeRatings) {
      // Ratings without any template context evaluate against the
      // generic template so keys still validate.
      template = await templates.resolveForPosition(clubId, null);
    }

    if (!template) return null;

    const attributes = (await templates.listAttributes(clubId, template.id)).map(
      toEvaluationAttribute,
    );

    const ratingsInput =
      input.attributeRatings ??
      (input.carryOverRatings ?? []).map((r) => ({
        key: r.attribute_key,
        rating: r.rating,
        comment: r.comment ?? undefined,
      }));

    const evaluation = evaluateAttributes(attributes, ratingsInput);
    if (evaluation.unknownKeys.length > 0) {
      throw invalidInput(
        `Unknown evaluation attributes: ${evaluation.unknownKeys.join(", ")}`,
      );
    }

    const attributeIdByKey = new Map(
      (await templates.listAttributes(clubId, template.id)).map((a) => [
        a.attribute_key,
        a.id,
      ]),
    );

    return {
      templateId: template.id,
      templateVersion: template.version,
      templatePositionKey: template.position_key,
      weightedScore: evaluation.weightedScore,
      evaluationComplete: evaluation.complete,
      snapshot: evaluation.ratings
        .filter((r) => r.rating !== null)
        .map((r) => ({
          templateAttributeId: attributeIdByKey.get(r.key),
          attributeKey: r.key,
          attributeName: r.name,
          category: r.category,
          weight: r.weight,
          rating: r.rating as number,
          comment: r.comment,
        })),
    };
  }

  private async targetPositionKey(
    db: SqlClient,
    clubId: string,
    targetId: string,
  ): Promise<string | null> {
    const result = await db.query<{ position: string | null }>(
      `SELECT position FROM recruit_targets
       WHERE club_id = $1 AND id = $2`,
      [clubId, targetId],
    );
    return result.rows[0]?.position ?? null;
  }

  async list(
    clubId: string,
    query: ScoutingReportsListQuery,
    caller?: ScoutingCaller,
  ) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SCOUTING_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown scouting-reports status: ${query.status}`);
    }

    const viewer = caller
      ? { userId: caller.userId, canManage: canReviewReports(caller) }
      : undefined;

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      targetId: query.targetId,
      assignmentId: query.assignmentId,
      viewer,
      page,
      limit,
    });

    return paginatedResult(rows.map(toScoutingReports), total, page, limit);
  }

  async get(
    clubId: string,
    scouting_reportsId: string,
    caller?: ScoutingCaller,
  ) {
    const row = await this.repo.findById(clubId, scouting_reportsId);
    if (!row || !visibleToCaller(row, caller)) {
      throw scoutingReportsNotFound(scouting_reportsId);
    }
    const ratings = await this.repo.listAttributeRatings(clubId, [
      scouting_reportsId,
    ]);
    return {
      ...toScoutingReports(row),
      attributeRatings: ratings.map((r) => ({
        key: r.attribute_key,
        name: r.attribute_name,
        category: r.category,
        weight: Number(r.weight),
        rating: r.rating,
        comment: r.comment ?? undefined,
      })),
    };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateScoutingReportsInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    if (input.assignmentId) {
      await assertAssignmentUsable(
        this.db,
        clubId,
        input.assignmentId,
        input.targetId,
        caller,
      );
    }

    // Position-specific evaluation: an explicit template wins,
    // otherwise the target's position selects the active template.
    const evaluation = await this.resolveEvaluation(this.db, clubId, {
      templateId: input.templateId,
      targetId: input.targetId,
      attributeRatings: input.attributeRatings,
    });

    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        targetId: input.targetId,
        // The author is always the verified caller, never a
        // client-supplied value.
        authorId: actorId,
        assignmentId: input.assignmentId,
        technical: input.technical,
        tactical: input.tactical,
        summary: input.summary,
        firstTouch: input.firstTouch,
        passing: input.passing,
        dribbling: input.dribbling,
        finishing: input.finishing,
        tacticalUnderstanding: input.tacticalUnderstanding,
        physical: input.physical,
        mental: input.mental,
        positionalSuitability: input.positionalSuitability,
        potential: input.potential,
        strengths: input.strengths,
        weaknesses: input.weaknesses,
        matchEvidence: input.matchEvidence,
        recommendation: input.recommendation,
        confidence: input.confidence,
        templateId: evaluation?.templateId,
        templateVersion: evaluation?.templateVersion,
        templatePositionKey: evaluation?.templatePositionKey,
        weightedScore: evaluation?.weightedScore ?? null,
        evaluationComplete: evaluation?.evaluationComplete ?? false,
      });

      if (evaluation) {
        await repo.replaceAttributeRatings(clubId, row.id, evaluation.snapshot);
      }

      await outbox.append(
        createScoutingReportsEvent(
          "created",
          toScoutingReports(row),
          domainEventMeta(clubId, actorId, "scouting_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toScoutingReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    scouting_reportsId: string,
    fields: UpdateScoutingReportsInput,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    const existing = await this.repo.findById(clubId, scouting_reportsId);
    if (!existing || !visibleToCaller(existing, caller)) {
      throw scoutingReportsNotFound(scouting_reportsId);
    }
    assertEditable(existing, caller);

    const effectiveAssignmentId = fields.assignmentId ?? undefined;
    if (effectiveAssignmentId || fields.targetId) {
      const assignmentId =
        effectiveAssignmentId ?? existing.assignment_id ?? undefined;
      if (assignmentId) {
        await assertAssignmentUsable(
          this.db,
          clubId,
          assignmentId,
          fields.targetId ?? existing.target_id,
          caller,
        );
      }
    }

    // Evaluation inputs: templateId / attributeRatings / a target
    // change all re-resolve the template and recompute the weighted
    // score. When only the template changes, existing attribute
    // ratings carry over by key where the new template defines them.
    const evaluationRequested =
      fields.templateId !== undefined ||
      fields.attributeRatings !== undefined ||
      fields.targetId !== undefined;
    let evaluation: ResolvedEvaluation | null = null;
    if (evaluationRequested) {
      const carryOver =
        fields.attributeRatings === undefined &&
        (fields.templateId !== undefined || fields.targetId !== undefined)
          ? await this.repo.listAttributeRatings(clubId, [scouting_reportsId])
          : undefined;
      evaluation = await this.resolveEvaluation(this.db, clubId, {
        // A changed target re-resolves the template by position;
        // otherwise an explicit templateId or the report's current
        // template is kept.
        templateId: fields.templateId,
        targetId: fields.targetId,
        attributeRatings: fields.attributeRatings,
        carryOverRatings: carryOver?.map((r) => ({
          attribute_key: r.attribute_key,
          rating: r.rating,
          comment: r.comment,
        })),
        existingTemplateId: existing.template_id,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_reportsId, {
        title: fields.title,
        targetId: fields.targetId,
        assignmentId: fields.assignmentId,
        technical: fields.technical,
        tactical: fields.tactical,
        summary: fields.summary,
        firstTouch: fields.firstTouch,
        passing: fields.passing,
        dribbling: fields.dribbling,
        finishing: fields.finishing,
        tacticalUnderstanding: fields.tacticalUnderstanding,
        physical: fields.physical,
        mental: fields.mental,
        positionalSuitability: fields.positionalSuitability,
        potential: fields.potential,
        strengths: fields.strengths,
        weaknesses: fields.weaknesses,
        matchEvidence: fields.matchEvidence,
        recommendation: fields.recommendation,
        confidence: fields.confidence,
        ...(evaluation
          ? {
              templateId: evaluation.templateId,
              templateVersion: evaluation.templateVersion,
              templatePositionKey: evaluation.templatePositionKey,
              weightedScore: evaluation.weightedScore,
              evaluationComplete: evaluation.evaluationComplete,
            }
          : {}),
      });
      if (!row) {
        throw scoutingReportsNotFound(scouting_reportsId);
      }

      if (evaluation) {
        await repo.replaceAttributeRatings(
          clubId,
          scouting_reportsId,
          evaluation.snapshot,
        );
      }

      await outbox.append(
        createScoutingReportsEvent(
          "updated",
          { scouting_reportsId, changes: Object.keys(fields) },
          domainEventMeta(
            clubId,
            actorId,
            "scouting_reports",
            scouting_reportsId,
            correlationId,
          ),
        ),
      );

      return row;
    });

    return toScoutingReports(updated);
  }

  /**
   * Submit a draft for review. Requires a player (target), a
   * summary, a recommendation, a confidence level and at least one
   * rating. The report locks on submit, and a linked assignment is
   * completed inside the same transaction.
   */
  async submit(
    clubId: string,
    actorId: string | undefined,
    scouting_reportsId: string,
    correlationId?: string,
    caller?: ScoutingCaller,
  ) {
    const existing = await this.repo.findById(clubId, scouting_reportsId);
    if (!existing || !visibleToCaller(existing, caller)) {
      throw scoutingReportsNotFound(scouting_reportsId);
    }

    const isAuthor =
      caller?.userId != null && existing.author_id === caller.userId;
    if (!isAuthor && caller && !canManageReports(caller)) {
      throw accessDenied("Only the report author can submit this report");
    }

    if (existing.status !== "draft") {
      throw invalidInput("Only a draft scouting report can be submitted");
    }

    const missing: string[] = [];
    if (!existing.target_id) missing.push("player");
    if (!existing.summary?.trim()) missing.push("summary");
    if (!existing.recommendation?.trim()) missing.push("recommendation");
    if (!existing.confidence) missing.push("confidence");
    const hasRating = RATING_KEYS.some(
      (key) =>
        (existing as unknown as Record<string, unknown>)[
          key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
        ] != null,
    );
    const attributeRows = existing.template_id
      ? await this.repo.listAttributeRatings(clubId, [scouting_reportsId])
      : [];
    const hasAttributeRating = attributeRows.length > 0;
    if (!hasRating && !hasAttributeRating) missing.push("at least one rating");
    // A templated evaluation must have every required attribute
    // rated before it can be submitted; incomplete drafts stay
    // editable.
    if (existing.template_id && !existing.evaluation_complete) {
      missing.push("all required evaluation attributes");
    }
    if (missing.length > 0) {
      throw invalidInput(
        `Cannot submit the scouting report: missing ${missing.join(", ")}`,
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ScoutingReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, scouting_reportsId, {
        status: "submitted",
        submittedAt: new Date().toISOString(),
      });
      if (!row) {
        throw scoutingReportsNotFound(scouting_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "scouting_reports",
        scouting_reportsId,
        correlationId,
      );

      await outbox.append(
        createScoutingReportsEvent(
          "submitted",
          toScoutingReports(row),
          { ...meta, causationId: meta.correlationId },
        ),
      );

      // A report filed against an assignment closes that
      // assignment in the same transaction.
      if (row.assignment_id) {
        const assignments = new ScoutingAssignmentsService(tx);
        await assignments.completeInTransaction(
          tx,
          clubId,
          row.assignment_id,
          actorId,
          correlationId,
        );
      }

      return row;
    });

    return toScoutingReports(updated);
  }

}

export async function getScoutingReportsService(): Promise<ScoutingReportsService> {
  return new ScoutingReportsService(await getDatabaseClient());
}
