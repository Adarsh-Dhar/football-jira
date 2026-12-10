import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { CardEventService } from "../../services/card-event.service.ts";
import { ELIG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("CardEventService", () => {
  it("creates a card event and emits a recorded event", async () => {
    const db = new FakeSqlClient();
    const service = new CardEventService(db);

    const event = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      cardType: "yellow",
      fixtureId: "fixture-1",
      occurredOn: "2026-03-01",
    });

    assert.equal(event.clubId, CLUB);
    assert.equal(event.cardType, "yellow");
    assert.equal(event.status, undefined);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "elig.card_event.recorded");
  });

  it("rejects unknown card types", async () => {
    const db = new FakeSqlClient();
    const service = new CardEventService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "player-1",
          competition: "league",
          cardType: "purple",
          occurredOn: "2026-03-01",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.VALIDATION_ERROR,
    );
  });

  it("returns not-found for unknown card events", async () => {
    const db = new FakeSqlClient();
    const service = new CardEventService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.CARD_EVENT_NOT_FOUND,
    );
  });

  it("updates a card event and emits an updated event", async () => {
    const db = new FakeSqlClient();
    const service = new CardEventService(db);

    const created = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      competition: "league",
      cardType: "yellow",
      occurredOn: "2026-03-01",
    });

    const updated = await service.update(
      CLUB,
      "user-1",
      created.id,
      { cardType: "red" },
    );

    assert.equal(updated.cardType, "red");
    const events = db.outboxEvents();
    assert.equal(events.at(-1)!.event_type, "elig.card_event.updated");
  });
});
