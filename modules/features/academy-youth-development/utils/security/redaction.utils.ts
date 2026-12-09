const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|authorization|cookie|api.?key|private.?key|access.?key|refresh.?token)/i;

const MAX_DEPTH = 10;

export function redactSensitiveData(
  value: unknown,
  depth = 0,
  seen = new WeakSet<object>(),
): unknown {
  if (depth > MAX_DEPTH) return "[MAX_DEPTH]";

  if (
    value === null ||
    typeof value !== "object"
  ) {
    return value;
  }

  if (Buffer.isBuffer(value)) {
    return "[BUFFER]";
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (seen.has(value)) return "[CIRCULAR]";

  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) =>
      redactSensitiveData(item, depth + 1, seen),
    );
  }

  const output: Record<string, unknown> = {};

  for (const [key, item] of Object.entries(value)) {
    output[key] = SENSITIVE_KEY_PATTERN.test(key)
      ? "[REDACTED]"
      : redactSensitiveData(item, depth + 1, seen);
  }

  return output;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");

  if (!local || !domain) return "[REDACTED]";

  return `${local.slice(0, 1)}***@${domain}`;
}
