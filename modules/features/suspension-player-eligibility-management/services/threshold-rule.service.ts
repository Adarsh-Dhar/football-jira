import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ThresholdRuleRepository,
  toThresholdRule,
} from "../repositories/threshold-rule.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  thresholdRuleNotFound,
  thresholdRuleInvalidTransition,
  thresholdRuleVersionConflict,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createThresholdRuleEvent } from "../events/index.ts";
import {
  THRESHOLD_RULE_STATUSES,
  THRESHOLD_RULE_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ThresholdRuleListQuery {
  competition?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateThresholdRuleInput {
  competition: string;
  ruleVersion: string;
  yellowThreshold?: number;
  banMatches?: number;
}

export interface UpdateThresholdRuleInput {
  competition?: string;
  ruleVersion?: string;
  yellowThreshold?: number;
  banMatches?: number;
}

export class ThresholdRuleService {
  private readonly rules: ThresholdRuleRepository;

  constructor(private readonly db: SqlClient) {
    this.rules = new ThresholdRuleRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !THRESHOLD_RULE_STATUSES.includes(
        status as (typeof THRESHOLD_RULE_STATUSES)[number],
      )
    ) {
      throw invalidInput(`Unknown threshold rule status: ${status}`);
    }
  }

  async list(clubId: string, query: ThresholdRuleListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      this.assertStatus(query.status);
    }

    const { rows, total } = await this.rules.list(clubId, {
      competition: query.competition,
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toThresholdRule), total, page, limit);
  }

  async get(clubId: string, ruleId: string) {
    const row = await this.rules.findById(clubId, ruleId);
    if (!row) {
      throw thresholdRuleNotFound(ruleId);
    }
    return toThresholdRule(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateThresholdRuleInput,
    correlationId?: string,
  ) {
    // Rule versions are unique per competition while the rule
    // is still in play (draft or active).
    const existing = await this.rules.findByVersion(
      clubId,
      input.competition,
      input.ruleVersion,
    );
    if (
      existing &&
      (existing.status === "draft" || existing.status === "active")
    ) {
      throw thresholdRuleVersionConflict({
        competition: input.competition,
        ruleVersion: input.ruleVersion,
      });
    }

    const rule = await withTransaction(this.db, async (tx) => {
      const repo = new ThresholdRuleRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        competition: input.competition,
        ruleVersion: input.ruleVersion,
        yellowThreshold: input.yellowThreshold,
        banMatches: input.banMatches,
        status: "draft",
      });

      await outbox.append(
        createThresholdRuleEvent(
          "created",
          toThresholdRule(row),
          domainEventMeta(
            clubId,
            actorId,
            "threshold_rule",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toThresholdRule(rule);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
    fields: UpdateThresholdRuleInput,
    correlationId?: string,
  ) {
    const existing = await this.rules.findById(clubId, ruleId);
    if (!existing) {
      throw thresholdRuleNotFound(ruleId);
    }

    // Only draft rules may be edited; active/superseded/rejected
    // rule sets are immutable history.
    if (existing.status !== "draft") {
      throw thresholdRuleInvalidTransition({
        reason: `Threshold rule is ${existing.status}`,
      });
    }

    if (fields.competition || fields.ruleVersion) {
      const competition = fields.competition ?? existing.competition;
      const ruleVersion =
        fields.ruleVersion ?? existing.rule_version;
      const clash = await this.rules.findByVersion(
        clubId,
        competition,
        ruleVersion,
      );
      if (clash && clash.id !== ruleId) {
        throw thresholdRuleVersionConflict({
          competition,
          ruleVersion,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ThresholdRuleRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, ruleId, {
        competition: fields.competition,
        ruleVersion: fields.ruleVersion,
        yellowThreshold: fields.yellowThreshold,
        banMatches: fields.banMatches,
      });
      if (!row) {
        throw thresholdRuleNotFound(ruleId);
      }

      await outbox.append(
        createThresholdRuleEvent(
          "updated",
          {
            ruleId,
            changes: Object.keys(fields),
          },
          domainEventMeta(
            clubId,
            actorId,
            "threshold_rule",
            ruleId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toThresholdRule(updated);
  }

  /**
   * Approve a draft rule: it becomes the single active rule
   * set for its competition and every previously active rule
   * for that competition is superseded in the same
   * transaction.
   */
  async approve(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
    correlationId?: string,
  ) {
    const existing = await this.rules.findById(clubId, ruleId);
    if (!existing) {
      throw thresholdRuleNotFound(ruleId);
    }
    if (
      !isValidTransition(
        THRESHOLD_RULE_STATUS_TRANSITIONS,
        existing.status,
        "active",
      )
    ) {
      throw thresholdRuleInvalidTransition({
        from: existing.status,
        to: "active",
      });
    }

    const rule = await withTransaction(this.db, async (tx) => {
      const repo = new ThresholdRuleRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      // Supersede every other active rule for this competition.
      const activeRules = await repo.listActiveForCompetition(
        clubId,
        existing.competition,
      );
      for (const other of activeRules) {
        if (other.id === ruleId) {
          continue;
        }
        const superseded = await repo.update(clubId, other.id, {
          status: "superseded",
        });
        if (superseded) {
          await outbox.append(
            createThresholdRuleEvent(
              "superseded",
              toThresholdRule(superseded),
              {
                ...domainEventMeta(
                  clubId,
                  actorId,
                  "threshold_rule",
                  other.id,
                  correlationId,
                ),
                causationId: correlationId,
              },
            ),
          );
        }
      }

      const row = await repo.update(clubId, ruleId, {
        status: "active",
      });
      if (!row) {
        throw thresholdRuleNotFound(ruleId);
      }

      await outbox.append(
        createThresholdRuleEvent(
          "approved",
          toThresholdRule(row),
          domainEventMeta(
            clubId,
            actorId,
            "threshold_rule",
            ruleId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toThresholdRule(rule);
  }

  async reject(
    clubId: string,
    actorId: string | undefined,
    ruleId: string,
    correlationId?: string,
  ) {
    const existing = await this.rules.findById(clubId, ruleId);
    if (!existing) {
      throw thresholdRuleNotFound(ruleId);
    }
    if (
      !isValidTransition(
        THRESHOLD_RULE_STATUS_TRANSITIONS,
        existing.status,
        "rejected",
      )
    ) {
      throw thresholdRuleInvalidTransition({
        from: existing.status,
        to: "rejected",
      });
    }

    const rule = await withTransaction(this.db, async (tx) => {
      const repo = new ThresholdRuleRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, ruleId, {
        status: "rejected",
      });
      if (!row) {
        throw thresholdRuleNotFound(ruleId);
      }

      await outbox.append(
        createThresholdRuleEvent(
          "rejected",
          toThresholdRule(row),
          domainEventMeta(
            clubId,
            actorId,
            "threshold_rule",
            ruleId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toThresholdRule(rule);
  }
}

export async function getThresholdRuleService(): Promise<ThresholdRuleService> {
  return new ThresholdRuleService(await getDatabaseClient());
}
