import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { AgentsService } from "../../services/agents.service.ts";
import { AIOPS_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedAgents(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "agents-1",
    club_id: CLUB,
    title: null,
    agent_type: null,
    purpose: null,
    status: "disabled",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("aiops_agents", [row]);
  return row;
}

describe("AgentsService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new AgentsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "disabled");

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "aiops.agents.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedAgents(db);
    const service = new AgentsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new AgentsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedAgents(db, { status: "enabled" });
    const service = new AgentsService(db);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", "agents-1", {
          status: "enabled",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === AIOPS_ERROR_CODES.AGENTS_INVALID_TRANSITION,
    );
  });

  it("applies a valid status transition and emits the domain event", async () => {
    const db = new FakeSqlClient();
    seedAgents(db, { status: "disabled" });
    const service = new AgentsService(db);

    const record = await service.update(CLUB, "user-1", "agents-1", {
      status: "enabled",
    });

    assert.equal(record.status, "enabled");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "aiops.agents.enabled"),
    );
  });
});
