import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { RecognitionsService } from "../../services/recognitions.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedRecognitions(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "recognitions-1",
    club_id: CLUB,
    player_id: null,
    title: null,
    awarded_on: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_recognitions", [row]);
  return row;
}

describe("RecognitionsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new RecognitionsService(db);

    const record = await service.create(CLUB, "user-1", {
      playerId: "test-playerId",
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.recognitions.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedRecognitions(db);
    const service = new RecognitionsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new RecognitionsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
