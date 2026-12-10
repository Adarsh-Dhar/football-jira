import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ThresholdRuleService } from "../../services/threshold-rule.service.ts";
import { ELIG_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("ThresholdRuleService", () => {
  it("creates a draft rule and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ThresholdRuleService(db);

    const rule = await service.create(CLUB, "user-1", {
      competition: "league",
      ruleVersion: "2025-26.v1",
      yellowThreshold: 5,
      banMatches: 1,
    });

    assert.equal(rule.status, "draft");
    assert.equal(rule.ruleVersion, "2025-26.v1");
    assert.equal(db.outboxEvents()[0]!.event_type, "elig.threshold_rule.created");
  });

  it("rejects duplicate live versions for a competition", async () => {
    const db = new FakeSqlClient();
    const service = new ThresholdRuleService(db);

    await service.create(CLUB, "user-1", {
      competition: "league",
      ruleVersion: "2025-26.v1",
    });

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          competition: "league",
          ruleVersion: "2025-26.v1",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.THRESHOLD_RULE_VERSION_CONFLICT,
    );
  });

  it("approving a draft supersedes the previous active rule", async () => {
    const db = new FakeSqlClient();
    const service = new ThresholdRuleService(db);

    const first = await service.create(CLUB, "user-1", {
      competition: "league",
      ruleVersion: "2024-25.v1",
    });
    await service.approve(CLUB, "approver-1", first.id);

    const second = await service.create(CLUB, "user-1", {
      competition: "league",
      ruleVersion: "2025-26.v1",
    });
    const approved = await service.approve(CLUB, "approver-1", second.id);

    assert.equal(approved.status, "active");

    const old = await service.get(CLUB, first.id);
    assert.equal(old.status, "superseded");

    const eventTypes = db
      .outboxEvents()
      .map((e) => e.event_type);
    assert.ok(eventTypes.includes("elig.threshold_rule.superseded"));
    assert.ok(eventTypes.includes("elig.threshold_rule.approved"));
  });

  it("rejects approval of an already active rule", async () => {
    const db = new FakeSqlClient();
    const service = new ThresholdRuleService(db);

    const rule = await service.create(CLUB, "user-1", {
      competition: "league",
      ruleVersion: "2025-26.v1",
    });
    await service.approve(CLUB, "approver-1", rule.id);

    await assert.rejects(
      () => service.approve(CLUB, "approver-1", rule.id),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.THRESHOLD_RULE_INVALID_TRANSITION,
    );
  });

  it("blocks edits to non-draft rules", async () => {
    const db = new FakeSqlClient();
    const service = new ThresholdRuleService(db);

    const rule = await service.create(CLUB, "user-1", {
      competition: "league",
      ruleVersion: "2025-26.v1",
    });
    await service.approve(CLUB, "approver-1", rule.id);

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", rule.id, {
          yellowThreshold: 9,
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === ELIG_ERROR_CODES.THRESHOLD_RULE_INVALID_TRANSITION,
    );
  });
});
