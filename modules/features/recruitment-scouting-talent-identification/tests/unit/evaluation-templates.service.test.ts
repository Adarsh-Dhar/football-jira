import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { EvaluationTemplatesService } from "../../services/evaluation-templates.service.ts";
import { EvaluationTemplatesRepository } from "../../repositories/evaluation-templates.repository.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const OTHER_CLUB = "club-2";

const MANAGER = {
  userId: "head-1",
  permissions: ["recruit.evaluation-templates.manage"],
};
const SCOUT = {
  userId: "scout-1",
  permissions: ["recruit.evaluation-templates.read"],
};

async function seeded(db: FakeSqlClient) {
  await new EvaluationTemplatesRepository(db).ensureSeeded(CLUB);
}

describe("EvaluationTemplatesService", () => {
  it("seeds the default positional templates once, idempotently", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);

    const first = await service.list(CLUB, {});
    const second = await service.list(CLUB, {});

    assert.equal(first.data.length, second.data.length);
    assert.ok(first.data.length >= 9);
    const keys = first.data.map((t) => t.positionKey);
    for (const expected of [
      "goalkeeper",
      "centre_back",
      "full_back",
      "defensive_midfielder",
      "central_midfielder",
      "attacking_midfielder",
      "winger",
      "striker",
      "generic",
    ]) {
      assert.ok(keys.includes(expected), `missing ${expected}`);
    }
    // Second list must not duplicate rows.
    assert.equal(
      db.tables.recruit_scout_evaluation_templates.filter(
        (t) => t.club_id === CLUB,
      ).length,
      first.data.length,
    );
  });

  it("scopes templates to the club", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);
    await service.list(OTHER_CLUB, {});
    const mine = await service.list(CLUB, {});
    assert.ok(mine.data.every((t) => t.clubId === CLUB));
    assert.ok(
      db.tables.recruit_scout_evaluation_templates.every(
        (t) => t.club_id === CLUB || t.club_id === OTHER_CLUB,
      ),
    );
  });

  it("resolves the active template for a player position", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);
    const resolved = await service.resolveForPosition(CLUB, "Centre-back");
    assert.equal(resolved?.positionKey, "centre_back");
    assert.ok(resolved!.attributes.length >= 5);
    assert.ok(
      resolved!.attributes.every((a) => typeof a.weight === "number"),
    );
  });

  it("denies template management to plain scouts", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);
    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "scout-1",
          {
            positionKey: "custom",
            name: "Custom",
            attributes: [{ key: "a", name: "A", required: true }],
          },
          SCOUT,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 403,
    );
  });

  it("validates attribute weights, duplicates and required flags", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);
    await seeded(db);

    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "head-1",
          {
            positionKey: "custom",
            name: "Bad weight",
            attributes: [{ key: "a", name: "A", weight: 99, required: true }],
          },
          MANAGER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );

    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "head-1",
          {
            positionKey: "custom",
            name: "Dupes",
            attributes: [
              { key: "a", name: "A", required: true },
              { key: "a", name: "A2", required: true },
            ],
          },
          MANAGER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );

    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "head-1",
          {
            positionKey: "custom",
            name: "No required",
            attributes: [{ key: "a", name: "A", required: false }],
          },
          MANAGER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("creates inactive template versions and activates one at a time", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);
    await seeded(db);

    const created = await service.create(
      CLUB,
      "head-1",
      {
        positionKey: "striker",
        name: "Striker v2",
        attributes: [
          { key: "finishing", name: "Finishing", weight: 2, required: true },
          { key: "movement", name: "Movement", weight: 1, required: true },
        ],
      },
      MANAGER,
    );
    assert.equal(created.isActive, false);
    assert.equal(created.version, 2);

    // Only one active template per position after activation.
    const activated = await service.activate(CLUB, created.id, MANAGER);
    assert.equal(activated.isActive, true);

    const strikerTemplates = db.tables.recruit_scout_evaluation_templates.filter(
      (t) => t.club_id === CLUB && t.position_key === "striker",
    );
    assert.equal(
      strikerTemplates.filter((t) => t.is_active === true).length,
      1,
    );
    assert.equal(activated.id, created.id);
  });

  it("replaces attributes on update without touching other templates", async () => {
    const db = new FakeSqlClient();
    const service = new EvaluationTemplatesService(db);
    await seeded(db);

    const striker = await service.resolveForPosition(CLUB, "striker");
    const updated = await service.update(
      CLUB,
      striker!.id,
      {
        name: "Striker evaluation (club)",
        attributes: [
          { key: "finishing", name: "Finishing", weight: 3, required: true },
        ],
      },
      MANAGER,
    );
    assert.equal(updated.name, "Striker evaluation (club)");
    assert.equal(updated.attributes.length, 1);
    assert.equal(updated.attributes[0]!.weight, 3);

    const winger = await service.resolveForPosition(CLUB, "winger");
    assert.ok(winger!.attributes.length > 1);
    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_type === "recruit.evaluation_templates.updated",
      ),
    );
  });
});
