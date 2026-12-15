import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CompetitionRulesRepository,
  toCompetitionRules,
} from "../repositories/competition-rules.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  competitionRulesNotFound,
  competitionRulesInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCompetitionRulesEvent, competitionRulesEventNames } from "../events/index.ts";
import {
  COMPETITION_RULES_STATUSES,
  COMPETITION_RULES_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import {
  acquireEligibilityClubLock,
  acquireEligibilityCompetitionLocks,
  resolveEligibilityCompetition,
} from "../../../shared/eligibility/matchday-eligibility.ts";

export interface CompetitionRulesListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateCompetitionRulesInput {
  competition: string;
  ruleKey: string;
  version: string;
  ruleData?: string;
}

export interface UpdateCompetitionRulesInput {
  competition?: string;
  ruleKey?: string;
  version?: string;
  ruleData?: string;
  status?: string;
}


export class CompetitionRulesService {
  private readonly repo: CompetitionRulesRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new CompetitionRulesRepository(db);
  }

  async list(clubId: string, query: CompetitionRulesListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !COMPETITION_RULES_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown competition-rules status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCompetitionRules), total, page, limit);
  }

  async get(clubId: string, competition_rulesId: string) {
    const row = await this.repo.findById(clubId, competition_rulesId);
    if (!row) {
      throw competitionRulesNotFound(competition_rulesId);
    }
    return toCompetitionRules(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCompetitionRulesInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new CompetitionRulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      // Competition rules change eligibility for EVERY player, so
      // they take the club-wide lock before any per-player write.
      // They also take the competition-scoped lock that selection
      // writers acquire BEFORE their per-player locks, so a rule
      // change can never commit between an eligibility evaluation
      // and a team-sheet write for the same competition.
      await acquireEligibilityClubLock(tx, clubId);
      const competition = await resolveEligibilityCompetition(tx, clubId, {
        competition: input.competition,
      });
      await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);
      const row = await repo.create({
        clubId,
        competition: input.competition,
        ruleKey: input.ruleKey,
        version: input.version,
        ruleData: input.ruleData,
      });

      await outbox.append(
        createCompetitionRulesEvent(
          "created",
          toCompetitionRules(row),
          domainEventMeta(clubId, actorId, "competition_rules", row.id, correlationId),
        ),
      );
      return row;
    });

    return toCompetitionRules(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    competition_rulesId: string,
    fields: UpdateCompetitionRulesInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, competition_rulesId);
    if (!existing) {
      throw competitionRulesNotFound(competition_rulesId);
    }

    if (fields.status !== undefined) {
      if (!COMPETITION_RULES_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown competition-rules status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          COMPETITION_RULES_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw competitionRulesInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CompetitionRulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityClubLock(tx, clubId);
      // Lock BOTH the old and (when renamed) the new competition
      // identity in one sorted batch - a rename must serialise
      // against selections in either competition.
      const competitions = await Promise.all(
        [existing.competition, fields.competition]
          .filter((c): c is string => typeof c === "string" && c.length > 0)
          .map((name) =>
            resolveEligibilityCompetition(tx, clubId, { competition: name }),
          ),
      );
      await acquireEligibilityCompetitionLocks(tx, clubId, competitions);

      const row = await repo.update(clubId, competition_rulesId, {
        competition: fields.competition,
        ruleKey: fields.ruleKey,
        version: fields.version,
        ruleData: fields.ruleData,
        status: fields.status,
      });
      if (!row) {
        throw competitionRulesNotFound(competition_rulesId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "competition_rules",
        competition_rulesId,
        correlationId,
      );
      const mapped = toCompetitionRules(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createCompetitionRulesEvent(
            fields.status as keyof typeof competitionRulesEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createCompetitionRulesEvent(
          "updated",
          { competition_rulesId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toCompetitionRules(updated);
  }
  /** approve -> active */
  async approve(
    clubId: string,
    actorId: string | undefined,
    competition_rulesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      competition_rulesId,
      "active",
      correlationId,
    );
  }
  /** reject -> active */
  async reject(
    clubId: string,
    actorId: string | undefined,
    competition_rulesId: string,
    correlationId?: string,
  ) {
    return this.transitionTo(
      clubId,
      actorId,
      competition_rulesId,
      "active",
      correlationId,
    );
  }
  private async transitionTo(
    clubId: string,
    actorId: string | undefined,
    competition_rulesId: string,
    targetStatus: string,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, competition_rulesId);
    if (!existing) {
      throw competitionRulesNotFound(competition_rulesId);
    }
    if (
      !isValidTransition(
        COMPETITION_RULES_STATUS_TRANSITIONS,
        existing.status,
        targetStatus,
      )
    ) {
      throw competitionRulesInvalidTransition({
        from: existing.status,
        to: targetStatus,
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CompetitionRulesRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityClubLock(tx, clubId);
      const competition = await resolveEligibilityCompetition(tx, clubId, {
        competition: existing.competition,
      });
      await acquireEligibilityCompetitionLocks(tx, clubId, [competition]);

      const row = await repo.update(clubId, competition_rulesId, {
        status: targetStatus,
      });
      if (!row) {
        throw competitionRulesNotFound(competition_rulesId);
      }

      await outbox.append(
        createCompetitionRulesEvent(
          targetStatus as keyof typeof competitionRulesEventNames,
          toCompetitionRules(row),
          domainEventMeta(
            clubId,
            actorId,
            "competition_rules",
            competition_rulesId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toCompetitionRules(updated);
  }

}

export async function getCompetitionRulesService(): Promise<CompetitionRulesService> {
  return new CompetitionRulesService(await getDatabaseClient());
}
