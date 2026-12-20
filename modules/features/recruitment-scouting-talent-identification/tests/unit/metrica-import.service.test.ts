import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { FakeSqlClient } from "./fake-sql-client.ts";
import { parseMetricaExport } from "../../integrations/metrica-playbase/metrica-export.parser.ts";
import { mapTaggedEvent } from "../../integrations/metrica-playbase/metrica-export.mapper.ts";
import { MetricaImportService } from "../../services/metrica-import.service.ts";

const CLUB = "club-1";

function tmpDir(): string {
  return mkdtempSync(join(tmpdir(), "metrica-import-"));
}

function exportEvents(rows: Record<string, unknown>[]): string {
  const dir = tmpDir();
  const file = join(dir, "export.json");
  writeFileSync(file, JSON.stringify(rows));
  return file;
}

function mappedEvents(file: string) {
  return parseMetricaExport(file)
    .map(mapTaggedEvent)
    .filter((event): event is NonNullable<typeof event> => event !== undefined);
}

function seedVideo(db: FakeSqlClient): void {
  db.seed("recruit_scout_video_assets", [
    {
      id: "video-1",
      club_id: CLUB,
      title: "U23 vs Town",
      video_source: "external_link",
      external_url: "https://youtu.be/abc",
      provider: null,
      provider_file_id: null,
      target_id: null,
      fixture_ref: "U23 vs Town",
    },
  ]);
}

function seedTarget(
  db: FakeSqlClient,
  overrides: Record<string, unknown> = {},
): void {
  db.seed("recruit_targets", [
    {
      id: "target-1",
      club_id: CLUB,
      title: "Player A",
      position: "CM",
      current_club: "North FC",
      provider_ref: "metrica-playbase:4471",
      squad_player_id: null,
      status: "discovered",
      ...overrides,
    },
  ]);
}

describe("MetricaImportService", () => {
  it("imports observations with player matching and rerun deduplication", async () => {
    const dir = tmpDir();
    const file = join(dir, "export.json");
    writeFileSync(
      file,
      JSON.stringify([
        {
          id: "evt-1",
          match: "U23 vs Town",
          timecode: "12:34.500",
          period: "2nd half",
          tag: "through_ball",
          playerId: "4471",
          playerName: "Player A",
          jersey: "10",
          team: "Home",
          notes: "weight of pass",
          tags: "creative, final_third",
        },
        {
          id: "evt-2",
          timecode: "67:30",
          playerName: "Unknown Player",
          tag: "shot",
        },
        {
          id: "evt-3",
          timecode: "70:00",
          tag: "clearance",
        },
      ]),
    );

    const db = new FakeSqlClient();
    seedVideo(db);
    seedTarget(db);
    const service = new MetricaImportService(db);
    const events = mappedEvents(file);

    const first = await service.import({
      clubId: CLUB,
      events,
      exportName: "export",
      video: { videoId: "video-1" },
    });

    assert.equal(first.videoId, "video-1");
    assert.equal(first.videoCreated, false);
    assert.equal(first.imported, 3);
    assert.equal(first.duplicates, 0);
    assert.deepEqual(first.unmatchedPlayers, ["Unknown Player"]);

    const observations = db.tables.recruit_scout_video_observations;
    assert.equal(observations.length, 3);
    const firstObservation = observations.find((row) => row.source_ref === "event:evt-1");
    assert.ok(firstObservation);
    assert.equal(firstObservation.video_id, "video-1");
    assert.equal(firstObservation.target_id, "target-1");
    assert.equal(firstObservation.timestamp_ms, 754_500);
    assert.equal(firstObservation.match_period, "2nd half");
    assert.equal(firstObservation.event_type, "through_ball");
    assert.equal(firstObservation.source, "metrica-playbase");
    assert.deepEqual(firstObservation.tags, ["creative", "final_third"]);

    const second = await service.import({
      clubId: CLUB,
      events,
      exportName: "export",
      video: { videoId: "video-1" },
    });
    assert.equal(second.imported, 0);
    assert.equal(second.duplicates, 3);
    assert.equal(db.tables.recruit_scout_video_observations.length, 3);

    rmSync(dir, { recursive: true, force: true });
  });

  it("creates the video asset once and matches players by normalized name", async () => {
    const file = exportEvents([
      {
        timecode: "1:00",
        playerName: "player   a",
        tag: "pass",
      },
    ]);

    const db = new FakeSqlClient();
    seedTarget(db, { provider_ref: null });
    const service = new MetricaImportService(db);
    const events = mappedEvents(file);

    const first = await service.import({
      clubId: CLUB,
      events,
      exportName: "export",
      video: { externalUrl: "https://youtu.be/abc" },
    });

    assert.equal(first.videoCreated, true);
    assert.equal(first.imported, 1);
    assert.equal(db.tables.recruit_scout_video_assets.length, 1);
    const video = db.tables.recruit_scout_video_assets[0]!;
    assert.equal(video.provider, "metrica-playbase");
    assert.equal(video.external_url, "https://youtu.be/abc");

    const observation = db.tables.recruit_scout_video_observations[0]!;
    assert.equal(observation.video_id, video.id);
    assert.equal(observation.target_id, "target-1");

    const second = await service.import({
      clubId: CLUB,
      events,
      exportName: "export",
      video: { externalUrl: "https://youtu.be/abc" },
    });
    assert.equal(second.videoCreated, false);
    assert.equal(second.duplicates, 1);
    assert.equal(db.tables.recruit_scout_video_assets.length, 1);
    assert.equal(db.tables.recruit_scout_video_observations.length, 1);

    rmSync(file, { force: true });
    rmSync(join(file, ".."), { recursive: true, force: true });
  });

  it("leaves ambiguous player names unmatched instead of guessing", async () => {
    const file = exportEvents([
      { timecode: "2:00", playerName: "Player A", tag: "shot" },
    ]);
    const db = new FakeSqlClient();
    seedVideo(db);
    seedTarget(db, { id: "target-1", provider_ref: null });
    seedTarget(db, { id: "target-2", provider_ref: null });
    const service = new MetricaImportService(db);

    const result = await service.import({
      clubId: CLUB,
      events: mappedEvents(file),
      exportName: "export",
      video: { videoId: "video-1" },
    });

    assert.equal(result.imported, 1);
    assert.deepEqual(result.ambiguousPlayers, ["Player A"]);
    assert.equal(
      db.tables.recruit_scout_video_observations[0]!.target_id,
      null,
    );

    rmSync(file, { force: true });
    rmSync(join(file, ".."), { recursive: true, force: true });
  });
});
