/**
 * Driver-neutral query surface. Structurally identical to the
 * SqlClient / TransactionalClient interfaces declared inside each
 * module (e.g. academy-youth-development/database), so the pg
 * adapter can be handed straight to configureDatabase().
 */
export type Row = Record<string, unknown>;

export interface QueryResult<TRow = Row> {
  rows: TRow[];
  rowCount: number;
}

export interface SqlClient {
  query<TRow = Row>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<TRow>>;
}

export interface TransactionalClient extends SqlClient {
  transaction<T>(fn: (tx: SqlClient) => Promise<T>): Promise<T>;
}
