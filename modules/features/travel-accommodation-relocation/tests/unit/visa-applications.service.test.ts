import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { VisaApplicationsService } from "../../services/visa-applications.service.ts";
import { ACCOM_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedVisaApplications(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "visa_applications-1",
    club_id: CLUB,
    person_id: null,
    visa_type: null,
    submitted_on: null,
    decision_on: null,
    status: "draft",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("accom_visa_applications", [row]);
  return row;
}

describe("VisaApplicationsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new VisaApplicationsService(db);

    const record = await service.create(CLUB, "user-1", {
      personId: "test-personId",
      visaType: "test-visaType",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "accom.visa_applications.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedVisaApplications(db);
    const service = new VisaApplicationsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new VisaApplicationsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedVisaApplications(db, { status: "rejected" });
    const service = new VisaApplicationsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "visa_applications-1", {
          status: "draft",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ACCOM_ERROR_CODES.VISA_APPLICATIONS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedVisaApplications(db, { status: "draft" });
    const service = new VisaApplicationsService(db);

    const record = await service.update(CLUB, "user-1", "visa_applications-1", {
      status: "submitted",
    });

    assert.equal(record.status, "submitted");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "accom.visa_applications.submitted"),
    );
  });
});
