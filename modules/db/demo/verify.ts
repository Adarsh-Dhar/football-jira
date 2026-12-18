import type { Client } from "pg";

/**
 * demo:verify — post-seed verification report.
 *
 * Reports coverage (modules/resources/tables), per-table row counts,
 * failed operations, broken-looking relationships and whether the club
 * looks ready for manual acceptance testing. It verifies record
 * *presence* and referential shape; it does not claim business-logic
 * correctness.
 */

export interface VerifyReport {
  clubId: string;
  clubName: string | null;
  runId: string | null;
  tablesWithDemoRows: number;
  totalDemoRows: number;
  modulesCovered: number;
  resourcesWithRows: number;
  resourcesWithoutRows: string[];
  perModule: { module: string; tables: number; rows: number }[];
  relationshipChecks: { check: string; ok: boolean; detail: string }[];
  scenarioChecks: { check: string; ok: boolean; detail: string }[];
  integrationNotes: string[];
  aiConfigured: boolean;
  readyForAcceptanceTesting: boolean;
  warnings: string[];
}

const MODULE_PREFIXES: Record<string, string> = {
  academy: "Academy & Youth Development",
  accom: "Travel Accommodation Relocation",
  aiops: "AI Football Operations Intelligence",
  assessments: "Academy & Youth Development",
  attendance_records: "Coaching Training Management",
  autom: "AI Manager Automation",
  cevent: "Club Events Hospitality Community",
  coach: "Coaching Training Management",
  cohort: "Academy & Youth Development",
  comms: "Communication Internal Collaboration",
  comp: "Match Officials Competition Administration",
  contracts: "Contracts Transfers Registration",
  ctr: "Contracts Transfers Registration",
  culture: "Team Culture Social Activities",
  dep: "Cross Department Dependency Engine",
  dept: "Department Management",
  development: "Academy & Youth Development",
  disc: "Player Discipline Fines Behaviour",
  documents: "Club Knowledge SOPs",
  document_verifications: "Club Knowledge SOPs",
  elig: "Suspension Player Eligibility",
  ethics: "Club Ethics Conduct Compliance",
  event_participants: "Club Events Hospitality Community",
  fac: "Facilities Infrastructure Maintenance",
  fin: "Finance Budgets Club Expenditure",
  fixt: "Fixture Matchweek Manager",
  fixtures: "Fixture Matchweek Manager",
  guardians: "Academy & Youth Development",
  guardian_consents: "Academy & Youth Development",
  guardian_consent_history: "Academy & Youth Development",
  guardian_device_tokens: "Academy & Youth Development",
  gov: "Club Structure Hierarchy Governance",
  hr: "Staff Management Human Resources",
  impact: "Change Impact Engine",
  injury: "Injury Management Rehabilitation",
  integration_sync_records: "Administration",
  kit: "Kit Equipment Management",
  logi: "Travel Logistics Management",
  mday: "Matchday Operations Incident Centre",
  media: "Media Communications Management",
  medp: "Medical Performance Coordination",
  mktg: "Media Marketing Club Communications",
  nutr: "Nutrition Catering Management",
  notifications: "Administration",
  path: "Academy & Youth Development",
  pathways: "Academy & Youth Development",
  perf: "Player Performance Sports Science",
  player_availability: "Squad Player Coordination",
  player_guardians: "Academy & Youth Development",
  player_placements: "Academy & Youth Development",
  player_transitions: "Academy & Youth Development",
  ppr: "Player PR Personal Branding",
  registrations: "Contracts Transfers Registration",
  rel: "Player Relations Management",
  safeguarding: "Club Ethics Conduct Compliance",
  scholarships: "Academy & Youth Development",
  season: "Season Planning Long Term Strategy",
  sec: "Security Safety Risk Management",
  session_coaches: "Coaching Training Management",
  session_participants: "Coaching Training Management",
  shared: "Administration",
  sop: "Club Knowledge SOPs",
  squad: "Squad Player Coordination",
  tact: "Tactical Strategy Decision Management",
  team_players: "Academy & Youth Development",
  training_plans: "Coaching Training Management",
  training_sessions: "Coaching Training Management",
  trial_feedback: "Recruitment Scouting Talent Identification",
  trials: "Recruitment Scouting Talent Identification",
  welf: "Player Welfare Personal Support",
};

function moduleOf(table: string): string {
  const prefix = table.split("_")[0]!;
  return (
    MODULE_PREFIXES[prefix] ??
    MODULE_PREFIXES[table] ??
    table
      .split("_")
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase() + p.slice(1))
      .join(" ")
  );
}

