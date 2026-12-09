import { integrationsConfig } from "./integrations.config.ts";

/**
 * Notification channel settings. Channels are enabled only
 * when their provider credentials are configured.
 */
export const notificationsConfig = {
  email: {
    enabled: integrationsConfig.postmark.enabled,
    provider: "postmark" as const,
    fromAddress: integrationsConfig.postmark.fromEmail,
    messageStream:
      integrationsConfig.postmark.messageStream,
  },

  sms: {
    enabled: integrationsConfig.twilio.enabled,
    provider: "twilio" as const,
    fromNumber: integrationsConfig.twilio.fromNumber,
  },

  whatsapp: {
    enabled: integrationsConfig.twilio.enabled,
    provider: "twilio" as const,
    fromNumber: integrationsConfig.twilio.whatsappFrom,
  },

  push: {
    enabled: integrationsConfig.firebase.enabled,
    provider: "fcm" as const,
    projectId: integrationsConfig.firebase.projectId,
  },

  // Academy policy defaults.
  defaults: {
    consentReminderDaysBeforeExpiry: 14,
    trialFeedbackReminderHours: 48,
    registrationDeadlineReminderDays: 7,
  },
} as const;

export type NotificationsConfig = typeof notificationsConfig;
