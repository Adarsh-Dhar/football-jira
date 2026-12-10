import { commsError } from "./error-factory.ts";
import { COMMS_ERROR_CODES } from "./error-codes.ts";

export function messageThreadsNotFound(message_threadsId: string) {
  return commsError({
    code: COMMS_ERROR_CODES.MESSAGE_THREADS_NOT_FOUND,
    details: { message_threadsId },
  });
}

export function messageThreadsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return commsError({
    code: COMMS_ERROR_CODES.MESSAGE_THREADS_INVALID_TRANSITION,
    details,
  });
}
