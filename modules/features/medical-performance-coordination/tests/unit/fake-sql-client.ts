import type {
  QueryResult,
  SqlClient,
} from "../../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for medical-performance-coordination
 * unit tests. It recognises the SQL statements emitted by
 * the medp_* repositories/services and applies them to
 * in-memory tables. Not a general SQL engine - extend the
 * dispatch table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  medp_appointments: Row[];
  medp_staff_rosters: Row[];
  medp_availability_feed: Row[];
  medp_clearance_requests: Row[];
  medp_screening_schedules: Row[];
  medp_matchday_cover: Row[];
  medp_treatment_rooms: Row[];
  medp_supplies: Row[];
  medp_system_links: Row[];
  medp_coordination_tasks: Row[];
  medp_audit_logs: Row[];
  medp_event_outbox: Row[];
  medp_reference_data: Row[];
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
  "medp_appointments",
  "medp_staff_rosters",
  "medp_availability_feed",
  "medp_clearance_requests",
  "medp_screening_schedules",
  "medp_matchday_cover",
  "medp_treatment_rooms",
  "medp_supplies",
  "medp_system_links",
  "medp_coordination_tasks",
  "medp_audit_logs",
  "medp_event_outbox",
  "medp_reference_data",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

/** Column defaults applied on INSERT when the statement omits them. */
const INSERT_DEFAULTS: Record<TableName, Row> = {
  medp_appointments: { status: "scheduled", clinician_id: null },
  medp_staff_rosters: { role: null },
  medp_availability_feed: {
    status: "received",
    source_ref: null,
    received_at: null,
  },
  medp_clearance_requests: { status: "requested", requested_on: null },
  medp_screening_schedules: { status: "planned", audience: null },
  medp_matchday_cover: { status: "requested", staff_id: null },
  medp_treatment_rooms: { status: "booked" },
  medp_supplies: { quantity: null, reorder_level: null },
  medp_system_links: { status: "active", player_id: null },
  medp_coordination_tasks: {
    status: "open",
    department_id: null,
    due_on: null,
  },
  medp_audit_logs: {},
  medp_event_outbox: {
    status: "pending",
    attempts: 0,
    published_at: null,
    last_error: null,
    next_attempt_at: null,
  },
  medp_reference_data: { club_id: null, active: true, sort_order: 0 },
};

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    medp_appointments: [],
    medp_staff_rosters: [],
    medp_availability_feed: [],
    medp_clearance_requests: [],
    medp_screening_schedules: [],
    medp_matchday_cover: [],
    medp_treatment_rooms: [],
    medp_supplies: [],
    medp_system_links: [],
    medp_coordination_tasks: [],
    medp_audit_logs: [],
    medp_event_outbox: [],
    medp_reference_data: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.medp_event_outbox;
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
      // Audit-style inserts without RETURNING still record the row.
      const simple = sql.match(
        /^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\)$/,
      );
      if (simple) {
        return this.insertRow(simple[1] as TableName, simple[2]!, simple[3]!, params, false);
      }
      throw new Error(`FakeSqlClient: bad INSERT: ${sql}`);
    }

    return this.insertRow(match[1] as TableName, match[2]!, match[3]!, params, true);
  }

  private insertRow(
    table: TableName,
    columnsPart: string,
    valuesPart: string,
    params: unknown[],
    returning: boolean,
  ) {
    const columns = columnsPart.split(",").map((c) => c.trim());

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
      id: nextId(table.replace("medp_", "")),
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
    return this.ok(returning ? [{ ...row }] : []);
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
    // LEFT JOIN enrichment (e.g. squad_players for display names):
    // the fake has no joined tables, so strip join clauses and extra
    // select columns. WHERE clauses only reference the base-table
    // alias, which filterRows already understands.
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

    // Paged list queries: SELECT [x.*] FROM t [x] WHERE ... ORDER BY ... LIMIT $n OFFSET $m
    const listMatch = sql.match(
      /^SELECT (?:\w+\.)?\* FROM (\w+)(?: \w+)? WHERE (.+?) ORDER BY .+ LIMIT \$(\d+) OFFSET \$(\d+)$/,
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

    // Simple lookups (optionally aliased, e.g. `SELECT x.* FROM t x`)
    const simple = sql.match(
      /^SELECT (?:\w+\.)?\* FROM (\w+)(?: \w+)? WHERE (.+?)(?: ORDER BY .+)?(?: LIMIT \d+)?$/,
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
   * Evaluate the WHERE fragments the medp repositories emit:
   * `col = $n`, `col >= $n`, `col <= $n`, `col < $n`,
   * `col > $n`, `col <> $n`, `col ILIKE $n`, and
   * `col = 'literal'`, joined by AND.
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

    // col <> $n
    m = cond.match(/^(?:\w+\.)?(\w+)\s*<>\s*\$(\d+)$/i);
    if (m) {
      return row[m[1]!] !== params[Number(m[2]) - 1];
    }

    // col >= $n / <= / < / >
    m = cond.match(/^(?:\w+\.)?(\w+)\s*(>=|<=|<>|<|>)\s*\$(\d+)$/i);
    if (m) {
      const left = String(row[m[1]!] ?? "");
      const right = String(params[Number(m[3]) - 1] ?? "");
      switch (m[2]) {
        case ">=": return left >= right;
        case "<=": return left <= right;
        case "<": return left < right;
        case ">": return left > right;
        default: return left !== right;
      }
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
