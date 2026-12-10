import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AppointmentService } from "../../services/appointment.service.ts";
import { MEDP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("AppointmentService", () => {
  it("creates a scheduled appointment and emits an outbox event", async () => {
    const db = new FakeSqlClient();
    const service = new AppointmentService(db);

    const appointment = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      appointmentType: "physio",
      scheduledAt: "2026-03-10T10:00:00.000Z",
      clinicianId: "staff-1",
    });

    assert.equal(appointment.status, "scheduled");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.appointment.created"),
    );
  });

  it("walks scheduled -> completed", async () => {
    const db = new FakeSqlClient();
    const service = new AppointmentService(db);

    const created = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      appointmentType: "medical_review",
      scheduledAt: "2026-03-10T10:00:00.000Z",
    });

    const completed = await service.update(CLUB, "user-1", created.id, {
      status: "completed",
    });
    assert.equal(completed.status, "completed");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("medp.appointment.completed"));
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    const service = new AppointmentService(db);

    const created = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      appointmentType: "physio",
      scheduledAt: "2026-03-10T10:00:00.000Z",
    });

    await service.update(CLUB, "user-1", created.id, {
      status: "no_show",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          status: "scheduled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          MEDP_ERROR_CODES.APPOINTMENT_INVALID_TRANSITION,
    );
  });

  it("emits a rescheduled event when the time changes", async () => {
    const db = new FakeSqlClient();
    const service = new AppointmentService(db);

    const created = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      appointmentType: "physio",
      scheduledAt: "2026-03-10T10:00:00.000Z",
    });

    await service.update(CLUB, "user-1", created.id, {
      scheduledAt: "2026-03-11T10:00:00.000Z",
    });

    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.appointment.rescheduled"),
    );
  });

  it("throws not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AppointmentService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDP_ERROR_CODES.APPOINTMENT_NOT_FOUND,
    );
  });
});
