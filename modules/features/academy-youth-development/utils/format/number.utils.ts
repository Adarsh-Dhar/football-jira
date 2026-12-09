export function toFiniteNumber(
  value: unknown,
  fieldName = "value",
): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : NaN;

  if (!Number.isFinite(parsed)) {
    throw new Error(`${fieldName} must be a finite number`);
  }

  return parsed;
}

export function clamp(
  value: number,
  minimum: number,
  maximum: number,
): number {
  if (minimum > maximum) {
    throw new Error("minimum cannot exceed maximum");
  }

  return Math.min(maximum, Math.max(minimum, value));
}

export function roundTo(
  value: number,
  decimalPlaces = 2,
): number {
  if (
    !Number.isInteger(decimalPlaces) ||
    decimalPlaces < 0 ||
    decimalPlaces > 12
  ) {
    throw new Error("decimalPlaces must be between 0 and 12");
  }

  const multiplier = 10 ** decimalPlaces;

  return Math.round(
    (value + Number.EPSILON) * multiplier,
  ) / multiplier;
}

export function calculatePercentage(
  part: number,
  total: number,
  decimalPlaces = 1,
): number {
  if (total === 0) return 0;

  return roundTo((part / total) * 100, decimalPlaces);
}
