// Verified evidence retrieval for AI recommendations.
//
// The suggestion generator is only allowed to cite records that
// actually exist for the club. This module:
//   1. retrieves a bounded set of permitted club records with their
//      ids and safe (non-medical, non-welfare) summaries,
//   2. exposes them to the model as the only citable evidence,
//   3. verifies every supportingRef the model returns against the
//      retrieved set and drops anything that does not resolve.
import type { SqlClient } from "../../academy-youth-development/database/index.ts";

/** A single verifiable piece of club evidence. */
export interface EvidenceRecord {
  /** Evidence type key, e.g. "player", "fixture", "invoice". */
  type: string;
  /** Record id as stored in the source table. */
  id: string;
  /** Human-safe one-line summary safe to show to the model/user. */
  label: string;
}

export interface ClubEvidence {
  records: EvidenceRecord[];
  /** Lookup key is `${type}:${id}` (lower-cased type). */
  index: Map<string, EvidenceRecord>;
  /** Prompt-ready block listing every citable reference. */
  promptBlock: string;
}

export interface VerifiedRef {
  type: string;
  id: string;
  label?: string;
  verified: true;
}

interface EvidenceSource {
  type: string;
  sql: string;
}

/**
 * Curated evidence sources. Only operational records with safe
 * summaries are included - never medical notes, welfare records,
 * diagnoses, personal data or restricted classifications. Each
 * query is defensive: a missing table or RLS denial simply
 * contributes no records.
 */
const EVIDENCE_SOURCES: EvidenceSource[] = [
  {
    type: "player",
    sql: `SELECT id::text AS id,
                 full_name || ' (' || COALESCE(position, 'player') ||
                 ', ' || status || ')' AS label
          FROM squad_players
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "academy_player",
    sql: `SELECT id::text AS id,
                 first_name || ' ' || last_name || ' (academy, ' ||
                 status || ')' AS label
          FROM academy_players
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "fixture",
    sql: `SELECT id::text AS id,
                 (kickoff_at::date)::text || ' ' ||
                 COALESCE(competition, 'fixture') || ' ' ||
                 COALESCE(home_away, '') || ' (' || status || ')' AS label
          FROM fixt_fixtures
          WHERE club_id = $1
          ORDER BY kickoff_at DESC LIMIT 50`,
  },
  {
    type: "contract",
    sql: `SELECT id::text AS id,
                 title || ' (' || status || ')' AS label
          FROM ctr_contracts
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "transfer",
    sql: `SELECT id::text AS id,
                 title || COALESCE(' vs ' || other_club, '') ||
                 ' (' || status || ')' AS label
          FROM ctr_transfers
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "invoice",
    sql: `SELECT id::text AS id,
                 invoice_ref || ' amount ' || amount::text ||
                 ' (' || status || ')' AS label
          FROM fin_invoices
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "budget",
    sql: `SELECT id::text AS id,
                 name || ' ' || fiscal_year || ' (' || status ||
                 ', ' || amount::text || ')' AS label
          FROM fin_budgets
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 25`,
  },
  {
    type: "task",
    sql: `SELECT id::text AS id,
                 title || ' (' || status || ', ' || priority || ')' AS label
          FROM shared_tasks
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "approval",
    sql: `SELECT id::text AS id,
                 title || ' (' || status || ')' AS label
          FROM shared_approvals
          WHERE club_id = $1
          ORDER BY created_at DESC LIMIT 50`,
  },
  {
    type: "training_session",
    sql: `SELECT id::text AS id,
                 title || ' (' || session_date::text ||
                 ', ' || status || ')' AS label
          FROM coach_sessions
          WHERE club_id = $1
          ORDER BY session_date DESC
          LIMIT 30`,
  },
  {
    type: "gps_import",
    sql: `SELECT id::text AS id,
                 source || ' ' ||
                 COALESCE(session_ref, 'session') ||
                 ' (' || status || ', ' ||
                 rows_imported::text || ' rows)' AS label
          FROM perf_gps_imports
          WHERE club_id = $1
          ORDER BY created_at DESC
          LIMIT 30`,
  },
  {
    type: "performance_metric",
    sql: `SELECT id::text AS id,
                 metric_key || ' ' ||
                 metric_value::text ||
                 COALESCE(' ' || metric_unit, '') ||
                 ' (' || session_date::text || ')' AS label
          FROM perf_metric_observations
          WHERE club_id = $1
          ORDER BY session_date DESC
          LIMIT 30`,
  },
  {
    type: "recruit_target",
    sql: `SELECT id::text AS id,
                 title || ' (' ||
                 COALESCE(position, 'unknown') ||
                 ', ' || status || ')' AS label
          FROM recruit_targets
          WHERE club_id = $1
          ORDER BY created_at DESC
          LIMIT 30`,
  },
  {
    type: "scouting_report",
    sql: `SELECT id::text AS id,
                 title || ' (' || status || ')' AS label
          FROM recruit_scouting_reports
          WHERE club_id = $1
          ORDER BY created_at DESC
          LIMIT 30`,
  },
  {
    type: "tactical_plan",
    sql: `SELECT id::text AS id,
                 title || ' ' ||
                 COALESCE(formation, '') ||
                 ' (' || status || ')' AS label
          FROM tact_game_plans
          WHERE club_id = $1
          ORDER BY created_at DESC
          LIMIT 30`,
  },
  {
    type: "tactical_lineup",
    sql: `SELECT id::text AS id,
                 'Game plan ' || game_plan_id::text ||
                 ' (' || status || ')' AS label
          FROM tact_lineups
          WHERE club_id = $1
          ORDER BY created_at DESC
          LIMIT 30`,
  },
];

