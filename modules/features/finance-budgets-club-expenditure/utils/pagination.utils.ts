/**
 * Standard list-response envelope shared by every service:
 * `{ data, meta: { total, page, limit } }`.
 */
export function paginatedResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): { data: T[]; meta: { total: number; page: number; limit: number } } {
  return {
    data,
    meta: { total, page, limit },
  };
}
