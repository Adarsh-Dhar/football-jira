import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BoardReportsRepository,
  toBoardReports,
} from "../repositories/board-reports.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  boardReportsNotFound,
  boardReportsInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBoardReportsEvent, boardReportsEventNames } from "../events/index.ts";
import {
  BOARD_REPORTS_STATUSES,
  BOARD_REPORTS_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";

export interface BoardReportsListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBoardReportsInput {
  title: string;
  periodStart?: string;
  periodEnd?: string;
  contentRef?: string;
}

export interface UpdateBoardReportsInput {
  title?: string;
  periodStart?: string;
  periodEnd?: string;
  contentRef?: string;
  status?: string;
}


export class BoardReportsService {
  private readonly repo: BoardReportsRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BoardReportsRepository(db);
  }

  async list(clubId: string, query: BoardReportsListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.status && !BOARD_REPORTS_STATUSES.includes(query.status as never)) {
      throw invalidInput(`Unknown board-reports status: ${query.status}`);
    }

    const { rows, total } = await this.repo.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toBoardReports), total, page, limit);
  }

  async get(clubId: string, board_reportsId: string) {
    const row = await this.repo.findById(clubId, board_reportsId);
    if (!row) {
      throw boardReportsNotFound(board_reportsId);
    }
    return toBoardReports(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBoardReportsInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BoardReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        title: input.title,
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        contentRef: input.contentRef,
      });

      await outbox.append(
        createBoardReportsEvent(
          "created",
          toBoardReports(row),
          domainEventMeta(clubId, actorId, "board_reports", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBoardReports(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    board_reportsId: string,
    fields: UpdateBoardReportsInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, board_reportsId);
    if (!existing) {
      throw boardReportsNotFound(board_reportsId);
    }

    if (fields.status !== undefined) {
      if (!BOARD_REPORTS_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown board-reports status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          BOARD_REPORTS_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw boardReportsInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }


    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BoardReportsRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, board_reportsId, {
        title: fields.title,
        periodStart: fields.periodStart,
        periodEnd: fields.periodEnd,
        contentRef: fields.contentRef,
        status: fields.status,
      });
      if (!row) {
        throw boardReportsNotFound(board_reportsId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "board_reports",
        board_reportsId,
        correlationId,
      );
      const mapped = toBoardReports(row);

      if (fields.status && fields.status !== existing.status) {
        await outbox.append(
          createBoardReportsEvent(
            fields.status as keyof typeof boardReportsEventNames,
            mapped,
            { ...meta, causationId: meta.correlationId },
          ),
        );
        return row;
      }


      await outbox.append(
        createBoardReportsEvent(
          "updated",
          { board_reportsId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBoardReports(updated);
  }

}

export async function getBoardReportsService(): Promise<BoardReportsService> {
  return new BoardReportsService(await getDatabaseClient());
}
