import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  WorkPermitRepository,
  toWorkPermit,
} from "../repositories/work-permit.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  workPermitNotFound,
  workPermitInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createWorkPermitEvent } from "../events/index.ts";
import {
  WORK_PERMIT_STATUSES,
  WORK_PERMIT_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface WorkPermitListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateWorkPermitInput {
  title: string;
  playerId?: string;
  permitType?: string;
  expiresOn?: string;
}

export interface UpdateWorkPermitInput {
  title?: string;
  playerId?: string;
  permitType?: string;
  expiresOn?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "granted" | "refused" | "expired" | undefined
> = {
  granted: "granted",
  refused: "refused",
  expired: "expired",
};

export class WorkPermitService {
  private readonly workPermits: WorkPermitRepository;

  constructor(private readonly db: SqlClient) {
    this.workPermits = new WorkPermitRepository(db);
  }

  async list(clubId: string, query: WorkPermitListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !WORK_PERMIT_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown work permit status: ${query.status}`);
    }

    const { rows, total } = await this.workPermits.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toWorkPermit), total, page, limit);
  }

  async get(clubId: string, workPermitId: string) {
    const row = await this.workPermits.findById(clubId, workPermitId);
    if (!row) {
      throw workPermitNotFound(workPermitId);
    }
    return toWorkPermit(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateWorkPermitInput,
    correlationId?: string,
  ) {
    const workPermit = await withTransaction(this.db, async (tx) => {
      const repo = new WorkPermitRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const row = await repo.create({
        clubId,
        title: input.title,
        playerId: input.playerId,
        permitType: input.permitType,
        expiresOn: input.expiresOn,
      });

      await outbox.append(
        createWorkPermitEvent(
          "created",
          toWorkPermit(row),
          domainEventMeta(clubId, actorId, "work_permit", row.id, correlationId),
        ),
      );
      return row;
    });

    return toWorkPermit(workPermit);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    workPermitId: string,
    fields: UpdateWorkPermitInput,
    correlationId?: string,
  ) {
    const existing = await this.workPermits.findById(clubId, workPermitId);
    if (!existing) {
      throw workPermitNotFound(workPermitId);
    }

    if (fields.status !== undefined) {
      if (!WORK_PERMIT_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown work permit status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          WORK_PERMIT_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw workPermitInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new WorkPermitRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const row = await repo.update(clubId, workPermitId, {
        title: fields.title,
        playerId: fields.playerId,
        permitType: fields.permitType,
        expiresOn: fields.expiresOn,
        status: fields.status,
      });
      if (!row) {
        throw workPermitNotFound(workPermitId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "work_permit",
        workPermitId,
        correlationId,
      );
      const mapped = toWorkPermit(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createWorkPermitEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createWorkPermitEvent(
          "updated",
          { workPermitId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toWorkPermit(updated);
  }
}

export async function getWorkPermitService(): Promise<WorkPermitService> {
  return new WorkPermitService(await getDatabaseClient());
}
