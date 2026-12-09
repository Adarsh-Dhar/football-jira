export interface PaginationInput {
  page?: number;
  limit?: number;
}

export interface PaginationResult {
  page: number;
  limit: number;
  offset: number;
}

export function normalizePagination(
  input: PaginationInput,
  maximumLimit = 100,
): PaginationResult {
  const page = input.page ?? 1;
  const limit = input.limit ?? 20;

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("page must be a positive integer");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > maximumLimit
  ) {
    throw new Error(
      `limit must be between 1 and ${maximumLimit}`,
    );
  }

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function paginationMetadata(
  total: number,
  page: number,
  limit: number,
) {
  const totalPages = Math.ceil(total / limit);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
