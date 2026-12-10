/** Shared domain types for the squad-player-coordination module. */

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
