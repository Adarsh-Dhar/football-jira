import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { OnboardingTaskService } from "../../services/onboarding-task.service.ts";
import { SquadPlayerService } from "../../services/player.service.ts";
import { SQUAD_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("OnboardingTaskService", () => {
  it("creates an open task and emits squad.onboarding_task.created", async () => {
    const db = new FakeSqlClient();
    const service = new OnboardingTaskService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "New Signing",
    });

    const task = await service.create(CLUB, "user-1", {
      playerId: player.id,
      department: "kit",
      title: "Issue first-team kit and equipment",
    });

    assert.equal(task.status, "open");
    assert.equal(task.department, "kit");
    assert.ok(
      db
        .outboxEvents()
        .some(
          (e) => e.event_type === "squad.onboarding_task.created",
        ),
    );
  });

  it("walks open -> done -> open and emits status_changed", async () => {
    const db = new FakeSqlClient();
    const service = new OnboardingTaskService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Task Player",
    });

    const task = await service.create(CLUB, "user-1", {
      playerId: player.id,
      department: "travel",
      title: "Arrange travel",
    });

    const done = await service.update(CLUB, "user-1", task.id, {
      status: "done",
    });
    assert.equal(done.status, "done");

    const reopened = await service.update(CLUB, "user-1", task.id, {
      status: "open",
    });
    assert.equal(reopened.status, "open");

    assert.ok(
      db
        .outboxEvents()
        .filter(
          (e) =>
            e.event_type === "squad.onboarding_task.status_changed",
        ).length >= 2,
    );
  });

  it("rejects unknown players and invalid transitions", async () => {
    const db = new FakeSqlClient();
    const service = new OnboardingTaskService(db);
    const players = new SquadPlayerService(db);
    const player = await players.create(CLUB, "user-1", {
      fullName: "Transition Player",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          playerId: "missing-player",
          department: "kit",
          title: "Bad player",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.ONBOARDING_TASK_PLAYER_NOT_FOUND,
    );

    const task = await service.create(CLUB, "user-1", {
      playerId: player.id,
      department: "coaching",
      title: "Staff intro",
    });
    await service.update(CLUB, "user-1", task.id, { status: "done" });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", task.id, {
          status: "blocked",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          SQUAD_ERROR_CODES.ONBOARDING_TASK_INVALID_STATUS,
    );
  });
});
