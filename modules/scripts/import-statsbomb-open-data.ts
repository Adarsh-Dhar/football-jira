/**
 * Development-only StatsBomb Open Data importer.
 *
 * Reads a locally downloaded StatsBomb Open Data directory and
 * produces normalized research DTOs (JSONL on stdout or --out file).
 *
 * HARD RULES:
 *   - Refuses to run when NODE_ENV=production.
 *   - Never fetches from the network.
 *   - Output is research data only — not a commercial player DB.
 *
 * Usage:
 *   tsx --env-file-if-exists=.env scripts/import-statsbomb-open-data.ts <open-data-dir> [--out research.jsonl]
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  discoverMatchDirs,
  parseEventsFile,
  parseLineupsFile,
  parseMatchesFile,
} from "../features/recruitment-scouting-talent-identification/integrations/statsbomb-open-data/statsbomb-event.parser.ts";
import {
  mapEvent,
  summarizeMatch,
  STATSBOMB_SOURCE,
} from "../features/recruitment-scouting-talent-identification/integrations/statsbomb-open-data/statsbomb-event.mapper.ts";

function main(): void {
  if (process.env.NODE_ENV === "production") {
    console.error(
      "import-statsbomb-open-data is a development/research tool and refuses to run in production.",
    );
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const root = args.find((a) => !a.startsWith("--"));
  const outIdx = args.indexOf("--out");
  const outFile = outIdx >= 0 ? args[outIdx + 1] : undefined;

  if (!root) {
    console.error("Usage: import-statsbomb-open-data.ts <open-data-dir> [--out research.jsonl]");
    process.exit(1);
  }

  const matchDirs = discoverMatchDirs(root);
  const lines: string[] = [];
  let matchCount = 0;
  let eventCount = 0;
  let playerCount = 0;

  for (const { matchDir, matchId } of matchDirs) {
    const eventsPath = join(matchDir, "events.json");
    const lineupsPath = join(matchDir, "lineups.json");

    const events = parseEventsFile(eventsPath);
    const players = parseLineupsFile(lineupsPath);

    // Match metadata lives in the competition-level matches.json when
    // present; fall back to the directory name for the id.
    const matchIndexPath = join(root, matchDir.split("/").slice(-3, -2)[0] ?? "", "matches.json");
    const indexed = parseMatchesFile(matchIndexPath).find((m) => m.matchId === matchId);
    const matchRef = indexed ?? {
      matchId,
      homeTeam: "",
      awayTeam: "",
    };

    const mapped = events
      .map((e) => mapEvent(e, matchId))
      .filter((e): e is NonNullable<typeof e> => e !== undefined);

    const summary = summarizeMatch(matchRef, players, mapped.length);
    lines.push(JSON.stringify({ kind: "match", ...summary }));
    for (const e of mapped) lines.push(JSON.stringify({ kind: "event", ...e }));

    matchCount += 1;
    eventCount += mapped.length;
    playerCount += players.length;
  }

  const output = `${lines.join("\n")}\n`;
  const attribution = `# source=${STATSBOMB_SOURCE} research-only\n`;
  if (outFile) {
    writeFileSync(outFile, attribution + output, "utf8");
    console.log(`Wrote ${matchCount} matches, ${eventCount} events, ${playerCount} lineup entries to ${outFile}`);
  } else {
    process.stdout.write(attribution + output);
  }
}

main();
