/**
 * Development-only Metrica PlayBase export importer.
 *
 * Reads a permitted event-tagging export downloaded from Metrica
 * PlayBase (.json or .csv) and produces normalized research DTOs
 * (JSONL on stdout or --out file). Player references and video
 * timecodes are preserved; rows without any usable signal are
 * skipped rather than invented.
 *
 * HARD RULES:
 *   - Refuses to run when NODE_ENV=production.
 *   - Never fetches from the network - local files only.
 *   - Only import exports the club is authorised to possess.
 *   - Output is research data only — not a commercial player DB.
 *
 * Usage:
 *   tsx --env-file-if-exists=.env scripts/import-metrica-export.ts <export-file> [--out events.jsonl]
 */

import { writeFileSync } from "node:fs";
import { basename } from "node:path";

import { parseMetricaExport } from "../features/recruitment-scouting-talent-identification/integrations/metrica-playbase/metrica-export.parser.ts";
import {
  mapTaggedEvent,
  summarizeExport,
  METRICA_SOURCE,
} from "../features/recruitment-scouting-talent-identification/integrations/metrica-playbase/metrica-export.mapper.ts";

function main(): void {
  if (process.env.NODE_ENV === "production") {
    console.error(
      "import-metrica-export is a development/research tool and refuses to run in production.",
    );
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  const outIdx = args.indexOf("--out");
  const outFile = outIdx >= 0 ? args[outIdx + 1] : undefined;

  if (!file) {
    console.error(
      "Usage: import-metrica-export.ts <export-file.json|.csv> [--out events.jsonl]",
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
  } else {
    process.stdout.write(output);
    console.error(footer);
  }
}

main();
