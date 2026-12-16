// Club-context retrieval for AI prompts.
//
// Gathers operational aggregates that are safe to send to an
// external model: squad counts, fixture schedule, results, finance
// totals, task/approval backlogs and injury *counts* (never
// diagnoses, rehab detail, welfare or personal data). Each source
// is queried defensively - a missing table or RLS denial degrades
// to an empty section rather than failing the request.
import type { SqlClient } from "../../academy-youth-development/database/index.ts";

interface ContextSection {
  label: string;
  lines: string[];
}

async function safeRows<T>(
  db: SqlClient,
  sql: string,
  params: unknown[],
): Promise<T[]> {
  try {
    const result = await db.query<T>(sql, params);
    return result.rows ?? [];
  } catch {
    return [];
  }
}

async function squadSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const counts = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT COALESCE(status, 'unknown') AS status, COUNT(*)::text AS n
     FROM squad_players WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = counts.map((r) => `${r.status}: ${r.n}`);
  return { label: "Squad", lines };
}

async function fixturesSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const upcoming = await safeRows<{
    kickoff_at: string;
    competition: string | null;
    home_away: string | null;
    status: string;
  }>(
    db,
    `SELECT kickoff_at::text AS kickoff_at, competition, home_away, status
     FROM fixt_fixtures
     WHERE club_id = $1 AND kickoff_at >= now() - interval '1 day'
       AND status IN ('scheduled', 'postponed')
     ORDER BY kickoff_at ASC LIMIT 10`,
    [clubId],
  );
  const recent = await safeRows<{
    kickoff_at: string;
    competition: string | null;
    home_away: string | null;
    status: string;
  }>(
    db,
    `SELECT kickoff_at::text AS kickoff_at, competition, home_away, status
     FROM fixt_fixtures
     WHERE club_id = $1 AND kickoff_at < now() - interval '1 day'
       AND status = 'played'
     ORDER BY kickoff_at DESC LIMIT 5`,
    [clubId],
  );
  const lines = [
    ...upcoming.map(
      (f) =>
        `Upcoming ${f.kickoff_at.slice(0, 10)} ${f.competition ?? ""} ${f.home_away ?? ""} (${f.status})`,
    ),
    ...recent.map(
      (f) =>
        `Played ${f.kickoff_at.slice(0, 10)} ${f.competition ?? ""} ${f.home_away ?? ""}`,
    ),
  ];
  return { label: "Fixtures", lines };
}

async function financeSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const invoices = await safeRows<{ status: string; n: string; total: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n,
            COALESCE(SUM(amount), 0)::text AS total
     FROM fin_invoices WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const budgets = await safeRows<{ fiscal_year: string; amount: string; spent: string }>(
    db,
    `SELECT fiscal_year, amount::text AS amount,
            COALESCE((
              SELECT SUM(e.amount)::text FROM fin_expenditures e
              WHERE e.club_id = b.club_id AND e.budget_id = b.id
            ), '0') AS spent
     FROM fin_budgets b WHERE club_id = $1 ORDER BY fiscal_year DESC LIMIT 5`,
    [clubId],
  );
  const lines = [
    ...invoices.map((i) => `Invoices ${i.status}: ${i.n} totalling ${i.total}`),
    ...budgets.map((b) => `Budget ${b.fiscal_year}: ${b.amount} allocated, ${b.spent} spent`),
  ];
  return { label: "Finance", lines };
}

async function workloadSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const tasks = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM shared_tasks
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const approvals = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM shared_approvals
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...tasks.map((t) => `Tasks ${t.status}: ${t.n}`),
    ...approvals.map((a) => `Approvals ${a.status}: ${a.n}`),
  ];
  return { label: "Workload", lines };
}

async function injuriesSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  // Counts only - injury detail, diagnoses and rehab plans are
  // medical data and never leave the club boundary.
  const counts = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM injury_injuries
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  return {
    label: "Injury counts (no clinical detail)",
    lines: counts.map((r) => `${r.status}: ${r.n}`),
  };
}

async function trainingSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const sessions = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM coach_sessions
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const upcoming = await safeRows<{ n: string }>(
    db,
    `SELECT COUNT(*)::text AS n FROM coach_sessions
     WHERE club_id = $1 AND session_date >= CURRENT_DATE
       AND session_date <= CURRENT_DATE + 7
       AND status NOT IN ('cancelled', 'completed')`,
    [clubId],
  );
  const programmes = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM coach_training_programmes
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...sessions.map((s) => `Sessions ${s.status}: ${s.n}`),
    `Sessions scheduled next 7 days: ${upcoming[0]?.n ?? "0"}`,
    ...programmes.map((p) => `Programmes ${p.status}: ${p.n}`),
  ];
  return { label: "Training", lines };
}

