import type { Client } from "pg";

/**
 * MATCHDAY OS — Demo Club Setup (core engine)
 *
 * Schema-introspection driven seeder. It enumerates every tenant table,
 * orders them topologically (real foreign keys plus app-level *_id
 * references resolved by naming convention), and inserts deterministic
 * synthetic rows. Every inserted row is recorded in demo_seed_records
 * so the run is idempotent and demo:reset can remove exactly what the
 * seeder created.
 */

export interface ColumnInfo {
  name: string;
  dataType: string; // information_schema data_type
  udtName: string;
  nullable: boolean;
  hasDefault: boolean;
  isPk: boolean;
}

export interface ForeignKey {
  name: string;
  columns: string[];
  refTable: string;
  refColumns: string[];
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  columnByName: Map<string, ColumnInfo>;
  pkColumns: string[];
  fks: ForeignKey[];
  /** column name -> allowed literals extracted from CHECK constraints */
  checkLiterals: Map<string, string[]>;
  /** text columns that participate in a unique constraint */
  uniqueTextColumns: Set<string>;
}

export interface SeedReport {
  tablesTotal: number;
  tablesSeeded: number;
  tablesSkipped: number;
  rowsInserted: number;
  rowsFailed: number;
  unresolvedRefs: { table: string; column: string }[];
  failedOps: { table: string; error: string }[];
  perTable: { table: string; inserted: number; failed: number }[];
}

export const EXCLUDE_TABLES = new Set([
  "schema_migrations",
  "clubs",
  "processed_events",
  "idempotency_records",
  "shared_event_relay_log",
  "shared_event_relay_attempts",
  "platform_forge_user_access",
  "platform_forge_club_invitations",
]);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: string): boolean {
  return UUID_RE.test(v);
}

export async function ensureMarkerTables(db: Client): Promise<void> {
  await db.query(`CREATE TABLE IF NOT EXISTS demo_seed_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    club_id uuid NOT NULL,
    mode text NOT NULL,
    report jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`);
  await db.query(`CREATE TABLE IF NOT EXISTS demo_seed_records (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id uuid NOT NULL REFERENCES demo_seed_runs(id) ON DELETE CASCADE,
    club_id uuid NOT NULL,
    table_name text NOT NULL,
    pk jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`);
  await db.query(
    `CREATE INDEX IF NOT EXISTS demo_seed_records_club_idx
       ON demo_seed_records (club_id, table_name)`,
  );
}

/** All public base tables that carry a club_id column. */
export async function listTenantTables(db: Client): Promise<string[]> {
  const r = await db.query<{ table_name: string }>(
    `SELECT DISTINCT c.table_name
       FROM information_schema.columns c
       JOIN information_schema.tables t
         ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
        AND c.column_name = 'club_id'
      ORDER BY c.table_name`,
  );
  return r.rows.map((x) => x.table_name);
}

async function tableColumns(db: Client, table: string): Promise<ColumnInfo[]> {
  const r = await db.query<{
    column_name: string;
    data_type: string;
    udt_name: string;
    is_nullable: string;
    column_default: string | null;
    is_pk: boolean;
  }>(
    `SELECT c.column_name, c.data_type, c.udt_name, c.is_nullable,
            c.column_default,
            EXISTS (
              SELECT 1 FROM information_schema.table_constraints tc
              JOIN information_schema.key_column_usage k
                ON k.constraint_name = tc.constraint_name
               AND k.table_schema = tc.table_schema
               AND k.table_name = tc.table_name
               AND k.column_name = c.column_name
              WHERE tc.table_schema = 'public' AND tc.table_name = $1
                AND tc.constraint_type = 'PRIMARY KEY'
            ) AS is_pk
       FROM information_schema.columns c
      WHERE c.table_schema = 'public' AND c.table_name = $1
      ORDER BY c.ordinal_position`,
    [table],
  );
  return r.rows.map((x) => ({
    name: x.column_name,
    dataType: x.data_type,
    udtName: x.udt_name,
    nullable: x.is_nullable === "YES",
    hasDefault: x.column_default !== null,
    isPk: x.is_pk,
  }));
}

async function tableForeignKeys(db: Client, table: string): Promise<ForeignKey[]> {
  const r = await db.query<{
    name: string;
    columns: string[] | null;
    ref_table: string;
    ref_columns: string[] | null;
  }>(
    `SELECT con.conname AS name,
            (SELECT array_agg(a.attname::text ORDER BY u.ord)
               FROM unnest(con.conkey) WITH ORDINALITY u(attnum, ord)
               JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = u.attnum
            ) AS columns,
            con.confrelid::regclass::text AS ref_table,
            (SELECT array_agg(a.attname::text ORDER BY u.ord)
               FROM unnest(con.confkey) WITH ORDINALITY u(attnum, ord)
               JOIN pg_attribute a ON a.attrelid = con.confrelid AND a.attnum = u.attnum
            ) AS ref_columns
       FROM pg_constraint con
      WHERE con.contype = 'f' AND con.connamespace = 'public'::regnamespace
        AND con.conrelid = ('public.' || quote_ident($1))::regclass`,
    [table],
  );
  return r.rows.map((x) => ({
    name: x.name,
    columns: x.columns ?? [],
    refTable: x.ref_table.replace(/^public\./, ""),
    refColumns: x.ref_columns ?? [],
  }));
}

