import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function widgetNotFound(widgetId: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.WIDGET_NOT_FOUND,
    details: { widgetId },
  });
}

export function invalidWidgetTransition(from: string, to?: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.WIDGET_INVALID_TRANSITION,
    message: to
      ? `Cannot transition widget from '${from}' to '${to}'`
      : `Cannot update a widget in status '${from}'`,
    details: { from, to },
  });
}

export function invalidWidgetConfig(message: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.WIDGET_INVALID_CONFIG,
    message,
  });
}
