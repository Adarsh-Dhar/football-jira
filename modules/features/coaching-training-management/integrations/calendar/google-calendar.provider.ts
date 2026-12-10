import type {
  CalendarProvider,
  CalendarProviderHealth,
  CalendarSessionEvent,
} from "./session-calendar.provider.ts";

/**
 * Google Calendar provider for session scheduling.
 *
 * Requires a service-account credential (JSON) supplied via
 * GOOGLE_SERVICE_ACCOUNT_JSON and an optional
 * GOOGLE_CALENDAR_ID. Implemented against the Calendar v3
 * events endpoint; kept deliberately small - extend with
 * pagination/update semantics when the sync job needs them.
 */
export class GoogleCalendarProvider implements CalendarProvider {
  readonly name = "google";

  constructor(
    private readonly config: {
      serviceAccountJson?: string;
      calendarId?: string;
      fetchImpl?: typeof fetch;
      accessToken?: string;
    } = {},
  ) {}

  private calendarId(): string {
    return encodeURIComponent(this.config.calendarId ?? "primary");
  }

  private async token(): Promise<string> {
    if (this.config.accessToken) {
      return this.config.accessToken;
    }
    // Service-account OAuth is delegated to the shared
    // academy common/google-service-account helper in
    // production wiring; without it the provider reports
    // degraded rather than failing session flows.
    throw new Error(
      "GoogleCalendarProvider requires an access token or service account wiring",
    );
  }

  async upsertSession(event: CalendarSessionEvent) {
    const token = await this.token();
    const fetchImpl = this.config.fetchImpl ?? fetch;

    const response = await fetchImpl(
      `https://www.googleapis.com/calendar/v3/calendars/${this.calendarId()}/events`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          id: event.externalId,
          summary: event.title,
          description: event.description,
          location: event.location,
          start: { dateTime: event.start, timeZone: event.timeZone },
          end: event.end
            ? { dateTime: event.end, timeZone: event.timeZone }
            : undefined,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(
        `Google Calendar upsert failed: ${response.status}`,
      );
    }

    const body = (await response.json()) as { id?: string };
    return { externalEventId: body.id ?? event.externalId };
  }

  async removeSession(externalId: string): Promise<void> {
    const token = await this.token();
    const fetchImpl = this.config.fetchImpl ?? fetch;

    const response = await fetchImpl(
      `https://www.googleapis.com/calendar/v3/calendars/${this.calendarId()}/events/${encodeURIComponent(externalId)}`,
      {
        method: "DELETE",
        headers: { authorization: `Bearer ${token}` },
      },
    );

    if (!response.ok && response.status !== 404) {
      throw new Error(
        `Google Calendar delete failed: ${response.status}`,
      );
    }
  }

  async health(): Promise<CalendarProviderHealth> {
    try {
      await this.token();
      return { provider: this.name, status: "healthy" };
    } catch (error) {
      return {
        provider: this.name,
        status: "degraded",
        detail: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