async function performanceSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  // Aggregates only - no athlete-level GPS, wellness or medical
  // detail leaves the club boundary.
  const imports = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM perf_gps_imports
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const loads = await safeRows<{ n: string }>(
    db,
    `SELECT COUNT(*)::text AS n FROM perf_training_loads
     WHERE club_id = $1 AND created_at >= now() - interval '7 days'`,
    [clubId],
  );
  const alerts = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM perf_workload_alerts
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...imports.map((i) => `GPS imports ${i.status}: ${i.n}`),
    `Training-load records last 7 days: ${loads[0]?.n ?? "0"}`,
    ...alerts.map((a) => `Workload alerts ${a.status}: ${a.n}`),
  ];
  return { label: "Performance & GPS (aggregates only)", lines };
}

async function recruitmentSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const targets = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM recruit_targets
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const shortlists = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM recruit_shortlists
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const trials = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM recruit_trials
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...targets.map((t) => `Recruitment targets ${t.status}: ${t.n}`),
    ...shortlists.map((s) => `Shortlists ${s.status}: ${s.n}`),
    ...trials.map((t) => `Trials ${t.status}: ${t.n}`),
  ];
  return { label: "Recruitment", lines };
}

async function academySection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const players = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM academy_players
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const teams = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM academy_teams
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...players.map((p) => `Academy players ${p.status}: ${p.n}`),
    ...teams.map((t) => `Academy teams ${t.status}: ${t.n}`),
  ];
  return { label: "Academy", lines };
}

async function contractsSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const contracts = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM ctr_contracts
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const expiring = await safeRows<{ n: string }>(
    db,
    `SELECT COUNT(*)::text AS n FROM ctr_contracts
     WHERE club_id = $1 AND status = 'active'
       AND expires_on IS NOT NULL
       AND expires_on <= CURRENT_DATE + 60`,
    [clubId],
  );
  const transfers = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM ctr_transfers
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const loans = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM ctr_loans
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...contracts.map((c) => `Contracts ${c.status}: ${c.n}`),
    `Active contracts expiring within 60 days: ${expiring[0]?.n ?? "0"}`,
    ...transfers.map((t) => `Transfers ${t.status}: ${t.n}`),
    ...loans.map((l) => `Loans ${l.status}: ${l.n}`),
  ];
  return { label: "Contracts & transfers", lines };
}

async function tacticalSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const plans = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM tact_game_plans
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const decisions = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM tact_decisions
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...plans.map((p) => `Game plans ${p.status}: ${p.n}`),
    ...decisions.map((d) => `Tactical decisions ${d.status}: ${d.n}`),
  ];
  return { label: "Tactical planning", lines };
}

async function operationsSection(db: SqlClient, clubId: string): Promise<ContextSection> {
  const trips = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM logi_trips
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const itineraries = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM logi_itineraries
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const matchday = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM mday_matchday_plans
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const catering = await safeRows<{ status: string; n: string }>(
    db,
    `SELECT status, COUNT(*)::text AS n FROM nutr_matchday_catering
     WHERE club_id = $1 GROUP BY status`,
    [clubId],
  );
  const lines = [
    ...trips.map((t) => `Trips ${t.status}: ${t.n}`),
    ...itineraries.map((i) => `Itineraries ${i.status}: ${i.n}`),
    ...matchday.map((m) => `Matchday plans ${m.status}: ${m.n}`),
    ...catering.map((c) => `Matchday catering ${c.status}: ${c.n}`),
  ];
  return { label: "Travel & club operations", lines };
}

/**
 * Build a compact, confidentiality-safe context block for prompts.
 * Returns "" when nothing is available so callers can degrade
 * gracefully.
 */
export async function buildClubContext(
  db: SqlClient,
  clubId: string,
): Promise<string> {
  const sections = await Promise.all([
    squadSection(db, clubId),
    fixturesSection(db, clubId),
    financeSection(db, clubId),
    workloadSection(db, clubId),
    injuriesSection(db, clubId),
    trainingSection(db, clubId),
    performanceSection(db, clubId),
    recruitmentSection(db, clubId),
    academySection(db, clubId),
    contractsSection(db, clubId),
    tacticalSection(db, clubId),
    operationsSection(db, clubId),
  ]);
  const parts = sections
    .filter((s) => s.lines.length > 0)
    .map((s) => `${s.label}:\n${s.lines.map((l) => `- ${l}`).join("\n")}`);
  return parts.join("\n\n");
}
