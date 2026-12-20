import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ScoutVideosService } from "../../services/scout-videos.service.ts";
import { HttpError } from "../../errors/app-error.ts";

const CLUB = "club-1";
const OTHER_CLUB = "club-2";

const MANAGER = {
  userId: "head-1",
  permissions: ["recruit.scout-videos.manage"],
};
const SCOUT = {
  userId: "scout-1",
  permissions: ["recruit.scout-videos.read"],
};

function seedTarget(db: FakeSqlClient, id = "target-1", clubId = CLUB) {
  db.seed("recruit_targets", [
    {
      id,
      club_id: clubId,
      title: "Target Player",
      position: "ST",
      status: "discovered",
      squad_player_id: null,
    },
  ]);
}

function seedVideo(db: FakeSqlClient, overrides: Record<string, unknown> = {}) {
  const row = {
    id: "video-1",
    club_id: CLUB,
    title: "U21 vs North",
    video_source: "external_link",
    external_url: "https://drive.google.com/file/d/abc/view",
    provider: null,
    provider_file_id: null,
    target_id: "target-1",
    assignment_id: null,
    fixture_ref: null,
    opponent: "North FC",
    competition: "Youth League",
    match_date: null,
    duration_ms: 5400000,
    created_by: "head-1",
    created_at: "2026-02-01T00:00:00.000Z",
    updated_at: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
  db.seed("recruit_scout_video_assets", [row]);
  return row;
}

describe("ScoutVideosService", () => {
  it("creates a video for an approved HTTPS provider URL", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    const service = new ScoutVideosService(db);

    const video = await service.create(
      CLUB,
      "head-1",
      {
        title: "Match footage",
        externalUrl: "https://www.youtube.com/watch?v=abc123",
        targetId: "target-1",
        opponent: "North FC",
      },
      undefined,
      MANAGER,
    );

    assert.equal(video.title, "Match footage");
    assert.equal(video.targetId, "target-1");
    assert.ok(
      db.outboxEvents().some((e) => e.event_type === "recruit.scout_videos.created"),
    );
  });

  it("rejects non-HTTPS, private and unapproved video URLs", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutVideosService(db);

    for (const url of [
      "http://drive.google.com/file/d/abc",
      "javascript:alert(1)",
      "https://localhost/video",
      "https://192.168.1.20/video",
      "https://evil.example.com/video",
      "not a url",
    ]) {
      await assert.rejects(
        () =>
          service.create(
            CLUB,
            "head-1",
            { title: "Bad", externalUrl: url },
            undefined,
            MANAGER,
          ),
        (error: unknown) => error instanceof HttpError && error.status === 400,
        url,
      );
    }
    assert.equal(db.tables.recruit_scout_video_assets.length, 0);
  });

  it("denies video management to plain scouts", async () => {
    const db = new FakeSqlClient();
    const service = new ScoutVideosService(db);
    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "scout-1",
          { title: "X", externalUrl: "https://youtu.be/abc" },
          undefined,
          SCOUT,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 403,
    );
  });

  it("rejects links to targets in another club", async () => {
    const db = new FakeSqlClient();
    seedTarget(db, "foreign-target", OTHER_CLUB);
    const service = new ScoutVideosService(db);

    await assert.rejects(
      () =>
        service.create(
          CLUB,
          "head-1",
          {
            title: "X",
            externalUrl: "https://youtu.be/abc",
            targetId: "foreign-target",
          },
          undefined,
          MANAGER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );
  });

  it("validates clip ranges and same-club links", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    seedTarget(db, "foreign-target", OTHER_CLUB);
    seedVideo(db);
    const service = new ScoutVideosService(db);

    await assert.rejects(
      () =>
        service.createClip(
          CLUB,
          "head-1",
          {
            videoId: "video-1",
            startMs: 5000,
            endMs: 5000,
            title: "Bad range",
          },
          undefined,
          MANAGER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );

    await assert.rejects(
      () =>
        service.createClip(
          CLUB,
          "head-1",
          {
            videoId: "video-1",
            targetId: "foreign-target",
            startMs: 0,
            endMs: 1000,
            title: "Bad link",
          },
          undefined,
          MANAGER,
        ),
      (error: unknown) => error instanceof HttpError && error.status === 400,
    );

    const clip = await service.createClip(
      CLUB,
      "head-1",
      {
        videoId: "video-1",
        targetId: "target-1",
        startMs: 61000,
        endMs: 73000,
        title: "First-time finish",
        eventCategory: "finishing",
      },
      undefined,
      MANAGER,
    );
    assert.equal(clip.durationMs, 12000);
    assert.equal(clip.startMs, 61000);

    // Detail view returns clips alongside the video.
    const detail = await service.get(CLUB, "video-1");
    assert.equal(detail.clips.length, 1);
    assert.equal(detail.clips[0]!.title, "First-time finish");
  });

  it("lists videos per target and enforces club isolation", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    seedTarget(db, "target-2");
    seedVideo(db);
    seedVideo(db, { id: "video-2", target_id: "target-2", title: "Other" });
    db.seed("recruit_scout_video_assets", [
      {
        id: "video-x",
        club_id: OTHER_CLUB,
        title: "Foreign",
        video_source: "external_link",
        external_url: "https://youtu.be/xyz",
        target_id: null,
        created_by: null,
      },
    ]);
    const service = new ScoutVideosService(db);

    const mine = await service.list(CLUB, { targetId: "target-1" });
    assert.equal(mine.data.length, 1);
    assert.equal(mine.data[0]!.id, "video-1");

    await assert.rejects(
      () => service.get(CLUB, "video-x"),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );
    await assert.rejects(
      () => service.get(OTHER_CLUB, "video-1"),
      (error: unknown) => error instanceof HttpError && error.status === 404,
    );
  });
});
