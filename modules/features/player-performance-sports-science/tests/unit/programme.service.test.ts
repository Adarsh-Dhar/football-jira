import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ProgrammeService } from "../../services/programme.service.ts";
import { PERF_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("ProgrammeService", () => {
  it("walks draft -> active -> completed", async () => {
    const db = new FakeSqlClient();
    const service = new ProgrammeService(db);

    const programme = await service.create(CLUB, "user-1", {
      playerId: "player-1",
      title: "Pre-season strength block",
      startOn: "2026-06-01",
    });
    assert.equal(programme.status, "draft");

    const active = await service.update(CLUB, "user-1", programme.id, {
      status: "active",
    });
    assert.equal(active.status, "active");

    const completed = await service.update(CLUB, "user-1", programme.id, {
      status: "completed",
    });
    assert.equal(completed.status, "completed");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("perf.programme.activated"));
    assert.ok(eventTypes.includes("perf.programme.completed"));
  });

  it("rejects skipping draft straight to completed", async () => {
    const db = new FakeSqlClient();
    const service = new ProgrammeService(db);

    const programme = await service.create(CLUB, "user-1", {
      title: "Squad programme",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", programme.id, {
          status: "completed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === PERF_ERROR_CODES.PROGRAMME_INVALID_TRANSITION,
    );
  });
});
