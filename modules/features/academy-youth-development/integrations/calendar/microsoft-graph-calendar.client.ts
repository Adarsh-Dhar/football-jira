import {
  MicrosoftClientCredentialsTokenProvider,
} from "../common/microsoft-oauth.ts";

import { requestJson } from "../common/http-client.ts";

import type {
  AcademyCalendarEvent,
} from "./google-calendar.client.ts";

export class MicrosoftGraphCalendarClient {
  constructor(
    private readonly config: {
      tokenProvider: MicrosoftClientCredentialsTokenProvider;
      userId: string;
    },
  ) {
    if (!config.userId) {
      throw new Error(
        "Microsoft Graph calendar userId is required",
      );
    }
  }

  async createEvent(
    input: AcademyCalendarEvent,
  ): Promise<{
    id: string;
    webLink?: string;
    subject: string;
  }> {
    const token =
      await this.config.tokenProvider.getAccessToken();

    const user = encodeURIComponent(
      this.config.userId,
    );

    return requestJson(
      `https://graph.microsoft.com/v1.0/users/${user}/calendar/events`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          subject: input.summary,

          body: input.description
            ? {
                contentType: "text",
                content: input.description,
              }
            : undefined,

          start: {
            dateTime: input.start,
            timeZone: input.timeZone ?? "UTC",
          },

          end: {
            dateTime: input.end,
            timeZone: input.timeZone ?? "UTC",
          },

          location: input.location
            ? {
                displayName: input.location,
              }
            : undefined,

          attendees: input.attendees?.map(
            (attendee) => ({
              emailAddress: {
                address: attendee.email,
                name:
                  attendee.displayName ??
                  attendee.email,
              },
              type: "required",
            }),
          ),
        }),
      },
      {
        provider: "Microsoft Graph Calendar",
      },
    );
  }
}
