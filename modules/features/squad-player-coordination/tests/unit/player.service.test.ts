import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("SquadPlayerService", () => {
  it("creates a player and emits squad.player.created", async () => {
    const db = new FakeSqlClient();
    const service = new SquadPlayerService(db);

    const player = await service.create(CLUB, "user-1", {
      fullName: "Alex Rivera",
      squadNumber: 9,
      position: "MF",
    });

    assert.equal(player.fullName, "Alex Rivera");
    assert.equal(player.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.player.created"),
    );
  });

  it("rejects a duplicate squad number", async () => {
    const db = new FakeSqlClient();
    const service = new SquadPlayerService(db);

    await service.create(CLUB, "user-1", {
      fullName: "First Player",
      squadNumber: 10,
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          fullName: "Second Player",
          squadNumber: 10,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.PLAYER_SQUAD_NUMBER_CONFLICT,
    );
  });

  it("walks active -> on_loan -> active and emits lifecycle events", async () => {
    const db = new FakeSqlClient();
    const service = new SquadPlayerService(db);

    const player = await service.create(CLUB, "user-1", {
      fullName: "Loan Player",
    });

    const loaned = await service.update(
      CLUB,
      "user-1",
      player.id,
      { status: "on_loan" },
    );
    assert.equal(loaned.status, "on_loan");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.player.loan_started"),
    );

    const returned = await service.update(
      CLUB,
      "user-1",
      player.id,
      { status: "active" },
    );
    assert.equal(returned.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.player.returned"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    const service = new SquadPlayerService(db);

    const player = await service.create(CLUB, "user-1", {
      fullName: "Departing Player",
    });
    await service.update(CLUB, "user-1", player.id, {
      status: "departed",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", player.id, {
          fullName: "Too Late",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.PLAYER_INVALID_STATUS,
    );
  });
});
