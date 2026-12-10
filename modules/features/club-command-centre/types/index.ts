/**
 * Shared types used across club-command-centre
 * services and repositories.
 */

export interface PageQuery {
  page?: number;
  pageSize?: number;
}

export interface PageMeta {
  total: number;
  page: number;
  pageSize: number;
}

export interface PageResult<T> {
  data: T[];
  meta: PageMeta;
}

export function pageMeta(
  total: number,
  page: number,
  pageSize: number,
): PageMeta {
  return { total, page, pageSize };
}
