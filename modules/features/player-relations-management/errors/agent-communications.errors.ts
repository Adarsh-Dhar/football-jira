import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function agentCommunicationsNotFound(agent_communicationsId: string) {
  return relError({
    code: REL_ERROR_CODES.AGENT_COMMUNICATIONS_NOT_FOUND,
    details: { agent_communicationsId },
  });
}
