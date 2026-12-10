import type {
  CalendarProvider,
  CalendarProviderHealth,
  CalendarSessionEvent,
} from "./session-calendar.provider.ts";

/**
 * No-op provider used when CALENDAR_PROVIDER is unset or
 * "none". Keeps session services working without calendar
 * credentials; health reports unconfigured.
 */
export class NoopCalendarProvider implements CalendarProvider {
  readonly name = "none";

  async upsertSession(event: CalendarSessionEvent) {
    return { externalEventId: `noop:${event.externalId}` };
  }

  async removeSession(_externalId: string): Promise<void> {
    // nothing to remove
  }

  async health(): Promise<CalendarProviderHealth> {
    return { provider: this.name, status: "unconfigured" };
  }
}
