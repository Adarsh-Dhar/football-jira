import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RegistrationService } from "../../services/registration.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRegistration(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "g-1",
    club_id: CLUB,
    title: "League registration",
    player_id: null,
    competition: null,
    due_on: null,
    status: "pending",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_registrations", [row]);
  return row;
}

describe("RegistrationService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RegistrationService(db);

    const registration = await service.create(CLUB, "user-1", { title: "League registration" });

    assert.equal(registration.clubId, CLUB);
    assert.equal(registration.status, "pending");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.registration.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRegistration(db);
    const service = new RegistrationService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RegistrationService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("Submit emits a submitted event", async () => {
    const db = new FakeSqlClient();
    seedRegistration(db, { status: "pending" });
    const service = new RegistrationService(db);

    const registration = await service.submit(CLUB, "user-1", "g-1");

    assert.equal(registration.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.registration.submitted"),
    );
  });


  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedRegistration(db, { status: "registered" });
    const service = new RegistrationService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "g-1", {
          status: "registered",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === CTR_ERROR_CODES.REGISTRATION_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedRegistration(db, { status: "submitted" });
    const service = new RegistrationService(db);

    const registration = await service.update(CLUB, "user-1", "g-1", {
      status: "registered",
    });

    assert.equal(registration.status, "registered");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.registration.registered"),
    );
  });
});
