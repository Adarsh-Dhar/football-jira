import { getDatabaseClient, withTransaction } from "../../academy-youth-development/database/index.ts";
import type { SqlClient } from "../../academy-youth-development/database/index.ts";
import {
  CardEventRepository,
  toCardEvent,
} from "../repositories/card-event.repository.ts";
import { EventOutboxWriter } from "../repositories/event-outbox.repository.ts";
import { cardEventNotFound } from "../errors/index.ts";
import { invalidInput } from "../errors/index.ts";
import { createCardEvent } from "../events/index.ts";
import {
  CARD_TYPES,
  domainEventMeta,
  paginatedResult,
} from "../utils/index.ts";
import { acquireEligibilityLocks } from "../../../shared/eligibility/matchday-eligibility.ts";

export interface CardEventListQuery {
  playerId?: string;
  competition?: string;
  cardType?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateCardEventInput {
  playerId: string;
  competition: string;
  cardType: string;
  fixtureId?: string;
  occurredOn: string;
}

export interface UpdateCardEventInput {
  playerId?: string;
  competition?: string;
  cardType?: string;
  fixtureId?: string;
  occurredOn?: string;
}

export class CardEventService {
  private readonly cardEvents: CardEventRepository;

  constructor(private readonly db: SqlClient) {
    this.cardEvents = new CardEventRepository(db);
  }

  private assertCardType(cardType: string) {
    if (
      !CARD_TYPES.includes(cardType as (typeof CARD_TYPES)[number])
    ) {
      throw invalidInput(`Unknown card type: ${cardType}`);
    }
  }

  async list(clubId: string, query: CardEventListQuery) {
    const page = query.page ?? 1;
    const limit = query.pageSize ?? 25;

    if (query.cardType) {
      this.assertCardType(query.cardType);
    }

    const { rows, total } = await this.cardEvents.list(clubId, {
      playerId: query.playerId,
      competition: query.competition,
      cardType: query.cardType,
      page,
      limit,
    });

    return paginatedResult(rows.map(toCardEvent), total, page, limit);
  }

  async get(clubId: string, cardEventId: string) {
    const row = await this.cardEvents.findById(clubId, cardEventId);
    if (!row) {
      throw cardEventNotFound(cardEventId);
    }
    return toCardEvent(row);
  }

  async create(
    clubId: string,
    actorId: string | undefined,
    input: CreateCardEventInput,
    correlationId?: string,
  ) {
    this.assertCardType(input.cardType);

    const cardEvent = await withTransaction(this.db, async (tx) => {
      const repo = new CardEventRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [input.playerId]);
      const row = await repo.create({
        clubId,
        playerId: input.playerId,
        competition: input.competition,
        cardType: input.cardType,
        fixtureId: input.fixtureId,
        occurredOn: input.occurredOn,
      });

      await outbox.append(
        createCardEvent(
          "recorded",
          toCardEvent(row),
          domainEventMeta(
            clubId,
            actorId,
            "card_event",
            row.id,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toCardEvent(cardEvent);
  }

  async update(
    clubId: string,
    actorId: string | undefined,
    cardEventId: string,
    fields: UpdateCardEventInput,
    correlationId?: string,
  ) {
    const existing = await this.cardEvents.findById(
      clubId,
      cardEventId,
    );
    if (!existing) {
      throw cardEventNotFound(cardEventId);
    }

    if (fields.cardType !== undefined) {
      this.assertCardType(fields.cardType);
    }

    const updated = await withTransaction(this.db, async (tx) => {
      const repo = new CardEventRepository(tx);
      const outbox = new EventOutboxWriter(tx);
      await acquireEligibilityLocks(tx, clubId, [
        existing.player_id,
        fields.playerId,
      ]);
      const row = await repo.update(clubId, cardEventId, {
        playerId: fields.playerId,
        competition: fields.competition,
        cardType: fields.cardType,
        fixtureId: fields.fixtureId,
        occurredOn: fields.occurredOn,
      });
      if (!row) {
        throw cardEventNotFound(cardEventId);
      }

      await outbox.append(
        createCardEvent(
          "updated",
          {
            cardEventId,
            changes: Object.keys(fields),
          },
          domainEventMeta(
            clubId,
            actorId,
            "card_event",
            cardEventId,
            correlationId,
          ),
        ),
      );
      return row;
    });

    return toCardEvent(updated);
  }
}

export async function getCardEventService(): Promise<CardEventService> {
  return new CardEventService(await getDatabaseClient());
}
