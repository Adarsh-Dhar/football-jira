import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ScoutingReportsService } from "../../services/scouting-reports.service.ts";
import { EvaluationTemplatesService } from "../../services/evaluation-templates.service.ts";
import { EvaluationTemplatesRepository } from "../../repositories/evaluation-templates.repository.ts";
import { RECRUIT_ERROR_CODES } from "../../errors/index.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";

function seedScoutingReports(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "scouting_reports-1",
    club_id: CLUB,
    title: null,
    target_id: null,
    author_id: "user-1",
    assignment_id: null,
    technical: null,
    tactical: null,
    summary: null,
    first_touch: null,
    passing: null,
    dribbling: null,
    finishing: null,
    tactical_understanding: null,
    physical: null,
    mental: null,
    positional_suitability: null,
    potential: null,
    strengths: null,
    weaknesses: null,
    match_evidence: null,
    recommendation: null,
    confidence: null,
    status: "draft",
    submitted_at: null,
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_scouting_reports", [row]);
  return row;
}

const SCOUT_CALLER = {
  userId: "user-1",
  permissions: ["recruit.restricted.scouting-reports.read"],
};
const OTHER_SCOUT_CALLER = {
  userId: "user-2",
  permissions: ["recruit.restricted.scouting-reports.read"],
};
const REVIEWER_CALLER = {
  userId: "reviewer-1",
  permissions: ["recruit.restricted.scouting-reports.manage"],
};

const SUBMITTABLE = {
  target_id: "target-1",
  summary: "Strong athlete",
  recommendation: "Recommend for trial",
  confidence: "high",
  first_touch: 8,
};

describe("ScoutingReportsService", () => {
  it("creates a record, stamps the author and emits a created event", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutingReportsService(db);

    const record = await service.create(CLUB, "user-1", {
      title: "test-title",
      firstTouch: 7,
      recommendation: "monitor",
    });

    assert.equal(record.clubId, CLUB);
    assert.equal(record.status, "draft");
    assert.equal(record.authorId, "user-1");
    assert.equal(record.firstTouch, 7);

    const events = db.outboxEvents();
    assert.equal(events.length, 1);
    assert.equal(events[0]!.event_type, "recruit.scouting_reports.created");
  });

  it("lists records scoped to the club", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db);
    const service = new ScoutingReportsService(db);

    const result = await service.list(CLUB, {});

    assert.equal(result.data.length, 1);
    assert.equal(result.meta.total, 1);
  });

  it("scouts only see their own reports", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { id: "mine", author_id: "user-1", status: "submitted" });
    seedScoutingReports(db, { id: "theirs", author_id: "user-2", status: "submitted" });
    const service = new ScoutingReportsService(db);

    const result = await service.list(CLUB, {}, SCOUT_CALLER);

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]!.id, "mine");
  });

  it("reviewers see all submitted reports plus their own drafts", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { id: "submitted-other", author_id: "user-2", status: "submitted" });
    seedScoutingReports(db, { id: "draft-other", author_id: "user-2", status: "draft" });
    seedScoutingReports(db, { id: "draft-own", author_id: "reviewer-1", status: "draft" });
    const service = new ScoutingReportsService(db);

    const result = await service.list(CLUB, {}, REVIEWER_CALLER);
    const ids = result.data.map((r) => r.id).sort();

    assert.deepEqual(ids, ["draft-own", "submitted-other"]);
  });

  it("filters the list by target", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { id: "a", target_id: "target-1" });
    seedScoutingReports(db, { id: "b", target_id: "target-2" });
    const service = new ScoutingReportsService(db);

    const result = await service.list(CLUB, { targetId: "target-1" });

    assert.equal(result.data.length, 1);
    assert.equal(result.data[0]!.id, "a");
  });

  it("returns not-found for unknown ids", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutingReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "missing"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("hides other scouts' reports from non-reviewers", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db);
    const service = new ScoutingReportsService(db);

    await assert.rejects(
      () => service.get(CLUB, "scouting_reports-1", OTHER_SCOUT_CALLER),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("only the author can edit a draft", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { author_id: "user-1", status: "draft" });
    const service = new ScoutingReportsService(db);

    // Another scout cannot even see the draft, so the edit answers
    // not-found rather than leaking the report's existence.
    await assert.rejects(
      () =>
        service.update(
          CLUB,
          "user-2",
          "scouting_reports-1",
          { summary: "edited" },
          undefined,
          OTHER_SCOUT_CALLER,
        ),
      (error: unknown) =>
        error instanceof HttpError && error.status === 404,
    );
  });

  it("a submitted report is locked", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, {
      author_id: "user-1",
      status: "submitted",
      ...SUBMITTABLE,
    });
    const service = new ScoutingReportsService(db);

    await assert.rejects(
      () =>
        service.update(
          CLUB,
          "user-1",
          "scouting_reports-1",
          { summary: "edited" },
          undefined,
          SCOUT_CALLER,
        ),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });

  it("submit requires player, summary, recommendation, confidence and a rating", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { status: "draft" });
    const service = new ScoutingReportsService(db);

    await assert.rejects(
      () => service.submit(CLUB, "user-1", "scouting_reports-1"),
      (error: unknown) =>
        error instanceof HttpError &&
        error.code === RECRUIT_ERROR_CODES.VALIDATION_ERROR,
    );
  });

  it("submit locks the report, stamps submitted_at and emits the event", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { status: "draft", ...SUBMITTABLE });
    const service = new ScoutingReportsService(db);

    const record = await service.submit(CLUB, "user-1", "scouting_reports-1");

    assert.equal(record.status, "submitted");
    assert.ok(record.submittedAt);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scouting_reports.submitted"),
    );
  });

  it("submitting a report completes its linked assignment in the same transaction", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, {
      status: "draft",
      assignment_id: "assignment-1",
      ...SUBMITTABLE,
    });
    db.seed("recruit_scouting_assignments", [
      {
        id: "assignment-1",
        club_id: CLUB,
        title: "Scout him",
        scout_id: "staff-1",
        target_id: "target-1",
        fixture_id: null,
        due_on: null,
        observation_note: null,
        status: "in_progress",
        completed_at: null,
        created_at: "2026-02-01T00:00:00.000Z",
        updated_at: "2026-02-01T00:00:00.000Z",
      },
    ]);
    const service = new ScoutingReportsService(db);

    await service.submit(CLUB, "user-1", "scouting_reports-1");

    const assignment = db.tables.recruit_scouting_assignments[0]!;
    assert.equal(assignment.status, "completed");
    assert.ok(assignment.completed_at);
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scouting_assignments.completed"),
    );
  });

  it("rejects invalid status transitions", async () => {
    const db = new FakeSqlClient();
    seedScoutingReports(db, { status: "submitted" });
    const service = new ScoutingReportsService(db);

    await assert.rejects(
      () => service.submit(CLUB, "user-1", "scouting_reports-1"),
      (error: unknown) =>
        error instanceof HttpError && error.status === 400,
    );
  });
});

