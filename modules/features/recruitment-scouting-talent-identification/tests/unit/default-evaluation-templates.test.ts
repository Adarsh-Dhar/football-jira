import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_EVALUATION_TEMPLATES,
  GENERIC_TEMPLATE,
  allDefaultTemplates,
  defaultTemplateFor,
  templatePositionKey,
} from "../../services/default-evaluation-templates.ts";

describe("default evaluation templates", () => {
  it("covers every required positional group", () => {
    const keys = DEFAULT_EVALUATION_TEMPLATES.map((t) => t.positionKey);
    for (const expected of [
      "goalkeeper",
      "centre_back",
      "full_back",
      "defensive_midfielder",
      "central_midfielder",
      "attacking_midfielder",
      "winger",
      "striker",
    ]) {
      assert.ok(keys.includes(expected), `missing ${expected}`);
    }
  });

  it("every attribute uses the 1-10 scale with sane weights", () => {
    for (const template of allDefaultTemplates()) {
      assert.ok(template.attributes.length >= 5, template.positionKey);
      for (const attr of template.attributes) {
        assert.ok(attr.weight >= 0 && attr.weight <= 10, attr.key);
        assert.ok(attr.name.length > 0);
      }
    }
  });

  it("maps free-text positions to the right template", () => {
    assert.equal(templatePositionKey("Striker"), "striker");
    assert.equal(templatePositionKey("centre-back"), "centre_back");
    assert.equal(templatePositionKey("Right wing-back"), "full_back");
    assert.equal(
      defaultTemplateFor(templatePositionKey("Goalkeeper"))?.positionKey,
      "goalkeeper",
    );
  });

  it("falls back to the generic template for unknown positions", () => {
    const generic = defaultTemplateFor("Underwater basket weaving");
    assert.equal(generic, GENERIC_TEMPLATE);
  });
});
