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
  ]);
  const parts = sections
    .filter((s) => s.lines.length > 0)
    .map((s) => `${s.label}:\n${s.lines.map((l) => `- ${l}`).join("\n")}`);
  return parts.join("\n\n");
}