describe("ScoutingReportsService assignment ownership", () => {
  const SUBMIT_ONLY = {
    userId: "user-1",
    permissions: [
      "recruit.restricted.scouting-reports.read",
      "recruit.restricted.scouting-reports.submit",
    ],
  };

  function seedAssignment(db: FakeSqlClient) {
    db.seed("hr_staff", [
      { id: "staff-1", club_id: CLUB, full_name: "Ava Scout", status: "active" },
      { id: "staff-2", club_id: CLUB, full_name: "Ben Scout", status: "active" },
    ]);
    db.seed("recruit_scout_accounts", [
      { id: "acc-1", club_id: CLUB, staff_id: "staff-1", user_id: "user-1" },
    ]);
    db.seed("recruit_scouting_assignments", [
      { id: "asg-own", club_id: CLUB, scout_id: "staff-1", target_id: "target-1", status: "assigned" },
      { id: "asg-other", club_id: CLUB, scout_id: "staff-2", target_id: "target-1", status: "assigned" },
    ]);
  }

  it("lets a scout file a report against their own assignment", async () => {
    const db = new FakeSqlClient();
    seedAssignment(db);
    const service = new ScoutingReportsService(db);
    const created = await service.create(
      CLUB, "user-1",
      { title: "Own", targetId: "target-1", assignmentId: "asg-own" },
      undefined, SUBMIT_ONLY,
    );
    assert.equal(created.assignmentId, "asg-own");
  });

  it("rejects a report against another scout's assignment", async () => {
    const db = new FakeSqlClient();
    seedAssignment(db);
    const service = new ScoutingReportsService(db);
    await assert.rejects(
      () => service.create(
        CLUB, "user-1",
        { title: "Steal", targetId: "target-1", assignmentId: "asg-other" },
        undefined, SUBMIT_ONLY,
      ),
      (error: unknown) => error instanceof HttpError && error.status === 403,
    );
  });

  it("rejects a report whose player differs from the assignment's", async () => {
    const db = new FakeSqlClient();
    seedAssignment(db);
    const service = new ScoutingReportsService(db);
    await assert.rejects(
      () => service.create(
        CLUB, "user-1",
        { title: "Wrong", targetId: "target-9", assignmentId: "asg-own" },
        undefined, SUBMIT_ONLY,
      ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("lets an assignment manager reference any club assignment", async () => {
    const db = new FakeSqlClient();
    seedAssignment(db);
    const service = new ScoutingReportsService(db);
    const created = await service.create(
      CLUB, "head-1",
      { title: "Mgr", targetId: "target-1", assignmentId: "asg-other" },
      undefined,
      { userId: "head-1", permissions: ["recruit.scouting-assignments.manage"] },
    );
    assert.equal(created.assignmentId, "asg-other");
  });
});

describe("ScoutingReportsService positional templates (v27)", () => {
  async function seedTemplates(db: FakeSqlClient) {
    await new EvaluationTemplatesRepository(db).ensureSeeded(CLUB);
  }

  function seedStriker(db: FakeSqlClient) {
    db.seed("recruit_targets", [
      {
        id: "target-striker",
        club_id: CLUB,
        title: "Striker Proj",
        position: "Striker",
        status: "discovered",
        squad_player_id: null,
      },
    ]);
  }

  it("auto-resolves the position template and stores an immutable rating snapshot", async () => {
    const db = new FakeSqlClient();
    await seedTemplates(db);
    seedStriker(db);
    const service = new ScoutingReportsService(db);

    const created = await service.create(CLUB, "user-1", {
      title: "Template eval",
      targetId: "target-striker",
      attributeRatings: [
        { key: "finishing", rating: 8, comment: "Clinical" },
        { key: "movement", rating: 6 },
      ],
    });

    assert.equal(created.templatePositionKey, "striker");
    assert.equal(created.templateVersion, 1);
    assert.ok(created.templateId);
    // Weighted: (8*1.5 + 6*1.2) / (1.5+1.2) = 19.2/2.7 -> 7.11
    assert.equal(created.weightedScore, 7.11);
    assert.equal(created.evaluationComplete, false);

    // Snapshot rows persisted with weight copies.
    const snaps = db.tables.recruit_scout_report_attribute_ratings;
    assert.equal(snaps.length, 2);
    assert.ok(snaps.every((s) => s.report_id === created.id));
    assert.ok(snaps.every((s) => typeof s.weight === "number"));

    // get() returns the attribute ratings.
    const detail = await service.get(CLUB, created.id);
    assert.equal(detail.attributeRatings!.length, 2);
    assert.equal(
      detail.attributeRatings!.find((r) => r.key === "finishing")!.comment,
      "Clinical",
    );
  });

  it("rejects ratings for attributes outside the template", async () => {
    const db = new FakeSqlClient();
    await seedTemplates(db);
    seedStriker(db);
    const service = new ScoutingReportsService(db);

    await assert.rejects(
      () =>
        service.create(CLUB, "user-1", {
          title: "Bad keys",
          targetId: "target-striker",
          attributeRatings: [{ key: "not_an_attribute", rating: 5 }],
        }),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("marks the evaluation complete only when all required attributes are rated", async () => {
    const db = new FakeSqlClient();
    await seedTemplates(db);
    seedStriker(db);
    const templates = new EvaluationTemplatesService(db);
    const striker = await templates.resolveForPosition(CLUB, "striker");
    const requiredKeys = striker!.attributes
      .filter((a) => a.required)
      .map((a) => a.key);

    const reports = new ScoutingReportsService(db);
    const complete = await reports.create(CLUB, "user-1", {
      title: "Full eval",
      targetId: "target-striker",
      attributeRatings: requiredKeys.map((key) => ({ key, rating: 7 })),
    });
    assert.equal(complete.evaluationComplete, true);
    assert.equal(complete.weightedScore, 7);

    const partial = await reports.create(CLUB, "user-1", {
      title: "Partial eval",
      targetId: "target-striker",
      attributeRatings: requiredKeys.slice(0, 1).map((key) => ({
        key,
        rating: 7,
      })),
    });
    assert.equal(partial.evaluationComplete, false);
  });

  it("keeps historical snapshots when the template is later edited", async () => {
    const db = new FakeSqlClient();
    await seedTemplates(db);
    seedStriker(db);
    const reports = new ScoutingReportsService(db);
    const created = await reports.create(CLUB, "user-1", {
      title: "Snapshot test",
      targetId: "target-striker",
      attributeRatings: [{ key: "finishing", rating: 9 }],
    });
    const snapshotBefore = db.tables.recruit_scout_report_attribute_ratings.map(
      (r) => ({ ...r }),
    );

    // Admin edits the striker template: rename + change weights.
    const templates = new EvaluationTemplatesService(db);
    const striker = await templates.resolveForPosition(CLUB, "striker");
    await templates.update(
      CLUB,
      striker!.id,
      {
        attributes: [
          { key: "finishing", name: "Finishing (new)", weight: 5, required: true },
        ],
      },
      { userId: "head-1", permissions: ["recruit.evaluation-templates.manage"] },
    );

    const detail = await reports.get(CLUB, created.id);
    const finishing = detail.attributeRatings!.find((r) => r.key === "finishing")!;
    assert.equal(finishing.name, "Finishing");
    assert.equal(finishing.weight, snapshotBefore[0]!.weight);
    assert.equal(detail.weightedScore, created.weightedScore);
    assert.equal(detail.templateVersion, 1);
  });
});
