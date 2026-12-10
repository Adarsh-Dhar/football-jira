import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SquadService } from "../../services/squad.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("SquadService", () => {
  it("creates an active squad and emits squad.squad.created", async () => {
    const db = new FakeSqlClient();
    const service = new SquadService(db);

    const squad = await service.create(CLUB, "user-1", {
      name: "First Team",
      season: "2025/26",
      squadType: "first_team",
    });

    assert.equal(squad.status, "active");
    assert.equal(squad.squadType, "first_team");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.squad.created"),
    );
  });

  it("rejects duplicate name+season", async () => {
    const db = new FakeSqlClient();
    const service = new SquadService(db);

    await service.create(CLUB, "user-1", {
      name: "U18s",
      season: "2025/26",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          name: "U18s",
          season: "2025/26",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.SQUAD_DUPLICATE,
    );
  });

  it("archives an active squad and blocks further edits", async () => {
    const db = new FakeSqlClient();
    const service = new SquadService(db);

    const squad = await service.create(CLUB, "user-1", {
      name: "Reserves",
      season: "2025/26",
    });

    const archived = await service.update(
      CLUB,
      "user-1",
      squad.id,
      { status: "archived" },
    );
    assert.equal(archived.status, "archived");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "squad.squad.archived"),
    );

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", squad.id, {
          name: "New Name",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === SQUAD_ERROR_CODES.SQUAD_INVALID_STATUS,
    );
  });
});
