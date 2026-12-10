import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { BriefingService } from "../../services/briefing.service.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

describe("BriefingService", () => {
  it("creates a draft briefing and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new BriefingService(db);

    const briefing = await service.create(CLUB, "user-1", {
      title: "Monday briefing",
      briefingDate: "2026-03-02",
      summary: "Week ahead",
      audienceRole: "all_staff",
    });

    assert.equal(briefing.status, "draft");
    assert.equal(briefing.title, "Monday briefing");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "cmd.briefing.created"),
    );
  });

  it("publishes a draft briefing", async () => {
    const db = new FakeSqlClient();
    const service = new BriefingService(db);

    const created = await service.create(CLUB, "user-1", {
      title: "Briefing",
      briefingDate: "2026-03-02",
    });

    const published = await service.update(
      CLUB,
      "user-1",
      created.id,
      { status: "published" },
    );

    assert.equal(published.status, "published");
    assert.ok(
      db
        .outboxEvents()
        .some((e) => e.event_type === "cmd.briefing.published"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    const service = new BriefingService(db);

    const created = await service.create(CLUB, "user-1", {
      title: "Briefing",
      briefingDate: "2026-03-02",
    });
    await service.update(CLUB, "user-1", created.id, {
      status: "archived",
    });

    await assert.rejects(
      () =>
        service.update(CLUB, "user-1", created.id, {
          status: "published",
        }),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code ===
          COMMAND_CENTRE_ERROR_CODES.BRIEFING_INVALID_TRANSITION,
    );
  });

  it("scopes lookups by club", async () => {
    const db = new FakeSqlClient();
    db.seed("cmd_briefings", [
      {
        id: "b-1",
        club_id: "other-club",
        title: "Theirs",
        briefing_date: "2026-03-02",
        status: "draft",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);
    const service = new BriefingService(db);

    await assert.rejects(
      () => service.get(CLUB, "b-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === COMMAND_CENTRE_ERROR_CODES.BRIEFING_NOT_FOUND,
    );
  });
});
