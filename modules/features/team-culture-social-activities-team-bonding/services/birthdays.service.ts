import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  BirthdaysRepository,
  toBirthdays,
} from "../repositories/birthdays.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  birthdaysNotFound,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createBirthdaysEvent, birthdaysEventNames } from "../events/index.ts";
import {
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";

export interface BirthdaysListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
  [key: string]: unknown;
}

export interface CreateBirthdaysInput {
  personName: string;
  birthday: string;
  personId?: string;
}

export interface UpdateBirthdaysInput {
  personName?: string;
  birthday?: string;
  personId?: string;
}


export class BirthdaysService {
  private readonly repo: BirthdaysRepository;

  constructor(private readonly db: SqlClient) {
    this.repo = new BirthdaysRepository(db);
  }

  async list(clubId: string, query: BirthdaysListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;


    const { rows, total } = await this.repo.list(clubId, {
      page,
      limit,
    });

    return paginatedResult(rows.map(toBirthdays), total, page, limit);
  }

  async get(clubId: string, birthdaysId: string) {
    const row = await this.repo.findById(clubId, birthdaysId);
    if (!row) {
      throw birthdaysNotFound(birthdaysId);
    }
    return toBirthdays(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateBirthdaysInput,
    correlationId?: string,
  ) {
    const record = await withTransaction(this.db, async (tx) => {
      const repo = new BirthdaysRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      const row = await repo.create({
        clubId,
        personName: input.personName,
        birthday: input.birthday,
        personId: input.personId,
      });

      await outbox.append(
        createBirthdaysEvent(
          "created",
          toBirthdays(row),
          domainEventMeta(clubId, actorId, "birthdays", row.id, correlationId),
        ),
      );
      return row;
    });

    return toBirthdays(record);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    birthdaysId: string,
    fields: UpdateBirthdaysInput,
    correlationId?: string,
  ) {
    const existing = await this.repo.findById(clubId, birthdaysId);
    if (!existing) {
      throw birthdaysNotFound(birthdaysId);
    }



    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new BirthdaysRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      const row = await repo.update(clubId, birthdaysId, {
        personName: fields.personName,
        birthday: fields.birthday,
        personId: fields.personId,
      });
      if (!row) {
        throw birthdaysNotFound(birthdaysId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "birthdays",
        birthdaysId,
        correlationId,
      );
      const mapped = toBirthdays(row);



      await outbox.append(
        createBirthdaysEvent(
          "updated",
          { birthdaysId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toBirthdays(updated);
  }

}

export async function getBirthdaysService(): Promise<BirthdaysService> {
  return new BirthdaysService(await getDatabaseClient());
}
