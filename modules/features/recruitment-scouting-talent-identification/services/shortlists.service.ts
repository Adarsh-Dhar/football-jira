import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  ShortlistsRepository,
  toShortlists,
} from "../repositories/shortlists.repository.ts";
import {
  ShortlistTargetsRepository,
  toShortlistTarget,
} from "../repositories/shortlist-targets.repository.ts";
import { TargetsRepository } from "../repositories/targets.repository.ts";
import { hasPermission } from "../../../shared/permissions/index.ts";
import { Permission } from "../policies/permissions.ts";
import type { ScoutingCaller } from "./scouting-assignments.service.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  shortlistsNotFound,
  shortlistsInvalidTransition,
  shortlistsClosed,
  shortlistTargetNotFound,
  targetsNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createShortlistsEvent, shortlistsEventNames } from "../events/index.ts";
import {
  SHORTLISTS_STATUSES,
  SHORTLISTS_STATUS_TRANSITIONS,
  COMPARISON_RATINGS,
  buildComparison,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface ShortlistsListQuery {
  status?: string;
  position?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateShortlistsInput {
  title: string;
  position?: string;
  requirements?: string;
}

export interface UpdateShortlistsInput {
  title?: string;
  position?: string;
  requirements?: string;
  status?: string;
}


export class ShortlistsService {
  private readonly repo: ShortlistsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new ShortlistsRepository(db);
  }

  async list(clubId: string, query: ShortlistsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !SHORTLISTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown shortlists status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      position: query.position,
      page,
      limit,
    });

    return paginatedResult(rows.map(toShortlists), total, page, limit);
  }

  async get(clubId: string, shortlistsId: string) {
    const row = await this.repo.findById(clubId, shortlistsId);
    if (!row) {
      throw shortlistsNotFound(shortlistsId);
    }
    return toShortlists(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateShortlistsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new ShortlistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        position: input.position,
        requirements: input.requirements,
      });

      await outbox.append(
        createShortlistsEvent(
          "created",
          toShortlists(row),
          domainEventMeta(clubId, actorId, "shortlists", row.id, correlationId),
        ),
      );
      return row;
    });

    return toShortlists(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    shortlistsId: string,
    fields: UpdateShortlistsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, shortlistsId);
    if (!existing) {
      throw shortlistsNotFound(shortlistsId);
    }

    if (fields.status !== undefined) {
      if (!SHORTLISTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown shortlists status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          SHORTLISTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw shortlistsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new ShortlistsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, shortlistsId, {
        title: fields.title,
        position: fields.position,
        requirements: fields.requirements,
        status: fields.status,
      });
      if (!row) {
        throw shortlistsNotFound(shortlistsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "shortlists",
        shortlistsId,
        correlationId,
      );
      const mapped = toShortlists(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createShortlistsEvent(
            fields.status as keyof typeof shortlistsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createShortlistsEvent(
          "updated",
          { shortlistsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toShortlists(updated);
  }

  // ------------------------------------------------- membership --

  /** Members of a shortlist, optionally narrowed to one position. */
  async listTargets(
    clubId: string,
    shortlistId: string,
    options: { position?: string } = {},
  ) {
    await this.get(clubId, shortlistId);
    const rows = await new ShortlistTargetsRepository(this.db).listMembers(
      clubId,
      shortlistId,
      options,
    );
    return { data: rows.map(toShortlistTarget), meta: { total: rows.length } };
  }

  /**
   * Adds a player to an OPEN shortlist. Adding a player that is
   * already a member is a no-op that returns the existing membership
   * (`created: false`), so retries and double-clicks are safe.
   */
  async addTarget(
    clubId: string,
    actorId: string | undefined,
    shortlistId: string,
    input: { targetId: string; note?: string },
    correlationId?: string,
  ) {
    const shortlist = await this.repo.findById(clubId, shortlistId);
    if (!shortlist) throw shortlistsNotFound(shortlistId);
    if (shortlist.status !== "open") throw shortlistsClosed(shortlistId);

    const target = await new TargetsRepository(this.db).findById(
      clubId,
      input.targetId,
    );
    if (!target) throw targetsNotFound(input.targetId);

    const created = await withTransaction(this.db, async (tx) => {
      const repo = new ShortlistTargetsRepository(tx);
      const inserted = await repo.add({
        clubId,
        shortlistId,
        targetId: input.targetId,
        addedBy: actorId,
        note: input.note,
      });
      if (!inserted) return false;
      await new EventOutboxWriter(tx).append(
        createShortlistsEvent(
          "targetAdded",
          { shortlistId, targetId: input.targetId },
          domainEventMeta(clubId, actorId, "shortlists", shortlistId, correlationId),
        ),
      );
      return true;
    });

    const member = await new ShortlistTargetsRepository(this.db).findMember(
      clubId,
      shortlistId,
      input.targetId,
    );
    if (!member) throw shortlistTargetNotFound(shortlistId, input.targetId);
    return { created, record: toShortlistTarget(member) };
  }

  /** Removes a player from an OPEN shortlist. */
  async removeTarget(
    clubId: string,
    actorId: string | undefined,
    shortlistId: string,
    targetId: string,
    correlationId?: string,
  ) {
    const shortlist = await this.repo.findById(clubId, shortlistId);
    if (!shortlist) throw shortlistsNotFound(shortlistId);
    if (shortlist.status !== "open") throw shortlistsClosed(shortlistId);

    await withTransaction(this.db, async (tx) => {
      const removed = await new ShortlistTargetsRepository(tx).remove(
        clubId,
        shortlistId,
        targetId,
      );
      if (!removed) throw shortlistTargetNotFound(shortlistId, targetId);
      await new EventOutboxWriter(tx).append(
        createShortlistsEvent(
          "targetRemoved",
          { shortlistId, targetId },
          domainEventMeta(clubId, actorId, "shortlists", shortlistId, correlationId),
        ),
      );
    });
  }

  // -------------------------------------------------- comparison --

  /**
   * Compares shortlist members using their SUBMITTED scouting
   * reports. Ratings, averages, recommendations and disagreements
   * all come from those reports; nothing is entered by hand.
   *
   * Report visibility mirrors the Reports screen: reviewers (report
   * manage permission) see every scout's submitted reports, anyone
   * else only their own. An internal caller (no `caller`) sees all.
   */
  async compare(
    clubId: string,
    shortlistId: string,
    requestedTargetIds: readonly string[] | undefined,
    caller?: ScoutingCaller,
  ) {
    await this.get(clubId, shortlistId);
    const repo = new ShortlistTargetsRepository(this.db);
    const members = await repo.listMembers(clubId, shortlistId);
    const memberIds = members.map((m) => m.target_id);

    const targetIds = requestedTargetIds
      ? [...new Set(requestedTargetIds)]
      : memberIds;
    if (targetIds.length < 2 || targetIds.length > 6) {
      throw invalidInput("Select between 2 and 6 shortlist players to compare");
    }
    const outside = targetIds.filter((id) => !memberIds.includes(id));
    if (outside.length > 0) {
      throw invalidInput("Every compared player must be on the shortlist");
    }

    // Report managers and recruitment approvers (the recruitment
    // director) both review the full evidence; everyone else only
    // sees reports they authored.
    const callerPermissions = caller?.permissions ?? [];
    const canSeeAll =
      !caller ||
      hasPermission(callerPermissions, Permission.ScoutingReportsManage) ||
      hasPermission(callerPermissions, Permission.ApprovalsApprove);
    const onlyAuthorId = canSeeAll ? undefined : (caller?.userId ?? "");
    const rows =
      !canSeeAll && !caller?.userId
        ? []
        : await repo.submittedReports(clubId, targetIds, onlyAuthorId);

    const comparison = buildComparison(
      targetIds,
      rows.map((r) => ({
        id: r.id,
        targetId: r.target_id,
        authorId: r.author_id,
        authorName: r.author_name,
        assignmentId: r.assignment_id,
        recommendation: r.recommendation,
        confidence: r.confidence,
        strengths: r.strengths,
        weaknesses: r.weaknesses,
        summary: r.summary,
        submittedAt:
          r.submitted_at instanceof Date
            ? r.submitted_at.toISOString()
            : (r.submitted_at ?? null),
        ratings: {
          firstTouch: r.first_touch,
          passing: r.passing,
          dribbling: r.dribbling,
          finishing: r.finishing,
          tacticalUnderstanding: r.tactical_understanding,
          physical: r.physical,
          mental: r.mental,
          positionalSuitability: r.positional_suitability,
          potential: r.potential,
        },
      })),
    );

    const byId = new Map(members.map((m) => [m.target_id, toShortlistTarget(m)]));
    return {
      data: {
        shortlistId,
        ratingKeys: COMPARISON_RATINGS,
        // false => the caller sees only their own reports.
        allScoutsIncluded: canSeeAll,
        leaders: comparison.leaders,
        players: comparison.targets.map((t) => ({
          player: byId.get(t.targetId),
          ...t,
        })),
      },
    };
  }

}

export async function getShortlistsService(): Promise<ShortlistsService> {
  return new ShortlistsService(await getDatabaseClient());
}
