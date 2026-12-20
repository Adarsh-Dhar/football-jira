/**
 * Development-only Metrica PlayBase export importer.
 *
 * Reads a permitted event-tagging export downloaded from Metrica
 * PlayBase (.json or .csv) and either:
 *   - emits normalized research DTOs (JSONL on stdout or --out), or
 *   - with --import, writes SCOUT DESK video observations through the
 *     existing observation service with player matching and
 *     source-reference deduplication.
 *
 * Player references and video timecodes are preserved; rows without
 * any usable signal are skipped rather than invented.
 *
 * HARD RULES:
 *   - Refuses to run when NODE_ENV=production.
 *   - Never fetches from the network - local files only.
 *   - Only import exports the club is authorised to possess.
 *   - Output is research data only — not a commercial player DB.
 *
 * Usage:
 *   tsx --env-file-if-exists=.env scripts/import-metrica-export.ts <export-file> [--out events.jsonl]
 *   tsx --env-file-if-exists=.env scripts/import-metrica-export.ts <export-file> \
 *     --import --club-id <uuid> (--video-id <uuid> | --video-url <https-url>) \
 *     [--video-title <title>] [--session-ref <ref>] [--actor-id <uuid>]
 */

import { writeFileSync } from "node:fs";
import { basename } from "node:path";

import { parseMetricaExport } from "../features/recruitment-scouting-talent-identification/integrations/metrica-playbase/metrica-export.parser.ts";
import {
  mapTaggedEvent,
  summarizeExport,
  METRICA_SOURCE,
} from "../features/recruitment-scouting-talent-identification/integrations/metrica-playbase/metrica-export.mapper.ts";
import { MetricaImportService } from "../features/recruitment-scouting-talent-identification/services/metrica-import.service.ts";
import {
  createPgDatabase,
  isUuid,
  pgConfigFromEnv,
  runWithClubContext,
} from "../shared/database/index.ts";

const VALUE_FLAGS = new Set([
  "out",
  "club-id",
  "video-id",
  "video-url",
  "video-title",
  "session-ref",
  "match-ref",
  "actor-id",
  "correlation-id",
]);

function parseArgs(args: string[]) {
  const positionals: string[] = [];
  const values = new Map<string, string>();
  const flags = new Set<string>();

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    if (!arg.startsWith("--")) {
      positionals.push(arg);
      continue;
    }
    const name = arg.slice(2);
    if (VALUE_FLAGS.has(name)) {
      const value = args[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error(`Missing value for --${name}`);
      }
      values.set(name, value);
      i += 1;
    } else {
      flags.add(name);
    }
  }

  return { positionals, values, flags };
}

function value(
  values: Map<string, string>,
  name: string,
): string | undefined {
  return values.get(name);
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    console.error(
      "import-metrica-export is a development/research tool and refuses to run in production.",
    );
    process.exit(1);
  }

  const { positionals, values, flags } = parseArgs(process.argv.slice(2));
  const file = positionals[0];
  const outFile = value(values, "out");
  const shouldImport = flags.has("import");

  if (!file) {
    console.error(
      "Usage: import-metrica-export.ts <export-file.json|.csv> [--out events.jsonl] " +
        "| --import --club-id <uuid> (--video-id <uuid> | --video-url <https-url>)",
    );
    process.exit(1);
  }

  const rows = parseMetricaExport(file);
  const mapped = rows
    .map(mapTaggedEvent)
    .filter((e): e is NonNullable<typeof e> => e !== undefined);

  if (mapped.length === 0) {
    console.error(
      `No Metrica event rows could be read from ${file}. ` +
        "Check the file is a permitted PlayBase event-tagging export (JSON or CSV).",
    );
    process.exit(1);
  }

  const summary = summarizeExport(mapped, basename(file));
  const lines: string[] = [];
  lines.push(JSON.stringify({ kind: "export", ...summary }));
  for (const e of mapped) lines.push(JSON.stringify({ kind: "event", ...e }));

  const output = `${lines.join("\n")}\n`;
  const footer = `# source=${METRICA_SOURCE} file=${basename(file)} events=${mapped.length} players=${summary.players.length}`;

  if (outFile) {
    writeFileSync(outFile, output);
    console.error(footer);
    console.error(`Wrote ${mapped.length} events to ${outFile}`);
  } else if (!shouldImport) {
    process.stdout.write(output);
    console.error(footer);
  }

  if (!shouldImport) return;

  const clubId = value(values, "club-id");
  const actorId = value(values, "actor-id");
  if (!clubId || !isUuid(clubId)) {
    throw new Error("--import requires --club-id <uuid>");
  }
  if (actorId && !isUuid(actorId)) {
    throw new Error("--actor-id must be a uuid");
  }

  const videoUrl =
    value(values, "video-url") ?? mapped.find((event) => event.videoUrl)?.videoUrl;
  const fixtureRef =
    value(values, "match-ref") ?? mapped.find((event) => event.matchRef)?.matchRef;
  const exportStem = basename(file).replace(/\.[^.]+$/, "");

  const database = createPgDatabase(pgConfigFromEnv());
  try {
    const db = await database.factory();
    const service = new MetricaImportService(db);
    const result = await runWithClubContext(
      clubId,
      () =>
        service.import({
          clubId,
          actorId,
          events: mapped,
          exportName: exportStem,
          video: {
            videoId: value(values, "video-id"),
            externalUrl: videoUrl,
            title: value(values, "video-title") ?? exportStem,
            providerFileId:
              value(values, "session-ref") ?? exportStem,
            fixtureRef,
          },
          correlationId: value(values, "correlation-id"),
        }),
      actorId,
    );

    console.error(
      `# import video=${result.videoId ?? "none"} created=${result.videoCreated} ` +
        `imported=${result.imported} duplicates=${result.duplicates} ` +
        `skipped=${result.skipped} failed=${result.failed} ` +
        `unmatchedPlayers=${result.unmatchedPlayers.length} ` +
        `ambiguousPlayers=${result.ambiguousPlayers.length}`,
    );
    if (result.failed > 0 || (result.imported === 0 && result.duplicates === 0)) {
      process.exitCode = 1;
    }
  } finally {
    await database.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
