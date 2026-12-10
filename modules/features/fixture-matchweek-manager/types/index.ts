/** Shared domain types for the fixture-matchweek-manager module. */

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginatedMeta;
}
