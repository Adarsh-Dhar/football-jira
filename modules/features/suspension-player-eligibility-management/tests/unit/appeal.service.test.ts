import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AppealService } from "../../services/appeal.service.ts";
import { SuspensionService } from "../../services/suspension.service.ts";
import { ELIG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

async function seedActiveSuspension(db: FakeSqlClient) {
  const service = new SuspensionService(db);
  const suspension = await service.create(CLUB, "user-1", {
    playerId: "player-1",
    competition: "league",
    reason: "test",
    matchesBanned: 1,
  });
  await service.update(CLUB, "user-1", suspension.id, {
    status: "active",
  });
  return suspension;
}

describe("AppealService", () => {
  it("creates an open appeal against an active suspension", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedActiveSuspension(db);
    const service = new AppealService(db);

    const appeal = await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
      deadlineOn: "2999-01-01",
    });

    assert.equal(appeal.status, "open");
    assert.equal(db.outboxEvents().at(-1)!.event_type, "elig.appeal.created");
  });

  it("rejects a second open appeal for the same suspension", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedActiveSuspension(db);
    const service = new AppealService(db);

    await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          suspensionId: suspension.id,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.APPEAL_DUPLICATE,
    );
  });

  it("upholding an appeal overturns the suspension", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedActiveSuspension(db);
    const service = new AppealService(db);

    const appeal = await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
      deadlineOn: "2999-01-01",
    });
    const decided = await service.update(
      CLUB,
      "approver-1",
      appeal.id,
      { status: "upheld" },
    );

    assert.equal(decided.status, "upheld");

    const suspensions = new SuspensionService(db);
    const updated = await suspensions.get(CLUB, suspension.id);
    assert.equal(updated.status, "overturned");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("elig.appeal.upheld"));
    assert.ok(eventTypes.includes("elig.suspension.overturned"));
  });

  it("rejects decisions after the appeal deadline", async () => {
    const db = new FakeSqlClient();
    const suspension = await seedActiveSuspension(db);
    const service = new AppealService(db);

    const appeal = await service.create(CLUB, "user-1", {
      suspensionId: suspension.id,
      deadlineOn: "2999-01-01",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "approver-1", appeal.id, {
          deadlineOn: "2000-01-01",
          status: "rejected",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.APPEAL_DEADLINE_PASSED,
    );
  });
});
