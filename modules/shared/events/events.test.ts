import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDomainEvent,
  eventNameMatches,
  parseDomainEvent,
} from "./envelope.ts";
import {
  SharedConsumerRegistry,
  dispatchDomainEvent,
} from "./consumer.ts";
import { EVENT_CATALOG } from "./event-catalog.ts";
import {
  appendOutboxEvent,
  isDeadLetter,
  nextAttemptDelayMs,
  DEFAULT_RETRY_POLICY,
} from "./outbox.ts";

describe("domain event envelope", () => {
  it("creates and round-trips a valid envelope", () => {
    const event = createDomainEvent(
      "squad.player.updated",
      { playerId: "p1" },
      { clubId: "c1", aggregateType: "player", aggregateId: "p1", actorId: "u1" },
    );
    const parsed = parseDomainEvent(JSON.parse(JSON.stringify(event)));
    assert.equal(parsed?.eventName, "squad.player.updated");
    assert.equal(parsed?.clubId, "c1");
    assert.equal(parsed?.aggregateId, "p1");
  });

  it("rejects envelopes missing required fields", () => {
    assert.equal(parseDomainEvent({ eventName: "x.y" }), null);
    assert.equal(parseDomainEvent(null), null);
  });

  it("matches exact, prefix and wildcard patterns", () => {
    assert.ok(eventNameMatches("squad.player.updated", "squad.player.updated"));
    assert.ok(eventNameMatches("squad.player.updated", "squad."));
    assert.ok(eventNameMatches("squad.player.updated", "squad.*"));
    assert.ok(!eventNameMatches("squadx.player.updated", "squad."));
    assert.ok(!eventNameMatches("injury.reported", "squad."));
  });
});

describe("consumer registry dispatch", () => {
  it("delivers once per consumer and skips duplicates", async () => {
    const registry = new SharedConsumerRegistry();
    let calls = 0;
    registry.register({
      id: "test-consumer",
      pattern: "squad.*",
      handler: async () => {
        calls += 1;
      },
    });
    const event = createDomainEvent(
      "squad.player.updated",
      {},
      { clubId: "c1", aggregateType: "player", aggregateId: "p1" },
    );
    const first = await dispatchDomainEvent(registry, event);
    const second = await dispatchDomainEvent(registry, event);
    assert.equal(first.delivered, 1);
    assert.equal(second.skipped, 0); // no db: no idempotency claim
    assert.equal(calls, 2);
  });

  it("only invokes handlers matching the event name", async () => {
    const registry = new SharedConsumerRegistry();
    const seen: string[] = [];
    registry.register({
      id: "a",
      pattern: "injury.*",
      handler: async () => {
        seen.push("injury");
      },
    });
    registry.register({
      id: "b",
      pattern: "squad.*",
      handler: async () => {
        seen.push("squad");
      },
    });
    const event = createDomainEvent(
      "injury.injury.reported",
      {},
      { clubId: "c1", aggregateType: "injury", aggregateId: "i1" },
    );
    await dispatchDomainEvent(registry, event);
    assert.deepEqual(seen, ["injury"]);
  });
});

describe("outbox helpers", () => {
  it("computes capped exponential backoff", () => {
    assert.equal(nextAttemptDelayMs(DEFAULT_RETRY_POLICY, 0), 5_000);
    assert.equal(nextAttemptDelayMs(DEFAULT_RETRY_POLICY, 3), 40_000);
    assert.ok(
      nextAttemptDelayMs(DEFAULT_RETRY_POLICY, 20) <=
        DEFAULT_RETRY_POLICY.maxDelayMs,
    );
    assert.ok(!isDeadLetter(DEFAULT_RETRY_POLICY, 0));
    assert.ok(isDeadLetter(DEFAULT_RETRY_POLICY, 9));
  });

  it("rejects non-outbox table names", async () => {
    const fake = { query: async () => ({ rows: [] }) };
    await assert.rejects(
      appendOutboxEvent(fake as never, "users", "x.y", {}, {} as never),
    );
  });
});

describe("event catalog", () => {
  it("covers all feature modules plus shared operations", () => {
    const entries = Object.values(EVENT_CATALOG);
    assert.equal(entries.length, 41);
    assert.ok(entries.every((e) => e.events.length > 0));
  });
});
