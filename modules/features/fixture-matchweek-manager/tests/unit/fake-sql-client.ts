import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for fixture-matchweek-manager unit
 * tests. It recognises the SQL statements emitted by the
 * fixt_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  fixt_competitions: Row[];
  fixt_fixtures: Row[];
  fixt_matchweeks: Row[];
  fixt_matchweek_tasks: Row[];
  fixt_matchweek_signoffs: Row[];
  fixt_kickoff_changes: Row[];
  fixt_matchday_squads: Row[];
  fixt_matchday_team_sheets: Row[];
  fixt_match_reports: Row[];
  fixt_audit_logs: Row[];
  fixt_event_outbox: Row[];
  fixt_reference_data: Row[];
  comp_competition_rules: Row[];
  squad_players: Row[];
}

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${String(idCounter).padStart(4, "0")}`;
}

function now(): string {
  return new Date().toISOString();
}

const TABLE_NAMES = [
  "fixt_competitions",
  "fixt_fixtures",
  "fixt_matchweeks",
  "fixt_matchweek_tasks",
  "fixt_matchweek_signoffs",
  "fixt_kickoff_changes",
  "fixt_matchday_squads",
  "fixt_matchday_team_sheets",
  "fixt_match_reports",
  "fixt_audit_logs",
  "fixt_event_outbox",
  "fixt_reference_data",
  // Shared competition-rules table read by squad-size validation.
  "comp_competition_rules",
  // Squad-module roster read for position-vs-slot validation.
  "squad_players",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  fixt_competitions: { status: "active" },
  fixt_fixtures: { status: "scheduled", competition_id: null, venue: null, home_away: null },
  fixt_matchweeks: { status: "planning" },
  fixt_matchweek_tasks: { status: "open", department_id: null, due_at: null },
  fixt_matchweek_signoffs: {
    status: "pending",
    notes: null,
    decided_by: null,
    decided_at: null,
  },
  fixt_kickoff_changes: { status: "proposed", previous_kickoff: null, reason: null },
  fixt_matchday_squads: {
    status: "selected",
    classification: "substitute",
    role: null,
    approval_status: "pending",
    reviewed_by: null,
    reviewed_at: null,
    review_notes: null,
  },
  fixt_matchday_team_sheets: {
    status: "draft",
    formation: null,
    starter_count: null,
    submitted_by: null,
    submitted_at: null,
  },
  comp_competition_rules: { status: "active", competition_id: null, rule_data: null },
  squad_players: {},
  fixt_match_reports: { status: "draft", summary: null, score: null },
  fixt_audit_logs: {},
  fixt_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  fixt_reference_data: { club_id: null, active: true, sort_order: 0 },
};

function tableFor(sql: string): TableName | null {
  for (const name of TABLE_NAMES) {
    if (sql.includes(` ${name} `) || sql.includes(`INTO ${name}`) ||
        sql.includes(`UPDATE ${name}`) || sql.includes(`FROM ${name}`)) {
      return name;
    }
  }
  return null;
}

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    fixt_competitions: [],
    fixt_fixtures: [],
    fixt_matchweeks: [],
    fixt_matchweek_tasks: [],
    fixt_matchweek_signoffs: [],
    fixt_kickoff_changes: [],
    fixt_matchday_squads: [],
    fixt_matchday_team_sheets: [],
    fixt_match_reports: [],
    fixt_audit_logs: [],
    fixt_event_outbox: [],
    fixt_reference_data: [],
    comp_competition_rules: [],
    squad_players: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  /**
   * Single-level transaction snapshot. BEGIN deep-copies the
   * tables, COMMIT drops the snapshot and ROLLBACK restores it, so
   * tests observe the same all-or-nothing behaviour as Postgres.
   */
  private txSnapshot: Tables | null = null;

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.fixt_event_outbox;
  }

  async query<TRow = Row>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<TRow>> {
    this.statements.push({ text, params });
    // FOR UPDATE is a no-op for the in-memory fake: there is no
    // concurrency to serialise. Strip it so statement matching
    // sees the same shape as the non-locking variants.
    const sql = text
      .replace(/\s+/g, " ")
      .trim()
      .replace(/ FOR UPDATE$/i, "");

    const result = this.dispatch(sql, params);
    return { rows: result.rows as TRow[], rowCount: result.rowCount };
  }

  private ok(rows: Row[] = [], rowCount = rows.length) {
    return { rows, rowCount };
  }

  private dispatch(sql: string, params: unknown[]) {
    if (sql === "BEGIN") {
      this.txSnapshot = structuredClone(this.tables);
      return this.ok();
    }
    if (sql === "COMMIT") {
      this.txSnapshot = null;
      return this.ok();
    }
    if (sql === "ROLLBACK") {
      if (this.txSnapshot) {
        for (const key of Object.keys(this.tables) as (keyof Tables)[]) {
          this.tables[key] = this.txSnapshot[key];
        }
        this.txSnapshot = null;
      }
      return this.ok();
    }
    if (sql === "SELECT 1") return this.ok([{ "?column?": 1 }]);
    // Per-player eligibility advisory lock (no rows, just a lock).
    if (sql.includes("pg_advisory_xact_lock")) {
      return this.ok([{ pg_advisory_xact_lock: null }]);
    }

    if (sql.startsWith("INSERT INTO ")) return this.insert(sql, params);
    if (sql.startsWith("UPDATE ")) return this.update(sql, params);
    if (sql.startsWith("SELECT ")) return this.select(sql, params);

    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ---------------------------------------------------------- insert --

  private insert(sql: string, params: unknown[]) {
    const match = sql.match(
      /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\) RETURNING .+/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad INSERT: ${sql}`);
    }

    const table = match[1] as TableName;
    const columns = match[2]!.split(",").map((c) => c.trim());
    const valuesPart = match[3]!;

    // Split top-level value expressions (no nested parens except COALESCE).
    const exprs: string[] = [];
    let depth = 0;
    let current = "";
    for (const ch of valuesPart) {
      if (ch === "(") depth += 1;
      if (ch === ")") depth -= 1;
      if (ch === "," && depth === 0) {
        exprs.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    exprs.push(current.trim());

    const rows = this.tables[table];
    const row: Row = {
      id: nextId(table.replace("fixt_", "")),
      created_at: now(),
      updated_at: now(),
      ...INSERT_DEFAULTS[table],
    };

    columns.forEach((col, index) => {
      const expr = exprs[index] ?? "";
      const paramMatch = expr.match(/^\$(\d+)/);
      let value: unknown = null;
      if (paramMatch) {
        value = params[Number(paramMatch[1]) - 1] ?? null;
      } else {
        const literal = expr.match(/^'([^']*)'$/);
        if (literal) value = literal[1];
      }
      // COALESCE($n, 'default') -> param or literal default.
      const coalesce = expr.match(/COALESCE\(\$(\d+),\s*'([^']*)'\)/);
      if (coalesce) {
        const paramValue = params[Number(coalesce[1]) - 1];
        value = paramValue ?? coalesce[2];
      }
      row[col] = value;
    });

    rows.push(row);
    return this.ok([{ ...row }]);
  }

  // ----------------------------------------------------------- update --

  private update(sql: string, params: unknown[]) {
    const match = sql.match(
      /^UPDATE (\w+) SET (.+) WHERE club_id = \$(\d+) AND id = \$(\d+) RETURNING .+/,
    );
    if (!match) {
      throw new Error(`FakeSqlClient: bad UPDATE: ${sql}`);
    }

    const table = match[1] as TableName;
    const setPart = match[2]!;
    const clubId = params[Number(match[3]) - 1];
    const id = params[Number(match[4]) - 1];

    const row = this.tables[table].find(
      (r) => r.club_id === clubId && r.id === id,
    );
    if (!row) return this.ok([], 0);

    // SET assignments look like `col = $n` or `col = $n::date`.
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::date)?/g)) {
      row[m[1]!] = params[Number(m[2]) - 1];
    }
    row.updated_at = now();
    return this.ok([{ ...row }]);
  }

  // ------------------------------------------------------------ select --

  private select(sql: string, params: unknown[]) {
    // COUNT queries
    const countMatch = sql.match(
      /^SELECT COUNT\(\*\)::text AS count FROM (\w+)(?: (\w+))? WHERE (.+)$/,
    );
    if (countMatch) {
      const table = countMatch[1] as TableName;
      const rows = this.filterRows(table, countMatch[3]!, params);
      return this.ok([{ count: String(rows.length) }]);
    }

    // LEFT JOIN enrichment (fixt_competitions / fixt_matchweeks /
    // fixt_fixtures / squad_players for display names): the fake has
    // no joined tables, so strip join clauses and extra select
    // columns. Only `alias.*, <joined cols>` selects are rewritten;
    // the eligibility engine's explicit-column fixture lookup below
    // keeps its joins. WHERE clauses only reference the base-table
    // alias, which filterRows already understands.
    if (/SELECT \w+\.\*,/.test(sql) && sql.includes(" LEFT JOIN ")) {
      sql = sql
        .replace(/SELECT (\w+)\.\*,[\s\S]*?\bFROM\b/, "SELECT $1.* FROM")
        .replace(
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
    }

    // Paged list queries: SELECT x.* FROM t x WHERE ... ORDER BY ... LIMIT $n OFFSET $m
    const listMatch = sql.match(
      /^SELECT \w+\.\* FROM (\w+) \w+ WHERE (.+?) ORDER BY .+ LIMIT \$(\d+) OFFSET \$(\d+)$/,
    );
    if (listMatch) {
      const table = listMatch[1] as TableName;
      const where = listMatch[2]!;
      const limit = Number(params[Number(listMatch[3]) - 1]);
      const offset = Number(params[Number(listMatch[4]) - 1]);

      let rows = this.filterRows(table, where, params);
      rows = this.applyOrder(sql, rows);
      rows = rows.slice(offset, offset + limit);
      return this.ok(rows.map((r) => ({ ...r })));
    }

    // Simple equality lookups
    const simple = sql.match(
      /^SELECT (?:\w+\.)?\* FROM (\w+)(?: \w+)? WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT (?:\d+|\$\d+))?$/,
    );
    if (simple) {
      const table = simple[1] as TableName;
      const rows = this.filterRows(table, simple[2]!, params);
      return this.ok(this.applyOrder(sql, rows).map((r) => ({ ...r })));
    }

    // Fixture -> competition resolution used by the shared
    // eligibility engine's fixture lookup (LEFT JOIN shape).
    if (
      sql.includes("FROM fixt_fixtures") &&
      sql.includes("LEFT JOIN fixt_competitions")
    ) {
      const fixture = this.tables.fixt_fixtures.find(
        (row) =>
          row.club_id === params[0] && row.id === params[1],
      );
      if (!fixture) return this.ok([]);
      const competition = this.tables.fixt_competitions.find(
        (row) =>
          row.club_id === fixture.club_id &&
          row.id === fixture.competition_id,
      );
      return this.ok([
        {
          kickoff_at: fixture.kickoff_at ?? null,
          competition_id: fixture.competition_id ?? null,
          name: competition?.name ?? null,
        },
      ]);
    }

    // Multi-column projection, e.g. the competition-rules lookup
    // used by squad-size validation. Returns whole rows; callers
    // pick the columns they need.
    const multi = sql.match(
      /^SELECT [\w]+(?:\s*,\s*[\w]+)* FROM (\w+) WHERE (.+?)(?: ORDER BY .+)?$/,
    );
    if (multi && TABLE_NAMES.includes(multi[1] as TableName)) {
      const rows = this.filterRows(multi[1] as TableName, multi[2]!, params);
      return this.ok(this.applyOrder(sql, rows).map((r) => ({ ...r })));
    }

    // Single-column projection, e.g. the competition name -> id
    // lookup used for eligibility lock ordering.
    const projection = sql.match(
      /^SELECT (\w+) FROM (\w+) WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT .+)?$/,
    );
    if (
      projection &&
      projection[1] !== "*" &&
      TABLE_NAMES.includes(projection[2] as TableName)
    ) {
      const col = projection[1]!;
      const table = projection[2] as TableName;
      const rows = this.filterRows(table, projection[3]!, params);
      const ordered = this.applyOrder(sql, rows);
      return this.ok(ordered.map((r) => ({ [col]: r[col] })));
    }

    throw new Error(`FakeSqlClient: unhandled SELECT: ${sql}`);
  }

  /** Apply ORDER BY <col> [DESC] when the statement has one. */
  private applyOrder(sql: string, rows: Row[]): Row[] {
    const orderMatch = sql.match(/ORDER BY [\w.]+(?:\s+(ASC|DESC))?/i);
    if (!orderMatch) return rows;
    const colMatch = sql.match(/ORDER BY ([\w.]+)/);
    const col = colMatch?.[1]?.split(".").pop() ?? "created_at";
    const desc = /DESC/i.test(orderMatch[0]);
    return [...rows].sort((a, b) => {
      const av = String(a[col] ?? "");
      const bv = String(b[col] ?? "");
      const cmp = av.localeCompare(bv);
      return desc ? -cmp : cmp;
    });
  }

  /**
   * Evaluate the WHERE fragments the fixt repositories emit:
   * `col = $n`, `alias.col = $n`, `col >= $n`, `col <= $n`,
   * `col ILIKE $n`, and `col = 'literal'`, joined by AND.
   */
  private filterRows(
    table: TableName,
    where: string,
    params: unknown[],
  ): Row[] {
    const conditions = where
      .split(/ AND /i)
      .map((c) => c.trim())
      .filter(Boolean);

    return this.tables[table].filter((row) =>
      conditions.every((cond) => this.evalCondition(row, cond, params)),
    );
  }

  private evalCondition(
    row: Row,
    cond: string,
    params: unknown[],
  ): boolean {
    // col ILIKE $n
    let m = cond.match(/^(?:\w+\.)?(\w+) ILIKE \$(\d+)$/i);
    if (m) {
      const needle = String(params[Number(m[2]) - 1] ?? "")
        .replaceAll("%", "")
        .toLowerCase();
      return String(row[m[1]!] ?? "").toLowerCase().includes(needle);
    }

    // col >= $n / col <= $n
    m = cond.match(/^(?:\w+\.)?(\w+)\s*(>=|<=)\s*\$(\d+)$/i);
    if (m) {
      const left = String(row[m[1]!] ?? "");
      const right = String(params[Number(m[3]) - 1] ?? "");
      return m[2] === ">=" ? left >= right : left <= right;
    }

    // col = 'literal'
    m = cond.match(/^(?:\w+\.)?(\w+) = '([^']*)'$/i);
    if (m) {
      return row[m[1]!] === m[2];
    }

    // col = $n
    m = cond.match(/^(?:\w+\.)?(\w+) = \$(\d+)$/i);
    if (m) {
      return row[m[1]!] === params[Number(m[2]) - 1];
    }

    throw new Error(`FakeSqlClient: unsupported condition: ${cond}`);
  }
}
