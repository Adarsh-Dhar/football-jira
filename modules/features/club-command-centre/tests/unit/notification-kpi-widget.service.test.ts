import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { NotificationService } from "../../services/notification.service.ts";
import { KpiService } from "../../services/kpi.service.ts";
import { WidgetService } from "../../services/widget.service.ts";
import { CalendarEventService } from "../../services/calendar-event.service.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("NotificationService", () => {
  it("creates a notification and marks it read", async () => {
    const db = new FakeSqlClient();
    const service = new NotificationService(db);

    const created = await service.create(CLUB, "user-1", {
      title: "Fixture moved",
      body: "Kickoff changed to 15:00",
      severity: "warning",
    });
    assert.equal(created.status, "unread");

    const read = await service.update(CLUB, "user-1", created.id, {
      status: "read",
    });
    assert.equal(read.status, "read");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "cmd.notification.read"),
    );
  });

  it("rejects dismissing an already dismissed notification", async () => {
    const db = new FakeSqlClient();
    db.seed("cmd_notifications", [
      {
        id: "n-1",
        club_id: CLUB,
        title: "Old",
        status: "dismissed",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);
    const service = new NotificationService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "n-1", { status: "read" }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COMMAND_CENTRE_ERROR_CODES.NOTIFICATION_INVALID_TRANSITION,
    );
  });
});

describe("KpiService", () => {
  it("creates a KPI and archives it", async () => {
    const db = new FakeSqlClient();
    const service = new KpiService(db);

    const created = await service.create(CLUB, "user-1", {
      name: "Clean sheets",
      metricKey: "clean_sheets",
      targetValue: 10,
      period: "season",
    });
    assert.equal(created.status, "active");

    const archived = await service.update(CLUB, "user-1", created.id, {
      status: "archived",
    });
    assert.equal(archived.status, "archived");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cmd.kpi.archived"),
    );
  });
});

describe("WidgetService", () => {
  it("creates a widget and disables it", async () => {
    const db = new FakeSqlClient();
    const service = new WidgetService(db);

    const created = await service.create(CLUB, "user-1", {
      title: "KPIs",
      widgetType: "kpi_summary",
    });
    assert.equal(created.status, "active");

    const disabled = await service.update(CLUB, "user-1", created.id, {
      status: "disabled",
    });
    assert.equal(disabled.status, "disabled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "cmd.widget.disabled"),
    );
  });
});

describe("CalendarEventService", () => {
  it("creates and completes a calendar event", async () => {
    const db = new FakeSqlClient();
    const service = new CalendarEventService(db);

    const created = await service.create(CLUB, "user-1", {
      title: "Board meeting",
      startsAt: "2026-03-05T09:00:00.000Z",
      endsAt: "2026-03-05T10:00:00.000Z",
    });
    assert.equal(created.status, "scheduled");

    const done = await service.update(CLUB, "user-1", created.id, {
      status: "completed",
    });
    assert.equal(done.status, "completed");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "cmd.calendar_event.completed"),
    );
  });
});
