import type {
  QueryResult,
  SqlClient,
} from "../../academy-youth-development/database/database.types.ts";

/**
 * In-memory SqlClient for unit tests. It recognises the SQL
 * statements emitted by the department-management
 * repositories/services and applies them to in-memory
 * tables. Not a general SQL engine - extend the dispatch
 * table when new query shapes appear.
 */

type Row = Record<string, unknown>;

interface Tables {
  dept_departments: Row[];
  dept_members: Row[];
  dept_responsibilities: Row[];
  dept_objectives: Row[];
  dept_cross_department_requests: Row[];
  dept_reference_data: Row[];
  dept_audit_logs: Row[];
  dept_event_outbox: Row[];
}

let idCounter = 0;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${String(idCounter).padStart(4, "0")}`;
}

function now(): string {
  return new Date().toISOString();
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export class FakeSqlClient implements SqlClient {
  readonly tables: Tables = {
    dept_departments: [],
    dept_members: [],
    dept_responsibilities: [],
    dept_objectives: [],
    dept_cross_department_requests: [],
    dept_reference_data: [],
    dept_audit_logs: [],
    dept_event_outbox: [],
  };

  /** Every statement executed, for assertions. */
  readonly statements: { text: string; params: unknown[] }[] = [];

  seed(table: keyof Tables, rows: Row[]): void {
    this.tables[table].push(...rows);
  }

  outboxEvents(): Row[] {
    return this.tables.dept_event_outbox;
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
    // Generic LEFT JOIN strip for name-enrichment selects
    // (staff_name, department_name, ...): the fake has no joined
    // tables, so drop join clauses and extra select columns.
    // WHERE clauses only reference the base-table alias.
    if (/SELECT \w+\.\*,/.test(sql) && sql.includes(" LEFT JOIN ")) {
      sql = sql
        .replace(/SELECT (\w+)\.\*,[\s\S]*?\bFROM\b/, "SELECT $1.* FROM")
        .replace(
          /\s+LEFT JOIN\s+\w+\s+\w+\s+ON\s+[\w.=\s]+?(?=\s+LEFT JOIN|\s+WHERE)/g,
          "",
        );
    }

    // Transaction control
    if (/^(BEGIN|COMMIT|ROLLBACK)/.test(sql)) return this.ok();
    if (sql === "SELECT 1") return this.ok([{ "?column?": 1 }]);

    return (
      this.departments(sql, params) ??
      this.members(sql, params) ??
      this.responsibilities(sql, params) ??
      this.objectives(sql, params) ??
      this.requests(sql, params) ??
      this.referenceData(sql, params) ??
      this.audit(sql, params) ??
      this.outbox(sql, params) ??
      this.fail(sql)
    );
  }

  private fail(sql: string): never {
    throw new Error(`FakeSqlClient: unhandled query: ${sql}`);
  }

  // ------------------------------------------------ helpers --

  private applySet(
    row: Row,
    sql: string,
    params: unknown[],
  ): void {
    const setPart = sql.slice(
      sql.indexOf("SET ") + 4,
      sql.indexOf(" WHERE "),
    );
    for (const m of setPart.matchAll(/(\w+) = \$(\d+)/g)) {
      // Repository emits snake_case column names already.
      row[m[1]!] = params[Number(m[2]) - 1];
    }
    row.updated_at = now();
  }

  private applyListFilters(
    rows: Row[],
    sql: string,
    params: unknown[],
    alias: string,
  ): Row[] {
    const param = (n: number) => params[n - 1];
    let out = rows;

    for (const m of sql.matchAll(
      new RegExp(`${alias}\\.(\\w+) = \\$(\\d+)`, "g"),
    )) {
      const col = m[1]!;
      const value = param(Number(m[2]));
      out = out.filter((r) => r[col] === value);
    }

    // Unqualified equality used by count queries on the
    // same alias-free table name.
    if (alias === "") {
      // handled by callers
    }

    const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
    if (limitM) {
      const limit = Number(param(Number(limitM[1])));
      const offset = Number(param(Number(limitM[2])));
      out = out.slice(offset, offset + limit);
    }

    return out;
  }

  // ------------------------------------------------ departments --

  private departments(sql: string, p: unknown[]) {
    const t = this.tables.dept_departments;

    if (sql.startsWith("INSERT INTO dept_departments")) {
      const row: Row = {
        id: nextId("dept"),
        club_id: p[0],
        name: p[1],
        code: p[2],
        head_id: p[3] ?? null,
        parent_id: p[4] ?? null,
        status: "active",
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (sql.startsWith("WITH RECURSIVE ancestors")) {
      // wouldCreateCycle(clubId=$1, startId=$2, targetId=$3):
      // walk the parent chain from $2; cycle iff $3 appears.
      const clubId = p[0];
      const startId = p[1];
      const targetId = p[2];
      const seen = new Set<string>();
      let cursor: unknown = startId;
      let found = false;
      while (typeof cursor === "string" && !seen.has(cursor)) {
        seen.add(cursor);
        if (cursor === targetId) {
          found = true;
          break;
        }
        const node = t.find(
          (r) => r.club_id === clubId && r.id === cursor,
        );
        cursor = node?.parent_id ?? null;
      }
      return this.ok(found ? [{ id: targetId }] : []);
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_departments WHERE club_id = $1 AND id = $2",
      )
    ) {
      return this.ok(
        t.filter((r) => r.club_id === p[0] && r.id === p[1]),
      );
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_departments WHERE club_id = $1 AND code = $2",
      )
    ) {
      return this.ok(
        t.filter((r) => r.club_id === p[0] && r.code === p[1]),
      );
    }

    if (
      sql.startsWith(
        "SELECT COUNT(*)::text AS count FROM dept_departments WHERE club_id = $1 AND parent_id = $2",
      )
    ) {
      const rows = t.filter(
        (r) =>
          r.club_id === p[0] &&
          r.parent_id === p[1] &&
          r.status === "active",
      );
      return this.ok([{ count: String(rows.length) }]);
    }

    if (sql.startsWith("SELECT d.* FROM dept_departments d WHERE")) {
      const filtered = this.applyListFilters(
        t.filter((r) => r.club_id === p[0]),
        sql,
        p,
        "d",
      );
      return this.ok(filtered);
    }

    if (
      sql.startsWith(
        "SELECT COUNT(*)::text AS count FROM dept_departments d WHERE",
      )
    ) {
      const filtered = this.applyListFilters(
        t.filter((r) => r.club_id === p[0]),
        sql,
        p,
        "d",
      );
      return this.ok([{ count: String(filtered.length) }]);
    }

    if (sql.startsWith("UPDATE dept_departments SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      this.applySet(row, sql, p);
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------ members --

  private members(sql: string, p: unknown[]) {
    const t = this.tables.dept_members;

    if (sql.startsWith("INSERT INTO dept_members")) {
      const row: Row = {
        id: nextId("member"),
        club_id: p[0],
        department_id: p[1],
        person_id: p[2],
        role_title: p[3] ?? null,
        status: "active",
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_members WHERE club_id = $1 AND id = $2",
      )
    ) {
      return this.ok(
        t.filter((r) => r.club_id === p[0] && r.id === p[1]),
      );
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_members WHERE club_id = $1 AND department_id = $2 AND person_id = $3 AND status = 'active'",
      )
    ) {
      return this.ok(
        t.filter(
          (r) =>
            r.club_id === p[0] &&
            r.department_id === p[1] &&
            r.person_id === p[2] &&
            r.status === "active",
        ),
      );
    }

    if (sql.startsWith("SELECT m.* FROM dept_members m WHERE")) {
      let filtered = t.filter((r) => r.club_id === p[0]);
      for (const m of sql.matchAll(/m\.(\w+) = \$(\d+)/g)) {
        filtered = filtered.filter(
          (r) => r[m[1]!] === p[Number(m[2]) - 1],
        );
      }
      // ORDER BY created_at DESC
      filtered.sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at)),
      );
      const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
      if (limitM) {
        const limit = Number(p[Number(limitM[1]) - 1]);
        const offset = Number(p[Number(limitM[2]) - 1]);
        filtered = filtered.slice(offset, offset + limit);
      }
      return this.ok(filtered);
    }

    if (
      sql.startsWith(
        "SELECT COUNT(*)::text AS count FROM dept_members m WHERE",
      )
    ) {
      const filtered = this.applyListFilters(
        t.filter((r) => r.club_id === p[0]),
        sql,
        p,
        "m",
      );
      return this.ok([{ count: String(filtered.length) }]);
    }

    if (sql.startsWith("UPDATE dept_members SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      this.applySet(row, sql, p);
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------ responsibilities --

  private responsibilities(sql: string, p: unknown[]) {
    const t = this.tables.dept_responsibilities;

    if (sql.startsWith("INSERT INTO dept_responsibilities")) {
      const row: Row = {
        id: nextId("resp"),
        club_id: p[0],
        department_id: p[1],
        title: p[2],
        description: p[3] ?? null,
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_responsibilities WHERE club_id = $1 AND id = $2",
      )
    ) {
      return this.ok(
        t.filter((r) => r.club_id === p[0] && r.id === p[1]),
      );
    }

    if (sql.startsWith("SELECT r.* FROM dept_responsibilities r WHERE")) {
      let filtered = t.filter((r) => r.club_id === p[0]);
      for (const m of sql.matchAll(/r\.(\w+) = \$(\d+)/g)) {
        filtered = filtered.filter(
          (r) => r[m[1]!] === p[Number(m[2]) - 1],
        );
      }
      const searchM = sql.match(/r\.title ILIKE \$(\d+)/);
      if (searchM) {
        const needle = String(p[Number(searchM[1]) - 1])
          .replaceAll("%", "")
          .toLowerCase();
        filtered = filtered.filter((r) =>
          String(r.title).toLowerCase().includes(needle),
        );
      }
      filtered.sort((a, b) =>
        String(a.title).localeCompare(String(b.title)),
      );
      const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
      if (limitM) {
        const limit = Number(p[Number(limitM[1]) - 1]);
        const offset = Number(p[Number(limitM[2]) - 1]);
        filtered = filtered.slice(offset, offset + limit);
      }
      return this.ok(filtered);
    }

    if (
      sql.startsWith(
        "SELECT COUNT(*)::text AS count FROM dept_responsibilities r WHERE",
      )
    ) {
      let filtered = t.filter((r) => r.club_id === p[0]);
      for (const m of sql.matchAll(/r\.(\w+) = \$(\d+)/g)) {
        filtered = filtered.filter(
          (r) => r[m[1]!] === p[Number(m[2]) - 1],
        );
      }
      return this.ok([{ count: String(filtered.length) }]);
    }

    if (sql.startsWith("UPDATE dept_responsibilities SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      this.applySet(row, sql, p);
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------ objectives --

  private objectives(sql: string, p: unknown[]) {
    const t = this.tables.dept_objectives;

    if (sql.startsWith("INSERT INTO dept_objectives")) {
      const row: Row = {
        id: nextId("obj"),
        club_id: p[0],
        department_id: p[1],
        title: p[2],
        due_on: p[3] ?? null,
        status: "open",
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_objectives WHERE club_id = $1 AND id = $2",
      )
    ) {
      return this.ok(
        t.filter((r) => r.club_id === p[0] && r.id === p[1]),
      );
    }

    const filterObjectives = (sqlText: string) => {
      let filtered = t.filter((r) => r.club_id === p[0]);
      for (const m of sqlText.matchAll(/o\.(\w+) = \$(\d+)/g)) {
        filtered = filtered.filter(
          (r) => r[m[1]!] === p[Number(m[2]) - 1],
        );
      }
      if (sqlText.includes("o.due_on IS NOT NULL")) {
        filtered = filtered.filter(
          (r) =>
            r.due_on != null &&
            String(r.due_on).slice(0, 10) < today() &&
            (r.status === "open" || r.status === "in_progress"),
        );
      }
      return filtered;
    };

    if (sql.startsWith("SELECT o.* FROM dept_objectives o WHERE")) {
      let filtered = filterObjectives(sql);
      filtered.sort((a, b) =>
        String(a.due_on ?? "9999").localeCompare(
          String(b.due_on ?? "9999"),
        ),
      );
      const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
      if (limitM) {
        const limit = Number(p[Number(limitM[1]) - 1]);
        const offset = Number(p[Number(limitM[2]) - 1]);
        filtered = filtered.slice(offset, offset + limit);
      }
      return this.ok(filtered);
    }

    if (
      sql.startsWith(
        "SELECT COUNT(*)::text AS count FROM dept_objectives o WHERE",
      )
    ) {
      const filtered = filterObjectives(sql);
      return this.ok([{ count: String(filtered.length) }]);
    }

    if (sql.startsWith("UPDATE dept_objectives SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      this.applySet(row, sql, p);
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------ cross-department requests --

  private requests(sql: string, p: unknown[]) {
    const t = this.tables.dept_cross_department_requests;

    if (sql.startsWith("INSERT INTO dept_cross_department_requests")) {
      const row: Row = {
        id: nextId("req"),
        club_id: p[0],
        from_department_id: p[1],
        to_department_id: p[2],
        title: p[3],
        due_on: p[4] ?? null,
        status: "open",
        created_at: now(),
        updated_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    if (
      sql.startsWith(
        "SELECT * FROM dept_cross_department_requests WHERE club_id = $1 AND id = $2",
      )
    ) {
      return this.ok(
        t.filter((r) => r.club_id === p[0] && r.id === p[1]),
      );
    }

    const filterRequests = (sqlText: string) => {
      let filtered = t.filter((r) => r.club_id === p[0]);
      for (const m of sqlText.matchAll(/c\.(\w+) = \$(\d+)/g)) {
        filtered = filtered.filter(
          (r) => r[m[1]!] === p[Number(m[2]) - 1],
        );
      }
      return filtered;
    };

    if (
      sql.startsWith(
        "SELECT c.* FROM dept_cross_department_requests c WHERE",
      )
    ) {
      const filtered = filterRequests(sql);
      filtered.sort((a, b) =>
        String(a.due_on ?? "9999").localeCompare(
          String(b.due_on ?? "9999"),
        ),
      );
      const limitM = sql.match(/LIMIT \$(\d+) OFFSET \$(\d+)/);
      if (limitM) {
        const limit = Number(p[Number(limitM[1]) - 1]);
        const offset = Number(p[Number(limitM[2]) - 1]);
        return this.ok(filtered.slice(offset, offset + limit));
      }
      return this.ok(filtered);
    }

    if (
      sql.startsWith(
        "SELECT COUNT(*)::text AS count FROM dept_cross_department_requests c WHERE",
      )
    ) {
      const filtered = filterRequests(sql);
      return this.ok([{ count: String(filtered.length) }]);
    }

    if (sql.startsWith("UPDATE dept_cross_department_requests SET")) {
      const row = t.find((r) => r.club_id === p[0] && r.id === p[1]);
      if (!row) return this.ok([], 0);
      this.applySet(row, sql, p);
      return this.ok([row]);
    }

    return null;
  }

  // ------------------------------------------------ misc --

  private referenceData(sql: string, p: unknown[]) {
    const t = this.tables.dept_reference_data;

    if (sql.startsWith("SELECT key FROM dept_reference_data")) {
      return this.ok(
        t.filter(
          (r) => r.domain === p[0] && r.key === p[1] && r.active,
        ),
      );
    }

    return null;
  }

  private audit(sql: string) {
    if (sql.startsWith("INSERT INTO dept_audit_logs")) {
      this.tables.dept_audit_logs.push({
        id: nextId("audit"),
        created_at: now(),
      });
      return this.ok([], 1);
    }
    return null;
  }

  private outbox(sql: string, p: unknown[]) {
    const t = this.tables.dept_event_outbox;

    if (sql.startsWith("INSERT INTO dept_event_outbox")) {
      const row: Row = {
        id: nextId("outbox"),
        club_id: p[0],
        event_type: p[1],
        payload: typeof p[2] === "string" ? JSON.parse(p[2]) : p[2],
        status: "pending",
        attempts: 0,
        published_at: null,
        created_at: now(),
      };
      t.push(row);
      return this.ok([row]);
    }

    return null;
  }
}
