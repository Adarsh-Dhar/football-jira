import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ScoutObservationsService } from "../../services/scout-observations.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const OTHER_CLUB = "club-2";

const SCOUT_A = {
  userId: "user-a",
  permissions: ["recruit.scout-observations.read"],
};
const SCOUT_B = {
  userId: "user-b",
  permissions: ["recruit.scout-observations.read"],
};
const REVIEWER = {
  userId: "head-1",
  permissions: ["recruit.scout-observations.review"],
};
const MANAGER = {
  userId: "admin-1",
  permissions: ["recruit.scout-observations.manage"],
};

function seedVideo(db: FakeSqlClient, clubId = CLUB) {
  db.seed("recruit_scout_video_assets", [
    {
      id: "video-1",
      club_id: clubId,
      title: "Match footage",
      video_source: "external_link",
      external_url: "https://youtu.be/abc",
      target_id: "target-1",
    },
  ]);
}

function seedTarget(db: FakeSqlClient, clubId = CLUB) {
  db.seed("recruit_targets", [
    {
      id: "target-1",
      club_id: clubId,
      title: "Target",
      position: "ST",
      status: "discovered",
      squad_player_id: null,
    },
  ]);
}

function seedObservation(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
) {
  const row = {
    id: "obs-1",
    club_id: CLUB,
    video_id: "video-1",
    target_id: "target-1",
    assignment_id: null,
    report_id: null,
    author_id: "user-a",
    timestamp_ms: 61000,
    match_period: "first_half",
    event_type: "chance_created",
    assessment: "positive",
    notes: "Great through ball",
    tags: ["vision"],
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_scout_video_observations", [row]);
  return row;
}

describe("ScoutObservationsService", () => {
  it("creates an observation stamped with the verified author", async () => {
    const db = new FakeSqlClient();
    seedVideo(db);
    seedTarget(db);
    const service = new ScoutObservationsService(db);

    const obs = await service.create(
      CLUB,
      "user-a",
      {
        videoId: "video-1",
        targetId: "target-1",
        timestampMs: 75400,
        eventType: "shot",
        assessment: "positive",
        notes: "Low driven finish",
        tags: ["finishing"],
      },
      undefined,
      SCOUT_A,
    );

    assert.equal(obs.authorId, "user-a");
    assert.equal(obs.timestampMs, 75400);
    assert.equal(obs.assessment, "positive");
    assert.ok(
      db.outboxEvents().some(
        (e) => e.event_type === "recruit.scout_observations.created",
      ),
    );
  });

  it("rejects observations linked to records in another club", async () => {
    const db = new FakeSqlClient();
    seedVideo(db, OTHER_CLUB);
    const service = new ScoutObservationsService(db);

    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "user-a",
          { videoId: "video-1", timestampMs: 0, eventType: "shot" },
          undefined,
          SCOUT_A,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("scopes list and get to the author's own observations for scouts", async () => {
    const db = new FakeSqlClient();
    seedVideo(db);
    seedObservation(db, { id: "obs-a", author_id: "user-a" });
    seedObservation(db, {
      id: "obs-b",
      author_id: "user-b",
      timestamp_ms: 120000,
    });
    const service = new ScoutObservationsService(db);

    const mine = await service.list(CLUB, {}, SCOUT_A);
    assert.equal(mine.data.length, 1);
    assert.equal(mine.data[0]!.id, "obs-a");

    // Asking for someone else's id returns not-found, not a leak.
    await assert.rejects(
      () => service.get(CLUB, "obs-b", SCOUT_A),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );

    // A scout cannot even query another author's rows.
    const other = await service.list(
      CLUB,
      { authorId: "user-b" },
      SCOUT_A,
    );
    assert.equal(other.data.length, 0);
  });

  it("lets reviewers see the whole department", async () => {
    const db = new FakeSqlClient();
    seedVideo(db);
    seedObservation(db, { id: "obs-a", author_id: "user-a" });
    seedObservation(db, {
      id: "obs-b",
      author_id: "user-b",
      timestamp_ms: 120000,
    });
    const service = new ScoutObservationsService(db);

    const all = await service.list(CLUB, {}, REVIEWER);
    assert.equal(all.data.length, 2);
    const fetched = await service.get(CLUB, "obs-b", REVIEWER);
    assert.equal(fetched.id, "obs-b");
  });

  it("enforces own-observation editing for scouts", async () => {
    const db = new FakeSqlClient();
    seedVideo(db);
    seedObservation(db, { id: "obs-a", author_id: "user-a" });
    seedObservation(db, {
      id: "obs-b",
      author_id: "user-b",
      timestamp_ms: 120000,
    });
    const service = new ScoutObservationsService(db);

    // Scout B cannot edit scout A's observation.
    await assert.rejects(
      () =>
        service.update(
          CLUB,
          "user-b",
          "obs-a",
          { notes: "hijack" },
          undefined,
          SCOUT_B,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );

    // Scout B also cannot see it to begin with (visibility first).
    await assert.rejects(
      () =>
        service.update(
          CLUB,
          "user-a",
          "obs-b",
          { notes: "hijack" },
          undefined,
          SCOUT_A,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );

    // Own observation edits fine.
    const updated = await service.update(
      CLUB,
      "user-a",
      "obs-a",
      { assessment: "negative", notes: "Misplaced pass" },
      undefined,
      SCOUT_A,
    );
    assert.equal(updated.assessment, "negative");

    // A reviewer can read but not rewrite someone else's observation.
    await assert.rejects(
      () =>
        service.update(
          CLUB,
          "head-1",
          "obs-b",
          { notes: "Reviewed: tactical foul" },
          undefined,
          REVIEWER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 403,
    );

    // A manager (head scout/admin tier) can correct any observation.
    const reviewed = await service.update(
      CLUB,
      "admin-1",
      "obs-b",
      { notes: "Reviewed: tactical foul" },
      undefined,
      MANAGER,
    );
    assert.equal(reviewed.notes, "Reviewed: tactical foul");
  });

  it("deletes only visible, own observations for scouts", async () => {
    const db = new FakeSqlClient();
    seedVideo(db);
    seedObservation(db, { id: "obs-a", author_id: "user-a" });
    seedObservation(db, {
      id: "obs-b",
      author_id: "user-b",
      timestamp_ms: 120000,
    });
    const service = new ScoutObservationsService(db);

    await assert.rejects(
      () => service.remove(CLUB, "user-b", "obs-a", undefined, SCOUT_B),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );

    const result = await service.remove(CLUB, "user-a", "obs-a", undefined, SCOUT_A);
    assert.equal(result.deleted, true);
    assert.equal(
      db.tables.recruit_scout_video_observations.some((o) => o.id === "obs-a"),
      false,
    );
  });

  it("lists observations chronologically per video and per target", async () => {
    const db = new FakeSqlClient();
    seedVideo(db);
    seedTarget(db);
    seedObservation(db, {
      id: "obs-late",
      author_id: "user-a",
      timestamp_ms: 120000,
    });
    seedObservation(db, {
      id: "obs-early",
      author_id: "user-a",
      timestamp_ms: 10000,
    });
    const service = new ScoutObservationsService(db);

    const forVideo = await service.listForVideo(CLUB, "video-1", SCOUT_A);
    assert.deepEqual(
      forVideo.observations.map((o) => o.id),
      ["obs-early", "obs-late"],
    );

    const forTarget = await service.listForTarget(CLUB, "target-1", SCOUT_A);
    assert.equal(forTarget.observations.length, 2);
    assert.equal(forTarget.videos.length, 1);

    await assert.rejects(
      () => service.listForVideo(CLUB, "missing", SCOUT_A),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );
  });
});
