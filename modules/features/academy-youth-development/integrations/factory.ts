import {
  optionalEnv,
  boolEnv,
} from "./common/env.ts";

import {
  GoogleServiceAccountTokenProvider,
} from "./common/google-service-account.ts";

import {
  MicrosoftClientCredentialsTokenProvider,
} from "./common/microsoft-oauth.ts";

import {
  AtlassianClient,
} from "./atlassian/atlassian.client.ts";

import {
  PostmarkEmailClient,
} from "./communications/email/postmark.client.ts";

import {
  TwilioMessagingClient,
} from "./communications/messaging/twilio.client.ts";

import {
  FirebaseCloudMessagingClient,
} from "./communications/push/fcm.client.ts";

import {
  GoogleCalendarClient,
} from "./calendar/google-calendar.client.ts";

import {
  MicrosoftGraphCalendarClient,
} from "./calendar/microsoft-graph-calendar.client.ts";

import {
  S3StorageClient,
} from "./documents/storage/s3-storage.client.ts";

import {
  DocuSignClient,
} from "./documents/esignature/docusign.client.ts";

import {
  SportmonksFootballClient,
} from "./football/sportmonks.client.ts";

import {
  VeoClient,
} from "./performance/veo.client.ts";

import {
  StripePaymentsClient,
} from "./finance/stripe.client.ts";

import {
  GoogleMapsRoutesClient,
} from "./travel/google-maps.client.ts";

function allSet(...names: string[]): boolean {
  return names.every(
    (name) => Boolean(optionalEnv(name)),
  );
}

/**
 * Creates only integrations whose required
 * configuration is present.
 *
 * This is not a secrets manager.
 *
 * For a multi-club SaaS setup, load tenant-specific
 * credentials from an encrypted credential store
 * instead of relying on process-wide environment variables.
 */
