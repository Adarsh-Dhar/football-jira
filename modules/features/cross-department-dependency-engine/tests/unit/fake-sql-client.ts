import type {
  QueryResult,
  SqlClient,
} from "../../database/index.ts";

/**
 * In-memory SqlClient for unit tests. It recognises the SQL
 * statement shapes emitted by the dependency-engine
 * repositories/services and applies them to in-memory tables.
 * Not a general SQL engine - extend the dispatch table when
 * new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  dep_event_types: Row[];
  dep_dependency_rules: Row[];
  dep_dependencies: Row[];
  dep_occurrences: Row[];
  dep_audit_logs: Row[];
  dep_event_outbox: Row[];
}

const TABLE_NAMES = [
  "dep_event_types",
  "dep_dependency_rules",
  "dep_dependencies",
  "dep_occurrences",
  "dep_audit_logs",
  "dep_event_outbox",
] as const;

type TableName = (typeof TABLE_NAMES)[number];

const STATUS_DEFAULTS: Record<TableName, string | null> = {
  dep_event_types: "active",
  dep_dependency_rules: "draft",
  dep_dependencies: "waiting",
  dep_occurrences: "received",
  dep_audit_logs: null,
  dep_event_outbox: "pending",
};

let idCounter = 0;
function nextId(table: string): string {
  idCounter += 1;
  return `${table}-${String(idCounter).padStart(4, "0")}`;
}

function now(): string {
  return new Date().toISOString();
}

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    dep_event_types: [],
    dep_dependency_rules: [],
    dep_dependencies: [],
    dep_occurrences: [],
    dep_audit_logs: [],
    dep_event_outbox: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: TableName, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.dep_event_outbox;
  }

  async query<TRow = Row>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<TRow>> {
    this.statements.push({ text, params });
    const sql = text.replace(/\s+/g, " ").trim();

    if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(sql)) {
      return { rows: [] as TRow[], rowCount: 0 };
    }

    const result = this.dispatch(sql, params);
    return { rows: result.rows as TRow[], rowCount: result.rowCount };
  }

  private ok(rows: Row[] = [], rowCount = rows.length) {
    return { rows, rowCount };
  }

  private tableFor(sql: string): TableName | null {
    for (const table of TABLE_NAMES) {
      if (new RegExp(`\\b${table}\\b`).test(sql)) {
        return table;
      }
    }
    return null;
  }

  private dispatch(sql: string, params: unknown[]) {
    if (/^INSERT INTO/i.test(sql)) {
      return this.handleInsert(sql, params);
    }
    if (/^UPDATE/i.test(sql)) {
      return this.handleUpdate(sql, params);
    }
    if (/^SELECT/i.test(sql)) {
      return this.handleSelect(sql, params);
    }
    if (/^DELETE/i.test(sql)) {
      return this.handleDelete(sql, params);
    }
    return this.ok();
  }

  // ------------------------------------------------------------------
  // INSERT INTO t (cols) VALUES ($1, ...) [RETURNING *]
  // ------------------------------------------------------------------
  private handleInsert(sql: string, params: unknown[]) {
    const table = this.tableFor(sql);
    if (!table) {
      return this.ok();
    }

    const columnsMatch = sql.match(/\(([^)]*)\)\s*VALUES/i);
    if (!columnsMatch) {
      // INSERT ... SELECT (seed statements) - not exercised by
      // service unit tests.
      return this.ok();
    }

    const columns = columnsMatch[1]!
      .split(",")
      .map((c) => c.trim());

    const row: Row = {
      id: nextId(table),
      created_at: now(),
      updated_at: now(),
    };
    const statusDefault = STATUS_DEFAULTS[table];
    if (statusDefault !== null && !("status" in row)) {
      row.status = statusDefault;
    }

    columns.forEach((column, index) => {
      row[column] = params[index] ?? null;
    });

    this.tables[table].push(row);
    return this.ok([row]);
  }

  // ------------------------------------------------------------------
  // UPDATE t SET col = $n, ... WHERE club_id = $1 AND id = $2 ...
  // ------------------------------------------------------------------
  private handleUpdate(sql: string, params: unknown[]) {
    const table = this.tableFor(sql);
    if (!table) {
      return this.ok([], 0);
    }

    const setMatch = sql.match(/SET\s+(.*?)\s+WHERE/i);
    const whereMatch = sql.match(/WHERE\s+(.*?)(?:\s+RETURNING|$)/i);
    if (!setMatch || !whereMatch) {
      return this.ok([], 0);
    }

    const assignments = this.parseAssignments(
      setMatch[1]!,
      params,
    );
    const matched = this.tables[table].filter((row) =>
      this.matchesWhere(row, whereMatch[1]!, params, sql),
    );

    let changed = 0;
    for (const row of matched) {
      for (const { column, value } of assignments) {
        row[column] = value;
      }
      row.updated_at = now();
      changed += 1;
    }

    if (/RETURNING/i.test(sql)) {
      return this.ok(matched, changed);
    }
    return this.ok([], changed);
  }

  /**
   * Parse `col = $n`, `col = 'literal'`, `col = now()`
   * assignments from a SET clause.
   */
  private parseAssignments(
    clause: string,
    params: unknown[],
  ): { column: string; value: unknown }[] {
    const out: { column: string; value: unknown }[] = [];
    // Split on commas that are not inside quotes/parens.
    const parts = clause.split(/,(?![^()]*\))/);

    for (const part of parts) {
      const m = part.trim().match(
        /^(\w+)\s*=\s*(.+)$/,
      );
      if (!m) continue;
      const [, column, raw] = m;
      const value = this.assignmentValue(raw!.trim(), params);
      out.push({ column: column!, value });
    }
    return out;
  }

  private assignmentValue(raw: string, params: unknown[]): unknown {
    const param = raw.match(/^\$(\d+)/);
    if (param) {
      return params[Number(param[1]) - 1] ?? null;
    }
    const literal = raw.match(/^'([^']*)'(::\w+)?$/);
    if (literal) {
      return literal[1];
    }
    if (/^now\(\)/i.test(raw)) {
      return now();
    }
    if (/^null$/i.test(raw)) {
      return null;
    }
    return raw;
  }

  // ------------------------------------------------------------------
  // SELECT ... FROM t WHERE ... [ORDER BY ...] [LIMIT $n OFFSET $m]
  // ------------------------------------------------------------------
  private handleSelect(sql: string, params: unknown[]) {
    const table = this.tableFor(sql);
    if (!table) {
      return this.ok();
    }

    const whereMatch = sql.match(/WHERE\s+(.*?)(?:\s+ORDER\s+BY|\s+LIMIT|$)/i);
    const whereClause = whereMatch?.[1] ?? "";

    let rows = this.tables[table].filter((row) =>
      this.matchesWhere(row, whereClause, params, sql),
    );

    if (/COUNT\(\*\)/i.test(sql)) {
      const count = rows.length;
      if (/::text/i.test(sql)) {
        return this.ok([{ count: String(count) }]);
      }
      return this.ok([{ count }]);
    }

    const limitMatch = sql.match(/LIMIT\s+\$(\d+)/i);
    const offsetMatch = sql.match(/OFFSET\s+\$(\d+)/i);
    if (limitMatch) {
      const limit = Number(params[Number(limitMatch[1]) - 1]);
      const offset = offsetMatch
        ? Number(params[Number(offsetMatch[1]) - 1])
        : 0;
      rows = rows.slice(offset, offset + limit);
    }

    // Return shallow copies so callers can't mutate the store.
    return this.ok(rows.map((row) => ({ ...row })));
  }

  private handleDelete(sql: string, params: unknown[]) {
    const table = this.tableFor(sql);
    if (!table) {
      return this.ok([], 0);
    }
    const whereMatch = sql.match(/WHERE\s+(.*)$/i);
    const before = this.tables[table].length;
    if (!whereMatch) {
      this.tables[table] = [];
      return this.ok([], before);
    }
    const kept = this.tables[table].filter(
      (row) => !this.matchesWhere(row, whereMatch[1]!, params, sql),
    );
    const removed = before - kept.length;
    this.tables[table] = kept;
    return this.ok([], removed);
  }

  // ------------------------------------------------------------------
  // WHERE evaluation
  // ------------------------------------------------------------------
  private matchesWhere(
    row: Row,
    whereClause: string,
    params: unknown[],
    fullSql: string,
  ): boolean {
    void fullSql;
    let clause = whereClause;

    // Special-case the parenthesised OR used by
    // listPendingDispatch: (occurred_at IS NULL OR occurred_at <= $n)
    const orNull = clause.match(
      /\((\w+)\s+IS\s+NULL\s+OR\s+\1\s*<=\s*\$(\d+)\)/i,
    );
    if (orNull) {
      const column = orNull[1]!;
      const cutoff = params[Number(orNull[2]) - 1];
      const value = row[column];
      const ok =
        value === null ||
        value === undefined ||
        String(value) <= String(cutoff);
      if (!ok) return false;
      clause = clause.replace(orNull[0], "");
    }

    // col = $n
    for (const m of clause.matchAll(/(\w+)\s*=\s*\$(\d+)/g)) {
      const column = m[1]!;
      const expected = params[Number(m[2]) - 1];
      if (String(row[column] ?? "") !== String(expected ?? "")) {
        return false;
      }
    }

    // col = 'literal'
    for (const m of clause.matchAll(/(\w+)\s*=\s*'([^']*)'/g)) {
      const column = m[1]!;
      if (String(row[column] ?? "") !== m[2]) {
        return false;
      }
    }

    // col <> 'literal'
    for (const m of clause.matchAll(/(\w+)\s*<>\s*'([^']*)'/g)) {
      const column = m[1]!;
      if (String(row[column] ?? "") === m[2]) {
        return false;
      }
    }

    // col <= $n / col >= $n (ISO timestamp comparisons)
    for (const m of clause.matchAll(/(\w+)\s*<=\s*\$(\d+)/g)) {
      const column = m[1]!;
      const bound = params[Number(m[2]) - 1];
      const value = row[column];
      if (
        value !== null &&
        value !== undefined &&
        String(value) > String(bound)
      ) {
        return false;
      }
    }
    for (const m of clause.matchAll(/(\w+)\s*>=\s*\$(\d+)/g)) {
      const column = m[1]!;
      const bound = params[Number(m[2]) - 1];
      const value = row[column];
      if (
        value !== null &&
        value !== undefined &&
        String(value) < String(bound)
      ) {
        return false;
      }
    }

    // col IS NULL
    for (const m of clause.matchAll(/(\w+)\s+IS\s+NULL/gi)) {
      if (row[m[1]!] !== null && row[m[1]!] !== undefined) {
        return false;
      }
    }

    return true;
  }
}
