import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DependencyService } from "../../services/dependency.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function makeService() {
  const db = new FakeSqlClient();
  return { db, service: new DependencyService(db) };
}

function outboxPayloads(db: FakeSqlClient): {
  eventName: string;
}[] {
  return db
    .outboxEvents()
    .map((row) =>
      typeof row.payload === "string"
        ? (JSON.parse(row.payload) as { eventName: string })
        : (row.payload as { eventName: string }),
    );
}

describe("DependencyService", () => {
  it("creates a dependency and emits an outbox event", async () => {
    const { db, service } = makeService();

    const created = await service.create(
      CLUB,
      "user-1",
      { title: "Venue must be ready", departmentId: "dept-1" },
      "corr-1",
    );

    assert.equal(created.status, "waiting");
    assert.equal(created.clubId, CLUB);

    const payloads = outboxPayloads(db);
    assert.equal(payloads.length, 1);
    assert.equal(payloads[0]!.eventName, "dep.dependency.created");
  });

  it("rejects a self-referencing dependency", async () => {
    const { service } = makeService();

    await assert.rejects(
      () =>
        service.create(CLUB, undefined, {
          title: "Loop",
          fromTaskId: "task-1",
          toTaskId: "task-1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_SELF_REFERENCE,
    );
  });

  it("returns 404 for an unknown dependency", async () => {
    const { service } = makeService();
    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_NOT_FOUND,
    );
  });

  it("resolves a waiting dependency and emits resolved", async () => {
    const { db, service } = makeService();
    const created = await service.create(
      CLUB,
      "user-1",
      { title: "D" },
    );

    const resolved = await service.resolve(
      CLUB,
      "user-1",
      created.id,
      "corr-2",
    );

    assert.equal(resolved.status, "satisfied");

    const names = outboxPayloads(db).map((p) => p.eventName);
    assert.ok(names.includes("dep.dependency.resolved"));
  });

  it("rejects resolving an already-satisfied dependency", async () => {
    const { db, service } = makeService();
    const created = await service.create(
      CLUB,
      undefined,
      { title: "D" },
    );
    await service.resolve(CLUB, undefined, created.id);

    await assert.rejects(
      () => service.resolve(CLUB, undefined, created.id),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_INVALID_TRANSITION,
    );

    // Exactly one resolved event was emitted.
    const resolvedEvents = outboxPayloads(db).filter(
      (p) => p.eventName === "dep.dependency.resolved",
    );
    assert.equal(resolvedEvents.length, 1);
    assert.equal(db.tables.dep_dependencies.length, 1);
  });

  it("lists dependencies filtered by status", async () => {
    const { service } = makeService();
    const a = await service.create(CLUB, undefined, { title: "A" });
    await service.create(CLUB, undefined, { title: "B" });
    await service.resolve(CLUB, undefined, a.id);

    const waiting = await service.list(CLUB, { status: "waiting" });
    assert.equal(waiting.data.length, 1);
    assert.equal(waiting.meta.total, 1);

    const satisfied = await service.list(CLUB, {
      status: "satisfied",
    });
    assert.equal(satisfied.data.length, 1);
  });
});
