import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for coaching-training-management unit
 * tests. It recognises the SQL statements emitted by the
 * coach_* repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  coach_sessions: Row[];
  coach_session_plans: Row[];
  coach_drills: Row[];
  coach_attendance: Row[];
  coach_training_groups: Row[];
  coach_coach_assignments: Row[];
  coach_development_objectives: Row[];
  coach_training_programmes: Row[];
  coach_audit_logs: Row[];
  coach_event_outbox: Row[];
  coach_reference_data: Row[];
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
  "coach_sessions",
  "coach_session_plans",
  "coach_drills",
  "coach_attendance",
  "coach_training_groups",
  "coach_coach_assignments",
  "coach_development_objectives",
  "coach_training_programmes",
  "coach_audit_logs",
  "coach_event_outbox",
  "coach_reference_data",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  coach_sessions: {
    status: "planned",
    start_time: null,
    location: null,
    focus: null,
  },
  coach_session_plans: { status: "draft", objectives: null, drills: null },
  coach_drills: { status: "active", category: null, description: null },
  coach_attendance: { status: "expected", note: null },
  coach_training_groups: {
    status: "active",
    coach_id: null,
    description: null,
  },
  coach_coach_assignments: { status: "assigned", role: null },
  coach_development_objectives: { status: "active", review_on: null },
  coach_training_programmes: { status: "draft", matchweek_ref: null },
  coach_audit_logs: {},
  coach_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  coach_reference_data: { club_id: null, active: true, sort_order: 0 },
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
    coach_sessions: [],
    coach_session_plans: [],
    coach_drills: [],
    coach_attendance: [],
    coach_training_groups: [],
    coach_coach_assignments: [],
    coach_development_objectives: [],
    coach_training_programmes: [],
    coach_audit_logs: [],
    coach_event_outbox: [],
    coach_reference_data: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  /**
   * Snapshot taken on BEGIN and restored on ROLLBACK so tests can
   * verify transactional all-or-nothing behaviour.
   */
  private txSnapshot: Partial<Record<keyof Tables, Row[]>> | null = null;

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.coach_event_outbox;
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
    if (sql === "BEGIN") {
      this.txSnapshot = {};
      for (const key of Object.keys(this.tables) as (keyof Tables)[]) {
        this.txSnapshot[key] = this.tables[key].map((r) => ({ ...r }));
      }
      return this.ok();
    }
    if (sql === "COMMIT") {
      this.txSnapshot = null;
      return this.ok();
    }
    if (sql === "ROLLBACK") {
      if (this.txSnapshot) {
        for (const key of Object.keys(this.tables) as (keyof Tables)[]) {
          const snapshot = this.txSnapshot[key];
          if (snapshot) {
            this.tables[key] = snapshot;
          }
        }
        this.txSnapshot = null;
      }
      return this.ok();
    }
    if (sql === "SELECT 1") return this.ok([{ "?column?": 1 }]);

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
      id: nextId(table.replace("coach_", "")),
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
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)(?:::date|::jsonb)?/g)) {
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

    // LEFT JOIN enrichment (coach_sessions / squad_players /
    // academy_coaches for display names): the fake has no joined
    // tables, so strip join clauses and extra select columns.
    // WHERE clauses only reference the base-table alias, which
    // filterRows already understands.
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
   * Evaluate the WHERE fragments the coach_* repositories emit:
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

    // col >= $n / col <= $n (optional ::date cast)
    m = cond.match(/^(?:\w+\.)?(\w+)\s*(>=|<=)\s*\$(\d+)(?:::date)?$/i);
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
    m = cond.match(/^(?:\w+\.)?(\w+) = \$(\d+)(?:::date)?$/i);
    if (m) {
      return row[m[1]!] === params[Number(m[2]) - 1];
    }

    throw new Error(`FakeSqlClient: unsupported condition: ${cond}`);
  }
}
