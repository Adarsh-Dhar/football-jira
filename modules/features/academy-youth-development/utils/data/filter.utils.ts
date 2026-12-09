export type FilterOperator =
  | "eq"
  | "neq"
  | "in"
  | "contains"
  | "gte"
  | "lte";

export interface FilterDefinition {
  field: string;
  operator: FilterOperator;
  value: string | number | boolean | string[];
}

export function createFilter(
  field: string,
  operator: FilterOperator,
  value: FilterDefinition["value"],
  allowedFields: readonly string[],
): FilterDefinition {
  if (!allowedFields.includes(field)) {
    throw new Error(`Filtering by ${field} is not allowed`);
  }

  if (operator === "in" && !Array.isArray(value)) {
    throw new Error("The in operator requires an array");
  }

  return { field, operator, value };
}
