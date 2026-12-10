import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  EligibilityCheckRepository,
  toEligibilityCheck,
} from "../repositories/eligibility-check.repository.ts";
import {
  SuspensionRepository,
} from "../repositories/suspension.repository.ts";
import {
  InternalRestrictionRepository,
} from "../repositories/internal-restriction.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  eligibilityCheckNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createEligibilityCheckEvent } from "../events/index.ts";
import {
  ELIGIBILITY_CHECK_STATUSES,
  domainEventMeta,
  paginatedResult,
  todayIso,
  withinDateRange,
} from "../utils/index.ts";

export interface EligibilityCheckListQuery {
  fixtureId?: string;
  playerId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateEligibilityCheckInput {
  fixtureId: string;
  playerId: string;
  result?: string;
}

export interface UpdateEligibilityCheckInput {
  fixtureId?: string;
  playerId?: string;
  result?: string;
  status?: string;
}

export interface EligibilityVerdict {
  status: "eligible" | "ineligible" | "warning";
  reasons: string[];
}

/**
 * Competition eligibility before a fixture. The verdict is
 * computed from official suspensions (active => ineligible,
 * pending => warning) and approved club-internal
 * restrictions overlapping today (=> ineligible). The verdict
 * is published as elig.eligibility_check.completed so squad
 * selection modules can warn or block.
 */
export class EligibilityCheckService {
  private readonly checks: EligibilityCheckRepository;
  private readonly suspensions: SuspensionRepository;
  private readonly restrictions: InternalRestrictionRepository;

  constructor(private readonly db: SqlClient) {
    this.checks = new EligibilityCheckRepository(db);
    this.suspensions = new SuspensionRepository(db);
    this.restrictions = new InternalRestrictionRepository(db);
  }

  private assertStatus(status: string) {
    if (
      !ELIGIBILITY_CHECK_STATUSES.includes(
        status as (typeof ELIGIBILITY_CHECK_STATUSES)[number],
      )
    ) {
      throw invalidInput(`Unknown eligibility status: ${status}`);
    }
  }

  async list(clubId: string, query: EligibilityCheckListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status) {
      this.assertStatus(query.status);
    }

    const { rows, total } = await this.checks.list(clubId, {
      fixtureId: query.fixtureId,
      playerId: query.playerId,
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toEligibilityCheck), total, page, limit);
  }

  async get(clubId: string, checkId: string) {
    const row = await this.checks.findById(clubId, checkId);
    if (!row) {
      throw eligibilityCheckNotFound(checkId);
    }
    return toEligibilityCheck(row);
  }

  /** Compute the eligibility verdict for a player. */
  async evaluate(
    clubId: string,
    playerId: string,
  ): Promise<EligibilityVerdict> {
    const reasons: string[] = [];
    let status: EligibilityVerdict["status"] = "eligible";

    const activeSuspensions =
      await this.suspensions.listActiveForPlayer(clubId, playerId);
    for (const suspension of activeSuspensions) {
      status = "ineligible";
      reasons.push(
        `Active suspension ${suspension.id} (${suspension.competition}): ${suspension.reason}`,
      );
    }

    const today = todayIso();
    const restrictions =
      await this.restrictions.listActiveApprovedForPlayer(
        clubId,
        playerId,
      );
    for (const restriction of restrictions) {
      const startsOn =
        restriction.starts_on instanceof Date
          ? restriction.starts_on.toISOString().slice(0, 10)
          : restriction.starts_on
            ? String(restriction.starts_on).slice(0, 10)
            : null;
      const endsOn =
        restriction.ends_on instanceof Date
          ? restriction.ends_on.toISOString().slice(0, 10)
          : restriction.ends_on
            ? String(restriction.ends_on).slice(0, 10)
            : null;
      if (withinDateRange(today, startsOn, endsOn)) {
        status = "ineligible";
        reasons.push(
          `Internal restriction ${restriction.id} (${restriction.restriction_type})`,
        );
      }
    }

    if (status === "eligible") {
      const pendingSuspensions =
        await this.suspensions.listPendingForPlayer(clubId, playerId);
      if (pendingSuspensions.length > 0) {
        status = "warning";
        reasons.push(
          `${pendingSuspensions.length} pending suspension(s) under review`,
        );
      }
    }

    return { status, reasons };
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateEligibilityCheckInput,
    correlationId?: string,
  ) {
    // Unless the caller supplies an explicit result, the
    // verdict is computed from suspensions and restrictions.
    let status: string | undefined;
    let resultText = input.result;

    if (!resultText) {
      const verdict = await this.evaluate(clubId, input.playerId);
      status = verdict.status;
      resultText = JSON.stringify({
        status: verdict.status,
        reasons: verdict.reasons,
        evaluatedAt: new Date().toISOString(),
      });
    } else {
      status = "eligible";
    }

    const check = await withTransaction(this.db, async (tx) => {
      const repo = new EligibilityCheckRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        fixtureId: input.fixtureId,
        playerId: input.playerId,
        result: resultText,
        status,
      });

      const meta = domainEventMeta(
        clubId,
        actorId,
        "eligibility_check",
        row.id,
        correlationId,
      );
      await outbox.append(
        createEligibilityCheckEvent(
          "created",
          toEligibilityCheck(row),
          meta,
        ),
      );
      await outbox.append(
        createEligibilityCheckEvent(
          "completed",
          {
            checkId: row.id,
            fixtureId: row.fixture_id,
            playerId: row.player_id,
            status: row.status,
            verdict: resultText,
          },
          { ...meta, causationId: meta.correlationId },
        ),
      );
      return row;
    });

    return toEligibilityCheck(check);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    checkId: string,
    fields: UpdateEligibilityCheckInput,
    correlationId?: string,
  ) {
    const existing = await this.checks.findById(clubId, checkId);
    if (!existing) {
      throw eligibilityCheckNotFound(checkId);
    }

    // Result states (eligible/ineligible/warning) are
    // re-evaluable verdicts, not a one-way lifecycle, so any
    // documented status may be set directly.
    if (fields.status !== undefined) {
      this.assertStatus(fields.status);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new EligibilityCheckRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.update(clubId, checkId, {
        fixtureId: fields.fixtureId,
        playerId: fields.playerId,
        result: fields.result ?? undefined,
        status: fields.status,
      });
      if (!row) {
        throw eligibilityCheckNotFound(checkId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "eligibility_check",
        checkId,
        correlationId,
      );

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createEligibilityCheckEvent(
            "completed",
            {
              checkId,
              fixtureId: row.fixture_id,
              playerId: row.player_id,
              status: row.status,
              previousStatus: existing.status,
            },
            { ...meta, causationId: meta.correlationId },
          ),
        );
      }
      await outbox.append(
        createEligibilityCheckEvent(
          "updated",
          { checkId, changes: Object.keys(fields) },
          meta,
        ),
      );
      return row;
    });

    return toEligibilityCheck(updated);
  }
}

export async function getEligibilityCheckService(): Promise<EligibilityCheckService> {
  return new EligibilityCheckService(await getDatabaseClient());
}
