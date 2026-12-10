import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DependencyRuleService } from "../../services/dependency-rule.service.ts";
import { EventTypeService } from "../../services/event-type.service.ts";
import { FakeSqlClient } from "./fake-sql-client.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function makeService() {
  const db = new FakeSqlClient();
  return {
    db,
    service: new DependencyRuleService(db),
    eventTypes: new EventTypeService(db),
  };
}

describe("DependencyRuleService", () => {
  it("creates a rule referencing an existing event type", async () => {
    const { service, eventTypes } = makeService();
    const eventType = await eventTypes.create(CLUB, undefined, {
      title: "Fixture confirmed",
    });

    const rule = await service.create(CLUB, "user-1", {
      title: "Matchday readiness",
      eventTypeId: eventType.id,
      taskTemplate: "Confirm venue readiness",
    });

    assert.equal(rule.status, "draft");
    assert.equal(rule.eventTypeId, eventType.id);
  });

  it("rejects a rule referencing an unknown event type", async () => {
    const { service } = makeService();

    await assert.rejects(
      () =>
        service.create(CLUB, undefined, {
          title: "Rule",
          eventTypeId: "missing",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_UNKNOWN_EVENT_TYPE,
    );
  });

  it("enforces the draft -> active -> retired state machine", async () => {
    const { service, eventTypes } = makeService();
    const eventType = await eventTypes.create(CLUB, undefined, {
      title: "E",
    });
    const rule = await service.create(CLUB, undefined, {
      title: "R",
      eventTypeId: eventType.id,
    });

    const activated = await service.update(
      CLUB,
      undefined,
      rule.id,
      { status: "active" },
    );
    assert.equal(activated.status, "active");

    const retired = await service.update(
      CLUB,
      undefined,
      rule.id,
      { status: "retired" },
    );
    assert.equal(retired.status, "retired");

    // retired is terminal.
    await assert.rejects(
      () =>
        service.update(CLUB, undefined, rule.id, {
          status: "active",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_INVALID_TRANSITION,
    );
  });

  it("returns 404 for an unknown rule", async () => {
    const { service } = makeService();
    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_NOT_FOUND,
    );
  });
});
