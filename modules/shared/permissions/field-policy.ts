// Field-level confidentiality policy.
//
// Domain modules register which record fields are sensitive and
// which permission unlocks them. Serialisers call
// filterConfidentialFields() so clinical, safeguarding, welfare,
// financial and employment data never leaves the backend for a
// principal that lacks the matching restricted read permission.
//
// Registration is per-domain and opt-in: a field that is not
// registered is treated as ordinary resource data governed by the
// resource's own read permission.
import type { ConfidentialClass } from "./actions.ts";
import { restrictedFieldPermission } from "./actions.ts";
import { hasPermission } from "./matcher.ts";

export interface SensitiveFieldRule {
  /** JSON field name on the serialised record. */
  field: string;
  /** Confidential class; determines the required permission. */
  cls: ConfidentialClass;
}

const registry = new Map<string, SensitiveFieldRule[]>();

/**
 * Register sensitive fields for a permission domain, e.g.
 * registerSensitiveFields("medical", [
 *   { field: "diagnosis", cls: "clinical" },
 *   { field: "caseNotes", cls: "welfare" },
 * ]).
 */
export function registerSensitiveFields(
  domain: string,
  rules: readonly SensitiveFieldRule[],
): void {
  registry.set(domain, [...(registry.get(domain) ?? []), ...rules]);
}

export function sensitiveFieldsFor(
  domain: string,
): readonly SensitiveFieldRule[] {
  return registry.get(domain) ?? [];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Return a copy of `record` with confidential fields removed for
 * principals lacking the required restricted read permission.
 * Arrays of records are filtered element-wise. Non-plain values
 * pass through untouched.
 */
export function filterConfidentialFields<T>(
  domain: string,
  record: T,
  permissions: readonly string[] | null | undefined,
): T {
  const rules = registry.get(domain);
  if (!rules?.length) {
    return record;
  }

  const filter = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(filter);
    }
    if (!isPlainObject(value)) {
      return value;
    }
    const out: Record<string, unknown> = {};
    for (const [key, fieldValue] of Object.entries(value)) {
      const rule = rules.find((r) => r.field === key);
      if (
        rule &&
        !hasPermission(
          permissions,
          restrictedFieldPermission(domain, rule.cls),
        )
      ) {
        continue; // drop the field entirely - never leak its existence
      }
      out[key] = filter(fieldValue);
    }
    return out;
  };

  return filter(record) as T;
}