async function tableCheckLiterals(
  db: Client,
  table: string,
): Promise<Map<string, string[]>> {
  const r = await db.query<{ def: string }>(
    `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint
      WHERE contype = 'c' AND connamespace = 'public'::regnamespace
        AND conrelid = ('public.' || quote_ident($1))::regclass`,
    [table],
  );
  const out = new Map<string, string[]>();
  for (const { def } of r.rows) {
    // Find "col = ANY (ARRAY[...])", "col IN (...)" and "col = 'lit'" shapes.
    const re =
      /"?([a-z_][a-z0-9_]*)"?\s*(?:::\w+\s*)?(?:=\s*ANY\s*\(\s*ARRAY\s*\[|IN\s*\(|=\s*)\s*'?\(?([^)]*?)\)?'/gi;
    // Simpler robust pass: locate each column mention, then harvest literals in its clause.
    const colRef = /"?([a-z_][a-z0-9_]*)"?\s*(?:::\w+\s*)?(=\s*ANY|IN\b|=)/gi;
    let m: RegExpExecArray | null;
    const spans: { col: string; start: number; end: number }[] = [];
    while ((m = colRef.exec(def)) !== null) {
      spans.push({ col: m[1]!, start: m.index, end: colRef.lastIndex });
    }
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i]!;
      const clauseEnd = i + 1 < spans.length ? spans[i + 1]!.start : def.length;
      const clause = def.slice(s.start, Math.min(clauseEnd, s.start + 600));
      const lits = [...clause.matchAll(/'((?:[^']|'')+)'/g)].map((x) =>
        x[1]!.replace(/''/g, "'"),
      );
      if (lits.length === 0) continue;
      const arr = out.get(s.col) ?? [];
      for (const l of lits) if (!arr.includes(l)) arr.push(l);
      out.set(s.col, arr);
    }
    void re;
  }
  return out;
}

async function tableUniqueTextColumns(
  db: Client,
  table: string,
): Promise<Set<string>> {
  const r = await db.query<{ column_name: string }>(
    `SELECT kcu.column_name
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON kcu.constraint_name = tc.constraint_name
        AND kcu.table_schema = tc.table_schema
        AND kcu.table_name = tc.table_name
       JOIN information_schema.columns c
         ON c.table_schema = kcu.table_schema AND c.table_name = kcu.table_name
        AND c.column_name = kcu.column_name
      WHERE tc.table_schema = 'public' AND tc.table_name = $1
        AND tc.constraint_type = 'UNIQUE'
        AND c.data_type IN ('text', 'character varying', 'uuid')
        AND (SELECT count(*) FROM information_schema.key_column_usage k2
              WHERE k2.constraint_name = tc.constraint_name
                AND k2.table_schema = tc.table_schema
                AND k2.table_name = tc.table_name) = 1`,
    [table],
  );
  return new Set(r.rows.map((x) => x.column_name));
}

export async function introspectTable(
  db: Client,
  table: string,
): Promise<TableInfo> {
  // Sequential: node-postgres deprecates concurrent client.query calls.
  const columns = await tableColumns(db, table);
  const fks = await tableForeignKeys(db, table);
  const checkLiterals = await tableCheckLiterals(db, table);
  const uniqueTextColumns = await tableUniqueTextColumns(db, table);
  return {
    name: table,
    columns,
    columnByName: new Map(columns.map((c) => [c.name, c])),
    pkColumns: columns.filter((c) => c.isPk).map((c) => c.name),
    fks,
    checkLiterals,
    uniqueTextColumns,
  };
}

export async function introspectAll(
  db: Client,
  tables: string[],
): Promise<Map<string, TableInfo>> {
  const map = new Map<string, TableInfo>();
  // Sequential: node-postgres deprecates concurrent client.query calls.
  for (const t of tables) {
    map.set(t, await introspectTable(db, t));
  }
  return map;
}

// ---------------------------------------------------------------------------
// Reference resolution
// ---------------------------------------------------------------------------

/** Module prefix of a table name: text before the first underscore. */
export function tablePrefix(table: string): string {
  const i = table.indexOf("_");
  return i === -1 ? table : table.slice(0, i);
}

const PERSON_COLUMNS = new Set([
  "person_id",
  "user_id",
  "actor_id",
  "created_by",
  "updated_by",
  "recorded_by",
  "uploaded_by",
  "approved_by",
  "rejected_by",
  "requested_by",
  "assigned_to",
  "assignee_id",
  "owner_id",
  "author_id",
  "sender_id",
  "respondent_id",
  "declarant_id",
  "recipient_id",
  "signatory_id",
  "verified_by",
  "issued_by",
  "prepared_by",
  "submitted_by",
  "reviewed_by",
  "contact_id",
  "member_id",
  "participant_id",
  "attendee_id",
  "guest_id",
  "visitor_id",
  "official_id",
  "referee_id",
  "coach_id",
  "staff_id",
  "employee_id",
]);

/** Prefixes whose "person" is a squad/academy player rather than staff. */
const PLAYER_SIDE_PREFIXES = new Set([
  "academy",
  "assessments",
  "coach",
  "culture",
  "development",
  "disc",
  "elig",
  "injury",
  "medp",
  "nutr",
  "ppr",
  "rel",
  "squad",
  "tact",
  "team",
  "welf",
  "cevent",
  "comp",
  "perf",
  "player",
  "recruit",
  "season",
  "scholarships",
  "pathways",
  "trials",
  "trial",
  "fixtures",
  "mday",
]);

