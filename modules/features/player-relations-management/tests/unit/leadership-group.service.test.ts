import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { LeadershipGroupService } from "../../services/leadership-group.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedLeadershipGroup(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "leadership_group-1",
    club_id: CLUB,
    player_id: null,
    leadership_role: null,
    from_on: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_leadership_group", [row]);
  return row;
}

describe("LeadershipGroupService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new LeadershipGroupService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      leadershipRole: "test-leadershipRole",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.leadership_group.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedLeadershipGroup(db);
    const service = new LeadershipGroupService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new LeadershipGroupService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedLeadershipGroup(db, { status: "ended" });
    const service = new LeadershipGroupService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "leadership_group-1", {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === REL_ERROR_CODES.LEADERSHIP_GROUP_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedLeadershipGroup(db, { status: "active" });
    const service = new LeadershipGroupService(db);

    const record = await service.update(CLUB, "user-1", "leadership_group-1", {
      status: "ended",
    });

    assert.equal(record.status, "ended");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "rel.leadership_group.ended"),
    );
  });
});
