export function pick<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;

  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key];
    }
  }

  return result;
}

export function omit<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Omit<T, K> {
  const result = { ...source } as Record<PropertyKey, unknown>;

  for (const key of keys) {
    delete result[key as PropertyKey];
  }

  return result as Omit<T, K>;
}

export function removeUndefined<T extends object>(
  source: T,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(source).filter(
      ([, value]) => value !== undefined,
    ),
  ) as Partial<T>;
}

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return (
    prototype === Object.prototype ||
    prototype === null
  );
}