/** Well-known column -> candidate tables (ordered). */
const COLUMN_TARGETS: Record<string, string[]> = {
  player_id: ["squad_players", "academy_players"],
  squad_player_id: ["squad_players"],
  academy_player_id: ["academy_players"],
  staff_id: ["hr_staff"],
  employee_id: ["hr_staff"],
  coach_id: ["academy_coaches", "hr_staff"],
  person_id: ["hr_staff", "squad_players"],
  user_id: ["hr_staff", "guardians"],
  guardian_id: ["guardians"],
  department_id: ["dept_departments"],
  dept_id: ["dept_departments"],
  squad_id: ["squad_squads"],
  team_id: ["academy_teams", "squad_squads"],
  age_group_id: ["academy_reference_data"],
  season_id: ["season_seasons"],
  competition_id: ["fixt_competitions"],
  fixture_id: ["fixt_fixtures"],
  match_id: ["fixt_fixtures"],
  matchweek_id: ["fixt_matchweeks"],
  game_id: ["fixt_fixtures"],
  session_id: ["coach_sessions", "training_sessions"],
  plan_id: ["training_plans", "development_plans", "coach_session_plans"],
  programme_id: ["perf_programmes"],
  program_id: ["perf_programmes"],
  facility_id: ["fac_facilities"],
  asset_id: ["fac_assets"],
  vehicle_id: ["fac_vehicles"],
  contractor_id: ["fac_contractors"],
  booking_id: ["fac_bookings", "logi_bookings"],
  accommodation_id: ["accom_accommodations"],
  reservation_id: ["accom_reservations", "logi_bookings"],
  trip_id: ["logi_trips"],
  itinerary_id: ["logi_itineraries"],
  shipment_id: ["logi_equipment_shipments"],
  transfer_id: ["logi_transfers", "ctr_transfers"],
  document_id: ["shared_documents", "hr_documents", "sop_documents"],
  sop_document_id: ["sop_documents"],
  procedure_id: ["sop_procedures"],
  template_id: ["sop_templates"],
  task_id: ["shared_tasks"],
  approval_id: ["shared_approvals", "recruit_approvals"],
  decision_id: ["shared_approval_decisions"],
  step_id: ["shared_approval_steps"],
  policy_id: ["gov_policies", "ethics_policies", "disc_policies", "sop_procedures"],
  role_id: ["gov_roles"],
  unit_id: ["gov_organisation_units"],
  report_id: ["fin_financial_reports", "recruit_reports", "impact_impact_assessments"],
  budget_id: ["fin_budgets", "season_budget_plans", "culture_social_budgets"],
  invoice_id: ["fin_invoices"],
  payment_id: ["fin_payments"],
  expenditure_id: ["fin_expenditures"],
  supplier_id: ["fin_suppliers"],
  request_id: ["fin_purchase_requests", "rel_concerns_requests", "medp_coordination_tasks"],
  order_id: ["kit_orders", "nutr_catering_orders"],
  item_id: ["kit_items", "nutr_stock_items"],
  stock_item_id: ["nutr_stock_items"],
  batch_id: ["kit_laundry_batches"],
  campaign_id: ["mktg_campaigns"],
  content_id: ["mktg_content_items", "ppr_content_calendar"],
  interview_id: ["mktg_interviews"],
  statement_id: ["media_statements", "ppr_statements"],
  appearance_id: ["ppr_media_appearances"],
  event_id: [], // resolved per-module below
  injury_id: ["injury_injuries"],
  suspension_id: ["elig_suspensions"],
  sanction_id: ["disc_sanctions"],
  incident_id: ["mday_incidents", "fac_incidents", "sec_incidents"],
  case_id: ["safeguarding_cases", "accom_relocation_cases", "hr_disciplinary_cases"],
  contract_id: ["contracts", "hr_contracts", "ctr_contracts"],
  registration_id: ["registrations", "ctr_registrations", "comp_competition_registrations"],
  renewal_id: ["ctr_renewals"],
  loan_id: ["ctr_loans"],
  obligation_id: ["ctr_obligations"],
  permit_id: ["ctr_work_permits"],
  agent_id: ["ctr_agents"],
  window_id: ["ctr_transfer_windows"],
  negotiation_id: ["ctr_negotiation_entries"],
  target_id: ["recruit_targets"],
  shortlist_id: ["recruit_shortlists"],
  trial_id: ["trials", "recruit_trials"],
  assignment_id: ["recruit_scouting_assignments"],
  objective_id: ["dept_objectives", "season_objectives", "hr_performance_reviews"],
  goal_id: ["development_goals", "season_objectives"],
  review_id: ["season_reviews", "development_reviews", "hr_performance_reviews"],
  initiative_id: ["season_initiatives"],
  scholarship_id: ["scholarships"],
  placement_id: ["player_placements"],
  transition_id: ["player_transitions"],
  pathway_id: ["pathways"],
  survey_id: ["rel_surveys"],
  meeting_id: ["comms_meetings", "rel_meetings", "recruit_meetings"],
  thread_id: ["comms_message_threads"],
  announcement_id: ["comms_announcements"],
  notification_id: ["shared_notifications"],
  audit_id: ["ethics_audit_actions"],
  course_id: ["ethics_training_courses"],
  investigation_id: ["ethics_investigations"],
  appeal_id: ["disc_appeals", "elig_appeals"],
  clearance_id: ["injury_clearances", "medp_clearance_requests"],
  assessment_id: ["assessments", "impact_impact_assessments"],
  availability_id: ["squad_availability", "player_availability", "injury_availability"],
  selection_id: ["squad_selections"],
  calendar_id: ["squad_calendars", "season_calendar_entries", "mktg_calendar_entries"],
  drill_id: ["coach_drills"],
  group_id: ["coach_training_groups"],
  menu_id: ["nutr_menus"],
  meal_plan_id: ["nutr_meal_plans"],
  check_id: ["mday_checklist_items", "kit_readiness_checklists"],
  checklist_id: ["kit_readiness_checklists", "sop_checklists"],
  run_id: ["impact_workflow_runs", "autom_workflow_runs"],
  rule_id: ["impact_rules", "dep_dependency_rules", "autom_automation_rules", "elig_threshold_rules"],
  template_id2: [],
  version_id: ["sop_document_versions"],
  milestone_id: ["injury_milestones"],
  treatment_id: ["injury_treatment_plans"],
  rehab_id: ["injury_rehab_plans"],
  session_plan_id: ["coach_session_plans"],
  game_plan_id: ["tact_game_plans"],
  formation_id: ["tact_formations"],
  piece_id: ["tact_set_pieces"],
  lineup_id: ["tact_lineups"],
  decision_id2: [],
  query_id: ["aiops_queries"],
  briefing_id: ["aiops_briefings", "cmd_briefings", "ppr_briefings"],
  agent_id2: ["aiops_agents"],
  suggestion_id: ["aiops_suggestions"],
  action_id: ["impact_action_plans", "autom_proposed_actions", "comms_action_items"],
  proposal_id: ["autom_proposed_actions"],
  rule_set_id: [],
  link_id: ["medp_system_links"],
  roster_id: ["medp_staff_rosters"],
  room_id: ["medp_treatment_rooms"],
  supply_id: ["medp_supplies"],
  screening_id: ["medp_screening_schedules"],
  cover_id: ["medp_matchday_cover"],
  task_ref_id: ["shared_tasks"],
};

