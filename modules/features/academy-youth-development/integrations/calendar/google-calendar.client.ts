import {
  GoogleServiceAccountTokenProvider,
} from "../common/google-service-account.ts";

import { requestJson } from "../common/http-client.ts";

export interface CalendarAttendee {
  email: string;
  displayName?: string;
}

export interface AcademyCalendarEvent {
  summary: string;
  start: string;
  end: string;
  timeZone?: string;
  description?: string;
  location?: string;
  attendees?: CalendarAttendee[];
}

export class GoogleCalendarClient {
  constructor(
    private readonly config: {
      tokenProvider: GoogleServiceAccountTokenProvider;
      calendarId?: string;
    },
  ) {}

  async createEvent(
    input: AcademyCalendarEvent,
  ): Promise<{
    id: string;
    htmlLink?: string;
    status: string;
  }> {
    const token =
      await this.config.tokenProvider.getAccessToken();

    const calendarId = encodeURIComponent(
      this.config.calendarId ?? "primary",
    );

    const url = new URL(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
    );

    url.searchParams.set("sendUpdates", "all");

    return requestJson(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        summary: input.summary,
        description: input.description,
        location: input.location,
        start: {
          dateTime: input.start,
          timeZone: input.timeZone ?? "UTC",
        },
        end: {
          dateTime: input.end,
          timeZone: input.timeZone ?? "UTC",
        },
        attendees: input.attendees?.map((attendee) => ({
          email: attendee.email,
          displayName: attendee.displayName,
        })),
      }),
    }, {
      provider: "Google Calendar",
    });
  }
}
