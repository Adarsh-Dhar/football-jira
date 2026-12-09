import { randomUUID } from "node:crypto";

import {
  getDatabaseClient,
  withTransaction,
} from "../database/index.ts";
import type { SqlClient } from "../database/database.types.ts";
import {
  invalidSafeguardingCaseTransition,
  playerNotFound,
  safeguardingAccessDenied,
} from "../errors/index.ts";
import { HttpError } from "../errors/app-error.ts";
import { createSafeguardingEvent } from "../events/index.ts";
import { PlayerRepository } from "../repositories/player.repository.ts";
import {
  SafeguardingRepository,
  toAuditEntry,
  toSafeguardingAction,
  toSafeguardingCase,
  toSafeguardingReview,
} from "../repositories/safeguarding.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";

const CASE_CATEGORIES = [
  "abuse",
  "neglect",
  "bullying",
  "unsafe_practice",
  "welfare_concern",
  "other",
] as const;

const CASE_STATUSES = [
  "open",
  "assigned",
  "under_investigation",
  "referred",
  "resolved",
  "closed",
] as const;

const TERMINAL_STATUSES = ["resolved", "closed"];

/** Allowed status transitions for a safeguarding case. */
const TRANSITIONS: Record<string, readonly string[]> = {
  open: ["assigned", "under_investigation", "referred", "resolved", "closed"],
  assigned: ["under_investigation", "referred", "resolved", "closed"],
  under_investigation: ["referred", "resolved", "closed"],
  referred: ["under_investigation", "resolved", "closed"],
  resolved: ["closed", "under_investigation"],
  closed: [],
};

function domainEventMeta(
  clubId: string,
  actorId: string | undefined,
  caseId: string,
  correlationId?: string,
) {
  return {
    clubId,
    aggregateType: "safeguarding_case",
    aggregateId: caseId,
    correlationId: correlationId ?? randomUUID(),
    actorId,
  };
}

function caseReference(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = randomUUID().slice(0, 6).toUpperCase();
  return `SG-${stamp}-${rand}`;
}

export interface CaseListQuery {
  status?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export interface CreateReportInput {
  category: string;
  description: string;
  immediateRisk?: boolean;
  subjectPlayerId?: string;
  subjectStaffId?: string;
  occurredAt?: string;
}

export interface UpdateCaseInput {
  status?: string;
  notes?: string;
}

export interface RecordActionInput {
  action: string;
  notes?: string;
}

export interface RecordReviewInput {
  outcome: string;
  notes?: string;
}

export class SafeguardingService {
  private readonly cases: SafeguardingRepository;
  private readonly players: PlayerRepository;

  constructor(private readonly db: SqlClient) {
    this.cases = new SafeguardingRepository(db);
    this.players = new PlayerRepository(db);
  }

  async listCases(clubId: string, query: CaseListQuery) {
    const { rows, total } = await this.cases.listCases(clubId, {
      status: query.status,
      category: query.category,
      page: query.page ?? 1,
      limit: query.limit ?? 25,
    });

    return {
      data: rows.map(toSafeguardingCase),
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 25,
      },
    };
  }

  async getCase(clubId: string, caseId: string) {
    const row = await this.cases.findCaseById(clubId, caseId);
    if (!row) {
      throw new HttpError(404, "Safeguarding case not found", {
        code: "not_found",
        details: { caseId },
      });
    }

    const [actions, reviews] = await Promise.all([
      this.cases.listActions(clubId, caseId),
      this.cases.listReviews(clubId, caseId),
    ]);

    return {
      ...toSafeguardingCase(row),
      actions: actions.map(toSafeguardingAction),
      reviews: reviews.map(toSafeguardingReview),
    };
  }

  async createReport(
    clubId: string,
    actorId: string | undefined,
    input: CreateReportInput,
    correlationId?: string,
  ) {
    if (
      !CASE_CATEGORIES.includes(input.category as never)
    ) {
      throw new HttpError(
        400,
        `Unknown safeguarding category: ${input.category}`,
        { code: "validation_error" },
      );
    }
    if (input.subjectPlayerId) {
      const player = await this.players.findById(
        clubId,
        input.subjectPlayerId,
      );
      if (!player) {
        throw playerNotFound(input.subjectPlayerId);
      }
    }

    const safeguardingCase = await withTransaction(
      this.db,
      async (tx) => {
        const repo = new SafeguardingRepository(tx);
        const outbox = new EventOutboxWriter(tx);
        const row = await repo.createCase({
          clubId,
          caseReference: caseReference(),
          playerId: input.subjectPlayerId,
          reporterId: actorId,
          category: input.category,
          // immediateRisk escalates severity; the report
          // schema does not expose a severity field.
          severity: input.immediateRisk ? "high" : "medium",
          summary: input.description,
          immediateRisk: input.immediateRisk,
          subjectStaffId: input.subjectStaffId,
          occurredAt: input.occurredAt,
        });

        await repo.addAction({
          clubId,
          caseId: row.id,
          action: "report_submitted",
          notes: input.description,
          actorId,
        });

        await outbox.append(
          createSafeguardingEvent(
            "reportSubmitted",
            toSafeguardingCase(row),
            domainEventMeta(clubId, actorId, row.id, correlationId),
          ),
        );
        await outbox.append(
          createSafeguardingEvent(
            "caseCreated",
            toSafeguardingCase(row),
            domainEventMeta(clubId, actorId, row.id, correlationId),
          ),
        );
        return row;
      },
    );

    return toSafeguardingCase(safeguardingCase);
  }

