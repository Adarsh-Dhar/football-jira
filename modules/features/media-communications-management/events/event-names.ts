export const MEDIA_EVENT_NAMES = {
  accreditations: {
    created: "media.accreditations.created",
    updated: "media.accreditations.updated",
    applied: "media.accreditations.applied",
    approved: "media.accreditations.approved",
    declined: "media.accreditations.declined",
  },
  mediaRequests: {
    created: "media.media_requests.created",
    updated: "media.media_requests.updated",
    received: "media.media_requests.received",
    approved: "media.media_requests.approved",
    declined: "media.media_requests.declined",
  },
  pressConferences: {
    created: "media.press_conferences.created",
    updated: "media.press_conferences.updated",
    scheduled: "media.press_conferences.scheduled",
    held: "media.press_conferences.held",
    cancelled: "media.press_conferences.cancelled",
  },
  statements: {
    created: "media.statements.created",
    updated: "media.statements.updated",
    draft: "media.statements.draft",
    legal_review: "media.statements.legal_review",
    approved: "media.statements.approved",
    released: "media.statements.released",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type MediaEventName =
  DeepValueOf<typeof MEDIA_EVENT_NAMES>;
