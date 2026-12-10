import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { SurveyResponsesService } from "../../services/survey-responses.service.ts";
import { REL_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedSurveyResponses(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "survey_responses-1",
    club_id: CLUB,
    survey_id: null,
    responses: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("rel_survey_responses", [row]);
  return row;
}

describe("SurveyResponsesService", () => {
  it("creates a record and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new SurveyResponsesService(db);

    const record = await service.create(CLUB, "user-1", {
      surveyId: "test-surveyId",
    });

    assert.equal(record.clubId, CLUB);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "rel.survey_responses.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedSurveyResponses(db);
    const service = new SurveyResponsesService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new SurveyResponsesService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });
});
