// Structural SqlClient so callers from any module (all of which
// declare structurally identical clients) can be passed in without
// this shared file importing from a feature module.
export interface SqlClient {
  query<TRow = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: TRow[] }>;
}
