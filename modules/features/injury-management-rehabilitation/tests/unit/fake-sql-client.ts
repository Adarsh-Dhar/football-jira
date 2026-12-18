import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for injury-management-rehabilitation unit
 * tests. It recognises the SQL statements emitted by the
 * injury_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  injury_injuries: Row[];
  injury_assessments: Row[];
  injury_treatment_plans: Row[];
  injury_rehab_plans: Row[];
  injury_rehab_sessions: Row[];
  injury_milestones: Row[];
  injury_training_restrictions: Row[];
  injury_availability: Row[];
  injury_return_to_training: Row[];
  injury_clearances: Row[];
  injury_staff_assignments: Row[];
  injury_reports: Row[];
  injury_audit_logs: Row[];
  injury_event_outbox: Row[];
  injury_reference_data: Row[];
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
  "injury_injuries",
  "injury_assessments",
  "injury_treatment_plans",
  "injury_rehab_plans",
  "injury_rehab_sessions",
  "injury_milestones",
  "injury_training_restrictions",
  "injury_availability",
  "injury_return_to_training",
  "injury_clearances",
  "injury_staff_assignments",
  "injury_reports",
  "injury_audit_logs",
  "injury_event_outbox",
  "injury_reference_data",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  injury_injuries: { status: "reported", location: null, classification_ref: null },
  injury_assessments: { status: "scheduled", clinician_id: null },
  injury_treatment_plans: { status: "draft", plan_ref: null, owner_id: null },
  injury_rehab_plans: { status: "draft", owner_id: null },
  injury_rehab_sessions: { status: "scheduled" },
  injury_milestones: { status: "pending", target_on: null },
  injury_training_restrictions: {
    status: "active",
    injury_id: null,
    effective_from: null,
    effective_to: null,
  },
  injury_availability: {
    status: "current",
    effective_from: null,
    expected_return_on: null,
  },
  injury_return_to_training: { status: "planned", planned_on: null },
  injury_clearances: { status: "pending", cleared_on: null },
  injury_staff_assignments: { status: "assigned", responsibility: null },
  injury_reports: {
    status: "requested",
    period_start: null,
    period_end: null,
    parameters: null,
  },
  injury_audit_logs: {},
  injury_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  injury_reference_data: { club_id: null, active: true, sort_order: 0 },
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
    injury_injuries: [],
    injury_assessments: [],
    injury_treatment_plans: [],
    injury_rehab_plans: [],
    injury_rehab_sessions: [],
    injury_milestones: [],
    injury_training_restrictions: [],
    injury_availability: [],
    injury_return_to_training: [],
    injury_clearances: [],
    injury_staff_assignments: [],
    injury_reports: [],
    injury_audit_logs: [],
    injury_event_outbox: [],
    injury_reference_data: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.injury_event_outbox;
  }

  async query<TRow = Row>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<TRow>> {
    this.statements.push({ text, params });
    const sql = text.replace(/\s+/g, " ").trim();

    const result = this.dispatch(sql, params);
    return { rows: result.rows as TRow[], rowCount: result.rowCount };
  }

  private ok(rows: Row[] = [], rowCount = rows.length) {
    return { rows, rowCount };
  }

  private dispatch(sql: string, params: unknown[]) {
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return this.ok();
    if (sql === "SELECT 1") return this.ok([{ "?column?": 1 }]);
    // Per-player/club eligibility advisory locks (no rows, just a lock).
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

    // Split top-level value expressions.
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
      id: nextId(table.replace("injury_", "")),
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
      row[col] = value;
    });

    rows.push(row);
    return this.ok([{ ...row }]);
  }

  // ----------------------------------------------------------- update --

  private update(sql: string, params: unknown[]) {
    // Supersede-current-availability update:
    // UPDATE injury_availability SET status='superseded', updated_at=$3
    // WHERE club_id=$1 AND player_id=$2 AND status='current' RETURNING id
    const supersede = sql.match(
      /^UPDATE (\w+) SET (.+) WHERE club_id = \$(\d+) AND player_id = \$(\d+) AND status = 'current' RETURNING .+$/,
    );
    if (supersede) {
      const table = supersede[1] as TableName;
      const clubId = params[Number(supersede[3]) - 1];
      const playerId = params[Number(supersede[4]) - 1];
      const matched = this.tables[table].filter(
        (r) => r.club_id === clubId && r.player_id === playerId && r.status === "current",
      );
      for (const row of matched) {
        row.status = "superseded";
        row.updated_at = now();
      }
      return this.ok(matched.map((r) => ({ id: r.id })));
    }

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

    // SET assignments look like `col = $n` optionally with ::cast.
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::\w+)?/g)) {
      row[m[1]!] = params[Number(m[2]) - 1];
    }
    row.updated_at = now();
    return this.ok([{ ...row }]);
  }

  // ------------------------------------------------------------ select --

  private select(sql: string, params: unknown[]) {
    // LEFT JOIN enrichment (squad_players / injury_injuries / rehab
    // plans for display names): the fake has no joined tables, so
    // strip join clauses and extra select columns. WHERE clauses
    // only reference the base-table alias, which filterRows
    // already understands.
    if (/SELECT \w+\.\*,/.test(sql) && sql.includes(" LEFT JOIN ")) {
      sql = sql
        .replace(/SELECT (\w+)\.\*,[\s\S]*?\bFROM\b/, "SELECT $1.* FROM")
        .replace(
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
    }

    // COUNT queries
    const countMatch = sql.match(
      /^SELECT COUNT\(\*\)::text AS count FROM (\w+)(?: (\w+))? WHERE (.+)$/,
    );
    if (countMatch) {
      const table = countMatch[1] as TableName;
      const rows = this.filterRows(table, countMatch[3]!, params);
      return this.ok([{ count: String(rows.length) }]);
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

    // Simple equality lookups (optionally aliased, e.g. `SELECT x.* FROM t x`)
    const simple = sql.match(
      /^SELECT (?:\w+\.)?\* FROM (\w+)(?: \w+)? WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT \d+)?$/,
    );
    if (simple) {
      const table = simple[1] as TableName;
      const rows = this.filterRows(table, simple[2]!, params);
      return this.ok(this.applyOrder(sql, rows).map((r) => ({ ...r })));
    }

    // Cross-module reference-owner checks (shared/domain-references):
    // SELECT id FROM <owner_table> WHERE club_id = $1 AND id = $2
    // The fake has no owner tables, so treat referenced ids as existing.
    if (/^SELECT id FROM \w+ WHERE club_id = \$1 AND id = \$2$/.test(sql)) {
      return this.ok([{ id: params[1] }]);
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
   * Evaluate the WHERE fragments the injury repositories emit:
   * `col = $n`, `alias.col = $n`, joined by AND.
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
    // col = 'literal'
    let m = cond.match(/^(?:\w+\.)?(\w+) = '([^']*)'$/i);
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