/** Resolve a heuristic (non-FK) *_id column to a candidate table. */
export function heuristicTarget(
  column: string,
  table: string,
  allTables: Set<string>,
): string[] {
  const direct = COLUMN_TARGETS[column];
  if (direct && direct.length > 0) {
    const filtered = direct.filter((t) => allTables.has(t));
    if (filtered.length > 0) return filtered;
  }

  const stem = column.replace(/_id$/, "");
  const prefix = tablePrefix(table);

  // Same-module table whose name contains the stem (e.g. accom_* case_id
  // -> accom_relocation_cases, elig_* suspension_id -> elig_suspensions).
  const samePrefix = [...allTables]
    .filter((t) => t.startsWith(prefix + "_") && t.includes(stem))
    .sort((a, b) => a.length - b.length);
  if (samePrefix.length > 0) return samePrefix;

  // Exact "<prefix>_<stem>" or "<prefix>_<stem>s".
  for (const cand of [`${prefix}_${stem}`, `${prefix}_${stem}s`, `${stem}`, `${stem}s`]) {
    if (allTables.has(cand)) return [cand];
  }

  // Person-ish columns default to staff, or players for player-side modules.
  if (PERSON_COLUMNS.has(column) || column.endsWith("_by") || column.endsWith("_to")) {
    if (PLAYER_SIDE_PREFIXES.has(prefix) || PLAYER_SIDE_PREFIXES.has(table)) {
      return ["squad_players", "academy_players", "hr_staff"];
    }
    return ["hr_staff", "squad_players"];
  }

  // Last resort for event-ish references on unprefixed tables.
  if (stem === "event" || stem === "match" || stem === "fixture") {
    const events = [...allTables]
      .filter((t) => t !== table && (t.endsWith("_events") || t === "fixt_fixtures" || t === "fixtures"))
      .sort();
    if (events.length > 0) return events;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Value generation
// ---------------------------------------------------------------------------

const FIRST = [
  "James", "Luca", "Pedro", "Tomas", "Andre", "Nuno", "Rui", "Diogo",
  "Bruno", "Carlos", "Miguel", "Rafael", "Joao", "Tiago", "Goncalo",
];
const LAST = [
  "Silva", "Santos", "Ferreira", "Pereira", "Oliveira", "Costa", "Rodrigues",
  "Martins", "Jesus", "Sousa", "Fernandes", "Goncalves", "Gomes", "Lopes",
  "Marques",
];

export interface GenContext {
  clubId: string;
  runTag: string;
  rowIndex: number;
  /** per-column attempt counter for CHECK-literal retries */
  attempt: number;
  /** table -> ids inserted so far this run (same-table self references) */
  insertedIds: Map<string, string[]>;
  /** lazily resolved id cache: "table" -> [ids] */
  idCache: Map<string, string[]>;
  unresolved: { table: string; column: string }[];
}

function pick<T>(arr: T[], i: number): T {
  return arr[i % arr.length]!;
}

function nameFor(table: string, col: string, ctx: GenContext): string {
  const base = table
    .split("_")
    .filter((p) => !["demo", "the"].includes(p))
    .map((p) => p[0]!.toUpperCase() + p.slice(1))
    .join(" ");
  const n = ctx.rowIndex + 1;
  if (col === "first_name") return pick(FIRST, n + ctx.attempt);
  if (col === "last_name") return pick(LAST, n * 3 + ctx.attempt);
  if (col === "full_name") {
    const first = pick(FIRST, n + ctx.attempt);
    const last = pick(LAST, n * 3 + ctx.attempt);
    return `${first} ${last}`;
  }
  if (col === "email" || col.endsWith("_email"))
    return `demo${ctx.runTag}-${n}@example.invalid`;
  if (col === "title" || col.endsWith("_title"))
    return `Demo ${base} ${n}`;
  if (col === "label") return `Demo ${base} ${n}`;
  if (col === "name" || col.endsWith("_name")) {
    if (col === "username" || col === "slug" || col.endsWith("_slug"))
      return `demo-${table}-${ctx.runTag}-${n}`;
    return `Demo ${base} ${n}`;
  }
  if (col === "slug") return `demo-${table}-${ctx.runTag}-${n}`;
  if (col === "code") return `DEMO-${table.slice(0, 12).toUpperCase()}-${n}`;
  if (col === "ref" || col.endsWith("_ref") || col === "reference")
    return `DEMO-REF-${table.slice(0, 8).toUpperCase()}-${n}`;
  if (col === "key") return `demo_${table}_${n}`;
  if (col === "description" || col === "details" || col === "notes" || col === "summary" || col === "content" || col === "body" || col === "reason" || col === "message" || col === "comment" || col === "feedback" || col === "terms")
    return `Demo ${col.replace(/_/g, " ")} for ${table} record ${n} (seed ${ctx.runTag}).`;
  if (col === "position") return pick(["GK", "RB", "CB", "LB", "CDM", "CM", "CAM", "RW", "LW", "ST"], n);
  if (col === "nationality") return "PT";
  if (col === "currency") return "EUR";
  if (col === "language" || col === "locale") return "en";
  if (col === "timezone") return "Europe/Lisbon";
  if (col === "phone" || col.endsWith("_phone")) return `+351 91${String(1000000 + n * 137).slice(0, 7)}`;
  if (col === "color" || col.endsWith("_color")) return "#1f4e79";
  if (col === "url" || col.endsWith("_url")) return `https://example.invalid/demo/${table}/${n}`;
  if (col === "domain") return "player-care";
  if (col === "season" || col === "season_label") return "2026/27";
  if (col === "fiscal_year") return "2026/27";
  if (col === "age_group" || col === "age_group_name") return pick(["U15", "U16", "U18", "U21"], n);
  if (col === "gender") return n % 2 === 0 ? "male" : "female";
  if (col === "home_away") return n % 2 === 0 ? "home" : "away";
  if (col === "venue") return "Demo Stadium";
  if (col === "location" || col === "venue_name") return "Demo Performance Centre";
  if (col === "opponent") return pick(["FC Norte", "Sporting Demos", "United Demo", "Racing Demo"], n);
  if (col === "focus" || col === "category" || col === "type" || col === "event_type" || col === "activity_type")
    return pick(["technical", "tactical", "physical", "recovery", "general"], n);
  if (col === "job_title" || col === "role_title" || col === "designation")
    return pick(["Head Coach", "Fitness Coach", "Physiotherapist", "Doctor", "Analyst", "Kit Manager", "Admin Officer"], n);
  if (col === "department" || col === "dept_name") return "Football";
  if (col === "payment_method" || col === "payment_terms") return "bank_transfer";
  if (col === "signature_provider") return "demo-local";
  if (col === "provider") return "demo";
  if (col === "source" || col === "origin") return "demo-seed";
  return `Demo ${base} ${col.replace(/_/g, " ")} ${n}`;
}

function dateFor(col: string, ctx: GenContext): string {
  const base = Date.UTC(2026, 7, 3); // 2026-08-03
  const day = (ctx.rowIndex * 3 + ctx.attempt) % 60;
  const d = new Date(base + day * 86400000);
  const iso = d.toISOString().slice(0, 10);
  if (col === "date_of_birth" || col.endsWith("_dob")) {
    const dob = new Date(Date.UTC(2000 + (ctx.rowIndex % 8), ctx.rowIndex % 12, (ctx.rowIndex % 27) + 1));
    return dob.toISOString().slice(0, 10);
  }
  if (col.includes("end") || col.includes("to") || col.includes("until") || col === "check_out" || col === "due_on")
    return new Date(base + (day + 14) * 86400000).toISOString().slice(0, 10);
  if (col.includes("start") || col.includes("from") || col === "check_in" || col === "joined_on" || col === "start_on" || col === "start_date")
    return iso;
  return iso;
}

function tsFor(col: string, ctx: GenContext): string {
  const day = (ctx.rowIndex * 3 + ctx.attempt) % 60;
  const d = new Date(Date.UTC(2026, 7, 3 + day, 9 + (ctx.rowIndex % 8), 0, 0));
  if (col.includes("end") || col.includes("until") || col === "ends_at") {
    return new Date(d.getTime() + 90 * 60000).toISOString();
  }
  return d.toISOString();
}

function numericFor(col: string, ctx: GenContext): number {
  const n = ctx.rowIndex + 1;
  if (col.includes("percent") || col.includes("rate") || col.includes("ratio")) return 50 + (n % 40);
  if (col.includes("score") || col.includes("rating") || col.includes("grade")) return 1 + (n % 5);
  if (col.includes("amount") || col.includes("cost") || col.includes("fee") || col.includes("price") || col.includes("budget") || col.includes("salary") || col.includes("value") || col.includes("total"))
    return 500 + n * 250.5;
  if (col.includes("quantity") || col.includes("count") || col.includes("qty") || col.includes("stock") || col.includes("minutes") || col.includes("hours") || col.includes("matches_banned") || col.includes("matches") || col.includes("days") || col.includes("weeks") || col.includes("number") || col.includes("squad_number") || col.includes("age"))
    return 1 + (n % 30);
  if (col.includes("order") || col.includes("sequence") || col.includes("depth") || col.includes("position_order"))
    return n;
  return n * 10;
}

function boolFor(col: string, ctx: GenContext): boolean {
  if (col.startsWith("is_") || col.startsWith("has_") || col.startsWith("can_")) {
    // Alternate so both true and false paths are exercised.
    return (ctx.rowIndex + ctx.attempt) % 2 === 0;
  }
  return true;
}

function statusValue(
  col: string,
  info: TableInfo,
  ctx: GenContext,
): string | null {
  const lits = info.checkLiterals.get(col);
  if (lits && lits.length > 0) {
    // Try to pick a meaningful literal by column name, else rotate for coverage.
    const joined = lits.join("|");
    const prefs: [RegExp, number][] = [];
    if (/status/.test(col)) {
      if (/suspension|ban/i.test(info.name)) prefs.push([/active/, 0]);
      else if (/injur/i.test(info.name)) prefs.push([/rehabilitating|reported/, 0]);
      else prefs.push([/^(active|scheduled|approved|confirmed|submitted|paid|completed|published)$/i, 0]);
    }
    for (const [re] of prefs) {
      const idx = lits.findIndex((l) => re.test(l));
      if (idx >= 0) return lits[(idx + ctx.attempt) % lits.length]!;
    }
    return lits[ctx.attempt % lits.length]!;
  }
  if (col === "status" || col === "state") return "active";
  if (col === "type" || col.endsWith("_type")) return nameFor(info.name, col, ctx).toLowerCase().replace(/\s+/g, "_").slice(0, 40);
  if (col === "category" || col.endsWith("_category")) return "general";
  return null;
}

// ---------------------------------------------------------------------------
// Reference resolution against live data
// ---------------------------------------------------------------------------

async function idsForTable(
  db: Client,
  table: string,
  clubId: string,
  cache: Map<string, string[]>,
): Promise<string[]> {
  const key = table;
  const cached = cache.get(key);
  if (cached) return cached;
  let rows: { id: string }[];
  const hasClub = await db.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=$1 AND column_name='club_id'`,
    [table],
  );
  if ((hasClub.rowCount ?? 0) > 0) {
    const r = await db.query<{ id: string }>(
      `SELECT id::text AS id FROM ${quoteIdent(table)} WHERE club_id=$1 ORDER BY created_at NULLS LAST LIMIT 50`,
      [clubId],
    );
    rows = r.rows;
  } else {
    const r = await db.query<{ id: string }>(
      `SELECT id::text AS id FROM ${quoteIdent(table)} LIMIT 50`,
    );
    rows = r.rows;
  }
  const ids = rows.map((x) => x.id);
  cache.set(key, ids);
  return ids;
}

function quoteIdent(t: string): string {
  return `"${t.replace(/"/g, '""')}"`;
}

