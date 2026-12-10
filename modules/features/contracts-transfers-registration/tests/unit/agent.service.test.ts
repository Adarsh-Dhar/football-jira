import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AgentService } from "../../services/agent.service.ts";
import { CTR_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAgent(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "a-1",
    club_id: CLUB,
    title: "Scout agency",
    agency: null,
    contact: null,
    status: "active",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("ctr_agents", [row]);
  return row;
}

describe("AgentService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AgentService(db);

    const agent = await service.create(CLUB, "user-1", { title: "Scout agency" });

    assert.equal(agent.clubId, CLUB);
    assert.equal(agent.status, "active");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "ctr.agent.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAgent(db);
    const service = new AgentService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AgentService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAgent(db, { status: "active" });
    const service = new AgentService(db);

    const agent = await service.update(CLUB, "user-1", "a-1", {
      status: "inactive",
    });

    assert.equal(agent.status, "inactive");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "ctr.agent.deactivated"),
    );
  });
});
