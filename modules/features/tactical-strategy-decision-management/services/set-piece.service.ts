import { getDatabaseClient } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  SetPieceRepository,
  toSetPiece,
} from "../repositories/set-piece.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { setPieceNotFound } from "../errors/index.ts";
import { createSetPieceEvent } from "../events/index.ts";
import { domainEventMeta, paginatedResult } from "../utils/index.ts";

export interface SetPieceListQuery {
  setPieceType?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateSetPieceInput {
  name: string;
  setPieceType?: string;
  diagramRef?: string;
}

export interface UpdateSetPieceInput {
  name?: string;
  setPieceType?: string;
  diagramRef?: string;
}

export class SetPieceService {
  private readonly setPieces: SetPieceRepository;

  constructor(private readonly db: SqlClient) {
    this.setPieces = new SetPieceRepository(db);
  }

  async list(clubId: string, query: SetPieceListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    const { rows, total } = await this.setPieces.list(clubId, {
      setPieceType: query.setPieceType,
      search: query.search,
      page,
      limit,
    });

    return paginatedResult(rows.map(toSetPiece), total, page, limit);
  }

  async get(clubId: string, setPieceId: string) {
    const row = await this.setPieces.findById(clubId, setPieceId);
    if (!row) {
      throw setPieceNotFound(setPieceId);
    }
    return toSetPiece(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateSetPieceInput,
    correlationId?: string,
  ) {
    const setPiece = await this.setPieces.create({
      clubId,
      name: input.name,
      setPieceType: input.setPieceType,
      diagramRef: input.diagramRef,
    });

    await new EventOutboxWriter(this.db).append(
      createSetPieceEvent(
        "created",
        toSetPiece(setPiece),
        domainEventMeta(clubId, actorId, "set_piece", setPiece.id, correlationId),
      ),
    );

    return toSetPiece(setPiece);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    setPieceId: string,
    fields: UpdateSetPieceInput,
    correlationId?: string,
  ) {
    const existing = await this.setPieces.findById(clubId, setPieceId);
    if (!existing) {
      throw setPieceNotFound(setPieceId);
    }

    const updated = await this.setPieces.update(clubId, setPieceId, {
      name: fields.name,
      setPieceType: fields.setPieceType,
      diagramRef: fields.diagramRef,
    });
    if (!updated) {
      throw setPieceNotFound(setPieceId);
    }

    await new EventOutboxWriter(this.db).append(
      createSetPieceEvent(
        "updated",
        { setPieceId, changes: Object.keys(fields) },
        domainEventMeta(clubId, actorId, "set_piece", setPieceId, correlationId),
      ),
    );

    return toSetPiece(updated);
  }
}

export async function getSetPieceService(): Promise<SetPieceService> {
  return new SetPieceService(await getDatabaseClient());
}
