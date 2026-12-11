// Runs every job in every module (club context set) and writes a TSV: module, job, status, findings, note.
// usage: node jobs-report.mjs <out.tsv> [slice 0..N-1] [of N]    (slicing keeps each call under shell time limits)
import fs from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:4000";
const CLUB = process.env.CLUB ?? "11111111-1111-4111-8111-111111111111";
const H = { Authorization: "Bearer dev-token", "x-club-id": CLUB };
const [out, k = "0", n = "1"] = process.argv.slice(2);
const mods = (await (await fetch(`${BASE}/dev/jobs`, { headers: H })).json()).modules.filter((_, i) => i % +n === +k);
const rows = [];
for (const m of mods) {
  const r = await fetch(`${BASE}/dev/jobs/${m}/run-all`, { method: "POST", headers: H });
  const body = await r.json();
  for (const j of body.data ?? []) {
    const msgs = (j.logs ?? []).map(l => l.message);
    let findings = 0, note = "";
    for (const s of msgs) { const x = s.match(/: (\d+) record\(s\)/) ?? s.match(/: (\d+)$/); if (x) findings += +x[1]; }
    const interesting = msgs.find(s => /record\(s\)|nothing to report|: \d+$/.test(s));
    note = interesting ?? (j.error ?? "");
    rows.push([m, j.jobId, j.status, findings, note.replace(/\t|\n/g, " ").slice(0, 100)].join("\t"));
  }
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(`${out}: ${rows.length} jobs`);