async function resolveRefId(
  db: Client,
  ctx: GenContext,
  column: string,
  table: string,
  candidates: string[],
): Promise<string | null> {
  for (const cand of candidates) {
    // Same-table self reference: reuse ids inserted this run.
    if (cand === table) {
      const own = ctx.insertedIds.get(table) ?? [];
      if (own.length > 0) return own[ctx.rowIndex % own.length]!;
      continue;
    }
    const ids = await idsForTable(db, cand, ctx.clubId, ctx.idCache);
    if (ids.length > 0) return ids[(ctx.rowIndex + ctx.attempt) % ids.length]!;
  }
  ctx.unresolved.push({ table, column });
  return null;
}

// ---------------------------------------------------------------------------
// Row building & insertion
// ---------------------------------------------------------------------------

function sqlType(col: ColumnInfo): string {
  switch (col.udtName) {
    case "uuid": return "uuid";
    case "text": case "varchar": case "bpchar": case "name": return "text";
    case "int2": case "int4": case "int8": case "oid": return "integer";
    case "float4": case "float8": case "numeric": return "numeric";
    case "bool": return "boolean";
    case "date": return "date";
    case "time": case "timetz": return "time";
    case "timestamp": case "timestamptz": return "timestamptz";
    case "jsonb": case "json": return "jsonb";
    case "_text": case "_varchar": case "_uuid": case "_int4": case "_int8": case "_numeric": case "_bool": case "_date": case "_timestamptz": case "_jsonb": return "text[]";
    default: return "text";
  }
}

