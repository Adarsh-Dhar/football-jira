import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import {
  buildForeignNotification,
  createForeignEventConsumer,
} from "../../events/handlers/foreign-events.consumer.ts";
import type { CommandCentreDomainEvent } from "../../events/event.types.ts";

const CLUB = "club-1";

function domainEvent(
  eventName: string,
  payload: Record<string, unknown>,
  aggregateId = "aggregate-1",
): CommandCentreDomainEvent {
  return {
    eventId: "event-1",
    eventName: eventName as CommandCentreDomainEvent["eventName"],
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    clubId: CLUB,
    aggregateType: "test",
    aggregateId,
    correlationId: "correlation-1",
    payload,
  };
}

describe("buildForeignNotification", () => {
  it("turns a coaching session event into an English inbox title", () => {
    const notification = buildForeignNotification(
      domainEvent("coach.session.created", {
        id: "session-1",
        title: "Academy session — upcoming week 1",
        sessionDate: "2026-12-19",
        startTime: "17:30:00",
        location: "Demo Performance Centre",
        status: "planned",
      }),
    );

    assert.equal(
      notification.title,
      "Training session created: Academy session — upcoming week 1",
    );
    assert.match(notification.body ?? "", /2026-12-19/);
    assert.match(notification.body ?? "", /Demo Performance Centre/);
  });

  it("uses the report type instead of a generated aggregate id", () => {
    const notification = buildForeignNotification(
      domainEvent(
        "academy.report.generated",
        { reportType: "overview", rowCount: 1 },
        "overview:a4cb3958-c770-464b-9297-9a05bebc2f65",
      ),
    );

    assert.equal(notification.title, "Academy report generated: Overview");
    assert.match(notification.body ?? "", /Generated Overview report with 1 row/);
  });

  it("prefers a nested report title for eligibility reports", () => {
    const notification = buildForeignNotification(
      domainEvent("elig.report.generated", {
        report: {
          id: "203abfc8-4d1e-4dbd-b1f3-6a11058f51a3",
          title: "Eligibility audit — MW5",
          status: "generated",
        },
        summary: { checks: [], warnings: 0, ineligible: 0 },
      }),
    );

    assert.equal(
      notification.title,
      "Eligibility report generated: Eligibility audit — MW5",
    );
    assert.match(notification.body ?? "", /0 warnings and 0 ineligible players/);
  });

  it("falls back to a generic English label without technical ids", () => {
    const notification = buildForeignNotification(
      domainEvent("custom.thing.created", {}, "9f8e7d6c-5b4a-4321-8fed-cba987654321"),
    );

    assert.equal(notification.title, "Custom thing created");
    assert.doesNotMatch(notification.title, /custom\.thing\.created/);
    assert.doesNotMatch(notification.title, /9f8e7d6c/);
  });
});

describe("createForeignEventConsumer", () => {
  it("stores the human-readable notification title", async () => {
    const db = new FakeSqlClient();
    const consumer = createForeignEventConsumer(db);

    await consumer(
      domainEvent("coach.session.created", {
        title: "Academy session — upcoming week 2",
        sessionDate: "2026-12-22",
        location: "Demo Performance Centre",
      }),
    );

    const row = db.tables.cmd_notifications[0];
    assert.equal(
      row?.title,
      "Training session created: Academy session — upcoming week 2",
    );
    assert.equal(row?.severity, "info");
  });
});
