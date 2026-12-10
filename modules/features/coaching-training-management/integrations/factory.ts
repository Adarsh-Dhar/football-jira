import { env } from "../config/env.ts";
import type { CalendarProvider } from "./calendar/session-calendar.provider.ts";
import { NoopCalendarProvider } from "./calendar/noop-calendar.provider.ts";
import { GoogleCalendarProvider } from "./calendar/google-calendar.provider.ts";

/**
 * Selects the calendar provider from CALENDAR_PROVIDER.
 * Defaults to the no-op provider so the module works without
 * calendar credentials.
 */
export function createCalendarProvider(
  overrides: {
    accessToken?: string;
    fetchImpl?: typeof fetch;
  } = {},
): CalendarProvider {
  const name = (env().CALENDAR_PROVIDER ?? "none").toLowerCase();

  switch (name) {
    case "google":
    case "google-calendar":
      return new GoogleCalendarProvider({
        calendarId: env().GOOGLE_CALENDAR_ID,
        accessToken: overrides.accessToken,
        fetchImpl: overrides.fetchImpl,
      });
    case "none":
    default:
      return new NoopCalendarProvider();
  }
}