async function buildRow(
  db: Client,
  info: TableInfo,
  ctx: GenContext,
  allTables: Set<string>,
  preset?: Map<string, unknown>,
): Promise<{ cols: string[]; vals: unknown[] }> {
  const cols: string[] = [];
  const vals: unknown[] = [];

  const push = (name: string, value: unknown) => {
    cols.push(name);
    vals.push(value);
  };

  for (const col of info.columns) {
    const c = col.name;
    // Always stamp tenant + audit-ish columns we can satisfy.
    if (c === "club_id") {
      push(c, ctx.clubId);
      continue;
    }
    if (preset?.has(c)) {
      push(c, preset.get(c));
      continue;
    }
    if (c === "id" && col.hasDefault) continue; // let gen_random_uuid() work
    if (c === "created_at" || c === "updated_at") continue;

    const required = !col.nullable && !col.hasDefault;
    const fill = required || ((ctx.rowIndex + ctx.attempt) % 2 === 0);
    if (!fill) continue;

    const type = sqlType(col);

    // FK columns: real foreign keys first.
    const fk = info.fks.find((f) => f.columns.length === 1 && f.columns[0] === c);
    if (fk) {
      const refIds = await idsForTable(db, fk.refTable, ctx.clubId, ctx.idCache);
      // For composite FKs that include club_id we only handle single-col here.
      if (refIds.length > 0) {
        push(c, refIds[(ctx.rowIndex + ctx.attempt) % refIds.length]);
      } else if (required) {
        ctx.unresolved.push({ table: info.name, column: c });
        push(c, null); // will fail; recorded
      } else {
        continue;
      }
      continue;
    }

    if (type === "uuid") {
      if (c.endsWith("_id") || c === "id") {
        const stem = c.replace(/_id$/, "");
        let candidates = heuristicTarget(c, info.name, allTables);
        if (c === "club_id") candidates = [];
        void stem;
        if (c === "id") {
          push(c, crypto.randomUUID());
          continue;
        }
        const resolved = await resolveRefId(db, ctx, c, info.name, candidates);
        if (resolved) {
          push(c, resolved);
        } else if (required) {
          push(c, crypto.randomUUID()); // dangling but NOT NULL satisfied
        } else {
          continue;
        }
      } else {
        push(c, crypto.randomUUID());
      }
      continue;
    }

    if (type === "jsonb") {
      push(c, JSON.stringify({ demo_seed: true, table: info.name, n: ctx.rowIndex + 1 }));
      continue;
    }
    if (type === "text[]") {
      push(c, "{}");
      continue;
    }
    if (type === "boolean") {
      push(c, boolFor(c, ctx));
      continue;
    }
    if (type === "integer") {
      if (c === "squad_number") push(c, 1 + ctx.rowIndex);
      else push(c, numericFor(c, ctx) | 0);
      continue;
    }
    if (type === "numeric") {
      push(c, numericFor(c, ctx));
      continue;
    }
    if (type === "date") {
      push(c, dateFor(c, ctx));
      continue;
    }
    if (type === "time") {
      push(c, "10:00:00");
      continue;
    }
    if (type === "timestamptz") {
      push(c, tsFor(c, ctx));
      continue;
    }

    // text-ish columns
    const lit = statusValue(c, info, ctx);
    if (lit !== null) {
      push(c, lit);
      continue;
    }
    let v = nameFor(info.name, c, ctx);
    if (info.uniqueTextColumns.has(c) || info.checkLiterals.has(c)) {
      v = `${v} ${ctx.runTag}${ctx.attempt > 0 ? `a${ctx.attempt}` : ""}`.slice(0, 200);
    }
    push(c, v);
  }

  return { cols, vals };
}