export function createAcademyIntegrations() {
  const googleEmail = optionalEnv(
    "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  );

  const googleKey = optionalEnv(
    "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY",
  );

  const googleCalendarToken =
    googleEmail && googleKey
      ? new GoogleServiceAccountTokenProvider(
          {
            clientEmail: googleEmail,
            privateKey: googleKey,
            subject: optionalEnv(
              "GOOGLE_SERVICE_ACCOUNT_SUBJECT",
            ),
          },
          [
            "https://www.googleapis.com/auth/calendar.events",
          ],
        )
      : undefined;

  const googlePushToken =
    googleEmail && googleKey
      ? new GoogleServiceAccountTokenProvider(
          {
            clientEmail: googleEmail,
            privateKey: googleKey,
          },
          [
            "https://www.googleapis.com/auth/firebase.messaging",
          ],
        )
      : undefined;

  const microsoftToken = allSet(
    "MICROSOFT_TENANT_ID",
    "MICROSOFT_CLIENT_ID",
    "MICROSOFT_CLIENT_SECRET",
  )
    ? new MicrosoftClientCredentialsTokenProvider({
        tenantId: optionalEnv(
          "MICROSOFT_TENANT_ID",
        )!,

        clientId: optionalEnv(
          "MICROSOFT_CLIENT_ID",
        )!,

        clientSecret: optionalEnv(
          "MICROSOFT_CLIENT_SECRET",
        )!,
      })
    : undefined;

  return {
    atlassian: allSet(
      "ATLASSIAN_CLOUD_ID",
      "ATLASSIAN_ACCESS_TOKEN",
    )
      ? new AtlassianClient({
          cloudId: optionalEnv(
            "ATLASSIAN_CLOUD_ID",
          )!,

          accessToken: optionalEnv(
            "ATLASSIAN_ACCESS_TOKEN",
          )!,
        })
      : undefined,

    email: allSet(
      "POSTMARK_SERVER_TOKEN",
      "POSTMARK_FROM_EMAIL",
    )
      ? new PostmarkEmailClient({
          serverToken: optionalEnv(
            "POSTMARK_SERVER_TOKEN",
          )!,

          fromEmail: optionalEnv(
            "POSTMARK_FROM_EMAIL",
          )!,

          messageStream: optionalEnv(
            "POSTMARK_MESSAGE_STREAM",
          ),
        })
      : undefined,

    messaging: allSet(
      "TWILIO_ACCOUNT_SID",
      "TWILIO_AUTH_TOKEN",
      "TWILIO_FROM_NUMBER",
    )
      ? new TwilioMessagingClient({
          accountSid: optionalEnv(
            "TWILIO_ACCOUNT_SID",
          )!,

          authToken: optionalEnv(
            "TWILIO_AUTH_TOKEN",
          )!,

          smsFrom: optionalEnv(
            "TWILIO_FROM_NUMBER",
          )!,

          whatsappFrom: optionalEnv(
            "TWILIO_WHATSAPP_FROM",
          ),
        })
      : undefined,

    push:
      googlePushToken &&
      optionalEnv("FIREBASE_PROJECT_ID")
        ? new FirebaseCloudMessagingClient({
            projectId: optionalEnv(
              "FIREBASE_PROJECT_ID",
            )!,

            tokenProvider: googlePushToken,
          })
        : undefined,

    googleCalendar: googleCalendarToken
      ? new GoogleCalendarClient({
          tokenProvider: googleCalendarToken,
          calendarId: optionalEnv(
            "GOOGLE_CALENDAR_ID",
          ),
        })
      : undefined,

    microsoftCalendar:
      microsoftToken &&
      optionalEnv("MICROSOFT_CALENDAR_USER_ID")
        ? new MicrosoftGraphCalendarClient({
            tokenProvider: microsoftToken,

            userId: optionalEnv(
              "MICROSOFT_CALENDAR_USER_ID",
            )!,
          })
        : undefined,

    storage: allSet(
      "AWS_REGION",
      "AWS_S3_BUCKET",
    )
      ? new S3StorageClient({
          region: optionalEnv("AWS_REGION")!,
          bucket: optionalEnv("AWS_S3_BUCKET")!,

          endpoint: optionalEnv(
            "AWS_S3_ENDPOINT",
          ),

          forcePathStyle: boolEnv(
            "AWS_S3_FORCE_PATH_STYLE",
          ),

          accessKeyId: optionalEnv(
            "AWS_ACCESS_KEY_ID",
          ),

          secretAccessKey: optionalEnv(
            "AWS_SECRET_ACCESS_KEY",
          ),

          sessionToken: optionalEnv(
            "AWS_SESSION_TOKEN",
          ),
        })
      : undefined,

    eSignature: allSet(
      "DOCUSIGN_BASE_URI",
      "DOCUSIGN_ACCOUNT_ID",
      "DOCUSIGN_ACCESS_TOKEN",
    )
      ? new DocuSignClient({
          baseUri: optionalEnv(
            "DOCUSIGN_BASE_URI",
          )!,

          accountId: optionalEnv(
            "DOCUSIGN_ACCOUNT_ID",
          )!,

          accessToken: optionalEnv(
            "DOCUSIGN_ACCESS_TOKEN",
          )!,
        })
      : undefined,

    footballData: optionalEnv(
      "SPORTMONKS_API_TOKEN",
    )
      ? new SportmonksFootballClient({
          apiToken: optionalEnv(
            "SPORTMONKS_API_TOKEN",
          )!,

          baseUrl: optionalEnv(
            "SPORTMONKS_BASE_URL",
          ),
        })
      : undefined,

    video: allSet(
      "VEO_CLIENT_ID",
      "VEO_USERNAME",
      "VEO_PASSWORD",
    )
      ? new VeoClient({
          clientId: optionalEnv(
            "VEO_CLIENT_ID",
          )!,

          username: optionalEnv(
            "VEO_USERNAME",
          )!,

          password: optionalEnv(
            "VEO_PASSWORD",
          )!,

          tokenUrl: optionalEnv(
            "VEO_TOKEN_URL",
          ),

          apiBaseUrl: optionalEnv(
            "VEO_API_BASE_URL",
          ),
        })
      : undefined,

    payments: optionalEnv("STRIPE_SECRET_KEY")
      ? new StripePaymentsClient({
          secretKey: optionalEnv(
            "STRIPE_SECRET_KEY",
          )!,
        })
      : undefined,

    maps: optionalEnv("GOOGLE_MAPS_API_KEY")
      ? new GoogleMapsRoutesClient(
          optionalEnv("GOOGLE_MAPS_API_KEY")!,
        )
      : undefined,
  };
}