export async function runVerify(
  db: Client,
  clubId: string,
): Promise<VerifyReport> {
  const report: VerifyReport = {
    clubId,
    clubName: null,
    runId: null,
    tablesWithDemoRows: 0,
    totalDemoRows: 0,
    modulesCovered: 0,
    resourcesWithRows: 0,
    resourcesWithoutRows: [],
    perModule: [],
    relationshipChecks: [],
    scenarioChecks: [],
    integrationNotes: [],
    aiConfigured: false,
    readyForAcceptanceTesting: false,
    warnings: [],
  };

  const club = await db.query<{ name: string }>(
    `SELECT name FROM clubs WHERE id=$1`,
    [clubId],
  );
  report.clubName = club.rows[0]?.name ?? null;

  const run = await db.query<{ id: string }>(
    `SELECT id::text AS id FROM demo_seed_runs
      WHERE club_id=$1 ORDER BY created_at DESC LIMIT 1`,
    [clubId],
  );
  report.runId = run.rows[0]?.id ?? null;

  // Tables with demo rows.
  const perTable = await db.query<{ table_name: string; n: string }>(
    `SELECT table_name, count(*)::text AS n
       FROM demo_seed_records WHERE club_id=$1
      GROUP BY table_name ORDER BY table_name`,
    [clubId],
  );
  const withRows = new Set(perTable.rows.map((r) => r.table_name));
  report.tablesWithDemoRows = withRows.size;
  report.totalDemoRows = perTable.rows.reduce((a, r) => a + Number(r.n), 0);
  report.resourcesWithRows = withRows.size;

  // Module rollup.
  const modMap = new Map<string, { tables: number; rows: number }>();
  for (const r of perTable.rows) {
    const mod = moduleOf(r.table_name);
    const cur = modMap.get(mod) ?? { tables: 0, rows: 0 };
    cur.tables++;
    cur.rows += Number(r.n);
    modMap.set(mod, cur);
  }
  report.modulesCovered = modMap.size;
  report.perModule = [...modMap.entries()]
    .map(([module, v]) => ({ module, tables: v.tables, rows: v.rows }))
    .sort((a, b) => b.rows - a.rows);

  // Tenant tables with zero demo rows.
  const allTenant = await db.query<{ table_name: string }>(
    `SELECT DISTINCT c.table_name
       FROM information_schema.columns c
       JOIN information_schema.tables t
         ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema='public' AND t.table_type='BASE TABLE'
        AND c.column_name='club_id'
        AND c.table_name NOT LIKE 'demo_seed_%'
        AND c.table_name NOT IN ('schema_migrations','clubs','processed_events',
          'idempotency_records','shared_event_relay_log','shared_event_relay_attempts',
          'platform_forge_user_access','platform_forge_club_invitations')`,
  );
  report.resourcesWithoutRows = allTenant.rows
    .map((r) => r.table_name)
    .filter((t) => !withRows.has(t));

  // ---- relationship checks ---------------------------------------------
  const count = async (sql: string, params: unknown[] = [clubId]): Promise<number> => {
    try {
      const r = await db.query<{ n: string }>(sql, params);
      return Number(r.rows[0]?.n ?? 0);
    } catch {
      return -1; // table/column missing — reported as a failed check
    }
  };

  const players = await count(
    `SELECT count(*)::text n FROM squad_players WHERE club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "squad_players exist",
    ok: players >= 20,
    detail: `${players} first-team players`,
  });

  const academy = await count(
    `SELECT count(*)::text n FROM academy_players WHERE club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "academy_players exist",
    ok: academy >= 10,
    detail: `${academy} academy players`,
  });

  const staff = await count(`SELECT count(*)::text n FROM hr_staff WHERE club_id=$1`);
  report.relationshipChecks.push({
    check: "hr_staff exist",
    ok: staff >= 10,
    detail: `${staff} staff members`,
  });

  const injuries = await count(
    `SELECT count(*)::text n FROM injury_injuries i
       JOIN squad_players p ON p.id=i.player_id AND p.club_id=i.club_id
      WHERE i.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "injuries reference real squad players",
    ok: injuries >= 2,
    detail: `${injuries} injury records joined to squad_players`,
  });

  const susp = await count(
    `SELECT count(*)::text n FROM elig_suspensions s
       JOIN squad_players p ON p.id=s.player_id AND p.club_id=s.club_id
      WHERE s.club_id=$1 AND s.status='active'`,
  );
  report.relationshipChecks.push({
    check: "active suspension references real player",
    ok: susp >= 1,
    detail: `${susp} active suspensions`,
  });

  const susMatches = await count(
    `SELECT count(*)::text n FROM elig_suspension_matches m
       JOIN fixt_fixtures f ON f.id=m.fixture_id AND f.club_id=m.club_id
      WHERE m.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "suspension matches reference real fixtures",
    ok: susMatches >= 1,
    detail: `${susMatches} suspension-match links`,
  });

  const fixtures = await count(`SELECT count(*)::text n FROM fixt_fixtures WHERE club_id=$1`);
  report.relationshipChecks.push({
    check: "fixtures exist",
    ok: fixtures >= 8,
    detail: `${fixtures} fixtures`,
  });

  const mdSquads = await count(
    `SELECT count(*)::text n FROM fixt_matchday_squads ms
       JOIN fixt_fixtures f ON f.id=ms.fixture_id AND f.club_id=ms.club_id
       JOIN squad_players p ON p.id=ms.player_id AND p.club_id=ms.club_id
      WHERE ms.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "matchday squads join fixture+player",
    ok: mdSquads >= 10,
    detail: `${mdSquads} matchday squad rows`,
  });

  // attendance_records.player_id references academy_players by schema design.
  const attend = await count(
    `SELECT count(*)::text n FROM attendance_records a
       JOIN training_sessions s ON s.id=a.session_id AND s.club_id=a.club_id
       JOIN academy_players p ON p.id=a.player_id AND p.club_id=a.club_id
      WHERE a.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "attendance joins session+player",
    ok: attend >= 10,
    detail: `${attend} attendance rows`,
  });

  const contracts = await count(
    `SELECT count(*)::text n FROM ctr_contracts c
       JOIN squad_players p ON p.id=c.player_id AND p.club_id=c.club_id
      WHERE c.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "contracts reference real players",
    ok: contracts >= 3,
    detail: `${contracts} player contracts`,
  });

  const budgets = await count(
    `SELECT count(*)::text n FROM fin_budgets b
       LEFT JOIN dept_departments d ON d.id=b.department_id AND d.club_id=b.club_id
      WHERE b.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "budgets exist",
    ok: budgets >= 1,
    detail: `${budgets} budgets`,
  });

  const pr = await count(`SELECT count(*)::text n FROM fin_purchase_requests WHERE club_id=$1`);
  report.relationshipChecks.push({
    check: "purchase requests exist",
    ok: pr >= 3,
    detail: `${pr} purchase requests`,
  });

  const targets = await count(`SELECT count(*)::text n FROM recruit_targets WHERE club_id=$1`);
  report.relationshipChecks.push({
    check: "recruitment targets exist",
    ok: targets >= 4,
    detail: `${targets} targets`,
  });

  const trips = await count(
    `SELECT count(*)::text n FROM logi_trips t
       JOIN fixt_fixtures f ON f.club_id=t.club_id
      WHERE t.club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "travel trips exist",
    ok: trips >= 1,
    detail: `${trips} trips`,
  });

  const facilities = await count(`SELECT count(*)::text n FROM fac_facilities WHERE club_id=$1`);
  report.relationshipChecks.push({
    check: "facilities exist",
    ok: facilities >= 5,
    detail: `${facilities} facilities`,
  });

  const approvals = await count(
    `SELECT count(*)::text n FROM shared_approvals WHERE club_id=$1`,
  );
  report.relationshipChecks.push({
    check: "approval workflows exist",
    ok: approvals >= 1,
    detail: `${approvals} approvals`,
  });

  // ---- scenario checks ----------------------------------------------------
  const scenarioCheck = async (name: string, sql: string, min: number) => {
    const n = await count(sql);
    report.scenarioChecks.push({ check: name, ok: n >= min, detail: `${n} rows` });
  };

  await scenarioCheck(
    "injured player in rehabilitation",
    `SELECT count(*)::text n FROM injury_injuries WHERE club_id=$1 AND status='rehabilitating'`,
    1,
  );
  await scenarioCheck(
    "injury awaiting clearance",
    `SELECT count(*)::text n FROM injury_clearances WHERE club_id=$1 AND status='pending'`,
    1,
  );
  await scenarioCheck(
    "active suspension",
    `SELECT count(*)::text n FROM elig_suspensions WHERE club_id=$1 AND status='active'`,
    1,
  );
  await scenarioCheck(
    "expiring contract",
    `SELECT count(*)::text n FROM ctr_contracts WHERE club_id=$1 AND expires_on < '2027-03-01'`,
    1,
  );
  await scenarioCheck(
    "contract renewal in progress",
    `SELECT count(*)::text n FROM ctr_renewals WHERE club_id=$1`,
    1,
  );
  await scenarioCheck(
    "pending guardian consent",
    `SELECT count(*)::text n FROM guardian_consents WHERE club_id=$1 AND status NOT IN ('granted','approved','complete','valid')`,
    1,
  );
  await scenarioCheck(
    "incomplete registration",
    `SELECT count(*)::text n FROM registrations WHERE club_id=$1 AND status NOT IN ('approved','registered','complete','valid')`,
    1,
  );
  await scenarioCheck(
    "pending purchase request",
    `SELECT count(*)::text n FROM fin_purchase_requests WHERE club_id=$1 AND status='submitted'`,
    1,
  );
  await scenarioCheck(
    "rejected purchase request",
    `SELECT count(*)::text n FROM fin_purchase_requests WHERE club_id=$1 AND status='rejected'`,
    1,
  );
  await scenarioCheck(
    "upcoming planned training session",
    `SELECT count(*)::text n FROM coach_sessions WHERE club_id=$1 AND status='planned' AND session_date >= CURRENT_DATE`,
    1,
  );

  // ---- integrations -------------------------------------------------------
  const aiAgents = await count(`SELECT count(*)::text n FROM aiops_agents WHERE club_id=$1`);
  report.aiConfigured = aiAgents > 0;
  report.integrationNotes.push(
    aiAgents > 0
      ? "AI agents seeded (aiops_agents). External AI provider not verified."
      : "No AI agents found — AI service may not be configured.",
  );
  report.integrationNotes.push(
    "Email/payment/signature integrations are simulated; no external calls are made by the seeder.",
  );
  report.integrationNotes.push(
    `${report.resourcesWithoutRows.length} tenant tables have no demo rows (see resourcesWithoutRows).`,
  );

  const failedChecks =
    report.relationshipChecks.filter((c) => !c.ok).length +
    report.scenarioChecks.filter((c) => !c.ok).length;
  report.readyForAcceptanceTesting =
    report.tablesWithDemoRows >= 100 && failedChecks === 0;
  if (!report.readyForAcceptanceTesting) {
    report.warnings.push(
      `${failedChecks} verification checks failed; ${report.resourcesWithoutRows.length} tables unseeded.`,
    );
  }

  return report;
}

export function formatVerifyReport(r: VerifyReport): string {
  const lines: string[] = [];
  lines.push("MATCHDAY OS — Demo Club Verification Report");
  lines.push("=".repeat(60));
  lines.push(`Club:            ${r.clubName ?? "(unknown)"} (${r.clubId})`);
  lines.push(`Seed run:        ${r.runId ?? "(none)"}`);
  lines.push(`Tables covered:  ${r.tablesWithDemoRows}`);
  lines.push(`Total rows:      ${r.totalDemoRows}`);
  lines.push(`Modules covered: ${r.modulesCovered}`);
  lines.push("");
  lines.push("Per-module coverage:");
  for (const m of r.perModule.slice(0, 20)) {
    lines.push(`  ${m.module.padEnd(38)} ${String(m.tables).padStart(3)} tables  ${m.rows} rows`);
  }
  if (r.perModule.length > 20) lines.push(`  ... and ${r.perModule.length - 20} more`);
  lines.push("");
  lines.push("Relationship checks:");
  for (const c of r.relationshipChecks) {
    lines.push(`  [${c.ok ? "OK" : "FAIL"}] ${c.check} — ${c.detail}`);
  }
  lines.push("");
  lines.push("Scenario checks:");
  for (const c of r.scenarioChecks) {
    lines.push(`  [${c.ok ? "OK" : "FAIL"}] ${c.check} — ${c.detail}`);
  }
  lines.push("");
  lines.push("Resources without demo rows:");
  if (r.resourcesWithoutRows.length === 0) {
    lines.push("  (none)");
  } else {
    for (const t of r.resourcesWithoutRows.slice(0, 40)) lines.push(`  - ${t}`);
    if (r.resourcesWithoutRows.length > 40)
      lines.push(`  ... and ${r.resourcesWithoutRows.length - 40} more`);
  }
  lines.push("");
  lines.push("Integrations:");
  for (const n of r.integrationNotes) lines.push(`  - ${n}`);
  lines.push(`AI service configured: ${r.aiConfigured ? "yes (agents seeded)" : "no"}`);
  lines.push("");
  lines.push(`Ready for acceptance testing: ${r.readyForAcceptanceTesting ? "YES" : "NOT YET"}`);
  for (const w of r.warnings) lines.push(`  ! ${w}`);
  return lines.join("\n");
}
