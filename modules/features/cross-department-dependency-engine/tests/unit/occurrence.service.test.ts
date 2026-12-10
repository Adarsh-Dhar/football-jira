import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { OccurrenceService } from "../../services/occurrence.service.ts";
import { EventTypeService } from "../../services/event-type.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function makeService() {
  const db = new FakeSqlClient();
  return {
    db,
    service: new OccurrenceService(db),
    eventTypes: new EventTypeService(db),
  };
}

describe("OccurrenceService", () => {
  it("creates an occurrence in received status", async () => {
    const { service, eventTypes } = makeService();
    const eventType = await eventTypes.create(CLUB, undefined, {
      title: "Fixture confirmed",
    });

    const occurrence = await service.create(CLUB, "user-1", {
      title: "Matchday fixture confirmed",
      eventTypeId: eventType.id,
      subjectId: "fixture-1",
    });

    assert.equal(occurrence.status, "received");
    assert.equal(occurrence.eventTypeId, eventType.id);
  });

  it("rejects an occurrence referencing an unknown event type", async () => {
    const { service } = makeService();

    await assert.rejects(
      () =>
        service.create(CLUB, undefined, {
          title: "O",
          eventTypeId: "missing",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_UNKNOWN_EVENT_TYPE,
    );
  });

  it("dispatchPending moves due occurrences to dispatched", async () => {
    const { db, service } = makeService();
    const due = await service.create(CLUB, undefined, {
      title: "Due",
      occurredAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const future = await service.create(CLUB, undefined, {
      title: "Future",
      occurredAt: new Date(Date.now() + 60_000).toISOString(),
    });

    const dispatched = await service.dispatchPending(CLUB);

    assert.equal(dispatched, 1);
    const rows = db.tables.dep_occurrences;
    assert.equal(
      rows.find((r) => r.id === due.id)?.status,
      "dispatched",
    );
    assert.equal(
      rows.find((r) => r.id === future.id)?.status,
      "received",
    );

    const names = db
      .outboxEvents()
      .map((row) =>
        typeof row.payload === "string"
          ? (JSON.parse(row.payload) as { eventName: string })
              .eventName
          : (row.payload as { eventName: string }).eventName,
      );
    assert.ok(names.includes("dep.occurrence.dispatched"));
  });

  it("retryFailed requeues failed occurrences", async () => {
    const { db, service } = makeService();
    const occurrence = await service.create(CLUB, undefined, {
      title: "O",
    });

    db.seed("dep_occurrences", []);
    const row = db.tables.dep_occurrences.find(
      (r) => r.id === occurrence.id,
    )!;
    row.status = "failed";

    const retried = await service.retryFailed(CLUB);

    assert.equal(retried, 1);
    assert.equal(row.status, "received");
  });

  it("returns 404 for an unknown occurrence", async () => {
    const { service } = makeService();
    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.OCCURRENCE_NOT_FOUND,
    );
  });
});
