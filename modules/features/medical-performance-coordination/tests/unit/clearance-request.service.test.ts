import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ClearanceRequestService } from "../../services/clearance-request.service.ts";
import { MEDP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("ClearanceRequestService", () => {
  it("creates a clearance request and emits medp.clearance.requested", async () => {
    const db = new FakeSqlClient();
    const service = new ClearanceRequestService(db);

    const request = await service.create(CLUB, "user-1", {
      subjectId: "player-1",
      requestType: "promotion_medical",
      requestedOn: "2026-03-01",
    });

    assert.equal(request.status, "requested");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.clearance.requested"),
    );
  });

  it("approve schedules the request and emits approved + scheduled", async () => {
    const db = new FakeSqlClient();
    const service = new ClearanceRequestService(db);

    const created = await service.create(CLUB, "approver-1", {
      subjectId: "player-1",
      requestType: "signing",
    });

    const approved = await service.approve(CLUB, "approver-1", created.id);
    assert.equal(approved.status, "scheduled");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("medp.clearance.approved"));
    assert.ok(eventTypes.includes("medp.clearance.scheduled"));
  });

  it("reject cancels the request", async () => {
    const db = new FakeSqlClient();
    const service = new ClearanceRequestService(db);

    const created = await service.create(CLUB, "approver-1", {
      subjectId: "player-1",
      requestType: "signing",
    });

    const rejected = await service.reject(CLUB, "approver-1", created.id);
    assert.equal(rejected.status, "cancelled");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("medp.clearance.rejected"));
  });

  it("rejects approval of non-requested requests", async () => {
    const db = new FakeSqlClient();
    const service = new ClearanceRequestService(db);

    const created = await service.create(CLUB, "approver-1", {
      subjectId: "player-1",
      requestType: "signing",
    });
    await service.approve(CLUB, "approver-1", created.id);

    await assert.rejects(
      () => service.approve(CLUB, "approver-1", created.id),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          MEDP_ERROR_CODES.CLEARANCE_REQUEST_INVALID_TRANSITION,
    );
  });

  it("blocks edits to completed requests", async () => {
    const db = new FakeSqlClient();
    const service = new ClearanceRequestService(db);

    const created = await service.create(CLUB, "user-1", {
      subjectId: "player-1",
      requestType: "signing",
    });
    await service.update(CLUB, "user-1", created.id, {
      status: "scheduled",
    });
    await service.update(CLUB, "user-1", created.id, {
      status: "completed",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          requestType: "return_to_play",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          MEDP_ERROR_CODES.CLEARANCE_REQUEST_INVALID_TRANSITION,
    );
  });
});
