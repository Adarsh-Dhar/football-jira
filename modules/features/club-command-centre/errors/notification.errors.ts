import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function notificationNotFound(notificationId: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.NOTIFICATION_NOT_FOUND,
    details: { notificationId },
  });
}

export function invalidNotificationTransition(
  from: string,
  to?: string,
) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.NOTIFICATION_INVALID_TRANSITION,
    message: to
      ? `Cannot transition notification from '${from}' to '${to}'`
      : `Cannot update a notification in status '${from}'`,
    details: { from, to },
  });
}