  async assignCase(
    clubId: string,
    actorId: string | undefined,
    caseId: string,
    officerId: string,
    correlationId?: string,
  ) {
    const existing = await this.cases.findCaseById(clubId, caseId);
    if (!existing) {
      throw new HttpError(404, "Safeguarding case not found", {
        code: "not_found",
        details: { caseId },
      });
    }
    if (TERMINAL_STATUSES.includes(existing.status)) {
      throw invalidSafeguardingCaseTransition(
        existing.status,
        "assigned",
      );
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SafeguardingRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.updateCase(clubId, caseId, {
        assignedTo: officerId,
        status: "assigned",
      });
      if (!row) {
        throw new HttpError(404, "Safeguarding case not found", {
          code: "not_found",
          details: { caseId },
        });
      }

      await repo.addAction({
        clubId,
        caseId,
        action: "case_assigned",
        notes: `Assigned to ${officerId}`,
        actorId,
      });

      await outbox.append(
        createSafeguardingEvent(
          "caseAssigned",
          toSafeguardingCase(row),
          domainEventMeta(clubId, actorId, row.id, correlationId),
        ),
      );
      return row;
    });

    return toSafeguardingCase(updated);
  }

  async updateCase(
    clubId: string,
    actorId: string | undefined,
    caseId: string,
    input: UpdateCaseInput,
    correlationId?: string,
  ) {
    const existing = await this.cases.findCaseById(clubId, caseId);
    if (!existing) {
      throw new HttpError(404, "Safeguarding case not found", {
        code: "not_found",
        details: { caseId },
      });
    }

    if (input.status) {
      if (
        !CASE_STATUSES.includes(input.status as never)
      ) {
        throw new HttpError(
          400,
          `Unknown case status: ${input.status}`,
          { code: "validation_error" },
        );
      }
      const allowed = TRANSITIONS[existing.status] ?? [];
      if (!allowed.includes(input.status)) {
        throw invalidSafeguardingCaseTransition(
          existing.status,
          input.status,
        );
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new SafeguardingRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.updateCase(clubId, caseId, {
        status: input.status,
        notes: input.notes,
      });
      if (!row) {
        throw new HttpError(404, "Safeguarding case not found", {
          code: "not_found",
          details: { caseId },
        });
      }

      if (input.status && input.status !== existing.status) {
        await repo.addAction({
          clubId,
          caseId,
          action: `status_changed:${existing.status}->${input.status}`,
          notes: input.notes,
          actorId,
        });
        await outbox.append(
          createSafeguardingEvent(
            "caseStatusChanged",
            {
              caseId: row.id,
              from: existing.status,
              to: input.status,
            },
            domainEventMeta(clubId, actorId, row.id, correlationId),
          ),
        );
      }
      return row;
    });

    return toSafeguardingCase(updated);
  }

  async recordAction(
    clubId: string,
    actorId: string | undefined,
    caseId: string,
    input: RecordActionInput,
    correlationId?: string,
  ) {
    const existing = await this.cases.findCaseById(clubId, caseId);
    if (!existing) {
      throw new HttpError(404, "Safeguarding case not found", {
        code: "not_found",
        details: { caseId },
      });
    }

    const action = await withTransaction(this.db, async (tx) => {
      const repo = new SafeguardingRepository(tx);
      const row = await repo.addAction({
        clubId,
        caseId,
        action: input.action,
        notes: input.notes,
        actorId,
      });

      await new EventOutboxWriter(tx).append(
        createSafeguardingEvent(
          "caseStatusChanged",
          {
            caseId,
            action: input.action,
            actionId: row.id,
          },
          domainEventMeta(clubId, actorId, caseId, correlationId),
        ),
      );
      return row;
    });

    return toSafeguardingAction(action);
  }

  async recordReview(
    clubId: string,
    actorId: string | undefined,
    caseId: string,
    input: RecordReviewInput,
    correlationId?: string,
  ) {
    const existing = await this.cases.findCaseById(clubId, caseId);
    if (!existing) {
      throw new HttpError(404, "Safeguarding case not found", {
        code: "not_found",
        details: { caseId },
      });
    }
    if (!actorId) {
      throw safeguardingAccessDenied();
    }

    const review = await withTransaction(this.db, async (tx) => {
      const repo = new SafeguardingRepository(tx);
      const row = await repo.addReview({
        clubId,
        caseId,
        outcome: input.outcome,
        notes: input.notes,
        reviewerId: actorId,
      });

      await new EventOutboxWriter(tx).append(
        createSafeguardingEvent(
          "reviewRecorded",
          toSafeguardingReview(row),
          domainEventMeta(clubId, actorId, caseId, correlationId),
        ),
      );
      return row;
    });

    return toSafeguardingReview(review);
  }

  async getAuditHistory(clubId: string, caseId: string) {
    const existing = await this.cases.findCaseById(clubId, caseId);
    if (!existing) {
      throw new HttpError(404, "Safeguarding case not found", {
        code: "not_found",
        details: { caseId },
      });
    }

    const rows = await this.cases.listAuditHistory(clubId, caseId);
    return rows.map(toAuditEntry);
  }
}

export async function getSafeguardingService(): Promise<SafeguardingService> {
  return new SafeguardingService(await getDatabaseClient());
}
