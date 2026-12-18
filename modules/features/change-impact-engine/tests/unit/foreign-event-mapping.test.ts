import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { FOREIGN_EVENT_MAP } from "../../events/foreign-event.consumer.ts";
import { FOREIGN_OUTBOXES } from "../../events/foreign-outbox.ts";

describe("foreign event mapping", () => {
  it("maps fixture outbox events onto workflow change types", () => {
    assert.equal(
      FOREIGN_EVENT_MAP["fixt.fixture.postponed"],
      "fixture.postponed",
    );
    assert.equal(
      FOREIGN_EVENT_MAP["fixt.fixture.rescheduled"],
      "fixture.rescheduled",
    );
    assert.equal(
      FOREIGN_EVENT_MAP["fixt.fixture.kickoff_changed"],
      "fixture.kickoff_changed",
    );
  });

  it("drains the fixture outbox under the fixture module id", () => {
    const source = FOREIGN_OUTBOXES.find(
      (entry) => entry.table === "fixt_event_outbox",
    );
    assert.ok(source);
    assert.equal(source.module, "fixture-matchweek-manager");
    assert.ok(source.prefixes.includes("fixt."));
  });
});
