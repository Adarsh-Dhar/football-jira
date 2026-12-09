export function unique<T>(
  values: readonly T[],
): T[] {
  return [...new Set(values)];
}

export function chunk<T>(
  values: readonly T[],
  chunkSize: number,
): T[][] {
  if (
    !Number.isInteger(chunkSize) ||
    chunkSize < 1
  ) {
    throw new Error("chunkSize must be a positive integer");
  }

  const chunks: T[][] = [];

  for (let index = 0; index < values.length; index += chunkSize) {
    chunks.push(values.slice(index, index + chunkSize));
  }

  return chunks;
}

export function groupBy<T, K extends string | number>(
  values: readonly T[],
  keySelector: (value: T) => K,
): Map<K, T[]> {
  const groups = new Map<K, T[]>();

  for (const value of values) {
    const key = keySelector(value);
    const group = groups.get(key) ?? [];

    group.push(value);
    groups.set(key, group);
  }

  return groups;
}

export function compact<T>(
  values: readonly (T | null | undefined | false)[],
): T[] {
  return values.filter(
    (value): value is T =>
      value !== null &&
      value !== undefined &&
      value !== false,
  );
}
