// Validation for automation rule definitions.
//
// Rules are stored as JSON text, so anything that is not a JSON
// object - or an object naming an action type outside the
// registered allowlist - must be rejected at write time instead of
// being silently coerced to an empty rule by the engine.
import { AUTOMATION_ACTION_TYPES } from "./action-handlers.ts";
import { invalidInput } from "../errors/index.ts";

export interface RuleActionParamSpec {
  /** Params that must be present as non-empty strings. */
  required: string[];
  /** Known optional params and the primitive type they must have. */
  optional: Record<string, "string" | "number" | "boolean">;
}

/**
 * Per-action parameter contract. Params may also contain "$.path"
 * references into the triggering event; those are always strings in
 * the stored definition and are resolved at execution time.
 */
export const ACTION_PARAM_SPECS: Record<string, RuleActionParamSpec> = {
  create_task: {
    required: ["title"],
    optional: {
      description: "string",
      priority: "string",
      assigneeUserId: "string",
      dueOn: "string",
    },
  },
  send_notification: {
    required: ["title"],
    optional: {
      recipientUserId: "string",
      type: "string",
      body: "string",
      link: "string",
      channel: "string",
    },
  },
  request_approval: {
    required: ["title"],
    optional: {
      description: "string",
    },
  },
};

const ALLOWED_ACTION_TYPES = new Set<string>(AUTOMATION_ACTION_TYPES);

const DEFINITION_KEYS = new Set(["conditions", "action", "requiresApproval"]);

// trigger_event syntax: "*", a dot-separated event name, a "prefix.*"
// or "prefix." wildcard, or "*" alone. No whitespace allowed.
const TRIGGER_EVENT_PATTERN = /^[A-Za-z0-9_~*-]+(\.[A-Za-z0-9_~*-]+)*\.?$/;

export function isValidTriggerEvent(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 200 || /\s/.test(trimmed)) return false;
  return TRIGGER_EVENT_PATTERN.test(trimmed);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateActionParams(
  actionType: string,
  params: unknown,
): void {
  if (params === undefined || params === null) return;
  if (!isPlainObject(params)) {
    throw invalidInput(
      `Action '${actionType}' params must be a JSON object`,
    );
  }
  const spec = ACTION_PARAM_SPECS[actionType];
  if (!spec) return; // unreachable: type already allowlist-checked
  for (const key of spec.required) {
    const value = params[key];
    if (typeof value !== "string" || value.trim() === "") {
      throw invalidInput(
        `Action '${actionType}' requires a non-empty string param '${key}'`,
      );
    }
  }
  for (const [key, expected] of Object.entries(spec.optional)) {
    const value = params[key];
    if (value === undefined || value === null) continue;
    if (typeof value !== expected) {
      throw invalidInput(
        `Action '${actionType}' param '${key}' must be a ${expected}`,
      );
    }
  }
}

/**
 * Parse and validate a rule definition JSON string. Returns the
 * parsed definition, or undefined when no definition was supplied.
 * Throws a validation error for malformed JSON, non-object payloads,
 * unknown top-level keys, unregistered action types or invalid
 * action params.
 */
export function parseAndValidateDefinition(
  raw: string | null | undefined,
): Record<string, unknown> | undefined {
  if (raw === null || raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw invalidInput("Rule definition must be valid JSON");
  }
  if (!isPlainObject(parsed)) {
    throw invalidInput("Rule definition must be a JSON object");
  }

  for (const key of Object.keys(parsed)) {
    if (!DEFINITION_KEYS.has(key)) {
      throw invalidInput(`Unknown rule definition key '${key}'`);
    }
  }

  if (parsed.conditions !== undefined && !isPlainObject(parsed.conditions)) {
    throw invalidInput("Rule definition 'conditions' must be an object");
  }
  if (
    parsed.requiresApproval !== undefined &&
    typeof parsed.requiresApproval !== "boolean"
  ) {
    throw invalidInput("Rule definition 'requiresApproval' must be a boolean");
  }

  if (parsed.action !== undefined) {
    if (!isPlainObject(parsed.action)) {
      throw invalidInput("Rule definition 'action' must be an object");
    }
    const actionType = parsed.action.type;
    if (typeof actionType !== "string" || actionType.trim() === "") {
      throw invalidInput("Rule definition 'action.type' is required");
    }
    if (!ALLOWED_ACTION_TYPES.has(actionType)) {
      throw invalidInput(
        `Unsupported automation action type '${actionType}'. ` +
          `Supported types: ${[...ALLOWED_ACTION_TYPES].join(", ")}`,
      );
    }
    validateActionParams(actionType, parsed.action.params);
  }

  return parsed;
}

/**
 * Validate the effective stored values of a rule. Used on writes
 * and before a rule is approved or enabled, so malformed legacy
 * rows cannot be promoted into the live engine.
 */
export function assertRuleDefinitionValid(input: {
  triggerEvent?: string | null;
  definition?: string | null;
}): void {
  if (
    input.triggerEvent !== undefined &&
    input.triggerEvent !== null &&
    !isValidTriggerEvent(input.triggerEvent)
  ) {
    throw invalidInput(
      `Invalid trigger event '${input.triggerEvent}'. Use '*', an event name like 'fin.invoice.paid', or a wildcard like 'squad.*'`,
    );
  }
  parseAndValidateDefinition(input.definition);
}
