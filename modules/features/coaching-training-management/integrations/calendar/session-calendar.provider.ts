/**
 * Calendar provider port for session scheduling. Implemented
 * by concrete providers (google-calendar, microsoft-graph,
 * none) selected through createCalendarProvider(). Services
 * treat the provider as optional: when unconfigured a no-op
 * provider is returned so session flows never fail on
 * integration absence.
 */
export interface CalendarSessionEvent {
  /** Stable external id (coach session id). */
  externalId: string;
  title: string;
  /** ISO-8601 date or datetime. */
  start: string;
  end?: string;
  timeZone?: string;
  location?: string;
  description?: string;
}

export interface CalendarProviderHealth {
  provider: string;
  status: "healthy" | "degraded" | "unconfigured";
  detail?: string;
}

export interface CalendarProvider {
  readonly name: string;

  upsertSession(event: CalendarSessionEvent): Promise<{
    externalEventId: string;
  }>;

  removeSession(externalId: string): Promise<void>;

  health(): Promise<CalendarProviderHealth>;
}