async function insertRow(
  db: Client,
  info: TableInfo,
  cols: string[],
  vals: unknown[],
): Promise<Record<string, unknown> | null> {
  if (cols.length === 0) {
    // Table with only defaulted columns: insert defaults.
    const r = await db.query(
      `INSERT INTO ${quoteIdent(info.name)} DEFAULT VALUES RETURNING *`,
    );
    return r.rows[0] ?? null;
  }
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
  const colList = cols.map(quoteIdent).join(", ");
  const r = await db.query(
    `INSERT INTO ${quoteIdent(info.name)} (${colList}) VALUES (${placeholders}) RETURNING *`,
    vals,
  );
  return r.rows[0] ?? null;
}

/** Pick a CHECK-constraint literal for a column, preferring `prefs` order. */
export function pickLiteral(
  info: TableInfo,
  column: string,
  prefs: (string | RegExp)[] = [],
): string | null {
  const lits = info.checkLiterals.get(column);
  if (!lits || lits.length === 0) return null;
  for (const p of prefs) {
    const hit = lits.find((l) => (typeof p === "string" ? l === p : p.test(l)));
    if (hit !== undefined) return hit;
  }
  return lits[0]!;
}

export interface ScenarioInsert {
  table: string;
  values: Record<string, unknown>;
}

/**
 * Insert one curated row: provided values win, remaining NOT NULL columns
 * are filled by the same generator used for generic seeding. The row is
 * recorded in demo_seed_records like any other demo row.
 */
