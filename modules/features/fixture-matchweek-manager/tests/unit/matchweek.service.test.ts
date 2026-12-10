import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { MatchweekService } from "../../services/matchweek.service.ts";
import { FIXTURE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("MatchweekService", () => {
  it("creates a planning matchweek", async () => {
    const db = new FakeSqlClient();
    const service = new MatchweekService(db);

    const matchweek = await service.create(CLUB, "user-1", {
      label: "Matchweek 5",
      startsOn: "2026-03-02",
      endsOn: "2026-03-08",
    });

    assert.equal(matchweek.status, "planning");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "fixt.matchweek.created"),
    );
  });

  it("rejects inverted date ranges", async () => {
    const db = new FakeSqlClient();
    const service = new MatchweekService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          label: "Bad week",
          startsOn: "2026-03-08",
          endsOn: "2026-03-02",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === FIXTURE_ERROR_CODES.MATCHWEEK_INVALID_DATES,
    );
  });

  it("walks planning -> active -> completed", async () => {
    const db = new FakeSqlClient();
    const service = new MatchweekService(db);

    const created = await service.create(CLUB, "user-1", {
      label: "Matchweek 5",
      startsOn: "2026-03-02",
      endsOn: "2026-03-08",
    });

    const active = await service.update(CLUB, "user-1", created.id, {
      status: "active",
    });
    assert.equal(active.status, "active");

    const completed = await service.update(CLUB, "user-1", created.id, {
      status: "completed",
    });
    assert.equal(completed.status, "completed");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("fixt.matchweek.activated"));
    assert.ok(eventTypes.includes("fixt.matchweek.completed"));
  });

  it("rejects modifications to completed matchweeks", async () => {
    const db = new FakeSqlClient();
    db.seed("fixt_matchweeks", [
      {
        id: "mw-1",
        club_id: CLUB,
        label: "Done",
        starts_on: "2026-01-05",
        ends_on: "2026-01-11",
        status: "completed",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-12T00:00:00.000Z",
      },
    ]);
    const service = new MatchweekService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "mw-1", {
          label: "Renamed",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          FIXTURE_ERROR_CODES.MATCHWEEK_INVALID_TRANSITION,
    );
  });
});
