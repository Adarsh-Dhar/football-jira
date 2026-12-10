import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { EventTypeService } from "../../services/event-type.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function makeService() {
  const db = new FakeSqlClient();
  return { db, service: new EventTypeService(db) };
}

function outboxPayloads(db: FakeSqlClient): {
  eventName: string;
}[] {
  return db
    .outboxEvents()
    .map((row) =>
      typeof row.payload === "string"
        ? (JSON.parse(row.payload) as { eventName: string })
        : (row.payload as { eventName: string }),
    );
}

describe("EventTypeService", () => {
  it("creates an event type and emits an outbox event", async () => {
    const { db, service } = makeService();

    const created = await service.create(
      CLUB,
      "user-1",
      { title: "Fixture confirmed", eventKey: "matchday.fixture.confirmed" },
      "corr-1",
    );

    assert.equal(created.clubId, CLUB);
    assert.equal(created.status, "active");
    assert.equal(created.eventKey, "matchday.fixture.confirmed");

    const payloads = outboxPayloads(db);
    assert.equal(payloads.length, 1);
    assert.equal(payloads[0]!.eventName, "dep.event_type.created");
    assert.equal(db.tables.dep_event_types.length, 1);
  });

  it("lists event types scoped to the club", async () => {
    const { db, service } = makeService();
    await service.create(CLUB, undefined, { title: "A" });
    await service.create("club-2", undefined, { title: "B" });

    const result = await service.list(CLUB, {});
    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns 404 for an unknown event type", async () => {
    const { service } = makeService();
    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_NOT_FOUND,
    );
  });

  it("rejects an invalid status value on update", async () => {
    const { service } = makeService();
    const created = await service.create(CLUB, undefined, {
      title: "A",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, undefined, created.id, {
          status: "bogus",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_INVALID_STATUS,
    );
  });

  it("blocks retiring an event type used by active rules", async () => {
    const { db, service } = makeService();
    const created = await service.create(CLUB, undefined, {
      title: "A",
    });

    db.seed("dep_dependency_rules", [
      {
        id: "rule-1",
        club_id: CLUB,
        title: "Rule",
        event_type_id: created.id,
        status: "active",
      },
    ]);

    await assert.rejects(
      () =>
        service.update(CLUB, undefined, created.id, {
          status: "retired",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.EVENT_TYPE_IN_USE,
    );
  });

  it("retires an unused event type and emits statusChanged", async () => {
    const { db, service } = makeService();
    const created = await service.create(CLUB, undefined, {
      title: "A",
    });

    const updated = await service.update(
      CLUB,
      "user-1",
      created.id,
      { status: "retired" },
    );

    assert.equal(updated.status, "retired");
    const payloads = outboxPayloads(db);
    assert.equal(
      payloads[payloads.length - 1]!.eventName,
      "dep.event_type.status_changed",
    );
  });
});
