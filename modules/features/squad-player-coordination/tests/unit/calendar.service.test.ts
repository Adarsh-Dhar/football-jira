import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SquadCalendarService } from "../../services/calendar.service.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("SquadCalendarService", () => {
  it("creates a calendar entry and emits squad.calendar.created", async () => {
    const db = new FakeSqlClient();
    const service = new SquadCalendarService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Scheduled Player",
    });

    const entry = await service.create(CLUB, "user-1", {
      playerId: player.id,
      title: "Physio session",
      startsAt: "2026-03-01T10:00:00Z",
    });

    assert.equal(entry.title, "Physio session");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.calendar.created"),
    );
  });

  it("updates an entry and emits squad.calendar.updated", async () => {
    const db = new FakeSqlClient();
    const service = new SquadCalendarService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Rescheduled Player",
    });

    const entry = await service.create(CLUB, "user-1", {
      playerId: player.id,
      title: "Team meeting",
    });
    const updated = await service.update(CLUB, "user-1", entry.id, {
      title: "Team meeting (moved)",
      startsAt: "2026-03-02T09:00:00Z",
    });

    assert.equal(updated.title, "Team meeting (moved)");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.calendar.updated"),
    );
  });

  it("rejects unknown players and malformed timestamps", async () => {
    const db = new FakeSqlClient();
    const service = new SquadCalendarService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "missing-player",
          title: "Orphan entry",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.CALENDAR_PLAYER_NOT_FOUND,
    );

    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Bad Date Player",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: player.id,
          title: "Bad date",
          startsAt: "not-a-date",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.CALENDAR_INVALID_RANGE,
    );
  });
});
