export const PPR_EVENT_NAMES = {
  assetLibrary: {
    created: "ppr.asset_library.created",
    updated: "ppr.asset_library.updated",
    pending_consent: "ppr.asset_library.pending_consent",
    approved: "ppr.asset_library.approved",
    retired: "ppr.asset_library.retired",
  },
  brandPartnerships: {
    created: "ppr.brand_partnerships.created",
    updated: "ppr.brand_partnerships.updated",
    proposed: "ppr.brand_partnerships.proposed",
    active: "ppr.brand_partnerships.active",
    ended: "ppr.brand_partnerships.ended",
  },
  brandProfiles: {
    created: "ppr.brand_profiles.created",
    updated: "ppr.brand_profiles.updated",
    draft: "ppr.brand_profiles.draft",
    active: "ppr.brand_profiles.active",
  },
  briefings: {
    created: "ppr.briefings.created",
    updated: "ppr.briefings.updated",
  },
  contentCalendar: {
    created: "ppr.content_calendar.created",
    updated: "ppr.content_calendar.updated",
    idea: "ppr.content_calendar.idea",
    drafted: "ppr.content_calendar.drafted",
    approved: "ppr.content_calendar.approved",
    published: "ppr.content_calendar.published",
  },
  imageRightsConsents: {
    created: "ppr.image_rights_consents.created",
    updated: "ppr.image_rights_consents.updated",
    active: "ppr.image_rights_consents.active",
    expired: "ppr.image_rights_consents.expired",
    withdrawn: "ppr.image_rights_consents.withdrawn",
  },
  mediaAppearances: {
    created: "ppr.media_appearances.created",
    updated: "ppr.media_appearances.updated",
    scheduled: "ppr.media_appearances.scheduled",
    attended: "ppr.media_appearances.attended",
    missed: "ppr.media_appearances.missed",
    cancelled: "ppr.media_appearances.cancelled",
  },
  mediaRequests: {
    created: "ppr.media_requests.created",
    updated: "ppr.media_requests.updated",
    received: "ppr.media_requests.received",
    approved: "ppr.media_requests.approved",
    declined: "ppr.media_requests.declined",
    scheduled: "ppr.media_requests.scheduled",
    completed: "ppr.media_requests.completed",
  },
  mediaTraining: {
    created: "ppr.media_training.created",
    updated: "ppr.media_training.updated",
  },
  reputationIncidents: {
    created: "ppr.reputation_incidents.created",
    updated: "ppr.reputation_incidents.updated",
    reported: "ppr.reputation_incidents.reported",
    assessing: "ppr.reputation_incidents.assessing",
    responding: "ppr.reputation_incidents.responding",
    closed: "ppr.reputation_incidents.closed",
  },
  sponsorObligations: {
    created: "ppr.sponsor_obligations.created",
    updated: "ppr.sponsor_obligations.updated",
    scheduled: "ppr.sponsor_obligations.scheduled",
    completed: "ppr.sponsor_obligations.completed",
    missed: "ppr.sponsor_obligations.missed",
  },
  statements: {
    created: "ppr.statements.created",
    updated: "ppr.statements.updated",
    draft: "ppr.statements.draft",
    legal_review: "ppr.statements.legal_review",
    approved: "ppr.statements.approved",
    issued: "ppr.statements.issued",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type PprEventName =
  DeepValueOf<typeof PPR_EVENT_NAMES>;
