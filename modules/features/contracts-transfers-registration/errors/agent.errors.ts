import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function agentNotFound(agentId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.AGENT_NOT_FOUND,
    details: { agentId },
  });
}
