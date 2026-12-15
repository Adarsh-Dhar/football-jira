import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  RegistrationRepository,
  toRegistration,
} from "../repositories/registration.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import {
  registrationNotFound,
  registrationInvalidTransition,
} from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createRegistrationEvent } from "../events/index.ts";
import {
  REGISTRATION_STATUSES,
  REGISTRATION_STATUS_TRANSITIONS,
  domainEventMeta,
  isValidTransition,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface RegistrationListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRegistrationInput {
  title: string;
  playerId?: string;
  competition?: string;
  dueOn?: string;
}

export interface UpdateRegistrationInput {
  title?: string;
  playerId?: string;
  competition?: string;
  dueOn?: string;
  status?: string;
}

const EVENT_KEY_FOR: Record<
  string,
  "submitted" | "registered" | "rejected" | undefined
> = {
  submitted: "submitted",
  registered: "registered",
  rejected: "rejected",
};

export class RegistrationService {
  private readonly registrations: RegistrationRepository;

  constructor(private readonly db: SqlClient) {
    this.registrations = new RegistrationRepository(db);
  }

  async list(clubId: string, query: RegistrationListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (
      query.status &&
      !REGISTRATION_STATUSES.includes(query.status as never)
    ) {
      throw invalidInput(`Unknown registration status: ${query.status}`);
    }

    const { rows, total } = await this.registrations.list(clubId, {
      status: query.status,
      page,
      limit,
    });

    return paginatedResult(rows.map(toRegistration), total, page, limit);
  }

  async get(clubId: string, registrationId: string) {
    const row = await this.registrations.findById(clubId, registrationId);
    if (!row) {
      throw registrationNotFound(registrationId);
    }
    return toRegistration(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateRegistrationInput,
    correlationId?: string,
  ) {
    const registration = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const row = await repo.create({
        clubId,
        title: input.title,
        playerId: input.playerId,
        competition: input.competition,
        dueOn: input.dueOn,
      });

      await outbox.append(
        createRegistrationEvent(
          "created",
          toRegistration(row),
          domainEventMeta(clubId, actorId, "registration", row.id, correlationId),
        ),
      );
      return row;
    });

    return toRegistration(registration);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    fields: UpdateRegistrationInput,
    correlationId?: string,
  ) {
    const existing = await this.registrations.findById(clubId, registrationId);
    if (!existing) {
      throw registrationNotFound(registrationId);
    }

    if (fields.status !== undefined) {
      if (!REGISTRATION_STATUSES.includes(fields.status as never)) {
        throw invalidInput(`Unknown registration status: ${fields.status}`);
      }
      if (
        !isValidTransition(
          REGISTRATION_STATUS_TRANSITIONS,
          existing.status,
          fields.status,
        )
      ) {
        throw registrationInvalidTransition({
          from: existing.status,
          to: fields.status,
        });
      }
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);

      const row = await repo.update(clubId, registrationId, {
        title: fields.title,
        playerId: fields.playerId,
        competition: fields.competition,
        dueOn: fields.dueOn,
        status: fields.status,
      });
      if (!row) {
        throw registrationNotFound(registrationId);
      }

      const meta = domainEventMeta(
        clubId,
        actorId,
        "registration",
        registrationId,
        correlationId,
      );
      const mapped = toRegistration(row);

      if (fields.status && fields.status !== existing.status) {
        const eventKey = EVENT_KEY_FOR[fields.status];
        if (eventKey) {
          await outbox.append(
            createRegistrationEvent(eventKey, mapped, {
              ...meta,
              causationId: meta.correlationId,
            }),
          );
          return row;
        }
      }

      await outbox.append(
        createRegistrationEvent(
          "updated",
          { registrationId, changes: Object.keys(fields) },
          meta,
        ),
      );

      return row;
    });

    return toRegistration(updated);
  }

  /** Submit a pending registration (pending -> submitted). */
  async submit(
    clubId: string,
    actorId: string | undefined,
    registrationId: string,
    correlationId?: string,
  ) {
    const existing = await this.registrations.findById(clubId, registrationId);
    if (!existing) {
      throw registrationNotFound(registrationId);
    }
    if (
      !isValidTransition(
        REGISTRATION_STATUS_TRANSITIONS,
        existing.status,
        "submitted",
      )
    ) {
      throw registrationInvalidTransition({
        from: existing.status,
        to: "submitted",
      });
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new RegistrationRepository(tx);
      const outbox = new EventOutboxWriter(tx);

      await acquireEligibilityLocks(tx, clubId, [existing.player_id]);

      const row = await repo.update(clubId, registrationId, {
        status: "submitted",
      });
      if (!row) {
        throw registrationNotFound(registrationId);
      }

      await outbox.append(
        createRegistrationEvent(
          "submitted",
          toRegistration(row),
          domainEventMeta(
            clubId,
            actorId,
            "registration",
            registrationId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toRegistration(updated);
  }
}

export async function getRegistrationService(): Promise<RegistrationService> {
  return new RegistrationService(await getDatabaseClient());
}
