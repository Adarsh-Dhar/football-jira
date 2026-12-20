import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { ScoutIntelligenceService } from "../../services/scout-intelligence.service.ts";
import { Permission } from "../../policies/permissions.ts";

const CLUB = "club-1";
const OTHER_CLUB = "club-2";

const REVIEWER = {
  userId: "head-1",
  permissions: [
    Permission.ScoutingReportsManage,
    Permission.ScoutObservationsReview,
  ],
};
const SCOUT_A = {
  userId: "user-a",
  permissions: [Permission.ScoutObservationsRead],
};

function seedTarget(db: FakeSqlClient, overrides: Record<string, unknown> = {}) {
  db.seed("recruit_targets", [
    {
      id: "t-1",
      club_id: CLUB,
      title: "Target One",
      position: "ST",
      current_club: "North FC",
      status: "shortlisted",
      squad_player_id: null,
      provider_ref: null,
      ...overrides,
    },
  ]);
}

function futureExpiry(): string {
  return new Date(Date.now() + 3_600_000).toISOString();
}

describe("ScoutIntelligenceService v27 reads", () => {
  it("getPlayerStatistics combines provider stats and GPS metrics with attribution", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    db.seed("recruit_external_player_links", [
      {
        id: "link-1",
        club_id: CLUB,
        provider: "api-football",
        provider_player_id: "100",
        target_id: "t-1",
        provider_profile_url: "https://www.api-football.com/players/100",
      },
    ]);
    db.seed("recruit_player_statistics_snapshots", [
      {
        id: "snap-1",
        club_id: CLUB,
        provider: "api-football",
        provider_player_id: "100",
        season: "2024",
        competition: "Premier League",
        team_name: "North FC",
        normalized: {
          competitionName: "Premier League",
          appearances: 20,
          goals: 9,
          assists: 4,
          sourceAttribution: "API-Football v3 - Premier League",
        },
        source_attribution: "API-Football v3 - Premier League",
        fetched_at: "2026-02-01T00:00:00.000Z",
        expires_at: futureExpiry(),
      },
    ]);
    db.seed("perf_metric_observations", [
      {
        id: "gps-1",
        club_id: CLUB,
        target_id: "t-1",
        player_id: null,
        metric_key: "total_distance",
        metric_unit: "m",
        metric_value: 11000,
        session_date: "2026-02-01",
        external_session_id: "sess-1",
      },
      {
        id: "gps-2",
        club_id: CLUB,
        target_id: "t-1",
        player_id: null,
        metric_key: "total_distance",
        metric_unit: "m",
        metric_value: 12500,
        session_date: "2026-02-08",
        external_session_id: "sess-2",
      },
      {
        id: "gps-x",
        club_id: OTHER_CLUB,
        target_id: "t-1",
        player_id: null,
        metric_key: "total_distance",
        metric_unit: "m",
        metric_value: 99999,
        session_date: "2026-02-08",
        external_session_id: "sess-x",
      },
    ]);

    const svc = new ScoutIntelligenceService(db);
    const result = await svc.getPlayerStatistics(CLUB, "t-1", REVIEWER);

    assert.equal(result.target.id, "t-1");
    assert.equal(result.externalProvider, "api-football");
    const stats = result.providerStatistics as Record<string, unknown>[];
    assert.equal(stats.length, 1);
    assert.equal(stats[0]!.goals, 9);
    assert.equal(stats[0]!.competitionName, "Premier League");
    assert.match(String(stats[0]!.sourceAttribution), /API-Football/);

    const gps = result.gpsPerformance;
    assert.equal(gps.subject, "recruitment_target");
    const distance = gps.metrics.find((m) => m.metricKey === "total_distance")!;
    // Latest session wins; the other club's row is invisible.
    assert.equal(distance.latestValue, 12500);
    assert.equal(distance.sessionCount, 2);
  });

  it("reports an empty GPS state instead of inventing measurements", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    const svc = new ScoutIntelligenceService(db);
    const result = await svc.getPlayerStatistics(CLUB, "t-1", REVIEWER);
    assert.equal(result.externalProvider, null);
    assert.deepEqual(result.providerStatistics, []);
    assert.equal(result.gpsPerformance.metrics.length, 0);
    assert.match(result.gpsPerformance.note!, /No GPS measurements/);
  });

  it("scopes observations to the caller like the Observations screen", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    db.seed("recruit_scout_video_assets", [
      {
        id: "video-1",
        club_id: CLUB,
        title: "Footage",
        video_source: "external_link",
        external_url: "https://youtu.be/abc",
        target_id: "t-1",
      },
    ]);
    const base = {
      club_id: CLUB,
      video_id: "video-1",
      target_id: "t-1",
      timestamp_ms: 60000,
      event_type: "shot",
      assessment: "positive",
      tags: [],
    };
    db.seed("recruit_scout_video_observations", [
      { ...base, id: "obs-a", author_id: "user-a", notes: "Scout A note" },
      {
        ...base,
        id: "obs-b",
        author_id: "user-b",
        timestamp_ms: 70000,
        notes: "Scout B note",
      },
    ]);

    const svc = new ScoutIntelligenceService(db);
    const scoutView = await svc.getPlayerObservations(CLUB, "t-1", SCOUT_A);
    assert.equal(scoutView.observations.length, 1);
    assert.equal(scoutView.observations[0]!.authorId, "user-a");
    assert.equal(scoutView.videos.length, 1);

    const reviewView = await svc.getPlayerObservations(CLUB, "t-1", REVIEWER);
    assert.equal(reviewView.observations.length, 2);
  });

  it("getPlayerVideos returns metadata and clips but never watch URLs", async () => {
    const db = new FakeSqlClient();
    seedTarget(db);
    db.seed("recruit_scout_video_assets", [
      {
        id: "video-1",
        club_id: CLUB,
        title: "Footage",
        video_source: "external_link",
        external_url: "https://drive.google.com/file/d/secret/view",
        provider: "google-drive",
        provider_file_id: "file-1",
        target_id: "t-1",
        fixture_ref: "FIX-9",
        opponent: "North FC",
        competition: "Youth League",
        match_date: "2026-02-01",
        duration_ms: 5400000,
        created_by: "head-1",
      },
    ]);
    db.seed("recruit_scout_video_clips", [
      {
        id: "clip-1",
        club_id: CLUB,
        video_id: "video-1",
        target_id: "t-1",
        start_ms: 61000,
        end_ms: 73000,
        title: "First-time finish",
        event_category: "finishing",
      },
    ]);

    const svc = new ScoutIntelligenceService(db);
    const result = await svc.getPlayerVideos(CLUB, "t-1", REVIEWER);

    assert.equal(result.videos.length, 1);
    const video = result.videos[0]!;
    assert.equal(video.title, "Footage");
    assert.equal(video.provider, "google-drive");
    // The external watch URL must never reach the agent.
    assert.equal("externalUrl" in video, false);
    assert.equal(JSON.stringify(result).includes("drive.google.com"), false);

    assert.equal(result.clips.length, 1);
    assert.equal(result.clips[0]!.startMs, 61000);
    assert.equal(result.clips[0]!.endMs, 73000);
  });
});
