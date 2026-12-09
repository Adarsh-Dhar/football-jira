export type SortDirection = "asc" | "desc";

export interface SortInput {
  field: string;
  direction: SortDirection;
}

export function normalizeSort(
  field: string | undefined,
  direction: string | undefined,
  allowedFields: readonly string[],
  defaultField: string,
): SortInput {
  const selectedField = field ?? defaultField;

  if (!allowedFields.includes(selectedField)) {
    throw new Error("Unsupported sort field");
  }

  const selectedDirection =
    (direction ?? "asc").toLowerCase();

  if (
    selectedDirection !== "asc" &&
    selectedDirection !== "desc"
  ) {
    throw new Error("Sort direction must be asc or desc");
  }

  return {
    field: selectedField,
    direction: selectedDirection,
  };
}