function key(type: string, id: string): string {
  return `${type.toLowerCase()}:${String(id).toLowerCase()}`;
}

/**
 * Retrieve the permitted club evidence set for one club. Returns
 * the records, an index for verification and a prompt block the
 * model can cite from.
 */
export async function buildClubEvidence(
  db: SqlClient,
  clubId: string,
): Promise<ClubEvidence> {
  const records: EvidenceRecord[] = [];
  const index = new Map<string, EvidenceRecord>();

  // Per-source failures degrade to an empty contribution so one
  // missing table never fails evidence retrieval.
  const fetched = await Promise.all(
    EVIDENCE_SOURCES.map(async (source) => {
      try {
        const result = await db.query<{ id: string; label: string }>(
          source.sql,
          [clubId],
        );
        return (result.rows ?? []).map((row) => ({
          type: source.type,
          id: String(row.id),
          label: String(row.label ?? ""),
        }));
      } catch {
        return [];
      }
    }),
  );

  for (const list of fetched) {
    for (const record of list) {
      const k = key(record.type, record.id);
      if (!index.has(k)) {
        index.set(k, record);
        records.push(record);
      }
    }
  }

  const promptBlock = records
    .map((r) => `- ${r.type}:${r.id} - ${r.label}`)
    .join("\n");

  return { records, index, promptBlock };
}

/**
 * Verify model-returned supporting references against the retrieved
 * evidence set. Returns only refs that resolve to a real club
 * record, each annotated with verified:true and the canonical
 * label. Invalid or hallucinated references are dropped.
 */
export function verifySupportingRefs(
  refs: { type: string; id: string; label?: string }[] | undefined,
  evidence: ClubEvidence,
): VerifiedRef[] {
  if (!refs || refs.length === 0) return [];
  const verified: VerifiedRef[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    const k = key(ref.type, ref.id);
    if (seen.has(k)) continue;
    const record = evidence.index.get(k);
    if (!record) continue;
    seen.add(k);
    verified.push({
      type: record.type,
      id: record.id,
      label: record.label || ref.label,
      verified: true,
    });
  }
  return verified;
}
