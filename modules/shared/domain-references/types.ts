// Structural SqlClient so callers from any module can be passed in
// without this shared file importing from a feature module. Identical
// in shape to shared/eligibility/sql-client.ts.
export interface SqlClient {
  query<TRow = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: TRow[] }>;
}