export async function insertScenarioRow(
  db: Client,
  infos: Map<string, TableInfo>,
  allTables: Set<string>,
  opts: { clubId: string; runId: string },
  table: string,
  values: Record<string, unknown>,
  rowIndex = 0,
): Promise<Record<string, unknown> | null> {
  const info = infos.get(table);
  if (!info) throw new Error(`unknown table ${table}`);
  const preset = new Map(
    Object.entries(values).filter(([, v]) => v !== undefined),
  );
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const ctx: GenContext = {
      clubId: opts.clubId,
      runTag: opts.runId.slice(0, 8),
      rowIndex,
      attempt,
      insertedIds: new Map(),
      idCache: new Map(),
      unresolved: [],
    };
    try {
      await db.query("SAVEPOINT demo_scn");
      const { cols, vals } = await buildRow(db, info, ctx, allTables, preset);
      const row = await insertRow(db, info, cols, vals);
      if (row) {
        const pk: Record<string, unknown> = {};
        for (const p of info.pkColumns.length > 0 ? info.pkColumns : ["id"]) {
          pk[p] = row[p];
        }
        await db.query(
          `INSERT INTO demo_seed_records (run_id, club_id, table_name, pk)
           VALUES ($1,$2,$3,$4)`,
          [opts.runId, opts.clubId, table, JSON.stringify(pk)],
        );
        await db.query("RELEASE SAVEPOINT demo_scn");
        return row;
      }
      await db.query("ROLLBACK TO SAVEPOINT demo_scn");
    } catch (err) {
      lastErr = err;
      await db.query("ROLLBACK TO SAVEPOINT demo_scn").catch(() => undefined);
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(`scenario insert failed for ${table}`);
}

export interface SeedOptions {
  clubId: string;
  runId: string;
  rowsPerTable?: number;
  /** tables the scenario layer owns; generic fill still adds baseline rows */
  skipTables?: Set<string>;
}

export async function runGenericSeed(
  db: Client,
  infos: Map<string, TableInfo>,
  opts: SeedOptions,
): Promise<SeedReport> {
  const report: SeedReport = {
    tablesTotal: infos.size,
    tablesSeeded: 0,
    tablesSkipped: 0,
    rowsInserted: 0,
    rowsFailed: 0,
    unresolvedRefs: [],
    failedOps: [],
    perTable: [],
  };

  const tableNames = [...infos.keys()];
  const allTables = new Set(tableNames);
  const rowsPerTable = opts.rowsPerTable ?? 2;

  // ---- topological order -------------------------------------------------
  // Edge child -> parent for real FKs and heuristic *_id dependencies.
  const deps = new Map<string, Set<string>>();
  for (const [name, info] of infos) {
    const set = new Set<string>();
    for (const fk of info.fks) {
      const ref = fk.refTable.replace(/^public\./, "");
      if (infos.has(ref) && ref !== name) set.add(ref);
    }
    for (const col of info.columns) {
      if (!col.nullable && !col.hasDefault && col.udtName === "uuid" &&
          col.name !== "id" && col.name !== "club_id") {
        // Only NOT NULL refs constrain ordering hard; nullable ones are best-effort.
        const fkSingle = info.fks.some(
          (f) => f.columns.length === 1 && f.columns[0] === col.name,
        );
        if (fkSingle) continue;
        for (const cand of heuristicTarget(col.name, name, allTables)) {
          if (infos.has(cand) && cand !== name) {
            set.add(cand);
            break;
          }
        }
      }
    }
    deps.set(name, set);
  }

  // Kahn's algorithm; break cycles by picking the alphabetically-first remaining.
  const order: string[] = [];
  const remaining = new Set(tableNames);
  while (remaining.size > 0) {
    const ready = [...remaining].filter((t) => {
      for (const d of deps.get(t) ?? []) if (remaining.has(d)) return false;
      return true;
    });
    if (ready.length === 0) {
      // cycle: take first alphabetically
      ready.push([...remaining].sort()[0]!);
    }
    ready.sort();
    const next = ready[0]!;
    order.push(next);
    remaining.delete(next);
  }

  // ---- insertion ----------------------------------------------------------
  for (const table of order) {
    const info = infos.get(table)!;
    if (opts.skipTables?.has(table)) {
      report.tablesSkipped++;
      report.perTable.push({ table, inserted: 0, failed: 0 });
      continue;
    }
    // Idempotency: skip tables that already have demo rows for this club.
    const existing = await db.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM demo_seed_records
        WHERE club_id=$1 AND table_name=$2`,
      [opts.clubId, table],
    );
    if (Number(existing.rows[0]?.n ?? 0) > 0) {
      report.tablesSkipped++;
      report.perTable.push({ table, inserted: 0, failed: 0 });
      continue;
    }

    let inserted = 0;
    let failed = 0;
    const insertedIds: string[] = [];

    for (let i = 0; i < rowsPerTable; i++) {
      let success = false;
      for (let attempt = 0; attempt < 4 && !success; attempt++) {
        const ctx: GenContext = {
          clubId: opts.clubId,
          runTag: opts.runId.slice(0, 8),
          rowIndex: i,
          attempt,
          insertedIds: new Map([[table, insertedIds]]),
          idCache: new Map(),
          unresolved: [],
        };
        try {
          await db.query("SAVEPOINT demo_row");
          const { cols, vals } = await buildRow(db, info, ctx, allTables);
          for (const u of ctx.unresolved) report.unresolvedRefs.push(u);
          const row = await insertRow(db, info, cols, vals);
          if (row) {
            const pk: Record<string, unknown> = {};
            for (const p of info.pkColumns.length > 0 ? info.pkColumns : ["id"]) {
              pk[p] = row[p];
            }
            await db.query(
              `INSERT INTO demo_seed_records (run_id, club_id, table_name, pk)
               VALUES ($1,$2,$3,$4)`,
              [opts.runId, opts.clubId, table, JSON.stringify(pk)],
            );
            if (typeof row.id === "string") insertedIds.push(row.id);
            inserted++;
            report.rowsInserted++;
            success = true;
          } else {
            await db.query("ROLLBACK TO SAVEPOINT demo_row");
          }
        } catch (err) {
          await db.query("ROLLBACK TO SAVEPOINT demo_row").catch(() => undefined);
          const msg = err instanceof Error ? err.message : String(err);
          if (attempt === 3) {
            failed++;
            report.rowsFailed++;
            report.failedOps.push({ table, error: msg.slice(0, 300) });
          }
        }
      }
    }

    if (inserted > 0) report.tablesSeeded++;
    report.perTable.push({ table, inserted, failed });
  }

  // dedupe unresolved
  const seen = new Set<string>();
  for (const u of report.unresolvedRefs) seen.add(`${u.table}.${u.column}`);
  report.unresolvedRefs = [...seen].map((s) => {
    const [table, column] = s.split(".");
    return { table: table!, column: column! };
  });

  return report;
}
