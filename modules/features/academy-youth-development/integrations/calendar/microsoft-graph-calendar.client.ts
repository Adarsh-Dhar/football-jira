import {
  MicrosoftClientCredentialsTokenProvider,
} from "../common/microsoft-oauth.ts";

import { requestJson } from "../common/http-client.ts";

import type { HealthCheckResult } from "../common/provider-port.ts";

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

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();
    try {
      const token =
        await this.config.tokenProvider.getAccessToken();
      const user = encodeURIComponent(this.config.userId);
      await requestJson(
        `https://graph.microsoft.com/v1.0/users/${user}/events?$top=1&$select=id`,
        {
          headers: {
            authorization: `Bearer ${token}`,
            accept: "application/json",
          },
        },
        {
          provider: "Microsoft Graph Calendar",
          timeoutMs: 5_000,
          retries: 0,
        },
      );
      return {
        provider: "microsoft-calendar",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "microsoft-calendar",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}
