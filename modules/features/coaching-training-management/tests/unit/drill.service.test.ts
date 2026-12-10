import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { DrillService } from "../../services/drill.service.ts";
import { COACH_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedDrill(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "drill-1",
    club_id: CLUB,
    name: "Rondo 4v2",
    category: "possession",
    description: "Keep-away rondo",
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("coach_drills", [row]);
  return row;
}

describe("DrillService", () => {
  it("creates an active drill and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new DrillService(db);

    const drill = await service.create(CLUB, "user-1", {
      name: "Rondo 4v2",
      category: "possession",
    });

    assert.equal(drill.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.drill.created"),
    );
  });

  it("retires an active drill and emits a retired event", async () => {
    const db = new FakeSqlClient();
    seedDrill(db);
    const service = new DrillService(db);

    const updated = await service.update(CLUB, "user-1", "drill-1", {
      status: "retired",
    });

    assert.equal(updated.status, "retired");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.drill.retired"),
    );
  });

  it("reactivates a retired drill", async () => {
    const db = new FakeSqlClient();
    seedDrill(db, { status: "retired" });
    const service = new DrillService(db);

    const updated = await service.update(CLUB, "user-1", "drill-1", {
      status: "active",
    });

    assert.equal(updated.status, "active");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "coach.drill.reactivated"),
    );
  });

  it("rejects unknown statuses", async () => {
    const db = new FakeSqlClient();
    seedDrill(db);
    const service = new DrillService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "drill-1", {
          status: "archived",
        }),
      (error: unknown) => error instanceof HttpError,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    seedDrill(db);
    const service = new DrillService(db);

    await assert.rejects(
      () => service.get("other-club", "drill-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COACH_ERROR_CODES.DRILL_NOT_FOUND,
    );
  });
});
