import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SystemLinkService } from "../../services/system-link.service.ts";
import { MatchdayCoverService } from "../../services/matchday-cover.service.ts";
import { CoordinationTaskService } from "../../services/coordination-task.service.ts";
import { MEDP_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("SystemLinkService", () => {
  it("creates an active link and emits medp.system_link.created", async () => {
    const db = new FakeSqlClient();
    const service = new SystemLinkService(db);

    const link = await service.create(CLUB, "user-1", {
      externalSystem: "medical-platform",
      externalRef: "patient-123",
      playerId: "player-1",
    });

    assert.equal(link.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.system_link.created"),
    );
  });

  it("rejects duplicate active links for the same external ref", async () => {
    const db = new FakeSqlClient();
    const service = new SystemLinkService(db);

    await service.create(CLUB, "user-1", {
      externalSystem: "medical-platform",
      externalRef: "patient-123",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          externalSystem: "medical-platform",
          externalRef: "patient-123",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDP_ERROR_CODES.SYSTEM_LINK_DUPLICATE,
    );
  });

  it("revokes a link and blocks further updates", async () => {
    const db = new FakeSqlClient();
    const service = new SystemLinkService(db);

    const created = await service.create(CLUB, "user-1", {
      externalSystem: "medical-platform",
      externalRef: "patient-123",
    });

    const revoked = await service.update(CLUB, "user-1", created.id, {
      status: "revoked",
    });
    assert.equal(revoked.status, "revoked");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.system_link.revoked"),
    );

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          externalRef: "patient-456",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          MEDP_ERROR_CODES.SYSTEM_LINK_INVALID_TRANSITION,
    );
  });
});

describe("MatchdayCoverService", () => {
  it("requires staff before confirming cover", async () => {
    const db = new FakeSqlClient();
    const service = new MatchdayCoverService(db);

    const created = await service.create(CLUB, "user-1", {
      fixtureId: "fixture-1",
      coverageType: "physiotherapist",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          status: "confirmed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === MEDP_ERROR_CODES.MATCHDAY_COVER_STAFF_REQUIRED,
    );

    const confirmed = await service.update(CLUB, "user-1", created.id, {
      status: "confirmed",
      staffId: "staff-1",
    });
    assert.equal(confirmed.status, "confirmed");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "medp.matchday_cover.confirmed"),
    );
  });
});

describe("CoordinationTaskService", () => {
  it("opens and completes tasks with status events", async () => {
    const db = new FakeSqlClient();
    const service = new CoordinationTaskService(db);

    const task = await service.create(CLUB, "user-1", {
      title: "Book screening venue",
      dueOn: "2026-03-15",
    });
    assert.equal(task.status, "open");

    const done = await service.update(CLUB, "user-1", task.id, {
      status: "done",
    });
    assert.equal(done.status, "done");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("medp.coordination_task.created"));
    assert.ok(
      eventTypes.includes("medp.coordination_task.status_changed"),
    );
  });
});
