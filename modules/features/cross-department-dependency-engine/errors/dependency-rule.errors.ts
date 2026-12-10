import { dependencyEngineError } from "./error-factory.ts";
import { DEPENDENCY_ENGINE_ERROR_CODES } from "./error-codes.ts";

export function dependencyRuleNotFound(ruleId: string) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_NOT_FOUND,
    details: { ruleId },
  });
}

export function dependencyRuleInvalidTransition(
  details?: Record<string, unknown>,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_INVALID_TRANSITION,
    details,
  });
}

export function dependencyRuleUnknownEventType(
  eventTypeId: string,
) {
  return dependencyEngineError({
    code: DEPENDENCY_ENGINE_ERROR_CODES.DEPENDENCY_RULE_UNKNOWN_EVENT_TYPE,
    details: { eventTypeId },
  });
}
